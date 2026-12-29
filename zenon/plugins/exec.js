/*
⌁ 𝐇𝐘𝐃𝐑𝐀 ⌁
𝐑𝐀𝐕𝐄𝐍 𝐃𝐄𝐕
https://whatsapp.com/channel/0029Vb8ZUjKDJ6Gyl6ZCc00Q
*/

import __req0 from 'child_process';
const { exec } = __req0;
import __req1 from 'util';
const { promisify } = __req1;
import __req2 from '../haykala/elite.js';
const { isElite } = __req2;

const execAsync = promisify(exec);

export default {
    command: '$',
    description: 'تنفيذ أوامر النظام للمطور',
    usage: '.$ <الأمر>',
    category: 'owner',
    hidden: true,

    async execute(sock, msg) {
        try {
            const chatId = msg.key.remoteJid;

            const sender =
                msg.key.participant ||
                msg.participant ||
                msg.key.remoteJid;

            const senderNumber = sender
                .toString()
                .replace(/[@:].*/g, '');

            if (!isElite(senderNumber)) return;

            const body =
                msg.message?.conversation ||
                msg.message?.extendedTextMessage?.text ||
                '';

            if (!body.startsWith('.$')) return;

            const command = body.slice(2).trim();

            if (!command) {
                return await sock.sendMessage(
                    chatId,
                    {
                        text: '❗ اكتب الأمر بعد .$'
                    },
                    { quoted: msg }
                );
            }

            await sock.sendMessage(
                chatId,
                {
                    text: '⏳ جاري التنفيذ...'
                },
                { quoted: msg }
            );

            try {
                const { stdout, stderr } = await execAsync(command);

                const output =
                    stdout?.trim() ||
                    stderr?.trim() ||
                    '✅ تم تنفيذ الأمر بدون مخرجات.';

                await sock.sendMessage(
                    chatId,
                    {
                        text: output
                    },
                    { quoted: msg }
                );

            } catch (error) {
                const output =
                    error.stderr?.trim() ||
                    error.stdout?.trim() ||
                    error.message ||
                    '❌ حدث خطأ أثناء التنفيذ.';

                await sock.sendMessage(
                    chatId,
                    {
                        text: `❌ ${output}`
                    },
                    { quoted: msg }
                );
            }

        } catch (error) {
            console.error('❌ Exec Error:', error);

            await sock.sendMessage(
                msg.key.remoteJid,
                {
                    text: `❌ حدث خطأ:\n${error.message || error}`
                },
                { quoted: msg }
            );
        }
    }
};