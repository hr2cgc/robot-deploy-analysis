/* ============ shell / router ============ */
function areaMgr(){const favs=Object.entries(AREAS).filter(([k])=>k.startsWith('fav:')||k.startsWith('file:'));const cur=AREAS[S.areaKey]||{};
  modal(`<h3>분석 지역 관리</h3><p class="sub">자주 검토하는 범위를 이름을 붙여 저장해 두고 다시 엽니다. 이 브라우저에 저장됩니다.</p>
  <div class="f"><label>저장한 분석 지역</label><div style="display:grid;gap:8px">${favs.length?favs.map(([k,a])=>`<div class="fact" style="display:flex;align-items:center;gap:10px"><div style="flex:1;min-width:0"><b>${esc(a.n)}</b>${a.why?`<div class="sub">${esc(a.why)}</div>`:''}</div><button class="btn sm" data-act="openFav" data-arg="${k}">열기</button><button class="btn sm ghost" data-act="delFav" data-arg="${k}">삭제</button></div>`).join(''):'<div class="ph" style="padding:14px">저장한 지역이 없습니다</div>'}</div></div>
  ${DS.kind==='real'&&DS.src!=='seoul'?`<div class="f"><label>현재 분석 범위 저장 · ${esc(cur.n||'')}</label><div style="display:flex;gap:8px"><input class="field" id="favN" placeholder="예: 공영주차장 주변"><button class="btn solid" data-act="saveFavGo">저장</button></div></div>`:''}
  <div class="btns"><button class="btn" data-act="closeModal">닫기</button></div>`)}
