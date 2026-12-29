import __req0 from '../utils/legacy.js';
const { adapt } = __req0;
import config from '../config.js';

const fn = async (m, { conn }) => {
  const brand = config.botName || 'HYDRA';

  if (!m.isGroup) {
    return m.reply(`> ${brand}\n\n❌ الأمر ده للمجموعات بس.`);
  }

  try {
    await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

    const pending = await conn.groupRequestParticipantsList(m.chat);
    const list = Array.isArray(pending) ? pending : [];

    if (!list.length) {
      await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
      return m.reply(`> ${brand}\n\n📭 مفيش طلبات انضمام مستنية.`);
    }

    const targets = [...new Set(list.map((p) => p.jid || p.id || p.participant).filter(Boolean))];

    const chunks = [];
    for (let i = 0; i < targets.length; i += 50) chunks.push(targets.slice(i, i + 50));

    const started = Date.now();
    let approved = 0;
    for (const part of chunks) {
      const res = await conn.groupRequestParticipantsUpdate(m.chat, part, 'approve');
      approved += Array.isArray(res) ? res.length : part.length;
      await new Promise((r) => setTimeout(r, 1000));
    }
    const ms = Date.now() - started;

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
    return m.reply(`> ${brand}\n\n✅ *تم قبول ${targets.length} عضو*\n⚡ الوقت: ${ms}ms`);
  } catch (e) {
    console.error('[قبول_الطلبات]', e);
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
    return m.reply(`> ${brand}\n\n❌ فشل قبول الطلبات: ${e.message || e}\n💡 تأكد إن البوت أدمن في الجروب.`);
  }
};

fn.help = ['قبول_الطلبات'];
fn.tags = ['group'];
fn.command = /^(قبول_الطلبات|قبول_كل|اقبل_الكل|اقبل_الطلبات|approveall|approve_all|acceptall)$/i;
fn.admin = true;
fn.botAdmin = true;
fn.group = true;

export default adapt(fn, {
  command: 'قبول_الطلبات',
  category: 'group',
  description: 'قبول كل طلبات الانضمام للمجموعة (للمشرفين)'
});
