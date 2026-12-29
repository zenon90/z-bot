import __req0 from './plugins.js';
const { loadPlugins, getPlugins } = __req0;
import config from '../config.js';
import logger from '../utils/console.js';
import fs from 'fs-extra';
import path from 'path';
import __req1 from '../haykala/elite.js';
const { isElite } = __req1;
import __req2 from '../haykala/identity.js';
const { recognizeSender } = __req2;
import __req3 from '../utils/interactive.js';
const { decorate } = __req3;
import __req4 from '../utils/reader.js';
const { dfail, getDeniedAccessType, interceptRefusal } = __req4;

async function playSound(name) {
    try {
        const { default: main } = await import('../main.js');
        main.playSound(name);
    } catch {}
}

const commands = new Map();

function installRefusalInterceptor(sock) {
    if (!sock || sock.__refusalInterceptor) return;
    const original = sock.sendMessage.bind(sock);
    sock.__refusalInterceptor = original;
    sock.sendMessage = async (jid, content, opts) => {
        try {
            if (!sock.__refusalBypass && sock.__activeMsg && content && content.text) {
                const sent = await interceptRefusal(sock, jid, content, sock.__activeMsg);
                if (sent) return sent;
            }
        } catch {}
        return original(jid, content, opts);
    };
}

function extractInteractiveReply(message) {
    const m = message.message || {};

    const interactive = m.interactiveResponseMessage;
    if (interactive) {
        const params = interactive.nativeFlowResponseMessage?.paramsJson;
        if (params) {
            try {
                const parsed = JSON.parse(params);
                const id = parsed && (parsed.id || parsed.selectedId || parsed.selected_id);
                if (id) return String(id);
            } catch {}
        }
        if (interactive.body?.text) return String(interactive.body.text);
    }

    const list = m.listResponseMessage;
    if (list) {
        const id = list.singleSelectReply?.selectedRowId;
        if (id) return String(id);
        if (list.title) return String(list.title);
    }

    const buttons = m.buttonsResponseMessage;
    if (buttons) {
        if (buttons.selectedButtonId) return String(buttons.selectedButtonId);
        if (buttons.selectedDisplayText) return String(buttons.selectedDisplayText);
    }

    const template = m.templateButtonReplyMessage;
    if (template) {
        if (template.selectedId) return String(template.selectedId);
        if (template.selectedDisplayText) return String(template.selectedDisplayText);
    }

    return null;
}

function resolveCategoryReply(text) {
    const normalized = String(text).trim().toLowerCase();
    if (!normalized) return null;
    const plugins = getPlugins();
    for (const plugin of Object.values(plugins)) {
        if (!plugin || plugin.hidden || !plugin.category) continue;
        const category = String(plugin.category).toLowerCase();
        if (normalized === category || normalized === decorate(category).toLowerCase()) {
            return category;
        }
    }
    return null;
}

function cmd(options = {}) {    if (!options.name || !options.exec) {
        throw new Error('يجب تحديد اسم الأمر ودالة التنفيذ');
    }

    commands.set(options.name.toLowerCase(), {
        name: options.name,
        exec: options.exec,
        description: options.description || '',
        usage: options.usage || '',
        category: options.category || 'عام',
        cooldown: options.cooldown || 0,
        owner: options.owner || false,
        group: options.group || false,
    });

    logger.info(`تم تسجيل الأمر: ${options.name}`);
}

