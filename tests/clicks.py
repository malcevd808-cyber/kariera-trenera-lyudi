"""Случайные нажатия на всё подряд. Аргумент: сколько секунд на каждый клуб (по умолчанию 40)."""
import sys
from lib import *
JS = """async(ms)=>{const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),sl=t=>new Promise(r=>setTimeout(r,t));let last='';const E=[],seen={};
window.addEventListener('error',e=>E.push(last+' || '+e.message+' '+(e.error&&e.error.stack||'').slice(0,300)));window.addEventListener('unhandledrejection',e=>E.push(last+' || '+(e.reason&&e.reason.stack||e.reason)));
const skip=/^(exit|delS|phMany|phOne|phNew|phClr|phZip|load|nfP|muAdd|dbLoad|dbSave|chM|trPick|trShow|trDel|trClr|cfOk)/,t0=performance.now();let n=0;
while(performance.now()-t0<ms){if(n%70===69&&!['match','jobs','sum'].includes(cur().s)){closeM();home();for(let q=0;q<R(1,12)&&!userFx()&&!G.u.sacked&&!G.sum;q++){last='endDay '+fdy(G.d);const b=G.mid;endDay();stopWhy(b)}if(userFx()&&Math.random()<.7){last='play';go('pre');ACT.play();await sl(120)}}
const L=[...document.querySelectorAll('[data-a],select[data-c],input[type=range]')].filter(e=>!e.disabled&&e.offsetParent!==null&&!skip.test(e.dataset.a||''));if(!L.length){await sl(50);n++;continue}
const key=e=>(e.dataset.a||e.dataset.c||'range').split(':')[0]+cur().s,w=L.map(e=>1/(1+(seen[key(e)]||0)));let r=Math.random()*w.reduce((a,b)=>a+b),i=0;while(i<L.length-1&&(r-=w[i])>0)i++;const e=L[i];last=cur().s+' > '+(e.dataset.a||e.dataset.c||'range');seen[key(e)]=(seen[key(e)]||0)+1;
if(e.tagName==='SELECT'){e.selectedIndex=R(0,e.options.length-1);e.dispatchEvent(new Event('change',{bubbles:true}))}else if(e.type==='range'){e.value=R(+e.min,+e.max);e.dispatchEvent(new Event('input',{bubbles:true}))}else e.click();n++;await sl(n%6?0:25)}
return{clicks:n,screens:Object.keys(seen).length,date:fdy(G.d),err:E.slice(0,10)}}"""


async def main():
    ms = int(float(sys.argv[1] if len(sys.argv) > 1 else 40) * 1000); srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for club, vp in (('Ajax', TABLET), ('Al-Hilal', PHONE)):
            err = []; pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, club)
            # 3D на процессоре слишком медленное для случайных нажатий, сцены проверяет scenes.py
            await pg.evaluate("()=>{SET.p3=0}"); r = await pg.evaluate(JS, ms); err += r.pop('err'); print('   ', r); ok &= report('нажатия ' + club, err); await pg.close()
        await b.close()
    srv.shutdown(); return ok
run(main)
