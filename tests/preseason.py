"""Предсезонный турнир, деньги по месяцам и итоги сезона по шагам. Три клуба живут от июля до июля два сезона подряд:
первое лето с турниром, второе без него (у третьего клуба наоборот). Матчи идут через быстрый расчёт.
Сверяем: число матчей и дат, победителя и призовые, суммы по месяцам с суммой сезона, все шаги итогов без мусора в тексте.
Потом старая карьера без новых полей и вид на планшете и телефоне: ничего не вылезает за свои рамки и не ложится на кнопки."""
from lib import *

JS = """async yes=>{const bad=[],out=[],add=x=>bad.length<15&&bad.push(x),u=()=>G.u.club,trash=/undefined|NaN|null|\\[object|\\.\\./;
const ok=(n,h)=>{const e=document.createElement('div');e.innerHTML=h;const t=e.textContent;if(trash.test(t))add(n+': мусор в тексте: '+t.match(/.{0,30}(undefined|NaN|null|\\[object|\\.\\.).{0,20}/)[0])};
const page=(s,a={})=>{NAV=[{s:'hub',a:{t:'main'}},{s,a}];try{render();ok(s,app().innerHTML)}catch(e){add(s+': '+e.message)}};
for(let y=0;y<2;y++){const Y=G.y,go=yes[y];let asked=0,n=0,cup=null,b0=null,inv=0;
 while(G.y===Y&&!G.u.sacked){
  if(psAsk()&&!asked){asked=G.d;if(![2,3].includes(dm(G.d))||mo(G.d)!==7)add('приглашение не 2-3 июля: '+fdy(G.d));
   const L=G.pst.L,all=L.flatMap(o=>o.c);if(L.length!==3||new Set(all).size!==9||all.includes(u())||new Set(L.map(o=>o.i)).size!==3)add('соперники или города повторяются');if(!(L[0].v<L[1].v&&L[1].v<L[2].v&&L[0].h<=L[1].h&&L[1].h<=L[2].h))add('призовые или дорога не по порядку');
   if(!mlNeed(G.inbox.find(m=>m.a&&m.a.t==='pst')))add('письмо не ждёт ответа');inv=1;page('hub',{t:'main'});page('psi');for(const m of G.inbox.slice(0,3)){page('inbox',{id:m.id})}
   if(go){if(!psYes(y+1))add('не удалось принять')}else if(!psNo())add('не удалось отказаться');if(psAsk())add('после ответа всё ещё ждём');page('pst');page('hub',{t:'main'})}
  const f=userFx();if(f){if(isFr(f.k)){n++;b0=uc().bal}fixTac();applyResult(f,quickSim(f))}
  const d=G.d;endDay();for(const m of G.inbox.slice(0,6))if(m.a&&/^ps[tg]$/.test(m.a.t)&&!MLP[m.f][1].some(x=>x[0].test(m.t)))add('письмо без картинки: '+m.t);
  for(const f of fxOn(d))if(!f.s)add('матч не сыгран '+fdy(d));const cl=fxOn(d).flatMap(f=>[f.h,f.a]);if(new Set(cl).size!==cl.length)add('клуб играет дважды в день '+fdy(d));
  if(mo(d)===7&&dm(d)===31&&G.y===Y){const T=G.pst;
   if(go){if(T.st!=='end'||T.pl.length!==4||new Set(T.pl).size!==4)add('турнир не закончен');else{const i=T.pl.indexOf(u()),v=(G.u.fin.prize||0);if(Math.abs(v-T.v*PSP[i])>1)add('призовые '+v+' вместо '+T.v*PSP[i]);
      const c=G.u.troph.some(t=>t.k==='PST_'+T.i&&t.y===Y);if(c!==(i===0))add('кубок в кабинете: '+c+' при месте '+(i+1));if((G.cer||[]).includes('PST_'+T.i)!==(i===0))add('награждение не по месту');cup=i+1}if(n!==3)add('летних матчей '+n)}
   else{if(T.st!=='no')add('отказ не сохранился');if(n!==2)add('после отказа летних матчей '+n)}page('pst');page('cal')}
  if(dm(d)===20&&[1,6].includes(mo(d))&&G.y===Y){const M=mfM(),f=G.u.fin,k=x=>M.reduce((q,m)=>q+(m.o[x]||0),0);for(const x in f)if(Math.abs(k(x)-f[x])>40)add('месяцы не сходятся: '+x+' '+k(x)+' и '+f[x]);for(const t of ['m','s','x']){U.mf=t;page('fin')}U.mf='m'}
  if(!G.sum){G.cer=[];G.gal=null}G.u.conf=Math.max(G.u.conf,50)}
 if(!inv)add('приглашения не было');if(!G.sum){add('итогов нет, отставка '+G.u.sacked);break}
 G.fx.forEach((f,i)=>f.id!==i&&add('номер матча сбился'));
 const s=G.sum,L=ssL(s);for(const k of ['tb','cu','rc','xi'])if(!s[k])add('в итогах нет '+k);if(s.xi&&(s.xi.length!==11||new Set(s.xi.map(x=>x[0])).size!==11))add('в команде года не 11');
 if(s.tb&&!s.tb.some(x=>x[1]===s.c&&x[0]===s.pos))add('место в таблице другое');if(s.tr.some(k=>!kName(k)))add('трофей без имени');if(s.gr&&s.gr.some(x=>x.b<=x.a))add('не вырос');
 G.gal=null;G.cer=[];for(SSI=0;SSI<L.length;SSI++)page('sum');SSI=0;SSF=1;for(const k of ['i','b','w','m']){uSmK=k;page('sum')}uSmK='i';out.push(uSea(Y)+(go?' турнир, место '+cup:' отдых')+', шагов '+L.length);
 await saveGame(1);await loadGame(1);ACT.sumOk();if(G.sum||SSF||cur().s!=='hub')add('после итогов не вернулись в центр')}
return{out,bad,date:fdy(G.d)}}"""

