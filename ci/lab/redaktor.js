// opt {"size":[1280,800]}
// Редактор внешности: строки всех вкладок для каждого нового и старого варианта
await trxLib();
const p = uc().sq.map(P).find(p => p.n.includes('Bruno')); let bad = 0, n = 0;
OBE.p = p;
for (let hs = 0; hs < OBN.hs.length; hs++) for (let bd = 0; bd < OBN.bd.length; bd++) {
  (CDB.ob = CDB.ob || {})[pkey(p)] = [3, hs, 1, bd, 0, null, { fd: hs % 4, ri: bd % 4, tc: bd % 10 }];
  for (const t of [0, 1, 2]) { OBE.tab = t; const h = obeRows(p); n++; if (/undefined|NaN|null/.test(h)) { bad++; if (bad < 4) lab.log('плохо', hs, bd, t, h.match(/.{40}(undefined|NaN|null).{20}/)[0]); } if (!t && (!h.includes('>' + OBN.hs[hs] + '<') || !h.includes('>' + OBN.bd[bd] + '<'))) { bad++; lab.log('нет имени', hs, bd); } }
  const o = obOf(p); if (o.hs !== hs || o.bd !== bd) { bad++; lab.log('не сохранилось', hs, bd, o.hs, o.bd); }
}
lab.log('проверено', n, 'плохих', bad, 'причёсок', OBN.hs.length, 'бород', OBN.bd.length, 'лиц', OBGL.length);
OBE.tab = 0; lab.log(obeRows(p).replace(/<svg.*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 300));
