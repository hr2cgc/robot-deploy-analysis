/* ============ 로봇 도입·배치 분석: 상태 · 계산 · 화면 1(도입 대상지 분석) · 화면 2(운행환경 분석) · 화면 3(도입 효과 비교) ============ */
const RD_TYPES_NOTE='순찰 필요 지점·현재 순찰 지점·출발 위치는 분석 설정에서 정한 값입니다(분석 예시는 가상). 위치는 OpenStreetMap 보행망 노드입니다.';
const R={sites:[],kind:null,gu:'강남구',seq:0,cand:'',speed:3,budget:60,work:3,fix:{},edit:{},depot:{},pick:false,tab:'pts',ptSel:null,lay:{visit:true,covered:true,gap:true,route:true,seg:true}};
try{const x=JSON.parse(localStorage.getItem('re-rda2')||'null');if(x&&x.v===2){['speed','budget','work','seq'].forEach(k=>{if(typeof x[k]==='number')R[k]=x[k]});R.fix=x.fix||{};R.edit=x.edit||{};R.depot=x.depot||{};R.sites=x.sites||[];R.kind=x.kind||null;R.gu=x.gu||'강남구';R.cand=x.cand||''}}catch(e){}
function rdSave(){try{localStorage.setItem('re-rda2',JSON.stringify({v:2,speed:R.speed,budget:R.budget,work:R.work,fix:R.fix,edit:R.edit,depot:R.depot,sites:R.sites,kind:R.kind,gu:R.gu,seq:R.seq,cand:R.cand}))}catch(e){}}
const rdSites=()=>R.sites;
const RD_PAGES=['deploy','env','effect','setup'];
const rdPage=()=>RD_PAGES.includes(route().p[0]);
const rdReady=()=>DS&&DS.key==='seoul:all';
const RD_PARAM={speed:['이동속도','km/h',0.5,8,0.5,1],budget:['운행시간','분',10,240,10,0],work:['지점당 작업시간','분',0,15,1,0]};
const RCLS={visit:['추가 방문(가정)','rv'],covered:['기존 대응','cov'],unk:['미확인 구간 경유','unk'],blocked:['제약 구간으로 단절','bad'],nonet:['보행망 미연결','bad'],time:['운행시간 초과','dim'],reach:['조건 충족 경로 있음','dim'],skip:['순찰 불필요','skip']};
function rdCand(k){const c=R.sites.find(x=>x.key===k);if(!c)return null;
  return {...c,depot:R.depot[k]||c.depot,points:c.points.map(p=>({...p,...(R.edit[p.id]||{})}))}}
const rdFix=k=>new Set(R.fix[k]||[]);
const RMEMO=new Map();
function rdRun(k,mode){/* mode: keep(기존 유지) | robot(로봇 1대, 현재 조건) | fix(보완 가정 + 로봇 1대) */
  const cd=rdCand(k);if(!cd||!rdReady())return null;if(!cd.depot){const base=R.sites.find(x=>x.key===k);base.depot=rdAutoDepot(base);cd.depot=base.depot}
  const fix=mode==='fix'?rdFix(k):new Set();
  const key=[k,mode,SEGS.length,JSON.stringify(S.spaceTypes),JSON.stringify(crit()),JSON.stringify(S.survey),R.speed,R.budget,R.work,JSON.stringify(cd.points),cd.c.join(','),cd.r,cd.gu,cd.depot,[...fix].join(',')].join('|');
  if(RMEMO.has(key))return RMEMO.get(key);
  const c=crit(),res=RDA_ENGINE.analyze(cd,{all:SEGS,stOf:s=>judge(s,c,[]).st,fix,speed:R.speed*1000/60,budget:R.budget,work:R.work,robots:mode==='keep'?0:1});
  res.cand=cd;res.mode=mode;res.dir=RDA_ENGINE.direction(res.cnt);
  RMEMO.set(key,res);if(RMEMO.size>40)RMEMO.delete(RMEMO.keys().next().value);return res}
/* 화면별 기준: 화면 1은 현재 조건, 화면 2는 보완 가정이 있으면 반영 */
const rdCur=k=>rdRun(k,(R.fix[k]||[]).length?'fix':'robot');
const fmtMin=m=>m<1?'1분 미만':Math.round(m)+'분';
const fmtM=m=>m>=1000?(m/1000).toFixed(2).replace(/0$/,'')+'km':Math.round(m)+'m';
function rdCondLine(){return `${condText()} · 이동 ${R.speed.toFixed(1)}km/h · 운행 ${R.budget}분 · 지점당 작업 ${R.work}분`}
/* ---------- 결과 분류(업무 지점) : 목록·지도·검토서 공통 ---------- */
const RG=[['visit','추가 방문 후보(가정)','rv'],['unk','현장 확인 필요','unk'],['blocked','운행 제약','bad'],['etc','기타 원인','dim'],['covered','기존 대응','cov']];
const rgOf=c=>c==='visit'?'visit':c==='unk'?'unk':c==='blocked'?'blocked':c==='covered'?'covered':c==='skip'?'skip':'etc';
const RG_WHY={unk:'미확인 구간을 지나야 닿음',blocked:'제약 구간에 막혀 닿지 못함',nonet:'보행망이 이어지지 않음',time:'운행시간 안에 돌아올 수 없음',reach:'운행시간 안에 돌아올 수 없음'};
function rdGroups(a){const g={visit:0,unk:0,blocked:0,etc:0,covered:0};a.cand.points.forEach(p=>{const k=rgOf(a.cls[p.id]);if(k in g)g[k]++});return g}
function rdBlockOf(a){const m={};a.blocks.forEach(b=>b.pts.forEach(id=>{(m[id]??=[]).push(b)}));return m}
/* ---------- 공통: 분석 조건(요약 한 줄 + 변경 팝오버) ---------- */
function rdCondSum(){const c=crit();return `폭 ${c.w.toFixed(1)}m 이상 · 경사 ${c.s.toFixed(1)}% 이하 · 단차 ${c.d.toFixed(1)}cm 이하 · 장애물 없음<i></i>이동 ${R.speed.toFixed(1)}km/h · 운행 ${R.budget}분 · 지점당 ${R.work}분`}
function rdNum(k){const [lab,u,a,b,st,dec]=RD_PARAM[k];return `<div class="nrow"><label for="rp-${k}">${lab}</label><div class="stp"><button data-act="rnudge" data-arg="${k}:-1" aria-label="${lab} 낮추기">−</button><input id="rp-${k}" type="number" data-rda="${k}" min="${a}" max="${b}" step="${st}" value="${R[k].toFixed(dec)}"><span class="u">${u}</span><button data-act="rnudge" data-arg="${k}:1" aria-label="${lab} 높이기">+</button></div></div>`}
function rdCondBar(){return `<div class="rd-cb"><span class="rd-cbl">분석 조건</span><span class="rd-cbs" id="rdCondSum">${rdCondSum()}</span><button class="btn sm" data-act="rcondOpen" aria-expanded="false">변경</button>
  <div class="rd-pop" id="rdPop" hidden><div class="rd-pop-g"><div class="cp-l"><span>로봇 운행조건</span><button class="lnk" data-act="rresetCrit">기본값</button></div>${numRow('w')}${numRow('s')}${numRow('d')}<div class="cp-n">장애물은 ‘없음’일 때만 통과합니다. 순찰 시연용 가정값이며 제조사 제원이나 법정 기준이 아닙니다.</div></div>
   <div class="rd-pop-g"><div class="cp-l"><span>운행·작업시간 가정</span><button class="lnk" data-act="rresetTime">기본값</button></div>${rdNum('speed')}${rdNum('budget')}${rdNum('work')}</div></div></div>`}
function rdSegCtl(scope){if(R.sites.length===1)return `<div class="rd-one"><b>${esc(R.sites[0].name)}</b><a class="lnk" data-act="raddSite">+ 대상지 추가</a></div>`;if(R.sites.length>4)return `<select class="field rd-csel" data-rsel="cand" aria-label="대상지">${R.sites.map(c=>`<option value="${c.key}" ${R.cand===c.key?'selected':''}>${esc(c.name)}</option>`).join('')}</select>`;return `<div class="seg2 rd-cs" role="tablist" aria-label="후보지">${R.sites.map(c=>`<button class="${R.cand===c.key?'on':''}" data-act="rcand" data-arg="${c.key}" role="tab" aria-selected="${R.cand===c.key}">${c.name}</button>`).join('')}</div>`}
function rdLoading(){return `<div class="rd-load"><span class="spin"></span><b>서울 보행망을 불러오는 중입니다</b><span>서울 보행망 데이터를 받은 뒤 바로 계산합니다.</span>${S.staticFailed?'<button class="btn sm" data-act="retry">다시 시도</button>':''}</div>`}
const rdMapFail=`<div class="rd-mapfail">배경 지도를 불러오지 못했습니다. 분석 결과는 표와 목록에서 확인할 수 있습니다.</div>`;

/* ---------- 화면 1. 후보지 비교 ---------- */
function pgDeploy(){if(R.sites.length<2)return `<div class="pg rd-pg"><div class="rd-head"><div><h1>후보지 비교</h1><p>대상지를 2곳 이상 정하면 같은 로봇 조건으로 방문 범위를 비교합니다.</p></div></div><div class="rd-body"><section class="rd-surf rd-emptyp"><b>지금은 대상지가 ${R.sites.length}곳입니다</b><span>비교할 대상지를 분석 설정에서 더하세요. 대상지 한 곳만 볼 때는 로봇 활용 분석에서 바로 확인할 수 있습니다.</span><div class="rd-cta"><button class="btn solid lg" data-act="raddSite">대상지 추가하기</button>${R.sites.length?'<button class="btn lg" data-go="#/env">로봇 활용 분석 보기</button>':''}</div></section></div></div>`;
  return `<div class="pg rd-pg"><div class="rd-head"><div><h1>후보지 비교</h1><p>대상지 ${R.sites.length}곳에 로봇 1대를 <b>각각</b> 추가한다고 가정하고, 같은 로봇 조건에서 현재 순찰에서 빠진 지점을 얼마나 더 방문할 수 있는지 비교합니다.</p></div>${rdCondBar()}</div>
   <div class="rd-body"><section class="rd-surf rd-cmpw"><div id="rdCmp">${rdLoading()}</div></section>
   <section class="rd-surf rd-mapw"><div class="rd-maph"><b>후보지 위치</b><span class="rd-mleg"><span><i class="rlp cov"></i>기존 대응</span><span><i class="rlp rv"></i>추가 방문(가정)</span><span><i class="rlp gp"></i>남는 공백</span></span></div><div id="rdMapD" class="rd-mapbox"></div></section></div></div>`}
function rdCmpBar(c,max){const w=x=>(x/max*100).toFixed(2)+'%';
  return `<div class="rd-bar" role="img" aria-label="순찰 필요 ${c.need}곳 중 기존 대응 ${c.covered}, 추가 방문 가정 ${c.visit}, 남는 공백 ${c.left}"><div class="rd-bt" style="width:${w(c.need)}"><i class="cov" style="width:${(c.covered/Math.max(1,c.need)*100).toFixed(2)}%"></i><i class="rv" style="width:${(c.visit/Math.max(1,c.need)*100).toFixed(2)}%"></i><i class="gp" style="width:${(c.left/Math.max(1,c.need)*100).toFixed(2)}%"></i></div></div>`}
