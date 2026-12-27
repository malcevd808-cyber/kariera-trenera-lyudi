"""Матч на экране (match.js) против быстрого расчёта (quickSim): те же пары, сколько голов, кто забивает, какие счета.
Не входит в npm test: 200 матчей считаются около 40 секунд. Запускать после правок match.js или world.js. Аргумент: сколько матчей."""
import sys
from lib import *

JS = """async([N,seed])=>{Math.random=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(seed);
while(!(mo(G.d)===10&&dm(G.d)>2)){const f=userFx();if(f)simAuto(f);endDay()}G.cer=null;
const L=G.fx.filter(f=>!f.s&&['ENG1','ESP1','ITA1','GER1','FRA1'].includes(f.k)).sort((a,b)=>hash('q'+a.id+seed)-hash('q'+b.id+seed)).slice(0,N);
const Z=()=>({n:0,g:0,big:0,dr:0,sh:0,xg:0,sub:0,pen:0,ST:0,W:0,M:0,D:0,fav:0,favg:0,dog:0}),E=Z(),Q=Z();
const add=(o,f,r,w)=>{o.n+=w;const d=r.s[0]-r.s[1];o.g+=w*(r.s[0]+r.s[1]);if(Math.abs(d)>=5)o.big+=w;if(!d)o.dr+=w;const H=C(f.h).r,A=C(f.a).r;if(Math.abs(H-A)>=6){o.fav+=w;const i=H>A?0:1;o.favg+=w*r.s[i];o.dog+=w*r.s[1-i]}
o.sh+=w*(r.st.sh[0]+r.st.sh[1]);o.xg+=w*(+r.st.xg[0]+ +r.st.xg[1]);
for(const e of r.ev)if(e.t==='g'){if(!r.xi[e.i].includes(e.p))o.sub+=w;if(e.pen)o.pen+=w;const q=P(e.p).pos[0];o[q==='ST'?'ST':PG[q]===3?'W':PG[q]===2?'M':'D']+=w}};
for(const f of L){const T=[tacOf(f.h),tacOf(f.a)].map(t=>JSON.parse(JSON.stringify(t))),m=new Match(f,T,{user:-1,len:MTD});m.autoU=true;add(E,f,m.run(),1);for(let k=0;k<20;k++)add(Q,f,quickSim(f),.05)}return[E,Q]}"""

# строка: что считаем, на что делим, насколько могут расходиться экран и расчёт при 200 матчах
ROWS = [('голов за матч', 'g', 'n', 1, .4), ('ожидаемых голов за матч', 'xg', 'n', 1, .5), ('ударов за матч', 'sh', 'n', 1, 9), ('разгромов 5+, %', 'big', 'n', 100, 3), ('ничьих, %', 'dr', 'n', 100, 10),
        ('голы нападающих, %', 'ST', 'g', 100, 12), ('голы вингеров, %', 'W', 'g', 100, 10), ('голы полузащиты, %', 'M', 'g', 100, 11), ('голы защитников, %', 'D', 'g', 100, 9),
        ('голы вышедших на замену, %', 'sub', 'g', 100, 9), ('голы с пенальти, %', 'pen', 'g', 100, 7), ('фаворит забивает (разница сил 6+)', 'favg', 'fav', 1, .5), ('аутсайдер забивает', 'dog', 'fav', 1, .4)]


async def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 200; srv, url = serve(); err = []; bad = []
    async with async_playwright() as p:
        b = await browser(p); pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, 'Ajax')
        E, Q = await pg.evaluate(JS, [n, 51]); await b.close()
    srv.shutdown(); print(f'матчей: {E["n"]}'.ljust(40), 'экран'.rjust(8), 'расчёт'.rjust(8))
    for t, k, d, m, tol in ROWS:
        x, y = E[k] / E[d] * m, Q[k] / Q[d] * m; ok = abs(x - y) <= tol; bad += [] if ok else [t]; print((('  ' if ok else '! ') + t).ljust(40), f'{x:8.2f} {y:8.2f}')
    if bad: err.append('расходятся: ' + ', '.join(bad))
    return report('матч на экране похож на расчёт', err)
run(main)
