/*
 * Zenitsu — Oracle
 * استبدال نص داخل ملفات البلوجنات (plugins + plugin++) — للمالك فقط.
 * منقول من بلوجنات LINUX-BOT (بدل$).
 */
import fs from 'fs';
import path from 'path';
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

const ROOT = path.join(import.meta.dirname, '..');

function getJsFiles(directory) {
  const files = [];
  if (!fs.existsSync(directory)) return files;
  const entries = fs.readdirSync(directory, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...getJsFiles(full));
    else if (entry.isFile() && /\.(js|mjs|cjs)$/i.test(entry.name)) files.push(full);
  }
  return files;
}

const fn = async (m, { text, isOwner, usedPrefix, command }) => {
  if (!isOwner) return m.reply('❌ هذا الأمر مخصص للمالك فقط.');

  if (!text || !text.includes('|')) {
    return m.reply(
      `❌ الصيغة غير صحيحة.\n\n📌 الاستخدام:\n${usedPrefix + command} النص_القديم|النص_الجديد`
    );
  }

  const idx = text.indexOf('|');
  const oldText = text.slice(0, idx).trim();
  const newText = text.slice(idx + 1).trim();

  if (!oldText || !newText) {
    return m.reply(`❌ يجب كتابة النص القديم والجديد:\n${usedPrefix + command} القديم|الجديد`);
  }

  await m.reply(`⏳ جاري البحث عن النص داخل البلوجنات...\n\nالقديم: ${oldText}\nالجديد: ${newText}`);

  try {
    const files = [...getJsFiles(path.join(ROOT, 'plugins')), ...getJsFiles(path.join(ROOT, 'plugin++'))];
    const changed = [];

    for (const filePath of files) {
      try {
        const content = fs.readFileSync(filePath, 'utf8');
        if (!content.includes(oldText)) continue;
        fs.writeFileSync(filePath, content.split(oldText).join(newText), 'utf8');
        changed.push(path.relative(ROOT, filePath));
      } catch (e) {
        console.error(`❌ تعذر تعديل الملف ${filePath}:`, e);
      }
    }

    if (!changed.length) return m.reply(`ℹ️ لم يتم العثور على النص:\n\n${oldText}`);

    await m.reply(
      `✅ تم الاستبدال بنجاح\n\n📁 عدد الملفات المعدلة: ${changed.length}\n\n` +
      `${changed.map((f) => `• ${f}`).join('\n')}\n\n⚠️ قد تحتاج إعادة تشغيل البوت لتطبيق التغييرات.`
    );
  } catch (e) {
    console.error('❌ خطأ أثناء التعديل:', e);
    m.reply('❌ حدث خطأ أثناء تعديل الملفات: ' + e.message);
  }
};

fn.help = ['بدل <النص القديم>|<النص الجديد>'];
fn.tags = ['owner', 'tools'];
fn.command = /^بدل$/i;
fn.owner = true;

export default adapt(fn, {
  command: 'بدل',
  category: 'owner',
  description: 'استبدال نص داخل ملفات البلوجنات للمالك فقط'
});
