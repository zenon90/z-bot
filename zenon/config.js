let prefix = '.';

export default {
    botName: 'zenon',
    version: '3.0.0',
    owner: '201117092028',

    pairingNumber: '201278205911',
    pairingCode: 'zeno1099',

    silenceDecryptErrors: true,

    owners: [
        '201117092028',
        '201278205911',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        '',
        ''
    ],

    defaultPrefix: '.',
    get prefix() {
        return prefix;
    },
    set prefix(newPrefix) {
        if (newPrefix && typeof newPrefix === 'string') {
            prefix = newPrefix;
        }
    },

    allowedGroups: [],

    messages: {
        error: '❌ حدث خطأ أثناء تنفيذ الأمر',
        noPermission: 'ليس لديك صلاحية لاستخدام هذا الأمر',
        groupOnly: 'هذا الأمر متاح فقط في المجموعات',
        ownerOnly: 'هذا الأمر متاح فقط للنخبة',
        notAllowedGroup: 'عذراً، البوت لا يعمل في هذه المجموعة'
    },

    images: {
        dfailThumb: 'https://i.supaimg.com/877a4c45-0dff-4d7d-a6ef-e00d7e25c50a/d8badbb7-98c0-4a4e-9399-43c7022eaf8e.jpg',
        previewThumb: 'https://i.supaimg.com/877a4c45-0dff-4d7d-a6ef-e00d7e25c50a/d8badbb7-98c0-4a4e-9399-43c7022eaf8e.jpg',
        dfailPool: [
            'https://i.supaimg.com/877a4c45-0dff-4d7d-a6ef-e00d7e25c50a/d8badbb7-98c0-4a4e-9399-43c7022eaf8e.jpg',
            'https://i.supaimg.com/877a4c45-0dff-4d7d-a6ef-e00d7e25c50a/d8badbb7-98c0-4a4e-9399-43c7022eaf8e.jpg'
        ]
    },

    dfail: {
        style: 'cart',
        title: '✦ Zenon ✦',
        desc: '',
        url: 'https://whatsapp.com/channel/0029VbCWpX25EjxzFa9OQu2b'
    },

    dfailMessages: {
        rowner: '✦ هذا الأمر لقائد  فقط.',
        owner: '✦ هذا الأمر للمالك/المطوّر فقط.',
        premium: '✦ هذا الأمر للمشتركين (Premium) فقط.',
        group: '✦ هذا الأمر متاح داخل المجموعات فقط.',
        private: '✦ هذا الأمر متاح في الخاص فقط.',
        admin: '✦ هذا الأمر لمشرفي المجموعة فقط.',
        botAdmin: '✦ يجب أن أكون مشرفاً لتنفيذ هذا الأمر.',
        restrict: '✦ هذا الأمر مقيّد.'
    },

    colors: {
        success: '\x1b[32m',
        error: '\x1b[31m',
        info: '\x1b[36m',
        warn: '\x1b[33m',
        reset: '\x1b[0m'
    }
};