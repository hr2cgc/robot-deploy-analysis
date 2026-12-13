/* ============ data / benchmark / reports / states / settings ============ */
const DATA=[
 {id:'width',name:'보도 폭 · 포장 · 관리기관',kind:'공개',feeds:'폭 · 포장',src:'서울특별시 보도통계자료',org:'서울특별시',future:'확보 검토 대상 · 공공데이터포털 15100606 · 원본 제공: 서울 열린데이터광장 OA-22240 · XLSX 5,246행 · 공공누리 1유형 · 2025.06.16 등록',upd:'연 1회(12월 기준) 갱신',
  use:'노선·구간별 보도 폭(m), 연장(m), 블록 종류, 관리기관을 보도 구간 판정의 기본값으로 씁니다.',
  limits:['노선·구간 단위 설계 값이라 좌표(지오메트리)가 없어 도보 네트워크와 매칭 작업이 필요합니다.','폭은 설계 폭에 가깝고, 가로수·시설물을 뺀 유효 폭은 아닙니다.','구간 경계가 분석 구간과 1:1로 맞지 않을 수 있습니다.'],
  how:['보도통계 시트의 노선번호·구간(위치)을 도보 링크와 연결','연장 가중으로 분석 구간의 폭을 산정','유효 폭이 의심되는 구간은 현장조사 대상으로 표시'],
  acq:null,key:'w'},
 {id:'network',name:'보행 네트워크 (노드·링크)',kind:'공개',feeds:'연결성 · 구간 분할',src:'서울시 자치구별 도보 네트워크 공간정보',org:'서울특별시',future:'서울 열린데이터광장 OA-21208 · 공공누리 1유형 · 2020년 기준 구축',upd:'목록상 매일 갱신 표기 · 원자료 기준 연도 확인 필요',
  use:'보도를 노드·링크로 나눠 구간을 만들고, 충족 구간이 서로 이어지는지(연결망)를 계산합니다.',
  limits:['2020년 기준으로 구축된 자료라 이후 신설·변경 구간이 반영되지 않았을 수 있습니다.','링크가 보도 폭·단차 정보를 담고 있지 않습니다.'],
  how:['링크를 분석 구간(교차로~교차로)으로 병합','횡단보도 링크는 별도 속성으로 구분','충족 구간끼리 교차로로 이어진 묶음을 계산'],acq:null,key:null},
 {id:'cross',name:'교차로 · 횡단보도 위치',kind:'공개',feeds:'교차로 · 횡단 구간',src:'서울시 교차로 및 횡단보도 시설·위치정보 외',org:'서울특별시 · 서울시 T-GIS',future:'열린데이터광장 OA-23081(2026.09.07) · 자치구 횡단보도 정보 OA-22906(2026.04.22)',upd:'목록 기준 2026년 갱신',
  use:'구간의 끝점(교차로)과 횡단보도 위치를 확정하고, 횡단 구간을 연결성 계산에 포함할지 정합니다.',
  limits:['횡단보도 턱낮춤·단차 정보는 포함되지 않을 수 있어 별도 확인이 필요합니다.'],
  how:['교차로 좌표로 구간 끝점 보정','횡단보도를 연결 링크로 추가'],acq:null,key:null},
 {id:'slope',name:'경사',kind:'공개 가공',feeds:'경사',src:'국토지리정보원 수치표고모델(DEM)',org:'국토지리정보원',future:'공공데이터포털 15059920 · 국토정보플랫폼 로그인 필요',upd:'자료 제작 시점 기준',
  use:'구간 양 끝점의 고도 차로 평균 경사를 추정합니다. 웹 보행 지도 AccessMap도 DEM으로 경사를 추정합니다.',
  limits:['DEM 해상도 때문에 짧은 구간·국부 경사(진입 경사로)는 과소 추정될 수 있습니다.','추정값이므로 기준 근접 구간은 실측 보정이 필요합니다.'],
  how:['구간 중심선을 따라 고도 샘플링','종단경사(%) 산정','기준에 근접한 구간은 현장 실측 대상으로 표시'],acq:['DEM 자동 추정(공개 데이터)','경사가 큰 구간만 현장 실측','이동편의시설 전수조사 결과 연계'],key:'s'},
 {id:'step',name:'단차',kind:'확보 가정',feeds:'단차',src:'공개 자료 없음 — 전수조사·현장조사로 확보',org:'서울시 · 자치구',future:'서울시 보도 교통약자 이동편의시설 전수조사(보도 평탄성·지장물 항목 포함) · 결과 공개 범위는 확인 필요',upd:'조사 주기 5년 정례화 방침(보도자료)',
  use:'경계석·맨홀·턱낮춤 접합부의 높이차 중 최댓값을 구간의 단차로 씁니다.',
  limits:['공개된 구간 단위 단차 데이터가 확인되지 않았습니다.','조사 시점과 동절기 노면 상태가 달라질 수 있습니다.'],
  how:['전수조사 결과 중 평탄성 항목을 구간에 매칭','없는 구간은 현장조사 앱으로 입력','입력 즉시 판정 갱신'],acq:['서울시·자치구에 전수조사 결과 자료 요청','현장조사 입력(이 서비스의 현장조사 화면)','스트리트뷰 판독 기반 조사(Project Sidewalk 방식)','보행·차량 탑재 영상 AI 판독'],key:'d'},
 {id:'obstacle',name:'장애물 (고정·임시 적치물)',kind:'확보 가정',feeds:'장애물',src:'공개 자료 없음 — 현장조사·판독으로 확보',org:'자치구 · 서울시설공단',future:'참고: 서울시 제설함·제설전진기지 위치정보(OA-22648, OA-22649)는 시설물 후보 참고용',upd:'동절기 전·중 현장 점검 필요',
  use:'볼라드·가로시설·적치물 등 로봇 통행을 막는 대상의 유무를 기록합니다.',
  limits:['임시 적치물은 시기마다 달라 한 번의 조사로 확정할 수 없습니다.','제설함 위치정보는 시도 간선도로 차도 위주라 보도 장애물을 대표하지 못합니다.'],
  how:['현장조사에서 장애물 유형·위치 기록','시설물 위치정보와 겹치는 구간을 점검 후보로 표시','동절기 적치물은 점검 주기를 두고 갱신'],acq:['현장조사 입력','스트리트뷰·차량 영상 판독','자치구 도로점용·적치물 단속 자료 요청'],key:'o'},
 {id:'robot',name:'운행조건 (기본값)',kind:'예시',feeds:'기준값(폭·경사·단차)',src:'실제 분석 시 도입 로봇의 제조사 제원·실증조건',org:'서비스 운영자',future:'참고: 지능형 로봇법 개정(시행 2023.11.17) 운행안전인증 시험항목 — 경사로 주행 5°, 단차 통과 30mm',upd:'사용자가 조정',
  use:'분석 조건 패널에서 폭·경사·단차를 직접 입력합니다. 도입할 로봇의 제원을 넣으면 그 조건으로 다시 판정합니다.',
  limits:['안전을 인증하는 값이 아닙니다.','법정 시험값(경사 5°≈8.7%, 단차 30mm)보다 보수적으로 기본값을 잡았습니다.'],
  how:['분석 조건 패널에서 숫자로 입력','기본값 복원으로 시연 조건으로 되돌림'],acq:['로봇 제조·운영사에서 사양 제공','공단·자치구 실증 과제의 사양서 연계'],key:null}
];
const KINDC={};
function coverage(key){if(!key)return null;return SEGS.filter(s=>effVals(s)[key]==null).length}
function srcCount(k){const m={field:0,obs:0,est:0,demo:0,none:0};SEGS.forEach(s=>{const x=effVals(s).src[k];m[x==='plan'?'demo':(x||'none')]++});return m}
function nowUse(d){
  if(!d.key){if(d.id==='network'){const kc={};DS.segs.forEach(s=>{const k=s.kind||'sidewalk';kc[k]=(kc[k]||0)+1});const kl=Object.entries(kc).map(([k,n])=>`${KIND[k]} ${n}`).join(' · ');return (DS.kind==='demo'?'가상 격자 (시연용)':DS.src==='seoul'?`업로드 파일 링크`:`OpenStreetMap 보행 선형 (도로 부속 보도는 차도 중심선 근사)`)+`<br><span class="sub">${kl} · 분석 대상: ${Object.entries(S.spaceTypes).filter(([k,v])=>v).map(([k])=>KIND[k]).join('·')}</span>`}
    if(false)return DS.kind==='demo'?'가상 격자 (시연용)':DS.src==='seoul'?`업로드 파일 링크 ${SEGS.length.toLocaleString()}개`:`OpenStreetMap 보행 선형 ${SEGS.length.toLocaleString()}개 (도로 부속 보도는 차도 중심선 근사)`;
    if(d.id==='cross')return DS.kind==='demo'?'가상 격자 교차점':DS.src==='seoul'?'업로드 링크의 끝점 좌표가 같은 곳':'OSM 노드 ID가 같은 곳 (횡단시설 통행 가능 여부는 미확인)';
    if(d.id==='robot')return `시연용 기본값 (폭 ${DEFC.w.toFixed(1)}m · 경사 ${DEFC.s.toFixed(1)}% · 단차 ${DEFC.d.toFixed(1)}cm) · 현재 ${condText()}`;return '—'}
  const m=srcCount(d.key),n=SEGS.length,parts=[];[['field','현장 실측'],['obs','확보'],['est','추정'],['demo','가상'],['none','미확인']].forEach(([k,l])=>{if(m[k])parts.push(`${pv(k==='none'?null:k)} <span class="mono">${fmtN(m[k])}</span>`)});return parts.join(' ')}
