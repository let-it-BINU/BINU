// src/를 한 파일짜리 게임으로 합친다. 쓰는 법: node build.mjs [내보낼 파일]  (기본: dist/rescue-has-arrived.html)
// index.html의 <script src>와 글꼴 url()을 그 자리에 그대로 끼워 넣기만 하고, 코드는 바꾸지 않는다.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url)), src = join(root, 'src'), out = resolve(process.argv[2] ?? join(root, 'dist/rescue-has-arrived.html'));
let n = 0;
const html = readFileSync(join(src, 'index.html'), 'utf8')
  .replace(/url\(([\w.-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${readFileSync(join(src, f)).toString('base64')})`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => {
    const js = readFileSync(join(src, f), 'utf8'); n++;
    if (/<\/script/i.test(js)) throw new Error(`${f}: 코드에 </script가 있으면 한 파일로 합칠 수 없다`);
    return `<script>\n${js}</script>`;
  });
mkdirSync(dirname(out), { recursive: true }); writeFileSync(out, html);
console.log(`${out}: 스크립트 ${n}개, ${(Buffer.byteLength(html) / 1e6).toFixed(2)}MB`);
