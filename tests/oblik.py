"""Облик игроков: таблица, постоянство, фото, портреты, страница «Внешность», сцены, память.
Аргументы: какие проверки запустить (таблица, фото, портреты, внешность, сцены, запас), по умолчанию все.
Независимые проверки можно запускать разом в разных окнах. Снимки в tests/out/oblik."""
import base64, os, sys
from lib import *

DIR = os.path.join(OUT, 'oblik')
os.makedirs(DIR, exist_ok=True)
FACES = os.path.join(ROOT, 'materialy', 'probnye-lica')
# что видно на пробных снимках: тон кожи 1–10 и подходящие цвета волос. Порядок файлов по алфавиту
TRUTH = [[4,[0,1]],[3,[6]],[3,[1,6,2]],[2,[5]],[4,[0,1]],[2,[2,3]],[9,[0]],[3,[0]],[6,[0,1]],[2,[3,4]],[5,[0,1]],[1,[5]],[4,[1,0,2]],[6,[0]],[8,[0,1]],[3,[1,2]],[3,[0]],[4,[1,0]],
         [8,[0]],[2,[3,4]],[5,[0]],[3,[1,2]],[4,[0]],[10,[0]],[2,[2,3]],[4,[0,1]],[7,[0,1]],[2,[2,3]],[9,[0]],[4,[1,2]],[4,[0]],[2,[5]],[5,[0,1]],[2,[2,3]],[8,[0,1]]]


def need(err, ok, text):
    print('      ', 'да ' if ok else 'НЕТ', text)
    if not ok: err.append(text)


async def page(b, url, err, vp=TABLET, club='Arsenal'):
    pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, club)
    return pg

ALL = "Object.values(G.clubs).flatMap(c=>c.sq.map(P))"
LOOK = "p=>{const o=obOf(p);return [o.sk,o.hs,o.hc,o.bd].join()}"


async def t_table(b, url, err):
    pg = await page(b, url, err); E = pg.evaluate
    r = await E(f"""()=>{{const L={ALL},f={LOOK},bad=[],used=new Set();let n=0;for(const p of L){{const t=OBT[pkey(p)];if(!t||p.gen)continue;used.add(pkey(p));n++;if(f(p)!==t.slice(0,4).join())bad.push(p.n)}}
const lim=Object.entries(OBT).filter(([k,t])=>!(t[0]>=1&&t[0]<=10&&OBN.hs[t[1]]&&OBN.hc[t[2]]&&OBN.bd[t[3]])).map(x=>x[0]);return {{rows:Object.keys(OBT).length,n,bad,lim,lost:Object.keys(OBT).filter(k=>!used.has(k))}}}}""")
    need(err, not r['bad'] and not r['lim'], f"в таблице {r['rows']} строк, облик совпал у {r['n']} игроков")
    need(err, not r['lost'], f"для каждой строки есть игрок {r['lost'][:5]}")
    one = f"()=>{{const f={LOOK};return {ALL}.filter(p=>!p.gen).map(p=>[pkey(p),f(p),obSig(obModel(p,obOf(p)))].join()).sort()}}"
    a = await E(one); await pg.close()
    pg = await page(b, url, err, PHONE, 'Ajax'); c = await pg.evaluate(one)
    need(err, a == c, f"у остальных облик и лицо те же в другом запуске и в другой карьере: {len(a)} игроков")
    # облик не зависит от страны и имени: одинаковый ключ с другой страной даёт то же самое
    r = await pg.evaluate("()=>{const p={n:'Проба',k:'proba',ht:180,b:12000,pos:['ST']};return ['BRA','NOR','JPN','SEN'].map(x=>obSig(obModel({...p,nat:x},obOf({...p,nat:x})))).every((v,i,a)=>v===a[0])}")
    need(err, r, 'страна на облик не влияет')
    r = await pg.evaluate("async()=>{const p=P(uc().sq[2]),was=obSig(obModel(p,obOf(p)));G.d+=3650;const s=obSig(obModel(p,obOf(p)))===was;G.d-=3650;delete CDB.ob;await saveGame(1);await loadGame(1);return s&&obSig(obModel(P(p.id),obOf(P(p.id))))===was}")
    need(err, r, 'лицо не меняется с годами и после загрузки старого сохранения')
    await pg.close()