const NAV=[['brief','보고 요약','#/brief'],['sites','실증 후보지','#/sites'],['survey','현장 확인','#/survey'],['scenarios','개선 시나리오','#/scenarios'],['reports','리포트','#/reports'],['|'],['analysis','구간 분석','#/analysis',1],['data','데이터·기준','#/data',1],['setup','도입 설정','#/setup',1]];
function route(){const h=(location.hash.slice(1)||'/sites').split('?');const p=h[0].split('/').filter(Boolean).map(x=>{try{return decodeURIComponent(x)}catch(e){return x}});const q=new URLSearchParams(h[1]||'');return {p,q}}
function render(){
  miniReset();
  const {p,q}=route(),pg=p[0]||'sites',$pg=$('#page');
  const map=pg==='analysis'||pg==='sites'||pg==='brief';document.body.classList.toggle('brief',pg==='brief');if(!map){$('#map').style.display='none';$('#lmap').style.display='none'}
  const navKey=({segment:'analysis',compare:'analysis',scenario:'scenarios',report:'reports',states:'analysis',site:'sites',bench:'data'})[pg]||pg;
  $('#navs').innerHTML=NAV.map(n=>n[0]==='|'?'<span class="navsep"></span>':`<a class="${n[0]===navKey?'on':''} ${n[3]?'aux':''}" data-go="${n[2]}">${n[1]}</a>`).join('');
  const mb=$('#modeBadge');if(mb){const ml=modeLabel();mb.className='mbadge'+(DS.kind==='real'&&S.dataMode==='real'?' real':'');mb.innerHTML=`<b>${ml[0]}</b><span>${ml[1]}</span>`;mb.title='눌러서 시연/실데이터 모드 전환'}
  persistSurvey();
  let h;
  switch(pg){
    case 'sites':h=pgSites();break;
    case 'brief':h=pgBrief();break;
    case 'site':h=pgSiteDetail(p[1]);break;
    case 'survey':h=pgSurvey();break;
    case 'analysis':h=pgAnalysis();break;
    case 'segment':h=pgSegment(p[1],q.get('tab'));break;
    case 'compare':h=pgCompare();break;
    case 'scenarios':h=pgScenarios();break;
    case 'scenario':h=pgScenarioDetail(p[1]);break;
    case 'data':h=p[1]?pgDataItem(p[1]):pgData();break;
    case 'bench':h=pgBench();break;
    case 'reports':h=pgReports();break;
    case 'report':h=pgReport(p[1]);break;
    case 'states':h=pgStates();break;
    case 'setup':h=pgSetup();break;
    default:h=notFound('화면');
  }
  $pg.innerHTML=h;$pg.classList.toggle('mapmode',map);const qi=$('#q');if(qi&&SEGS[0])qi.placeholder=`구간 ID 검색 (예: ${SEGS[0].id})`;
  if(pg==='brief'){S._briefFit=null;updBrief()}
  else if(pg==='sites'){S._flySite=null;updSites();const rl=$('#rL');rl.oninput=e=>{S.minLen=+e.target.value;updSites()}}
  else if(map){updAnalysis();const sl=$('#sortSel');sl.onchange=()=>{S.sort=sl.value;updAnalysis()};
    [['rW','w'],['rS','s'],['rD','d']].forEach(([id,k])=>$('#'+id).oninput=e=>{S[k]=parseFloat(e.target.value);updAnalysis()});
    const el=$(`.item[data-id="${S.sel}"]`);el&&el.scrollIntoView({block:'nearest'})}
  if(!map)miniInit();
  const as=$('#addSel');if(as)as.onchange=()=>{if(as.value){S.cart.push(as.value);render()}};
}
const DEMO=DS;
function saveUi(){try{localStorage.setItem('re-ui',JSON.stringify({view:S.view,base:S.base,area:S.areaKey,vkey:S.vkey,dataMode:S.dataMode,pitch:S.pitch,spaceTypes:S.spaceTypes}))}catch(e){}}
function loadUi(){try{const u=JSON.parse(localStorage.getItem('re-ui')||'{}');if(u.view)S.view=u.view;if(u.base)S.base=u.base;if(u.area&&AREAS[u.area]&&!u.area.startsWith('view:'))S.areaKey=u.area;if(u.vkey)S.vkey=u.vkey;if(u.dataMode)S.dataMode=u.dataMode;if(u.pitch!=null)S.pitch=u.pitch;if(u.spaceTypes)S.spaceTypes={...S.spaceTypes,...u.spaceTypes};if(!['basic','street','sat','vw','vws'].includes(S.base))S.base='basic'}catch(e){}}
function pill(html,kind){const p=$('#loadpill');if(!p)return;if(!html){p.style.display='none';return}p.className='lp '+(kind||'');p.innerHTML=html;p.style.display='flex'}
async function flow(key,force,noNav){
  const tok=++S._loadTok,t0=Date.now();
  if(!noNav&&!['analysis','sites'].includes(route().p[0]))location.hash='#/sites';
  let step='보도 데이터 받는 중';const sec=()=>Math.round((Date.now()-t0)/1000);
  const draw=()=>{if(tok!==S._loadTok)return;pill(`<span class="spin sm"></span><b>${esc(AREAS[key].n)}</b><span>${step}</span><span class="mono">${sec()}초</span><button class="btn sm ghost" data-act="cancelLoad">취소</button>`)};
  const timer=setInterval(draw,1000);draw();
  const onStep=(k,ds,d,n)=>{if(k==='demprog'){if(DS===ds)pill(`<span class="spin sm"></span><span>경사 추정 반영 중</span><span class="mono">${d}/${n}</span>`,'quiet')}
    if(k==='demfail'&&DS===ds){pill(null);toast('고도 자료를 받지 못해 경사는 '+(S.dataMode==='real'?'미확인':'가상값')+'으로 둡니다')}
    if(k==='dem'&&DS===ds){persistSurvey();applyMode(ds);BASE=compute({w:1.2,s:5,d:2.0},[]);render();pill(null)}};
  try{const ds=await loadArea(key,force,onStep);clearInterval(timer);if(tok!==S._loadTok)return;pill(null);S.view='map';useDataset(ds);render();initLeaflet();applyBase();fitData();positionCallout();
    if(!ds.dem&&!ds.embedded)pill(`<span class="spin sm"></span><span>경사 추정 반영 중</span>`,'quiet');
    if(ds.segs.length>=7999)toast('구간이 많아 중심에서 가까운 8,000개만 분석했습니다')}
  catch(e){clearInterval(timer);if(tok!==S._loadTok)return;
    pill(`<b style="color:var(--bad)">실제 지도 데이터를 불러오지 못했습니다</b><span>${esc(e.message||'네트워크 오류')}</span><button class="btn sm" data-act="retry">다시 시도</button><button class="btn sm ghost" data-act="cancelLoad">닫기</button>`,'err')}}
