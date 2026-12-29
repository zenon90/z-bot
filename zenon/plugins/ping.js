/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * منقول من LINUX-BOT / URANUS (ping dashboard)
 */
import os from 'os';
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

function msgTime(m) {
  const t = m?.messageTimestamp;
  let n = NaN;
  if (typeof t === 'number') n = t;
  else if (typeof t === 'string') n = Number(t);
  else if (t && typeof t === 'object' && t.low !== undefined) n = Number(t.low);
  if (!Number.isFinite(n)) return null;
  return n > 1e12 ? n : n * 1000;
}

const legacy = async (m) => {
  const mem = process.memoryUsage();
  const mb = (b) => (b / 1024 / 1024).toFixed(2);

  const start = msgTime(m);
  const latency = start ? Math.max(0, Date.now() - start) : null;

  const up = process.uptime();
  const upStr = `${Math.floor(up / 3600)}h ${Math.floor((up % 3600) / 60)}m ${Math.floor(up % 60)}s`;
  const sy = os.uptime();
  const syStr = `${Math.floor(sy / 3600)}h ${Math.floor((sy % 3600) / 60)}m`;

  const text =
    `📊 *بنج النظام*\n` +
    `━━━━━━━━━━━━━━━━\n` +
    `⚡ *البنغ:* ${latency !== null ? latency + 'ms' : '—'}\n` +
    `💻 *المنصة:* ${os.platform()} ${os.release()} (${os.arch()})\n` +
    `🧠 *الأنوية:* ${(os.cpus() || []).length || 1}\n` +
    `📦 *Heap:* ${mb(mem.heapUsed)} MB / RSS: ${mb(mem.rss)} MB\n` +
    `⚙️ *Node:* ${process.version}\n` +
    `🤖 *مدة تشغيل البوت:* ${upStr}\n` +
    `🖥️ *مدة تشغيل النظام:* ${syStr}`;

  await m.reply(text);
};

legacy.command = ['ping'];
legacy.help = ['ping'];
legacy.tags = ['tools'];

export default adapt(legacy, { command: 'ping', category: 'tools', description: 'بنج وأداء السيرفر' });
