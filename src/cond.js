/* ============ 운행 적합성 분석: 공통 분석 조건 패널 + 결과 탭(후보지/구간) ============ */
const DEFC={w:1.0,s:6,d:2.0,minLen:800};/* 순찰 시연 기본 운행조건(가정) */
const condText=(c=crit())=>`폭 ${c.w.toFixed(1)}m 이상 · 경사 ${c.s.toFixed(1)}% 이하 · 단차 ${c.d.toFixed(1)}cm 이하 · 장애물 없음`;
const fmtN=n=>Number(n||0).toLocaleString();
/* 반올림 합이 정확히 100이 되도록(최대 잔여 방식) */
function pct3(a){const t=a.reduce((x,y)=>x+y,0);if(!t)return a.map(()=>0);const raw=a.map(v=>v/t*100),fl=raw.map(Math.floor);let r=100-fl.reduce((x,y)=>x+y,0);
  raw.map((v,i)=>[v-fl[i],i]).sort((x,y)=>y[0]-x[0]).slice(0,r).forEach(([,i])=>fl[i]++);return fl}
const CRIT_UI={w:['최소 통행 폭','m',0.5,3,0.1,1],s:['최대 허용 경사','%',0,15,0.5,1],d:['최대 허용 단차','cm',0,10,0.5,1],minLen:['최소 연결망 규모','km',0.1,10,0.1,1]};
const critVal=k=>k==='minLen'?S.minLen/1000:S[k];
function numRow(k){const [lab,u,a,b,st]=CRIT_UI[k];
  return `<div class="nrow"><label for="ci-${k}">${lab}</label><div class="stp"><button data-act="nudge" data-arg="${k}:-1" aria-label="${lab} 낮추기">−</button><input id="ci-${k}" type="number" data-crit="${k}" min="${a}" max="${b}" step="${st}" value="${critVal(k).toFixed(1)}"><span class="u">${u}</span><button data-act="nudge" data-arg="${k}:1" aria-label="${lab} 높이기">+</button></div></div>`}
function areaOptions(){const sc=S.scope;
  if(DS.key==='seoul:all')return `<option value="scope:all" ${!sc?'selected':''}>서울특별시 전체</option>${sc&&sc.bbox?`<option value="" selected>${esc(sc.n||'지도 범위')} (직접 지정)</option>`:''}${GU.map(([n])=>`<option value="gu:${n}" ${sc&&sc.gu===n?'selected':''}>${n}</option>`).join('')}`;
  const ak=S.areaKey,real=DS.kind==='real';
  return `${!real?'<option value="" selected>분석 지역 선택</option>':''}${ak.startsWith('view:')?'<option value="" selected>지도 범위 (직접 지정)</option>':''}${GU.map(([n])=>`<option value="gu:${n}" ${real&&ak==='gu:'+n?'selected':''}>${n}</option>`).join('')}`}
function condPanel(){
  return `<aside class="panel" id="left">
   <div class="cp-h">분석 조건</div>
   <div class="cp-g"><div class="cp-l">분석 지역</div>
     <select class="field" data-sel="area" id="cpArea" aria-label="분석 지역">${areaOptions()}</select>
     <button class="btn sm cp-wide" data-act="viewArea" title="지금 지도에 보이는 사각형 범위만 분석합니다">지금 보이는 지도 범위만 분석</button>
     <div class="cp-n" id="cpScope"></div></div>
   <div class="cp-g"><div class="cp-l"><span>운행조건</span><button class="lnk" data-act="resetCrit">기본값 복원</button></div>
     ${numRow('w')}${numRow('s')}${numRow('d')}
     <div class="cp-n">장애물은 ‘없음’일 때만 통과합니다. 기본값(폭 1.0m·경사 6%·단차 2cm)은 순찰 시연용 가정이며 제조사 제원이나 법정 기준이 아닙니다.</div></div>
   <div class="cp-g"><div class="cp-l">대상 공간</div><div id="cpSpace" class="cp-checks"></div><div class="cp-n">계단·육교·실내·지하는 항상 제외합니다.</div></div>
   <div class="cp-g" style="border-bottom:0">${numRow('minLen')}<div class="cp-n">충족 구간이 이 길이 이상 이어진 곳을 후보지로 봅니다.</div></div>
  </aside>`}