function updDeploy(){const box=$('#rdCmp');if(!box)return;if(!rdReady()){box.innerHTML=rdLoading();return}
  const rows=R.sites.map(c=>rdRun(c.key,'robot')),max=Math.max(...rows.map(a=>a.cnt.need)),sel=rows.find(a=>a.cand.key===R.cand)||rows[0];
  const head=`<div class="rd-tr rd-th"><span>후보지</span><span>순찰 필요</span><span>기존 대응</span><span>대응 공백</span><span class="rbc">추가 방문<small>가정</small></span><span>남는 공백</span><span>방문 범위<small>순찰 필요 지점 기준</small></span></div>`;
  const body=rows.map(a=>{const c=a.cnt,on=a.cand.key===R.cand;return `<div class="rd-tr rd-row ${on?'on':''}" data-act="rcand" data-arg="${a.cand.key}" role="radio" aria-checked="${on}" tabindex="0">
    <span class="rd-nm"><b>${esc(a.cand.name)}</b><small>${esc(a.cand.where)}</small></span><span class="n">${c.need}</span><span class="n">${c.covered}</span><span class="n">${c.gap}</span><span class="n rbc">${c.visit}</span><span class="n">${c.left}</span>
    <span>${rdCmpBar(c,max)}${c.gap===0?'<small class="rd-bn">가상 조건에서 기존 대응 공백 없음</small>':''}</span></div>`}).join('');
  const c=sel.cnt,g=rdGroups(sel),mv=sel.move/(R.speed*1000/60);
  const why=[['unk','현장 확인 필요',g.unk],['blocked','운행 제약',g.blocked],['etc','기타 원인',g.etc]].filter(x=>x[2]);
  box.innerHTML=`<div class="rd-tbl2">${head}<div class="rd-rows">${body}</div></div>
   <p class="rd-note">후보지마다 로봇 1대를 따로 투입하는 별개 대안이라 결과를 더하지 않습니다. 자동 순위나 추천은 하지 않습니다.</p>
   <div class="rd-selx"><div class="rd-selh"><span class="rd-k">선택한 후보지</span><b>${esc(sel.cand.name)}</b></div>
    <div class="rd-facts">
     <div><small>대응 공백 중 추가 방문(가정)</small><b class="num"><em class="rbc">${c.visit}</em> / ${c.gap}<u>곳</u></b></div>
     <div><small>남는 공백의 원인</small>${c.left?`<div class="rd-why">${why.map(([k,n,v])=>`<span><i class="rlp ${RG.find(x=>x[0]===k)[2]}"></i>${n} <b>${v}</b></span>`).join('')}</div>`:'<b class="num">없음</b>'}</div>
     <div><small>검토용 방문 경로</small><b class="num">${sel.order.length?fmtM(sel.len):'—'}</b><span class="sub">${sel.order.length?`이동 ${fmtMin(mv)} + 작업 ${fmtMin(sel.workT)} / ${R.budget}분`:'추가 방문 지점 없음'}</span></div></div>
    <div class="rd-cta"><button class="btn solid lg" data-go="#/env">로봇 활용 분석</button><button class="btn lg" data-go="#/effect">개선 시뮬레이션</button><button class="btn lg ghost" data-act="rreport">검토서 만들기</button><button class="btn lg ghost" data-act="raddSite">+ 대상지 추가</button></div></div>`;
  rdDeployMap()}
/* 화면 1 지도: 세 후보지 위치·범위를 한 화면에(평면, 같은 축척) */
let RDM=null;
function rdDeployMap(){const el=$('#rdMapD');if(!el||!rdReady())return;
  if(typeof maplibregl==='undefined'){el.innerHTML=rdMapFail;return}
  if(!RDM||RDM._el!==el){try{RDM&&RDM.remove()}catch(e){}RDM=null;try{RDM=mkMap(el,curBase(),{pitch:0,bearing:0})}catch(e){el.innerHTML=rdMapFail;return}RDM._el=el;RDM._mk=[];
    RDM.on('error',e=>{if(!RDM._ready&&!RDM._failNote){RDM._failNote=1}});
    RDM.on('style.load',()=>{RDM._ready=1;rdMiniLayers(RDM);rdDeployPaint();const b=new maplibregl.LngLatBounds();R.sites.forEach(c=>rdCircle(c.c,c.r,24).forEach(p=>b.extend(p)));RDM.fitBounds(b,{padding:{top:90,bottom:60,left:110,right:110},duration:0})});
    RDM.on('click','rd-pt',()=>{});RDM.on('click',e=>{const f=RDM.queryRenderedFeatures([[e.point.x-30,e.point.y-30],[e.point.x+30,e.point.y+30]],{layers:['rd-pt','rd-range-f']});const k=f.length&&(f[0].properties.k||f[0].properties.id&&f[0].properties.id.split('-')[0]);if(k&&k!==R.cand)ACT.rcand(k)})}
  else if(RDM._ready)rdDeployPaint()}
function rdDeployPaint(){const m=RDM,c=crit();if(!m||!m.getSource('rd-route'))return;const all=R.sites.map(x=>rdRun(x.key,'robot'));
  m.getSource('segs').setData(segFC(all.flatMap(a=>a.segs.map(s=>({seg:s,st:judge(s,c,[]).st,op:a.cand.key===R.cand?1:.45})))));
  m.getSource('rd-range').setData({type:'FeatureCollection',features:all.map(a=>({type:'Feature',properties:{k:a.cand.key,on:a.cand.key===R.cand?1:0},geometry:{type:'Polygon',coordinates:[rdCircle(a.cand.c,a.cand.r)]}}))});
  const sel=all.find(a=>a.cand.key===R.cand);m.getSource('rd-route').setData(rdRouteFC(sel.routeSegs));
  const pf=rdPtsFC(all.flatMap(a=>a.cand.points.map(p=>[p,a.cls[p.id],a.order.indexOf(p.id),false])).sort((x,y)=>(x[1]==='visit')-(y[1]==='visit')));m.getSource('rd-pts').setData(pf);m.getSource('rd-ptn').setData(pf);m.getSource('rd-dep').setData(rdPtFC(sel.xy.get(sel.cand.depot)));
  m._mk.forEach(x=>x.remove());m._mk=all.map(a=>{const e=document.createElement('div');e.className='rd-pin'+(a.cand.key===R.cand?' on':'');e.innerHTML=`<b>${esc(a.cand.name)}</b><span>+${a.cnt.visit} / 공백 ${a.cnt.gap}</span>`;e.onclick=ev=>{ev.stopPropagation();ACT.rcand(a.cand.key)};
    return new maplibregl.Marker({element:e,anchor:'bottom',offset:[0,-2]}).setLngLat([a.cand.c[1],a.cand.c[0]+a.cand.r/110540]).addTo(m)})}

/* ---------- 화면 2. 운행환경 분석 (원본 GIS 화면 구성) ---------- */
function pgEnv(){return `<div id="tags"></div><div id="mapbar"><div id="mapctl"></div></div><div id="mapload"></div><div id="attr"></div><div id="callout"></div>
  <aside class="panel rd-left" id="left"><div class="rd-lh">${rdSegCtl()}</div><div id="rdLeft"></div></aside>
  <aside class="panel" id="right"><div class="vt" role="tablist">${[['pts','업무 지점'],['seg','보행 구간']].map(([k,n])=>`<a class="${R.tab===k?'on':''}" data-act="rtab" data-arg="${k}" role="tab">${n}</a>`).join('')}</div>
   <div class="rtools" id="rdTools"></div><div class="list" id="rdList"></div>
   <div class="rfoot2"><button class="btn" data-act="rreport">검토서 만들기</button><button class="btn solid" data-go="#/effect">개선 시뮬레이션</button></div></aside>
  <div id="maplegend" class="panel"><div class="lyr" data-act="rlay" data-arg="route" role="checkbox" aria-checked="${R.lay.route!==false}"><span class="cb ${R.lay.route!==false?'on':''}"></span><i class="ll rt"></i><span>검토용 방문 경로</span></div><div class="lyr" data-act="rlay" data-arg="seg" role="checkbox" aria-checked="${R.lay.seg!==false}"><span class="cb ${R.lay.seg!==false?'on':''}"></span><span class="rd-sl"><i class="ok"></i>충족 <i class="bad"></i>제약 <i class="unk"></i>미확인</span><span>보행 구간</span></div></div>`}
function rdSegsSorted(a){const c=crit(),ord={bad:0,unk:1,ok:2};return a.segs.map(s=>judge(s,c,[])).sort((x,y)=>ord[x.st]-ord[y.st]||x.id.localeCompare(y.id))}
function rdFacts(r){const v=r.v,f=(k,lab,val,unit)=>{const fl=r.fails.find(x=>x.k===k),un=r.unks.includes(k);return `<div class="fact"><small><span>${lab}</span>${pv(v.src[k])}</small><b class="${fl?'bad':un?'unk':'ok'}">${k==='o'?(val==null?'미확인':val):val==null?'미확인':(+val).toFixed(1)+`<span class="u">${unit}</span>`}</b></div>`};
  return `<div class="facts">${f('w','폭',v.w,'m')}${f('s','경사',v.s,'%')}${f('d','단차',v.d,'cm')}${f('o','장애물',v.o,'')}</div>`}
