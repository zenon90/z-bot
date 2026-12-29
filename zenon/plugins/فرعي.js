/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 🍷
 * Sub-Bot Installer
 * All rights reserved.
 */
import fs from 'fs-extra';
import path from 'path';
import __req0 from '../utils/console.js';
const logger = __req0.default || __req0;
import config from '../config.js';

const BOT_NAME = '𝐑𝐀𝐕𝐄𝐍';
const BOT_EMOJI = '🍷';
const MAX_SUBBOTS = 40;
const SUBS_DIR = path.join(process.cwd(), 'subbots');
const REGISTRY = path.join(SUBS_DIR, 'registry.json');
const PAIRING_TIMEOUT_MS = 5 * 60 * 1000;

// ✅ قيد الجروب — الأمر يعمل فقط هنا
const ALLOWED_GROUP = '120363235539257429@g.us';

// ============ أدوات التخزين ============

function ensureDirs() {
  fs.ensureDirSync(SUBS_DIR);
}

function readRegistry() {
  try {
    ensureDirs();
    if (!fs.existsSync(REGISTRY)) {
      const init = { count: 0, max: MAX_SUBBOTS, bots: {} };
      fs.writeFileSync(REGISTRY, JSON.stringify(init, null, 2));
      return init;
    }
    return JSON.parse(fs.readFileSync(REGISTRY, 'utf8'));
  } catch {
    return { count: 0, max: MAX_SUBBOTS, bots: {} };
  }
}

function writeRegistry(data) {
  try {
    ensureDirs();
    fs.writeFileSync(REGISTRY, JSON.stringify(data, null, 2));
  } catch (e) {
    logger.error('فشل حفظ registry: ' + (e.message || e));
  }
}

function isInstalled(number) {
  const reg = readRegistry();
  return !!reg.bots[number];
}

function registerSubBot(number, ownerJid) {
  const reg = readRegistry();
  reg.bots[number] = {
    owner: ownerJid,
    createdAt: Date.now(),
    status: 'pending',
    pid: null
  };
  reg.count = Object.keys(reg.bots).length;
  writeRegistry(reg);
  return reg;
}

function updateSubBot(number, patch) {
  const reg = readRegistry();
  if (!reg.bots[number]) return reg;
  reg.bots[number] = { ...reg.bots[number], ...patch };
  writeRegistry(reg);
  return reg;
}

function removeSubBot(number) {
  const reg = readRegistry();
  delete reg.bots[number];
  reg.count = Object.keys(reg.bots).length;
  writeRegistry(reg);
  try {
    const folder = path.join(SUBS_DIR, number);
    if (fs.existsSync(folder)) fs.removeSync(folder);
  } catch {}
  return reg;
}

// ============ بدء البوت الفرعي ============

