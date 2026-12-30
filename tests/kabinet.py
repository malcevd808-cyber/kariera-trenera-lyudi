"""Кабинет президента. Все ответы всех разговоров: что обещано в подписи, то и случилось. Ультиматум до победы и до увольнения,
обещание места, частота вызовов за четыре сезона, старая карьера, выключенная настройка, вид без 3D на планшете и телефоне."""
from lib import *

JS = """async()=>{const bad=[],seen=[],add=x=>bad.length<20&&bad.push(x),trash=/undefined|NaN|null|\\[object|\\.\\.(?!\\.)|  /;
const S=JSON.stringify(G),reset=()=>{G=JSON.parse(S);idx();DLQ=[];NAV=[{s:'hub',a:{t:'main'}}]};
const star=()=>uc().sq.map(P).filter(p=>!p.loan).sort((a,b)=>b.o-a.o)[1];
const off=(fee,mx)=>{const p=star(),v=valueOf(p,G.d);const f=G.clubs.find(c=>c.i!==G.u.club&&c.r>uc().r+3&&c.sq.length<30)||G.clubs.find(c=>c.n==='Chelsea'&&c.i!==G.u.club)||G.clubs[1];const o={id:++G.mid,p:p.id,f:f.i,fee:Math.round(v*fee/1e5)*1e5,mx:v*mx,t:'buy',d:G.d,x:G.d+7,pt:2};G.offers=[o];return{k:'bid',o:o.id,p:p.id}};
const mk={bid:()=>off(1,1.1),bidhi:()=>off(1,1.5),bidno:()=>{const x=off(1,.6);return x},tl:()=>{const p=star();p.tl=1;return{k:'tl',p:p.id}},warn:()=>({k:'warn'}),fire:()=>{kbS().ul={n:7,p:4,m:5};kbSack('ul');return{k:'fire'}},fire2:()=>{G.u.sacked=2;return{k:'fire'}}};
for(const m in mk){const walk=(path)=>{ // проходит разговор по списку номеров ответов, даёт число ответов на последнем шаге
  reset();G.u.conf=50;const x=mk[m]();let n=x.k,t;for(let i=0;;i++){t=KBT[n](x);for(const s of [t.q,t.z||'',...t.a.map(a=>a.t)])if(trash.test(s))add(m+': мусор: '+s);if(i===path.length)return t.a.length;
   const c=uc(),p=x.p!=null?P(x.p):null,b={conf:G.u.conf,fans:G.u.fans,tb:c.tb,mor:p&&p.mor,club:p&&p.c,rep:G.u.rep,fee:x.o?kbO(x).fee:0},R=t.a[path[i]].f();
   if(R.r&&trash.test(R.r))add(m+': мусор: '+R.r);if(!R.r&&!R.n)add(m+' '+path+': пустой ответ');
   for(const [s,v] of R.e||[]){if(trash.test(s))add(m+': мусор: '+s);seen.push(s.replace(/[\\d€,]+.*/,''));const d=(s.match(/([+−])(\\d+)$/)||[]).slice(1),D=d.length?(d[0]==='+'?1:-1)*d[1]:0;
    if(s.startsWith('Руководство')){const q=G.u.conf-b.conf;if(Math.sign(q)!==Math.sign(D)||Math.abs(q-D)>Math.abs(D)*.45+.01)add(m+' '+path+': '+s+', а стало '+q)}
    if(s.startsWith('Болельщики')&&Math.abs(G.u.fans-b.fans-D)>.01)add(m+' '+path+': '+s+', а стало '+(G.u.fans-b.fans));
    if(s.startsWith('Мораль игрока')&&Math.abs(p.mor-b.mor-D)>.01&&p.mor<99)add(m+' '+path+': '+s);if(s.startsWith('Репутация')&&Math.abs(G.u.rep-b.rep-D)>.01)add(m+' '+path+': '+s);
    if(s.startsWith('Бюджет')){const q=uc().tb-b.tb,w=s.slice(8);if(money(q).replace('€','')!==w.replace('€',''))add(m+' '+path+': '+s+', а в бюджет пришло '+money(q))}}
   if(x.k==='bid'&&!R.n){const sold=P(x.p).c!==G.u.club,say=(R.e||[]).some(e=>e[0].startsWith('Бюджет'));if(sold!==say)add(m+' '+path+': продан '+sold+', сказано '+say);if(G.offers.some(o=>o.id===x.o))add(m+' '+path+': предложение осталось');if(sold&&!DLQ.length&&!G.tlog.some(z=>z.p===x.p))add('нет записи о сделке');if(R.e.some(e=>e[0].startsWith('Обещание'))&&!(G.u.kb.pm&&G.u.kb.pm.d>G.d))add('обещание не записано')}
   if(R.r&&!R.n)return 0;n=R.n||n;if(R.n&&!KBT[R.n])add('нет разговора '+R.n)}};
 const go=path=>{for(let r=0;r<4;r++){const n=walk(path);for(let i=0;i<n&&path.length<4;i++)go([...path,i])}};go([])}
// ультиматум: сдержал слово и не сдержал
const play=(s,n)=>{for(let i=0;i<n;){const f=userFx();if(f){fixTac();const r=quickSim(f),h=f.h===G.u.club;r.s=h?s.slice():[s[1],s[0]];delete r.p;applyResult(f,r);if(!isFr(f.k))i++}endDay();G.cer=[];if(G.u.sacked)return}};
reset();while(G.d<D(G.y,9,10)){const f=userFx();if(f){fixTac();applyResult(f,quickSim(f))}endDay()}G.u.kb=null;
const S2=JSON.stringify(G),r2=()=>{G=JSON.parse(S2);idx();DLQ=[]};
r2();G.u.conf=25;G.u.warn=0;endDay();let q=kbNext();if(!q||q.k!=='warn')add('последнее предупреждение не вызвало разговор');KBT.warn().a[0].f();G.u.kb.q=[];const need=G.u.kb.ul.n;if(!/Ультиматум: 0 из/.test(kbLine())||trash.test(kbLine()+kbGoals()))add('ультиматум не виден: '+kbLine());G.u.conf=1;play([2,0],5);endDay();
if(G.u.sacked)add('уволен, хотя выиграл пять матчей');if(G.u.kb.ul)add('ультиматум не закрыт');if(G.u.conf<44)add('доверие после ультиматума '+G.u.conf);if(!G.inbox.some(m=>m.t==='Ультиматум выполнен'))add('нет письма');
r2();G.u.conf=25;KBT.warn().a[0].f();play([0,1],5);endDay();if(!G.u.sacked)add('ультиматум сорван, а тренер на месте');const x=kbDue();if(!x||x.k!=='fire')add('нет прощания');else{const t=KBT.fire();if(!t.q.includes('0 очков')||!t.q.includes(''+need))add('прощание: '+t.q)}
G.u.kb.fd=G.d;if(kbDue())add('прощание второй раз');takeJob(G.jobs[0]);if(G.u.kb&&(G.u.kb.ul||G.u.kb.w))add('в новом клубе старый разговор');if(kbDue())add('в новом клубе сразу вызов');
r2();const o=off(1,1.1);KBT.bid(o).a[1].f();const pm=G.u.kb.pm;let c0;if(!pm)add('нет обещания');else{while(G.d<pm.d-1){const f=userFx();if(f){fixTac();applyResult(f,quickSim(f))}c0=G.u.conf;endDay();G.cer=[];G.u.conf=Math.max(G.u.conf,50)}G.u.kb.pm.t=40;c0=G.u.conf;endDay();if(!G.inbox.slice(0,9).some(m=>m.t==='Обещание выполнено'))add('обещание не проверено')}
r2();SET.kb=0;G.u.conf=25;G.u.warn=0;endDay();ACT.tl(star().id);if(kbDue()||(G.u.kb&&(G.u.kb.q||[]).length))add('настройка выключена, а президент зовёт');SET.kb=1;
reset();return{bad,seen:[...new Set(seen)]}}"""

