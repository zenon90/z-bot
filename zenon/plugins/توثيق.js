/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 * توثيق الرقم (صورة تحقق ACTIVE/BANNED) عبر ffmpeg — منقول من بلوجنات LINUX-BOT.
 * يتطلّب تثبيت ffmpeg + خطوط (fonts-dejavu) على الاستضافة.
 */
import __req0 from 'child_process';
const { spawn } = __req0;
import FFMPEG from '../utils/ffmpeg.js';
import __req1 from '../utils/fonts.js';
const { boldFont: sharedBoldFont } = __req1;
import __req2 from 'fs';
const { existsSync, mkdirSync, writeFileSync, unlinkSync, readFileSync } = __req2;
import __req3 from 'path';
const { join } = __req3;
import __req4 from 'os';
const { tmpdir } = __req4;
import __req5 from '../utils/legacy.js';
const { adapt } = __req5;

const BG_URL = 'https://files.catbox.moe/6je8ja.jpg';
const CHANNEL = '120363430216340151@newsletter';
const COUNT_FILE = './tawtheeq-count.json';

const ACCENT_CYAN = '0x00E5FF';
const ACCENT_GREEN = '0x00FFA3';
const ACCENT_RED = '0xFF4D6D';
const BRAND = 'LYNOX';

function digits(v = '') {
  return String(v).replace(/[^0-9]/g, '');
}

function nextCount() {
  let n = 0;
  try {
    if (existsSync(COUNT_FILE)) n = JSON.parse(readFileSync(COUNT_FILE, 'utf8')).n || 0;
  } catch {}
  n += 1;
  writeFileSync(COUNT_FILE, JSON.stringify({ n }));
  return n;
}

function splitNum(num) {
  let cc = '1';
  let rest = String(num || '');
  if (!rest) return { cc: '---', rest: 'unknown', shown: 'unknown' };
  if (rest.startsWith('222')) { cc = '222'; rest = rest.slice(3); }
  else if (rest.startsWith('212')) { cc = '212'; rest = rest.slice(3); }
  else if (rest.startsWith('966')) { cc = '966'; rest = rest.slice(3); }
  else if (rest.startsWith('971')) { cc = '971'; rest = rest.slice(3); }
  else if (rest.startsWith('20')) { cc = '20'; rest = rest.slice(2); }
  else if (rest.length > 9) { cc = rest.slice(0, rest.length - 9); rest = rest.slice(-9); }
  rest = rest.replace(/(\d{2,3})(?=\d)/g, '$1 ').trim();
  return { cc, rest, shown: '+' + cc + ' ' + rest };
}

function jidToNumber(jid = '') {
  const id = String(jid).split('@')[0].split(':')[0];
  if (/^\d{8,}$/.test(id)) return id;
  return '';
}

function wrapText(text, max = 28) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (next.length > max) { if (cur) lines.push(cur); cur = w; } else cur = next;
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 4);
}

function boldFont() {
  return sharedBoldFont() || [
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-BoldOblique.ttf',
    'C:\\Windows\\Fonts\\arialbd.ttf',
    'C:\\Windows\\Fonts\\arial.ttf'
  ].find((f) => existsSync(f));
}

function esc(text) {
  return String(text).replace(/\\/g, '\\\\').replace(/:/g, '\\:');
}

async function saveBg(bg) {
  const res = await fetch(BG_URL);
  const buf = Buffer.from(await res.arrayBuffer());
  writeFileSync(bg, buf);
}

async function resolveTarget(conn, m, text) {
  const raw = String(text || '').trim();
  const mention = (m.mentionedJid || [])[0];
  if (mention) return { jid: mention, user: raw.replace(/^@/, '') || mention };
  if (m.quoted && m.quoted.sender) return { jid: m.quoted.sender, user: raw.replace(/^@/, '') || 'quoted' };

  const num = digits(raw);
  if (num.length >= 8) return { jid: num + '@s.whatsapp.net', user: num };

  const user = raw.replace(/^@/, '').replace(/\s+/g, '');
  if (!user) return null;

  if (m.isGroup) {
    try {
      const meta = await conn.groupMetadata(m.chat);
      const found = (meta.participants || []).find((p) => {
        const name = String(p.name || p.notify || p.id || '').toLowerCase();
        return name.includes(user.toLowerCase()) || String(p.id).includes(user);
      });
      if (found && found.id) return { jid: found.id, user };
    } catch {}
  }
  return { jid: user + '@s.whatsapp.net', user };
}

async function getPhone(conn, jid) {
  let phone = jidToNumber(jid);
  if (phone) return phone;
  try {
    if (conn.signalRepository?.lidMapping?.getPNForLID) {
      const pn = await conn.signalRepository.lidMapping.getPNForLID(jid);
      phone = jidToNumber(pn);
      if (phone) return phone;
    }
  } catch {}
  try {
    const [wa] = await conn.onWhatsApp(jid);
    phone = jidToNumber(wa?.jid || wa?.lid || '');
    if (phone) return phone;
  } catch {}
  return '';
}

