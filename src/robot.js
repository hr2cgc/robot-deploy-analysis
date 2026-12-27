/* ============ 로봇 활용 분석 (공공서비스 로봇 활용 분석모델 · 순찰 시연) ============
   질문: 로봇을 추가하면 순찰 범위를 얼마나 넓힐 수 있을까?
   - 회색: 현재 순찰하는 곳 / 파란색: 로봇이 맡을 수 있는 곳(가정) / 주황색: 로봇 투입 후에도 순찰하지 못하는 곳
   - 파란색 = 현재 순찰하지 못하는 곳 중, 운행조건을 충족하는 길로 이어지고 운행시간 안에 다녀올 수 있는 곳
   - 공원 A·B·C와 지점은 가상 설명용 예시(RBX). 결과 숫자는 계산값이며 화면에 고정하지 않는다. */
const RU={park:'A',budget:60,ran:null,res:null,sel:null,buf:0,fixOn:false,anim:false};
const RB_ASSUME={speed:3,work:3};/* km/h, 지점당 분 — 시연 가정값 */
const RBL={g:'현재 순찰하는 곳',b:'로봇이 맡을 수 있는 곳(가정)',o:'로봇 투입 후에도 순찰하지 못하는 곳',u:'현재 순찰하지 못하는 곳'};
const RB_EX='가상 설명용 예시';
const RB_NOTE='로봇이 맡을 수 있는 곳은 운행조건과 시간을 적용해 계산한 가상 방문 범위이며, 실제 순찰 효과를 검증한 결과가 아닙니다.';
const RB_WHY={unk:'값이 확인되지 않은 길(미확인 구간)을 지나야만 닿습니다',blocked:'운행조건을 넘는 길(제약 구간)로만 이어집니다',nonet:'로봇이 다닐 수 있는 길과 이어져 있지 않습니다',time:'운행시간 안에 다녀올 수 없습니다'};
const ruPark=k=>RBX.parks.find(p=>p.key===k);
/* 이 분석모델의 대상 길: 강남구 보도·보행자도로·광장·공원(다른 화면의 대상 공간 설정과 무관하게 고정) */
let _rbAll=null;
function ruReady(){return !!(DS&&DS.key==='seoul:all'&&DS.segs&&DS.segs.some(s=>s.gu==='강남구'))}
function ruAll(){if(!_rbAll||_rbAll.n!==DS.segs.length){_rbAll={n:DS.segs.length,a:DS.segs.filter(s=>s.gu==='강남구'&&['sidewalk','plaza','park'].includes(s.kind||'sidewalk'))}}return _rbAll.a}
const ruCrit=()=>({w:crit().w,s:crit().s,d:crit().d});
const ruKey=(c,b)=>`${c.w}|${c.s}|${c.d}|${b}`;
const RBM=new Map();
function ruCalc(k,c,budget){const key=k+'|'+ruKey(c,budget)+'|'+JSON.stringify(S.survey||{}).length;if(RBM.has(key))return RBM.get(key);
  const pk=ruPark(k),cc={...crit(),...c};
  const a=RDA_ENGINE.analyze(pk,{all:ruAll(),stOf:s=>judge(s,cc,[]).st,speed:RB_ASSUME.speed*1000/60,budget,work:RB_ASSUME.work,robots:1});
  const cls={};pk.points.forEach(p=>{const x=a.cls[p.id];cls[p.id]=x==='covered'?'g':x==='visit'?'b':'o'});
  const n={g:0,b:0,o:0};Object.values(cls).forEach(v=>n[v]++);
  const W={};a.blocks.forEach(bl=>bl.pts.forEach(id=>{(W[id]??=[]).push(bl)}));
  const r={a,cls,n,total:pk.points.length,why:W};
  if(n.g+n.b+n.o!==r.total)console.error('로봇 활용 분석: 회색+파란색+주황색이 전체와 다릅니다',k,n,r.total);
  RBM.set(key,r);return r}
/* 길 개선 가정: 순찰하지 못하는 곳까지 가는 길 위의 제약·미확인 구간 조합 중, 5구간 이하로 로봇이 맡을 수 있는 곳이 가장 많이 늘어나는 조합(같으면 구간 수·연장이 적은 쪽) */
function ruFixOf(k){const R0=RU.res&&RU.res[k];if(!R0)return null;if(R0._fix!==undefined)return R0._fix;const a=R0.a;if(!a.blocks.length)return R0._fix=null;
  const pk=ruPark(k),cc={...crit(),...RU.ran.c},o={all:ruAll(),stOf:s=>judge(s,cc,[]).st,speed:RB_ASSUME.speed*1000/60,budget:RU.ran.budget,work:RB_ASSUME.work,robots:1};
  const ids=[...new Set(a.blocks.flatMap(b=>b.pts))],Sp=ids.map(id=>a.blocks.filter(b=>b.pts.includes(id)).map(b=>b.id));
  const C=new Map();const add=arr=>{const f=[...new Set(arr)].sort();if(f.length&&f.length<=5)C.set(f.join(','),f)};Sp.forEach((s1,i)=>{add(s1);Sp.forEach((s2,j)=>{if(j>i)add(s1.concat(s2))})});
  let best=null;C.forEach(f=>{const x=RDA_ENGINE.analyze(pk,{...o,fix:new Set(f)});const gain=x.cnt.visit-a.cnt.visit,len=f.reduce((t,id)=>t+a.blocks.find(b=>b.id===id).seg.len,0);
    if(gain>0&&(!best||gain>best.gain||(gain===best.gain&&(f.length<best.f.length||(f.length===best.f.length&&len<best.len)))))best={f,gain,len,x}});
  if(!best)return R0._fix=null;
  const cls={};pk.points.forEach(p=>{const v=best.x.cls[p.id];cls[p.id]=v==='covered'?'g':v==='visit'?'b':'o'});const n={g:0,b:0,o:0};Object.values(cls).forEach(v=>n[v]++);
  const segs=best.f.map(id=>a.blocks.find(b=>b.id===id));
  return R0._fix={ids:best.f,segs,gain:best.gain,len:best.len,a:best.x,cls,n,nBad:segs.filter(b=>b.st==='bad').length,nUnk:segs.filter(b=>b.st==='unk').length}}
