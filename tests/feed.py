"""Лента за два сезона: посты не противоречат игре, тексты не повторяются чаще трёх раз, нигде нет undefined."""
from lib import *

JS = """async days=>{const bad=[],cnt={},all={},kinds={},per={};let n=0,quiet=0,run=0;const add=(x,o)=>bad.length<12&&bad.push(x+' | '+o.k+' | '+o.t);
const flush=fdFlush;let L0=G.tbl;const lead={};
fdFlush=()=>{const was=new Set((G.feed||[]).map(o=>o.id));flush();for(const o of (G.feed||[]).filter(o=>!was.has(o.id))){n++;kinds[o.k]=(kinds[o.k]||0)+1;const y=G.y+'|'+o.t;cnt[y]=(cnt[y]||0)+1;
 // текст
 if(/undefined|NaN|null|\\{|\\}|\\[object/.test(o.t)||!o.t.trim())add('мусор в тексте',o);
 if(!FDK[o.k])add('нет вида',o);const nm=o.t.match(/«[^»]+»/g)||[];if(new Set(nm).size!==nm.length)add('клуб назван дважды',o);
 if(o.p!=null&&!P(o.p))add('нет игрока',o);
 // факты
 const u=G.u.club,f=o.f!=null?G.fx[o.f]:null,c=o.c||[],p=o.p!=null?P(o.p):null;
 if(['win','winbig','winlate','draw','loss','lossbig','ups'].includes(o.k)){if(!f||!f.s)add('матч не сыгран',o);else{if(o.s!==f.s.join(':'))add('счёт не тот',o);const m=(o.t.match(/(\\d+):(\\d+)/)||[]).slice(1).map(Number);if(m.length&&[...m].sort().join()!==[...f.s].sort().join())add('счёт в тексте не тот',o);
   const i=o.k==='ups'?(f.s[0]>f.s[1]?0:1):f.h===u?0:1,d=f.s[i]-f.s[1-i];if(o.k!=='ups'&&f.h!==u&&f.a!==u)add('не наш матч',o);if((o.k.startsWith('win')||o.k==='ups')&&d<=0)add('победы не было',o);if(o.k==='draw'&&d)add('не ничья',o);if(o.k.startsWith('loss')&&d>=0)add('не поражение',o);if(m.length&&(o.k.startsWith('win')||o.k==='ups')&&m[0]<=m[1])add('счёт наоборот',o);if(m.length&&o.k.startsWith('loss')&&m[0]>=m[1])add('счёт наоборот',o)}}
 if(o.k==='hat'){const k=f&&f.det?f.det.ev.filter(e=>e.t==='g'&&e.p===o.p).length:0;if(k<3)add('хет-трика не было: '+k,o)}
 if(o.k==='goals'){const g=+(o.t.match(/\\d+/)||[0])[0];if(g&&(p.s[1]<g||p.s[1]>g+4))add('голов '+p.s[1],o)}
 if(['buy','lnin'].includes(o.k)&&!G.tlog.slice(0,60).some(x=>x.p===o.p&&x.t===u))add('к нам не переходил',o);
 if(['sell','lnout'].includes(o.k)&&!G.tlog.slice(0,60).some(x=>x.p===o.p&&x.f===u))add('от нас не уходил',o);
 if(['trn','trf'].includes(o.k)){const x=G.tlog.slice(0,120).find(x=>x.p===o.p);if(!x||x.t!==c[0]||x.l||(o.k==='trf')!==!x.fee)add('такого перехода нет',o)}
 if(o.k==='rum'&&!all['of'+o.p]&&!G.offers.some(x=>x.p===o.p))add('предложения не было',o);
 if(o.k==='inj'&&!(p.inj&&o.d<=p.inj.u))add('не травмирован',o);
 if(['top','topme'].includes(o.k)){const t=table(uc().lg)[0].c;if(t!==c[0])add('лидер другой: '+cn(t),o);if((o.k==='topme')!==(t===u))add('чужое первое место',o)}
 if(o.k==='streak'&&!(G.u.rc&&G.u.rc.cw>=4))add('серии нет',o);
 if(o.k==='pom'&&!(G.aw[0]&&G.aw[0].p.p===o.p))add('игрок месяца другой',o);
 if(o.k==='tow'&&(o.x.length!==11||new Set(o.x).size!==11||o.x.some(i=>!P(i))))add('в команде тура не 11',o);
 if(o.k==='cup'&&!G.u.troph.some(t=>t.c===u&&t.k===o.k0))add('трофея нет',o);
 if(o.k==='ctr'&&!(p.c===u&&p.ctr-G.d>150))add('контракт не продлён',o);
 if(o.k==='derby'&&!isDrb(f))add('не дерби',o);
 if(['next','derby'].includes(o.k)&&!(f.d===o.d+1&&(f.h===u||f.a===u)))add('матч не завтра',o);
 if(o.k==='sack'&&!C(c[0]).vac&&!C(c[0]).mg)add('тренер на месте',o);
 // вид карточки не должен падать
 try{const h=fdCard(o)+fdCom(o).map(x=>x.n+x.t).join('');if(/undefined|NaN|\\[object/.test(h))add('мусор в карточке',o)}catch(e){add('карточка: '+e.message,o)}
 const q=fdCom(o);if(q.length<4||q.length>6)add('комментариев '+q.length,o)}
 if((G.feed||[]).length>FDX)bad.push('в ленте больше '+FDX)};
wageCap=()=>1e9;
for(let i=0;i<days;i++){for(const o of G.offers)all['of'+o.p]=1;const f=userFx();if(f){fixTac();applyResult(f,quickSim(f))}
 const b=n;if(i%23===7&&winOpen(G.d)){const p=uc().sq.map(P).filter(p=>!p.loan).sort((a,b)=>a.o-b.o)[1];if(p&&uc().sq.length>22){const t=G.clubs.find(x=>x.i!==G.u.club&&x.sq.length<28);movePl(p,t.i,1e6)}}
 if(i%40===12){const y=G.u.acad[0];if(y){const p=promote(y.id);if(p){G.u.tac.sub[0]=p.id}}}
 if(dm(G.d)===5){SK={on:0,ren:[]};autoRenew();SK=null}
 endDay();G.cer=[];G.sum=null;G.gal=null;G.u.sacked=0;G.u.conf=Math.max(G.u.conf,60);if(n===b)quiet++}
const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,4);
const w=G.feed.map(o=>o.id);return{date:fdy(G.d),n,quiet,kinds,none:Object.keys(FDK).filter(k=>!kinds[k]),top,bad,size:JSON.stringify(G.feed).length,few:Object.keys(FDT).filter(k=>FDT[k].length<6)}}"""


