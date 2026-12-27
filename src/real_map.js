/* ============ MapLibre: 3D vector map + raster bases ============ */
const ESRI=p=>`https://server.arcgisonline.com/ArcGIS/rest/services/${p}/MapServer/tile/{z}/{y}/{x}`;
const BASES={
  dark3d:{n:'3D 다크',att:'© OpenStreetMap contributors · OpenFreeMap'},
  light3d:{n:'3D 밝은',att:'© OpenStreetMap contributors · OpenFreeMap'},
  gray:{n:'2D 회색',url:()=>ESRI(S.theme==='dark'?'Canvas/World_Dark_Gray_Base':'Canvas/World_Light_Gray_Base'),att:'Esri, HERE, Garmin, © OpenStreetMap contributors',max:16},
  street:{n:'일반',style:'https://tiles.openfreemap.org/styles/liberty',att:'© OpenStreetMap contributors · OpenFreeMap · OpenMapTiles'},
  sat:{n:'위성',lbl:'sat',url:ESRI('World_Imagery'),att:'Esri, Maxar, Earthstar Geographics',max:18}
};
function baseKeys(){const k=['dark3d','light3d','gray','street','sat'];if(S.vkey)k.push('vw','vws');return k}
function baseDef(k){
  if(k==='vw')return {n:'VWorld',url:`https://api.vworld.kr/req/wmts/1.0.0/${S.vkey}/Base/{z}/{y}/{x}.png`,att:'© VWorld(국토교통부)',max:18};
  if(k==='vws')return {n:'VWorld 위성',url:`https://api.vworld.kr/req/wmts/1.0.0/${S.vkey}/Satellite/{z}/{y}/{x}.jpeg`,att:'© VWorld(국토교통부)',max:18};
  return BASES[k]||BASES.gray}
