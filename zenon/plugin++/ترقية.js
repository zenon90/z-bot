/*
 * Zenitsu — Oracle
 https://whatsapp.com/channel/0029VbCWpX25EjxzFa9OQu2b
 * All rights reserved.
 */
// ترقية عضو إلى مشرف. متاحة لمشرفي المجموعة (و النخبة/المالك) فقط.
import __req0 from '../haykala/elite.js';
const { isElite } = __req0;

export default {
  command: 'ترقية',
  category: 'admin',
  description: 'ترقية عضو إلى مشرف. متاحة لمشرفي المجموعة والنخبة.',

  async execute(sock, msg, args = []) {
    const chatId = msg.key.remoteJid;

    if (!chatId.endsWith('@g.us')) {
      return sock.sendMessage(chatId, { text: '❌ هذا الأمر يعمل فقط في المجموعات.' }, { quoted: msg });
    }

    const sender = msg.key.participant || msg.key.remoteJid;

    let groupMetadata;
    try {
      groupMetadata = await sock.groupMetadata(chatId);
    } catch {
      return sock.sendMessage(chatId, { text: '❌ تعذّر جلب بيانات المجموعة.' }, { quoted: msg });
    }

    const isSenderAdmin = !!groupMetadata.participants.find((p) => p.id === sender)?.admin;
    if (!isElite(sender) && !isSenderAdmin) {
      return sock.sendMessage(chatId, { text: '❌ هذا الأمر مخصص لمشرفي المجموعة فقط.' }, { quoted: msg });
    }

    const mentioned = msg.message?.extendedTextMessage?.contextInfo?.mentionedJid;
    const contextParticipant = msg.message?.extendedTextMessage?.contextInfo?.participant;

    let target;
    if (mentioned?.length) {
      target = mentioned[0];
    } else if (contextParticipant) {
      target = contextParticipant;
    } else if (args[0]) {
      target = args[0].replace(/[^0-9]/g, '') + '@s.whatsapp.net';
    } else {
      return sock.sendMessage(
        chatId,
        { text: '❌ حدّد العضو المطلوب ترقيته (منشن / رد على رسالته / برقمه).' },
        { quoted: msg }
      );
    }

    const member = groupMetadata.participants.find((p) => p.id === target);
    if (!member) {
      return sock.sendMessage(chatId, { text: '❌ العضو غير موجود في المجموعة.' }, { quoted: msg });
    }

    if (member?.admin) {
      return sock.sendMessage(
        chatId,
        { text: '✅ العضو بالفعل مشرف!', mentions: [target] },
        { quoted: msg }
      );
    }

    try {
      await sock.groupParticipantsUpdate(chatId, [target], 'promote');
      return sock.sendMessage(
        chatId,
        { text: `✅ تم ترقية @${target.split('@')[0]} إلى مشرف!`, mentions: [target] },
        { quoted: msg }
      );
    } catch (error) {
      return sock.sendMessage(chatId, { text: `❌ فشل الترقية: ${error.message}` }, { quoted: msg });
    }
  }
};
