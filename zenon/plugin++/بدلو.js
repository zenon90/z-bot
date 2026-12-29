/*
 * Zenitsu — Oracle
 * استبدال نص في ملفات المشروع خارج مجلدات البلوجنات — للمالك فقط.
 * منقول من بلوجنات LINUX-BOT (بدلو$).
 */
import fs from 'fs';
import path from 'path';
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

const ROOT = path.join(import.meta.dirname, '..');

const EXCLUDED_DIRS = new Set([
  'node_modules', '.git', 'sessions', 'session', 'data', 'plugins', 'plugin++',
  'tmp', 'temp', '.cache'
]);
const EXCLUDED_FILES = new Set(['settings.js', 'zarf.json']);
const ALLOWED_EXT = new Set([
  '.js', '.mjs', '.cjs', '.json', '.txt', '.md', '.html', '.css', '.yml', '.yaml', '.xml', '.conf', '.ini'
]);

function collect(directory, files = []) {
  if (!fs.existsSync(directory)) return files;
  let entries;
  try {
    entries = fs.readdirSync(directory, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (EXCLUDED_DIRS.has(entry.name) || entry.name.startsWith('.')) continue;
      collect(full, files);
      continue;
    }
    if (!entry.isFile()) continue;
    if (EXCLUDED_FILES.has(entry.name)) continue;
    if (!ALLOWED_EXT.has(path.extname(entry.name).toLowerCase())) continue;
    files.push(full);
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
    return m.reply(`❌ اكتب القديم والجديد:\n${usedPrefix + command} القديم|الجديد`);
  }

  await m.reply(`⏳ جاري البحث خارج مجلدات البلوجنات...\n\nالقديم: ${oldText}\nالجديد: ${newText}`);

  try {
    const files = collect(ROOT);
    const changed = [];
    let replaced = 0;

    for (const filePath of files) {
      try {
        const content = fs.readFileSync(filePath, 'utf8');
        if (!content.includes(oldText)) continue;
        replaced += content.split(oldText).length - 1;
        fs.writeFileSync(filePath, content.split(oldText).join(newText), 'utf8');
        changed.push(path.relative(ROOT, filePath));
      } catch (e) {
        console.error(`❌ تعذر تعديل الملف ${filePath}:`, e);
      }
    }

    if (!changed.length) return m.reply(`ℹ️ لم يتم العثور على النص:\n\n${oldText}`);

    await m.reply(
      `✅ تم الاستبدال بنجاح\n\n📁 الملفات المعدلة: ${changed.length}\n🔁 عدد الاستبدالات: ${replaced}\n\n` +
      `${changed.map((f) => `• ${f}`).join('\n')}\n\n⚠️ أعد تشغيل البوت لتطبيق التغييرات.`
    );
  } catch (e) {
    console.error('❌ خطأ أثناء التعديل:', e);
    m.reply('❌ حدث خطأ: ' + e.message);
  }
};

fn.help = ['بدلو <النص القديم>|<النص الجديد>'];
fn.tags = ['owner', 'tools'];
fn.command = /^بدلو$/i;
fn.owner = true;

export default adapt(fn, {
  command: 'بدلو',
  category: 'owner',
  description: 'استبدال نص في ملفات المشروع خارج البلوجنات للمالك فقط'
});
