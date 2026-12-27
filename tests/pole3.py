"""Матч в 3D: тот же счёт, что в плоском виде, пауза, замена, пенальти, удаление, дополнительное время, выход,
запасной плоский вид и десять матчей подряд без роста памяти.
Аргументы: какие проверки запустить (счёт, счёт1, игра, доп, запас, память), по умолчанию все. Снимки в tests/out/pole3.
Независимые проверки можно запускать разом в разных окнах: каждая сама поднимает сервер и браузер."""
import os, sys
from lib import *

DIR = os.path.join(OUT, 'pole3')
os.makedirs(DIR, exist_ok=True)

# ручные часы с отменой кадров: матчи в одной вкладке идут один за другим
CLK = """()=>{let t=performance.now(),Q=[],T=[],id=1e6;window.requestAnimationFrame=f=>{Q.push([++id,f]);return id};window.cancelAnimationFrame=i=>{Q=Q.filter(x=>x[0]!==i)};
const rs=window.setTimeout;window.setTimeout=(f,ms,...a)=>{T.push([++id,t+(ms||0),()=>f(...a)]);return id};window.clearTimeout=i=>{T=T.filter(x=>x[0]!==i)};performance.now=()=>t;window.__rs=rs;
window.__step=async ms=>{t+=ms;const d=T.filter(x=>x[1]<=t);T=T.filter(x=>x[1]>t);d.forEach(x=>x[2]());const q=Q;Q=[];q.forEach(x=>x[1](t));await new Promise(r=>rs(r,0))};
// промежуточные кадры считаются целиком, но не рисуются: на процессоре рисовать каждый долго
window.__run=async(ms,st=40,stop,no)=>{const n=Math.round(ms/st);for(let k=0;k<n;k++){const s=POLE3.S,r=s&&s.r&&(no||k<n-1)&&s.r.render;if(r)s.r.render=()=>{};await __step(st);if(r&&s.r)s.r.render=r;if(stop&&stop())return k}return n};
window.__ready=async()=>{for(let i=0;i<900&&!POLE3.ready&&!POLE3.err;i++){await __step(5);await new Promise(r=>rs(r,40))}return POLE3.ready};
// матч до конца, итог перехватывается: карьера не меняется и матч можно сыграть ещё раз
window.__full=async(f,seed,o)=>{Object.assign(SET,{m3:1,p3:1,spd:4,nm:1,cam:'tv'},o.set||{});RS=seed;MV.done=0;MV.ov=0;const end=MV.end;let over=0;MV.end=()=>{over=1};MV.start(f);
const d3=!!SET.m3;if(d3)await __ready();const m=MV.m;let rep=0,n=0,sub=0,seen=[];if(o.at)o.at(m);
while(!over&&n++<40000){if(m.brk){seen.push(m.brk);ACT.mvN()}else if(MV.paused&&MV.ov)MV.resume();if(POLE3.rp)rep++;await __run(1000,50,()=>over||m.brk||MV.paused,1)}
MV.end=end;const r={over,err:POLE3.err,why:POLE3.why,view:MV.v&&MV.v.constructor.name,frames:n,rep,seen,s:m.s.slice(),res:JSON.stringify([m.res.s,m.res.ev,m.res.st,m.res.rat,m.res.p,m.res.sub,m.res.et,RS])};cancelAnimationFrame(MV.raf);MV.freeV();MV.m=null;MV.done=0;home();return r};
// подменяет один шаг движка: событие возникает внутри шага, как в игре
window.__in=f=>{const m=MV.m;m.think=function(){delete m.think;f(m)}}}"""

NEXT = "()=>{const nx=()=>{while(!userFx())endDay()};nx();for(let i=0;i<8;i++){const f=userFx();if(f)simAuto(f);endDay()}nx();SET.intro=0;SET.spd=1;home()}"


async def page(b, url, err, vp=TABLET, clk=True):
    pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url)
    await pg.evaluate(NEXT)
    if clk: await pg.evaluate(CLK)
    return pg


async def begin(pg, seed=5, wait=True):
    await pg.evaluate(f"()=>{{RS={seed};SET.m3=1;SET.p3=1;POLE3.err=POLE3.slow=POLE3.q=0;MV.done=0;MV.ov=0;SET.spd=1;MV.start(userFx());" +
        # травма ставит матч на паузу и ждёт тренера: здесь она только мешала бы замерам
        "Object.defineProperty(MV.m,'need',{get:()=>null,set(){}})}")
    if wait and not await pg.evaluate("()=>__ready()"): raise RuntimeError('3D не загрузилось: ' + str(await pg.evaluate('()=>POLE3.why')))


def need(err, ok, text):
    print('      ', 'да ' if ok else 'НЕТ', text)
    if not ok: err.append(text)


