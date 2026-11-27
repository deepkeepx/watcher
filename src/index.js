/**
 * @deepkeepx/watcher - 统一出口
 *
 * 支持 CommonJS (require) 和 ES Modules (import) 双格式
 *
 * 用法：
 *   const dkx = require('@deepkeepx/watcher');
 *   import dkx from '@deepkeepx/watcher';
 *
 *   dkx.scss({ ... });
 *   dkx.js({ ... });
 *   dkx.node({ ... });
 *   dkx.watcher({ scss: {...}, js: {...}, node: {...} });
 */

const scss    = require('./core/scss');
const js      = require('./core/js');
const node    = require('./core/node');
const watcher = require('./core/watcher');

module.exports = { scss, js, node, watcher };