import axios from 'axios';
import { generateWAMessageFromContent, jidNormalizedUser, proto } from '@whiskeysockets/baileys';
import config from '../config.js';

function chatOf(m) {
  return (m && m.chat) || (m && m.key && m.key.remoteJid);
}

function botJid(sock) {
  try {
    const id = sock && sock.user && (sock.user.id || sock.user.jid);
    return id ? jidNormalizedUser(id) : undefined;
  } catch {
    return undefined;
  }
}

async function toThumb(input) {
  try {
    if (!input) return undefined;
    if (Buffer.isBuffer(input)) return input.toString('base64');
    const str = String(input);
    if (str.startsWith('data:')) return str.split(',').pop();
    if (/^https?:\/\//i.test(str)) {
      const res = await axios.get(str, { responseType: 'arraybuffer', timeout: 15000 });
      return Buffer.from(res.data).toString('base64');
    }
    return str;
  } catch {
    return undefined;
  }
}

async function sendCart(sock, m, opts = {}) {
  const jid = chatOf(m);
  const {
    thumbnail,
    title = config.botName || '',
    message = '',
    orderId = 'zenon',
    sellerJid,
    itemCount = 1
  } = opts;

  try {
    const thumb = await toThumb(thumbnail);
    const webMessage = proto.Message.fromObject({
      orderMessage: {
        orderId: String(orderId),
        thumbnail: thumb,
        itemCount,
        status: 1,
        surface: 1,
        message,
        orderTitle: title,
        sellerJid: sellerJid || botJid(sock),
        token: '1',
        messageVersion: 1
      }
    });

    const waMessage = generateWAMessageFromContent(jid, webMessage, {
      userJid: botJid(sock),
      quoted: m
    });

    await sock.relayMessage(jid, waMessage.message, { messageId: waMessage.key.id });
    return waMessage;
  } catch (err) {
    return sock.sendMessage(jid, { text: message }, { quoted: m });
  }
}

async function sendPreview(sock, m, opts = {}) {
  const jid = chatOf(m);
  const {
    thumbnail,
    title = '',
    description = '',
    text = '',
    url = '',
    matchedText
  } = opts;

  try {
    const thumb = await toThumb(thumbnail);
    const link = url || (typeof thumbnail === 'string' ? thumbnail : '');
    const body = link ? `${link}\n\n${text}` : text;

    const waMessage = generateWAMessageFromContent(
      jid,
      {
        extendedTextMessage: {
          text: body,
          matchedText: matchedText || link,
          title,
          description,
          previewType: 0,
          jpegThumbnail: thumb,
          inviteLinkGroupTypeV2: 0,
          contextInfo: {}
        }
      },
      { userJid: botJid(sock), quoted: m }
    );

    const additionalNodes = [
      {
        tag: 'biz',
        attrs: {},
        content: [
          {
            tag: 'interactive',
            attrs: { type: 'native_flow', v: '1' },
            content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }]
          },
          { tag: 'quality_control', attrs: { source_type: 'third_party' } }
        ]
      }
    ];

    await sock.relayMessage(jid, waMessage.message, {
      messageId: waMessage.key.id,
      additionalNodes
    });
    return waMessage;
  } catch (err) {
    return sock.sendMessage(jid, { text }, { quoted: m });
  }
}

function dfailConf() {
  return config.dfail || {};
}

function getDfailStyle() {
  return dfailConf().style || 'cart';
}

function setDfailStyle(style) {
  const valid = ['cart', 'preview', 'image'];
  if (!valid.includes(style)) return false;
  if (!config.dfail) config.dfail = {};
  config.dfail.style = style;
  return true;
}

function pickDfailThumb() {
  const pool = (config.images && config.images.dfailPool) || [];
  if (Array.isArray(pool) && pool.length) {
    return pool[Math.floor(Math.random() * pool.length)];
  }
  return (config.images && config.images.dfailThumb) || '';
}

function dfailMessage(type) {
  const messages = Object.assign({}, config.dfailMessages || {});
  return messages[type] || '✦ لا تملك صلاحية استخدام هذا الأمر.';
}