async function makeReportFile(){
  const areas=Object.values(REAL).filter(d=>d&&d.kind==='real'&&d.segs&&d.segs.length);
  if(!areas.length){toast('먼저 ‘실제 지도’에서 보고할 지역을 한 번 불러와 주세요');return}
  persistSurvey();
  const pack={v:1,start:'brief',made:today,first:DS.kind==='real'?DS.key:areas[0].key,base:S.base,
    areas:areas.map(d=>({key:d.key,name:d.name,area:d.area,dem:d.dem,at:d.at,segs:d.segs.map(s=>({id:s.id,a:s.a,b:s.b,len:s.len,geo:s.geo,role:s.role,org:s.org,p:s.p,rv:s.rv,rsrc:s.rsrc,dv:s.dv,osm:s.osm,road:!!s.road,name:s.name}))})),
    surveyBy:Object.fromEntries(areas.map(d=>[d.key,S.surveyBy[d.key]]).filter(x=>x[1]))};
  const OPEN='<scr'+'ipt id="emb'+'ed">wind'+'ow.EMBED=',CLOSE='</scr'+'ipt>';
  let html=SOURCE_HTML;const i0=html.indexOf(OPEN),hd=html.indexOf('</he'+'ad>');if(i0>=0&&i0<hd){const i1=html.indexOf(CLOSE,i0);html=html.slice(0,i0)+html.slice(i1+CLOSE.length)}
  const js=OPEN+JSON.stringify(pack).replace(/</g,'\\u003c')+';'+CLOSE;
  const h2=html.indexOf('</he'+'ad>');html=html.slice(0,h2)+js+html.slice(h2);
  const b=new Blob([html],{type:'text/html'}),a=document.createElement('a');a.href=URL.createObjectURL(b);
  a.download=`robot-env-report-${(areas.find(d=>d.key===pack.first)||areas[0]).name.replace(/[^0-9A-Za-z가-힣_-]+/g,'_')}.html`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},800);
  toast(`보고용 파일을 저장했습니다 · 지역 ${areas.length}곳 내장 · 이 파일은 열자마자 바로 뜹니다`)}