function curBase(){let k=S.base;if(!['basic','street','sat'].includes(k))k='basic';if(k==='basic')return S._omFail?'gray':(S.theme==='dark'?'dark3d':'light3d');return k}
const BASEOPT=()=>[['basic','기본 지도'],['street','일반 지도'],['sat','위성 지도']];
const curBaseKey=()=>['street','sat'].includes(S.base)?S.base:'basic';
const CV=()=>{const g=n=>getComputedStyle(document.body).getPropertyValue(n).trim();return {ok:g('--ok'),bad:g('--bad'),unk:g('--unk'),halo:g('--halo')||'#fff'}};
function vecStyle(dark){
  const c=dark?{bg:'#05080d',water:'#08243a',park:'#0a2b22',land:'#0a1019',road:'#1c2c40',major:'#28425f',path:'#2d4a6b',bA:'#15202f',bB:'#26425f',bC:'#4676a6',op:.95}
              :{bg:'#e3e9f0',water:'#b5d3ee',park:'#cde8d9',land:'#edf0f4',road:'#ffffff',major:'#ffffff',path:'#aab6c4',bA:'#e1e7ee',bB:'#c2cddb',bC:'#9fb0c4',op:.97};
  const cls=(a)=>['in',['get','class'],['literal',a]];
  const rw=(a,b,c2)=>['interpolate',['exponential',1.4],['zoom'],12,['match',['get','class'],['motorway','trunk','primary'],1.2,['secondary','tertiary'],.8,.4],17,['match',['get','class'],['motorway','trunk','primary'],a,['secondary','tertiary'],b,c2],20,['match',['get','class'],['motorway','trunk','primary'],a*4,['secondary','tertiary'],b*4,c2*4]];
  return {version:8,glyphs:GLY,sources:{om:OMS,gulbl:GUSRC()},layers:[
   {id:'bg',type:'background',paint:{'background-color':c.bg}},
   {id:'land',type:'fill',source:'om','source-layer':'landuse',paint:{'fill-color':c.land}},
   {id:'wood',type:'fill',source:'om','source-layer':'landcover',filter:cls(['wood','grass']),paint:{'fill-color':c.park,'fill-opacity':.8}},
   {id:'park',type:'fill',source:'om','source-layer':'park',paint:{'fill-color':c.park}},
   {id:'water',type:'fill',source:'om','source-layer':'water',paint:{'fill-color':c.water}},
   {id:'road',type:'line',source:'om','source-layer':'transportation',filter:['!',cls(['rail','transit','path','pier','ferry'])],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':['match',['get','class'],['motorway','trunk','primary','secondary'],c.major,c.road],'line-width':rw(10,7,4)}},
   {id:'path',type:'line',source:'om','source-layer':'transportation',filter:cls(['path']),paint:{'line-color':c.path,'line-width':['interpolate',['linear'],['zoom'],15,.5,19,2.5],'line-dasharray':[2,2]}},
   {id:'bld',type:'fill-extrusion',source:'om','source-layer':'building',minzoom:14,paint:{'fill-extrusion-color':['interpolate',['linear'],['max',['coalesce',['get','render_height'],6],6],6,c.bA,40,c.bB,160,c.bC],'fill-extrusion-height':['max',['coalesce',['get','render_height'],6],6],'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-opacity':c.op}},
   ...lblLayers(dark?'dark':'light')
  ]}}
const OMS={type:'vector',url:'https://tiles.openfreemap.org/planet'},GLY='https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const LBLIDS=['lbl-road','lbl-poi','lbl-place-s','lbl-place-m','lbl-place-l','lbl-gu'];
const GUSRC=()=>({type:'geojson',data:{type:'FeatureCollection',features:GU.map(([n,la,lo])=>({type:'Feature',geometry:{type:'Point',coordinates:[lo,la]},properties:{n}}))}});
function lblLayers(t){/* t: dark|light|sat */
  const fc=t==='light'?'#334155':t==='sat'?'#ffffff':'#c7d3e0',hc=t==='light'?'rgba(255,255,255,.92)':'rgba(4,8,14,.88)',hw=t==='sat'?1.6:1.3;
  const nm=['coalesce',['get','name:ko'],['get','name']],F=['Noto Sans Regular'],FB=['Noto Sans Bold'];
  const pc=a=>['in',['get','class'],['literal',a]];
  return [
   {id:'lbl-road',type:'symbol',source:'om','source-layer':'transportation_name',minzoom:15,filter:['!',pc(['rail','transit','path','service','track'])],layout:{'symbol-placement':'line','text-field':nm,'text-font':F,'text-size':12,'text-max-angle':30,'symbol-spacing':320},paint:{'text-color':fc,'text-halo-color':hc,'text-halo-width':hw,'text-opacity':.85}},
   {id:'lbl-poi',type:'symbol',source:'om','source-layer':'poi',minzoom:14,filter:['any',['==',['get','subclass'],'subway'],['==',['get','class'],'railway'],['all',pc(['park','college','school','hospital','town_hall','stadium']),['<=',['coalesce',['get','rank'],99],12]]],layout:{'text-field':nm,'text-font':F,'text-size':['interpolate',['linear'],['zoom'],14,12,17,14],'text-max-width':8,'text-padding':6},paint:{'text-color':fc,'text-halo-color':hc,'text-halo-width':hw}},
   {id:'lbl-place-s',type:'symbol',source:'om','source-layer':'place',minzoom:12.5,filter:pc(['neighbourhood','quarter','suburb','island']),layout:{'text-field':nm,'text-font':F,'text-size':['interpolate',['linear'],['zoom'],13,12,16,14],'text-padding':8},paint:{'text-color':fc,'text-halo-color':hc,'text-halo-width':hw,'text-opacity':.9}},
   {id:'lbl-gu',type:'symbol',source:'gulbl',maxzoom:13.5,layout:{'text-field':['get','n'],'text-font':FB,'text-size':['interpolate',['linear'],['zoom'],9,13,13,17],'text-allow-overlap':false,'text-padding':4},paint:{'text-color':fc,'text-halo-color':hc,'text-halo-width':hw+.4,'text-opacity':['interpolate',['linear'],['zoom'],12.5,1,13.5,0]}},
   {id:'lbl-place-m',type:'symbol',source:'om','source-layer':'place',minzoom:11,maxzoom:16,filter:pc(['town']),layout:{'text-field':nm,'text-font':FB,'text-size':['interpolate',['linear'],['zoom'],11,13,15,16],'text-padding':10},paint:{'text-color':fc,'text-halo-color':hc,'text-halo-width':hw+.2}},
   {id:'lbl-place-l',type:'symbol',source:'om','source-layer':'place',maxzoom:12,filter:pc(['city']),layout:{'text-field':nm,'text-font':FB,'text-size':16},paint:{'text-color':fc,'text-halo-color':hc,'text-halo-width':hw+.2}}
  ]}
function lblTop(map){LBLIDS.forEach(id=>{try{map.getLayer(id)&&map.moveLayer(id)}catch(e){}})}
function rasterStyle(d){const u=typeof d.url==='function'?d.url():d.url;const lb=d.lbl?lblLayers(d.lbl):[];return {version:8,...(lb.length?{glyphs:GLY}:{}),sources:{r:{type:'raster',tiles:[u],tileSize:256,maxzoom:d.max||19},...(lb.length?{om:OMS,gulbl:GUSRC()}:{})},layers:[{id:'bg',type:'background',paint:{'background-color':S.theme==='dark'?'#0b0f14':'#e6ebf1'}},{id:'r',type:'raster',source:'r'},...lb]}}
function styleFor(k){if(k==='dark3d')return vecStyle(true);if(k==='light3d')return vecStyle(false);const d=baseDef(k);if(d.style)return d.style;return rasterStyle(d)}
const segFC=items=>({type:'FeatureCollection',features:items.map(it=>({type:'Feature',geometry:{type:'LineString',coordinates:it.seg.geo.map(p=>[p[1],p[0]])},properties:{site:it.site||'',sst:it.sst||'',ssel:it.ssel?1:0,id:it.seg.id,st:it.st,flow:it.flow?1:0,sel:it.sel?1:0,chg:it.chg?1:0,op:it.op??1}}))});
const FLOWSEQ=[[0,4,3],[.5,4,2.5],[1,4,2],[1.5,4,1.5],[2,4,1],[2.5,4,.5],[3,4,0],[0,.5,3,3.5],[0,1,3,3],[0,1.5,3,2.5],[0,2,3,2],[0,2.5,3,1.5],[0,3,3,1],[0,3.5,3,.5]];
function addSegLayers(map,fc){map._segHash=null;
  const c=CV(),col=['match',['get','st'],'bad',c.bad,'ok',c.ok,c.unk],cap={'line-cap':'round','line-join':'round'};
  const zw=(a,b)=>['interpolate',['linear'],['zoom'],10,Math.max(.6,a*.3),14,a,19,b];
  map.addSource('range',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'range-line',type:'line',source:'range',paint:{'line-color':c.halo,'line-width':1.5,'line-dasharray':[3,3],'line-opacity':.7}});
  map.addSource('excl',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
  map.addLayer({id:'excl-line',type:'line',source:'excl',paint:{'line-color':'#8C9BAE','line-width':['interpolate',['linear'],['zoom'],14,1,19,3],'line-dasharray':[1,2],'line-opacity':.55}});
  map.addSource('segs',{type:'geojson',data:fc});
  map.addLayer({id:'site-zone',type:'line',source:'segs',filter:['!=',['get','site'],''],layout:cap,paint:{'line-color':['match',['get','sst'],'go',c.ok,c.unk],'line-width':['interpolate',['linear'],['zoom'],10,6,14,30,19,100],'line-blur':4,'line-opacity':['interpolate',['linear'],['zoom'],11.5,0,13,['case',['==',['get','ssel'],1],.30,['==',['get','sst'],'go'],.18,.10]]}});
  if(S.theme!=='contrast')map.addLayer({id:'seg-halo',type:'line',source:'segs',layout:cap,paint:{'line-color':col,'line-width':zw(8,26),'line-blur':6,'line-opacity':['interpolate',['linear'],['zoom'],12,0,15,['*',.35,['get','op']]]}});
  map.addLayer({id:'seg-selb',type:'line',source:'segs',filter:['==',['get','sel'],1],layout:cap,paint:{'line-color':c.halo,'line-width':zw(10,28),'line-blur':1.2,'line-opacity':.95}});
  map.addLayer({id:'seg-ok',type:'line',source:'segs',filter:['==',['get','st'],'ok'],layout:cap,paint:{'line-color':c.ok,'line-width':zw(3.2,10),'line-opacity':['get','op']}});
  map.addLayer({id:'seg-bad',type:'line',source:'segs',filter:['==',['get','st'],'bad'],layout:cap,paint:{'line-color':c.bad,'line-width':zw(5,15),'line-opacity':['get','op']}});
  map.addLayer({id:'seg-unk',type:'line',source:'segs',filter:['==',['get','st'],'unk'],layout:{'line-join':'round'},paint:{'line-color':c.unk,'line-width':zw(4,12),'line-dasharray':[2,1.3],'line-opacity':['get','op']}});
  map.addLayer({id:'seg-flow',type:'line',source:'segs',filter:['all',['==',['get','st'],'ok'],['==',['get','flow'],1]],layout:{'line-join':'round'},paint:{'line-color':'#ffffff','line-width':zw(1.4,4),'line-dasharray':FLOWSEQ[0],'line-opacity':.9}});
  map.addLayer({id:'seg-hit',type:'line',source:'segs',layout:cap,paint:{'line-color':'#000','line-width':['interpolate',['linear'],['zoom'],10,6,14,28],'line-opacity':0}});
  addRobotLayers(map);lblTop(map);
}
let LM=null,LREADY=false,LDATA=null,LMK=[],FSTEP=0,LBASEK=null;
function mkMap(el,k,opt={}){return new maplibregl.Map({container:el,localIdeographFontFamily:"'Pretendard Variable','Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR',sans-serif",style:styleFor(k),center:opt.center||(AREAS[S.areaKey]||AREAS['fav:cgc']).c.slice().reverse(),zoom:opt.zoom||16,pitch:opt.pitch??0,bearing:opt.bearing??0,maxPitch:78,attributionControl:false,antialias:true,interactive:opt.interactive!==false,fadeDuration:0})}
function initLeaflet(){
  if(LM||typeof maplibregl==='undefined')return;
  try{LM=mkMap('lmap',curBase(),{pitch:S.pitch,bearing:S.pitch?-25:0})}catch(e){S.view='iso';toast('이 브라우저에서 3D 지도를 켤 수 없어 개념도로 표시합니다');LM=null;return}
  LBASEK=curBase();
  LM.on('style.load',onStyle);
  LM.on('move',()=>requestAnimationFrame(()=>{positionCallout();route().p[0]==='robot'&&ruCallout()}));
  LM.on('click',e=>{if(typeof ruMapClick==='function'&&ruMapClick(e))return;if(!LREADY||!LM.getLayer('seg-hit'))return;const f=LM.queryRenderedFeatures(e.point,{layers:['seg-hit']});if(f.length)selectSeg(f[0].properties.id,true);else if(route().p[0]==='analysis'&&S.sel){S.sel=null;updAnalysis()}else if(route().p[0]==='sites'&&S.site){S._noSite=true;S.site=null;S._flySite=null;updSites()}});
  LM.on('mousemove',e=>{if(!LREADY||!LM.getLayer('seg-hit'))return;LM.getCanvas().style.cursor=LM.queryRenderedFeatures(e.point,{layers:['seg-hit']}).length?'pointer':''});
  LM.on('sourcedata',e=>{if(e.sourceId==='om'&&e.tile)S._omOK=true});
  LM.on('error',e=>{if(e.sourceId!=='om'&&!/openfreemap/.test(String(e.error&&e.error.message)))return;S._omErr=(S._omErr||0)+1;
    if(!S._omOK&&S._omErr>=3&&!S._omFail){S._omFail=true;toast('3D 건물 지도 서버에 연결하지 못해 2D 회색 지도로 바꿉니다');applyBase();ctlRender&&ctlRender()}});
  setInterval(()=>{if(!LREADY||S.theme==='contrast'||!LM||!LM.getLayer('seg-flow')||document.hidden)return;FSTEP=(FSTEP+1)%FLOWSEQ.length;try{LM.setPaintProperty('seg-flow','line-dasharray',FLOWSEQ[FSTEP])}catch(e){}},90);
}
function onStyle(){addSegLayers(LM,segFC([]));LREADY=true;LM._rbSig=null;if(route().p[0]==='robot'){ruMap();return}if(LDATA)renderData()}
function setAtt(k){const e=$('#attr');if(e)e.textContent=baseDef(k).att}
function applyBase(force){if(!LM)return;const k=curBase();if(force)LBASEK=null;setAtt(k);$$('#baseCtl button').forEach(b=>b.classList.toggle('on',b.dataset.arg===k));
  if(k===LBASEK)return;LBASEK=k;LREADY=false;LM.setStyle(styleFor(k),{diff:false})}
function fitData(){if(!LM||!SEGS.length)return;const b=new maplibregl.LngLatBounds();SEGS.forEach(s=>s.geo&&s.geo.forEach(p=>b.extend([p[1],p[0]])));LM.resize();
  LM.fitBounds(b,{padding:{left:440,right:460,top:230,bottom:210},pitch:S.pitch,bearing:S.pitch===0?0:-25,maxZoom:18,duration:0});LM.jumpTo({zoom:Math.min(18.5,LM.getZoom()+.55)})}
function drawLeaflet(cur,mods,bef){initLeaflet();if(!LM)return;LDATA={cur,mods,bef};if(LREADY)renderData()}
function hexEl(st,id){const e=document.createElement('div');e.className='hexpin '+st;e.innerHTML=`<svg width="24" height="28" viewBox="0 0 26 30"><polygon points="13,1.5 24,7.5 24,22.5 13,28.5 2,22.5 2,7.5"/><text x="13" y="20" text-anchor="middle">${st==='bad'?'!':'?'}</text></svg>`;e.onclick=ev=>{ev.stopPropagation();selectSeg(id,true)};return e}
function tagEl(r,s,main){const e=document.createElement('div');e.className='mk-wrap '+(main?'main ':'')+r.st;e.innerHTML=`<div class="mk-tag"><i></i><b>${s.id}</b><span>${ST[r.st]}</span>${main?`<em>${s.len}m</em>`:''}</div><div class="mk-stem"></div>`;return e}
const midOf=s=>s.geo[Math.floor(s.geo.length/2)];
function renderData(){
  if(route().p[0]==='robot'){ruMap();return}
  const {cur,mods,bef}=LDATA;if(!LM||!LREADY||!LM.getSource('segs'))return;
  const lg=new Set();cur.cs.forEach(c=>{if(c.len===cur.largest)c.ids.forEach(i=>lg.add(i))});
  const sm=siteMapInfo(),SM=!!sm;
  const items=SEGS.filter(s=>S.layers[cur.res[s.id].st]).map(s=>{const si=sm&&sm[s.id];return {seg:s,st:cur.res[s.id].st,flow:S.layers.flow&&lg.has(s.id),sel:!SM&&s.id===S.sel,chg:mods.length&&bef.res[s.id].st!==cur.res[s.id].st,op:SM&&!si?.35:1,site:si?si.key:'',sst:si?si.status:'',ssel:si&&(route().p[0]!=='brief'||S._bfFocus)&&si.rid===S.site}});
  {let h=items.length;const sc={ok:1,bad:2,unk:3};for(let i=0;i<items.length;i++){const it=items[i];h=(h*31+(sc[it.st]||0)*1+(it.flow?4:0)+(it.sel?8:0)+(it.chg?16:0)+(it.ssel?32:0)+(it.op<1?64:0)+(it.sst==='go'?128:it.sst?256:0)+(it.site?it.site.charCodeAt(0)+it.site.length*7:0))|0}
   if(LM._segHash!==h){LM.getSource('segs').setData(segFC(items));LM._segHash=h}}/* 같은 내용이면 지도 데이터 재전송 생략 */
  robotPool(items);robotsInit();
  LM.getSource('excl').setData(segFC(EXCL.map(s=>({seg:s,st:'x'}))));
  const bb=DS.key==='seoul:all'?(S.scope&&S.scope.bbox||null):(DS.area&&DS.area.bbox&&DS.range!=='admin'?DS.area.bbox:null);LM.getSource('range').setData({type:'FeatureCollection',features:bb?[{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:[[bb[1],bb[0]],[bb[3],bb[0]],[bb[3],bb[2]],[bb[1],bb[2]],[bb[1],bb[0]]]}}]:[]});
  LMK.forEach(m=>m.remove());LMK=[];
  if(SM){siteMarkers(LM,LMK);$('#callout').style.display='none';return}
  const nb=SEGS.filter(s=>cur.res[s.id].st==='bad').length;
  if(nb<=250)SEGS.forEach(s=>{const st=cur.res[s.id].st;if(st!=='bad'||!S.layers.bad||s.id===S.sel)return;const m=midOf(s);LMK.push(new maplibregl.Marker({element:hexEl(st,s.id),anchor:'bottom',offset:[0,-2]}).setLngLat([m[1],m[0]]).addTo(LM))});
  S.cart.filter(i=>i!==S.sel&&BYID[i]).forEach(i=>{const s=BYID[i],m=midOf(s);LMK.push(new maplibregl.Marker({element:tagEl(cur.res[i],s,false),anchor:'bottom'}).setLngLat([m[1],m[0]]).addTo(LM))});
  const sel=BYID[S.sel],co=$('#callout');
  if(sel){const m=midOf(sel),rr=cur.res[S.sel];LMK.push(new maplibregl.Marker({element:tagEl(rr,sel,true),anchor:'bottom'}).setLngLat([m[1],m[0]]).addTo(LM));
    co.innerHTML=`<div class="h"><span>분석 요약 · ${sel.id}</span><span class="tag ${rr.st}">${ST[rr.st]}</span></div><p>${summaryText(rr,crit())}</p>`;co.style.display='block';positionCallout()}else co.style.display='none'}
