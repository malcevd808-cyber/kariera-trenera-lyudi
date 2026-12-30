"""Клуб, турне и сбор, просьба о стройке в кабинете президента. Аргумент: сколько сезонов (по умолчанию 3).
python3 tests/klub.py 1    быстро"""
import asyncio, os
import sys
from lib import *

YEARS = int(sys.argv[1]) if len(sys.argv) > 1 else 3

LIVE = """async Y=>{const o={g:0,m:0,inj:0,days:0,gr:0,avg:0,bal:0,big:0},c=uc();let prev=new Set();const b0=c.bal,y0=G.y;const age={};
for(let k=0;k<Y&&!G.u.sacked;k++){const y=G.y,e=D(y+1,6,30);while(G.d<e){const f=userFx();if(f)simAuto(f);G.u.conf=80;for(const i of uc().sq){const p=P(i);if(p.inj&&p.inj.u>G.d&&!prev.has(i)){o.inj++;prev.add(i)}else if(!(p.inj&&p.inj.u>G.d))prev.delete(i)}endDay();G.cer=null}
for(const f of G.fx)if(f.s&&LG[f.k]){o.m++;o.g+=f.s[0]+f.s[1];o.big+=Math.abs(f.s[0]-f.s[1])>=5}
while(G.y===y&&!G.u.sacked){const f=userFx();if(f)simAuto(f);G.u.conf=80;endDay();G.sum=null;G.cer=null;G.gal=null}}
const a=G.pl.filter(p=>p&&p.c!=null&&LG[C(p.c).lg]).map(p=>p.o);o.avg=a.reduce((x,y)=>x+y,0)/a.length;o.n=G.y-y0;o.gm=o.g/o.m;o.kb=typeof kl==='undefined'?0:Math.round(JSON.stringify([G.kl,G.lt]).length/1024);return o}"""

# Сама игра два раза одинаково не повторяется даже с одним и тем же случайным числом, поэтому сравнивать две карьеры
# до евро нельзя. Вместо этого несколько сезонов подряд проверяем, что клуб ни разу ничего не изменил: ни рост, ни травмы, ни кассу
SAME = """async Y=>{const E=new Set(),y=G.y,cap=uc().cap;let n=0,tk=0;const g=kGate;kGate=(f,v)=>{const a=f.att,fa=G.u.fans,r=g(f,v);n++;tk+=v;if(r!==v||f.att!==a||G.u.fans!==fa)E.add('касса или настроение трибун изменились');return r};
while(G.y<y+Y){const f=userFx();if(f)simAuto(f);G.u.conf=80;for(const k of [kGrow(0),kGrow(1),kInj(),kDays(),kFit(),kB('ac'),kS('sc'),KHB])if(k)E.add('рост, травмы, силы или академия изменились');if(G.u.fin&&(G.u.fin.sf||G.u.fin.kb))E.add('появились новые траты');endDay();G.sum=null;G.cer=null;G.gal=null}
if(uc().cap!==cap)E.add('число мест изменилось');if(n<15*Y)E.add('касса не проверена');return{'сезонов':G.y-y,'домашних матчей':n,'билеты, млн':Math.round(tk/1e6),err:[...E]}}"""

