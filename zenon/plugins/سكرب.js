/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * جلب مصدر (كود HTML) لموقع — منقول من بلوجنات LINUX-BOT.
 */
import axios from 'axios';
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

const fn = async (m, { conn, text, usedPrefix, command }) => {
  const react = async (emoji) => {
    try {
      await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    } catch {}
  };

  if (!text) {
    await react('❌');
    return m.reply(
      `🌐 *جلب مصدر موقع*\n\nالاستخدام:\n*${usedPrefix + command} <الرابط>*\n\nمثال:\n*${usedPrefix + command} https://example.com*`
    );
  }

  let url = text.trim();
  if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

  try {
    new URL(url);
  } catch {
    await react('❌');
    return m.reply('❌ الرابط غير صحيح.');
  }

  await react('⏳');
  await m.reply('⏳ جاري جلب مصدر الموقع...');

  try {
    const response = await axios.get(url, {
      timeout: 15000,
      headers: { 'User-Agent': 'Mozilla/5.0' },
      maxRedirects: 5,
      validateStatus: (s) => s < 400
    });

    const html = String(response.data);
    const sizeKB = (html.length / 1024).toFixed(1);
    let codeMessage = `🌐 *المصدر:* ${url}\n📦 *الحجم:* ${sizeKB} KB\n\n\`\`\`html\n${html.substring(0, 3800)}\`\`\``;
    if (html.length > 3800) {
      codeMessage += `\n\n⚠️ *الملف كبير، تم إرسال أول 3800 حرف فقط*\n📁 *الملف الكامل مرفق أدناه*`;
    }

    await conn.sendMessage(m.chat, { text: codeMessage }, { quoted: m });
    await conn.sendMessage(
      m.chat,
      {
        document: Buffer.from(html, 'utf-8'),
        mimetype: 'text/plain',
        fileName: `source_${Date.now()}.txt`,
        caption: `📎 *الملف الكامل*\n🌐 ${url}\n📦 ${sizeKB} KB`
      },
      { quoted: m }
    );

    await react('⚡');
  } catch (e) {
    await react('❌');
    if (e.response) {
      return m.reply(`❌ فشل جلب الصفحة: HTTP ${e.response.status}`);
    }
    m.reply('❌ ' + (e.message || 'خطأ غير معروف'));
  }
};

fn.command = ['سكرب'];
fn.tags = ['tools'];

export default adapt(fn, {
  command: 'سكرب',
  category: 'tools',
  description: 'جلب مصدر (كود HTML) لموقع'
});
