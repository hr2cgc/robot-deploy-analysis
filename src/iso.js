/* ============ isometric map ============ */
const GX=190,GY=170,CXI=0.866,SYI=0.5;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* static building scene (built once) */
const SCENE=(()=>{const R=mulberry(20261213),boxes=[],parks=[[1,0],[4,1],[2,3]];
  for(const j of [0,1,3])for(let i=0;i<5;i++){
    const x0=i*GX+20,x1=(i+1)*GX-20,y0=j*GY+20,y1=(j+1)*GY-20;
    if(parks.some(p=>p[0]===i&&p[1]===j)){const t=[];for(let k=0;k<7;k++)t.push([x0+12+R()*(x1-x0-24),y0+12+R()*(y1-y0-24)]);boxes.push({x0,x1,y0,y1,h:3,park:true,cx:(x0+x1)/2,cy:(y0+y1)/2,trees:t});continue}
    for(let a=0;a<2;a++)for(let b=0;b<2;b++){if(R()<.12)continue;const g=8,
      lx0=x0+(x1-x0)/2*a+g/2,lx1=x0+(x1-x0)/2*(a+1)-g/2,ly0=y0+(y1-y0)/2*b+g/2,ly1=y0+(y1-y0)/2*(b+1)-g/2;
      boxes.push({x0:lx0,x1:lx1,y0:ly0,y1:ly1,h:14+R()*R()*95+(R()<.14?45:0),cx:(lx0+lx1)/2,cy:(ly0+ly1)/2,glow:R()<.07})}}
  boxes.sort((a,b)=>(a.cx+a.cy)-(b.cx+b.cy));return boxes})();
