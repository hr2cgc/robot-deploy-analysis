import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=await b.new_page(viewport={'width':1920,'height':1080})
        for pat in ['**/api/interpreter','**/v1/elevation**','**/server.arcgisonline.com/**','**/tiles.openfreemap.org/**']:await pg.route(pat,lambda r:r.abort())
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file:///home/claude/robot-env/build/index.html');await pg.wait_for_timeout(1500)
        E=lambda s:pg.evaluate(s)
        print('1 base snow',await E("JSON.stringify(compute(crit(),[]).cnt)+' km '+compute(crit(),[]).km"))
        print('  width+step',await E("(()=>{const r=compute(crit(),['width','step']);return JSON.stringify(r.cnt)+' km '+r.km+' comps '+r.comps+' largest '+r.largest})()"))
        print('  targets snow',await E("JSON.stringify(SCEN.map(s=>[s.key,s.targets.length]))"))
        await E("ACT.presetS&&0;S.w=1.4;S.s=4;S.d=2.0");print('2 clean targets',await E("JSON.stringify(SCEN.map(s=>[s.key,s.targets.length]))+' width tgt incl 1.2/1.3: '+JSON.stringify(SCEN[0].targets.filter(i=>[1.2,1.3].includes(BYID[i].w)))"))
        # no worsening: survey slope 3 on a slope target
        await E("S.w=1.2;S.s=5;S.d=2.0")
        print('3 no-worsen',await E("(()=>{S.survey['E-11']={s:3.0};const v=effVals(BYID['E-11'],['slope']);const st=effVals(BYID['A-01'],['step']);delete S.survey['E-11'];return JSON.stringify([v.s,v.src.s,BYID['A-01'].d,st.d,st.src.d])})()"))
        print('4 boundary',await E("(()=>{const s={id:'X',w:1.2,s:5.0,d:2.0,o:'없음',src:{w:'demo',s:'demo',d:'demo',o:'demo'}};const t={...s,w:1.1};return judge(s).st+' '+judge(t).st+' near '+judge(s).near})()"))
        print('5 unk/trust',await E("(()=>{const r=judge(BYID['D-09']);return r.st+' '+r.unks.join('')+' trust '+judge(BYID['A-01']).trust})()"))
        print('6 plan',await E("(()=>{const r=compute(crit(),['width','step']);return SEGS.filter(s=>r.res[s.id].st==='ok'&&r.res[s.id].plan).map(s=>s.id).join(',')})()"))
        # survey change updates targets
        print('7 survey->targets',await E("(()=>{const a=SCEN[0].targets.length;S.survey['B-12']={w:1.5};const b=SCEN[0].targets.length;delete S.survey['B-12'];return a+'->'+b})()"))
        # dataset switch preserves survey
        print('8 preserve',await E("(()=>{S.survey['A-01']={d:0.5};persistSurvey();const k=dsKey(DS);const ds2={kind:'real',key:'t',segs:[{id:'Q-1',a:['n1'],b:['n2'],len:10,geo:[[37.5,127],[37.5,127.001]],rv:{w:null,s:null,d:null,o:null},rsrc:{},dv:{w:1.5,s:1,d:1,o:'없음'}}],notes:{},scen:{}};useDataset(ds2);const m1=JSON.stringify(effVals(SEGS[0]));S.dataMode='real';useDataset(ds2);const m2=JSON.stringify(effVals(SEGS[0]).src);S.dataMode='demo';useDataset(DEMO);return S.survey['A-01']?'kept '+m1.slice(0,60)+' | real-mode src '+m2:'LOST'})()"))
        # report snapshot preserved
        await E("location.hash='#/sites'");await pg.wait_for_timeout(300)
        await E("ACT.newReport()");await E("ACT.mkReport()");await pg.wait_for_timeout(300)
        rid=await E("S.reports[0].id");a=await E("JSON.stringify(S.reports[0].snap.cnt)")
        await E("S.survey['D-09']={w:1.6,s:2,d:1,o:'없음'}");b2=await E("JSON.stringify(S.reports[0].snap.cnt)+' now '+JSON.stringify(compute(crit(),[]).cnt)")
        print('9 snapshot',rid,a,'| after survey',b2);await E("delete S.survey['D-09']")
        print('10 report mods = applied',await E("(()=>{S.scenOn=false;S.scen.width=true;ACT.newReport();ACT.mkReport();return JSON.stringify(S.reports[0].snap.mods)})()"))
        print('11 short seg keeps connection',await E("(()=>{const segs=buildFromOSM({elements:[{type:'way',id:1,nodes:[1,2],geometry:[{lat:37.5,lon:127},{lat:37.5,lon:127.003}],tags:{highway:'footway'}},{type:'way',id:2,nodes:[2,3],geometry:[{lat:37.5,lon:127.003},{lat:37.5,lon:127.00315}],tags:{highway:'footway'}},{type:'way',id:3,nodes:[3,4],geometry:[{lat:37.5,lon:127.00315},{lat:37.5,lon:127.006}],tags:{highway:'footway',width:'2'}},{type:'way',id:4,nodes:[9,10],geometry:[{lat:37.50005,lon:127},{lat:37.50005,lon:127.003}],tags:{highway:'footway'}}]},{c:[37.5,127.003]});const keep=SEGS.slice();setSegs(segs);const nc=components(segs.map(s=>s.id)).length;setSegs(keep);return segs.length+' segs, lens '+segs.map(s=>s.len).join('/')+' ; parallel way not joined: '+nc+' comps (need 2)'})()"))
        print('12 osm real values',await E("(()=>{const s=buildFromOSM({elements:[{type:'way',id:5,nodes:[1,2],geometry:[{lat:37.5,lon:127},{lat:37.5,lon:127.001}],tags:{highway:'footway',width:'1.8'}}]},{c:[37.5,127]})[0];return JSON.stringify([s.rv,s.rsrc,s.w])})()"))
        await E("location.hash='#/setup'");await pg.wait_for_timeout(300);await pg.click('[data-act=step][data-arg="3"]');await pg.set_input_files('#netIn','/tmp/attr6.csv');await pg.wait_for_timeout(1500)
        print('13 upload attrs',await E("JSON.stringify([DS.total,SEGS.length,DS.used,SEGS.map(s=>[s.id,s.w,s.src.w,s.d,s.src.d,s.len])])"))
        print('14 comps exact coords',await E("components(SEGS.map(s=>s.id)).length"))
        await E("ACT.dataMode()");print('15 real mode',await E("JSON.stringify(SEGS.map(s=>[s.w,s.src.w,s.d,s.src.d]))+' badge '+document.querySelector('#modeBadge').innerText"))
        await E("ACT.dataMode()")
        print('errs',errs[:4]);await b.close()
asyncio.run(main())
