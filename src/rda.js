/* ============ 로봇 도입·배치 분석: 상태 · 계산 · 화면 1(도입 대상지 분석) · 화면 2(운행환경 분석) · 화면 3(도입 효과 비교) ============ */
const RD_TYPES_NOTE='업무 지점·기존 대응·출발 지점은 시연용 가상 데이터입니다. 위치는 OpenStreetMap 보행망 노드입니다.';
const R={cand:'A',speed:3,budget:60,work:3,fix:{},edit:{},depot:{},pick:false,tab:'pts',ptSel:null,lay:{pts:true,route:true,seg:true}};
try{const x=JSON.parse(localStorage.getItem('re-rda')||'null');if(x&&x.v===1){['speed','budget','work'].forEach(k=>{if(typeof x[k]==='number')R[k]=x[k]});R.fix=x.fix||{};R.edit=x.edit||{};R.depot=x.depot||{}}}catch(e){}
function rdSave(){try{localStorage.setItem('re-rda',JSON.stringify({v:1,speed:R.speed,budget:R.budget,work:R.work,fix:R.fix,edit:R.edit,depot:R.depot}))}catch(e){}}
const RD_PAGES=['deploy','env','effect'];
const rdPage=()=>RD_PAGES.includes(route().p[0]);
const rdReady=()=>DS&&DS.key==='seoul:all';
const RD_PARAM={speed:['이동속도','km/h',0.5,8,0.5,1],budget:['운행시간','분',10,240,10,0],work:['지점당 작업시간','분',0,15,1,0]};
const RCLS={visit:['추가 방문(가정)','rv'],covered:['기존 대응','cov'],unk:['미확인 구간 경유','unk'],blocked:['제약 구간으로 단절','bad'],nonet:['보행망 미연결','bad'],time:['운행시간 초과','dim'],reach:['조건 충족 경로 있음','dim'],skip:['순찰 불필요','skip']};
function rdCand(k){const c=RDA_SCEN.cands.find(x=>x.key===k);if(!c)return null;
  return {...c,depot:R.depot[k]||c.depot,points:c.points.map(p=>({...p,...(R.edit[p.id]||{})}))}}
const rdFix=k=>new Set(R.fix[k]||[]);
const RMEMO=new Map();
function rdRun(k,mode){/* mode: keep(기존 유지) | robot(로봇 1대, 현재 조건) | fix(보완 가정 + 로봇 1대) */
  const cd=rdCand(k);if(!cd||!rdReady())return null;
  const fix=mode==='fix'?rdFix(k):new Set();
  const key=[k,mode,SEGS.length,JSON.stringify(S.spaceTypes),JSON.stringify(crit()),JSON.stringify(S.survey),R.speed,R.budget,R.work,JSON.stringify(R.edit),cd.depot,[...fix].join(',')].join('|');
  if(RMEMO.has(key))return RMEMO.get(key);
  const c=crit(),res=RDA_ENGINE.analyze(cd,{all:SEGS,stOf:s=>judge(s,c,[]).st,fix,speed:R.speed*1000/60,budget:R.budget,work:R.work,robots:mode==='keep'?0:1});
  res.cand=cd;res.mode=mode;res.dir=RDA_ENGINE.direction(res.cnt);
  RMEMO.set(key,res);if(RMEMO.size>40)RMEMO.delete(RMEMO.keys().next().value);return res}
/* 화면별 기준: 화면 1은 현재 조건, 화면 2는 보완 가정이 있으면 반영 */
const rdCur=k=>rdRun(k,(R.fix[k]||[]).length?'fix':'robot');
const fmtMin=m=>m<1?'1분 미만':Math.round(m)+'분';
const fmtM=m=>m>=1000?(m/1000).toFixed(2).replace(/0$/,'')+'km':Math.round(m)+'m';
function rdCondLine(){return `${condText()} · 이동 ${R.speed.toFixed(1)}km/h · 운행 ${R.budget}분 · 지점당 작업 ${R.work}분`}
/* ---------- 공통 왼쪽 패널 ---------- */
function rdNum(k){const [lab,u,a,b,st,dec]=RD_PARAM[k];return `<div class="nrow"><label for="rp-${k}">${lab}</label><div class="stp"><button data-act="rnudge" data-arg="${k}:-1" aria-label="${lab} 낮추기">−</button><input id="rp-${k}" type="number" data-rda="${k}" min="${a}" max="${b}" step="${st}" value="${R[k].toFixed(dec)}"><span class="u">${u}</span><button data-act="rnudge" data-arg="${k}:1" aria-label="${lab} 높이기">+</button></div></div>`}
function rdLeft(pg){
  const cands=RDA_SCEN.cands.map(c=>{const cd=rdCand(c.key),n=cd.points.filter(p=>p.need).length,cv=cd.points.filter(p=>p.need&&p.covered).length;
    return `<button class="rd-cl ${R.cand===c.key?'on':''}" data-act="rcand" data-arg="${c.key}"><span><b>${c.name}</b><small>${c.where}</small></span><em>필요 ${n} · 기존 ${cv}</em></button>`}).join('');
  return `<aside class="panel" id="left">
   <div class="cp-h">분석 조건</div>
   <div class="cp-g"><div class="rd-kv"><span>분석 대상</span><b>강남구</b></div><div class="rd-kv"><span>로봇 활용 유형</span><b>순찰</b></div></div>
   <div class="cp-g"><div class="cp-l"><span>로봇 운행조건 <small class="rd-same">후보지 공통 가정</small></span><button class="lnk" data-act="rresetCrit">기본값</button></div>${numRow('w')}${numRow('s')}${numRow('d')}
     <div class="cp-n">장애물은 ‘없음’일 때만 통과. 기본값은 순찰 시연용 가정이며 제조사 제원·법정 기준이 아닙니다.</div></div>
   <div class="cp-g"><div class="cp-l"><span>운행·작업시간 가정</span><button class="lnk" data-act="rresetTime">기본값</button></div>${rdNum('speed')}${rdNum('budget')}${rdNum('work')}</div>
   ${pg==='env'?rdDepotBox():''}
   <div class="cp-g" style="border-bottom:0"><div class="cp-l"><span>업무 데이터</span><button class="lnk" data-act="rpts">지점 편집</button></div><div class="cp-n">${RD_TYPES_NOTE}</div></div>
  </aside>`}
function rdDepotBox(){const cd=rdCand(R.cand),chg=!!R.depot[R.cand];
  return `<div class="cp-g"><div class="cp-l"><span>출발·복귀 지점</span>${chg?'<button class="lnk" data-act="rdepotReset">초기값</button>':''}</div>
   <button class="btn sm cp-wide ${R.pick?'solid':''}" data-act="rpick">${R.pick?'지도에서 보행망 지점을 누르세요':'지도에서 지정'}</button>
   <div class="cp-n">${chg?'직접 지정한 지점':'시연 초기값(공원 가장자리 가정)'} · 노드 ${esc(cd.depot.replace(/^n/,''))}</div></div>`}
