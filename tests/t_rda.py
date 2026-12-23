# 로봇 도입·배치 분석 기능 검수 (로컬 서버: python3 -m http.server 8098 in 빌드 폴더)
import json,sys
from playwright.sync_api import sync_playwright
URL=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8099/index.html'
R=[];ok=lambda n,c,info='':R.append(('PASS' if c else 'FAIL',n,info))
with sync_playwright() as p:
  b=p.chromium.launch();pg=b.new_page(viewport={'width':1920,'height':1080});pg.set_default_timeout(180000)
  errs=[];pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
  pg.route('**/cdn.jsdelivr.net/**',lambda r:r.fulfill(status=200,content_type='text/css',body=''))
  pg.route('**/tiles.openfreemap.org/**',lambda r:r.abort());pg.route('**/server.arcgisonline.com/**',lambda r:r.abort())
  pg.goto(URL);pg.wait_for_function("typeof DS!=='undefined'&&DS.key==='seoul:all'");pg.wait_for_timeout(2500)
  E=lambda js:pg.evaluate(js)
  ok('첫 화면 = 도입 대상지 분석',E("location.hash")=='#/deploy',E("location.hash"))
  ok('상위 메뉴 3개',E("[...document.querySelectorAll('#navs a')].map(a=>a.textContent).join('|')")=='도입 대상지 분석|운행환경 분석|도입 효과 비교')
  cnt=lambda k,m='robot':E(f"rdRun('{k}','{m}').cnt")
  a=cnt('A');ok('A 기본 계산',a['need']==12 and a['covered']==4 and a['gap']==8,json.dumps(a))
  cards=E("[...document.querySelectorAll('#rdList .scard')].map(c=>c.querySelector('.sc-n').innerText.replace(/\\s+/g,' '))")
  ok('후보지 카드 수치 = 계산값',len(cards)==3 and all(f"순찰 필요 {cnt(k)['need']}" in c and f"기존 대응 {cnt(k)['covered']}" in c and f"+{cnt(k)['visit']}" in c and f"남는 공백 {cnt(k)['left']}" in c for c,k in zip(cards,'ABC')),json.dumps(cards,ensure_ascii=False))
  big=E("[...document.querySelectorAll('#rdSum .rs-big b')].map(b=>+b.textContent)")
  ok('요약은 후보지 수(대안별)만 표시·추가 방문 합산 없음',sum(big)==3 and str(sum(cnt(k)['visit'] for k in 'ABC')) not in E("document.querySelector('#rdSum').innerText"),str(big))
  ok('첫 화면 자치구·로봇 유형 표시',('강남구' in E("document.querySelector('#left').innerText")) and E("document.querySelector('.rd-types .chip.on').textContent")=='순찰' and E("document.querySelectorAll('.rd-types .rd-off').length")==3)
  # 중복 합산 방지: 기존 대응 지점은 visit 분류가 될 수 없음
  dup=E("(()=>{let bad=0;['A','B','C'].forEach(k=>{const a=rdRun(k,'robot');a.cand.points.forEach(p=>{if(p.covered&&a.order.includes(p.id))bad++})});return bad})()")
  ok('기존 대응 지점 중복 합산 없음',dup==0,str(dup))
  ok('공백=필요-기존, 남는 공백=공백-추가',all((lambda c:c['gap']==c['need']-c['covered'] and c['left']==c['gap']-c['visit'])(cnt(k)) for k in 'ABC'))
  # 미확인 구간은 경로에 쓰지 않음
  ur=E("(()=>{let n=0;['A','B'].forEach(k=>{const a=rdRun(k,'robot');a.routeSegs.forEach(s=>{if(judge(s,crit(),[]).st!=='ok')n++})});return n})()")
  ok('경로에 미확인·제약 구간 없음(보완 가정 없을 때)',ur==0,str(ur))
  # 경로 시간 ≤ 예산, 출발=도착
  t=E("(()=>{const a=rdRun('A','robot');const segs=a.routeSegs;let cur=a.cand.depot;for(const s of segs){const x=s.a.join(','),y=s.b.join(',');if(cur===x)cur=y;else if(cur===y)cur=x;else return 'broken'}return {time:a.time,budget:R.budget,closed:cur===a.cand.depot,len:a.len,sum:segs.reduce((q,s)=>q+s.len,0)}})()")
  ok('경로 연속·출발 지점 복귀·시간 예산 이내',isinstance(t,dict) and t['closed'] and t['time']<=t['budget']+1e-6 and abs(t['len']-t['sum'])<1e-6,json.dumps(t))
  # 업무 데이터 변경 → 재계산
  E("ACT.redit('A-05:covered')");pg.wait_for_timeout(400);a2=cnt('A')
  ok('업무 데이터 변경 시 재계산',a2['covered']==a['covered']+1 and a2['gap']==a['gap']-1,json.dumps(a2))
  E("ACT.redit('A-05:covered')");E("closeModal()");pg.wait_for_timeout(300);ok('업무 데이터 되돌리기',cnt('A')==a)
  E("ACT.redit('A-12:need')");E("closeModal()");a3=cnt('A');ok('순찰 불필요 처리 시 필요 지점 감소',a3['need']==a['need']-1,json.dumps(a3));E("ACT.reditReset()");E("closeModal()")
  # 운행시간·조건 변경 → 재계산
  E("rdSet('budget',10)");pg.wait_for_timeout(400);a4=cnt('A');ok('운행시간 10분 → 시간 초과 발생',a4['time']>0 and a4['visit']<a['visit'],json.dumps(a4))
  E("rdSet('budget',60)");pg.wait_for_timeout(300)
  E("setCrit('w',1.6)");pg.wait_for_timeout(600);a5=cnt('A');ok('운행조건 강화 → 결과 변화',a5!=a,json.dumps(a5))
  E("ACT.rresetCrit()");pg.wait_for_timeout(500);ok('운행조건 기본값 복원',cnt('A')==a)
  # 미확인 지점 판정: unk 분류 지점은 ok 그래프로 닿지 않고 ok+unk로 닿음
  uk=E("(()=>{const a=rdRun('A','robot'),c=crit(),segs=a.segs;const okG=RDA_ENGINE.adj(segs,s=>judge(s,c,[]).st==='ok'),anyG=RDA_ENGINE.adj(segs,s=>judge(s,c,[]).st!=='bad');const d0=RDA_ENGINE.dijkstra(okG,a.cand.depot),d1=RDA_ENGINE.dijkstra(anyG,a.cand.depot);return a.cand.points.filter(p=>a.cls[p.id]==='unk').every(p=>!d0.dist.has(p.node)&&d1.dist.has(p.node))})()")
  ok('미확인 경유 지점 판정 정확',uk)
  # 보완 가정 적용·초기화
  E("location.hash='#/env'");pg.wait_for_timeout(2500);E("ACT.rfixTop()");pg.wait_for_timeout(500);f=cnt('A','fix');ok('보완 가정 적용 → 추가 방문 증가',f['visit']>a['visit'],json.dumps(f))
  ok('화면 2에 보완 가정 표시',E("!!document.querySelector('.rd-fixon')"))
  E("ACT.rfixClear()");pg.wait_for_timeout(400);ok('보완 가정 초기화',E("(R.fix.A||[]).length")==0 and not E("!!document.querySelector('.rd-fixon')"))
  # 출발 지점 변경
  nd=E("(()=>{const a=rdRun('A','robot');const n=[...a.xy.keys()].find(x=>x!==a.cand.depot);R.depot.A=n;render();return n})()");pg.wait_for_timeout(1500)
  ok('출발 지점 변경 반영',E("rdRun('A','robot').cand.depot")==nd);E("ACT.rdepotReset()");pg.wait_for_timeout(800)
  # 지도 클릭으로 출발 지점 지정
  E("ACT.rpick()");pg.wait_for_timeout(300);xy=E("(()=>{const a=rdRun('A','robot');const used=new Set(a.cand.points.map(p=>p.node).concat([a.cand.depot]));const n=[...a.xy.entries()].find(([k,v])=>{if(used.has(k))return false;const q=LM.project([v[1],v[0]]);return q.x>460&&q.x<1440&&q.y>180&&q.y<940&&a.cand.points.every(p=>{const z=LM.project([p.lng,p.lat]);return Math.hypot(z.x-q.x,z.y-q.y)>30})});const p=LM.project([n[1][1],n[1][0]]);const r=document.getElementById('lmap').getBoundingClientRect();return {x:p.x+r.left,y:p.y+r.top,n:n[0]}})()")
  pg.mouse.click(xy['x'],xy['y']);pg.wait_for_timeout(1500);ok('지도 클릭으로 출발 지점 지정',E("R.depot.A")==xy['n'] and not E("R.pick"),str(E("R.depot.A"))+' 기대 '+xy['n']);E("ACT.rdepotReset()");pg.wait_for_timeout(500)
  # 후보지 선택 동기화
  E("location.hash='#/deploy'");pg.wait_for_timeout(2500);E("ACT.rcand('B')");pg.wait_for_timeout(2000)
  ok('후보지 선택 시 결과·지도 동기화',E("R.cand")=='B' and E("document.querySelector('.scard.sel .sc-t b').textContent")=='공원 B' and E("document.querySelector('.stag.mk.sel b').textContent")=='B' and E("document.querySelector('#mapbar .rd-cs button.on').textContent")=='공원 B')
  E("ACT.rcand('A')");pg.wait_for_timeout(1500)
  # 검토서
  E("ACT.rfixTop()");E("ACT.rreport()");pg.wait_for_timeout(300);E("ACT.rmkReport()");pg.wait_for_timeout(2000)
  txt=E("document.querySelector('.paper').innerText")
  ok('검토서 제목·고지',('로봇 도입 검토서' in txt) and ('승인 문서나 안전성 검토서가 아닙니다' in txt))
  rows=E("(()=>{const t=[...document.querySelectorAll('.paper table')][1];return [...t.querySelectorAll('tbody tr')].map(r=>[...r.cells].map(c=>c.innerText))})()")
  match=all(r[1]==str(cnt(k)['need']) and r[2]==str(cnt(k)['covered']) and r[4]==str(cnt(k)['visit']) for r,k in zip(rows,'ABC'))
  ok('검토서 = 화면 계산 결과',match,json.dumps(rows,ensure_ascii=False))
  ok('검토서 보완 가정 반영',(f"{a['visit']} → {f['visit']}" in txt),f"{a['visit']} → {f['visit']}")
  E("ACT.rfixClear()")
  # 화면 3
  E("location.hash='#/effect'");pg.wait_for_timeout(2500);ok('도입 효과 비교 3대안',E("document.querySelectorAll('.rd-alt').length")==3)
  # 기존 기능 회귀
  for h in ['#/sites','#/analysis','#/brief','#/scenarios','#/survey']:
    E(f"location.hash='{h}'");pg.wait_for_timeout(3500);ok('기존 화면 '+h,E("document.querySelector('#page').innerText.length")>200 and not errs,'; '.join(errs[-2:]))
  sid=E("SEGS.find(s=>s.gu==='강남구').id");E(f"location.hash='#/segment/{sid}'");pg.wait_for_timeout(2000);ok('구간 상세',sid in E("document.querySelector('#page').innerText"))
  E(f"surveyModal('{sid}')");pg.wait_for_timeout(300);ok('현장조사 입력 창',E("!!document.querySelector('#sW')"));E("closeModal()")
  rid=E("refreshSL().sites[0].rid");E(f"location.hash='#/site/{rid}'");pg.wait_for_timeout(2500);ok('후보지 상세',E("document.querySelector('#page').innerText.length")>200)
  # 지도 레이어로 그린 지점(지도 이동과 동기)
  E("location.hash='#/env'");pg.wait_for_timeout(3000)
  ok('업무 지점이 지도 레이어로 표시',E("!!LM.getLayer('rd-pt')&&LM.getSource('rd-pts')._data.features.length>0&&!document.querySelector('.maplibregl-marker .rdp')"))
  # 지점 클릭 → 선택
  xy=E("(()=>{const a=rdCur(R.cand),p=a.cand.points.find(x=>a.cls[x.id]==='visit');const q=LM.project([p.lng,p.lat]);const r=document.getElementById('lmap').getBoundingClientRect();return {x:q.x+r.left,y:q.y+r.top,id:p.id}})()")
  pg.mouse.click(xy['x'],xy['y']);pg.wait_for_timeout(800);ok('지도에서 지점 클릭 → 목록 선택',E("R.ptSel")==xy['id'],str(E("R.ptSel")))
  # 레이어 토글
  E("ACT.rlay('route')");pg.wait_for_timeout(400);ok('범례 레이어 끄기(경로)',len(E("LM.getSource('rd-route')._data.features"))==0);E("ACT.rlay('route')");pg.wait_for_timeout(400);ok('범례 레이어 켜기(경로)',len(E("LM.getSource('rd-route')._data.features"))>0)
  ok('후보지 화면 분석선 가늘게',E("JSON.stringify(LM.getPaintProperty('seg-ok','line-width'))")==E("JSON.stringify(RD_PAINT['seg-ok'][1])"))
  E("location.hash='#/sites'");pg.wait_for_timeout(2500);ok('원본 화면 복귀 시 분석선 원래 굵기',E("JSON.stringify(LM.getPaintProperty('seg-ok','line-width'))")!=E("JSON.stringify(RD_PAINT['seg-ok'][1])"))
  ok('브라우저 오류 없음',not errs,'; '.join(errs[:3]))
  b.close()
for r in R:print(r[0],r[1],('· '+r[2])[:160] if r[2] else '')
print('합계',sum(1 for r in R if r[0]=='PASS'),'/',len(R))
