/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * منقول من LINUX-BOT / URANUS (brat sticker)
 */
import axios from 'axios';
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;

const legacy = async (m, { text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(`❄️ *مثال:*\n${usedPrefix}${command} النص هنا`);
  }

  try {
    await m.react('⏳');

    const url = `https://api.siputzx.my.id/api/m/brat?text=${encodeURIComponent(text)}&delay=500`;
    const res = await axios.get(url, { responseType: 'arraybuffer', timeout: 30000 });
    const buffer = Buffer.from(res.data);

    await m.reply({ image: buffer, caption: `❄️ *${text}*` });
    await m.react('✅');
  } catch (error) {
    console.error('[brat]', error.message);
    await m.react('❌');
    await m.reply(`❄️ *Brat*\n\n⚠️ ${error.message}`);
  }
};

legacy.command = ['brat'];
legacy.help = ['brat <نص>'];
legacy.tags = ['sticker'];

export default adapt(legacy, { command: 'brat', category: 'sticker', description: 'إنشاء صورة برات من نص' });
