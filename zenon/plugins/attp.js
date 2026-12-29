/*
 * Zenitsu — Oracle
 * منقول من LINUX-BOT / URANUS (attp — animated text sticker)
 */
import __req0 from 'child_process';
const { spawn, exec } = __req0;
import __req1 from 'fs';
const { writeFileSync, unlinkSync, readFileSync, existsSync, mkdirSync } = __req1;
import __req2 from 'path';
const { join } = __req2;
import __req3 from 'util';
const { promisify } = __req3;
import webp from 'node-webpmux';
import crypto from 'crypto';
import __req4 from '../utils/legacy.js';
const { adapt } = __req4;
import FFMPEG from '../utils/ffmpeg.js';
import __req5 from '../utils/fonts.js';
const { boldFont } = __req5;

const execAsync = promisify(exec);

function escapeText(s) {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]')
    .replace(/%/g, '\\%')
    .replace(/,/g, '\\,');
}

function renderBlinkingVideo(text) {
  return new Promise((resolve, reject) => {
    const fontPath = boldFont() || (process.platform === 'win32'
      ? 'C:/Windows/Fonts/arialbd.ttf'
      : '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf');

    const safeText = escapeText(text);
    const safeFont = fontPath.replace(/\\/g, '/').replace(':', '\\:');

    const cycle = 0.3;
    const dur = 1.8;

    const drawRed = `drawtext=fontfile='${safeFont}':text='${safeText}':fontcolor=red:borderw=2:bordercolor=black@0.6:fontsize=56:x=(w-text_w)/2:y=(h-text_h)/2:enable='lt(mod(t\\,${cycle})\\,0.1)'`;
    const drawBlue = `drawtext=fontfile='${safeFont}':text='${safeText}':fontcolor=blue:borderw=2:bordercolor=black@0.6:fontsize=56:x=(w-text_w)/2:y=(h-text_h)/2:enable='between(mod(t\\,${cycle})\\,0.1\\,0.2)'`;
    const drawGreen = `drawtext=fontfile='${safeFont}':text='${safeText}':fontcolor=green:borderw=2:bordercolor=black@0.6:fontsize=56:x=(w-text_w)/2:y=(h-text_h)/2:enable='gte(mod(t\\,${cycle})\\,0.2)'`;

    const filter = `${drawRed},${drawBlue},${drawGreen}`;

    const args = [
      '-y', '-f', 'lavfi',
      '-i', `color=c=black:s=512x512:d=${dur}:r=20`,
      '-vf', filter,
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart+frag_keyframe+empty_moov',
      '-t', String(dur), '-f', 'mp4', 'pipe:1'
    ];

    const ff = spawn(FFMPEG, args);
    const chunks = [];
    const errors = [];
    ff.stdout.on('data', (d) => chunks.push(d));
    ff.stderr.on('data', (e) => errors.push(e));
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) return resolve(Buffer.concat(chunks));
      reject(new Error(Buffer.concat(errors).toString() || `ffmpeg exited with code ${code}`));
    });
  });
}

async function mp4ToWebpSticker(mp4Buffer) {
  const tmpDir = join(process.cwd(), 'tmp');
  if (!existsSync(tmpDir)) mkdirSync(tmpDir, { recursive: true });

  const inputPath = join(tmpDir, `attp_${Date.now()}.mp4`);
  const outputPath = join(tmpDir, `attp_${Date.now()}.webp`);

  writeFileSync(inputPath, mp4Buffer);

  const ffmpegCmd = `"${FFMPEG}" -y -i "${inputPath}" -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=#00000000,fps=15" -c:v libwebp -preset default -loop 0 -vsync 0 -pix_fmt yuva420p -quality 80 -compression_level 6 "${outputPath}"`;
  await execAsync(ffmpegCmd);

  const webpBuffer = readFileSync(outputPath);

  const img = new webp.Image();
  await img.load(webpBuffer);

  const json = {
    'sticker-pack-id': crypto.randomBytes(32).toString('hex'),
    'sticker-pack-name': '✧ 𝐇𝐘𝐃𝐑𝐀 ✧',
    'sticker-pack-publisher': '⚔️ 𝐑𝐀𝐕𝐄𝐍',
    emojis: ['⚔️', '✨']
  };
  const exifAttr = Buffer.from([0x49, 0x49, 0x2A, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x41, 0x57, 0x07, 0x00, 0x00, 0x00, 0x00, 0x00, 0x16, 0x00, 0x00, 0x00]);
  const jsonBuffer = Buffer.from(JSON.stringify(json), 'utf8');
  const exif = Buffer.concat([exifAttr, jsonBuffer]);
  exif.writeUIntLE(jsonBuffer.length, 14, 4);
  img.exif = exif;

  const finalBuffer = await img.save(null);

  try { unlinkSync(inputPath); } catch {}
  try { unlinkSync(outputPath); } catch {}

  return finalBuffer;
}

const legacy = async (m, { text, usedPrefix, command, conn }) => {
  if (!text) {
    return m.reply(
      `🎨 *✧ 𝐑𝐀𝐕𝐄𝐍 - ملصق نصي متحرك ✧*\n\n` +
      `📌 ${usedPrefix + command} <نص>\n` +
      `📌 مثال: ${usedPrefix + command} اهلا`
    );
  }

  await m.react('🎨');
  const statusMsg = await m.reply('🎨 *جاري إنشاء الملصق...* ⏳');

  try {
    const mp4Buffer = await renderBlinkingVideo(text);
    const stickerBuffer = await mp4ToWebpSticker(mp4Buffer);

    try { await conn.sendMessage(m.chat, { delete: statusMsg.key }); } catch {}

    await m.reply({ sticker: stickerBuffer });
    await m.react('✅');
  } catch (e) {
    console.error('[attp]', e);
    try { await m.react('❌'); } catch {}
    await m.reply(`❌ *فشل إنشاء الملصق*\n\n${(e.message || '').substring(0, 200)}`);
  }
};

legacy.command = ['attp'];
legacy.help = ['attp <نص>'];
legacy.tags = ['sticker'];

export default adapt(legacy, { command: 'attp', category: 'sticker', description: 'إنشاء ملصق نصي متحرك (ATTp)' });
