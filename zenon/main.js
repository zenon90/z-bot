import makeWASocket, { useMultiFileAuthState, makeCacheableSignalKeyStore, DisconnectReason, fetchLatestBaileysVersion } from '@whiskeysockets/baileys';
import fs from 'fs-extra';
import pino from 'pino';
import path from 'path';
import chalk from 'chalk';
import readline from 'readline';
import __req1 from 'child_process';
const { exec } = __req1;
import logger from './utils/console.js';
import config from './config.js';

const question = text => new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(text, answer => { rl.close(); resolve(answer); });
});

const asciiArt = [
  '╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱',
  '╭━━━╮╱╭━━━╮╱╭━╮╱╭╮╱╭━━━╮╱╭━╮╱╭╮',
  '╰━━╮┃╱┃╭━━╯╱┃┃╰╮┃┃╱┃╭━╮┃╱┃┃╰╮┃┃',
  '╱╭━╯┃╱┃╰━━╮╱┃╭╮╰╯┃╱┃┃╱┃┃╱┃╭╮╰╯┃',
  '╭╯╭━╯╱┃╭━━╯╱┃┃╰╮┃┃╱┃┃╱┃┃╱┃┃╰╮┃┃',
  '┃╰━━╮╱┃╰━━╮╱┃┃╱┃┃┃╱┃╰━╯┃╱┃┃╱┃┃┃',
  '╰━━━╯╱╰━━━╯╱╰╯╱╰━╯╱╰━━━╯╱╰╯╱╰━╯',
  '╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱╱',
];

const ART_GRADIENT = ['#FF1E1E', '#FF3D00', '#FF6A00', '#FF9500', '#FFB800', '#FFD700'];
const RULE = chalk.hex('#FF3D00')('━'.repeat(48));

function printBanner() {
    console.clear();

    for (let i = 0; i < asciiArt.length; i++) {
        console.log(chalk.hex(ART_GRADIENT[i % ART_GRADIENT.length]).bold(asciiArt[i]));
    }

    console.log('\n' + RULE);
    console.log(
        '  ' +
        chalk.hex('#FFD700').bold('✦ Oracle Bot ') +
        chalk.gray('— ') +
        chalk.hex('#FF6A00').bold('النظام النخبوي') +
        chalk.gray(' ✦')
    );
    console.log(RULE);
    console.log(
        chalk.gray('  البادئة ') + chalk.hex('#FFB800').bold(config.prefix || '.') +
        chalk.gray('   •   ') +
        chalk.gray('الحالة ') + chalk.hex('#00E676').bold('ONLINE')
    );
    console.log(RULE + '\n');
}

function playSound(name) {
    try {
        const controlPath = path.join(import.meta.dirname, 'sounds', 'sound.txt');
        const status = fs.existsSync(controlPath) ? fs.readFileSync(controlPath, 'utf-8').trim() : 'off';
        if (status !== '{on}') return;
        const filePath = path.join(import.meta.dirname, 'sounds', name);
        if (fs.existsSync(filePath)) exec(`mpv --no-terminal --really-quiet "${filePath}"`);
    } catch {}
}

let pairingRequested = false;
let activeSock = null;
let lockAcquired = false;
let reconnectScheduled = false;
let consoleBound = false;

// إخفاء ضجيج أخطاء فك التشفير غير القاتلة الصادرة مباشرة من مكتبة libsignal
// (لا علاقة لها بمكتبة baileys و لا يمكن كتمها من خلال logger)
function silenceDecryptNoise() {
    if (config.silenceDecryptErrors === false) return;

    const noisy = [
        'Failed to decrypt message with any known session',
        'Session error:',
        'Decrypted message with closed session',
        'Closing session:',
        'Closing stale open session',
        'Closing open session',
        'Session already closed'
    ];

    const isNoisy = (args) => {
        try {
            const first = args[0];
            const text = typeof first === 'string'
                ? first
                : (first && first.stack ? String(first.stack) : String(first ?? ''));
            return noisy.some(n => text.includes(n));
        } catch {
            return false;
        }
    };

    const originalError = console.error.bind(console);
    const originalWarn = console.warn.bind(console);
    console.error = (...args) => { if (!isNoisy(args)) originalError(...args); };
    console.warn = (...args) => { if (!isNoisy(args)) originalWarn(...args); };
}