async function spawnSubBot(number, ownerJid, sock, jid, msg) {
  const subDir = path.join(SUBS_DIR, number);
  const sessionDir = path.join(subDir, 'ملف_الاتصال');
  await fs.ensureDir(sessionDir);

  const baileys = await import('@whiskeysockets/baileys');
  const makeWASocket = baileys.default || baileys.makeWASocket;
  const { useMultiFileAuthState, makeCacheableSignalKeyStore, fetchLatestBaileysVersion } = baileys;
  const pino = (await import('pino')).default;

  const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
  const keyStore = makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }));

  let version = [2, 3000, 1023567873];
  try {
    const v = await fetchLatestBaileysVersion();
    if (v?.version) version = v.version;
  } catch {}

  const tempSock = makeWASocket({
    version,
    auth: { creds: state.creds, keys: keyStore },
    printQRInTerminal: false,
    browser: ['Ubuntu', 'Chrome', '120.0.0'],
    logger: pino({ level: 'silent' }),
    markOnlineOnConnect: true,
    syncFullHistory: false,
    connectTimeoutMs: 60000,
    defaultQueryTimeoutMs: 60000,
    keepAliveIntervalMs: 25000
  });

  tempSock.ev.on('creds.update', saveCreds);

  await new Promise(r => setTimeout(r, 1500));

  let code;
  try {
    code = await tempSock.requestPairingCode(number);
  } catch (e) {
    try { tempSock.end(undefined); } catch {}
    throw new Error('فشل طلب كود الربط: ' + (e.message || e));
  }

  const formatted = code.match(/.{1,4}/g)?.join('-') || code;

  const text =
    `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
    `     ${BOT_NAME}\n` +
    `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
    `📱 الرقم: *${number}*\n` +
    `🔗 كود الربط:\n\n` +
    `  *${formatted}*\n\n` +
    `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n` +
    `📖 واتساب ← الأجهزة المرتبطة ← ربط جهاز ← ربط برمز\n` +
    `⏳ لديك 5 دقائق\n\n` +
    `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`;

  await sock.sendMessage(jid, { text }, { quoted: msg });

  return new Promise((resolve, reject) => {
    let resolved = false;

    const timeout = setTimeout(() => {
      if (resolved) return;
      resolved = true;
      try { tempSock.end(undefined); } catch {}
      reject(new Error('انتهت المهلة (5 دقائق) دون إكمال الربط'));
    }, PAIRING_TIMEOUT_MS);

    tempSock.ev.on('connection.update', async (update) => {
      const { connection, lastDisconnect } = update;

      if (connection === 'open') {
        if (resolved) return;
        resolved = true;
        clearTimeout(timeout);

        try {
          const metaPath = path.join(subDir, 'meta.json');
          const ownerNum = String(ownerJid).split('@')[0].replace(/[^0-9]/g, '');
          fs.writeFileSync(metaPath, JSON.stringify({
            number,
            ownerJid,
            ownerNumber: ownerNum,
            createdAt: Date.now()
          }, null, 2));
        } catch {}

        try { tempSock.end(undefined); } catch {}
        resolve({ number, ownerJid });
      }

      if (connection === 'close') {
        const code = lastDisconnect?.error?.output?.statusCode;
        if (code === 401 || code === 403) {
          if (resolved) return;
          resolved = true;
          clearTimeout(timeout);
          reject(new Error('تم رفض الربط أو الحساب محظور'));
        }
      }
    });
  });
}

// ============ تحقق من الصلاحية ============

async function isEliteOrOwner(senderJid) {
  try {
    const mod = await import('../haykala/elite.js');
    const elite = mod.default || mod;
    const num = String(senderJid).split('@')[0].replace(/[^0-9]/g, '');

    const ownerNum = String(config.owner || '').replace(/[^0-9]/g, '');
    if (ownerNum && num === ownerNum) return true;
    if ((config.owners || []).some(o => String(o).replace(/[^0-9]/g, '') === num)) return true;

    if (typeof elite.isElite === 'function' && elite.isElite(num)) return true;
    if (typeof elite.isEliteNumber === 'function' && elite.isEliteNumber(num)) return true;
    return false;
  } catch {
    return false;
  }
}

// ============ الأمر ============

