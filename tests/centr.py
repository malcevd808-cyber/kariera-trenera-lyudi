"""Центр, задачи, подарки, «Что изменилось» и «Только моменты»: старое сохранение, сезон без ошибок, тень матча идёт тем же путём"""
from lib import *

JS = r'''async () => {
  const E = [], ok = (n, x) => x || E.push(n), w = t => new Promise(r => setTimeout(r, t));
  SET.hn = 0;
  const vis = () => { const W = innerWidth, H = innerHeight; for (const b of document.querySelectorAll('.u-uts button,.u-nv button,.c5a button,.zd-r,.c5j button')) { const r = b.getBoundingClientRect(); if (!r.width) continue; if (r.left < -1 || r.right > W + 1) E.push('за краем: ' + b.textContent.slice(0, 30)); if (r.height < (TBL() ? 40 : 43.5)) E.push('мелкая кнопка ' + r.height.toFixed(0) + ': ' + b.textContent.slice(0, 30)); } };
  // разделов шесть, сверху четыре кнопки
  home(); await w(500);
  ok('шесть разделов', document.querySelectorAll('.u-nv button').length === 6);
  ok('четыре кнопки', document.querySelectorAll('.u-uts button').length === 4);
  ok('три задачи', document.querySelectorAll('.zd-r').length === 3);
  vis();
  ACT.uMore(); ok('Ещё', document.querySelectorAll('.u-op').length === 5); closeM();
  // старая карьера без задач
  delete G.zd; U.pb = null; home(); ok('старое сохранение', G.zd && G.zd.L.length === 3);
  // каждая задача: слова, счёт, строка
  const seen = {};
  for (let i = 0; i < 400; i++) { G.zd.L = []; G.zd.ls = []; zTick(); for (const t of G.zd.L) { seen[t.k] = 1; const s = zSt(t), h = zRow(t, 0); if (/undefined|NaN|null/.test(h)) E.push(t.k + ': ' + h.slice(0, 200)); if (s.ok) E.push('сразу готова: ' + t.k); if (!(t.r[1] > 0)) E.push('пустая награда ' + t.k); } }
  ok('видов задач ' + Object.keys(seen).length, Object.keys(seen).length >= 7);
  // награда и подарок
  const b0 = uc().tb; G.zd.L[0] = { ...G.zd.L[0], ok: 1, r: ['mon', 5e6] }; G.zd.n = 4; home();
  document.querySelector('.zd-r.ok').click(); await w(250);
  ok('деньги пришли', uc().tb === b0 + 5e6); ok('подарок ждёт', G.zd.g === 1);
  ACT.zdX(); await w(350); const g = document.querySelectorAll('.zd-g button'); ok('три подарка', g.length === 3);
  for (const x of g) { const r = x.getBoundingClientRect(); ok('подарок на экране', r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight); }
  g[0].click(); await w(250); ok('подарок взят', !G.zd.g); ACT.zdX(); await w(350);
  for (const k in ZGF) if (ZGF[k].ok()) { const t = ZGF[k].t(); if (/undefined|NaN/.test(t)) E.push('подарок ' + k + ': ' + t); ZGF[k].f(); }
  ok('состав цел', uc().sq.map(P).every(p => p && p.o <= 99 && p.at.every(a => a > 0 && a < 100)));
  // четыре месяца: на кону, что впереди, итог матча
  let po = 0, st = 0;
  for (let i = 0; i < 130; i++) {
    const f = userFx();
    if (f) { const s = cStake(f); if (s.length) st++; if (/undefined|NaN/.test(s.join())) E.push('на кону: ' + s); fixTac(); const r = quickSim(f); applyResult(f, r); const h = zPost(f); if (h) po++; if (/undefined|NaN/.test(h)) E.push('итог: ' + h.slice(0, 200)); }
    endDay(); G.cer = null;
    const n = cNext(5); if (n.some(x => !(x.d > G.d) || !x.t || /undefined|NaN/.test(x.t))) E.push('впереди: ' + JSON.stringify(n).slice(0, 200));
    zTick(); if (/undefined|NaN/.test(cHook())) E.push('зацепка');
  }
  ok('на кону ' + st, st > 8); ok('итогов ' + po, po > 8);
  home(); await w(400); vis();
  // рост: график у каждого, раз в месяц показ
  for (const p of squad(G.u.club)) if (/undefined|NaN|Infinity/.test(gwLine(p))) E.push('график ' + p.n);
  ok('рост записан', Object.keys(G.u.gr || {}).length > 2);
  const gr = G.u.gr; delete G.u.gr; ok('старое сохранение без роста', gwLine(squad(G.u.club)[0]).includes('svg')); G.u.gr = gr;
  document.querySelector('.zd-v')?.remove(); G.u.gw = { d: G.d, up: squad(G.u.club).slice(0, 6).map(p => [p.id, 1]), dn: [[squad(G.u.club)[8].id, -1]] };
  home(); await w(700); ok('команда выросла', document.querySelectorAll('.gw-g button').length === 4 && !G.u.gw);
  for (const x of document.querySelectorAll('.zd-o button')) { const r = x.getBoundingClientRect(); ok('рост на экране', r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight); }
  ACT.zdX(); await w(350);
  // «Только моменты»: та же игра, что и целиком
  while (!userFx()) endDay(); G.cer = null; fixTac();
  const f = userFx(), T = () => [tacOf(f.h), tacOf(f.a)].map(t => JSON.parse(JSON.stringify(t))), u = f.h === G.u.club ? 0 : 1, rs = RS;
  const A = new Match(f, T(), { user: u, len: 120 }); MO.take(A); const s0 = MO.rs; while (!A.brk) A.step(1 / 40);
  const a = [A.s, A.st.sh, A.ev.length, MO.n].join('|');
  RS = rs; const B = new Match(f, T(), { user: u, len: 120 }); MO.m = null; MO.take(B); MO.rs = s0;
  while (!B.brk) { MO.look(50); const k = MO.plan(); rnd(); for (let i = 0; i < Math.max(1, Math.min(k, 30)); i++) { B.step(1 / 40); if (B.brk) break; } }
  ok('тень: ' + a + ' и ' + [B.s, B.st.sh, B.ev.length, MO.n].join('|'), a === [B.s, B.st.sh, B.ev.length, MO.n].join('|')); MO.m = null;
  // и вживую в плоском виде: занавес есть, тайм кончается
  SET.intro = 0; SET.m3 = 0; SET.snd = 0; go('pre'); await w(300); ACT.moP(); for (let i = 0; i < 100 && cur().s !== 'match'; i++) await w(100);
  let cu = 0; const t0 = performance.now(); while (cur().s === 'match' && !MV.m.brk && performance.now() - t0 < 150000) { await w(60); if (document.querySelector('#moc')) cu++; }
  ok('занавес', cu > 3); ok('тайм кончился', !!MV.m && !!MV.m.brk);
  return E;
}'''


async def main():
    srv, url = serve()
    bad = []
    async with async_playwright() as p:
        b = await browser(p)
        for n, vp in [('планшет', TABLET), ('телефон', PHONE)]:
            pg = await b.new_page(viewport=vp)
            err = []
            watch(pg, err)
            await career(pg, url, 'Manchester United')
            await pg.evaluate("for (let i = 0; i < 50; i++) { const f = userFx(); if (f) simAuto(f); endDay(); G.cer = null }")
            r = await pg.evaluate(JS)
            print('OK  ' if not (r or err) else 'СБОЙ', n, r, err[:3])
            bad += r + err
            await pg.close()
        await b.close()
    srv.shutdown()
    return not bad


run(main)
