/* ============ 로봇 이동 표시: 충족 구간을 따라 로봇 점이 이어서 이동 ============ */
const RB={pool:null,ends:null,geo:{},bots:[],last:0,on:false,key:''};
const rbKey=p=>p[0].toFixed(5)+','+p[1].toFixed(5);
function rbGeo(id){let g=RB.geo[id];if(g)return g;const s=BYID[id];if(!s)return null;const pts=s.geo.map(p=>[p[1],p[0]]),cum=[0];
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],kx=111320*Math.cos(a[1]*Math.PI/180);cum.push(cum[i-1]+Math.hypot((b[0]-a[0])*kx,(b[1]-a[1])*110540))}
  return RB.geo[id]={pts,cum,len:cum[cum.length-1]||1}}
function rbAt(g,d){const c=g.cum;let i=1;while(i<c.length-1&&c[i]<d)i++;const t=(d-c[i-1])/((c[i]-c[i-1])||1);const a=g.pts[i-1],b=g.pts[i];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
/* renderData에서 호출: 로봇이 다닐 수 있는 구간(충족) 목록 갱신 */
function rbMain(ids){/* 후보지 안에서 실제로 0.8km 이상 이어진 '충족 연결망'(가장 긴 충족 구간 묶음)만 고른다 */
  const par=new Map(),f=x=>{while(par.get(x)!==x){par.set(x,par.get(par.get(x)));x=par.get(x)}return x},u=(a,b)=>{[a,b].forEach(k=>par.has(k)||par.set(k,k));const x=f(a),y=f(b);if(x!==y)par.set(x,y)};
  const ek=id=>{const s=BYID[id];return [rbKey([s.geo[0][1],s.geo[0][0]]),rbKey([s.geo[s.geo.length-1][1],s.geo[s.geo.length-1][0]])]};
  ids.forEach(id=>{const [a,b]=ek(id);u(a,b)});const L=new Map();ids.forEach(id=>{const r=f(ek(id)[0]);L.set(r,(L.get(r)||0)+BYID[id].len)});
  let best=null,bl=-1;L.forEach((v,k)=>{if(v>bl){bl=v;best=k}});return ids.filter(id=>f(ek(id)[0])===best)}
function robotPool(items){const pg=route().p[0],on=pg==='sites'||pg==='brief';
  const sm=siteMapInfo()||{},grp=new Map();
  const lab=new Set(siteLabeled().filter(x=>x.status==='go').map(x=>x.rid));/* 지도에 이름표가 붙은 조건 충족 후보지만 */
  if(on)items.forEach(it=>{if(it.st!=='ok'||it.sst!=='go')return;const si=sm[it.seg.id];if(!si||!lab.has(si.rid))return;let a=grp.get(si.rid);if(!a)grp.set(si.rid,a=[]);a.push(it.seg.id)});
  RB.bySite=new Map();grp.forEach((ids,rid)=>RB.bySite.set(rid,rbMain(ids)));
  const ok=[].concat(...RB.bySite.values());
  const key=pg+'|'+lab.size+'|'+ok.length+'|'+(ok[0]||'');if(key===RB.key)return;RB.key=key;RB.pool=ok;RB.ends=new Map();
  ok.forEach(id=>{const s=BYID[id];if(!s||s.geo.length<2)return;[s.geo[0],s.geo[s.geo.length-1]].forEach(p=>{const k=rbKey([p[1],p[0]]);let a=RB.ends.get(k);if(!a)RB.ends.set(k,a=[]);a.push(id)})});
  RB.bots.forEach(r=>r.mk&&r.mk.remove());RB.bots=[];rbFill()}
function rbChip(show){let c=$('#rbChip');if(!show){c&&c.remove();return}if(c||!$('#page'))return;c=document.createElement('div');c.id='rbChip';c.className='panel';c.innerHTML=`<span class="rbi">${ROBOT_SVG}</span><span><b>로봇 주행 예시</b><small>조건을 충족한 구간만 따라 실제 속도(시속 약 5km)로 이동합니다</small></span>`;$('#page').appendChild(c)}
function rbOn(){return !!(LM&&LREADY&&LM.getSource('robots')&&S.theme!=='contrast'&&RB.pool&&RB.pool.length&&['sites','brief'].includes(route().p[0]))}
function rbFill(){if(!LM||!RB.bySite)return;const bd=LM.getBounds(),MAX=100,cv=LM.getContainer(),W=cv.clientWidth,H=cv.clientHeight,pg=route().p[0];
  const x0=pg==='sites'?420:20,x1=pg==='sites'?W-440:W-20;/* 좌우 패널에 가려지지 않는 실제 보이는 영역 */
  const inB=p=>{if(!bd.contains(p))return false;const q=LM.project(p);return q.x>x0&&q.x<x1&&q.y>60&&q.y<H-20};
  const firstIn=g=>{for(let i=0;i<g.pts.length;i++)if(inB(g.pts[i]))return g.cum[i];/* 점이 화면 밖이어도 선분이 지나가면 중간점 검사 */
    for(let i=1;i<g.pts.length;i++){const m=[(g.pts[i-1][0]+g.pts[i][0])/2,(g.pts[i-1][1]+g.pts[i][1])/2];if(inB(m))return (g.cum[i-1]+g.cum[i])/2}return -1};
  const bySite=new Map(RB.bots.map(r=>[r.rid,r]));const keep=[];const list=[];
  RB.bySite.forEach((ids,rid)=>{const vis=[];ids.forEach(i=>{const g=rbGeo(i);if(!g)return;const d=firstIn(g);if(d>=0)vis.push([i,d,g.len])});
    const r=bySite.get(rid);
    if(!vis.length){if(r){r.mk&&r.mk.remove();bySite.delete(rid)}return}
    if(r){const g=rbGeo(r.id);if(!inB(rbAt(g,r.d))){vis.sort((x,y)=>y[2]-x[2]);r.id=vis[0][0];r.d=vis[0][1];r.trail=[]}/* 화면 밖에 있던 로봇은 보이는 구간으로 옮김 */
      keep.push(r);return}
    list.push([rid,vis,ids.reduce((t,i)=>t+BYID[i].len,0)])});
  RB.bots=keep;list.sort((x,y)=>y[2]-x[2]);
  for(const [rid,vis] of list){if(RB.bots.length>=MAX)break;vis.sort((x,y)=>y[2]-x[2]);const [id,d0]=vis[0],g=rbGeo(id);
    const el=document.createElement('div');el.className='robot';el.innerHTML=`<div class="rb-in"><div class="rb-b">${ROBOT_SVG}</div></div>`;
    const stop=e=>e.stopPropagation();['mousedown','mouseup','touchstart','touchend','dblclick'].forEach(t=>el.addEventListener(t,stop));
    el.addEventListener('click',e=>{e.stopPropagation();const bb=el.querySelector('.rb-b');bb.classList.remove('boing');void bb.offsetWidth;bb.classList.add('boing')});
    const mk=new maplibregl.Marker({element:el,anchor:'bottom',rotationAlignment:'viewport',pitchAlignment:'viewport'}).setLngLat(rbAt(g,d0)).addTo(LM);
    RB.bots.push({rid,id,d:d0,dir:Math.random()<.5?1:-1,trail:[],sp:1,mk})}rbSync()}
const ROBOT_SVG=`<svg viewBox="0 0 32 28" width="32" height="28"><ellipse cx="15" cy="26" rx="11" ry="1.8" fill="rgba(0,0,0,.45)"/><path d="M8 9 L8 2.5" stroke="#cfd8e3" stroke-width="1"/><path d="M8 2.5 L12.5 4 L8 5.5Z" fill="#FF8A3D"/><rect x="3" y="9" width="24" height="12" rx="4" fill="#EEF2F6" stroke="#2a3546" stroke-width="1"/><path d="M4 13 H26" stroke="#c3ccd8" stroke-width=".8"/><rect x="21" y="14.5" width="5" height="4" rx="1.5" fill="#1b2533"/><circle cx="23.5" cy="16.5" r=".9" fill="#5AC8FA"/><circle cx="8" cy="22.5" r="2.6" fill="#1b2533"/><circle cx="15" cy="22.5" r="2.6" fill="#1b2533"/><circle cx="22" cy="22.5" r="2.6" fill="#1b2533"/><circle cx="8" cy="22.5" r=".9" fill="#7b8797"/><circle cx="15" cy="22.5" r=".9" fill="#7b8797"/><circle cx="22" cy="22.5" r=".9" fill="#7b8797"/></svg>`;
function rbSync(){/* 이름표가 보이는 후보지의 로봇만 표시 */const vis=new Set([...document.querySelectorAll('.stag-anchor')].filter(e=>!e.classList.contains('dc')).map(e=>e.dataset.rid));
  RB.bots.forEach(r=>{const el=r.mk&&r.mk.getElement();if(el)el.style.display=vis.has(r.rid)?'':'none'})}
function rbNext(r,g){/* 구간 끝에 닿으면 이어진 충족 구간으로 넘어가고, 없으면 되돌아간다 */
  const end=r.dir>0?g.pts[g.pts.length-1]:g.pts[0],nb=(RB.ends.get(rbKey(end))||[]).filter(i=>i!==r.id);
  if(nb.length){const id=nb[(Math.random()*nb.length)|0],g2=rbGeo(id);if(g2){const startAtHead=rbKey(g2.pts[0])===rbKey(end);r.id=id;r.dir=startAtHead?1:-1;r.d=startAtHead?0:g2.len;return}}
  r.dir*=-1;r.d=r.dir>0?0:g.len}
function rbTick(ts){requestAnimationFrame(rbTick);if(document.hidden)return;const on=rbOn();
  rbChip(false);if(!on){if(RB.on){RB.on=false;RB.bots.forEach(r=>r.mk&&r.mk.remove());RB.bots=[];RB.key='';try{LM.getSource('robots').setData({type:'FeatureCollection',features:[]});LM.getSource('robotTrail').setData({type:'FeatureCollection',features:[]})}catch(e){}}RB.last=ts;return}
  RB.on=true;if(ts-RB.last<33)return;const dt=Math.min(.1,(ts-RB.last)/1000);RB.last=ts;
  const z=LM.getZoom(),mpp=62000/Math.pow(2,z),v=1.4;const pts=[],trs=[];/* 실제 배송로봇 속도 1.4m/s(시속 약 5km) */
  RB.bots.forEach(r=>{let g=rbGeo(r.id);if(!g)return;
    if(r.wait>0){r.wait-=dt;r.acc=0}else{r.acc=Math.min(1,(r.acc||0)+dt/1.2)}/* 갈림길에서 잠깐 멈췄다가 천천히 출발 */
    const ease=r.acc*r.acc*(3-2*r.acc);r.d+=r.dir*v*ease*dt;
    if(r.d<0||r.d>g.len){const over=Math.min(r.d<0?-r.d:r.d-g.len,1);rbNext(r,g);g=rbGeo(r.id);r.d+=r.dir*over;r.wait=.9;r.acc=0}
    r.d=Math.max(0,Math.min(g.len,r.d));const p=rbAt(g,r.d),q=rbAt(g,Math.max(0,Math.min(g.len,r.d+r.dir*Math.max(1.5,mpp*8))));
    const kx=Math.cos(p[1]*Math.PI/180);if(Math.hypot(q[0]-p[0],q[1]-p[1])>1e-9){const hd=Math.atan2((q[0]-p[0])*kx,q[1]-p[1])*180/Math.PI;
      if(r.hd==null)r.hd=hd;let df=((hd-r.hd+540)%360)-180;r.hd+=df*Math.min(1,dt*3)}/* 방향은 부드럽게 돈다 */
    if(r.mk){r.mk.setLngLat(p);const a=LM.project(p),b2=LM.project(q);if(Math.abs(b2.x-a.x)>.3)r.fl=b2.x<a.x;const sc=Math.max(.42,Math.min(1.15,Math.pow(2,(z-16.5)*.55)));const ie=r.mk.getElement().firstChild;ie.style.transform=`scale(${(r.fl?-1:1)*sc},${sc})`}
    const lt=r.trail[r.trail.length-1];if(!lt||Math.hypot((p[0]-lt[0])*kx,p[1]-lt[1])*111000>mpp*3){r.trail.push(p);if(r.trail.length>40)r.trail.shift()}
    if(r.trail.length>2)trs.push({type:'Feature',geometry:{type:'LineString',coordinates:r.trail.slice()},properties:{}})});
  try{LM.getSource('robots').setData({type:'FeatureCollection',features:pts});LM.getSource('robotTrail').setData({type:'FeatureCollection',features:trs})}catch(e){}}
function addRobotLayers(map){const c=CV();if(map.getSource('robots'))return;
  map.addSource('robotTrail',{type:'geojson',data:{type:'FeatureCollection',features:[]},lineMetrics:true});
  map.addSource('robots',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'robot-trail',type:'line',source:'robotTrail',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':['interpolate',['linear'],['zoom'],10,1.5,14,2.5,17,4],'line-gradient':['interpolate',['linear'],['line-progress'],0,'rgba(255,255,255,0)',1,'rgba(255,255,255,.55)']}});}
let RBINIT=false;function robotsInit(){if(RBINIT||!LM)return;RBINIT=true;LM.on('moveend',()=>rbOn()&&rbFill());requestAnimationFrame(rbTick)}