async function handleMessages(sock, { messages }) {
    let message;
    try {
        message = messages[0];
        if (!message) return;
        if (message.key.fromMe) return;

        installRefusalInterceptor(sock);
        sock.__activeMsg = message;


        let body = message.message?.conversation ||
                     message.message?.extendedTextMessage?.text ||
                     message.message?.imageMessage?.caption ||
                     message.message?.videoMessage?.caption || '';

        const currentPrefix = config.prefix;

        if (!body) {
            const reply = extractInteractiveReply(message);
            if (!reply) return;
            const text = reply.trim();
            const category = resolveCategoryReply(text);
            if (category) {
                body = `${currentPrefix}اوامر ${category}`;
            } else {
                body = text.startsWith(currentPrefix) ? text : currentPrefix + text;
            }
            message.message = { conversation: body };
        }

        if (!body.startsWith(currentPrefix)) return;

        const parts = body.slice(currentPrefix.length).trim().split(/\s+/);
        const command = parts[0];
        const args = parts.slice(1);
        if (!command) return;

        const commandKey = command.toLowerCase();
        logger.info(`تم استلام أمر: ${command} من: ${message.key.remoteJid}`);

        const botPath = path.join(import.meta.dirname, '../data/bot.txt');
        let botStatus = '[on]';
        try {
            if (fs.existsSync(botPath)) {
                botStatus = fs.readFileSync(botPath, 'utf8').trim();
            }
        } catch (err) {
            logger.warn('تعذر قراءة ملف bot.txt:', err.message);
        }

        if (botStatus === '[off]' && commandKey !== 'bot') {
            logger.warn(`البوت موقوف. تجاهل الأمر: ${command}`);
            return;
        }

        let senderNumber;
        if (message.key.remoteJid.endsWith('@g.us')) {
            senderNumber = message.key.participant?.split('@')[0] || '';
        } else {
            senderNumber = message.key.remoteJid.split('@')[0];
        }

        const recognition = recognizeSender(message);

        const modePath = path.join(import.meta.dirname, '../data/mode.txt');
        let eliteMode = false;
        try {
            if (fs.existsSync(modePath)) {
                const modeValue = fs.readFileSync(modePath, 'utf8').trim();
                eliteMode = modeValue === '[on]';
            }
        } catch (err) {
            logger.warn('تعذر قراءة ملف mode.txt:', err.message);
        }

        if (eliteMode && !recognition.recognized) {
            logger.warn(`تجاهل من غير النخبة: ${senderNumber}`);
            return;
        }

        const plugins = await loadPlugins();

        const handler = plugins[command] || plugins[commandKey];
        if (!handler) {
            logger.warn(`أمر غير معروف: ${command}`);
            return;
        }

        message.args = args;
        message.command = command;
        message.prefix = currentPrefix;

        const chatJid = message.key.remoteJid;
        const isGroup = chatJid.endsWith('@g.us');

        const accessCtx = {
            isOwner: recognition.isOwner,
            isElite: recognition.recognized || recognition.isOwner,
            isGroup,
            isAdmin: false,
            isBotAdmin: false
        };

        if (isGroup) {
            try {
                const meta = await sock.groupMetadata(chatJid);
                const senderJid = message.key.participant || message.key.remoteJid;
                const selfId = String((sock.user && (sock.user.id || sock.user.jid)) || '')
                    .split(':')[0]
                    .split('@')[0];
                accessCtx.isAdmin = meta.participants.some(
                    (p) => p.id === senderJid && (p.admin === 'admin' || p.admin === 'superadmin')
                );
                accessCtx.isBotAdmin = meta.participants.some(
                    (p) => p.id.split('@')[0] === selfId && (p.admin === 'admin' || p.admin === 'superadmin')
                );
            } catch {}
        }

        if (handler.elite && !recognition.isOwner) {
            logger.warn(`محاولة أمر نخبة من غير مصرح: ${senderNumber}`);
            await dfail('owner', message, sock);
            return;
        }

        const denied = getDeniedAccessType(handler, accessCtx);
        if (denied) {
            logger.warn(`منع الوصول (${denied}): ${senderNumber}`);
            await dfail(denied, message, sock);
            return;
        }

        if (typeof handler === 'function') {
            await handler(sock, message, args);
        } else if (typeof handler.execute === 'function') {
            await handler.execute(sock, message, args);
        } else {
            throw new Error('المعالج غير صالح: لا توجد دالة execute');
        }

        logger.success(`تم تنفيذ الأمر: ${command}`);
    } catch (error) {
        logger.error(`✗ خطأ في معالجة الرسالة: ${error.stack || error.message}`);
        playSound('ERROR.mp3');
        if (message?.key?.remoteJid) {
            await sock.sendMessage(message.key.remoteJid, {
                text: config.messages.error
            }).catch(() => {});
        }
    }
}

async function handleCommand(sock, msg, command, args) {
    const c = commands.get(command.toLowerCase());
    if (!c) return;

    try {
        if (c.owner && !(config.owners || []).includes(msg.sender)) {
            return dfail('owner', msg, sock);
        }

        if (c.group && !msg.isGroup) {
            return dfail('group', msg, sock);
        }

        if (msg.isGroup && config.allowedGroups.length > 0 && !config.allowedGroups.includes(msg.chat)) {
            return dfail('restrict', msg, sock);
        }

        await c.exec(sock, msg, args);
    } catch (error) {
        logger.error(`✗ خطأ في تنفيذ الأمر ${command}:`, error);
        playSound('ERROR.mp3');
        msg.reply(config.messages.error);
    }
}

function createPluginHandler(options = {}) {
    const pluginHandler = options.execute || (() => {});
    pluginHandler.elite = options.elite || false;
    pluginHandler.group = options.group || false;
    pluginHandler.desc = options.desc || 'لا يوجد وصف';
    pluginHandler.command = options.command || 'لا يوجد أمر محدد';
    pluginHandler.usage = options.usage || 'لا توجد معلومات استخدام';
    return pluginHandler;
}

function handleMessagesLoader() {
    logger.info("تم تهيئة نظام الرسائل بنجاح.");
}

export default {
    handleMessages,
    handleCommand,
    cmd,
    commands,
    createPluginHandler,
    handleMessagesLoader
};
