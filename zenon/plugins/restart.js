/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 https://whatsapp.com/channel/0029Vb8ZUjKDJ6Gyl6ZCc00Q
 * All rights reserved.
 */
import __req0 from '../haykala/elite.js';
const { isElite } = __req0;
import { jidDecode } from '@whiskeysockets/baileys';
import chalk from 'chalk';

const decode = jid => (jidDecode(jid)?.user || jid.split('@')[0]) + '@s.whatsapp.net';

export default {
  command: 'ريستارت',
  description: 'إعادة تشغيل البوت (خاص بالنخبة فقط)',

  async execute(sock, msg) {
    try {
      const chatId = msg.key.remoteJid;
      const sender = decode(msg.key.participant || msg.participant || chatId);
      const senderLid = sender.split('@')[0];

      if (!(await isElite(senderLid))) {
        return await sock.sendMessage(chatId, {
          text: '🚫 عذراً، هذا الأمر متاح فقط للنخبة.'
        }, { quoted: msg });
      }

      await sock.sendMessage(chatId, {
        text: '🔄 جاري إعادة تشغيل البوت...'
      }, { quoted: msg });

      console.log(
        '\n' + chalk.bgYellow.black.bold('[ System ]'),
        '🔄',
        chalk.bgHex('#FFD700').black(' Bot restart initiated by elite member')
      );

      process.send?.('reset'); // For PM2 or process manager
      process.exit();

    } catch (error) {
      console.error('❌ خطأ أثناء إعادة التشغيل:', error);
      await sock.sendMessage(msg.key.remoteJid, {
        text: '❌ حدث خطأ أثناء تنفيذ الأمر.'
      }, { quoted: msg });
    }
  }
};