CLUB = """async()=>{SET.kb=0;const E=[],s=kl(),c=uc(),r={};
if(kGrow(0)||kInj()||kDays()||kFit())E.push('без действий что-то уже изменилось');
const L=c.sq.map(P).filter(p=>p.pos[0]!=='GK'&&p.pt-p.of>3&&ageOf(p,G.d)<24),run=()=>{let t=0;for(const p of L){const k=JSON.stringify(p);for(let i=0;i<400;i++){const a=p.of;grow(p);t+=p.of-a;Object.assign(p,JSON.parse(k))}}return t};
RS=5;const g0=run();const l0=s.l0,cost=sum(['tr','med','rec'],k=>{let t=0;const a=s.b[k];while(kUp(k)){t+=kUp(k).cost;s.b[k]++}return t});for(const k in s.sf)s.sf[k]={...s.sf[k],l:5,w:kPay(c,5),h:G.d};
RS=5;const g1=run();r['рост, %']=+((g1/g0-1)*100).toFixed(1);r['травмы, %']=-Math.round((1-(1-kInj())*(1-kDays()))*100);if(g1/g0>1.151||g1/g0<1.12)E.push('рост вне пределов');if(r['травмы, %']<-26||r['травмы, %']>-20)E.push('травмы вне пределов');
// окупаемость: сколько в год даёт рост игроков и здоровье и сколько стоят база и штаб
const v=kVal(c),w=6*(kPay(c,5)-kPay(c,l0));r['окупается, лет']=+(cost/(v-w)).toFixed(1);r['вся база, млн']=+(cost/1e6).toFixed(1);if(cost/(v-w)<3.5||cost/(v-w)>19)E.push('цена базы вне пределов');
const x=kStand(1),one=27*kPrice(c)*.79,f=k=>kCrowd({...s,pj:[]},{...c,cap:c.cap+k},.79)[0]-kCrowd({...s,pj:[]},c,.79)[0],y=(x.cost+x.shut*.8*kPrice(c)*x.days/14)/(f(x.seats)*27*kPrice(c));r['стадион, лет']=+y.toFixed(1);if(y<3.5||y>8)E.push('стадион окупается странно');
// цена билета
const A=kCrowd({...s,pr:2,ab:2},c,.79)[0],B=kCrowd({...s,pr:-2,ab:-2},c,.79)[0];if(!(A<B))E.push('дорогой билет не отпугнул людей');const q=x=>+kSup({...s,pj:[],pr:0,ab:0,...x.s},{...c,cap:c.cap+(x.c||0)}).toFixed(3);if(q({}))E.push('поддержка изменилась без причины');if(!(q({s:{pr:2,ab:2}})<-.05))E.push('пустые места не ослабили поддержку');if(!(q({c:kStand(2).seats})>.1))E.push('новые трибуны не усилили поддержку');if(q({s:{pj:[{k:'st',shut:kStand(0).shut}]}})>0)E.push('закрытые места усилили поддержку');
// стройка: деньги, закрытые места, сохранение посередине, конец
delete G.kl;const s2=kl();G.u.conf=95;const cap=c.cap,b0=c.bal;ACT.kAsk('st',0);ACT.kQ('go');if(KQ.st!=='ok')E.push('президент отказал при полном доверии: '+KQ.st);ACT.kQ('end');ACT.kAsk('med');ACT.kQ('go');ACT.kQ('end');
if(s2.pj.length!==2||!(kShut()>0)||!(c.bal<b0))E.push('стройка не началась');
const go=async n=>{for(let i=0;i<n;i++){const f=userFx();if(f)simAuto(f);G.u.conf=80;G.cer=null;endDay()}};await go(60);const was=JSON.stringify(G.kl);await saveGame(3);await loadGame(3);if(JSON.stringify(G.kl)!==was)E.push('стройка не сохранилась');
if(!(kl().la&&kl().la.a<=uc().cap-kShut()))E.push('на закрытые места продали билеты');await go(100);if(kl().pj.length||uc().cap<=cap||kl().b.med!==l0+1)E.push('стройка не закончилась');
G.u.conf=5;ACT.kAsk('tr');ACT.kQ('go');if(KQ.st!=='no')E.push('президент согласился без доверия');ACT.kQ('end');
// штаб
const y0=kCand('dr')[0];kTake('dr',y0);ACT.cfOk();if(kl().sf.dr.n!==y0.n)E.push('врача не наняли');ACT.kFire('as');ACT.cfOk();if(kl().sf.as||!(kGrow(0)<0))E.push('увольнение не сказалось');
delete G.kl;await saveGame(3);await loadGame(3);home('klu');if(!kl().sf.dr)E.push('старая карьера без штаба');return{...r,err:E}}"""

