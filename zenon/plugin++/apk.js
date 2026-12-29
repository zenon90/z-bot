/*
 * Zenitsu — Oracle
 * منقول من LINUX-BOT / URANUS (APK downloader)
 */
import __req0 from '../utils/legacy.js';
const { adapt } = __req0;
import __req1 from '../utils/interactive.js';
const { sendInteractiveMenu } = __req1;

const API = 'http://ws75.aptoide.com/api/7/apps/search';

async function searchApps(query) {
  const res = await fetch(`${API}?query=${encodeURIComponent(query)}&limit=10`);
  const json = await res.json();
  return (json?.datalist?.list || []).map((app) => ({ name: app.name, package: app.package }));
}

async function getAppInfo(packageName) {
  const res = await fetch(`http://ws75.aptoide.com/api/7/apps/search?query=${encodeURIComponent(packageName)}&limit=1`);
  const json = await res.json();
  const app = json?.datalist?.list?.[0];
  if (!app) throw new Error('لم يتم العثور على التطبيق');

  let obb_link = null;
  let obb = false;
  try {
    obb_link = app.obb.main.path;
    obb = true;
  } catch {
    obb_link = null;
  }

  return { obb, obb_link, name: app.name, icon: app.icon, packageN: app.package };
}

async function downloadApp(packageName) {
  const res = await fetch('http://ws75.aptoide.com/api/7/apps/search?query=' + encodeURIComponent(packageName) + '&limit=1');
  const json = await res.json();
  const app = json?.datalist?.list?.[0];
  if (!app) throw new Error('لم يتم العثور على التطبيق');
  return {
    fileName: app.package + '.apk',
    mimetype: 'application/vnd.android.package-archive',
    download: app.file.path
  };
}

const legacy = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(
      `📱 *تحميل تطبيقات APK*\n` +
      `━━━━━━━━━━━━━━━━\n` +
      `⚡ الاستخدام: ${usedPrefix + command} <اسم التطبيق>\n` +
      `📌 مثال: ${usedPrefix + command} free fire`
    );
  }

  // اختيار تطبيق من القائمة (اسم الحزمة)
  if (/^com\./i.test(text.trim())) {
    await m.react('⏬');
    try {
      const info = await getAppInfo(text.trim());
      const res = await downloadApp(text.trim());

      await m.reply({
        image: { url: info.icon },
        caption:
          `📱 *معلومات التطبيق*\n` +
          `━━━━━━━━━━━━━━━━\n` +
          `📱 الاسم: *${info.name}*\n` +
          `📦 الحزمة: *${info.packageN}*\n\n` +
          `⏳ جاري تحميل الملف...`
      });

      await m.reply({ document: { url: res.download }, mimetype: res.mimetype, fileName: res.fileName });

      if (info.obb && info.obb_link) {
        await m.reply(`📦 جاري تحميل ملف OBB لـ ${info.name}...`);
        await m.reply({ document: { url: info.obb_link }, fileName: decodeURIComponent(String(info.obb_link).split('/').pop().split('?')[0]) });
      }
      await m.react('✅');
    } catch (e) {
      console.error('[apk]', e.message);
      await m.react('❌');
      await m.reply(`❌ فشل تحميل APK: ${e.message}`);
    }
    return;
  }

  try {
    const apps = await searchApps(text.trim());
    if (!apps.length) {
      return m.reply('❌ لم يتم العثور على نتائج.');
    }

    return sendInteractiveMenu(conn, m.chat, {
      caption: `🔍 *بحث عن:* ${text}\n\n📱 اختر تطبيقاً من القائمة لتحميله`,
      footer: '𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀',
      title: '📲 متجر APK',
      buttons: [{
        name: 'single_select',
        buttonParamsJson: JSON.stringify({
          title: '📲 اختر تطبيق APK',
          sections: [{
            title: '📱 النتائج',
            rows: apps.map((a) => ({ title: a.name, description: a.package, id: `apk ${a.package}` }))
          }]
        })
      }],
      quoted: m
    });
  } catch (e) {
    console.error('[apk]', e.message);
    return m.reply(`❌ حدث خطأ أثناء البحث: ${e.message}`);
  }
};

legacy.command = ['apk'];
legacy.help = ['apk <اسم التطبيق>'];
legacy.tags = ['download'];

export default adapt(legacy, { command: 'apk', category: 'download', description: 'تحميل تطبيقات APK من الإنترنت' });
