/* ============ 지도 검색: 장소(OSM Photon) + 분석 데이터(자치구·후보지·도로·공원) ============ */
const PCAT={station:'지하철역',subway_entrance:'지하철 출입구',bus_stop:'버스정류장',stop:'정류장',park:'공원',garden:'정원',school:'학교',university:'대학교',college:'대학',hospital:'병원',clinic:'의원',townhall:'관공서',library:'도서관',museum:'박물관',attraction:'명소',mall:'쇼핑몰',department_store:'백화점',supermarket:'마트',marketplace:'시장',stadium:'경기장',exhibition_centre:'전시장',hotel:'호텔',residential:'주거지',apartments:'아파트',office:'업무시설',building:'건물',commercial:'상업지역',retail:'상가',borough:'자치구',suburb:'동',quarter:'동',neighbourhood:'동네',square:'광장',pedestrian:'보행자 도로',footway:'보행로',primary:'도로',secondary:'도로',tertiary:'도로',residential_road:'도로',cafe:'카페',restaurant:'음식점',bank:'은행',police:'경찰서',fire_station:'소방서',post_office:'우체국',place_of_worship:'종교시설',water:'수변',river:'하천',stream:'하천',peak:'산',theatre:'공연장',cinema:'영화관'};
let PLC=[],PLQ='',PLT=null,PLA=null;
async function placeFetch(q){const u=t=>'https://photon.komoot.io/api/?limit=10&bbox=126.76,37.41,127.19,37.72&q='+encodeURIComponent(t);
  const qs=[q];if(/역$/.test(q.trim())&&q.trim().length>1)qs.unshift(q.trim().slice(0,-1));
  PLA&&PLA.abort();PLA=new AbortController();const sig=PLA.signal;
  const rs=await Promise.all(qs.map(t=>fetch(u(t),{signal:sig}).then(r=>r.json()).catch(()=>({features:[]}))));
  const seen=new Set(),out=[];const sta=/역$/.test(q.trim());
  rs.forEach((j,qi)=>(j.features||[]).forEach(f=>{const p=f.properties||{},v=p.osm_value||'';if(!p.name)return;
    if(sta&&qi===0&&qs.length>1&&v!=='station')return;
    let n=p.name;if(v==='station'&&!/역$/.test(n))n+='역';
    const c=f.geometry.coordinates,key=n+'|'+(v==='bus_stop'||v==='stop'?'':c.map(x=>x.toFixed(3)).join(','));if(seen.has(key)||seen.has(n+'|'+v))return;seen.add(key);if(v!=='station')seen.add(n+'|'+v);
    const addr=[p.city&&p.city!=='서울특별시'&&p.city!=='서울'?p.city:'',p.district||p.locality||'',p.street||''].filter(Boolean).join(' ');
    out.push({t:'place',n,cat:PCAT[v]||PCAT[p.osm_key]||'장소',addr,c,ext:p.extent,score:norm(n)===norm(q)?0:norm(n).startsWith(norm(q))?1:2})}));
  return out.sort((a,b)=>a.score-b.score).slice(0,7)}
function placeSchedule(q){clearTimeout(PLT);if(!q.trim()){PLC=[];return}PLT=setTimeout(async()=>{const r=await placeFetch(q);if($('#msq')&&$('#msq').value===q){PLC=r;PLQ=q;searchRender(true)}},220)}
let SIDX=null,SIDXK='';
function searchIndex(){const k=DS.key+'|'+JSON.stringify(S.scope||'')+'|'+SEGS.length;if(SIDX&&SIDXK===k)return SIDX;
  const m=new Map();SEGS.forEach(s=>{if(!s.name)return;const key=s.name+'\u0001'+(s.gu||'');let e=m.get(key);if(!e){e={t:'name',n:s.name,gu:s.gu||'',ids:[],len:0};m.set(key,e)}e.ids.push(s.id);e.len+=s.len});
  SIDX=[...m.values()];SIDXK=k;return SIDX}