function updEnv(){const L=$('#rdLeft');if(!L)return;
  if(!rdReady()){L.innerHTML=rdLoading();$('#rdList').innerHTML='';return}
  const a=rdRun(R.cand,'robot'),cn=a.cnt,g=rdGroups(a),mv=a.move/(R.speed*1000/60),chg=!!R.depot[R.cand];
  L.innerHTML=`<div class="rd-lsum"><div class="rd-lbig"><span>대응 공백 ${cn.gap}곳 중 추가 방문(가정)</span><b class="num"><em class="rbc">${cn.visit}</em><u>곳</u></b></div>
    <div class="rd-glist">${RG.map(([k,n,cl])=>`<div class="${g[k]?'':'z'}"><i class="rlp ${cl}"></i><span>${n}</span><b class="num">${g[k]}</b></div>`).join('')}</div></div>
   <div class="cp-g"><div class="cp-l"><span>검토용 방문 경로</span></div><div class="rd-route"><b class="num">${a.order.length?fmtM(a.len):'—'}</b><span>${a.order.length?`이동 ${fmtMin(mv)} + 작업 ${fmtMin(a.workT)}`:'추가 방문 지점 없음'}</span></div>
    <div class="rd-tbar"><i style="width:${Math.min(100,mv/R.budget*100)}%"></i><i class="w" style="width:${Math.min(100,a.workT/R.budget*100)}%"></i></div><div class="rd-tcap"><span>0</span><span>운행시간 ${R.budget}분</span></div>
    <div class="rd-ret"><span>운행시간 안에 출발 위치로 복귀</span><b>${a.order.length?`가능 · ${fmtMin(a.time)} / ${R.budget}분`:'방문할 지점 없음'}</b></div>${cn.time?`<div class="rd-ret w"><span>운행시간이 모자라 못 가는 지점</span><b>${cn.time}곳</b></div>`:''}
    <div class="rd-dep"><span>출발·복귀 위치 · ${chg?'직접 지정':'설정값'}</span><span><button class="lnk" data-act="rpick">${R.pick?'지정 취소':'지도에서 지정'}</button>${chg?' <button class="lnk" data-act="rdepotReset">초기값</button>':''}</span></div></div>
   <div class="cp-g rd-cg">${rdCondBar()}</div>
   <div class="cp-g" style="border-bottom:0"><div class="cp-l"><span>업무 위치 ${a.cand.example?'<span class="rd-v">가상</span>':''}</span><span><button class="lnk" data-act="rpts">현재 순찰 수정</button> · <button class="lnk" data-go="#/setup">분석 설정</button> · <button class="lnk" data-go="#/survey">현장 확인 목록</button></span></div></div>`;
  const tools=$('#rdTools'),list=$('#rdList');
  if(R.tab==='pts'){tools.innerHTML='';tools.style.display='none';const W=rdBlockOf(a);
    list.innerHTML=RG.map(([k,n,cl])=>{const pts=a.cand.points.filter(p=>rgOf(a.cls[p.id])===k).sort((x,y)=>k==='visit'?a.order.indexOf(x.id)-a.order.indexOf(y.id):x.id.localeCompare(y.id));if(!pts.length)return '';
      return `<div class="rd-grp"><div class="rd-gh"><i class="rlp ${cl}"></i>${n}<b>${pts.length}</b></div>${pts.map(p=>{const cls=a.cls[p.id],o=a.order.indexOf(p.id),bl=(W[p.id]||[])[0],on=R.ptSel===p.id;
        const sub=cls==='visit'?`${o+1}번째 방문`:cls==='covered'?'기존 순찰 대응':bl?`${bl.id} · ${esc(reason(judge(bl.seg,crit(),[])))}`:RG_WHY[cls]||'';
        let h=`<div class="item rd-pi ${on?'sel':''}" data-pt="${p.id}"><div class="r" data-act="rptSel" data-arg="${p.id}"><span class="rd-no ${cl}">${cls==='visit'?o+1:''}</span><span class="id">${p.id}</span><span class="rd-pt">${esc(p.type)}</span><span class="rs ${cl==='rv'?'rbc':cl}" title="${esc(sub)}">${esc(sub)}</span></div>`;
        if(on){h+=`<div class="more">${cls==='visit'?`<p class="rd-ex">검토용 경로의 ${o+1}번째 방문 지점입니다. 입력조건 충족 구간만 지나 출발 지점으로 돌아올 수 있습니다(가정).</p>`:cls==='covered'?'<p class="rd-ex">기존 순찰이 대응하는 지점이라 추가 방문 수에 넣지 않습니다.</p>':bl?`<p class="rd-ex">${RG_WHY[cls]}. 지도에 표시한 <b>${bl.id}</b> 구간이 원인입니다.</p>${rdFacts(judge(bl.seg,crit(),[]))}<div class="acts"><button class="btn sm" data-go="#/segment/${bl.id}">구간 상세</button><button class="btn sm" data-act="survey" data-arg="${bl.id}">현장조사 값 입력</button></div>`:`<p class="rd-ex">${RG_WHY[cls]||''}.</p>`}</div>`}
        return h+'</div>'}).join('')}</div>`}).join('')+(a.cand.points.some(p=>a.cls[p.id]==='skip')?`<p class="rd-foot">순찰이 필요하지 않은 지점 ${a.cand.points.filter(p=>a.cls[p.id]==='skip').length}곳은 제외했습니다.</p>`:'')}
  else{const arr=rdSegsSorted(a),f=R.sf||'all',cnt={ok:0,bad:0,unk:0};arr.forEach(r=>cnt[r.st]++);tools.style.display='';
    tools.innerHTML=`<div class="chips">${[['all','전체',arr.length],['bad','제약',cnt.bad],['unk','미확인',cnt.unk],['ok','충족',cnt.ok]].map(([k,n,v])=>`<button class="chip ${f===k?'on':''}" data-act="rsf" data-arg="${k}">${n} ${v}</button>`).join('')}</div>`;
    list.innerHTML=arr.filter(r=>f==='all'||r.st===f).map(r=>rdItem(r)).join('')||emptyBox('해당 구간이 없습니다','필터를 바꿔 보세요.')}
  rdMapUpdate()}
function rdItem(r){const s=r.seg,sel=S.sel===s.id;
  let h=`<div class="item ${sel?'sel':''}" data-id="${s.id}"><div class="r" data-act="rseg" data-arg="${s.id}">${gl(r.st)}<span class="id">${s.id}</span><span class="rs ${r.st==='ok'?'':r.st}" title="${esc(reason(r))}">${esc(reason(r))}</span><span class="ln">${fmtN(s.len)}m</span></div>`;
  if(sel)h+=`<div class="more">${rdFacts(r)}<div class="acts"><button class="btn sm" data-go="#/segment/${s.id}">구간 상세</button><button class="btn sm" data-act="survey" data-arg="${s.id}">현장조사 값 입력</button></div></div>`;
  return h+'</div>'}

/* ---------- 화면 3. 도입 대안 비교 ---------- */
function rdFixLabel(st){return st==='unk'?'확인 후 충족 가정':'정비 가정'}
function pgEffect(){
  const top=`<div class="rd-head"><div><h1>개선 시뮬레이션</h1><p>운행 제약 구간을 정비하거나 미확인 구간이 조건을 충족한다고 가정하면, 같은 대상지에서 로봇의 방문 범위가 어떻게 달라지는지 비교합니다.</p></div><div class="rd-hr">${rdSegCtl()}${rdCondBar()}</div></div>`;
  if(!rdReady())return `<div class="pg rd-pg">${top}<div class="rd-body">${rdLoading()}</div></div>`;
  const k=R.cand,A0=rdRun(k,'keep'),A1=rdRun(k,'robot'),A2=rdRun(k,'fix'),fx=rdFix(k),nf=fx.size,sp=R.speed*1000/60;
  const cell=(v,u,cls='')=>v==null?'<td class="na">해당 없음</td>':`<td class="${cls}"><b class="num">${v}</b><u>${u}</u></td>`;
  const z=[A0,A1,nf?A2:null];
  const row=(lab,f,u,cls)=>`<tr><th>${lab}</th>${z.map((a,i)=>a?cell(f(a,i),u,cls&&i?cls:''):'<td class="na">보완 구간 선택 전</td>').join('')}</tr>`;
  const tbl=`<table class="rd-alt"><thead><tr><th></th><th><b>기존 대응 유지</b><small>로봇 투입 없음</small></th><th><b>로봇 1대 추가</b><small>현재 조건 · 가정</small></th><th class="${nf?'':'off'}"><b>운행환경 보완 후 로봇 1대</b><small>${nf?`보완 가정 ${nf}구간 적용`:'오른쪽에서 보완 구간 선택'}</small></th></tr></thead><tbody>
   ${row('기존 대응 지점',a=>a.cnt.covered,'곳')}${row('추가 방문 지점(가정)',a=>a.cnt.visit,'곳','rbc')}${row('남는 공백',a=>a.cnt.left,'곳')}
   ${row('검토용 경로 연장',(a,i)=>i&&a.order.length?(a.len/1000).toFixed(2):i?'0':null,'km')}${row('이동·작업시간',(a,i)=>i&&a.order.length?Math.round(a.move/sp+a.workT):i?'0':null,'분')}</tbody></table>`;
  /* 보완 후보: 대안 2에서 닿지 못한 공백 지점까지 경로 위의 구간 */
  const rows=A1.blocks.slice();[...fx].forEach(id=>{if(!rows.find(x=>x.id===id)){const s=A1.segs.find(x=>x.id===id);if(s)rows.push({id,seg:s,st:judge(s,crit(),[]).st,pts:[]})}});
  const grp=(st,t,d)=>{const rs=rows.filter(x=>(x.st||judge(x.seg,crit(),[]).st)===st);if(!rs.length)return '';return `<div class="rd-fg"><div class="rd-fgh"><span class="tag ${st}">${ST[st]}</span><b>${t}</b><small>${d}</small></div>${rs.map(x=>{const on=fx.has(x.id),r=judge(x.seg,crit(),[]);return `<label class="rd-fr ${on?'on':''}"><span class="cb ${on?'on':''}" data-act="rfix" data-arg="${x.id}" role="checkbox" aria-checked="${on}" aria-label="${x.id} ${rdFixLabel(st)}"></span><a class="id" data-go="#/segment/${x.id}">${x.id}</a><span class="rs ${st}" title="${esc(reason(r))}">${esc(reason(r))}</span><span class="ln">공백 ${x.pts.length}곳</span><button class="btn sm ghost" data-act="survey" data-arg="${x.id}" title="현장조사 값 입력">값 수정</button></label>`}).join('')}</div>`};
  const changed=nf?A1.cand.points.filter(p=>A1.cls[p.id]!==A2.cls[p.id]):[];
  const side=`<section class="rd-surf rd-fix"><div class="rd-sh2"><b>보완 가정 구간</b><span><button class="btn sm" data-act="rfixTop" title="연결된 공백 지점 수가 많은 순으로 3곳">예시 3곳 선택</button>${nf?'<button class="btn sm ghost" data-act="rfixClear">선택 해제</button>':''}</span></div>
    <p class="rd-note">로봇 1대 추가 시 닿지 못하는 공백 지점으로 가는 길의 구간입니다. 선택하면 해당 구간을 입력조건 충족으로 두고 다시 계산합니다.</p>
    <div class="rd-fl">${rows.length?grp('bad','정비 필요 구간','정비했다고 가정')+grp('unk','현장 확인 필요 구간','확인 결과 충족이라고 가정'):'<div class="rd-empty">로봇 1대 추가로 닿지 못하는 공백 지점이 없습니다</div>'}</div>
    <div class="rd-chg"><div class="rd-chh">방문 가능성이 달라지는 지점 ${nf?`<b>${changed.length}</b>`:''}</div>${!nf?'<p class="rd-note">보완 구간을 선택하면 달라지는 지점을 보여줍니다.</p>':changed.length?changed.map(p=>`<div class="rd-cr"><span class="id">${p.id}</span><span class="sub">${esc(p.type)}</span><span class="${RG.find(x=>x[0]===rgOf(A1.cls[p.id]))[2]}">${RCLS[A1.cls[p.id]][0]}</span><span class="ar">→</span><span class="${A2.cls[p.id]==='visit'?'rbc':''}">${RCLS[A2.cls[p.id]][0]}</span></div>`).join(''):'<p class="rd-note">선택한 구간만으로는 달라지는 지점이 없습니다.</p>'}</div></section>`;
  const maps=`<div class="rd-maps"><div class="rd-surf rd-mm"><div class="rd-maph"><b>로봇 1대 추가 · 현재 조건</b><span class="sub">추가 방문 ${A1.cnt.visit}곳</span></div><div id="rdMiniA" class="rd-mapbox"></div></div>
   <div class="rd-surf rd-mm"><div class="rd-maph"><b>운행환경 보완 후 로봇 1대</b><span class="sub">${nf?`추가 방문 ${A2.cnt.visit}곳 · 보완 가정 ${nf}구간`:'보완 구간 선택 전'}</span></div><div id="rdMiniB" class="rd-mapbox">${nf?'':'<div class="rd-mapov">보완 구간을 선택하면 같은 축척으로 다시 계산한 경로를 보여줍니다</div>'}</div></div></div>`;
  return `<div class="pg rd-pg">${top}<div class="rd-body"><div class="rd-colL"><section class="rd-surf rd-tw">${tbl}<p class="rd-note">보완 가정은 계획값으로 둔 계산입니다. 정비 가능성·공사비·로봇 성능·순찰 효과는 검증하지 않았습니다.</p></section>${maps}
   <div class="rd-cta r"><button class="btn lg" data-go="#/env">운행환경 분석으로</button><button class="btn solid lg" data-act="rreport">검토서 만들기</button></div></div>${side}</div></div>`}