/* ---------- 비교 차트 ---------- */
function rdBars(rows){const mx=Math.max(1,...rows.map(r=>r.need));
  return `<div class="rd-bars">${rows.map(r=>{const w=x=>x/mx*100;return `<div class="rd-br ${R.cand===r.key?'on':''}" data-act="rcand" data-arg="${r.key}"><span class="rd-bk">${r.key}</span><div class="rd-bt">
     <i class="cov" style="width:${w(r.cov)}%" title="기존 대응 ${r.cov}"></i><i class="rv" style="width:${w(r.visit)}%" title="추가 방문(가정) ${r.visit}"></i><i class="gap" style="width:${w(r.left)}%" title="남는 공백 ${r.left}"></i></div>
     <b class="num"><em>${r.visit}</em><span>/ ${r.gap}</span></b></div>`}).join('')}
   <div class="rd-lg"><span><i class="cov"></i>기존 대응</span><span><i class="rv"></i>추가 방문(가정)</span><span><i class="gap"></i>남는 공백</span><span class="r">추가 / 공백</span></div></div>`}
/* ---------- 화면 1. 도입 대상지 분석 ---------- */
function rdCtx(t){return `<div class="rd-ctx"><b>${t}</b><div class="rd-cs">${RDA_SCEN.cands.map(c=>`<button class="${R.cand===c.key?'on':''}" data-act="rcand" data-arg="${c.key}">${c.name}</button>`).join('')}</div><span>가상 시나리오</span></div>`}
function rdMapShell(title){return `<div id="mapbar"><div id="mapctl"></div>${rdCtx(title)}</div><div id="attr"></div><div id="rdLegend" class="panel">${rdLegend()}</div>`}
function rdLegend(){return `<div class="rl-g"><span><i class="rlp rv"></i>추가 방문(가정)</span><span><i class="rlp cov"></i>기존 대응</span><span><i class="rlp unk"></i>미확인 경유</span><span><i class="rlp bad"></i>제약·단절</span><span><i class="rlp dim"></i>시간 초과</span><span><i class="rlp dep"></i>출발·복귀</span><span><i class="ll rt"></i>검토 경로</span></div>
  <div class="rl-g sub"><span>구간</span><span><i class="gl"></i>입력조건 충족</span><span><i class="gl bad"></i>제약</span><span><i class="gl unk"></i>미확인</span></div>`}
function pgDeploy(){
  return `${rdMapShell('강남구 공원 순찰로봇 도입 검토')}${rdLeft('deploy')}
  <aside class="panel" id="right"><div class="rd-rh"><b>도입 후보지 비교</b><small>현재 조건 · 로봇 1대 가정</small></div><div class="list rd-scroll" id="rdR"></div>
   <div class="rfoot2"><button class="btn" data-go="#/effect">도입 효과 비교</button><button class="btn solid" data-act="rreport">도입 검토서</button></div></aside>`}
function rdLoading(){return `<div class="ph" style="margin:20px 18px;padding:34px 20px;flex-direction:column;gap:8px"><span class="spin"></span><b style="color:var(--text)">강남구 보행망을 불러오는 중입니다</b><span>서울 25개 구 데이터를 받은 뒤 바로 계산합니다.</span>${S.staticFailed?'<button class="btn sm" data-act="retry">다시 시도</button>':''}</div>`}
function updDeploy(){const el=$('#rdR');if(!el)return;
  if(!rdReady()){el.innerHTML=rdLoading();return}
  const rows=RDA_SCEN.cands.map(c=>{const a=rdRun(c.key,'robot');return {key:c.key,a,need:a.cnt.need,cov:a.cnt.covered,gap:a.cnt.gap,visit:a.cnt.visit,left:a.cnt.left}});
  const T=k=>rows.reduce((s,r)=>s+r[k],0);
  const kp=(l,v,c,t)=>`<div class="rd-kp ${c||''}" title="${t||''}"><small>${l}</small><b class="num">${fmtN(v)}</b></div>`;
  const sel=rows.find(r=>r.key===R.cand)||rows[0],a=sel.a,cd=a.cand;
  el.innerHTML=`<div class="rd-kps">${kp('순찰 필요',T('need'))}${kp('기존 대응',T('cov'),'cov')}${kp('기존 대응 공백',T('gap'),'gap','기존 순찰에 포함되지 않은 필요 지점(가상 데이터 기준, 실제 행정 공백으로 단정하지 않음)')}${kp('추가 방문(가정)',T('visit'),'rv')}</div>
   <div class="rd-lh"><span>후보지</span><span class="rd-lg"><span><i class="cov"></i>기존 대응</span><span><i class="rv"></i>추가 방문(가정)</span><span><i class="gap"></i>남는 공백</span></span></div>
   ${rows.map(r=>rdCard(r,r.key===R.cand,Math.max(...rows.map(x=>x.need)))).join('')}`;
  rdMapUpdate()}
function rdCard(r,sel,mx){const a=r.a,d=a.dir,cd=a.cand,w=x=>x/Math.max(1,mx)*100;
  const m=(l,v,c)=>`<div><small>${l}</small><b class="num ${c||''}">${v}</b></div>`;/* 지표 */
  let h=`<div class="rd-card ${sel?'sel':''}" data-act="rcand" data-arg="${r.key}">
   <div class="sc-h"><div class="sc-t"><b>${esc(cd.name)}</b><small>${esc(cd.where)} · 반경 ${cd.r}m</small></div><span class="rd-dir ${d.k}"><i></i>${d.t}</span></div>
   <div class="rd-cbar"><div class="rd-bt"><i class="cov" style="width:${w(r.cov)}%"></i><i class="rv" style="width:${w(r.visit)}%"></i><i class="gap" style="width:${w(r.left)}%"></i></div><b class="num"><em>+${r.visit}</em><span>/ 공백 ${r.gap}</span></b></div>`;
  if(sel)h+=`<div class="rd-m5">${m('순찰 필요',r.need)}${m('기존 대응',r.cov)}${m('공백',r.gap)}${m('추가(가정)',r.visit,'rbc')}${m('남는 공백',r.left)}</div>`;
  if(sel){const blk=a.blocks.length,oth=a.cnt.unk+a.cnt.blocked+a.cnt.nonet;
    h+=`<p class="rd-why">${d.why}.</p>
    <div class="rd-m3"><div><small>검토용 경로 연장</small><b class="num">${a.order.length?fmtM(a.len):'—'}</b></div><div><small>이동 + 작업 / 운행시간</small><b class="num">${a.order.length?fmtMin(a.time):'—'}<span> / ${R.budget}분</span></b></div><div><small>현장 확인 필요 구간</small><b class="num ${blk?'unkc':''}">${blk}</b></div></div>
    ${oth?`<div class="rd-note">미확인 구간 경유 ${a.cnt.unk} · 제약 단절 ${a.cnt.blocked}${a.cnt.nonet?` · 보행망 미연결 ${a.cnt.nonet}`:''}${a.cnt.time?` · 시간 초과 ${a.cnt.time}`:''} — 미확인 구간은 방문 범위에 넣지 않았습니다.</div>`:''}
    <div class="rd-acts"><button class="btn sm" data-act="rpts">업무 지점</button><button class="btn sm solid" data-go="#/env">운행환경 분석 →</button></div>`}
  return h+'</div>'}