async def same(b, url, err, spd, seeds):
    """Один и тот же матч в плоском виде и в 3D."""
    pg = await page(b, url, err)
    for seed in seeds:
        o = f"{{set:{{spd:{spd}}}}}"
        a = await pg.evaluate(f"()=>__full(userFx(),{seed},{o})")
        c = await pg.evaluate(f"()=>__full(userFx(),{seed},{{set:{{spd:{spd},m3:0}}}})")
        need(err, a['over'] and c['over'] and not a['err'], f"матч {seed} на {spd}× доигран в 3D, повтор гола шёл секунд: {a['rep']} {a['why'] or ''}")
        need(err, a['view'] == 'View3' and c['view'] == 'View', f"виды разные: {a['view']} и {c['view']}")
        need(err, a['res'] == c['res'], f"счёт, события, статистика и оценки совпали: {a['s']} и {c['s']}")
    await pg.close()


async def t_score(b, url, err): await same(b, url, err, 4, (11, 12, 13))
async def t_score1(b, url, err): await same(b, url, err, 1, (9,))


async def t_play(b, url, err):
    pg = await page(b, url, err); E = pg.evaluate
    shot = lambda n: pg.screenshot(path=os.path.join(DIR, n + '.jpg'), type='jpeg', quality=85)
    await begin(pg); await E("()=>__run(4000)")
    # пауза
    r = await E("async()=>{ACT.mvP('stat');await __run(200);const a=[MV.m.t,POLE3.S.now];await __run(1500);const c=[MV.m.t,POLE3.S.now];return [a,c]}")
    need(err, r[0] == r[1], 'на паузе стоят и расчёт, и картинка'); await shot('pauza')
    # замена с того же экрана
    r = await E("""async()=>{const m=MV.m,o=m.team(m.usr).find(a=>a.pos!=='GK'),n=m.T[m.usr].sub.find(i=>i!=null&&P(i).pos[0]!=='GK');m.doSub(m.usr,o.s,n);ACT.mvR();for(let i=0;i<60&&!(POLE3.S.fig(POLE3.ids.indexOf(n))||{}).on;i++){await __run(200);await new Promise(r=>__rs(r,60))}
const f=POLE3.S.fig(POLE3.ids.indexOf(n)),g=POLE3.S.fig(POLE3.ids.indexOf(o.id===n?-1:o.id));return {on:!!(f&&f.on),nm:f&&f.nm,want:sn(P(n)),play:!MV.paused,n:POLE3.S.figs?POLE3.S.figs.filter(x=>x&&x.on).length:-1}}""")
    need(err, r['on'] and r['nm'] == r['want'] and r['play'], f"замена: на поле вышел {r['nm']}"); await shot('zamena')
    # пенальти
    r = await E("async()=>{const m=MV.m;__in(m=>m.setDead('PK',m.usr,m.wx(m.usr,94),34));let cam=0,s0=m.st.sh[m.usr];for(let i=0;i<60;i++){await __run(200);if(MV.v.inJoy===2)cam=1;if(cam&&m.dead&&m.dead.k==='PK'&&!window.__pk){window.__pk=1;return {cam}}}return {cam}}")
    await shot('penalti'); r2 = await E("async()=>{const m=MV.m;let n=0;while((m.dead||MV.v.inJoy===2||POLE3.rp||POLE3.rec.pad>0||(POLE3.rec.goals[0]&&!POLE3.rec.goals[0].seen))&&n++<120)await __run(200);return {n,err:POLE3.err}}")
    need(err, r['cam'] and r2['n'] < 120 and not r2['err'], 'пенальти: камера за бьющим, удар нанесён, игра пошла дальше')
    # удаление
    r = await E("""async()=>{const i=1-MV.m.usr,d=MV.m.team(i).find(a=>a.pos!=='GK'&&a!==MV.m.b.own);__in(m=>{m.gone(d);m.setDead('FK',1-i,d.x,d.y)});const k=POLE3.ids.indexOf(d.id);await __run(3000);const f=POLE3.S.fig(k),a=[f.on,f.z];await __run(2000);const c=[f.on,f.z];let n=0;while(f.on&&n++<200)await __run(200);return {a,c,gone:!f.on,left:MV.m.team(i).length}}""")
    need(err, r['gone'] and r['left'] == 10 and (not r['c'][0] or abs(r['c'][1] - r['a'][1]) > .5), 'удалённый уходит с поля пешком и исчезает, команда играет вдесятером')
    # вторая камера, щелчок по повтору
    await E("async()=>{ACT.mvC();await __run(1500)}"); await shot('sverhu'); await E("()=>ACT.mvC()")
    r = await E("""async()=>{let n=0;const m=MV.m;__in(m=>m.setDead('PK',m.usr,m.wx(m.usr,94),34));while(!POLE3.rp&&n++<2500){if(m.brk)ACT.mvN();else if(MV.paused)MV.resume();if(n%60===59&&!m.dead)__in(m=>m.setDead('PK',m.usr,m.wx(m.usr,94),34));await __run(200)}
if(!POLE3.rp)return {no:1};await __run(1200);const t=POLE3.rp.T,sc=MV.m.s.join();document.querySelector('.p3-r').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}));await __run(900);return {off:!POLE3.rp,t,sc,el:$('#sc').textContent}}""")
    need(err, r.get('off') and r['t'] < 3, 'касание обрывает повтор гола')
    # выход посреди матча и возвращение
    r = await E("async()=>{MV.paused=false;home();await __run(300);return {free:!POLE3.S&&!POLE3.rec,own:Object.hasOwn(MV.m,'step'),cv:document.querySelectorAll('.p3-cv').length}}")
    need(err, r['free'] and not r['own'] and not r['cv'], 'выход посреди матча: 3D убрано, движок отцеплен')
    r = await E("async()=>{const t=MV.m.t;go('match');MV.ov=0;const ok=await __ready();MV.paused=false;await __run(1500);return {ok,mv:MV.m.t>t,v:MV.v.constructor.name}}")
    need(err, r['ok'] and r['mv'] and r['v'] == 'View3', 'возвращение: матч идёт дальше в 3D'); await shot('vozvrat')
    # досчитать
    r = await E("async()=>{const p=MV.skip();for(let i=0;i<3000&&MV.m;i++){await __step(100)}await p;return {s:cur().s,S:!!POLE3.S,err:POLE3.err}}")
    need(err, r['s'] == 'post' and not r['S'] and not r['err'], 'досчитать матч: итоги открылись, память отдана')
    await pg.close()


