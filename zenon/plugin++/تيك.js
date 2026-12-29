/*
 * Zenitsu — Oracle
 * منقول من LINUX-BOT / URANUS (tiktok downloader)
 */
import axios from 'axios';
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

function extractUrl(s) {
  if (!s) return null;
  const m = String(s).match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0] : null;
}

const legacy = async (m, { text, usedPrefix, command }) => {
  const url =
    extractUrl(text) ||
    extractUrl(m.quoted?.text) ||
    extractUrl(m.quoted?.caption);

  if (!url) {
    return m.reply(
      `🎬 *تيك توك*\n\n` +
      `الاستخدام: *${usedPrefix + command} <رابط الفيديو>*\n\n` +
      `مثال: ${usedPrefix + command} https://vt.tiktok.com/xxxxx`
    );
  }

  await m.react('⏳');

  try {
    const res = await axios.get(`https://www.tikwm.com/api/?url=${encodeURIComponent(url)}&hd=1`, { timeout: 30000 });
    const data = res.data && res.data.data;
    if (!data) throw new Error('لا توجد بيانات للفيديو');

    const videoUrl = data.hdplay || data.play;
    if (!videoUrl) throw new Error('لا يوجد رابط فيديو');

    const buf = Buffer.from((await axios.get(videoUrl, {
      responseType: 'arraybuffer',
      timeout: 120000,
      maxContentLength: 200 * 1024 * 1024,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36' }
    })).data);

    const caption = `${data.author ? '👤 ' + data.author + '\n' : ''}${data.title ? String(data.title).slice(0, 120) : ''}`.trim();

    await m.reply({ video: buf, caption, mimetype: 'video/mp4' });
    await m.react('✅');
  } catch (e) {
    console.error('[تيك]', e.message);
    await m.react('❌');
    await m.reply(`❌ فشل التحميل: ${e.message}`);
  }
};

legacy.command = ['تيك'];
legacy.help = ['تيك <رابط>'];
legacy.tags = ['download'];

export default adapt(legacy, { command: 'تيك', category: 'download', description: 'تحميل فيديوهات تيك توك بدون علامة مائية' });
