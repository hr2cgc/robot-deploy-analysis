/* ============ 실증 후보지 (결과의 기본 단위) ============ */
S.minLen=S.minLen||800;S.site=null;
const SST={go:'우선 검토 후보',cond:'추가 확인 후보',small:'규모 부족'};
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
function siteList(c=crit(),mods=[]){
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
  return {cur,sites:main,small:sites.filter(s=>s.status==='small')}}
let SL=null;
const siteBySeg=id=>SL&&SL.sites.find(s=>s.ids.includes(id));
const siteByRid=rid=>SL&&SL.sites.find(s=>s.rid===rid);
function mapMods(){return S.scenOn?activeMods():[]}
function refreshSL(){SL=siteList(crit(),mapMods());return SL}
const km2=m=>(m/1000).toFixed(m<10000?2:1).replace(/0$/,'');
function rangeBar(si,scale){const a=si.conf/scale*100,b=si.maxLen/scale*100;
  return `<div class="rb"><i class="c" style="width:${a}%"></i>${b-a>0.3?`<i class="m" style="left:${a}%;width:${b-a}%"></i>`:''}<u style="left:${S.minLen/scale*100}%" title="최소 연결망 규모 ${S.minLen}m"></u></div>`}
function orgName(){return ORGS[(S.setup&&S.setup.org)||'sisul'][0]}
function pgSites(){
  return `<div id="tags"></div><div id="mapctl"></div><div id="areactl"></div><div id="dsline" class="dsstat"></div><div id="mapload"></div><div id="attr"></div><div id="cond"></div><div id="callout"></div>
  <aside class="panel" id="left">
    <div class="lbl"><span>실증 후보지</span><a class="sub" data-go="#/data" style="cursor:pointer;text-decoration:underline">판정 기준·데이터</a></div>
    <div class="hero" style="gap:18px"><div><span class="big num" id="sGo">0</span><div class="sub" style="margin-top:2px">우선 검토 후보</div></div><div><span class="big num" id="sCond" style="font-size:60px">0</span><div class="sub" style="margin-top:2px">추가 확인 후보</div></div></div>
    <p class="note" id="sLead" style="margin-top:10px;font-size:14px;line-height:1.6"></p>
    <div class="sec" style="margin-top:14px;padding-top:14px">
      <div class="lbl"><span>로봇 유형</span><a class="sub" data-go="#/analysis" style="cursor:pointer;text-decoration:underline">세부 기준</a></div>
      <div class="seg" id="presetSeg" style="margin-top:8px"><button data-act="presetS" data-arg="snow">제설</button><button data-act="presetS" data-arg="patrol">순찰</button><button data-act="presetS" data-arg="clean">청소</button></div>
      <div class="preset" id="sCrit"></div>
      <div class="slider" style="margin-top:14px"><div class="row"><span>최소 연결망 규모 <span class="sub">(충족 구간 총연장)</span></span><b id="vL"></b></div><input type="range" id="rL" min="200" max="3000" step="100"></div>
    </div>
    <div class="sec" style="margin-top:14px;padding-top:12px">
      <div class="lbl" style="margin-bottom:8px"><span>대상 공간</span><span class="sub">계단·실내는 항상 제외</span></div>
      <div id="spaceChips" style="display:flex;flex-wrap:wrap;gap:6px"></div>
    </div>
    <div class="sec" style="margin-top:14px;padding-top:12px">
      <div class="note" style="font-size:14px;line-height:1.6">미확인 값은 통과로 보지 않습니다.</div>
      <div class="legend3" style="margin-top:8px;justify-content:flex-start;gap:14px"><span><i class="rbk c"></i>현재 조건 충족</span><span><i class="rbk m"></i>추가 조건 충족 시 예상</span><span><i class="rbk u"></i>최소 규모</span></div>
    </div>
    <div class="foot-btns"><button class="btn" data-go="#/survey">현장 확인 목록</button><button class="btn solid" data-act="newReport">검토 리포트 만들기</button></div>
  </aside>
  <aside class="panel" id="right"><div class="rhead"><h3>후보지 목록</h3><span id="sCount"></span></div><div class="note" style="padding:6px 22px 0">정렬: 현재 조건 충족 연장 순(물리적 운행환경 기준) · 이름은 위치로 자동 생성<br>얇은 막대: 충족 값 근거 <span style="color:#6FA8FF">■</span>확보·실측 <span style="color:#A99BFF">■</span>추정 <span>▨</span>가상</div>
    <div class="list" id="sList" style="padding-top:12px"></div>
    <div class="rfoot"><button class="btn" style="width:100%;height:44px" data-go="#/analysis">구간 단위로 보기</button></div></aside>
  <div id="dock"><div class="tg" data-act="scenOnS"><span class="sw" id="scenSw"></span><span>개선 시나리오 적용</span></div><div id="dockInfo" class="sub" style="max-width:190px;line-height:1.4"></div><div class="kp" id="kp"></div></div>
  <div class="fl" id="flTxt"></div><div class="fr" id="frTxt"></div>`}