/* ---------- 화면 2. 운행환경 분석 ---------- */
function pgEnv(){
  return `${rdMapShell('운행환경')}${rdLeft('env')}<div id="callout"></div>
  <aside class="panel" id="right"><div class="vt" role="tablist">${[['pts','업무 지점'],['seg','구간'],['blk','보완 검토']].map(([k,n])=>`<a class="${R.tab===k?'on':''}" data-act="rtab" data-arg="${k}" role="tab">${n}</a>`).join('')}</div>
   <div class="rsum" id="rdSum"></div><div class="rtools" id="rdTools"></div><div class="list" id="rdList"></div>
   <div class="rfoot2"><button class="btn" data-go="#/survey">현장 확인 목록</button><button class="btn solid" data-go="#/effect">도입 효과 비교</button></div></aside>`}
function rdSegsSorted(a){const c=crit(),fx=rdFix(R.cand),ord={bad:0,unk:1,ok:2};
  return a.segs.map(s=>{const r=judge(s,c,[]);return {r,fix:fx.has(s.id)}}).sort((x,y)=>ord[x.r.st]-ord[y.r.st]||x.r.id.localeCompare(y.r.id))}
function updEnv(){if(!$('#rdSum'))return;
  if(!rdReady()){$('#rdSum').innerHTML='';$('#rdList').innerHTML=rdLoading();return}
  const a=rdCur(R.cand),b=rdRun(R.cand,'robot'),cn=a.cnt,nf=(R.fix[R.cand]||[]).length;
  const tm=Math.min(100,a.time/Math.max(1,R.budget)*100),mv=a.move/(R.speed*1000/60);
  $('#rdSum').innerHTML=`<div class="rd-flow"><div><small>기존 대응 공백</small><b class="num">${cn.gap}</b></div><div><small>추가 방문(가정)</small><b class="num rbc">${cn.visit}</b></div><div><small>남는 공백</small><b class="num">${cn.left}</b></div></div>
   ${nf?`<div class="rd-fixon"><span>보완 가정 ${nf}구간 적용 중</span><span>현재 조건 ${b.cnt.visit} → <b>${cn.visit}</b></span><button class="lnk" data-act="rfixClear">해제</button></div>`:''}
   <div class="rd-time"><div class="rd-tb"><i class="mv" style="width:${Math.min(100,mv/Math.max(1,R.budget)*100)}%"></i><i class="wk" style="width:${Math.min(100-Math.min(100,mv/Math.max(1,R.budget)*100),a.workT/Math.max(1,R.budget)*100)}%"></i></div>
   <div class="rd-tl"><span>경로 ${a.order.length?fmtM(a.len):'—'}</span><span>이동 ${fmtMin(mv)} + 작업 ${fmtMin(a.workT)} / ${R.budget}분</span></div></div>`;
  const tools=$('#rdTools'),list=$('#rdList');
  if(R.tab==='pts'){tools.innerHTML='';const ord={visit:0,time:1,unk:2,blocked:3,nonet:4,covered:5,skip:6,reach:1};
    const pts=a.cand.points.slice().sort((x,y)=>(ord[a.cls[x.id]]-ord[a.cls[y.id]])||(a.order.indexOf(x.id)-a.order.indexOf(y.id))||x.id.localeCompare(y.id));
    list.innerHTML=pts.map(p=>{const k=a.cls[p.id],[lab,cc]=RCLS[k],o=a.order.indexOf(p.id);
      return `<div class="rd-pt ${R.ptSel===p.id?'sel':''}" data-act="rptSel" data-arg="${p.id}"><i class="rlp ${cc}">${o>=0?o+1:''}</i><span class="id">${p.id}</span><span class="rd-pty">${esc(p.type)}</span><span class="rd-ptc ${cc}">${lab}</span></div>`}).join('')}
  else if(R.tab==='seg'){const arr=rdSegsSorted(a),cnt={ok:0,bad:0,unk:0};arr.forEach(x=>cnt[x.r.st]++);
    tools.innerHTML=`<div class="chips">${[['all','전체 '+arr.length],['bad','제약 '+cnt.bad],['unk','미확인 '+cnt.unk],['ok','충족 '+cnt.ok]].map(([k,n])=>`<button class="chip ${(R.sf||'all')===k?'on':''}" data-act="rsf" data-arg="${k}">${n}</button>`).join('')}</div>`;
    const f=R.sf||'all';list.innerHTML=arr.filter(x=>f==='all'||x.r.st===f).map(x=>rdItem(x.r,x.fix)).join('')||emptyBox('해당 구간이 없습니다','필터를 바꿔 보세요.')}
  else{tools.innerHTML=`<div class="rd-bt2"><button class="btn sm" data-act="rfixTop">연결 효과 큰 3곳 적용</button><button class="btn sm ghost" data-act="rfixClear">초기화</button></div>`;
    const base=rdRun(R.cand,'robot'),fx=rdFix(R.cand),seen=new Set(),rows=[];
    base.blocks.forEach(b=>{seen.add(b.id);rows.push(b)});[...fx].forEach(id=>{if(!seen.has(id)){const s=a.segs.find(x=>x.id===id);if(s)rows.push({id,seg:s,st:judge(s,crit(),[]).st,pts:[]})}});
    list.innerHTML=rows.length?`<div class="rd-bh">닿지 못한 공백 지점까지 가는 경로에서 보완이 필요한 구간입니다. 보완 가정은 계획값이며 정비 가능 여부는 확인되지 않았습니다.</div>`+rows.map(b=>{const on=fx.has(b.id),r=judge(b.seg,crit(),[]);
      return `<div class="rd-blk ${on?'on':''} ${S.sel===b.id?'sel':''}"><button class="cb ${on?'on':''}" data-act="rfix" data-arg="${b.id}" role="checkbox" aria-checked="${on}" aria-label="${b.id} 보완 가정"></button><div data-act="rseg" data-arg="${b.id}"><b>${b.id}</b>${tag(b.st)}<small>${esc(reason(r))} · ${fmtN(b.seg.len)}m</small></div><em title="이 구간을 지나야 닿는 공백 지점 수">지점 ${b.pts.length}</em></div>`}).join(''):emptyBox('보완이 필요한 구간이 없습니다','현재 조건에서 닿지 못하는 공백 지점이 없습니다.')}
  rdMapUpdate()}
function rdItem(r,fx){const s=r.seg,sel=S.sel===s.id;
  let h=`<div class="item ${sel?'sel':''}" data-id="${s.id}"><div class="r" data-act="rseg" data-arg="${s.id}">${gl(r.st)}<span class="id">${s.id}</span><span class="rs ${r.st==='ok'?'':r.st}" title="${esc(reason(r))}">${fx?'<span class="rd-pl">보완 가정</span>':''}${esc(reason(r))}</span><span class="ln">${fmtN(s.len)}m</span></div>`;
  if(sel){const v=r.v,fxx=(k,lab,val,unit)=>{const f=r.fails.find(x=>x.k===k),un=r.unks.includes(k);return `<div class="fact"><small><span>${lab}</span>${pv(r.v.src[k])}</small><b class="${f?'bad':un?'unk':'ok'}">${k==='o'?(val==null?'미확인':val):val==null?'미확인':(+val).toFixed(1)+`<span class="u">${unit}</span>`}</b></div>`};
    h+=`<div class="more"><div class="facts">${fxx('w','폭',v.w,'m')}${fxx('s','경사',v.s,'%')}${fxx('d','단차',v.d,'cm')}${fxx('o','장애물',v.o,'')}</div>
    <div class="acts"><button class="btn sm" data-go="#/segment/${s.id}">구간 상세</button><button class="btn sm" data-act="survey" data-arg="${s.id}">현장조사 값</button>${r.st!=='ok'?`<button class="btn sm ${fx?'solid':''}" data-act="rfix" data-arg="${s.id}">${fx?'보완 가정 해제':'보완 가정'}</button>`:''}</div></div>`}
  return h+'</div>'}
