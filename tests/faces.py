"""Портреты: набор лиц сменный, лицо игрока живёт в сохранении, чёрных манекенов нет."""
import os, re
from lib import *

SET_ = """async()=>{const o={},ids=BU.filter(e=>!e.off).map(e=>e.id),L=G.pl.filter(p=>p&&p.c!=null);
// набор неполный: в сохранение ничего не пишется. Дальше проверяем полный набор
if(!BUFULL){home();go('tac');L.forEach(p=>faceOf(p));await saveGame(1);await loadGame(1);o.clean=G.pl.every(p=>!p||!('fc'in p))}
o.loaded=ids.filter(i=>BUI[i]).length===ids.length&&BUR===1;
BUFULL=1;L.length=0;L.push(...G.pl.filter(p=>p&&p.c!=null));
// лица делятся поровну и не зависят от порядка показа
const n={};L.forEach(p=>{const f=faceOf(p);n[f]=(n[f]||0)+1});const v=ids.map(i=>n[i]||0);o.spread=Math.min(...v)/Math.max(...v);
const a=L.slice(0,400).map(p=>p.fc);L.slice(0,400).forEach(p=>delete p.fc);o.same=L.slice(0,400).every((p,i)=>faceOf(p)===a[i]);
// сохранение и загрузка
const was=L.map(p=>[p.id,p.fc]);await saveGame(1);await loadGame(1);o.saved=was.every(([i,f])=>P(i).fc===f);
// новое лицо: одна картинка и одна строка
const c=document.createElement('canvas');c.width=c.height=500;const x=c.getContext('2d');x.fillStyle='#C98F6B';x.fillRect(205,280,90,220);x.beginPath();x.ellipse(250,240,85,115,0,0,7);x.fill();
OWN['bu/novoe.webp']=c.toDataURL('image/webp');BU.push({id:'novoe'});await buLoad();o.added=!!BUI.novoe;o.kept=was.every(([i,f])=>faceOf(P(i))===f);
const fresh=was.slice(0,2000).map(([i])=>({n:'Новый '+i,k:null,pos:['ST'],b:0}));o.used=fresh.filter(p=>faceOf(p)==='novoe').length;
const q=P(was[0][0]);q.fc='novoe';o.drawn=['s','m','f','b'].every(z=>bust(q,z,{c:uc(),w:200}).length>3000);q.fc=was[0][1];
// строку убрали: её игроки получают другое лицо, остальные не меняются
const gone=ids[1],i1=BU.findIndex(e=>e.id===gone),row=BU.splice(i1,1)[0];o.moved=was.every(([i,f])=>{const g=faceOf(P(i));return f===gone?g!==gone&&!!g:g===f});
BU.splice(i1,0,row);BU.pop();delete BUI.novoe;was.forEach(([i,f])=>{P(i).fc=f});
// фото владельца главнее
const u=c.toDataURL('image/webp'),w=P(uc().sq[0]);await setPhoto(pkey(w),u);o.photo=face(w).includes(PH[pkey(w)])&&bust(w,'s',{c:uc()})===PH[pkey(w)];await setPhoto(pkey(w),null);return o}"""


async def main():
    srv, url = serve(); err = []
    root = os.path.join(WWW, 'img', 'bu')
    for i, back in re.findall(r"\{ id: '(\w+)'(, back: 1)?", open(os.path.join(root, 'list.js'), encoding='utf-8').read().split('const BU')[1]):
        for f in [i + '.webp'] + ([i + '_b.webp'] if back else []):
            if not os.path.exists(os.path.join(root, f)): err.append('нет картинки ' + f)
    async with async_playwright() as p:
        b = await browser(p); pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, 'Barcelona'); await pg.evaluate('()=>{OBH.ok=0;KC.clear()}')  # прежний набор остаётся запасным видом, портреты моделью проверяет oblik.py
        r = await pg.evaluate(SET_); print('   ', r)
        for k, v in r.items():
            if k == 'spread' and v < .7: err.append(f'лица розданы неровно: {v:.2f}')
            elif not v: err.append('не выполнено: ' + k)
        # манекены остаются только запасным видом
        n = await pg.evaluate("""async()=>{let n=[];const f=kitImg;kitImg=(v,...a)=>{if(['bust','hero','back'].includes(v))n.push(cur().s+':'+v);return f(v,...a)};KC.clear();
for(const s of ['squad','tac','search','stats','offers','awards','tow']){home();go(s);await new Promise(r=>setTimeout(r,350))}for(const t of ['team','tr','sea','off','main']){home(t);await new Promise(r=>setTimeout(r,350))}
home();go('pl',{id:uc().sq[3]});ACT.plB(uc().sq[3]);await new Promise(r=>setTimeout(r,300));kitImg=f;return[...new Set(n)]}""")
        if n: err.append('манекены: ' + ', '.join(n))
        t = await pg.evaluate("""()=>{const L=G.pl.filter(p=>p&&p.c!=null).sort((a,b)=>b.o-a.o),T=(f,n)=>{const t=performance.now();for(let i=0;i<n;i++)f(i);return+((performance.now()-t)/n).toFixed(1)};KC.clear();BUK.clear();
return{list:T(i=>bust(L[i],'s',{c:C(L[i].c),w:76}),24),half:T(i=>bust(L[i],'m',{c:C(L[i].c),w:420}),4),full:T(i=>bust(L[i],'f',{c:C(L[i].c),w:456,no:9}),3)}}""")
        print('    мс на картинку:', t); await b.close()
    srv.shutdown(); return report('портреты', err)
run(main)
