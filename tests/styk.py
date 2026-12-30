"""Стык сцен перед матчем: афиша, тоннель, составы, загрузка, 3D-матч. Видеокарта в каждый момент занята одной сценой,
при сбое 3D во время загрузки матч не стоит на паузе, а идёт в плоском виде. Снимки в tests/out/styk."""
from lib import *

DIR = os.path.join(OUT, 'styk'); os.makedirs(DIR, exist_ok=True)
GL = """()=>{const o=HTMLCanvasElement.prototype.getContext;window.__gl=new Set();window.__mx=0;HTMLCanvasElement.prototype.getContext=function(t,...a){const c=o.call(this,t,...a);
if(c&&/webgl/.test(t)){__gl.add(c)}return c};window.__live=()=>[...__gl].filter(c=>!c.isContextLost()).length;setInterval(()=>{const n=__live();if(n>__mx)__mx=n},60)}"""


async def main():
    srv, url = serve(); err = []
    async with async_playwright() as p:
        b = await browser(p)
        for vp, name in ((TABLET, 'planshet'), (PHONE, 'telefon')):
            pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url)
            need = lambda ok, t: (print('      ', 'да ' if ok else 'НЕТ', name, t), ok or err.append(f'{name}: {t}'))
            await pg.evaluate(GL)
            r = await pg.evaluate("()=>{const f=G.fx.find(f=>isDrb(f)&&(f.h===G.u.club||f.a===G.u.club));SET.snd=0;SET.tn=2;SET.sf=2;INT.go(f);return tnOn(f)}"); need(r, 'перед матчем будет выход из тоннеля')
            # сначала пролёт над стадионом, он закрывается полностью и только потом идёт тоннель
            await pg.wait_for_function("cur().s!=='pro'||PRO.S&&!PRO.job", timeout=60000); need(await pg.evaluate("cur().s==='pro'&&!TUN.S&&!POLE3.S&&!POLE3.job"), 'пролёт над стадионом идёт один')
            await pg.wait_for_timeout(1500); await pg.screenshot(path=f'{DIR}/{name}-prolet.jpg', type='jpeg', quality=85); await pg.evaluate('ACT.prN()'); need(await pg.evaluate('!PRO.S'), 'сцена пролёта закрыта')
            await pg.wait_for_function("cur().a.i==='t'&&TUN.S", timeout=60000); need(await pg.evaluate('!POLE3.S&&!POLE3.job'), 'пока идёт тоннель, 3D-матч не грузится')
            await pg.wait_for_timeout(1500); await pg.evaluate('INT.next()'); await pg.wait_for_function('!!POLE3.job', timeout=9000); need(True, 'на составах 3D-матч начал грузиться')
            await pg.wait_for_function("cur().s==='match'&&POLE3.ready&&!LDG.e", timeout=90000); await pg.wait_for_timeout(1200)
            need(await pg.evaluate("MV.v.constructor.name==='View3'&&!MV.paused"), 'матч идёт в 3D'); await pg.screenshot(path=f'{DIR}/{name}.jpg', type='jpeg', quality=85)
            need(await pg.evaluate('__mx') <= 1, f"одновременно сцен: {await pg.evaluate('__mx')}")
            # уйти и начать следующий матч, у которого во время загрузки ломается 3D
            await pg.evaluate("()=>{home();MV.freeV();MV.m=null;POLE3.load=async()=>{await new Promise(r=>setTimeout(r,300));throw new Error('проверка')};const f=userFx()||G.fx.find(f=>f.h===G.u.club);SET.tn=0;SET.sf=0;LDG.match(f)}")
            await pg.wait_for_function("cur().s==='match'&&!LDG.e&&MV.v", timeout=30000); t0 = await pg.evaluate('MV.m.t'); await pg.wait_for_timeout(2500)
            r = await pg.evaluate("[MV.v.constructor.name,MV.paused,MV.m.t]"); need(r[0] == 'View' and not r[1] and r[2] > t0, f'сбой при загрузке: плоский матч идёт {r}'); need(await pg.evaluate('__live()') == 0, 'видеокарта свободна'); await pg.close()
        await b.close()
    srv.shutdown(); return report('стык сцен перед матчем', err)
run(main)