/* ---------- 화면 3. 도입 효과 비교 ---------- */
function rdAlt(a,title,sub,kind){const c=a.cnt,mv=a.move/(R.speed*1000/60),blk=kind==='keep'?null:a.blocks.length;
  const row=(l,v,cl)=>`<div class="rd-ar"><span>${l}</span><b class="num ${cl||''}">${v}</b></div>`;
  return `<div class="rd-alt a-${kind}"><div class="rd-ah"><small>${sub}</small><b>${title}</b></div>
   ${row('기존 대응 지점',c.covered)}${row('로봇 추가 방문 지점(가정)',kind==='keep'?'—':c.visit,'rbc')}${row('도입 가정 후 남는 공백',kind==='keep'?c.gap:c.left,'gapc')}
   ${row('검토용 순찰 경로',kind==='keep'||!a.order.length?'—':fmtM(a.len))}${row('예상 이동 + 작업시간',kind==='keep'||!a.order.length?'—':`${fmtMin(mv)} + ${fmtMin(a.workT)}`)}
   ${row('현장 확인 필요',kind==='keep'?'—':`지점 ${c.unk+c.blocked+c.nonet} · 구간 ${blk}`)}</div>`}
function pgEffect(){
  if(!rdReady())return shell([],'도입 효과 비교','','',rdLoading());
  const k=R.cand,cd=rdCand(k),A0=rdRun(k,'keep'),A1=rdRun(k,'robot'),A2=rdRun(k,'fix'),nf=(R.fix[k]||[]).length;
  const tabs=`<div class="seg2 rd-cs">${RDA_SCEN.cands.map(c=>`<button class="${k===c.key?'on':''}" data-act="rcand" data-arg="${c.key}">${c.name}</button>`).join('')}</div>`;
  const mx=Math.max(1,A0.cnt.need);const bar=(lab,cov,vis,left)=>`<div class="rd-eb"><span>${lab}</span><div class="rd-bt"><i class="cov" style="width:${cov/mx*100}%"></i><i class="rv" style="width:${vis/mx*100}%"></i><i class="gap" style="width:${left/mx*100}%"></i></div><b class="num"><em>${vis}</em><span>/ ${A0.cnt.gap}</span></b></div>`;
  const fx=rdFix(k),rows=[];const seen=new Set();A1.blocks.forEach(b=>{seen.add(b.id);rows.push(b)});[...fx].forEach(id=>{if(!seen.has(id)){const s=A1.segs.find(x=>x.id===id);if(s)rows.push({id,seg:s,st:judge(s,crit(),[]).st,pts:[]})}});
  const body=`<div class="rd-eff">
   <div class="rd-alts">${rdAlt(A0,'기존 순찰 대응 유지','대안 1','keep')}${rdAlt(A1,'로봇 1대 추가 투입','대안 2 · 현재 조건','robot')}${nf?rdAlt(A2,'운행 제약 '+nf+'곳 해소 후 로봇 1대','대안 3 · 보완 가정','fix'):`<div class="rd-alt a-fix empty"><div class="rd-ah"><small>대안 3 · 보완 가정</small><b>운행 제약 해소 후 로봇 1대</b></div><p>오른쪽 목록에서 보완할 구간을 고르면 같은 기준으로 계산합니다.</p><button class="btn sm solid" data-act="rfixTop">연결 효과 큰 3곳 적용</button></div>`}</div>
   <div class="rd-ecol">
    <div class="blk rd-chart"><div class="rd-sh">업무 지점 방문 범위</div>${bar('대안 1',A0.cnt.covered,0,A0.cnt.gap)}${bar('대안 2',A1.cnt.covered,A1.cnt.visit,A1.cnt.left)}${nf?bar('대안 3',A2.cnt.covered,A2.cnt.visit,A2.cnt.left):''}
     <div class="rd-lg"><span><i class="cov"></i>기존 대응</span><span><i class="rv"></i>추가 방문(가정)</span><span><i class="gap"></i>남는 공백</span><span class="r">추가 / 공백</span></div></div>
    <div class="blk rd-maps"><div class="rd-mp"><div class="rd-sh">대안 2 · 현재 조건</div><div id="rdMiniA" class="rd-mini"></div></div><div class="rd-mp"><div class="rd-sh">대안 3 · 보완 가정</div>${nf?'<div id="rdMiniB" class="rd-mini"></div>':'<div class="rd-mini rd-mph">보완할 구간을 고르면<br>같은 기준으로 다시 계산한 경로가 나옵니다</div>'}</div></div>
   </div>
   <div class="blk rd-fixl"><div class="rd-sh">보완 가정 구간 <small>${rows.length}곳</small></div><div class="rd-bh">대안 2에서 닿지 못한 공백 지점까지의 경로 위 제약·미확인 구간입니다. 보완 가정은 계획값이며 정비 가능성·공사비는 반영하지 않았습니다.</div>
    <div class="rd-fl">${rows.map(b=>{const on=fx.has(b.id),r=judge(b.seg,crit(),[]);return `<div class="rd-blk ${on?'on':''}"><button class="cb ${on?'on':''}" data-act="rfix" data-arg="${b.id}" role="checkbox" aria-checked="${on}" aria-label="${b.id} 보완 가정"></button><div data-go="#/segment/${b.id}"><b>${b.id}</b>${tag(b.st)}<small>${esc(reason(r))} · ${fmtN(b.seg.len)}m</small></div><em>지점 ${b.pts.length}</em></div>`}).join('')||'<div class="sub" style="padding:10px 4px">보완이 필요한 구간이 없습니다.</div>'}</div>
    <div class="rd-bt2"><button class="btn sm" data-act="rfixTop">연결 효과 큰 3곳 적용</button><button class="btn sm ghost" data-act="rfixClear">초기화</button></div></div>
  </div>`;
  return shell([],'도입 효과 비교',`${esc(cd.name)} · ${esc(cd.where)} · ${esc(rdCondLine())} · 정비 가능성·공사비·로봇 성능이 검증되지 않은 도입 가정에 따른 분석 결과입니다`,`${tabs}<button class="btn" data-go="#/env">운행환경 분석</button><button class="btn solid" data-act="rreport">도입 검토서</button>`,body)}
