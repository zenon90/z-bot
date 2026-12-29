/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * منقول من LINUX-BOT / URANUS (translate)
 */
import axios from 'axios';
import __req0 from '../utils/theme.js';
const { theme } = __req0;
import __req1 from '../utils/legacy.js';
const { adapt } = __req1;

const LANGUAGES = {
  ar: 'العربية', en: 'الإنجليزية', fr: 'الفرنسية', es: 'الإسبانية', de: 'الألمانية',
  it: 'الإيطالية', pt: 'البرتغالية', ru: 'الروسية', zh: 'الصينية', ja: 'اليابانية',
  ko: 'الكورية', tr: 'التركية', fa: 'الفارسية', ur: 'الأردية', hi: 'الهندية'
};

const legacy = async (m, { text, usedPrefix, command }) => {
  if (!text) {
    const langList = Object.entries(LANGUAGES).map(([code, name]) => `▸ ${code} : ${name}`).join('\n');
    return m.reply(theme.build([
      { type: 'title', text: '🌐 تـرجـمـة الـنـصـوص' },
      { type: 'divider' },
      { type: 'info', label: '📌 الاستخدام', value: `${usedPrefix}${command} [لغة] [النص]` },
      { type: 'spacer' },
      { type: 'line', text: '🌍 *اللغات المتاحة:*' },
      { type: 'line', text: langList },
      { type: 'divider' },
      { type: 'info', label: '📝 مثال', value: `${usedPrefix}${command} en السلام عليكم` }
    ]));
  }

  try {
    await m.react('⏳');

    const parts = text.trim().split(/\s+/);
    let targetLang = parts[0] ? parts[0].toLowerCase() : '';
    let translateText = parts.slice(1).join(' ');

    if (!LANGUAGES[targetLang] || !translateText) {
      targetLang = 'ar';
      translateText = text;
    }

    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(translateText)}`;
    const res = await axios.get(url, { timeout: 10000 });

    let translated = '';
    if (res.data && res.data[0]) {
      translated = res.data[0].map((item) => item[0]).join('');
    }
    if (!translated) throw new Error('فشلت الترجمة');

    await m.react('✅');

    const sourceLang = res.data[2] && res.data[2] !== targetLang ? LANGUAGES[res.data[2]] || res.data[2] : 'تلقائي';

    return m.reply(theme.build([
      { type: 'title', text: '🌐 نـتـيـجـة الـتـرجـمـة' },
      { type: 'divider' },
      { type: 'info', label: '📝 النص الأصلي', value: translateText.slice(0, 100) + (translateText.length > 100 ? '...' : '') },
      { type: 'info', label: `🔄 من ${sourceLang}`, value: `إلى ${LANGUAGES[targetLang]}` },
      { type: 'divider' },
      { type: 'line', text: '📖 *الترجمة:*' },
      { type: 'line', text: translated.slice(0, 500) + (translated.length > 500 ? '...' : '') }
    ]));
  } catch (e) {
    await m.react('❌');
    return m.reply(theme.build([
      { type: 'title', text: '❌ فـشـل الـتـرجـمـة' },
      { type: 'divider' },
      { type: 'line', text: '⚠️ ' + (e.message || 'حدث خطأ أثناء الترجمة') }
    ]));
  }
};

legacy.command = ['ترجم'];
legacy.help = ['ترجم [لغة] [نص]'];
legacy.tags = ['tools'];

export default adapt(legacy, { command: 'ترجم', category: 'tools', description: 'ترجمة النصوص بين اللغات' });
