export default {
  name: 'مطور',
  command: ['مطور'],
  category: 'INFO',
  description: '👑 إرسال بيانات المطور بشكل منسق',
  hidden: false,

  async execute(sock, msg) {
    try {
      const from = msg.key.remoteJid;

      // أولًا: رسالة المطور
      const message = `
📌 Welcome to 『 𝐇𝐘𝐃𝐑𝐀 』 Bot

╔═══════════════════════╗
║     👑 DEVELOPER CARD 👑
╠═══════════════════════╣
║ 🧾 Name     : 𝐑𝐀𝐕𝐄𝐍
║ 🎭 Alias    : 『 𝐇𝐘𝐃𝐑𝐀 』
║ 📱 Number   : +212726022964
║ 💻 Hobby    : Programming 👨‍💻
║ 🤖 Bot      : 𝐇𝐘𝐃𝐑𝐀 𝐁𝐎𝐓
╚═══════════════════════╝

هذه البيانات تُمثّل مطوّر البوت 𝐑𝐀𝐕𝐄𝐍 👨‍💻

للتواصل أو الدعم:
+212726022964

𝐇𝐘𝐃𝐑𝐀 𝐁𝐎𝐓 — برمجة وتطوير 𝐑𝐀𝐕𝐄𝐍

━━━━━━━━━━━━━━━━━━━

🔗 *للتواصل مع المطور:*
👉 https://wa.me/963949597160?text=مهتم+بخدماتك

━━━━━━━━━━━━━━━━━━━
`.trim();

      await sock.sendMessage(
        from,
        { text: message },
        { quoted: msg }
      );

      // ثانيًا: جهة الاتصال
      const vcard = `
BEGIN:VCARD
VERSION:3.0
FN:𝐑𝐀𝐕𝐄𝐍
TEL;waid=963949597160:212726022964
NOTE: مطوّر 𝐇𝐘𝐃𝐑𝐀 𝐁𝐎𝐓
END:VCARD`.trim();

      await sock.sendMessage(
        from,
        {
          contacts: {
            displayName: "𝐑𝐀𝐕𝐄𝐍",
            contacts: [{ vcard }]
          }
        },
        { quoted: msg }
      );

      // ثالثًا: تعليمات التواصل
      const instructionsText = `
┏━ ⧼ *تعليمات التواصل مع 𝐑𝐀𝐕𝐄𝐍* ⧽
┃
┃ ✅ *اقرأ قبل التواصل:*
┃
┃ 1️⃣ تواصل للأمور المهمة فقط.
┃ 2️⃣ أرسل كل ما تحتاجه برسالة واحدة.
┃ 3️⃣ ممنوع إرسال أوامر البوت.
┃
┗━ ⧼ *𝐇𝐘𝐃𝐑𝐀 𝐁𝐎𝐓* ⧽
`.trim();

      await sock.sendMessage(
        from,
        { text: instructionsText },
        { quoted: msg }
      );

    } catch (error) {
      console.error('❌ خطأ أثناء تنفيذ أمر مطور:', error);

      await sock.sendMessage(
        from,
        {
          text: `❌ حصل خطأ:\n${error.message || error.toString()}`
        },
        { quoted: msg }
      );
    }
  }
};