async function dfail(type, m, sock, overrideText) {
  const text = overrideText || dfailMessage(type);
  const style = getDfailStyle();
  const conf = dfailConf();
  const title = conf.title || config.botName || '';
  const description = conf.desc || '';
  const url = conf.url || '';
  const thumb = pickDfailThumb();
  const jid = chatOf(m);

  const prevBypass = sock.__refusalBypass;
  sock.__refusalBypass = true;
  try {
    if (style === 'preview') {
      return await sendPreview(sock, m, {
        text,
        title,
        description: description || text,
        thumbnail: (config.images && config.images.previewThumb) || thumb,
        url
      });
    }

    if (style === 'image') {
      try {
        const res = await axios.get(thumb, { responseType: 'arraybuffer', timeout: 15000 });
        return await sock.sendMessage(
          jid,
          {
            image: Buffer.from(res.data),
            caption: `${text}${description ? `\n\n${description}` : ''}\n\n> ${title}`
          },
          { quoted: m }
        );
      } catch {
      }
    }

    return await sendCart(sock, m, {
      thumbnail: thumb,
      title,
      message: description ? `${text}\n\n${description}` : text,
      orderId: `zenon-DENIED-${type}`
    });
  } catch (err) {
    return sock.sendMessage(jid, { text }, { quoted: m });
  } finally {
    sock.__refusalBypass = prevBypass;
  }
}

const REFUSAL_RE =
  /(للنخبة|النخبة فقط|للمطور|للمالك|للمشرف|المشرفين|ليس لديك صلاحية|لا تملك صلاحية|لا تملك الصلاحية|غير مصرح|تفعيل البلاغنز|تعطيل البلاغنز|المجموعات فقط|الجروب فقط|الجروبات فقط|الخاص فقط|only for|not authorized|not allowed)/i;

function detectRefusalType(text) {
  const t = String(text || '');
  if (!t || !REFUSAL_RE.test(t)) return null;
  if (/الخاص/.test(t) && !/للنخبة|للمطور|للمالك/.test(t)) return 'private';
  if (/(المجموعات|الجروب)/.test(t) && /فقط/.test(t)) return 'group';
  if (/للمشرف|المشرفين/.test(t) && !/للنخبة|للمطور|للمالك/.test(t)) return 'admin';
  return 'owner';
}

async function interceptRefusal(sock, jid, content, quoted) {
  if (!content || typeof content !== 'object') return null;
  if (!content.text) return null;
  if (['image', 'video', 'audio', 'document', 'sticker', 'ptt', 'react', 'delete'].some((k) => content[k])) {
    return null;
  }
  const raw = String(content.text);
  if (raw.length > 160 || raw.split('\n').length > 3 || raw.includes('```')) return null;
  const type = detectRefusalType(raw);
  if (!type) return null;
  const fake = quoted
    ? Object.assign(Object.create(Object.getPrototypeOf(quoted)), quoted, { chat: jid })
    : { chat: jid, key: { remoteJid: jid } };
  await dfail(type, fake, sock, String(content.text));
  return true;
}


function getDeniedAccessType(plugin, ctx = {}) {
  if (!plugin) return null;
  if (plugin.restrict) return 'restrict';
  if (plugin.rowner && !ctx.isOwner) return 'rowner';
  if (plugin.owner && !ctx.isOwner) return 'owner';
  if (plugin.premium && !(ctx.isElite || ctx.isOwner)) return 'premium';
  if (plugin.group && !ctx.isGroup) return 'group';
  if (plugin.private && ctx.isGroup) return 'private';
  if (plugin.admin && ctx.isGroup && !ctx.isAdmin && !ctx.isOwner) return 'admin';
  if (plugin.botAdmin && ctx.isGroup && !ctx.isBotAdmin) return 'botAdmin';
  return null;
}

export default {
  sendCart,
  sendPreview,
  dfail,
  dfailMessage,
  getDeniedAccessType,
  getDfailStyle,
  setDfailStyle,
  pickDfailThumb,
  detectRefusalType,
  interceptRefusal
};
