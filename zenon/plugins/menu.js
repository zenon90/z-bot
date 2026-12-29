/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 https://whatsapp.com/channel/0029Vb8ZUjKDJ6Gyl6ZCc00Q
 * All rights reserved.
 */
import __req0 from '../handlers/plugins.js';
const { getPlugins } = __req0;
import __req1 from '../utils/interactive.js';
const { sendInteractiveMenu, decorate } = __req1;
import fs from 'fs';
import path from 'path';

const BOT_EMOJI = '🍷';
const HEADER = `┏━❀ *${BOT_EMOJI} 𝐇𝐘𝐃𝐑𝐀 ${BOT_EMOJI}* ❀━┓\n`;
const FOOT = `\n┗━❀ *𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 ${BOT_EMOJI}* ❀━┛`;

const CATEGORY_ORDER = [
  'ai', 'download', 'sticker', 'media', 'game', 'group', 'admin',
  'zarf', 'owner', 'developer', 'tools', 'info', 'misc'
];

// ✅ أسماء الأقسام — كلها bold
const CATEGORY_LABELS = {
  ai: '𝐀𝐫𝐭𝐢𝐟𝐢𝐜𝐢𝐚𝐥 𝐈𝐧𝐭𝐞𝐥𝐥𝐢𝐠𝐞𝐧𝐜𝐞',
  download: '𝐃𝐨𝐰𝐧𝐥𝐨𝐚𝐝',
  sticker: '𝐒𝐭𝐢𝐜𝐤𝐞𝐫𝐬',
  media: '𝐌𝐞𝐝𝐢𝐚',
  game: '𝐆𝐚𝐦𝐞𝐬',
  group: '𝐆𝐫𝐨𝐮𝐩𝐬',
  admin: '𝐀𝐝𝐦𝐢𝐧𝐢𝐬𝐭𝐫𝐚𝐭𝐢𝐨𝐧',
  zarf: '𝐙𝐚𝐫𝐟 𝐓𝐨𝐨𝐥𝐬',
  owner: '𝐄𝐥𝐢𝐭𝐞 & 𝐎𝐰𝐧𝐞𝐫',
  developer: '𝐃𝐞𝐯𝐞𝐥𝐨𝐩𝐞𝐫𝐬',
  tools: '𝐆𝐞𝐧𝐞𝐫𝐚𝐥 𝐓𝐨𝐨𝐥𝐬',
  info: '𝐈𝐧𝐟𝐨𝐫𝐦𝐚𝐭𝐢𝐨𝐧',
  misc: '𝐌𝐢𝐬𝐜𝐞𝐥𝐥𝐚𝐧𝐞𝐨𝐮𝐬'
};

const CATEGORY_ALIASES = {
  ai: 'ai', download: 'download', downloader: 'download',
  sticker: 'sticker', media: 'media', game: 'game', group: 'group',
  admin: 'admin', zarf: 'zarf', owner: 'owner', developer: 'developer',
  tools: 'tools', info: 'info', misc: 'misc',
  'مساعدة': 'tools', 'عام': 'misc', example: 'tools'
};

