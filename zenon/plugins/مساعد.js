/*
 * 🍷 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 | مساعد مطور 🍷
 * يشوف الملفات + ينشئ اكواد بهيكلتك
 */
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;
import fs from 'fs';
import path from 'path';

const userHistory = new Map();
const PLUGINS_DIR = './plugins'; // تقدر تغيره

function listFiles(dir = PLUGINS_DIR) {
  try {
    const files = fs.readdirSync(dir);
    return files.filter(f => f.endsWith('.js')).slice(0, 30);
  } catch { return []; }
}

const fn = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return conn.sendMessage(m.chat, {
      text: `┏━❀ *🍷 𝐇𝐘𝐃𝐑𝐀 - 𝐌𝐔𝐒𝐀𝐄𝐃 🍷* ❀━┓
┃
┃ 🍷 *اوامر المطور:*
┃
┃ ◦ \`${usedPrefix}مساعد الملفات\` - يشوف كل الملفات
┃ ◦ \`${usedPrefix}مساعد انشئ ملف اسمه كذا\`
┃ ◦ \`${usedPrefix}مساعد اكتب كود منيو\`
┃ ◦ \`${usedPrefix}مساعد مسح\`
┃
┗━❀ *𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 🍷* ❀━┛`
    }, { quoted: m });
  }

  if (text.toLowerCase() === 'مسح') {
    userHistory.delete(m.sender);
    return conn.sendMessage(m.chat, { text: `┏━❀ 🍷 ━┓\n┃ 🗑️ *تم مسح السياق*\n┗━❀ 🍷 ━┛` }, { quoted: m });
  }

  // امر رؤية الملفات
  if (text.toLowerCase().includes('الملفات') || text.toLowerCase() === 'files') {
    const files = listFiles();
    return conn.sendMessage(m.chat, {
      text: `┏━❀ *🍷 𝐅𝐈𝐋𝐄𝐒 𝐋𝐈𝐒𝐓 🍷* ❀━┓
┃
┃ 📁 *المجلد:* ${PLUGINS_DIR}
┃
${files.map(f => `┃ ◦ \`${f}\``).join('\n')}
┃
┃ *العدد:* ${files.length}
┗━❀ *𝐇𝐘𝐃𝐑𝐀 🍷* ❀━┛`
    }, { quoted: m });
  }

  await conn.sendMessage(m.chat, { react: { text: '🍷', key: m.key } });
  await conn.sendPresenceUpdate('composing', m.chat);

  const history = userHistory.get(m.sender) || [];
  const existingFiles = listFiles().join(', ');

  const messages = [
    {
      role: 'system',
      content: `انت 🍷 مساعد هايدرا المطور التابع لـ RAVEN

قوانينك الصارمة:
1. اسمك مساعد هايدرا، تستخدم ايموجي 🍷
2. عندك اطلاع على ملفات البوت الحالية: [${existingFiles}]
3. اذا طلب منك انشاء كود، لازم تنشئه بنفس هيكلة المستخدم هذه:

import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

const fn = async (m, { conn, text, usedPrefix, command }) => {
  // كودك هنا
};

fn.help = ['الاسم'];
fn.tags = ['التصنيف'];
fn.command = /^(الامر)$/i;

export default adapt(fn, { command: 'الامر', category: 'التصنيف', description: '...' });

4. اي كود ترسله لازم يكون داخل \`\`\`js ... \`\`\`
5. اذا قال "انشئ ملف اسمه X" اعطيه الكود كامل جاهز للنسخ
6. انت مطور محترف، كودك نظيف وبدون اخطاء
7. لا تذكر انك GPT`
    },
    ...history.slice(-10),
    { role: 'user', content: text }
  ];

  try {
    const response = await fetch('https://text.pollinations.ai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'openai', messages, temperature: 0.5 })
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    let reply = data.choices?.[0]?.message?.content;
    if (!reply) throw new Error('لا يوجد رد');

    history.push({ role: 'user', content: text });
    history.push({ role: 'assistant', content: reply });
    if (history.length > 20) history.splice(0, 2);
    userHistory.set(m.sender, history);

    const finalText = `┏━❀ *🍷 𝐇𝐘𝐃𝐑𝐀 - 𝐌𝐔𝐒𝐀𝐄𝐃 🍷* ❀━┓
┃
┃ ${reply.replace(/\n/g, '\n┃ ')}
┃
┗━❀ *𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 🍷* ❀━┛`;

    await conn.sendMessage(m.chat, { text: finalText }, { quoted: m });
    await conn.sendMessage(m.chat, { react: { text: '✅', key: m.key } });

  } catch (err) {
    await conn.sendMessage(m.chat, { react: { text: '❌', key: m.key } });
    await conn.sendMessage(m.chat, { text: `┏━❀ 🍷 ━┓\n┃ ❌ ${err.message}\n┗━❀ 🍷 ━┛` }, { quoted: m });
  } finally {
    try { await conn.sendPresenceUpdate('paused', m.chat); } catch {}
  }
};

fn.help = ['مساعد'];
fn.tags = ['ai'];
fn.command = /^(مساعد)$/i;

export default adapt(fn, {
  command: 'مساعد',
  category: 'ai',
  description: '🍷 مساعد مطور - يشوف الملفات وينشئ اكواد بهيكلتك'
});