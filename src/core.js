const SOURCE_HTML='<!DOCTYPE html>\n'+document.documentElement.outerHTML;
/* ============ core ============ */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SEGS=[],BYID={};
let DS={kind:'demo',name:'서울 중구·종로구 일대(가상)',notes:D.notes,segs:D.segs,scen:D.scen};
function setSegs(a){SEGS.length=0;a.forEach(s=>SEGS.push(s));Object.keys(BYID).forEach(k=>delete BYID[k]);SEGS.forEach(s=>BYID[s.id]=s)}
setSegs(D.segs);
const ST={ok:'입력조건 충족',bad:'제약',unk:'미확인'};
const PRESETS={
  snow:{name:'제설',w:1.2,s:5,d:2.0,why:'눈·결빙 노면과 적설 시 유효 폭 감소를 고려한 보수적 가정'},
  patrol:{name:'순찰',w:1.0,s:6,d:2.0,why:'소형 차체 기반, 상대적으로 좁은 보도·완만한 경사 대응 가정'},
  clean:{name:'청소',w:1.4,s:4,d:2.0,why:'브러시·수거함 하중을 고려한 넓은 폭, 낮은 경사 가정'}
};
const SCEN=[
  {key:'width',name:'보도 폭 +0.3m 확장',short:'보도 폭 확장',unit:'m',desc:'폭이 기준에 못 미치는 구간에서 지장물 이설·노상 시설 정리로 유효 폭을 0.3m 늘렸다고 가정합니다.',check:'확장 가능 여부는 도로 구조·점용 현황 등 현장 확인이 필요합니다.',item:'w'},
  {key:'step',name:'단차 정비',short:'단차 정비',desc:'단차가 기준을 넘거나 미확인인 구간을 정비해 단차를 ‘기준 − 0.5cm’ 계획값으로 둡니다. 이미 그보다 낮은 값은 그대로 둡니다.',check:'미확인 단차에 계획값을 넣은 결과는 실제 확인값이 아니며, 화면에 ‘계획값’으로 표시됩니다. 정비 전 현장 실측이 필요합니다.',item:'d'},
  {key:'slope',name:'경사 완화',short:'경사 완화',desc:'경사가 기준을 넘는 구간을 정비해 종단경사를 ‘기준 − 0.5%p’ 계획값으로 낮춘다고 가정합니다. 기존 값보다 나빠지지 않습니다.',check:'완화 공법·공사 가능 여부는 별도 검토가 필요합니다.',item:'s'},
  {key:'obstacle',name:'장애물 정리',short:'장애물 정리',desc:'장애물이 있는 구간의 볼라드·적치물 등을 정리해 장애물이 없는 상태로 가정합니다.',check:'동절기 임시 적치물은 시기별로 달라 현장 점검을 병행해야 합니다.',item:'o'}
];
const S={preset:'patrol',w:1.0,s:6,d:2.0,filter:'all',sel:'B-07',sort:'id',
  scen:{width:true,step:true,slope:false,obstacle:false},cmp:['A-01','B-07','C-12'],
  survey:{},memos:{},extraHist:{},reports:[],cart:[],theme:'light',size:'base',simError:false,layers:{ok:true,bad:true,unk:true,flow:true},view:'map',base:'basic',pitch:55,spaceTypes:{sidewalk:true,plaza:true,park:true,trail:false},dataMode:'demo',_loadTok:0,areaKey:'fav:cgc',vkey:'',saved:null,page:null};
try{const t=localStorage.getItem('re-theme2'),z=localStorage.getItem('re-size');if(t)S.theme=t;if(z)S.size=z}catch(e){}
const crit=()=>({w:S.w,s:S.s,d:S.d});
const activeMods=(m=S.scen)=>Object.keys(m).filter(k=>m[k]);
function setTargets(){}
function scenTargets(key,c=crit()){return SEGS.filter(s=>{const v=effVals(s,[],c);
  return key==='width'?(v.w!=null&&v.w<c.w-1e-9):key==='step'?(v.d==null||v.d>c.d+1e-9):key==='slope'?(v.s!=null&&v.s>c.s+1e-9):v.o==='있음'}).map(s=>s.id)}
