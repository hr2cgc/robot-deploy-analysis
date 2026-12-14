/* ============ 로봇 이동 표시: 충족 구간을 따라 로봇 점이 이어서 이동 ============ */
const RB={pool:null,ends:null,geo:{},bots:[],last:0,on:false,key:''};
const rbKey=p=>p[0].toFixed(5)+','+p[1].toFixed(5);
function rbGeo(id){let g=RB.geo[id];if(g)return g;const s=BYID[id];if(!s)return null;const pts=s.geo.map(p=>[p[1],p[0]]),cum=[0];
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],kx=111320*Math.cos(a[1]*Math.PI/180);cum.push(cum[i-1]+Math.hypot((b[0]-a[0])*kx,(b[1]-a[1])*110540))}
  return RB.geo[id]={pts,cum,len:cum[cum.length-1]||1}}
function rbAt(g,d){const c=g.cum;let i=1;while(i<c.length-1&&c[i]<d)i++;const t=(d-c[i-1])/((c[i]-c[i-1])||1);const a=g.pts[i-1],b=g.pts[i];return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
/* renderData에서 호출: 로봇이 다닐 수 있는 구간(충족) 목록 갱신 */
function robotPool(items){const ok=items.filter(it=>it.st==='ok'&&(!it.site||it.sst)&&(!siteMapInfo()||it.site)).map(it=>it.seg.id);
  const key=ok.length+'|'+(ok[0]||'')+'|'+(ok[ok.length-1]||'');if(key===RB.key)return;RB.key=key;RB.pool=ok;RB.ends=new Map();
  ok.forEach(id=>{const s=BYID[id];if(!s||s.geo.length<2)return;[s.geo[0],s.geo[s.geo.length-1]].forEach(p=>{const k=rbKey([p[1],p[0]]);let a=RB.ends.get(k);if(!a)RB.ends.set(k,a=[]);a.push(id)})});
  RB.bots=[];rbFill()}
function rbOn(){return !!(LM&&LREADY&&LM.getSource('robots')&&S.theme!=='contrast'&&S.layers.robot!==false&&['analysis','sites','brief'].includes(route().p[0]))}
function rbFill(){if(!LM||!RB.pool||!RB.pool.length)return;const b=LM.getBounds(),z=LM.getZoom();
  const vis=id=>{const s=BYID[id];if(!s)return false;const m=s.geo[s.geo.length>>1];return b.contains([m[1],m[0]])};
  RB.bots=RB.bots.filter(r=>vis(r.id));const want=z<11?16:z<13?22:z<15?18:12;if(RB.bots.length>=want)return;
  let cand=[];for(let i=0;i<RB.pool.length&&cand.length<600;i++){const id=RB.pool[(i*7919)%RB.pool.length];if(vis(id)&&BYID[id].len>25)cand.push(id)}
  const si=siteMapInfo()&&S.site&&siteByRid(S.site);if(si){const ss=new Set(si.ids);cand.sort((a,b2)=>(ss.has(b2)?1:0)-(ss.has(a)?1:0));const inS=cand.filter(i=>ss.has(i));if(inS.length)cand=inS.concat(cand.filter(i=>!ss.has(i)).slice(0,Math.max(0,want-inS.length)))}
  const used=new Set(RB.bots.map(r=>r.id));cand=cand.filter(i=>!used.has(i));
  while(RB.bots.length<want&&cand.length){const id=cand.splice(si?0:(Math.random()*cand.length)|0,1)[0];const g=rbGeo(id);if(!g)continue;RB.bots.push({id,d:Math.random()*g.len,dir:Math.random()<.5?1:-1,trail:[],sp:.8+Math.random()*.5})}}
function rbNext(r,g){/* 구간 끝에 닿으면 이어진 충족 구간으로 넘어가고, 없으면 되돌아간다 */
  const end=r.dir>0?g.pts[g.pts.length-1]:g.pts[0],nb=(RB.ends.get(rbKey(end))||[]).filter(i=>i!==r.id);
  if(nb.length){const id=nb[(Math.random()*nb.length)|0],g2=rbGeo(id);if(g2){const startAtHead=rbKey(g2.pts[0])===rbKey(end);r.id=id;r.dir=startAtHead?1:-1;r.d=startAtHead?0:g2.len;return}}
  r.dir*=-1;r.d=r.dir>0?0:g.len}
function rbTick(ts){requestAnimationFrame(rbTick);if(document.hidden)return;const on=rbOn();
  if(!on){if(RB.on){RB.on=false;try{LM.getSource('robots').setData({type:'FeatureCollection',features:[]});LM.getSource('robotTrail').setData({type:'FeatureCollection',features:[]})}catch(e){}}RB.last=ts;return}
  RB.on=true;if(ts-RB.last<33)return;const dt=Math.min(.1,(ts-RB.last)/1000);RB.last=ts;
  const z=LM.getZoom(),mpp=62000/Math.pow(2,z),v=46*mpp;const pts=[],trs=[];
  RB.bots.forEach(r=>{let g=rbGeo(r.id);if(!g)return;r.d+=r.dir*v*r.sp*dt;let k=0;while((r.d<0||r.d>g.len)&&k++<4){const over=r.d<0?-r.d:r.d-g.len;rbNext(r,g);g=rbGeo(r.id);r.d+=r.dir*over}
    r.d=Math.max(0,Math.min(g.len,r.d));const p=rbAt(g,r.d);r.trail.push(p);if(r.trail.length>14)r.trail.shift();
    pts.push({type:'Feature',geometry:{type:'Point',coordinates:p},properties:{}});if(r.trail.length>2)trs.push({type:'Feature',geometry:{type:'LineString',coordinates:r.trail.slice()},properties:{}})});
  try{LM.getSource('robots').setData({type:'FeatureCollection',features:pts});LM.getSource('robotTrail').setData({type:'FeatureCollection',features:trs})}catch(e){}}
function addRobotLayers(map){const c=CV();if(map.getSource('robots'))return;
  map.addSource('robotTrail',{type:'geojson',data:{type:'FeatureCollection',features:[]},lineMetrics:true});
  map.addSource('robots',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'robot-trail',type:'line',source:'robotTrail',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':['interpolate',['linear'],['zoom'],10,2.5,14,4,17,7],'line-gradient':['interpolate',['linear'],['line-progress'],0,'rgba(255,255,255,0)',1,'rgba(255,255,255,.75)']}});
  map.addLayer({id:'robot-glow',type:'circle',source:'robots',paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,9,14,17,17,28],'circle-color':c.ok,'circle-opacity':.5,'circle-blur':.85,'circle-pitch-alignment':'map'}});
  map.addLayer({id:'robot-core',type:'circle',source:'robots',paint:{'circle-radius':['interpolate',['linear'],['zoom'],10,3.6,14,6,17,9.5],'circle-color':'#ffffff','circle-stroke-color':c.ok,'circle-stroke-width':['interpolate',['linear'],['zoom'],10,2,17,3.5],'circle-pitch-alignment':'map'}})}
let RBINIT=false;function robotsInit(){if(RBINIT||!LM)return;RBINIT=true;LM.on('moveend',rbFill);setInterval(()=>rbOn()&&rbFill(),1500);requestAnimationFrame(rbTick)}
