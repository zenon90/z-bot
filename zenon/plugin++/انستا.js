/*
 * Zenitsu — Oracle
 * تحميل من إنستقرام عبر yt-dlp — منقول من بلوجنات LINUX-BOT.
 * يثبّت yt-dlp تلقائياً عند أول استخدام (يتطلب اتصال إنترنت و ffmpeg).
 */
import __req0 from 'child_process';
const { exec } = __req0;
import __req1 from 'util';
const { promisify } = __req1;
import __req2 from 'path';
const { join } = __req2;
import __req3 from 'os';
const { tmpdir } = __req3;
import __req4 from 'fs';
const { existsSync, unlinkSync, statSync, chmodSync } = __req4;
import os from 'os';
import __req5 from '../utils/legacy.js';
const { adapt } = __req5;

const execAsync = promisify(exec);

let ytDlpPath = null;
let installPromise = null;

function getPlatform() {
  const arch = os.arch();
  const platform = os.platform();
  const archMap = {
    x64: 'amd64', x86_64: 'amd64', amd64: 'amd64',
    arm64: 'arm64', aarch64: 'arm64',
    armv7l: 'armv7l', armv6l: 'armv6l',
    i386: 'i386', i686: 'i386', x86: 'i386'
  };
  return { arch: archMap[arch] || 'amd64', platform };
}

async function ensureYtDlp(conn, chat) {
  if (ytDlpPath) return ytDlpPath;
  if (installPromise) return installPromise;

  installPromise = (async () => {
    const { arch, platform } = getPlatform();
    const bin = join(tmpdir(), platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp');

    if (existsSync(bin)) {
      ytDlpPath = bin;
      return bin;
    }

    const urls = {
      linux: {
        amd64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux',
        arm64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_aarch64',
        armv7l: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_linux_armv7l'
      },
      darwin: { default: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos' },
      win32: { default: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe' }
    };
    const url =
      (urls[platform] && (urls[platform][arch] || urls[platform].default)) ||
      urls.linux[arch] ||
      urls.linux.amd64;

    try {
      await conn.sendMessage(chat, { text: '📥 جاري تحميل أداة yt-dlp لأول مرة...' });
    } catch {}

    const dlCmd = platform === 'win32'
      ? `powershell -Command "Invoke-WebRequest -Uri '${url}' -OutFile '${bin}'"`
      : `curl -L "${url}" -o "${bin}" || wget -O "${bin}" "${url}"`;

    try {
      await execAsync(dlCmd, { timeout: 180000 });
      if (platform !== 'win32') chmodSync(bin, 0o755);
      ytDlpPath = bin;
      return bin;
    } catch (e) {
      installPromise = null;
      throw new Error('فشل تثبيت yt-dlp: ' + e.message);
    }
  })();

  return installPromise;
}

const fn = async (m, { conn, text, usedPrefix, command }) => {
  const react = async (emoji) => {
    try {
      await conn.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    } catch {}
  };

  if (!text) {
    await react('❌');
    return m.reply(`📸 *إنستقرام*\n\nالاستخدام:\n*${usedPrefix + command} <رابط>*`);
  }

  if (!text.includes('instagram.com') && !text.includes('instagr.am')) {
    await react('❌');
    return m.reply('❌ الرابط ليس من إنستقرام.');
  }

  await react('⏳');
  const status = await conn.sendMessage(m.chat, { text: '📸 جاري التحميل...' }, { quoted: m });
  let outputPath;

  try {
    const bin = await ensureYtDlp(conn, m.chat);
    outputPath = join(tmpdir(), `ig_${Date.now()}.mp4`);
    const cmd = `"${bin}" "${text}" -o "${outputPath}" -f "bestvideo+bestaudio/best" --merge-output-format mp4 --no-playlist --no-warnings`;
    await execAsync(cmd, { timeout: 180000 });

    if (!existsSync(outputPath)) throw new Error('الملف غير موجود');

    const size = statSync(outputPath).size;
    const fileSize = (size / 1048576).toFixed(2);

    try { await conn.sendMessage(m.chat, { delete: status.key }); } catch {}

    if (size < 100 * 1048576) {
      await conn.sendMessage(
        m.chat,
        { video: { url: outputPath }, caption: `✅ *تم التحميل*\n📦 *الحجم:* ${fileSize} MB` },
        { quoted: m }
      );
    } else {
      await conn.sendMessage(
        m.chat,
        {
          document: { url: outputPath },
          mimetype: 'video/mp4',
          fileName: `instagram_${Date.now()}.mp4`,
          caption: `✅ *تم التحميل*\n📦 *الحجم:* ${fileSize} MB`
        },
        { quoted: m }
      );
    }

    await react('✅');
  } catch (e) {
    console.error('[IG]', e.message);
    try { await conn.sendMessage(m.chat, { delete: status.key }); } catch {}
    await react('❌');
    m.reply(`❌ فشل التحميل: ${e.message}`);
  } finally {
    if (outputPath) setTimeout(() => { try { unlinkSync(outputPath); } catch {} }, 5000);
  }
};

fn.command = ['انستا', 'انستقرام', 'ig', 'instagram'];
fn.tags = ['downloader'];

export default adapt(fn, {
  command: 'انستا',
  category: 'downloader',
  description: 'تحميل فيديو إنستقرام (يتطلب yt-dlp)'
});