function siteCard(si,scale,sel){
  const st=si.status;
  return `<div class="scard ${sel?'sel':''}" data-act="pickSite" data-arg="${si.rid}">
   <div class="sc-h"><span class="sc-k ${SCOL[st]}">${si.key}</span><div style="flex:1;min-width:0"><b>${esc(si.name)}</b><div class="sub">${si.ids.length}개 구간</div></div><span class="tag ${SCOL[st]}">${SST[st]}</span></div>
   ${rangeBar(si,scale)}
   ${(()=>{const m=trustMix(si.ok,SL.cur.res),tot=m.real+m.est+m.demo;return tot?`<div class="tmix" title="충족 구간의 값 근거" style="height:6px;margin-top:8px"><i class="r" style="width:${m.real/tot*100}%"></i><i class="e" style="width:${m.est/tot*100}%"></i><i class="d" style="width:${m.demo/tot*100}%"></i></div>`:''})()}
   <div class="sc-n"><span title="현재 조건 충족 연장">현재 충족 <b>${km2(si.conf)}</b>km</span><span title="추가 조건 충족 시 예상 연장">추가 충족 시 <b>${km2(si.maxLen)}</b>km</span>${st==='cond'?`<span style="color:var(--unk)">우선 조사 ${si.need.length}구간</span>`:si.unk.length?`<span>미확인 ${si.unk.length}구간</span>`:'<span>미확인 없음</span>'}</div>
   ${sel?`<div style="margin-top:12px"><button class="btn sm" style="width:100%" data-go="#/site/${si.rid}">후보지 상세 · 근거 · 보고서</button></div>`:''}</div>`}
