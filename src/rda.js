/* ============ 로봇 도입·배치 분석: 상태 · 계산 · 화면 1(도입 대상지 분석) · 화면 2(운행환경 분석) · 화면 3(도입 효과 비교) ============ */
const RD_TYPES_NOTE='업무 지점·기존 대응·출발 지점은 시연용 가상 데이터입니다. 위치는 OpenStreetMap 보행망 노드입니다.';
const R={cand:'A',speed:3,budget:60,work:3,fix:{},edit:{},depot:{},pick:false,tab:'pts',ptSel:null,lay:{visit:true,covered:true,gap:true,route:true,seg:true}};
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
/* ---------- 공통: 왼쪽 분석 조건(원본 condPanel 구성) ---------- */
const RD_TYPES=[['patrol','순찰',true],['delivery','배송',false],['clean','청소',false],['snow','제설',false]];
const RD_DIR_CLS={go:'ok',fix:'unk',low:'lo'};
const RD_RULE='공백이 없으면 ‘추가 도입 우선순위 낮음’, 공백의 절반 이상을 추가 방문할 수 있으면 ‘우선 현장검토’, 그 외는 ‘운행환경 보완 검토’';
function rdNum(k){const [lab,u,a,b,st,dec]=RD_PARAM[k];return `<div class="nrow"><label for="rp-${k}">${lab}</label><div class="stp"><button data-act="rnudge" data-arg="${k}:-1" aria-label="${lab} 낮추기">−</button><input id="rp-${k}" type="number" data-rda="${k}" min="${a}" max="${b}" step="${st}" value="${R[k].toFixed(dec)}"><span class="u">${u}</span><button data-act="rnudge" data-arg="${k}:1" aria-label="${lab} 높이기">+</button></div></div>`}
function rdLeft(pg){
  return `<aside class="panel" id="left">
   <div class="cp-h">분석 조건</div>
   <div class="cp-g"><div class="cp-l">분석 대상 자치구</div><select class="field" aria-label="분석 대상 자치구"><option>강남구</option></select>
     <div class="cp-l" style="margin-top:6px">공공서비스 로봇 유형</div>
     <div class="rd-types">${RD_TYPES.map(([k,n,on])=>on?`<button class="chip on" aria-pressed="true">${n}</button>`:`<span class="chip rd-off" title="확장 예정 유형 — 이번 시연에서는 계산하지 않습니다">${n}</span>`).join('')}</div>
     <div class="cp-n">순찰 시나리오만 구현했습니다. 배송·청소·제설은 같은 분석 구조로 확장할 예정이며 지금은 선택할 수 없습니다.</div></div>
   <div class="cp-g"><div class="cp-l"><span>운행조건</span><button class="lnk" data-act="rresetCrit">기본값 복원</button></div>${numRow('w')}${numRow('s')}${numRow('d')}
     <div class="cp-n">장애물은 ‘없음’일 때만 통과합니다. 기본값은 순찰 시연용 가정이며 제조사 제원이나 법정 기준이 아닙니다.</div></div>
   <div class="cp-g"><div class="cp-l"><span>운행·작업시간 가정</span><button class="lnk" data-act="rresetTime">기본값 복원</button></div>${rdNum('speed')}${rdNum('budget')}${rdNum('work')}</div>
   ${pg==='env'?rdDepotBox():''}
   <div class="cp-g" style="border-bottom:0"><div class="cp-l"><span>업무 데이터</span><button class="lnk" data-act="rpts">지점 편집</button></div><div class="cp-n">${RD_TYPES_NOTE}</div></div>
  </aside>`}
function rdDepotBox(){const cd=rdCand(R.cand),chg=!!R.depot[R.cand];
  return `<div class="cp-g"><div class="cp-l"><span>출발·복귀 지점</span>${chg?'<button class="lnk" data-act="rdepotReset">초기값</button>':''}</div>
   <button class="btn sm cp-wide ${R.pick?'solid':''}" data-act="rpick">${R.pick?'지도에서 보행망 지점을 누르세요 (Esc 취소)':'지도에서 지정'}</button>
   <div class="cp-n">${chg?'직접 지정한 지점':'시연 초기값(후보지 가장자리 가정)'}</div></div>`}
/* 지도 위: 원본 지도 조작 바 + 후보지 전환 */
function rdMapShell(){return `<div id="tags"></div><div id="mapbar"><div id="mapctl"></div><div class="seg2 rd-cs" role="tablist" aria-label="후보지">${RDA_SCEN.cands.map(c=>`<button class="${R.cand===c.key?'on':''}" data-act="rcand" data-arg="${c.key}" role="tab">${c.name}</button>`).join('')}</div><span class="dsstat rd-vir">업무 지점·기존 대응은 가상 데이터</span></div><div id="mapload"></div><div id="attr"></div><div id="callout"></div>`}
/* 원본 #maplegend 레이어 토글 */
function rdLegend(){const L=[['visit','<i class="rlp rv"></i>','로봇 추가 방문(가정)'],['covered','<i class="rlp ok"></i>','기존 대응'],['gap','<i class="rlp gp"></i>','방문 못 한 공백'],['route','<i class="ll rt"></i>','검토 경로'],['seg','<i class="gl"></i>','구간 판정']];
  return `<div id="maplegend" class="panel">${L.map(([k,g,n])=>{const v=R.lay[k]!==false;return `<div class="lyr" data-act="rlay" data-arg="${k}" role="checkbox" aria-checked="${v}"><span class="cb ${v?'on':''}"></span>${g}<span>${n}</span></div>`}).join('')}</div>`}