async def t_photo(b, url, err):
    if not os.path.isdir(FACES): print('       нет папки materialy/probnye-lica, пропуск'); return
    pg = await page(b, url, err); F = sorted(f for f in os.listdir(FACES) if f.endswith('.webp'))
    L = ['data:image/webp;base64,' + base64.b64encode(open(os.path.join(FACES, f), 'rb').read()).decode() for f in F]
    r = await pg.evaluate("""async([L,G_])=>{const o=[],T=[];for(let i=0;i<L.length;i++){const im=await obLoad(L[i]);const a=obLook(im);const t=performance.now();obLook(im);T.push(performance.now()-t);o.push(!!a&&Math.abs(a[0]-G_[i][0])<=1&&G_[i][1].includes(a[2]))}
return {ok:o.filter(Boolean).length,miss:o.map((x,i)=>x?0:i+1).filter(Boolean),ms:T.sort((a,b)=>a-b)[T.length>>1],max:T[T.length-1]}}""", [L, TRUTH])
    need(err, len(F) == 35 and r['ok'] >= 30, f"кожа и цвет волос верны на {r['ok']} из {len(F)} снимков, мимо: {r['miss']}")
    need(err, r['ms'] <= 15, f"разбор одного фото {r['ms']:.1f} мс, самый долгий {r['max']:.1f}")
    r = await pg.evaluate("""async([u])=>{const p=P(uc().sq[0]),k=pkey(p),src=()=>obFrom(p)[0],o=[src()];await setPhoto(k,u);await obReady([p]);o.push(src());o.push(bust(p,'s',{c:uc()})===PH[k]);CDB.ob={[k]:[8,10,0,5,1]};o.push(src(),obOf(p).hs);delete CDB.ob[k];await setPhoto(k,null);o.push(src());return o}""", [L[11]])
    need(err, r == ['t', 'f', True, 'm', 10, 't'], f"порядок источников: таблица, фото, выбор владельца, снова таблица; фото в списках главнее модели {r}")
    await pg.close()


async def t_bust(b, url, err):
    pg = await page(b, url, err); E = pg.evaluate
    r = await E(f"""async()=>{{const W=ms=>new Promise(r=>setTimeout(r,ms));while(OBH.run||OBH.q.length)await W(50);
// 12 строк чужих игроков, которых ещё не показывали; библиотека и сцена портретов уже прогреты главным экраном
const L={ALL}.filter(p=>!uc().sq.includes(p.id)&&!BUI[OBH.id(p,'s')]).sort((a,b)=>b.o-a.o).slice(20,32),d=document.createElement('div');{{const p=P(uc().sq[0]);for(const hs of [1,8])await OBH.draw('obs:proba',obModel(p,{{...obOf(p),hs}}),'s')}}
d.style.cssText='position:fixed;inset:0;z-index:9999;background:#16222a';d.innerHTML=L.map(p=>`<img style="width:104px;height:104px" ${{bustLazy(p,'s',{{c:C(p.c),w:76}})}}>`).join('');document.body.append(d);
const t=performance.now();mountKl();const I=[...d.children];let sil=0;while(performance.now()-t<20000){{await W(5);if(!sil&&I.every(e=>e.naturalWidth>1))sil=performance.now()-t;if(I.every(e=>/^blob:/.test(e.src)))break}}const all=performance.now()-t;await W(100);
window.__d=d;return {{sil,all,q:OBH.q.length,ok:OBH.ok}}}}""")
    await pg.screenshot(path=os.path.join(DIR, 'spisok.jpg'), type='jpeg', quality=88)
    need(err, r['ok'] and 0 < r['sil'] < 400, f"силуэты в 12 строках через {r['sil']:.0f} мс")
    # цель на планшете 1 с; без видеокарты картинку считает процессор, поэтому предел мягче
    need(err, r['all'] < 2000, f"все 12 портретов готовы за {r['all']:.0f} мс (без видеокарты)")
    r = await E("""async()=>{__d.remove();const W=ms=>new Promise(r=>setTimeout(r,ms));await W(400);const k=await DBX.keys('obh:');OBH.stop();const id=[...OBH.has.keys()].find(x=>x.startsWith('obs')&&k.includes('obh:'+OBV+x));delete BUI[id];const t=performance.now(),ok=await OBH.disk(id,[1,1,1]);
return {keys:k.length,ok,ms:performance.now()-t,free:(OBH.stop(),!OBH.S)&&!OB.busy()}}""")
    need(err, r['keys'] >= 12 and r['ok'], f"головы лежат на устройстве: {r['keys']}, чтение {r['ms']:.0f} мс")
    need(err, r['free'], 'контекст WebGL отпущен')
    await pg.close()


