"""Правдоподобность: проживает пять сезонов и сравнивает итоги с настоящим футболом.
Настроено в версии 3.5, все строки должны быть зелёными. Не входит в npm test: запускать после правок роста, цен и расчёта матчей. Аргументы: сколько сезонов, клуб."""
import sys
from lib import *

JS = """async Y=>{const out=[],top5=['ENG1','ESP1','GER1','ITA1','FRA1'];
const snap=()=>{const a=G.pl.filter(p=>p&&p.c!=null&&LG[C(p.c).lg]),o=a.map(p=>p.o),n=t=>o.filter(x=>x>=t).length,pl=a.filter(p=>p.s&&p.s[0]).sort((x,y)=>y.s[1]-x.s[1]);
let g=0,m=0,big=0;for(const f of G.fx)if(f.s&&top5.includes(f.k)){m++;g+=f.s[0]+f.s[1];if(Math.abs(f.s[0]-f.s[1])>=5)big++}
const w=(G.gold||[]).find(e=>e.o&&e.y===G.y);
return{y:G.y,best:pl[0].s[1],top:pl.slice(0,5).map(p=>`${pn(p)} ${p.s[1]} (${ageOf(p,G.d)} л.)`),n40:pl.filter(p=>p.s[1]>=40).length,n30:pl.filter(p=>p.s[1]>=30).length,mid:pl.filter(p=>p.s[1]>=20&&['CM','DM'].includes(p.pos[0])).length,def:pl.filter(p=>p.s[1]>=9&&['CB','LB','RB'].includes(p.pos[0])).length,old:pl.filter(p=>p.s[1]>=20&&ageOf(p,G.d)>=37).length,gpm:+(g/m).toFixed(2),big:+(big/m*100).toFixed(1),o90:n(90),o85:n(85),avg:+(o.reduce((s,x)=>s+x,0)/o.length).toFixed(2),gold:w?`${w.w.n} ${w.w.g}+${w.w.a}`:null,second:w?w.top3.slice(1).map(r=>`${r.n} ${r.g}+${r.a}`):null}};
for(let k=0;k<Y&&!G.u.sacked;k++){const e=D(G.y+1,6,30);while(G.d<e&&!G.u.sacked){const f=userFx();if(f)simAuto(f);G.u.conf=80;endDay();G.cer=null}if(G.u.sacked)break;out.push(snap());G.gal=null;const y=G.y;while(G.y===y&&!G.u.sacked){G.u.conf=80;endDay();G.sum=null;G.cer=null;G.gal=null}}return out}"""

# что считается похожим на правду, по всем лигам игры вместе. Ветеранов двое, потому что в базе есть Роналду и Левандовский
GOAL = [('best', 'лучший бомбардир, голов', 34, 58), ('n40', 'игроков с 40+ голами', 0, 5), ('n30', 'игроков с 30+ голами', 5, 22),
        ('mid', 'центральных полузащитников с 20+ голами', 0, 1), ('def', 'защитников с 9+ голами', 0, 4), ('old', 'игроков 37+ лет с 20+ голами', 0, 2),
        ('gpm', 'голов за матч в пяти лигах', 2.6, 3.05), ('big', 'разгромов с разницей 5+, %', 0.5, 2.5), ('o90', 'игроков с рейтингом 90+', 3, 10), ('o85', 'игроков с рейтингом 85+', 70, 115)]


async def main():
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 5; srv, url = serve(); err = []; bad = []
    async with async_playwright() as p:
        b = await browser(p); pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, sys.argv[2] if len(sys.argv) > 2 else 'Arsenal')
        R = await pg.evaluate(JS, n); await b.close()
    srv.shutdown()
    print('сезон'.ljust(44), *[str(r['y']).rjust(7) for r in R])
    for k, t, lo, hi in GOAL:
        v = [r[k] for r in R]; ok = all(lo <= x <= hi for x in v); bad += [] if ok else [t]
        print((('  ' if ok else '! ') + t).ljust(44), *[str(x).rjust(7) for x in v], f'   надо {lo}–{hi}')
    d = abs(R[-1]['avg'] - R[0]['avg']); print((('  ' if d <= .5 else '! ') + 'средний рейтинг').ljust(44), *[str(r['avg']).rjust(7) for r in R], '   сдвиг не больше 0.5')
    for r in R: print('   ', r['y'], 'бомбардиры:', ', '.join(r['top'])); print('         «Золотой мяч»:', r['gold'], '| дальше:', r['second'])
    if d > .5: bad.append('средний рейтинг')
    print('\nНе похоже на правду: ' + ', '.join(bad) if bad else '\nПохоже на правду'); return report('сезоны прожиты', err) and not bad
run(main)
