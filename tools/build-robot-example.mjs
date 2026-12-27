// 로봇 활용 분석 시연용 가상 예시 데이터(공원 A·B·C의 순찰 필요 지점·현재 순찰 지점·출발 지점)를 만든다.
// 길(보행망)과 지점 좌표는 강남구 OpenStreetMap 보행망 노드, 순찰 필요 여부·현재 순찰 여부·지점 유형은 전부 가상값이다.
// 기본 조건(폭 1.2m·경사 5%·단차 2cm, 운행 60분, 3km/h, 지점당 3분)에서 계산 결과가 제안서 예시와 같아지도록 지점을 고른다.
// 사용: node tools/build-robot-example.mjs [출력=src/robot_example.json]
import fs from 'node:fs';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const E=require('../src/robot_engine.js');
const out=process.argv[2]||'src/robot_example.json';
const P=JSON.parse(fs.readFileSync('data/gu-23.json','utf8'));
function hash32(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function demoFill(seed){const r=rng(hash32(seed)),u=r();const w=u<.22?+(0.8+r()*0.39).toFixed(1):+(1.2+r()*1.3).toFixed(1),s=+(r()*r()*7).toFixed(1);
  let d=null,o=null;if(r()>=.28)d=r()<.18?+(2.1+r()*1.0).toFixed(1):+(0.4+r()*1.6).toFixed(1);if(r()>=.22)o=r()<.12?'있음':'없음';return {w,s,d,o}}
const K=['sidewalk','plaza','park','trail','steps','indoor'];
const segs=P.segs.map((rw,i)=>{const [osm,a,b,k,len,w,s,,,ni,flat]=rw;const geo=[];for(let j=0;j<flat.length;j+=2)geo.push([flat[j],flat[j+1]]);
  const dv=demoFill(osm+':'+a);return {id:'x'+i,a:['n'+a],b:['n'+b],len,geo,kind:K[k],gu:'강남구',v:{w:w??dv.w,s:s??dv.s,d:dv.d,o:dv.o}}}).filter(s=>s.kind!=='trail');
const C={w:1.2,s:5,d:2.0},BUDGET=60,SPEED=50,WORK=3;
const stOf=s=>{const v=s.v;if((v.w!=null&&v.w<C.w-1e-9)||(v.s!=null&&v.s>C.s+1e-9)||(v.d!=null&&v.d>C.d+1e-9)||v.o==='있음')return 'bad';if(v.w==null||v.s==null||v.d==null||v.o==null)return 'unk';return 'ok'};
const TYPES=['야간 취약지점','공중화장실 주변','어린이놀이터','쉼터·벤치','출입구','운동시설','산책로 갈림길','주차장 연결부'];
/* 공원 A·B·C: 강남구 OSM 공원 산책로가 모인 곳(실제 공원명은 쓰지 않음). 목표 = 회색·파란색·주황색 수 */
const PARKS=[{key:'A',name:'공원 A',c:[37.476,127.1165],r:330,goal:[5,5,2]},{key:'B',name:'공원 B',c:[37.479,127.0535],r:380,goal:[5,3,7]},{key:'C',name:'공원 C',c:[37.506,127.0535],r:330,goal:[8,0,0]}];
const uf=()=>{const par={};const f=x=>{while((par[x]??=x)!==x){par[x]=par[par[x]];x=par[x]}return x};return {f,u:(a,b)=>{a=f(a);b=f(b);if(a!==b)par[a]=b}}};
function spread(pool,n,xy,r,avoid=[]){if(pool.length<n)return null;const pick=[pool[Math.floor(r()*pool.length)]];
  while(pick.length<n){let best=null,bd=-1;pool.forEach(x=>{if(pick.includes(x))return;const d=Math.min(...pick.concat(avoid).map(p=>E.hv(xy.get(p),xy.get(x))));if(d>bd){bd=d;best=x}});pick.push(best)}return pick}
const res=[];
for(const pk of PARKS){
  const as=E.areaSegs(segs,{c:pk.c,r:pk.r,gu:'강남구'}),xy=E.nodeXY(as);
  const U=uf();as.forEach(s=>U.u(s.a.join(','),s.b.join(',')));const L={};as.forEach(s=>{const k=U.f(s.a.join(','));L[k]=(L[k]||0)+s.len});
  const top=Object.entries(L).sort((a,b)=>b[1]-a[1])[0][0],inTop=n=>U.f(n)===top;
  const okG=E.adj(as,s=>stOf(s)==='ok'),O=uf();as.filter(s=>stOf(s)==='ok'&&inTop(s.a.join(','))).forEach(s=>O.u(s.a.join(','),s.b.join(',')));
  const cl={};as.filter(s=>stOf(s)==='ok'&&inTop(s.a.join(','))).forEach(s=>{const k=O.f(s.a.join(','));cl[k]=(cl[k]||0)+s.len});
  const big=Object.entries(cl).sort((a,b)=>b[1]-a[1])[0][0];
  const depot=[...okG.keys()].filter(n=>O.f(n)===big).map(n=>[n,E.hv(xy.get(n),pk.c)]).sort((a,b)=>b[1]-a[1])[0][0];
  const D0=E.dijkstra(okG,depot);
  const nodes=[...xy.keys()].filter(n=>n!==depot&&inTop(n)&&E.hv(xy.get(n),pk.c)<pk.r*0.92);
  const blueP=nodes.filter(n=>D0.dist.has(n)&&D0.dist.get(n)>40),orP=nodes.filter(n=>!D0.dist.has(n));
  const [g,b,o]=pk.goal;let done=null;
  for(let t=0;t<400&&!done;t++){const r=rng(hash32('robot:'+pk.key+':'+t));
    const blue=b?spread(blueP,b,xy,r):[];if(b&&!blue)break;const orange=o?spread(orP,o,xy,r,blue):[];if(o&&!orange)break;
    const rest=nodes.filter(n=>!blue.includes(n)&&!orange.includes(n));const gray=spread(rest,g,xy,r,blue.concat(orange));if(!gray)break;
    const all=[...gray.map(n=>[n,'g']),...blue.map(n=>[n,'b']),...orange.map(n=>[n,'o'])].sort(()=>r()-.5);
    const points=all.map(([n,k],i)=>{const p=xy.get(n);return {id:`${pk.key}-${String(i+1).padStart(2,'0')}`,node:n,lat:+p[0].toFixed(6),lng:+p[1].toFixed(6),type:TYPES[Math.floor(r()*TYPES.length)],need:true,covered:k==='g'}});
    const a=E.analyze({c:pk.c,r:pk.r,gu:'강남구',depot,points},{all:segs,stOf,speed:SPEED,budget:BUDGET,work:WORK,robots:1});
    if(a.cnt.covered===g&&a.cnt.visit===b&&a.cnt.left===o){done={points,a,t}}}
  if(!done){console.error(pk.key,'목표 결과를 만들지 못함',blueP.length,orP.length);process.exit(1)}
  const dp=xy.get(depot);console.log(pk.key,'시도',done.t,JSON.stringify(done.a.cnt),'경로',Math.round(done.a.len)+'m',done.a.time.toFixed(1)+'분');
  res.push({key:pk.key,name:pk.name,c:pk.c,r:pk.r,gu:'강남구',depot,depotXY:[+dp[0].toFixed(6),+dp[1].toFixed(6)],points:done.points});
}
fs.writeFileSync(out,JSON.stringify({v:1,note:'공원 A·B·C는 강남구 OSM 보행망 위의 가상 설명용 예시. 순찰 필요·현재 순찰 여부와 출발 지점은 가상값.',crit:C,assume:{speed:SPEED,work:WORK,budget:BUDGET},parks:res}));console.log('예시 데이터:',out);
