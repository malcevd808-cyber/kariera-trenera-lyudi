"""Телефон: просьбы президенту, ответы, скаут, врач. Отчёт о юниоре: матчи одни и те же, моменты рисуются. База от первого лица:
во все комнаты можно войти, сквозь стены нельзя, просьба прямо на базе, после выхода видеокарта свободна. Снимки в tests/out/telefon."""
import os
from lib import *

DIR = os.path.join(OUT, 'telefon'); os.makedirs(DIR, exist_ok=True)

ASK = """async()=>{const E=[],R={};home();go('tel');let z=0;const run=()=>{clearTimeout(U.tt);U.tt=null;const f=U.tw;U.tw=null;f&&f()};
for(const how of ['ask','fact','prom'])for(const k of [...Object.keys(KEQ).map(k=>'eq.'+k),'up.med','st.0','sc.1','le.1','tb.1']){const q=tlReq(k);if(!q)continue;const T=tl(),c=uc();T.n=[];T.no={};T.q=[];T.pr=null;kl().eq={};kl().eo=[];kl().cd=null;kl().pj=[];
 G.u.conf=[80,62,45][z++%3];const b=[c.bal,c.tb];U.tq=k;tlSend(k,how);run();if(q.x||k==='tb.1'){if(!T.q.length)E.push(k+': нет ожидания');for(const x of T.q)x.r=G.d;tlDay(new Set())}
 let l=T.m.pz[T.m.pz.length-1],s='нет';if(l.a&&l.a.c){s='условие';ACT.tlY(1);run()}
 const d=[Math.round(b[0]-c.bal),Math.round(b[1]-c.tb)];if(d[0]||d[1])s=s==='условие'?s:'да';
 if(k[0]==='e'&&s==='да'&&(Math.abs(d[0]-q.c)>1||d[1]))E.push(k+' деньги '+d+' вместо '+q.c);if(k[0]==='e'&&s==='условие'&&Math.abs(d[0]+d[1]-q.c)>1)E.push(k+' пополам '+d+' вместо '+q.c);
 if(k==='tb.1'&&s==='да'&&d[1]>=0)E.push('деньги на игроков не пришли');R[s]=(R[s]||0)+1;c.bal=b[0];c.tb=b[1]}
for(const c in TLN)for(const m of tl().m[c])if(/undefined|NaN|null|\\[object/.test(m.t))E.push(m.t);
kl().eq=Object.fromEntries(Object.keys(KEQ).map(k=>[k,1]));R.eff=[kGrow(),kInj(),kDays(),kFit()].map(x=>+x.toFixed(2));kl().eq={};G.tl=undefined;tl();return {E,R}}"""

YOUTH = """async()=>{const E=[];for(const s of G.u.scouts){s.r='BRA';s.u=G.d+200}while(G.u.prosp.length<4){const f=userFx();if(f)simAuto(f);endDay();G.cer=null}
const L=[...G.u.prosp,...G.u.acad];let g=0;const rs=RS;for(const y of L){const a=JSON.stringify(ymL(y)),b=JSON.stringify(ymL(y));if(a!==b)E.push('матчи меняются');for(const m of ymL(y)){g+=m.go;if(!(m.mk>=4.8&&m.mk<=9.8)||/undefined|NaN/.test(a))E.push('матч '+m.mk);for(const e of m.E){const S=ymPlan(e,y.pos[0]);for(const t of [0,1,2,3,4])if(ymPt(S.ball,t).some(v=>!(v>=-.01&&v<=1.01)))E.push('мяч за полем '+e.k)}}}
if(RS!==rs)E.push('тронуты случайные числа игры');const y=G.u.prosp[0],er=y.er;ACT.yv(y.id);for(let i=0;i<80&&!(document.querySelector('#yvc')&&YV.t);i++)await new Promise(r=>setTimeout(r,100));if(!document.querySelector('#yvc')||!YV.t)E.push('момент не идёт');uc().tb+=1e6;ACT.yvS(y.id);await new Promise(r=>setTimeout(r,200));document.querySelector('.modal .u-bt.w,.modal .b.p,.modal [data-a^=ok],.modal button.pri')?.click();await new Promise(r=>setTimeout(r,200));return {E,n:L.length,goals:g,er:[er,y.er]}}"""