function flySeg(id){const s=BYID[id];if(!LM||!s||DS.kind!=='real')return;typeof PPIN!=='undefined'&&PPIN&&(PPIN.remove(),PPIN=null);const b=new maplibregl.LngLatBounds();s.geo.forEach(p=>b.extend([p[1],p[0]]));
  LM.fitBounds(b,{padding:{left:470,right:490,top:180,bottom:150},maxZoom:17,duration:800});LM.once('moveend',positionCallout)}
function positionCallout(){if(route().p[0]!=='analysis')return;const sel=BYID[S.sel],co=$('#callout');if(!LM||!sel||!co||DS.kind!=='real'||$('#lmap').style.display==='none')return;
  const f=$('#fit'),W=parseFloat(f.style.width)||1920,H=parseFloat(f.style.height)||1080,cw=co.offsetWidth||352,ch=co.offsetHeight||110;
  const L=420,R=W-444-12,T=150,lg=$('#maplegend'),B=H-24-(lg?lg.offsetHeight+12:0)-12;
  const m=midOf(sel),p=LM.project([m[1],m[0]]);const off=p.x<L-20||p.x>R+20||p.y<T-40||p.y>B+20;co.style.visibility=off?'hidden':'visible';if(off)return;let cx=p.x-cw-70;if(cx<L)cx=p.x+70;if(cx+cw>R)cx=R-cw;if(cx<L)cx=L;
  let cy=p.y+24;if(cy+ch>B)cy=p.y-ch-64;cy=Math.max(T,Math.min(cy,B-ch));
  co.style.left=cx+'px';co.style.top=cy+'px'}
