/* ============ 실증 후보지 (결과의 기본 단위) ============ */
S.minLen=S.minLen||800;S.site=null;
const SST={go:'조건 충족 후보지',cond:'추가 확인 필요',small:'규모 부족'};
const SCOL={go:'ok',cond:'unk',small:'bad'};
const nk=p=>p.join(',');
function siteName(si){
  if(DS.key==='seoul:all'){const c={},g={};si.ids.forEach(i=>{const s=BYID[i];g[s.gu]=(g[s.gu]||0)+s.len;if(s.name)c[s.name]=(c[s.name]||0)+s.len});const gu=Object.entries(g).sort((a,b)=>b[1]-a[1])[0][0],top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];return gu+' '+(top?top[0]+' 주변':'일대')}
  if(DS.kind==='real'){const c={};si.ids.forEach(i=>{const n=BYID[i].name;if(n)c[n]=(c[n]||0)+BYID[i].len});const top=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];
    const all=SEGS.map(s=>midOf(s)),cy=all.reduce((a,p)=>a+p[0],0)/all.length,cx=all.reduce((a,p)=>a+p[1],0)/all.length;
    const ms=si.ids.map(i=>midOf(BYID[i])),y=ms.reduce((a,p)=>a+p[0],0)/ms.length,x=ms.reduce((a,p)=>a+p[1],0)/ms.length;
    const d=(y-cy>.0006?'북':y-cy<-.0006?'남':'')+(x-cx>.0008?'동':x-cx<-.0008?'서':'');
    return (top?top[0]+' 주변':(DS.area?DS.area.n:'분석 지역')+' '+(d?d+'측':'중심부'))}
  const ms=si.ids.map(i=>mid(BYID[i])),x=ms.reduce((a,p)=>a+p[0],0)/ms.length/GX,y=ms.reduce((a,p)=>a+p[1],0)/ms.length/GY;
  const zone=y<2.5?'종로구 일대':'중구 일대';const d=(y<1.2||(y>=2.5&&y<3.2)?'북':y>3.2||(y<2.5&&y>1.8)?'남':'')+(x>3.2?'동':x<1.8?'서':'');
  return zone+' '+(d?d+'측':'중심부')}