async def t_extra(b, url, err):
    pg = await page(b, url, err)
    # кубок на вылет, ничья засчитывается при любом счёте: так всегда есть оба дополнительных тайма и серия пенальти
    r = await pg.evaluate("""()=>{const f={...userFx(),ko:1,k:'CUP_ENG'};return __full(f,21,{at:m=>m.level=()=>true})}""")
    need(err, r['over'] and not r['err'] and 'et' in r['seen'] and 'et2' in r['seen'], f"дополнительное время: перерывы {r['seen']} {r['why'] or ''}")
    need(err, r['view'] == 'View3', 'до конца в 3D')
    await pg.close()


async def t_back(b, url, err):
    pg = await page(b, url, err); E = pg.evaluate
    kill = "()=>{cancelAnimationFrame(MV.raf);MV.freeV();MV.m=null;home()}"
    on = "async()=>{const t=MV.m.t;await __run(2500);return {v:MV.v.constructor.name,go:MV.m.t>t,vis:$('#mv').style.visibility,cv:document.querySelectorAll('.p3-cv').length,cls:$('#mv').parentNode.className,S:!!POLE3.S}}"

    async def flat(text):
        r = await E(on); need(err, r['v'] == 'View' and r['go'] and r['vis'] != 'hidden' and not r['cv'] and 'p3-' not in r['cls'] and not r['S'], text); await E(kill)
    for k in ('m3', 'p3'):
        await E(f"()=>{{RS=5;SET.m3=SET.p3=1;SET.{k}=0;MV.done=MV.ov=0;MV.start(userFx())}}"); await flat(f'выключатель {k}: плоский вид')
    await begin(pg); await E("async()=>{await __run(2000);POLE3.S.render=()=>{throw Error('проверка')}}"); await flat('ошибка при рисовании: дальше плоский вид')
    await begin(pg); await E("async()=>{await __run(2000);POLE3.S.advance=()=>{throw Error('проверка')}}"); await flat('ошибка в движении: дальше плоский вид')
    await begin(pg); await E("async()=>{await __run(1000);POLE3.S.r.getContext().getExtension('WEBGL_lose_context').loseContext();await new Promise(r=>__rs(r,300))}"); await flat('видеокарта отключилась: дальше плоский вид')
    await pg.route('**/pole3/mot.bin', lambda r: r.fulfill(status=404)); await begin(pg, wait=False); await E("async()=>{for(let i=0;i<200&&!POLE3.err;i++){await __step(5);await new Promise(r=>__rs(r,30))}}"); await flat('не загрузился файл движений: плоский вид'); await pg.unroute('**/pole3/mot.bin')
    # медленный планшет: 60 мс на кадр
    await begin(pg); r = await E("async()=>{POLE3.soft=false;let ms=0;const q=[];while(MV.v.constructor.name==='View3'&&ms<30000){if(MV.v.q!==q[q.length-1])q.push(MV.v.q);await __run(60,60,null,1);ms+=60;if(MV.m.brk)ACT.mvN()}const r={ms,q,slow:POLE3.slow};POLE3.soft=true;return r}")
    need(err, r['slow'] and 5000 <= r['ms'] <= 12000, f"60 мс на кадр: картинка уменьшалась {r['q']}, через {r['ms'] / 1000:.1f} с плоский вид"); await flat('после переключения матч идёт дальше')
    await begin(pg); r = await E("async()=>{POLE3.soft=false;const a=MV.v.q;await __run(15000,30,null,1);const r={a,b:MV.v.q,v:MV.v.constructor.name,w:POLE3.S.cv.width,h:POLE3.S.cv.height};POLE3.soft=true;return r}")
    need(err, r['v'] == 'View3' and r['b'] == r['a'], f"ровно 30 мс на кадр при любом размере: 3D остаётся и картинка чёткая ({r['w']}×{r['h']})"); await E(kill)
    # видеокарта не успевает: время кадра зависит от размера картинки
    await begin(pg); r = await E("async()=>{POLE3.soft=false;POLE3.q=0;MV.v.q=1;MV.v.size();let d;for(let i=0;i<500;i++){d=8+30*MV.v.q**2;await __run(d,d,null,1)}const r={d,q:MV.v.q,v:MV.v.constructor.name,w:POLE3.S.cv.width,h:POLE3.S.cv.height};POLE3.soft=true;return r}")
    need(err, r['v'] == 'View3' and r['q'] < 1 and r['d'] < 27.5, f"слабая видеокарта: картинка уменьшена до {r['w']}×{r['h']}, кадр {r['d']:.0f} мс"); await E(kill)
    # персонажи соседней части: ошибка в них не ломает матч
    await E("()=>{window.__ob=0;window.obMan=async()=>{window.__ob++;throw Error('нет')}}"); await begin(pg)
    r = await E("async()=>{await __run(1000);const r={n:window.__ob,v:MV.v.constructor.name,e:POLE3.err};delete window.obMan;return r}")
    need(err, r['n'] >= 22 and r['v'] == 'View3' and not r['e'], 'obMan вызывается для каждого, при его ошибке берутся обычные головы'); await E(kill)
    await pg.close()
    # крупный экран: картинка не больше 1600×1000
    pg = await page(b, url, err, {'width': 2560, 'height': 1600}); await begin(pg); r = await pg.evaluate("()=>[POLE3.S.cv.width,POLE3.S.cv.height]"); need(err, r[0] <= 1600 and r[1] <= 1000, f'2560×1600: рисуется {r}'); await pg.close()
    pg = await page(b, url, err, PHONE); await begin(pg); await pg.evaluate("()=>__run(3000)"); await pg.screenshot(path=os.path.join(DIR, 'telefon.jpg'), type='jpeg', quality=85); need(err, await pg.evaluate("()=>MV.v.constructor.name") == 'View3', 'телефон 780×360: 3D'); await pg.close()


