/**
 * Node 后端监听 & 自动重启模块
 * 纯粹的 nodemon 封装，按需监听源码/配置文件并重启服务
 */

const path = require('path');
const logger = require('../utils/logger');
const printBanner = require('../utils/banner');

function node(config = {}) {
	printBanner(); 
    const {
        watchDir = [],
        watchFileExt = 'js,json,env',
        ignoreDir = ['node_modules'],
        entryFile,
        execMap = { js: 'node --env-file=.env' },
        once = false
    } = config;

    if (!entryFile) {
        logger.error('❌ [node] 配置缺少 entryFile (要启动的脚本文件)');
        return { close() {} };
    }

    let nodemon;
    try { nodemon = require('nodemon'); } catch {
        logger.error('❌ 未安装 nodemon，请运行: npm i -D nodemon');
        return { close() {} };
    }

    // 👇 关键：统一转换为绝对路径
    const absEntry = path.resolve(entryFile);
    const watchDirs = (Array.isArray(watchDir) ? watchDir : [watchDir]).map(p => path.resolve(p));
    const ignoreDirs = Array.isArray(ignoreDir) ? ignoreDir : [ignoreDir];

    // 如果 once 为 true，仅执行一次，不监听
    if (once) {
        const { spawn } = require('child_process');
        const ext = path.extname(absEntry).slice(1) || 'js';
        const cmdStr = execMap[ext] || execMap['js'] || 'node';
        const [cmd, ...args] = cmdStr.split(' ');
        
        logger.info(`🚀 运行一次 Node 服务: ${cmdStr} ${entryFile}`);
        const child = spawn(cmd, [...args, absEntry], { stdio: 'inherit' });
        
        return {
            close() { 
                if (!child.killed) child.kill(); 
                logger.info('⏹ Node 服务已停止');
            }
        };
    }

    // 正常监听模式
    nodemon({
        script: absEntry,
        watch: watchDirs,
        ext: watchFileExt,
        ignore: ignoreDirs,
        execMap: execMap,
        stdout: true,
        stdin: 'inherit',
    });

    nodemon
        .on('start', () => logger.success(`\n🚀 Node 服务已启动: ${entryFile}\n`))
        .on('crash', () => logger.warn('⚠️ Node 服务崩溃，将自动重启...'))
        .on('quit', () => logger.info('⏹ Node 服务已终止'));

    return {
        close() {
            nodemon.emit('quit');
        }
    };
}

module.exports = node;