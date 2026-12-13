/* ============ 분석 요약: 조작 없이 한 화면에 결론·근거·후보지·한계 ============ */
function pgBrief(){
  return `<div id="tags"></div><div id="mapctl" style="display:none"></div><div id="mapload"></div><div id="attr"></div><div id="callout" style="display:none"></div>
  <header class="bf-head"><div class="bf-ht"><div class="bf-kicker" id="bfKick"></div><h1 id="bfTitle"></h1><div class="bf-sub" id="bfSub"></div></div>
   <div class="bf-hr"><nav class="bf-nav">${NAV.map(n=>`<a class="${n[0]==='brief'?'on':''}" ${n[0]==='brief'?'':`data-go="${n[2]}"`}>${n[1]}</a>`).join('')}</nav><div class="bf-badge" id="bfBadge"></div></div></header>
  <aside class="bf-col bf-left" id="bfLeft"></aside>
  <aside class="bf-col bf-right" id="bfRight"></aside>
  <div class="bf-wait" id="bfWait"><span class="spin"></span><b>서울 25개 구 데이터를 준비하고 있습니다</b></div>`}
function updBrief(){
  const wait=canStatic()&&DS.kind==='demo'&&!S.staticFailed;$('#bfWait').style.display=wait?'flex':'none';
  if(wait){['bfLeft','bfRight'].forEach(i=>$('#'+i).innerHTML='');$('#bfTitle').textContent='';$('#bfSub').textContent='';return}
  const sl=refreshSL(),cur=sl.cur,c=crit(),n=SEGS.length,tot=SEGS.reduce((a,s)=>a+s.len,0);
  const go=sl.sites.filter(s=>s.status==='go'),cd=sl.sites.filter(s=>s.status==='cond');
  const need=sl.sites.reduce((a,s)=>a+s.need.length,0);
  const [po,pb,pu]=pct3([cur.cnt.ok,cur.cnt.bad,cur.cnt.unk]);
  const mods=['width','step'],aft=siteList(c,mods),aftC=aft.cur,sumGo=x=>x.filter(s=>s.status==='go').reduce((a,s)=>a+s.conf,0),nGo=x=>x.filter(s=>s.status==='go').length;
  const tm=trustMix(cur.okIds,cur.res),tt=tm.real+tm.est+tm.demo||1,demoPct=Math.round(tm.demo/tt*100);
  const scope=scopeName();
  $('#bfKick').textContent=`로봇 운행 적합지역 분석 · ${scope} · 데이터 기준일 ${DS.at||today}`;
  $('#bfTitle').innerHTML=`${esc(scope)}에서 운행조건을 충족하는 후보지 <em>${fmtN(go.length)}곳</em>, 추가 확인 필요 ${fmtN(cd.length)}곳`;
  $('#bfSub').innerHTML=`운행조건 ${condText(c)} · 충족 구간이 ${(S.minLen/1000).toFixed(1)}km 이상 이어진 곳을 후보지로 봄 (기본값은 시연용 예시)`;
  const ml=modeLabel();
  $('#bfBadge').innerHTML=DS.kind==='real'?`<span class="bf-mode ${S.dataMode==='real'?'':'w'}">${S.dataMode==='real'?'가상값 제외 분석':'가상값 포함 분석'}</span><span>${S.dataMode==='real'?'확보·추정 값만 사용, 없는 값은 미확인':`충족 판정의 ${demoPct}%가 시연용 가상값에 기댐`}</span>`:`<span class="bf-mode w">${ml[0]}</span><span>${ml[1]}</span>`;
  const bar=(k,l)=>`<div class="bf-bar"><span>${l}</span><i><u style="width:${Math.round(cur.rs[k]/Math.max(1,...Object.values(cur.rs))*100)}%"></u></i><b>${fmtN(cur.rs[k])}</b></div>`;
  $('#bfLeft').innerHTML=`
   <section><h3>분석 규모</h3><div class="bf-big">${fmtN(n)}<small>개 구간</small></div><div class="bf-note">보행 공간 총 ${fmtN(+(tot/1000).toFixed(1))}km · ${esc(scope)}</div></section>
   <section><h3>구간 판정</h3><div class="stack" style="height:14px;margin-top:10px"><i class="a" style="flex:${cur.cnt.ok||0}"></i><i class="b" style="flex:${cur.cnt.bad||0}"></i><i class="c" style="flex:${cur.cnt.unk||0}"></i></div>
    <div class="bf-leg"><span><i class="gl"></i>충족 <b>${po}%</b></span><span><i class="gl bad"></i>제약 <b>${pb}%</b></span><span><i class="gl unk"></i>미확인 <b>${pu}%</b></span></div>
    <div class="bf-note">미확인은 값이 없어 판정을 보류한 구간이며 통과로 보지 않습니다.</div></section>
   <section><h3>운행을 막는 요인 <span>제약 구간 수 · 중복 포함</span></h3>${bar('w','보도 폭')}${bar('s','경사')}${bar('d','단차')}${bar('o','장애물')}</section>
   <section><h3>데이터 근거</h3><div class="bf-note" style="margin-top:6px">보행 선형 ${DS.kind==='demo'?'가상 격자':'OpenStreetMap'} · 경사 ${DS.kind==='demo'?'가상값':'고도 자료로 추정'} · 폭·단차·장애물 ${S.dataMode==='real'&&DS.kind!=='demo'?'대부분 미확인(현장조사 필요)':'대부분 시연용 가상값'}<br>물리적 공간조건만 본 사전 검토입니다. 최종 운행 여부는 안전성·법적 요건과 현장 실증으로 정합니다.</div></section>`;
  const top=sl.sites.slice(0,3),scale=Math.max(S.minLen*1.15,...top.map(s=>s.maxLen),1);
  $('#bfRight').innerHTML=`<section><h3>주요 후보지 <span>현재 충족 연장 순</span></h3>${top.map(si=>`<div class="bf-site"><div class="bf-sh"><span class="sc-k ${SCOL[si.status]}">${si.key}</span><div><b title="${esc(si.name)}">${esc(si.name)}</b><span class="tag ${SCOL[si.status]}">${SST[si.status]}</span></div></div>
     ${rangeBar(si,scale)}<div class="bf-sn"><span>현재 충족 <b>${km2(si.conf)}km</b></span><span>추가 충족 시 <b>${km2(si.maxLen)}km</b></span></div></div>`).join('')||'<div class="bf-note">조건을 만족하는 후보지가 없습니다.</div>'}
    ${sl.sites.length>3?`<div class="bf-note">그 외 후보지 ${fmtN(sl.sites.length-3)}곳</div>`:''}</section>
   <section><h3>시설 개선을 가정하면 <span>보도 폭 +0.3m · 단차 정비</span></h3>
    <div class="bf-cmp"><div><small>조건 충족 후보지</small><b>${fmtN(go.length)}<i>→</i>${fmtN(nGo(aft.sites))}<em>곳</em></b></div><div><small>충족 구간 총연장</small><b>${kmf(cur.km)}<i>→</i>${kmf(aftC.km)}<em>km</em></b></div></div>
    <div class="bf-note">개선을 가정한 예상치이며 현재 상태가 아닙니다. 공사 가능 여부와 비용은 포함하지 않았습니다.</div></section>
   <section><h3>다음 단계</h3><ol class="bf-steps"><li><b>현장 확인</b> 후보지 우선 조사 ${fmtN(need)}구간 (단차·장애물·유효 폭 실측)</li><li><b>대상지 선정</b> 조건 충족 후보지 중 실증 대상 확정</li><li><b>시설 개선 검토</b> 후보지 가장자리 제약 구간 정비 효과 검토</li></ol></section>`;
  drawMap(cur,[],cur);
  if(DS.kind==='real'&&S._briefFit!==DS.key+(S.scope?JSON.stringify(S.scope):'')){S._briefFit=DS.key+(S.scope?JSON.stringify(S.scope):'');setTimeout(()=>{if(!LM)return;const b=new maplibregl.LngLatBounds();SEGS.forEach(s=>s.geo.forEach(p=>b.extend([p[1],p[0]])));LM.resize();LM.fitBounds(b,{padding:{left:540,right:540,top:170,bottom:40},pitch:S.pitch,bearing:S.pitch?-20:0,duration:0})},50)}
}
