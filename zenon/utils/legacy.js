import config from '../config.js';
import { createRequire } from 'module';
import identity from '../haykala/identity.js';

const require = createRequire(import.meta.url);

const { recognizeSender } = identity;

let downloadMediaMessage = null;
try {
  ({ downloadMediaMessage } = require('@whiskeysockets/baileys'));
} catch {}

const silentLogger = {
  level: 'silent',
  child: () => silentLogger,
  trace() {},
  debug() {},
  info() {},
  warn() {},
  error() {},
  fatal() {}
};

function extractCommand(cmd) {
  if (!cmd) return '';
  if (Array.isArray(cmd)) {
    const first = cmd.find((c) => c && typeof c === 'string');
    return first ? first : '';
  }
  if (cmd instanceof RegExp) {
    const src = String(cmd.source).replace(/^\^/, '').replace(/\$$/, '');
    const first = src.split('|')[0].replace(/[()\\]/g, '');
    return first.replace(/\\d\+?/g, '').trim();
  }
  return String(cmd);
}

function ensureConnHelpers(sock) {
  if (!sock) return sock;
  if (typeof sock.reply !== 'function') {
    sock.reply = (jid, text, quoted) =>
      sock.sendMessage(jid, typeof text === 'string' ? { text } : text, quoted ? { quoted } : {});
  }
  if (typeof sock.getName !== 'function') {
    sock.getName = async (jid) => {
      try {
        const j = String(jid).includes('@') ? String(jid) : `${jid}@s.whatsapp.net`;
        return j.split('@')[0];
      } catch {
        return String(jid);
      }
    };
  }
  return sock;
}

function contextInfoOf(msg) {
  const mm = msg.message || {};
  return (
    mm.extendedTextMessage?.contextInfo ||
    mm.imageMessage?.contextInfo ||
    mm.videoMessage?.contextInfo ||
    mm.documentMessage?.contextInfo ||
    null
  );
}

function adapt(handler, meta = {}) {
  const command = meta.command || extractCommand(handler.command) || meta.name;

  const execute = async (sock, msg, args = []) => {
    ensureConnHelpers(sock);

    const key = msg.key || {};
    const chat = key.remoteJid;
    const sender = key.participant || key.remoteJid;
    const isGroup = typeof chat === 'string' && chat.endsWith('@g.us');
    const text = (args || []).join(' ');

    let isOwner = false;
    try {
      if (typeof recognizeSender === 'function') isOwner = !!recognizeSender(msg).isOwner;
    } catch {}

    let quoted;
    try {
      const ci = contextInfoOf(msg);
      if (ci && ci.quotedMessage) {
        const q = ci.quotedMessage;
        quoted = {
          key: { remoteJid: chat, id: ci.stanzaId, participant: ci.participant, fromMe: false },
          message: ci.quotedMessage,
          sender: ci.participant,
          text: ci.quotedMessage?.conversation || ci.quotedMessage?.extendedTextMessage?.text || '',
          caption: ci.quotedMessage?.imageMessage?.caption || ci.quotedMessage?.videoMessage?.caption || ''
        };
        if (typeof downloadMediaMessage === 'function') {
          quoted.download = () =>
            downloadMediaMessage(
              { key: quoted.key, message: quoted.message },
              'buffer',
              {},
              { logger: silentLogger, reuploadRequest: sock.updateMediaMessage }
            );
        }
      }
    } catch {}

    const reply = (t, o) =>
      sock.sendMessage(chat, typeof t === 'string' ? { text: t } : t, { quoted: msg, ...(o || {}) });
    const react = (emoji) => sock.sendMessage(chat, { react: { text: emoji, key: msg.key } }).catch(() => {});

    const m = Object.assign(msg, {
      chat,
      sender,
      isGroup,
      text,
      quoted,
      mentionedJid: msg.message?.extendedTextMessage?.contextInfo?.mentionedJid || [],
      reply,
      react
    });

    const ctx = {
      conn: sock,
      sock,
      args: args || [],
      text,
      command: msg.command || command,
      usedPrefix: msg.prefix || config.prefix,
      isOwner,
      isGroup,
      reply,
      react,
      quoted
    };

    return handler(m, ctx);
  };

  const plugin = { command, execute };
  plugin.elite = !!(meta.elite || handler.rowner || handler.owner || handler.elite);
  plugin.group = !!(meta.group || handler.group);
  plugin.rowner = !!(meta.rowner || handler.rowner);
  plugin.owner = !!(meta.owner || handler.owner);
  plugin.admin = !!(meta.admin || handler.admin);
  plugin.botAdmin = !!(meta.botAdmin || handler.botAdmin);
  plugin.premium = !!(meta.premium || handler.premium);
  plugin.private = !!(meta.private || handler.private);
  plugin.restrict = !!(meta.restrict || handler.restrict);
  plugin.description = meta.description || handler.description || '';
  plugin.usage = meta.usage || (Array.isArray(handler.help) ? handler.help[0] : handler.help) || '';
  plugin.category = meta.category || (Array.isArray(handler.tags) ? handler.tags[0] : handler.tags) || 'tools';
  plugin.hidden = !!meta.hidden;
  return plugin;
}

export default { adapt, extractCommand, ensureConnHelpers };
