/**
 * 公共工具函数
 */

const fs   = require('fs');
const path = require('path');

/**
 * 确保目录存在，不存在则递归创建
 */
function ensureDir(dir) {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
}

/**
 * 格式化文件大小
 */
function fmtSize(filePath) {
    try {
        return (fs.statSync(filePath).size / 1024).toFixed(2) + ' KB';
    } catch {
        return '? KB';
    }
}

/**
 * 判断是否为局部文件（文件名以 _ 开头，如 _variables.scss）
 */
function isPartial(filePath) {
    return path.basename(filePath).startsWith('_');
}

/**
 * 判断文件是否位于指定目录（支持单个或多个目录）
 */
function isInDir(filePath, dirs) {
    if (!Array.isArray(dirs)) dirs = [dirs];
    const resolvedFile = path.resolve(filePath);
    return dirs.some(dir => {
        const resolvedDir = path.resolve(dir);
        return resolvedFile.startsWith(resolvedDir + path.sep) || resolvedFile === resolvedDir;
    });
}

/**
 * 计算输出路径：支持多个 watchDir，按监听目录的文件结构映射到 outDir
 * 输出文件名强制带 .min 前缀
 */
function getOutPath(srcFile, watchDirs, outDir, ext) {
    const absFile = path.resolve(srcFile);
    const absOutDir = path.resolve(outDir);

    for (const dir of watchDirs) {
        const absDir = path.resolve(dir);
        if (absFile.startsWith(absDir + path.sep) || absFile === absDir) {
            const rel = path.relative(absDir, absFile);
            const name = path.basename(rel, path.extname(rel));
            const dirName = path.dirname(rel);
            return path.join(absOutDir, dirName === '.' ? '' : dirName, name + ext);
        }
    }

    // 兜底：如果没找到匹配的 watchDir，直接放在 outDir 根目录
    const name = path.basename(srcFile, path.extname(srcFile));
    return path.join(absOutDir, name + ext);
}

/**
 * 收集多个目录下指定扩展名的文件（排除 .min 产物）
 * @param {string[]} dirs - 目录数组
 * @param {string} ext - 扩展名
 * @param {boolean} [buildDirRecursive=true] - 是否递归子目录
 */
function collectFiles(dirs, ext, buildDirRecursive = true) {
    const result = [];
    if (!Array.isArray(dirs)) dirs = [dirs];

    for (const dir of dirs) {
        if (!fs.existsSync(dir)) continue;

        const walk = (d) => {
            for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
                const full = path.join(d, entry.name);
                if (entry.isDirectory()) {
                    if (buildDirRecursive) walk(full); // �� 根据参数决定是否递归
                } else if (entry.isFile() && full.endsWith(ext) && !full.endsWith('.min' + ext)) {
                    result.push(full);
                }
            }
        };
        walk(dir);
    }
    // 去重
    return [...new Set(result)];
}

module.exports = { ensureDir, fmtSize, isPartial, isInDir, getOutPath, collectFiles };