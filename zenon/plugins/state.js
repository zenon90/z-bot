/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 https://whatsapp.com/channel/0029Vb8ZUjKDJ6Gyl6ZCc00Q
 * All rights reserved.
 */
import { jidDecode } from '@whiskeysockets/baileys';

export default {
    command: 'بنج',
    category: 'tools',
    async execute(sock, msg) {
        try {
            const chatId = msg.key.remoteJid;

            const start = Date.now();
            const uptimeSeconds = process.uptime();
            const uptimeFormatted = new Date(uptimeSeconds * 1000).toISOString().substr(11, 8);
            const end = Date.now();
            const ping = end - start;

            const statusMessage = `🟢 *بنج البوت:*\n\n⏳ *السرعة:* ${ping}ms\n⏱️ *المدة:* ${uptimeFormatted}`;
            await sock.sendMessage(chatId, { text: statusMessage });

        } catch (error) {
            console.error('❌ خطأ في كود بنج البوت:', error);
            await sock.sendMessage(msg.key.remoteJid, { text: '❌ حدث خطأ أثناء جلب بنج البوت، حاول لاحقًا.' });
        }
    }
};