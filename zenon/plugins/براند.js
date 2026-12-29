/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * تغيير حقوق/بيانات الملصق (pack name + publisher) — منقول من بلوجنات LINUX-BOT.
 */
import webp from 'node-webpmux';
import crypto from 'crypto';
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

async function setStickerRights(webpBuffer, packName, authorName) {
  const img = new webp.Image();
  await img.load(webpBuffer);

  const json = {
    'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
    'sticker-pack-name': packName,
    'sticker-pack-publisher': authorName,
    emojis: ['✨']
  };

  const exifAttr = Buffer.from([
    0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00,
    0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00,
    0x00, 0x00, 0x16, 0x00, 0x00, 0x00
  ]);

  const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
  const exif = Buffer.concat([exifAttr, jsonBuffer]);
  exif.writeUIntLE(jsonBuffer.length, 14, 4);
  img.exif = exif;

  return await img.save(null);
}

const fn = async (m, { conn, text }) => {
  const q = m.quoted ? m.quoted : m;
  const qm = q.message || q.msg || {};
  const mime = qm.stickerMessage ? 'image/webp' : qm.mimetype || '';

  if (!m.quoted || !mime.includes('webp')) {
    return m.reply(
      '⚔️ *الرجاء الرد على ملصق (استيكر)*\n\nمثال:\n(رد على ملصق) .براند اسم الباك|اسم المؤلف'
    );
  }

  if (!text || !text.includes('|')) {
    return m.reply('⚔️ *اكتب الأمر بالشكل ده:*\n.براند اسم الباك|اسم المؤلف');
  }

  const [packname, author] = text.split('|').map((s) => s.trim());
  if (!packname || !author) {
    return m.reply('⚔️ *لازم تكتب اسم الباك واسم المؤلف الاتنين، مفصولين بـ |*');
  }

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } });

  try {
    const media = await q.download();
    const newSticker = await setStickerRights(media, packname, author);
    await conn.sendMessage(m.chat, { sticker: newSticker }, { quoted: m });
    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });
  } catch (e) {
    console.error('[Lynox-Brand] Error:', e);
    await m.reply('❌ *فشل تغيير حقوق الملصق*');
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
  }
};

fn.command = ['brand', 'setbrand', 'حقوق', 'تعديل_ملصق'];
fn.tags = ['sticker'];

export default adapt(fn, {
  command: 'براند',
  category: 'sticker',
  description: 'تغيير حقوق الملصق (رد على ملصق) — اسم الباك|اسم المؤلف'
});
