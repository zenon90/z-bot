/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 https://whatsapp.com/channel/0029Vb8ZUjKDJ6Gyl6ZCc00Q
 * All rights reserved.
 */
import __req0 from '../haykala/elite.js';
const { isElite } = __req0;
import { jidDecode } from '@whiskeysockets/baileys';

const decode = jid => (jidDecode(jid)?.user || jid.split('@')[0]) + '@s.whatsapp.net';

export default { command: 'kill', async execute(sock, msg) { const sender = decode(msg.key.participant || msg.key.remoteJid); const senderLid = sender.split('@')[0];

if (!isElite(senderLid)) {
        return await sock.sendMessage(msg.key.remoteJid, {
            text: '❌ لا تملك الصلاحية.'
        }, { quoted: msg });
    }

    await sock.sendMessage(msg.key.remoteJid, {
        text: '⛔ جاري ايقاف تشغيل البوت..'
    }, { quoted: msg });

    setTimeout(() => {
        process.exit(0);
    }, 1000);
}

};