/* ---------- 지도 공통 레이어 ---------- */
let RMINI=[];
function rdCircle(c,r,n=72){const pts=[];for(let i=0;i<=n;i++){const t=i/n*2*Math.PI;pts.push([c[1]+r*Math.sin(t)/(111320*Math.cos(c[0]*Math.PI/180)),c[0]+r*Math.cos(t)/110540])}return pts}
const EMPTY={type:'FeatureCollection',features:[]};
const rdV=n=>getComputedStyle(document.body).getPropertyValue(n).trim();
function rdLayers(map){if(map.getSource('rd-route'))return;
  const rv=rdV('--rb'),cov=rdV('--cov'),bad=rdV('--bad'),unk=rdV('--unk'),dim=rdV('--dim'),bg=rdV('--panel-solid')||'#fff',fg=rdV('--text');
  const glyph=!!(map.getStyle()&&map.getStyle().glyphs);
  ['rd-route','rd-pts','rd-dep','rd-ptn'].forEach(k=>map.addSource(k,{type:'geojson',data:EMPTY}));
  const Z=(a,b)=>['interpolate',['linear'],['zoom'],13,a,18,b];
  map.addLayer({id:'rd-route-case',type:'line',source:'rd-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':bg,'line-width':Z(3.5,8),'line-opacity':.9}});
  map.addLayer({id:'rd-route',type:'line',source:'rd-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':rv,'line-width':Z(1.8,4)}});
  map.addLayer({id:'rd-pt-sel',type:'circle',source:'rd-pts',filter:['==',['get','sel'],1],paint:{'circle-radius':Z(11,17),'circle-color':'rgba(0,0,0,0)','circle-stroke-color':fg,'circle-stroke-width':2}});
  map.addLayer({id:'rd-pt',type:'circle',source:'rd-pts',paint:{
    'circle-radius':['interpolate',['linear'],['zoom'],12,['match',['get','c'],'visit',4.5,'skip',1.5,3.5],15,['match',['get','c'],'visit',7,'skip',2.5,5.5],18,['match',['get','c'],'visit',11,'skip',3.5,8]],
    'circle-color':['match',['get','c'],'visit',rv,'covered',cov,bg],
    'circle-stroke-color':['match',['get','c'],'visit',bg,'covered',bg,'unk',unk,'blocked',bad,'need',fg,dim],
    'circle-stroke-width':['match',['get','c'],'visit',1.5,'covered',1.5,'need',2.5,2]}});
  map.addLayer({id:'rd-dep',type:'circle',source:'rd-dep',paint:{'circle-radius':Z(5,9),'circle-color':fg,'circle-stroke-color':bg,'circle-stroke-width':2.5}});
  if(glyph)map.addLayer({id:'rd-pt-n',type:'symbol',source:'rd-ptn',filter:['==',['get','c'],'visit'],minzoom:14.5,layout:{'text-field':['to-string',['get','o']],'text-font':['Noto Sans Bold'],'text-size':Z(9,12),'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':'#ffffff'}});
  try{lblTop(map)}catch(e){}
  map.on('mousemove','rd-pt',()=>{map.getCanvas().style.cursor='pointer'});map.on('mouseleave','rd-pt',()=>{map.getCanvas().style.cursor=''})}
function rdMiniLayers(m){addSegLayers(m,EMPTY);if(!m.getSource('rd-range')){m.addSource('rd-range',{type:'geojson',data:EMPTY});
  m.addLayer({id:'rd-range-f',type:'fill',source:'rd-range',paint:{'fill-color':rdV('--text'),'fill-opacity':['case',['==',['get','on'],1],.025,.01]}});
  m.addLayer({id:'rd-range-l',type:'line',source:'rd-range',paint:{'line-color':rdV('--text'),'line-width':['case',['==',['get','on'],1],1.6,1],'line-opacity':['case',['==',['get','on'],1],.7,.3],'line-dasharray':[3,2]}})}
  rdLayers(m);rdPaint(m,true)}
/* 분석선은 원본보다 가늘고 옅게: 지점·경로가 먼저 읽히도록 */
const RD_PAINT={'seg-ok':['line-width',['interpolate',['linear'],['zoom'],10,.5,14,1.4,19,4.5]],'seg-bad':['line-width',['interpolate',['linear'],['zoom'],10,.5,14,1.8,19,5.5]],'seg-unk':['line-width',['interpolate',['linear'],['zoom'],10,.5,14,1.6,19,5]],'seg-halo':['line-opacity',0]};
function rdPaint(map,on){if(!map||!map.getLayer||!map.getLayer('seg-ok'))return;if(!map._rdOrig){map._rdOrig={};Object.keys(RD_PAINT).forEach(l=>{if(map.getLayer(l))map._rdOrig[l]=map.getPaintProperty(l,RD_PAINT[l][0])})}
  if(map._rdOn===on)return;map._rdOn=on;Object.keys(RD_PAINT).forEach(l=>{if(!map.getLayer(l))return;try{map.setPaintProperty(l,RD_PAINT[l][0],on?RD_PAINT[l][1]:map._rdOrig[l])}catch(e){}})}
function rdClear(){if(route().p[0]!=='deploy'&&RDM){try{RDM.remove()}catch(e){}RDM=null}if(!LM||!LM.getSource||!LM.getSource('rd-route'))return;['rd-route','rd-pts','rd-dep','rd-ptn'].forEach(k=>LM.getSource(k)&&LM.getSource(k).setData(EMPTY));rdPaint(LM,false)}
const rdRouteFC=segs=>({type:'FeatureCollection',features:segs.map(s=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:s.geo.map(p=>[p[1],p[0]])}}))});
const rdPtsFC=list=>({type:'FeatureCollection',features:list.map(([p,c,o,sel])=>({type:'Feature',properties:{id:p.id,c,o:o+1,sel:sel?1:0},geometry:{type:'Point',coordinates:[p.lng,p.lat]}}))});
const rdPtFC=xy=>({type:'FeatureCollection',features:xy?[{type:'Feature',properties:{},geometry:{type:'Point',coordinates:[xy[1],xy[0]]}}]:[]});
/* 화면 2 전체 지도 */
function rdMapUpdate(){
  if(route().p[0]==='setup'){rdSetupMap();return}if(route().p[0]!=='env'||!rdReady())return;
  $('#map').style.display='none';const lm=$('#lmap');if(lm.style.display!=='block'){lm.style.display='block';initLeaflet();LM&&LM.resize();applyBase()}ctlRender();$('#attr').style.display='block';
  if(!LM||!LREADY||!LM.getSource('segs'))return;rdLayers(LM);rdPaint(LM,true);
  const c=crit(),a=rdRun(R.cand,'robot'),W=rdBlockOf(a),hl=new Set();
  if(R.ptSel&&W[R.ptSel])W[R.ptSel].forEach(b=>hl.add(b.id));if(S.sel)hl.add(S.sel);
  const items=R.lay.seg===false?a.segs.filter(s=>hl.has(s.id)).map(s=>({seg:s,st:judge(s,c,[]).st,sel:true})):a.segs.map(s=>({seg:s,st:judge(s,c,[]).st,sel:hl.has(s.id),op:hl.size&&!hl.has(s.id)?.55:1}));
  LM.getSource('segs').setData(segFC(items));LM._segHash=null;LM.getSource('excl').setData(EMPTY);
  LM.getSource('range').setData({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:rdCircle(a.cand.c,a.cand.r)}}]});
  LM.getSource('rd-route').setData(rdRouteFC(R.lay.route===false?[]:a.routeSegs));
  const pf=rdPtsFC(a.cand.points.map(p=>[p,a.cls[p.id],a.order.indexOf(p.id),p.id===R.ptSel]).sort((x,y)=>(x[1]==='visit')-(y[1]==='visit')));
  LM.getSource('rd-pts').setData(pf);LM.getSource('rd-ptn').setData(pf);LM.getSource('rd-dep').setData(rdPtFC(a.xy.get(a.cand.depot)||a.cand.depotXY));
  const co=$('#callout');if(co){const s=R.tab==='seg'&&S.sel&&a.segs.find(x=>x.id===S.sel);if(s){const rr=judge(s,c,[]);co.innerHTML=`<div class="h"><span>분석 요약 · ${s.id}</span><span class="tag ${rr.st}">${ST[rr.st]}</span></div><p>${summaryText(rr,c)}</p>`;co.style.display='block';rdCallout(midOf(s))}else co.style.display='none'}
  if(!LM._rdMv){LM._rdMv=1;LM.on('move',()=>{if(route().p[0]==='env'&&R.tab==='seg'&&S.sel){const s=BYID[S.sel]||DS.segs.find(x=>x.id===S.sel);s&&rdCallout(midOf(s))}})}
  if(S._rdFit!==R.cand){S._rdFit=R.cand;rdFit()}}
function rdCallout(m){const co=$('#callout');if(!LM||!co)return;const f=$('#fit'),W=parseFloat(f.style.width)||1920,H=parseFloat(f.style.height)||1080,cw=co.offsetWidth||352,ch=co.offsetHeight||110,p=LM.project([m[1],m[0]]);
  const L=420,R2=W-444-12;let cx=p.x-cw-70;if(cx<L)cx=p.x+70;if(cx+cw>R2)cx=R2-cw;let cy=p.y+24;if(cy+ch>H-120)cy=p.y-ch-64;co.style.left=Math.max(L,cx)+'px';co.style.top=Math.max(110,cy)+'px';co.style.visibility='visible'}
/* 원본과 같은 3D 시점·이동 */
function rdFit(){if(!LM)return;const c=rdCand(R.cand),b=new maplibregl.LngLatBounds();rdCircle(c.c,c.r,24).forEach(p=>b.extend(p));
  LM.fitBounds(b,{padding:{left:440,right:470,top:130,bottom:110},pitch:S.pitch,bearing:S.pitch?-25:0,maxZoom:16.8,duration:900})}
function rdFocusPt(id){const p=rdCand(R.cand).points.find(x=>x.id===id);if(!p||!LM)return;const q=LM.project([p.lng,p.lat]);if(q.x<470||q.x>1430||q.y<160||q.y>940)LM.easeTo({center:[p.lng,p.lat],duration:600})}
function rdMapClick(e){if(route().p[0]==='setup')return rdSetupClick(e);if(route().p[0]!=='env')return false;if(!rdReady())return true;
  if(R.pick){const a=rdRun(R.cand,'robot');let best=null,bd=1e9;a.xy.forEach((xy,n)=>{const p=LM.project([xy[1],xy[0]]),d=Math.hypot(p.x-e.point.x,p.y-e.point.y);if(d<bd){bd=d;best=n}});
    if(best&&bd<40){R.depot[R.cand]=best;R.pick=false;rdSave();toast('출발·복귀 지점을 바꿨습니다. 경로를 다시 계산했습니다');updEnv()}else toast('보행망 지점 가까이를 눌러 주세요');return true}
  const box=[[e.point.x-7,e.point.y-7],[e.point.x+7,e.point.y+7]],fp=LM.getLayer('rd-pt')?LM.queryRenderedFeatures(box,{layers:['rd-pt']}):[];
  if(fp.length){const id=fp[0].properties.id;R.ptSel=id;S.sel=null;if(R.tab!=='pts'){R.tab='pts';$$('#right .vt a').forEach(x=>x.classList.toggle('on',x.dataset.arg==='pts'))}updEnv();const el=$(`.rd-pi[data-pt="${id}"]`);el&&el.scrollIntoView({block:'nearest',behavior:'smooth'});return true}
  const f=LM.getLayer('seg-hit')?LM.queryRenderedFeatures(e.point,{layers:['seg-hit']}):[];if(f.length){ACT.rseg(f[0].properties.id)}else if(S.sel||R.ptSel){S.sel=null;R.ptSel=null;updEnv()}return true}
