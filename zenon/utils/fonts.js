import fs from 'fs';
import path from 'path';

function candidates() {
  return [
    path.join(process.cwd(), 'fonts', 'DejaVuSans-Bold.ttf'),
    path.join(import.meta.dirname, '..', 'fonts', 'DejaVuSans-Bold.ttf'),
    process.platform === 'win32' ? 'C:/Windows/Fonts/arialbd.ttf' : null,
    process.platform === 'win32' ? 'C:/Windows/Fonts/arial.ttf' : null,
    '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
    '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
  ].filter(Boolean);
}

function boldFont() {
  for (const f of candidates()) {
    try {
      if (fs.existsSync(f)) return f;
    } catch {
    }
  }
  return null;
}

export default { boldFont, candidates };