function pgData(){
  const rows=DATA.map(d=>`<tr><td><b>${d.name}</b><div class="sub" style="margin-top:2px">${d.feeds}</div></td><td style="line-height:2">${nowUse(d)}</td><td style="max-width:420px">${d.src}<div class="sub" style="margin-top:2px">${d.future}</div></td></tr>`).join('');
  const ml=modeLabel(),c=crit();
  return shell([['데이터·기준']],'데이터와 판정 기준','분석 결과가 어떤 데이터와 기준으로 나왔는지 확인합니다. 지금 분석에 쓰는 값과, 실제 구축 시 확보를 검토할 자료를 나눠 보여 줍니다.','',
   `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px">
   <div class="blk" style="padding:18px 26px;display:grid;grid-template-columns:1.1fr 1.2fr 1fr;gap:26px;align-items:start">
    <div><div class="sub">현재 분석</div><div style="margin-top:6px;font-size:17px;font-weight:700">${esc(scopeName())} · ${DS.kind==='real'?(S.dataMode==='real'?'가상값 제외':'가상값 포함'):ml[0]}</div><div class="note" style="margin-top:4px">데이터 기준일 ${DS.at||today} · ${DS.kind==='real'?'보행 선형 OpenStreetMap(ODbL) · 고도 Open-Meteo':'시연용 가상 격자'}</div></div>
    <div><div class="sub">값의 근거 표시</div><div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">${pv('field')}${pv('obs')}${pv('est')}${pv('plan')}${pv('demo')}${pv(null)}</div><div class="note" style="margin-top:6px">현장 실측 &gt; 확보(공개 데이터) &gt; 추정 &gt; 계획값(개선 가정에서만) &gt; 가상(시연용) · 미확인은 값 없음</div></div>
    <div class="note" style="font-size:14px;line-height:1.6"><b>분석 범위</b> 폭·경사·단차·장애물 같은 물리적 공간조건만 본 사전 검토입니다. 최종 운행 여부는 안전성·법적 요건과 현장 실증으로 정합니다.</div></div>
   <div class="blk scroll" style="flex:1;padding:6px 8px 14px"><table class="t"><thead><tr><th style="width:240px">데이터 항목</th><th>현재 분석에서 쓰는 값 (구간 수)</th><th>실제 구축 시 활용 후보 · 확보 검토 대상</th></tr></thead><tbody>${rows}</tbody></table></div></div>
   <div class="scroll" style="width:640px;display:flex;flex-direction:column;gap:16px;min-height:0;padding-right:4px">
   <div class="blk" style="padding:20px 24px"><div class="h2">판정 규칙 <span class="sub">현재 ${condText(c)}</span></div>
    <div style="margin-top:14px;display:grid;gap:10px;font-size:14px">
     <div style="display:grid;grid-template-columns:90px 1fr;gap:14px;align-items:center"><span>${tag('ok')}</span><span>폭·경사·단차·장애물 <b>모두 값이 있고 기준 통과</b></span></div>
     <div style="display:grid;grid-template-columns:90px 1fr;gap:14px;align-items:center"><span>${tag('bad')}</span><span>한 항목이라도 <b>기준을 넘음</b> (다른 항목이 비어 있어도)</span></div>
     <div style="display:grid;grid-template-columns:90px 1fr;gap:14px;align-items:center"><span>${tag('unk')}</span><span>넘는 항목은 없지만 <b>값이 비어 있음</b> — 통과로 보지 않음</span></div></div>
    <div class="note" style="margin-top:12px">운행조건 기본값(폭 ${DEFC.w.toFixed(1)}m 이상 · 경사 ${DEFC.s.toFixed(1)}% 이하 · 단차 ${DEFC.d.toFixed(1)}cm 이하)은 시연용 예시입니다. 실제 분석에는 도입할 로봇의 제원과 실증조건을 입력합니다.</div></div>
   <div class="blk" style="padding:20px 24px"><div class="h2">연결망과 후보지</div><ul class="dl">
    <li><b>연결망</b> 끝점(교차로 노드)을 공유하는 충족 구간끼리의 묶음입니다. 연결망 연장은 묶음 안 구간 길이의 합이며, 끊김 없이 달릴 수 있는 거리가 아닙니다.</li>
    <li><b>조건 충족 후보지</b> 충족 구간만으로 이어진 연결망이 최소 연결망 규모(기본 0.8km) 이상인 곳</li>
    <li><b>추가 확인 필요</b> 지금은 모자라지만, 미확인 구간이 충족으로 확인되면 규모를 넘는 곳</li>
    <li><b>현재 충족 / 추가 충족 시</b> 현재 충족 구간만의 연장 / 미확인 구간까지 충족일 때의 연장</li>
    <li>후보지 이름은 구와 대표 도로명으로 자동 생성하며, 같은 이름이 겹치면 구청 기준 방향·거리를 덧붙입니다.</li></ul></div>
   <div class="blk" style="padding:20px 24px"><div class="h2">분석의 한계</div><ul class="dl">
    <li>폭·단차·장애물은 공개 자료가 거의 없어, 현재는 대부분 시연용 가상값이거나 미확인입니다.</li>
    <li>경사는 구간 양 끝 고도차로 낸 평균 추정값이라 국부 경사는 실측이 필요합니다.</li>
    <li>도로에 딸린 보도는 차도 중심선 위치로 근사했고, 횡단시설 통행 가능 여부는 반영하지 않았습니다.</li>
    <li>실외이동로봇 운행안전인증 시험항목(경사로 5°≈8.7%, 단차 30mm)을 대체하지 않습니다.</li></ul></div></div>`);
}
/* ---- benchmark ---- */
/* ---- reports (작성 시점 결과를 스냅샷으로 보존) ---- */
function mkSnap(o){const keepMin=S.minLen;S.minLen=o.minLen;
  const c=o.crit,cur=compute(c,o.mods),b0=o.mods.length?compute(c,[]):null,l=siteList(c,o.mods);S.minLen=keepMin;
  const src={};['w','s','d','o'].forEach(k=>src[k]=srcCount(k));
  const tm=trustMix(cur.okIds,cur.res);
  return {at:o.date,ds:scopeName(),dsKind:DS.kind,mode:modeLabel(),crit:{...c},critName:o.critName,mods:o.mods.slice(),minLen:o.minLen,n:SEGS.length,
    cnt:{...cur.cnt},km:cur.km,comps:cur.comps,largest:cur.largest,tm,plan:SEGS.filter(s=>cur.res[s.id].plan&&cur.res[s.id].st==='ok').length,
    before:b0?{cnt:{...b0.cnt},km:b0.km,comps:b0.comps,largest:b0.largest}:null,
    sites:l.sites.map(s=>({key:s.key,name:s.name,status:s.status,conf:s.conf,max:s.maxLen,need:s.need.slice(),edge:s.edgeBad.length,mix:trustMix(s.ok,cur.res),focus:o.focus===s.rid})),
    rows:SEGS.map(s=>cur.res[s.id]).filter(x=>x.st!=='ok').sort((a,b)=>(a.st==='bad'?0:1)-(b.st==='bad'?0:1)||a.id.localeCompare(b.id)).slice(0,80).map(x=>({id:x.id,st:x.st,reason:reason(x,c),len:x.seg.len})),
    nonOk:cur.cnt.bad+cur.cnt.unk,src,space:Object.entries(S.spaceTypes).filter(([k,v])=>v).map(([k])=>KIND[k]).join('·'),excl:EXCL.length}}
