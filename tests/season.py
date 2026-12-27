"""Проживает полтора сезона за три клуба: календарь, трансферы, кубки, смена сезона, сохранение и загрузка.
Перед сменой сезона трём своим игрокам, один из них капитан, ставится 45 лет: они завершают карьеру и не должны остаться в составе.
Аргументы: клубы, по умолчанию Arsenal, Wrexham и Ajax."""
import sys
from lib import *

JS = """async()=>{const end=D(G.y+1,12,20),y0=G.y;let n=0,old=[],kept=0,ghost=[];while(G.d<end&&!G.u.sacked){const f=userFx();if(f){prCtx('pre',f);const r=simAuto(f);if(r)prCtx('post',f,r);n++}
if(!old.length&&G.d>=D(y0+1,6,25)){fixTac();const t=G.u.tac;old=[t.xi[0],t.xi[10],t.sub[0]].filter(i=>i!=null);t.cap=t.pen=old[1];old.forEach(i=>P(i).b=G.d-Math.round(45.5*365.25))}
const y=G.y;endDay();if(G.y!==y){const t=G.u.tac;kept=old.filter(i=>P(i)).length;ghost=[...t.xi,...t.sub,t.cap,t.pen,t.fk,t.cor].filter(i=>i!=null&&!P(i))}G.sum=null;G.cer=null}
const late=G.fx.filter(f=>!f.s&&f.d<G.d).length,d=G.d;await saveGame(1);await loadGame(1);return{n,late,same:G.d===d,date:fdy(G.d),club:cn(uc()),sacked:!!G.u.sacked,retired:old.length-kept,kept,ghost:ghost.length}}"""


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for club in sys.argv[1:] or ('Arsenal', 'Wrexham', 'Ajax'):
            err = []; pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, club)
            try: r = await pg.evaluate(JS)
            except Exception as e: r = None; err.append('сезон прервался: ' + str(e)[:300])
            if r:
                if r['late']: err.append(f"просроченные матчи: {r['late']}")
                if not r['same']: err.append('после загрузки другая дата')
                if r['ghost']: err.append(f"в составе остались завершившие карьеру: {r['ghost']}")
                if not r['sacked'] and (r['kept'] or not r['retired']): err.append('проверка не сработала: игроки в 45 лет не завершили карьеру')
            print('   ', r); ok &= report('сезон ' + club, err); await pg.close()
        await b.close()
    srv.shutdown(); return ok
run(main)
