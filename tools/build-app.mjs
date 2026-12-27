// src/ 원본으로 앱 한 파일(index.html)을 만든다. 사용: node tools/build-app.mjs [출력=index.html]
import fs from 'node:fs/promises';
const out = process.argv[2] || 'index.html';
const S = f => fs.readFile('src/' + f, 'utf8');
const ORDER = ['core.js','iso.js','real.js','real_map.js','robots.js','pages1.js','pages2.js','pages3.js','pages4.js','sites.js','cond.js','guide.js','search.js','pages5.js','pages6.js','main.js','robot_engine.js','robot.js'];
let shell = await S('shell.html');
const css = (await S('maplibre.css')) + (await S('style.css')) + (await S('robot.css'));
const js = (await Promise.all(ORDER.map(S))).join('\n');
for (const [n, t] of [['js', js], ['css', css]]) if (/<\/script/i.test(t)) throw new Error(n + ' 안에 </script 문자열이 있습니다');
const boot = "boot().catch(e=>{document.title='ERR '+e.message;console.error(e);setTimeout(()=>{throw e});document.getElementById('boot').innerHTML='<div class=card><b>오류</b><p>'+e.message+'</p></div>'});";
const scripts = '<script>' + (await S('maplibre.js')) + '</script>\n<script>const D=' + (await S('data.json')) + ';const RBX=' + (await S('robot_example.json')) + ';</script>\n<script>\n' + js + '\n' + boot + '\n</script>';
shell = shell.replace('<style>/*CSS*/</style>', () => '<style>' + css + '</style>').replace('<!--SCRIPTS-->', () => scripts);
await fs.writeFile(out, shell);
console.log(`앱 생성: ${out} (${((await fs.stat(out)).size / 1024).toFixed(0)}KB)`);