const norm=t=>String(t||'').replace(/\s+/g,'').toLowerCase();
function segFind(q){/* 구간 ID 검색: 강남-0001, 강남-1, 강남1, 강남 0001 모두 허용 */
  const t=q.trim().replace(/\s+/g,''),m=t.match(/^(.+?)-?(\d+)$/);const res=[];const seen=new Set();if(!/\d/.test(t))return res;
  if(m){const id=m[1]+'-'+m[2].padStart(4,'0');if(BYID[id]){res.push(id);seen.add(id)}}
  const nt=t.replace('-','');if(nt.length>=3)for(const s of SEGS){if(res.length>=5)break;if(seen.has(s.id))continue;if(s.id.replace('-','').startsWith(nt)){res.push(s.id);seen.add(s.id)}}
  let cur=null;try{cur=compute(crit(),typeof mapMods==='function'?mapMods():[])}catch(e){}
  return res.map(id=>{const s=BYID[id],st=cur?cur.res[id].st:'';return {t:'seg',n:id,id,st,nm:s.name||'',len:s.len,score:-1}})}
function searchFind(q){const nq=norm(q);if(nq.length<1)return[];const out=[];const sg=segFind(q);
  if(DS.key==='seoul:all')GU.forEach(([n])=>{if(norm(n).includes(nq))out.push({t:'gu',n,score:norm(n).startsWith(nq)?0:1})});
  (SL&&SL.sites||[]).forEach(si=>{const nn=norm(si.name);if(nn.includes(nq)||norm(si.key)===nq)out.push({t:'site',n:si.name,key:si.key,rid:si.rid,status:si.status,score:norm(si.key)===nq?0:nn.startsWith(nq)?1:2})});
  searchIndex().forEach(e=>{const nn=norm(e.n);if(nn.includes(nq))out.push({...e,score:nn===nq?0:nn.startsWith(nq)?1:2})});
  const tr={gu:0,site:1,name:2};out.sort((a,b)=>a.score-b.score||tr[a.t]-tr[b.t]||(b.len||0)-(a.len||0));
  const gs=out.filter(r=>r.t!=='name').slice(0,3),nm=out.filter(r=>r.t==='name').slice(0,3),pl=PLQ===q?PLC.filter(p=>!gs.some(g=>norm(g.n)===norm(p.n))):[];
  return [...sg,...gs,...pl,...nm].slice(0,10)}
function searchHTML(){return `<div class="msearch" role="search"><svg class="ms-i" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5" stroke-linecap="round"/></svg><input id="msq" type="search" autocomplete="off" placeholder="장소·주소·후보지 검색" aria-label="지도 검색"><div class="ms-list" id="msl" role="listbox"></div></div>`}
let MSR=[],MSI=-1;
function searchRender(fromPlace){const l=$('#msl');if(!l)return;const q=$('#msq').value;if(fromPlace!==true)placeSchedule(q);MSR=q.trim()?searchFind(q):[];MSI=MSR.length?0:-1;
  if(!q.trim()){l.classList.remove('on');l.innerHTML='';return}
  const hl=t=>{const i=norm(t).indexOf(norm(q));return esc(t)};
  l.innerHTML=MSR.length?MSR.map((r,i)=>{
    if(r.t==='place')return `<div class="ms-r ${i===MSI?'on':''}" data-i="${i}" role="option"><span class="ms-k pin"><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 12.5s4-3.6 4-6.8A4 4 0 0 0 3 5.7c0 3.2 4 6.8 4 6.8z"/><circle cx="7" cy="5.7" r="1.4"/></svg></span><span class="ms-t"><b>${esc(r.n)}</b><small>${esc(r.cat)}${r.addr?' · '+esc(r.addr):''}</small></span></div>`;
    if(r.t==='seg')return `<div class="ms-r ${i===MSI?'on':''}" data-i="${i}" role="option"><span class="ms-k seg ${r.st}">구간</span><span class="ms-t"><b>${esc(r.n)}</b><small>${({ok:'충족',bad:'제약',unk:'미확인'})[r.st]||''}${r.nm?' · '+esc(r.nm):''} · ${fmtN(Math.round(r.len))}m</small></span></div>`;
    const meta=r.t==='gu'?'자치구 · 분석 지역으로 설정':r.t==='site'?`후보지 ${r.key} · ${SST[r.status]}`:`${r.gu?r.gu+' · ':''}구간 ${fmtN(r.ids.length)}개 · ${km2(r.len)}km`;
    const ic=r.t==='gu'?'구':r.t==='site'?r.key:'길';
    return `<div class="ms-r ${i===MSI?'on':''}" data-i="${i}" role="option"><span class="ms-k ${r.t==='site'?SCOL[r.status]:''}">${ic}</span><span class="ms-t"><b>${hl(r.n)}</b><small>${meta}</small></span></div>`}).join('')
    :`<div class="ms-empty">${PLQ===q?'검색 결과가 없습니다':'검색 중…'}</div>`;
  l.classList.add('on')}
