/**
 * 终端彩色日志工具
 */

const C = {
    reset:  '\x1b[0m',
    bold:   '\x1b[1m',
    red:    '\x1b[31m',
    green:  '\x1b[32m',
    yellow: '\x1b[33m',
    cyan:   '\x1b[36m',
    gray:   '\x1b[90m',
};

function info(msg)    { console.log(`${C.cyan}${msg}${C.reset}`); }
function success(msg) { console.log(`${C.green}${msg}${C.reset}`); }
function warn(msg)    { console.warn(`${C.yellow}${msg}${C.reset}`); }
function error(msg)   { console.error(`${C.red}${msg}${C.reset}`); }
function dim(msg)     { console.log(`${C.gray}${msg}${C.reset}`); }

module.exports = { info, success, warn, error, dim };