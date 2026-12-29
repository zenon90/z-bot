import __req0 from 'child_process';
const { fork } = __req0;
import __req1 from 'path';
const { join } = __req1;
import fs from 'fs-extra';
import logger from './utils/console.js';

const maxRetries = 5;
const retryDelay = 5000;

let child = null;

function handleConnection(retry = 0) {
    const currentPath = process.cwd();
    const connectionFolder = join(currentPath, 'ملف_الاتصال');

    logger.info('🚀 جاري تهيئة البوت...');

    if (child) {
        try { child.kill(); } catch {}
        child = null;
    }

    child = fork(join(import.meta.dirname, 'main.js'), [], {
        stdio: ['inherit', 'inherit', 'inherit', 'ipc'],
        env: {
            ...process.env,
            CONNECTION_FOLDER: connectionFolder
        }
    });

    child.on('error', (err) => {
        logger.error(`خطأ في العملية: ${err.message}`);
    });

    child.on('message', (data) => {
        if (data === 'ready') {
            logger.success('✅ البوت متصل وجاهز!');
        } else if (data === 'reset') {
            logger.warn('🔄 إعادة تشغيل...');
            setTimeout(() => handleConnection(0), 2000);
        } else if (data === 'uptime') {
            try { child.send(process.uptime()); } catch {}
        }
    });

    child.on('exit', (code, signal) => {
        child = null;

        if (code === 0 || signal === 'SIGTERM' || signal === 'SIGINT') {
            logger.info('تم إغلاق البوت.');
            return;
        }

        if (code === 1) {
            logger.error('توقف البوت. تحقق من الأخطاء أعلاه.');
            return;
        }

        if (retry < maxRetries) {
            const next = retry + 1;
            logger.warn(`⚠️ إعادة المحاولة (${next}/${maxRetries}) بعد ${retryDelay / 1000} ثواني...`);
            setTimeout(() => handleConnection(next), retryDelay);
        } else {
            logger.error('❌ تجاوز الحد الأقصى للمحاولات.');
            process.exit(1);
        }
    });
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

process.on('SIGINT', () => {
    logger.info('إيقاف البوت...');
    if (child) { try { child.kill('SIGTERM'); } catch {} }
    process.exit(0);
});

process.on('SIGTERM', () => {
    if (child) { try { child.kill('SIGTERM'); } catch {} }
    process.exit(0);
});

process.on('uncaughtException', (err) => {
    if (['ECONNRESET', 'EPIPE', 'ENOTFOUND'].includes(err.code)) return;
    logger.error('خطأ غير متوقع: ' + err.message);
});

process.on('unhandledRejection', (reason) => {
    if (reason?.code === 429 || reason?.message?.includes('rate')) return;
    logger.error('وعد غير معالج: ' + (reason?.message || reason));
});

logger.info('📦 ZENON BOT - بدء التشغيل...');
handleConnection();
