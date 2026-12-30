"""Готовые картинки: за два сезона у каждого письма есть своя картинка по смыслу, у юниоров лица не повторяются и сохраняются,
экраны загрузки закрываются сами, звуки читаются. Снимки в tests/out/media."""
import os, re
from lib import *

# письмо → какая картинка обязана быть. Проверяется отдельно от таблицы MLP в media.js
MUST = [(r'^Травма|^Вирус', 'travma'), (r'^Трофей|: победитель$|^Победитель:', 'trofey'), (r'поражение$|^Последнее предупреждение', 'porazhenie'),
        (r'^Аренда|из аренды$', 'arenda'), (r'восстановился$|^Развитие игроков|новую позицию$', 'trenirovka'), (r'переходит в «|покинул клуб$', 'perehod'),
        (r'уволил тренера$', 'uvolnenie'), (r'^Новичок|: контракт$|^Истекают контракты', 'kontrakt'), (r'ждёт решения$|^Отчёт по молодым', 'akademiya'),
        (r'^Окно закрыто|окно открыто$|^До закрытия окна', 'okno'), (r'» хочет |^Хочу уйти|интересуется вами$|ищет тренера$|следят большие', 'sluh'), (r'слово$', 'pressa|arenda')]
SEASON = """async()=>{const L=[],o=msg;msg=(...a)=>{const m=o(...a);if(m){const q=mlPic(m);L.push([m.f,m.t,q.i,q.w||'',q.no?1:0,q.p?1:0])}return m};
Object.values(EVT).forEach(e=>{const m={f:e.f,t:e.t,a:{t:'ev'}},q=mlPic(m);L.push([m.f,m.t,q.i,q.w||'',q.no?1:0,0])});
const end=D(G.y+2,7,20),bad=[];let pr=0,n=0,news={};
while(G.d<end&&!G.u.sacked){const f=userFx();if(f){prCtx('pre',f);const r=simAuto(f);if(r)prCtx('post',f,r)}G.u.conf=80;
if(dm(G.d)===5){G.u.scouts.forEach(s=>{if(!s.r){s.r=pick(Object.keys(REG));s.u=G.d+90}});uc().tb=Math.max(uc().tb,5e7);const y=G.u.prosp[0];if(y&&G.u.acad.length<16){G.u.prosp=G.u.prosp.filter(x=>x!==y);G.u.acad.push(y);n++}
if(G.u.acad.length>6&&uc().sq.length<34){const a=G.u.acad[0],p=promote(a.id);pr++;if(p&&p.fc!==a.fc)bad.push('лицо пропало в основе: '+a.n)}
newsL().forEach(x=>{news[x.h]=x.i;if(!x.i)bad.push('новость без картинки: '+x.h)});
const F=[...G.u.acad,...uc().sq.map(P).filter(p=>p.ac&&p.gen)].map(y=>y.fc),A=[...G.u.acad,...G.u.prosp];
if(F.some(x=>!yuIs(x)))bad.push('юниор без лица');if(new Set(F).size<F.length&&F.length<=30)bad.push('лицо повторилось '+fdy(G.d));if(A.some(y=>!yuIs(y.fc)))bad.push('нет лица на просмотре')}
endDay();G.sum=null;G.cer=null}
G.pl.forEach(p=>{if(p&&yuIs(p.fc)&&!p.gen)bad.push('лицо юниора у настоящего игрока: '+p.n)});
const was=G.u.acad.map(y=>[y.id,y.fc]);await saveGame(1);await loadGame(1);if(was.some(([i,f])=>(G.u.acad.find(y=>y.id===i)||{}).fc!==f))bad.push('после загрузки другие лица');
G.u.acad.forEach(y=>delete y.fc);await saveGame(1);await loadGame(1);if(G.u.acad.some(y=>!yuIs(y.fc)))bad.push('старая карьера: юниоры без лиц');
msg=o;return{L,bad:[...new Set(bad)],signed:n,promoted:pr,news,all:Object.values(MLP).flatMap(x=>[...x[1].map(y=>y[1]),x[2]]).filter(Boolean),faces:Object.values(MLP).map(x=>x[0]).filter(Boolean)}}"""