function siteList(c=crit(),mods=[]){return memo('s',c,mods,()=>siteList0(c,mods))}
function siteList0(c,mods){
  const cur=compute(c,mods),pot=SEGS.filter(s=>cur.res[s.id].st!=='bad').map(s=>s.id);
  const badAt=new Map();SEGS.forEach(s=>{if(cur.res[s.id].st!=='bad')return;[nk(s.a),nk(s.b)].forEach(n=>{let l=badAt.get(n);if(!l)badAt.set(n,l=[]);l.push(s)})});
  const siteAt=new Map();
  const sites=components(pot).map((cp,ix)=>{
    const ok=cp.ids.filter(i=>cur.res[i].st==='ok'),unk=cp.ids.filter(i=>cur.res[i].st==='unk');
    const oc=components(ok),conf=oc.length?Math.max(...oc.map(x=>x.len)):0;
    const nodes=new Set();cp.ids.forEach(i=>{nodes.add(nk(BYID[i].a));nodes.add(nk(BYID[i].b))});
    const eb=new Set();nodes.forEach(n=>{(badAt.get(n)||[]).forEach(s=>eb.add(s));siteAt.set(n,ix)});
    return {ix,ids:cp.ids.slice().sort(),ok,unk,maxLen:cp.len,conf,nodes,edgeBad:[...eb],unkLen:unk.reduce((a,i)=>a+BYID[i].len,0)}});
  sites.forEach(si=>{si.bridges=si.edgeBad.filter(b=>{const x=siteAt.get(nk(b.a)),y=siteAt.get(nk(b.b));return (x!==undefined&&x!==si.ix)||(y!==undefined&&y!==si.ix)})});
  sites.forEach(si=>{
    si.status=si.conf>=S.minLen?'go':si.maxLen>=S.minLen?'cond':'small';si.rid=si.ids[0];
    const okC=(ids)=>{const par={},f=x=>{while((par[x]??=x)!==x){par[x]=par[par[x]];x=par[x]}return x};ids.forEach(i=>{const a=f(nk(BYID[i].a)),b=f(nk(BYID[i].b));if(a!==b)par[a]=b});const len={};ids.forEach(i=>{const r=f(nk(BYID[i].a));len[r]=(len[r]||0)+BYID[i].len});return {f,len,par}};
    const gainOf=(C,base,id)=>{const s=BYID[id],ra=C.par[nk(s.a)]!==undefined?C.f(nk(s.a)):null,rb=C.par[nk(s.b)]!==undefined?C.f(nk(s.b)):null;let v=s.len+(ra?C.len[ra]||0:0)+(rb&&rb!==ra?C.len[rb]||0:0);return Math.max(base,v)-base};
    const C0=okC(si.ok);si.survey=si.unk.map(id=>({id,gain:gainOf(C0,si.conf,id),miss:cur.res[id].unks})).sort((a,b)=>b.gain-a.gain||BYID[a.id].len-BYID[b.id].len);
    let need=[];if(si.status==='cond'){const okSet=si.ok.slice(),left=new Set(si.unk);let acc=si.conf;
      while(acc<S.minLen&&left.size){const C=okC(okSet);let best=null,bg=-1;left.forEach(id=>{const g=gainOf(C,acc,id);if(g>bg){bg=g;best=id}});if(!best)break;
        left.delete(best);okSet.push(best);need.push(best);const C2=okC(okSet);acc=Math.max(0,...Object.values(C2.len))}}
    si.need=need});
  const main=sites.filter(s=>s.status!=='small').sort((a,b)=>(a.status===b.status?0:a.status==='go'?-1:1)||b.conf-a.conf||b.maxLen-a.maxLen);
  const lk=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
  main.forEach((s,i)=>{s.key=lk(i);s.name=siteName(s)});
  if(DS.key==='seoul:all'){const cnt={};main.forEach(s=>cnt[s.name]=(cnt[s.name]||0)+1);main.forEach(s=>{if(cnt[s.name]>1){const w=siteWhere(s);if(w)s.name+=' · '+w}})}
  return {cur,sites:main,small:sites.filter(s=>s.status==='small')}}
let SL=null;
const siteBySeg=id=>SL&&SL.sites.find(s=>s.ids.includes(id));
const siteByRid=rid=>SL&&SL.sites.find(s=>s.rid===rid);
function mapMods(){return []}
function refreshSL(){SL=siteList(crit(),mapMods());return SL}
const km2=m=>(m/1000).toFixed(m<10000?2:1).replace(/0$/,'');
function rangeBar(si,scale){const a=si.conf/scale*100,b=si.maxLen/scale*100;
  return `<div class="rb"><i class="c" style="width:${a}%"></i>${b-a>0.3?`<i class="m" style="left:${a}%;width:${b-a}%"></i>`:''}<u style="left:${S.minLen/scale*100}%" title="최소 연결망 규모 ${S.minLen}m"></u></div>`}
function orgName(){return ORGS[(S.setup&&S.setup.org)||'sisul'][0]}
function pgSites(){
  return `<div id="tags"></div><div id="mapbar"><div id="mapctl"></div>${DS.kind==='real'?searchHTML():''}</div><div id="mapload"></div><div id="attr"></div><div id="callout"></div>${condPanel()}
  <aside class="panel" id="right">${resTabs('sites')}<div class="rsum" id="sSum"></div><div class="list" id="sList"></div>${rFoot()}</aside>`}
function siteCard(si,scale,sel){
  const st=si.status,meta=`${fmtN(si.ids.length)}구간${st==='cond'?` · <em>우선 조사 ${si.need.length}</em>`:si.unk.length?` · 미확인 ${si.unk.length}`:''}`;
  return `<div class="scard ${sel?'sel':''}" data-act="pickSite" data-arg="${si.rid}">
   <div class="sc-h"><span class="sc-k ${SCOL[st]}">${si.key}</span><div class="sc-t"><b title="${esc(si.name)}">${esc(si.name)}</b><small>${meta}</small></div><span class="tag ${SCOL[st]}" title="${HELP[st]||''}">${SST[st]}</span></div>
   ${rangeBar(si,scale)}
   <div class="sc-n"><span>현재 충족 <b>${km2(si.conf)}</b> km</span><span class="sc-m">추가 충족 시 <b>${km2(si.maxLen)}</b> km</span></div>
   ${sel?`<button class="btn sm" style="width:100%;margin-top:14px" data-go="#/site/${si.rid}">후보지 상세 보기</button>`:''}</div>`}
