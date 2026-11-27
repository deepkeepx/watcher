/**
 * 构建脚本：将 src/ 打包为 dist/cjs 和 dist/esm 双格式
 * 运行: node build.js
 */

const esbuild = require('esbuild');
const fs      = require('fs');
const path    = require('path');
const pkg     = require('./package.json'); // 👈 读取 package.json 获取版本

/* 需要 external 的第三方依赖（不打入 bundle） */
const EXTERNALS = [
    'chokidar',
    'esbuild',
    'javascript-obfuscator',
    'nodemon',
    'sass',
];

async function build() {
    const distCjs = path.join(__dirname, 'dist', 'cjs');
    const distEsm = path.join(__dirname, 'dist', 'esm');

    fs.mkdirSync(distCjs, { recursive: true });
    fs.mkdirSync(distEsm, { recursive: true });

    // 👇 提取公共配置，包含 define 注入
    const commonOptions = {
        entryPoints: ['src/index.js'],
        bundle: true,
        platform: 'node',
        external: EXTERNALS,
        define: {
            '__VERSION__': JSON.stringify(pkg.version) // 👈 关键：将版本号注入代码
        },
    };

    /* ---------- CommonJS ---------- */
    await esbuild.build({
        ...commonOptions,
        format: 'cjs',
        outfile: path.join(distCjs, 'index.js'),
    });

    /* ---------- ES Modules ---------- */
    await esbuild.build({
        ...commonOptions,
        format: 'esm',
        outfile: path.join(distEsm, 'index.js'),
    });

    /* ---------- 模块类型标记 ---------- */
    fs.writeFileSync(path.join(distCjs, 'package.json'), JSON.stringify({ type: 'commonjs' }, null, 4));
    fs.writeFileSync(path.join(distEsm, 'package.json'), JSON.stringify({ type: 'module' }, null, 4));

    console.log(`✅ 构建完成 → dist/cjs + dist/esm (Version: ${pkg.version})`);
}

build().catch((err) => {
    console.error('❌ 构建失败:', err);
    process.exit(1);
});