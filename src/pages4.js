/* ============ setup wizard / csv ============ */
S.setup={step:1,org:'sisul',goal:'site',csv:null};
const ORGS={sisul:['시설관리 공공기관','서울시설공단 등','실증 후보지를 고르고 개선 구간을 정해 예산 근거로 씁니다.'],gu:['자치구 시설관리부서','구청 도로·보행 담당','관내 보도 중 로봇 운행조건 충족 구간과 정비 우선 구간을 파악합니다.'],maker:['로봇 제조·운영사','제조사·서비스 운영사','우리 로봇이 다닐 수 있는 지역을 미리 고르고 실증 지자체에 제안합니다.']};
const GOALS={site:['실증 후보지 선정','충족 구간이 넓게 연결된 곳을 고릅니다.','분석 → 후보지 비교'],fix:['개선 구간 도출','어디를 고치면 가장 많이 늘어나는지 봅니다.','개선 시나리오 → 리포트'],pre:['도입 전 사전 검토','로봇 사양으로 우리 지역이 얼마나 되는지 확인합니다.','분석 → 데이터 준비도']};
/* csv */
function parseCSV(t){const rows=[];let r=[],c='',q=false;t=t.replace(/^﻿/,'');for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}else if(ch==='"')q=true;else if(ch===','){r.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;r.push(c);c='';if(r.some(x=>x!==''))rows.push(r);r=[]}else c+=ch}
  if(c!==''||r.length){r.push(c);if(r.some(x=>x!==''))rows.push(r)}return rows}
const COLS={id:['구간id','구간ID','id'],len:['연장_m','연장','연장(m)'],w:['유효폭_m','유효폭','폭','폭_m','폭(m)'],s:['경사_pct','경사','경사(%)'],d:['단차_cm','단차','단차(cm)'],o:['장애물'],date:['조사일'],note:['메모']};
function analyzeCSV(text,name){
  const rows=parseCSV(text);if(rows.length<2)return {name,error:'데이터 행이 없습니다. 첫 줄은 열 이름이어야 합니다.'};
  const head=rows[0].map(h=>h.trim().toLowerCase()),idx={};
  Object.entries(COLS).forEach(([k,al])=>{idx[k]=head.findIndex(h=>al.some(a=>a.toLowerCase()===h))});
  if(idx.id<0)return {name,error:'‘구간ID’ 열을 찾지 못했습니다. 양식 파일의 첫 줄을 그대로 사용해 주세요.'};
  const out={name,total:rows.length-1,ok:[],unknown:[],errors:[],empty:0};
  const num=v=>{const x=parseFloat(String(v).replace(',','.'));return isNaN(x)?undefined:x};
  rows.slice(1).forEach((r,ri)=>{const id=(r[idx.id]||'').trim().toUpperCase(),line=ri+2;
    if(!BYID[id]){out.unknown.push({line,id:r[idx.id]});return}
    const rec={};let any=false;
    [['w',.3,4],['s',0,30],['d',0,15]].forEach(([k,mn,mx])=>{if(idx[k]<0)return;const raw=(r[idx[k]]||'').trim();if(raw==='')return;const v=num(raw);any=true;
      if(v===undefined)out.errors.push({line,id,msg:`${KN[k]} 값이 숫자가 아닙니다 (입력: ${raw})`});else if(v<mn||v>mx)out.errors.push({line,id,msg:`${KN[k]} 값이 정상 범위(${mn}~${mx})를 벗어났습니다 (입력: ${v})`});else rec[k]=v});
    if(idx.o>=0){const raw=(r[idx.o]||'').trim();if(raw!==''){any=true;if(['없음','있음'].includes(raw))rec.o=raw;else out.errors.push({line,id,msg:`장애물 값은 ‘없음’ 또는 ‘있음’이어야 합니다 (입력: ${raw})`})}}
    if(idx.note>=0&&(r[idx.note]||'').trim())rec.note=r[idx.note].trim();
    if(!any){out.empty++;return}
    if(out.errors.some(e=>e.line===line))return;
    out.ok.push({id,rec})});
  return out}
