/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * مثال على الأزرار التفاعلية (native flow) — منقول من بلوجنات LINUX-BOT
 * ومحول لاستخدام نظام الأزرار في هذا البوت (utils/interactive).
 */
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;
import __req1 from '../utils/interactive.js';
const { sendInteractiveMenu } = __req1;

const btns = [
  { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '👍 رد سريع', id: 'quick1' }) },
  { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: '👎 رد آخر', id: 'quick2' }) },
  { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: '🔗 رابط جوجل', url: 'https://google.com' }) },
  { name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: '📋 نسخ كود', copy_code: 'HYDRA-1234' }) },
  {
    name: 'single_select',
    buttonParamsJson: JSON.stringify({
      title: '📋 اختر',
      sections: [
        {
          title: 'قائمة',
          rows: [
            { id: 'row1', title: 'خيار 1', description: 'وصف الخيار الأول' },
            { id: 'row2', title: 'خيار 2', description: 'وصف الخيار الثاني' }
          ]
        }
      ]
    })
  }
];

const fn = async (m, { conn }) => {
  await sendInteractiveMenu(conn, m.chat, {
    caption: `hi, @${m.sender.split('@')[0]}`,
    footer: '𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀',
    buttons: btns,
    quoted: m
  });
};

fn.usage = ['ازرار'];
fn.category = 'example';
fn.command = ['ازرار'];

export default adapt(fn, {
  command: 'ازرار',
  category: 'example',
  description: 'مثال على الأزرار التفاعلية'
});