/* ---------- 지도 ---------- */
let RMINI=[];
function rdCircle(c,r,n=72){const pts=[];for(let i=0;i<=n;i++){const t=i/n*2*Math.PI;pts.push([c[1]+r*Math.sin(t)/(111320*Math.cos(c[0]*Math.PI/180)),c[0]+r*Math.cos(t)/110540])}return pts}
const EMPTY={type:'FeatureCollection',features:[]};
/* 업무 지점·출발 지점·후보지 이름은 지도 레이어(WebGL)로 그린다: HTML 마커처럼 지도 이동에 뒤처지지 않음 */
function rdLayers(map){if(map.getSource('rd-route'))return;const v=n=>getComputedStyle(document.body).getPropertyValue(n).trim();
  const rv=v('--rb')||'#5AC8FA',bad=v('--bad'),unk=v('--unk'),dim=v('--dim'),cov=v('--cov')||'#7d8a9c',bg=S.theme==='light'?'#ffffff':'#0b1119',fg=S.theme==='light'?'#0E1726':'#EAF0F7';
  const glyph=!!(map.getStyle()&&map.getStyle().glyphs);
  ['rd-route','rd-pts','rd-dep','rd-lbl','rd-ptn','rd-dept'].forEach(k=>map.addSource(k,{type:'geojson',data:EMPTY}));/* 글자 레이어는 별도 소스: 글꼴을 못 받아도 원·선은 그려짐 */
  map.addLayer({id:'rd-route-case',type:'line',source:'rd-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':bg,'line-width':['interpolate',['linear'],['zoom'],13,4,18,11],'line-opacity':.9}});
  map.addLayer({id:'rd-route',type:'line',source:'rd-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':rv,'line-width':['interpolate',['linear'],['zoom'],13,2,18,5]}});
  const Z=(a,b)=>['interpolate',['linear'],['zoom'],13,a,18,b],col=['match',['get','c'],'visit',rv,'covered',cov,'unk',unk,'blocked',bad,'nonet',bad,dim];
  map.addLayer({id:'rd-pt-sel',type:'circle',source:'rd-pts',filter:['==',['get','sel'],1],paint:{'circle-radius':Z(10,15),'circle-color':'rgba(0,0,0,0)','circle-stroke-color':rv,'circle-stroke-width':2}});
  map.addLayer({id:'rd-pt',type:'circle',source:'rd-pts',paint:{
    'circle-radius':['interpolate',['linear'],['zoom'],13,['match',['get','c'],'visit',6.5,'covered',4.5,'skip',2,5],18,['match',['get','c'],'visit',11,'covered',7,'skip',3.5,8]],
    'circle-color':['match',['get','c'],'visit',rv,'covered',cov,bg],
    'circle-stroke-color':['match',['get','c'],'visit',bg,'covered',bg,col],
    'circle-stroke-width':['match',['get','c'],'visit',1.5,'covered',1,2],
    'circle-opacity':['case',['==',['get','far'],1],.35,1],'circle-stroke-opacity':['case',['==',['get','far'],1],.35,1]}});
  map.addLayer({id:'rd-dep',type:'circle',source:'rd-dep',paint:{'circle-radius':Z(5,8),'circle-color':fg,'circle-stroke-color':bg,'circle-stroke-width':2.5}});
  if(glyph){map.addLayer({id:'rd-pt-n',type:'symbol',source:'rd-ptn',filter:['==',['get','c'],'visit'],layout:{'text-field':['to-string',['get','o']],'text-font':['Noto Sans Bold'],'text-size':Z(9,12),'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':bg}});
    map.addLayer({id:'rd-dep-t',type:'symbol',source:'rd-dept',layout:{'text-field':'출발·복귀','text-font':['Noto Sans Bold'],'text-size':12,'text-offset':[0,1.25],'text-anchor':'top','text-allow-overlap':true},paint:{'text-color':fg,'text-halo-color':bg,'text-halo-width':1.6}});
    map.addLayer({id:'rd-lbl',type:'symbol',source:'rd-lbl',layout:{'text-field':['get','t'],'text-font':['Noto Sans Bold'],'text-size':14,'text-anchor':'bottom','text-offset':[0,-.4],'text-allow-overlap':true},paint:{'text-color':['case',['==',['get','on'],1],rv,fg],'text-halo-color':bg,'text-halo-width':2}})}
  try{lblTop(map)}catch(e){}
  map.on('mousemove','rd-pt',()=>{map.getCanvas().style.cursor='pointer'});map.on('mouseleave','rd-pt',()=>{map.getCanvas().style.cursor=''})}
function rdClear(){if(!LM||!LM.getSource||!LM.getSource('rd-route'))return;['rd-route','rd-pts','rd-dep','rd-lbl','rd-ptn','rd-dept'].forEach(k=>LM.getSource(k)&&LM.getSource(k).setData(EMPTY))}
const rdRouteFC=segs=>({type:'FeatureCollection',features:segs.map(s=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:s.geo.map(p=>[p[1],p[0]])}}))});
const rdPtsFC=(list)=>({type:'FeatureCollection',features:list.map(([p,c,o,sel,far])=>({type:'Feature',properties:{id:p.id,c,o:o+1,sel:sel?1:0,far:far?1:0},geometry:{type:'Point',coordinates:[p.lng,p.lat]}}))});
const rdPtFC=xy=>({type:'FeatureCollection',features:xy?[{type:'Feature',properties:{},geometry:{type:'Point',coordinates:[xy[1],xy[0]]}}]:[]});
function rdMapUpdate(){
  const pg=route().p[0];if(!['deploy','env'].includes(pg)||!rdReady())return;
  $('#map').style.display='none';const lm=$('#lmap');if(lm.style.display!=='block'){lm.style.display='block';initLeaflet();LM&&LM.resize();applyBase()}ctlRender();$('#attr').style.display='block';
  if(!LM||!LREADY||!LM.getSource('segs'))return;rdLayers(LM);
  const c=crit(),cur=pg==='env'?[R.cand]:RDA_SCEN.cands.map(x=>x.key),items=[],seen=new Set();
  cur.forEach(k=>{const a=pg==='env'?rdCur(k):rdRun(k,'robot'),fx=pg==='env'?rdFix(k):new Set(),on=k===R.cand;
    a.segs.forEach(s=>{if(seen.has(s.id))return;seen.add(s.id);const st=fx.has(s.id)?'ok':judge(s,c,[]).st;items.push({seg:s,st,op:on?.9:.3,sel:pg==='env'&&s.id===S.sel,chg:fx.has(s.id)})})});
  LM.getSource('segs').setData(segFC(items));LM._segHash=null;LM.getSource('excl').setData(EMPTY);
  LM.getSource('range').setData({type:'FeatureCollection',features:RDA_SCEN.cands.filter(x=>pg!=='env'||x.key===R.cand).map(x=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:rdCircle(x.c,x.r)}}))});
  const a=pg==='env'?rdCur(R.cand):rdRun(R.cand,'robot');
  LM.getSource('rd-route').setData(rdRouteFC(a.routeSegs));
  const pts=[];cur.forEach(k=>{const aa=k===R.cand?a:rdRun(k,'robot');aa.cand.points.forEach(p=>pts.push([p,aa.cls[p.id],aa.order.indexOf(p.id),pg==='env'&&p.id===R.ptSel,k!==R.cand]))});
  pts.sort((x,y)=>(x[1]==='visit')-(y[1]==='visit'));const pfc=rdPtsFC(pts),dfc=rdPtFC(a.xy.get(a.cand.depot)||a.cand.depotXY);LM.getSource('rd-pts').setData(pfc);LM.getSource('rd-ptn').setData(pfc);
  LM.getSource('rd-dep').setData(dfc);LM.getSource('rd-dept').setData(dfc);
  LM.getSource('rd-lbl').setData({type:'FeatureCollection',features:pg==='deploy'?RDA_SCEN.cands.map(x=>({type:'Feature',properties:{t:x.name,on:x.key===R.cand?1:0},geometry:{type:'Point',coordinates:[x.c[1],x.c[0]+x.r/110540]}})):[]});
  const co=$('#callout');if(co){const s=pg==='env'&&BYID_ALL(S.sel);if(s&&a.segs.some(x=>x.id===s.id)){const rr=judge(s,c,[]);const m=midOf(s);co.innerHTML=`<div class="h"><span>분석 요약 · ${s.id}</span><span class="tag ${rr.st}">${ST[rr.st]}</span></div><p>${summaryText(rr,c)}</p>`;co.style.display='block';rdCallout(m)}else co.style.display='none'}
  if(!LM._rdMv){LM._rdMv=1;LM.on('move',()=>{if(route().p[0]==='env'&&S.sel){const s=BYID_ALL(S.sel);s&&rdCallout(midOf(s))}})}
  if(S._rdFit!==pg+R.cand){S._rdFit=pg+R.cand;rdFit()}}
