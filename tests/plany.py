"""Шесть планов у доски против обычной игры: ни один не должен быть всегда лучшим. Не входит в npm test. Аргумент: матчей на план."""
import sys
from lib import *

JS = """async([N,seed])=>{Math.random=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(seed);while(!(mo(G.d)===10&&dm(G.d)>2)){const f=userFx();if(f)simAuto(f);endDay()}G.cer=null;
const L=G.fx.filter(f=>!f.s&&['ENG1','ESP1','ITA1','GER1','FRA1'].includes(f.k)&&Math.abs(C(f.h).r-C(f.a).r)<4).sort((a,b)=>hash('q'+a.id+seed)-hash('q'+b.id+seed)).slice(0,N);
const R=[];for(const p of TKP){const o={n:0,gf:0,ga:0,p:0,q:0,qf:0,qa:0};for(const [k,f] of L.entries()){const i=k%2,T=[tacOf(f.h),tacOf(f.a)].map(t=>JSON.parse(JSON.stringify(t)));TKK.forEach((x,n)=>T[i][x]=p[1][n]);
const m=new Match(f,T,{user:i,len:MTD}),r=m.run(),a=r.s[i],b=r.s[1-i];o.n++;o.gf+=a;o.ga+=b;o.p+=a>b?3:a===b?1:0;
const t0=tacOf;tacOf=c=>c===f.h?T[0]:c===f.a?T[1]:t0(c);for(let z=0;z<40;z++){const s=quickSim(f).s,a=s[i],b=s[1-i];o.qf+=a/40;o.qa+=b/40;o.q+=(a>b?3:a===b?1:0)/40}tacOf=t0}R.push([p[0],...['p','gf','ga','q','qf','qa'].map(k=>+(o[k]/o.n).toFixed(2))])}return R}"""


async def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 120; srv, url = serve(); err = []
    async with async_playwright() as p:
        b = await browser(p); pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, 'Ajax')
        R = await pg.evaluate(JS, [n, 51]); await b.close()
    srv.shutdown(); print('план'.ljust(14), 'на экране: очки, забили, пропустили | быстрый расчёт')
    for r in R: print(r[0].ljust(14), *(f'{x:6.2f}' for x in r[1:4]), '  |', *(f'{x:6.2f}' for x in r[4:]))
    for c, t in ((1, 'на экране'), (4, 'в расчёте')):
        v = [r[c] for r in R]
        if max(v) - min(v) > (.55 if c == 1 else .25): err.append(f'{t}: разница планов {max(v) - min(v):.2f} очка за матч')
    return report('планы равны по силе', err)
run(main)