/* 화면 3 미니 지도: 두 지도 같은 범위·같은 축척(같은 크기, 같은 fitBounds) */
function rdMiniInit(){RMINI.forEach(m=>{try{m.remove()}catch(e){}});RMINI=[];if(route().p[0]!=='effect'||!rdReady())return;
  const k=R.cand,c=crit(),cd=rdCand(k),b=new maplibregl.LngLatBounds();rdCircle(cd.c,cd.r,24).forEach(p=>b.extend(p));
  [['rdMiniA','robot'],['rdMiniB','fix']].forEach(([id,mode])=>{const el=document.getElementById(id);if(!el)return;if(typeof maplibregl==='undefined'){el.innerHTML=rdMapFail;return}
    const a=rdRun(k,mode),fx=mode==='fix'?rdFix(k):new Set();let m;try{m=mkMap(el,curBase(),{pitch:0,bearing:0})}catch(e){el.innerHTML=rdMapFail;return}RMINI.push(m);
    m.on('style.load',()=>{rdMiniLayers(m);m.getSource('segs').setData(segFC(a.segs.map(s=>({seg:s,st:fx.has(s.id)?'ok':judge(s,c,[]).st,chg:fx.has(s.id)}))));
      m.getSource('rd-range').setData({type:'FeatureCollection',features:[{type:'Feature',properties:{on:1},geometry:{type:'Polygon',coordinates:[rdCircle(cd.c,cd.r)]}}]});
      if(mode==='robot'||fx.size){m.getSource('rd-route').setData(rdRouteFC(a.routeSegs));const pf=rdPtsFC(a.cand.points.map(p=>[p,a.cls[p.id],a.order.indexOf(p.id),false]).sort((x,y)=>(x[1]==='visit')-(y[1]==='visit')));m.getSource('rd-pts').setData(pf);m.getSource('rd-ptn').setData(pf);m.getSource('rd-dep').setData(rdPtFC(a.xy.get(a.cand.depot)))}
      m.fitBounds(b,{padding:24,duration:0})})})}
/* ---------- 업무 지점 편집 ---------- */
function rdPtsModal(){const cd=rdCand(R.cand),a=rdReady()?rdRun(R.cand,'robot'):null;
  modal(`<div class="gd-h"><h3>업무 지점 · ${esc(cd.name)}</h3><button class="gd-x" data-act="closeModal" aria-label="닫기">✕</button></div>
   <p class="sub" style="margin:4px 0 12px">${RD_TYPES_NOTE} 값을 바꾸면 모든 화면이 다시 계산됩니다.</p>
   <div class="seg2 rd-cs" style="margin-bottom:12px">${R.sites.map(c=>`<button class="${R.cand===c.key?'on':''}" data-act="rptsCand" data-arg="${c.key}">${c.name}</button>`).join('')}</div>
   <div class="rd-tbl"><div class="rd-th"><span>지점</span><span>유형(가상)</span><span>순찰 필요</span><span>기존 대응</span><span>현재 결과</span></div>
   ${cd.points.map(p=>{const k=a?a.cls[p.id]:null;return `<div class="rd-tr"><span class="id">${p.id}</span><span>${esc(p.type)}</span><span><button class="sw ${p.need?'on':''}" data-act="redit" data-arg="${p.id}:need" role="switch" aria-checked="${p.need}" aria-label="${p.id} 순찰 필요"></button></span><span><button class="sw ${p.covered?'on':''}" data-act="redit" data-arg="${p.id}:covered" role="switch" aria-checked="${p.covered}" aria-label="${p.id} 기존 대응" ${p.need?'':'disabled'}></button></span><span>${k?`<span class="rd-ptc ${RCLS[k][1]}">${RCLS[k][0]}</span>`:''}</span></div>`}).join('')}</div>
   <div style="display:flex;justify-content:space-between;margin-top:14px">${cd.example?'<button class="btn sm ghost" data-act="reditReset">예시 초기값으로</button>':'<span></span>'}<button class="btn sm solid" data-act="closeModal">닫기</button></div>`)}
/* ---------- 검토서 스냅샷 ---------- */
function rdSnap(){const c=crit();return {example:R.kind==='example',crit:c,cond:rdCondLine(),speed:R.speed,budget:R.budget,work:R.work,cand:R.cand,
  cands:R.sites.map(x=>{const a1=rdRun(x.key,'robot'),a2=rdRun(x.key,'fix'),nf=(R.fix[x.key]||[]).length;
    return {key:x.key,name:x.name,where:x.where,r:x.r,depot:rdCand(x.key).depot,custom:!!R.depot[x.key],cnt:a1.cnt,dir:a1.dir,len:a1.len,time:a1.time,move:a1.move,workT:a1.workT,order:a1.order.slice(),
      pts:a1.cand.points.map(p=>({id:p.id,type:p.type,need:p.need,covered:p.covered,cls:a1.cls[p.id],cls2:a2.cls[p.id]})),
      blocks:a1.blocks.map(b=>({id:b.id,st:b.st,why:reason(judge(b.seg,c,[])),len:b.seg.len,pts:b.pts.length,fix:rdFix(x.key).has(b.id)})),
      fix:nf?{n:nf,ids:[...rdFix(x.key)],cnt:a2.cnt,len:a2.len,time:a2.time}:null,
      edited:x.points.some(p=>R.edit[p.id])}}),
  srcMix:(()=>{const m={obs:0,est:0,demo:0,field:0,none:0};const ids=new Set();R.sites.forEach(x=>rdRun(x.key,'robot').segs.forEach(s=>ids.add(s.id)));
    ids.forEach(id=>{const s=BYID[id]||DS.segs.find(x=>x.id===id),v=judge(s,c,[]).v;['w','s','d','o'].forEach(k=>{m[v.src[k]||'none']=(m[v.src[k]||'none']||0)+1})});return {...m,segs:ids.size}})()}}
