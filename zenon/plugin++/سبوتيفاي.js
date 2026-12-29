/*
 * Zenitsu — Oracle
 * منقول من LINUX-BOT / URANUS (spotify card)
 */
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

const API_BASE = 'https://api.siputzx.my.id/api/m/spotify';
const SEARCH = 'https://itunes.apple.com/search';

async function findSong(query) {
  const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(query)}&entity=song&limit=1`);
  const json = await res.json();
  const track = json?.results?.[0];
  if (!track) return null;
  return {
    title: track.trackName,
    artist: track.artistName,
    album: track.collectionName,
    cover: (track.artworkUrl100 || '').replace('100x100bb', '600x600bb')
  };
}

async function buildCard(title, artist, cover) {
  const url =
    `https://api.siputzx.my.id/api/m/spotify?title=${encodeURIComponent(title)}` +
    `&artist=${encodeURIComponent(artist)}&cover=${encodeURIComponent(cover)}`;
  const res = await fetch(url);
  const ct = (res.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('json')) {
    const json = await res.json();
    const img = json?.result || json?.url || json?.data?.url;
    if (!img) throw new Error('لا توجد صورة');
    const imgRes = await fetch(img);
    return Buffer.from(await imgRes.arrayBuffer());
  }
  return Buffer.from(await res.arrayBuffer());
}

const legacy = async (m, { text, usedPrefix, command }) => {
  let input = (text || '').trim();

  if (!input) {
    return m.reply(
      `🎵 *مولّد كارت سبوتيفاي*\n\n` +
      `*الطريقة 1 — بحث تلقائي:*\n` +
      `${usedPrefix}${command} <اسم الأغنية>\n` +
      `مثال: ${usedPrefix}${command} Komang Raim Laode\n\n` +
      `*الطريقة 2 — يدوي:*\n` +
      `${usedPrefix}${command} <العنوان> | <الفنان> | <رابط الصورة>`
    );
  }

  let title;
  let artist;
  let cover;

  if (text.includes('|')) {
    const v = text.split('|').map((s) => s.trim());
    if (v.length < 3 || !v[0] || !v[1] || !v[2]) {
      return m.reply(`⚠️ الصيغة: ${usedPrefix}${command} <العنوان> | <الفنان> | <رابط الصورة>`);
    }
    [title, artist, cover] = v;
  } else {
    await m.react('🔍');
    const song = await findSong(text.trim());
    if (!song) {
      return m.reply(`❌ لم أجد أغنية *"${text}"*.\nجرّب العنوان مع اسم الفنان.`);
    }
    title = song.title;
    artist = song.artist;
    cover = song.cover;
  }

  await m.react('⏳');
  const buffer = await buildCard(title, artist, cover);

  return m.reply({
    image: buffer,
    caption: `🎵 *كارت سبوتيفاي*\n\n🎧 ${title}\n👤 ${artist}`
  }).then(() => m.react('✅')).catch(async (e) => {
    await m.react('❌');
    await m.reply(`❌ فشل إنشاء الكارت: ${e.message}`);
  });
};

legacy.command = ['سبوتيفاي'];
legacy.help = ['سبوتيفاي <اسم الأغنية>'];
legacy.tags = ['tools'];

export default adapt(legacy, { command: 'سبوتيفاي', category: 'tools', description: 'إنشاء كارت سبوتيفاي لأغنية' });