function updSites(){if(!$('#sSum'))return;
  const sl=refreshSL(),cur=sl.cur;updCond();
  if(!S._noSite&&!siteByRid(S.site))S.site=sl.sites[0]?sl.sites[0].rid:null;
  const go=sl.sites.filter(s=>s.status==='go'),cond=sl.sites.filter(s=>s.status==='cond');
  const tot=sl.sites.reduce((a,s)=>a+s.need.length,0),L=(S.minLen/1000).toFixed(1);
  $('#sSum').innerHTML=`<div class="rs-big"><div><b class="num ok">${fmtN(go.length)}</b><span class="hint ok" title="${HELP.go}">조건 충족 후보지</span></div><div><b class="num unk">${fmtN(cond.length)}</b><span class="hint unk" title="${HELP.cond}">추가 확인 필요</span></div></div>
   <p class="rs-note">${sl.sites.length?`충족 구간이 ${L}km 이상 이어진 곳이 조건 충족 후보지입니다.${cond.length?` 추가 확인 필요 후보지는 미확인 <b>${fmtN(tot)}구간</b>이 충족으로 확인되면 조건을 충족할 수 있습니다.`:''}`:`이 조건으로 ${L}km 이상 이어지는 곳이 없습니다. 최소 연결망 규모를 줄여 보세요.`}</p>
   <div class="rs-leg"><span><i class="rbk c"></i>현재 충족 연장</span><span><i class="rbk m"></i>추가 충족 시</span><span><i class="rbk u"></i>최소 규모</span></div>`;
  const scale=Math.max(S.minLen*1.15,...sl.sites.map(s=>s.maxLen),1);
  $('#sList').innerHTML=sl.sites.length?sl.sites.map(s=>siteCard(s,scale,s.rid===S.site)).join(''):emptyBox('후보지가 없습니다','최소 연결망 규모를 줄여 보세요.','0.5km로 낮추기','minLen','500');
  drawMap(cur,[],cur);
  if(DS.kind==='real'&&S._flySite!==S.site){S._flySite=S.site;flySite()}
}
function flySite(){const si=siteByRid(S.site);if(!si||!LM)return;typeof PPIN!=='undefined'&&PPIN&&(PPIN.remove(),PPIN=null);const b=new maplibregl.LngLatBounds();si.ids.forEach(i=>BYID[i].geo.forEach(p=>b.extend([p[1],p[0]])));
  LM.fitBounds(b,{padding:{left:470,right:490,top:260,bottom:260},maxZoom:18,pitch:LM.getPitch(),bearing:LM.getBearing(),duration:900})}