function csvReport(c){
  if(c.error)return `<div class="ph" style="margin-top:18px;padding:22px;border-color:var(--bad);color:var(--bad);flex-direction:column"><b>파일을 읽지 못했습니다</b><span>${esc(c.error)}</span></div>`;
  const chg=c.ok.map(x=>{const b=judge(BYID[x.id]).st;const prev=S.survey[x.id];S.survey[x.id]=Object.assign({},prev,x.rec);const a=judge(BYID[x.id]).st;if(prev)S.survey[x.id]=prev;else delete S.survey[x.id];return {id:x.id,b,a}});
  const ch=chg.filter(x=>x.a!==x.b);
  return `<div class="blk" style="margin-top:18px;padding:18px 22px;background:var(--chip);box-shadow:none"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">${esc(c.name)} 검사 결과</b>${c.applied?'<span class="tag ok">적용 완료</span>':`<button class="btn solid sm" data-act="csvApply" ${c.ok.length?'':'disabled'}>${c.ok.length}개 구간 적용</button>`}</div>
   <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:12px"><div class="fact"><small>읽은 행</small><b>${c.total}</b></div><div class="fact"><small>적용 가능</small><b class="ok">${c.ok.length}</b></div><div class="fact"><small>오류</small><b class="${c.errors.length?'bad':''}">${c.errors.length}</b></div><div class="fact"><small>없는 구간ID</small><b class="${c.unknown.length?'unk':''}">${c.unknown.length}</b></div></div>
   <p class="note" style="margin-top:10px;font-size:14px">적용하면 <b>${ch.length}개 구간</b>의 판정이 바뀝니다${ch.length?': '+ch.slice(0,6).map(x=>`${x.id} ${ST[x.b]}→${ST[x.a]}`).join(', ')+(ch.length>6?' 외':''):''}. 빈 행 ${c.empty}개는 건너뜁니다.</p>
   ${c.errors.length?`<div style="margin-top:8px;font-size:14px;color:var(--bad);line-height:1.7">${c.errors.slice(0,5).map(e=>`${e.line}행 ${e.id}: ${esc(e.msg)}`).join('<br>')}${c.errors.length>5?`<br>…외 ${c.errors.length-5}건`:''}<br><span style="color:var(--muted)">오류가 있는 행은 적용하지 않습니다.</span></div>`:''}</div>`}
function dl(name,text,type='text/csv;charset=utf-8'){const b=new Blob(['﻿'+text],{type}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}
function tplCSV(){return ['구간ID,연장_m,유효폭_m,경사_pct,단차_cm,장애물,조사일,메모'].concat(SEGS.map(s=>`${s.id},${s.len},,,,,,`)).join('\n')}
function assumedCSV(){const q=v=>`"${String(v??'').replace(/"/g,'""')}"`;const L2={osm:'공개(OpenStreetMap 태그 실제값)',dem:'공개 고도 API 추정',asm:'확보 가정(가상 생성)'};
  const real=DS.kind==='real';
  return ['구간ID,연장_m,폭_m,경사_pct,단차_cm,장애물,폭_출처,경사_출처,단차_출처,장애물_출처,OSM_way,위도,경도,가정_서사'].concat(SEGS.map(s=>{const m=real?s.geo[Math.floor(s.geo.length/2)]:['',''];return [s.id,s.len,s.w??'',s.s??'',s.d??'',s.o??'',...['w','s','d','o'].map(k=>{const x=effVals(s).src[k];return x?SRCL[x]:'미확인'}),real?s.osm:'',m[0]===''?'':m[0].toFixed(6),m[1]===''?'':m[1].toFixed(6),q(noteOf(s))].join(',')})).join('\n')}
