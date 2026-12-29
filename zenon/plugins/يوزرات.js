/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 🍷
 * WhatsApp Username Hunter
 * converted to HYDRA structure
 */

const FOOTER = '◜⏤͟͟͞͞ 𝐑𝐀𝐕𝐄𝐍 ˖࣪⃟🍷 𝐁𝐎𝐓◞•';

const sessions = new Map();

const LENGTH_MAP = {
  'يوزر-ثلاثي': 3,
  'يوزر-رباعي': 4,
  'يوزر-خماسي': 5,
  'يوزر-سداسي': 6,
  'يوزر-سباعي': 7,
  'يوزر-ثماني': 8
};

const ALL_COMMANDS = Object.keys(LENGTH_MAP).concat(['وقف-صيد']);

function generateRandomUsername(len) {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let r = letters[Math.floor(Math.random() * letters.length)];
  for (let i = 1; i < len; i++) r += chars[Math.floor(Math.random() * chars.length)];
  return r;
}

async function checkUsernames(sock, usernames) {
  const { Boom } = await import('@hapi/boom');
  const { S_WHATSAPP_NET, getBinaryNodeChild } = await import('@whiskeysockets/baileys');

  const result = await sock.query({
    tag: 'iq',
    attrs: {
      id: sock.generateMessageTag(),
      type: 'get',
      to: S_WHATSAPP_NET,
      xmlns: 'w:mex'
    },
    content: [{
      tag: 'query',
      attrs: { query_id: '27134626522840286' },
      content: Buffer.from(JSON.stringify({ variables: { usernames } }), 'utf-8')
    }]
  });

  const child = getBinaryNodeChild(result, 'result');
  if (child?.content) {
    const data = JSON.parse(child.content.toString());
    if (data.errors?.length) {
      throw new Boom(data.errors[0].message, {
        statusCode: data.errors[0].extensions?.error_code || 400
      });
    }
    return data?.data?.xwa2_username_check_multi;
  }
  throw new Boom('فشل التحقق من اليوزرات', { statusCode: 400 });
}

async function startHunt(sock, jid, senderJid, len, target, quoted) {
  if (sessions.get(senderJid)?.hunting) {
    return sock.sendMessage(jid, {
      text: '⏳ في عملية صيد شغالة بالفعل، استخدم .وقف-صيد للإيقاف'
    }, { quoted });
  }
  if (target < 1 || target > 200) {
    return sock.sendMessage(jid, {
      text: '❌ العدد المطلوب لازم يكون بين 1 و 200'
    }, { quoted });
  }

  sessions.set(senderJid, { hunting: true, found: [], tried: 0 });

  await sock.sendMessage(jid, {
    text:
      `🎯 بدأ الصيد...\n` +
      `📏 طول اليوزر: ${len} حروف/أرقام\n` +
      `🎯 الهدف: ${target} يوزر متاح\n` +
      `أرسل .وقف-صيد للإيقاف`,
    footer: FOOTER
  }, { quoted });

  const maxRounds = 500;

  for (let i = 0; i < maxRounds; i++) {
    const s = sessions.get(senderJid);
    if (!s?.hunting) break;
    if (s.found.length >= target) break;

    const batch = Array.from({ length: 20 }, () => generateRandomUsername(len));

    try {
      const res = await checkUsernames(sock, batch);
      const available = (res?.results || [])
        .filter(r => r.response?.result === 'SUCCESS')
        .map(r => r.username);

      if (available.length) {
        s.found.push(...available);
        const remaining = target - s.found.length;
        await sock.sendMessage(jid, {
          text:
            `🎉 *تم العثور على يوزرات متاحة!*\n` +
            `${available.map(u => `✅ ${u}`).join('\n')}` +
            (remaining > 0 ? `\n\n📊 المتبقي للهدف: ${remaining}` : ''),
          footer: FOOTER
        });
      }

      s.tried += batch.length;
    } catch (e) {
      console.error('Hunt Error:', e.message);
      if (e.message?.includes('rate') || e.statusCode === 429) {
        await sock.sendMessage(jid, {
          text: '⚠️ تم إيقاف الصيد بسبب rate limit من واتساب',
          footer: FOOTER
        });
        break;
      }
    }

    await new Promise(r => setTimeout(r, 1500));
  }

  const s = sessions.get(senderJid);
  const foundList = s?.found?.slice(0, target) || [];

  await sock.sendMessage(jid, {
    text:
      `✅ *انتهى الصيد*\n` +
      `━━━━━━━━━━━━━━━━\n` +
      `🔍 تمت تجربة: ${s?.tried || 0} يوزر\n` +
      `🎯 تم الوصول: ${foundList.length}/${target}\n` +
      (foundList.length
        ? foundList.map(u => `• ${u}`).join('\n')
        : '❌ لم يتم العثور على يوزرات متاحة'),
    footer: FOOTER
  });

  sessions.delete(senderJid);
}

export default {
  status: 'on',
  name: 'Username Hunter',
  command: ALL_COMMANDS,
  category: 'tools',
  description: 'صيد يوزرات واتساب المتاحة (ثلاثي حتى ثماني)',
  hidden: false,
  version: '3.0',

  async execute(sock, msg) {
    const jid = msg.key.remoteJid;
    const senderJid = msg.key.participant || msg.key.remoteJid;

    // ===== استخراج الأمر المستخدم =====
    let used = String(msg.command || '').trim();

    if (!used) {
      // fallback: ابحث في النص الكامل
      const raw = String(msg.text || msg.body || '').replace(/^[.!#/$]/, '').trim();
      for (const c of ALL_COMMANDS) {
        if (raw === c || raw.startsWith(c + ' ')) { used = c; break; }
      }
    }

    if (!used) {
      return sock.sendMessage(jid, {
        text: '❌ تعذر التعرف على الأمر.'
      }, { quoted: msg });
    }

    // ===== وقف الصيد =====
    if (used === 'وقف-صيد') {
      const s = sessions.get(senderJid);
      if (!s?.hunting) {
        return sock.sendMessage(jid, { text: '❌ مفيش عملية صيد شغالة' }, { quoted: msg });
      }
      s.hunting = false;
      return sock.sendMessage(jid, { text: '🛑 جاري إيقاف الصيد...' }, { quoted: msg });
    }

    // ===== بدء الصيد =====
    const len = LENGTH_MAP[used];
    if (!len) return;

    const target = parseInt((msg.args || [])[0], 10) || 5;
    return startHunt(sock, jid, senderJid, len, target, msg);
  }
};