function hyp(a, b) { return `sqrt((${a})*(${a})+(${b})*(${b}))`; }

function roundedAlphaExpr(w, h, r, insideA = 255, outsideA = 0) {
  const xr = w - r, yr = h - r;
  const tl = `lte(${hyp(`${r}-X`, `${r}-Y`)},${r})`;
  const tr = `lte(${hyp(`X-${xr}`, `${r}-Y`)},${r})`;
  const bl = `lte(${hyp(`${r}-X`, `Y-${yr}`)},${r})`;
  const br = `lte(${hyp(`X-${xr}`, `Y-${yr}`)},${r})`;
  return (
    `if(lt(X,${r}),` +
    `if(lt(Y,${r}),if(${tl},${insideA},${outsideA}),` +
    `if(gte(Y,${yr}),if(${bl},${insideA},${outsideA}),${insideA})),` +
    `if(gte(X,${xr}),` +
    `if(lt(Y,${r}),if(${tr},${insideA},${outsideA}),` +
    `if(gte(Y,${yr}),if(${br},${insideA},${outsideA}),${insideA})),` +
    `${insideA}))`
  );
}

function roundedLavfi(w, h, r, alphaVal, color = 'black') {
  const expr = roundedAlphaExpr(w, h, r, alphaVal, 0);
  return `color=c=${color}:s=${w}x${h}:d=1:r=1,format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='${expr}'`;
}