FREQ = """years=>{const n={},end=D(G.y+years,7,1),bad=[];while(G.d<end){const f=userFx();if(f){fixTac();applyResult(f,quickSim(f))}endDay();if(!G.sum){G.cer=[];G.gal=null}G.sum=null;DLQ=[];
 if(G.u.sacked){n.sack=(n.sack||0)+1;const x=kbDue();if(!x)bad.push('уволен без разговора');G.u.sacked=0;G.u.conf=55;G.u.kb=null;continue}
 const x=kbNext();if(x){n[x.k]=(n[x.k]||0)+1;try{const t=KBT[x.k](x);t.a[x.k==='bid'?1:0].f()}catch(e){bad.push(x.k+': '+e.message)}G.u.kb.q=[];DLQ=[]}}return{n,bad}}"""

# экран въезжает сбоку: меряем, когда он встал на место
STILL = "Promise.race([Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>0))),new Promise(r=>setTimeout(r,3000))]).then(()=>0)"
BOX = """()=>{const o=[],H=innerHeight,W=innerWidth;for(const e of document.querySelectorAll('.prb>*,.pra button,.prr .b,.prr .ch,.prl,.prt,.kb-pt')){const r=e.getBoundingClientRect();if(!r.width)continue;const n=e.className||e.tagName;if(r.bottom>H+1||r.top<-1||r.right>W+1||r.left<-1)o.push(n+' за краем');if(e.tagName==='BUTTON'&&r.height<(W>1000?44:34))o.push(n+' низкая: '+Math.round(r.height))}
const b=document.querySelector('.prb').getBoundingClientRect(),t=document.querySelector('.prt').getBoundingClientRect(),l=document.querySelector('.prl').getBoundingClientRect();if(b.top<t.bottom-4&&b.height)o.push('ответы на шапке');if(l.right>b.left+2&&l.bottom>b.top)o.push('подпись на ответах');return[...new Set(o)]}"""


