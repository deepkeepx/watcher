# @deepkeepx/watcher

> 一款开箱即用的全栈构建与监听工具。支持多目录 SCSS/JS 编译、深度代码混淆、智能全局变量挂载，并内置基于 nodemon 的服务热重启机制，实现构建与运行解耦。

[![npm version](https://img.shields.io/npm/v/@deepkeepx/watcher.svg)](https://www.npmjs.com/package/@deepkeepx/watcher)
[![license](https://img.shields.io/npm/l/@deepkeepx/watcher.svg)](./LICENSE)

[English](./README.md) | [**中文**](./README_zh.md)

---

## ✨ 核心特性

- **📂 多目录灵活监听**：`watchDir` 和 `buildDir` 全面支持数组，轻松应对复杂的项目目录结构，自动映射相对路径至统一的 `outDir`。
- **🎨 SCSS 智能编译**：优先使用 Dart Sass JS API 极速编译，失败自动降级至全局 CLI，输出默认带 `.min.css` 后缀。
- **⚡ 前端 JS 极速打包**：基于 esbuild 实现毫秒级 IIFE 打包，内置 `javascript-obfuscator` 提供企业级深度代码混淆。
- **🌐 智能全局变量挂载**：可选的 `globalName` 参数，自动清理 ES Module 包装（`default` / `__esModule`），合并命名导出并应用 `Object.freeze` 冻结，支持字符串和函数两种命名方式。
- **🔄 Node 服务热重启**：纯粹的 nodemon 封装，支持透传完整的 `execMap`、`watch`、`ignore` 等配置，实现源码编译与服务重启的完美解耦。
- **📦 真正的开箱即用**：所有核心依赖（esbuild, sass, chokidar, nodemon, javascript-obfuscator）均已内置，用户只需 `npm install`，零额外配置。
- **🎛️ 细粒度控制**：独立控制 `compress`（压缩）、`obfuscate`（混淆）、`buildDirMerge`（输出拍平）、`buildDirRecursive`（目录递归），原生支持 `--once`（单次构建）和 `--no-server`（禁用服务）等灵活模式。

---

## 📦 安装

```bash
npm install @deepkeepx/watcher --save-dev
```

---

## 🚀 快速开始

以下是一个功能全面的 `build/watch.js` 配置示例，演示了多目录合并、递归扫描和全局变量挂载，完美适配现代全栈项目：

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
        watchDir: [path.join(ROOT, 'scss')],          
        // 👇 多目录示例：同时编译 views 和 views_dev
        buildDir: [path.join(ROOT, 'scss/views'), path.join(ROOT, 'scss/views_dev')],    
        outDir: path.join(ROOT, 'dist/static/css'),   
        compress: true,                               
        buildDirMerge: true,      // 👈 新增：合并输出目录（去掉 views/views_dev 层级，同名文件后者覆盖前者）
        buildDirRecursive: true,  // 👈 新增：递归扫描子目录（设为 false 则只编译根目录文件）
        once: ONCE_ARG
    },
    // 2. 前端 JS 打包配置
    js: {
        watchDir: [path.join(ROOT, 'script')],
        buildDir: [path.join(ROOT, 'script/views')],
        outDir: path.join(ROOT, 'dist/static/js'),
        obfuscate: true,                              
        compress: true,                               
        buildDirMerge: false,     // 👈 新增：合并输出目录（设为 true 则去掉 buildDir 层级）
        buildDirRecursive: true,  // 👈 新增：递归扫描子目录
        globalName: 'dkx',        // 👈 新增：挂载到 window.dkx（自动清理 ES Module 包装、合并导出并 Object.freeze）
        once: ONCE_ARG
    }
};

// 3. Node 后端服务监听与重启配置（仅在非 --once 且非 --no-server 时启用）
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
        execMap: { js: 'node --env-file=.env' }       // 自定义启动命令（完美支持 .env）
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
| `buildDirMerge` | `boolean` | `false` | 是否合并输出目录。`true` 时输出路径基于 `buildDir` 计算（拍平，去掉 `buildDir` 目录名）；`false` 时基于 `watchDir` 计算（保留 `buildDir` 目录结构，如 `views/`、`views_dev/`）。 |
| `buildDirRecursive` | `boolean` | `true` | 是否递归扫描 `buildDir` 内的子目录。`false` 时仅编译 `buildDir` 根目录下的文件。 |
| `once` | `boolean` | `false` | 为 `true` 时仅执行一次构建，不启动监听。 |

### `dkx.js(config) → { close() }`

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `watchDir` | `string[]` | — | **必填**。监听的根目录数组。 |
| `buildDir` | `string[]` | `watchDir` | **必填**。实际需要打包的入口目录数组。 |
| `outDir` | `string` | — | **必填**。统一的输出目录。输出文件默认带有 `.min.js` 后缀。 |
| `obfuscate`| `boolean` | `true` | 是否使用 `javascript-obfuscator` 进行深度代码混淆。 |
| `compress` | `boolean` | `true` | 是否开启 esbuild 的 `minify` 压缩。 |
| `buildDirMerge` | `boolean` | `false` | 是否合并输出目录。`true` 时输出路径基于 `buildDir` 计算（拍平）；`false` 时基于 `watchDir` 计算（保留结构）。 |
| `buildDirRecursive` | `boolean` | `true` | 是否递归扫描 `buildDir` 内的子目录。`false` 时仅打包 `buildDir` 根目录下的文件。 |
| `globalName` | `string \| function \| undefined` | `undefined` | 设置后，打包产物将挂载到 `window[globalName]`。支持字符串（所有入口共用一个名字）或函数 `(file) => name`（按入口文件动态命名）。自动清理 ES Module 包装（`default`、`__esModule`），合并命名导出，并应用 `Object.freeze` 冻结。为 `undefined` 时不暴露全局变量（纯 IIFE）。 |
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

合并调度上述模块。顶层的 `obfuscate`、`compress`、`once`、`buildDirMerge`、`buildDirRecursive` 和 `globalName` 可作为全局默认值，各子模块的配置会覆盖全局默认值。

---

## 🌐 全局变量挂载（`globalName`）

当通过 `<script>` 标签在浏览器中使用前端 JS 时，可以使用 `globalName` 参数将打包产物暴露为全局变量。

### 用法 1：字符串（单入口或共用名称）

```javascript
dkx.js({
    watchDir: [path.join(ROOT, 'script')],
    buildDir: [path.join(ROOT, 'script/views')],
    outDir: path.join(ROOT, 'dist/static/js'),
    globalName: 'dkx',  // 👈 挂载到 window.dkx
});
```

HTML 中使用：
```html
<script src="../dist/static/js/views/index.min.js"></script>
<script>
    dkx.toast.show('Hello World!');
</script>
```

### 用法 2：函数（多入口，按文件命名）

```javascript
const NAME_MAP = {
    'index.js': 'dkx',
    'home.js':  'home',
    'admin.js': 'admin',
};

dkx.js({
    // ...
    globalName: (file) => NAME_MAP[path.basename(file)] || path.basename(file, '.js'),
});
```

这种方式可避免多个入口文件打包时的命名冲突。

### 用法 3：不设置（默认，不暴露全局变量）

当 `globalName` 未设置时，输出为纯 IIFE，不污染 `window`——适合 ES Module 导入或不需要全局变量的场景。

### 自动清理 ES Module 包装

无论你的源码使用何种导出方式（`export default`、`export { ... }` 或两者混合），内置的 footer 脚本都会自动：
1. 提取 `default` 导出对象。
2. 将命名导出合并到该对象中。
3. 移除 ES Module 标记（`__esModule`、`default`）。
4. 应用 `Object.freeze` 进行不可变冻结。

这意味着你的源码可以使用任何 ES Module 导出风格，浏览器中始终会看到一个干净、已冻结的全局对象。

---

## 🔧 工作原理（双层架构）

本工具采用清晰的**双层解耦架构**，确保编译与运行的稳定性：

```text
第 1 层：chokidar（源码编译层）
  watchDir（监听源码变更）
    │
    ├── *.scss 变更 → sass 编译 → 输出 .min.css
    └── *.js 变更   → esbuild 打包（+ 混淆）→ 输出 .min.js

第 2 层：nodemon（服务重启层）
  nodemonConfig.watch（监听产物或配置文件变更）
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

# 2. 纯前端开发模式：编译 + 监听，但不启动 Node 服务（避免端口冲突）
npm run watch:frontend   # 对应命令：node build/watch.js --no-server

# 3. CI/CD 单次构建：仅编译一次，不监听，不启动服务
npm run build:once       # 对应命令：node build/watch.js --once
```

---

## 📄 开源协议

[MIT](./LICENSE) © DeepKeepX