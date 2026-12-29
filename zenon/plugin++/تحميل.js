/*
 * Zenitsu — Oracle
 * تحميل من أي منصة (تيك توك/إنستا/فيسبوك/يوتيوب/X/سناب/بينترست/ثريدز/كواي...).
 * منقول من بلوجنات LINUX-BOT. تم تسجيله باسم "تنزيل" لتفادي التعارض مع أمر "تحميل" الموجود.
 * يتطلب: npm install rahad-all-downloader-v2
 */
import axios from 'axios';
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;
import config from '../config.js';

let _lib = null;
async function getLib() {
  if (_lib) return _lib;
  const mod = await import('rahad-all-downloader-v2');
  _lib = mod.alldl || mod.default?.alldl || mod.default;
  if (typeof _lib !== 'function') {
    throw new Error('مكتبة التحميل غير متوفرة — نفّذ: npm install rahad-all-downloader-v2');
  }
  return _lib;
}

const URL_RE = /https?:\/\/[^\s<>"']+/i;
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function extractUrl(s) {
  if (!s) return null;
  const m = String(s).match(URL_RE);
  return m ? m[0] : null;
}

function normalizeUrl(url) {
  if (!url) return url;
  if (/instagram\.com|instagr\.am/i.test(url)) {
    const m = url.match(/instagram\.com\/(?:p|reel|reels|tv)\/([\w-]+)/i);
    if (m) return `https://www.instagram.com/reel/${m[1]}/`;
  }
  return url;
}

function collect(data) {
  const out = [];
  const push = (u) => {
    if (!u || typeof u !== 'string') return;
    if (!/^https?:\/\//i.test(u)) return;
    if (!out.includes(u)) out.push(u);
  };
  if (!data || typeof data !== 'object') return out;

  for (const key of ['video', 'videoUrl', 'download', 'url', 'hd', 'sd', 'play', 'image', 'thumbnail']) {
    const v = data[key];
    if (typeof v === 'string') push(v);
    else if (v && typeof v === 'object') push(v.url || v.hd || v.sd);
  }

  for (const key of ['medias', 'media', 'images', 'urls', 'result']) {
    const arr = data[key];
    if (Array.isArray(arr)) {
      for (const it of arr) {
        if (typeof it === 'string') push(it);
        else if (it && typeof it === 'object') push(it.url || it.video || it.image);
      }
    }
  }
  return out;
}

const fn = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(
      `📥 *تحميل من أي منصة*\n\nالاستخدام:\n*${usedPrefix + command} <الرابط>*\n\n` +
      `يدعم: تيك توك، إنستقرام، فيسبوك، يوتيوب، X، سناب، بينترست، ثريدز، كواي...`
    );
  }

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {});

  try {
    const mod = await import('rahad-all-downloader-v2');
    const alldl = mod.alldl || mod.default?.alldl || mod.default;
    if (typeof alldl !== 'function') throw new Error('مكتبة التحميل غير متوفرة — نفّذ: npm install rahad-all-downloader-v2');

    const result = await alldl(text);
    const data = result?.result || result?.data || result;

    const urls = collect(data);
    const meta = (data && (data.title || data.desc)) || '';
    const header = meta ? `📥 *${String(meta).slice(0, 80)}*\n\n` : '';

    if (!urls.length) throw new Error('لم يتم العثور على وسائط قابلة للتحميل');

    for (const url of urls.slice(0, 5)) {
      try {
        const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 120000 });
        const buf = Buffer.from(res.data);
        const ct = res.headers['content-type'] || '';

        if (ct.includes('image')) {
          await conn.sendMessage(m.chat, { image: buf }, { quoted: m });
        } else if (ct.includes('audio') || /\.mp3($|\?)/i.test(url)) {
          await conn.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: false }, { quoted: m });
        } else {
          await conn.sendMessage(m.chat, { video: buf, caption: header }, { quoted: m });
        }
      } catch (e) {
        console.error('[تنزيل] فشل تحميل وسيط:', e.message);
      }
    }

    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } }).catch(() => {});
  } catch (e) {
    console.error('[تنزيل]', e.message);
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } }).catch(() => {});
    m.reply(`❌ فشل التحميل: ${e.message}`);
  }
};

fn.help = ['تنزيل <رابط>'];
fn.tags = ['downloader'];
fn.command = /^(تحميل|تنزيل|dl|download|aio)$/i;

export default adapt(fn, {
  command: 'تنزيل',
  category: 'downloader',
  description: 'تحميل من أي منصة (يتطلب rahad-all-downloader-v2)'
});
