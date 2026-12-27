"""Музей и медпункт на панорамах: кубки на полках, легенды, рекорды, лазарет, просьба об оборудовании, пустая карьера"""
from lib import *

JS = r'''async () => {
  const E = [], ok = (n, x) => x || E.push(n), w = t => new Promise(r => setTimeout(r, t)), h0 = JSON.stringify(G).length;
  G.u.troph = []; U.mz = 'tr'; go('muz'); await w(900);
  ok('пустой музей', /Полки ждут/.test(document.body.innerText) || /полки ждут/i.test(document.body.innerText));
  ACT.mzT('le'); ACT.mzT('re'); await w(200);
  const K = ['UCL', 'ENG1', 'CUP_ENG', 'LC_ENG', 'SC_ENG', 'EL', 'ECL', 'USC'];
  for (let i = 0; i < 24; i++) G.u.troph.push({ k: K[i % 8], y: 2020 + (i / 8 | 0), c: G.u.club });
  ACT.mzT('tr'); await w(900);
  ok('кубков на полках 8', document.querySelectorAll('.mz-c').length === 8);
  ok('кубок стоит на тумбе', (() => { const r = document.querySelector('.mz-c').children[0].getBoundingClientRect(), p = document.querySelector('.mz-c').getBoundingClientRect(); return r.bottom - p.y < 20 && r.height > 60; })());
  for (let i = 0; i < 8; i++) ACT.mzI(i);
  ok('три победы', /3 победы/.test(document.querySelector('.mz-k').innerText));
  ACT.mzT('le'); ok('легенды', document.querySelectorAll('.mz-p').length === 10);
  ACT.mzT('re'); ok('рекорды', document.querySelectorAll('.mz-r').length > 3);
  const p = squad(G.u.club)[4]; p.inj = { n: 'Ушиб', u: G.d + 5 };
  go('mdp'); await w(900);
  ok('раненый в лазарете', document.querySelector('.mz-k').innerText.includes(sn(p)));
  for (const k of ['mas', 'cryo', 'mrt', 'la']) ACT.mdP(k);
  ACT.mdP('mrt'); await w(1200);
  const b = document.querySelector('.mz-k .u-bt'), r = b.getBoundingClientRect();
  ok('кнопка 44', r.height >= 43.5 && r.right <= innerWidth && r.bottom <= innerHeight);
  b.click(); await w(400); ok('телефон', cur().s === 'tel' && U.tq === 'eq.mrt');
  for (const s of ['kba', 'muz', 'mdp', 'kba']) { go(s); await w(400); }
  ok('база на месте', document.querySelectorAll('.kb-li button').length === 4 && !!document.querySelector('.kb-de .u-bt'));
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
            await pg.evaluate("for (let i = 0; i < 60 && G.y; i++) endDay()")
            r = await pg.evaluate(JS)
            print('OK  ' if not (r or err) else 'СБОЙ', n, r, err[:3])
            bad += r + err
            await pg.close()
        await b.close()
    srv.shutdown()
    return not bad


run(main)
