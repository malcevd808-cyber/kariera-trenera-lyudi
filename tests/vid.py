"""Все экраны: на месте ли кнопки старого вида (их список в vid_old.json), помещается ли текст, работают ли касания и геймпад, быстро ли открывается.
Снимки в tests/out/vid. Новый экран добавляется в SCR."""
import json, os
from lib import *

# главное меню: карьера на время убирается, её возвращает check
MENU = "window.GG=G;G=null;applyTheme();SET.me=1;for(let i=1;i<3;i++)METAS[i]={slot:i,at:i,ab:'WOL',c1:'#FDB913',c2:'#231F20',pat:'n',lg:'ENG1',nm:'Александр Константинопольский',club:'Wolverhampton Wanderers',k0:'Wolverhampton Wanderers',pos:6,d:D(2026,12,9),y:2026};NAV=[{s:'menu',a:{}}];"
# итоги сезона без самого сезона
SUM = "const T=G.clubs.filter(c=>LG[c.lg]),q=i=>({n:P(T[i].sq[0]).n,c:T[i].i,g:31,a:9,r:7.9,m:44,v:[27-i]});G.sum={y:G.y,c:uc().i,lg:uc().lg,pos:5,tr:['UCL'],goals:G.u.goals.map((g,i)=>({x:g.x,ok:i%2})),my:q(0),poy:[q(1),q(9),q(20)],gs:[q(2),q(5),q(8)],ch:Object.fromEntries([...Object.keys(EUR),...Object.keys(LG).filter(k=>LG[k].t===1),...Object.keys(CTRY).map(c=>'CUP_'+c)].map((k,i)=>[k,T[i*3].i])),up:[30,31,32].map(i=>T[i].i),dn:[3,4,5].map(i=>T[i].i)};NAV=[{s:'sum',a:{}}];"
# имя, как открыть, чем в новом виде заменены старые действия
SCR = [('centr', "home()", {'go:pl': 'uRow:sq'}),
       ('matchday', "while(!userFx())endDay();G.cer=null;home()", {}),  # остальные экраны смотрим в день матча
       ('squad', "home();go('squad')", {'go:pl': 'uRow:sq'}),
       ('squad_stat', "home();SQ.t='sta';go('squad')", {'go:pl': 'uRow:sq'}),
       ('squad_attr', "home();SQ.t='at';go('squad')", {'go:pl': 'uRow:sq'}),
       ('squad_fin', "home();SQ.t='fin';go('squad')", {'go:pl': 'uRow:sq'}),
       ('trans', "home('tr')", {}),
       ('own', "U.pt='ob';home();go('pl',{id:uc().sq[0]})", {}),
       ('own_ra', "U.pt='ra';home();go('pl',{id:uc().sq[0]})", {}),
       ('own_ca', "U.pt='ca';home();go('pl',{id:uc().sq[0]})", {}),
       ('own_co', "U.pt='co';home();go('pl',{id:uc().sq[0]})", {}),
       ('alien', "U.pt='ob';home();go('pl',{id:G.pl.filter(p=>p&&p.c!=null&&p.c!==uc().i).sort((a,b)=>b.o-a.o)[3].id})", {}),
       ('search', "SF={q:'',pos:'',age:45,o:60,v:0,lg:'',s:'o',fr:0};home();go('search')", {'go:pl': 'uRow:sr', 'select': 'uSl'}),
       ('short', "G.short=G.pl.filter(p=>p&&p.c!=null&&p.c!==uc().i).sort((a,b)=>b.o-a.o).slice(3,9).map(p=>p.id);home();go('short')", {'go:pl': 'uRow:sr'}),
       ('listed', "uc().sq.slice(3,6).forEach(i=>P(i).tl=1);home();go('listed')", {'go:pl': 'uRow:sr'}),
       ('tlog', "home();go('tlog')", {'go:pl': 'uRow:tg'}),
       ('offers', "G.offers=[3,8,12].map((n,i)=>({id:900+i,p:uc().sq[n],f:G.clubs.filter(c=>c.i!==uc().i)[i*7].i,t:i===1?'loan':'buy',fee:45e6,x:G.d+5}));home();go('offers')", {'go:pl': 'uRow:of'}),
       ('neg', "G.offers=[];home();const p=G.pl.filter(p=>p&&p.c!=null&&p.c!==uc().i).sort((a,b)=>b.o-a.o)[30];NG={t:'buy',p:p.id,pat:3,st:'club',ask:62e6,log:[{x:'Рассчитываем получить около €62 млн.'},{u:1,x:'Предлагаем €50 млн.'}],fee:52e6,pct:10};go('neg')", {'select': 'uSl'}),
       ('renew', "home();ACT.renew(uc().sq[6])", {'select': 'uSl'}),
       ('team', "home('team')", {}),
       ('tac', "home();TX=null;go('tac')", {}),
       ('tac_sel', "home();TX=null;go('tac');ACT.txT('x5')", {'go:pl': 'uTxP'}),
       ('tac_form', "home();TX=null;go('tac');ACT.txTab('form')", {}),
       ('tac_ins', "home();TX=null;go('tac');ACT.txTab('ins')", {}),
       ('tac_role', "home();TX=null;go('tac');ACT.txTab('role')", {'select': 'uSl'}),
       ('train', "home();go('train')", {'go:pl': 'uRow:trn', 'select': 'uSl'}),
       ('med', "uc().sq.slice(2,5).forEach((i,n)=>P(i).inj={n:INJ[n+1][0],u:G.d+9+n*20});home();go('med')", {'go:pl': 'uRow:med'}),
       ('acad', "U.ac='ac';home();go('acad')", {}),
       ('acad_pr', "if(!G.u.prosp.length)for(let i=0;i<4;i++){const y=prospect('BRA',4);y.x=G.d+30+i;G.u.prosp.push(y)};U.ac='pr';home();go('acad')", {}),
       ('acad_sc', "U.ac='sc';G.u.scouts=[{n:'Maximilian Hohenstein',l:4,r:'BRA',u:G.d+63},{n:'Paul Reid',l:2,r:null,u:0}];home();go('acad')", {'scG': 'uScG'}),
       ('sea', "home('sea')", {}),
       ('off', "home('off')", {}),
       ('tables', "U.tk=0;home();go('tables',{id:uc().lg})", {'rp': 'uCo', 'go:club': 'uRow:tb'}),
       ('cups', "home();go('cups',{id:'CUP_'+LG[uc().lg].c})", {'rp': 'uCo', 'fxI': 'uRow:cu', 'go:stats': 'uCo'}),
       ('stats', "STK=0;home();go('stats',{id:uc().lg})", {'rp': 'uCo', 'go:pl': 'uRow:st'}),
       ('cal', "U.cd=null;U.cb=0;home();go('cal')", {'fxI': 'uCd', 'calM': 'uCalM', 'skD': 'uCd'}),
       ('club', "home();go('club',{id:table(uc().lg).find(x=>x.c!==uc().i).c})", {'go:pl': 'uRow:cl'}),
       ('mgrs', "U.mk=0;home();go('mgrs')", {'go:club': 'uRow:mg', 'select': 'uSl'}),
       ('awards', "home();go('awards')", {'rp': 'uCo', 'go:pl': 'uRow:aw'}),
       ('tow', "home();go('tow')", {'rp': 'uCo'}),
       ('goals', "home();go('goals')", {}),
       ('fin', "home();go('fin')", {}),
       ('mgr', "U.mg='ca';home();go('mgr')", {}),
       ('jobsm', "G.jl={d:G.d,l:G.clubs.filter(c=>LG[c.lg]).slice(30,36).map(c=>c.i)};home();go('jobsm')", {}),
       ('inbox', "home();go('inbox')", {'im': 'uRow:in'}),
       ('menu', MENU + 'render()', {}),
       ('saves', MENU + "go('saves')", {}),
       ('newc', MENU + "NC.lg='ENG1';go('newc')", {'ncL': 'uSl', 'ncC': 'uRow:nc', 'ncD': 'uSl', 'select': 'uSl'}),
       ('chal', MENU + "go('chal')", {'chP': 'uRow:ch', 'chG': 'uSl'}),
       ('chc', "CP={u:2,l:table('ENG1').slice(3,12).map(x=>x.c),id:'ny'};NAV=[{s:'menu',a:{}},{s:'chc',a:{}}];render()", {}),
       ('che', "G.ch={id:'min',y:G.y,r:1,c:G.u.club};NAV=[{s:'che',a:{}}];render()", {}),
       ('set', "G.ch=null;uStT='g';home();go('set')", {}),
       ('set_m', "uStT='m';home();go('set')", {}),
       ('music', "MUS.sync=()=>0;MUS.L=[['Очень длинное название песни про футбол и лето','Somebody Famous','UCL'],['Track','','']].map((x,i)=>({id:'t'+i,n:x[0],a:x[1],s:200,k:x[2],d:new Blob([])}));uMuT='l';home();go('music')", {}),
       ('music_s', "uMuT='s';home();go('music')", {}),
       ('look', "home();go('look')", {}),
       ('photos', "home();go('photos')", {'rp': 'uDb'}),
       ('nophoto', "home();go('nophoto')", {'rp': 'uDb', 'select': 'uSl'}),
       ('trph', "home();go('trph')", {'rp': 'uDb', 'trOne': 'uRow:tk5'}),
       ('data', "home();go('data')", {'rp': 'uDb'}),
       ('edit', "home();go('edit')", {'select': 'uSl', 'edC': 'uRow:ed', 'crOne': 'uEdE', 'edCl': 'uEdC'}),
       ('edp', "home();ACT.editP(uc().sq[0])", {'select': 'uSl'}),
       ('skip', "home();go('skip')", {}),
       ('dl', "G.dl=null;home();go('dl');ACT.dlN(3)", {}),
       ('pre', "home();go('pre')", {}),
       ('match', "SET.intro=0;home();go('pre');ACT.play();MV.panel('stat')", {}),
       ('match_t', "MV.panel('tac')", {}),
       ('brk', "MV.m.brk='ht';MV.ov=0;MV.brk()", {}),
       ('pks', "MV.m.brk=0;MV.m.p=[4,3];MV.m.pks=[0,1,0,1,0,1].map((i,n)=>({i,ok:n%3!==2,n:MV.m.team(i)[n].nm}));MV.end()", {}),
       ('post', "cancelAnimationFrame(MV.raf);MV.m=null;const f=userFx();NAV=[{s:'hub',a:{t:'main'}},{s:'post',a:{f:f.id,r:quickSim(f)}}];render()", {}),
       ('post_s', "ACT.uPsT('s')", {}),
       ('post_r', "ACT.uPsT('r')", {}),
       ('sum', SUM + "render()", {}),
       ('sum_b', "ACT.uSmT('b')", {}),
       ('sum_w', "ACT.uSmT('w')", {}),
       ('sum_m', "ACT.uSmT('m')", {}),
       ('cer', "G.sum=null;SET.p3=0;G.cer=['UCL'];G.cy=G.y;NAV=[{s:'cer',a:{}}];render()", {})]
