# @deepkeepx/watcher

> An out-of-the-box full-stack build and watch tool. Features multi-directory SCSS/JS compilation, deep code obfuscation, and a built-in smart hot-restart mechanism powered by nodemon, decoupling build and runtime processes.

[![npm version](https://img.shields.io/npm/v/@deepkeepx/watcher.svg)](https://www.npmjs.com/package/@deepkeepx/watcher)
[![license](https://img.shields.io/npm/l/@deepkeepx/watcher.svg)](./LICENSE)

[**English**](./README.md) | [中文](./README_zh.md)

---

## ✨ Core Features

- **📂 Multi-Directory Flexible Watching**: `watchDir` and `buildDir` fully support arrays, easily handling complex project directory structures with automatic relative path mapping to a unified `outDir`.
- **🎨 Smart SCSS Compilation**: Prioritizes Dart Sass JS API for lightning-fast compilation, with automatic fallback to global CLI, outputting files with `.min.css` suffix by default.
- **⚡ Lightning-Fast Frontend JS Bundling**: Millisecond-level IIFE bundling powered by esbuild, with built-in `javascript-obfuscator` providing enterprise-grade deep code obfuscation.
- **🌐 Smart Global Exposure**: Optional `globalName` parameter with automatic ES Module cleanup (`default` / `__esModule` stripping) and `Object.freeze` protection, supporting both string and function-based naming.
- **🔄 Node Service Hot-Restart**: Pure nodemon wrapper supporting full passthrough of `execMap`, `watch`, `ignore`, and other configurations, achieving perfect decoupling between source compilation and service restart.
- **📦 Truly Out-of-the-Box**: All core dependencies (esbuild, sass, chokidar, nodemon, javascript-obfuscator) are bundled. Users only need `npm install` with zero additional configuration.
- **🎛️ Fine-Grained Control**: Independent control over `compress` (minification), `obfuscate` (obfuscation), `buildDirMerge` (output flattening), `buildDirRecursive` (directory traversal), with native support for flexible modes like `--once` (single build) and `--no-server` (disable service).

---

## 📦 Installation

```bash
npm install @deepkeepx/watcher --save-dev
```

---

## 🚀 Quick Start

Below is a comprehensive `build/watch.js` configuration example. It demonstrates multi-directory merging, recursive scanning, and global variable exposure, perfectly suited for modern full-stack projects:

```javascript
const path = require('path');
const fs = require('fs');
const dkx = require('@deepkeepx/watcher'); 

const ROOT = path.resolve(__dirname, '..');
const ONCE_ARG = process.argv.includes('--once');
const NO_SERVER = process.argv.includes('--no-server');

const watcherConfig = {
    // 1. SCSS Compilation Configuration
    scss: {
        watchDir: [path.join(ROOT, 'scss')],          
        // 👇 Multi-directory example: compile both views and views_dev
        buildDir: [path.join(ROOT, 'scss/views'), path.join(ROOT, 'scss/views_dev')],    
        outDir: path.join(ROOT, 'dist/static/css'),   
        compress: true,                               
        buildDirMerge: true,      // 👈 NEW: Flatten output directory (remove views/views_dev layers, later entries override earlier ones for same-named files)
        buildDirRecursive: true,  // 👈 NEW: Recursively scan subdirectories (set false to only compile root-level files)
        once: ONCE_ARG
    },
    // 2. Frontend JS Bundling Configuration
    js: {
        watchDir: [path.join(ROOT, 'script')],
        buildDir: [path.join(ROOT, 'script/views')],
        outDir: path.join(ROOT, 'dist/static/js'),
        obfuscate: true,                              
        compress: true,                               
        buildDirMerge: false,     // 👈 NEW: Flatten output directory (set true to remove buildDir layers)
        buildDirRecursive: true,  // 👈 NEW: Recursively scan subdirectories
        globalName: 'dkx',        // 👈 NEW: Mount to window.dkx (auto-cleans ES Module wrappers, merges exports, and applies Object.freeze)
        once: ONCE_ARG
    }
};

// 3. Node Backend Service Watch & Restart Configuration (only enabled when not --once and not --no-server)
if (!ONCE_ARG && !NO_SERVER) {
    const rawPaths = [
        path.join(ROOT, 'dist'),
        path.join(ROOT, 'router'),
        path.join(ROOT, 'utils'),
        path.join(ROOT, 'app.js'),
        path.join(ROOT, '.env')
    ];
    
    // Filter out paths that actually exist to avoid nodemon errors
    const watchPaths = rawPaths.filter(p => fs.existsSync(p));

    watcherConfig.node = {
        watchDir: watchPaths,                         
        watchFileExt: 'js,json,env',                  
        ignoreDir: ['node_modules'],                  
        entryFile: path.join(ROOT, 'app.js'),         
        execMap: { js: 'node --env-file=.env' }       
    };
}

const ctrl = dkx.watcher(watcherConfig);

// Graceful shutdown
process.on('SIGINT', () => { ctrl.close(); process.exit(0); });
process.on('SIGTERM', () => { ctrl.close(); process.exit(0); });
```

---

## 📐 API Reference

### `dkx.scss(config) → { close() }`

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `watchDir` | `string[]` | — | **Required**. Array of root directories to watch. |
| `buildDir` | `string[]` | `watchDir` | **Required**. Array of actual entry directories to compile. |
| `outDir` | `string` | — | **Required**. Unified output directory. Output files default to `.min.css` suffix. |
| `compress` | `boolean` | `true` | Whether to enable CSS compression. |
| `buildDirMerge` | `boolean` | `false` | When `true`, output path is calculated relative to `buildDir` (flattened, removing `buildDir` directory names). When `false`, output path is calculated relative to `watchDir` (preserving `buildDir` directory structure like `views/`, `views_dev/`). |
| `buildDirRecursive` | `boolean` | `true` | Whether to recursively scan subdirectories within `buildDir`. When `false`, only files directly inside `buildDir` are compiled. |
| `once` | `boolean` | `false` | When `true`, only executes one build without starting watchers. |

### `dkx.js(config) → { close() }`

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `watchDir` | `string[]` | — | **Required**. Array of root directories to watch. |
| `buildDir` | `string[]` | `watchDir` | **Required**. Array of actual entry directories to bundle. |
| `outDir` | `string` | — | **Required**. Unified output directory. Output files default to `.min.js` suffix. |
| `obfuscate`| `boolean` | `true` | Whether to use `javascript-obfuscator` for deep code obfuscation. |
| `compress` | `boolean` | `true` | Whether to enable esbuild's `minify` compression. |
| `buildDirMerge` | `boolean` | `false` | When `true`, output path is calculated relative to `buildDir` (flattened). When `false`, output path is calculated relative to `watchDir` (preserving structure). |
| `buildDirRecursive` | `boolean` | `true` | Whether to recursively scan subdirectories within `buildDir`. When `false`, only files directly inside `buildDir` are bundled. |
| `globalName` | `string \| function \| undefined` | `undefined` | When set, the bundled output is mounted to `window[globalName]`. Supports string (single name for all entries) or function `(file) => name` (dynamic per-entry naming). Automatically strips ES Module wrappers (`default`, `__esModule`), merges named exports, and applies `Object.freeze`. When `undefined`, no global variable is exposed (pure IIFE). |
| `once` | `boolean` | `false` | When `true`, only executes one build without starting watchers. |

### `dkx.node(config) → { close() }`

> Pure nodemon wrapper responsible for watching specified files and restarting services, decoupled from compilation logic.

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `watchDir` | `string[]` | `[]` | **Required**. Array of directories or files nodemon should watch (e.g., `['./dist', './app.js']`). |
| `watchFileExt`| `string` | `'js,json,env'`| File extensions that trigger restarts. |
| `ignoreDir` | `string[]` | `['node_modules']`| Directories to ignore for watching. |
| `entryFile` | `string` | — | **Required**. Path to the script file to start after build (e.g., `'./app.js'`). |
| `execMap` | `Object` | `{ js: 'node --env-file=.env' }` | Custom execution command mapping. |
| `once` | `boolean` | `false` | When `true`, only starts the service once using `execMap` without watching file changes. |

### `dkx.watcher(config) → { close() }`

Combines and schedules the above modules. Top-level `obfuscate`, `compress`, `once`, `buildDirMerge`, `buildDirRecursive`, and `globalName` serve as global defaults, which can be overridden by individual sub-module configurations.

---

## 🌐 Global Exposure (`globalName`)

When building frontend JS for browser usage via `<script>` tags, you can expose the bundle as a global variable using the `globalName` parameter.

### Usage 1: String (single entry or shared name)

```javascript
dkx.js({
    watchDir: [path.join(ROOT, 'script')],
    buildDir: [path.join(ROOT, 'script/views')],
    outDir: path.join(ROOT, 'dist/static/js'),
    globalName: 'dkx',  // 👈 Mounts to window.dkx
});
```

HTML usage:
```html
<script src="../dist/static/js/views/index.min.js"></script>
<script>
    dkx.toast.show('Hello World!');
</script>
```

### Usage 2: Function (multi-entry, per-file naming)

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

This prevents name collisions when multiple entry files are bundled.

### Usage 3: Undefined (default, no global exposure)

When `globalName` is not set, the output is a pure IIFE with no `window` pollution—ideal for ES Module imports or when no global variable is needed.

### Automatic ES Module Cleanup

Regardless of how your source code exports (`export default`, `export { ... }`, or both), the built-in footer script automatically:
1. Extracts the `default` export object.
2. Merges named exports into it.
3. Removes ES Module markers (`__esModule`, `default`).
4. Applies `Object.freeze` for immutability.

This means your source code can use any ES Module export style, and the browser will always see a clean, frozen global object.

---

## 🔧 How It Works (Dual-Layer Architecture)

This tool employs a clear **dual-layer decoupled architecture** to ensure compilation and runtime stability:

```text
Layer 1: chokidar (Source Compilation Layer)
  watchDir (monitors source changes)
    │
    ├── *.scss changed → sass compilation → outputs .min.css
    └── *.js changed   → esbuild bundling (+ obfuscation) → outputs .min.js

Layer 2: nodemon (Service Restart Layer)
  nodemonConfig.watch (monitors artifacts or config file changes)
    │
    └── changes detected → gracefully restarts Node service according to execMap
```
*Note: When source files in `buildDir` are modified, after Layer 1 completes compilation and writes to `outDir`, it proactively triggers a `nodemon.restart()` to ensure the service always uses the latest artifacts.*

---

## 🧪 Common Runtime Modes

Paired with `package.json` `scripts`, you can easily switch between development modes:

```bash
# 1. Full Development Mode: compile + watch + start Node service
npm run watch

# 2. Frontend-Only Development Mode: compile + watch, but don't start Node service (avoid port conflicts)
npm run watch:frontend   # Corresponding command: node build/watch.js --no-server

# 3. CI/CD Single Build: compile only once, no watching, no service startup
npm run build:once       # Corresponding command: node build/watch.js --once
```

---

## 📄 License

[MIT](./LICENSE) © DeepKeepX