const handler = async (m, { conn, text, usedPrefix }) => {
  const target = await resolveTarget(conn, m, text);
  if (!target) {
    return m.reply(
      '📇 *توثيق رقم*\n\nرد على رسالة، أو منشن، أو اكتب الرقم:\n' +
      `${usedPrefix}توثيق 201156388719`
    );
  }

  const font = boldFont();
  if (!font) {
    return m.reply('⚠️ لم يتم العثور على خط. ثبّت ffmpeg + الخطوط:\nsudo apt install ffmpeg fonts-dejavu');
  }

  await conn.sendMessage(m.chat, { react: { text: '⏳', key: m.key } }).catch(() => {});

  const phone = await getPhone(conn, target.jid);

  let exists = false;
  try {
    const [wa] = await conn.onWhatsApp(target.jid);
    exists = !!(wa && wa.exists);
  } catch {}

  const banned = !exists;
  const shown = phone ? splitNum(phone).shown : '@' + target.user;
  const { cc, rest } = phone ? splitNum(phone) : { cc: '@', rest: target.user };
  const statusLines = wrapText(
    banned ? shown + ' is banned from using whatsapp'
           : shown + ' is not banned from using whatsapp',
    26
  );

  const dir = join(tmpdir(), 'lynox-tawtheeq');
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const bg = join(dir, 'bg.jpg');
  const png = join(dir, (phone || target.user) + '.png');

  try {
    await saveBg(bg);

    const ccDisplay = /^\d+$/.test(cc) ? '+' + cc : cc;
    const restLen = String(rest).length;
    const numFont = restLen <= 10 ? 58 : restLen <= 13 ? 50 : 42;
    const numY = Math.round(795 - numFont / 2);

    const statusColor = banned ? ACCENT_RED : ACCENT_GREEN;
    const statusLabel = banned ? 'BANNED' : 'ACTIVE';

    const IMG_R = 60;

    const CARD_W = 900, CARD_H = 220, CARD_R = 34;
    const CARD_X = 90, CARD_Y = 690;

    const BADGE_W = 224, BADGE_H = 58, BADGE_R = 29;
    const BADGE_X = Math.round((1080 - BADGE_W) / 2);
    const BADGE_Y = 1224;
    const B_BD = 3;

    const NEXT_W = 320, NEXT_H = 84, NEXT_R = 42;
    const NEXT_X = Math.round((1080 - NEXT_W) / 2);
    const NEXT_Y = 1362;
    const N_BD = 3;

    const imgAlpha = roundedAlphaExpr(1080, 1920, IMG_R, 255, 0);

    const cardInput = roundedLavfi(CARD_W, CARD_H, CARD_R, 150, 'black');
    const badgeBorder = roundedLavfi(BADGE_W, BADGE_H, BADGE_R, 240, statusColor);
    const badgeFill = roundedLavfi(BADGE_W - B_BD * 2, BADGE_H - B_BD * 2, BADGE_R - B_BD, 190, 'black');
    const nextBorder = roundedLavfi(NEXT_W, NEXT_H, NEXT_R, 240, ACCENT_CYAN);
    const nextFill = roundedLavfi(NEXT_W - N_BD * 2, NEXT_H - N_BD * 2, NEXT_R - N_BD, 190, 'black');

    const bgChain = [
      'scale=1080:1920:force_original_aspect_ratio=increase',
      'crop=1080:1920',
      'drawbox=x=0:y=0:w=1080:h=1920:color=black@0.58:t=fill',
      'drawbox=x=0:y=0:w=1080:h=420:color=black@0.35:t=fill',
      'drawbox=x=0:y=1480:w=1080:h=440:color=black@0.35:t=fill',
      `drawbox=x=490:y=110:w=100:h=4:color=${ACCENT_CYAN}@0.95:t=fill`
    ].join(',');

    const statusDraw = statusLines.map(
      (line, i) =>
        `drawtext=fontfile='${font}':text='${esc(line)}':fontcolor=white:fontsize=30:borderw=2:bordercolor=black@0.55:x=(w-text_w)/2:y=${990 + i * 48}`
    );

    const overlayContent = [
      `drawtext=fontfile='${font}':text='${BRAND}':fontcolor=white:fontsize=58:borderw=2:bordercolor=black@0.6:x=(w-text_w)/2:y=150`,
      'drawbox=x=340:y=248:w=400:h=1:color=white@0.35:t=fill',
      `drawtext=fontfile='${font}':text='VERIFICATION  SYSTEM':fontcolor=white@0.9:fontsize=22:x=(w-text_w)/2:y=272`,
      `drawtext=fontfile='${font}':text='CODE':fontcolor=${ACCENT_CYAN}:fontsize=20:x=120:y=712`,
      `drawtext=fontfile='${font}':text='${esc(ccDisplay)}':fontcolor=white:fontsize=56:borderw=2:bordercolor=black@0.5:x=120:y=${795 - 28}`,
      'drawbox=x=320:y=690:w=2:h=220:color=white@0.45:t=fill',
      `drawtext=fontfile='${font}':text='NUMBER':fontcolor=${ACCENT_CYAN}:fontsize=20:x=360:y=712`,
      `drawtext=fontfile='${font}':text='${esc(rest)}':fontcolor=white:fontsize=${numFont}:borderw=2:bordercolor=black@0.5:x=360:y=${numY}`,
      ...statusDraw,
      `drawtext=fontfile='${font}':text='${statusLabel}':fontcolor=${statusColor}:fontsize=30:borderw=2:bordercolor=black@0.55:x=(w-text_w)/2:y=${BADGE_Y + 14}`,
      `drawtext=fontfile='${font}':text='NEXT':fontcolor=${ACCENT_CYAN}:fontsize=28:x=(w-text_w)/2:y=${NEXT_Y + 28}`
    ].join(',');

    const filterComplex =
      `[0:v]${bgChain}[bg];` +
      `[bg][1:v]overlay=x=${CARD_X}:y=${CARD_Y}[bgCard];` +
      `[bgCard][2:v]overlay=x=${BADGE_X}:y=${BADGE_Y}[bgBadgeB];` +
      `[bgBadgeB][3:v]overlay=x=${BADGE_X + B_BD}:y=${BADGE_Y + B_BD}[bgBadgeF];` +
      `[bgBadgeF][4:v]overlay=x=${NEXT_X}:y=${NEXT_Y}[bgNextB];` +
      `[bgNextB][5:v]overlay=x=${NEXT_X + N_BD}:y=${NEXT_Y + N_BD}[bgNextF];` +
      `[bgNextF]${overlayContent},format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='${imgAlpha}'[out]`;

    await new Promise((resolve, reject) => {
      const p = spawn(FFMPEG, [
        '-y',
        '-loop', '1', '-i', bg,
        '-f', 'lavfi', '-i', cardInput,
        '-f', 'lavfi', '-i', badgeBorder,
        '-f', 'lavfi', '-i', badgeFill,
        '-f', 'lavfi', '-i', nextBorder,
        '-f', 'lavfi', '-i', nextFill,
        '-filter_complex', filterComplex,
        '-map', '[out]',
        '-frames:v', '1',
        png
      ]);
      let err = '';
      p.stderr.on('data', (d) => { err += d.toString(); });
      p.on('error', reject);
      p.on('close', (code) => (code === 0 ? resolve(true) : reject(new Error(err.slice(-800) || 'ffmpeg'))));
    });

    await conn.sendMessage(m.chat, { image: { url: png } }, { quoted: m });

    if (banned) {
      const n = nextCount();
      await conn
        .sendMessage(CHANNEL, { image: { url: png }, caption: `*#${n}*\n> 𝐑𝐀𝐕𝐄𝐍` })
        .catch((e) => console.error('[TAWTHEEQ-CHANNEL]', e));
    }
  } catch (e) {
    console.error('[TAWTHEEQ]', e);
    return m.reply('فشل إنشاء الصورة. ثبّت ffmpeg:\nsudo apt install ffmpeg fonts-dejavu');
  } finally {
    try { unlinkSync(png); } catch {}
  }
};

handler.help = ['توثيق'];
handler.tags = ['tools'];
handler.command = /^(توثيق|mooncheck)$/i;

export default adapt(handler, {
  command: 'توثيق',
  category: 'tools',
  description: 'إنشاء صورة توثيق/فحص رقم (يتطلب ffmpeg + خطوط)'
});