# шесть сезонов с полным развитием: строим всё, что разрешат, нанимаем лучших
DEV = """async Y=>{const E=[],c=uc(),y0=G.y,cap=c.cap,b0=c.bal,s=kl(),o={min:c.bal,no:0,ok:0,iff:0};let prev=new Set(),n=0;const ask=(k,i)=>{KQ=null;SET.kb=0;ACT.kAsk(k,i);if(!KQ)return;ACT.kQ('go');o[KQ.st==='if'?'iff':KQ.st]++;if(KQ.st==='if')ACT.kQ('yes');ACT.kQ('end')};
while(G.y<y0+Y&&!G.u.sacked){if(psAsk())G.y%3===1?psYes(0):ltSet(['camp','','tour'][G.y%3]);if(dm(G.d)===2){home('klu');for(const k of ['tr','med','rec','ac'])ask(k);ask('st',0);for(const k in s.sf){const x=kCand(k)[0];if(x&&(!s.sf[k]||x.l>s.sf[k].l)){kTake(k,x);ACT.cfOk()}else if(s.sf[k]&&s.sf[k].h&&s.sf[k].u-G.d<200){s.sf[k].u+=730}}}
const f=userFx();if(f)simAuto(f);G.u.conf=80;for(const i of uc().sq){const p=P(i);if(p.inj&&p.inj.u>G.d&&!prev.has(i)){n++;prev.add(i)}else if(!(p.inj&&p.inj.u>G.d))prev.delete(i)}endDay();o.min=Math.min(o.min,uc().bal);G.sum=null;G.cer=null;G.gal=null}
if(G.y<y0+Y)E.push('прожито сезонов: '+(G.y-y0));if(Object.values(s.b).some(x=>x<4))E.push('база не развилась: '+JSON.stringify(s.b));if(uc().cap<=cap)E.push('стадион не вырос');if(uc().cap>cap*1.61)E.push('стадион слишком большой');if(o.min<-5e6)E.push('клуб ушёл в минус');if(Object.values(s.sf).some(x=>x&&!Number.isFinite(x.w)))E.push('зарплата штаба сломалась');
const x=[1+kGrow(0),1-(1-kInj())*(1-kDays())];if(x[0]>1.151||x[1]>.26)E.push('развитие вне пределов');
return{'сезонов':G.y-y0,'база':Object.values(s.b).join('/'),'штаб':Object.values(s.sf).map(x=>x?x.l:0).join('/'),'мест':cap+' → '+uc().cap,'счёт, млн':Math.round(b0/1e6)+' → '+Math.round(uc().bal/1e6),'согласий':o.ok,'условий':o.iff,'отказов':o.no,'травм':n,err:E}}"""

# ---------- июль: турне и сбор ----------
LETO = """async()=>{const E=[],r={},c=uc(),go=async d=>{while(G.d<d){const f=userFx();if(f)simAuto(f);G.u.conf=80;endDay();G.cer=null}};
await go(D(G.y,7,4));if(!psAsk())return{err:['нет приглашения в июле']};const H=ltH(c);if(LTX||G.lt)E.push('до выбора что-то изменилось');
for(const k of ['tour','camp']){await saveGame(4);const n=G.fx.length,all=D(G.y,7,1);if(!ltSet(k)){E.push(k+': не выбирается');continue}const F=G.lt.fx.map(i=>G.fx[i]);
if(F.length!==3)E.push(k+': матчей '+F.length);if(F.some(f=>f.h!==c.i&&f.a!==c.i))E.push(k+': матч без нас');if(new Set(F.map(f=>f.h===c.i?f.a:f.h)).size!==F.length)E.push(k+': соперники повторяются');for(const f of F){const D1=fxOn(f.d).flatMap(x=>[x.h,x.a]);if(new Set(D1).size!==D1.length)E.push(k+': клуб играет два матча в день')}
if(psAsk())E.push(k+': приглашение осталось');if(rName(F[0])!==LTK[k].n)E.push(k+': название матча '+rName(F[0]));
await go(D(G.y,7,20));const q=JSON.stringify(G.lt);await saveGame(5);await loadGame(5);if(JSON.stringify(G.lt)!==q)E.push(k+': июль не сохранился');await go(D(G.y,8,3));const z=G.lt;r[k]=z.v/1e6+' млн';if(!z.dn)E.push(k+': не закончилось');if(Math.abs(LTX-LTK[k].ch)>.01)E.push(k+': сыгранность не та '+LTX);if(Math.abs(z.v)>H*2)E.push(k+': слишком много денег');await go(D(G.y,10,2));if(LTX)E.push(k+': сыгранность не кончилась');await loadGame(4)}
delete G.lt;await saveGame(4);await loadGame(4);if(LTX)E.push('старая карьера');return{...r,err:E}}"""

# просьба о стройке в 3D-кабинете: согласие, отказ, условие
TALK = """async W=>{const E=[],t=ms=>new Promise(r=>setTimeout(r,ms)),till=async f=>{for(let i=0;i<900;i++){const v=f();if(v)return v;await t(100)}return null};
const c=uc();G.u.conf=W==='ok'?95:W==='no'?5:50;c.tb=1e9;c.bal=W==='if'?kUp('med').cost*2:5e8;RS=3;const J=kJudge;kJudge=x=>{for(let i=0;i<60;i++){const o=J(x);if(o.st===W)return o}return J(x)};
home('klu');go('kba');ACT.kAsk('med');if(!await till(()=>document.querySelector('.pra button')))return['нет ответов в кабинете'];ACT.kbA(0);
if(W==='if'){if(!await till(()=>/Согласен/.test(document.querySelector('.pra')?.textContent||'')))return['нет условия'];ACT.kbA(0)}
if(!await till(()=>document.querySelector('[data-a=kbN]')))return['разговор не закончился'];ACT.kbN();await till(()=>cur().s!=='kab');
if(cur().s!=='kba')E.push('после разговора экран '+cur().s);const on=kOn('med')||kl().cd;if(W==='no'?on||!(kl().no.med>G.d):!on)E.push(W+': итог не тот');return E}"""