function updCond(){if(!$('#cpSpace'))return;
  ['w','s','d','minLen'].forEach(k=>{const e=$('#ci-'+k);if(e&&document.activeElement!==e)e.value=critVal(k).toFixed(1);
    const isDef=k==='minLen'?S.minLen===DEFC.minLen:S[k]===DEFC[k];e&&e.classList.toggle('chg',!isDef)});
  const sel=$('#cpArea');if(sel)sel.innerHTML=areaOptions();
  const tot=SEGS.reduce((a,s)=>a+s.len,0);
  $('#cpScope').innerHTML=DS.kind==='real'?`분석 대상 <b>${fmtN(SEGS.length)}</b>구간 · ${fmtN(+(tot/1000).toFixed(1))}km${EXCL.length?` <span>(제외 ${fmtN(EXCL.length)})</span>`:''}`:'시연용 가상 격자';
  const kc={};DS.segs.forEach(s=>{if(!inScope(s))return;const k=s.kind||'sidewalk';kc[k]=(kc[k]||0)+1});
  $('#cpSpace').innerHTML=['sidewalk','plaza','park','trail'].filter(k=>kc[k]||k==='sidewalk').map(k=>{const on=S.spaceTypes[k]!==false;return `<button class="ck ${on?'on':''}" data-act="spaceType" data-arg="${k}" role="checkbox" aria-checked="${on}"><span class="cb ${on?'on':''}"></span>${KIND[k]}<b>${fmtN(kc[k]||0)}</b></button>`}).join('');}
let _rc=null;
function recalc(){if(typeof rdPage==='function'&&rdPage()){rdRefresh();return}clearTimeout(_rc);_rc=setTimeout(()=>{const p=route().p[0];if(p==='sites')updSites();else if(p==='analysis')updAnalysis()},260)}
function setCrit(k,v){const [,,a,b]=CRIT_UI[k];if(isNaN(v))return;v=Math.min(b,Math.max(a,Math.round(v*10)/10));if(k==='minLen')S.minLen=Math.round(v*1000);else S[k]=v;updCond();recalc()}
function resTabs(on){return `<div class="rd-aux"><span>서울 전체 보행망 · 보조 분석</span><a data-go="#/env">후보지 운행환경으로</a></div><div class="vt" role="tablist"><a class="${on==='sites'?'on':''}" data-go="#/sites" role="tab">연결망 후보지</a><a class="${on==='analysis'?'on':''}" data-go="#/analysis" role="tab">구간</a></div>`}
const rFoot=()=>`<div class="rfoot2"><button class="btn" data-go="#/survey">현장 확인 목록</button><button class="btn solid" data-act="newReport">보고서 만들기</button></div>`;
/* 후보지 이름 식별: 같은 이름이 겹치면 구청 기준 방향·거리로 구분(실제 좌표에서 계산) */
function siteWhere(si){const s0=BYID[si.ids[0]];const g=GU.find(x=>x[0]===s0.gu);if(!g)return '';
  const ms=si.ids.map(i=>midOf(BYID[i])),y=ms.reduce((a,p)=>a+p[0],0)/ms.length,x=ms.reduce((a,p)=>a+p[1],0)/ms.length;
  const dy=(y-g[1])*111,dx=(x-g[2])*88.2,d=Math.hypot(dx,dy);if(d<0.3)return '구청 인근';
  const ang=Math.atan2(dy,dx)*180/Math.PI,dir=['동','북동','북','북서','서','남서','남','남동'][Math.round(((ang+360)%360)/45)%8];return `구청 ${dir}쪽 ${d.toFixed(1)}km`}