ACTS = """()=>[...new Set([...document.querySelectorAll('#app [data-a],#app [data-c]')].map(e=>{const k=(e.dataset.a||'select:'+e.dataset.c).split(':');
return k[0]==='go'||k[0]==='tab'||k[0]==='sqF'||k[0]==='sqS'||k[0]==='uRow'?k.slice(0,2).join(':'):k[0]}))]"""
# текст, который не поместился, и кнопки меньше 44 точек
FIT = """()=>{const o=[],V=e=>{const r=e.getBoundingClientRect();return r.width&&r.right>0&&r.left<innerWidth?r:null},n=e=>(e.className+' «'+e.innerText.trim().slice(0,40)+'»');
document.querySelectorAll('.ux .wd,.ux .u-cm,.ux .u-nx,.ux .u-hd,.ux .u-tb,.ux .u-bs,.ux .u-ft,.ux .u-nm .ell,.ux .u-id .m,.ux .u-ps,.ux .u-rh button,.ux .u-tl .ell,.ux .u-bt').forEach(e=>{
if(V(e)&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')o.push('не помещается '+n(e))});
document.querySelectorAll('.ux .u-rw .c').forEach(e=>{const r=document.createRange();r.selectNodeContents(e);if(V(e)&&r.getBoundingClientRect().width>e.getBoundingClientRect().width+7)o.push('число шире столбца '+n(e))});
document.querySelectorAll('.ux button').forEach(e=>{const r=V(e);if(r&&r.height<43.5&&!e.closest('.u-rh,.u-qi'))o.push('мелкая кнопка '+Math.round(r.height)+' '+n(e));if(r&&r.right>innerWidth+1&&!e.closest('.u-pg,.u-pz'))o.push('за краем '+n(e))});
if(document.querySelector('.ux select,.ux input[type=checkbox]'))o.push('системный список');
const h=document.querySelector('.u-sq>.u-hr canvas'),i=document.querySelector('.u-sd .u-id');if(h&&i){const a=h.getBoundingClientRect(),b=i.getBoundingClientRect(),d=a.top+a.height*.57-b.top;if(d>3)o.push('текст заходит на лицо на '+Math.round(d))}return o.slice(0,6)}"""
# до первого кадра экрана, до появления крупного игрока, самая длинная пауза, когда игра не отвечает на касание
OPEN = """async js=>{const t=performance.now();(0,eval)(js);await new Promise(r=>requestAnimationFrame(()=>{document.body.offsetHeight;r()}));const a=performance.now()-t;const c=new MessageChannel();let l=performance.now(),m=0,h=0;
const H=()=>[...document.querySelectorAll('.u-hr')].some(e=>e.children.length)||!document.querySelector('.u-hr');
while(performance.now()-t<700||(!h&&performance.now()-t<4000)){await new Promise(r=>{c.port1.onmessage=r;c.port2.postMessage(0)});const n=performance.now();m=Math.max(m,n-l);l=n;if(!h&&H())h=n-t}return[a,h,m].map(Math.round)}"""