const ruPct=(x,t)=>t?Math.round(x/t*100):0;
function ruStale(){return !RU.ran||ruKey(RU.ran.c,RU.ran.budget)!==ruKey(ruCrit(),RU.budget)}
/* ---------- 화면 ---------- */
function pgRobot(){
  return `<div id="tags"></div><div id="mapbar"><div id="mapctl"></div><div class="rb-model"><span>분석모델</span><b>공공서비스 로봇 활용 분석</b><i></i><span>분석 지역</span><b>강남구</b><i></i><span>업무 유형</span><b>순찰</b><em>대표 시연</em><span class="rb-ex">${RB_EX}</span></div></div><div id="mapload"></div><div id="attr"></div><div id="callout"></div>
  <aside class="panel" id="left">
   <div class="cp-h">분석 조건</div>
   <div class="cp-g"><div class="cp-l">공원 선택</div>
     <select class="field" data-rbsel="park" aria-label="공원 선택">${RBX.parks.map(p=>`<option value="${p.key}" ${RU.park===p.key?'selected':''}>${p.name}</option>`).join('')}</select>
     <div class="cp-n">강남구 보행망 위의 ${RB_EX}입니다. 실제 공원명이나 도입 계획이 아닙니다.</div></div>
   <div class="cp-g"><div class="cp-l"><span>운행조건</span><button class="lnk" data-act="resetCrit">기본값 복원</button></div>
     ${numRow('w')}${numRow('s')}${numRow('d')}
     <div class="nrow"><label for="rb-budget">로봇 운행시간</label><div class="stp"><button data-act="ruNudge" data-arg="-10" aria-label="운행시간 줄이기">−</button><input id="rb-budget" type="number" data-rbnum="budget" min="10" max="240" step="10" value="${RU.budget}"><span class="u">분</span><button data-act="ruNudge" data-arg="10" aria-label="운행시간 늘리기">+</button></div></div>
     <div class="cp-n">장애물은 ‘없음’일 때만 통과합니다. 이동속도 ${RB_ASSUME.speed}km/h, 지점당 순찰 ${RB_ASSUME.work}분은 시연 가정값입니다.</div>
     <button class="btn solid cp-wide rb-run" id="ruRun" data-act="ruRun">분석 실행</button></div>
   <div class="cp-g" style="border-bottom:0"><div class="cp-l">사용 데이터</div>
     <div class="rb-data"><span>보행환경</span><b>OpenStreetMap 보행망 · 폭·단차·장애물 일부 샘플</b><span>업무 데이터</span><b>순찰이 필요한 곳 · 현재 순찰하는 곳 (가상)</b></div></div>
  </aside>
  <aside class="panel" id="right">
   <div class="rb-q"><span class="rb-ex">${RB_EX}</span><b>로봇을 추가하면 순찰 범위를 얼마나 넓힐 수 있을까?</b></div>
   <ol class="rb-steps" id="ruSteps"></ol>
   <div class="rsum" id="ruSum"></div><div class="list" id="ruList"></div>
   <div class="rfoot2"><button class="btn" data-act="ruFly">선택한 공원 보기</button><button class="btn solid" data-act="ruReport">보고서 만들기</button></div></aside>`}
