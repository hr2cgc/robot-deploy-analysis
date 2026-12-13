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
  how:['도입 설정 3단계에서 CSV(링크 WKT)·GeoJSON 파일을 올려 지도 구간을 교체','링크를 분석 구간(교차로~교차로)으로 병합','횡단보도 링크는 별도 속성으로 구분','충족 구간끼리 교차로로 이어진 묶음을 계산'],acq:null,key:null},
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
 {id:'robot',name:'로봇 운행조건 (예시)',kind:'예시',feeds:'기준값(폭·경사·단차)',src:'실제 분석 시 도입 로봇의 제조사 제원·실증조건',org:'서비스 운영자',future:'참고: 지능형 로봇법 개정(시행 2023.11.17) 운행안전인증 시험항목 — 경사로 주행 5°, 단차 통과 30mm',upd:'사용자가 조정',
  use:'로봇 유형별(제설·순찰·청소) 기준값을 가정하고 화면에서 직접 조정합니다. 제조사 실제 사양을 입력하면 해당 로봇 기준으로 다시 판정합니다.',
  limits:['안전을 인증하는 값이 아닙니다.','법정 시험값(경사 5°≈8.7%, 단차 30mm)보다 보수적으로 기본값을 잡았습니다.'],
  how:['유형별 프리셋 선택','슬라이더로 조정','제조사 사양이 확보되면 프리셋으로 추가'],acq:['로봇 제조·운영사에서 사양 제공','공단·자치구 실증 과제의 사양서 연계'],key:null}
];
const KINDC={};
function coverage(key){if(!key)return null;return SEGS.filter(s=>effVals(s)[key]==null).length}
function srcCount(k){const m={field:0,obs:0,est:0,demo:0,none:0};SEGS.forEach(s=>{const x=effVals(s).src[k];m[x==='plan'?'demo':(x||'none')]++});return m}
function nowUse(d){
  if(!d.key){if(d.id==='network'){const kc={};DS.segs.forEach(s=>{const k=s.kind||'sidewalk';kc[k]=(kc[k]||0)+1});const kl=Object.entries(kc).map(([k,n])=>`${KIND[k]} ${n}`).join(' · ');return (DS.kind==='demo'?'가상 격자 (시연용)':DS.src==='seoul'?`업로드 파일 링크`:`OpenStreetMap 보행 선형 (도로 부속 보도는 차도 중심선 근사)`)+`<br><span class="sub">${kl} · 분석 대상: ${Object.entries(S.spaceTypes).filter(([k,v])=>v).map(([k])=>KIND[k]).join('·')}</span>`}
    if(false)return DS.kind==='demo'?'가상 격자 (시연용)':DS.src==='seoul'?`업로드 파일 링크 ${SEGS.length.toLocaleString()}개`:`OpenStreetMap 보행 선형 ${SEGS.length.toLocaleString()}개 (도로 부속 보도는 차도 중심선 근사)`;
    if(d.id==='cross')return DS.kind==='demo'?'가상 격자 교차점':DS.src==='seoul'?'업로드 링크의 끝점 좌표가 같은 곳':'OSM 노드 ID가 같은 곳 (횡단시설 통행 가능 여부는 미확인)';
    if(d.id==='robot')return '예시 운행조건 (제설·순찰·청소)';return '—'}
  const m=srcCount(d.key),n=SEGS.length,parts=[];[['field','현장 실측'],['obs','확보'],['est','추정'],['demo','가상'],['none','미확인']].forEach(([k,l])=>{if(m[k])parts.push(`${pv(k==='none'?null:k)} <span class="mono">${m[k]}</span>`)});return parts.join(' ')}