/* 원본 후보지 범위 막대(rb): 기존 대응(c) + 로봇 추가 방문(m, 가정) / 눈금 = 순찰 필요 지점 수 */
function rdBar(c,scale){const w=x=>x/Math.max(1,scale)*100;return `<div class="rb rd-rb"><i class="c" style="width:${w(c.covered)}%"></i>${c.visit?`<i class="m" style="left:${w(c.covered)}%;width:${w(c.visit)}%"></i>`:''}<u style="left:${w(c.need)}%" title="순찰 필요 지점 ${c.need}곳"></u></div>`}
function rdLeg(){return `<div class="rs-leg"><span><i class="rbk c"></i>기존 대응</span><span><i class="rbk m rd-m"></i>로봇 추가 방문(가정)</span><span><i class="rbk u"></i>순찰 필요 지점</span></div>`}
/* ---------- 화면 1. 도입 대상지 분석 ---------- */
function pgDeploy(){return `${rdMapShell()}${rdLeft('deploy')}
  <aside class="panel" id="right"><div class="rd-h"><b>도입 후보지 비교</b><small>후보지마다 로봇 1대 · 현재 조건</small></div><div class="rsum" id="rdSum"></div><div class="list" id="rdList"></div>
   <div class="rfoot2"><button class="btn" data-go="#/effect">도입 효과 비교</button><button class="btn solid" data-act="rreport">도입 검토서</button></div></aside>${rdLegend()}`}
function rdLoading(){return `<div class="ph" style="margin:14px 10px;padding:30px 20px;flex-direction:column;gap:8px"><span class="spin"></span><b style="color:var(--text);font-size:16px">강남구 보행망을 불러오는 중입니다</b><span>서울 25개 구 데이터를 받은 뒤 바로 계산합니다.</span>${S.staticFailed?'<button class="btn sm" data-act="retry">다시 시도</button>':''}</div>`}
function updDeploy(){if(!$('#rdSum'))return;
  if(!rdReady()){$('#rdSum').innerHTML='';$('#rdList').innerHTML=rdLoading();return}
  const rows=RDA_SCEN.cands.map(c=>rdRun(c.key,'robot')),n=k=>rows.filter(a=>a.dir.k===k).length;
  $('#rdSum').innerHTML=`<div class="rs-big"><div><b class="num ok">${n('go')}</b><span class="hint ok">우선 현장검토</span></div><div><b class="num unk">${n('fix')}</b><span class="hint unk">운행환경 보완 검토</span></div><div><b class="num lo">${n('low')}</b><span class="hint">우선순위 낮음</span></div></div>
   <p class="rs-note">후보지마다 로봇 1대를 각각 투입한다고 가정한 <b>대안 비교</b>입니다(동시 투입 아님, 결과를 합산하지 않음). 기준: ${RD_RULE}.</p>${rdLeg()}`;
  const scale=Math.max(...rows.map(a=>a.cnt.need))*1.08;
  $('#rdList').innerHTML=rows.map(a=>rdCard(a,scale,a.cand.key===R.cand)).join('');
  rdMapUpdate()}
function rdCard(a,scale,sel){const c=a.cnt,d=a.dir,cd=a.cand,cl=RD_DIR_CLS[d.k];
  return `<div class="scard ${sel?'sel':''}" data-act="rcand" data-arg="${cd.key}">
   <div class="sc-h"><span class="sc-k ${cl}">${cd.key}</span><div class="sc-t"><b>${esc(cd.name)}</b><small>${esc(cd.where)}</small></div><span class="tag ${cl}">${d.t}</span></div>
   ${rdBar(c,scale)}
   <div class="sc-n"><span>순찰 필요 <b>${c.need}</b></span><span>기존 대응 <b>${c.covered}</b></span><span>로봇 추가(가정) <b class="rbc">+${c.visit}</b></span><span class="sc-m">남는 공백 <b>${c.left}</b></span></div>
   ${sel?`<p class="rs-note" style="margin-top:12px">${d.why}.${a.order.length?` 검토용 경로 ${fmtM(a.len)}, 이동·작업 ${fmtMin(a.time)} / ${R.budget}분.`:''}</p><button class="btn sm" style="width:100%;margin-top:14px" data-go="#/env">운행환경 분석</button>`:''}</div>`}
/* ---------- 화면 2. 운행환경 분석 (원본 구간 화면 구성) ---------- */
function pgEnv(){return `${rdMapShell()}${rdLeft('env')}
  <aside class="panel" id="right"><div class="vt" role="tablist">${[['pts','업무 지점'],['seg','구간'],['blk','보완 검토']].map(([k,n])=>`<a class="${R.tab===k?'on':''}" data-act="rtab" data-arg="${k}" role="tab">${n}</a>`).join('')}</div>
   <div class="rsum" id="rdSum"></div><div class="rtools" id="rdTools"></div><div class="list" id="rdList"></div>
   <div class="rfoot2"><button class="btn" data-go="#/survey">현장 확인 목록</button><button class="btn solid" data-go="#/effect">도입 효과 비교</button></div></aside>${rdLegend()}`}
function rdWhy(a){/* 공백 지점별 막는 구간(보완 검토 구간 중 첫 번째) */const m={};a.blocks.forEach(b=>b.pts.forEach(id=>{(m[id]??=[]).push(b)}));return m}
function rdSegsSorted(a){const c=crit(),fx=rdFix(R.cand),ord={bad:0,unk:1,ok:2};
  return a.segs.map(s=>{const r=judge(s,c,[]);return {r,fix:fx.has(s.id)}}).sort((x,y)=>ord[x.r.st]-ord[y.r.st]||x.r.id.localeCompare(y.r.id))}