// خريطة التصنيف — تبقى عربية (لترتيب الأوامر فقط)
const COMMAND_CATEGORY = {
  'لينو': 'ai', 'لينوكس': 'ai', lynox: 'ai', linux: 'ai',
  'تنزيل': 'download', 'تحميل': 'download', 'تيك': 'download',
  'انستا': 'download', apk: 'download', 'سبوتيفاي': 'download', 'ريلز': 'download',
  brat: 'sticker', attp: 'sticker', 'براند': 'sticker', 'ملصق': 'sticker', topng: 'sticker',
  'ع': 'media',
  'نرد': 'game', 'اكس': 'game',
  'شات': 'group', 'حظر': 'group', 'اعدادات': 'group', 'نسخ': 'group',
  'حذف': 'group', 'نسخة': 'group', icon: 'group', 'ربيهم': 'group',
  ids: 'group', jid: 'group',
  'ادمن': 'admin', 'ترقية': 'admin', 'خفض': 'admin', 'كتم': 'admin', 'قبول_الطلبات': 'admin',
  'عدد': 'zarf', 'بوم': 'zarf', 'طرد': 'zarf', 'هل': 'zarf', 'راقب': 'zarf',
  'زرف': 'zarf', 'فنش': 'zarf', 'عنصرية': 'zarf', 'فخ': 'zarf', 'تحرش': 'zarf',
  'طير': 'zarf', 'اورا': 'zarf',
  'نخبة': 'owner', 'خش': 'owner', 'مود': 'owner', 'اوت': 'owner',
  'بريفكس': 'owner', 'ريستارت': 'owner', kill: 'owner', 'كرش': 'owner',
  'تنظيف': 'owner', 'لينك': 'owner', 'ارسل': 'owner', 'بدل': 'owner',
  'بدلو': 'owner', 'ستايل': 'owner', 'انتحال': 'owner', '$': 'owner',
  'فرعي': 'owner', 'اذاعة': 'owner', 'اذاعه': 'owner', broadcast: 'owner',
  'باتش-اضافه': 'developer', 'باتش-حذف': 'developer', 'باتش-تعديل': 'developer',
  'باتش-اسم': 'developer', 'كشف': 'developer',
  'باتش-تراش-استرجاع': 'developer', 'باتش-تراش-استرجع': 'developer',
  'باتش-تراش-حذف': 'developer', 'باتش-تراش': 'owner', 'باتش': 'developer',
  'اسكربتي': 'developer', edit: 'developer',
  ping: 'tools', bot: 'tools', 'منشن': 'tools', 'تست': 'tools',
  'ازرار': 'tools', 'حاسبة': 'tools', 'سكرب': 'tools', 'ترجم': 'tools',
  'توثيق': 'tools', 'زخرف': 'tools', 'اوامر': 'tools',
  'يوزر-ثلاثي': 'tools', 'يوزر-رباعي': 'tools', 'يوزر-خماسي': 'tools',
  'يوزر-سداسي': 'tools', 'يوزر-سباعي': 'tools', 'يوزر-ثماني': 'tools',
  'وقف-صيد': 'tools',
  'مطور': 'info', 'قناه': 'info', lid: 'info', pfp: 'info', 'بنج': 'info'
};

function normalizeCategory(cat) {
  const key = String(cat || '').trim().toLowerCase();
  return CATEGORY_ALIASES[key] || 'misc';
}

function categoryOf(plugin) {
  const cmds = Array.isArray(plugin.command) ? plugin.command : [plugin.command];
  for (const c of cmds) {
    const mapped = COMMAND_CATEGORY[String(c)];
    if (mapped) return mapped;
  }
  return normalizeCategory(plugin.category);
}

function categoryLabel(key) {
  return CATEGORY_LABELS[key] || key;
}

function orderedKeys(categories) {
  const keys = Object.keys(categories);
  keys.sort((a, b) => {
    const ia = CATEGORY_ORDER.indexOf(a);
    const ib = CATEGORY_ORDER.indexOf(b);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });
  return keys;
}

function buildCategories() {
  const plugins = getPlugins();
  const categories = {};
  const seen = new Set();

  Object.values(plugins).forEach((plugin) => {
    if (!plugin || plugin.hidden) return;
    if (seen.has(plugin)) return;
    seen.add(plugin);

    const category = categoryOf(plugin);
    if (!categories[category]) categories[category] = [];

    // ✅ الأوامر تبقى عربية
    const cmds = Array.isArray(plugin.command) ? plugin.command : [plugin.command];
    let entry = '- ' + cmds.map((c) => '`' + c + '`').join(' - ');
    if (plugin.description) entry += '\n  الوصف: ```' + plugin.description + '```';

    categories[category].push(entry);
  });

  return categories;
}

function readImage(zarfData) {
  const candidates = [path.join(process.cwd(), 'image.jpeg')];
  if (zarfData && zarfData.media && zarfData.media.image) {
    candidates.push(path.join(process.cwd(), zarfData.media.image));
  }
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate)) return fs.readFileSync(candidate);
    } catch {}
  }
  return null;
}