function BYID_ALL(id){if(!id||!rdReady())return null;if(BYID[id])return BYID[id];const s=DS.segs.find(x=>x.id===id);return s||null}
function rdCallout(m){const co=$('#callout');if(!LM||!co)return;const p=LM.project([m[1],m[0]]);co.style.left=Math.max(420,Math.min(p.x+40,1920-480-370))+'px';co.style.top=Math.max(150,Math.min(p.y+20,900))+'px';co.style.visibility='visible'}
function rdFit(){if(!LM)return;const b=new maplibregl.LngLatBounds();(route().p[0]==='env'?[rdCand(R.cand)]:RDA_SCEN.cands.map(x=>x.key===R.cand?x:null).filter(Boolean)).forEach(c=>rdCircle(c.c,c.r,24).forEach(p=>b.extend(p)));
  LM.fitBounds(b,{padding:{left:440,right:470,top:170,bottom:120},pitch:0,bearing:0,maxZoom:17.5,duration:600})}
function rdMapClick(e){if(!rdPage())return false;const pg=route().p[0];if(!rdReady())return true;
  if(pg==='env'&&R.pick){const a=rdCur(R.cand);let best=null,bd=1e9;a.xy.forEach((xy,n)=>{const p=LM.project([xy[1],xy[0]]),d=Math.hypot(p.x-e.point.x,p.y-e.point.y);if(d<bd){bd=d;best=n}});
    if(best&&bd<40){R.depot[R.cand]=best;R.pick=false;rdSave();toast('출발·복귀 지점을 바꿨습니다. 경로를 다시 계산했습니다');render()}else toast('보행망 지점 가까이를 눌러 주세요');return true}
  const box=[[e.point.x-6,e.point.y-6],[e.point.x+6,e.point.y+6]];
  const fp=LM.getLayer('rd-pt')?LM.queryRenderedFeatures(box,{layers:['rd-pt']}).filter(f=>!f.properties.far):[];
  if(fp.length){R.ptSel=fp[0].properties.id;if(pg==='deploy'){location.hash='#/env'}else{R.tab='pts';$$('#right .vt a').forEach(x=>x.classList.toggle('on',x.dataset.arg==='pts'));updEnv()}return true}
  if(pg!=='env')return true;
  const f=LM.getLayer('seg-hit')?LM.queryRenderedFeatures(e.point,{layers:['seg-hit']}):[];if(f.length){ACT.rseg(f[0].properties.id)}else if(S.sel||R.ptSel){S.sel=null;R.ptSel=null;updEnv()}return true}
/* 화면 3 미니 지도 */
function rdMiniInit(){RMINI.forEach(m=>{try{m.remove()}catch(e){}});RMINI=[];if(route().p[0]!=='effect'||!rdReady()||typeof maplibregl==='undefined')return;
  const k=R.cand,c=crit();[['rdMiniA','robot'],['rdMiniB','fix']].forEach(([id,mode])=>{const el=document.getElementById(id);if(!el)return;const a=rdRun(k,mode),fx=mode==='fix'?rdFix(k):new Set();
    let m;try{m=mkMap(el,curBase(),{pitch:0,bearing:0})}catch(e){return}RMINI.push(m);
    m.on('style.load',()=>{addSegLayers(m,segFC(a.segs.map(s=>({seg:s,st:fx.has(s.id)?'ok':judge(s,c,[]).st,chg:fx.has(s.id),op:.9}))));rdLayers(m);m.getSource('rd-route').setData(rdRouteFC(a.routeSegs));
      const pf=rdPtsFC(a.cand.points.map(p=>[p,a.cls[p.id],a.order.indexOf(p.id),false,false]).sort((x,y)=>(x[1]==='visit')-(y[1]==='visit'))),df=rdPtFC(a.xy.get(a.cand.depot));m.getSource('rd-pts').setData(pf);m.getSource('rd-ptn').setData(pf);m.getSource('rd-dep').setData(df);m.getSource('rd-dept').setData(df);
      const b=new maplibregl.LngLatBounds();rdCircle(a.cand.c,a.cand.r,24).forEach(p=>b.extend(p));m.fitBounds(b,{padding:16,duration:0})})})}
/* ---------- 업무 지점 편집 ---------- */
function rdPtsModal(){const cd=rdCand(R.cand),a=rdReady()?rdRun(R.cand,'robot'):null;
  modal(`<div class="gd-h"><h3>업무 지점 · ${esc(cd.name)}</h3><button class="gd-x" data-act="closeModal" aria-label="닫기">✕</button></div>
   <p class="sub" style="margin:4px 0 12px">${RD_TYPES_NOTE} 값을 바꾸면 모든 화면이 다시 계산됩니다.</p>
   <div class="seg2 rd-cs" style="margin-bottom:12px">${RDA_SCEN.cands.map(c=>`<button class="${R.cand===c.key?'on':''}" data-act="rptsCand" data-arg="${c.key}">${c.name}</button>`).join('')}</div>
   <div class="rd-tbl"><div class="rd-th"><span>지점</span><span>유형(가상)</span><span>순찰 필요</span><span>기존 대응</span><span>현재 결과</span></div>
   ${cd.points.map(p=>{const k=a?a.cls[p.id]:null;return `<div class="rd-tr"><span class="id">${p.id}</span><span>${esc(p.type)}</span><span><button class="sw ${p.need?'on':''}" data-act="redit" data-arg="${p.id}:need" role="switch" aria-checked="${p.need}" aria-label="${p.id} 순찰 필요"></button></span><span><button class="sw ${p.covered?'on':''}" data-act="redit" data-arg="${p.id}:covered" role="switch" aria-checked="${p.covered}" aria-label="${p.id} 기존 대응" ${p.need?'':'disabled'}></button></span><span>${k?`<span class="rd-ptc ${RCLS[k][1]}">${RCLS[k][0]}</span>`:''}</span></div>`}).join('')}</div>
   <div style="display:flex;justify-content:space-between;margin-top:14px"><button class="btn sm ghost" data-act="reditReset">가상 초기값으로</button><button class="btn sm solid" data-act="closeModal">닫기</button></div>`)}
