// 서울 전체 데이터를 HTML 안에 넣은 오프라인 보고용 파일 생성
// 사용: node tools/make-offline.mjs [데이터폴더=_site/data] [출력=_site/seoul-report.html]
import fs from 'node:fs/promises';
import path from 'node:path';
const dir = process.argv[2] || '_site/data', out = process.argv[3] || '_site/seoul-report.html';
const index = JSON.parse(await fs.readFile(path.join(dir, 'index.json'), 'utf8'));
const parts = [];
for (const g of index.gu) parts.push(JSON.parse(await fs.readFile(path.join(dir, g.file), 'utf8')));
const html = await fs.readFile('index.html', 'utf8');
const data = JSON.stringify({ index, parts }).replace(/</g, '\\u003c');
const tag = '<scr' + 'ipt>window.SEOUL_DATA=' + data + ';</scr' + 'ipt>';
const i = html.indexOf('</head>');
await fs.writeFile(out, html.slice(0, i) + tag + html.slice(i));
console.log(`오프라인 보고용 파일: ${out} (${((await fs.stat(out)).size / 1048576).toFixed(1)}MB, ${index.gu.reduce((a, g) => a + g.n, 0).toLocaleString()}개 구간)`);