function rdReportHTML(r){const sp=r.rda,ST2=k=>RCLS[k]?RCLS[k][0]:'';
  const tbl=(h,rows)=>`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(rw=>`<tr>${rw.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const sel=sp.cands.find(x=>x.key===sp.cand)||sp.cands[0];
  const doc=`<div class="paper"><div style="display:flex;justify-content:space-between;color:#51627A;font-size:14px"><span>${r.id}</span><span>가상 시나리오 · 시연용 검토 자료</span></div>
   <h1 style="margin-top:22px">${esc(r.title)}</h1><div class="meta" style="margin-top:12px;flex-wrap:wrap"><span>작성일 ${r.date}</span><span>작성 ${esc(r.by)}</span><span>대상지 ${sp.cands.length}곳</span></div>
   <div style="border:1.5px dashed #B45309;color:#7C3A00;border-radius:6px;padding:10px 14px;margin:10px 0 4px;line-height:1.6">이 문서는 서울형 빅데이터 표준분석모델 신규 분석 기능을 시연하기 위한 검토 자료입니다. 업무 지점·기존 대응·출발 지점은 가상 데이터, 보도 폭·단차·장애물은 대부분 샘플 데이터이며, 행정기관의 승인 문서나 안전성 검토서가 아닙니다. 결과의 ‘입력조건 충족’은 실제 운행 가능이나 안전성을 뜻하지 않습니다.</div>
   <h2>1. 분석 목적 및 후보지역</h2><p>공공서비스 로봇(순찰·배송·청소·제설 등) 도입 검토 모델로 ${sp.example?'강남구 공원 순찰로봇 분석 예시(업무 데이터 가상)':'분석 설정에서 정한 대상지와 업무 위치'}를 다룹니다. 후보지마다 로봇 1대를 각각 투입한다고 가정한 대안 비교이며(동시 투입 아님) 후보지 결과를 합산하지 않습니다. 후보지역별로 기존 순찰에서 빠진 지점 중 로봇이 추가로 방문할 수 있다고 계산되는 지점을 비교합니다. 후보지 위치는 OpenStreetMap 보행망의 실제 위치이고 업무 정보는 가상입니다.</p>
   ${tbl(['후보지','위치','분석 반경','출발·복귀 지점'],sp.cands.map(x=>[`<b>${x.name}</b>`,esc(x.where),x.r+'m',(x.custom?'직접 지정 ':'시연 초기값 ')+'노드 '+x.depot.replace(/^n/,'')]))}
   <h2>2. 적용한 로봇 조건과 시간 가정</h2><p>${esc(sp.cond)}. 경로는 입력조건 충족 구간만 이용하고 출발 지점으로 돌아올 수 있을 때만 지점을 추가하는 근사 탐색이며 최적해를 보장하지 않습니다. 미확인 구간은 방문 범위에 넣지 않았습니다.</p>
   <h2>3. 업무 수요와 기존 대응 현황 · 후보지 비교</h2>
   ${tbl(['후보지','순찰 필요','기존 대응','기존 대응 공백','추가 방문(가정)','남는 공백'],sp.cands.map(x=>[x.name,x.cnt.need,x.cnt.covered,x.cnt.gap,`<b>${x.cnt.visit}</b>`,x.cnt.left]))}
   <p style="color:#51627A;line-height:1.7;margin-top:-4px">후보지마다 로봇 1대를 따로 투입하는 별개 대안이라 합계를 내지 않으며, 자동 순위·추천은 하지 않습니다. 기존 대응 공백은 가상 업무 데이터에서 기존 순찰에 포함되지 않은 필요 지점이며, 실제 행정 공백으로 단정하지 않습니다. 기존 대응 지점은 로봇이 지나가도 추가 방문 수에 넣지 않았습니다.</p>
   <h2>4. 검토용 경로와 운행 제약 구간 · ${esc(sel.name)}</h2>
   <p>검토용 경로 ${sel.order.length?fmtM(sel.len):'없음'} · 이동 ${sel.order.length?fmtMin(sel.move/(sp.speed*1000/60)):'—'} + 작업 ${fmtMin(sel.workT)} / 운행시간 ${sp.budget}분 · 방문 순서 ${sel.order.join(' → ')||'—'}</p>
   ${tbl(['지점','유형(가상)','순찰 필요','기존 대응','현재 조건 결과'],sel.pts.map(p=>[p.id,esc(p.type),p.need?'필요':'불필요',p.covered?'대응':'—',ST2(p.cls)]))}
   ${tbl(['보완 검토 구간','판정','사유','연장','연결 지점','보완 가정'],sel.blocks.length?sel.blocks.map(b=>[b.id,ST[b.st],esc(b.why),fmtN(b.len)+'m',b.pts,b.fix?'적용':'—']):[['—','','현재 조건에서 닿지 못하는 공백 지점이 없습니다','','','']])}
   <h2>5. 환경 보완 가정에 따른 결과 변화</h2>
   ${tbl(['후보지','보완 가정 구간','추가 방문(가정) 현재 → 보완 후','남는 공백 현재 → 보완 후','검토용 경로'],sp.cands.map(x=>x.fix?[x.name,x.fix.n+'곳',`${x.cnt.visit} → <b>${x.fix.cnt.visit}</b>`,`${x.cnt.left} → ${x.fix.cnt.left}`,fmtM(x.fix.len)]:[x.name,'미선택','—','—','—']))}
   <p style="color:#51627A;line-height:1.7;margin-top:-4px">보완 가정은 해당 구간을 입력조건 충족(계획값)으로 둔 계산입니다. 정비 가능성, 공사비, 실제 로봇 성능·안전성은 반영하지 않았으며 비용 절감 효과는 검증이 필요합니다.</p>
   <h2>6. 현장 확인 대상</h2>
   ${tbl(['후보지','구간','판정','확인할 내용','연결 지점'],sp.cands.flatMap(x=>x.blocks.slice(0,8).map(b=>[x.name,b.id,ST[b.st],esc(b.why),b.pts])).concat(sp.cands.every(x=>!x.blocks.length)?[['—','','','','']]:[]))}
   <h2>7. 데이터 출처 및 분석 한계</h2>
   ${tbl(['데이터','출처·상태'],[['보행망 위치·연결관계','OpenStreetMap 공개데이터(기준일 '+today+')'],['경사','고도 API 기반 구간 평균 추정값, 일부 OSM 태그'],['보도 폭','OSM 폭 태그 일부, 나머지 샘플값'],['단차·장애물','샘플값 또는 미확인'],['순찰 필요 지점·기존 대응·지점 유형·출발 지점','시연용 가상 데이터'],['로봇 운행조건·속도·작업시간','검토용 가정값']])}
   <p style="color:#51627A;margin-top:4px">후보지역 분석 구간 ${fmtN(sp.srcMix.segs)}개의 항목 값 근거: 확보 ${fmtN(sp.srcMix.obs)} · 추정 ${fmtN(sp.srcMix.est)} · 샘플 ${fmtN(sp.srcMix.demo)} · 현장 실측 ${fmtN(sp.srcMix.field||0)} · 미확인 ${fmtN(sp.srcMix.none||0)} (구간×4개 항목 기준)</p></div>`;
  return shell([],esc(r.title),`${r.date} 작성 시점의 결과입니다. 이후 조건이나 업무 데이터가 바뀌어도 이 검토서는 바뀌지 않습니다.`,`<button class="btn" data-go="#/deploy">분석으로 돌아가기</button><button class="btn solid" data-act="print">PDF로 저장 (인쇄)</button>`,`<div class="scroll" style="flex:1;padding:0 0 24px">${doc}</div>`)}
/* ---------- 행동 ---------- */
Object.assign(ACT,{
  rcand:k=>{const pg=route().p[0];if(R.cand===k&&pg!=='deploy')return;if(R.cand===k&&pg==='deploy'){location.hash='#/env';return}R.cand=k;R.ptSel=null;S.sel=null;R.pick=false;
    $$('.rd-cs button').forEach(b=>{b.classList.toggle('on',b.dataset.arg===k);b.setAttribute('aria-selected',b.dataset.arg===k)});if(pg==='deploy')updDeploy();else if(pg==='env')updEnv();else render()},
  rcondOpen:()=>{const p=$('#rdPop'),b=$('[data-act="rcondOpen"]');if(!p)return;p.hidden=!p.hidden;b&&b.setAttribute('aria-expanded',!p.hidden)},
  rlay:k=>{R.lay[k]=R.lay[k]===false;rdSave&&0;$$('#maplegend .lyr').forEach(e=>{const v=R.lay[e.dataset.arg]!==false;e.setAttribute('aria-checked',v);e.querySelector('.cb').classList.toggle('on',v)});rdMapUpdate()},
  rnudge:a=>{const [k,d]=a.split(':'),st=RD_PARAM[k][4];rdSet(k,R[k]+(+d)*st)},
  rresetTime:()=>{R.speed=3;R.budget=60;R.work=3;rdSave();['speed','budget','work'].forEach(k=>{const e=$('#rp-'+k);e&&(e.value=R[k].toFixed(RD_PARAM[k][5]))});rdRefresh()},
  rresetCrit:()=>{S.w=PRESETS.patrol.w;S.s=PRESETS.patrol.s;S.d=PRESETS.patrol.d;['w','s','d'].forEach(k=>{const e=$('#ci-'+k);e&&(e.value=S[k].toFixed(1))});recalc()},
    rtab:k=>{R.tab=k;$$('#right .vt a').forEach(a=>a.classList.toggle('on',a.dataset.arg===k));updEnv()},
  rsf:k=>{R.sf=k;updEnv()},
  rptSel:id=>{R.ptSel=R.ptSel===id?null:id;S.sel=null;updEnv();R.ptSel&&rdFocusPt(id)},
  rseg:id=>{S.sel=S.sel===id?null:id;R.ptSel=null;if(R.tab!=='seg')R.tab='seg';$$('#right .vt a').forEach(a=>a.classList.toggle('on',a.dataset.arg===R.tab));updEnv();const el=$(`.item[data-id="${id}"]`);el&&el.scrollIntoView({block:'nearest'})},
  rfix:id=>{const k=R.cand,a=R.fix[k]||(R.fix[k]=[]);const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);rdSave();
    rdUpd()},
  rfixTop:()=>{const b=rdRun(R.cand,'robot');R.fix[R.cand]=b.blocks.slice(0,3).map(x=>x.id);rdSave();if(!R.fix[R.cand].length)toast('보완이 필요한 구간이 없습니다');rdUpd()},
  rfixClear:()=>{R.fix[R.cand]=[];rdSave();rdUpd()},
  rpick:()=>{R.pick=!R.pick;updEnv();if(R.pick)toast('지도에서 보행망 위 지점을 누르면 출발·복귀 지점이 됩니다')},
  rdepotReset:()=>{delete R.depot[R.cand];rdSave();updEnv()},
  rpts:()=>rdPtsModal(),rptsCand:k=>{R.cand=k;rdPtsModal();rdRefresh()},
  redit:a=>{const [id,f]=a.split(':'),p=rdCand(id.split('-')[0]).points.find(x=>x.id===id);if(!p)return;const e=R.edit[id]||(R.edit[id]={});e[f]=!p[f];if(f==='need'&&!e.need)e.covered=false;
    const base=R.sites.find(c=>c.key===id.split('-')[0]).points.find(x=>x.id===id);Object.keys(e).forEach(k=>{if(e[k]===base[k])delete e[k]});if(!Object.keys(e).length)delete R.edit[id];rdSave();if(route().p[0]==='setup'&&!$('#modal').classList.contains('on')){RMEMO.clear();updSetup()}else{rdPtsModal();rdRefresh()}},
  reditReset:()=>{R.sites.find(c=>c.key===R.cand).points.forEach(p=>delete R.edit[p.id]);rdSave();rdPtsModal();rdRefresh()},
  rreport:()=>{if(!rdReady()){toast('데이터를 불러온 뒤 만들 수 있습니다');return}modal(`<div class="gd-h"><h3>도입 검토서 만들기</h3><button class="gd-x" data-act="closeModal" aria-label="닫기">✕</button></div><div style="height:14px"></div>
    <label class="sub" for="rTitle">제목</label><input class="field" id="rTitle" value="공공서비스 로봇 도입 검토서 — ${esc(R.sites.map(x=>x.name).join('·'))}${R.kind==='example'?'(분석 예시)':''}" style="width:100%;margin:6px 0 12px">
    <div class="sub" style="line-height:1.6">작성 시점의 후보지 비교, 업무 지점, 운행조건·시간 가정, 검토용 경로, 보완 가정과 데이터 출처를 그대로 기록합니다. 이후 조건을 바꿔도 검토서는 바뀌지 않습니다.</div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn sm ghost" data-act="closeModal">취소</button><button class="btn sm solid" data-act="rmkReport">만들기</button></div>`)},
  rmkReport:()=>{const n=15+S.reports.length,id='RDA-2026-'+String(n).padStart(3,'0');const r={id,kind:'rda',title:$('#rTitle').value||'로봇 도입 검토서',date:today,by:'담당자(가상)',rda:rdSnap()};S.reports.unshift(r);closeModal();location.hash='#/report/'+id;toast('도입 검토서를 만들었습니다')}
});
function rdSet(k,v){const [,,a,b,st,dec]=RD_PARAM[k];if(isNaN(v))return;v=Math.min(b,Math.max(a,Math.round(v/st)*st));R[k]=+v.toFixed(dec||1);rdSave();const e=$('#rp-'+k);if(e&&document.activeElement!==e)e.value=R[k].toFixed(dec);rdRefresh()}
function rdUpd(){const pg=route().p[0];pg==='effect'?render():pg==='env'?updEnv():pg==='deploy'?updDeploy():0}
let _rdT=null;function rdRefresh(){clearTimeout(_rdT);_rdT=setTimeout(()=>{const pg=route().p[0];$$('#rdCondSum').forEach(e=>e.innerHTML=rdCondSum());
  if(pg==='deploy')updDeploy();else if(pg==='env'){const open=$('#rdPop')&&!$('#rdPop').hidden;updEnv();if(open){$('#rdPop').hidden=false}}else if(pg==='effect'){const open=$('#rdPop')&&!$('#rdPop').hidden;render();if(open){const p=$('#rdPop');p&&(p.hidden=false)}}},120)}

/* ---------- 기존 상세 화면 연결 ---------- */
function rdSegCands(id){if(!rdReady())return [];return R.sites.filter(c=>rdRun(c.key,'robot').segs.some(s=>s.id===id)).map(c=>{const a=rdRun(c.key,'robot'),b=a.blocks.find(x=>x.id===id);return {c,pts:b?b.pts.length:0}})}
function pgSegment(id,tab){let h=pgSegment0(id,tab);const cs=rdSegCands(id);if(!cs.length)return h;
  const fx=cs.some(x=>rdFix(x.c.key).has(id)),r=BYID[id]&&judge(BYID[id],crit(),[]);
  const chip=`<span class="rd-segin">도입 후보지 ${cs.map(x=>esc(x.c.name)+(x.pts?` · 공백 지점 ${x.pts}곳과 연결`:'')).join(' / ')}</span>${r&&r.st!=='ok'?`<button class="btn ${fx?'solid':''}" data-act="rsegfix" data-arg="${id}">${fx?'보완 가정 해제':'보완 가정'}</button>`:''}`;
  return h.replace('<div style="display:flex;gap:10px">','<div style="display:flex;gap:10px;align-items:center">'+chip)}
function pgSiteDetail(rid){let h=pgSiteDetail0(rid);if(!rdReady())return h;refreshSL();const si=siteByRid(rid);if(!si)return h;const ids=new Set(si.ids);
  const cs=R.sites.filter(c=>rdRun(c.key,'robot').segs.some(s=>ids.has(s.id)));if(!cs.length)return h;
  const chip=`<span class="rd-segin">도입 후보지역 ${cs.map(c=>{const a=rdRun(c.key,'robot');return `${esc(c.name)}(추가 방문 가정 ${a.cnt.visit}/공백 ${a.cnt.gap})`}).join(' · ')}와 겹침</span><button class="btn" data-act="rcandGo" data-arg="${cs[0].key}">도입 대상지 분석</button>`;
  return h.replace('<div style="display:flex;gap:10px">','<div style="display:flex;gap:10px;align-items:center">'+chip)}
