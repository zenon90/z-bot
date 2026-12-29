/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * معلومات قناة واتساب من رابط الدعوة — منقول من بلوجنات LINUX-BOT.
 */
import { generateWAMessageFromContent, prepareWAMessageMedia } from '@whiskeysockets/baileys';
import __req1 from '../utils/legacy.js';
const { adapt } = __req1;

const fn = async (m, { conn, text, usedPrefix, command }) => {
  const react = async (emoji) => {
    try {
      await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    } catch {}
  };

  if (!text) {
    await react('❌');
    return m.reply(
      `🕷️ *معلومات القناة*\n\nالاستخدام:\n*${usedPrefix + command} <رابط القناة>*`
    );
  }

  if (!text.includes('channel/')) {
    await react('❌');
    return m.reply('❌ رابط غير صحيح، تأكد من رابط القناة.');
  }

  const channelId = text.split('channel/')[1]?.split(/[/?]/)[0];
  if (!channelId) {
    await react('❌');
    return m.reply('❌ تعذر استخراج معرف القناة.');
  }

  await react('⏳');

  let res;
  try {
    res = await conn.newsletterMetadata('invite', channelId);
  } catch {
    await react('❌');
    return m.reply('⚠️ حدث خطأ أثناء جلب بيانات القناة.');
  }

  if (!res || !res.thread_metadata) {
    await react('❌');
    return m.reply('❌ لم يتم العثور على بيانات القناة.');
  }

  const meta = res.thread_metadata;
  const name = (meta.name && meta.name.text) || 'غير معروف';
  const description = (meta.description && meta.description.text) || 'لا يوجد';
  const subscribers = meta.subscribers_count || 'غير متاح';
  const verification = meta.verification === 'VERIFIED' ? 'مُحققة ✅' : 'غير مُحققة ❌';

  const previewUrl = meta.preview && meta.preview.direct_path
    ? `https://mmg.whatsapp.net${meta.preview.direct_path}`
    : null;

  let imgMsg = null;
  if (previewUrl) {
    try {
      imgMsg = await prepareWAMessageMedia(
        { image: { url: previewUrl } },
        { upload: conn.waUploadToServer }
      );
    } catch {}
  }

  const bodyText =
    `🕷️ *مـعـلـومـات الـقـنـاة*\n\n` +
    `📢 *الاسـم:* ${name}\n` +
    `🆔 *الـمـعـرف:* ${res.id}\n` +
    `👥 *الـمـشـتـركـيـن:* ${subscribers}\n` +
    `✅ *الـتـحـقـيـق:* ${verification}\n` +
    `📝 *الـوصـف:* ${description}`;

  const msg = generateWAMessageFromContent(
    m.chat,
    {
      viewOnceMessage: {
        message: {
          interactiveMessage: {
            body: { text: bodyText },
            footer: { text: '🕷️ HYDRA 🕷️' },
            header: imgMsg
              ? { hasMediaAttachment: true, imageMessage: imgMsg.imageMessage }
              : { hasMediaAttachment: false },
            nativeFlowMessage: {
              buttons: [
                {
                  name: 'cta_copy',
                  buttonParamsJson: JSON.stringify({
                    display_text: '📋 نسخ معرف القناة',
                    copy_code: res.id
                  })
                }
              ],
              messageParamsJson: ''
            }
          }
        }
      }
    },
    { userJid: conn.user && (conn.user.jid || conn.user.id), quoted: m }
  );

  await conn.relayMessage(m.chat, msg.message, { messageId: msg.key.id });
  await react('✅');
};

fn.command = ['قناه'];

export default adapt(fn, {
  command: 'قناه',
  category: 'tools',
  description: 'معلومات قناة واتساب من رابط الدعوة'
});
