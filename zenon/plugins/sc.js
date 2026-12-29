/*
 * 𝐑𝐀𝐕𝐄𝐍 — 𝐇𝐘𝐃𝐑𝐀
 https://whatsapp.com/channel/0029Vb8ZUjKDJ6Gyl6ZCc00Q
 * All rights reserved.
 */
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

import __req0 from '../haykala/elite.js';
const { extractPureNumber } = __req0;
import __req1 from '../haykala/identity.js';
const { recognizeSender } = __req1;

const archiveName = 'HYDRA.zip';
const botFolderPath = process.cwd();
const zipFilePath = path.join(botFolderPath, archiveName);

const devNumbers = [
  '963949597160',
  '219984634589433'
];

const excludedNames = new Set([
  'ملف_الاتصال',
  'ملحوظه',
  'trash',
  'secret',
  'node_modules',
  'test',
  'تست',
  '3dd.json',
  archiveName
]);

function crc32(buffer) {
  let crc = 0xffffffff;

  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];

    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function uint16(value) {
  const buffer = Buffer.allocUnsafe(2);
  buffer.writeUInt16LE(value, 0);
  return buffer;
}

function uint32(value) {
  const buffer = Buffer.allocUnsafe(4);
  buffer.writeUInt32LE(value >>> 0, 0);
  return buffer;
}

function dosDateTime(date) {
  const year = Math.max(date.getFullYear(), 1980);

  return {
    time:
      (date.getHours() << 11) |
      (date.getMinutes() << 5) |
      Math.floor(date.getSeconds() / 2),

    date:
      ((year - 1980) << 9) |
      ((date.getMonth() + 1) << 5) |
      date.getDate()
  };
}

function createZip(files) {
  const localParts = [];
  const centralParts = [];

  let offset = 0;

  for (const file of files) {
    const fileName = file.relativePath.replace(/\\/g, '/');
    const nameBuffer = Buffer.from(fileName, 'utf8');

    const originalData = fs.readFileSync(file.fullPath);
    const compressedData = zlib.deflateRawSync(originalData, {
      level: 9
    });

    const crc = crc32(originalData);
    const { time, date } = dosDateTime(
      fs.statSync(file.fullPath).mtime
    );

    const localHeader = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04]),
      uint16(20),
      uint16(0x0800),
      uint16(8),
      uint16(time),
      uint16(date),
      uint32(crc),
      uint32(compressedData.length),
      uint32(originalData.length),
      uint16(nameBuffer.length),
      uint16(0),
      nameBuffer
    ]);

    localParts.push(localHeader, compressedData);

    const centralHeader = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x01, 0x02]),
      uint16(20),
      uint16(20),
      uint16(0x0800),
      uint16(8),
      uint16(time),
      uint16(date),
      uint32(crc),
      uint32(compressedData.length),
      uint32(originalData.length),
      uint16(nameBuffer.length),
      uint16(0),
      uint16(0),
      uint16(0),
      uint16(0),
      uint32(0),
      uint32(offset),
      nameBuffer
    ]);

    centralParts.push(centralHeader);

    offset += localHeader.length + compressedData.length;
  }

  const localData = Buffer.concat(localParts);
  const centralData = Buffer.concat(centralParts);

  const endRecord = Buffer.concat([
    Buffer.from([0x50, 0x4b, 0x05, 0x06]),
    uint16(0),
    uint16(0),
    uint16(files.length),
    uint16(files.length),
    uint32(centralData.length),
    uint32(localData.length),
    uint16(0)
  ]);

  return Buffer.concat([
    localData,
    centralData,
    endRecord
  ]);
}

function getFiles(currentPath, basePath = currentPath) {
  const result = [];

  const entries = fs.readdirSync(currentPath, {
    withFileTypes: true
  });

  for (const entry of entries) {
    if (excludedNames.has(entry.name)) {
      continue;
    }

    const fullPath = path.join(currentPath, entry.name);
    const relativePath = path.relative(
      basePath,
      fullPath
    );

    if (entry.isDirectory()) {
      result.push(
        ...getFiles(fullPath, basePath)
      );
    } else if (entry.isFile()) {
      result.push({
        fullPath,
        relativePath
      });
    }
  }

  return result;
}

async function createBackupZip() {
  const files = getFiles(botFolderPath);

  if (!files.length) {
    throw new Error('لم يتم العثور على ملفات لضغطها.');
  }

  const zipBuffer = createZip(files);

  fs.writeFileSync(zipFilePath, zipBuffer);

  return {
    count: files.length,
    size: zipBuffer.length
  };
}

export default {
  command: 'اسكربتي',
  description: '🗜️ ضغط سكربت HYDRA وإرساله للمطور',
  usage: '.اسكربتي',
  category: 'DEVELOPER',
  hidden: false,

  async execute(sock, msg) {
    const chatId = msg.key.remoteJid;

    try {
      const senderJid =
        msg.key.participant ||
        msg.key.remoteJid;

      const senderNumber =
        extractPureNumber(senderJid);

      // التعرّف على المطور/المالك عبر رقم الهاتف أو الـ LID معاً
      const recognition = recognizeSender(msg);

      const isDeveloper =
        recognition.isOwner ||
        recognition.isElite ||
        devNumbers.includes(senderNumber);

      if (!isDeveloper) {
        return await sock.sendMessage(
          chatId,
          {
            text: '🚫 هذا الأمر مخصص فقط للمطور.'
          },
          { quoted: msg }
        );
      }

      await sock.sendMessage(
        chatId,
        {
          text:
            '📦 جاري ضغط سكربت HYDRA...\n\n' +
            '🛡️ يتم استثناء:\n' +
            '• ملف_الاتصال\n' +
            '• ملحوظه\n' +
            '• trash\n' +
            '• secret\n' +
            '• node_modules\n' +
            '• test\n' +
            '• تست\n' +
            '• 3dd.json'
        },
        { quoted: msg }
      );

      if (fs.existsSync(zipFilePath)) {
        fs.unlinkSync(zipFilePath);
      }

      const result = await createBackupZip();

      if (!fs.existsSync(zipFilePath)) {
        throw new Error(
          'لم يتم إنشاء ملف ZIP.'
        );
      }

      await sock.sendMessage(
        chatId,
        {
          document: fs.readFileSync(zipFilePath),
          mimetype: 'application/zip',
          fileName: archiveName,
          caption:
            `📦 HYDRA\n` +
            `📁 عدد الملفات: ${result.count}\n` +
            `🗜️ تم الضغط بدون كلمة سر`
        },
        { quoted: msg }
      );

      fs.unlinkSync(zipFilePath);

      await sock.sendMessage(
        chatId,
        {
          text:
            '✅ تم إنشاء وإرسال HYDRA.zip بنجاح.\n' +
            '🗑️ تم حذف الملف المؤقت من السيرفر.'
        },
        { quoted: msg }
      );

    } catch (err) {
      console.error(
        '❌ خطأ في أمر اسكربتي:',
        err
      );

      if (fs.existsSync(zipFilePath)) {
        try {
          fs.unlinkSync(zipFilePath);
        } catch {}
      }

      await sock.sendMessage(
        chatId,
        {
          text:
            `❌ فشل إنشاء ملف ZIP:\n\n` +
            `${err.message || err.toString()}`
        },
        { quoted: msg }
      );
    }
  }
};