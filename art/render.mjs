// node art/render.mjs <куда.png>  Нужны Chrome и puppeteer-core (npm i -g puppeteer-core)
import { createRequire } from 'node:module'; import { execSync } from 'node:child_process'; import { writeFileSync, readFileSync } from 'node:fs'; import http from 'node:http';
const puppeteer = createRequire(execSync('npm root -g').toString().trim() + '/x.js')('puppeteer-core');
const srv = http.createServer((q, s) => { s.setHeader('content-type', 'text/html; charset=utf-8'); s.end(readFileSync(new URL('./hero.html', import.meta.url))); }).listen(0, '127.0.0.1'); await new Promise(r => srv.on('listening', r));
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-unsafe-swiftshader'] });
try { const p = await b.newPage(); await p.setViewport({ width: 1440, height: 720 }); p.on('pageerror', e => console.error(e.message)); p.on('console', m => m.type() === 'error' && console.error(m.text()));
  await p.goto('http://127.0.0.1:' + srv.address().port); await p.waitForFunction('window.done', { timeout: 50000 }); writeFileSync(process.argv[2], Buffer.from((await p.evaluate('window.shot')).split(',')[1], 'base64')); } finally { await b.close(); srv.close(); }
