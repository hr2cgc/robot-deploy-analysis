/* ============ analysis page ============ */
BASE=compute({w:1.2,s:5,d:2.0},[]);
const zoneOf=s=>DS.kind==='demo'?(s.a[1]<=2?'종로구 일대':'중구 일대'):DS.area.n+' 일대';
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
  return `
  <div id="tags"></div>
  <div id="mapctl"></div><div id="areactl"></div><div id="dsline" class="dsstat"></div><div id="mapload"></div><div id="attr"></div>
  <div id="cond"></div>
  <div id="callout"></div>
  <aside class="panel" id="left">
    <div class="lbl"><span>운행 가능 판정</span><span id="presetName" class="mono" style="color:var(--text)"></span></div>
    <div class="hero"><span class="big num" id="hOk">22</span><span class="of num">/ <span id="hN">40</span> 구간</span></div>
    <div class="hero-sub"><span>충족 구간 총연장 <b id="hKm">18.4</b>km</span><span class="delta" id="hDelta" style="display:none"></span></div>
    <div class="stack" id="stack"></div>
    <div class="legend3" id="legend3"></div>
    <div class="sec" style="margin-top:16px;padding-top:14px">
      <div class="lbl"><span>로봇 유형</span></div>
      <div class="seg" id="presetSeg" style="margin-top:8px"><button data-act="preset" data-arg="snow">제설</button><button data-act="preset" data-arg="patrol">순찰</button><button data-act="preset" data-arg="clean">청소</button></div>
      <div class="preset">예시 운행조건 · 실제 분석 시 도입 로봇의 제조사 제원과 실증조건을 적용</div>
      <div class="slider"><div class="row"><span>최소 보도 폭</span><b id="vW"></b></div><input type="range" id="rW" min="0.8" max="2.0" step="0.1"></div>
      <div class="slider"><div class="row"><span>최대 경사</span><b id="vS"></b></div><input type="range" id="rS" min="0" max="10" step="0.5"></div>
      <div class="slider"><div class="row"><span>최대 단차</span><b id="vD"></b></div><input type="range" id="rD" min="0.5" max="3" step="0.1"></div>
    </div>
    <div class="sec" style="margin-top:14px;padding-top:12px">
      <div class="lbl"><span>제약 사유 (중복 포함)</span><span id="whyN" class="mono"></span></div>
      <div class="why" id="why"></div>
    </div>
    <div class="sec" style="margin-top:14px;padding-top:12px">
      <div class="lbl"><span>연결망 <span style="color:var(--dim)">· 충족 구간이 교차로로 이어진 묶음</span></span></div>
      <div style="display:flex;gap:30px;margin-top:6px">
        <div><div class="sub">최대 연결망 총연장</div><div class="bigfig" style="font-size:22px"><span id="cLong"></span><span style="font-size:14px;color:var(--muted);margin-left:2px">km</span></div></div>
        <div><div class="sub">연결 덩어리</div><div class="bigfig" style="font-size:22px"><span id="cN"></span><span style="font-size:14px;color:var(--muted);margin-left:2px">개</span></div></div>
      </div>
    </div>
    <div class="foot-btns"><button class="btn" data-act="reset">기준 초기화</button><button class="btn solid" data-go="#/scenarios">개선 시나리오 보기</button></div>
  </aside>
  <aside class="panel" id="right">
    <div class="rhead"><h3>구간 목록</h3><select id="sortSel" class="field" style="width:122px;height:32px;font-size:14px;padding:0 28px 0 10px"><option value="id">ID순</option><option value="state">상태순</option><option value="len">연장순</option></select></div>
    <div class="chips" id="chips"></div>
    <div class="list" id="list"></div>
    <div class="rfoot"><button class="btn solid" id="cmpBtn" data-go="#/compare">비교하기</button></div>
  </aside>
  <div id="maplegend" class="panel" style="left:420px;bottom:158px;width:236px;padding:14px 16px">
    <div class="lbl" style="margin-bottom:8px"><b style="color:var(--text)">지도 표시</b></div>
    ${[['ok','충족 구간'],['bad','제약 구간'],['unk','미확인 구간'],['flow','최대 연결망 표시']].map(([k,n])=>`<div class="lyr" data-act="layer" data-arg="${k}" role="checkbox" aria-checked="${S.layers[k]}"><span class="cb ${S.layers[k]?'on':''}"></span>${k==='flow'?'':'<i class="gl '+(k==='ok'?'':k)+'"></i>'}<span>${n}</span></div>`).join('')}
    <div class="maphint" id="mapHint" style="margin-top:10px;padding-top:10px;border-top:1px solid var(--line2);line-height:1.6">드래그: 이동<br>우클릭 드래그: 회전·기울기<br>휠: 확대·축소</div>
  </div>
  <div id="dock">
    <div class="tg" data-act="scenOn"><span class="sw" id="scenSw"></span><span>개선 시나리오 적용</span></div>
    <div id="dockInfo" class="sub" style="max-width:190px;line-height:1.4"></div>
    <div class="kp" id="kp"></div>
  </div>
  <div class="fl" id="flTxt"></div>
  <div class="fr">기준일 ${today} · ${DS.name} · ${SEGS.length}개 구간</div>`;
}
let LAST=null;
function mapItems(cur,mods,bef){
  const lg=new Set();cur.cs.forEach(c=>{if(c.len===cur.largest)c.ids.forEach(i=>lg.add(i))});
  return SEGS.map(s=>{const r=cur.res[s.id];const chg=mods.length&&bef.res[s.id].st!==r.st;const sm=siteMapInfo();return{seg:s,st:r.st,flow:S.layers.flow&&lg.has(s.id),w:chg?1.35:1,op:S.layers[r.st]?(sm&&!sm[s.id]?.35:1):.1}})
}
function updAnalysis(){if(!$('#hOk'))return;
  const mods=S.scenOn?activeMods():[];
  const cur=compute(crit(),mods),bef=S.scenOn?compute(crit(),[]):cur;LAST={cur,bef};
  const pk=['snow','patrol','clean'].find(k=>PRESETS[k].w===S.w&&PRESETS[k].s===S.s&&PRESETS[k].d===S.d);S.preset=pk||'custom';
  $('#presetName').textContent=pk?PRESETS[pk].name+' 기준':'사용자 조정';
  $$('#presetSeg button').forEach(b=>b.classList.toggle('on',b.dataset.arg===pk));
  $('#hOk').textContent=cur.cnt.ok.toLocaleString();$('#hN').textContent=SEGS.length.toLocaleString();$('#hOk').style.fontSize=cur.cnt.ok>=10000?'64px':cur.cnt.ok>=1000?'76px':'';$('#hKm').textContent=kmf(cur.km);
  const dl=cur.cnt.ok-BASE.cnt.ok,hd=$('#hDelta');
  if(dl!==0||Math.abs(cur.km-BASE.km)>0){hd.style.display='';hd.textContent=`제설 기본값 대비 ${dl>0?'+':dl<0?'−':'±'}${Math.abs(dl)}구간`}else hd.style.display='none';
  $('#stack').innerHTML=`<i class="a" style="flex:${cur.cnt.ok};${cur.cnt.ok?'':'display:none'}"></i><i class="b" style="flex:${cur.cnt.bad};${cur.cnt.bad?'':'display:none'}"></i><i class="c" style="flex:${cur.cnt.unk};${cur.cnt.unk?'':'display:none'}"></i>`;
  $('#legend3').innerHTML=`<span><i class="gl"></i>충족 <b>${cur.cnt.ok.toLocaleString()}</b></span><span><i class="gl bad"></i>제약 <b>${cur.cnt.bad.toLocaleString()}</b></span><span><i class="gl unk"></i>미확인 <b>${cur.cnt.unk.toLocaleString()}</b></span>`;
  $('#vW').innerHTML=`${S.w.toFixed(1)}<small>m</small>`;$('#vS').innerHTML=`${S.s.toFixed(1)}<small>%</small>`;$('#vD').innerHTML=`${S.d.toFixed(1)}<small>cm</small>`;
  [['rW',S.w,.8,2],['rS',S.s,0,10],['rD',S.d,.5,3]].forEach(([id,v,a,b])=>{const e=$('#'+id);e.value=v;e.style.setProperty('--p',((v-a)/(b-a)*100)+'%')});
  const mx=Math.max(1,cur.cnt.bad,...Object.values(cur.rs));
  $('#why').innerHTML=[['w','보도 폭'],['s','경사'],['d','단차'],['o','장애물']].map(([k,n])=>`<div><span>${n}</span><span class="tr"><i style="width:${cur.rs[k]/mx*100}%"></i></span><b>${cur.rs[k]}</b></div>`).join('');
  $('#whyN').textContent=`제약 ${cur.cnt.bad}구간`;
  $('#cLong').textContent=kmf(cur.largest);$('#cN').textContent=cur.comps;
  /* list */
  const ord={bad:0,unk:1,ok:2};
  let arr=SEGS.map(s=>cur.res[s.id]);
  const cnts={all:arr.length,ok:cur.cnt.ok,bad:cur.cnt.bad,unk:cur.cnt.unk};
  $('#chips').innerHTML=[['all','전체'],['ok','충족'],['bad','제약'],['unk','미확인']].map(([k,n])=>`<button class="chip ${S.filter===k?'on':''}" data-act="filter" data-arg="${k}">${n} <b>${cnts[k].toLocaleString()}</b></button>`).join('');
  if(S.filter!=='all')arr=arr.filter(r=>r.st===S.filter);
  arr.sort((a,b)=>S.sort==='len'?b.seg.len-a.seg.len:S.sort==='state'?ord[a.st]-ord[b.st]||a.id.localeCompare(b.id):a.id.localeCompare(b.id));
  $('#sortSel').value=S.sort;
  $('#list').innerHTML=arr.length?arr.slice(0,300).map(r=>itemHTML(r,cur)).join('')+(arr.length>300?`<div class="note" style="padding:14px 12px">구간이 많아 300개만 표시합니다. 위 검색창에 구간 ID를 입력하거나 필터를 쓰세요.</div>`:''):emptyBox('이 필터에 해당하는 구간이 없습니다','기준을 완화하거나 필터를 “전체”로 바꿔 보세요.','필터 해제','filter','all');
  const cn=S.cart.length;$('#cmpBtn').textContent=cn>=2?`${cn}개 구간 비교하기`:'비교할 구간을 2개 이상 담아 주세요';$('#cmpBtn').disabled=cn<2;
  /* dock */
  $('#scenSw').classList.toggle('on',!!S.scenOn);
  const ac=activeMods();$('#dockInfo').textContent=ac.length?ac.map(k=>SCEN.find(x=>x.key===k).short).join(' · '):'적용할 시나리오가 없습니다';
  const aft=compute(crit(),ac),b0=compute(crit(),[]);
  const sh=(a,b,f=x=>x,u='')=>S.scenOn&&ac.length?`${f(a)}<i>→</i>${f(b)}${u?`<span>${u}</span>`:''}<u>${b>=a?'+':'−'}${f(Math.abs(b-a))}</u>`:`${f(a)}${u?`<span>${u}</span>`:''}`;
  $('#kp').className='kp'+(S.scenOn&&ac.length?'':' off');
  $('#kp').innerHTML=`<div><small>충족 구간</small><b>${sh(b0.cnt.ok,aft.cnt.ok)}</b></div><div><small>충족 구간 총연장</small><b>${sh(b0.km,aft.km,kmf,'km')}</b></div><div><small>최대 연결망</small><b>${sh(b0.largest,aft.largest,kmf,'km')}</b></div>`;
  /* map */
  drawMap(cur,mods,bef);
  if($('#cond'))$('#cond').innerHTML=`<b>${S.preset==='custom'?'사용자 조정':PRESETS[S.preset].name+' 로봇'}</b><i>|</i>폭 ≥ ${S.w.toFixed(1)}m<i>·</i>경사 ≤ ${S.s.toFixed(1)}%<i>·</i>단차 ≤ ${S.d.toFixed(1)}cm<i>·</i>장애물 없음${mods.length?`<i>|</i>시나리오 ${mods.length}개 적용 중`:''}`;
}
function itemHTML(r,cur){
  const s=r.seg,sel=S.sel===s.id,inCart=S.cart.includes(s.id);
  const rs=reason(r);
  let h=`<div class="item ${sel?'sel':''}" data-id="${s.id}"><div class="r" data-act="select" data-arg="${s.id}"><span class="cb ${inCart?'on':''}" data-act="cart" data-arg="${s.id}" role="checkbox" aria-checked="${inCart}" aria-label="${s.id} 비교에 담기"></span>${gl(r.st)}<span class="id">${s.id}</span><span class="rs ${r.st==='ok'?'':r.st}" title="${esc(rs)}">${esc(rs)}</span><span class="ln">${s.len}m</span></div>`;
  if(sel){const v=r.v,c=crit();
    const fx=(k,lab,val,u,unit)=>{const f=r.fails.find(x=>x.k===k),un=r.unks.includes(k);
      const cls=f?'bad':un?'unk':'ok';let em='';
      if(f&&k!=='o')em=`<em>${f.diff>0?'+':'−'}${Math.abs(f.diff).toFixed(1)}</em>`;
      return `<div class="fact"><small><span>${lab} ${pv(r.v.src[k])}</span><span style="color:var(--${cls});font-weight:700">${f?'제약':un?'미확인':'충족'}</span></small><b class="${cls}">${k==='o'?(val==null?'미확인':val):val==null?'미확인':(+val).toFixed(1)+`<span style="font-size:14px;color:var(--muted);margin-left:2px">${unit}</span>`}${em}</b></div>`};
    h+=`<div class="more"><div class="facts">${fx('w','폭',v.w,'', 'm')}${fx('s','경사',v.s,'','%')}${fx('d','단차',v.d,'','cm')}${fx('o','장애물',v.o,'','')}</div>
    <div class="acts"><button class="btn sm" data-go="#/segment/${s.id}">상세 보기</button><button class="btn sm" data-act="cart" data-arg="${s.id}">${inCart?'비교에서 빼기':'비교에 담기'}</button></div></div>`}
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
  const real=DS.kind==='real',ak=S.areaKey;
  const favs=Object.entries(AREAS).filter(([k])=>k.startsWith('fav:')||k.startsWith('file:'));
  $('#mapctl').innerHTML=real?`<div class="seg2 rg"><select class="rsel" data-sel="base" aria-label="지도 유형">${BASEOPT().map(([k,n])=>`<option value="${k}" ${(S.base==='auto'?'basic':S.base)===k?'selected':''}>${n}</option>`).join('')}</select></div><div class="seg2"><button class="${S.pitch?'':'on'}" data-act="pitch3" data-arg="2">2D</button><button class="${S.pitch?'on':''}" data-act="pitch3" data-arg="3">3D</button></div><div class="seg2 sm"><button data-act="zoom" data-arg="1" aria-label="확대">＋</button><button data-act="zoom" data-arg="-1" aria-label="축소">－</button><button data-act="zoom" data-arg="0">분석 범위 전체</button></div>`
    :`<span class="dsstat">대체 시연 화면(가상 격자) · 실제 지도를 불러오지 못했을 때 쓰는 화면입니다 <a style="text-decoration:underline;cursor:pointer;color:var(--text)" data-act="retry">실제 지도 다시 불러오기</a></span>`;
  const ST=DS.key==='seoul:all',sc=S.scope;
  if(ST){$('#areactl').innerHTML=`<div class="seg2 rg"><select class="rsel" data-sel="area" aria-label="분석 지역"><option value="scope:all" ${!sc?'selected':''}>서울 전체</option>${sc&&sc.bbox?`<option value="" selected>${esc(sc.n||'지도 범위')}</option>`:''}<optgroup label="자치구">${GU.map(([n])=>`<option value="gu:${n}" ${sc&&sc.gu===n?'selected':''}>${n}</option>`).join('')}</optgroup>${favs.length?`<optgroup label="저장한 분석 지역">${favs.filter(([k,a])=>a.bbox).map(([k,a])=>`<option value="${k}">${esc(a.n)}</option>`).join('')}</optgroup>`:''}</select><button data-act="viewArea" title="지금 지도에 보이는 범위만 분석합니다">지도 범위 분석</button><button data-act="areaMgr">지역 관리</button></div>`}
  else $('#areactl').innerHTML=`<div class="seg2 rg"><select class="rsel" data-sel="area" aria-label="분석 지역">${!real?`<option value="" selected>분석 지역 선택</option>`:''}${ak.startsWith('view:')?`<option value="" selected>지도 범위 (직접 지정)</option>`:''}${DS.src==='seoul'?`<option value="" selected>업로드 파일</option>`:''}<optgroup label="자치구">${GU.map(([n])=>`<option value="gu:${n}" ${real&&ak==='gu:'+n&&DS.src!=='seoul'?'selected':''}>${n}</option>`).join('')}</optgroup>${favs.length?`<optgroup label="저장한 분석 지역">${favs.map(([k,a])=>`<option value="${k}" ${real&&ak===k&&DS.src!=='seoul'?'selected':''}>${esc(a.n)}</option>`).join('')}</optgroup>`:''}</select>${real?'<button data-act="viewArea" title="지금 지도에 보이는 범위를 분석합니다">지도 범위 분석</button>':''}<button data-act="areaMgr">지역 관리</button></div>`;
  const dl=$('#dsline');if(dl){dl.style.display=real?'':'none';dl.innerHTML=real?`범위: ${rangeText()} · 구간 <b>${SEGS.length.toLocaleString()}</b>${EXCL.length?` · 제외 ${EXCL.length.toLocaleString()}`:''}${DS.at?` · 기준일 ${DS.at}`:''}`:'';if(real)dl.title=`${DS.src==='seoul'?'서울시 도보 네트워크':'OpenStreetMap 보행 선형'} · 경사 ${DS.dem?'고도 자료 기반 평균 경사 추정':'추정 없음'}`}
  const mh=$('#mapHint');if(mh)mh.style.display=real?'':'none';
  $('#flTxt').textContent=real?(S.dataMode==='real'?'실데이터 모드 · 확보·추정 값만 사용, 없는 값은 미확인':'시연 모드 · 실제 지도 위에 없는 속성은 가상값')+' · 사전 적합성 분석이며 운행 승인·안전 인증이 아닙니다':'시연용 가상 데이터 · 물리적 공간조건 기반 사전 적합성 분석이며, 최종 운행 여부는 안전성·법적 요건과 현장 실증으로 결정합니다';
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
