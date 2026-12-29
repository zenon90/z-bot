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
const modePath = join(process.cwd(), 'data', 'mode.txt');

function readMode() {
    try {
        if (fs.existsSync(modePath)) return fs.readFileSync(modePath, 'utf8').trim();
    } catch (err) {
        console.error('فشل قراءة وضع النخبة:', err.message);
    }
    return '[off]';
}

async function sendModeButtons(sock, jid, msg) {
    const current = readMode();
    const statusText = current === '[on]' ? 'مُفعّل 🟢' : 'متوقف 🔴';
    const text = `وضع النخبة الحالي: ${statusText}\n\nاختر من الأزرار:`;
    const buttons = [
        quickReply('مود on', '🟢 تشغيل'),
        quickReply('مود off', '🔴 إيقاف')
    ];

    try {
        return await sendButtons(sock, jid, {
            text,
            footer: '𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀',
            buttons,
            quoted: msg
        });
    } catch (err) {
        return sock.sendMessage(jid, { text: `${text}\n\n.مود on  |  .مود off` }, { quoted: msg });
    }
}

export default {
    command: 'مود',
    description: 'تفعيل أو إيقاف وضع النخبة',
    usage: '.مود [on/off]',
    category: 'tools',

    async execute(sock, msg) {
        try {
            const groupJid = msg.key.remoteJid;
            const sender = decode(msg.key.participant || groupJid);
            const senderLid = sender.split('@')[0];

            if (!eliteNumbers.includes(senderLid))
                return await sock.sendMessage(groupJid, { text: '❗ لا تملك صلاحية استخدام هذا الأمر.' }, { quoted: msg });

            const args = msg.args || [];

            if (!args[0]) {
                return await sendModeButtons(sock, groupJid, msg);
            }

            const newMode = args[0].toLowerCase();
            if (!['on', 'off'].includes(newMode)) {
                return await sendModeButtons(sock, groupJid, msg);
            }

            fs.writeFileSync(modePath, `[${newMode}]`);
            await sock.sendMessage(groupJid, {
                text: `✅ تم تغيير وضع النخبة إلى: [${newMode}]`
            }, { quoted: msg });
            return await sendModeButtons(sock, groupJid, msg);

        } catch (error) {
            console.error('❌ خطأ في أمر مود:', error);
            await sock.sendMessage(msg.key.remoteJid, {
                text: `❌ حدث خطأ أثناء تنفيذ الأمر:\n\n${error.message || error.toString()}`
            }, { quoted: msg });
        }
    }
};