ONLY = [x for x in os.environ.get('ONLY', '').split(',') if x]  # ONLY=search,neg: только эти экраны, ONLY=speed: только скорость
on = lambda n: not ONLY or n.split('_')[0] in ONLY or n in ONLY


async def check(b, url, name, vp, club):
    err = []; pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, club); d = os.path.join(OUT, 'vid', name); os.makedirs(d, exist_ok=True)
    ev = pg.evaluate
    # длинные названия и имена
    await ev("()=>{prS().nw=0;while(G.d<D(G.y,9,20)){const u=userFx();if(u)simAuto(u);endDay()}G.cer=null;const f=nextFx(uc().i,G.d);C(f.h===uc().i?f.a:f.h).n='Wolverhampton Wanderers';P(uc().sq[1]).n='Ainsley Maitland-Niles'}")
    old = json.load(open(os.path.join(ROOT, 'tests', 'vid_old.json'), encoding='utf-8'))[name]; now, al = {}, {}
    for n, js, q in SCR:
        k = n.split('_')[0]; al.setdefault(k, {}).update(q)  # вкладки одного экрана сверяются вместе
        if not on(n): continue
        await ev("()=>{U.pg=0;U.sel={};if(window.GG){G=GG;GG=null;applyTheme()}}"); await ev(f"()=>{{{js}}}"); await pg.wait_for_timeout(600); now.setdefault(k, set()).update(await ev(ACTS))
        err += [f'{n}: {x}' for x in await ev(FIT)]
        await pg.screenshot(path=os.path.join(d, n + '.jpg'), type='jpeg', quality=88)
    for k in now:
        lost = [a for a in old.get(k, []) if a not in now[k] and al[k].get(a) not in now[k]]
        if lost: err.append(f'{k}: пропали действия {sorted(lost)}')

    if ONLY: ok = report('экраны ' + name, err); await pg.close(); return ok

    def need(ok, what):
        if not ok: err.append('не работает: ' + what)
    # карточки листаются
    await ev("()=>{home();const g=$('.u-pg');g.scrollTo({left:g.clientWidth*2,behavior:'instant'})}"); await pg.wait_for_timeout(200); need(await ev("()=>U.pg===2&&$$on()===2".replace('$$on()', "[...document.querySelectorAll('.u-dt i')].findIndex(e=>e.classList.contains('on'))")), 'карточки центра')
    # расчёт дней обновляет только левую колонку
    r = await ev("""async()=>{while(userFx()){simAuto(userFx());endDay()}G.cer=null;home();const g=$('.u-pg'),d=G.d;ACT.adv();const one=$('.u-pg')===g,b=!!$('[data-a=advStop]');
for(let i=0;i<60&&ADV.on&&G.d<d+1;i++)await new Promise(r=>setTimeout(r,50));if(ADV.on)ACT.advStop();return{one,b,go:G.d>d}}"""); need(r['b'] and r['go'], f'расчёт дней {r}')
    # первое касание выбирает, второе открывает профиль
    await ev("()=>{ADV.on=false;G.cer=null;SQ={f:'all',s:'pos'};U.sel={};home();go('squad')}"); await pg.wait_for_timeout(300)
    rows = pg.locator('.u-sl .u-rw'); a = await ev('()=>U.sel.sq'); await rows.nth(2).click(); await pg.wait_for_timeout(350)
    r = await ev("()=>({s:U.sel.sq,scr:cur().s,on:document.querySelectorAll('.u-sl .u-rw.on').length,hl:Math.abs($('.u-sl .u-hl').getBoundingClientRect().top-$('.u-sl .u-rw.on').getBoundingClientRect().top)<2,hero:$('#uHr').children.length,p:$('#uHr').dataset.p})")
    need(r['s'] != a and r['scr'] == 'squad' and r['on'] == 1 and r['hl'] and r['hero'] == 1 and r['p'] == str(r['s']), f'выбор строки {r}')
    await rows.nth(2).click(); await pg.wait_for_timeout(200); need(await ev("()=>cur().s==='pl'&&cur().a.id===U.sel.sq"), 'второе касание'); await ev('()=>back()'); await pg.wait_for_timeout(250)
    need(await ev("()=>cur().s==='squad'&&document.querySelectorAll('.u-sl .u-rw.on').length===1"), 'возврат из профиля')
    # буквы только с геймпадом, фокус выбирает, A открывает действия
    vis = "()=>getComputedStyle($('.u-ft i')).display!=='none'"; need(not await ev(vis), 'без геймпада букв нет')
    await ev("()=>NFO.set($('.u-sl .u-rw.on'))"); a = await ev('()=>U.sel.sq'); await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(250); need(await ev(vis) and await ev('()=>U.sel.sq') != a, 'выбор с геймпада')
    await pg.screenshot(path=os.path.join(d, 'pad.jpg'), type='jpeg', quality=88)
    await pg.keyboard.press('Enter'); await pg.wait_for_timeout(250); need(await ev("()=>document.querySelectorAll('.u-md .u-op').length>=2"), 'список действий'); await pg.screenshot(path=os.path.join(d, 'acts.jpg'), type='jpeg', quality=88)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100); need(await ev("()=>!$('.modal')&&cur().s==='squad'"), 'закрытие списка')
    await ev('()=>ACT.uSqO()'); await pg.wait_for_timeout(200); await pg.locator('.u-op').nth(1).click(); await pg.wait_for_timeout(200); need(await ev("()=>uSqS()==='f'&&!$('.modal')&&!NFO.on"), 'сортировка')
    # действие со списка: на продажу и обратно, расторжение оставляет на экране состава
    r = await ev("()=>{const p=P(U.sel.sq);ACT.tl(p.id);const x=$('.u-sl .u-rw.on .u-nm').innerText,a=p.tl===1&&/прода|ещё/.test(x);ACT.tl(p.id);const n=uc().sq.length;ACT.rel(p.id);ACT.cfOk();return{ok:a&&uc().sq.length===n-1&&cur().s==='squad'&&U.sel.sq!==p.id,x,tl:p.tl,inj:!!inj(p),loan:!!p.loan,d:uc().sq.length-n,s:cur().s}}"); need(r['ok'], f'действия с игроком {r}'); print('   ', name, r)
    ok = report('экраны ' + name, err); await pg.close(); return ok


