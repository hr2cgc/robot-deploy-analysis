/* ============ setup wizard / csv ============ */
S.setup={step:1,org:'sisul',goal:'site',csv:null};
const ORGS={sisul:['시설관리 공공기관','서울시설공단 등','실증 후보지를 고르고 개선 구간을 정해 예산 근거로 씁니다.'],gu:['자치구 시설관리부서','구청 도로·보행 담당','관내 보도 중 로봇 운행조건 충족 구간과 정비 우선 구간을 파악합니다.'],maker:['로봇 제조·운영사','제조사·서비스 운영사','우리 로봇이 다닐 수 있는 지역을 미리 고르고 실증 지자체에 제안합니다.']};
const GOALS={site:['실증 후보지 선정','충족 구간이 넓게 연결된 곳을 고릅니다.','분석 → 후보지 비교'],fix:['개선 구간 도출','어디를 고치면 가장 많이 늘어나는지 봅니다.','개선 시나리오 → 리포트'],pre:['도입 전 사전 검토','로봇 사양으로 우리 지역이 얼마나 되는지 확인합니다.','분석 → 데이터 준비도']};
const STEPS=['목적','로봇 기준','데이터 연결','준비도 점검','시작'];
function publicOnly(){ // 공개 데이터만(단차·장애물 없음) 사용 시
  const c=crit();let bad=0,unk=0,tgt=[];
  SEGS.forEach(s=>{const w=s.w,sl=s.s;const f=(w!=null&&w<c.w-1e-9)||(sl!=null&&sl>c.s+1e-9);if(f)bad++;else{unk++;tgt.push(s.id)}});
  return {ok:0,bad,unk,tgt};
}
function pgSetup(){
  const st=S.setup,step=st.step;
  const stp=`<div class="blk" style="width:330px;padding:22px 20px;display:flex;flex-direction:column;gap:6px">${STEPS.map((n,i)=>`<div data-act="step" data-arg="${i+1}" style="display:grid;grid-template-columns:34px 1fr;gap:12px;align-items:center;padding:12px;border-radius:10px;cursor:pointer;${step===i+1?'background:var(--hover);border:1px solid var(--line)':'border:1px solid transparent'}"><span class="mono" style="width:30px;height:30px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;${i+1<step?'background:var(--ok);color:#06101a':step===i+1?'background:var(--btn-bg);color:var(--btn-fg)':'border:1px solid var(--line);color:var(--muted)'}">${i+1<step?'✓':i+1}</span><span style="font-size:15px;${step===i+1?'font-weight:700':'color:var(--muted)'}">${n}</span></div>`).join('')}<div class="note" style="margin-top:auto;padding:12px">설정은 언제든 되돌아와 바꿀 수 있습니다. 데모에서는 이 브라우저 안에서만 유지됩니다.</div></div>`;
  let body='';
  if(step===1)body=`<div class="h2" style="font-size:20px">누가, 무엇을 위해 쓰나요?</div><p class="note" style="margin-top:6px;font-size:15px">선택에 따라 첫 화면과 기본 리포트의 구성이 달라집니다.</p>
   <div class="sub" style="margin:22px 0 8px">사용 기관</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">${Object.entries(ORGS).map(([k,v])=>`<div class="fact" data-act="setOrg" data-arg="${k}" style="cursor:pointer;padding:18px;${st.org===k?'border-color:var(--text);background:var(--hover)':''}"><b style="font-size:17px">${v[0]}</b><div class="sub" style="margin:4px 0 10px">${v[1]}</div><span class="note" style="font-size:14px;line-height:1.6">${v[2]}</span></div>`).join('')}</div>
   <div class="sub" style="margin:26px 0 8px">이번에 하려는 일</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px">${Object.entries(GOALS).map(([k,v])=>`<div class="fact" data-act="setGoal" data-arg="${k}" style="cursor:pointer;padding:18px;${st.goal===k?'border-color:var(--text);background:var(--hover)':''}"><b style="font-size:17px">${v[0]}</b><div class="note" style="margin:8px 0;font-size:14px;line-height:1.6">${v[1]}</div><span class="sub">주로 쓰는 화면: ${v[2]}</span></div>`).join('')}</div>`;
  if(step===2)body=`<div class="h2" style="font-size:20px">로봇의 한계를 정해 주세요</div><p class="note" style="margin-top:6px;font-size:15px">제조사 사양서가 있으면 그 값을, 없으면 유형별 예시 운행조건으로 시작하세요. 나중에 바꾸면 모든 판정이 다시 계산됩니다.</p>
   <div class="seg" style="margin-top:22px;max-width:420px">${['snow','patrol','clean'].map(k=>`<button class="${S.preset===k?'on':''}" data-act="preset2" data-arg="${k}">${PRESETS[k].name}</button>`).join('')}</div>
   <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-top:20px">${[['w','최소 보도 폭','m',.1,.5,3],['s','최대 경사','%',.5,0,15],['d','최대 단차','cm',.1,0,6]].map(([k,n,u,stp,mn,mx])=>`<div class="fact" style="padding:16px"><small><span>${n}</span></small><div style="display:flex;align-items:baseline;gap:6px"><input class="field mono" data-bind="${k}" type="number" step="${stp}" min="${mn}" max="${mx}" value="${S[k].toFixed(1)}" style="font-size:22px;height:52px;width:120px"><span class="sub">${u}</span></div></div>`).join('')}</div>
   <div class="blk" style="margin-top:22px;padding:18px 22px;background:var(--chip);box-shadow:none"><b>이 값은 어떻게 정하나요?</b><ul style="margin:8px 0 0 20px;line-height:1.9;font-size:14px;color:var(--muted)"><li>제조사 사양서: 등판 가능 경사, 넘을 수 있는 턱 높이, 차체 폭(여유 포함)</li><li>법정 시험값은 경사 5°(약 8.7%), 단차 30mm지만, 눈·결빙 여유를 두려면 더 보수적으로 잡습니다.</li><li>현재 선택: ${S.preset==='custom'?'사용자 조정':PRESETS[S.preset].name+' 예시 운행조건'} — 공식 사양이 아닙니다.</li></ul></div>`;
  if(step===3){const c=st.csv;
   body=`<div class="h2" style="font-size:20px">어떤 데이터를 넣을까요?</div><p class="note" style="margin-top:6px;font-size:15px">공개 데이터는 서비스가 연결하고, 현장에서 모은 값은 CSV로 올리면 해당 구간의 판정이 바로 바뀝니다.</p>
   <table class="t" style="margin-top:12px"><thead><tr><th>항목</th><th>연결 방식</th><th>상태</th></tr></thead><tbody>${[['보도 폭·연장·포장','공개 데이터 자동 연결 (보도통계자료)','공개','pub'],['보행 네트워크·교차로','OpenStreetMap 자동 연결 · 서울시 도보 네트워크 파일로 교체 가능','공개','pub'],['경사','공개 DEM으로 자동 추정','공개 가공','pub'],['단차','CSV 업로드 또는 현장조사 화면 입력','입력 필요','asm'],['장애물','CSV 업로드 또는 현장조사 화면 입력','입력 필요','asm']].map(r=>`<tr><td><b>${r[0]}</b></td><td style="color:var(--muted)">${r[1]}</td><td><span class="dot ${r[3]}"></span><b>${r[2]}</b></td></tr>`).join('')}</tbody></table>
   <div style="display:grid;grid-template-columns:1fr 1.4fr;gap:18px;margin-top:20px"><div class="fact" style="padding:18px"><b style="font-size:16px">1. 양식 받기</b><p class="note" style="margin:8px 0 14px;font-size:14px;line-height:1.6">구간ID·연장은 채워져 있고, 조사한 값만 입력하면 됩니다. 비워 둔 칸은 미확인으로 남습니다.</p><button class="btn" data-act="tplCsv">CSV 양식 내려받기</button></div>
   <div class="fact" style="padding:18px"><b style="font-size:16px">2. 조사 결과 올리기</b><p class="note" style="margin:8px 0 14px;font-size:14px;line-height:1.6">CSV 파일(UTF-8)을 선택하면 먼저 검사한 뒤, 괜찮으면 적용합니다.</p><label class="btn solid" for="csvIn" style="cursor:pointer">CSV 파일 선택</label><input type="file" id="csvIn" accept=".csv,text/csv" style="display:none"></div></div>
   ${c?csvReport(c):''}
   <div class="fact" style="padding:18px;margin-top:18px"><b style="font-size:16px">보행 네트워크 교체 (선택)</b><p class="note" style="margin:8px 0 14px;font-size:14px;line-height:1.6">서울 열린데이터광장 ‘서울시 자치구별 도보 네트워크 공간정보’(OA-21208)를 내려받아 올리면, 지도 위 구간을 서울시 공식 보행 링크로 바꿉니다. 링크 WKT 열이 있는 CSV 또는 GeoJSON(WGS84)을 지원합니다. 현재: <b>${DS.src==='seoul'?esc(DS.file||'업로드 파일')+' · 전체 링크 '+(DS.total||0).toLocaleString()+'개 중 '+SEGS.length.toLocaleString()+'개 분석':DS.kind==='real'?'OpenStreetMap 보도':'가상 격자'}</b>${DS.src==='seoul'&&DS.used?`<br>파일 속성 사용: 폭 ${DS.used.w}개 · 경사 ${DS.used.s}개 · 단차 ${DS.used.d}개 · 장애물 ${DS.used.o}개 구간 (열 이름: 폭·경사·단차·장애물 또는 width·slope·step·obstacle). 속성이 없는 값은 ${S.dataMode==='real'?'미확인':'시연 모드에서 가상값'}으로 둡니다.`:''}</p><label class="btn" for="netIn" style="cursor:pointer">네트워크 파일 선택</label><input type="file" id="netIn" accept=".csv,.geojson,.json" style="display:none"></div>`}
  if(step===4){const po=publicOnly(),cu=compute(crit(),[]);
   const bar=(n,ok,bad,unk)=>`<div style="margin-top:14px"><div style="display:flex;justify-content:space-between;font-size:15px"><b>${n}</b><span class="mono sub">충족 ${ok} · 제약 ${bad} · 미확인 ${unk}</span></div><div class="stack" style="margin-top:8px"><i class="a" style="flex:${ok};${ok?'':'display:none'}"></i><i class="b" style="flex:${bad};${bad?'':'display:none'}"></i><i class="c" style="flex:${unk};${unk?'':'display:none'}"></i></div></div>`;
   body=`<div class="h2" style="font-size:20px">지금 상태로 어디까지 쓸 수 있나요?</div><p class="note" style="margin-top:6px;font-size:15px">현재 기준(폭 ${S.w.toFixed(1)}m · 경사 ${S.s.toFixed(1)}% · 단차 ${S.d.toFixed(1)}cm)으로 계산한 준비도입니다.</p>
   <div class="blk" style="margin-top:18px;padding:6px 24px 22px;background:var(--chip);box-shadow:none">${bar('공개 데이터만 사용',po.ok,po.bad,po.unk)}${bar('지금까지 입력한 값 반영',cu.cnt.ok,cu.cnt.bad,cu.cnt.unk)}</div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;margin-top:18px"><div class="fact" style="padding:18px"><b style="font-size:16px">충족 판정을 받으려면</b><p class="note" style="margin-top:8px;font-size:14px;line-height:1.7">네 항목이 모두 확인돼야 충족입니다. 공개 데이터만으로는 단차·장애물이 비어 있어 <strong style="color:var(--text)">충족 구간이 0개</strong>로 나옵니다. 단차·장애물 조사가 서비스의 핵심 입력입니다.</p></div>
   <div class="fact" style="padding:18px"><b style="font-size:16px">조사 우선 대상 <span class="mono">${po.tgt.length}</span>개</b><p class="note" style="margin:8px 0;font-size:14px;line-height:1.7">폭·경사에서 이미 제약인 ${po.bad}개 구간은 조사하지 않아도 됩니다. 나머지만 조사하면 됩니다.</p><div style="display:flex;flex-wrap:wrap;gap:6px;max-height:96px;overflow:auto">${po.tgt.map(i=>`<button class="chip" style="height:28px" data-go="#/segment/${i}?tab=survey"><b>${i}</b></button>`).join('')}</div></div></div>`;}
  if(step===5)body=`<div class="h2" style="font-size:20px">준비됐습니다</div><p class="note" style="margin-top:6px;font-size:15px">아래 설정으로 분석을 시작합니다.</p>
   <dl class="kv" style="margin-top:20px;font-size:16px;gap:14px 30px"><dt>사용 기관</dt><dd>${ORGS[st.org][0]}</dd><dt>목적</dt><dd>${GOALS[st.goal][0]}</dd><dt>로봇 기준</dt><dd>${S.preset==='custom'?'사용자 조정':PRESETS[S.preset].name} · 폭 ≥ ${S.w.toFixed(1)}m · 경사 ≤ ${S.s.toFixed(1)}% · 단차 ≤ ${S.d.toFixed(1)}cm</dd><dt>입력 데이터</dt><dd>${Object.keys(S.survey).length}개 구간에 현장조사 값 반영</dd></dl>
   <div style="display:flex;gap:12px;margin-top:28px"><button class="btn solid" style="height:48px;padding:0 26px;font-size:16px" data-go="#/sites">실증 후보지 보기</button><button class="btn" style="height:48px;padding:0 22px" data-act="newReport">첫 리포트 만들기</button></div>`;
  const nav=`<div style="display:flex;justify-content:space-between;margin-top:auto;padding-top:20px"><button class="btn" data-act="step" data-arg="${Math.max(1,step-1)}" ${step===1?'disabled':''}>이전</button>${step<5?`<button class="btn solid" data-act="step" data-arg="${step+1}">다음</button>`:''}</div>`;
  return shell([['실증 후보지','#/sites'],['도입 설정']],'도입 설정','처음 쓰는 기관이 5단계로 목적·로봇 기준·데이터를 정하고, 어디까지 판정할 수 있는지 확인합니다.','',`${stp}<div class="blk scroll" style="flex:1;padding:30px 36px;display:flex;flex-direction:column">${body}${nav}</div>`);
}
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