function updRobot(){if(!$('#ruList'))return;['w','s','d'].forEach(k=>{const e=$('#ci-'+k);if(e&&document.activeElement!==e){e.value=critVal(k).toFixed(1);e.classList.toggle('chg',S[k]!==DEFC[k])}});
  const ok=ruReady(),run=$('#ruRun');
  if(!ok){$('#ruSum').innerHTML='';$('#ruList').innerHTML=`<div class="ph" style="margin:10px;padding:30px 16px;flex-direction:column;gap:8px"><span class="spin"></span><b style="color:var(--text)">강남구 보행망을 불러오는 중입니다</b></div>`;run&&(run.disabled=true);return}
  run&&(run.disabled=false);const stale=ruStale();
  if(run){run.textContent=!RU.ran?'분석 실행':stale?'조건이 바뀌었습니다 · 다시 실행':'분석 실행 완료';run.classList.toggle('rb-again',!!RU.ran&&stale);run.classList.toggle('rb-done',!!RU.ran&&!stale)}
  const done=!!RU.ran;
  $('#ruSteps').innerHTML=[['현재 순찰 확인','순찰이 필요한 곳과 현재 순찰하는 곳 확인',1],['순찰 못 하는 곳','현재 순찰하지 못하는 곳 확인',1],['방문 경로 분석','운행조건과 운행시간에 맞춰 방문 경로 분석',done],['공원별 비교','로봇이 맡을 수 있는 곳과 순찰하지 못하는 곳 비교',done]].map(([t,full,on],i)=>`<li class="${on?'on':''}" title="${full}"><em>${i+1}</em><span>${t}</span></li>`).join('');
  const leg=done?`<span><i class="rq g"></i>${RBL.g}</span><span><i class="rq b"></i>${RBL.b}</span><span><i class="rq o"></i>${RBL.o}</span>`:`<span><i class="rq g"></i>${RBL.g}</span><span><i class="rq u"></i>${RBL.u}</span>`;
  const p=ruPark(RU.park),R0=done?RU.res[RU.park]:null;
  const fx=done&&!stale?ruFixOf(RU.park):null,FO=RU.fixOn&&fx;
  const hl=done?(()=>{const t=R0.total,a0=ruPct(R0.n.g,t),a1=ruPct(R0.n.g+R0.n.b,t),a2=fx?ruPct(fx.n.g+fx.n.b,t):a1;
    return `<div class="rb-hl"><div class="rb-hl-t">${p.name} 순찰 범위 <small>로봇 1대 추가 시(가정)</small></div>
     <div class="rb-hl-n"><b class="g">${a0}%</b><span class="ar">→</span><b class="b" data-cnt="${a1}" data-from="${a0}">${a1}%</b>${FO?`<span class="ar">→</span><b class="f" data-cnt="${a2}" data-from="${a1}">${a2}%</b>`:''}</div>
     <div class="rb-hl-bar"><i class="g" style="width:${a0}%"></i><i class="b" style="width:${a1-a0}%"></i>${FO?`<i class="f" style="width:${a2-a1}%"></i>`:''}</div>
     <div class="rb-hl-s">${R0.n.b?`현재 순찰하지 못하는 ${t-R0.n.g}곳 중 <b class="rbb">${R0.n.b}곳</b>을 로봇이 맡을 수 있습니다`:t-R0.n.g?`현재 순찰하지 못하는 ${t-R0.n.g}곳을 로봇이 맡기 어렵습니다`:'현재 순찰로 모두 대응하고 있어 로봇을 더할 효과가 없습니다'}</div></div>
     ${fx?`<div class="rb-fix ${FO?'on':''}"><div><b>길 ${fx.ids.length}구간(${Math.round(fx.len)}m)만 개선하면</b> 순찰하지 못하는 곳 ${R0.n.o}곳 → <b class="rbb">${fx.n.o}곳</b></div>
       <span>${fx.nBad?`정비 가정 ${fx.nBad}구간`:''}${fx.nBad&&fx.nUnk?' · ':''}${fx.nUnk?`현장 확인 후 충족 가정 ${fx.nUnk}구간`:''} · 5구간 이하 조합 중 계산</span>
       <button class="btn sm ${FO?'':'solid'}" data-act="ruFix">${FO?'원래대로 보기':'지도에서 보기'}</button></div>`:done&&R0.n.o&&!stale?`<div class="rb-fix z">길 5구간 이하 개선으로는 순찰하지 못하는 곳이 줄지 않습니다. 운행시간이나 출발 위치를 함께 검토해야 합니다.</div>`:''}`})():'';
  $('#ruSum').innerHTML=`${hl}<div class="rs-leg rb-leg">${leg}${FO?`<span><i class="rb-fl"></i>개선 가정 구간</span>`:''}</div>
   <p class="rs-note">${done?(AA=>`<b>${p.name}</b> ${FO?'개선 가정 시 ':''}검토용 방문 경로 <b>${AA.order.length?(AA.len>=1000?(AA.len/1000).toFixed(2)+'km':Math.round(AA.len)+'m'):'없음'}</b>${AA.order.length?` · 이동과 순찰 <b>${Math.round(AA.time)}분</b> / 운행시간 ${RU.ran.budget}분 안에 출발 지점으로 돌아옵니다.`:' · 운행조건에 맞는 길로 다녀올 수 있는 곳이 없습니다.'}`)(FO?fx.a:R0.a)+`${stale?' <span class="rb-st">조건이 바뀌었습니다. 다시 실행하면 결과가 바뀝니다.</span>':''}`:`왼쪽 조건을 확인하고 <b>분석 실행</b>을 누르면, 현재 순찰하지 못하는 곳 중 로봇이 맡을 수 있는 곳을 계산합니다.`}</p>`;
  $('#ruList').innerHTML=RBX.parks.map(pk=>ruRow(pk)).join('')+`<p class="rb-note">${RB_NOTE}</p>`;
  ruMap()}
function ruRow(pk){const done=!!RU.ran,R0=done?RU.res[pk.key]:null,total=pk.points.length,ng=pk.points.filter(x=>x.covered).length,sel=pk.key===RU.park;
  const n=done?R0.n:{g:ng,u:total-ng};
  /* 칸: 회색 → 파란색 → 주황색(실행 전에는 회색 → 현재 순찰하지 못하는 곳) */
  const order=done?[...Array(n.g).fill('g'),...Array(n.b).fill('b'),...Array(n.o).fill('o')]:[...Array(n.g).fill('g'),...Array(n.u).fill('u')];
  return `<div class="scard rb-card ${sel?'sel':''}" data-act="ruPark" data-arg="${pk.key}" role="button" tabindex="0" aria-pressed="${sel}">
   <div class="rb-ch"><b>${pk.name}</b><span>순찰이 필요한 곳 <strong>${total}곳</strong></span>${done?`<em class="rb-pc">${ruPct(n.g,total)}% → <b>${ruPct(n.g+n.b,total)}%</b></em>`:''}</div>
   <div class="rb-n">${done?`<span class="g" title="${RBL.g}"><i class="rq g"></i>${n.g}곳</span><span class="b" title="${RBL.b}"><i class="rq b"></i>${n.b}곳</span><span class="o" title="${RBL.o}"><i class="rq o"></i>${n.o}곳</span>`:`<span class="g" title="${RBL.g}"><i class="rq g"></i>${n.g}곳</span><span class="u" title="${RBL.u}"><i class="rq u"></i>${n.u}곳</span>`}</div>
   <div class="rb-chips" role="img" aria-label="${done?`${RBL.g} ${n.g}곳, ${RBL.b} ${n.b}곳, ${RBL.o} ${n.o}곳`:`${RBL.g} ${n.g}곳, ${RBL.u} ${n.u}곳`}">${order.map((k,i)=>`<i class="rq ${k}" style="transition-delay:${i*22}ms"></i>`).join('')}</div></div>`}
