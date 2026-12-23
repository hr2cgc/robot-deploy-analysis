/* ============ 로봇 도입·배치 분석 엔진 (DOM 없음: 브라우저·Node 공용) ============
   후보지역의 보행망 그래프 위에서 출발·복귀 지점과 시간 예산을 지키는 검토용 방문 경로를 근사 탐색한다.
   - 이동 가능 구간: 판정 '입력조건 충족'(ok) 구간만. 보완 가정(fix)이 걸린 구간은 계획값으로 충족 처리.
   - 미확인(unk) 구간은 기본적으로 이동 범위에 넣지 않는다(경유해야만 닿는 지점은 '미확인 경유'로 따로 분류).
   - 기존 대응 지점은 방문하더라도 추가 방문 수에 넣지 않는다.
   - 경로는 가장 가까운 지점부터 고르는 탐욕 탐색이며 최적해를 보장하지 않는다. */
const RDA_ENGINE=(()=>{
  const nk=p=>Array.isArray(p)?p.join(','):p;
  function hv(a,b){const t=Math.PI/180,x=Math.sin((b[0]-a[0])*t/2)**2+Math.cos(a[0]*t)*Math.cos(b[0]*t)*Math.sin((b[1]-a[1])*t/2)**2;return 2*6371000*Math.asin(Math.sqrt(x))}
  const midP=s=>s.geo[Math.floor(s.geo.length/2)];
  /* 후보지역에 속하는 구간: 구간 중점이 중심에서 반경 안 + 계단·실내 제외 */
  function areaSegs(all,cand){return all.filter(s=>{const k=s.kind||'sidewalk';return k!=='steps'&&k!=='indoor'&&(!cand.gu||s.gu===cand.gu)&&hv(midP(s),cand.c)<=cand.r})}
  /* 노드 좌표(구간 끝점) */
  function nodeXY(segs){const m=new Map();segs.forEach(s=>{const a=nk(s.a),b=nk(s.b);if(!m.has(a))m.set(a,s.geo[0]);if(!m.has(b))m.set(b,s.geo[s.geo.length-1])});return m}
  /* 인접 목록. allow(segId)→이동 허용 여부, cost(seg)→가중치 */
  function adj(segs,allow,cost){const g=new Map();const add=(u,v,s,w)=>{let l=g.get(u);if(!l)g.set(u,l=[]);l.push([v,s,w])};
    segs.forEach(s=>{if(!allow(s))return;const a=nk(s.a),b=nk(s.b),w=cost?cost(s):s.len;add(a,b,s,w);add(b,a,s,w)});return g}
  /* 이진 힙 다익스트라 */
  function dijkstra(g,src){const dist=new Map([[src,0]]),prev=new Map(),h=[[0,src]];
    const up=i=>{while(i>0){const p=(i-1)>>1;if(h[p][0]<=h[i][0])break;[h[p],h[i]]=[h[i],h[p]];i=p}},dn=i=>{for(;;){const l=2*i+1,r=l+1;let m=i;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===i)break;[h[m],h[i]]=[h[i],h[m]];i=m}};
    while(h.length){const [d,u]=h[0];const last=h.pop();if(h.length){h[0]=last;dn(0)}if(d>dist.get(u))continue;
      for(const [v,s,w] of g.get(u)||[]){const nd=d+w;if(nd<(dist.has(v)?dist.get(v):Infinity)){dist.set(v,nd);prev.set(v,[u,s]);h.push([nd,v]);up(h.length-1)}}}
    return {dist,prev}}
  function pathTo(D,dst){const segs=[];let u=dst;while(D.prev.has(u)){const [p,s]=D.prev.get(u);segs.push(s);u=p}return segs.reverse()}
  /* 핵심 계산.
     cand: {c,r,gu,depot,points:[{id,node,need,covered}]}
     o: {all:구간 배열, stOf:seg→'ok'|'bad'|'unk', fix:Set(보완 가정 구간 id), speed:m/분, budget:분, work:분, robots:대수(0이면 로봇 미투입)} */
  function analyze(cand,o){
    const segs=areaSegs(o.all,cand),fix=o.fix||new Set(),xy=nodeXY(segs);
    const st=s=>fix.has(s.id)?'ok':o.stOf(s);
    const okG=adj(segs,s=>st(s)==='ok'),anyG=adj(segs,s=>st(s)!=='bad'),allG=adj(segs,()=>true,s=>s.len+(st(s)==='ok'?0:st(s)==='unk'?250:400));
    const depot=cand.depot,pts=cand.points,v=Math.max(1,o.speed),T=Math.max(0,o.budget),W=Math.max(0,o.work);
    const D0=dijkstra(okG,depot),Dany=dijkstra(anyG,depot),Dall=dijkstra(allG,depot);
    const out={segs,xy,cls:{},route:[],routeSegs:[],len:0,move:0,workT:0,time:0,order:[],blocks:[],cnt:{}};
    const need=pts.filter(p=>p.need),cov=need.filter(p=>p.covered),gap=need.filter(p=>!p.covered);
    pts.forEach(p=>{out.cls[p.id]=!p.need?'skip':p.covered?'covered':null});
    /* 공백 지점 분류: 충족 구간만으로 닿음 / 미확인 구간 경유 필요 / 제약으로 단절 */
    const reach=[];gap.forEach(p=>{if(D0.dist.has(p.node))reach.push(p);else if(Dany.dist.has(p.node))out.cls[p.id]='unk';else if(Dall.dist.has(p.node))out.cls[p.id]='blocked';else out.cls[p.id]='nonet'});
    /* 로봇 투입 시: 탐욕 경로(가장 가까운 지점부터, 복귀 가능할 때만 추가) */
    if((o.robots??1)>0&&reach.length){let cur=depot,t=0;const left=new Set(reach.map(p=>p.id)),byId=new Map(reach.map(p=>[p.id,p]));
      while(left.size){const Dc=dijkstra(okG,cur);let best=null,bd=Infinity;
        left.forEach(id=>{const p=byId.get(id),d=Dc.dist.get(p.node);if(d==null)return;const back=D0.dist.get(p.node)??Infinity;
          if(t+d/v+W+back/v<=T+1e-9&&d<bd){bd=d;best=p}});
        if(!best)break;out.routeSegs.push(...pathTo(Dc,best.node));t+=bd/v+W;out.move+=bd;out.workT+=W;out.order.push(best.id);out.cls[best.id]='visit';left.delete(best.id);cur=best.node}
      if(out.order.length){const back=pathTo(dijkstra(okG,cur),depot);out.routeSegs.push(...back);const bl=back.reduce((a,s)=>a+s.len,0);out.move+=bl;t+=bl/v}
      left.forEach(id=>out.cls[id]='time');out.time=t}
    else reach.forEach(p=>out.cls[p.id]=(o.robots??1)>0?'time':'reach');
    out.len=out.move;
    /* 보완 검토 구간: 닿지 못한 공백 지점까지의 '보완 최소' 경로 위에 놓인 제약·미확인 구간 */
    const bm=new Map();gap.filter(p=>['unk','blocked'].includes(out.cls[p.id])).forEach(p=>{if(!Dall.dist.has(p.node))return;
      pathTo(Dall,p.node).forEach(s=>{const k=st(s);if(k==='ok')return;let e=bm.get(s.id);if(!e)bm.set(s.id,e={seg:s,st:k,pts:new Set()});e.pts.add(p.id)})});
    out.blocks=[...bm.values()].map(e=>({id:e.seg.id,seg:e.seg,st:e.st,pts:[...e.pts]})).sort((a,b)=>b.pts.length-a.pts.length||a.seg.len-b.seg.len);
    const c=k=>pts.filter(p=>out.cls[p.id]===k).length;
    out.cnt={need:need.length,covered:cov.length,gap:gap.length,visit:c('visit'),time:c('time'),unk:c('unk'),blocked:c('blocked'),nonet:c('nonet'),skip:c('skip')};
    out.cnt.left=out.cnt.gap-out.cnt.visit;
    return out}
  /* 검토 방향(규칙 기반, 점수 아님) */
  function direction(cnt){if(!cnt.gap)return {k:'low',t:'추가 도입 우선순위 낮음',why:'기존 대응에서 빠진 지점이 없습니다'};
    if(cnt.visit/cnt.gap>=0.5)return {k:'go',t:'우선 현장검토',why:`공백 ${cnt.gap}곳 중 ${cnt.visit}곳을 현재 조건에서 추가 방문할 수 있는 것으로 계산됩니다`};
    return {k:'fix',t:'운행환경 보완 검토',why:`공백 ${cnt.gap}곳 중 ${cnt.visit}곳만 방문 가능, ${cnt.unk+cnt.blocked+(cnt.nonet||0)}곳은 제약·미확인 구간 또는 보행망 단절 때문에 닿지 못합니다`}}
  return {analyze,direction,areaSegs,nodeXY,dijkstra,adj,pathTo,hv}
})();
if(typeof module!=='undefined')module.exports=RDA_ENGINE;
