/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * منقول من LINUX-BOT / URANUS (calculator)
 */
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

const legacy = async (m, { text }) => {
  if (!text) {
    return m.reply('🧮 *الحاسبة*\n\nالاستخدام: `.حاسبة 2+2*3`');
  }

  const expr = String(text).replace(/[×xX]/g, '*').replace(/÷/g, '/').trim();

  if (!/^[0-9+\-*/(). %]+$/.test(expr)) {
    return m.reply('❌ تعبير غير مسموح. استخدم الأرقام والعمليات فقط.');
  }

  try {
    const result = Function('"use strict";return (' + expr + ')')();
    if (typeof result !== 'number' || !isFinite(result)) {
      throw new Error('نتيجة غير صالحة');
    }
    await m.reply(
      `🧮 *الحاسبة*\n` +
      `━━━━━━━━━━━━━━━━\n` +
      `➗ *المعادلة:* ${expr}\n` +
      `✅ *الناتج:* ${result}`
    );
  } catch {
    await m.reply('❌ تعبير رياضي غير صالح.');
  }
};

legacy.command = ['حاسبة'];
legacy.help = ['حاسبة <تعبير>'];
legacy.tags = ['tools'];

export default adapt(legacy, { command: 'حاسبة', category: 'tools', description: 'حاسبة حسابية سريعة' });