function updEnv(){if(!$('#rdTools'))return;
  if(!rdReady()){$('#rdSum').innerHTML='';$('#rdList').innerHTML=rdLoading();return}
  const a=rdCur(R.cand),b=rdRun(R.cand,'robot'),cn=a.cnt,nf=(R.fix[R.cand]||[]).length,mv=a.move/(R.speed*1000/60);
  const [p1,p2,p3]=pct3([cn.covered,cn.visit,cn.left]),why=[['unk','미확인 구간 경유',cn.unk],['blocked','제약 구간 단절',cn.blocked],['time','운행시간 초과',cn.time],['nonet','보행망 미연결',cn.nonet]],mx=Math.max(1,...why.map(x=>x[2]));
  $('#rdSum').innerHTML=`<div class="stack">${[['a',cn.covered],['v',cn.visit],['c',cn.left]].map(([k,v])=>`<i class="${k}" style="flex:${v};${v?'':'display:none'}"></i>`).join('')}</div>
   <div class="a3"><div><span><i class="rlp ok"></i> 기존 대응</span><b class="num">${cn.covered}</b><small>${p1}%</small></div><div><span><i class="rlp rv"></i> 추가 방문(가정)</span><b class="num rbc">${cn.visit}</b><small>${p2}%</small></div><div><span><i class="rlp gp"></i> 남는 공백</span><b class="num">${cn.left}</b><small>${p3}%</small></div></div>
   <div class="a2"><div><small>검토용 경로 연장</small><b class="num">${a.order.length?fmtM(a.len):'—'}</b></div><div><small>이동 + 작업 / 운행시간</small><b class="num">${a.order.length?`${fmtMin(mv)} + ${fmtMin(a.workT)}`:'—'}<em>/ ${R.budget}분</em></b></div></div>
   ${cn.left?`<div class="why2 rd-why2"><small>방문하지 못한 공백 지점 사유</small>${why.filter(x=>x[2]).map(([k,n,v])=>`<div><span>${n}</span><i><u style="width:${v/mx*100}%;${k==='unk'?'background:var(--unk)':k==='time'?'background:var(--dim)':''}"></u></i><b class="num">${v}곳</b></div>`).join('')}</div>`:''}
   ${nf?`<p class="rs-note rd-fixon">보완 가정 <b>${nf}구간</b> 적용 중 · 추가 방문 ${b.cnt.visit} → <b>${cn.visit}</b> <button class="lnk" data-act="rfixClear">해제</button></p>`:''}`;
  const tools=$('#rdTools'),list=$('#rdList'),W=rdWhy(b);
  if(R.tab==='pts'){tools.innerHTML='';const ord={visit:0,time:1,unk:2,blocked:3,nonet:4,covered:5,skip:6,reach:1};
    const pts=a.cand.points.slice().sort((x,y)=>(ord[a.cls[x.id]]-ord[a.cls[y.id]])||(a.order.indexOf(x.id)-a.order.indexOf(y.id))||x.id.localeCompare(y.id));
    list.innerHTML=pts.map(p=>{const k=a.cls[p.id],o=a.order.indexOf(p.id),bl=(W[p.id]||[])[0];const txt=k==='visit'?`${o+1}번째 방문 · ${p.type}`:(['unk','blocked'].includes(k)&&bl)?`${RCLS[k][0]} · ${bl.id} ${reason(judge(bl.seg,crit(),[]))}`:`${RCLS[k][0]} · ${p.type}`;
      return `<div class="item ${R.ptSel===p.id?'sel':''}"><div class="r rd-pr" data-act="rptSel" data-arg="${p.id}"><i class="rlp ${RCLS[k][1]}"></i><span class="id">${p.id}</span><span class="rs ${k==='visit'?'rv':k==='unk'?'unk':['blocked','nonet'].includes(k)?'bad':''}" title="${esc(txt)}">${esc(txt)}</span><span class="ln">${k==='visit'?'#'+(o+1):''}</span></div></div>`}).join('')}
  else if(R.tab==='seg'){const arr=rdSegsSorted(a),cnt={ok:0,bad:0,unk:0};arr.forEach(x=>cnt[x.r.st]++);
    tools.innerHTML=`<div class="chips">${[['all','전체'],['bad','제약'],['unk','미확인'],['ok','충족']].map(([k,n])=>`<button class="chip ${(R.sf||'all')===k?'on':''}" data-act="rsf" data-arg="${k}">${n}</button>`).join('')}</div><span class="sub">${a.segs.length}구간</span>`;
    const f=R.sf||'all';list.innerHTML=arr.filter(x=>f==='all'||x.r.st===f).map(x=>rdItem(x.r,x.fix)).join('')||emptyBox('해당 구간이 없습니다','필터를 바꿔 보세요.')}
  else{tools.innerHTML=`<button class="btn sm" data-act="rfixTop">연결 효과 큰 3곳 보완 가정</button><button class="btn sm ghost" data-act="rfixClear">초기화</button>`;
    const fx=rdFix(R.cand),rows=b.blocks.slice();[...fx].forEach(id=>{if(!rows.find(x=>x.id===id)){const s=a.segs.find(x=>x.id===id);if(s)rows.push({id,seg:s,st:judge(s,crit(),[]).st,pts:[]})}});
    list.innerHTML=rows.length?`<div class="note" style="padding:4px 10px 10px">현재 조건에서 닿지 못한 공백 지점까지 가는 경로 위의 제약·미확인 구간입니다. 보완 가정은 계획값이며 정비 가능 여부·공사비는 반영하지 않았습니다.</div>`+rows.map(x=>{const on=fx.has(x.id),r=judge(x.seg,crit(),[]);
      return `<div class="item ${S.sel===x.id?'sel':''}"><div class="r rd-br2"><span class="cb ${on?'on':''}" data-act="rfix" data-arg="${x.id}" role="checkbox" aria-checked="${on}" aria-label="${x.id} 보완 가정"></span><span class="id" data-act="rseg" data-arg="${x.id}">${x.id}</span><span class="rs ${x.st}" data-act="rseg" data-arg="${x.id}" title="${esc(reason(r))}">${esc(reason(r))}</span><span class="ln">공백 ${x.pts.length}곳</span></div></div>`}).join(''):emptyBox('보완 검토 구간이 없습니다','현재 조건에서 닿지 못하는 공백 지점이 없습니다.')}
  rdMapUpdate()}
