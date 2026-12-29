import __req0 from 'child_process';
const { exec } = __req0;
import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG = {
  maxDuration: 120,
  maxFileSizeMB: 50,
  downloadTimeout: 120000,
  tmpDir: os.tmpdir(),
};

function getTextFromMessage(m) {
  const msg = m.message || {};
  return msg.conversation
    || msg.extendedTextMessage?.text
    || msg.ephemeralMessage?.message?.extendedTextMessage?.text
    || '';
}

function normalize(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractQuery(text) {
  let t = normalize(text);
  const triggers = ['ريلز', 'ريليز', 'ربلز', 'ريليزات', 'ريلزات'];
  for (const trig of triggers) {
    if (t.startsWith(trig)) {
      t = t.slice(trig.length).trim();
      break;
    }
  }
  t = t.replace(/^(\.|!|\/|#|-)\s*/, '').trim();
  return t || 'viral';
}

function execPromise(cmd, timeoutMs = 120000) {
  return new Promise((resolve, reject) => {
    exec(cmd, { timeout: timeoutMs }, (err, stdout, stderr) => {
      if (err) return reject(err);
      resolve(stdout.trim());
    });
  });
}

// ─────────────────────────────────────────────
// البحث في TikTok عبر yt-dlp
// ─────────────────────────────────────────────
async function searchTikTok(query) {
  const safeQuery = query.replace(/"/g, '\\"');
  const cmd = `yt-dlp --no-playlist --flat-playlist --dump-json "ttsearch5:${safeQuery}" 2>/dev/null`;
  
  try {
    const out = await execPromise(cmd, 30000);
    const lines = out.split('\n').filter(Boolean);
    const videos = [];
    for (const line of lines) {
      try {
        const v = JSON.parse(line);
        if (v.id && v.title) {
          videos.push({
            id: v.id,
            title: v.title,
            url: v.webpage_url || `https://www.tiktok.com/@user/video/${v.id}`,
            uploader: v.uploader || v.channel || 'tiktok_user',
            source: 'TikTok',
          });
        }
      } catch {}
    }
    return videos;
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────
// البحث في YouTube Shorts (احتياطي)
// ─────────────────────────────────────────────
async function searchYoutubeShorts(query) {
  const safeQuery = (query + ' short').replace(/"/g, '\\"');
  const cmd = `yt-dlp --no-playlist --flat-playlist --dump-json "ytsearch5:${safeQuery}" 2>/dev/null`;
  
  try {
    const out = await execPromise(cmd, 30000);
    const lines = out.split('\n').filter(Boolean);
    const videos = [];
    for (const line of lines) {
      try {
        const v = JSON.parse(line);
        if (v.id && v.title) {
          videos.push({
            id: v.id,
            title: v.title,
            url: `https://www.youtube.com/shorts/${v.id}`,
            uploader: v.uploader || 'unknown',
            source: 'YouTube Shorts',
          });
        }
      } catch {}
    }
    return videos;
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────
// تحميل الفيديو
// ─────────────────────────────────────────────
async function downloadVideo(url, filePath) {
  const cmd = `yt-dlp -f "best[ext=mp4][filesize<50M]/best[filesize<50M]/best" --no-playlist --max-filesize ${CONFIG.maxFileSizeMB}M --no-warnings -o "${filePath}" "${url}" 2>&1`;
  await execPromise(cmd, CONFIG.downloadTimeout);
}

function pickRandom(videos) {
  if (!videos || videos.length === 0) return null;
  return videos[Math.floor(Math.random() * videos.length)];
}

// ─────────────────────────────────────────────
// تحميل وإرسال
// ─────────────────────────────────────────────
async function downloadAndSend(sock, jid, video, quoted) {
  const fileName = `reel-${Date.now()}.mp4`;
  const filePath = path.join(CONFIG.tmpDir, fileName);

  try {
    await downloadVideo(video.url, filePath);
  } catch (err) {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    throw new Error('فشل التحميل: ' + (err.message || ''));
  }

  if (!fs.existsSync(filePath)) {
    throw new Error('الملف لم يُنشأ بعد التحميل');
  }

  const stats = fs.statSync(filePath);
  if (stats.size > 60 * 1024 * 1024) {
    fs.unlinkSync(filePath);
    throw new Error('الفيديو أكبر من 60MB');
  }

  let videoBuffer;
  try {
    videoBuffer = fs.readFileSync(filePath);
  } catch (err) {
    fs.unlinkSync(filePath);
    throw new Error('فشل قراءة الملف: ' + err.message);
  }

  try {
    const icon = video.source === 'TikTok' ? '🎵' : '📺';
    const caption = `${icon} ${video.source}\n🎬 ${video.title}\n👤 @${video.uploader}\n🔗 ${video.url}`;
    await sock.sendMessage(jid, { video: videoBuffer, caption }, { quoted });
  } finally {
    try { fs.unlinkSync(filePath); } catch {}
  }
}

// ─────────────────────────────────────────────
// الأمر الرئيسي
// ─────────────────────────────────────────────
export default {
  command: 'ريلز',
  description: 'يجلب ريلز من TikTok (أو YouTube Shorts احتياطياً)',
  category: 'media',

  async execute(sock, m, args) {
    const jid = m.key?.remoteJid;
    const raw = getTextFromMessage(m);
    const query = extractQuery(raw) || (args && args.join(' ')) || 'viral';

    if (!query || query.trim().length < 2) {
      return await sock.sendMessage(jid, {
        text: '❌ اكتب اسم الريلز بعد الأمر\nمثال: .ريلز bmw'
      }, { quoted: m });
    }

    await sock.sendMessage(jid, {
      text: `⏳ جاري البحث في TikTok عن: *${query}*\nانتظر لحظة...`
    }, { quoted: m });

    try {
      // 🔥 TikTok أولاً
      let videos = await searchTikTok(query);
      let source = 'TikTok';

      // 📺 YouTube Shorts احتياطي
      if (!videos || videos.length === 0) {
        await sock.sendMessage(jid, {
          text: `⚠️ لم أجد في TikTok، جاري البحث في YouTube Shorts...`
        }, { quoted: m });
        
        videos = await searchYoutubeShorts(query);
        source = 'YouTube Shorts';
      }

      if (!videos || videos.length === 0) {
        return await sock.sendMessage(jid, {
          text: '❌ لم أجد نتائج في TikTok ولا YouTube. جرب كلمة مختلفة.'
        }, { quoted: m });
      }

      const video = pickRandom(videos);

      if (!video) {
        return await sock.sendMessage(jid, {
          text: '❌ لم أجد ريلز مناسب.'
        }, { quoted: m });
      }

      await sock.sendMessage(jid, {
        text: `✅ وجدت في ${source}: *${video.title}*\n⏬ جاري التحميل...`
      }, { quoted: m });

      await downloadAndSend(sock, jid, video, m);

    } catch (err) {
      console.error('ريلز error:', err);
      try {
        await sock.sendMessage(jid, {
          text: `❌ حدث خطأ.\n${err.message || ''}`
        }, { quoted: m });
      } catch (sendErr) {
        console.error('فشل إرسال رسالة الخطأ:', sendErr);
      }
    }
  }
};