/* ---------- 검토서 스냅샷 ---------- */
function rdSnap(){const c=crit();return {crit:c,cond:rdCondLine(),speed:R.speed,budget:R.budget,work:R.work,cand:R.cand,
  cands:RDA_SCEN.cands.map(x=>{const a1=rdRun(x.key,'robot'),a2=rdRun(x.key,'fix'),nf=(R.fix[x.key]||[]).length;
    return {key:x.key,name:x.name,where:x.where,r:x.r,depot:rdCand(x.key).depot,custom:!!R.depot[x.key],cnt:a1.cnt,dir:a1.dir,len:a1.len,time:a1.time,move:a1.move,workT:a1.workT,order:a1.order.slice(),
      pts:a1.cand.points.map(p=>({id:p.id,type:p.type,need:p.need,covered:p.covered,cls:a1.cls[p.id],cls2:a2.cls[p.id]})),
      blocks:a1.blocks.map(b=>({id:b.id,st:b.st,why:reason(judge(b.seg,c,[])),len:b.seg.len,pts:b.pts.length,fix:rdFix(x.key).has(b.id)})),
      fix:nf?{n:nf,ids:[...rdFix(x.key)],cnt:a2.cnt,len:a2.len,time:a2.time}:null,
      edited:x.points.some(p=>R.edit[p.id])}}),
  srcMix:(()=>{const m={obs:0,est:0,demo:0,field:0,none:0};const ids=new Set();RDA_SCEN.cands.forEach(x=>rdRun(x.key,'robot').segs.forEach(s=>ids.add(s.id)));
    ids.forEach(id=>{const s=BYID_ALL(id),v=judge(s,c,[]).v;['w','s','d','o'].forEach(k=>{m[v.src[k]||'none']=(m[v.src[k]||'none']||0)+1})});return {...m,segs:ids.size}})()}}
