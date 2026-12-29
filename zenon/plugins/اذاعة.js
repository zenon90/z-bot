/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 🍷
 * Broadcast — working version
 */
import fs from 'fs-extra';
import path from 'path';
import __req0 from '../utils/console.js';
const logger = __req0.default || __req0;
import config from '../config.js';

const BOT_NAME = '𝐑𝐀𝐕𝐄𝐍';
const BOT_EMOJI = '🍷';
const DELAY_MS = 3000;
const MAX_TARGETS = 200;
const PRIVATE_LIST = path.join(process.cwd(), 'broadcast-list.json');

// ============ صلاحية ============
function isOwner(senderJid) {
  const num = String(senderJid || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
  const ownerNum = String(config.owner || '').replace(/[^0-9]/g, '');
  if (ownerNum && num === ownerNum) return true;
  if ((config.owners || []).some(o => String(o).replace(/[^0-9]/g, '') === num)) return true;
  return false;
}

// ============ استخراج النص ============
function extractText(msg) {
  const m = msg.message || {};

  // رد على رسالة
  const ctx = m.extendedTextMessage?.contextInfo
           || m.imageMessage?.contextInfo
           || m.videoMessage?.contextInfo;
  const q = ctx?.quotedMessage;
  if (q) {
    const qt = q.conversation
            || q.extendedTextMessage?.text
            || q.imageMessage?.caption
            || q.videoMessage?.caption
            || '';
    if (qt.trim()) return qt.trim();
  }

  // من الأمر مباشرة
  if (Array.isArray(msg.args)) {
    const t = msg.args.join(' ').trim();
    if (t) return t;
  }
  if (typeof msg.text === 'string') {
    // إذا handler أعطاك النص كامل
    const parts = msg.text.trim().split(/\s+/);
    if (parts.length > 1) return parts.slice(1).join(' ');
  }
  return '';
}

// ============ جلب الأهداف ============
async function getTargets(sock, mode) {
  const groups = [];

  if (mode === 'groups' || mode === 'all') {
    try {
      const all = await sock.groupFetchAllParticipating();
      for (const jid of Object.keys(all || {})) {
        groups.push(jid);
      }
      logger.info(`broadcast: تم جلب ${groups.length} مجموعة`);
    } catch (e) {
      logger.error('broadcast groups: ' + (e.message || e));
    }
  }

  const privates = [];
  if (mode === 'private' || mode === 'all') {
    try {
      if (fs.existsSync(PRIVATE_LIST)) {
        const list = JSON.parse(fs.readFileSync(PRIVATE_LIST, 'utf8'));
        for (const num of list) {
          const clean = String(num).replace(/[^0-9]/g, '');
          if (clean) privates.push(`${clean}@s.whatsapp.net`);
        }
        logger.info(`broadcast: تم جلب ${privates.length} رقم خاص`);
      }
    } catch (e) {
      logger.error('broadcast private: ' + (e.message || e));
    }
  }

  return { groups, privates, all: [...groups, ...privates] };
}

// ============ إرسال ============
async function sendAll(sock, targets, text, onProgress) {
  let ok = 0, fail = 0;
  const total = targets.length;

  for (let i = 0; i < total; i++) {
    const jid = targets[i];
    try {
      await sock.sendMessage(jid, { text });
      ok++;
    } catch (e) {
      fail++;
      logger.warn(`[broadcast ${i + 1}/${total}] ${jid}: ${e.message || e}`);
    }

    if (onProgress && (i + 1) % 15 === 0) {
      await onProgress(i + 1, total, ok, fail);
    }

    if (i < total - 1) await new Promise(r => setTimeout(r, DELAY_MS));
  }

  return { ok, fail, total };
}

// ============ الأمر ============
export default {
  status: 'on',
  name: 'Broadcast',
  command: ['اذاعة', 'اذاعه', 'broadcast'],
  category: 'owner',
  description: 'إذاعة رسالة للمجموعات أو قائمة أرقام',
  hidden: false,
  version: '3.1',

  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const senderJid = msg.key.participant || msg.key.remoteJid;

    // 1) صلاحية
    if (!isOwner(senderJid)) {
      return sock.sendMessage(jid, {
        text:
          `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
          `     ${BOT_NAME}\n` +
          `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
          `❌ للمالك فقط\n\n` +
          `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
      }, { quoted: msg });
    }

    // 2) استخراج النص
    let body = extractText(msg);
    let mode = 'groups'; // افتراضي: مجموعات فقط

    // كشف الوضع
    const lower = body.toLowerCase();
    if (lower.startsWith('-g ') || lower.startsWith('-groups ')) {
      mode = 'groups';
      body = body.replace(/^-g(roups)?\s+/i, '');
    } else if (lower.startsWith('-p ') || lower.startsWith('-private ')) {
      mode = 'private';
      body = body.replace(/^-p(rivate)?\s+/i, '');
    } else if (lower.startsWith('-a ') || lower.startsWith('-all ')) {
      mode = 'all';
      body = body.replace(/^-a(ll)?\s+/i, '');
    }

    body = body.trim();

    if (!body) {
      return sock.sendMessage(jid, {
        text:
          `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
          `     ${BOT_NAME}\n` +
          `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
          `📝 الاستخدام:\n` +
          `   .اذاعة <نص>          ← مجموعات\n` +
          `   .اذاعة -p <نص>       ← أرقام من broadcast-list.json\n` +
          `   .اذاعة -a <نص>       ← الاثنين\n` +
          `   أو رد على رسالة ثم .اذاعة\n\n` +
          `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
      }, { quoted: msg });
    }

    // 3) جلب الأهداف
    const { groups, privates, all } = await getTargets(sock, mode);
    const targets = mode === 'groups' ? groups
                   : mode === 'private' ? privates
                   : all;

    if (!targets.length) {
      const hint = mode === 'private' || mode === 'all'
        ? '\n\n💡 أنشئ ملف broadcast-list.json بأرقام: ["2010...","2011..."]'
        : '';
      return sock.sendMessage(jid, {
        text: `❌ لا توجد أهداف (الوضع: ${mode})${hint}`
      }, { quoted: msg });
    }

    if (targets.length > MAX_TARGETS) {
      return sock.sendMessage(jid, {
        text: `❌ الأهداف (${targets.length}) > الحد ${MAX_TARGETS}`
      }, { quoted: msg });
    }

    // 4) إشعار البدء
    await sock.sendMessage(jid, {
      text:
        `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
        `     ${BOT_NAME}\n` +
        `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
        `📢 بدء الإذاعة\n` +
        `🎯 الوضع: ${mode}\n` +
        `📊 الأهداف: ${targets.length}\n` +
        `⏱️ التأخير: ${DELAY_MS / 1000}s\n\n` +
        `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
    }, { quoted: msg });

    // 5) إرسال
    const result = await sendAll(sock, targets, body, async (done, total, ok, fail) => {
      try {
        await sock.sendMessage(jid, {
          text: `📊 ${done}/${total} | ✅ ${ok} | ❌ ${fail}`
        });
      } catch {}
    });

    // 6) النتيجة
    return sock.sendMessage(jid, {
      text:
        `╭━━━━━≪ ${BOT_EMOJI} ≫━━━━━╮\n` +
        `     ${BOT_NAME}\n` +
        `╰━━━━━≪ ${BOT_EMOJI} ≫━━━━━╯\n\n` +
        `✅ اكتملت الإذاعة\n\n` +
        `📤 نجح: ${result.ok}\n` +
        `❌ فشل: ${result.fail}\n` +
        `📊 الإجمالي: ${result.total}\n\n` +
        `🍷 ${BOT_NAME} — 𝐇𝐘𝐃𝐑𝐀 🍷`
    }, { quoted: msg });
  }
};