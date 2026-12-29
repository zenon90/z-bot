/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * تغيير ستايل رسائل رفض الصلاحيات (cart / preview / image).
 * منقول من بلوجنات LINUX-BOT ومربوط بنظام الرفض في utils/reader.js.
 */
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;
import __req1 from '../utils/reader.js';
const { getDfailStyle, setDfailStyle } = __req1;

const aliases = {
  cart: 'cart',
  عربة: 'cart',
  عربيه: 'cart',
  سلة: 'cart',
  سله: 'cart',
  preview: 'preview',
  معاينة: 'preview',
  معاينه: 'preview',
  image: 'image',
  صورة: 'image',
  صوره: 'image'
};

const fn = async (m, { text, args, usedPrefix, command }) => {
  const arg = String(args[0] || text || '').toLowerCase().trim();

  if (!arg) {
    const current = getDfailStyle();
    return m.reply(
      `🎨 *ستايل رفض الصلاحيات*\n\nالحالي: *${current}*\n\n` +
      `• ${usedPrefix + command} cart   › عربة تسوق\n` +
      `• ${usedPrefix + command} preview › معاينة رابط بصورة\n` +
      `• ${usedPrefix + command} image  › صورة بكابشن`
    );
  }

  const style = aliases[arg];
  if (!style) return m.reply('❌ اختر واحد من: *cart* | *preview* | *image*');

  setDfailStyle(style);
  m.reply(`✅ تم تغيير ستايل رفض الصلاحيات إلى *${style}*`);
};

fn.help = ['ستايل'];
fn.tags = ['owner'];
fn.command = /^(ستايل|style)$/i;
fn.owner = true;

export default adapt(fn, {
  command: 'ستايل',
  category: 'owner',
  description: 'تغيير ستايل رسائل رفض الصلاحيات (cart/preview/image)'
});