const ACT={
  select:id=>selectSeg(id),
  layer:k=>{S.layers[k]=!S.layers[k];$$('#maplegend .lyr').forEach(e=>{const kk=e.dataset.arg;e.setAttribute('aria-checked',S.layers[kk]);e.querySelector('.cb').classList.toggle('on',S.layers[kk])});updAnalysis()},
  filter:k=>{S.filter=k;updAnalysis()},
  cart:id=>{const i=S.cart.indexOf(id);if(i>=0)S.cart.splice(i,1);else if(S.cart.length>=3){toast('비교는 최대 3개 구간까지 담을 수 있습니다');return}else S.cart.push(id);
    if(route().p[0]==='analysis')updAnalysis();else render()},
  preset:k=>{const p=PRESETS[k];S.w=p.w;S.s=p.s;S.d=p.d;updAnalysis()},
  reset:()=>{ACT.preset('snow');S.filter='all';S.scenOn=false;updAnalysis()},
  scenOn:()=>{S.scenOn=!S.scenOn;updAnalysis()},
  scenToggle:k=>{S.scen[k]=!S.scen[k];render()},
  scenOnGo:()=>{S.scenOn=true},
  goReport:()=>{S.scenOn=true;newReportModal()},
  survey:id=>surveyModal(id),surveySave:id=>surveySave(id),
  memo:id=>{const v=$('#memoIn').value.trim();if(!v){toast('메모 내용을 입력해 주세요');return}(S.memos[id]??=[]).unshift([today,v]);render()},
  closeModal:()=>closeModal(),
  newReport:()=>newReportModal(),
  mkReport:()=>{const n=15+S.reports.length,id='RPT-2026-0'+String(n).padStart(2,'0');const pk=S.preset;
    const r={id,title:$('#rTitle').value||'실증 후보지 검토',date:today,by:'담당자(가상)'};
    r.snap=mkSnap({crit:crit(),critName:pk==='custom'?'사용자 조정 운행조건':PRESETS[pk].name+' 로봇 예시 운행조건',mods:mapMods(),minLen:S.minLen,date:today,focus:S.site});
    S.reports.unshift(r);closeModal();location.hash='#/report/'+id;toast(id+' 리포트를 만들었습니다')},
  print:()=>{try{window.print()}catch(e){toast('브라우저 인쇄 기능으로 PDF 저장을 선택해 주세요')}},
  toast:m=>toast(m),
  theme:k=>{S.theme=k;applyTheme();$('#pop').innerHTML=popHTML();const {p}=route();if(p[0]==='analysis')updAnalysis()},
  size:k=>{S.size=k;applyTheme();$('#pop').innerHTML=popHTML()},
  step:n=>{S.setup.step=+n;render()},setOrg:k=>{S.setup.org=k;render()},setGoal:k=>{S.setup.goal=k;render()},
  preset2:k=>{const p=PRESETS[k];S.w=p.w;S.s=p.s;S.d=p.d;S.preset=k;render()},
  tplCsv:()=>dl('robot-env-survey-template.csv',tplCSV()),
  assumedCsv:()=>dl('robot-env-assumed-data.csv',assumedCSV()),
  csvApply:()=>{const c=S.setup.csv;if(!c||!c.ok)return;let n=0;c.ok.forEach(x=>{S.survey[x.id]=Object.assign({},S.survey[x.id],x.rec,{date:today,note:x.rec.note||'CSV 업로드'});(S.extraHist[x.id]??=[]).push([today,'CSV 업로드로 값 반영']);n++});c.applied=true;toast(n+'개 구간에 조사 값을 반영했습니다');render()},
  viewArea:()=>{if(!LM){toast('실제 지도에서만 쓸 수 있습니다');return}const b=LM.getBounds(),s=b.getSouth(),w=b.getWest(),n=b.getNorth(),e=b.getEast(),c=[(s+n)/2,(w+e)/2];
    if(DS.key==='seoul:all'){S.scope={bbox:[s,w,n,e],n:'지도 범위'};S.areaKey='view:'+c.map(x=>x.toFixed(4)).join(',');AREAS[S.areaKey]={n:'지도 범위',c,gu:'',bbox:[s,w,n,e]};applySpace();BASE=compute({w:1.2,s:5,d:2.0},[]);S.site=null;render();return}
    const km2=hav([s,w],[n,w])/1000*hav([c[0],w],[c[0],e])/1000;if(km2>40){toast(`화면 범위가 ${km2.toFixed(0)}km²로 넓습니다. 확대하거나 자치구 단위로 분석해 주세요.`);return}
    const key='view:'+c.map(x=>x.toFixed(4)).join(',');AREAS[key]={n:'지정 영역',c,gu:'',bbox:[s,w,n,e]};S.areaKey=key;flow(key)},
  saveFav:()=>{const a=AREAS[S.areaKey];if(!a)return;modal(`<h3>관심 지역으로 저장</h3><p class="sub">현재 분석 범위(${esc(a.n)})를 이름을 붙여 저장합니다. 이 브라우저에 저장됩니다.</p><div class="f"><label>이름</label><input class="field" id="favN" value="${esc(a.n==='지정 영역'?'':a.n)}" placeholder="예: 공영주차장 주변"></div><div class="btns"><button class="btn" data-act="closeModal">취소</button><button class="btn solid" data-act="saveFavGo">저장</button></div>`)},
  saveFavGo:()=>{const n=$('#favN').value.trim();if(!n){toast('이름을 입력해 주세요');return}const a=AREAS[S.areaKey],k='fav:'+Date.now();AREAS[k]={...a,n};if(REAL[S.areaKey])REAL[k]={...REAL[S.areaKey],key:k,name:n};S.areaKey=k;DS.name=n;DS.area={...DS.area,n};saveFavs();saveUi();closeModal();toast(`‘${n}’을(를) 관심 지역으로 저장했습니다`.replace('을(를)',/[가-힣]$/.test(n)&&(n.charCodeAt(n.length-1)-0xAC00)%28?'을':'를'));render()},
  view:v=>{if(v==='iso'){S._loadTok++;S.view='iso';useDataset(DEMO);saveUi();render()}else flow(S.areaKey)},
  area:k=>{const st=REAL['seoul:all'];
    if(st&&(k==='scope:all'||k.startsWith('gu:')||(AREAS[k]&&AREAS[k].bbox&&k.startsWith('fav:')))){
      if(DS!==st)useDataset(st);S.scope=k==='scope:all'?null:k.startsWith('gu:')?{gu:k.slice(3)}:{bbox:AREAS[k].bbox,n:AREAS[k].n};
      S.areaKey=k;saveUi();persistSurvey();applySpace();BASE=compute({w:1.2,s:5,d:2.0},[]);S.site=null;S.view='map';if(!['analysis','sites'].includes(route().p[0]))location.hash='#/sites';render();initLeaflet();applyBase();fitData();return}
    S.areaKey=k;saveUi();flow(k)},
  base:k=>{S.base=k;saveUi();applyBase();ctlRender()},
  zoom:n=>{if(!LM)return;if(n==='0')fitData();else LM.zoomTo(LM.getZoom()+(+n),{duration:250})},
  pitch3:v=>{S.pitch=v==='3'?55:0;saveUi();if(LM)LM.easeTo({pitch:S.pitch,bearing:S.pitch?-25:0,duration:600});ctlRender()},
  spaceType:k=>{S.spaceTypes[k]=!S.spaceTypes[k];saveUi();persistSurvey();applySpace();BASE=compute({w:1.2,s:5,d:2.0},[]);S.site=null;render()},
  areaMgr:()=>areaMgr(),
  delFav:k=>{delete AREAS[k];try{const d=JSON.parse(localStorage.getItem('re-favs-del')||'[]');d.push(k);localStorage.setItem('re-favs-del',JSON.stringify(d))}catch(e){}saveFavs();areaMgr();ctlRender()},
  openFav:k=>{closeModal();ACT.area(k)},
  pitch:()=>{if(!LM)return;S.pitch=LM.getPitch()>10?0:55;LM.easeTo({pitch:S.pitch,bearing:S.pitch?-25:0,duration:600})},
  retry:()=>flow(S.areaKey,true),
  skipBoot:()=>{S.view='iso';useDataset(DEMO);$('#boot').style.display='none';render()},
  vkey:()=>{S.vkey=($('#vkey').value||'').trim();saveUi();if(S.vkey)S.base='vw';applyBase();toast(S.vkey?'VWorld 키를 적용했습니다 (도메인 등록 필요)':'VWorld 키를 지웠습니다');$('#pop').innerHTML=popHTML();if(route().p[0]==='analysis')updAnalysis()},
  presetS:k=>{const p=PRESETS[k];S.w=p.w;S.s=p.s;S.d=p.d;updSites()},
  minLen:v=>{S.minLen=+v;updSites()},
  scenOnS:()=>{S.scenOn=!S.scenOn;updSites()},
  pickSite:rid=>pickSite(rid),
  siteOnMap:rid=>{S.site=rid;location.hash='#/sites'},
  siteReport:rid=>{if(rid)S.site=rid;newReportModal()},
  goScen:()=>{location.hash='#/scenarios'},goSetup2:()=>{S.setup.step=2;location.hash='#/setup'},
  surveyCsv:()=>dl('robot-env-survey-list.csv',surveyCSV()),
  goUpload:()=>{S.setup.step=3;location.hash='#/setup'},
  cancelLoad:()=>{S._loadTok++;pill(null);if(S.view!=='map'||DS.kind==='demo'){S.view='iso';render()}},
  reportFile:()=>makeReportFile(),
  openBrief:()=>{$('#pop').classList.remove('on');location.hash='#/brief'},
  dataMode:()=>{if(DS.kind==='demo'){toast('3D 개념도는 시연용 가상 데이터입니다. 실제 지도에서 시연/실데이터 모드를 바꿀 수 있습니다');return}
    persistSurvey();S.dataMode=S.dataMode==='real'?'demo':'real';saveUi();useDataset(DS);render();
    toast(S.dataMode==='real'?'실데이터 모드: 확보·추정 값만 쓰고 없는 값은 미확인으로 둡니다':'시연 모드: 없는 속성은 가상값으로 채워 기능을 보여줍니다')},
  exportDS:()=>{if(DS.kind==='demo'){toast('개념도 데이터는 파일에 이미 들어 있습니다. 실제 지도 지역을 불러온 뒤 내보내세요');return}
    const o={type:'robot-env-dataset',v:5,key:DS.key,name:DS.name,area:DS.area,src:DS.src||'osm',at:DS.at,dem:DS.dem,file:DS.file||'',total:DS.total||0,used:DS.used||null,segs:DS.segs.map(s=>({id:s.id,a:s.a,b:s.b,len:s.len,geo:s.geo,role:s.role,org:s.org,p:s.p,rv:s.rv,rsrc:s.rsrc,dv:s.dv,osm:s.osm,road:!!s.road,name:s.name}))};
    const b=new Blob([JSON.stringify(o)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`robot-env-${(DS.name||'area').replace(/[^0-9A-Za-z가-힣_-]+/g,'_')}.json`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);
    toast('보고용으로 이 파일을 보관해 두면 인터넷 없이도 같은 지역을 바로 열 수 있습니다(배경 지도는 인터넷 필요)')},
  closePop:()=>$('#pop').classList.remove('on')
};
async function boot(){
  seedSnaps();
  document.body.insertAdjacentHTML('afterbegin',GLOBAL_DEFS);
  applyTheme();fit();addEventListener('resize',fit);
  $('#pop').innerHTML=popHTML();
  addEventListener('hashchange',()=>{render();$('#pop').classList.remove('on')});
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-act],[data-go]');
    const g=e.target.closest('g[data-id]');
    if(!t&&g&&$('#map').contains(g)){selectSeg(g.dataset.id,true);return}
    if(!t)return;
    if(t.dataset.act){e.stopPropagation&&0;const a=ACT[t.dataset.act];a&&a(t.dataset.arg)}
    if(t.dataset.go&&!(t.dataset.act&&t.dataset.act==='cart')){if(location.hash!==t.dataset.go)location.hash=t.dataset.go;else render()}
  });
  $('#settingsBtn').onclick=e=>{e.stopPropagation();$('#pop').classList.toggle('on')};
  $('#pop').onclick=e=>e.stopPropagation();
  document.addEventListener('click',e=>{if(!e.target.closest('#settingsBtn')&&!e.target.closest('#pop')&&!e.target.closest('[data-act="theme"]'))$('#pop').classList.remove('on')});
  const si=$('#q');
  si.addEventListener('keydown',e=>{if(e.key==='Enter'){const id=si.value.trim().toUpperCase();if(BYID[id]){S.sel=id;location.hash='#/analysis';render();si.value='';si.blur()}else toast(`‘${si.value}’ 구간을 찾을 수 없습니다 (예: ${SEGS[0]?SEGS[0].id:'B-07'})`)}});
  addEventListener('keydown',e=>{if(e.key==='/'&&document.activeElement!==si&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)){e.preventDefault();si.focus()}if(e.key==='Escape'&&route().p[0]==='brief'){location.hash='#/sites';return}if(e.key==='Escape'){closeModal();$('#pop').classList.remove('on')}});
  document.addEventListener('change',e=>{
    if(e.target.dataset&&e.target.dataset.sel==='area'&&e.target.value){ACT.area(e.target.value);return}
    if(e.target.dataset&&e.target.dataset.sel==='base'){S.base=e.target.value;saveUi();applyBase();return}
    if(e.target.id==='netIn'&&e.target.files[0]){const f=e.target.files[0],rd=new FileReader();toast('네트워크 파일을 읽는 중… ('+(f.size/1048576).toFixed(1)+'MB)');
      rd.onload=async()=>{try{const ds=await loadNetworkFile(String(rd.result),f.name);S.view='map';useDataset(ds);toast(f.name+'에서 '+ds.segs.length+'개 구간을 만들었습니다');location.hash='#/sites';render();initLeaflet();applyBase();fitData()}catch(err){toast('불러오지 못했습니다: '+err.message)}};rd.readAsText(f)}
    if(e.target.id==='dsIn'&&e.target.files[0]){const f=e.target.files[0],rd=new FileReader();rd.onload=()=>{try{const o=JSON.parse(String(rd.result));if(o.type!=='robot-env-dataset'||!Array.isArray(o.segs)||!o.segs.length)throw new Error('이 서비스에서 내보낸 지역 데이터 파일이 아닙니다');
        const key=o.key&&!String(o.key).startsWith('view:')?o.key:'file:'+Date.now();if(!AREAS[key])AREAS[key]={...(o.area||{}),n:o.area&&o.area.n||o.name,c:o.area&&o.area.c||o.segs[0].geo[0]};
        o.segs.forEach(s=>{s.w=s.s=s.d=s.o=null;s.src={}});const ds={kind:'real',key,area:AREAS[key],name:o.name,segs:o.segs,notes:{},scen:{},dem:o.dem,at:o.at,src:o.src,file:o.file,total:o.total,used:o.used};
        REAL[key]=ds;S._loadTok++;S.areaKey=key;S.view='map';useDataset(ds);location.hash='#/sites';render();initLeaflet();applyBase();fitData();toast(`${o.name} 데이터를 불러왔습니다 (${o.segs.length.toLocaleString()}개 구간)`)}catch(err){toast('불러오지 못했습니다: '+err.message)}};rd.readAsText(f)}
    if(e.target.id==='csvIn'&&e.target.files[0]){const f=e.target.files[0],rd=new FileReader();rd.onload=()=>{S.setup.csv=analyzeCSV(String(rd.result),f.name);render()};rd.readAsText(f)}
    if(e.target.dataset&&e.target.dataset.bind){const k=e.target.dataset.bind,v=parseFloat(e.target.value);if(!isNaN(v)){S[k]=v;S.preset=['snow','patrol','clean'].find(p=>PRESETS[p].w===S.w&&PRESETS[p].s===S.s&&PRESETS[p].d===S.d)||'custom';render()}}});
  $('#brand').onclick=()=>{location.hash='#/sites'};
  loadUi();
  const emb=embedded();
  if(emb.length){try{Object.entries(window.EMBED.surveyBy||{}).forEach(([k,v])=>{if(!S.surveyBy[k])S.surveyBy[k]=v})}catch(e){}
    S.areaKey=AREAS[S.areaKey]&&emb.some(o=>o.key===S.areaKey)?S.areaKey:window.EMBED.first||emb[0].key;if(window.EMBED.base)S.base=window.EMBED.base;
    const ds=await loadArea(S.areaKey);S.view='map';useDataset(ds);$('#boot').style.display='none';if(!location.hash)location.hash=window.EMBED.start==='brief'?'#/brief':'#/sites';render();initLeaflet();applyBase();fitData();return}
  if(canStatic()){if(!location.hash)history.replaceState(null,'','#/brief');S.view='iso';useDataset(DEMO);$('#boot').style.display='none';render();const tok=++S._loadTok;
    try{const ds=await loadSeoul((d,n)=>{if(tok===S._loadTok)pill(`<span class="spin sm"></span><b>서울 25개 구 데이터</b><span class="mono">${d}/${n}</span>`)});
      if(tok===S._loadTok){pill(null);S.view='map';useDataset(ds);S.scope=null;S.areaKey='scope:all';applySpace();BASE=compute({w:1.2,s:5,d:2.0},[]);if(!location.hash)location.hash='#/brief';render();initLeaflet();applyBase();fitData()}
      return}catch(e){pill(null);S.staticFailed=true;if(route().p[0]==='brief')render()}}
  const wantMap=S.view==='map';S.view='iso';useDataset(DEMO);$('#boot').style.display='none';render();
  if(wantMap)flow(S.areaKey,false,true);
  else setTimeout(()=>{loadArea(S.areaKey).catch(()=>{})},1500);
}
