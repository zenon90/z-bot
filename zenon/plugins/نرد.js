/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * منقول من LINUX-BOT / URANUS (dice game)
 */
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

const FACES = ['', '1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣'];

const legacy = async (m) => {
  const n = Math.floor(Math.random() * 6) + 1;
  const text =
    `🎲 *لعبة النرد*\n` +
    `━━━━━━━━━━━━━━━━\n` +
    `النتيجة: ${FACES[n]}\n` +
    `الرقم: *${n}*`;

  await m.reply(text);
};

legacy.command = ['نرد'];
legacy.help = ['نرد'];
legacy.tags = ['game'];

export default adapt(legacy, { command: 'نرد', category: 'game', description: 'رمي النرد والحصول على رقم عشوائي' });