/* 칸 색을 그 자리에서 바꿔(다시 그리지 않고) 부드럽게 전환 */
function ruAnimate(){const keep=$('#ruList');if(!keep)return updRobot();const old=[...keep.querySelectorAll('.rb-chips')].map(c=>[...c.children].map(i=>i.className));
  updRobot();[...$('#ruList').querySelectorAll('.rb-chips')].forEach((c,ci)=>{const prev=old[ci]||[];[...c.children].forEach((el,i)=>{const now=el.className;if(prev[i]&&prev[i]!==now){el.className=prev[i];requestAnimationFrame(()=>requestAnimationFrame(()=>{el.className=now}))}})})}
/* ---------- 지도 ---------- */
const RB_EMPTY={type:'FeatureCollection',features:[]};
function ruColors(){const g=n=>getComputedStyle(document.body).getPropertyValue(n).trim();return {g:g('--rb-g'),b:g('--rb-b'),o:g('--rb-o'),u:g('--rb-u'),f:g('--rb-f'),path:g('--rb-path'),bg:g('--panel-solid')||'#0c121b',fg:g('--text')}}
function ruLayers(map){if(map.getSource('rb-path'))return;const C=ruColors(),Z=(a,b)=>['interpolate',['linear'],['zoom'],14,a,19,b];
  ['rb-path','rb-dep','rb-sel','rb-why','rb-route-0','rb-route-1','rb-pt-0','rb-pt-1'].forEach(k=>map.addSource(k,{type:'geojson',data:RB_EMPTY}));
  map.addLayer({id:'rb-path',type:'line',source:'rb-path',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':C.path,'line-width':Z(1.6,6),'line-opacity':.75}});
  map.addSource('rb-fix',{type:'geojson',data:RB_EMPTY});
  map.addLayer({id:'rb-fix',type:'line',source:'rb-fix',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':C.f,'line-width':Z(6,16),'line-opacity':.95}});
  map.addLayer({id:'rb-why',type:'line',source:'rb-why',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':C.o,'line-width':Z(2.5,8),'line-dasharray':[1.5,1.2],'line-opacity':.95}});
  [0,1].forEach(i=>{map.addLayer({id:'rb-route-case-'+i,type:'line',source:'rb-route-'+i,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':C.bg,'line-width':Z(6,14),'line-opacity':0,'line-opacity-transition':{duration:650}}});
    map.addLayer({id:'rb-route-'+i,type:'line',source:'rb-route-'+i,layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':C.b,'line-width':Z(3,8),'line-opacity':0,'line-opacity-transition':{duration:650}}})});
  [0,1].forEach(i=>map.addLayer({id:'rb-pt-'+i,type:'circle',source:'rb-pt-'+i,paint:{
    'circle-radius':['interpolate',['linear'],['zoom'],14,5.5,17,9,19,13],
    'circle-color':['match',['get','k'],'g',C.g,'b',C.b,C.bg],
    'circle-stroke-color':['match',['get','k'],'o',C.o,'u',C.u,C.bg],
    'circle-stroke-width':['match',['get','k'],'o',3,'u',2.5,2],
    'circle-opacity':0,'circle-stroke-opacity':0,'circle-opacity-transition':{duration:650},'circle-stroke-opacity-transition':{duration:650}}}));
  try{map.moveLayer('rb-fix','rb-pt-0')}catch(e){}
  map.addLayer({id:'rb-sel',type:'circle',source:'rb-sel',paint:{'circle-radius':['interpolate',['linear'],['zoom'],14,12,19,22],'circle-color':'rgba(0,0,0,0)','circle-stroke-color':C.fg,'circle-stroke-width':2}});
  map.addLayer({id:'rb-dep',type:'circle',source:'rb-dep',paint:{'circle-radius':['interpolate',['linear'],['zoom'],14,6,19,11],'circle-color':C.fg,'circle-stroke-color':C.bg,'circle-stroke-width':3}});
  try{lblTop(map)}catch(e){}
  map.on('mousemove',e=>{if(route().p[0]!=='robot')return;const f=map.queryRenderedFeatures(e.point,{layers:['rb-pt-0','rb-pt-1']});map.getCanvas().style.cursor=f.length?'pointer':''})}
const ruLineFC=segs=>({type:'FeatureCollection',features:segs.map(s=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:s.geo.map(q=>[q[1],q[0]])}}))});
function ruPtsFC(pk,cls){return {type:'FeatureCollection',features:pk.points.map(p=>({type:'Feature',properties:{id:p.id,k:cls[p.id]},geometry:{type:'Point',coordinates:[p.lng,p.lat]}})).sort((x,y)=>(x.properties.k==='b')-(y.properties.k==='b'))}}
function ruMap(){if(route().p[0]!=='robot'||!ruReady())return;
  ctlRender();$('#map').style.display='none';const lm=$('#lmap');if(lm.style.display!=='block'){lm.style.display='block';initLeaflet();LM&&LM.resize();applyBase()}$('#attr').style.display='block';
  if(!LM||!LREADY||!LM.getSource('segs'))return;ruLayers(LM);
  /* 원본 분석선·후보지 표시는 이 화면에서 비움 */
  LM.getSource('segs').setData(segFC([]));LM._segHash=null;LM.getSource('excl').setData(RB_EMPTY);LM.getSource('range').setData(RB_EMPTY);LMK.forEach(m=>m.remove());LMK=[];typeof robotPool==='function'&&robotPool([]);
  const pk=ruPark(RU.park),done=!!RU.ran,R0=done?RU.res[RU.park]:null;
  const area=RDA_ENGINE.areaSegs(ruAll(),pk);LM.getSource('rb-path').setData(ruLineFC(area));
  const fx=done&&RU.fixOn&&!ruStale()?ruFixOf(RU.park):null,A=fx?fx.a:done?R0.a:null;
  const cls={};pk.points.forEach(p=>cls[p.id]=fx?fx.cls[p.id]:done?R0.cls[p.id]:p.covered?'g':'u');
  LM.getSource('rb-fix').setData(fx?ruLineFC(fx.segs.map(b=>b.seg)):RB_EMPTY);
  const sig=RU.park+'|'+(done?ruKey(RU.ran.c,RU.ran.budget):'pre')+(fx?'|fix':'');
  if(LM._rbSig!==sig){LM._rbSig=sig;const nb=1-RU.buf,anim=RU.anim&&done&&A.routeSegs.length;RU.anim=false;
    LM.getSource('rb-pt-'+nb).setData(ruPtsFC(pk,anim?Object.fromEntries(Object.entries(cls).map(([k,v])=>[k,v==='b'?'u':v])):cls));LM.getSource('rb-route-'+nb).setData(done&&!anim?ruLineFC(A.routeSegs):RB_EMPTY);
    if(anim)ruDraw(pk,A,cls,nb);
    [['rb-pt-',['circle-opacity','circle-stroke-opacity']],['rb-route-',['line-opacity']],['rb-route-case-',['line-opacity']]].forEach(([id,props])=>props.forEach(pp=>{LM.setPaintProperty(id+nb,pp,id==='rb-route-case-'?.85:1);LM.setPaintProperty(id+RU.buf,pp,0)}));
    RU.buf=nb}
  const dx=pk.depotXY;LM.getSource('rb-dep').setData({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'Point',coordinates:[dx[1],dx[0]]}}]});
  ruSelDraw();
  if(S._rbFly!==RU.park){S._rbFly=RU.park;ruFly()}}
function ruFly(){const pk=ruPark(RU.park);if(!LM||!pk)return;const b=new maplibregl.LngLatBounds();pk.points.forEach(p=>b.extend([p.lng,p.lat]));b.extend([pk.depotXY[1],pk.depotXY[0]]);
  LM.fitBounds(b,{padding:{left:470,right:500,top:200,bottom:140},pitch:S.pitch,bearing:S.pitch?-25:0,maxZoom:17.6,duration:900})}
function ruSelDraw(){if(!LM||!LM.getSource('rb-sel'))return;const pk=ruPark(RU.park),p=RU.sel&&pk.points.find(x=>x.id===RU.sel),co=$('#callout');
  if(!p){LM.getSource('rb-sel').setData(RB_EMPTY);LM.getSource('rb-why').setData(RB_EMPTY);co&&(co.style.display='none');return}
  LM.getSource('rb-sel').setData({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'Point',coordinates:[p.lng,p.lat]}}]});
  const done=!!RU.ran,R0=done?RU.res[RU.park]:null,k=done?R0.cls[p.id]:p.covered?'g':'u';
  let why='';if(k==='g')why='현재 순찰 경로에 포함된 곳입니다.';else if(k==='u')why='현재 순찰하지 못하는 곳입니다. 분석을 실행하면 로봇이 맡을 수 있는지 계산합니다.';
  else if(k==='b')why=`검토용 방문 경로의 ${R0.a.order.indexOf(p.id)+1}번째 지점입니다. 운행조건을 충족하는 길로 이어지고 운행시간 안에 다녀올 수 있습니다(가정).`;
  else{const raw=R0.a.cls[p.id],bl=(R0.why[p.id]||[])[0];why=(RB_WHY[raw]||'로봇이 맡을 수 없습니다')+'.';if(bl){const cc={...crit(),...RU.ran.c},r=judge(bl.seg,cc,[]);why+=` 원인 구간 <em>${bl.id}</em>: ${esc(reason(r,cc))}.`}}
  const bl=k==='o'&&(R0.why[p.id]||[]);LM.getSource('rb-why').setData(bl&&bl.length?ruLineFC(bl.map(x=>x.seg)):RB_EMPTY);
  if(co){co.innerHTML=`<div class="h"><span>${p.id} · ${esc(p.type)}</span><span class="rb-tag ${k}">${RBL[k]}</span></div><p>${why}</p>`;co.style.display='block';ruCallout()}}
function ruCallout(){const co=$('#callout'),pk=ruPark(RU.park),p=RU.sel&&pk&&pk.points.find(x=>x.id===RU.sel);if(!LM||!co||!p||co.style.display==='none')return;
  const q=LM.project([p.lng,p.lat]),f=$('#fit'),W=parseFloat(f.style.width)||1920,H=parseFloat(f.style.height)||1080,cw=co.offsetWidth||352,ch=co.offsetHeight||110;
  let x=q.x+24,y=q.y-ch/2;if(x+cw>W-444)x=q.x-cw-24;x=Math.max(420,x);y=Math.max(150,Math.min(H-ch-30,y));co.style.left=x+'px';co.style.top=y+'px'}
function ruMapClick(e){if(route().p[0]!=='robot')return false;const f=LM.queryRenderedFeatures([[e.point.x-8,e.point.y-8],[e.point.x+8,e.point.y+8]],{layers:['rb-pt-0','rb-pt-1'].filter(l=>LM.getLayer(l))}).filter(x=>x.layer.id==='rb-pt-'+RU.buf);
  RU.sel=f.length?f[0].properties.id:null;ruSelDraw();return true}
/* ---------- 실행 ---------- */
Object.assign(ACT,{
  ruRun:()=>{if(!ruReady())return;const c=ruCrit(),b=RU.budget,first=!RU.ran;RU.res={};RBX.parks.forEach(p=>RU.res[p.key]=ruCalc(p.key,c,b));RU.ran={c,budget:b,at:Date.now()};RU.fixOn=false;RU.anim=true;
    if(RU.sel)ruSelDraw();ruAnimate();ruCount();toast(first?'분석을 실행했습니다':'바뀐 조건으로 다시 계산했습니다')},
  ruFix:()=>{RU.fixOn=!RU.fixOn;RU.anim=true;RU.sel=null;updRobot();ruCount();RU.fixOn&&toast('개선 가정 구간을 충족으로 두고 다시 계산했습니다(가정)')},
  ruPark:k=>{if(RU.park===k){ruFly();return}RU.park=k;RU.sel=null;RU.fixOn=false;RU.anim=!!RU.ran;const s=$('[data-rbsel="park"]');s&&(s.value=k);updRobot()},
  ruFly:()=>{ruFly()},
  ruNudge:d=>{ruSetBudget(RU.budget+(+d))},
  ruReport:()=>{if(!RU.ran){toast('먼저 분석을 실행하세요');return}if(ruStale()){toast('조건이 바뀌었습니다. 다시 실행한 뒤 보고서를 만드세요');return}
    const n=15+S.reports.length,id='RPT-2026-0'+String(n).padStart(2,'0');
    S.reports.unshift({id,kind:'robot',title:'공공서비스 로봇 활용 분석 — 공원 순찰로봇 추가 검토('+RB_EX+')',date:today,by:'담당자(가상)',snap:ruSnap()});location.hash='#/report/'+id}
});
function ruSetBudget(v){v=Math.min(240,Math.max(10,Math.round(+v/10)*10||RU.budget));RU.budget=v;const e=$('#rb-budget');e&&document.activeElement!==e&&(e.value=v);updRobot()}
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.rbsel==='park')ACT.ruPark(t.value);if(t.dataset.rbnum==='budget')ruSetBudget(t.value)});
document.addEventListener('keydown',e=>{const t=e.target;if((e.key==='Enter'||e.key===' ')&&t.classList&&t.classList.contains('rb-card')){e.preventDefault();ACT.ruPark(t.dataset.arg)}});
/* ---------- 보고서 ---------- */
function ruSnap(){const c=RU.ran.c;return {c,budget:RU.ran.budget,assume:{...RB_ASSUME},parks:RBX.parks.map(pk=>{const r=RU.res[pk.key];
  const fx=ruFixOf(pk.key);return {key:pk.key,name:pk.name,total:r.total,n:{...r.n},fix:fx?{ids:fx.ids.slice(),len:fx.len,n:{...fx.n},nBad:fx.nBad,nUnk:fx.nUnk,rs:fx.segs.map(b=>({id:b.id,st:b.st,why:reason(judge(b.seg,{...crit(),...c},[]),{...crit(),...c})}))}:null,len:r.a.order.length?r.a.len:0,time:r.a.order.length?r.a.time:0,order:r.a.order.slice(),
    pts:pk.points.map(p=>{const k=r.cls[p.id],bl=(r.why[p.id]||[])[0];return {id:p.id,type:p.type,k,why:k==='o'?(RB_WHY[r.a.cls[p.id]]||'')+(bl?` (원인 구간 ${bl.id}: ${reason(judge(bl.seg,{...crit(),...c},[]),{...crit(),...c})})`:''):''}})}})}}