/* minimaps */
const MINIS=[];let MINIQ=[];
function miniReset(){MINIS.forEach(m=>{try{m.remove()}catch(e){}});MINIS.length=0;MINIQ=[]}
function miniHTML(W,H,items,opt){const id='mini'+MINIQ.length;MINIQ.push({id,items,opt,W,H});return opt.canvas?`<canvas id="${id}" class="minimap mcv"></canvas>`:`<div id="${id}" class="minimap" style="width:${W}px;height:${H}px"></div>`}
/* 서울 전체 비교용 평면 지도: WebGL 지도를 여러 개 띄우지 않고 캔버스에 선만 그린다(빠르고 동일 축척) */
function miniCanvas(q,el){el.width=Math.max(200,el.clientWidth*2);el.height=Math.max(150,el.clientHeight*2);const c=CV(),ctx=el.getContext('2d'),W=el.width,H=el.height,pad=24;let a=[90,180,-90,-180];
  q.items.forEach(it=>it.seg.geo.forEach(p=>{if(p[0]<a[0])a[0]=p[0];if(p[1]<a[1])a[1]=p[1];if(p[0]>a[2])a[2]=p[0];if(p[1]>a[3])a[3]=p[1]}));
  const kx=Math.cos((a[0]+a[2])/2*Math.PI/180),sw=(a[3]-a[1])*kx,sh=a[2]-a[0],k=Math.min((W-2*pad)/sw,(H-2*pad)/sh),ox=(W-sw*k)/2,oy=(H-sh*k)/2;
  const X=p=>ox+(p[1]-a[1])*kx*k,Y=p=>H-oy-(p[0]-a[0])*k;
  ctx.fillStyle=getComputedStyle(document.body).getPropertyValue('--stage')||'#0b1016';ctx.fillRect(0,0,W,H);ctx.lineCap='round';ctx.lineJoin='round';
  const draw=(f,col,w,al,dash)=>{ctx.beginPath();q.items.forEach(it=>{if(!f(it))return;const g=it.seg.geo;ctx.moveTo(X(g[0]),Y(g[0]));for(let i=1;i<g.length;i++)ctx.lineTo(X(g[i]),Y(g[i]))});ctx.strokeStyle=col;ctx.lineWidth=w;ctx.globalAlpha=al;ctx.setLineDash(dash||[]);ctx.stroke()};
  draw(it=>it.st==='bad',c.bad,1.4,.55);draw(it=>it.st==='unk',c.unk,1.4,.6,[3,2]);draw(it=>it.st==='ok'&&!(it.w>1),c.ok,1.8,.9);draw(it=>it.st==='ok'&&it.w>1,c.ok,3.6,1);draw(it=>it.flow,'#ffffff',2,.95,[4,3]);ctx.globalAlpha=1;ctx.setLineDash([])}
