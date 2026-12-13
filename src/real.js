/* ============ real map: OSM data + Leaflet ============ */
const GU=[['종로구',37.5735,126.979],['중구',37.5641,126.9979],['용산구',37.5326,126.9905],['성동구',37.5634,127.0369],['광진구',37.5385,127.0823],['동대문구',37.5744,127.0396],['중랑구',37.6063,127.0927],['성북구',37.5894,127.0167],['강북구',37.6396,127.0257],['도봉구',37.6688,127.0471],['노원구',37.6542,127.0568],['은평구',37.6027,126.9291],['서대문구',37.5791,126.9368],['마포구',37.5663,126.9019],['양천구',37.517,126.8664],['강서구',37.5509,126.8495],['구로구',37.4954,126.8874],['금천구',37.4569,126.8955],['영등포구',37.5264,126.8962],['동작구',37.5124,126.9393],['관악구',37.4784,126.9516],['서초구',37.4837,127.0324],['강남구',37.5172,127.0473],['송파구',37.5145,127.1059],['강동구',37.5301,127.1238]];
const AREAS={'fav:cgc':{n:'청계천 산책로 일대',c:[37.5694,126.9925],gu:'종로구·중구',bbox:[37.5655,126.9760,37.5735,127.0120],fav:1,why:'서울시설공단–한양대 AI 제설로봇 협약 실증 검토 대상'}};
GU.forEach(([n,a,b])=>AREAS['gu:'+n]={n,c:[a,b],gu:n,admin:n,bbox:[a-.035,b-.045,a+.035,b+.045]});
try{const f=JSON.parse(localStorage.getItem('re-favs')||'{}');Object.assign(AREAS,f);JSON.parse(localStorage.getItem('re-favs-del')||'[]').forEach(k=>delete AREAS[k])}catch(e){}
function saveFavs(){try{const f={};Object.entries(AREAS).forEach(([k,a])=>{if(k.startsWith('fav:')&&!a.fav)f[k]=a});localStorage.setItem('re-favs',JSON.stringify(f))}catch(e){}}
const OVP=['https://overpass-api.de/api/interpreter','https://overpass.kumi.systems/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
function hash32(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hav(a,b){const R=6371000,t=Math.PI/180,dl=(b[0]-a[0])*t,dn=(b[1]-a[1])*t,x=Math.sin(dl/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
function plen(g){let s=0;for(let i=1;i<g.length;i++)s+=hav(g[i-1],g[i]);return s}
async function fetchJSON(url,opt,ms=25000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(url,{...opt,signal:c.signal});if(!r.ok)throw new Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
const WAYQ=bb=>`way["highway"="steps"]["indoor"!~"."]${bb};way["highway"~"^(footway|pedestrian|path)$"]["footway"!~"^(crossing|access_aisle)$"]["indoor"!~"."]["tunnel"!~"."]${bb};way["highway"~"^(primary|secondary|tertiary|unclassified|residential|living_street)$"]["sidewalk"~"^(both|left|right|yes)$"]["tunnel"!~"."]${bb};`;
async function ovq(q,ms=35000){let err;for(const u of OVP.slice(0,2)){try{return await fetchJSON(u,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)},ms)}catch(e){err=e.name==='AbortError'?new Error('응답 시간 초과'):e}}throw err||new Error('overpass')}
async function overpass(area){
  if(area.admin){try{const j=await ovq(`[out:json][timeout:110];area["name"="서울특별시"]["admin_level"="4"]->.s;rel(area.s)["boundary"="administrative"]["admin_level"="6"]["name"="${area.admin}"];map_to_area->.a;(${WAYQ('(area.a)')});out geom;`,70000);if(j.elements&&j.elements.length){j._range='admin';return j}}catch(e){}}
  const b=area.bbox||[area.c[0]-.005,area.c[1]-.0063,area.c[0]+.005,area.c[1]+.0063];
  const j=await ovq(`[out:json][timeout:90];(${WAYQ(`(${b.join(',')})`)});out geom;`);j._range=area.admin?'admin-fallback':'bbox';return j}
const SURF={asphalt:'아스팔트',paved:'포장(종류 미상)',concrete:'콘크리트',paving_stones:'블록',sett:'블록',concrete_plates:'콘크리트',unhewn_cobblestone:'자갈'};
const UNPAVED=/^(unpaved|dirt|earth|ground|gravel|fine_gravel|grass|mud|sand|wood|woodchips|compacted|pebblestone|rock)$/;
function spaceKind(t){const h=t.highway||'',nm=(t.name||'')+(t['name:ko']||'');
  if(h==='steps')return 'steps';
  if(!/^(footway|pedestrian|path)$/.test(h))return 'sidewalk';
  if(t.footway==='sidewalk')return 'sidewalk';
  if(t.sac_scale||t.trail_visibility||UNPAVED.test(t.surface||'')||/둘레길|등산|숲길|탐방로|산책로\s*\(흙|오솔길/.test(nm))return 'trail';
  if(h==='pedestrian')return 'plaza';
  return 'park'}
function demoFill(seed){const r=rng(hash32(seed)),u=r();const w=u<.22?+(0.8+r()*0.39).toFixed(1):+(1.2+r()*1.3).toFixed(1),s=+(r()*r()*7).toFixed(1);
  let d=null,o=null;if(r()>=.28)d=r()<.18?+(2.1+r()*1.0).toFixed(1):+(0.4+r()*1.6).toFixed(1);if(r()>=.22)o=r()<.12?'있음':'없음';return {w,s,d,o}}
function buildFromOSM(js,area){
  const ways=(js.elements||[]).filter(e=>e.type==='way'&&e.geometry&&e.nodes&&e.geometry.length===e.nodes.length&&e.nodes.length>1);
  const cnt={};ways.forEach(w=>w.nodes.forEach(n=>cnt[n]=(cnt[n]||0)+1));
  const pieces=[];
  ways.forEach(w=>{let st=0;for(let i=1;i<w.nodes.length;i++){if(i===w.nodes.length-1||cnt[w.nodes[i]]>1){
    const ids=w.nodes.slice(st,i+1),g=w.geometry.slice(st,i+1).map(p=>[p.lat,p.lon]);const len=plen(g);
    if(len>0.3)pieces.push({w,ids,g,len});st=i}}});
  const dist=p=>{const m=p.g[Math.floor(p.g.length/2)];return hav(m,area.c)};
  pieces.sort((a,b)=>dist(a)-dist(b));
  const keep=pieces.slice(0,8000);
  keep.sort((a,b)=>b.g[0][0]-a.g[0][0]||a.g[0][1]-b.g[0][1]);
  const segs=keep.map((p,i)=>{const t=p.w.tags||{};const id='R-'+String(i+1).padStart(keep.length>999?4:3,'0');const road=!/^(footway|pedestrian|path)$/.test(t.highway||'');
    const rv={w:null,s:null,d:null,o:null},rsrc={};
    const w=parseFloat(String((road?(t['sidewalk:width']||t['sidewalk:both:width']||t['sidewalk:left:width']||t['sidewalk:right:width']):(t.width||t.est_width))||'').replace(',','.'));
    if(w>0.3&&w<10){rv.w=+w.toFixed(1);rsrc.w='obs'}
    if(t.incline){const m=String(t.incline).match(/-?\d+(\.\d+)?/);if(m&&/%/.test(t.incline)){rv.s=Math.abs(+m[0]);rsrc.s='obs'}}
    return {id,a:['n'+p.ids[0]],b:['n'+p.ids[p.ids.length-1]],len:Math.max(1,Math.round(p.len)),geo:p.g,role:'osm',org:'관리기관 미확인',p:SURF[t.surface]||'미확인',
      w:null,s:null,d:null,o:null,rv,rsrc,dv:demoFill(p.w.id+':'+p.ids[0]),src:{},osm:p.w.id,road,kind:spaceKind(t),name:t.name||t['name:ko']||''}});
  return segs}
async function addElevation(segs,onProg){
  const pts={};segs.forEach(s=>{pts[s.a[0]]=s.geo[0];pts[s.b[0]]=s.geo[s.geo.length-1]});
  const ids=Object.keys(pts),el={},chunks=[];for(let i=0;i<ids.length;i+=100)chunks.push(ids.slice(i,i+100));
  if(chunks.length>60)throw new Error('too many');
  let done=0,next=0;const worker=async()=>{while(next<chunks.length){const ch=chunks[next++];
    const j=await fetchJSON('https://api.open-meteo.com/v1/elevation?latitude='+ch.map(k=>pts[k][0].toFixed(5)).join(',')+'&longitude='+ch.map(k=>pts[k][1].toFixed(5)).join(','),{},15000);
    ch.forEach((k,x)=>el[k]=j.elevation[x]);done++;onProg&&onProg(done,chunks.length)}};
  await Promise.all([worker(),worker(),worker(),worker()]);
  segs.forEach(s=>{if(s.rv&&s.rv.s!=null)return;const a=el[s.a[0]],b=el[s.b[0]];if(a==null||b==null)return;s.rv.s=+(Math.abs(a-b)/Math.max(s.len,1)*100).toFixed(1);s.rsrc.s='est'});
  return true}
function mkNotes(segs){const n={};const DS_=["맨홀 뚜껑 주변 노면이 가라앉음","경계석과 차도 접합부가 들뜸","횡단보도 턱낮춤 접합부 시공 불량","도로 점용 공사 복구 후 단차 발생","가로수 뿌리 융기로 블록이 솟음"],OB=["볼라드 간격이 좁아 통과 불가","상가 앞 임시 적치물(동절기)","공사 가림막이 보도 일부 점유","전신주·지장물이 통로를 막음","제설 눈더미 적치"],WD=["가로수 보호판과 노상 시설물로 유효 폭이 줄어듦","상가 간판·입간판이 보도를 점용","설계 폭 대비 가로등·표지판 점용"];
  segs.forEach((s,i)=>{const a=[];if(s.road)a.push('도로에 딸린 보도(차도 중심선으로 위치 근사)');if(s.src.w==='osm')a.push('폭은 OSM 태그의 실제 값');if(s.w<1.2)a.push(WD[i%3]);if(s.s>5)a.push('경사가 기준을 넘는 구간');if(s.d!=null&&s.d>2)a.push(DS_[i%5]);if(s.o==='있음')a.push(OB[i%5]);
    if(s.d==null||s.o==null)a.push('단차·장애물 현장조사 전');n[s.id]=a.length?a.join(' · '):'특이사항 없음'});return n}
function mkScen(segs){const t={width:[],step:[],slope:[],obstacle:[]};segs.forEach(s=>{if(s.w!=null&&s.w<1.2)t.width.push(s.id);if(s.d==null||s.d>2)t.step.push(s.id);if(s.s!=null&&s.s>5)t.slope.push(s.id);if(s.o==='있음')t.obstacle.push(s.id)});return t}
const REAL={};let loadingKey=null;
/* 캐시: IndexedDB(큰 지역도 저장) → 실패 시 localStorage */
const IDB={db:null,async open(){if(this.db)return this.db;return this.db=await new Promise((res,rej)=>{try{const q=indexedDB.open('robot-env',1);q.onupgradeneeded=()=>q.result.createObjectStore('areas');q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}catch(e){rej(e)}})},
  async get(k){try{const d=await this.open();return await new Promise(r=>{const t=d.transaction('areas').objectStore('areas').get(k);t.onsuccess=()=>r(t.result||null);t.onerror=()=>r(null)})}catch(e){try{const c=localStorage.getItem('re-osm-'+k);return c?JSON.parse(c):null}catch(e2){return null}}},
  async set(k,v){try{const d=await this.open();await new Promise(r=>{const t=d.transaction('areas','readwrite').objectStore('areas').put(v,k);t.onsuccess=r;t.onerror=r})}catch(e){try{localStorage.setItem('re-osm-'+k,JSON.stringify(v))}catch(e2){}}}};
const embedded=()=>window.EMBED&&Array.isArray(window.EMBED.areas)?window.EMBED.areas:[];
embedded().forEach(o=>{if(!AREAS[o.key])AREAS[o.key]={...(o.area||{}),n:(o.area&&o.area.n)||o.name,c:(o.area&&o.area.c)||o.segs[0].geo[0],fav:1,why:'보고용 파일에 내장된 지역'}});
async function loadArea(key,force,onStep){
  const area=AREAS[key];if(!area)throw new Error('지역을 찾을 수 없습니다');if(REAL[key]&&!force){return REAL[key]}
  const emb=embedded().find(o=>o.key===key);if(emb&&!force){const ds=mkDS(key,emb.segs,emb.dem,emb.at);ds.embedded=true;ds.range=emb.range;REAL[key]=ds;return ds}
  if(!force){const o=await IDB.get(key);if(o&&o.v===6&&o.segs&&o.segs.length){const ds=mkDS(key,o.segs,o.dem,o.at);ds.range=o.range;REAL[key]=ds;
    if(!o.dem){addElevation(ds.segs).then(()=>{ds.dem=true;IDB.set(key,{v:6,segs:ds.segs,dem:true,at:o.at,range:o.range});onStep&&onStep('dem',ds)}).catch(()=>onStep&&onStep('demfail',ds))}return ds}}
  onStep&&onStep('osm');
  const js=await overpass(area);const segs=buildFromOSM(js,area);const range=js._range;if(segs.length<5)throw new Error('보도 데이터가 부족합니다 ('+segs.length+'개)');
  const at=new Date().toISOString().slice(0,10).replace(/-/g,'.');
  const ds=mkDS(key,segs,false,at);ds.range=range;REAL[key]=ds;
  /* 지도는 바로 띄우고, 경사(고도 추정)는 뒤에서 채움 */
  addElevation(segs,(d,n)=>onStep&&onStep('demprog',ds,d,n)).then(()=>{ds.dem=true;if(!key.startsWith('view:'))IDB.set(key,{v:6,segs,dem:true,at,range});onStep&&onStep('dem',ds)})
    .catch(()=>{if(!key.startsWith('view:'))IDB.set(key,{v:6,segs,dem:false,at,range});onStep&&onStep('demfail',ds)});
  return ds}
function mkDS(key,segs,dem,at){return {kind:'real',key,area:AREAS[key],name:AREAS[key].n+(AREAS[key].admin||/일대$/.test(AREAS[key].n)?'':' 일대'),segs,notes:{},scen:{},dem,at,src:'osm'}}
function flatThumb(seg,st,W,H){const b=[1e9,1e9,-1e9,-1e9];SEGS.forEach(s=>s.geo.forEach(p=>{b[0]=Math.min(b[0],p[0]);b[1]=Math.min(b[1],p[1]);b[2]=Math.max(b[2],p[0]);b[3]=Math.max(b[3],p[1])}));
  const cl=Math.cos(b[0]*Math.PI/180),sx=(W-20)/((b[3]-b[1])*cl||1),sy=(H-20)/((b[2]-b[0])||1),k=Math.min(sx,sy);
  const P=p=>[10+(p[1]-b[1])*cl*k,H-10-(p[0]-b[0])*k];const pl=g=>g.map(p=>P(p).map(x=>x.toFixed(1)).join(',')).join(' ');
  let s='';SEGS.forEach(x=>{s+=`<polyline points="${pl(x.geo)}" fill="none" stroke="var(--line)" stroke-width="1.5"/>`});
  s+=`<polyline points="${pl(seg.geo)}" fill="none" stroke="${STC[st]}" stroke-width="${st==='bad'?5:3.5}" ${st==='unk'?'stroke-dasharray="6 4"':''} stroke-linecap="round"/>`;
  const m=P(seg.geo[Math.floor(seg.geo.length/2)]);s+=`<circle cx="${m[0]}" cy="${m[1]}" r="9" fill="none" stroke="var(--text)" stroke-width="1.2" opacity=".7"/>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`}
/* ---- 서울시 도보 네트워크(OA-21208 등) 파일 업로드: CSV(WKT) 또는 GeoJSON ---- */
function parseWKT(w){const m=String(w).match(/(MULTI)?LINESTRING\s*\(\(?([^)]*)\)/i);if(!m)return null;
  return m[2].split(',').map(p=>p.trim().split(/\s+/).map(Number)).filter(p=>p.length>=2&&!isNaN(p[0])&&!isNaN(p[1]))}
const KMAP=[[/건물내|지하철|실내/,'indoor'],[/육교|계단/,'steps'],[/공원|녹지/,'park'],[/등산|둘레길|숲길/,'trail']];
function kindFromProps(props){for(const [k,v] of Object.entries(props||{})){const on=/^(1|y|yes|true|o|예)$/i.test(String(v).trim());const hit=KMAP.find(([re])=>re.test(k));if(on&&hit)return hit[1];const tv=String(props.공간유형||props.type||'');}const t=String((props||{}).공간유형||(props||{}).space_type||'');if(/보도/.test(t))return 'sidewalk';if(/광장|보행자/.test(t))return 'plaza';if(/공원|산책/.test(t))return 'park';if(/등산|둘레|비포장/.test(t))return 'trail';if(/계단|육교/.test(t))return 'steps';return 'sidewalk'}
const AMAP={w:['width','폭','유효폭','보도폭','유효폭_m','폭_m','보도폭_m','sidewalk_width'],s:['slope','incline','경사','경사_pct','종단경사','경사(%)'],d:['step','curb','단차','단차_cm','단차(cm)'],o:['obstacle','장애물']};
function attrVals(props){const out={},low={};Object.keys(props||{}).forEach(k=>low[String(k).trim().toLowerCase()]=props[k]);
  Object.entries(AMAP).forEach(([k,al])=>{const key=al.find(a=>low[a.toLowerCase()]!==undefined&&String(low[a.toLowerCase()]).trim()!=='');if(key===undefined)return;const raw=String(low[key.toLowerCase()]).trim();
    if(k==='o'){if(/^(있음|yes|y|1|true)$/i.test(raw))out.o='있음';else if(/^(없음|no|n|0|false)$/i.test(raw))out.o='없음'}else{const v=parseFloat(raw.replace(',','.'));if(!isNaN(v)&&v>=0)out[k]=v}});return out}
function linesFromFile(text,name){
  const out=[];let proj=false;
  const push=(xy,key,attrs)=>{if(!xy||xy.length<2)return;if(Math.abs(xy[0][0])>180||Math.abs(xy[0][1])>90){proj=true;return}
    out.push({g:xy.map(p=>[p[1],p[0]]),key:String(key),attrs:attrVals(attrs),kind:kindFromProps(attrs)})};
  const t=text.replace(/^﻿/,'').trim();
  if(t[0]==='{'){const j=JSON.parse(t);(j.features||[]).forEach((f,i)=>{const g=f.geometry;if(!g)return;
      if(g.type==='LineString')push(g.coordinates,f.id??('F'+(i+1)),f.properties||{});
      else if(g.type==='MultiLineString')g.coordinates.forEach((c,k)=>push(c,(f.id??('F'+(i+1)))+'-'+k,f.properties||{}))})}
  else{const rows=parseCSV(t);const head=(rows[0]||[]).map(h=>h.trim());rows.slice(1).forEach((r,i)=>{const wk=r.find(x=>/^\s*(MULTI)?LINESTRING/i.test(x||''));if(!wk)return;
      const props={};head.forEach((h,j)=>props[h]=r[j]);
      if(/^\s*MULTI/i.test(wk)){const parts=wk.match(/\(([^()]*)\)/g)||[];parts.forEach((pt,k)=>push(parseWKT('LINESTRING'+pt),'L'+(i+1)+'-'+k,props))}else push(parseWKT(wk),'L'+(i+1),props)})}
  if(!out.length)throw new Error(proj?'좌표가 위경도(WGS84)가 아닙니다. EPSG:4326으로 변환한 파일을 올려 주세요.':'선(LINESTRING) 형상을 찾지 못했습니다. 링크 WKT 열이 있는 CSV나 GeoJSON을 올려 주세요.');
  return out}
function buildFromLines(lines,area){
  const pieces=lines.map(l=>({...l,len:plen(l.g)})).filter(p=>p.len>0.3);
  const near=pieces.filter(p=>hav(p.g[Math.floor(p.g.length/2)],area.c)<1500);
  if(near.length<5){let la=0,lo=0;pieces.forEach(p=>{la+=p.g[0][0];lo+=p.g[0][1]});area={n:'업로드 지역',c:[la/pieces.length,lo/pieces.length],gu:''}}
  const dist=p=>hav(p.g[Math.floor(p.g.length/2)],area.c);
  const keep=pieces.sort((a,b)=>dist(a)-dist(b)).slice(0,8000);
  keep.sort((a,b)=>b.g[0][0]-a.g[0][0]||a.g[0][1]-b.g[0][1]);
  const key=pt=>'p'+pt[0].toFixed(7)+','+pt[1].toFixed(7);
  const used={w:0,s:0,d:0,o:0};
  const segs=keep.map((p,i)=>{const id='S-'+String(i+1).padStart(keep.length>999?4:3,'0');const rv={w:null,s:null,d:null,o:null},rsrc={};
    Object.entries(p.attrs||{}).forEach(([k,v])=>{rv[k]=k==='o'?v:+(+v).toFixed(1);rsrc[k]='obs';used[k]++});
    return {id,a:[key(p.g[0])],b:[key(p.g[p.g.length-1])],len:Math.max(1,Math.round(p.len)),geo:p.g,role:'seoul',org:'관리기관 미확인',p:'미확인',w:null,s:null,d:null,o:null,rv,rsrc,dv:demoFill('seoul:'+p.key+':'+p.g[0].join(',')),src:{},osm:p.key,kind:p.kind||'sidewalk',name:''}});
  return {segs,area,used,total:pieces.length}}
async function loadNetworkFile(text,name){
  const lines=linesFromFile(text,name);const {segs,area,used,total}=buildFromLines(lines,AREAS[S.areaKey]||Object.values(AREAS)[0]);
  if(segs.length<5)throw new Error('분석할 링크가 부족합니다 ('+segs.length+'개)');
  let dem=false;try{dem=await addElevation(segs)}catch(e){}
  const at=new Date().toISOString().slice(0,10).replace(/-/g,'.');
  const ds={kind:'real',key:'upload',src:'seoul',area,name:(area.n||'업로드 지역')+' 일대',segs,notes:{},scen:{},dem,at,file:name,total,used};
  return ds}

/* ---- 서울 전체 정적 데이터 (GitHub Pages 등 웹 서버의 data/ 폴더) ---- */
const KIND_NAMES=['sidewalk','plaza','park','trail','steps','indoor'];
const canStatic=()=>!!window.SEOUL_DATA||/^https?:$/.test(location.protocol);
async function loadSeoul(onProg){
  if(REAL['seoul:all'])return REAL['seoul:all'];
  let idx,parts;
  if(window.SEOUL_DATA){idx=window.SEOUL_DATA.index;parts=window.SEOUL_DATA.parts}
  else{idx=await fetchJSON('data/index.json',{cache:'no-cache'},15000);
    let done=0;onProg&&onProg(0,idx.gu.length);
    parts=await Promise.all(idx.gu.map(g=>fetchJSON('data/'+g.file,{},120000).then(j=>{done++;onProg&&onProg(done,idx.gu.length);return j})))}
  const segs=[],seen=new Set();
  parts.forEach(p=>{const short=p.gu.replace(/구$/,'');let n=0;p.segs.forEach(rw=>{const [osm,a,b,k,len,w,s,sSrc,road,ni,flat]=rw,key=osm+':'+a+':'+b;if(seen.has(key))return;seen.add(key);n++;
    const geo=[];for(let i=0;i<flat.length;i+=2)geo.push([flat[i],flat[i+1]]);
    const rv={w,s,d:null,o:null},rsrc={};if(w!=null)rsrc.w='obs';if(s!=null)rsrc.s=sSrc===1?'obs':'est';
    segs.push({id:short+'-'+String(n).padStart(4,'0'),a:['n'+a],b:['n'+b],len,geo,role:'osm',org:'관리기관 미확인',p:'미확인',w:null,s:null,d:null,o:null,rv,rsrc,dv:demoFill(osm+':'+a),src:{},osm,road:!!road,kind:KIND_NAMES[k]||'sidewalk',name:ni>=0?p.names[ni]:'',gu:p.gu})})});
  AREAS['seoul:all']={n:'서울특별시 전체',c:[37.5665,126.978],gu:'서울특별시'};
  const ds={kind:'real',key:'seoul:all',area:AREAS['seoul:all'],name:'서울특별시',segs,notes:{},scen:{},dem:!!idx.elev,at:String(idx.built).replace(/-/g,'.'),src:'osm-static',range:'static',index:idx};
  REAL['seoul:all']=ds;return ds}