async def t_page(b, url, err):
    for tag, vp in (('planshet', TABLET), ('telefon', PHONE)):
        pg = await page(b, url, err, vp); E = pg.evaluate
        await E("()=>{const p=uc().sq.map(P).find(p=>p.n==='Declan Rice')||P(uc().sq[0]);window.__p=p;go('pl',{id:p.id})}")
        await pg.click('[data-a^="go:obl:"]'); await pg.wait_for_function('()=>OBE.m', timeout=30000); await pg.wait_for_timeout(500)
        await pg.screenshot(path=os.path.join(DIR, f'vneshnost-{tag}-1.jpg'), type='jpeg', quality=88)
        small = await E("()=>[...document.querySelectorAll('.ob-s button,.ob-b button,.ob .u-ft button')].filter(e=>e.offsetHeight<28).length")
        for a in ('obV:0:8', 'obV:2:7'): await pg.click(f'[data-a="{a}"]')
        await E("()=>{obeSet(1,8)}"); await pg.click('[data-a="obS:3:1"]'); await pg.click('[data-a="obS:4:-1"]')
        await pg.wait_for_function("()=>OBE.m&&OBE.m.ob&&OBE.m.ob.hs===8&&OBE.m.ob.sk===8", timeout=30000)
        box = await pg.locator('.ob-m').bounding_box(); y0 = await E('()=>OBE.yaw')
        await pg.mouse.move(box['x'] + 150, box['y'] + 60); await pg.mouse.down(); await pg.mouse.move(box['x'] + 220, box['y'] + 60, steps=4); await pg.mouse.up()
        r = await E("async()=>{const k=pkey(__p),o=obOf(__p),d=await DBX.get('cdb');return {o:[o.sk,o.hs,o.hc,o.fr],saved:JSON.stringify(d.ob[k])===JSON.stringify(CDB.ob[k]),men:OBE.S.men.length,yaw:OBE.yaw}}")
        await pg.wait_for_timeout(400); await pg.screenshot(path=os.path.join(DIR, f'vneshnost-{tag}-2.jpg'), type='jpeg', quality=88)
        need(err, r['o'] == [8, 8, 7, 'm'] and r['saved'], f"{tag}: выбор применился и записан в общую базу")
        need(err, r['men'] == 1 and abs(r['yaw'] - y0) > .3 and not small, f"{tag}: модель одна, поворачивается пальцем, кнопки не мелкие")
        await pg.click('[data-a="obX"]'); r = await E("async()=>{back();await new Promise(r=>setTimeout(r,500));return [obFrom(__p)[0],!OBE.S,OB.busy(),cur().s]}")
        need(err, r == ['t', True, False, 'pl'], f"{tag}: сброс вернул таблицу, выход отпустил сцену {r}")
        await pg.close()