/* 현장 확인 목록: 선택한 후보지 구간이 기본, 서울 전체는 별도 주소(#/survey?all=1) */
function pgSurvey(){const q=route().q;if(q.get('all')==='1'||!rdReady())return pgSurvey0();
  const k=R.cand,a=rdRun(k,'robot'),c=crit(),bl=new Map(a.blocks.map(b=>[b.id,b]));
  const rows=a.segs.map(s=>({s,r:judge(s,c,[]),b:bl.get(s.id)})).filter(x=>x.r.st!=='ok').sort((x,y)=>((y.b?y.b.pts.length:-1)-(x.b?x.b.pts.length:-1))||(x.r.st==='unk'?-1:1)-(y.r.st==='unk'?-1:1)||x.s.id.localeCompare(y.s.id));
  const nUnk=rows.filter(x=>x.r.st==='unk').length,nBad=rows.length-nUnk,nLink=rows.filter(x=>x.b).length;
  const body=`<div class="rd-colL"><section class="rd-surf rd-tw" style="flex:1;min-height:0;display:flex;flex-direction:column">
   <div class="rd-ssum"><div><small>확인·정비 검토 구간</small><b class="num">${rows.length}<u>구간</u></b></div><div><small>현장 확인 필요(미확인)</small><b class="num unk">${nUnk}</b></div><div><small>운행 제약</small><b class="num bad">${nBad}</b></div><div><small>공백 지점 방문과 연결</small><b class="num">${nLink}</b></div></div>
   <div class="scroll" style="flex:1;min-height:0"><table class="t rd-st"><thead><tr><th>구간</th><th>판정</th><th>확인할 내용</th><th>연장</th><th>연결된 공백 지점</th><th></th></tr></thead><tbody>${rows.map(({s,r,b})=>`<tr><td class="mono"><a data-go="#/segment/${s.id}"><b>${s.id}</b></a></td><td>${tag(r.st)}</td><td>${esc(reason(r))}</td><td class="mono">${fmtN(s.len)}m</td><td>${b?`<b class="mono">${b.pts.length}곳</b> <span class="sub">${b.pts.join(', ')}</span>`:'<span class="sub">—</span>'}</td><td><button class="btn sm" data-act="survey" data-arg="${s.id}">값 입력</button></td></tr>`).join('')||'<tr><td colspan="6" class="sub">확인이 필요한 구간이 없습니다</td></tr>'}</tbody></table></div></section></div>
   <section class="rd-surf rd-fix" style="width:420px"><div class="rd-sh2"><b>조사 결과 반영</b></div><p class="rd-note">현장조사 값을 입력하거나 CSV로 올리면 후보지 비교·운행환경·도입 대안 비교가 모두 다시 계산됩니다.</p>
   <div style="display:flex;flex-direction:column;gap:8px;margin-top:14px"><button class="btn" data-act="rsurveyCsv">조사 목록 내려받기 (CSV)</button><button class="btn solid" data-act="csvPick">조사 결과 올리기 (CSV)</button><input type="file" id="csvIn" accept=".csv,text/csv" style="display:none"></div>
   <p class="rd-note" style="margin-top:18px">공백 지점과 연결된 구간부터 정리했습니다. 미확인은 값이 없어 판정을 보류한 구간이고, 제약은 입력한 운행조건을 넘는 구간입니다.</p>
   <a class="lnk" style="margin-top:auto" data-go="#/survey?all=1">서울 전체 조사 목록 보기</a></section>`;
  return `<div class="pg rd-pg"><div class="rd-head"><div><h1>현장 확인 목록 · ${esc(a.cand.name)}</h1><p>${esc(a.cand.name)} 분석 범위 안에서 판정이 제약이거나 미확인인 보행 구간입니다.</p></div><div class="rd-hr">${rdSegCtl()}<button class="btn" data-go="#/env">운행환경 분석으로</button></div></div><div class="rd-body">${body}</div></div>`}
Object.assign(ACT,{rsurveyCsv:()=>{const a=rdRun(R.cand,'robot'),c=crit(),bl=new Map(a.blocks.map(b=>[b.id,b])),L=['구간ID,후보지,판정,연결_공백지점,연장_m,유효폭_m,경사_pct,단차_cm,장애물,조사일,메모'];
  a.segs.forEach(s=>{const r=judge(s,c,[]);if(r.st==='ok')return;const e=effVals(s),b=bl.get(s.id);L.push([s.id,a.cand.name,ST[r.st],b?b.pts.join(' '):'',s.len,e.w??'',e.s??'',e.d??'',e.o??'','',''].join(','))});dl(`robot-survey-${a.cand.key}.csv`,L.join('\n'))},
  rsegfix:id=>{const cs=rdSegCands(id);cs.forEach(x=>{const a=R.fix[x.c.key]||(R.fix[x.c.key]=[]);const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id)});rdSave();render()},
  rcandGo:k=>{R.cand=k;location.hash='#/deploy'}});
/* ============ 시작 · 분석 설정 ============ */
const RD_EX_NOTE='공원 위치와 이름은 강남구청 공원 목록과 OpenStreetMap에서 확인한 실제 정보입니다. 순찰 필요 지점·현재 순찰 지점·출발 위치·로봇 조건은 시연용 가상값이며, 이 공원들이 실제 로봇 도입 후보지로 정해졌다는 뜻은 아닙니다.';
function rdHasRun(){return R.sites.some(s=>s.points.some(p=>p.need))}
function rdCaseLine(){if(!R.sites.length)return '';if(R.kind==='example')return `분석 예시 · 강남구 공원 순찰로봇<em>업무 데이터 가상</em>`;
  const gus=[...new Set(R.sites.map(s=>s.gu))].join('·');return `${esc(gus)} · 대상지 ${R.sites.length}곳<em>직접 설정</em>`}
function pgStart(){const cont=R.sites.length?`<button class="rd-cont" data-go="#/env"><span>이어서 분석하기</span><b>${R.kind==='example'?'분석 예시':'직접 설정한 분석'} · ${R.sites.map(s=>esc(s.name)).join(', ')}</b><i>→</i></button>`:'';
  return `<div class="pg rd-pg rd-start"><div class="rd-st-w">
   <h1>공공업무에 로봇을 얼마나 활용할 수 있을까요?</h1>
   <p class="rd-st-p">업무가 필요한 위치와 현재 순찰 현황, 로봇 운행조건·운행시간을 서울 보행망 데이터에 겹쳐 로봇이 추가로 방문할 수 있는 곳과 못 가는 이유를 보여줍니다.</p>
   <div class="rd-st-c">
    <button class="rd-opt" data-act="rnew"><span class="rd-ok">새로운 분석</span><b>지역과 대상지를 직접 정합니다</b><span class="rd-od">자치구를 고르고, 지도에서 대상지와 순찰이 필요한 위치, 출발 위치를 찍은 뒤 로봇 조건을 입력합니다. 대상지 한 곳만으로도 분석할 수 있습니다.</span><i>시작하기 →</i></button>
    <button class="rd-opt" data-act="rexample"><span class="rd-ok">분석 예시</span><b>강남구 공원 순찰로봇 사례 불러오기</b><span class="rd-od">${RDA_SCEN.cands.map(c=>esc(c.name)).join(' · ')} 3곳에 순찰로봇 1대를 각각 추가하는 경우를 바로 볼 수 있습니다. 업무 데이터는 가상입니다.</span><i>불러오기 →</i></button>
   </div>${cont}
   <div class="rd-st-u"><b>이럴 때 씁니다</b><span><em>1</em>한 지역에 로봇을 처음 도입할 때 — 로봇 활용 분석</span><span><em>2</em>여러 지역에 추가 도입하는 방안을 비교할 때 — 후보지 비교</span><span><em>3</em>한 지역에서 방문 범위를 넓히려 할 때 — 개선 시뮬레이션</span></div>
  </div></div>`}
function rdLoadExample(){R.sites=JSON.parse(JSON.stringify(RDA_SCEN.cands)).map(c=>({...c,example:true}));R.kind='example';R.gu='강남구';R.edit={};R.depot={};R.fix={};R.cand=R.sites[0].key;rdSave();RMEMO.clear()}
/* 대상지 영역의 보행망 노드 */
function rdArea(site){if(!rdReady())return {segs:[],xy:new Map()};const segs=RDA_ENGINE.areaSegs(SEGS,{c:site.c,r:site.r,gu:site.gu});return {segs,xy:RDA_ENGINE.nodeXY(segs)}}
function rdAutoDepot(site){const {segs,xy}=rdArea(site);if(!xy.size)return null;
  const par={},f=x=>{while((par[x]??=x)!==x){par[x]=par[par[x]];x=par[x]}return x};segs.forEach(s=>{const A=f(s.a.join(',')),B=f(s.b.join(','));if(A!==B)par[A]=B});
  const L={};segs.forEach(s=>{const r=f(s.a.join(','));L[r]=(L[r]||0)+s.len});const top=Object.entries(L).sort((a,b)=>b[1]-a[1])[0][0];
  return [...xy.keys()].filter(n=>f(n)===top).map(n=>[n,RDA_ENGINE.hv(xy.get(n),site.c)]).sort((a,b)=>b[1]-a[1])[0][0]}
function rdNewSite(lat,lng){const gu=R.gu,k='T'+(++R.seq);const site={key:k,name:`대상지 ${R.seq}`,where:gu,gu,c:[+lat.toFixed(5),+lng.toFixed(5)],r:250,depot:null,points:[]};
  const {segs}=rdArea(site);if(!segs.length){R.seq--;toast(`${gu} 보행망 데이터에서 이 위치 반경 250m 안에 분석할 수 있는 보행 구간이 없습니다`);return null}
  site.depot=rdAutoDepot(site);const dx=site.depot&&rdArea(site).xy.get(site.depot);site.depotXY=dx||null;if(R.kind!=='custom'){if(R.kind==='example'){/* 예시에 대상지를 더하면 직접 설정으로 바뀜 */}R.kind='custom'}
  R.sites.push(site);R.cand=k;rdSave();return site}
function rdSnapNode(site,e,map){const {xy}=rdArea(site);let best=null,bd=1e9;xy.forEach((p,n)=>{const q=map.project([p[1],p[0]]),d=Math.hypot(q.x-e.point.x,q.y-e.point.y);if(d<bd){bd=d;best=n}});return bd<40?[best,xy.get(best)]:null}
function rdAutoPts(site,n=8){const {xy}=rdArea(site);const dep=site.depot,used=new Set(site.points.map(p=>p.node).concat([dep]));
  const cands=[...xy.keys()].filter(x=>!used.has(x)&&RDA_ENGINE.hv(xy.get(x),site.c)<site.r*0.92);if(!cands.length){toast('더 놓을 수 있는 보행망 위치가 없습니다');return}
  const pick=[];while(pick.length<n&&pick.length<cands.length){let best=null,bd=-1;cands.forEach(x=>{if(pick.includes(x))return;const d=Math.min(...pick.concat(site.points.map(p=>p.node)).map(p=>RDA_ENGINE.hv(xy.get(p),xy.get(x))).concat([dep?RDA_ENGINE.hv(xy.get(dep)||site.c,xy.get(x)):1e9]));if(d>bd){bd=d;best=x}});pick.push(best)}
  const dp=xy.get(dep)||site.c;pick.sort((a,b)=>RDA_ENGINE.hv(xy.get(a),dp)-RDA_ENGINE.hv(xy.get(b),dp));const nc=Math.round(pick.length/3);
  pick.forEach((x,i)=>{const p=xy.get(x);site.points.push({id:rdPid(site),node:x,lat:p[0],lng:p[1],type:'순찰 지점(가상)',need:true,covered:i<nc})})}
function rdPid(site){let i=site.points.length+1,id;do{id=`${site.key}-${String(i).padStart(2,'0')}`;i++}while(site.points.some(p=>p.id===id));return id}
function pgSetup(){return `<div id="tags"></div><div id="mapbar"><div id="mapctl"></div></div><div id="mapload"></div><div id="attr"></div><div id="rdHint" class="rd-hint" hidden></div>
  <aside class="panel rd-left rd-setup" id="left"><div class="rd-sth"><b>분석 설정</b><span>지도에서 대상지와 위치를 정하고 조건을 입력하세요</span></div><div id="rdSet"></div>
   <div class="rd-stf"><button class="btn solid lg" data-act="rgoRun" ${rdHasRun()?'':'disabled'}>로봇 활용 분석 보기</button></div></aside>`}
