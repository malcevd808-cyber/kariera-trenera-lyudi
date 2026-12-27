"""Карточки сделок: каждый путь заканчивается своей карточкой, бюджет на ней сходится до евро, «Назад» ничего не задваивает."""
from lib import *

PREP = """()=>{SET.p3=0;SET.snd=0;window.R={};const c=uc();c.tb=4e8;
// лимит зарплат не должен мешать проверке
wageCap=()=>1e10;G.d=D(G.y,7,20);G.offers=[];DLQ=[];
window.oth=(f,n=0)=>G.pl.filter(p=>p&&p.c!=null&&p.c!==G.u.club&&!p.loan&&!p.pre&&f(p))[n];
window.offer=(p,t='buy',fee=2e7)=>{const b=G.clubs.find(x=>x.i!==G.u.club&&x.sq.length<30);p.mor=60;const id=9e6+Math.floor(Math.random()*1e5);G.offers.push({id,p:p.id,f:b.i,fee,t,mx:fee*1.3,pt:2,x:G.d+5});return id};
window.bnch=n=>uc().sq.map(P).filter(p=>!p.loan).sort((a,b)=>a.o-b.o)[n];
// покупка через экран переговоров: клуб согласен, осталось предложить контракт
window.talk=(p,deal,x={})=>{NG={t:deal?'buy':'free',p:p.id,pat:4,st:'player',log:[],want:wantOf(p),deal,...x};ngP();ngGo();NG.w=NG.want.w*2;NG.y=NG.want.y;NG.role=NG.want.role;NG.b=NG.want.b*2+1e5;ACT.ngPl()}}"""

# имя, что сделать, что написано на карточке, куда возвращаемся
WAYS = [
    ('покупка', "()=>{go('pl',{id:(window.q=oth(p=>p.o<uc().r-1&&p.o>uc().r-6,2)).id});talk(q,{fee:12345678})}", 'Куплен', 'pl'),
    ('рассрочка', "()=>{window.q=oth(p=>p.o<uc().r-1&&p.o>uc().r-6,5);talk(q,{fee:2e7,ins:1})}", 'Куплен', 'hub'),
    ('обмен', "()=>{window.q=oth(p=>p.o<uc().r-1&&p.o>uc().r-6,8);talk(q,{fee:3e6,swap:bnch(3).id})}", 'Куплен', 'hub'),
    ('свободный агент', "()=>{window.q=oth(p=>p.o<uc().r-2&&p.o>uc().r-9,11);dropPl(q);G.fa.includes(q.id)||G.fa.push(q.id);talk(q,null)}", 'Подписан', 'hub'),
    ('выкуп', "()=>{window.q=oth(p=>p.o<uc().r-1&&p.o>uc().r-6,14);(G.bb=G.bb||[]).push({p:q.id,v:5e6,u:G.d+90});const w=wantOf;ACT.bbk(q.id);NG.w=NG.want.w*2;NG.y=NG.want.y;NG.role=NG.want.role;NG.b=NG.want.b*2;ACT.ngPl()}", 'Выкуплен', 'hub'),
    ('аренда к нам', "()=>{window.q=oth(p=>rankIn(p)>16&&p.o<=uc().r,3);q.ll=1;ACT.loan(q.id)}", 'Взят в аренду', 'hub'),
    ('продажа', "()=>{window.q=bnch(5);go('offers');ACT.ofY(offer(q));ACT.cfOk()}", 'Продан', 'offers'),
    ('торг', "()=>{window.q=bnch(5);const i=offer(q);ACT.ofC(i);ACT.cv=2.3e7;ACT.ofCo(i)}", 'Продан', 'hub'),
    ('продажа с выкупом', "()=>{window.q=bnch(5);ACT.ofB(offer(q));ACT.cfOk()}", 'Продан', 'hub'),
    ('в аренду от нас', "()=>{window.q=bnch(2);ACT.ofY(offer(q,'loan',0));ACT.cfOk()}", 'Отдан в аренду', 'hub'),
    ('предконтракт', "()=>{window.q=oth(p=>p.o<uc().r-3&&p.o>uc().r-9,20);const f=interest;interest=()=>90;ACT.prec(q.id);ACT.cfOk();interest=f}", 'Предконтракт', 'hub'),
    ('академия', "()=>{const y=G.u.acad[0]||(G.u.prosp&&G.u.prosp[0]);if(!G.u.acad.length)G.u.acad.push(y);const n=G.pl.length;ACT.acP(y.id);window.q=G.pl[G.pl.length-1]}", 'Переведён в основу', 'hub'),
    ('директор', "()=>{window.q=oth(p=>p.o<uc().r-2&&p.o>uc().r-6&&rankIn(p)>5,30);const f=interest;interest=()=>90;const s=G.offers.length;G.dg=[{p:q.id,d:G.d+1}];ADV.on=true;const b=G.mid;G.d++;dgDay();stopWhy(b);interest=f}", 'Куплен', 'hub'),
]