function pgData(){
  const rows=DATA.map(d=>`<tr class="click" data-go="#/data/${d.id}"><td><b>${d.name}</b><div class="sub" style="margin-top:2px">${d.feeds}</div></td><td style="line-height:2">${nowUse(d)}</td><td style="max-width:420px">${d.src}<div class="sub" style="margin-top:2px">${d.future}</div></td></tr>`).join('');
  const ml=modeLabel();
  return shell([['실증 후보지','#/sites'],['데이터·기준']],'데이터와 판정 기준','현재 분석에 실제로 쓰고 있는 값과, 서비스를 실제로 구축할 때 확보를 검토할 자료를 나눠 보여줍니다. 값마다 확보·추정·가상·미확인을 표시합니다.',
   `<button class="btn solid" data-act="reportFile">보고용 파일 만들기</button><button class="btn" data-act="exportDS">지역 데이터 내보내기</button><label class="btn" for="dsIn" style="cursor:pointer">지역 데이터 불러오기</label><input type="file" id="dsIn" accept=".json" style="display:none"><button class="btn" data-go="#/bench">유사 서비스</button>`,
   `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px">
   <div class="blk" style="padding:18px 26px;display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:26px;align-items:start">
    <div><div class="sub">현재 분석</div><div style="margin-top:6px;font-size:17px;font-weight:700">${esc(DS.name)} · ${ml[0]}</div><div class="note" style="margin-top:4px">${ml[1]}</div></div>
    <div><div class="sub">값 표시</div><div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px">${pv('field')}${pv('obs')}${pv('est')}${pv('plan')}${pv('demo')}${pv(null)}</div><div class="note" style="margin-top:6px">계획값은 개선 시나리오에서만 쓰입니다.</div></div>
    <div class="note" style="font-size:14px;line-height:1.6"><b>분석 범위</b> 물리적 공간조건(폭·경사·단차·장애물)에 따른 사전 적합성 분석입니다. 최종 운행 여부는 안전성·법적 요건과 현장 실증으로 결정합니다.</div></div>
   <div class="blk scroll" style="flex:1;padding:6px 8px 14px"><table class="t"><thead><tr><th style="width:240px">데이터 항목</th><th>현재 분석에서 쓰는 값 (구간 수)</th><th>실제 구축 시 활용 후보 · 확보 검토 대상</th></tr></thead><tbody>${rows}</tbody></table></div></div>
   <div style="width:640px;display:flex;flex-direction:column;gap:16px;min-height:0"><div class="blk" style="padding:20px 24px"><div class="h2">판정 규칙</div>
    <div style="margin-top:14px;display:grid;gap:10px;font-size:14px">
     <div style="display:grid;grid-template-columns:90px 1fr;gap:14px;align-items:center"><span>${tag('ok')}</span><span>폭·경사·단차·장애물 <b>모두 값이 있고 기준 통과</b></span></div>
     <div style="display:grid;grid-template-columns:90px 1fr;gap:14px;align-items:center"><span>${tag('bad')}</span><span>한 항목이라도 <b>기준을 넘음</b> (다른 항목이 비어 있어도)</span></div>
     <div style="display:grid;grid-template-columns:90px 1fr;gap:14px;align-items:center"><span>${tag('unk')}</span><span>넘는 항목은 없지만 <b>값이 비어 있음</b> — 통과로 보지 않음</span></div></div>
    <div class="hr"></div><div class="note">판정(충족·제약·미확인)과 값의 근거(현장 실측·확보·추정·가상)는 따로 표시합니다. 같은 ‘충족’이라도 가상값에 기댄 판정은 실제 운행환경 확인 전 결과입니다.</div></div>
   <div class="blk" style="padding:20px 24px"><div class="h2">로봇 유형별 예시 운행조건</div><table class="t" style="margin-top:6px"><thead><tr><th>유형</th><th>폭 ≥</th><th>경사 ≤</th><th>단차 ≤</th></tr></thead><tbody>${Object.values(PRESETS).map(p=>`<tr><td><b>${p.name}</b></td><td class="mono">${p.w.toFixed(1)}m</td><td class="mono">${p.s.toFixed(1)}%</td><td class="mono">${p.d.toFixed(1)}cm</td></tr>`).join('')}</tbody></table><div class="note" style="margin-top:8px">유형 차이를 보여주기 위한 예시값입니다. 실제 분석에는 도입 대상 로봇의 제조사 제원과 실증조건을 넣습니다.</div></div>
   <div class="blk" style="padding:20px 24px;flex:1"><div class="h2">참고: 법정 시험값과의 관계</div><p class="note" style="margin-top:10px;font-size:14px;line-height:1.7">운행안전인증을 받는 실외이동로봇의 시험항목에는 경사로 주행 <b>5°(약 8.7%)</b>와 단차 구조물 통과 <b>30mm</b>가 있습니다. 예시 운행조건(경사 5%, 단차 2.0cm)은 이보다 보수적으로, 눈·결빙 등 현장 여유를 둔 값입니다. 안전 인증을 대체하지 않습니다.</p></div></div>`);
}
function pgDataItem(id){
  const d=DATA.find(x=>x.id===id);if(!d)return notFound('데이터 항목');
  const cv=coverage(d.key),idx=DATA.indexOf(d);
  const miss=d.key?SEGS.filter(s=>effVals(s)[d.key]==null):[];
  return shell([['실증 후보지','#/sites'],['데이터·기준','#/data'],[d.name]],d.name,d.use,`<button class="btn" ${idx>0?`data-go="#/data/${DATA[idx-1].id}"`:'disabled'}>이전 항목</button><button class="btn" ${idx<DATA.length-1?`data-go="#/data/${DATA[idx+1].id}"`:'disabled'}>다음 항목</button>`,
  `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px"><div class="blk" style="padding:22px 28px"><div style="display:grid;grid-template-columns:1fr 1fr;gap:30px"><div><div class="sub">현재 분석에서 쓰는 값</div><div style="margin-top:8px;font-size:15px;line-height:2">${nowUse(d)}</div></div><div><div class="sub">실제 구축 시 활용 후보 (확보 검토 대상)</div><div style="margin-top:6px;font-size:16px;font-weight:600">${d.src}</div><div class="sub" style="margin-top:2px">${d.org} · ${d.upd}</div></div></div><div class="hr"></div><div class="sub">${d.future}</div></div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;flex:1;min-height:0"><div class="blk" style="padding:22px 28px"><div class="h2">실제 구축 시 처리 방식</div><ol style="margin:14px 0 0 20px;line-height:2;font-size:15px">${d.how.map(h=>`<li>${h}</li>`).join('')}</ol><div class="hr"></div><div class="h2">한계와 주의</div><ul style="margin:12px 0 0 20px;line-height:1.8;font-size:14px;color:var(--muted)">${d.limits.map(h=>`<li>${h}</li>`).join('')}</ul></div>
  <div class="blk scroll" style="padding:22px 28px">${d.acq?`<div class="h2">확보 경로</div><div style="margin-top:12px;display:grid;gap:8px">${d.acq.map((a,i)=>`<div class="fact" style="display:flex;gap:14px;align-items:center"><b class="mono" style="color:var(--muted)">${i+1}</b><span style="font-size:15px">${a}</span></div>`).join('')}</div><p class="note" style="margin-top:10px">경로별 비용·기간은 확인되지 않았으며 도입 단계에서 협의가 필요합니다.</p><div class="hr"></div>`:''}
   <div class="h2">현재 지역 ${SEGS.length}구간의 값 현황</div>${d.key?`<p class="note" style="margin-top:8px;font-size:14px">이 항목이 비어 있는 구간 <b class="mono">${cv}</b>개. 비어 있으면 해당 구간은 판정이 보류(미확인)될 수 있습니다.</p>${miss.length?`<div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px">${miss.map(s=>`<button class="chip" data-go="#/segment/${s.id}"><b>${s.id}</b></button>`).join('')}</div>`:'<div class="ph" style="margin-top:12px;padding:18px">비어 있는 구간 없음</div>'}`:'<p class="note" style="margin-top:8px;font-size:14px">구간별 값이 아니라 구간 구성·연결 계산에 쓰이는 항목입니다.</p>'}
   <p class="note" style="margin-top:14px">위 ‘현재 분석에서 쓰는 값’에 가상이 있으면 그 판정은 시연용입니다. 실제 값은 활용 후보 자료나 현장조사로 확보해야 합니다.</p></div></div></div>`);
}
/* ---- benchmark ---- */
const BM=[
 ['Robotability Score','Cornell Tech (뉴욕)','보도 24개 특징 중 19개를 쓰고 전문가 가중치로 하나의 점수를 만든 로봇 통행 적합도 지도. 뉴욕시 공개 데이터 사용. 학술 발표 CHI 2025.','단일 점수','점수 대신 충족·제약·미확인 3상태, 비어 있는 값을 숨기지 않음'],
 ['AccessMap','Univ. of Washington','사용자가 최대 경사·연석(커브) 허용치를 정해 경로를 찾는 보행 지도. 경사는 DEM으로 추정.','사용자 조건 입력','로봇 유형별 조건 입력과 구간 단위 판정 근거 제공(같은 방식을 차용)'],
 ['Project Sidewalk','Univ. of Washington','스트리트뷰 영상을 사람들이 라벨링해 연석 경사로·장애물·보도 단절을 조사. 공개 API 제공, 시카고 등이 예산 배정 참고에 활용.','크라우드소싱 조사','단차·장애물 데이터를 확보하는 방법으로 차용'],
 ['ArcGIS Sidewalk Management','Esri 외 지자체 사례','보도 현황 점검·유지보수 대시보드(폭·표면 상태·우선순위). 매너티 카운티, 보스턴 등 사례.','유지보수·ADA 점검','로봇 운행 조건이 아니라 점검·보수 우선순위 관점이라 별개 문제'],
 ['배달로봇 자체 지도','배달의민족 딜리 등','로봇 운영사가 자체 지도·운행 데이터를 구축해 운영하는 방식. 공개 서비스가 아님.','운영사 내부 지도','운영사 외 공공 발주처(공단·자치구)가 쓸 수 있는 사전 검토 도구로 포지셔닝'],
 ['테스트베드 서울','서울시','서울 전역을 실증 공간으로 제공하고 실증확인서를 발급하는 제도. 예산 지원형은 과제당 최대 2억.','실증 공간·제도','실증 후보지를 사전에 좁히는 도구로 연계(대체가 아님)']];