/* map overlay hooks */
function siteMapInfo(){if(!['sites','brief'].includes(route().p[0])||!SL)return null;const m={};SL.sites.forEach(s=>s.ids.forEach(i=>m[i]=s));return m}
function isoSiteUnder(P,K){const m=siteMapInfo();if(!m)return '';let s='';
  SEGS.forEach(sd=>{const si=m[sd.id];if(!si)return;const a=P(sd.a[0]*GX,sd.a[1]*GY,1.5),b=P(sd.b[0]*GX,sd.b[1]*GY,1.5),sel=si.rid===S.site;
    s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--${SCOL[si.status]})" stroke-opacity="${sel?.30:.12}" stroke-width="${(sel?62:46)*K/.7}" stroke-linecap="round" style="pointer-events:none"/>`});return s}
function isoSiteTags(P,K){const m=siteMapInfo();if(!m)return '';let t='';
  const isB=route().p[0]==='brief';SL.sites.forEach((si,ix)=>{let best=null;si.ids.forEach(i=>{const [x,y]=mid(BYID[i]),p=P(x,y,2);if(!best||p[1]<best[1])best=p});const sel=!isB&&si.rid===S.site;
    const full=isB?false:(sel||SL.sites.length<=5);t+=`<div class="stag ${SCOL[si.status]} ${sel?'sel':''} ${full?'':'mini'}" data-act="pickSite" data-arg="${si.rid}" title="후보지 ${si.key} · ${SST[si.status]}" style="left:${best[0]}px;top:${best[1]-(sel?70:44)*K/.7}px"><b>${si.key}</b>${full?`<span>${SST[si.status]}</span><em title="현재 조건 충족 – 추가 충족 시 예상">${km2(si.conf)}${si.maxLen>si.conf?'–'+km2(si.maxLen):''}km</em>`:''}</div>`});return t}
/* 후보지 표시 위치: 후보지 구간들의 무게중심(연장 가중)에 가장 가까운 구간 중점 — 실제 선 위에 놓이도록 */
function siteCenter(si){let y=0,x=0,t=0;si.ids.forEach(i=>{const s=BYID[i],m=midOf(s);y+=m[0]*s.len;x+=m[1]*s.len;t+=s.len});y/=t;x/=t;let best=null,bd=1e9;si.ids.forEach(i=>{const m=midOf(BYID[i]),d=(m[0]-y)**2+(m[1]-x)**2;if(d<bd){bd=d;best=m}});return best}
function siteLabeled(){/* 지도에 이름표가 붙는 후보지: 요약 화면은 상위 12곳, 후보지 화면은 조건 충족 후보지 전부(+상위 40곳) */
  if(!SL)return [];return route().p[0]==='brief'?SL.sites.slice(0,12):SL.sites.filter((si,ix)=>si.status==='go'||ix<40)}
function siteMarkers(map,list){const m=siteMapInfo();if(!m)return;
  const isB=route().p[0]==='brief';siteLabeled().forEach((si,ix)=>{const best=siteCenter(si);const sel=(!isB||S._bfFocus)&&si.rid===S.site;
    const e=document.createElement('div');e.className='stag-anchor';const full=isB?false:(sel||SL.sites.length<=5);e.innerHTML=`<div class="stag mk ${SCOL[si.status]}${sel?' sel':''}${full?'':' mini'}" title="후보지 ${si.key} · ${SST[si.status]}"><b>${si.key}</b>${full?`<span>${SST[si.status]}</span><em title="현재 조건 충족 – 추가 충족 시 예상">${km2(si.conf)}${si.maxLen>si.conf?'–'+km2(si.maxLen):''}km</em>`:''}</div>`;
    e.onclick=ev=>{ev.stopPropagation();pickSite(si.rid)};e.dataset.sel=sel?1:'';e.dataset.rid=si.rid;list.push(new maplibregl.Marker({element:e,anchor:'bottom',offset:[0,-4]}).setLngLat([best[1],best[0]]).addTo(map))});
  tagDeclutter(list);if(!map._declut){map._declut=1;map.on('moveend',()=>tagDeclutter(LMK))}}
function tagDeclutter(list){/* 이름표끼리 겹치면 순위가 낮은 쪽을 숨김(선택한 후보지는 항상 표시) */
  const els=list.map(m=>m.getElement()).filter(e=>e.classList.contains('stag-anchor'));if(!els.length)return;
  const order=els.filter(e=>e.dataset.sel).concat(els.filter(e=>!e.dataset.sel));const kept=[];
  order.forEach(e=>{e.classList.remove('dc');const t=e.firstElementChild,r=t.getBoundingClientRect();const pad=3;
    const hit=kept.some(k=>!(r.right+pad<k.left||r.left-pad>k.right||r.bottom+pad<k.top||r.top-pad>k.bottom));
    if(hit&&!e.dataset.sel)e.classList.add('dc');else kept.push(r)});typeof rbSync==='function'&&rbSync()}
function pickSite(rid){S._noSite=false;if(route().p[0]==='brief'){bfFocus(rid);return}S.site=rid;if(route().p[0]==='sites'){S._flySite=null;updSites();const el=$(`.scard.sel`);el&&el.scrollIntoView({block:'nearest'})}}