function acquireInstanceLock(sessionDir) {
    if (lockAcquired) return;
    lockAcquired = true;
    try {
        const lockPath = path.join(sessionDir, '.hydra.lock');
        if (fs.existsSync(lockPath)) {
            const pid = parseInt(String(fs.readFileSync(lockPath, 'utf8')).trim(), 10);
            if (pid && pid !== process.pid) {
                let alive = true;
                try {
                    process.kill(pid, 0);
                } catch (e) {
                    alive = e && e.code === 'EPERM';
                }
                if (alive) {
                    logger.error(`يوجد نسخة أخرى من البوت تعمل على نفس الجلسة (PID ${pid}). إيقاف هذه النسخة لتفادي تعارض المفاتيح.`);
                    process.exit(0);
                }
            }
        }
        fs.writeFileSync(lockPath, String(process.pid));
        const release = () => {
            try {
                if (String(fs.readFileSync(lockPath, 'utf8')).trim() === String(process.pid)) {
                    fs.unlinkSync(lockPath);
                }
            } catch {}
        };
        process.on('exit', release);
        process.on('SIGINT', release);
        process.on('SIGTERM', release);
    } catch (e) {
        logger.warn('تعذر إنشاء قفل الجلسة: ' + (e.message || e));
    }
}

async function startBot() {
    try {
        printBanner();

        pairingRequested = false;

        const sessionDir = process.env.CONNECTION_FOLDER || path.join(import.meta.dirname, 'ملف_الاتصال');
        await fs.ensureDir(sessionDir);

        acquireInstanceLock(sessionDir);

        if (activeSock) {
            try { activeSock.ev.removeAllListeners(); } catch {}
            try { activeSock.end(undefined); } catch {}
            activeSock = null;
        }

        const { state, saveCreds } = await useMultiFileAuthState(sessionDir);
        const keyStore = makeCacheableSignalKeyStore(state.keys, pino({ level: 'silent' }));

        let version = [2, 3000, 1023567873];
        try {
            const v = await fetchLatestBaileysVersion();
            if (v && v.version) version = v.version;
        } catch {
            logger.warn('تعذر جلب أحدث إصدار من baileys — يتم استخدام الإصدار الافتراضي');
        }

        const sock = makeWASocket({
            version,
            auth: { creds: state.creds, keys: keyStore },
            printQRInTerminal: false,
            browser: ['Ubuntu', 'Chrome', '120.0.0'],
            logger: pino({ level: 'silent' }),
            markOnlineOnConnect: true,
            generateHighQualityLinkPreview: false,
            syncFullHistory: false,
            connectTimeoutMs: 60000,
            defaultQueryTimeoutMs: 60000,
            keepAliveIntervalMs: 25000,
        });

        activeSock = sock;

        sock.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect, qr } = update;

            if (connection === 'connecting') {
                logger.info('جاري الاتصال بواتساب...');
            }

            if (connection === 'connecting' || connection === 'open') {
                if (!sock.authState.creds.registered && !pairingRequested) {
                    pairingRequested = true;

                    await new Promise(r => setTimeout(r, 1500));

                    console.log('\n' + RULE);
                    console.log('  ' + chalk.hex('#FFD700').bold('🔗 ربط جهاز جديد'));
                    console.log(RULE);

                    let phoneNumber = String(config.pairingNumber || '').replace(/[^0-9]/g, '');

                    if (!phoneNumber && process.stdin.isTTY) {
                        console.log(chalk.dim('  (اكتب "#" للإلغاء)\n'));
                        const answer = await question(chalk.bgRed.white(' رقم الهاتف (مع كود البلد، بدون +): '));
                        if (String(answer).trim() === '#') { process.exit(0); return; }
                        phoneNumber = String(answer).replace(/[^0-9]/g, '');
                    }

                    if (!phoneNumber || !phoneNumber.match(/^\d{7,15}$/)) {
                        logger.error('لم يتم ضبط رقم الربط. أضف رقمك في config.js -> pairingNumber ثم أعد التشغيل.');
                        pairingRequested = false;
                        return;
                    }

                    try {
                        let customCode = String(config.pairingCode || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
                        if (customCode.length !== 8) customCode = undefined;

                        const code = await sock.requestPairingCode(phoneNumber, customCode);
                        const formatted = code.match(/.{1,4}/g)?.join('-') || code;
                        console.log('  ' + chalk.bgHex('#FFD700').black.bold(`  ${formatted}  `));
                        console.log(RULE);
                        console.log(chalk.dim('  واتساب ← الأجهزة المرتبطة ← ربط جهاز ← ربط برمز\n'));
                    } catch (err) {
                        logger.error('فشل طلب رمز الربط: ' + err.message);
                        pairingRequested = false;
                    }
                }
            }

            if (connection === 'open') {
                const connectedRule = chalk.hex('#00E676')('━'.repeat(48));
                console.log('\n' + connectedRule);
                console.log(
                    '  ' + chalk.hex('#00E676').bold('✓ متصل بواتساب') +
                    chalk.gray('   •   ') + chalk.white(sock.user?.id || '')
                );
                console.log(connectedRule + '\n');

                try {
                    const { addEliteNumber } = (await import('./haykala/elite.js')).default;
                    const botNumber = sock.user.id.split(':')[0].replace(/[^0-9]/g, '');
                    addEliteNumber(botNumber);

                    try {
                        const jid = `${botNumber}@s.whatsapp.net`;
                        const [info] = await sock.onWhatsApp(jid);
                        if (info?.lid) {
                            const lidNumber = info.lid.replace(/[^0-9]/g, '');
                            addEliteNumber(lidNumber);
                        }
                    } catch {}

                    try {
                        const ownerNumbers = new Set();
                        const collectOwner = (value) => {
                            const num = String(value || '').replace(/[^0-9]/g, '');
                            if (num) ownerNumbers.add(num);
                        };
                        collectOwner(config.owner);
                        (config.owners || []).forEach(collectOwner);

                        for (const num of ownerNumbers) {
                            addEliteNumber(num);
                            try {
                                const [info] = await sock.onWhatsApp(`${num}@s.whatsapp.net`);
                                if (info?.lid) {
                                    addEliteNumber(String(info.lid).replace(/[^0-9]/g, ''));
                                }
                            } catch {}
                        }

                        if (ownerNumbers.size) {
                            logger.info(`تم تسجيل المالكين في النخبة: ${[...ownerNumbers].join(', ')}`);
                        }
                    } catch (e) {
                        logger.warn('تنبيه (تسجيل المالكين): ' + (e.message || ''));
                    }

                    logger.info(`رقم البوت في النخبة: ${botNumber}`);
                } catch (e) {
                    logger.warn('تنبيه: ' + (e.message || ''));
                }

                if (process.send) process.send('ready');
                listenToConsole(sock);
            }

            if (connection === 'close') {
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                const reason = lastDisconnect?.error?.message || 'سبب غير معروف';
                logger.warn(`انقطع الاتصال [${statusCode || '?'}]: ${reason}`);

                const isLoggedOut = statusCode === DisconnectReason.loggedOut;
                const isBanned = statusCode === 401 || statusCode === 403;

                if (isLoggedOut || isBanned) {
                    logger.error('تم تسجيل الخروج أو الحساب محظور. يرجى ربط رقم جديد.');
                    logger.warn('احذف مجلد "ملف_الاتصال" وأعد التشغيل.');
                    process.exit(1);
                } else {
                    try { sock.ev.removeAllListeners(); } catch {}
                    if (activeSock === sock) activeSock = null;

                    if (reconnectScheduled) return;
                    reconnectScheduled = true;
                    logger.info('إعادة الاتصال خلال 5 ثواني...');
                    setTimeout(() => { reconnectScheduled = false; startBot(); }, 5000);
                }
            }
        });

        sock.ev.on('messages.upsert', async (m) => {
            try {
                const { handleMessages } = (await import('./handlers/handler.js')).default;
                await handleMessages(sock, m);
            } catch (err) {
                logger.error('خطأ في معالجة الرسالة: ' + err.message);
            }
        });

        sock.ev.on('creds.update', saveCreds);

    } catch (err) {
        logger.error('خطأ في التشغيل: ' + (err.message || err));
        logger.info('إعادة المحاولة خلال 5 ثواني...');
        setTimeout(startBot, 5000);
    }
}

function listenToConsole(sock) {
    if (consoleBound) return;
    consoleBound = true;
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.on('line', () => {});
    rl.on('error', () => {});
}

export default { playSound };
silenceDecryptNoise();

if (process.env.ZENON_BANNER_ONLY === '1') {
    printBanner();
} else {
    startBot();
}