SCEN.forEach(x=>Object.defineProperty(x,'targets',{get(){return scenTargets(x.key)},configurable:true}));
D.segs.forEach(s=>{s.src={};['w','s','d','o'].forEach(k=>s.src[k]=s[k]==null?null:'demo')});
const TRK={field:4,obs:3,est:2,plan:1,demo:0};
const SRCL={field:'현장 실측',obs:'확보',est:'추정',plan:'계획값',demo:'샘플'};
function effVals(seg,mods=[],c=crit()){
  const sv=S.survey[seg.id]||{},src={},v={p:seg.p},E=1e-9;
  ['w','s','d','o'].forEach(k=>{if(sv[k]!==undefined&&sv[k]!==null){v[k]=sv[k];src[k]='field'}else{v[k]=seg[k]??null;src[k]=v[k]==null?null:((seg.src&&seg.src[k])||'demo')}});
  if(mods.includes('width')&&v.w!=null&&v.w<c.w-E){v.w=Math.round((v.w+0.3)*10)/10;src.w='plan'}
  if(mods.includes('step')){const t=Math.max(0,Math.round((c.d-0.5)*10)/10);if(v.d==null){v.d=t;src.d='plan'}else if(v.d>c.d+E){v.d=Math.min(v.d,t);src.d='plan'}}
  if(mods.includes('slope')&&v.s!=null&&v.s>c.s+E){v.s=Math.min(v.s,Math.max(0,Math.round((c.s-0.5)*10)/10));src.s='plan'}
  if(mods.includes('obstacle')&&v.o==='있음'){v.o='없음';src.o='plan'}
  v.src=src;return v;
}
function judge(seg,c=crit(),mods=[]){
  const v=effVals(seg,mods,c),fails=[],unks=[],E=1e-9;
  if(v.w==null)unks.push('w');else if(v.w<c.w-E)fails.push({k:'w',diff:Math.round((v.w-c.w)*10)/10});
  if(v.s==null)unks.push('s');else if(v.s>c.s+E)fails.push({k:'s',diff:Math.round((v.s-c.s)*10)/10});
  if(v.d==null)unks.push('d');else if(v.d>c.d+E)fails.push({k:'d',diff:Math.round((v.d-c.d)*10)/10});
  if(v.o==null)unks.push('o');else if(v.o!=='없음')fails.push({k:'o'});
  const st=fails.length?'bad':unks.length?'unk':'ok';
  const near=(v.w!=null&&Math.abs(v.w-c.w)<=0.1+E)||(v.s!=null&&Math.abs(v.s-c.s)<=0.3+E&&st==='bad');
  let trust=null;['w','s','d','o'].forEach(k=>{const x=v.src[k];if(x&&(trust==null||TRK[x]<TRK[trust]))trust=x});
  return {id:seg.id,seg,st,fails,unks,near,v,trust,plan:Object.values(v.src).includes('plan')};
}
const KN={w:'폭',s:'경사',d:'단차',o:'장애물'};
function josa(w,pair){const ch=String(w).trim().slice(-1),code=ch.charCodeAt(0);let jong;
  if(code>=0xAC00&&code<=0xD7A3)jong=(code-0xAC00)%28!==0;else jong=/[013678lmnLMN]$/.test(ch);
  const [a,b]=pair.split('/');return w+(jong?a:b)}