function miniInit(){MINIQ.forEach(q=>{const el=document.getElementById(q.id);if(!el)return;if(q.opt.canvas){try{miniCanvas(q,el)}catch(e){}return}if(typeof maplibregl==='undefined')return;
  const k=curBase(),b=new maplibregl.LngLatBounds(),sb=new maplibregl.LngLatBounds();
  q.items.forEach(it=>{it.seg.geo.forEach(p=>{b.extend([p[1],p[0]]);if(q.opt.sel===it.seg.id)sb.extend([p[1],p[0]])})});
  let m;try{m=mkMap(el,k,{pitch:q.opt.flat?0:50,bearing:-25})}catch(e){return}
  m.on('style.load',()=>{addSegLayers(m,segFC(q.items.map(it=>({seg:it.seg,st:it.st,flow:it.flow,sel:q.opt.sel===it.seg.id,op:it.op,site:it.site,sst:it.sst,ssel:it.ssel}))));const fb=q.opt.focus?(()=>{const x=new maplibregl.LngLatBounds();q.items.filter(it=>it.site).forEach(it=>it.seg.geo.forEach(p=>x.extend([p[1],p[0]])));return x.isEmpty()?b:x})():null;m.fitBounds(fb||(q.opt.sel&&!sb.isEmpty()?sb:b),{padding:q.opt.sel?90:30,maxZoom:q.opt.sel?18:17,duration:0})});
  MINIS.push(m)})}
