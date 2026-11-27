# @deepkeepx/watcher

> 一款开箱即用的全栈构建与监听工具。支持多目录 SCSS/JS 编译、深度代码混淆，并内置基于 nodemon 的智能服务热重启机制，实现构建与运行解耦。

[![npm version](https://img.shields.io/npm/v/@deepkeepx/watcher.svg)](https://www.npmjs.com/package/@deepkeepx/watcher)
[![license](https://img.shields.io/npm/l/@deepkeepx/watcher.svg)](./LICENSE)

[English](./README.md) | **中文**

---

## ✨ 核心特性

- **📂 多目录灵活监听**：`watchDir` 和 `buildDir` 全面支持数组，轻松应对复杂的项目目录结构，自动映射相对路径至统一的 `outDir`。
- **🎨 SCSS 智能编译**：优先使用 Dart Sass JS API 极速编译，失败自动降级至全局 CLI，输出默认带 `.min.css` 后缀。
- **⚡ 前端 JS 极速打包**：基于 esbuild 实现毫秒级 IIFE 打包，内置 `javascript-obfuscator` 提供企业级深度代码混淆。
- **🔄 Node 服务热重启**：纯粹的 nodemon 封装，支持透传完整的 `execMap`、`watch`、`ignore` 等配置，实现源码编译与服务重启的完美解耦。
- **📦 真正的开箱即用**：所有核心依赖（esbuild, sass, chokidar, nodemon, javascript-obfuscator）均已内置，用户只需 `npm install`，零额外配置。
- **🎛️ 细粒度控制**：独立控制 `compress` (压缩) 与 `obfuscate` (混淆)，原生支持 `--once` (单次构建) 和 `--no-server` (禁用服务) 等灵活模式。

---

## 📦 安装

```bash
npm install @deepkeepx/watcher --save-dev
```

---

## 🚀 快速开始

以下是一个典型的全栈项目 `build/watch.js` 配置示例，完美适配日常开发与 CI/CD 场景：

```javascript
const path = require('path');
const fs = require('fs');
const dkx = require('@deepkeepx/watcher'); 

const ROOT = path.resolve(__dirname, '..');
const ONCE_ARG = process.argv.includes('--once');
const NO_SERVER = process.argv.includes('--no-server');

const watcherConfig = {
    // 1. SCSS 编译配置
    scss: {
        watchDir: [path.join(ROOT, 'scss')],          // 监听的根目录 (支持数组)
        buildDir: [path.join(ROOT, 'scss/views')],    // 实际需要编译的入口目录 (支持数组)
        outDir: path.join(ROOT, 'dist/static/css'),   // 统一输出目录，自动保持相对路径结构
        compress: true,                               // 开启 CSS 压缩
        once: ONCE_ARG
    },
    // 2. 前端 JS 打包配置
    js: {
        watchDir: [path.join(ROOT, 'script')],
        buildDir: [path.join(ROOT, 'script/views')],
        outDir: path.join(ROOT, 'dist/static/js'),
        obfuscate: true,                              // 开启代码混淆
        compress: true,                               // 开启 JS 压缩 (esbuild minify)
        once: ONCE_ARG
    }
};

// 3. Node 后端服务监听与重启配置 (仅在非 --once 且非 --no-server 时启用)
if (!ONCE_ARG && !NO_SERVER) {
    const rawPaths = [
        path.join(ROOT, 'dist'),
        path.join(ROOT, 'router'),
        path.join(ROOT, 'utils'),
        path.join(ROOT, 'app.js'),
        path.join(ROOT, '.env')
    ];
    
    // 过滤出真实存在的路径，避免 nodemon 报错
    const watchPaths = rawPaths.filter(p => fs.existsSync(p));

    watcherConfig.node = {
        watchDir: watchPaths,                         // nodemon 监听的目录/文件
        watchFileExt: 'js,json,env',                  // 监听的文件扩展名
        ignoreDir: ['node_modules'],                  // 忽略的目录
        entryFile: path.join(ROOT, 'app.js'),         // 编译完成后要启动的脚本
        execMap: { js: 'node --env-file=.env' }       // 自定义启动命令 (完美支持 .env)
    };
}

const ctrl = dkx.watcher(watcherConfig);

// 优雅退出
process.on('SIGINT', () => { ctrl.close(); process.exit(0); });
process.on('SIGTERM', () => { ctrl.close(); process.exit(0); });
```

---

## 📐 API 参考

### `dkx.scss(config) → { close() }`

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `watchDir` | `string[]` | — | **必填**。监听的根目录数组。 |
| `buildDir` | `string[]` | `watchDir` | **必填**。实际需要编译的入口目录数组。 |
| `outDir` | `string` | — | **必填**。统一的输出目录。输出文件默认带有 `.min.css` 后缀。 |
| `compress` | `boolean` | `true` | 是否开启 CSS 压缩。 |
| `once` | `boolean` | `false` | 为 `true` 时仅执行一次构建，不启动监听。 |

### `dkx.js(config) → { close() }`

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `watchDir` | `string[]` | — | **必填**。监听的根目录数组。 |
| `buildDir` | `string[]` | `watchDir` | **必填**。实际需要打包的入口目录数组。 |
| `outDir` | `string` | — | **必填**。统一的输出目录。输出文件默认带有 `.min.js` 后缀。 |
| `obfuscate`| `boolean` | `true` | 是否使用 `javascript-obfuscator` 进行深度代码混淆。 |
| `compress` | `boolean` | `true` | 是否开启 esbuild 的 `minify` 压缩。 |
| `once` | `boolean` | `false` | 为 `true` 时仅执行一次构建，不启动监听。 |

### `dkx.node(config) → { close() }`

> 纯粹的 nodemon 封装，负责监听指定文件并重启服务，与编译逻辑解耦。

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `watchDir` | `string[]` | `[]` | **必填**。nodemon 需要监听的目录或文件数组（如 `['./dist', './app.js']`）。 |
| `watchFileExt`| `string` | `'js,json,env'`| 触发重启的文件扩展名。 |
| `ignoreDir` | `string[]` | `['node_modules']`| 忽略监听的目录。 |
| `entryFile` | `string` | — | **必填**。构建完成后要启动的脚本文件路径（如 `'./app.js'`）。 |
| `execMap` | `Object` | `{ js: 'node --env-file=.env' }` | 自定义执行命令映射。 |
| `once` | `boolean` | `false` | 为 `true` 时，仅使用 `execMap` 启动一次服务，不监听文件变化。 |

### `dkx.watcher(config) → { close() }`

合并调度上述模块。顶层的 `obfuscate`、`compress` 和 `once` 可作为全局默认值，各子模块的配置会覆盖全局默认值。

---

## 🔧 工作原理 (双层架构)

本工具采用清晰的**双层解耦架构**，确保编译与运行的稳定性：

```text
第 1 层：chokidar (源码编译层)
  watchDir (监听源码变更)
    │
    ├── *.scss 变更 → sass 编译 → 输出 .min.css
    └── *.js 变更   → esbuild 打包 (+ 混淆) → 输出 .min.js

第 2 层：nodemon (服务重启层)
  nodemonConfig.watch (监听产物或配置文件变更)
    │
    └── 监听到变化 → 根据 execMap 优雅重启 Node 服务
```
*注：当 `buildDir` 中的源码被修改时，第 1 层完成编译写入 `outDir` 后，会主动触发一次 `nodemon.restart()`，确保服务始终使用最新产物。*

---

## 🧪 常用运行模式

配合 `package.json` 的 `scripts`，可轻松切换开发模式：

```bash
# 1. 完整开发模式：编译 + 监听 + 启动 Node 服务
npm run watch

# 2. 纯前端开发模式：编译 + 监听，但不启动 Node 服务 (避免端口冲突)
npm run watch:frontend   # 对应命令: node build/watch.js --no-server

# 3. CI/CD 单次构建：仅编译一次，不监听，不启动服务
npm run build:once       # 对应命令: node build/watch.js --once
```

---

## 📄 开源协议

[MIT](./LICENSE) © DeepKeepX