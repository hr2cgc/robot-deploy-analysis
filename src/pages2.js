/* ============ segment detail / compare / scenarios ============ */
function shell(crumbs,title,sub,right,body){
  return `<div class="pg"><div class="pg-h"><div><div class="crumb">${crumbs.map((c,i)=>c[1]?`<a data-go="${c[1]}">${c[0]}</a>`:`<span>${c[0]}</span>`).join('<span>›</span>')}</div><h1>${title}</h1>${sub?`<p>${sub}</p>`:''}</div><div style="display:flex;gap:10px">${right||''}</div></div><div class="pg-b">${body}</div></div>`}
function fixLines(r,c){const L=[];r.fails.forEach(f=>{
  if(f.k==='w')L.push(`유효 폭을 ${c.w.toFixed(1)}m 이상으로 (현재 ${r.v.w.toFixed(1)}m, ${Math.abs(f.diff).toFixed(1)}m 부족)`);
  if(f.k==='s')L.push(`경사를 ${c.s.toFixed(1)}% 이하로 (현재 ${r.v.s.toFixed(1)}%, ${f.diff.toFixed(1)}%p 초과)`);
  if(f.k==='d')L.push(`단차를 ${c.d.toFixed(1)}cm 이하로 (현재 ${r.v.d.toFixed(1)}cm, ${f.diff.toFixed(1)}cm 초과)`);
  if(f.k==='o')L.push('통행을 막는 장애물 정리')});
  r.unks.forEach(k=>L.push(`${KN[k]} 현장 실측·확인`));return L}
const SRCDEF={w:['공개 데이터','보도통계자료의 설계 폭 · 지장물을 뺀 유효 폭은 현장 확인 필요','pub'],s:['공개 DEM 추정','국토지리정보원 DEM에서 구간 경사를 추정 · 실측으로 보정','asm'],d:['확보 가정','공개 데이터에 없음 · 현장조사 또는 이동편의시설 전수조사 연계','asm'],o:['확보 가정','공개 데이터에 없음 · 현장조사(동절기 임시 적치물 포함)','asm']};
const SRC=new Proxy({},{get:(_,k)=>SRCDEF[k]});
function srcOf(seg,k){const o=seg.src&&seg.src[k];
  if(seg.role==='seoul'&&k==='w')return ['확보 가정','도보 네트워크에는 폭이 없어 가정 값 사용 · 보도통계자료·현장 실측으로 교체','asm'];
  if(o==='osm')return k==='w'?['공개 데이터','OpenStreetMap 태그의 실제 값 · 유효 폭은 현장 확인 필요','pub']:['공개 데이터','OpenStreetMap 태그의 실제 값','pub'];
  if(o==='dem')return ['공개 고도 데이터 추정','Open-Meteo 고도 API(약 90m 격자 DEM)로 양 끝 고도차를 계산 · 짧은 구간은 오차가 큼','pub'];
  if(o==='asm')return k==='w'?['확보 가정','OSM에 폭 태그가 없어 가정 값 사용 · 보도통계자료·현장 실측으로 교체','asm']:k==='s'?['확보 가정','고도 자료를 받지 못해 가정 값 사용','asm']:SRCDEF[k];
  return SRCDEF[k]}
