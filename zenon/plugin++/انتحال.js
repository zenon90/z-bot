/*
 * Zenitsu — Oracle
 https://whatsapp.com/channel/0029VbCWpX25EjxzFa9OQu2b
 * All rights reserved.
 */
// ح شخصية عضو: نبني رسالة مؤقتة فارغة، ثم نرسل تعديلاً (protocolMessage type 14)
// مع تمرير messageId = معرّف الرسالة المُقتبسة (stanzaId) حتى يعرضه واتساب كأنه
// تعديل على رسالة الشخص المُقتبس (ح). ثم نحذف الرسائل المؤقتة.
import legacy from '../utils/legacy.js';

const { adapt } = legacy;

const handler = async (m, { conn, text }) => {
  if (!m.quoted) {
    return m.reply(`⚠️ *خطأ*\n━━━━━━━━━━━━━━━━━\n📌 *رد على الشخص* الذي تريد ح شخصيته\n\n*مثال:*\n.fakemsg مرحبا أنا فلان`);
  }
  if (!text) {
    return m.reply(`⚠️ *خطأ*\n━━━━━━━━━━━━━━━━━\n📌 *اكتب النص* الذي تريد إرساله\n\n*مثال:*\n.fakemsg مرحبا أنا فلان`);
  }
  if (!m.isGroup) {
    return m.reply('❌ *هذا الأمر يعمل في المجموعات فقط*');
  }

  const stanzaId = m.quoted.id || (m.quoted.key && m.quoted.key.id);

  try {
    const tempId = await conn.relayMessage(
      m.chat,
      {
        extendedTextMessage: {
          text: '',
          contextInfo: { isGroupStatus: true }
        }
      },
      { quoted: m }
    );

    const tempId2 = await conn.relayMessage(
      m.chat,
      {
        protocolMessage: {
          key: { jid: m.chat, fromMe: true, id: tempId },
          type: 14,
          editedMessage: {
            extendedTextMessage: {
              text,
              contextInfo: { isGroupStatus: false }
            }
          }
        }
      },
      { messageId: stanzaId }
    );

    await new Promise((resolve) => setTimeout(resolve, 100));

    await Promise.allSettled([
      conn.sendMessage(m.chat, {
        delete: { remoteJid: m.chat, id: tempId, fromMe: true }
      }),
      conn.sendMessage(m.chat, {
        delete: { remoteJid: m.chat, id: tempId2, fromMe: true }
      })
    ]);
  } catch (e) {
    console.error('[HYDRA-fakemsg]', e);
    await m.reply(`❌ *خطأ:* ${e?.message || e}`);
  }
};

handler.help = ['fakemsg', 'ح'];
handler.tags = ['owner'];
handler.command = ['fakemsg', 'ح', 'انتحل'];
handler.owner = true;
handler.group = true;

export default adapt(handler, {
  command: 'ح',
  rowner: true,
  owner: true,
  group: true,
  desc: 'ح شخصية عضو بإرسال رسالة باسمه (رُد على رسالته ثم اكتب النص)',
  usage: '.ح <النص>'
});