function updSetup(){const box=$('#rdSet');if(!box)return;if(!rdReady()){box.innerHTML=rdLoading();return}
  const cd=rdCand(R.cand),pk=R.pick;
  const step=(n,t,body,on)=>`<section class="rd-sg ${on?'':'off'}"><div class="rd-sgh"><em>${n}</em><b>${t}</b></div>${body}</section>`;
  const s1=step(1,'분석 지역',`<select class="field" data-rsel="gu" aria-label="자치구">${GU.map(([n])=>`<option ${R.gu===n?'selected':''}>${n}</option>`).join('')}</select>`,true);
  const list=R.sites.map(x=>{const a=rdRun(x.key,'robot'),on=x.key===R.cand;return `<div class="rd-si ${on?'on':''}" data-act="rsiteSel" data-arg="${x.key}"><span class="rd-sn">${esc(x.name)}</span><span class="sub">${esc(x.gu)} · 반경 ${x.r}m · 지점 ${x.points.filter(p=>p.need).length}</span><button class="gd-x" data-act="rsiteDel" data-arg="${x.key}" aria-label="${esc(x.name)} 삭제" title="삭제">✕</button></div>`}).join('');
  const s2=step(2,'대상지',`${list||'<p class="rd-note" style="margin:0 0 8px">아직 대상지가 없습니다. 지도에 보이는 보행망(옅은 선) 위에서 공원이나 분석할 지역의 가운데를 누르세요.</p>'}
    <button class="btn ${pk==='site'?'solid':''} cp-wide" data-act="rpickMode" data-arg="site">${pk==='site'?'지도를 눌러 대상지 가운데를 정하세요 (Esc 취소)':'+ 지도에서 대상지 추가'}</button>
    ${cd?`<div class="rd-se"><label>이름<input class="field" data-rsite="name" value="${esc(cd.name)}"></label><label>분석 반경 <b id="rdRv">${cd.r}m</b><input type="range" min="100" max="700" step="10" value="${cd.r}" data-rsite="r"></label>${cd.example?`<p class="rd-note" style="margin:0">${esc(cd.dong||'')} · OSM ${esc(cd.osm||'')} · 강남구청 공원 목록 등재</p>`:''}</div>`:''}`,true);
  const ptsList=cd?cd.points.map(p=>`<div class="rd-pr2"><span class="id">${p.id}</span><span class="sub">${esc(p.type)}</span><label class="rd-tg" title="현재 순찰하는 지점"><span class="sw ${p.covered?'on':''}" data-act="redit" data-arg="${p.id}:covered" role="switch" aria-checked="${p.covered}"></span>현재 순찰</label><button class="gd-x" data-act="rptDel" data-arg="${p.id}" aria-label="${p.id} 삭제">✕</button></div>`).join(''):'';
  const s3=step(3,'업무 위치',cd?`<div class="rd-pk"><button class="btn sm ${pk==='pt'?'solid':''}" data-act="rpickMode" data-arg="pt">${pk==='pt'?'찍는 중 · Esc 종료':'순찰 필요 위치 찍기'}</button><button class="btn sm ${pk==='depot'?'solid':''}" data-act="rpickMode" data-arg="depot">${pk==='depot'?'지도에서 선택':'출발·복귀 위치'}</button><button class="btn sm ghost" data-act="rautoPts" title="보행망 위에 고르게 가상 지점 8곳을 놓습니다">가상 지점 8곳</button></div>
    <div class="rd-plist">${ptsList||'<p class="rd-note" style="margin:6px 0">순찰이 필요한 위치를 지도에서 누르면 가장 가까운 보행망 위치에 놓입니다. 현재 순찰하는 곳은 ‘현재 순찰’을 켜세요.</p>'}</div>`:'<p class="rd-note" style="margin:0">대상지를 먼저 정하세요.</p>',!!cd);
  const s4=step(4,'로봇 조건',`<div class="rd-rc">${numRow('w')}${numRow('s')}${numRow('d')}${rdNum('speed')}${rdNum('budget')}${rdNum('work')}</div><p class="rd-note" style="margin:6px 0 0">순찰 시연용 가정값입니다. 장애물은 ‘없음’일 때만 통과합니다.</p>`,true);
  box.innerHTML=s1+s2+s3+s4;
  const b=$('[data-act="rgoRun"]');b&&(b.disabled=!rdHasRun());
  const h=$('#rdHint');if(h){h.hidden=!pk;h.innerHTML=pk==='site'?'지도에서 대상지 가운데를 누르세요 · Esc 취소':pk==='pt'?`${cd?esc(cd.name):''} 안에서 순찰이 필요한 위치를 누르세요 · 다시 누르면 계속 추가 · Esc 종료`:pk==='depot'?'출발·복귀 위치를 누르세요 · Esc 취소':''}
  rdSetupMap()}
function rdSetupMap(){if(route().p[0]!=='setup'||!rdReady())return;
  $('#map').style.display='none';const lm=$('#lmap');if(lm.style.display!=='block'){lm.style.display='block';initLeaflet();LM&&LM.resize();applyBase()}ctlRender();$('#attr').style.display='block';
  if(!LM||!LREADY||!LM.getSource('segs'))return;rdLayers(LM);rdPaint(LM,true);const c=crit(),cd=rdCand(R.cand);
  const inA=new Set(cd?rdArea(cd).segs.map(x=>x.id):[]);const segs=SEGS.filter(x=>x.gu===R.gu||inA.has(x.id));LM.getSource('segs').setData(segFC(segs.map(x=>({seg:x,st:judge(x,c,[]).st,op:inA.has(x.id)?1:.3}))));LM._segHash=null;LM.getSource('excl').setData(EMPTY);
  LM.getSource('range').setData({type:'FeatureCollection',features:R.sites.map(x=>({type:'Feature',properties:{on:x.key===R.cand?1:0},geometry:{type:'LineString',coordinates:rdCircle(x.c,x.r)}}))});
  LM.getSource('rd-route').setData(EMPTY);
  const pf=rdPtsFC(R.sites.flatMap(x=>rdCand(x.key).points.map(p=>[p,p.need?(p.covered?'covered':'need'):'skip',-1,false])));LM.getSource('rd-pts').setData(pf);LM.getSource('rd-ptn').setData(EMPTY);
  const dx=cd&&cd.depot&&rdArea(cd).xy.get(cd.depot);LM.getSource('rd-dep').setData(rdPtFC(dx||null));
  LM.getCanvas().style.cursor=R.pick?'crosshair':'';
  if(S._rdSetFit!==R.cand+'|'+(cd?cd.r:'')){S._rdSetFit=R.cand+'|'+(cd?cd.r:'');if(cd){const b=new maplibregl.LngLatBounds();rdCircle(cd.c,cd.r,24).forEach(p=>b.extend(p));LM.fitBounds(b,{padding:{left:500,right:120,top:140,bottom:110},pitch:0,bearing:0,maxZoom:17.2,duration:800})}else{const g=GU.find(x=>x[0]===R.gu);g&&LM.flyTo({center:[g[2],g[1]],zoom:13.6,pitch:0,bearing:0,duration:800})}}}
function rdSetupClick(e){if(!rdReady())return true;const cd=rdCand(R.cand);
  if(R.pick==='site'){const s=rdNewSite(e.lngLat.lat,e.lngLat.lng);if(s){R.pick='pt';toast(`${s.name}을 만들었습니다. 이제 순찰이 필요한 위치를 누르세요`)}updSetup();return true}
  if(R.pick==='pt'&&cd){const sn=rdSnapNode(cd,e,LM);if(!sn){toast('대상지 반경 안의 보행망 가까이를 눌러 주세요');return true}if(cd.points.some(p=>p.node===sn[0])){toast('이미 지점이 있는 위치입니다');return true}
    const base=R.sites.find(x=>x.key===cd.key);base.points.push({id:rdPid(base),node:sn[0],lat:sn[1][0],lng:sn[1][1],type:'순찰 지점',need:true,covered:false});rdSave();updSetup();return true}
  if(R.pick==='depot'&&cd){const sn=rdSnapNode(cd,e,LM);if(!sn){toast('대상지 반경 안의 보행망 가까이를 눌러 주세요');return true}delete R.depot[cd.key];const base=R.sites.find(x=>x.key===cd.key);base.depot=sn[0];base.depotXY=sn[1];R.pick=false;rdSave();updSetup();return true}
  /* 다른 대상지 범위를 누르면 선택 */
  const hit=R.sites.find(x=>RDA_ENGINE.hv([e.lngLat.lat,e.lngLat.lng],x.c)<=x.r);if(hit&&hit.key!==R.cand){R.cand=hit.key;rdSave();updSetup()}return true}
Object.assign(ACT,{
  raddSite:()=>{R.pick='site';location.hash='#/setup'},
  rnew:()=>{R.sites=[];R.kind='custom';R.edit={};R.depot={};R.fix={};R.cand='';R.seq=0;R.pick='site';rdSave();RMEMO.clear();location.hash='#/setup'},
  rexample:()=>{rdLoadExample();toast('분석 예시를 불러왔습니다');location.hash='#/env'},
  rpickMode:k=>{R.pick=R.pick===k?false:k;updSetup()},
  rsiteSel:k=>{R.cand=k;R.pick=false;rdSave();updSetup()},
  rsiteDel:k=>{const s=R.sites.find(x=>x.key===k);if(!s)return;R.sites=R.sites.filter(x=>x.key!==k);delete R.fix[k];delete R.depot[k];s.points.forEach(p=>delete R.edit[p.id]);if(R.cand===k)R.cand=R.sites[0]?R.sites[0].key:'';if(!R.sites.length)R.kind='custom';rdSave();toast(`${s.name}을 삭제했습니다`);updSetup()},
  rptDel:id=>{const s=R.sites.find(x=>x.key===id.split('-')[0]);if(!s)return;s.points=s.points.filter(p=>p.id!==id);delete R.edit[id];rdSave();updSetup()},
  rautoPts:()=>{const s=R.sites.find(x=>x.key===R.cand);if(!s)return;if(!s.depot){s.depot=rdAutoDepot(s)}rdAutoPts(s,8);rdSave();updSetup();toast('가상 지점을 놓았습니다. 위치·현재 순찰 여부는 바꿀 수 있습니다')},
  rgoRun:()=>{if(!rdHasRun()){toast('순찰이 필요한 위치를 하나 이상 정하세요');return}const c=R.sites.find(x=>x.key===R.cand&&x.points.some(p=>p.need))||R.sites.find(x=>x.points.some(p=>p.need));R.cand=c.key;R.pick=false;rdSave();location.hash='#/env'}
});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.rsel==='cand'){ACT.rcand(t.value);return}if(t.dataset.rsel==='gu'){R.gu=t.value;R.pick=R.pick==='site'?'site':false;S._rdSetFit=null;const g=GU.find(x=>x[0]===R.gu);rdSave();if(g&&LM&&!R.sites.some(x=>x.gu===R.gu&&x.key===R.cand)){S._rdSetFit='gu';LM.flyTo({center:[g[2],g[1]],zoom:13.6,pitch:0,bearing:0,duration:800})}updSetup()}
  if(t.dataset.rsite==='name'){const s=R.sites.find(x=>x.key===R.cand);if(s){s.name=t.value.trim()||s.name;rdSave();updSetup()}}
  if(t.dataset.rsite==='r'){const s=R.sites.find(x=>x.key===R.cand);if(s){s.r=+t.value;rdSave();RMEMO.clear();updSetup()}}});
document.addEventListener('input',e=>{const t=e.target;if(t.dataset.rsite==='r'){const v=$('#rdRv');v&&(v.textContent=t.value+'m')}});
