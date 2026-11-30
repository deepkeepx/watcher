/**
 * SCSS 编译 & 监听模块
 */

const fs   = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const { ensureDir, fmtSize, isPartial, isInDir, getOutPath, collectFiles } = require('../utils/helpers');
const logger = require('../utils/logger');
const printBanner = require('../utils/banner');

function scss(config = {}) {
    let { watchDir, buildDir, outDir, compress = true, once = false, buildDirMerge = false, buildDirRecursive = true } = config;

    // 兼容单字符串或数组
    if (!Array.isArray(watchDir)) watchDir = watchDir ? [watchDir] : [];
    if (!buildDir) buildDir = watchDir;
    if (!Array.isArray(buildDir)) buildDir = buildDir ? [buildDir] : [];

    // �� 关键：统一转换为绝对路径
    watchDir = watchDir.map(p => path.resolve(p));
    buildDir = buildDir.map(p => path.resolve(p));
    outDir = path.resolve(outDir);

    if (!watchDir.length || !buildDir.length || !outDir) {
        logger.error('❌ [scss] 配置缺少 watchDir / buildDir / outDir');
        return { close() {} };
    }

    // �� 核心：决定输出路径的基准目录
    // buildDirMerge=true  -> 基于 buildDir（拍平，去掉 buildDir 目录名，子层级保留，同名后者覆盖前者）
    // buildDirMerge=false -> 基于 watchDir（保留 buildDir 目录名，如 views/ views_dev/）
    const pathBaseDirs = buildDirMerge ? buildDir : watchDir;

    let sassModule = null;
    try { sassModule = require('sass'); } catch {}

    const pending  = new Set();
    let timer      = null;
    let running    = false;

    function schedule(files) {
        files.forEach(f => pending.add(f));
        if (timer) clearTimeout(timer);
        timer = setTimeout(flush, 300);
    }

    async function flush() {
        if (running) return;
        running = true;
        try {
            const files = [...pending];
            pending.clear();
            for (const f of files) await compile(f);
        } finally { running = false; }
    }

    async function compile(file) {
        if (!file || !fs.existsSync(file)) return false;
        const abs = path.resolve(file);
        if (isPartial(abs)) return false;

        // �� 使用 pathBaseDirs
        const outPath = getOutPath(abs, pathBaseDirs, outDir, '.min.css');
        ensureDir(path.dirname(outPath));

        logger.info(`�� SCSS: ${path.relative(process.cwd(), abs)} → ${path.relative(process.cwd(), outPath)}`);

        if (sassModule) {
            try {
                const result = sassModule.compile(abs, { style: compress ? 'compressed' : 'expanded', sourceMap: false });
                fs.writeFileSync(outPath, result.css);
                logger.success(`  ✓ ${path.relative(process.cwd(), outPath)} (${fmtSize(outPath)})`);
                return true;
            } catch (e) {
                logger.error(`  ✗ SCSS 编译失败: ${abs}`);
                logger.error(`    ${e.message}`);
                return false;
            }
        }

        return new Promise((resolve) => {
            const child = spawn('sass', [abs, outPath, compress ? '--style=compressed' : '--style=expanded', '--no-source-map'], { stdio: 'ignore' });
            child.on('close', (code) => {
                if (code === 0) {
                    logger.success(`  ✓ ${path.relative(process.cwd(), outPath)} (${fmtSize(outPath)})`);
                    resolve(true);
                } else {
                    logger.error(`  ✗ sass CLI 编译失败: ${abs}`);
                    resolve(false);
                }
            });
            child.on('error', () => {
                logger.error('❌ 找不到 sass 命令，请安装: npm i -D sass');
                resolve(false);
            });
        });
    }

    async function buildAll() {
        printBanner();
        ensureDir(outDir);
        const entries = collectFiles(buildDir, '.scss', buildDirRecursive).filter(f => !isPartial(f));
        logger.info(`\n�� SCSS: ${entries.length} 个入口文件`);
        // 遍历顺序 = buildDir 数组顺序，保证后者覆盖前者
        for (const f of entries) await compile(f);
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
            if (!abs.endsWith('.scss')) return;

            const isBuild = isInDir(abs, buildDir);

            if (event === 'unlink') {
                if (isBuild && !isPartial(abs)) {
                    // �� 删除产物也用 pathBaseDirs
                    const out = getOutPath(abs, pathBaseDirs, outDir, '.min.css');
                    fs.rm(out, { force: true });
                    logger.warn(`�� 删除: ${path.relative(process.cwd(), out)}`);
                } else {
                    schedule(collectFiles(buildDir, '.scss', buildDirRecursive).filter(f => !isPartial(f)));
                }
            } else {
                if (isPartial(abs) || !isBuild) {
                    schedule(collectFiles(buildDir, '.scss', buildDirRecursive).filter(f => !isPartial(f)));
                } else {
                    schedule([abs]);
                }
            }
        });
        logger.info('\n�� SCSS 监听中...');
    }

    buildAll().then(() => { if (!once) startWatch(); }).catch((err) => { logger.error('❌ SCSS 构建失败:', err); });

    return {
        close() {
            if (timer) clearTimeout(timer);
            if (watcher) watcher.close();
            logger.info('⏹ SCSS 监听已停止');
        },
    };
}

module.exports = scss;