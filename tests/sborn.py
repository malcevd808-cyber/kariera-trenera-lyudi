"""Сборные: паузы в календаре, вызовы, матчи, турниры лета, старая карьера, экраны.
python3 tests/sborn.py        всё
python3 tests/sborn.py kadry  только снимки"""
import os, sys
from lib import *

ONLY = sys.argv[1] if len(sys.argv) > 1 else ''
D_ = os.path.join(OUT, 'sborn'); os.makedirs(D_, exist_ok=True)

# во время пауз клубы не играют, никто не играет два матча за день и по дню подряд
CAL = """()=>{const E=[],W=ntWins(G.y);if(!G.brk||W.length<3)E.push('пауз нет');const by={};let near=0;for(const f of G.fx){if(W.some(w=>f.d>=w.a&&f.d<=w.b))E.push('матч в паузу: '+kName(f.k)+' '+fds(f.d));for(const c of [f.h,f.a])(by[c]=by[c]||[]).push(f)}
for(const c in by){const L=by[c].sort((a,b)=>a.d-b.d);for(let i=1;i<L.length;i++){const n=L[i].d-L[i-1].d;if(!n)E.push('два матча в день: '+cn(C(+c))+' '+fds(L[i].d));if(n===1)near++}}
for(const k in LG){const n=G.fx.filter(f=>f.k===k).length,t=Object.keys(G.tb[k]).length,m=Math.min(t*(t-1),34*t/2+1e9);if(!n)E.push('нет матчей '+k)}if(near>6)E.push('матчи день за днём: '+near);return[...new Set(E)].slice(0,12)}"""

LIFE = """async([to,old])=>{const E=[],r={calls:0,back:0,tour:0,goals:0,keep:0,refuse:0};if(old){delete G.brk;delete G.sb}const seen=new Set();let slow=0;
while(G.d<D(...to)){const f=userFx();if(f)simAuto(f);G.u.conf=80;const t=performance.now();endDay();slow=Math.max(slow,performance.now()-t);G.cer=null;G.sum=null;
for(const m of G.inbox)if(m.a&&m.a.t==='nt'&&!seen.has(m.id)){seen.add(m.id);if(/^Вызовы/.test(m.t))r.calls++;if(/вернулись/.test(m.t))r.back++;if(/победила/.test(m.t))r.tour++;if(/undefined|NaN|null/.test(m.t+m.x))E.push('мусор в письме: '+m.x.slice(0,80));for(const [,go] of [['','go:nt']]);}
const w=G.sb.w;if(w){for(const i of w.me)if(!P(i)||P(i).c!==G.u.club)continue;if(!w.on&&!w.tst&&w.me.length>2){w.tst=1;const id=w.me[1],n=w.me.length,q=ntAsk(id);q.ok?r.keep++:r.refuse++;if(q.ok&&(w.me.includes(id)||w.sq[P(id).nat].includes(id)))E.push('оставленный всё равно в списке');if(ntAsk(id))E.push('просить можно дважды')}}
for(const t of G.sb.T)for(const k of t.ko)for(const f of k.m)if(!f[1]||!f[2])E.push('пустое место в сетке '+t.k)}
for(const t of G.sb.T)if(t.on&&t.d0<G.d-45)E.push('турнир не закончился '+t.k);for(const c in G.sb.c)for(const g of [].concat(...Object.values(G.sb.c[c]?G.sb.c[c].g:{})))for(const n in g.tb){const t=g.tb[n];if(t[0]!==t[1]+t[2]+t[3]||t[6]!==t[1]*3+t[2])E.push('таблица не сходится')}
r.goals=uc().sq.map(P).reduce((s,p)=>s+(p.nc?p.nc[1]:0),0);r.slow=Math.round(slow);r.top=ntRank().slice(0,6).join(' ');r.won=Object.entries(G.sb.L).map(([k,v])=>k+' '+v.w).join(', ');r.late=G.fx.filter(f=>!f.s&&f.d<G.d).length;if(r.late)E.push('просроченные матчи '+r.late);
if(!r.calls||!r.back)E.push('нет вызовов или возвращений');const q=JSON.stringify(G.sb);await saveGame(4);await loadGame(4);if(JSON.stringify(G.sb)!==q)E.push('сборные не сохранились');r.kb=Math.round(q.length/1024);return{...r,err:[...new Set(E)]}}"""

SHOTS = [("вызовы", "while(!(G.sb&&G.sb.w)){const f=userFx();if(f)simAuto(f);endDay();G.cer=null}SET.hn=0;home('sea');go('nt')"), ("игроки", "back();home();go('inbox')"),
         ("отъезд", "while(G.d<=G.sb.w.m[1])endDay();home('sea');go('nt',{id:'me'})"), ("матчи", "ACT.ntT('mt')"), ("таблицы", "ACT.ntT('tb')"), ("рейтинг", "ACT.ntT('rk')"), ("страна", "go('ntc',{id:'ENG'})"),
         ("турнир", "while(!(G.sb.T[1]&&G.sb.T.every(t=>t.ko.length>1))){const f=userFx();if(f)simAuto(f);G.u.conf=80;endDay();G.cer=null;G.sum=null}NAV=[{s:'hub',a:{t:'sea'}}];go('nt',{id:'tn'})")]


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        if ONLY != 'kadry':
            for club, to, old in (('Manchester United', [2028, 8, 1], 0), ('Wrexham', [2027, 8, 20], 0), ('Ajax', [2027, 8, 1], 1)):
                err = []; pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, club)
                if not old: err += await pg.evaluate(CAL)
                r = await pg.evaluate(LIFE, [to, old]); err += r.pop('err'); print('   ', club, r)
                if not old: err += await pg.evaluate(CAL)
                ok &= report(f'сборные: {club}{", старая карьера" if old else ""}', err); await pg.close()
        for name, vp in (('планшет', TABLET), ('телефон', PHONE)):
            err = []; pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, 'Manchester United')
            for n, js in SHOTS:
                await pg.evaluate('async()=>{' + js + '}'); await pg.wait_for_timeout(700)
                err += [f'{n}: {x}' for x in await pg.evaluate("""()=>[...document.querySelectorAll('.u-nt .u-bd button')].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height<(innerWidth<900?33:30)}).slice(0,2).map(e=>'мелкая кнопка '+e.textContent.slice(0,20)+' '+Math.round(e.getBoundingClientRect().height)).concat(/undefined|NaN/.test(document.querySelector('#app').innerText)?['мусор в тексте']:[])""")]
                await pg.screenshot(path=os.path.join(D_, f'{name}_{n}.jpg'), type='jpeg', quality=85)
            ok &= report('экраны сборных, ' + name, err); await pg.close()
        await b.close()
    srv.shutdown(); return ok
run(main)