function pgBench(){
  return shell([['실증 후보지','#/sites'],['벤치마크·근거']],'유사 서비스와 우리의 위치','같은 문제를 푸는 국내외 서비스를 조사하고, 우리가 가져온 것과 다르게 한 것을 정리했습니다. 동일한 공개 서비스는 확인하지 못했지만, 없다고 단정하지는 않습니다.',`<button class="btn" data-go="#/data">데이터·기준</button>`,
   `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:16px"><div class="blk scroll" style="flex:1;padding:6px 8px 14px"><table class="t"><thead><tr><th style="width:230px">서비스</th><th>무엇을 하는가</th><th style="width:150px">방식</th><th style="width:420px">우리가 가져오거나 다르게 한 점</th></tr></thead><tbody>${BM.map(b=>`<tr><td><b>${b[0]}</b><div class="sub">${b[1]}</div></td><td style="line-height:1.55">${b[2]}</td><td>${b[3]}</td><td style="line-height:1.55">${b[4]}</td></tr>`).join('')}</tbody></table></div>
   <div class="blk" style="padding:20px 28px;display:grid;grid-template-columns:repeat(3,1fr);gap:30px"><div><div class="h2">국내 수요 신호</div><p class="note" style="margin-top:8px;font-size:14px;line-height:1.7">서울시설공단–한양대 AI 제설로봇 협약(2026.12), 서울시설공단 AI OPEN LAB 상시 접수, 테스트베드 서울 2.0 실증 과제. 구매 의사는 확인되지 않았으며 파일럿으로 검증할 가설입니다.</p></div><div><div class="h2">제안 대상</div><p class="note" style="margin-top:8px;font-size:14px;line-height:1.7">서울시설공단, 자치구 시설관리부서, 로봇 제조·운영기업. 이들이 실증 후보지를 고르고 개선 구간을 정하는 사전 검토 단계에 쓰입니다.</p></div><div><div class="h2">하지 않는 것</div><p class="note" style="margin-top:8px;font-size:14px;line-height:1.7">운행 안전 인증, 점수·순위 산출, 시장 규모 추정, 공사 비용 산정. 판정은 입력된 운행조건과 데이터 범위 안에서만 유효합니다.</p></div></div></div>`);
}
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
const SEEDR=[{id:'RPT-2026-014',title:'제설 로봇 실증 후보지 검토',date:'2026.12.12',preset:'snow',mods:[],by:'담당자(가상)'},{id:'RPT-2026-013',title:'순찰 로봇 실증 후보지 검토',date:'2026.12.10',preset:'patrol',mods:[],by:'담당자(가상)'},{id:'RPT-2026-012',title:'제설 로봇 · 보도 폭 확장 가정 시 후보지 변화',date:'2026.12.08',preset:'snow',mods:['width'],by:'담당자(가상)'}];
function seedSnaps(){SEEDR.forEach(r=>{const p=PRESETS[r.preset];r.snap=mkSnap({crit:{w:p.w,s:p.s,d:p.d},critName:p.name+' 로봇 예시 운행조건',mods:r.mods,minLen:3000,date:r.date})})}
const allReports=()=>S.reports.concat(SEEDR);
const mk=(s)=>s.mix?(s.mix.demo>0?`가상 포함 ${Math.round(s.mix.demo/Math.max(1,s.mix.real+s.mix.est+s.mix.demo)*100)}%`:'확보·추정 값'):'';
function pgReports(){
  const rows=allReports().map(r=>{const s=r.snap,g=s.sites.filter(x=>x.status==='go').length;return `<tr class="click" data-go="#/report/${r.id}"><td class="mono"><b>${r.id}</b></td><td><b>${esc(r.title)}</b><div class="sub">${esc(s.ds)} · ${s.mode[0]}</div></td><td class="mono" style="color:var(--muted)">${r.date}</td><td>${esc(s.critName)}</td><td>${s.mods.length?s.mods.map(m=>SCEN.find(x=>x.key===m).short).join(' · '):'<span style="color:var(--muted)">없음</span>'}</td><td class="mono">우선 검토 후보 ${g}곳 · 조건부 ${s.sites.length-g}곳</td></tr>`}).join('');
  return shell([['실증 후보지','#/sites'],['리포트']],'리포트','작성한 시점의 분석 지역·운행조건·시나리오·결과를 그대로 보존합니다. 이후 현장조사 값이 바뀌어도 이미 만든 리포트는 달라지지 않습니다.',`<button class="btn solid" data-act="newReport">새 리포트 만들기</button>`,
   `<div class="blk scroll" style="flex:1;padding:6px 8px 14px"><table class="t"><thead><tr><th>번호</th><th>제목</th><th>작성일</th><th>운행조건</th><th>적용 시나리오</th><th>후보지</th></tr></thead><tbody>${rows}</tbody></table></div>`);
}
function reportTitle(){const o=(S.setup&&S.setup.org)||'sisul',rn=S.preset==='custom'?'사용자 기준':PRESETS[S.preset].name+' 로봇',si=typeof siteByRid==='function'&&S.site?siteByRid(S.site):null;
  const t={sisul:'실증 후보지 검토 보고서',gu:'관내 로봇 운행 적합지역 검토',maker:'실증 지역 제안 자료'}[o];return `${rn} ${t}${si?' (후보지 '+si.key+' 중심)':''}`}
