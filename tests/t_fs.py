import asyncio
from playwright.async_api import async_playwright
JS="""()=>{const c={};document.querySelectorAll('#stage *').forEach(e=>{const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!t||e.closest('.paper'))return;const r=e.getBoundingClientRect();if(!r.width)return;const f=getComputedStyle(e).fontSize;c[f]=(c[f]||0)+1});return c}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-angle=swiftshader','--enable-unsafe-swiftshader']);pg=await b.new_page(viewport={'width':1920,'height':1080})
        for pat in ['**/api/interpreter','**/v1/elevation**','**/*.png','**/tiles.openfreemap.org/**']:await pg.route(pat,lambda r:r.abort())
        await pg.goto('file:///home/claude/robot-env/build/index.html');await pg.wait_for_timeout(1200)
        for r in ['/analysis','/segment/B-07','/setup','/data','/report/RPT-2026-014']:
            await pg.evaluate(f"location.hash='#{r}'");await pg.wait_for_timeout(400)
            print(r,await pg.evaluate(JS))
        await pg.evaluate("location.hash='#/report/RPT-2026-014'");await pg.wait_for_timeout(300)
        print('paper',await pg.evaluate("(()=>{const c={};document.querySelectorAll('.paper *').forEach(e=>{const t=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!t)return;const f=getComputedStyle(e).fontSize;c[f]=(c[f]||0)+1});return c})()"))
        await b.close()
asyncio.run(main())