const SEEDR=[];
function seedSnaps(){}
const allReports=()=>S.reports;
const mk=(s)=>s.mix?(s.mix.demo>0?`가상 포함 ${Math.round(s.mix.demo/Math.max(1,s.mix.real+s.mix.est+s.mix.demo)*100)}%`:'확보·추정 값'):'';
function reportTitle(){const si=typeof siteByRid==='function'&&S.site?siteByRid(S.site):null,m=S._repMods||[];
  return `${scopeName()} 로봇 운행 적합지역 검토${m.length?' · 시설 개선 가정':''}${si&&!m.length?' (후보지 '+si.key+' 중심)':''}`}
function newReportModal(){const am=S._repMods||[];
  modal(`<h3>보고서 만들기</h3><p class="sub">지금의 분석 지역·운행조건${am.length?'·개선 가정':''}으로 보고서를 만듭니다. 만든 뒤 PDF로 저장(인쇄)할 수 있습니다.</p><div class="f"><label>제목</label><input class="field" id="rTitle" value="${esc(reportTitle())}"></div>
  <div class="f"><label>함께 기록되는 내용</label><div class="fact" style="line-height:1.8;font-size:14px">${esc(scopeName())} · ${modeLabel()[0]}<br>운행조건 ${condText()}<br>최소 연결망 규모 ${(S.minLen/1000).toFixed(1)}km · 개선 가정 ${am.length?am.map(k=>SCEN.find(x=>x.key===k).short).join(' · '):'없음(현재 상태)'}</div></div>
  <div class="btns"><button class="btn" data-act="closeModal">취소</button><button class="btn solid" data-act="mkReport">만들기</button></div>`);
}
function pgReport(id){
  const r=allReports().find(x=>x.id===id);if(!r)return notFound('보고서');
  const s=r.snap,c=s.crit,mono="font-family:'JetBrains Mono',monospace",tot=s.tm.real+s.tm.est+s.tm.demo||1;
  const g=s.sites.filter(x=>x.status==='go').length;
  const srcRow=k=>{const m=s.src[k];return `<tr><td>${KN[k]}</td>${['field','obs','est','demo','none'].map(x=>`<td style="text-align:right;${mono}">${m[x]||'—'}</td>`).join('')}</tr>`};
  const doc=`<div class="paper"><div style="display:flex;justify-content:space-between;color:#51627A;font-size:14px"><span>${r.id}</span><span>${s.mode[0]} · ${s.mode[1]}</span></div>
   <h1 style="margin-top:22px">${esc(r.title)}</h1><div class="meta" style="margin-top:12px;flex-wrap:wrap"><span>작성일 ${r.date}</span><span>작성 ${r.by}</span><span>대상 ${esc(s.ds)} ${s.n.toLocaleString()}개 구간</span></div>
   ${s.tm.demo>0?`<div style="border:1.5px dashed #B45309;color:#7C3A00;border-radius:6px;padding:10px 14px;margin:6px 0 4px;line-height:1.6">이 보고서의 충족 판정 중 <b>${Math.round(s.tm.demo/tot*100)}%(연장 기준)</b>는 시연용 가상값 또는 계획값에 기댄 결과입니다. 실제 운행환경 검증 결과가 아닙니다.</div>`:''}
   <h2>1. 실증 후보지 <small>${s.sites.length>30?'상위 30곳 표시 · ':''}최소 연결망 규모 ${(s.minLen/1000).toFixed(1)}km · 정렬: 현재 조건 충족 연장 순(물리적 운행환경 기준)</small></h2>
   <p style="line-height:1.8;margin-bottom:12px">조건 충족 후보지 <b>${g}곳</b>, 추가 확인 필요 후보지 <b>${s.sites.length-g}곳</b>입니다. 추가 확인 필요 후보지는 ‘우선 조사’ 구간이 충족으로 확인되면 조건 충족 후보지가 될 수 있습니다. 후보지 이름은 위치를 바탕으로 자동 생성했습니다.</p>
   <table><thead><tr><th>후보지</th><th>위치(자동 명칭)</th><th>판정</th><th style="text-align:right">현재 조건 충족 연장</th><th style="text-align:right">추가 조건 충족 시 예상 연장</th><th>우선 조사</th><th>값 근거</th></tr></thead><tbody>${s.sites.slice(0,30).map(x=>`<tr style="${x.focus?'background:#F3F6FA':''}"><td><b>${x.key}</b></td><td>${esc(x.name)}</td><td><span class="st ${SCOL[x.status]}">${SST[x.status]}</span></td><td style="text-align:right;${mono}">${km2(x.conf)}km</td><td style="text-align:right;${mono}">${km2(x.max)}km</td><td>${x.need.length?x.need.join(', '):'—'}</td><td>${mk(x)}</td></tr>`).join('')||'<tr><td colspan="7" style="color:#51627A">기준을 만족하는 후보지가 없습니다</td></tr>'}</tbody></table>
   <h2>2. 구간 판정 요약 <small>${esc(s.critName)}</small></h2><div class="grid4"><div><small>충족</small><b>${s.cnt.ok}구간</b></div><div><small>제약</small><b>${s.cnt.bad}구간</b></div><div><small>미확인</small><b>${s.cnt.unk}구간</b></div><div><small>충족 구간 총연장</small><b>${kmf(s.km)}km</b></div></div>
   <p style="margin-top:12px;line-height:1.8">폭 ${c.w.toFixed(1)}m 이상, 경사 ${c.s.toFixed(1)}% 이하, 단차 ${c.d.toFixed(1)}cm 이하, 장애물 없음으로 판정했습니다. 충족 구간은 ${s.comps}개 연결망으로 나뉘며, 가장 큰 연결망의 총연장은 ${kmf(s.largest)}km입니다. 연결망 총연장은 이어진 구간 길이의 합이며, 한 번에 이어서 달릴 수 있는 거리가 아닙니다.</p>
   ${s.before?`<h2>3. 시설 개선 가정 <small>${s.mods.map(m=>SCEN.find(x=>x.key===m).name).join(' · ')} (가정 적용)</small></h2><div class="grid4"><div><small>충족 구간</small><b>${s.before.cnt.ok} → ${s.cnt.ok}</b></div><div><small>충족 구간 총연장</small><b>${kmf(s.before.km)} → ${kmf(s.km)}km</b></div><div><small>최대 연결망 총연장</small><b>${kmf(s.before.largest)} → ${kmf(s.largest)}km</b></div><div><small>연결망 수</small><b>${s.before.comps} → ${s.comps}</b></div></div><p style="margin-top:10px;color:#51627A;line-height:1.7">시설 개선을 가정한 충족 예상 결과이며, 같은 데이터·같은 운행조건으로 계산했습니다. 계획값이 들어간 충족 구간 ${s.plan}개는 실제 확인값이 아닙니다. 공사 가능 여부와 비용은 포함하지 않았습니다.</p>`:`<h2>3. 시설 개선 가정</h2><p style="color:#51627A">개선 가정 없이 현재 상태로 분석했습니다.</p>`}
   <h2>4. 제약·미확인 구간 <small>${s.nonOk}개${s.nonOk>s.rows.length?' 중 '+s.rows.length+'개 표시':''}</small></h2><table><thead><tr><th>구간</th><th>판정</th><th>사유</th><th style="text-align:right">연장</th></tr></thead><tbody>${s.rows.map(x=>`<tr><td style="${mono}"><b>${x.id}</b></td><td><span class="st ${x.st}">${ST[x.st]}</span></td><td>${esc(x.reason)}</td><td style="text-align:right;${mono}">${x.len}m</td></tr>`).join('')||'<tr><td colspan="4" style="color:#51627A">해당 구간 없음</td></tr>'}</tbody></table>
   <h2>5. 데이터 근거와 한계</h2><table><thead><tr><th>항목 (구간 수)</th><th style="text-align:right">현장 실측</th><th style="text-align:right">확보</th><th style="text-align:right">추정</th><th style="text-align:right">가상</th><th style="text-align:right">미확인</th></tr></thead><tbody>${['w','s','d','o'].map(srcRow).join('')}</tbody></table>
   <ul style="font-size:14px;margin-top:12px"><li>구간 위치: ${s.dsKind==='demo'?'가상 격자(시연용)':'OpenStreetMap 보행 선형 또는 업로드 파일 — 도로 부속 보도는 차도 중심선으로 근사'}</li><li>대상 공간: ${s.space||'보도'} (계단·실내 및 제외한 유형 ${s.excl||0}개 구간은 분석에서 뺐습니다)</li><li>구간 연결은 공간정보상 노드 기준이며, 횡단시설 등 실제 통행 가능 여부는 현장 확인이 필요합니다.</li><li>경사 추정값은 구간 양끝 고도차로 계산한 평균이며, 구간 안의 최대 경사는 실측이 필요합니다.</li><li>값이 없는 항목은 통과로 보지 않고 미확인으로 처리했습니다.</li><li>본 분석은 물리적 공간조건 기반 사전 적합성 검토이며, <b>최종 운행 여부는 안전성·법적 요건과 현장 실증으로 결정</b>합니다.</li></ul></div>`;
  return shell([['운행 적합성 분석','#/sites'],['보고서']],esc(r.title),`${r.date} 작성 시점의 결과입니다. 이후 조건이나 조사값이 바뀌어도 이 보고서는 바뀌지 않습니다.`,`<button class="btn" data-go="#/sites">분석으로 돌아가기</button><button class="btn solid" data-act="print">PDF로 저장 (인쇄)</button>`,`<div class="scroll" style="flex:1;padding:0 0 24px">${doc}</div>`);
}
/* ---- states ---- */
/* ---- settings popover ---- */
function popHTML(){return `<h4>설정<button class="btn sm ghost" data-act="closePop">닫기</button></h4>
 <div class="g"><div>화면 모드</div><div class="seg">${[['dark','다크'],['light','라이트'],['contrast','고대비']].map(([k,n])=>`<button class="${S.theme===k?'on':''}" data-act="theme" data-arg="${k}">${n}</button>`).join('')}</div></div>
 <div class="g"><div>글자 크기</div><div class="seg">${[['base','기본'],['large','크게']].map(([k,n])=>`<button class="${S.size===k?'on':''}" data-act="size" data-arg="${k}">${n}</button>`).join('')}</div></div>
 <div class="g"><div>공유</div><button class="btn" style="width:100%" data-act="reportFile">보고용 HTML 파일 만들기</button><div class="note" style="margin-top:8px">서울 전체 데이터를 넣은 HTML 한 파일을 저장합니다. 받는 사람이 열면 바로 분석 요약이 뜹니다(배경 지도만 인터넷 필요). 기본 운행조건으로 열리며, 이 브라우저에서 입력한 조사값은 들어가지 않습니다.</div></div>`}
