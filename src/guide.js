/* ============ 이용 안내 ============ */
function guideModal(){
  modal(`<h3>이용 안내</h3>
  <div class="gd">
   <section><h4>서비스 안내</h4><p>로봇의 운행조건에 따라 적합한 공간과 개선이 필요한 구간을<br>도입 전에 미리 검토하는 분석 서비스입니다.</p></section>
   <section><h4>활용 데이터</h4><dl class="gdl">
    <dt>보행 공간정보</dt><dd>OpenStreetMap</dd>
    <dt>경사 정보</dt><dd>Open-Meteo 고도 데이터 기반 추정</dd>
    <dt>보도 폭·단차·장애물</dt><dd>일부 확보값 및 시연용 샘플 데이터</dd>
    <dt>배경 지도</dt><dd>OpenFreeMap, Esri</dd>
    <dt>데이터 기준일</dt><dd>${DS.at||today}</dd></dl></section>
   <section><h4>분석 결과 구분</h4><dl class="gdl">
    <dt>${tag('ok')}</dt><dd>설정한 운행조건을 모두 충족하는 구간</dd>
    <dt>${tag('bad')}</dt><dd>하나 이상의 운행조건을 충족하지 못하는 구간</dd>
    <dt>${tag('unk')}</dt><dd>정보가 부족해 판정하기 어려운 구간</dd></dl>
    <p style="margin-top:10px">후보지는 조건을 충족하는 구간이 일정 규모 이상 이어진 공간을 기준으로 도출합니다.<br>연결망 길이는 이어진 구간의 총연장을 뜻합니다.</p></section>
   <section><h4>이용 시 유의사항</h4><p>본 데모는 실제 공간정보와 샘플 데이터를 활용한 예시 분석 결과입니다.<br>실제 운행 가능 여부는 추가 데이터 확보, 현장조사 및 안전성 검토를 거쳐 판단해야 합니다.</p></section>
  </div>
  <div class="btns"><button class="btn solid" data-act="closeModal">닫기</button></div>`)}
const HELP={ok:'설정한 운행조건을 모두 충족하는 구간',bad:'하나 이상의 운행조건을 충족하지 못하는 구간',unk:'정보가 부족해 판정하기 어려운 구간',
  net:'충족 구간이 이어진 연결망 중 가장 큰 것의 총연장',km:'충족 구간 길이의 합',
  go:'조건을 충족하는 구간이 최소 연결망 규모 이상 이어진 곳',cond:'미확인 구간이 충족으로 확인되면 최소 연결망 규모를 넘는 곳'};
