import asyncio,sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=await b.new_page(viewport={'width':1920,'height':1080})
        for pat in ['**/api/interpreter','**/v1/elevation**','**/server.arcgisonline.com/**','**/tiles.openfreemap.org/**']:await pg.route(pat,lambda r:r.abort())
        errs=[];pg.on('pageerror',lambda e:errs.append(str(e)+' '+(e.stack or '')[:300]));pg.on('console',lambda m:errs.append('C '+m.text[:200]) if m.type=='error' and 'Failed to load' not in m.text else None)
        await pg.goto('file:///home/claude/robot-env/build/index.html');await pg.wait_for_timeout(2000)
        for r in sys.argv[1:]:
            await pg.evaluate(f"location.hash='#{r}'");await pg.wait_for_timeout(500)
            ok=await pg.evaluate("document.querySelector('#page').innerHTML.length")
            print(r,ok)
        print('\n'.join(errs[:6]));await b.close()
asyncio.run(main())