async def t_scene(b, url, err):
    pg = await page(b, url, err); E = pg.evaluate
    r = await E("""async()=>{await trxLib();const cv=document.createElement('canvas');const S=new TRX.Pitch(cv,'img/pitch/','img/press/m/');await S.init({art:document.createElement('canvas'),clips:'img/press/clips.bin',tint:[1,1,1],col:[.2,.2,.3]}).catch(e=>{throw new Error('init '+e.message)});
const L=uc().sq.slice(0,3).map(P),H=await headsFor(L),o=[];
for(let i=0;i<3;i++){const m=i<2?await S.add(H[i],L[i],0,()=>kitSkin(H[i],kitOf(uc()),{no:L[i].no,nm:sn(L[i])})):await obMan(S,L[i],{kit:kitOf(uc())});m.at((i-1)*.8,0,0);m.play('m_idle_neutral_01',{fade:0});m.pose(0);
S.s.updateMatrixWorld(true);const V=m.g.position,box=[1e9,-1e9];for(const x of m.ms){if(!x.visible)continue;const P=x.geometry.attributes.position,v=S.V?S.V(0,0,0):x.position.clone();x.skeleton.update();for(let q=0;q<P.count;q+=3){v.fromBufferAttribute(P,q);x.applyBoneTransform(q,v);v.applyMatrix4(x.matrixWorld);box[0]=Math.min(box[0],v.y);box[1]=Math.max(box[1],v.y)}}
o.push({n:L[i].n,ht:L[i].ht,ob:!!m.ob,lo:+box[0].toFixed(3),hi:+box[1].toFixed(3)})}
const busy=OB.busy(),st=OBH.S;S.free();return {o,busy,st:!!st,after:OB.busy(),str:H[0]+''}}""")
    need(err, all(x['ob'] for x in r['o']), 'игроки с обликом встают в сцену церемоний и пресс-конференций двумя способами')
    need(err, all(abs(x['lo']) < .05 for x in r['o']), f"ноги на траве: {[x['lo'] for x in r['o']]}")
    need(err, all(abs(x['hi'] - x['ht'] / 100) < .1 for x in r['o']), f"рост: {[(x['ht'], x['hi']) for x in r['o']]}")
    need(err, r['busy'] and not r['st'] and not r['after'], 'пока открыта сцена, портреты не держат видеокарту')
    m = await E("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),mb=()=>performance.memory?performance.memory.usedJSHeapSize/1048576:0,L=uc().sq.map(P);let a=0;
for(let q=0;q<4;q++){for(const p of L.slice(0,8)){const id=OBH.id(p,'s');delete BUI[id];OBH.has.delete(id);await OBH.draw(id,obModel(p,obOf(p)),'s')}const i=OBH.S.r.info.memory;if(q===0)a=[i.geometries,i.textures];if(q===3){const z=[i.geometries,i.textures];OBH.stop();return {a,z}}}}""")
    need(err, m['z'][0] <= m['a'][0] + 2 and m['z'][1] <= m['a'][1] + 2, f"память видеокарты не растёт: {m['a']} и {m['z']}")
    await pg.close()


async def t_spare(b, url, err):
    e2 = []; pg = await b.new_page(viewport=TABLET); watch(pg, e2)
    await pg.add_init_script("const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}")
    await career(pg, url)
    await pg.evaluate("()=>go('squad')"); await pg.wait_for_function('()=>!OBH.ok', timeout=30000); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("()=>[...document.querySelectorAll('.fc')].filter(e=>e.offsetParent).slice(0,8).map(e=>e.naturalWidth)")
    need(err, r and all(x > 1 for x in r), f'без WebGL прежние портреты на месте {r}')
    await pg.evaluate("()=>{go('obl',{id:uc().sq[0]})}"); await pg.wait_for_timeout(1500)
    t = await pg.evaluate("()=>{const w=document.querySelector('.ob-w');return w?w.textContent:''}")
    need(err, 'не запустилось' in t, 'страница «Внешность» без 3D говорит об этом словами')
    bad = [x for x in e2 if 'WebGL' not in x and 'webgl' not in x]
    need(err, not bad, f'ошибок на странице нет {bad[:2]}')
    await pg.close()

TESTS = {'таблица': t_table, 'фото': t_photo, 'портреты': t_bust, 'внешность': t_page, 'сцены': t_scene, 'запас': t_spare}


async def main():
    srv, url = serve(); ok = True
    async with async_playwright() as p:
        b = await browser(p)
        for n in sys.argv[1:] or TESTS:
            err = []
            try: await TESTS[n](b, url, err)
            except Exception as e: err.append(str(e)[:400])
            ok &= report(n, err)
        await b.close()
    srv.shutdown(); return ok
run(main)
