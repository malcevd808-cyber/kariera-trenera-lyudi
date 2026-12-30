"""Открывает все экраны на планшете и телефоне, ищет ошибки и мусор в тексте (undefined, NaN). Снимки в tests/out/screens."""
import os, re
from lib import *

SCREENS = ['squad', 'tac', 'train', 'acad', 'med', 'search', 'short', 'listed', 'offers', 'tlog', 'inbox', 'goals',
           'fin', 'jobsm', 'mgrs', 'awards', 'tow', 'cal', 'stats', 'skip', 'set', 'music', 'look', 'photos', 'trph', 'nophoto', 'data', 'forma', 'formae', 'spon']


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for name, vp in (('tablet', TABLET), ('phone', PHONE)):
            err = []; pg = await b.new_page(viewport=vp); watch(pg, err); d = os.path.join(OUT, 'screens', name); os.makedirs(d, exist_ok=True)

            async def shot(n):
                await pg.wait_for_timeout(450)
                t = await pg.evaluate("()=>document.querySelector('#app').innerText")
                bad = re.search(r'undefined|NaN|\[object|null', t)
                if bad: err.append(f'{n}: в тексте «{t[max(0, bad.start() - 30):bad.end() + 10]!r}»')
                await pg.screenshot(path=os.path.join(d, n + '.jpg'), type='jpeg', quality=80)
            await career(pg, url, 'Manchester United'); await shot('hub')
            await pg.evaluate("()=>{prS().nw=0;while(G.d<D(G.y,9,20)){const u=userFx();if(u)simAuto(u);endDay()}G.cer=null;home()}"); await shot('hub_september')
            for t in ('team', 'tr', 'sea', 'off'): await pg.evaluate(f"()=>home('{t}')"); await shot('tab_' + t)
            for s in SCREENS: await pg.evaluate(f"()=>{{home();go('{s}')}}"); await shot(s)
            await pg.evaluate("()=>{home();go('tables',{id:'ENG1'})}"); await shot('tables')
            await pg.evaluate("()=>{home();go('cups',{id:'CUP_ENG'})}"); await shot('cups')
            await pg.evaluate("()=>{home();go('pl',{id:uc().sq[0]})}"); await shot('player')
            await pg.evaluate("()=>{home();while(!userFx())endDay();go('pre')}"); await shot('pre')
            await pg.evaluate("()=>{SET.sf=0;ACT.play();INT.end()}"); await pg.wait_for_timeout(2500); await shot('match')
            await pg.evaluate("()=>{MV.m.autoU=true;return MV.skip()}"); await pg.wait_for_timeout(1200); await shot('post')
            ok &= report('экраны ' + name, err); await pg.close()
        await b.close()
    srv.shutdown(); return ok
run(main)