function reason(r,c=crit()){
  if(r.st==='ok')return r.near?`기준 근접 · 폭 ${r.v.w.toFixed(1)}m`:`충족 · 폭 ${r.v.w.toFixed(1)}m`;
  if(r.st==='bad'){const a=r.fails.map(f=>f.k==='w'?`폭 −${Math.abs(f.diff).toFixed(1)}m`:f.k==='s'?`경사 +${f.diff.toFixed(1)}%p 초과`:f.k==='d'?`단차 +${f.diff.toFixed(1)}cm 초과`:'장애물 있음');
    return a.join(' · ')+(r.near?' · 기준 근접':'')}
  return r.unks.length>=4?'전부 미확인':r.unks.map(k=>KN[k]).join('·')+' 미확인';
}
const MEMO=new Map();function memoKey(tag,c,mods){return tag+'|'+JSON.stringify(c)+'|'+JSON.stringify(mods)+'|'+JSON.stringify(S.survey)+'|'+SEGS.length+'|'+(SEGS[0]&&SEGS[0].id)+'|'+(SEGS[SEGS.length-1]&&SEGS[SEGS.length-1].id)+'|'+S.dataMode+'|'+S.minLen}
function memo(tag,c,mods,fn){const k=memoKey(tag,c,mods);if(MEMO.has(k))return MEMO.get(k);const v=fn();MEMO.set(k,v);if(MEMO.size>12)MEMO.delete(MEMO.keys().next().value);return v}
function compute(c=crit(),mods=[]){return memo('c',c,mods,()=>compute0(c,mods))}
function compute0(c,mods){
  const res={};SEGS.forEach(s=>res[s.id]=judge(s,c,mods));
  const cnt={ok:0,bad:0,unk:0},rs={w:0,s:0,d:0,o:0};let km=0;const okIds=[];
  SEGS.forEach(s=>{const r=res[s.id];cnt[r.st]++;if(r.st==='ok'){km+=s.len;okIds.push(s.id)}
    if(r.st==='bad')r.fails.forEach(f=>rs[f.k]++)});
  const cs=components(okIds);
  return {res,cnt,rs,km,comps:cs.length,largest:cs.length?Math.max(...cs.map(x=>x.len)):0,cs,okIds};
}
function components(ids){
  const par={};const f=x=>{while((par[x]??=x)!==x){par[x]=par[par[x]];x=par[x]}return x};
  ids.forEach(i=>{const s=BYID[i],a=f(s.a.join(',')),b=f(s.b.join(','));if(a!==b)par[a]=b});
  const g={};ids.forEach(i=>{const k=f(BYID[i].a.join(','));(g[k]??={len:0,ids:[]});g[k].len+=BYID[i].len;g[k].ids.push(i)});
  return Object.values(g);
}
const kmf=m=>(m/1000).toFixed(1);
function neighbors(seg){
  const ends=[seg.a.join(','),seg.b.join(',')];
  return SEGS.filter(o=>o.id!==seg.id&&(ends.includes(o.a.join(','))||ends.includes(o.b.join(','))));
}

/* ---- ui helpers ---- */
const tag=(st,lg)=>`<span class="tag ${st} ${lg?'lg':''}" title="${typeof HELP!=='undefined'?HELP[st]:''}">${ST[st]}</span>`;
const gl=st=>`<span class="gl ${st==='ok'?'':st}"></span>`;
const nearTag=r=>r&&r.near?'<span class="near">기준 근접</span>':'';
let toastT;function toast(msg){if(document.body.classList.contains('brief'))return;const t=$('#toast');t.textContent=msg;t.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('on'),3200)}
function modal(html,after){const m=$('#modal');m.innerHTML=`<div class="dlg">${html}</div>`;m.classList.add('on');if(after)after();m.onclick=e=>{if(e.target===m)closeModal()}}
function closeModal(){$('#modal').classList.remove('on');$('#modal').innerHTML=''}
function applyTheme(){if(typeof applyBase==='function')setTimeout(()=>{try{applyBase(curBase()==='gray')}catch(e){}},0);document.body.dataset.theme=S.theme;document.documentElement.dataset.theme=S.theme;document.documentElement.dataset.size=S.size;
  try{localStorage.setItem('re-theme2',S.theme);localStorage.setItem('re-size',S.size)}catch(e){}}
function fit(){/* 화면을 꽉 채움: 기준 폭 1920(최소 높이 900) 비율로 축소·확대하고 남는 높이/폭은 레이아웃이 늘어나 채운다 */const s=Math.min(innerWidth/1920,innerHeight/900);const f=$('#fit');f.style.width=(innerWidth/s)+'px';f.style.height=(innerHeight/s)+'px';f.style.transform=`scale(${s})`;f.style.left='0px';f.style.top='0px';if(typeof LM!=='undefined'&&LM)LM.resize()}
const fmtV=(v,u,dec=1)=>v==null?'<span style="color:var(--unk)">미확인</span>':`${(+v).toFixed(dec)}<small style="font-size:.7em;color:var(--muted);margin-left:2px">${u}</small>`;
const today='2026.12.13';
let BASE=null;
const KIND={sidewalk:'보도',plaza:'보행자 도로·광장',park:'공원·산책로',trail:'등산로·비포장',steps:'계단·육교',indoor:'실내·지하'};
let EXCL=[];
const inScope=s=>{const sc=S.scope;if(!sc)return true;if(sc.gu)return s.gu===sc.gu;if(sc.bbox){const m=s.geo[Math.floor(s.geo.length/2)],b=sc.bbox;return m[0]>=b[0]&&m[0]<=b[2]&&m[1]>=b[1]&&m[1]<=b[3]}return true};
const isTarget=s=>{const k=s.kind||'sidewalk';return k!=='steps'&&k!=='indoor'&&S.spaceTypes[k]!==false&&inScope(s)};
function applySpace(){const all=DS.segs;setSegs(all.filter(isTarget));EXCL=all.filter(s=>!isTarget(s)&&inScope(s))}
const scopeName=()=>DS.key!=='seoul:all'?DS.name:!S.scope?'서울특별시 전체':S.scope.gu?S.scope.gu:(S.scope.n||'지도 범위');
S.surveyBy={};try{S.surveyBy=JSON.parse(localStorage.getItem('re-surveyBy')||'{}')}catch(e){}
const dsKey=ds=>ds?(ds.kind==='demo'?'demo':(ds.key||'x')):null;
function persistSurvey(){if(DS)S.surveyBy[dsKey(DS)]={survey:S.survey,memos:S.memos,hist:S.extraHist};try{localStorage.setItem('re-surveyBy',JSON.stringify(S.surveyBy))}catch(e){}}
function applyMode(ds){if(ds.kind!=='real')return;ds.segs.forEach(s=>{s.src={};['w','s','d','o'].forEach(k=>{const r=s.rv?s.rv[k]:null;
  if(r!=null){s[k]=r;s.src[k]=s.rsrc[k]}else if(S.dataMode!=='real'&&s.dv&&s.dv[k]!=null){s[k]=s.dv[k];s.src[k]='demo'}else{s[k]=null;s.src[k]=null}})})}
