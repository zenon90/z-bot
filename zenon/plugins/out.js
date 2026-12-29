import __req0 from '../haykala/elite.js';
const { eliteNumbers } = __req0;

export default {
  command: ['اوت'],
  description: 'إخراج البوت من المجموعة بأمر المطور.',
  category: 'DEVELOPER',

  async execute(sock, msg) {
    const jid = msg.key.remoteJid;

    // التأكد أن الأمر داخل مجموعة
    if (!jid.endsWith('@g.us')) {
      return await sock.sendMessage(
        jid,
        { text: '🚫 الأمر ده بيشتغل جوه الجروبات بس.' },
        { quoted: msg }
      );
    }

    const sender = msg.key.participant || msg.key.remoteJid;
    const senderNumber = sender.split('@')[0];

    // التحقق من المطور
    if (
      !eliteNumbers.includes(sender) &&
      !eliteNumbers.includes(senderNumber)
    ) {
      return await sock.sendMessage(
        jid,
        { text: '🚫 الأمر ده للمطور بس.' },
        { quoted: msg }
      );
    }

    // رد فعل
    await sock.sendMessage(jid, {
      react: {
        text: '🫡',
        key: msg.key,
      }
    });

    // رسالة المطور
    await sock.sendMessage(
      jid,
      {
        text: 'حاضر يا مطوري 🫡❤️'
      },
      { quoted: msg }
    );

    // انتظار بسيط قبل الخروج
    await new Promise(resolve => setTimeout(resolve, 1500));

    try {
      await sock.groupLeave(jid);
      console.log('✅ البوت خرج من المجموعة بأمر المطور.');
    } catch (err) {
      console.error('❌ فشل خروج البوت:', err);
    }
  }
};