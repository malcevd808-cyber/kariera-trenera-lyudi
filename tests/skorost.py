"""Проверка кнопки «Проверить скорость». Без видеокарты числа ничего не значат, поэтому смотрим ход показа,
выбор качества по разным замерам и то, что карьера не меняется. Снимки в tests/out/skorost."""
import asyncio, os
from playwright.async_api import async_playwright
from lib import serve, browser, career, report, run, OUT
DIR = os.path.join(OUT, 'skorost'); os.makedirs(DIR, exist_ok=True)

def need(err, ok, t):
    print('      ', 'да ' if ok else 'НЕТ', t)
    if not ok: err.append(t)


WAIT = "async([re,s])=>{for(let i=0;i<s*4;i++){const b=POLE3.speed.box.d;if(b&&new RegExp(re).test(b.innerText)&&(re==='Скорость'||b.querySelector('canvas')))return 1;await new Promise(r=>setTimeout(r,250))}return 0}"


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for nm, vp in (('планшет', (1280, 800)), ('телефон', (780, 360))):
            err = []
            pg = await b.new_page(viewport={'width': vp[0], 'height': vp[1]})
            pg.on('pageerror', lambda e: err.append(str(e)[:300]))
            await career(pg, url, 'Manchester United'); E = pg.evaluate
            shot = lambda n: pg.screenshot(path=os.path.join(DIR, f'{nm}-{n}.jpg'), type='jpeg', quality=88)
            await pg.wait_for_function("()=>G.sp", timeout=30000)  # спонсоров игра заводит сама вскоре после старта
            await E("()=>{Object.assign(POLE3.speed.TIME,{match:4,press:7,faces:3});window.__a=[RS,JSON.stringify(G),SET.m3];go('set');uStT='m';render()}")
            await pg.wait_for_timeout(900); await shot('nastroyki')
            await pg.click('[data-a="spGo"]')
            need(err, await E(WAIT, ['Матч', 60]), 'показан матч'); await pg.wait_for_timeout(1500); await shot('match')
            need(err, await E(WAIT, ['Пресс-зал', 60]), 'показан пресс-зал'); await pg.wait_for_timeout(4800); await shot('press')
            need(err, await E(WAIT, ['Портреты', 60]), 'показаны портреты'); await pg.wait_for_timeout(1500); await shot('portrety')
            need(err, await E(WAIT, ['Скорость', 60]), 'показан итог'); await shot('itog')
            r = await E("()=>({n:[...document.querySelectorAll('.p3-s3 b')].map(e=>e.textContent),rs:RS===__a[0],g:JSON.stringify(G)===__a[1],m3:SET.m3===__a[2],sp:SET.sp,s:!POLE3.S,ov:(e=>e.scrollHeight-e.clientHeight)(document.querySelector('.p3-sr'))})")
            need(err, len(r['n']) == 3 and all(x != '–' for x in r['n']), f"три числа: {r['n']}")
            need(err, r['rs'] and r['g'], 'карьера и случайные числа не изменились')
            need(err, r['s'] and r['m3'], 'сцена убрана, без видеокарты 3D не выключено')
            await pg.click('[data-sp="ok"]'); need(err, await E("()=>!document.querySelector('.p3-sp')&&/кадр/.test($('[data-a=\"spGo\"]').textContent)"), 'закрылось, итог виден в настройках')
            # остановка посреди показа
            await pg.click('[data-a="spGo"]'); await E(WAIT, ['Матч', 60]); await pg.click('[data-sp="stop"]'); await pg.wait_for_timeout(700)
            need(err, await E("()=>!document.querySelector('.p3-sp')&&!POLE3.S&&!POLE3.speed.box.d"), 'остановка: показ закрыт, сцена убрана')
            if nm == 'планшет':
                r = await E("""()=>{const j=POLE3.speed.judge,q=(f,k,l=2500)=>j({fps:f,q:k,load:l},{fps:50},{s:.4});
return [q(58,1),q(35,1),q(33,.78),q(24,.6),q(12,.6),j({fps:40,q:1,load:5200},{fps:20},{s:2.2})]}""")
                need(err, [x['m3'] for x in r] == [1, 1, 1, 1, 0, 1] and [x['q'] for x in r] == [1, 1, .78, .6, .6, 1] and r[5]['hq'] == 0, 'выбор качества по замерам верный')
                for x in r: print('         ', x['t'])
                r = await E("async()=>{SET.sp={q:.6,hq:1};for(let i=0;i<60&&!userFx();i++)endDay();const f=userFx();if(!f)return {no:1};MV.start(f);for(let i=0;i<200&&!POLE3.ready;i++)await new Promise(r=>setTimeout(r,100));return {q:MV.v.q,sh:POLE3.S&&POLE3.S.shN}}")
                need(err, r.get('no') or (r['q'] == .6 and r['sh'] <= 2), f'выбранное качество применяется в матче: {r}')
            await pg.close(); ok &= report('скорость ' + nm, err)
        await b.close()
    srv.shutdown(); return ok
run(main)
