/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 https://whatsapp.com/channel/0029Vb8ZUjKDJ6Gyl6ZCc00Q
 * All rights reserved.
 */
export default {
    command: 'تست',
    description: 'اختبار البوت',
    usage: '.test',
    category: 'tools',    
    
    async execute(sock, msg) {
        try {
            const decoratedText = `𝐀𝐍𝐀𝐒𝐓𝐀𝐒𝐈𝐀 𝐈𝐒 𝐖𝐎𝐑𝐊𝐈𝐍𝐆`;
            await sock.sendMessage(msg.key.remoteJid, {
                text: decoratedText,
                mentions: [msg.key.participant || msg.key.remoteJid]
            }, { quoted: msg });
        } catch (error) {
            console.error('❌', 'Error executing test:', error);
            await sock.sendMessage(msg.key.remoteJid, {
                text: `❌ ${error.message || error.toString()}`
            }, { quoted: msg });
        }
    }
};