const mid=s=>[(s.a[0]+s.b[0])/2*GX,(s.a[1]+s.b[1])/2*GY];
const STC={ok:'var(--ok)',bad:'var(--bad)',unk:'var(--unk)'};
function isoFit(W,H,padX=40,padT=40,padB=40){
  const cw=(5*GX+4*GY)*CXI,ch=(5*GX+4*GY)*SYI+100;
  const K=Math.min((W-2*padX)/cw,(H-padT-padB)/ch);
  const coreSx=((0-4*GY)+(5*GX))/2*CXI*K,coreSy=((5*GX+4*GY)/2)*SYI*K;
  return {K,ox:W/2-coreSx,oy:padT+(H-padT-padB)/2-coreSy+10};
}
/* o:{W,H,K,ox,oy,segs:[{seg,st,op,flow,hl,w}], sel, bld(true), hs(height scale), roads:true} -> {svg,P} */
function isoRender(o){
  const {K,ox,oy}=o,P=(x,y,z=0)=>[ox+(x-y)*CXI*K,oy+(x+y)*SYI*K-z*K*(o.hs??1)];
  const pts=a=>a.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
  const c=[[-70,-70],[5*GX+70,-70],[5*GX+70,4*GY+70],[-70,4*GY+70]];
  let s=`<polygon points="${pts(c.map(([x,y])=>P(x,y,-6)))}" fill="#000" opacity=".25" filter="url(#glow2)"/>
   <polygon class="m-plate" points="${pts(c.map(([x,y])=>P(x,y,0)))}"/>`;
  const A=P(-70,4*GY+70),B=P(5*GX+70,4*GY+70),Dd=P(5*GX+70,-70),th=14*K/.7;
  s+=`<polygon class="m-side" points="${pts([A,B,[B[0],B[1]+th],[A[0],A[1]+th]])}"/><polygon class="m-side" style="opacity:.6" points="${pts([B,Dd,[Dd[0],Dd[1]+th],[B[0],B[1]+th]])}"/>`;
  let g='';for(let x=-70;x<=5*GX+70;x+=95){const a=P(x,-70),b=P(x,4*GY+70);g+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`}
  for(let y=-70;y<=4*GY+70;y+=85){const a=P(-70,y),b=P(5*GX+70,y);g+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`}
  s+=`<g class="m-grid" stroke-width="1">${g}</g>`;
  const y0=2*GY+26,y1=3*GY-26;
  s+=`<polygon class="m-river" points="${pts([[-70,y0],[5*GX+70,y0],[5*GX+70,y1],[-70,y1]].map(([x,y])=>P(x,y,.5)))}"/>`;
  /* roads below buildings */
  let rd='';for(let r=0;r<5;r++){const a=P(-70,r*GY,.9),b=P(5*GX+70,r*GY,.9);rd+=`<line class="road" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" style="stroke-width:${22*K/.7}"/>`}
  for(let cc=0;cc<6;cc++){const a=P(cc*GX,-70,.9),b=P(cc*GX,4*GY+70,.9);rd+=`<line class="road" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" style="stroke-width:${22*K/.7}"/>`}
  D.neutral.forEach(e=>{const a=P(e.a[0]*GX,e.a[1]*GY,1),b=P(e.b[0]*GX,e.b[1]*GY,1);rd+=`<line class="road-n" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`});
  s+=rd;
  if(o.bld!==false){let out='';
    SCENE.forEach(b=>{
      if(b.park){const q=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]].map(([x,y])=>P(x,y,b.h));out+=`<polygon class="m-park" points="${pts(q)}"/>`;
        b.trees.forEach(([x,y])=>{const p=P(x,y,3),p2=P(x,y,22);out+=`<polygon class="m-tree" points="${p[0]-5*K/.7},${p[1]} ${p[0]+5*K/.7},${p[1]} ${p2[0]},${p2[1]}"/>`});return}
      const t=[[b.x0,b.y0],[b.x1,b.y0],[b.x1,b.y1],[b.x0,b.y1]].map(([x,y])=>P(x,y,b.h));
      const rf=[P(b.x1,b.y0,b.h),P(b.x1,b.y1,b.h),P(b.x1,b.y1,0),P(b.x1,b.y0,0)],lf=[P(b.x0,b.y1,b.h),P(b.x1,b.y1,b.h),P(b.x1,b.y1,0),P(b.x0,b.y1,0)];
      out+=`<polygon class="b-l" points="${pts(lf)}"/><polygon class="b-r" points="${pts(rf)}"/><polygon class="b-t ${b.glow?'g':''}" points="${pts(t)}"/>`});
    s+=out}
  /* segments */
  if(o.under)s+=o.under(P,K);
  let sg='';
  (o.segs||[]).forEach(it=>{const sd=it.seg,a=P(sd.a[0]*GX,sd.a[1]*GY,2),b=P(sd.b[0]*GX,sd.b[1]*GY,2),st=it.st,col=STC[st],
      w=(st==='bad'?7:st==='ok'?3.5:4.5)*(K/.7)*(it.w||1),da=st==='unk'?`${11*K/.7} ${8*K/.7}`:'';
    sg+=`<g data-id="${sd.id}" opacity="${it.op??1}" style="cursor:pointer">
     <line class="seg-halo" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="${w+9*K/.7}"/>
     <line class="seg-line" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${col}" stroke-width="${w}" ${da?`stroke-dasharray="${da}" stroke-linecap="butt"`:'stroke-linecap="round"'}/>
     ${it.flow&&st==='ok'?`<line class="flow" x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#fff" stroke-opacity=".85" stroke-width="${1.6*K/.7}" stroke-dasharray="2 17" stroke-linecap="round"/>`:''}
     <line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="transparent" stroke-width="${30*K/.7}"/></g>`});
  s+=sg;
  if(o.sel&&BYID[o.sel]){const sd=BYID[o.sel],[mx,my]=mid(sd),p=P(mx,my,2),a=P(sd.a[0]*GX,sd.a[1]*GY,2),b=P(sd.b[0]*GX,sd.b[1]*GY,2),st=o.selSt||'bad';
    s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--halo)" stroke-width="${2.5*K/.7}" stroke-linecap="round" filter="url(#glow)" opacity=".9"/>
     <ellipse cx="${p[0]}" cy="${p[1]}" rx="${64*K/.7}" ry="${32*K/.7}" fill="${STC[st]}" fill-opacity=".10" stroke="var(--halo)" stroke-opacity=".6" stroke-width="1.5"/>`;
    if(o.beam!==false)s+=`<line x1="${p[0]}" y1="${p[1]}" x2="${p[0]}" y2="${p[1]-92*K/.7}" stroke="var(--halo)" stroke-width="2" opacity=".8"/>
     <polygon points="${p[0]},${p[1]-104*K/.7} ${p[0]+7},${p[1]-96*K/.7} ${p[0]},${p[1]-88*K/.7} ${p[0]-7},${p[1]-96*K/.7}" fill="var(--halo)"/>`}
  return {svg:s,P};
}
const GLOBAL_DEFS=`<svg width="0" height="0" style="position:absolute"><defs>
 <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <filter id="glow2" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter>
 <linearGradient id="gPlate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--m-plate-a)"/><stop offset="1" stop-color="var(--m-plate-b)"/></linearGradient></defs></svg>`;
/* framed mini map (for detail / scenario pages). items:[{seg,st,op,flow}] */
function isoBox(W,H,items,opt={}){
  if(DS.kind==='real')return miniHTML(W,H,items,opt);
  const f=isoFit(W,H,opt.pad??30,opt.padT??24,opt.padB??24);
  const r=isoRender({...f,segs:items,sel:opt.sel,selSt:opt.selSt,beam:false,hs:opt.hs,bld:opt.bld,under:opt.under});
  return `<svg class="isobox" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${r.svg}</svg>`;
}
/* flat schematic thumb: highlight one segment */
function thumb(seg,st,W=240,H=120){
  if(DS.kind==='real')return flatThumb(seg,st,W,H);
  const sx=(W-30)/(5*GX),sy=(H-24)/(4*GY),p=(c,r)=>[15+c*GX*sx,12+r*GY*sy];
  let s='';D.neutral.concat(SEGS).forEach(e=>{const a=p(e.a[0],e.a[1]),b=p(e.b[0],e.b[1]);
    s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--line)" stroke-width="1.5"/>`});
  const a=p(seg.a[0],seg.a[1]),b=p(seg.b[0],seg.b[1]);
  s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${STC[st]}" stroke-width="${st==='bad'?5:3.5}" ${st==='unk'?'stroke-dasharray="6 4"':''} stroke-linecap="round"/>`;
  s+=`<circle cx="${(a[0]+b[0])/2}" cy="${(a[1]+b[1])/2}" r="9" fill="none" stroke="var(--text)" stroke-width="1.2" opacity=".7"/>`;
  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${s}</svg>`;
}