async def speed(b, url):
    """Скорость меряется отдельно от остального, в чёткости Pad 5. Первое число: первое открытие, второе: повторное."""
    err = []; pg = await b.new_page(viewport=TABLET, device_scale_factor=2); await career(pg, url, 'Arsenal'); await pg.wait_for_timeout(1500); ms = {}
    for t in (0, 1):
        for n, js in (('центр', "home()"), ('состав', "SQ.t='st';go('squad')"), ('статистика', "ACT.uSqT('sta')"), ('другой игрок', "uPickRow('sq',uSquadL()[%d].id)" % (3 + t)), ('профиль', "U.pt='ob';go('pl',{id:uSquadL()[5].id})"), ('трансферы', "home('tr')"), ('поиск', "go('search')"), ('чужой игрок', "uPickRow('sr',doSearch()[1][%d].id)" % (2 + t)), ('переходы', "home();go('tlog')")): ms.setdefault(n, []).append(await pg.evaluate(OPEN, js))
    print('    экран, игрок, самая длинная пауза, мс:', ms)
    err += [f'{n}: открывается {x[0]} мс' for n, v in ms.items() for x in v if x[0] > 200]; await pg.close(); return report('скорость экранов', err)


async def main():
    srv, url = serve()
    async with async_playwright() as p:
        b = await browser(p); r = ([] if ONLY and ONLY != ['speed'] else [await speed(b, url)]) + await asyncio.gather(*([] if ONLY == ['speed'] else [check(b, url, 'tablet', TABLET, 'Real Madrid'), check(b, url, 'phone', PHONE, 'Manchester United')])); await b.close()
    srv.shutdown(); return all(r)
run(main)