export default {
  status: 'on',
  name: 'Sub-Bot Installer',
  command: ['فرعي'],
  category: 'owner',
  description: 'تنصيب بوت فرعي جديد (حد أقصى 40)',
  hidden: false,
  version: '3.0',

  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const senderJid = msg.key.participant || msg.key.remoteJid;

    try {
      // ✅ 0) قيد الجروب
      if (jid !== ALLOWED_GROUP) {
        return sock.sendMessage(jid, {
          text:
            `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
            `     ${BOT_NAME}\n` +
            `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
            `❌ هذا الأمر متاح في جروب محدد فقط\n\n` +
            `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
        }, { quoted: msg });
      }

      // 1) الصلاحية
      if (!(await isEliteOrOwner(senderJid))) {
        return sock.sendMessage(jid, {
          text:
            `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
            `     ${BOT_NAME}\n` +
            `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
            `❌ هذا الأمر للنخبة فقط\n\n` +
            `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
        }, { quoted: msg });
      }

      // 2) الحد الأقصى
      const reg = readRegistry();
      if (reg.count >= MAX_SUBBOTS) {
        return sock.sendMessage(jid, {
          text:
            `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
            `     ${BOT_NAME}\n` +
            `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
            `❌ وصلت للحد الأقصى (${reg.count}/${MAX_SUBBOTS})\n\n` +
            `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
        }, { quoted: msg });
      }

      // 3) الرقم
      let number = (msg.args?.[0] || '').replace(/[^0-9]/g, '');

      if (!number) {
        await sock.sendMessage(jid, {
          text:
            `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
            `     ${BOT_NAME}\n` +
            `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
            `📱 أرسل رقم الهاتف\n` +
            `   (مع كود الدولة، بدون +)\n\n` +
            `مثال: 201012345678\n\n` +
            `أو أرسل .فرعي <رقم>\n\n` +
            `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
        }, { quoted: msg });

        const reply = await new Promise((resolve) => {
          const timer = setTimeout(() => {
            sock.ev.off('messages.upsert', listener);
            resolve(null);
          }, 30000);

          const listener = (m) => {
            try {
              const m2 = m.messages?.[0];
              if (!m2?.message) return;
              const from = m2.key.remoteJid;
              if (from !== jid) return;
              const p = m2.key.participant || m2.key.remoteJid;
              if (p !== senderJid) return;
              const txt = m2.message.conversation
                || m2.message.extendedTextMessage?.text
                || '';
              const digits = String(txt).replace(/[^0-9]/g, '');
              if (digits.length >= 7 && digits.length <= 15) {
                clearTimeout(timer);
                sock.ev.off('messages.upsert', listener);
                resolve(digits);
              }
            } catch {}
          };
          sock.ev.on('messages.upsert', listener);
        });

        if (!reply) {
          return sock.sendMessage(jid, {
            text: '⏳ انتهت المهلة. أعد المحاولة.'
          }, { quoted: msg });
        }
        number = reply;
      }

      // 4) تحقق
      if (!/^\d{7,15}$/.test(number)) {
        return sock.sendMessage(jid, {
          text: '❌ رقم غير صالح (7-15 رقم، مع كود الدولة)'
        }, { quoted: msg });
      }

      if (isInstalled(number)) {
        return sock.sendMessage(jid, {
          text: `❌ الرقم *${number}* مسجل مسبقاً`
        }, { quoted: msg });
      }

      // 5) سجل pending
      registerSubBot(number, senderJid);

      await sock.sendMessage(jid, {
        text: `⏳ جاري طلب كود الربط للرقم *${number}*...`
      }, { quoted: msg });

      // 6) pairing
      let result;
      try {
        result = await spawnSubBot(number, senderJid, sock, jid, msg);
      } catch (e) {
        removeSubBot(number);
        return sock.sendMessage(jid, {
          text: `❌ فشل الربط: ${e.message || e}`
        }, { quoted: msg });
      }

      // 7) نجاح
      updateSubBot(number, { status: 'running' });

      try {
        const eliteMod = await import('../haykala/elite.js');
        const elite = eliteMod.default || eliteMod;
        const ownerNum = String(senderJid).split('@')[0].replace(/[^0-9]/g, '');

        if (typeof elite.addDeveloper === 'function') elite.addDeveloper(ownerNum);
        else if (typeof elite.addEliteNumber === 'function') elite.addEliteNumber(ownerNum);

        const cfgOwners = [config.owner, ...(config.owners || [])]
          .map(x => String(x).replace(/[^0-9]/g, ''))
          .filter(Boolean);
        for (const o of cfgOwners) {
          if (typeof elite.addEliteNumber === 'function') elite.addEliteNumber(o);
        }
      } catch {}

      return sock.sendMessage(jid, {
        text:
          `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
          `     ${BOT_NAME}\n` +
          `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
          `✅ تم تنصيب البوت الفرعي بنجاح\n\n` +
          `📱 الرقم: *${number}*\n` +
          `👤 المنصّب: مطور\n` +
          `🔗 البنج: متصل\n\n` +
          `▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬\n` +
          `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
      }, { quoted: msg });

    } catch (err) {
      logger.error('SubBot Error: ' + (err.message || err));
      try {
        await sock.sendMessage(jid, {
          text: `❌ خطأ: ${err.message || 'غير معروف'}`
        }, { quoted: msg });
      } catch {}
    }
  }
};