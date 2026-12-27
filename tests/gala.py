"""Вечер «Золотого мяча» и загрузка своих кубков одним файлом: письмо, сцена, история наград, перезапуск."""
import io, json, sys, tempfile, zipfile
from lib import *

SIM = "async d=>{const e=eval(d);while(G.d<e&&!G.u.sacked&&G.gal==null){const f=userFx();if(f)simAuto(f);endDay();G.cer=null}return[fdy(G.d),G.gal]}"


def cups():
    """Файл как moi-kubki.zip владельца, но с кубками из игры: настоящий лежит только у него."""
    f = os.path.join(tempfile.mkdtemp(), 'moi-kubki.zip'); tr = os.path.join(ROOT, 'game', 'img', 'tr')
    with zipfile.ZipFile(f, 'w') as z:
        z.writestr('kubki.json', json.dumps({k: {'n': 5, 'full': 1, 'f': 20, 'c': 12, 'w': 286, 'h': 560, 'W': 286, 'H': 560} for k in ('UCL', 'GOLD')}))
        for k in ('UCL', 'GOLD'):
            for s in ('', '_m', '_s'): z.write(os.path.join(tr, f'GOLD{s}.webp'), k + s + '.webp')
    return f


async def main():
    srv, url = serve(); err = []; d = os.path.join(OUT, 'gala'); os.makedirs(d, exist_ok=True)
    async with async_playwright() as p:
        b = await browser(p); pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url)
        shot = lambda n: pg.screenshot(path=os.path.join(d, n + '.jpg'), type='jpeg', quality=88)
        need = lambda ok, t: ok or err.append('не работает: ' + t)
        await pg.evaluate("go('trph')"); await pg.wait_for_timeout(500)
        async with pg.expect_file_chooser() as fc: await pg.click('[data-a="kbPick"]')
        await (await fc.value).set_files(cups()); await pg.wait_for_selector('.kbl', timeout=60000); await shot('kubki'); await pg.evaluate('closeM()')
        need(await pg.evaluate("!!(MTR.UCL&&MTR.GOLD)"), 'загрузка кубков')
        await pg.evaluate(SIM, 'D(G.y+1,6,17)'); need(await pg.evaluate("G.inbox.some(m=>m.a&&m.a.t==='gala')"), 'письмо с номинантами')
        r = await pg.evaluate(SIM, 'D(G.y+1,7,3)'); need(r[1] is not None, f'вечер не наступил {r}')
        await pg.evaluate("()=>{home();stopWhy()}"); await pg.wait_for_timeout(9000)
        for _ in range(20):  # без видеокарты сцена грузится дольше
            if await pg.evaluate("!!GAL.S"): break
            await pg.wait_for_timeout(1000)
        need(await pg.evaluate("cur().s==='gala'&&!!GAL.S"), 'сцена'); await shot('scena')
        await pg.evaluate('ACT.gaS()'); await pg.wait_for_timeout(5000); await shot('itog')
        await pg.evaluate('ACT.gaN()'); await pg.wait_for_timeout(800); need(await pg.evaluate("cur().s!=='gala'&&G.gal===null"), 'выход из сцены')
        await pg.evaluate("()=>{home();go('gaw')}"); await pg.wait_for_timeout(1500); need(await pg.evaluate("document.querySelector('.ga-wb img').naturalWidth>50"), 'портрет победителя'); await shot('istoriya')
        await b.close()
    srv.shutdown(); return report('вечер и кубки', err)
run(main)