function pgSegment(id,tab){
  const s=BYID[id];if(!s)return notFound('구간 '+id);
  tab=tab||'basis';const cur=compute(crit(),[]),r=cur.res[id],c=crit();
  const aft=activeMods().length?compute(crit(),activeMods()):null;const ra=aft?aft.res[id]:null;
  const v=r.v,mt=(k,lab,val,u,thr,cmp)=>{
    const f=r.fails.find(x=>x.k===k),un=r.unks.includes(k),st=f?'bad':un?'unk':'ok',src=r.v.src[k];
    return `<tr><td><b>${lab}</b>${k==='s'&&src==='est'?'<div class="sub">평균 경사 추정</div>':''}</td><td class="mono" style="font-size:16px">${k==='o'?(val==null?'—':val):val==null?'—':(+val).toFixed(1)+u}</td><td class="mono" style="color:var(--muted)">${thr}</td><td>${tag(st)}</td><td style="color:var(--muted)">${pv(src)}<br><span style="font-size:14px">${srcDesc(s,k,src)}</span></td></tr>`};
  const lines=fixLines(r,c);
  const hist=[[today,`분석 데이터: ${DS.name} (${modeLabel()[0]})`]].concat(S.extraHist[id]||[]);
  const nb=neighbors(s);
  const tabs=`<div class="tabs">${[['basis','판정 근거'],['survey','현장조사'],['memo','이력·메모']].map(([k,n])=>`<a class="${tab===k?'on':''}" data-go="#/segment/${id}?tab=${k}">${n}</a>`).join('')}</div>`;
  let body='';
  if(tab==='basis')body=`<div style="padding:22px 26px"><div style="display:flex;align-items:center;gap:14px"><b style="font-size:17px">${c&&(S.preset==='custom'?'사용자 조정':PRESETS[S.preset].name+' 기준')}</b><span class="sub">폭 ≥ ${c.w.toFixed(1)}m · 경사 ≤ ${c.s.toFixed(1)}% · 단차 ≤ ${c.d.toFixed(1)}cm · 장애물 없음</span></div>
   <table class="t" style="margin-top:12px"><thead><tr><th>항목</th><th>값</th><th>기준</th><th>판정</th><th>데이터 근거</th></tr></thead><tbody>
   ${mt('w','보도 폭',v.w,'m','≥ '+c.w.toFixed(1)+'m')}${mt('s','경사',v.s,'%','≤ '+c.s.toFixed(1)+'%')}${mt('d','단차',v.d,'cm','≤ '+c.d.toFixed(1)+'cm')}${mt('o','장애물',v.o,'','없음')}</tbody></table>
   <div class="hr"></div>
   <div style="display:grid;grid-template-columns:1fr 1fr;gap:28px"><div><div class="h2" style="font-size:15px">판정 규칙</div><p class="note" style="margin-top:8px;font-size:14px">네 항목 중 하나라도 기준을 넘으면 <b>제약</b>, 넘는 항목은 없지만 값이 비어 있으면 <b>미확인</b>, 모두 확인되고 통과하면 <b>충족</b>입니다. 값이 없는 항목은 통과로 보지 않습니다.${r.near?'<br><br>기준과의 차이가 0.1m 이내라 <b>기준 근접</b>으로 표시합니다. 측정 오차로 판정이 바뀔 수 있는 구간입니다.':''}</p></div>
   <div><div class="h2" style="font-size:15px">${r.st==='ok'?'현재 상태':'충족하려면'}</div>${lines.length?`<ul style="margin:10px 0 0 18px;line-height:1.9;font-size:14px">${lines.map(l=>`<li>${l}</li>`).join('')}</ul>`:'<p class="note" style="margin-top:8px;font-size:14px">모든 조건을 충족합니다. 투입 후보 구간으로 사용할 수 있습니다.</p>'}</div></div></div>`;
  if(tab==='survey'){const sv=S.survey[id];body=`<div style="padding:22px 26px"><div style="display:flex;justify-content:space-between;align-items:center"><div><div class="h2" style="font-size:16px">현장조사 기록</div><p class="note" style="margin-top:4px;font-size:14px">입력한 값은 판정에 즉시 반영됩니다. 이 데모에서는 이 브라우저 안에서만 유지됩니다.</p></div><button class="btn solid" data-act="survey" data-arg="${id}">현장조사 입력</button></div>
   ${sv?`<table class="t" style="margin-top:16px"><thead><tr><th>조사일</th><th>폭</th><th>경사</th><th>단차</th><th>장애물</th><th>메모</th></tr></thead><tbody><tr><td class="mono">${sv.date}</td><td class="mono">${sv.w!=null?sv.w.toFixed(1)+'m':'—'}</td><td class="mono">${sv.s!=null?sv.s.toFixed(1)+'%':'—'}</td><td class="mono">${sv.d!=null?sv.d.toFixed(1)+'cm':'—'}</td><td>${sv.o??'—'}</td><td style="color:var(--muted)">${esc(sv.note||'')}</td></tr></tbody></table>`:`<div class="ph" style="margin-top:16px;padding:34px;flex-direction:column;gap:6px"><b style="color:var(--text);font-size:16px">등록된 현장조사 기록이 없습니다</b><span>${r.unks.length?`${r.unks.map(k=>KN[k]).join('·')} 값이 없어 판정을 보류하고 있습니다.`:'기존 데이터로 판정했으며 현장 확인은 아직 하지 않았습니다.'}</span></div>`}
   <div class="fact" style="margin-top:20px"><small><span>구간 기록</span></small><span style="font-size:14px">${esc(noteOf(s))}</span></div>
   <div class="h2" style="font-size:15px;margin-top:24px">조사 체크리스트</div>
   <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:10px">${[['유효 폭','지장물을 뺀 가장 좁은 지점의 폭을 측정합니다.'],['단차','경계석·맨홀·턱낮춤 접합부 중 가장 큰 높이차를 기록합니다.'],['장애물','볼라드·적치물 등 통행을 막는 대상과 위치를 기록합니다.']].map(([a,b])=>`<div class="fact"><small><span style="color:var(--text);font-weight:700">${a}</span></small><span class="note" style="font-size:14px">${b}</span></div>`).join('')}</div>
   <div class="h2" style="font-size:15px;margin-top:24px">현장 사진</div><div class="ph" style="height:120px;margin-top:10px">현장 사진 미등록 · 조사 후 첨부</div></div>`}
  if(tab==='memo'){const ms=S.memos[id]||[];body=`<div style="padding:22px 26px;display:grid;grid-template-columns:1fr 1fr;gap:30px"><div><div class="h2" style="font-size:16px">메모</div>
   <div style="display:flex;gap:8px;margin-top:12px"><input class="field" id="memoIn" placeholder="이 구간에 대한 메모를 남기세요"><button class="btn solid" data-act="memo" data-arg="${id}">추가</button></div>
   <div style="margin-top:14px;display:grid;gap:8px">${ms.length?ms.map(m=>`<div class="fact"><small><span>${m[0]}</span><span>작성자 · 담당자(가상)</span></small><span style="font-size:14px">${esc(m[1])}</span></div>`).join(''):'<div class="ph" style="padding:26px">작성된 메모가 없습니다</div>'}</div></div>
   <div><div class="h2" style="font-size:16px">이력</div><div style="margin-top:12px;display:grid;gap:0">${hist.map(h=>`<div style="display:grid;grid-template-columns:100px 1fr;gap:12px;padding:12px 0;border-bottom:1px solid var(--line2);font-size:14px"><span class="mono" style="color:var(--muted)">${h[0]}</span><span>${esc(h[1])}</span></div>`).join('')}</div></div></div>`}
  const items=SEGS.map(x=>({seg:x,st:cur.res[x.id].st,op:x.id===id?1:.28}));
  const mapR=isoBox(760,430,items,{sel:id,selSt:r.st,pad:20,padT:20,padB:20});
  const right=`<div style="width:790px;display:flex;flex-direction:column;gap:20px;min-height:0">
   <div class="blk" style="padding:14px 15px 12px"><div style="display:flex;justify-content:space-between;padding:4px 8px 8px"><b>위치${DS.kind==='demo'?' (가상)':''}</b><span class="sub">${DS.kind==='demo'?zoneOf(s)+' · 격자 '+s.a.join(',')+'→'+s.b.join(','):(s.role==='seoul'?'링크 '+s.osm:'OSM way '+s.osm)+' · '+s.geo[0].map(x=>x.toFixed(5)).join(', ')}</span></div>${mapR}</div>
   <div class="blk" style="padding:20px 24px;flex:1;min-height:0;overflow:auto" class="scroll">
    <div class="h2" style="font-size:15px">이어진 구간</div>
    <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px">${nb.map(n=>`<button class="chip" data-go="#/segment/${n.id}">${gl(cur.res[n.id].st)}<b>${n.id}</b></button>`).join('')||'<span class="sub">이어진 분석 구간이 없습니다</span>'}</div>
    <div class="sub" style="margin-top:8px">교차로에서 맞닿은 분석 구간 ${nb.length}개 · 충족 ${nb.filter(n=>cur.res[n.id].st==='ok').length}개</div>
    <div class="hr"></div>
    <div class="h2" style="font-size:15px">개선 시나리오 적용 시</div>
    ${ra?`<div style="display:flex;align-items:center;gap:12px;margin-top:12px">${tag(r.st,1)}<span style="font-size:20px">→</span>${tag(ra.st,1)}<span class="sub">${activeMods().map(k=>SCEN.find(x=>x.key===k).short).join(' · ')}</span></div>${r.st===ra.st?`<p class="note" style="margin-top:8px;font-size:14px">이 구간은 선택한 시나리오로 판정이 달라지지 않습니다.</p>`:''}`:'<p class="note" style="margin-top:8px;font-size:14px">적용한 시나리오가 없습니다. <a data-go="#/scenarios" style="text-decoration:underline;cursor:pointer">개선 시나리오</a>에서 선택하세요.</p>'}
   </div></div>`;
  return shell([['구간 분석','#/analysis'],['구간 '+id]],`구간 ${id} <span style="vertical-align:middle;margin-left:10px">${tag(r.st,1)}</span>`,`${zoneOf(s)}${DS.kind==='demo'?'(가상)':''} · ${s.org} · ${s.p} 포장 · 연장 ${s.len}m`,
   `<button class="btn" data-act="cart" data-arg="${id}">${S.cart.includes(id)?'비교에서 빼기':'비교에 담기'}</button><button class="btn solid" data-act="survey" data-arg="${id}">현장조사 입력</button>`,
   `<div class="blk" style="flex:1;min-width:0;display:flex;flex-direction:column"><div>${tabs}</div><div class="scroll" style="flex:1">${body}</div></div>${right}`);
}
function notFound(what){return `<div class="pg"><div class="blk" style="margin:120px auto;width:640px;padding:44px;text-align:center"><h2 style="font-size:24px">${esc(josa(what,'을/를'))} 찾을 수 없습니다</h2><p class="note" style="margin-top:10px;font-size:15px">ID를 다시 확인하거나 분석 화면에서 구간을 선택해 주세요.</p><button class="btn solid" style="margin-top:22px" data-go="#/analysis">분석 화면으로</button></div></div>`}