function updSites(){if(!$('#sGo'))return;
  const mods=mapMods(),sl=refreshSL(),cur=sl.cur,bef=S.scenOn?compute(crit(),[]):cur;
  if(!siteByRid(S.site))S.site=sl.sites[0]?sl.sites[0].rid:null;
  const go=sl.sites.filter(s=>s.status==='go'),cond=sl.sites.filter(s=>s.status==='cond');
  $('#sGo').textContent=go.length;$('#sCond').textContent=cond.length;
  const pk=['snow','patrol','clean'].find(k=>PRESETS[k].w===S.w&&PRESETS[k].s===S.s&&PRESETS[k].d===S.d);S.preset=pk||'custom';
  $$('#presetSeg button').forEach(b=>b.classList.toggle('on',b.dataset.arg===pk));
  $('#sCrit').textContent=`폭 ≥ ${S.w.toFixed(1)}m · 경사 ≤ ${S.s.toFixed(1)}% · 단차 ≤ ${S.d.toFixed(1)}cm · 예시 운행조건`;
  $('#cond').innerHTML=`<b>${pk?PRESETS[pk].name+' 로봇':'사용자 조정'}</b><i>|</i>폭 ≥ ${S.w.toFixed(1)}m<i>·</i>경사 ≤ ${S.s.toFixed(1)}%<i>·</i>단차 ≤ ${S.d.toFixed(1)}cm<i>|</i>최소 연결망 ${(S.minLen/1000).toFixed(1)}km${mods.length?`<i>|</i>시나리오 ${mods.length}개 적용 중`:''}`;
  const rl=$('#rL');rl.value=S.minLen;rl.style.setProperty('--p',((S.minLen-200)/2800*100)+'%');$('#vL').innerHTML=`${(S.minLen/1000).toFixed(1)}<small>km</small>`;
  const kc={};DS.segs.forEach(s=>{const k=s.kind||'sidewalk';kc[k]=(kc[k]||0)+1});
  $('#spaceChips').innerHTML=['sidewalk','plaza','park','trail'].filter(k=>kc[k]||k==='sidewalk').map(k=>`<button class="chip ${S.spaceTypes[k]!==false?'on':''}" data-act="spaceType" data-arg="${k}" style="height:30px">${KIND[k]} <b>${kc[k]||0}</b></button>`).join('')+((kc.steps||kc.indoor)?`<span class="sub" style="align-self:center">제외 ${(kc.steps||0)+(kc.indoor||0)}</span>`:'');
  const tot=sl.sites.reduce((a,s)=>a+s.need.length,0);
  $('#sLead').innerHTML=sl.sites.length?`충족 구간이 ${(S.minLen/1000).toFixed(1)}km 이상 연결된 곳을 찾았습니다. ${cond.length?`추가 확인 후보 ${cond.length}곳은 우선 조사 <b>${tot}개 구간</b>이 충족으로 확인되면 우선 검토 후보로 바뀔 수 있습니다.`:(()=>{const u=sl.sites.reduce((a,s)=>a+s.unk.length,0);return u?`미확인 ${u}개 구간을 확인하면 후보지 범위를 더 넓힐 수 있습니다.`:'모든 후보지가 확인된 값으로 판정됐습니다.'})()}`:`이 기준으로 ${(S.minLen/1000).toFixed(1)}km 이상 이어지는 곳이 없습니다. 최소 연결망 규모를 줄이거나 개선 시나리오를 적용해 보세요.`;
  const scale=Math.max(S.minLen*1.15,...sl.sites.map(s=>s.maxLen),1);
  $('#sCount').textContent=`${sl.sites.length}곳 · 규모 부족 ${sl.small.length}곳 제외`;
  $('#sList').innerHTML=sl.sites.length?sl.sites.slice(0,60).map(s=>siteCard(s,scale,s.rid===S.site)).join(''):emptyBox('후보지가 없습니다','최소 연결망 규모를 줄여 보세요.','0.5km로 낮추기','minLen','500');
  $('#scenSw').classList.toggle('on',!!S.scenOn);
  const ac=activeMods();$('#dockInfo').innerHTML=ac.length?ac.map(k=>SCEN.find(x=>x.key===k).short).join(' · ')+(S.scenOn?' <span class="pv p-plan">가정</span>':''):'선택한 시나리오 없음';
  const on0=S.scenOn&&ac.length,b0=on0?siteList(crit(),[]):null,a0=on0?siteList(crit(),ac):null;const g=x=>x.sites.filter(s=>s.status==='go'),sum=x=>g(x).reduce((a,s)=>a+s.conf,0);
  const on=S.scenOn&&ac.length;const sh=(a,b,f=x=>x,u='')=>on?`${f(a)}<i>→</i>${f(b)}${u?`<span>${u}</span>`:''}<u>${b>=a?'+':'−'}${f(Math.abs(b-a))}</u>`:`${f(a)}${u?`<span>${u}</span>`:''}`;
  $('#kp').className='kp';
  $('#kp').innerHTML=on0?`<div><small>우선 검토 후보</small><b>${sh(g(b0).length,g(a0).length,x=>x,'곳')}</b></div><div><small>추가 확인 후보</small><b>${sh(b0.sites.length-g(b0).length,a0.sites.length-g(a0).length,x=>x,'곳')}</b></div><div><small>현재 조건 충족 연장 합계</small><b>${sh(sum(b0),sum(a0),kmf,'km')}</b></div>`
    :`<div class="sub" style="max-width:420px;line-height:1.5">켜면 같은 데이터·같은 운행조건에서 개선을 가정했을 때 후보지가 어떻게 달라지는지 비교합니다.</div>`;
  $('#frTxt').textContent=`기준일 ${today} · ${scopeName()} · ${SEGS.length.toLocaleString()}개 구간 분석`;
  drawMap(cur,mods,bef);
  if(DS.kind==='real'&&S._flySite!==S.site){S._flySite=S.site;flySite()}
}
function flySite(){const si=siteByRid(S.site);if(!si||!LM)return;const b=new maplibregl.LngLatBounds();si.ids.forEach(i=>BYID[i].geo.forEach(p=>b.extend([p[1],p[0]])));
  LM.fitBounds(b,{padding:{left:470,right:490,top:260,bottom:260},maxZoom:18,pitch:LM.getPitch(),bearing:LM.getBearing(),duration:900})}