function rdItem(r,fx){const s=r.seg,sel=S.sel===s.id;
  let h=`<div class="item ${sel?'sel':''}" data-id="${s.id}"><div class="r" data-act="rseg" data-arg="${s.id}">${gl(r.st)}<span class="id">${s.id}</span><span class="rs ${r.st==='ok'?'':r.st}" title="${esc(reason(r))}">${fx?'보완 가정 · ':''}${esc(reason(r))}</span><span class="ln">${fmtN(s.len)}m</span></div>`;
  if(sel){const v=r.v,fxx=(k,lab,val,unit)=>{const f=r.fails.find(x=>x.k===k),un=r.unks.includes(k);return `<div class="fact"><small><span>${lab}</span>${pv(r.v.src[k])}</small><b class="${f?'bad':un?'unk':'ok'}">${k==='o'?(val==null?'미확인':val):val==null?'미확인':(+val).toFixed(1)+`<span class="u">${unit}</span>`}</b></div>`};
    h+=`<div class="more"><div class="facts">${fxx('w','폭',v.w,'m')}${fxx('s','경사',v.s,'%')}${fxx('d','단차',v.d,'cm')}${fxx('o','장애물',v.o,'')}</div>
    <div class="acts"><button class="btn sm" data-go="#/segment/${s.id}">구간 상세 보기</button><button class="btn sm" data-act="survey" data-arg="${s.id}">현장조사 값 입력</button>${r.st!=='ok'?`<button class="btn sm ${fx?'solid':''}" data-act="rfix" data-arg="${s.id}">${fx?'보완 가정 해제':'보완 가정'}</button>`:''}</div></div>`}
  return h+'</div>'}
