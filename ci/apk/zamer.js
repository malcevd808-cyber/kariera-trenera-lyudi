// секундомер загрузки 3D-матча. Пока идёт замер, игра не уходит в плоский вид
window.ZAMER = async () => {
  await trxLib();
  const A = (window.__A = {}), T = () => performance.now();
  const w = (o, n, k = n) => {
    const f = o && o[n];
    if (typeof f !== 'function') return;
    o[n] = function (...a) {
      const t = T(), e = () => { A[k] = A[k] || [0, 0]; A[k][0] += T() - t; A[k][1]++; };
      const r = f.apply(this, a);
      if (r && r.then) return r.then(x => (e(), x), x => (e(), Promise.reject(x)));
      e();
      return r;
    };
  };
  const K = TRX.ObKit.prototype, S = TRX.Pole3.prototype;
  for (const n of ['low', 'paint', 'sheet', 'relief', 'chart', 'raw', 'big', 'geo', 'wear', 'face']) w(K, n);
  for (const n of ['init', 'warm', 'player', 'size']) w(S, n, 'сцена ' + n);
  for (const n of ['man', 'judges', 'staff', 'ads']) w(POLE3, n, 'матч ' + n);
  w(window, 'headsFor');
  const P = POLE3; let r = P.ready;
  Object.defineProperty(P, 't0', { configurable: true, get: () => performance.now(), set() { window.__t0 = performance.now(); for (const k in A) delete A[k]; } });
  Object.defineProperty(P, 'ready', { configurable: true, get: () => r, set(v) { if (v && !window.__rd) { window.__rd = performance.now(); window.__A1 = JSON.parse(JSON.stringify(A)); window.__pr = P.S.r.info.programs.length; } r = v; } });
};
