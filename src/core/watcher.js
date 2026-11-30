/**
 * 合并构建器：同时调度 scss / js / node 多个子模块
 */

const scss = require('./scss');
const js   = require('./js');
const node = require('./node');
const logger = require('../utils/logger');

function watcher(config = {}) {
    const { scss: scssConfig, js: jsConfig, node: nodeConfig, obfuscate, compress, once, buildDirMerge, buildDirRecursive, globalName } = config;
    const controllers = [];

    if (scssConfig) {
        controllers.push(scss({
            ...scssConfig,
            compress: scssConfig.compress ?? compress ?? true,
            buildDirMerge: scssConfig.buildDirMerge ?? buildDirMerge ?? false,
            buildDirRecursive: scssConfig.buildDirRecursive ?? buildDirRecursive ?? true,
            once: scssConfig.once ?? once ?? false,
        }));
    }

    if (jsConfig) {
        controllers.push(js({
            ...jsConfig,
            obfuscate: jsConfig.obfuscate ?? obfuscate ?? true,
            compress: jsConfig.compress ?? compress ?? true,
            buildDirMerge: jsConfig.buildDirMerge ?? buildDirMerge ?? false,
            buildDirRecursive: jsConfig.buildDirRecursive ?? buildDirRecursive ?? true,
            // 👇 globalName 只对 js 有意义，顶层作为默认，子配置可覆盖；不传即 undefined（不挂载）
            globalName: jsConfig.globalName ?? globalName,
            once: jsConfig.once ?? once ?? false,
        }));
    }

    if (nodeConfig) {
        controllers.push(node({
            ...nodeConfig,
            once: nodeConfig.once ?? once ?? false,
        }));
    }

    if (controllers.length === 0) {
        logger.warn('⚠️  watcher 配置为空，未启动任何监听');
    }

    logger.info(`\n🚀 合并构建器已启动 (${controllers.length} 个子模块)`);

    return {
        close() {
            controllers.forEach((c) => c.close());
            logger.info('\n⏹ 所有监听与服务已停止');
        },
    };
}

module.exports = watcher;