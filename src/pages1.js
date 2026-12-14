/* ============ analysis page ============ */
BASE=compute({w:1.2,s:5,d:2.0},[]);
const zoneOf=s=>DS.kind==='demo'?(s.a[1]<=2?'종로구 일대':'중구 일대'):s.gu?s.gu+(s.name?' '+s.name:''):DS.area.n+' 일대';
function summaryText(r,c){
  const v=r.v,parts=[];
  r.fails.forEach(f=>{
    if(f.k==='w')parts.push(`폭 <em>${v.w.toFixed(1)}m</em>가 기준 ${c.w.toFixed(1)}m보다 <em>${Math.abs(f.diff).toFixed(1)}m</em> 부족합니다`);
    if(f.k==='s')parts.push(`경사 <em>${v.s.toFixed(1)}%</em>가 기준 ${c.s.toFixed(1)}%를 <em>${f.diff.toFixed(1)}%p</em> 넘습니다`);
    if(f.k==='d')parts.push(`단차 <em>${v.d.toFixed(1)}cm</em>가 기준 ${c.d.toFixed(1)}cm를 <em>${f.diff.toFixed(1)}cm</em> 넘습니다`);
    if(f.k==='o')parts.push(`통행을 막는 <strong>장애물</strong>이 있습니다`)});
  if(r.st==='ok')return `네 가지 조건을 모두 충족합니다. 폭 <em>${v.w.toFixed(1)}m</em> · 경사 <em>${v.s.toFixed(1)}%</em> · 단차 <em>${v.d.toFixed(1)}cm</em> · 장애물 없음.`;
  const un=r.unks.map(k=>KN[k]);
  let t=parts.length?parts.join(', ')+'.':'';
  if(un.length)t+=(t?' ':'')+`${josa(un.join('·'),'은/는')} 아직 조사되지 않아 <strong>판정을 보류</strong>했습니다.`;
  if(r.st==='unk')t+=' 현장조사 후 충족 여부를 확정할 수 있습니다.';
  return t;
}
function pgAnalysis(){
  return `<div id="tags"></div><div id="mapbar"><div id="mapctl"></div>${DS.kind==='real'?searchHTML():''}</div><div id="mapload"></div><div id="attr"></div><div id="callout"></div>${condPanel()}
  <aside class="panel" id="right">${resTabs('analysis')}<div class="rsum" id="aSum"></div>
    <div class="rtools"><div class="chips" id="chips"></div><select id="sortSel" class="field" aria-label="정렬"><option value="id">ID순</option><option value="state">상태순</option><option value="len">연장순</option></select></div>
    <div class="list" id="list"></div></aside>
  <div id="maplegend" class="panel">
    ${[['ok','충족'],['bad','제약'],['unk','미확인'],['flow','최대 연결망'],['robot','로봇 이동']].map(([k,n])=>{const v=S.layers[k]!==false;return `<div class="lyr" data-act="layer" data-arg="${k}" role="checkbox" aria-checked="${v}"><span class="cb ${v?'on':''}"></span>${k==='flow'?'<i class="gl flowk"></i>':k==='robot'?'<i class="gl robotk"></i>':'<i class="gl '+(k==='ok'?'':k)+'"></i>'}<span>${n}</span></div>`}).join('')}
  </div>`;
}
let LAST=null;
function mapItems(cur,mods,bef){
  const lg=new Set();cur.cs.forEach(c=>{if(c.len===cur.largest)c.ids.forEach(i=>lg.add(i))});
  return SEGS.map(s=>{const r=cur.res[s.id];const chg=mods.length&&bef.res[s.id].st!==r.st;const sm=siteMapInfo();return{seg:s,st:r.st,flow:S.layers.flow&&lg.has(s.id),w:chg?1.35:1,op:S.layers[r.st]?(sm&&!sm[s.id]?.35:1):.1}})
}
function updAnalysis(){if(!$('#aSum'))return;
  updCond();
  const cur=compute(crit(),[]),bef=cur;LAST={cur,bef};
  const n=SEGS.length,[po,pb,pu]=pct3([cur.cnt.ok,cur.cnt.bad,cur.cnt.unk]);
  const mx=Math.max(1,...Object.values(cur.rs));
  $('#aSum').innerHTML=`<div class="stack">${[['a',cur.cnt.ok],['b',cur.cnt.bad],['c',cur.cnt.unk]].map(([k,v])=>`<i class="${k}" style="flex:${v};${v?'':'display:none'}"></i>`).join('')}</div>
   <div class="a3"><div><span class="hint" title="${HELP.ok}"><i class="gl"></i>충족</span><b class="num">${fmtN(cur.cnt.ok)}</b><small>${po}%</small></div><div><span class="hint" title="${HELP.bad}"><i class="gl bad"></i>제약</span><b class="num">${fmtN(cur.cnt.bad)}</b><small>${pb}%</small></div><div><span class="hint" title="${HELP.unk}"><i class="gl unk"></i>미확인</span><b class="num">${fmtN(cur.cnt.unk)}</b><small>${pu}%</small></div></div>
   <div class="a2"><div><small class="hint" title="${HELP.km}">충족 구간 총연장</small><b class="num">${kmf(cur.km)}<em>km</em></b></div><div><small class="hint" title="${HELP.net}">가장 큰 충족 연결망</small><b class="num">${kmf(cur.largest)}<em>km</em></b></div></div>
   <div class="why2"><small>제약 사유 <span>(한 구간에 여러 사유 가능)</span></small>${[['w','보도 폭'],['s','경사'],['d','단차'],['o','장애물']].map(([k,nm])=>`<div><span>${nm}</span><i><u style="width:${cur.rs[k]/mx*100}%"></u></i><b class="num">${fmtN(cur.rs[k])}</b></div>`).join('')}</div>`;
  const ord={bad:0,unk:1,ok:2};
  let arr=SEGS.map(s=>cur.res[s.id]);
  const cnts={all:arr.length,ok:cur.cnt.ok,bad:cur.cnt.bad,unk:cur.cnt.unk};
  $('#chips').innerHTML=[['all','전체'],['ok','충족'],['bad','제약'],['unk','미확인']].map(([k,nm])=>`<button class="chip ${S.filter===k?'on':''}" data-act="filter" data-arg="${k}">${nm}</button>`).join('');
  if(S.filter!=='all')arr=arr.filter(r=>r.st===S.filter);
  arr.sort((a,b)=>S.sort==='len'?b.seg.len-a.seg.len:S.sort==='state'?ord[a.st]-ord[b.st]||a.id.localeCompare(b.id):a.id.localeCompare(b.id));
  $('#sortSel').value=S.sort;
  if(S.sel&&BYID[S.sel]){const i=arr.findIndex(r=>r.id===S.sel);if(i>=300){const [x]=arr.splice(i,1);arr.unshift(x)}}
  $('#list').innerHTML=arr.length?arr.slice(0,300).map(r=>itemHTML(r,cur)).join('')+(arr.length>300?`<div class="note" style="padding:10px 12px 14px">${fmtN(arr.length)}개 중 300개만 표시합니다. 지도에서 구간을 누르면 바로 찾을 수 있습니다.</div>`:''):emptyBox('이 필터에 해당하는 구간이 없습니다','운행조건을 완화하거나 필터를 “전체”로 바꿔 보세요.','필터 해제','filter','all');
  drawMap(cur,[],cur);
}
function itemHTML(r,cur){
  const s=r.seg,sel=S.sel===s.id;
  const rs=reason(r);
  let h=`<div class="item ${sel?'sel':''}" data-id="${s.id}"><div class="r" data-act="select" data-arg="${s.id}">${gl(r.st)}<span class="id">${s.id}</span><span class="rs ${r.st==='ok'?'':r.st}" title="${esc(rs)}">${esc(rs)}</span><span class="ln">${fmtN(s.len)}m</span></div>`;
  if(sel){const v=r.v;
    const fx=(k,lab,val,unit)=>{const f=r.fails.find(x=>x.k===k),un=r.unks.includes(k);
      const cls=f?'bad':un?'unk':'ok';
      return `<div class="fact"><small><span>${lab}</span>${pv(r.v.src[k])}</small><b class="${cls}">${k==='o'?(val==null?'미확인':val):val==null?'미확인':(+val).toFixed(1)+`<span class="u">${unit}</span>`}</b></div>`};
    h+=`<div class="more"><div class="facts">${fx('w','폭',v.w,'m')}${fx('s','경사',v.s,'%')}${fx('d','단차',v.d,'cm')}${fx('o','장애물',v.o,'')}</div>
    <div class="acts"><button class="btn sm" data-go="#/segment/${s.id}">구간 상세 보기</button><button class="btn sm" data-act="survey" data-arg="${s.id}">현장조사 값 입력</button></div></div>`}
  return h+'</div>';
}
function emptyBox(t,s,btn,act,arg){return `<div class="ph" style="margin:14px 10px;padding:30px 20px;flex-direction:column;gap:6px"><b style="color:var(--text);font-size:16px">${t}</b><span>${s}</span>${btn?`<button class="btn sm" style="margin-top:10px" data-act="${act}" data-arg="${arg}">${btn}</button>`:''}</div>`}
let MAPF=null;
function rangeText(){if(DS.kind!=='real')return '';const a=DS.area||{};
  if(DS.key==='seoul:all'){const sc=S.scope;if(!sc)return `서울 25개 구 전체`;if(sc.gu)return `${esc(sc.gu)} 행정구역`;const b=sc.bbox,w=hav([b[0],b[1]],[b[0],b[3]])/1000,h=hav([b[0],b[1]],[b[2],b[1]])/1000;return `${esc(sc.n||'지도 범위')} ${w.toFixed(1)}×${h.toFixed(1)}km (점선)`}
  if(DS.src==='seoul')return `업로드 파일 ${esc(DS.file||'')}`;
  if(DS.range==='admin')return `${esc(a.n)} 행정경계`;
  if(a.bbox){const w=hav([a.bbox[0],a.bbox[1]],[a.bbox[0],a.bbox[3]])/1000,h=hav([a.bbox[0],a.bbox[1]],[a.bbox[2],a.bbox[1]])/1000;return `${DS.range==='admin-fallback'?esc(a.n)+' 경계 조회 실패 → 구청 주변 ':''}지도 범위 ${w.toFixed(1)}×${h.toFixed(1)}km (점선)`}
  return esc(a.n||'')}