function useDataset(ds){const nw=DS!==ds;if(DS&&nw){persistSurvey();S.scope=null}DS=ds;applyMode(ds);if(nw)S.minLen=ds.kind==='demo'?3000:800;S.site=null;applySpace();
  const sb=S.surveyBy[dsKey(ds)]||{};S.survey=sb.survey||{};S.extraHist=sb.hist||{};S.memos=sb.memos||{};BASE=compute({w:1.2,s:5,d:2.0},[]);S.cart=[];const b=SEGS.find(s=>BASE.res[s.id].st==='bad')||SEGS[0];S.sel=b?b.id:null}

/* provenance helpers */
const pv=src=>`<span class="pv p-${src||'none'}">${src?SRCL[src]:'미확인'}</span>`;
function srcDesc(seg,k,src){
  if(src==='field')return '현장 실측 입력값';
  if(src==='obs')return seg.role==='seoul'?'업로드 파일의 속성값':(k==='w'?'OpenStreetMap 폭 태그 — 지장물을 뺀 유효 폭은 현장 확인 필요':'OpenStreetMap 태그 값');
  if(src==='est')return '고도 API(약 90m 격자)로 계산한 구간 평균 경사 추정값 — 구간 안의 최대 종단경사는 실측 필요';
  if(src==='plan')return '개선 시나리오 계획값 — 실제 확인값 아님';
  if(src==='demo')return '데모용 샘플 데이터 — 실제 구축 시 확보 데이터·현장 실측으로 대체';
  return '미확인 — 현장조사 또는 자료 확보 필요';}
function noteOf(seg){const r=judge(seg),a=[];if(seg.kind&&seg.kind!=='sidewalk')a.push('공간 유형: '+KIND[seg.kind]);
  if(seg.road)a.push('도로에 딸린 보도로, 지도에는 차도 중심선 위치로 근사해 표시');
  if(DS.kind==='demo'&&D.notes&&D.notes[seg.id]&&D.notes[seg.id]!=='특이사항 없음')a.push('[가상 서사] '+D.notes[seg.id]);
  r.fails.forEach(f=>a.push(`${KN[f.k]} ${f.k==='w'?'기준 미달':f.k==='o'?'있음':'기준 초과'} — 원인은 현장 확인 필요${r.v.src[f.k]==='demo'?' (샘플 데이터 기준)':''}`));
  r.unks.forEach(k=>a.push(`${KN[k]} 미확인 — 현장조사 필요`));
  return a.length?a.join(' · '):'특이사항 없음'}
function trustMix(ids,res){const m={real:0,est:0,demo:0};ids.forEach(i=>{const t=res[i].trust,l=BYID[i].len;if(t==='field'||t==='obs')m.real+=l;else if(t==='est')m.est+=l;else m.demo+=l});return m}
function modeLabel(){if(DS.kind==='demo')return ['시연 모드','가상 개념도 · 모든 속성이 가상값'];
  return ['데모 데이터 활용','보행 네트워크·경사는 공개 데이터, 폭·단차·장애물은 샘플 데이터']}