function ruReportPage(r){const s=r.snap,c=s.c,mono="font-family:'JetBrains Mono',monospace";
  const bar=x=>`<span style="display:inline-flex;gap:2px;vertical-align:middle">${[...Array(x.n.g).fill('#8E9AAB'),...Array(x.n.b).fill('#2F7BF6'),...Array(x.n.o).fill('o')].map(col=>col==='o'?'<i style="display:inline-block;width:11px;height:11px;border:2px solid #E58A00;border-radius:2px;box-sizing:border-box"></i>':`<i style="display:inline-block;width:11px;height:11px;background:${col};border-radius:2px"></i>`).join('')}</span>`;
  const doc=`<div class="paper"><div style="display:flex;justify-content:space-between;color:#51627A;font-size:14px"><span>${r.id}</span><span>${RB_EX} · 시연용 검토 자료</span></div>
   <h1 style="margin-top:22px">${esc(r.title)}</h1><div class="meta" style="margin-top:12px;flex-wrap:wrap"><span>작성일 ${r.date}</span><span>작성 ${r.by}</span><span>분석 지역 강남구 · 공원 ${s.parks.length}곳</span></div>
   <div style="border:1.5px dashed #B45309;color:#7C3A00;border-radius:6px;padding:10px 14px;margin:14px 0 4px;line-height:1.6"><b>${RB_EX}</b> — ${RB_NOTE} 공원 A·B·C와 순찰이 필요한 곳·현재 순찰하는 곳은 가상 데이터이며, 실제 공원명·도입 계획·성과가 아닙니다.</div>
   <h2>1. 분석 개요</h2><table><tbody>
    <tr><td style="width:180px;color:#51627A">분석모델</td><td>공공서비스 로봇 활용 분석 (서울형 빅데이터 표준분석모델 신규 과제 제안용 시연)</td></tr>
    <tr><td style="color:#51627A">분석 질문</td><td>로봇을 추가하면 순찰 범위를 얼마나 넓힐 수 있을까?</td></tr>
    <tr><td style="color:#51627A">시연 사례</td><td>순찰 — 공원에 순찰로봇 1대를 추가하는 상황을 가정 (공원마다 각각 1대, 결과를 합산하지 않음)</td></tr>
    <tr><td style="color:#51627A">분석 방법</td><td>현재 순찰하지 못하는 곳 중, 운행조건을 충족하는 길로 이어지고 운행시간 안에 다녀올 수 있는 곳을 ‘로봇이 맡을 수 있는 곳(가정)’으로, 나머지를 ‘로봇 투입 후에도 순찰하지 못하는 곳’으로 분류</td></tr></tbody></table>
   <h2>2. 분석 조건</h2><div class="grid4"><div><small>최소 통행 폭</small><b>${c.w.toFixed(1)}m</b></div><div><small>최대 허용 경사</small><b>${c.s.toFixed(1)}%</b></div><div><small>최대 허용 단차</small><b>${c.d.toFixed(1)}cm</b></div><div><small>로봇 운행시간</small><b>${s.budget}분</b></div></div>
   <p style="margin-top:10px;color:#51627A;line-height:1.7">장애물은 ‘없음’일 때만 통과합니다. 이동속도 ${s.assume.speed}km/h, 지점당 순찰 ${s.assume.work}분은 시연 가정값입니다. 운행조건 기본값은 데모용 예시이며 제조사 제원이나 법정 기준이 아닙니다.</p>
   <h2>3. 공원별 결과</h2><table><thead><tr><th>공원</th><th style="text-align:right">순찰이 필요한 곳</th><th style="text-align:right">현재 순찰하는 곳</th><th style="text-align:right">로봇이 맡을 수 있는 곳(가정)</th><th style="text-align:right">로봇 투입 후에도 순찰하지 못하는 곳</th><th style="text-align:right">순찰 범위</th><th>비교</th></tr></thead><tbody>
    ${s.parks.map(x=>`<tr><td><b>${x.name}</b></td><td style="text-align:right;${mono}">${x.total}곳</td><td style="text-align:right;${mono}">${x.n.g}곳</td><td style="text-align:right;${mono}"><b>${x.n.b}곳</b></td><td style="text-align:right;${mono}">${x.n.o}곳</td><td style="text-align:right;${mono}">${Math.round(x.n.g/x.total*100)}% → <b>${Math.round((x.n.g+x.n.b)/x.total*100)}%</b></td><td>${bar(x)}</td></tr>`).join('')}</tbody></table>
   <h2>4. 검토용 방문 경로</h2><table><thead><tr><th>공원</th><th style="text-align:right">경로 연장</th><th style="text-align:right">이동과 순찰 시간</th><th>방문 순서</th></tr></thead><tbody>
    ${s.parks.map(x=>`<tr><td><b>${x.name}</b></td><td style="text-align:right;${mono}">${x.order.length?Math.round(x.len)+'m':'—'}</td><td style="text-align:right;${mono}">${x.order.length?Math.round(x.time)+'분 / '+s.budget+'분':'—'}</td><td style="${mono}">${x.order.length?x.order.join(' → '):'로봇이 맡을 수 있는 곳 없음'}</td></tr>`).join('')}</tbody></table>
   <p style="margin-top:10px;color:#51627A;line-height:1.7">경로는 출발 지점에서 가까운 곳부터 방문하고 운행시간 안에 출발 지점으로 돌아올 수 있을 때만 지점을 더하는 근사 계산이며, 최적 경로가 아닙니다.</p>
   <h2>5. 길 개선 가정 시 <small>순찰하지 못하는 곳까지 가는 길 위의 구간 조합 중 5구간 이하로 가장 많이 늘어나는 조합</small></h2><table><thead><tr><th>공원</th><th>개선 가정 구간</th><th style="text-align:right">로봇이 맡을 수 있는 곳</th><th style="text-align:right">순찰하지 못하는 곳</th><th style="text-align:right">순찰 범위</th></tr></thead><tbody>
    ${s.parks.map(x=>x.fix?`<tr><td><b>${x.name}</b></td><td>${x.fix.ids.length}구간 ${Math.round(x.fix.len)}m<br><span style="color:#51627A;font-size:13px">${x.fix.rs.map(r=>`${r.id} ${r.st==='bad'?'정비 가정':'현장 확인 후 충족 가정'} (${esc(r.why)})`).join('<br>')}</span></td><td style="text-align:right;${mono}">${x.n.b} → <b>${x.fix.n.b}곳</b></td><td style="text-align:right;${mono}">${x.n.o} → <b>${x.fix.n.o}곳</b></td><td style="text-align:right;${mono}">${Math.round((x.n.g+x.n.b)/x.total*100)}% → <b>${Math.round((x.fix.n.g+x.fix.n.b)/x.total*100)}%</b></td></tr>`:`<tr><td><b>${x.name}</b></td><td colspan="4" style="color:#51627A">${x.n.o?'5구간 이하 개선으로는 늘지 않음':'순찰하지 못하는 곳 없음'}</td></tr>`).join('')}</tbody></table>
   <p style="margin-top:10px;color:#51627A;line-height:1.7">개선 가정은 해당 구간이 운행조건을 충족한다고 두고 다시 계산한 값입니다. 정비 가능성·공사비는 반영하지 않았고, ‘현장 확인 후 충족 가정’은 값이 없는 구간이 조사 결과 기준을 충족하는 경우를 뜻합니다.</p>
   <h2>6. 로봇 투입 후에도 순찰하지 못하는 곳</h2><table><thead><tr><th>공원</th><th>지점</th><th>이유</th></tr></thead><tbody>
    ${s.parks.flatMap(x=>x.pts.filter(p=>p.k==='o').map(p=>`<tr><td>${x.name}</td><td style="${mono}">${p.id} · ${esc(p.type)}</td><td>${esc(p.why)}</td></tr>`)).join('')||'<tr><td colspan="3" style="color:#51627A">해당 지점 없음</td></tr>'}</tbody></table>
   <h2>7. 데이터와 한계</h2><ul style="font-size:14px;margin-top:6px;line-height:1.8"><li>보행환경: OpenStreetMap 보행망(강남구 보도·보행자도로·광장·공원). 경사는 고도 기반 추정값이 섞여 있고, 보도 폭·단차·장애물은 대부분 데모용 샘플값입니다.</li><li>업무 데이터: 순찰이 필요한 곳, 현재 순찰하는 곳, 출발 지점은 ${RB_EX}입니다. 실제 적용 시 자치구 순찰·민원 데이터로 바꿔야 합니다.</li><li>로봇 관제, 실시간 위치, 자율주행 기능은 포함하지 않습니다.</li><li>${RB_NOTE}</li></ul></div>`;
  return shell([['로봇 활용 분석','#/robot'],['보고서']],esc(r.title),`${r.date} 작성 시점의 결과입니다. 이후 조건이 바뀌어도 이 보고서는 바뀌지 않습니다.`,`<button class="btn" data-go="#/robot">분석으로 돌아가기</button><button class="btn solid" data-act="print">PDF로 저장 (인쇄)</button>`,`<div class="scroll" style="flex:1;padding:0 0 24px">${doc}</div>`)}