function surveyModal(id){
  const s=BYID[id],sv=S.survey[id]||{},v=effVals(s);
  modal(`<h3>현장조사 입력 · ${id}</h3><p class="sub">입력한 값은 기존 값을 덮어쓰고 판정에 바로 반영됩니다. 비워 두면 기존 값을 유지합니다.</p>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:0 18px"><div class="f"><label>유효 폭 (m)</label><input class="field" id="sW" type="number" step="0.1" min="0" placeholder="${v.w!=null?v.w.toFixed(1):'미확인'}"></div>
  <div class="f"><label>경사 (%)</label><input class="field" id="sS" type="number" step="0.1" min="0" placeholder="${v.s!=null?v.s.toFixed(1):'미확인'}"></div>
  <div class="f"><label>최대 단차 (cm)</label><input class="field" id="sD" type="number" step="0.1" min="0" placeholder="${v.d!=null?v.d.toFixed(1):'미확인'}"></div>
  <div class="f"><label>장애물</label><select class="field" id="sO"><option value="">${v.o!=null?'변경 없음 ('+v.o+')':'선택 안 함 (미확인)'}</option><option>없음</option><option>있음</option></select></div></div>
  <div class="f"><label>메모</label><textarea class="field" id="sN" placeholder="조사 위치·특이사항"></textarea></div>
  <div class="btns"><button class="btn" data-act="closeModal">취소</button><button class="btn solid" data-act="surveySave" data-arg="${id}">저장하고 판정 갱신</button></div>`);
}
function surveySave(id){
  const s=BYID[id],before=judge(s).st,g=i=>$('#'+i).value.trim();
  const sv=Object.assign({},S.survey[id]||{}),n=x=>x===''?undefined:parseFloat(x);
  if(g('sW')!=='')sv.w=n(g('sW'));if(g('sS')!=='')sv.s=n(g('sS'));if(g('sD')!=='')sv.d=n(g('sD'));if(g('sO')!=='')sv.o=g('sO');
  if([sv.w,sv.s,sv.d].some(x=>x!==undefined&&(isNaN(x)||x<0))){toast('값은 0 이상의 숫자로 입력해 주세요');return}
  sv.note=g('sN')||sv.note;sv.date='2026.12.13';S.survey[id]=sv;
  const after=judge(s).st;closeModal();
  (S.extraHist[id]??=[]).push([sv.date,'현장조사 입력'+(before!==after?` · 판정 ${ST[before]} → ${ST[after]}`:' · 판정 변동 없음')]);
  toast(before!==after?`${id} 판정이 ${ST[before]} → ${ST[after]}으로 바뀌었습니다`:`${id} 현장조사를 저장했습니다 (판정 ${ST[after]} 유지)`);
  render();
}

