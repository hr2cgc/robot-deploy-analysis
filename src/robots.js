/* ============ 로봇 이동 표시: 충족 구간을 따라 로봇 점이 이어서 이동 ============ */
const RB={pool:null,ends:null,geo:{},bots:[],last:0,on:false,key:''};
const rbKey=p=>p[0].toFixed(5)+','+p[1].toFixed(5);
function rbGeo(id){let g=RB.geo[id];if(g)return g;const s=BYID[id];if(!s)return null;const pts=s.geo.map(p=>[p[1],p[0]]),cum=[0];
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],kx=111320*Math.cos(a[1]*Math.PI/180);cum.push(cum[i-1]+Math.hypot((b[0]-a[0])*kx,(b[1]-a[1])*110540))}
  return RB.geo[id]={pts,cum,len:cum[cum.length-1]||1}}
function rbAt(g,d){const c=g.cum;let i=1;while(i<c.length-1&&c[i]<d)i++;const t=(d-c[i-1])/((c[i]-c[i-1])||1);const a=g.pts[i-1],b=g.pts[i];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
/* renderData에서 호출: 로봇이 다닐 수 있는 구간(충족) 목록 갱신 */
function robotPool(items){const pg=route().p[0],si=(pg==='sites'||(pg==='brief'&&S._bfFocus))&&S.site&&siteByRid(S.site);const ss=si?new Set(si.ids):null;
  const ok=ss?items.filter(it=>it.st==='ok'&&ss.has(it.seg.id)).map(it=>it.seg.id):[];
  const key=(si?si.rid:'-')+'|'+ok.length;if(key===RB.key)return;RB.key=key;RB.pool=ok;RB.ends=new Map();
  ok.forEach(id=>{const s=BYID[id];if(!s||s.geo.length<2)return;[s.geo[0],s.geo[s.geo.length-1]].forEach(p=>{const k=rbKey([p[1],p[0]]);let a=RB.ends.get(k);if(!a)RB.ends.set(k,a=[]);a.push(id)})});
  RB.bots.forEach(r=>r.mk&&r.mk.remove());RB.bots=[];rbFill()}
function rbChip(show){let c=$('#rbChip');if(!show){c&&c.remove();return}if(c||!$('#page'))return;c=document.createElement('div');c.id='rbChip';c.className='panel';c.innerHTML=`<span class="rbi">${ROBOT_SVG}</span><span><b>로봇 주행 예시</b><small>선택한 후보지에서 조건을 충족한 구간만 따라 움직입니다</small></span>`;$('#page').appendChild(c)}
function rbOn(){return !!(LM&&LREADY&&LM.getSource('robots')&&S.theme!=='contrast'&&RB.pool&&RB.pool.length&&['sites','brief'].includes(route().p[0]))}
function rbFill(){if(!LM||!RB.pool||!RB.pool.length||RB.bots.length)return;
  const ids=RB.pool.slice().sort((x,y)=>BYID[y].len-BYID[x].len);const n=Math.min(2,ids.length);
  for(let k=0;k<n;k++){const id=ids[k*Math.floor(ids.length/n)]||ids[0],g=rbGeo(id);if(!g)continue;
    const el=document.createElement('div');el.className='robot';el.innerHTML=ROBOT_SVG;
    const mk=new maplibregl.Marker({element:el,rotationAlignment:'map',pitchAlignment:'viewport'}).setLngLat(g.pts[0]).addTo(LM);
    RB.bots.push({id,d:g.len*(k?.6:.2),dir:k?-1:1,trail:[],sp:1,mk})}}
const ROBOT_SVG=`<svg viewBox="0 0 40 40" width="40" height="40"><circle class="rb-ring" cx="20" cy="20" r="17"/><rect x="7" y="10" width="5" height="20" rx="2" fill="#0b1220"/><rect x="28" y="10" width="5" height="20" rx="2" fill="#0b1220"/><rect x="10" y="8" width="20" height="24" rx="6" fill="#f4f7fa" stroke="#3DDC97" stroke-width="2"/><rect x="13" y="10.5" width="14" height="4" rx="2" fill="#3DDC97"/><circle cx="20" cy="23" r="3" fill="#0b1220"/></svg>`;
function rbNext(r,g){/* 구간 끝에 닿으면 이어진 충족 구간으로 넘어가고, 없으면 되돌아간다 */
  const end=r.dir>0?g.pts[g.pts.length-1]:g.pts[0],nb=(RB.ends.get(rbKey(end))||[]).filter(i=>i!==r.id);
  if(nb.length){const id=nb[(Math.random()*nb.length)|0],g2=rbGeo(id);if(g2){const startAtHead=rbKey(g2.pts[0])===rbKey(end);r.id=id;r.dir=startAtHead?1:-1;r.d=startAtHead?0:g2.len;return}}
  r.dir*=-1;r.d=r.dir>0?0:g.len}
function rbTick(ts){requestAnimationFrame(rbTick);if(document.hidden)return;const on=rbOn();
  rbChip(on&&route().p[0]==='sites');if(!on){if(RB.on){RB.on=false;RB.bots.forEach(r=>r.mk&&r.mk.remove());RB.bots=[];RB.key='';try{LM.getSource('robots').setData({type:'FeatureCollection',features:[]});LM.getSource('robotTrail').setData({type:'FeatureCollection',features:[]})}catch(e){}}RB.last=ts;return}
  RB.on=true;if(ts-RB.last<33)return;const dt=Math.min(.1,(ts-RB.last)/1000);RB.last=ts;
  const z=LM.getZoom(),mpp=62000/Math.pow(2,z),v=70*mpp;const pts=[],trs=[];
  RB.bots.forEach(r=>{let g=rbGeo(r.id);if(!g)return;r.d+=r.dir*v*r.sp*dt;let k=0;while((r.d<0||r.d>g.len)&&k++<4){const over=r.d<0?-r.d:r.d-g.len;rbNext(r,g);g=rbGeo(r.id);r.d+=r.dir*over}
    r.d=Math.max(0,Math.min(g.len,r.d));const p=rbAt(g,r.d),q=rbAt(g,Math.max(0,Math.min(g.len,r.d+r.dir*Math.max(2,mpp*6))));
    const kx=Math.cos(p[1]*Math.PI/180),hd=Math.atan2((q[0]-p[0])*kx,q[1]-p[1])*180/Math.PI;if(r.mk){r.mk.setLngLat(p);if(Math.hypot(q[0]-p[0],q[1]-p[1])>1e-9)r.mk.setRotation(hd)}
    r.trail.push(p);if(r.trail.length>90)r.trail.shift();
    if(r.trail.length>2)trs.push({type:'Feature',geometry:{type:'LineString',coordinates:r.trail.slice()},properties:{}})});
  try{LM.getSource('robots').setData({type:'FeatureCollection',features:pts});LM.getSource('robotTrail').setData({type:'FeatureCollection',features:trs})}catch(e){}}
function addRobotLayers(map){const c=CV();if(map.getSource('robots'))return;
  map.addSource('robotTrail',{type:'geojson',data:{type:'FeatureCollection',features:[]},lineMetrics:true});
  map.addSource('robots',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'robot-trail',type:'line',source:'robotTrail',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':['interpolate',['linear'],['zoom'],10,3,14,5,17,9],'line-blur':1,'line-gradient':['interpolate',['linear'],['line-progress'],0,'rgba(61,220,151,0)',.6,'rgba(61,220,151,.55)',1,'rgba(220,255,240,.95)']}});}
let RBINIT=false;function robotsInit(){if(RBINIT||!LM)return;RBINIT=true;requestAnimationFrame(rbTick)}