/* map overlay hooks */
function siteMapInfo(){if(!['sites','brief'].includes(route().p[0])||!SL)return null;const m={};SL.sites.forEach(s=>s.ids.forEach(i=>m[i]=s));return m}
function isoSiteUnder(P,K){const m=siteMapInfo();if(!m)return '';let s='';
  SEGS.forEach(sd=>{const si=m[sd.id];if(!si)return;const a=P(sd.a[0]*GX,sd.a[1]*GY,1.5),b=P(sd.b[0]*GX,sd.b[1]*GY,1.5),sel=si.rid===S.site;
    s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--${SCOL[si.status]})" stroke-opacity="${sel?.30:.12}" stroke-width="${(sel?62:46)*K/.7}" stroke-linecap="round" style="pointer-events:none"/>`});return s}
function isoSiteTags(P,K){const m=siteMapInfo();if(!m)return '';let t='';
  const isB=route().p[0]==='brief';SL.sites.forEach((si,ix)=>{let best=null;si.ids.forEach(i=>{const [x,y]=mid(BYID[i]),p=P(x,y,2);if(!best||p[1]<best[1])best=p});const sel=!isB&&si.rid===S.site;
    const full=isB?false:(sel||SL.sites.length<=5);t+=`<div class="stag ${SCOL[si.status]} ${sel?'sel':''} ${full?'':'mini'}" data-act="pickSite" data-arg="${si.rid}" title="후보지 ${si.key} · ${SST[si.status]}" style="left:${best[0]}px;top:${best[1]-(sel?70:44)*K/.7}px"><b>${si.key}</b>${full?`<span>${SST[si.status]}</span><em title="현재 조건 충족 – 추가 충족 시 예상">${km2(si.conf)}${si.maxLen>si.conf?'–'+km2(si.maxLen):''}km</em>`:''}</div>`});return t}
function siteMarkers(map,list){const m=siteMapInfo();if(!m)return;
  const isB=route().p[0]==='brief';SL.sites.slice(0,isB?12:40).forEach((si,ix)=>{let best=null;si.ids.forEach(i=>{const p=midOf(BYID[i]);if(!best||p[0]>best[0])best=p});const sel=!isB&&si.rid===S.site;
    const e=document.createElement('div');e.className='stag-anchor';const full=isB?false:(sel||SL.sites.length<=5);e.innerHTML=`<div class="stag mk ${SCOL[si.status]}${sel?' sel':''}${full?'':' mini'}" title="후보지 ${si.key} · ${SST[si.status]}"><b>${si.key}</b>${full?`<span>${SST[si.status]}</span><em title="현재 조건 충족 – 추가 충족 시 예상">${km2(si.conf)}${si.maxLen>si.conf?'–'+km2(si.maxLen):''}km</em>`:''}</div>`;
    e.onclick=ev=>{ev.stopPropagation();pickSite(si.rid)};list.push(new maplibregl.Marker({element:e,anchor:'bottom',offset:[0,-16]}).setLngLat([best[1],best[0]]).addTo(map))})}
function pickSite(rid){S.site=rid;if(route().p[0]==='sites'){updSites();const el=$(`.scard.sel`);el&&el.scrollIntoView({block:'nearest'})}}