SCREENS2 = [('клуб', "closeM();home('klu')"), ('стадион', "go('kst')"), ('база', "home('klu');go('kba')"), ('штаб', "home('klu');go('ksf')"), ('кандидаты', "ACT.kHire('dr')"),
            ('президент', "closeM();SET.kb=0;home('klu');G.u.conf=80;ACT.kAsk('med')"), ('ответ', "ACT.kQ('go')"), ('стройка', "ACT.kQ('end');ACT.kAsk('st',1);ACT.kQ('go');ACT.kQ('end');home('klu')"), ('стадион в стройке', "go('kst')"), ('аналитик', "home();while(!userFx())endDay();go('pre');ACT.kAn()")]


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)

        async def fresh(club='Arsenal', vp=TABLET, off=False):
            err = []; pg = await b.new_page(viewport=vp); watch(pg, err)
            if off: await pg.route('**/{klub,leto,telefon,baza,muzey,zadachi,centr,stadion,prolet}.js', lambda r: r.fulfill(status=200, content_type='text/javascript', body=''))
            await career(pg, url, club); return pg, err

        pg, err = await fresh('Fulham'); r = await pg.evaluate(SAME, min(YEARS, 3)); err += r.pop('err'); print('   ', r); ok &= report('клуб: без действий всё как раньше', err); await pg.close()
        for club in ('Arsenal', 'Fulham', 'Wrexham'):
            pg, err = await fresh(club); r = await pg.evaluate(CLUB); err += r.pop('err'); print('   ', club, r); ok &= report('клуб: ' + club, err); await pg.close()

        async def dev(club):
            pg, err = await fresh(club); r = await pg.evaluate(DEV, YEARS); await pg.close(); return club, r, err
        for club, r, err in await asyncio.gather(dev('Fulham'), dev('Wrexham')):
            err += r.pop('err') if YEARS > 3 else []; r.pop('err', 0); print('   ', club, r); ok &= report('клуб, полное развитие: ' + club, err)

        for club in ('Arsenal', 'Wrexham'):
            pg, err = await fresh(club); r = await pg.evaluate(LETO); err += r.pop('err'); print('   ', club, r); ok &= report('турне и сбор: ' + club, err); await pg.close()
        for w in ('ok', 'no', 'if'):
            pg, err = await fresh('Manchester United'); err += await pg.evaluate(TALK, w); ok &= report('просьба о стройке: ' + w, err); await pg.close()

        for name, vp in (('планшет', {'width': 1138, 'height': 712}), ('телефон', PHONE)):
            pg, err = await fresh('Manchester United', vp); d = os.path.join(OUT, 'klub'); os.makedirs(d, exist_ok=True)
            for n, js in [('предсезонка', "while(!psAsk())endDay();home('klu')"), ('выбор июля', "go('psi');ACT.psR()")] + SCREENS2:
                await pg.evaluate('()=>{' + js + '}'); await pg.wait_for_timeout(500)
                t = await pg.evaluate("()=>document.querySelector('#app').innerText")
                if any(x in t for x in ('undefined', 'NaN', '[object', 'null')): err.append(n + ': мусор в тексте')
                await pg.screenshot(path=os.path.join(d, f'{name}_{n}.jpg'), type='jpeg', quality=85)
            ok &= report('экраны, ' + name, err); await pg.close()

        async def live(off):
            pg, err = await fresh('Ajax', off=off); r = await pg.evaluate(LIVE, YEARS); await pg.close(); return r, err
        (a, ea), (c, ec) = await asyncio.gather(live(False), live(True)); err = ea + ec
        for k, t in (('gm', 'голов за матч'), ('avg', 'средний рейтинг'), ('inj', 'травм у нас'), ('bal', 'разгромов')):
            print('   ', t.ljust(18), 'без новых файлов', round(c['big' if k == 'bal' else k], 2), ' с ними', round(a['big' if k == 'bal' else k], 2))
        if abs(a['gm'] / c['gm'] - 1) > .03: err.append('голов за матч стало заметно иначе')
        if abs(a['avg'] / c['avg'] - 1) > .03: err.append('рейтинги сдвинулись')
        if a['n'] < YEARS: err.append('прожито сезонов: %d' % a['n'])
        print('    место в сохранении', a['kb'], 'КБ'); ok &= report(f'сезоны: {a["n"]}', err)
        await b.close()
    srv.shutdown(); return ok
run(main)
