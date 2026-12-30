"""Тактика у доски: полёт через раздевалку, меню, планы, запасной вид, старое сохранение.
python3 tests/taktika3.py          всё подряд
python3 tests/taktika3.py kadry    только кадры полёта и снимки меню"""
import os, sys
from lib import *

ONLY = sys.argv[1] if len(sys.argv) > 1 else ''
D_ = os.path.join(OUT, 'taktika3'); os.makedirs(D_, exist_ok=True)

MENU = """async()=>{const E=[],t=ms=>new Promise(r=>setTimeout(r,ms));while(!userFx()){endDay();G.cer=null}SET.tk=0;home();go('pre');
document.querySelector('[data-a=tkGo]')?.click();await t(200);if(cur().s!=='tkb')return['кнопка «Тактика» ведёт на '+cur().s];const T=G.u.tac;
for(let i=0;i<TKP.length;i++){document.querySelectorAll('.tk-pl button')[i].click();await t(60);if(tkIs(T)!==i)E.push('план не включился: '+TKP[i][0]);if(document.querySelectorAll('.tk-pl .on').length!==1)E.push('план не отмечен');for(let k=0;k<400;k++){const s=tkScene(T,k*.07);for(const p of s.P)if(!(p[0]>0&&p[0]<1&&p[1]>0&&p[1]<1)){E.push('игрок ушёл с поля: '+TKP[i][0]);k=1e9;break}if(!s.b||!Number.isFinite(s.b[0]+s.b[1])){E.push('мяч потерян');break}}}
for(const f of FKEYS){ACT.txF(f);for(const pl of [1,2,4])for(const sd of [1,-1]){TKK.forEach((k,n)=>T[k]=TKP[pl][1][n]);const w=tkWay(T,tkAt(T,tkBase(T),1),sd);if(w.length<3)E.push(f+': мало передач '+w.length)}}
ACT.tkPl(0);ACT.tkTab('atk');await t(60);ACT.txI('mnt',5);if(T.mnt!==5||tkIs(T)>=0||!/Свой/.test(document.querySelector('.tk-pl').textContent))E.push('ручная установка не сработала');ACT.tkPl(0);
const a=T.xi[3],b=T.sub[1];document.querySelector('[data-a="txT:x3"]').click();await t(60);if(TKS.tab!=='sub')E.push('список запасных не открылся');document.querySelector(`[data-a="txT:b${b}"]`)?.click();await t(60);if(T.xi[3]!==b)E.push('замена не прошла');
for(const e of document.querySelectorAll('.u-tkb button')){const r=e.getBoundingClientRect();if(r.width&&(r.height<40||r.width<40)&&!e.closest('.u-hd'))E.push('мелкая кнопка: '+e.textContent.trim().slice(0,20)+' '+Math.round(r.width)+'x'+Math.round(r.height))}
if(/undefined|NaN|null/.test(document.querySelector('#app').innerText))E.push('мусор в тексте');back();await t(60);if(cur().s!=='pre')E.push('назад ведёт на '+cur().s);
await saveGame(4);await loadGame(4);if(G.u.tac.xi[3]!==b)E.push('состав не сохранился');SET.intro=1;SET.tn=0;SET.sf=0;go('pre');ACT.tkGo();await t(60);document.querySelector('.u-tkb [data-a=play]').click();await t(400);if(cur().s!=='intro')E.push('«Начать матч» у доски ведёт на '+cur().s);INT.end&&home();return[...new Set(E)]}"""

FLY = """async()=>{const t=ms=>new Promise(r=>setTimeout(r,ms));while(!userFx()){endDay();G.cer=null}SET.tk=1;SET.p3=1;TKS.f=null;home();go('pre');window.__f=TK3.loop;TK3.loop=()=>{};ACT.tkGo();
for(let i=0;i<1200&&!(TK3.S&&document.querySelector('#tkl.off'));i++){await t(100);if(cur().s!=='tkf')return 'полёт не открылся: '+cur().s}if(!TK3.S)return 'сцена не загрузилась';let n=0;const M={};TK3.S.s.traverse(o=>{if(o.isMesh&&o.visible){const w=o.isInstancedMesh?'inst':o.isSkinnedMesh?'man:'+(o.material.name||''):'room';const g=o.geometry;n+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);M[w]=(M[w]||0)+Math.round((g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)/100)/10}});return {tri:Math.round(n/1000),men:TK3.S.men.length,M}}"""

STEP = """u=>{const S=TK3.S,to=u*S.len;let g=0;while(S.t<to-1e-3&&g++<400){const d=Math.min(.05,to-S.t),r=S.r.render;S.fr=1;if(S.t+d<to-1e-3)S.r.render=()=>{};S.render(d);S.r.render=r}return [S.r.info.render.calls,S.r.info.render.triangles]}"""


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for name, vp in (('планшет', TABLET), ('телефон', PHONE)):
            err = []; pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, 'Manchester United')
            if ONLY != 'kadry':
                err += await pg.evaluate(MENU); ok &= report('меню доски, ' + name, err); err = []
            r = await pg.evaluate(FLY)
            if isinstance(r, str): err.append(r)
            else:
                print('   ', name, r)
                for i, u in enumerate((0, .14, .28, .42, .56, .7, .84, 1)):
                    c = await pg.evaluate(STEP, u); await pg.locator('#pr3 canvas').screenshot(path=os.path.join(D_, f'{name}_{i}.jpg'), type='jpeg', quality=85)
                    if c[1] > 280000: err.append('треугольников %d тыс.' % (c[1] / 1000))
                    if c[0] > 170: err.append('вызовов отрисовки %d' % c[0])
                print('    вызовов и треугольников', c)
                await pg.evaluate('()=>{TK3.loop=window.__f;tkOpen(1)}'); await pg.wait_for_timeout(1200)
                if await pg.evaluate('()=>cur().s!=="tkb"||!!TK3.S'): err.append('после полёта не открылась доска')
                for i, js in enumerate(("ACT.tkPl(1)", "ACT.tkPl(2);ACT.tkTab('def');TKS.t0-=5.2", "ACT.tkPl(4);ACT.tkTab('form')", "ACT.txF('4-3-3');ACT.tkPl(3);ACT.txT('x9');TKS.t0-=1")):
                    await pg.evaluate('()=>{' + js + '}'); await pg.wait_for_timeout(1500); await pg.screenshot(path=os.path.join(D_, f'{name}_m{i}.jpg'), type='jpeg', quality=85)
                await pg.evaluate("()=>{home();go('pre');ACT.tkGo()}")
                if await pg.evaluate('()=>cur().s') != 'tkb': err.append('второй раз перед тем же матчем полёт показан снова')
            ok &= report('полёт к доске, ' + name, err); await pg.close()
        await b.close()
    srv.shutdown(); return ok
run(main)
