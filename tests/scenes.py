"""Снимает 3D-сцены кадр за кадром. Листы кадров в tests/out: press.jpg, award.jpg, sign.jpg, tunnel.jpg и office.jpg. Нужен Pillow."""
import io, os, sys
from PIL import Image
from lib import *


async def film(pg, name, start, ready, live, secs, tap=''):
    await pg.evaluate(CLOCK); await pg.evaluate(start)
    # заставка перед тоннелем идёт по часам игры
    for _ in range(400 if name == 'tunnel' else 0):
        await pg.evaluate('()=>__step(50)'); await pg.wait_for_timeout(20)
        if await pg.evaluate(f'!!({ready})'): break
    await until(pg, ready)
    await pg.evaluate(f"async()=>{{{live}.q=.75;{live}.fit();for(let i=0;i<14;i++)await __step(40)}}"); fr = []
    for n in range(int(secs * 10)):
        await pg.evaluate('()=>__step(50)'); await pg.evaluate('()=>__step(50)')
        if tap and n % 10 == 9: await pg.evaluate(tap)
        if n % max(1, int(secs * 10 / 20)) == 0: fr.append(Image.open(io.BytesIO(await pg.screenshot(type='jpeg', quality=85))).convert('RGB').resize((480, 300)))
    s = Image.new('RGB', (4 * 484, ((len(fr) + 3) // 4) * 304))
    for i, f in enumerate(fr): s.paste(f, (i % 4 * 484, i // 4 * 304))
    s.save(os.path.join(OUT, name + '.jpg'), quality=88)


# покупка звезды: полная сцена с конфетти и салютом, потом карточка
SIGN = """()=>{const c=uc();c.tb=3e8;const p=G.pl.filter(p=>p&&p.c!=null&&p.c!==c.i&&!p.loan&&p.o>=86)[1],w=wantOf(p);
finishBuy({p:p.id,deal:{fee:7e7},log:[]},{w:w.w,y:w.y,role:w.role,b:2e5});dlNow()}"""


# дерби: заставка, выход из тоннеля, составы
TUNNEL = """()=>{const f=G.fx.find(f=>isDrb(f)&&(f.h===G.u.club||f.a===G.u.club));if(!tnOn(f))throw new Error('дерби не считается большим матчем');SET.snd=0;INT.go(f)}"""


# президент зовёт говорить о продаже звезды
OFFICE = """()=>{G.pr=null;const p=uc().sq.map(P).filter(p=>!p.loan).sort((a,b)=>b.o-a.o)[1];G.offers=[{id:++G.mid,p:p.id,f:G.clubs.find(c=>c.n==='Chelsea').i,fee:95e6,mx:1.3e8,t:'buy',d:G.d,x:G.d+7,pt:2}];
kbS().q=[{k:'bid',o:G.mid,p:p.id}];if(!kbGo())throw new Error('президент не позвал')}"""


async def main():
    srv, url = serve(); ok = True; what = sys.argv[1:] or ['award', 'press', 'sign', 'tunnel', 'office']
    async with async_playwright() as p:
        b = await browser(p)
        for w in what:
            err = []; pg = await b.new_page(viewport={'width': 960, 'height': 600}); watch(pg, err); await career(pg, url)
            if w == 'award': await film(pg, 'award', "()=>{G.cer=['UCL'];G.cy=G.y;NAV=[{s:'cer',a:{}}];render()}", 'CER.S&&CER.cap&&CER.cm', 'CER', 23)
            if w == 'press': await film(pg, 'press', "()=>{prS();ACT.prNew()}", 'PRS.S&&PRS.me&&PRS.intro', 'PRS', 24, "()=>{if(PRS.ans)ACT.prA(0);else if(PRS.nx)ACT.prN()}")
            if w == 'sign':
                await film(pg, 'sign', SIGN, 'SGN.S&&SGN.d&&SGN.S.t>0', 'SGN', 17)
                if await pg.evaluate("cur().s!=='deal'||cur().a.st!=='cd'||SGN.S!==null"): err.append('после сцены нет карточки или память не освобождена')
            if w == 'tunnel':
                await film(pg, 'tunnel', TUNNEL, "cur().a.i==='t'&&TUN.S&&TUN.last", 'TUN', 8.6)
                if await pg.evaluate("cur().s!=='intro'||cur().a.i!==1||TUN.S!==null"): err.append('после тоннеля нет составов или память не освобождена')
            if w == 'office':
                await film(pg, 'office', OFFICE, 'KAB.S&&KAB.cm&&KAB.intro', 'KAB', 26, "()=>{if(KAB.ans)ACT.kbA(1);else if(KAB.nx)ACT.kbN()}")
                if await pg.evaluate("cur().s!=='hub'||KAB.S!==null||!G.u.kb.pm"): err.append('после разговора нет центра, обещания или память не освобождена: ' + str(await pg.evaluate("[cur().s,KAB.S!==null,G.u.kb]")))
            ok &= report('сцена ' + w, err); await pg.close()
        await b.close()
    srv.shutdown(); return ok
run(main)
