/**
 * 前端 JS 打包编译 & 混淆 & 监听模块
 */

const fs   = require('fs');
const path = require('path');

const { ensureDir, fmtSize, isInDir, getOutPath, collectFiles } = require('../utils/helpers');
const logger = require('../utils/logger');
const printBanner = require('../utils/banner');

const OBFUSCATOR_OPTIONS = {
    compact: true, stringArray: true, stringArrayEncoding: ['base64'],
    stringArrayThreshold: 0.75, identifierNamesGenerator: 'hexadecimal',
    renameGlobals: false, selfDefending: false, debugProtection: false,
};

function js(config = {}) {
    let { watchDir, buildDir, outDir, obfuscate = true, compress = true, once = false, buildDirMerge = false, buildDirRecursive = true, globalName } = config;

    if (!Array.isArray(watchDir)) watchDir = watchDir ? [watchDir] : [];
    if (!buildDir) buildDir = watchDir;
    if (!Array.isArray(buildDir)) buildDir = buildDir ? [buildDir] : [];

    // 👇 关键：统一转换为绝对路径
    watchDir = watchDir.map(p => path.resolve(p));
    buildDir = buildDir.map(p => path.resolve(p));
    outDir = path.resolve(outDir);

    if (!watchDir.length || !buildDir.length || !outDir) {
        logger.error('❌ [js] 配置缺少 watchDir / buildDir / outDir');
        return { close() {} };
    }

    // 👇 核心：决定输出路径的基准目录
    const pathBaseDirs = buildDirMerge ? buildDir : watchDir;

    let esbuild, Obfuscator = null;
    try { esbuild = require('esbuild'); } catch {
        logger.error('❌ 未安装 esbuild，请运行: npm i -D esbuild');
        return { close() {} };
    }
    if (obfuscate) {
        try { Obfuscator = require('javascript-obfuscator'); } catch {
            logger.warn('⚠️  未安装 javascript-obfuscator，将跳过混淆');
            obfuscate = false;
        }
    }

    const pending  = new Set();
    let timer      = null, running = false, forceAll = false;

    function schedule(files, needAll = false) {
        files.forEach(f => pending.add(f));
        forceAll = needAll || forceAll;
        if (timer) clearTimeout(timer);
        timer = setTimeout(flush, 300);
    }

    async function flush() {
        if (running) return;
        running = true;
        try {
            const needAll = forceAll;
            forceAll = false;
            const files = [...pending];
            pending.clear();

            if (needAll) {
                logger.info('\n🔁 依赖变化，全量重建 JS 入口...');
                for (const f of collectFiles(buildDir, '.js', buildDirRecursive)) await build(f);
            } else {
                for (const f of files) await build(f);
            }
        } finally { running = false; }
    }

    async function build(file) {
        if (!file || !fs.existsSync(file)) return false;
        const abs = path.resolve(file);
        const outPath = getOutPath(abs, pathBaseDirs, outDir, '.min.js');
        ensureDir(path.dirname(outPath));

        // 👇 动态解析 globalName：支持 字符串 / 函数 / 不传(undefined)
        //    - 不传        -> 不挂载全局变量（纯 IIFE，适合 ES Module 引入场景）
        //    - 字符串      -> 所有入口共用该名字（适合单入口，如 'dkx'）
        //    - 函数(file)  -> 按入口文件返回不同名字（适合多入口，互不覆盖）
        const gName = typeof globalName === 'function' ? globalName(abs) : globalName;

        const start = Date.now();
        try {
            const result = await esbuild.build({
                bundle: true, write: false, format: 'iife', platform: 'browser',
                target: ['es2015'], minify: compress, sourcemap: false,
                legalComments: 'none', logLevel: 'silent', entryPoints: [abs],
                // 只有真正传了非空名字才注入 globalName，避免污染 window
                ...(gName ? { globalName: gName } : {}),
            });

            let code = result.outputFiles[0].text;
            let obfMs = 0;
            if (obfuscate && Obfuscator) {
                const t = Date.now();
                code = Obfuscator.obfuscate(code, OBFUSCATOR_OPTIONS).getObfuscatedCode();
                obfMs = Date.now() - t;
            }

            fs.writeFileSync(outPath, code);
            const timeInfo = obfuscate ? `bundle=${Date.now() - start}ms, obf=${obfMs}ms` : `bundle=${Date.now() - start}ms`;
            logger.success(`  ✓ ${path.relative(process.cwd(), outPath)} (${fmtSize(outPath)}, ${timeInfo})`);
            return true;
        } catch (err) {
            logger.error(`  ✗ JS 打包失败: ${abs}`);
            logger.error(`    ${err.message}`);
            return false;
        }
    }

    async function buildAll() {
        printBanner();
        ensureDir(outDir);
        const entries = collectFiles(buildDir, '.js', buildDirRecursive);
        logger.info(`\n📦 JS: ${entries.length} 个入口文件`);
        // 遍历顺序 = buildDir 数组顺序，保证后者覆盖前者
        for (const f of entries) await build(f);
    }

    let watcher = null;
    function startWatch() {
        let chokidar;
        try { chokidar = require('chokidar'); } catch {
            logger.error('❌ 未安装 chokidar，请运行: npm i -D chokidar');
            return;
        }

        watcher = chokidar.watch(watchDir, { ignoreInitial: true, ignored: /node_modules/ });

        watcher.on('all', (event, file) => {
            if (!['add', 'change', 'unlink'].includes(event)) return;
            const abs = path.resolve(file);
            if (!abs.endsWith('.js') || abs.endsWith('.min.js')) return;

            const isBuild = isInDir(abs, buildDir);

            if (event === 'unlink') {
                if (isBuild) {
                    const out = getOutPath(abs, pathBaseDirs, outDir, '.min.js');
                    fs.rm(out, { force: true });
                    logger.warn(`🗑 删除: ${path.relative(process.cwd(), out)}`);
                } else {
                    schedule([], true);
                }
            } else {
                schedule([abs], !isBuild);
            }
        });
        logger.info('\n👀 JS 监听中...');
    }

    buildAll().then(() => { if (!once) startWatch(); }).catch((err) => { logger.error('❌ JS 构建失败:', err); });

    return {
        close() {
            if (timer) clearTimeout(timer);
            if (watcher) watcher.close();
            logger.info('⏹ JS 监听已停止');
        },
    };
}

module.exports = js;