function ctlRender(){
  if(route().p[0]==='brief')return;
  const real=DS.kind==='real';
  $('#mapctl').innerHTML=real?`<div class="seg2 rg"><select class="rsel" data-sel="base" aria-label="지도 유형">${BASEOPT().map(([k,n])=>`<option value="${k}" ${curBaseKey()===k?'selected':''}>${n}</option>`).join('')}</select></div><div class="seg2 sm"><button data-act="zoom" data-arg="1" aria-label="확대">＋</button><button data-act="zoom" data-arg="-1" aria-label="축소">－</button><button data-act="zoom" data-arg="0">분석 범위 전체</button></div>`
    :`<span class="dsstat">시연용 가상 격자 · 실제 지도를 불러오지 못했을 때 쓰는 화면입니다 <a style="text-decoration:underline;cursor:pointer;color:var(--text)" data-act="retry">다시 불러오기</a></span>`;
}
function drawMap(cur,mods,bef){
  ctlRender();
  if(DS.kind==='real'){$('#map').style.display='none';const lm=$('#lmap');if(lm.style.display!=='block'){lm.style.display='block';initLeaflet();LM&&LM.resize();applyBase()}drawLeaflet(cur,mods,bef);$('#attr').style.display='block';return}
  $('#lmap').style.display='none';$('#map').style.display='block';$('#attr').style.display='none';
  const f=isoFit(1010,900,10,30,20);MAPF={K:f.K,ox:f.ox+420,oy:f.oy+92};
  const sel=BYID[S.sel],st=sel?cur.res[S.sel].st:null;
  const SM=!!siteMapInfo();const r=isoRender({...MAPF,segs:mapItems(cur,mods,bef),sel:SM?null:S.sel,selSt:st,under:(P,K)=>isoSiteUnder(P,K)});
  let pins='';const KK=MAPF.K/.7;
  SEGS.forEach(s=>{const st=cur.res[s.id].st;if(SM||st==='ok'||!S.layers[st])return;const [mx,my]=mid(s),p=r.P(mx,my,2),h=24*KK,rad=11*KK,col=STC[st],cx=p[0],cy=p[1]-h,sel=s.id===S.sel;
    const hex=[0,1,2,3,4,5].map(i=>[cx+rad*Math.cos(Math.PI/3*i+Math.PI/6),cy+rad*Math.sin(Math.PI/3*i+Math.PI/6)].join(',')).join(' ');
    pins+=`<g data-id="${s.id}" style="cursor:pointer" opacity="${sel?0:1}"><line x1="${cx}" y1="${p[1]}" x2="${cx}" y2="${cy+rad}" stroke="${col}" stroke-width="1.5" opacity=".7"/><ellipse cx="${cx}" cy="${p[1]}" rx="${6*KK}" ry="${3*KK}" fill="${col}" opacity=".5"/><polygon points="${hex}" fill="var(--panel-solid)" stroke="${col}" stroke-width="2" ${st==='unk'?'stroke-dasharray="4 3"':''} filter="url(#glow)"/><text x="${cx}" y="${cy+5*KK}" text-anchor="middle" font-size="${15*KK}" font-weight="800" fill="${col}" font-family="sans-serif">${st==='bad'?'!':'?'}</text></g>`});
  $('#map').innerHTML=`<svg width="1920" height="1080" viewBox="0 0 1920 1080">${r.svg}${pins}</svg>`;
  /* tags */
  const K=MAPF.K;let t='';
  const zl=[['종로구 일대',.6,-.55],['중구 일대',4.7,3.9]].map(([n,cx,cy])=>{const p=r.P(cx*GX,cy*GY,0);return `<div class="zone" style="left:${p[0]}px;top:${p[1]}px">${n}</div>`}).join('');
  const rv=r.P(.5*GX,2.5*GY,2);
  t+=zl+`<div class="zone" style="left:${rv[0]}px;top:${rv[1]}px;color:var(--m-river-line)">하천(가상)</div>`;
  if(SM){$('#callout').style.display='none';$('#tags').innerHTML=t+isoSiteTags(r.P,MAPF.K);return}
  S.cart.filter(i=>i!==S.sel).forEach(i=>{const sd=BYID[i],[mx,my]=mid(sd),p=r.P(mx,my,2);const rr=cur.res[i];
    t+=`<div class="mtag ${rr.st}" style="left:${p[0]}px;top:${p[1]-14}px"><i></i><b>${i}</b><span style="color:var(--muted)">${ST[rr.st]}</span></div>`});
  if(sel){const [mx,my]=mid(sel),p=r.P(mx,my,2),rr=cur.res[S.sel];
    t+=`<div class="mtag main ${rr.st}" style="left:${p[0]}px;top:${p[1]-108*K/.7-6}px"><i></i><b>${sel.id}</b><span style="color:var(--${rr.st});font-weight:700">${ST[rr.st]}</span><span style="color:var(--muted)">${sel.len}m</span></div>`;
    const co=$('#callout');let cx=p[0]-352-86,cy=p[1]-30;cx=Math.max(420,cx);cy=Math.max(170,Math.min(cy,820));
    co.style.left=cx+'px';co.style.top=cy+'px';co.innerHTML=`<div class="h"><span>분석 요약 · ${sel.id}</span><span class="tag ${rr.st}">${ST[rr.st]}</span></div><p>${summaryText(rr,crit())}</p>`;co.style.display='block'}
  else $('#callout').style.display='none';
  $('#tags').innerHTML=t;
}
function selectSeg(id,scroll){if(route().p[0]==='sites'){const si=siteBySeg(id);if(si)pickSite(si.rid);return}S.sel=id;updAnalysis();if(scroll){const el=$(`.item[data-id="${id}"]`);el&&el.scrollIntoView({block:'center'})}}