async def t_memory(b, url, err):
    pg = await page(b, url, err); c = await pg.context.new_cdp_session(pg); H = []
    await pg.evaluate("""()=>{const g=HTMLCanvasElement.prototype.getContext;window.__gl=[];HTMLCanvasElement.prototype.getContext=function(t,...a){const x=g.call(this,t,...a);if(x&&/webgl/.test(t)&&!__gl.some(r=>r.deref()===x))__gl.push(new WeakRef(x));return x}}""")
    for i in range(10):
        await begin(pg, 30 + i)
        r = await pg.evaluate("async()=>{const S=POLE3.S;await __run(6000);const live=__gl.filter(r=>r.deref()&&!r.deref().isContextLost()).length,u=S.r.info.memory;cancelAnimationFrame(MV.raf);MV.freeV();MV.m=null;home();await __run(200);return {live,after:__gl.filter(r=>r.deref()&&!r.deref().isContextLost()).length,g:u.geometries,t:u.textures,err:POLE3.err,cv:document.querySelectorAll('.p3-cv').length}}")
        await c.send('HeapProfiler.collectGarbage'); u = await c.send('Runtime.getHeapUsage')
        H.append((u['usedSize'] + u.get('backingStorageSize', 0)) / 1e6); print('      ', i + 1, r, f'{H[-1]:.1f} МБ')
        if r['err'] or r['live'] != 1 or r['after'] or r['g'] or r['t']: err.append(f'матч {i + 1}: {r}')
    need(err, H[9] - H[2] < 12, f'память после третьего матча {H[2]:.0f} МБ, после десятого {H[9]:.0f} МБ')
    await pg.close()

ALL = {'счёт': t_score, 'счёт1': t_score1, 'игра': t_play, 'доп': t_extra, 'запас': t_back, 'память': t_memory}


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for n in sys.argv[1:] or ALL:
            err = []
            try: await ALL[n](b, url, err)
            except Exception as e: err.append('проверка прервалась: ' + str(e)[:400])
            ok &= report('3D-матч: ' + n, err)
        await b.close()
    srv.shutdown(); return ok
run(main)
