/* ============ 보고 화면: 조작 없이 한 화면에 결론·근거·후보지·한계 ============ */
function pgBrief(){
  return `<div id="tags"></div><div id="mapctl" style="display:none"></div><div id="areactl" style="display:none"></div><div id="dsline" style="display:none"></div><div id="mapload"></div><div id="attr"></div><div id="cond" style="display:none"></div><div id="callout" style="display:none"></div>
  <header class="bf-head"><div><div class="bf-kicker">로봇 운행 적합지역 분석 · 실증 후보지 검토</div><h1 id="bfTitle"></h1><div class="bf-sub" id="bfSub"></div></div><div class="bf-hr"><nav class="bf-nav"><a class="on">보고 요약</a><a data-go="#/sites">실증 후보지</a><a data-go="#/survey">현장 확인</a><a data-go="#/scenarios">개선 시나리오</a><a data-go="#/reports">리포트</a><a data-go="#/data">데이터·기준</a></nav><div class="bf-badge" id="bfBadge"></div></div></header>
  <aside class="bf-col bf-left" id="bfLeft"></aside>
  <aside class="bf-col bf-right" id="bfRight"></aside>
  <footer class="bf-foot" id="bfFoot"></footer>
  <div class="bf-wait" id="bfWait"><span class="spin"></span><b>서울 25개 구 데이터를 준비하고 있습니다</b></div>`}
