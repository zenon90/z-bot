const theme = {
  skull: '☠️',
  blood: '🩸',
  virus: '🦠',
  eye: '👁️‍🗨️',
  sword: '⚔️',
  target: '🎯',
  darkStar: '𓉘᳟ี ⃞̸͢𑁃 ̚𓉝᳟ี',
  lightStar: '✧ 🪐ּ۪᪲۫ᮬ ✧',

  divider: '𓉘᳟ี ⃞̸͢𑁃 ̚𓉝᳟ี ͟͟͞͞┄꯭๋━┄꫶︦⡳۪۪۪۪۟︵໋۪۪۪۪۪᳝֔࣪⌒᳝ᦷ࣭࣪ 🪐ּ۪᪲۫ᮬ ࣭࣪ᦡ ۪ׄ⌒᳝',
  smallDivider: 'ιllιlιllιlιllιll',
  endDivider: '𓉘᳟ี ⃞̸͢𑁃 ̚𓉝᳟ี ͟͟͞͞⋯⋯',

  skull: '☠️',
  blood: '🩸',
  virus: '🦠',

  divider2: '━━━━━━━━━━━━━━━━━━━━',

  build(data = []) {
    let msg = '';
    for (const item of data) {
      if (!item) continue;
      switch (item.type) {
        case 'title':
          msg += `╭─❒ *${item.text}*\n`;
          break;
        case 'subtitle':
          msg += `│ ➜ *${item.text}*\n`;
          break;
        case 'info':
          msg += `│ ◦ *${item.label}:* ${item.value}\n`;
          break;
        case 'line':
          msg += `│ ${item.text}\n`;
          break;
        case 'divider':
          msg += `├${'─'.repeat(20)}\n`;
          break;
        case 'spacer':
          msg += `│\n`;
          break;
        case 'error':
          msg += `│ ⚠️ ${item.text}\n`;
          break;
        default:
          msg += `│ ${item.text || ''}\n`;
      }
    }
    msg += `╰${'─'.repeat(20)}`;
    return msg;
  }
};

const formatWithTheme = (data) => theme.build(data);

export default { theme, formatWithTheme };
