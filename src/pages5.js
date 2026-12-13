/* ============ 후보지 상세 / 현장 확인 ============ */
function presetCheck(si){return ['snow','patrol','clean'].map(k=>{const p=PRESETS[k],l=siteList({w:p.w,s:p.s,d:p.d},mapMods());
  const hit=l.sites.filter(x=>x.ids.some(i=>si.ids.includes(i))).sort((a,b)=>b.conf-a.conf)[0];return {k,p,hit}})}
function edgeGain(si,b){const cur=SL.cur,pot=SEGS.filter(s=>cur.res[s.id].st!=='bad').map(s=>s.id).concat([b.id]);const c=components(pot).find(x=>x.ids.includes(b.id));return c?c.len-si.maxLen:0}
function pgSiteDetail(rid){
  refreshSL();const si=siteByRid(rid);
  if(!si)return `<div class="pg"><div class="blk" style="margin:120px auto;width:680px;padding:44px;text-align:center"><h2 style="font-size:24px">현재 기준에서는 후보지가 아닙니다</h2><p class="note" style="margin-top:10px;font-size:15px;line-height:1.7">로봇 유형이나 최소 연결망 규모를 바꾸면 후보지 구성이 달라집니다. 후보지 목록에서 다시 선택해 주세요.</p><button class="btn solid" style="margin-top:22px" data-go="#/sites">후보지 목록</button></div></div>`;
  const cur=SL.cur,c=crit(),st=si.status,org=(S.setup&&S.setup.org)||'sisul';
  const lenOf=ids=>ids.reduce((a,i)=>a+BYID[i].len,0);
  const needSet=new Set(si.need);
  const surveyRows=si.survey.map(v=>`<tr><td class="mono"><b>${v.id}</b>${needSet.has(v.id)?'<div class="sub" style="color:var(--unk);white-space:nowrap">우선 조사</div>':''}</td><td>${v.miss.map(k=>KN[k]).join('·')}</td><td class="mono">${BYID[v.id].len}m</td><td class="mono">${v.gain>0?'+'+(v.gain>=1000?km2(v.gain)+'km':v.gain+'m'):'—'}</td><td style="text-align:right"><button class="btn sm" data-act="survey" data-arg="${v.id}">값 입력</button></td></tr>`).join('');
  const edges=si.edgeBad.map(b=>({b,g:edgeGain(si,b),br:si.bridges.includes(b),r:cur.res[b.id]})).sort((x,y)=>y.g-x.g);
  const edgeRows=edges.map(e=>`<tr class="click" data-go="#/segment/${e.b.id}"><td class="mono"><b>${e.b.id}</b>${e.br?'<div class="sub" style="white-space:nowrap">후보지 연결</div>':''}</td><td style="color:var(--bad)">${esc(reason(e.r))}</td><td class="mono">${e.g>0?'+'+km2(e.g)+'km':'—'}</td></tr>`).join('');
  const pc=presetCheck(si);
  const pcHTML=pc.map(x=>`<div class="fact" style="padding:14px 16px"><small><span style="color:var(--text);font-weight:700">${x.p.name}</span><span>폭 ${x.p.w}m · 경사 ${x.p.s}% · 단차 ${x.p.d}cm</span></small><div style="margin-top:8px;display:flex;align-items:center;gap:10px">${x.hit?`<span class="tag ${SCOL[x.hit.status]}">${SST[x.hit.status]}</span><span class="mono">확정 ${km2(x.hit.conf)}km</span>`:'<span class="tag bad">후보 아님</span><span class="sub">이어지는 구간이 짧음</span>'}</div></div>`).join('');
  const kc={};si.ids.forEach(i=>{const k=BYID[i].kind||'sidewalk';kc[k]=(kc[k]||0)+BYID[i].len});
  const kindLine=Object.entries(kc).map(([k,l])=>`${KIND[k]} ${km2(l)}km`).join(' · ');
  const IS=new Set(si.ids),EB=new Set(si.edgeBad);const items=SEGS.map(s=>({seg:s,st:cur.res[s.id].st,op:IS.has(s.id)?1:EB.has(s)?.8:.22,site:IS.has(s.id)?si.key:'',sst:st,ssel:true}));
  const under=(P,K)=>{let s='';si.ids.forEach(i=>{const sd=BYID[i],a=P(sd.a[0]*GX,sd.a[1]*GY,1.5),b=P(sd.b[0]*GX,sd.b[1]*GY,1.5);s+=`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--${SCOL[st]})" stroke-opacity=".28" stroke-width="${58*K/.7}" stroke-linecap="round"/>`});return s};
  const mp=isoBox(780,470,items,{pad:20,padT:20,padB:20,under,focus:true});
  const lead=st==='go'?(si.unk.length?`충족 구간만으로 ${km2(si.conf)}km 규모의 연결망이 이어져 후보 조건(${(S.minLen/1000).toFixed(1)}km)을 넘습니다. 미확인 ${si.unk.length}개 구간(${lenOf(si.unk)}m)이 충족으로 확인되면 연결망이 최대 ${km2(si.maxLen)}km까지 늘어날 수 있습니다.`:`네 항목이 모두 값으로 충족돼 ${km2(si.conf)}km 규모의 연결망을 이룹니다.`)
    :`현재 조건 충족 연장이 ${km2(si.conf)}km로 기준(${(S.minLen/1000).toFixed(1)}km)에 못 미칩니다. 우선 조사 <b>${si.need.length}개 구간</b>(${lenOf(si.need)}m)이 충족으로 확인되면 우선 검토 후보으로 바뀔 수 있습니다.`;
  return shell([['실증 후보지','#/sites'],['후보지 '+si.key]],`후보지 ${si.key} · ${esc(si.name)} <span style="vertical-align:middle;margin-left:10px"><span class="tag lg ${SCOL[st]}">${SST[st]}</span></span>`,lead,
   `<button class="btn" data-act="siteOnMap" data-arg="${si.rid}">지도에서 보기</button><button class="btn solid" data-act="siteReport" data-arg="${si.rid}">이 후보지 보고서</button>`,
   `<div class="scroll" style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px;padding-right:4px">
    <div class="blk" style="padding:18px 26px;display:grid;grid-template-columns:repeat(4,1fr);gap:20px">
     <div><div class="sub">현재 조건 충족 연장</div><div class="bigfig" style="font-size:30px">${km2(si.conf)}<span style="font-size:16px;color:var(--muted)">km</span></div></div>
     <div><div class="sub">추가 조건 충족 시 예상 연장</div><div class="bigfig" style="font-size:30px">${km2(si.maxLen)}<span style="font-size:16px;color:var(--muted)">km</span></div></div>
     <div><div class="sub">현장 확인 필요</div><div class="bigfig" style="font-size:30px">${si.unk.length}<span style="font-size:16px;color:var(--muted)">구간 · ${lenOf(si.unk)}m</span></div></div>
     <div><div class="sub">가장자리 제약 구간</div><div class="bigfig" style="font-size:30px">${si.edgeBad.length}<span style="font-size:16px;color:var(--muted)">구간</span></div></div>
     <div style="grid-column:1/-1">${rangeBar(si,Math.max(si.maxLen,S.minLen)*1.08)}<div class="sub" style="display:flex;gap:18px;margin-top:6px"><span><i class="rbk c"></i> 현재 조건 충족</span><span><i class="rbk m"></i> 추가 조건 충족 시 예상</span><span><i class="rbk u"></i> 최소 연결망 규모 ${(S.minLen/1000).toFixed(1)}km</span></div></div></div>
    ${(()=>{const m=trustMix(si.ok,cur.res),tot=m.real+m.est+m.demo||1,pct=x=>Math.round(x/tot*100);return `<div class="blk" style="padding:18px 22px"><div class="h2">판정 근거 <span class="sub">${S.preset==='custom'?'사용자 조정':PRESETS[S.preset].name+' 예시 운행조건'} · 폭 ≥ ${c.w.toFixed(1)}m · 경사 ≤ ${c.s.toFixed(1)}% · 단차 ≤ ${c.d.toFixed(1)}cm · 장애물 없음</span></div>
     <p class="note" style="margin-top:8px;font-size:14px;line-height:1.7"><b>공간 구성</b> ${kindLine}<br>네 항목이 모두 기준을 통과한 충족 구간이 교차로(공간정보상 노드)로 이어진 묶음입니다. 횡단시설 등 실제 통행 가능 여부는 현장 확인이 필요합니다.</p>
     <div class="tmix"><i class="r" style="width:${pct(m.real)}%"></i><i class="e" style="width:${pct(m.est)}%"></i><i class="d" style="width:${pct(m.demo)}%"></i></div>
     <div class="sub" style="display:flex;gap:18px;margin-top:6px;flex-wrap:wrap"><span>충족 구간 값 근거 — 확보·현장 실측만 ${pct(m.real)}%</span><span>추정 포함 ${pct(m.est)}%</span><span>가상·계획값 포함 ${pct(m.demo)}%</span></div>
     ${m.demo>0?`<p class="note" style="margin-top:8px;color:var(--unk)">가상값에 기댄 충족이 있어, 이 후보지 판정은 실제 운행환경 확인 전 시연 결과입니다.</p>`:''}</div>`})()}
    <div style="display:grid;grid-template-columns:1.15fr 1fr;gap:16px">
     <div class="blk" style="padding:8px 8px 14px"><div class="h2" style="padding:14px 16px 4px">현장 확인 목록 <span class="sub">충족 시 연결망 증가가 큰 순</span></div>${si.survey.length?`<table class="t"><thead><tr><th>구간</th><th>비어 있는 값</th><th>연장</th><th>충족 확인 시 예상 증가</th><th></th></tr></thead><tbody>${surveyRows}</tbody></table>`:'<div class="ph" style="margin:10px 14px;padding:22px">확인이 필요한 구간이 없습니다</div>'}</div>
     <div class="blk" style="padding:8px 8px 14px"><div class="h2" style="padding:14px 16px 4px">고치면 넓어지는 구간 <span class="sub">후보지 가장자리</span></div>${edges.length?`<table class="t"><thead><tr><th>구간</th><th>제약 사유</th><th>개선 시 연결망 증가</th></tr></thead><tbody>${edgeRows}</tbody></table>`:'<div class="ph" style="margin:10px 14px;padding:22px">가장자리에 제약 구간이 없습니다</div>'}</div></div>
    <div class="blk" style="padding:18px 22px"><div class="h2">로봇 유형별 가능 여부</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:12px">${pcHTML}</div></div>
    <div class="blk" style="padding:18px 22px"><div class="h2">후속 조치</div><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:12px">
     <div class="fact" style="padding:16px 18px"><b style="font-size:15px">현장 확인</b><p class="note" style="margin:6px 0 12px;font-size:14px">미확인 ${si.unk.length}구간 · 우선 조사 ${si.need.length}구간</p><button class="btn sm" data-go="#/survey">현장 확인 목록</button></div>
     <div class="fact" style="padding:16px 18px"><b style="font-size:15px">시설 개선 검토</b><p class="note" style="margin:6px 0 12px;font-size:14px">가장자리 제약 ${si.edgeBad.length}구간</p><button class="btn sm" data-act="goScen">개선 시나리오</button></div>
     <div class="fact" style="padding:16px 18px"><b style="font-size:15px">검토 보고</b><p class="note" style="margin:6px 0 12px;font-size:14px">작성 시점 결과를 보존합니다</p><button class="btn sm solid" data-act="siteReport" data-arg="${si.rid}">이 후보지 보고서</button></div></div></div>
   </div>
   <div style="width:812px;display:flex;flex-direction:column;gap:16px;min-height:0"><div class="blk" style="padding:14px 15px"><div style="display:flex;justify-content:space-between;padding:4px 8px 8px"><b>후보지 범위</b><span class="sub">밝은 띠 = 후보지 · 흐린 선 = 그 외 구간</span></div>${mp}</div>
    <div class="blk" style="padding:20px 24px;flex:1"><div class="h2">미확인 값은 이렇게 다룹니다</div><ol style="margin:12px 0 0 20px;line-height:1.9;font-size:14px"><li>값이 없는 항목은 <b>통과로 보지 않습니다</b>. 현재 조건 충족 연장에서 뺍니다.</li><li>미확인 구간이 충족으로 확인될 경우의 <b>추가 조건 충족 시 예상 연장</b>을 함께 보여 범위로 판단합니다.</li><li>판정이 바뀔 수 있는 구간을 <b>우선 조사</b>로 추천합니다(최적 순서를 보장하지는 않습니다).</li><li>현장 값이나 조사 CSV를 넣으면 <b>즉시 다시 판정</b>합니다.</li><li>임시 적치물처럼 시기마다 바뀌는 값은 <b>실증 직전 재점검</b> 대상으로 남깁니다.</li></ol></div></div>`);
}
function pgSurvey(){
  refreshSL();const rows=[];SL.sites.forEach(si=>si.survey.forEach(v=>rows.push({si,v,need:si.need.includes(v.id)})));
  rows.sort((a,b)=>(b.need-a.need)||(b.v.gain-a.v.gain));
  const needN=rows.filter(r=>r.need).length,len=rows.reduce((a,r)=>a+BYID[r.v.id].len,0);
  const after=SL.sites.filter(s=>s.maxLen>=S.minLen).length,go=SL.sites.filter(s=>s.status==='go').length;
  const tb=rows.length?`<table class="t"><thead><tr><th>구간</th><th>후보지</th><th>비어 있는 값</th><th>연장</th><th>충족 확인 시 예상 증가</th><th>우선</th><th></th></tr></thead><tbody>${rows.map(r=>`<tr><td class="mono"><b>${r.v.id}</b></td><td><span class="tag ${SCOL[r.si.status]}">${r.si.key}</span> <span class="sub">${esc(r.si.name)}</span></td><td>${r.v.miss.map(k=>KN[k]).join('·')}</td><td class="mono">${BYID[r.v.id].len}m</td><td class="mono">${r.v.gain>0?'+'+(r.v.gain>=1000?km2(r.v.gain)+'km':r.v.gain+'m'):'—'}</td><td>${r.need?'<b style="color:var(--unk)">후보지 우선 조사</b>':'<span class="sub">범위 확장</span>'}</td><td style="text-align:right"><button class="btn sm" data-act="survey" data-arg="${r.v.id}">값 입력</button></td></tr>`).join('')}</tbody></table>`
    :'<div class="ph" style="margin:20px;padding:40px">후보지 안에 확인이 필요한 구간이 없습니다</div>';
  return shell([['실증 후보지','#/sites'],['현장 확인']],'현장 확인 목록','값이 비어 판정을 보류한 구간 중, 후보지를 확정하는 데 필요한 곳부터 정리했습니다. 충족으로 확인될 때 연결망이 크게 늘어나는 구간부터 추천합니다(최적 순서를 보장하지는 않습니다).',
   `<button class="btn" data-act="surveyCsv">조사 목록 내려받기 (CSV)</button><button class="btn solid" data-act="goUpload">조사 결과 올리기</button>`,
   `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px"><div class="blk" style="padding:18px 26px;display:grid;grid-template-columns:repeat(4,1fr);gap:20px">
    <div><div class="sub">확인 필요 구간 (후보지 내)</div><div class="bigfig" style="font-size:30px">${rows.length}<span style="font-size:16px;color:var(--muted)">구간 · ${kmf(len)}km</span></div></div>
    <div><div class="sub">그중 후보지 우선 조사</div><div class="bigfig" style="font-size:30px;color:var(--unk)">${needN}<span style="font-size:16px;color:var(--muted)">구간</span></div></div>
    <div><div class="sub">현재 우선 검토 후보</div><div class="bigfig" style="font-size:30px">${go}<span style="font-size:16px;color:var(--muted)">곳</span></div></div>
    <div><div class="sub">모두 충족으로 확인되면</div><div class="bigfig" style="font-size:30px">${after}<span style="font-size:16px;color:var(--muted)">곳까지</span></div></div></div>
    <div class="blk scroll" style="flex:1;padding:6px 8px 14px">${tb}</div></div>
   <div class="blk" style="width:520px;padding:22px 26px"><div class="h2">확인할 수 없는 값의 처리 원칙</div>
    <ol style="margin:14px 0 0 20px;line-height:1.85;font-size:14px"><li><b>통과로 보지 않음</b> — 비어 있는 값은 미확인이며 현재 조건 충족 연장에 넣지 않습니다.</li><li><b>범위로 보여줌</b> — 현재 조건 충족 연장과 추가 조건 충족 시 예상 연장을 함께 표시합니다.</li><li><b>최소 조사</b> — 후보지 후보지 판정이 바뀔 수 있는 구간부터 조사합니다.</li><li><b>즉시 반영</b> — 현장 값·조사 CSV를 넣으면 바로 다시 판정합니다.</li><li><b>변동 값 재점검</b> — 동절기 적치물처럼 시기마다 바뀌는 값은 실증 직전에 다시 확인합니다.</li></ol>
    <div class="hr"></div><div class="h2">값을 얻는 방법</div>
    <ul style="margin:12px 0 0 20px;line-height:1.8;font-size:14px;color:var(--muted)"><li>서울시 교통약자 이동편의시설 전수조사 결과 요청 (보도 평탄성·지장물)</li><li>담당자 현장 실측 — 이 목록을 CSV로 받아 채운 뒤 업로드</li><li>거리뷰·차량 영상 판독 (Project Sidewalk 방식)</li></ul></div>`);
}
function surveyCSV(){refreshSL();const L=['구간ID,후보지,우선,연장_m,유효폭_m,경사_pct,단차_cm,장애물,조사일,메모'];
  SL.sites.forEach(si=>si.survey.forEach(v=>{const s=BYID[v.id],e=effVals(s);L.push([v.id,'후보지 '+si.key,si.need.includes(v.id)?'우선 조사':'범위 확장',s.len,e.w??'',e.s??'',e.d??'',e.o??'','',''].join(','))}));return L.join('\n')}