function rdReportHTML(r){const sp=r.rda,ST2=k=>RCLS[k]?RCLS[k][0]:'';
  const tbl=(h,rows)=>`<table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(rw=>`<tr>${rw.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const sel=sp.cands.find(x=>x.key===sp.cand)||sp.cands[0];
  const doc=`<div class="paper"><div style="display:flex;justify-content:space-between;color:#51627A;font-size:14px"><span>${r.id}</span><span>가상 시나리오 · 시연용 검토 자료</span></div>
   <h1 style="margin-top:22px">${esc(r.title)}</h1><div class="meta" style="margin-top:12px;flex-wrap:wrap"><span>작성일 ${r.date}</span><span>작성 ${esc(r.by)}</span><span>강남구 후보지역 ${sp.cands.length}곳</span></div>
   <div style="border:1.5px dashed #B45309;color:#7C3A00;border-radius:6px;padding:10px 14px;margin:10px 0 4px;line-height:1.6">이 문서는 서울형 빅데이터 표준분석모델 신규 분석 기능을 시연하기 위한 검토 자료입니다. 업무 지점·기존 대응·출발 지점은 가상 데이터, 보도 폭·단차·장애물은 대부분 샘플 데이터이며, 행정기관의 승인 문서나 안전성 검토서가 아닙니다. 결과의 ‘입력조건 충족’은 실제 운행 가능이나 안전성을 뜻하지 않습니다.</div>
   <h2>1. 분석 목적 및 후보지역</h2><p>강남구 공원 순찰로봇을 추가 도입한다고 가정하고, 후보지역별로 기존 순찰에서 빠진 지점 중 로봇이 추가로 방문할 수 있다고 계산되는 지점을 비교합니다. 후보지 위치는 OpenStreetMap 보행망의 실제 위치이고 업무 정보는 가상입니다.</p>
   ${tbl(['후보지','위치','분석 반경','출발·복귀 지점'],sp.cands.map(x=>[`<b>${x.name}</b>`,esc(x.where),x.r+'m',(x.custom?'직접 지정 ':'시연 초기값 ')+'노드 '+x.depot.replace(/^n/,'')]))}
   <h2>2. 적용한 로봇 조건과 시간 가정</h2><p>${esc(sp.cond)}. 경로는 입력조건 충족 구간만 이용하고 출발 지점으로 돌아올 수 있을 때만 지점을 추가하는 근사 탐색이며 최적해를 보장하지 않습니다. 미확인 구간은 방문 범위에 넣지 않았습니다.</p>
   <h2>3. 업무 수요와 기존 대응 현황 · 후보지 비교</h2>
   ${tbl(['후보지','순찰 필요','기존 대응','기존 대응 공백','추가 방문(가정)','남는 공백','검토 방향'],sp.cands.map(x=>[x.name,x.cnt.need,x.cnt.covered,x.cnt.gap,`<b>${x.cnt.visit}</b>`,x.cnt.left,x.dir.t]))}
   <p style="color:#51627A;line-height:1.7;margin-top:-4px">기존 대응 공백은 가상 업무 데이터에서 기존 순찰에 포함되지 않은 필요 지점이며, 실제 행정 공백으로 단정하지 않습니다. 기존 대응 지점은 로봇이 지나가도 추가 방문 수에 넣지 않았습니다.</p>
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
  rcand:k=>{if(R.cand===k&&route().p[0]==='deploy'){location.hash='#/env';return}R.cand=k;R.ptSel=null;S.sel=null;R.pick=false;render()},
  rnudge:a=>{const [k,d]=a.split(':'),st=RD_PARAM[k][4];rdSet(k,R[k]+(+d)*st)},
  rresetTime:()=>{R.speed=3;R.budget=60;R.work=3;rdSave();render()},
  rresetCrit:()=>{S.w=PRESETS.patrol.w;S.s=PRESETS.patrol.s;S.d=PRESETS.patrol.d;updCond&&updCond();render()},
  rtab:k=>{R.tab=k;$$('#right .vt a').forEach(a=>a.classList.toggle('on',a.dataset.arg===k));updEnv()},
  rsf:k=>{R.sf=k;updEnv()},
  rptSel:id=>{R.ptSel=R.ptSel===id?null:id;updEnv()},
  rseg:id=>{S.sel=S.sel===id?null:id;if(R.tab!=='seg'&&R.tab!=='blk')R.tab='seg';$$('#right .vt a').forEach(a=>a.classList.toggle('on',a.dataset.arg===R.tab));updEnv();const el=$(`.item[data-id="${id}"]`);el&&el.scrollIntoView({block:'nearest'})},
  rfix:id=>{const k=R.cand,a=R.fix[k]||(R.fix[k]=[]);const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);rdSave();
    const pg=route().p[0];if(pg==='effect')render();else updEnv();toast(i>=0?id+' 보완 가정을 해제했습니다':id+' 구간을 보완 가정(계획값)으로 계산합니다')},
  rfixTop:()=>{const b=rdRun(R.cand,'robot');R.fix[R.cand]=b.blocks.slice(0,3).map(x=>x.id);rdSave();if(!R.fix[R.cand].length)toast('보완이 필요한 구간이 없습니다');route().p[0]==='effect'?render():updEnv()},
  rfixClear:()=>{R.fix[R.cand]=[];rdSave();route().p[0]==='effect'?render():updEnv()},
  rpick:()=>{R.pick=!R.pick;render();if(R.pick)toast('지도에서 보행망 위 지점을 누르면 출발·복귀 지점이 됩니다')},
  rdepotReset:()=>{delete R.depot[R.cand];rdSave();render()},
  rpts:()=>rdPtsModal(),rptsCand:k=>{R.cand=k;rdPtsModal();rdRefresh()},
  redit:a=>{const [id,f]=a.split(':'),p=rdCand(id.split('-')[0]).points.find(x=>x.id===id);if(!p)return;const e=R.edit[id]||(R.edit[id]={});e[f]=!p[f];if(f==='need'&&!e.need)e.covered=false;
    const base=RDA_SCEN.cands.find(c=>c.key===id.split('-')[0]).points.find(x=>x.id===id);Object.keys(e).forEach(k=>{if(e[k]===base[k])delete e[k]});if(!Object.keys(e).length)delete R.edit[id];rdSave();rdPtsModal();rdRefresh()},
  reditReset:()=>{RDA_SCEN.cands.find(c=>c.key===R.cand).points.forEach(p=>delete R.edit[p.id]);rdSave();rdPtsModal();rdRefresh()},
  rreport:()=>{if(!rdReady()){toast('데이터를 불러온 뒤 만들 수 있습니다');return}modal(`<div class="gd-h"><h3>도입 검토서 만들기</h3><button class="gd-x" data-act="closeModal" aria-label="닫기">✕</button></div><div style="height:14px"></div>
    <label class="sub" for="rTitle">제목</label><input class="field" id="rTitle" value="로봇 도입 검토서 — 강남구 공원 순찰(가상 시나리오)" style="width:100%;margin:6px 0 12px">
    <div class="sub" style="line-height:1.6">작성 시점의 후보지 비교, 업무 지점, 운행조건·시간 가정, 검토용 경로, 보완 가정과 데이터 출처를 그대로 기록합니다. 이후 조건을 바꿔도 검토서는 바뀌지 않습니다.</div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button class="btn sm ghost" data-act="closeModal">취소</button><button class="btn sm solid" data-act="rmkReport">만들기</button></div>`)},
  rmkReport:()=>{const n=15+S.reports.length,id='RDA-2026-'+String(n).padStart(3,'0');const r={id,kind:'rda',title:$('#rTitle').value||'로봇 도입 검토서',date:today,by:'담당자(가상)',rda:rdSnap()};S.reports.unshift(r);closeModal();location.hash='#/report/'+id;toast('도입 검토서를 만들었습니다')}
});
function rdSet(k,v){const [,,a,b,st,dec]=RD_PARAM[k];if(isNaN(v))return;v=Math.min(b,Math.max(a,Math.round(v/st)*st));R[k]=+v.toFixed(dec||1);rdSave();const e=$('#rp-'+k);if(e&&document.activeElement!==e)e.value=R[k].toFixed(dec);rdRefresh()}
let _rdT=null;function rdRefresh(){clearTimeout(_rdT);_rdT=setTimeout(()=>{const pg=route().p[0];if(pg==='deploy'){const c=$('.rd-cond');c&&(c.textContent=rdCondLine());updDeploy();rdLeftCounts()}else if(pg==='env'){const c=$('.rd-cond');c&&(c.textContent=rdCondLine());updEnv();rdLeftCounts()}else if(pg==='effect')render()},120)}
function rdLeftCounts(){$$('#left .rd-cl').forEach(b=>{const cd=rdCand(b.dataset.arg),n=cd.points.filter(p=>p.need).length,cv=cd.points.filter(p=>p.need&&p.covered).length;const em=b.querySelector('em');em&&(em.textContent=`필요 ${n} · 기존 ${cv}`)})}
/* ---------- 기존 상세 화면 연결 ---------- */
function rdSegCands(id){if(!rdReady())return [];return RDA_SCEN.cands.filter(c=>rdRun(c.key,'robot').segs.some(s=>s.id===id)).map(c=>{const a=rdRun(c.key,'robot'),b=a.blocks.find(x=>x.id===id);return {c,pts:b?b.pts.length:0}})}
function pgSegment(id,tab){let h=pgSegment0(id,tab);const cs=rdSegCands(id);if(!cs.length)return h;
  const fx=cs.some(x=>rdFix(x.c.key).has(id)),r=BYID[id]&&judge(BYID[id],crit(),[]);
  const chip=`<span class="rd-segin">도입 후보지 ${cs.map(x=>esc(x.c.name)+(x.pts?` · 공백 지점 ${x.pts}곳과 연결`:'')).join(' / ')}</span>${r&&r.st!=='ok'?`<button class="btn ${fx?'solid':''}" data-act="rsegfix" data-arg="${id}">${fx?'보완 가정 해제':'보완 가정'}</button>`:''}`;
  return h.replace('<div style="display:flex;gap:10px">','<div style="display:flex;gap:10px;align-items:center">'+chip)}
function pgSiteDetail(rid){let h=pgSiteDetail0(rid);if(!rdReady())return h;refreshSL();const si=siteByRid(rid);if(!si)return h;const ids=new Set(si.ids);
  const cs=RDA_SCEN.cands.filter(c=>rdRun(c.key,'robot').segs.some(s=>ids.has(s.id)));if(!cs.length)return h;
  const chip=`<span class="rd-segin">도입 후보지역 ${cs.map(c=>{const a=rdRun(c.key,'robot');return `${esc(c.name)}(추가 방문 가정 ${a.cnt.visit}/공백 ${a.cnt.gap})`}).join(' · ')}와 겹침</span><button class="btn" data-act="rcandGo" data-arg="${cs[0].key}">도입 대상지 분석</button>`;
  return h.replace('<div style="display:flex;gap:10px">','<div style="display:flex;gap:10px;align-items:center">'+chip)}
function rdSurveyBlk(){if(!rdReady())return '';const rows=[];RDA_SCEN.cands.forEach(c=>{rdRun(c.key,'robot').blocks.forEach(b=>rows.push({c,b}))});if(!rows.length)return '';
  rows.sort((x,y)=>y.b.pts.length-x.b.pts.length);
  return `<div class="blk" style="padding:16px 22px"><div class="rd-sh">도입 후보지 업무 지점 확대에 영향을 주는 구간 <small>${rows.length}구간 · 확인되면 로봇 추가 방문 범위가 달라질 수 있음</small></div>
   <table class="t"><thead><tr><th>후보지</th><th>구간</th><th>판정</th><th>확인할 내용</th><th>연장</th><th>연결 공백 지점</th><th></th></tr></thead><tbody>${rows.slice(0,12).map(({c,b})=>{const r=judge(b.seg,crit(),[]);return `<tr><td>${esc(c.name)}</td><td class="mono"><a data-go="#/segment/${b.id}" style="cursor:pointer;text-decoration:underline">${b.id}</a></td><td>${tag(b.st)}</td><td>${esc(reason(r))}</td><td class="mono">${fmtN(b.seg.len)}m</td><td>${b.pts.length}곳</td><td><button class="btn sm" data-act="survey" data-arg="${b.id}">값 입력</button></td></tr>`}).join('')}</tbody></table></div>`}
Object.assign(ACT,{rsegfix:id=>{const cs=rdSegCands(id);cs.forEach(x=>{const a=R.fix[x.c.key]||(R.fix[x.c.key]=[]);const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id)});rdSave();render()},
  rcandGo:k=>{R.cand=k;location.hash='#/deploy'}});