async def main():
    srv, url = serve(); err = []; ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for vp in (TABLET, PHONE):
            pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, 'Arsenal'); await pg.evaluate(PREP)
            for nm, js, label, to in WAYS:
                await pg.evaluate("()=>{closeM();home();window.T0=uc().tb;window.H0=0}"); await pg.evaluate(js)
                r = await pg.evaluate("""()=>{const a=cur(),t=s=>($(s)||{}).textContent||'',d=a.a.d||{};return{s:a.s,l:t('.dc-m>span'),v:$('#dcB')?+$('#dcB').dataset.v:null,tb:uc().tb,t0:T0,d:t('.dc-b em'),b0:d.b0,q:$$q(),nt:t('.dc-m p'),sum:t('.dc-m strong'),
                 out:[...document.querySelectorAll('.dc-m h1,.dc-m p,.dc-m strong,.dc-b,.dc-q')].filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+1}).map(e=>e.className||e.tagName)}
                 function $$q(){return document.querySelectorAll('.dc-q').length}}""")
                bad = []
                if r['s'] != 'deal': bad.append('нет карточки, экран ' + r['s'])
                if r['l'] != label: bad.append(f"подпись «{r['l']}» вместо «{label}»")
                if label != 'Переведён в основу' and (r['v'] != r['tb'] or r['b0'] != r['t0']): bad.append(f"бюджет: на карточке {r['b0']} → {r['v']}, в игре {r['t0']} → {r['tb']}")
                if r['q'] < 2: bad.append(f"реплик {r['q']}")
                if r['out']: bad.append('не помещается: ' + ', '.join(r['out']))
                # «Назад» дважды подряд: второе нажатие не должно ничего повторить
                z = await pg.evaluate("()=>{const t=uc().tb,n=uc().sq.length;back();const s=cur().s,k=NAV.some(x=>x.s==='deal'||x.s==='neg');return{s,k,same:t===uc().tb&&n===uc().sq.length,dup:new Set(uc().sq).size!==uc().sq.length||G.clubs.filter(c=>c.sq.includes(q.id)).length>1,left:DLQ.length}}")
                if z['s'] != to: bad.append(f"вернулись на {z['s']} вместо {to}")
                if z['k'] or not z['same'] or z['dup'] or z['left']: bad.append(f'после закрытия: {z}')
                print('   ', 'OK ' if not bad else 'НЕТ', nm, r['sum'], r['d'], '|', r['nt']); err += [nm + ': ' + x for x in bad]
            # карточка закрывается сама
            await pg.evaluate("()=>{home();talk(oth(p=>p.o<uc().r-1&&p.o>uc().r-6,40),{fee:1e6})}"); await pg.wait_for_timeout(9600)
            for _ in range(12):  # без видеокарты сцена грузится дольше
                if await pg.evaluate("cur().s") == 'hub': break
                await pg.wait_for_timeout(1000)
            if await pg.evaluate("cur().s") != 'hub': err.append('карточка не закрылась сама')
            # выключенные карточки: всё как раньше
            s = await pg.evaluate("()=>{SET.dc=0;home();talk(oth(p=>p.o<uc().r-1&&p.o>uc().r-6,44),{fee:1e6});const r=[cur().s,NG.st,DLQ.length];SET.dc=1;return r}")
            if s != ['neg', 'done', 0]: err.append(f'карточки выключены: {s}')
            # при перемотке карточек нет, сделка видна в итоге
            s = await pg.evaluate("()=>{home();SK={on:1};window.q=oth(p=>p.o<uc().r-1&&p.o>uc().r-6,48);finishBuy({p:q.id,deal:{fee:1e6}},{w:1e4,y:2,role:1,b:0});SK=null;return[DLQ.length,G.tlog[0].p===q.id]}")
            if s != [0, True]: err.append(f'перемотка: {s}')
            await pg.close()
        # реплики: их много, подряд не повторяются
        pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, 'Arsenal'); await pg.evaluate(PREP)
        r = await pg.evaluate("""()=>{const n=Object.values(DCF).reduce((s,x)=>s+x[2].length,0);let rep=0,few=0,L=[];for(let i=0;i<60;i++){const p=oth(p=>p.o>66,i*7),x=dlPre(p),o={k:'buy',f:{...x.f,k:'buy',in:true,buy:true,fee:2e7,q:.7+Math.random(),b0:1e8,no:1+i%30}};const q=dcFans(o).map(z=>z.t);if(q.length<3)few++;if(q.some(t=>L.includes(t)))rep++;L=q.concat(L).slice(0,6)}return{n,rep,few}}""")
        print('    реплик всего', r['n'], 'повторов в соседних карточках', r['rep'], 'карточек, где меньше трёх', r['few'])
        if r['n'] < 60 or r['rep'] > 0 or r['few'] > 6: err.append(f'реплики: {r}')
        await b.close()
    srv.shutdown(); return report('карточки сделок', err)
run(main)