async def main():
    srv, url = serve(); err = []; d = os.path.join(OUT, 'media'); os.makedirs(d, exist_ok=True); img = os.path.join(WWW, 'img')
    async with async_playwright() as p:
        b = await browser(p)
        for club, vp in (('Manchester United', TABLET), ('Al-Hilal', PHONE)):
            pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, club, 1)
            shot = lambda n: pg.screenshot(path=os.path.join(d, f'{"tablet" if vp is TABLET else "phone"}_{n}.jpg'), type='jpeg', quality=82)
            pg.on('response', lambda r: err.append('нет файла ' + r.url.split('/', 3)[-1]) if r.status >= 400 else None)
            r = await pg.evaluate(SEASON); err += r['bad']; seen = {}
            for f, t, i, w, no, pl in r['L']:
                seen[i] = seen.get(i, 0) + 1
                if no: err.append(f'письмо без своей картинки: {f}, «{t}»')
                for k, v in MUST:
                    if re.search(k, t) and not re.fullmatch(v, i) and not (f == 'Новости' and i == 'pressa'): err.append(f'чужая картинка {i}: {f}, «{t}»')
            for i in set(r['all'] + list(r['news'].values()) + ['derbi', 'sneg', 'hettrik', 'nichya']):
                if i and not os.path.exists(os.path.join(img, 'nw', i + '.webp')): err.append('нет картинки ' + i)
            # тренеры на выбор: модель, текстуры и портрет на месте, два своих тренера соперникам не достаются
            for c in await pg.evaluate('COACH'):
                for x in [f'press/c/{c}.webp'] + [f'press/m/{c}{z}' for z in ('.glb', '_b.webp', '_h.webp') + (('_o.webp',) if c[:4] == 'Own_' else ())]:
                    if not os.path.exists(os.path.join(img, x)): err.append('нет файла тренера ' + x)
            if await pg.evaluate("(()=>{const l=SET.look,r=G.clubs.some(c=>{const f=G.fx.length;G.fx.push({h:G.u.club,a:c.i});SET.look=undefined;const o=PRS.rival({f}).startsWith('Own_');SET.look=l;G.fx.length=f;return o})||COACH[0]!=='Own_Male_01';return r})()"): err.append('свой тренер достался сопернику')
            for w in set(sum([['agent_1', 'agent_2'] if x == 'agent' else [x] for x in r['faces']], [])):
                if not os.path.exists(os.path.join(img, 'nw', f'l_{w}.webp')): err.append('нет лица ' + w)
            print('   ', club, 'писем', len(r['L']), 'подписано', r['signed'], 'в основу', r['promoted'], seen, r['news'])
            # все письма в ящике по очереди: картинка на экране загрузилась
            n = await pg.evaluate("""async()=>{home();go('inbox');const S=new Set(),bad=[];for(const m of G.inbox){const k=mlPic(m).i+mlPic(m).w;if(S.has(k))continue;S.add(k);uPickRow('in',m.id);
await new Promise(r=>setTimeout(r,330));const I=[...document.querySelectorAll('#nwB img,.nw-w img')];if(!$('#nwB img')||I.some(i=>!i.complete||!i.naturalWidth))bad.push(m.t)}return bad}""")
            if n: err.append('пустая картинка: ' + ', '.join(n[:4]))
            await shot('pismo'); await pg.evaluate("()=>home()"); await pg.wait_for_timeout(500); await shot('centr')
            await pg.evaluate("()=>{home();go('acad')}"); await pg.wait_for_timeout(600); await shot('akademiya')
            # вход в карьеру и матч: экран загрузки появляется и уходит сам
            await pg.evaluate("()=>{home();ACT.exit?0:0;window.Lp=ACT.load(1)}"); await shot('vhod')
            await pg.evaluate("()=>window.Lp"); await pg.wait_for_timeout(500)
            if await pg.evaluate("()=>document.querySelectorAll('.ld').length"): err.append('экран загрузки не закрылся после входа')
            await pg.evaluate("()=>{home();while(!userFx())endDay();G.cer=null;G.sum=null;SET.intro=0;SET.m3=0;SET.sf=0;fixTac();go('pre');ACT.play()}"); await pg.wait_for_timeout(120); await shot('match_zagruzka')
            try:
                await pg.wait_for_function("()=>!document.querySelector('.ld')&&cur().s==='match'&&!MV.paused", timeout=20000); await pg.wait_for_timeout(700)
                if not await pg.evaluate("()=>MV.v.adc&&MV.v.adc.width>2000"): err.append('щиты у поля не нарисованы')
                await shot('shchity')
            except Exception as e: err.append('матч не начался: ' + str(e)[:80])
            s = await pg.evaluate("()=>Object.keys(SFX.b)")
            if len(s) < 2: err.append(f'звуки не прочитаны: {s}')
            await pg.close()
        await b.close()
    srv.shutdown(); return report('картинки, юниоры, загрузка, звук', err)
run(main)
