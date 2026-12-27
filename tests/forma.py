"""Форма и спонсоры: различимость 2000 случайных пар, скорость списка портретов, свои правки и картинка после перезапуска,
старая карьера без данных спонсоров, доход за 5 сезонов в пределах для Arsenal, Wrexham и Ajax.
Аргументы: пары, скорость, правки, старая, деньги (по умолчанию все) и названия клубов для денег. BASE=папка: сравнить скорость с прошлой сборкой."""
import sys
from lib import *

PAIRS = """()=>{const L=G.clubs.filter(c=>!fmPl(c)),bad=[];let s=7,keep=0;const R=()=>(s=s*16807%2147483647)/2147483647;
for(let i=0;i<2000;i++){const a=L[R()*L.length|0],b=L[R()*L.length|0];if(a===b){i--;continue}const K=kits(a,b),g=fmGks(a,b,K);
if(!fmSee(K[0],K[1]))bad.push(a.n+' и '+b.n);for(const z of g)if(Math.min(cdist(z.c,K[0].c),cdist(z.c,K[1].c))<60)bad.push('вратарь: '+a.n+' и '+b.n);if(cdist(g[0].c,g[1].c)<60)bad.push('вратари: '+a.n+' и '+b.n)}
return{n:L.length,patterns:Object.keys(FMP).length,table:Object.keys(FORMATAB).length,bad}}"""

# 25 портретов разных клубов с чистой памятью и одной головой: меряется форма. Четыре захода, берётся лучший
FACES = """async()=>{const L=G.clubs.filter(c=>LG[c.lg]&&c.sq.length).slice(0,25).map(c=>P(c.sq[3])),T=[];await kitBase();for(let i=0;i<100&&!buOn();i++)await new Promise(r=>setTimeout(r,100));if(!buOn())return -1;const hd=Object.keys(BUI)[0];faceOf=()=>hd;
buDraw(L[0],C(L[0].c),'s',{w:76});for(let i=0;i<4;i++){BUK.clear();if(typeof fmFlush!=='undefined')fmFlush();const t=performance.now();for(const p of L)buDraw(p,C(p.c),'s',{w:76}).getContext('2d').getImageData(0,0,1,1);T.push(performance.now()-t)}return Math.round(Math.min(...T))}"""

MONEY = """async([st,sd])=>{RS=sd;let inc=0,base=0;const F=fin,Q=spPay,y0=G.y,end=D(G.y+5,7,2);fin=(k,v)=>{if(k==='spon')inc+=v;F(k,v)};spPay=()=>{base+=spBase(uc())/52;return Q()};
while(G.d<end){G.u.conf=80;G.u.sacked=0;const f=userFx();if(f)simAuto(f);
if(st&&G.sp&&G.sp.o.length)for(const p of new Set(G.sp.o.map(o=>o.p))){const L=()=>G.sp.o.filter(o=>o.p===p),v=o=>o.v+o.b.reduce((a,b)=>a+b[2]*.45,0),b=L().sort((x,y)=>v(y)-v(x))[0];
for(let i=0;i<3&&b.pt>1.5;i++)spAsk(b.id,'v');const z=G.sp.o.includes(b)?b:L().sort((x,y)=>v(y)-v(x))[0];if(z)spSign(z.id)}
endDay();G.sum=null;G.cer=null}fin=F;spPay=Q;await saveGame(1);await loadGame(1);return{k:+(inc/base).toFixed(3),c:G.sp.c.length,o:G.sp.o.length,y:G.y-y0}}"""


async def main():
    A = sys.argv[1:]; parts = [a for a in A if a in ('пары', 'скорость', 'правки', 'старая', 'деньги')] or ['пары', 'скорость', 'правки', 'старая', 'деньги']
    clubs = [a for a in A if a not in parts] or ['Arsenal', 'Wrexham', 'Ajax']
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        if 'пары' in parts:
            err = []; pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url)
            r = await pg.evaluate(PAIRS); print('   ', {**r, 'bad': len(r['bad'])}); err += r['bad'][:10]
            if r['patterns'] < 24 or r['table'] < 200: err.append('мало рисунков или клубов')
            ok &= report('2000 пар', err); await pg.close()
        if 'скорость' in parts:
            err = []; T = {}
            for n, d in (('новая', None), ('прежняя', os.environ.get('BASE'))):
                if n == 'прежняя' and not d: continue
                s2, u2 = serve(d) if d else (None, url); pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, u2); await pg.wait_for_timeout(1500)
                T[n] = await pg.evaluate(FACES); await pg.close()
                if s2: s2.shutdown()
            print('    25 портретов, мс:', T)
            if min(T.values()) < 0: err.append('портреты не загрузились')
            if 'прежняя' in T and T['новая'] > T['прежняя'] * 1.1 + 5: err.append('список портретов стал медленнее')
            ok &= report('скорость', err)
        if 'правки' in parts:
            err = []; cx = await b.new_context(viewport=TABLET); pg = await cx.new_page(); watch(pg, err); await career(pg, url)
            await pg.evaluate("""async()=>{go('forma');ACT.fmEd(G.u.club,0);ACT.fmV('z','hn');ACT.fmCs('b','#00AA55');const c=document.createElement('canvas');c.width=300;c.height=200;c.getContext('2d').fillRect(0,0,300,200);
await fmTake(await new Promise(r=>c.toBlob(r)));fmMove({s:90,y:140});await new Promise(r=>setTimeout(r,900));await saveGame(1)}""")
            await pg.reload(); await pg.wait_for_selector('.mm', timeout=60000); await pg.wait_for_timeout(500)
            r = await pg.evaluate("async()=>{await loadGame(1);const k=kitOf(uc());return[k.z,k.b,!!k.im,FMI[k.ik]&&FMI[k.ik].s,shirt(uc()).length>200]}")
            print('   ', r)
            if r != ['hn', '#00AA55', True, 90, True]: err.append('правки или картинка не сохранились')
            ok &= report('своя форма после перезапуска', err); await cx.close()
        if 'старая' in parts:
            err = []; pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url)
            r = await pg.evaluate("""async()=>{while(G.d<D(G.y,11,5)){const f=userFx();if(f)simAuto(f);endDay()}delete G.sp;await saveGame(1);await loadGame(1);home();go('spon');const s=G.sp;return{c:s.c.length,o:s.o.length,k:+(sum(s.c,k=>k.v)/spBase(uc())).toFixed(3)}}""")
            print('   ', r)
            if r['c'] != 4 or abs(r['k'] - 1) > .02: err.append('у старой карьеры не прежний доход')
            ok &= report('старая карьера', err); await pg.close()
        if 'деньги' in parts:
            for club in clubs:
                for st, n, lo, hi in ((0, 'решает совет', .85, 1.15), (1, 'удачный выбор', .95, 1.3)):
                    err = []; pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, club); r = await pg.evaluate(MONEY, [st, 5]); print('   ', r)
                    if not lo <= r['k'] <= hi: err.append(f"доход {r['k']} от прежнего, нужно от {lo} до {hi}")
                    ok &= report(f'5 сезонов, {club}, {n}', err); await pg.close()
        await b.close()
    srv.shutdown(); return ok
run(main)