function updBrief(){
  const wait=canStatic()&&DS.kind==='demo'&&!S.staticFailed;$('#bfWait').style.display=wait?'flex':'none';
  if(wait){['bfLeft','bfRight','bfFoot'].forEach(i=>$('#'+i).innerHTML='');$('#bfTitle').textContent='';$('#bfSub').textContent='';return}
  const p=S.preset==='custom'?null:PRESETS[S.preset],rn=p?p.name+' 로봇':'사용자 조건';
  const sl=refreshSL(),cur=sl.cur,c=crit(),n=SEGS.length,tot=SEGS.reduce((a,s)=>a+s.len,0);
  const go=sl.sites.filter(s=>s.status==='go'),cd=sl.sites.filter(s=>s.status==='cond');
  const need=sl.sites.reduce((a,s)=>a+s.need.length,0);
  const pct=k=>Math.round(cur.cnt[k]/Math.max(1,n)*100);
  const mods=['width','step'],aft=siteList(c,mods),aftC=aft.cur,sumAll=x=>x.filter(s=>s.status==='go').reduce((a,s)=>a+s.conf,0);
  const sumGo=x=>x.filter(s=>s.status==='go').reduce((a,s)=>a+s.conf,0);
  const tm=trustMix(cur.okIds,cur.res),tt=tm.real+tm.est+tm.demo||1,demoPct=Math.round(tm.demo/tt*100);
  const scope=scopeName();
  $('#bfTitle').innerHTML=`${esc(scope)}에서 ${rn} <em>우선 검토 후보 ${go.length}곳</em>, 추가 확인 후보 ${cd.length}곳`;
  $('#bfSub').innerHTML=`운행조건 폭 ≥ ${c.w.toFixed(1)}m · 경사 ≤ ${c.s.toFixed(1)}% · 단차 ≤ ${c.d.toFixed(1)}cm · 장애물 없음 (예시 조건) · 충족 구간이 ${(S.minLen/1000).toFixed(1)}km 이상 이어진 곳을 후보지로 봅니다`;
  const ml=modeLabel();$('#bfBadge').innerHTML=`<b>${ml[0]}</b><span>${ml[1]} · 데이터 기준일 ${DS.at||today}</span>`;
  const bar=(k,l)=>`<div class="bf-bar"><span>${l}</span><i><u style="width:${Math.round(cur.rs[k]/Math.max(1,cur.cnt.bad)*100)}%"></u></i><b>${cur.rs[k].toLocaleString()}</b></div>`;
  $('#bfLeft').innerHTML=`
   <section><h3>분석 규모</h3><div class="bf-big">${n.toLocaleString()}<small>개 구간</small></div><div class="bf-note">보행 공간 총 ${kmf(tot)}km · ${esc(scope)}</div></section>
   <section><h3>구간 판정</h3><div class="stack" style="height:14px;margin-top:10px"><i class="a" style="flex:${cur.cnt.ok||0}"></i><i class="b" style="flex:${cur.cnt.bad||0}"></i><i class="c" style="flex:${cur.cnt.unk||0}"></i></div>
    <div class="bf-leg"><span><i class="gl"></i>충족 <b>${pct('ok')}%</b></span><span><i class="gl bad"></i>제약 <b>${pct('bad')}%</b></span><span><i class="gl unk"></i>미확인 <b>${pct('unk')}%</b></span></div>
    <div class="bf-note">미확인은 값이 없어 판정을 보류한 구간이며, 통과로 보지 않습니다.</div></section>
   <section><h3>운행을 막는 요인 <span>제약 구간 기준, 중복 포함</span></h3>${bar('w','보도 폭')}${bar('s','경사')}${bar('d','단차')}${bar('o','장애물')}</section>
   <section><h3>시설 개선을 가정하면 <span>보도 폭 +0.3m · 단차 정비</span></h3>
    <div class="bf-cmp"><div><small>충족 구간 총연장</small><b>${kmf(cur.km)}<i>→</i>${kmf(aftC.km)}<em>km</em></b></div><div><small>후보지 연결망 합계</small><b>${kmf(sumAll(sl.sites))}<i>→</i>${kmf(sumAll(aft.sites))}<em>km</em></b></div></div>
    <div class="bf-note">후보지 연결망 합계는 우선 검토 후보의 현재 조건 충족 연장을 더한 값입니다. 개선하면 작은 후보지가 하나로 합쳐질 수 있어 후보지 수보다 연장으로 비교합니다. 같은 데이터·운행조건의 가정 결과이며 공사 가능 여부와 비용은 포함하지 않았습니다.</div></section>`;
  const top=sl.sites.slice(0,4),scale=Math.max(S.minLen*1.15,...top.map(s=>s.maxLen),1);
  $('#bfRight').innerHTML=`<section><h3>상위 후보지 <span>현재 조건 충족 연장 순</span></h3>${top.map(si=>{const m=trustMix(si.ok,cur.res),t=m.real+m.est+m.demo||1;
    return `<div class="bf-site"><div class="bf-sh"><span class="sc-k ${SCOL[si.status]}">${si.key}</span><div><b>${esc(si.name)}</b><span class="tag ${SCOL[si.status]}">${SST[si.status]}</span></div></div>
     ${rangeBar(si,scale)}<div class="bf-sn"><span>현재 충족 <b>${km2(si.conf)}km</b></span><span>추가 충족 시 <b>${km2(si.maxLen)}km</b></span></div>
     <div class="bf-todo">${si.status==='cond'?`현장 확인 <b>${si.need.length}구간</b>이 충족이면 우선 검토 후보`:si.unk.length?`미확인 ${si.unk.length}구간 확인 시 범위 확대 가능`:'미확인 항목 없음'}${m.demo>0?` · 가상값 포함 ${Math.round(m.demo/t*100)}%`:''}</div></div>`}).join('')||'<div class="bf-note">기준을 만족하는 후보지가 없습니다.</div>'}
    ${sl.sites.length>4?`<div class="bf-note">그 외 후보지 ${sl.sites.length-4}곳</div>`:''}</section>
   <section><h3>다음 단계</h3><ol class="bf-steps"><li><b>현장 확인</b> 우선 조사 ${need.toLocaleString()}구간 (단차·장애물·유효 폭 실측)</li><li><b>대상지 선정</b> 우선 검토 후보 중 실증 협약 대상 확정</li><li><b>시설 개선 검토</b> 후보지 가장자리 제약 구간 정비 효과 검토</li></ol></section>`;
  $('#bfFoot').innerHTML=`<span><b>데이터 근거</b> 보행 선형: ${DS.kind==='demo'?'가상 격자(시연용)':DS.src==='seoul'?'서울시 도보 네트워크':'OpenStreetMap'} · 경사: ${DS.kind==='demo'?'가상값':'고도 자료 기반 평균 경사 추정'} · 단차·장애물: ${S.dataMode==='real'&&DS.kind!=='demo'?'미확인(현장조사 필요)':'가상값(시연)'}${demoPct?` · <b class="w">충족 판정의 ${demoPct}%가 가상값에 기댄 시연 결과</b>`:''}</span>
   <span>물리적 공간조건 기반 사전 적합성 분석 · 최종 운행 여부는 안전성·법적 요건과 현장 실증으로 결정 <a class="bf-link" data-go="#/sites">상세 분석 화면 ›</a></span>`;
  drawMap(cur,[],cur);
  if(DS.kind==='real'&&S._briefFit!==DS.key+(S.scope?JSON.stringify(S.scope):'')){S._briefFit=DS.key+(S.scope?JSON.stringify(S.scope):'');setTimeout(()=>{if(!LM)return;const b=new maplibregl.LngLatBounds();SEGS.forEach(s=>s.geo.forEach(p=>b.extend([p[1],p[0]])));LM.resize();LM.fitBounds(b,{padding:{left:560,right:560,top:170,bottom:110},pitch:S.pitch,bearing:S.pitch?-20:0,duration:0})},50)}
}