# старая карьера: новых полей нет вовсе
OLD = """()=>{const bad=[],t=(n,f)=>{try{f()}catch(e){bad.push('старая карьера, '+n+': '+e.message)}};const wipe=()=>{for(const k of ['pst','psh'])delete G[k];for(const k of ['fm','fmc','o0','o0y','o0c','o0d','dl'])delete G.u[k]};
while(G.d<D(G.y,11,10)){const f=userFx();if(f){fixTac();applyResult(f,quickSim(f))}endDay();G.cer=[]}wipe();
t('финансы',()=>{for(const k of ['m','s','x']){U.mf=k;go('fin')}U.mf='m';go('fin');if(!/До обновления/.test(app().textContent))bad.push('нет пояснения про старые месяцы')});t('турнир',()=>go('pst'));
t('до лета',()=>{while(!G.sum&&!G.u.sacked){const f=userFx();if(f){fixTac();applyResult(f,quickSim(f))}endDay();if(!G.sum){G.cer=[];G.gal=null}G.u.conf=Math.max(G.u.conf,50)}});
if(!G.sum)bad.push('старая карьера без итогов');else{for(const k of ['tb','me','pp','cu','dl','gr','gd','rc','xi','cf'])delete G.sum[k];const n=ssL(G.sum).length;if(n<3)bad.push('у старых итогов шагов '+n);t('старые итоги',()=>{for(SSI=0;SSI<n;SSI++){NAV=[{s:'sum',a:{}}];render();if(/undefined|NaN/.test(app().textContent))bad.push('мусор в старых итогах')}})}SSI=0;return bad}"""