/* 다른 화면으로 나갈 때 이 화면의 지도 표시를 지움 */
function ruLeave(){RU.sel=null;if(!LM||!LM.getSource||!LM.getSource('rb-path'))return;['rb-path','rb-dep','rb-sel','rb-why','rb-fix','rb-route-0','rb-route-1','rb-pt-0','rb-pt-1'].forEach(k=>LM.getSource(k)&&LM.getSource(k).setData(RB_EMPTY));LM._rbSig=null;LM._segHash=null}

/* 실행 연출: 출발 지점에서 경로를 순서대로 그리고, 지나간 지점을 차례로 파란색으로 바꿈(로봇 아이콘 없음 — 실시간 위치가 아님) */
function ruDraw(pk,A,cls,nb){const segs=A.routeSegs,order=A.order,nodeOf=Object.fromEntries(pk.points.map(p=>[p.id,p.node]));
  const reach={};let k=0;order.forEach(id=>{const n=nodeOf[id];for(;k<segs.length;k++){const s=segs[k];if(s.a.join(',')===n||s.b.join(',')===n){reach[id]=k;k++;break}}});
  const tot=segs.length,T=Math.min(2600,700+tot*45),t0=performance.now(),tok=(RU._drawTok||0)+1;RU._drawTok=tok;let lastK=-1;
  const step=now=>{if(RU._drawTok!==tok||!LM||!LM.getSource('rb-route-'+nb))return;const f=Math.min(1,(now-t0)/T),kk=Math.ceil(f*tot);
    if(kk!==lastK){lastK=kk;LM.getSource('rb-route-'+nb).setData(ruLineFC(segs.slice(0,kk)));
      const c2={};Object.entries(cls).forEach(([id,v])=>c2[id]=v==='b'&&!(reach[id]!=null&&reach[id]<kk)?'u':v);if(f>=1)Object.assign(c2,cls);LM.getSource('rb-pt-'+nb).setData(ruPtsFC(pk,c2))}
    if(f<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
/* 큰 숫자를 0.6초 동안 이전 값에서 새 값으로 */
function ruCount(){$$('.rb-hl-n b[data-cnt]').forEach(el=>{const to=+el.dataset.cnt,from=+(el.dataset.from||0),t0=performance.now();
  const st=n=>{const f=Math.min(1,(n-t0)/650),e=1-Math.pow(1-f,3);el.textContent=Math.round(from+(to-from)*e)+'%';if(f<1)requestAnimationFrame(st)};requestAnimationFrame(st)})}
