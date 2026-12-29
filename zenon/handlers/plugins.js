import fs from 'fs-extra';
import path from 'path';
import { pathToFileURL } from 'url';
import logger from '../utils/console.js';
import config from '../config.js';

let loadedPlugins = {};

const pluginCache = new Map();

async function loadPluginDir(dirPath, pluginsObj) {
    try {
        await fs.ensureDir(dirPath);
        const files = await fs.readdir(dirPath);
        const pluginFiles = files.filter(file => file.endsWith('.js'));

        for (const file of pluginFiles) {
            const pluginPath = path.join(dirPath, file);
            try {
                const stat = await fs.stat(pluginPath);
                const cached = pluginCache.get(pluginPath);

                let plugin;
                if (cached && cached.mtimeMs === stat.mtimeMs) {
                    plugin = cached.plugin;
                } else {
                    const mod = await import(`${pathToFileURL(pluginPath).href}?v=${stat.mtimeMs}`);
                    plugin = mod.default;
                    pluginCache.set(pluginPath, { mtimeMs: stat.mtimeMs, plugin });
                }

                if (plugin && typeof plugin.execute === 'function') {
                    if (!plugin.command) {
                        logger.warn(`تم تجاهل ${file}: لا يوجد اسم أمر`);
                        continue;
                    }
                    const cmdKey = plugin.command.toString().toLowerCase();
                    pluginsObj[cmdKey] = plugin;
                    pluginsObj[plugin.command] = plugin;
                }
            } catch (error) {
                logger.error(`فشل تحميل الإضافة ${file}: ${error.message}`);
            }
        }
    } catch (error) {
        logger.error(`فشل في قراءة مجلد الإضافات ${dirPath}: ${error.message}`);
    }
}

async function loadPlugins() {
    try {
        loadedPlugins = {};

        const pluginsDir = path.join(import.meta.dirname, '../plugins');
        const pluginsPlusDir = path.join(import.meta.dirname, '../plugin++');

        await loadPluginDir(pluginsDir, loadedPlugins);
        await loadPluginDir(pluginsPlusDir, loadedPlugins);

        return loadedPlugins;
    } catch (error) {
        logger.error('فشل في تحميل الإضافات:', error);
        return {};
    }
}

export default {
    loadPlugins,
    getPlugins: () => loadedPlugins
};