/* ---------- 화면 3. 도입 효과 비교 (원본 개선 시뮬레이션 구성) ---------- */
function rdAltCard(t,desc,fig,on,sw){return `<div class="blk rd-alt" style="flex:1;padding:18px 20px;display:flex;flex-direction:column;gap:8px;${on?'':'opacity:.75'}"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">${t}</b>${sw||''}</div><div class="sub" style="line-height:1.5;min-height:42px">${desc}</div><div>${fig}</div></div>`}
function pgEffect(){
  if(!rdReady())return shell([],'도입 효과 비교','','',rdLoading());
  const k=R.cand,cd=rdCand(k),A0=rdRun(k,'keep'),A1=rdRun(k,'robot'),A2=rdRun(k,'fix'),nf=(R.fix[k]||[]).length,v=x=>R.speed*1000/60?x/(R.speed*1000/60):0;
  const fig=(n,u,c)=>`<b class="bigfig" style="font-size:26px;${c?`color:var(--${c})`:''}">${n}</b><span class="sub"> ${u}</span>`;
  const cards=rdAltCard('대안 1 · 기존 순찰 대응 유지','로봇을 투입하지 않고 기존 순찰 대응 지점만 유지합니다.',fig(A0.cnt.gap,'곳 공백')+'<span class="sub" style="margin-left:10px">기존 대응 '+A0.cnt.covered+'곳</span>',true)
    +rdAltCard('대안 2 · 로봇 1대 추가 투입','현재 운행조건과 시간 가정으로 공백 지점을 근사 경로로 방문한다고 가정합니다.',fig('+'+A1.cnt.visit,'곳 추가 방문(가정)','rb'),true)
    +rdAltCard('대안 3 · 운행환경 보완 후 로봇 1대',nf?`보완 가정 ${nf}구간을 계획값(입력조건 충족)으로 두고 다시 계산합니다.`:'보완할 구간을 고르면 같은 기준으로 계산합니다. 스위치를 켜면 연결 효과가 큰 3곳을 가정합니다.',nf?fig('+'+A2.cnt.visit,'곳 추가 방문(가정)','rb'):'<span class="sub">보완 구간 미선택</span>',!!nf,`<span class="sw ${nf?'on':''}" data-act="${nf?'rfixClear':'rfixTop'}" role="switch" aria-checked="${!!nf}" aria-label="운행환경 보완 가정"></span>`);
  const kp=(lab,vals,f=x=>x,u='')=>`<div><div class="sub">${lab}</div><div class="bigfig" style="font-size:28px;margin-top:2px">${vals.map((x,i)=>`${i?'<span style="color:var(--dim);margin:0 10px;font-size:20px">→</span>':''}${x==null?'<span style="color:var(--dim)">—</span>':f(x)+`<span style="font-size:15px;color:var(--muted)">${u}</span>`}`).join('')}</div></div>`;
  const z=nf?[A0,A1,A2]:[A0,A1];
  const kprow=`<div class="blk kprow"><div class="note" style="flex:none;max-width:230px;line-height:1.5">${esc(cd.name)} · 대안 ${nf?'1 → 2 → 3':'1 → 2'}<br>같은 후보지·같은 조건 비교이며 다른 후보지와 합산하지 않습니다.</div>${kp('로봇 추가 방문(가정)',z.map((a,i)=>i?a.cnt.visit:0),x=>x,'곳')}${kp('남는 공백',z.map(a=>a.cnt.left),x=>x,'곳')}${kp('검토용 경로',z.map((a,i)=>i&&a.order.length?a.len:null),m=>(m/1000).toFixed(2),'km')}${kp('이동+작업',z.map((a,i)=>i&&a.order.length?Math.round(v(a.move)+a.workT):null),x=>x,'분')}</div>`;
  const fx=rdFix(k),rows=A1.blocks.slice();[...fx].forEach(id=>{if(!rows.find(x=>x.id===id)){const s=A1.segs.find(x=>x.id===id);if(s)rows.push({id,seg:s,st:judge(s,crit(),[]).st,pts:[]})}});
  const tbl=rows.length?`<table class="t"><thead><tr><th style="width:36px"></th><th>구간</th><th>판정 · 사유</th><th>연결 공백</th><th>연장</th></tr></thead><tbody>${rows.map(x=>{const on=fx.has(x.id),r=judge(x.seg,crit(),[]);return `<tr class="click"><td><span class="cb ${on?'on':''}" data-act="rfix" data-arg="${x.id}" role="checkbox" aria-checked="${on}" aria-label="${x.id} 보완 가정"></span></td><td class="mono" data-go="#/segment/${x.id}"><b>${x.id}</b></td><td>${tag(x.st)} <span class="sub">${esc(reason(r))}</span></td><td class="mono">${x.pts.length}곳</td><td class="mono">${fmtN(x.seg.len)}m</td></tr>`}).join('')}</tbody></table>`:'<div class="ph" style="margin:10px 14px;padding:24px">대안 2에서 닿지 못하는 공백 지점이 없습니다</div>';
  const body=`<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px"><div style="display:flex;gap:16px">${cards}</div>${kprow}
   <div style="display:flex;gap:16px;flex:1;min-height:0"><div class="blk mapblk"><div style="display:flex;justify-content:space-between;padding:4px 10px"><b>대안 2 · 현재 조건</b><span class="sub">파란 선 = 검토용 방문 경로</span></div><div id="rdMiniA" class="rd-mini"></div></div>
   <div class="blk mapblk"><div style="display:flex;justify-content:space-between;padding:4px 10px"><b>대안 3 · 보완 가정</b><span class="sub">${nf?nf+'구간 계획값 적용':'보완 구간 미선택'}</span></div>${nf?'<div id="rdMiniB" class="rd-mini"></div>':'<div class="ph rd-mini" style="margin:6px 0 0">오른쪽 표에서 보완할 구간을 고르면 같은 기준으로 다시 계산한 경로가 나옵니다</div>'}</div>
   <div class="blk scroll" style="width:560px;flex:none;padding:6px 6px 14px;min-width:0"><div class="h2" style="padding:14px 18px 6px;display:flex;justify-content:space-between;align-items:center"><span>보완 검토 구간 <span class="mono">${rows.length}</span></span><span style="display:flex;gap:6px"><button class="btn sm" data-act="rfixTop">연결 효과 큰 3곳</button><button class="btn sm ghost" data-act="rfixClear">초기화</button></span></div>${tbl}
   <div class="note" style="padding:10px 18px 0">보완 가정은 해당 구간을 입력조건 충족(계획값)으로 둔 계산입니다. 정비 가능성·공사비·로봇 성능은 반영하지 않았고, 비용 절감 효과는 검증이 필요합니다.</div></div></div></div>`;
  return shell([],'도입 효과 비교',`${esc(cd.name)}(${esc(cd.where)})에 로봇 1대를 투입하는 대안을 같은 기준으로 비교합니다. 운행조건·시간 가정(${esc(rdCondLine())})은 운행환경 분석과 같습니다.`,
   `<div class="seg2 rd-cs">${RDA_SCEN.cands.map(c=>`<button class="${k===c.key?'on':''}" data-act="rcand" data-arg="${c.key}">${c.name}</button>`).join('')}</div><button class="btn" data-go="#/env">운행조건 바꾸기</button><button class="btn solid" data-act="rreport">도입 검토서</button>`,body)}
/* ---------- 지도 ---------- */
let RMINI=[],RMK=[];
function rdCircle(c,r,n=72){const pts=[];for(let i=0;i<=n;i++){const t=i/n*2*Math.PI;pts.push([c[1]+r*Math.sin(t)/(111320*Math.cos(c[0]*Math.PI/180)),c[0]+r*Math.cos(t)/110540])}return pts}
const EMPTY={type:'FeatureCollection',features:[]};
/* 업무 지점·출발 지점은 지도 레이어(WebGL)로 그림: 지도 이동과 한 몸으로 움직임. 번호 글자는 별도 소스(글꼴 실패와 무관하게 원은 표시) */
function rdLayers(map){if(map.getSource('rd-route'))return;const v=n=>getComputedStyle(document.body).getPropertyValue(n).trim();
  const rv=v('--rb')||'#5AC8FA',ok=v('--ok'),bad=v('--bad'),unk=v('--unk'),dim=v('--dim'),bg=S.theme==='dark'?'#0c121b':'#ffffff',fg=S.theme==='dark'?'#EAF0F7':'#0E1726';
  const glyph=!!(map.getStyle()&&map.getStyle().glyphs);
  ['rd-route','rd-pts','rd-dep','rd-ptn'].forEach(k=>map.addSource(k,{type:'geojson',data:EMPTY}));
  const Z=(a,b)=>['interpolate',['linear'],['zoom'],13,a,18,b];
  map.addLayer({id:'rd-route-case',type:'line',source:'rd-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':bg,'line-width':Z(3.5,9),'line-opacity':.85}});
  map.addLayer({id:'rd-route',type:'line',source:'rd-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':rv,'line-width':Z(1.8,4.5)}});
  map.addLayer({id:'rd-pt-sel',type:'circle',source:'rd-pts',filter:['==',['get','sel'],1],paint:{'circle-radius':Z(10,16),'circle-color':'rgba(0,0,0,0)','circle-stroke-color':fg,'circle-stroke-width':1.6}});
  map.addLayer({id:'rd-pt',type:'circle',source:'rd-pts',paint:{
    'circle-radius':['interpolate',['linear'],['zoom'],13,['match',['get','c'],'visit',6,'covered',4.5,'skip',2,4.5],18,['match',['get','c'],'visit',11,'covered',8,'skip',3.5,8]],
    'circle-color':['match',['get','c'],'visit',rv,'covered',ok,bg],
    'circle-stroke-color':['match',['get','c'],'visit',bg,'covered',bg,'unk',unk,'blocked',bad,'nonet',bad,dim],
    'circle-stroke-width':['match',['get','c'],'visit',1.5,'covered',1.5,2]}});
  map.addLayer({id:'rd-dep',type:'circle',source:'rd-dep',paint:{'circle-radius':Z(5,9),'circle-color':fg,'circle-stroke-color':bg,'circle-stroke-width':2.5}});
  if(glyph)map.addLayer({id:'rd-pt-n',type:'symbol',source:'rd-ptn',filter:['==',['get','c'],'visit'],layout:{'text-field':['to-string',['get','o']],'text-font':['Noto Sans Bold'],'text-size':Z(9,12),'text-allow-overlap':true,'text-ignore-placement':true},paint:{'text-color':bg}});
  try{lblTop(map)}catch(e){}
  map.on('mousemove','rd-pt',()=>{map.getCanvas().style.cursor='pointer'});map.on('mouseleave','rd-pt',()=>{map.getCanvas().style.cursor=''})}
