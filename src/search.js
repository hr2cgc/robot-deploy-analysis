/* ============ 지도 검색: 분석 데이터 안의 이름(자치구·후보지·도로·공원)으로 찾아 이동 ============ */
let SIDX=null,SIDXK='';
function searchIndex(){const k=DS.key+'|'+JSON.stringify(S.scope||'')+'|'+SEGS.length;if(SIDX&&SIDXK===k)return SIDX;
  const m=new Map();SEGS.forEach(s=>{if(!s.name)return;const key=s.name+'\u0001'+(s.gu||'');let e=m.get(key);if(!e){e={t:'name',n:s.name,gu:s.gu||'',ids:[],len:0};m.set(key,e)}e.ids.push(s.id);e.len+=s.len});
  SIDX=[...m.values()];SIDXK=k;return SIDX}
const norm=t=>String(t||'').replace(/\s+/g,'').toLowerCase();
function searchFind(q){const nq=norm(q);if(nq.length<1)return[];const out=[];
  if(DS.key==='seoul:all')GU.forEach(([n])=>{if(norm(n).includes(nq))out.push({t:'gu',n,score:norm(n).startsWith(nq)?0:1})});
  (SL&&SL.sites||[]).forEach(si=>{const nn=norm(si.name);if(nn.includes(nq)||norm(si.key)===nq)out.push({t:'site',n:si.name,key:si.key,rid:si.rid,status:si.status,score:norm(si.key)===nq?0:nn.startsWith(nq)?1:2})});
  searchIndex().forEach(e=>{const nn=norm(e.n);if(nn.includes(nq))out.push({...e,score:nn===nq?0:nn.startsWith(nq)?1:2})});
  const tr={gu:0,site:1,name:2};
  return out.sort((a,b)=>a.score-b.score||tr[a.t]-tr[b.t]||(b.len||0)-(a.len||0)).slice(0,8)}
function searchHTML(){return `<div class="msearch" role="search"><svg class="ms-i" aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5" stroke-linecap="round"/></svg><input id="msq" type="search" autocomplete="off" placeholder="도로·공원·후보지·자치구 검색" aria-label="지도 검색"><div class="ms-list" id="msl" role="listbox"></div></div>`}
let MSR=[],MSI=-1;
function searchRender(){const l=$('#msl');if(!l)return;const q=$('#msq').value;MSR=q.trim()?searchFind(q):[];MSI=MSR.length?0:-1;
  if(!q.trim()){l.classList.remove('on');l.innerHTML='';return}
  const hl=t=>{const i=norm(t).indexOf(norm(q));return esc(t)};
  l.innerHTML=MSR.length?MSR.map((r,i)=>{
    const meta=r.t==='gu'?'자치구 · 분석 지역으로 설정':r.t==='site'?`후보지 ${r.key} · ${SST[r.status]}`:`${r.gu?r.gu+' · ':''}구간 ${fmtN(r.ids.length)}개 · ${km2(r.len)}km`;
    const ic=r.t==='gu'?'구':r.t==='site'?r.key:'길';
    return `<div class="ms-r ${i===MSI?'on':''}" data-i="${i}" role="option"><span class="ms-k ${r.t==='site'?SCOL[r.status]:''}">${ic}</span><span class="ms-t"><b>${hl(r.n)}</b><small>${meta}</small></span></div>`}).join('')
    :`<div class="ms-empty">검색 결과가 없습니다</div>`;
  l.classList.add('on')}
function searchGo(r){if(!r)return;const l=$('#msl');l&&l.classList.remove('on');const inp=$('#msq');if(inp){inp.value=r.n;inp.blur()}
  if(r.t==='gu'){ACT.area('gu:'+r.n);return}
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