# вид: что вылезло за рамку или легло на нижние кнопки
BOX = """()=>{const o=[],H=innerHeight,W=innerWidth,f=document.querySelector('.u-ft,.ss-ft'),t=f?Math.min(...[...f.querySelectorAll('button')].map(b=>b.getBoundingClientRect().top)):H;
for(const e of document.querySelectorAll('.ps-c>span,.ps-x,.ps-m,.ps-q,.mf-o,.mf-d,.mf-g,.mf-h,.mf-sd,.ss-l>*,.ss-w>*,.ss-tb,.ss-rc>div,.ps-l,.u-bs')){if(e.closest('.sc')&&!e.classList.contains('sc'))continue;const r=e.getBoundingClientRect();if(!r.width)continue;const n=e.className||e.tagName;
 if(r.bottom>t+1&&!e.closest('.ps-c')&&!e.closest('.u-pit'))o.push(n+' ниже кнопок на '+Math.round(r.bottom-t));if(r.right>W+1||r.left<-1)o.push(n+' за краем');const c=e.closest('.ps-c');if(c){const q=c.getBoundingClientRect();if(r.bottom>q.bottom+1||r.top<q.top-1)o.push('карточка тесна: '+n)}
 if(e.scrollWidth>e.clientWidth+2&&!/ell|sc/.test(n)&&getComputedStyle(e).overflow!=='hidden'&&e.children.length<9)o.push(n+' шире рамки на '+(e.scrollWidth-e.clientWidth))}
const h=document.querySelector('.ss-h');if(h){const b=h.getBoundingClientRect().bottom;for(const e of document.querySelectorAll('.ss-l>*,.ss-w>*'))if(e.getBoundingClientRect().top<b-4)o.push((e.className||e.tagName)+' на шапке')}
return[...new Set(o)]}"""


async def main():
    srv, url = serve(); err = []
    async with async_playwright() as p:
        b = await browser(p)
        for club, yes in (('Arsenal', [True, False]), ('Wrexham', [True, False]), ('Ajax', [False, True])):
            pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, club)
            r = await pg.evaluate(JS, yes); err += [club + ': ' + x for x in r['bad']]; print('   ', club, r['date'], r['out']); await pg.close()
        pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, 'Arsenal'); err += await pg.evaluate(OLD); await pg.close()
        for nm, vp in (('планшет', TABLET), ('телефон', PHONE)):
            pg = await b.new_page(viewport=vp); watch(pg, err); await career(pg, url, 'Nottingham Forest' if nm == 'планшет' else 'Borussia Dortmund')

            async def look(n, js):
                await pg.evaluate(js); await pg.wait_for_timeout(1300)
                err.extend(f'{nm}, {n}: {x}' for x in await pg.evaluate(BOX))
                await pg.screenshot(path=os.path.join(OUT, f"pre_{'t' if nm == 'планшет' else 'p'}_{n}.jpg"), type='jpeg', quality=85)
            await pg.evaluate("()=>{for(let i=0;i<4&&!psAsk();i++)endDay();G.pr=null}")
            await look('center', "()=>{NAV=[{s:'hub',a:{t:'main'}}];render()}"); await look('invite', "()=>go('psi')"); await look('bracket', "()=>{psYes(2);NAV=[{s:'hub',a:{t:'main'}}];go('pst')}")
            await pg.evaluate("""()=>{const c=uc(),L=G.pl.filter(p=>p&&p.c!=null&&p.c!==c.i&&!p.loan&&p.o<c.r+3&&p.o>c.r-9);movePl(L[5],c.i,c.tb*.2);movePl(P(c.sq[3]),L[9].c,c.tb*.3);window.live=q=>{while(!q()&&!G.u.sacked){const f=userFx();if(f){fixTac();applyResult(f,quickSim(f))}endDay();if(!G.sum){G.cer=[];G.gal=null}G.u.conf=Math.max(G.u.conf,50)}};live(()=>G.pst.st==='end')}""")
            await look('after', "()=>go('pst')"); await pg.evaluate("()=>live(()=>G.d>=D(G.y+1,3,12))")
            for t in 'msx': await look('money_' + t, f"()=>{{NAV=[{{s:'hub',a:{{t:'off'}}}}];U.mf='{t}';go('fin')}}")
            await pg.evaluate("()=>{live(()=>G.sum);if(!G.sum.tr.length)G.sum.tr=['CUP_ENG','PST_4','UCL','ENG1','LC_ENG'];G.gal=null;G.cer=[]}")
            for i in range(await pg.evaluate("ssL(G.sum).length")): await look(f'sum_{i}', f"()=>{{SSI={i};NAV=[{{s:'sum',a:{{}}}}];render()}}")
            await pg.close()
        await b.close()
    srv.shutdown(); return report('лето, деньги, итоги', err)
run(main)