function searchGo(r){if(!r)return;const l=$('#msl');l&&l.classList.remove('on');const inp=$('#msq');if(inp){inp.value=r.n;inp.blur()}
  if(r.t==='gu'){ACT.area('gu:'+r.n);return}
  if(r.t==='seg'){const id=r.id,go=()=>{S.sel=id;S.filter='all';updAnalysis();flySeg(id);const el=$(`.item[data-id="${id}"]`);el&&el.scrollIntoView({block:'nearest'})};
    if(route().p[0]==='analysis')go();else{location.hash='#/analysis';setTimeout(go,60)}return}
  if(r.t==='place'){if(!LM)return;const pad={left:470,right:490,top:170,bottom:120};const e=r.ext;
    if(e&&Math.abs(e[2]-e[0])>0.004)LM.fitBounds([[e[0],e[3]],[e[2],e[1]]],{padding:pad,maxZoom:17,duration:900});else LM.flyTo({center:r.c,zoom:16.5,padding:pad,duration:900});
    placePin(r);return}
  if(r.t==='site'){if(route().p[0]!=='sites'){S.site=r.rid;S._flySite=null;location.hash='#/sites';return}pickSite(r.rid);S._flySite=null;updSites();return}
  if(!LM)return;const ids=r.ids.filter(i=>BYID[i]);if(!ids.length)return;const b=new maplibregl.LngLatBounds();ids.forEach(i=>BYID[i].geo.forEach(p=>b.extend([p[1],p[0]])));
  LM.fitBounds(b,{padding:{left:470,right:490,top:170,bottom:120},maxZoom:17,pitch:S.pitch,bearing:LM.getBearing(),duration:900});
  const best=ids.slice().sort((a,c)=>BYID[c].len-BYID[a].len)[0];
  if(route().p[0]==='analysis'){S.sel=best;S.filter='all';updAnalysis();const el=$(`.item[data-id="${best}"]`);el&&el.scrollIntoView({block:'nearest'})}
  else if(route().p[0]==='sites'){const si=siteBySeg(best);if(si){S.site=si.rid;S._flySite=si.rid;updSites();const el=$('.scard.sel');el&&el.scrollIntoView({block:'nearest'})}}}
function searchBind(){const inp=$('#msq');if(!inp)return;
  inp.addEventListener('input',searchRender);inp.addEventListener('focus',()=>{if(inp.value.trim())searchRender()});
  inp.addEventListener('keydown',e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){if(!MSR.length)return;e.preventDefault();MSI=(MSI+(e.key==='ArrowDown'?1:-1)+MSR.length)%MSR.length;$$('#msl .ms-r').forEach((x,i)=>x.classList.toggle('on',i===MSI));const on=$('#msl .ms-r.on');on&&on.scrollIntoView({block:'nearest'})}
    else if(e.key==='Enter'){e.preventDefault();searchGo(MSR[MSI>=0?MSI:0])}else if(e.key==='Escape'){$('#msl').classList.remove('on');inp.blur();e.stopPropagation()}});
  $('#msl').addEventListener('mousedown',e=>{const r=e.target.closest('.ms-r');if(r){e.preventDefault();searchGo(MSR[+r.dataset.i])}});
  inp.addEventListener('blur',()=>setTimeout(()=>{const l=$('#msl');l&&l.classList.remove('on')},120))}

let PPIN=null;function placePin(r){PPIN&&PPIN.remove();const el=document.createElement('div');el.className='ppin';el.innerHTML=`<span>${esc(r.n)}</span><i></i>`;
  el.addEventListener('click',e=>{e.stopPropagation();PPIN&&PPIN.remove();PPIN=null});PPIN=new maplibregl.Marker({element:el,anchor:'bottom'}).setLngLat(r.c).addTo(LM)}