async def main():
    srv, url = serve(); err = []
    async with async_playwright() as p:
        b = await browser(p)
        for club in ('Arsenal', 'Wrexham'):
            pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, club)
            r = await pg.evaluate(JS); err += [club + ': ' + x for x in r['bad']]; print('   ', club, 'последствия:', ', '.join(r['seen'])); await pg.close()
        for club in ('Real Madrid', 'Brighton', 'Ajax'):
            pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, club)
            r = await pg.evaluate(FREQ, 4); err += [club + ': ' + x for x in r['bad']]; print('   ', club, 'за 4 сезона:', r['n'])
            if r['n'].get('bid', 0) > 8: err.append(f"{club}: разговоров о продаже {r['n']['bid']}")
            await pg.close()
        # весь разговор на экране, без 3D
        for nm, vp in (('планшет', TABLET), ('телефон', PHONE)):
            pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, 'Borussia Dortmund')
            for k, js in (('bid', "()=>{const p=uc().sq.map(P).sort((a,b)=>b.o-a.o)[0];G.offers=[{id:++G.mid,p:p.id,f:G.clubs.find(c=>c.n==='Paris Saint-Germain').i,fee:123e6,mx:2e8,t:'buy',d:G.d,x:G.d+7,pt:2}];kbS().q=[{k:'bid',o:G.mid,p:p.id}]}"), ('warn', "()=>{G.u.conf=22;kbS().q=[{k:'warn'}]}"), ('fire', "()=>{G.u.conf=1;kbSack('ul')}")):
                await pg.evaluate("()=>{SET.p3=0;G.pr=null}"); await pg.evaluate(js)
                if not await pg.evaluate('kbGo()'): err.append(k + ': не открылся'); continue
                for _ in range(60):
                    await pg.evaluate("KAB.wt&&KAB.wt()"); await pg.wait_for_timeout(60)
                    if await pg.query_selector('.pra'): break
                await pg.wait_for_timeout(250); await pg.evaluate(STILL); err += [f'{nm}, {k}: {x}' for x in await pg.evaluate(BOX)]; await pg.screenshot(path=os.path.join(OUT, f"kab_{'t' if vp is TABLET else 'p'}_{k}.jpg"), type='jpeg', quality=85)
                await pg.evaluate(f"ACT.kbA({0 if k != 'fire' else 1})")
                for _ in range(60):
                    await pg.evaluate("KAB.wt&&KAB.wt()"); await pg.wait_for_timeout(60)
                    if await pg.query_selector('.prr .b'): break
                await pg.wait_for_timeout(250); await pg.evaluate(STILL); err += [f'{nm}, {k}, ответ: {x}' for x in await pg.evaluate(BOX)]; await pg.screenshot(path=os.path.join(OUT, f"kab_{'t' if vp is TABLET else 'p'}_{k}2.jpg"), type='jpeg', quality=85)
                await pg.evaluate("ACT.kbN()"); await pg.wait_for_timeout(300); s = await pg.evaluate("cur().s")
                if s != {'bid': 'deal', 'warn': 'hub', 'fire': 'jobs'}[k]: err.append(f'{nm}, {k}: после разговора экран {s}')
                if k == 'warn':
                    await pg.evaluate("go('goals')"); t = await pg.evaluate("app().textContent")
                    if 'Вы обещали президенту' not in t: err.append('ультиматум не виден в целях')
            await pg.close()
        await b.close()
    srv.shutdown(); return report('кабинет президента', err)
run(main)