async def main():
    srv, url = serve(); err = []; seen = set(); none = None
    async with async_playwright() as p:
        b = await browser(p)
        for club in ('Real Madrid', 'Wrexham', 'Ajax'):
            pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, club)
            r = await pg.evaluate(JS, 700); err += [club + ': ' + x for x in r['bad']]
            print('   ', club, r['date'], 'постов', r['n'], 'дней без новостей', r['quiet'], 'в сохранении', r['size'] // 1024, 'КБ'); print('      чаще всего:', r['top'][:2])
            if r['top'][0][1] > 3: err.append(f"{club}: текст повторился {r['top'][0][1]} раз за сезон: {r['top'][0][0]}")
            if r['few']: err.append('меньше шести текстов: ' + ', '.join(r['few']))
            none = set(r['none']) if none is None else none & set(r['none'])
            await pg.close()
        # редкие поводы: вызываем сами
        pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, 'Arsenal')
        r = await pg.evaluate("""()=>{const c=uc(),o={},T=(k,f)=>{FDD=[];f();const x=FDD.find(x=>x.k===k);if(!x){o[k]='нет поста';return}for(const s of FDT[k])for(const w of s.match(/\\{(\\w+)\\}/g)||[])if(x.v[w.slice(1,-1)]==null)o[k]='нет данных для '+w;fdFlush();const q=G.feed.find(q=>q.k===k);if(!q||/undefined|NaN|\\{/.test(q.t+fdCard(q)))o[k]='плохая карточка'};
          c.tb=5e8;const L=G.pl.filter(p=>p&&p.c!=null&&p.c!==c.i&&!p.loan&&p.o<c.r-3);
          T('buy',()=>finishBuy({p:L[5].id,deal:{fee:1e6}},{w:1e4,y:2,role:1,b:0}));DLQ=[];
          T('lnin',()=>{const p=L.find(p=>rankIn(p)>16);p.ll=1;loanReq(p.id)});DLQ=[];
          T('lnout',()=>movePl(P(c.sq[c.sq.length-1]),L[9].c,0,{loan:G.d+100}));
          T('kept',()=>msg('Новости','Тренер сдержал слово','Обещание выполнено: дать шанс молодым. Болельщики и пресса это заметили.'));
          T('lie',()=>msg('Новости','Тренер не сдержал слово','Обещание не выполнено: трофей в этом сезоне. На следующей пресс-конференции об этом спросят.'));
          T('press',()=>msg('Новости','Тренер ответил критикам',JR[1].n+', «'+JR[1].m+'»: коротко.'));
          T('ret',()=>msg('Новости','Иван Петров завершил карьеру','36 лет, Испания.'));
          T('look',()=>{G.short=[L[30].id];G.d=D(G.y,7,20);for(let i=0;i<900&&!FDD.some(x=>x.k==='look');i++)fdSoon()});
          T('gb',()=>{G.gold=[{y:G.y,o:0,w:{i:L[2].id,n:L[2].n,c:'Клуб',ci:L[2].c}}];msg('Золотой мяч','Победитель: кто-то','',{t:'gala',y:G.y})});
          return o}""")
        err += [f'{k}: {v}' for k, v in r.items()]; none -= {'buy', 'lnin', 'lnout', 'kept', 'lie', 'press', 'ret', 'look', 'gb'}; await pg.close()
        # старая карьера без ленты открывается, лента пуста, экран работает
        pg = await b.new_page(viewport=TABLET); watch(pg, err); await career(pg, url, 'Arsenal')
        s = await pg.evaluate("()=>{delete G.feed;delete G.fdn;delete G.fdy;delete G.fdi;FDD=[];home();go('feed');const a=document.querySelector('.u-em')?.textContent;back();endDay();home();return[a,cur().s]}")
        if not s[0] or s[1] != 'hub': err.append(f'старая карьера: {s}')
        await b.close()
    print('    ни разу не встретились:', ', '.join(sorted(none)) or 'нет таких'); srv.shutdown(); return report('лента', err)
run(main)