/* 후보지 화면에서는 분석선을 원본보다 가늘고 옅게(지점·경로가 읽히도록) */
const RD_PAINT={'seg-ok':['line-width',['interpolate',['linear'],['zoom'],10,.6,14,1.8,19,5.5]],'seg-bad':['line-width',['interpolate',['linear'],['zoom'],10,.6,14,2.2,19,6.5]],'seg-unk':['line-width',['interpolate',['linear'],['zoom'],10,.6,14,2,19,6]],'seg-halo':['line-opacity',['interpolate',['linear'],['zoom'],12,0,15,['*',.12,['get','op']]]]};
function rdPaint(map,on){if(!map||!map.getLayer||!map.getLayer('seg-ok'))return;if(!map._rdOrig){map._rdOrig={};Object.keys(RD_PAINT).forEach(l=>{if(map.getLayer(l))map._rdOrig[l]=map.getPaintProperty(l,RD_PAINT[l][0])})}
  if(map._rdOn===on)return;map._rdOn=on;Object.keys(RD_PAINT).forEach(l=>{if(!map.getLayer(l))return;try{map.setPaintProperty(l,RD_PAINT[l][0],on?RD_PAINT[l][1]:map._rdOrig[l])}catch(e){}})}
function rdClear(){RMK.forEach(m=>m.remove());RMK=[];if(!LM||!LM.getSource||!LM.getSource('rd-route'))return;['rd-route','rd-pts','rd-dep','rd-ptn'].forEach(k=>LM.getSource(k)&&LM.getSource(k).setData(EMPTY));rdPaint(LM,false)}
const rdRouteFC=segs=>({type:'FeatureCollection',features:segs.map(s=>({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:s.geo.map(p=>[p[1],p[0]])}}))});
const rdPtsFC=list=>({type:'FeatureCollection',features:list.map(([p,c,o,sel])=>({type:'Feature',properties:{id:p.id,c,o:o+1,sel:sel?1:0},geometry:{type:'Point',coordinates:[p.lng,p.lat]}}))});
const rdPtFC=xy=>({type:'FeatureCollection',features:xy?[{type:'Feature',properties:{},geometry:{type:'Point',coordinates:[xy[1],xy[0]]}}]:[]});
const rdShow=c=>c==='visit'?R.lay.visit!==false:c==='covered'?R.lay.covered!==false:R.lay.gap!==false;
function rdMapUpdate(){
  const pg=route().p[0];if(!['deploy','env'].includes(pg)||!rdReady())return;
  $('#map').style.display='none';const lm=$('#lmap');if(lm.style.display!=='block'){lm.style.display='block';initLeaflet();LM&&LM.resize();applyBase()}ctlRender();$('#attr').style.display='block';
  if(!LM||!LREADY||!LM.getSource('segs'))return;rdLayers(LM);rdPaint(LM,true);
  const c=crit(),a=pg==='env'?rdCur(R.cand):rdRun(R.cand,'robot'),fx=pg==='env'?rdFix(R.cand):new Set();
  const items=R.lay.seg===false?[]:a.segs.map(s=>({seg:s,st:fx.has(s.id)?'ok':judge(s,c,[]).st,sel:pg==='env'&&s.id===S.sel,chg:fx.has(s.id)}));
  LM.getSource('segs').setData(segFC(items));LM._segHash=null;LM.getSource('excl').setData(EMPTY);
  LM.getSource('range').setData({type:'FeatureCollection',features:[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:rdCircle(a.cand.c,a.cand.r)}}]});
  LM.getSource('rd-route').setData(rdRouteFC(R.lay.route===false?[]:a.routeSegs));
  const pts=a.cand.points.filter(p=>rdShow(a.cls[p.id])).map(p=>[p,a.cls[p.id],a.order.indexOf(p.id),pg==='env'&&p.id===R.ptSel]).sort((x,y)=>(x[1]==='visit')-(y[1]==='visit'));
  const pfc=rdPtsFC(pts),dfc=rdPtFC(a.xy.get(a.cand.depot)||a.cand.depotXY);LM.getSource('rd-pts').setData(pfc);LM.getSource('rd-ptn').setData(pfc);LM.getSource('rd-dep').setData(dfc);
  /* 후보지 이름표: 원본 후보지 이름표(stag)와 같은 모양 */
  RMK.forEach(m=>m.remove());RMK=[];
  {const d=a.dir,cl=RD_DIR_CLS[d.k],e=document.createElement('div');e.className='stag-anchor';e.dataset.sel=1;
   e.innerHTML=`<div class="stag mk sel ${cl}" title="${esc(a.cand.name)} · ${d.t}"><b>${a.cand.key}</b><span>${d.t}</span><em>+${a.cnt.visit} / 공백 ${a.cnt.gap}</em></div>`;
   RMK.push(new maplibregl.Marker({element:e,anchor:'bottom',offset:[0,-4]}).setLngLat([a.cand.c[1],a.cand.c[0]+a.cand.r/110540]).addTo(LM))}
  const co=$('#callout');if(co){const s=pg==='env'&&BYID_ALL(S.sel);if(s&&a.segs.some(x=>x.id===s.id)){const rr=judge(s,c,[]);co.innerHTML=`<div class="h"><span>분석 요약 · ${s.id}</span><span class="tag ${rr.st}">${ST[rr.st]}</span></div><p>${summaryText(rr,c)}</p>`;co.style.display='block';rdCallout(midOf(s))}else co.style.display='none'}
  if(!LM._rdMv){LM._rdMv=1;LM.on('move',()=>{if(route().p[0]==='env'&&S.sel){const s=BYID_ALL(S.sel);s&&rdCallout(midOf(s))}})}
  if(S._rdFit!==R.cand){S._rdFit=R.cand;rdFit()}}