/* ---- compare ---- */
function pgCompare(){
  const cur=compute(crit(),[]),ac=activeMods(),aft=compute(crit(),ac),ids=S.cart.slice(0,3);
  const opts=SEGS.filter(s=>!S.cart.includes(s.id)).map(s=>`<option>${s.id}</option>`).join('');
  const add=S.cart.length<3?`<div style="display:flex;gap:8px"><select class="field" id="addSel" style="width:150px"><option value="">구간 추가…</option>${opts}</select></div>`:'';
  if(ids.length<2)return shell([['구간 분석','#/analysis'],['구간 비교']],'구간 비교','투입 후보 구간을 최대 3개까지 나란히 비교합니다.',add,`<div class="blk" style="flex:1;display:flex;align-items:center;justify-content:center"><div style="text-align:center;width:520px"><h2 style="font-size:22px">비교할 구간이 부족합니다</h2><p class="note" style="margin:10px 0 20px;font-size:15px">분석 화면의 구간 목록에서 체크박스로 2개 이상 담거나, 위에서 직접 추가해 주세요.</p><button class="btn solid" data-go="#/analysis">구간 목록으로</button></div></div>`);
  const rows=[
   ['위치',s=>`<div style="margin:2px 0 8px">${thumb(s,cur.res[s.id].st,300,120)}</div>`],
   ['판정',s=>tag(cur.res[s.id].st,1)+nearTag(cur.res[s.id])],
   ['연장',s=>`<span class="mono">${s.len}m</span>`],
   ['보도 폭',s=>cv(s,'w')],['경사',s=>cv(s,'s')],['단차',s=>cv(s,'d')],['장애물',s=>cv(s,'o')],
   ['사유',s=>`<span style="color:var(--${cur.res[s.id].st==='ok'?'ok':cur.res[s.id].st})">${esc(reason(cur.res[s.id]))}</span>`],
   ['충족하려면',s=>{const l=fixLines(cur.res[s.id],crit());return l.length?`<ul style="margin-left:16px;line-height:1.7">${l.map(x=>`<li>${x}</li>`).join('')}</ul>`:'<span style="color:var(--muted)">추가 조치 없음</span>'}],
   ['이어진 충족 구간',s=>{const n=neighbors(s).filter(x=>cur.res[x.id].st==='ok').length;return `<span class="mono">${n}개</span>`}],
   ['시나리오 적용 시',s=>ac.length?tag(aft.res[s.id].st)+(aft.res[s.id].st!==cur.res[s.id].st?`<span class="sub" style="margin-left:8px">${ST[cur.res[s.id].st]} → ${ST[aft.res[s.id].st]}</span>`:'<span class="sub" style="margin-left:8px">변동 없음</span>'):'<span class="sub">적용한 시나리오 없음</span>']];
  function cv(s,k){const r=cur.res[s.id],val=r.v[k],f=r.fails.find(x=>x.k===k),un=r.unks.includes(k);const cls=f?'bad':un?'unk':'ok';
    const t=val==null?'미확인':k==='o'?val:(+val).toFixed(1)+(k==='w'?'m':k==='s'?'%':'cm');return `<span class="mono" style="font-size:16px;color:var(--${cls})">${t}</span>${f&&k!=='o'?`<span class="sub" style="margin-left:8px">${f.diff>0?'+':'−'}${Math.abs(f.diff).toFixed(1)}</span>`:''}`}
  const tb=`<table class="t" style="table-layout:fixed"><thead><tr><th style="width:170px"></th>${ids.map(i=>`<th><div style="display:flex;justify-content:space-between;align-items:center;font-size:18px;color:var(--text)"><b class="mono">${i}</b><span><button class="btn sm ghost" data-go="#/segment/${i}">상세</button><button class="btn sm ghost" data-act="cart" data-arg="${i}">빼기</button></span></div></th>`).join('')}</tr></thead><tbody>${rows.map(([n,f])=>`<tr><td style="color:var(--muted);vertical-align:top;padding-top:16px">${n}</td>${ids.map(i=>`<td style="vertical-align:top;padding-top:${n==='위치'?8:16}px">${f(BYID[i])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  return shell([['구간 분석','#/analysis'],['구간 비교']],'구간 비교','현재 기준에서 투입 후보 구간을 나란히 보고, 어떤 조치가 필요한지 확인합니다. 순위나 점수는 매기지 않습니다.',add,`<div class="blk scroll" style="flex:1;padding:6px 14px 20px">${tb}</div>`);
}

/* ---- scenarios ---- */
function scenCard(c){
  const on=S.scen[c.key],n=c.targets.length;
  return `<div class="blk" style="flex:1;padding:18px 20px;display:flex;flex-direction:column;gap:8px;${on?'':'opacity:.75'}"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">${c.name}</b><span class="sw ${on?'on':''}" data-act="scenToggle" data-arg="${c.key}" role="switch" aria-checked="${on}" aria-label="${c.name}"></span></div><div class="sub" style="line-height:1.5;min-height:42px">${c.desc.split('다.')[0]}다.</div><div style="display:flex;justify-content:space-between;align-items:baseline"><span><b class="bigfig" style="font-size:26px">${n}</b><span class="sub"> 개 구간 대상</span></span><a class="sub" style="cursor:pointer;text-decoration:underline" data-go="#/scenario/${c.key}">상세</a></div></div>`}
function pgScenarios(){
  const ac=activeMods(),bef=compute(crit(),[]),aft=compute(crit(),ac);
  const gained=SEGS.filter(s=>bef.res[s.id].st!=='ok'&&aft.res[s.id].st==='ok');
  const lost=SEGS.filter(s=>bef.res[s.id].st==='ok'&&aft.res[s.id].st!=='ok');
  const remain=SEGS.filter(s=>aft.res[s.id].st==='bad');
  const lgB=new Set(),lgA=new Set();bef.cs.forEach(c=>c.len===bef.largest&&c.ids.forEach(i=>lgB.add(i)));aft.cs.forEach(c=>c.len===aft.largest&&c.ids.forEach(i=>lgA.add(i)));
  const mB=isoBox(600,430,SEGS.map(s=>({seg:s,st:bef.res[s.id].st,flow:lgB.has(s.id)})),{pad:14,padT:20,padB:16});
  const GS=new Set(gained);
  const mA=isoBox(600,430,SEGS.map(s=>({seg:s,st:aft.res[s.id].st,flow:lgA.has(s.id),w:GS.has(s)?1.4:1})),{pad:14,padT:20,padB:16});
  const kp=(lab,a,b,f=x=>x,u='')=>`<div><div class="sub">${lab}</div><div class="bigfig" style="font-size:30px;margin-top:2px">${f(a)}<span style="font-size:16px;color:var(--muted)">${u}</span><span style="color:var(--dim);margin:0 10px;font-size:22px">→</span>${f(b)}<span style="font-size:16px;color:var(--muted)">${u}</span><span style="font-size:15px;margin-left:12px;color:var(--${b>=a?'ok':'bad'})">${b>=a?'+':'−'}${f(Math.abs(b-a))}${u}</span></div></div>`;
  const comp=(a,b)=>`<div><div class="sub">연결 덩어리</div><div class="bigfig" style="font-size:30px;margin-top:2px">${a}<span style="color:var(--dim);margin:0 10px;font-size:22px">→</span>${b}<span style="font-size:16px;color:var(--muted)">개</span></div></div>`;
  return shell([['실증 후보지','#/sites'],['개선 시나리오']],'개선 시나리오','시설 개선을 가정했을 때 운행조건 충족 예상 구간과 연결망이 얼마나 달라지는지 비교합니다. 같은 데이터·같은 운행조건으로 계산하며, 비용과 공사 가능 여부는 다루지 않습니다.',
   `<button class="btn" data-act="goReport">이 결과를 리포트로</button><button class="btn solid" data-go="#/analysis" data-act="scenOnGo">분석 지도에서 보기</button>`,
   `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px"><div style="display:flex;gap:16px">${SCEN.map(scenCard).join('')}</div>
   <div class="blk" style="padding:16px 26px;display:flex;gap:56px;align-items:center">${(()=>{const a=siteList(crit(),[]),b=siteList(crit(),ac),g=x=>x.sites.filter(s=>s.status==='go').length;return kp('우선 검토 후보',g(a),g(b),x=>x,'곳')})()}${kp('충족 구간',bef.cnt.ok,aft.cnt.ok,x=>x,'개')}${kp('충족 구간 총연장',bef.km,aft.km,kmf,'km')}${kp('최대 연결망 총연장',bef.largest,aft.largest,kmf,'km')}${comp(bef.comps,aft.comps)}</div>
   <div style="display:flex;gap:16px;flex:1;min-height:0"><div class="blk" style="padding:10px 12px"><div style="display:flex;justify-content:space-between;padding:4px 10px"><b>현재</b><span class="sub">흰 점선 = 최대 연결망</span></div>${mB}</div><div class="blk" style="padding:10px 12px"><div style="display:flex;justify-content:space-between;padding:4px 10px"><b>시나리오 적용 후</b><span class="sub">굵은 선 = 충족 예상 구간</span></div>${mA}</div>
   <div class="blk scroll" style="flex:1;padding:6px 6px 14px;min-width:0"><div class="h2" style="padding:14px 18px 6px">개선 가정 시 충족 예상 구간 <span class="mono">${gained.length}</span></div>
   ${gained.length?`<table class="t"><thead><tr><th>구간</th><th>전→후</th><th>연장</th></tr></thead><tbody>${gained.map(s=>`<tr class="click" data-go="#/segment/${s.id}"><td class="mono"><b>${s.id}</b></td><td>${ST[bef.res[s.id].st]} → <b style="color:var(--ok)">충족 예상</b>${aft.res[s.id].plan?' '+pv('plan'):''}</td><td class="mono">${s.len}m</td></tr>`).join('')}</tbody></table>`:'<div class="ph" style="margin:10px 14px;padding:24px">선택한 시나리오로 새로 충족이 예상되는 구간이 없습니다</div>'}
   ${lost.length?`<div class="note" style="padding:6px 18px">기존 충족에서 벗어나는 구간 ${lost.length}개</div>`:''}
   ${(()=>{const pl=gained.filter(s=>aft.res[s.id].plan).length;return pl?`<div class="note" style="padding:6px 18px">이 중 <b>${pl}개</b>는 미확인 값에 계획값을 넣어 충족으로 예상한 구간입니다. 실제 확인값이 아닙니다.</div>`:''})()}
   <div class="note" style="padding:12px 18px 0">그래도 남는 제약 구간 <b class="mono">${remain.length}</b>개${remain.length?': '+remain.map(s=>s.id).join(', '):''}</div></div></div></div>`);
}
function pgScenarioDetail(key){
  const c=SCEN.find(x=>x.key===key);if(!c)return notFound('시나리오');
  const bef=compute(crit(),[]),one=compute(crit(),[key]);
  const tgt=c.targets.map(i=>BYID[i]),TS=new Set(c.targets);
  const v0=s=>effVals(s),v1=s=>effVals(s,[key]);
  const fmt=(s,vv)=>c.item==='w'?(vv.w==null?'미확인':vv.w.toFixed(1)+'m'):c.item==='s'?(vv.s==null?'미확인':vv.s.toFixed(1)+'%'):c.item==='d'?(vv.d==null?'미확인(실측 필요)':vv.d.toFixed(1)+'cm'):(vv.o??'미확인');
  const mp=isoBox(780,440,SEGS.map(s=>({seg:s,st:one.res[s.id].st,op:TS.has(s.id)?1:.3,w:TS.has(s.id)?1.4:1})),{pad:20,padT:20,padB:20});
  return shell([['실증 후보지','#/sites'],['개선 시나리오','#/scenarios'],[c.name]],c.name,c.desc,`<button class="btn" data-go="#/scenarios">전체 시나리오</button>`,
   `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px"><div class="blk" style="padding:18px 26px;display:flex;gap:52px;align-items:center"><div><div class="sub">대상 구간</div><div class="bigfig" style="font-size:30px">${tgt.length}<span style="font-size:16px;color:var(--muted)">개</span></div></div><div><div class="sub">이 시나리오만 적용 시 충족</div><div class="bigfig" style="font-size:30px">${bef.cnt.ok}<span style="color:var(--dim);margin:0 8px">→</span>${one.cnt.ok}<span style="font-size:16px;margin-left:10px;color:var(--${one.cnt.ok>=bef.cnt.ok?'ok':'bad'})">+${one.cnt.ok-bef.cnt.ok}</span></div></div><div><div class="sub">충족 구간 총연장</div><div class="bigfig" style="font-size:30px">${kmf(bef.km)}<span style="color:var(--dim);margin:0 8px">→</span>${kmf(one.km)}<span style="font-size:16px;color:var(--muted)">km</span></div></div><div style="flex:1;max-width:520px;margin-left:auto" class="note"><b>확인 필요</b><br>${c.check}</div></div>
   <div class="blk scroll" style="flex:1;padding:6px 8px 14px"><table class="t"><thead><tr><th>구간</th><th>현재 값</th><th>가정 값</th><th>판정 변화(단독 적용)</th><th>연장</th></tr></thead><tbody>${tgt.slice(0,500).map(s=>{const a=bef.res[s.id].st,b=one.res[s.id].st;return `<tr class="click" data-go="#/segment/${s.id}"><td class="mono"><b>${s.id}</b></td><td class="mono">${fmt(s,v0(s))}</td><td class="mono"><b>${fmt(s,v1(s))}</b></td><td>${tag(a)} <span style="margin:0 6px">→</span> ${tag(b)}${a===b?'<span class="sub" style="margin-left:8px">다른 제약이 남음</span>':''}</td><td class="mono">${s.len}m</td></tr>`}).join('')}</tbody></table>${tgt.length>500?`<div class="note" style="padding:12px">대상 ${tgt.length.toLocaleString()}개 중 500개만 표시합니다.</div>`:''}</div></div>
   <div class="blk" style="width:810px;padding:14px 15px"><div style="padding:4px 8px 8px;display:flex;justify-content:space-between"><b>대상 구간 위치</b><span class="sub">밝게 표시 = 대상</span></div>${mp}</div>`);
}