function newReportModal(){const am=mapMods();
  modal(`<h3>새 리포트 만들기</h3><p class="sub">현재 화면에 실제 적용된 운행조건${am.length?'과 시나리오':''}으로 만들고, 그 시점의 결과를 보존합니다.</p><div class="f"><label>제목</label><input class="field" id="rTitle" value="${esc(reportTitle())}"></div>
  <div class="f"><label>함께 기록되는 내용</label><div class="fact" style="line-height:1.8;font-size:14px">${esc(scopeName())} · ${modeLabel()[0]}<br>${S.preset==='custom'?'사용자 조정':PRESETS[S.preset].name+' 예시 운행조건'} · 폭 ≥ ${S.w.toFixed(1)}m · 경사 ≤ ${S.s.toFixed(1)}% · 단차 ≤ ${S.d.toFixed(1)}cm<br>최소 연결망 규모 ${(S.minLen/1000).toFixed(1)}km · 시나리오 ${am.length?am.map(k=>SCEN.find(x=>x.key===k).short).join(' · '):'적용 안 함'}</div></div>
  <div class="btns"><button class="btn" data-act="closeModal">취소</button><button class="btn solid" data-act="mkReport">만들기</button></div>`);
}
function pgReport(id){
  const r=allReports().find(x=>x.id===id);if(!r)return notFound('리포트 '+id);
  const s=r.snap,c=s.crit,mono="font-family:'JetBrains Mono',monospace",tot=s.tm.real+s.tm.est+s.tm.demo||1;
  const g=s.sites.filter(x=>x.status==='go').length;
  const srcRow=k=>{const m=s.src[k];return `<tr><td>${KN[k]}</td>${['field','obs','est','demo','none'].map(x=>`<td style="text-align:right;${mono}">${m[x]||'—'}</td>`).join('')}</tr>`};
  const doc=`<div class="paper"><div style="display:flex;justify-content:space-between;color:#51627A;font-size:14px"><span>${r.id}</span><span>${s.mode[0]} · ${s.mode[1]}</span></div>
   <h1 style="margin-top:22px">${esc(r.title)}</h1><div class="meta" style="margin-top:12px;flex-wrap:wrap"><span>작성일 ${r.date}</span><span>작성 ${r.by}</span><span>대상 ${esc(s.ds)} ${s.n.toLocaleString()}개 구간</span></div>
   ${s.tm.demo>0?`<div style="border:1.5px dashed #B45309;color:#7C3A00;border-radius:6px;padding:10px 14px;margin:6px 0 4px;line-height:1.6">이 보고서의 충족 판정 중 <b>${Math.round(s.tm.demo/tot*100)}%(연장 기준)</b>는 시연용 가상값 또는 계획값에 기댄 결과입니다. 실제 운행환경 검증 결과가 아닙니다.</div>`:''}
   <h2>1. 실증 후보지 <small>최소 연결망 규모 ${(s.minLen/1000).toFixed(1)}km · 정렬: 현재 조건 충족 연장 순(물리적 운행환경 기준)</small></h2>
   <p style="line-height:1.8;margin-bottom:12px">우선 검토 후보 <b>${g}곳</b>, 추가 확인 후보 <b>${s.sites.length-g}곳</b>입니다. 추가 확인 후보는 ‘우선 조사’ 구간이 충족으로 확인되면 우선 검토 후보으로 바뀔 수 있습니다. 후보지 이름은 위치를 바탕으로 자동 생성했습니다.</p>
   <table><thead><tr><th>후보지</th><th>위치(자동 명칭)</th><th>판정</th><th style="text-align:right">현재 조건 충족 연장</th><th style="text-align:right">추가 조건 충족 시 예상 연장</th><th>우선 조사</th><th>값 근거</th></tr></thead><tbody>${s.sites.map(x=>`<tr style="${x.focus?'background:#F3F6FA':''}"><td><b>${x.key}</b></td><td>${esc(x.name)}</td><td><span class="st ${SCOL[x.status]}">${SST[x.status]}</span></td><td style="text-align:right;${mono}">${km2(x.conf)}km</td><td style="text-align:right;${mono}">${km2(x.max)}km</td><td>${x.need.length?x.need.join(', '):'—'}</td><td>${mk(x)}</td></tr>`).join('')||'<tr><td colspan="7" style="color:#51627A">기준을 만족하는 후보지가 없습니다</td></tr>'}</tbody></table>
   <h2>2. 구간 판정 요약 <small>${esc(s.critName)}</small></h2><div class="grid4"><div><small>충족</small><b>${s.cnt.ok}구간</b></div><div><small>제약</small><b>${s.cnt.bad}구간</b></div><div><small>미확인</small><b>${s.cnt.unk}구간</b></div><div><small>충족 구간 총연장</small><b>${kmf(s.km)}km</b></div></div>
   <p style="margin-top:12px;line-height:1.8">폭 ${c.w.toFixed(1)}m 이상, 경사 ${c.s.toFixed(1)}% 이하, 단차 ${c.d.toFixed(1)}cm 이하, 장애물 없음으로 판정했습니다. 충족 구간은 ${s.comps}개 연결망으로 나뉘며, 가장 큰 연결망의 총연장은 ${kmf(s.largest)}km입니다. 연결망 총연장은 이어진 구간 길이의 합이며, 한 번에 이어서 달릴 수 있는 거리가 아닙니다.</p>
   ${s.before?`<h2>3. 개선 시나리오 <small>${s.mods.map(m=>SCEN.find(x=>x.key===m).name).join(' · ')} (가정 적용)</small></h2><div class="grid4"><div><small>충족 구간</small><b>${s.before.cnt.ok} → ${s.cnt.ok}</b></div><div><small>충족 구간 총연장</small><b>${kmf(s.before.km)} → ${kmf(s.km)}km</b></div><div><small>최대 연결망 총연장</small><b>${kmf(s.before.largest)} → ${kmf(s.largest)}km</b></div><div><small>연결망 수</small><b>${s.before.comps} → ${s.comps}</b></div></div><p style="margin-top:10px;color:#51627A;line-height:1.7">시설 개선을 가정한 충족 예상 결과이며, 같은 데이터·같은 운행조건으로 계산했습니다. 계획값이 들어간 충족 구간 ${s.plan}개는 실제 확인값이 아닙니다. 공사 가능 여부와 비용은 포함하지 않았습니다.</p>`:`<h2>3. 개선 시나리오</h2><p style="color:#51627A">적용한 시나리오가 없습니다.</p>`}
   <h2>4. 제약·미확인 구간 <small>${s.nonOk}개${s.nonOk>s.rows.length?' 중 '+s.rows.length+'개 표시':''}</small></h2><table><thead><tr><th>구간</th><th>판정</th><th>사유</th><th style="text-align:right">연장</th></tr></thead><tbody>${s.rows.map(x=>`<tr><td style="${mono}"><b>${x.id}</b></td><td><span class="st ${x.st}">${ST[x.st]}</span></td><td>${esc(x.reason)}</td><td style="text-align:right;${mono}">${x.len}m</td></tr>`).join('')||'<tr><td colspan="4" style="color:#51627A">해당 구간 없음</td></tr>'}</tbody></table>
   <h2>5. 데이터 근거와 한계</h2><table><thead><tr><th>항목 (구간 수)</th><th style="text-align:right">현장 실측</th><th style="text-align:right">확보</th><th style="text-align:right">추정</th><th style="text-align:right">가상</th><th style="text-align:right">미확인</th></tr></thead><tbody>${['w','s','d','o'].map(srcRow).join('')}</tbody></table>
   <ul style="font-size:14px;margin-top:12px"><li>구간 위치: ${s.dsKind==='demo'?'가상 격자(시연용)':'OpenStreetMap 보행 선형 또는 업로드 파일 — 도로 부속 보도는 차도 중심선으로 근사'}</li><li>대상 공간: ${s.space||'보도'} (계단·실내 및 제외한 유형 ${s.excl||0}개 구간은 분석에서 뺐습니다)</li><li>구간 연결은 공간정보상 노드 기준이며, 횡단시설 등 실제 통행 가능 여부는 현장 확인이 필요합니다.</li><li>경사 추정값은 구간 양끝 고도차로 계산한 평균이며, 구간 안의 최대 경사는 실측이 필요합니다.</li><li>값이 없는 항목은 통과로 보지 않고 미확인으로 처리했습니다.</li><li>본 분석은 물리적 공간조건 기반 사전 적합성 검토이며, <b>최종 운행 여부는 안전성·법적 요건과 현장 실증으로 결정</b>합니다.</li></ul></div>`;
  return shell([['실증 후보지','#/sites'],['리포트','#/reports'],[r.id]],r.id,`${esc(r.title)} · ${r.date} 작성 시점 결과`,`<button class="btn" data-go="#/reports">목록</button><button class="btn solid" data-act="print">PDF로 저장 (인쇄)</button>`,`<div class="scroll" style="flex:1;padding:0 0 24px">${doc}</div>`);
}
/* ---- states ---- */
function pgStates(){
  const box=(t,s,body)=>`<div class="blk" style="flex:1;padding:22px 24px;display:flex;flex-direction:column;gap:12px"><div><b style="font-size:16px">${t}</b><div class="sub" style="margin-top:4px">${s}</div></div><div style="flex:1;display:flex;flex-direction:column;justify-content:center">${body}</div></div>`;
  const cc=compute(crit(),[]);const d9=Object.values(cc.res).find(r=>r.unks.length>=4)||Object.values(cc.res).find(r=>r.st==='unk')||Object.values(cc.res)[0];
  return shell([['실증 후보지','#/sites'],['공통 상태']],'공통 상태 화면','목록·지도·상세 어디서나 같은 문구와 모양으로 보이는 빈 상태, 로딩, 오류, 전 항목 미확인입니다.',`<button class="btn" data-go="#/analysis">분석으로</button>`,
   `<div style="flex:1;display:flex;gap:16px;min-height:0">${box('필터 결과 없음','조건에 맞는 구간이 0개일 때',`<div class="ph" style="padding:34px 20px;flex-direction:column;gap:6px"><b style="color:var(--text);font-size:16px">조건에 맞는 구간이 없습니다</b><span>경사 기준을 높이거나 필터를 해제해 보세요.</span><button class="btn sm" style="margin-top:10px" data-go="#/analysis">필터 해제</button></div>`)}
   ${box('판정 중','기준을 바꾼 직후 재계산하는 동안',`<div style="display:grid;gap:10px">${[90,70,80,60,75].map(w=>`<div class="skel" style="height:22px;width:${w}%"></div>`).join('')}</div><div class="sub" style="margin-top:14px">${SEGS.length}개 구간 판정 중… 자리는 유지하고 숫자만 바뀝니다.</div>`)}
   ${box('불러오기 오류','데이터를 가져오지 못했을 때',`<div class="ph" style="padding:30px 20px;flex-direction:column;gap:6px;border-color:var(--bad)"><b style="color:var(--bad);font-size:16px">구간 데이터를 불러오지 못했습니다</b><span>마지막으로 불러온 2026.12.12 기준 값을 계속 보여줍니다.</span><button class="btn sm" style="margin-top:10px" data-act="toast" data-arg="다시 불러왔습니다 (데모)">다시 시도</button></div>`)}
   ${box('전 항목 미확인 · '+d9.id,'네 항목 값이 모두 비어 있을 때',`<div>${tag('unk',1)}<div style="margin:12px 0;font-size:15px;line-height:1.6">${esc(reason(d9))}. 공개 데이터에 해당 구간이 없어 판정할 수 없습니다.</div><button class="btn sm solid" data-go="#/segment/${d9.id}?tab=survey">현장조사 입력</button></div>`)}</div>`);
}
/* ---- settings popover ---- */
function popHTML(){return `<h4>화면 설정<button class="btn sm ghost" data-act="closePop">닫기</button></h4>
 <div class="g"><div>화면 모드</div><div class="seg">${[['dark','다크'],['light','라이트'],['contrast','고대비']].map(([k,n])=>`<button class="${S.theme===k?'on':''}" data-act="theme" data-arg="${k}">${n}</button>`).join('')}</div></div>
 <div class="g"><div>글자 크기</div><div class="seg">${[['base','기본'],['large','크게']].map(([k,n])=>`<button class="${S.size===k?'on':''}" data-act="size" data-arg="${k}">${n}</button>`).join('')}</div></div>
 <div class="g"><div>VWorld 지도 키 (선택)</div><div style="display:flex;gap:8px"><input class="field" id="vkey" value="${esc(S.vkey)}" placeholder="국토교통부 VWorld 인증키"><button class="btn" data-act="vkey">적용</button></div></div>
 <div class="note" style="margin-top:14px">설정은 이 브라우저에 저장됩니다. 판정 상태는 색뿐 아니라 선 모양과 글자로도 구분됩니다.</div>
 <div class="g"><div>보고 준비</div><button class="btn solid" style="width:100%" data-act="openBrief">보고 화면 열기</button><button class="btn" style="width:100%;margin-top:8px" data-act="reportFile">보고용 파일 만들기</button><div class="note" style="margin-top:8px">지금까지 불러온 실제 지역 데이터를 HTML 안에 넣어 저장합니다. 그 파일은 열자마자 조작 없는 보고 화면으로 뜹니다(배경 지도만 인터넷 필요). 보고 화면에서 Esc를 누르면 작업 화면으로 돌아옵니다.</div></div>
 <div class="hr"></div><a class="sub" style="cursor:pointer;text-decoration:underline" data-go="#/states">공통 상태 화면 보기</a>`}