export default {
  status: 'on',
  name: 'Bot Commands',
  command: ['اوامر'],
  category: 'tools',
  description: 'قائمة الأوامر بحسب الفئة',
  hidden: false,
  version: '3.1',

  async execute(sock, msg) {
    const jid = msg.key.remoteJid;

    try {
      const zarfData = (() => {
        try {
          return JSON.parse(fs.readFileSync(path.join(process.cwd(), 'zarf.json')));
        } catch {
          return null;
        }
      })();

      const categories = buildCategories();
      const keys = orderedKeys(categories);
      const image = readImage(zarfData);
      const rawArgs = (Array.isArray(msg.args) && msg.args.length ? msg.args : [])
        .map((a) => String(a));

      const resolveCategory = (raw) => {
        const value = raw.trim().toLowerCase();
        if (!value) return null;
        if (categories[value]) return value;
        for (const k of keys) {
          if (decorate(k).toLowerCase() === value) return k;
          if (String(categoryLabel(k)).trim().toLowerCase() === value) return k;
          if (decorate(categoryLabel(k)).toLowerCase() === value) return k;
        }
        return null;
      };

      const categorySelect = (buttonTitle) => [{
        name: 'single_select',
        buttonParamsJson: JSON.stringify({
          title: buttonTitle || '𝐂𝐡𝐨𝐨𝐬𝐞 𝐚 𝐜𝐚𝐭𝐞𝐠𝐨𝐫𝐲',
          sections: [{
            title: decorate('sections'),
            rows: keys.map((k) => ({
              title: decorate(categoryLabel(k)),
              description: `${categories[k].length} commands`,
              id: `اوامر ${k}`
            }))
          }]
        })
      }];

      const send = async (opts) => {
        try {
          return await sendInteractiveMenu(sock, jid, opts);
        } catch (err) {
          console.error('❌ Interactive send failed:', err && err.message ? err.message : err);
          if (opts.image) {
            return sock.sendMessage(jid, { image: opts.image, caption: opts.caption }, { quoted: msg });
          }
          return sock.sendMessage(jid, { text: opts.caption }, { quoted: msg });
        }
      };

      // ===== القائمة الرئيسية =====
      if (!rawArgs.length) {
        let caption = HEADER + `\n╭─── *𝐀𝐯𝐚𝐢𝐥𝐚𝐛𝐥𝐞 𝐂𝐚𝐭𝐞𝐠𝐨𝐫𝐢𝐞𝐬 ${BOT_EMOJI}:*\n`;
        for (const k of keys) caption += `│ ◦ \`${categoryLabel(k)}\` (${categories[k].length})\n`;
        caption += '╰──────────────\n\n𝐂𝐡𝐨𝐨𝐬𝐞 𝐚 𝐜𝐚𝐭𝐞𝐠𝐨𝐫𝐲 𝐟𝐫𝐨𝐦 𝐭𝐡𝐞 𝐥𝐢𝐬𝐭 👇' + FOOT;

        return await send({
          image,
          caption,
          footer: `𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 ${BOT_EMOJI}`,
          title: `${BOT_EMOJI} 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 𝐋𝐢𝐬𝐭`,
          buttons: categorySelect('𝐂𝐡𝐨𝐨𝐬𝐞 𝐚 𝐜𝐚𝐭𝐞𝐠𝐨𝐫𝐲'),
          quoted: msg
        });
      }

      // ===== قائمة قسم محدد =====
      const requested = resolveCategory(rawArgs.join(' '));
      if (!requested) {
        return sock.sendMessage(jid, {
          text: `❌ 𝐂𝐚𝐭𝐞𝐠𝐨𝐫𝐲 *${rawArgs.join(' ')}* 𝐧𝐨𝐭 𝐟𝐨𝐮𝐧𝐝.\nType \`.اوامر\` to see all categories.`
        }, { quoted: msg });
      }

      let caption = HEADER + `\n╭─❒ *${BOT_EMOJI} ${categoryLabel(requested)}*\n`;
      caption += categories[requested].join('\n') + '\n╰──' + FOOT;

      return await send({
        image,
        caption,
        footer: `𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀 ${BOT_EMOJI}`,
        title: `${BOT_EMOJI} ${categoryLabel(requested)}`,
        buttons: [
          { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '𝐁𝐚𝐜𝐤 𝐭𝐨 𝐌𝐞𝐧𝐮', id: 'اوامر' }) },
          ...categorySelect()
        ],
        quoted: msg
      });

    } catch (error) {
      console.error('❌ Menu Error:', error);
      try {
        await sock.sendMessage(jid, { text: '❌ 𝐄𝐫𝐫𝐨𝐫 𝐰𝐡𝐢𝐥𝐞 𝐠𝐞𝐧𝐞𝐫𝐚𝐭𝐢𝐧𝐠 𝐦𝐞𝐧𝐮.' }, { quoted: msg });
      } catch {}
    }
  }
};