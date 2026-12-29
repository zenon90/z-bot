import { createRequire } from 'module';

const require = createRequire(import.meta.url);

let ffmpegPath = process.env.FFMPEG_PATH || null;

if (!ffmpegPath) {
  try {
    const stat = require('ffmpeg-static');
    if (typeof stat === 'string' && stat) ffmpegPath = stat;
  } catch {