BASE = """()=>{const S=BZ.S,E=[],Q=[[0,.6]],V=new Set(['0,2']),R=new Set(),st=.3,near=new Set();while(Q.length){const [x,z]=Q.pop();R.add(S.room(x,z));for(const k in TRX.BZEQ){const [a,b]=S.place(k);if(Math.hypot(a-x,b-z)<4&&TRX.BZEQ[k][0]===S.room(x,z))near.add(k)}
for(const [a,b] of [[st,0],[-st,0],[0,st],[0,-st]]){const X=+(x+a).toFixed(2),Z=+(z+b).toFixed(2),k=X+','+Z;if(V.has(k)||!S.free1(X,Z))continue;V.add(k);Q.push([X,Z]);if(V.size>90000){E.push('вышли за стены');Q.length=0;break}}}
for(const r of Object.keys(BZN))if(!R.has(r))E.push('не войти: '+BZN[r]);for(const k in TRX.BZEQ)if(!near.has(k))E.push('не подойти: '+k);return {E,places:V.size,rooms:R.size}}"""


async def go(b, url, vp, nm):
    err = []; pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, 'Manchester United'); shot = lambda n: pg.screenshot(path=os.path.join(DIR, f'{nm}-{n}.jpg'), type='jpeg', quality=85)
    r = await pg.evaluate(ASK); err += r['E']; print('   ', nm, 'ответы', r['R'])
    await pg.evaluate("()=>{SET.dy=0}"); r = await pg.evaluate(YOUTH); err += r['E']; print('   ', nm, 'юниоры', r['n'], 'голы за 5 матчей', r['goals'], 'точность', r['er']); await shot('otchet')
    await pg.evaluate("()=>{closeM&&closeM();home();go('tel')}"); await pg.wait_for_timeout(400); await shot('telefon')
    await pg.evaluate("()=>{SET.bzh=1;kl().eq={mrt:1};ACT.bzGo()}")
    for _ in range(160):
        await pg.wait_for_timeout(500)
        if await pg.evaluate("()=>!!(BZ.S&&document.querySelector('#tkl.off'))"): break
    else: err.append('база не открылась')
    r = await pg.evaluate(BASE); err += r['E']; print('   ', nm, 'база: мест', r['places'], 'комнат', r['rooms'])
    await pg.evaluate("()=>Object.assign(BZ.S.p,{x:-5.6,z:-5,yaw:1.1,pit:0})"); await pg.wait_for_timeout(900); await shot('medpunkt')
    r = await pg.evaluate("async()=>{const c=[BZ.S.r.info.render.calls,BZ.S.r.info.render.triangles],k=document.querySelector('#bzc').innerText;uc().bal+=1e8;G.u.conf=95;tl().no={};ACT.bzA('eq.cryo');await new Promise(r=>setTimeout(r,150));ACT.uCh(1);await new Promise(r=>setTimeout(r,300));return {c,k,eo:(kl().eo||[]).map(x=>x.k),say:document.querySelector('#bzc').innerText,s:!!BZ.S}}")
    if 'cryo' not in r['eo'] or not r['s'] or 'Президент' not in r['say']: err.append(f'просьба на базе: {r}')
    if r['c'][0] > 160 or r['c'][1] > 280000: err.append(f"тяжёлая сцена {r['c']}")
    print('   ', nm, 'вызовы и треугольники', r['c'], '|', r['k'].replace('\n', ' / '))
    await pg.evaluate('back()'); await pg.wait_for_timeout(400)
    if await pg.evaluate("()=>!!BZ.S"): err.append('сцена не закрылась')
    await pg.close(); return report('телефон, юниоры, база: ' + nm, err)


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for vp, nm in ((TABLET, 'planshet'), (PHONE, 'telefon')): ok &= await go(b, url, vp, nm)
        await b.close()
    srv.shutdown(); return ok
run(main)
