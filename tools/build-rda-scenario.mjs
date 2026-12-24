// 시연용 가상 업무 데이터(순찰 필요 지점·기존 대응 지점·출발 지점)를 강남구 OSM 보행망 노드 위에 만든다.
// 위치(보행망·노드 좌표)는 실제 공개데이터, 업무 정보(필요 여부·기존 대응 여부·지점 유형)는 전부 가상값이다.
// 사용: node tools/build-rda-scenario.mjs [출력=src/rda_scen.json] [--check]
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const E=require('../src/rda_engine.js');
const out=process.argv[2]&&!process.argv[2].startsWith('--')?process.argv[2]:'src/rda_scen.json';
const P=JSON.parse(fs.readFileSync('data/gu-23.json','utf8'));
function hash32(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function demoFill(seed){const r=rng(hash32(seed)),u=r();const w=u<.22?+(0.8+r()*0.39).toFixed(1):+(1.2+r()*1.3).toFixed(1),s=+(r()*r()*7).toFixed(1);
  let d=null,o=null;if(r()>=.28)d=r()<.18?+(2.1+r()*1.0).toFixed(1):+(0.4+r()*1.6).toFixed(1);if(r()>=.22)o=r()<.12?'있음':'없음';return {w,s,d,o}}
const K=['sidewalk','plaza','park','trail','steps','indoor'];
const segs0=P.segs.map((rw,i)=>{const [osm,a,b,k,len,w,s,,,ni,flat]=rw;const geo=[];for(let j=0;j<flat.length;j+=2)geo.push([flat[j],flat[j+1]]);
  const dv=demoFill(osm+':'+a);return {id:'x'+i,a:['n'+a],b:['n'+b],len,geo,kind:K[k],gu:'강남구',v:{w:w??dv.w,s:s??dv.s,d:dv.d,o:dv.o},name:ni>=0?P.names[ni]:''}});
const segs=segs0.filter(s=>s.kind!=='trail');/* 앱 기본 대상 공간(보도·보행자도로·광장·공원)과 동일 */
const C={w:1.0,s:6,d:2.0};/* 순찰 시연 기본 운행조건(가정) */
const stOf=s=>{const v=s.v;if((v.w!=null&&v.w<C.w-1e-9)||(v.s!=null&&v.s>C.s+1e-9)||(v.d!=null&&v.d>C.d+1e-9)||v.o==='있음')return 'bad';if(v.w==null||v.s==null||v.d==null||v.o==null)return 'unk';return 'ok'};
const TYPES=['야간 취약지점','공중화장실 주변','어린이놀이터','흡연 민원 지점','시설물 점검 지점','출입구','운동시설','쉼터·벤치'];
/* 후보지 설정: 위치·반경·지점 수·기존 대응 수는 시연 설계값 */
const CANDS=[/* 강남구청 공원 목록(https://www.gangnam.go.kr/board/gnpark/list.do?mid=ID02_011103)과 OSM leisure=park 이름·위치가 일치하는 공원. 중심=OSM 경계 중심 */
  {key:'P1',name:'대청공원',dong:'일원동',osm:'way/417981300',c:[37.49256,127.08269],r:210,n:6,cov:2,skip:0,seed:'D2'},
  {key:'P2',name:'대진공원',dong:'개포동',osm:'way/475128086',c:[37.49558,127.0787],r:230,n:9,cov:3,skip:0,seed:'D3'},
  {key:'P3',name:'도산공원',dong:'신사동',osm:'way/192743564',c:[37.52428,127.03525],r:200,n:8,cov:3,skip:0,seed:'D1'}
];
const GU=[37.5172,127.0473];/* 강남구청 */
function where(c){const dy=(c[0]-GU[0])*111,dx=(c[1]-GU[1])*88.2,d=Math.hypot(dx,dy),ang=Math.atan2(dy,dx)*180/Math.PI;
  return `구청 ${['동','북동','북','북서','서','남서','남','남동'][Math.round(((ang+360)%360)/45)%8]}쪽 ${d.toFixed(1)}km`}
const res=[];
for(const cf of CANDS){
  const as=E.areaSegs(segs,{c:cf.c,r:cf.r,gu:'강남구'}),xy=E.nodeXY(as);
  /* 출발·복귀 지점: 충족 구간 연결망 중 가장 큰 것에 속하면서 후보지역 가장자리(공원 출입부 가정)에 가까운 노드 */
  /* 후보지역 전체 보행망(판정 무관)에서 가장 큰 연결 덩어리만 사용 */
  const fullD=(()=>{const par={},f=x=>{while((par[x]??=x)!==x){par[x]=par[par[x]];x=par[x]}return x};as.forEach(s=>{const A=f(s.a.join(',')),B=f(s.b.join(','));if(A!==B)par[A]=B});
    const L={};as.forEach(s=>{const r=f(s.a.join(','));L[r]=(L[r]||0)+s.len});const top=Object.entries(L).sort((a,b)=>b[1]-a[1])[0][0];return n=>f(n)===top})();
  const okG=E.adj(as,s=>stOf(s)==='ok');const par={},f=x=>{while((par[x]??=x)!==x){par[x]=par[par[x]];x=par[x]}return x};
  as.filter(s=>stOf(s)==='ok'&&fullD(s.a.join(','))).forEach(s=>{const A=f(s.a.join(',')),B=f(s.b.join(','));if(A!==B)par[A]=B});
  const cl={};as.filter(s=>stOf(s)==='ok'&&fullD(s.a.join(','))).forEach(s=>{const r=f(s.a.join(','));cl[r]=(cl[r]||0)+s.len});
  const bigE=Object.entries(cl).sort((a,b)=>b[1]-a[1])[0];if(!bigE){console.error(cf.key,'충족 구간 없음');continue}const big=bigE[0];
  const inBig=[...okG.keys()].filter(n=>f(n)===big);
  const depot=inBig.map(n=>[n,E.hv(xy.get(n),cf.c)]).sort((a,b)=>b[1]-a[1])[0][0];
  /* 업무 지점: 후보지역 노드 중 고르게 퍼지도록(가장 먼 점 우선) 선택 */
  const r=rng(hash32('rda:'+cf.seed));const cands=[...xy.keys()].filter(n=>n!==depot&&fullD(n)&&E.hv(xy.get(n),cf.c)<cf.r*0.9);
  const total=cf.n+cf.skip;if(cands.length<total){console.error(cf.key,'노드 부족');continue}const pick=[cands[Math.floor(r()*cands.length)]];
  while(pick.length<total&&pick.length<cands.length){let best=null,bd=-1;cands.forEach(n=>{if(pick.includes(n))return;const d=Math.min(...pick.map(p=>E.hv(xy.get(p),xy.get(n))),E.hv(xy.get(depot),xy.get(n))*1.0);if(d>bd){bd=d;best=n}});pick.push(best)}
  /* 기존 대응: 출발 지점(출입부)에서 보행망 거리로 가까운 지점부터(기존 순찰이 주 동선을 돈다는 가정) */
  const Dall=E.dijkstra(E.adj(as,()=>true),depot);
  const order=pick.slice().sort((a,b)=>(Dall.dist.get(a)??1e9)-(Dall.dist.get(b)??1e9));
  const skipSet=new Set(cf.skip?order.slice(-cf.skip):[]);
  const needed=order.filter(n=>!skipSet.has(n)),covSet=new Set(needed.slice(0,cf.cov));
  const points=pick.map((n,i)=>{const p=xy.get(n);return {id:`${cf.key}-${String(i+1).padStart(2,'0')}`,node:n,lat:p[0],lng:p[1],type:TYPES[Math.floor(r()*TYPES.length)],need:!skipSet.has(n),covered:covSet.has(n)}});
  const dp=xy.get(depot);
  res.push({key:cf.key,name:cf.name,dong:cf.dong,osm:cf.osm,where:'강남구 '+cf.dong,c:cf.c,r:cf.r,gu:'강남구',depot,depotXY:dp,points});
}
const json={v:1,made:'2026-12-24',note:'위치(보행망·노드 좌표)는 OpenStreetMap 공개데이터, 업무 정보(지점 유형·필요 여부·기존 대응 여부·출발 지점 지정)는 시연용 가상값',crit:C,cands:res};
if(process.argv.includes('--check')){
  for(const cd of res){for(const fx of [false,true]){const o={all:segs,stOf,speed:50,budget:60,work:3,robots:1,fix:new Set()};
    let a=E.analyze(cd,o);if(fx){o.fix=new Set(a.blocks.slice(0,3).map(b=>b.id));a=E.analyze(cd,o)}
    console.log(cd.key,cd.where,fx?'fix3':'base ',JSON.stringify(a.cnt),'route',Math.round(a.len)+'m',a.time.toFixed(1)+'min','blocks',a.blocks.length,a.blocks.slice(0,4).map(b=>b.st+':'+b.pts.length).join(' '))}}
}
fs.writeFileSync(out,JSON.stringify(json));console.log('시연 업무 데이터:',out);