function BYID_ALL(id){if(!id||!rdReady())return null;if(BYID[id])return BYID[id];const s=DS.segs.find(x=>x.id===id);return s||null}
function rdCallout(m){const co=$('#callout');if(!LM||!co)return;const f=$('#fit'),W=parseFloat(f.style.width)||1920,H=parseFloat(f.style.height)||1080,cw=co.offsetWidth||352,ch=co.offsetHeight||110,p=LM.project([m[1],m[0]]);
  const L=420,R2=W-444-12;let cx=p.x-cw-70;if(cx<L)cx=p.x+70;if(cx+cw>R2)cx=R2-cw;let cy=p.y+24;if(cy+ch>H-120)cy=p.y-ch-64;co.style.left=Math.max(L,cx)+'px';co.style.top=Math.max(150,cy)+'px';co.style.visibility='visible'}
/* 원본과 같은 3D 시점·이동(후보지 이동 시 부드럽게 날아감) */
function rdFit(){if(!LM)return;const c=rdCand(R.cand),b=new maplibregl.LngLatBounds();rdCircle(c.c,c.r,24).forEach(p=>b.extend(p));
  LM.fitBounds(b,{padding:{left:470,right:490,top:200,bottom:150},pitch:S.pitch,bearing:S.pitch?-25:0,maxZoom:16.6,duration:900})}
function rdMapClick(e){if(!rdPage())return false;const pg=route().p[0];if(!rdReady())return true;
  if(pg==='env'&&R.pick){const a=rdCur(R.cand);let best=null,bd=1e9;a.xy.forEach((xy,n)=>{const p=LM.project([xy[1],xy[0]]),d=Math.hypot(p.x-e.point.x,p.y-e.point.y);if(d<bd){bd=d;best=n}});
    if(best&&bd<40){R.depot[R.cand]=best;R.pick=false;rdSave();toast('출발·복귀 지점을 바꿨습니다. 경로를 다시 계산했습니다');render()}else toast('보행망 지점 가까이를 눌러 주세요');return true}
  const box=[[e.point.x-6,e.point.y-6],[e.point.x+6,e.point.y+6]],fp=LM.getLayer('rd-pt')?LM.queryRenderedFeatures(box,{layers:['rd-pt']}):[];
  if(fp.length){R.ptSel=fp[0].properties.id;if(pg==='deploy'){location.hash='#/env'}else{R.tab='pts';updEnv();$$('#right .vt a').forEach(x=>x.classList.toggle('on',x.dataset.arg==='pts'))}return true}
  if(pg!=='env')return true;
  const f=LM.getLayer('seg-hit')?LM.queryRenderedFeatures(e.point,{layers:['seg-hit']}):[];if(f.length){ACT.rseg(f[0].properties.id)}else if(S.sel||R.ptSel){S.sel=null;R.ptSel=null;updEnv()}return true}
