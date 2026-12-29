/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 https://whatsapp.com/channel/0029Vb8ZUjKDJ6Gyl6ZCc00Q
 * All rights reserved.
 */
import fs from 'fs';
import __req0 from 'path';
const { join } = __req0;
import __req1 from '../haykala/elite.js';
const { eliteNumbers } = __req1;
import { jidDecode } from '@whiskeysockets/baileys';
import __req3 from '../utils/interactive.js';
const { sendButtons, quickReply } = __req3;

const decode = jid => (jidDecode(jid)?.user || jid.split('@')[0]) + '@s.whatsapp.net';
const botPath = join(import.meta.dirname, '../data', 'bot.txt');

function readState() {
    try {
        if (fs.existsSync(botPath)) return fs.readFileSync(botPath, 'utf8').trim();
    } catch (err) {
        console.error('فشل قراءة بنج البوت:', err.message);
    }
    return '[on]';
}

async function sendStateButtons(sock, jid, msg) {
    const current = readState();
    const statusText = current === '[on]' ? 'مُشغّل 🟢' : 'متوقف 🔴';
    const text = `بنج البوت الحالية: ${statusText}\n\nاختر من الأزرار:`;
    const buttons = [
        quickReply('bot on', '🟢 تشغيل'),
        quickReply('bot off', '🔴 إيقاف')
    ];

    try {
        return await sendButtons(sock, jid, {
            text,
            footer: '𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀',
            buttons,
            quoted: msg
        });
    } catch (err) {
        return sock.sendMessage(jid, { text: `${text}\n\n.bot on  |  .bot off` }, { quoted: msg });
    }
}

export default {
    command: 'bot',
    description: 'تشغيل أو إيقاف البوت مؤقتًا',
    usage: '.bot [on/off]',
    category: 'tools',

    async execute(sock, msg) {
        const jid = msg.key.remoteJid;
        const sender = decode(msg.key.participant || jid);
        const senderLid = sender.split('@')[0];

        if (!eliteNumbers.includes(senderLid)) {
            return await sock.sendMessage(jid, {
                text: '❗ لا تملك صلاحية استخدام هذا الأمر.'
            }, { quoted: msg });
        }

        const args = msg.args || [];

        if (!args[0]) {
            return await sendStateButtons(sock, jid, msg);
        }

        const action = args[0].toLowerCase();
        if (!['on', 'off'].includes(action)) {
            return await sendStateButtons(sock, jid, msg);
        }

        try {
            fs.writeFileSync(botPath, `[${action}]`);
            await sock.sendMessage(jid, {
                text: action === 'on' ? '✅ تم تشغيل البوت' : '⛔ تم إيقاف البوت'
            }, { quoted: msg });
            return await sendStateButtons(sock, jid, msg);
        } catch (err) {
            return await sock.sendMessage(jid, {
                text: 'حدث خطأ أثناء تحديث بنج البوت.'
            }, { quoted: msg });
        }
    }
};
