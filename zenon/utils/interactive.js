import { prepareWAMessageMedia, generateWAMessageFromContent, isJidGroup } from '@whiskeysockets/baileys';

function buildBizNode() {
  return {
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
  };
}

async function sendInteractiveMenu(sock, jid, options = {}) {
  const {
    image,
    caption = '',
    footer = '',
    title = '',
    buttons = [],
    quoted
  } = options;

  const userJid = sock.user && sock.user.id;

  const interactive = {
    body: { text: caption },
    header: { title, hasMediaAttachment: false },
    nativeFlowMessage: {
      buttons,
      messageParamsJson: '{}',
      messageVersion: 1
    }
  };

  if (footer) interactive.footer = { text: footer };

  if (image) {
    const media = await prepareWAMessageMedia({ image }, { upload: sock.waUploadToServer });
    interactive.header = {
      title,
      hasMediaAttachment: true,
      imageMessage: media.imageMessage
    };
  }

  const content = {
    viewOnceMessage: {
      message: {
        messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
        interactiveMessage: interactive
      }
    }
  };

  const waMessage = generateWAMessageFromContent(jid, content, { userJid, quoted });

  const additionalNodes = isJidGroup(jid)
    ? [buildBizNode()]
    : [{ tag: 'bot', attrs: { biz_bot: '1' } }, buildBizNode()];

  await sock.relayMessage(jid, waMessage.message, {
    messageId: waMessage.key.id,
    additionalNodes
  });

  return waMessage;
}

function quickReply(id, displayText) {
  return {
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({ display_text: displayText, id })
  };
}

async function sendButtons(sock, jid, options = {}) {
  const { text = '', footer = '', title = '', buttons = [], quoted } = options;
  return sendInteractiveMenu(sock, jid, { caption: text, footer, title, buttons, quoted });
}

function decorate(text) {
  return String(text).replace(/[A-Za-z0-9]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d400 + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d41a + code - 97);
    if (code >= 48 && code <= 57) return String.fromCodePoint(0x1d7ce + code - 48);
    return ch;
  });
}

export default { sendInteractiveMenu, sendButtons, quickReply, decorate, buildBizNode };