/* 화면 3 미니 지도 */
function rdMiniInit(){RMINI.forEach(m=>{try{m.remove()}catch(e){}});RMINI=[];if(route().p[0]!=='effect'||!rdReady()||typeof maplibregl==='undefined')return;
  const k=R.cand,c=crit();[['rdMiniA','robot'],['rdMiniB','fix']].forEach(([id,mode])=>{const el=document.getElementById(id);if(!el)return;const a=rdRun(k,mode),fx=mode==='fix'?rdFix(k):new Set();
    let m;try{m=mkMap(el,curBase(),{pitch:0,bearing:0})}catch(e){return}RMINI.push(m);
    m.on('style.load',()=>{addSegLayers(m,segFC(a.segs.map(s=>({seg:s,st:fx.has(s.id)?'ok':judge(s,c,[]).st,chg:fx.has(s.id)}))));rdLayers(m);rdPaint(m,true);m.getSource('rd-route').setData(rdRouteFC(a.routeSegs));
      const pf=rdPtsFC(a.cand.points.map(p=>[p,a.cls[p.id],a.order.indexOf(p.id),false]).sort((x,y)=>(x[1]==='visit')-(y[1]==='visit'))),df=rdPtFC(a.xy.get(a.cand.depot));m.getSource('rd-pts').setData(pf);m.getSource('rd-ptn').setData(pf);m.getSource('rd-dep').setData(df);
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
   <h2>1. 분석 목적 및 후보지역</h2><p>공공서비스 로봇(순찰·배송·청소·제설 등) 도입 대상지 검토 모델의 대표 사례로 강남구 공원 순찰로봇을 다룹니다. 후보지마다 로봇 1대를 각각 투입한다고 가정한 대안 비교이며(동시 투입 아님) 후보지 결과를 합산하지 않습니다. 후보지역별로 기존 순찰에서 빠진 지점 중 로봇이 추가로 방문할 수 있다고 계산되는 지점을 비교합니다. 후보지 위치는 OpenStreetMap 보행망의 실제 위치이고 업무 정보는 가상입니다.</p>
   ${tbl(['후보지','위치','분석 반경','출발·복귀 지점'],sp.cands.map(x=>[`<b>${x.name}</b>`,esc(x.where),x.r+'m',(x.custom?'직접 지정 ':'시연 초기값 ')+'노드 '+x.depot.replace(/^n/,'')]))}
   <h2>2. 적용한 로봇 조건과 시간 가정</h2><p>${esc(sp.cond)}. 경로는 입력조건 충족 구간만 이용하고 출발 지점으로 돌아올 수 있을 때만 지점을 추가하는 근사 탐색이며 최적해를 보장하지 않습니다. 미확인 구간은 방문 범위에 넣지 않았습니다.</p>
   <h2>3. 업무 수요와 기존 대응 현황 · 후보지 비교</h2>
   ${tbl(['후보지','순찰 필요','기존 대응','기존 대응 공백','추가 방문(가정)','남는 공백','검토 방향'],sp.cands.map(x=>[x.name,x.cnt.need,x.cnt.covered,x.cnt.gap,`<b>${x.cnt.visit}</b>`,x.cnt.left,x.dir.t]))}
   <p style="color:#51627A;line-height:1.7;margin-top:-4px">검토 방향 기준: ${RD_RULE}. 기존 대응 공백은 가상 업무 데이터에서 기존 순찰에 포함되지 않은 필요 지점이며, 실제 행정 공백으로 단정하지 않습니다. 기존 대응 지점은 로봇이 지나가도 추가 방문 수에 넣지 않았습니다.</p>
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
  rcand:k=>{const pg=route().p[0];if(R.cand===k&&pg==='deploy'){location.hash='#/env';return}R.cand=k;R.ptSel=null;S.sel=null;R.pick=false;
    if(pg==='deploy'||pg==='env'){$$('.rd-cs button').forEach(b=>b.classList.toggle('on',b.dataset.arg===k));pg==='deploy'?updDeploy():updEnv();const el=$('.scard.sel');el&&el.scrollIntoView({block:'nearest',behavior:'smooth'})}else render()},
  rlay:k=>{R.lay[k]=R.lay[k]===false;$$('#maplegend .lyr').forEach(e=>{const v=R.lay[e.dataset.arg]!==false;e.setAttribute('aria-checked',v);e.querySelector('.cb').classList.toggle('on',v)});rdMapUpdate()},
  rnudge:a=>{const [k,d]=a.split(':'),st=RD_PARAM[k][4];rdSet(k,R[k]+(+d)*st)},
  rresetTime:()=>{R.speed=3;R.budget=60;R.work=3;rdSave();render()},
  rresetCrit:()=>{S.w=PRESETS.patrol.w;S.s=PRESETS.patrol.s;S.d=PRESETS.patrol.d;updCond&&updCond();render()},
    rtab:k=>{R.tab=k;$$('#right .vt a').forEach(a=>a.classList.toggle('on',a.dataset.arg===k));updEnv()},
  rsf:k=>{R.sf=k;updEnv()},
  rptSel:id=>{R.ptSel=R.ptSel===id?null:id;updEnv();const p=rdCand(R.cand).points.find(x=>x.id===id);if(p&&R.ptSel&&LM){const q=LM.project([p.lng,p.lat]);if(q.x<470||q.x>1430||q.y<200||q.y>930)LM.easeTo({center:[p.lng,p.lat],duration:600})}},
  rseg:id=>{S.sel=S.sel===id?null:id;if(R.tab!=='seg'&&R.tab!=='blk')R.tab='seg';$$('#right .vt a').forEach(a=>a.classList.toggle('on',a.dataset.arg===R.tab));updEnv();const el=$(`.item[data-id="${id}"]`);el&&el.scrollIntoView({block:'nearest'})},
  rfix:id=>{const k=R.cand,a=R.fix[k]||(R.fix[k]=[]);const i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);rdSave();
    const pg=route().p[0];if(pg==='effect')render();else updEnv();toast(i>=0?id+' 보완 가정을 해제했습니다':id+' 구간을 보완 가정(계획값)으로 계산합니다')},
  rfixTop:()=>{const b=rdRun(R.cand,'robot');R.fix[R.cand]=b.blocks.slice(0,3).map(x=>x.id);rdSave();if(!R.fix[R.cand].length)toast('보완이 필요한 구간이 없습니다');rdUpd()},
  rfixClear:()=>{R.fix[R.cand]=[];rdSave();rdUpd()},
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
function rdUpd(){const pg=route().p[0];pg==='effect'?render():pg==='env'?updEnv():pg==='deploy'?updDeploy():0}
let _rdT=null;function rdRefresh(){clearTimeout(_rdT);_rdT=setTimeout(()=>{const pg=route().p[0];if(pg==='deploy')updDeploy();else if(pg==='env')updEnv();else if(pg==='effect')render()},120)}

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
