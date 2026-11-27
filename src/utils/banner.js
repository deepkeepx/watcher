/**
 * 启动 Banner 打印模块
 * 特性：全局只打印一次，自动注入构建时的版本号
 */

let hasPrinted = false;

function printBanner() {
    if (hasPrinted) return;
    hasPrinted = true;
	
	console.log(`\n🚀 开始初始化 @deepkeepx/watcher...`);

    const cyan  = '\x1b[36m';
    const green = '\x1b[32m';
    const dim   = '\x1b[90m';
    const reset = '\x1b[0m';

    // ASCII图案，原样保留你的，单独一行行打印
    const artLines = [
        '       __                __                           ',
        '  ____/ /__  ___  ____  / /__ ___  ___  ____ __  __',
        ' / __  / _ \\/ _ \\/ __ \\/ , _// _ \\/ _ \\/  __\\\\_\\/_/',
        '/ /_/ /  __/  __/ /_/ / ,<  /  __/  __/ /_/ / > <  ',
        '\\__,_/\\___/\\___/ .___/_/\\_\\ \\___/\\___/ .___//_/\\_\\  ',
        '              /_/                   /_/            '
    ];
    // 打印图案
    console.log('');
    for(const line of artLines) {
        console.log(`${cyan}${line}${reset}`);
    }

    const version = typeof __VERSION__ !== 'undefined' ? __VERSION__ : '1.0.0';
    const nodeVer = process.version;
    const env = process.env.NODE_ENV || 'development';

    // 重点：固定左侧标签宽度 22，所有标签占一样长
    const labelWidth = 22;
	console.log('');
    console.log(`${green}${':: DEEPKEEPX WATCHER ::'.padEnd(labelWidth)} ${reset}(v${version})`);
    console.log(`${dim}${':: Node.js ::'.padEnd(labelWidth)} ${reset}(${nodeVer})`);
    console.log(`${dim}${':: Environment ::'.padEnd(labelWidth)} ${reset}(${env})`);
	
}

module.exports = printBanner;