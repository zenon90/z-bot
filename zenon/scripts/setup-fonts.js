import fs from 'fs';
import path from 'path';
import https from 'https';

const FONTS = {
  'DejaVuSans.ttf':
    'https://github.com/dejavu-fonts/dejavu-fonts/raw/version_2_37/ttf/DejaVuSans.ttf',
  'DejaVuSans-Bold.ttf':
    'https://github.com/dejavu-fonts/dejavu-fonts/raw/version_2_37/ttf/DejaVuSans-Bold.ttf'
};

function get(url) {
  return new Promise((resolve) => {
    https
      .get(url, { headers: { 'User-Agent': 'hydra-bot' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          res.resume();
          return resolve(get(res.headers.location));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(null);
        }
        const chunks = [];
        res.on('data', (d) => chunks.push(d));
        res.on('end', () => resolve(Buffer.concat(chunks)));
      })
      .on('error', () => resolve(null));
  });
}

(async () => {
  try {
    const dir = path.join(import.meta.dirname, '..', 'fonts');
    fs.mkdirSync(dir, { recursive: true });
    for (const [name, url] of Object.entries(FONTS)) {
      const dest = path.join(dir, name);
      if (fs.existsSync(dest) && fs.statSync(dest).size > 1000) {
        console.log('fonts: موجود مسبقاً', name);
        continue;
      }
      const buf = await get(url);
      if (buf && buf.length > 1000) {
        fs.writeFileSync(dest, buf);
        console.log('fonts: تم تنزيل', name);
      } else {
        console.log('fonts: تعذّر تنزيل', name, '(سيتم استخدام خط النظام)');
      }
    }
  } catch (e) {
    console.log('fonts: تخطّي التنزيل —', e.message);
  }
  process.exit(0);
})();
