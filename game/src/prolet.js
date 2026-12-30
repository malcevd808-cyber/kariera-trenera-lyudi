'use strict';
// ---------- перед матчем камера пролетает над стадионом хозяев ----------
// SET.sf: 0 никогда, 1 только большие матчи, 2 перед каждым. Сцена та же, что в осмотре (lib3/stad.entry.js):
// настоящий вид стадиона, стройка, если она идёт, погода и время суток этого матча, полные трибуны.
// Сначала пролёт, и только когда его сцена закрыта, начинается заставка с тоннелем и матчем: две 3D-сцены разом держать нельзя.
const PRO = {
  S: null,
  k: 0,
  arm: 0,
  want(f) {
    const v = SET.sf ?? 2;
    return SET.p3 !== 0 && v > 0 && (v === 2 || tnBig(f)) && !this.bad;
  },
  on() {
    const c = cur();
    return c.s === 'pro' && c.a.f === this.f;
  },
  go(f, next) {
    this.close();
    this.f = f.id;
    this.next = next;
    NAV = [
      { s: 'hub', a: { t: 'main' } },
      { s: 'pro', a: { f: f.id } },
    ];
    render();
  },
  html(f) {
    const H = C(f.h),
      A = C(f.a),
      w = wxOf(f),
      cap = stMatch(f, H).cap,
      st = venue(f) || 'Стадион';
    return `<div class="scr prs st3 fl pro" id="prl"><div class="pr3" id="pr3"></div><div class="tk-ld" id="tkl">${badge(H)}<b class="wd">${esc(st)}</b><i><u id="tkp"></u></i></div><div class="pro-t" id="prt"><small>${[kName(f.k), rName(f)].filter(Boolean).join(', ')}</small><b class="wd">${esc(st)}</b><span class="pro-m">${badge(H)}${esc(cn(H))}<i></i>${esc(cn(A))}${badge(A)}</span><span>${kNum(cap)} мест, ${WXT[w.t]}, ${WXN[w.w].toLowerCase()}, ${w.c > 0 ? '+' : ''}${w.c}°</span></div><div class="st3-b"><button class="u-bt" data-a="prN">Пропустить</button></div></div>`;
  },
  async load() {
    if (this.S || this.job) return;
    const f = G.fx[this.f],
      k = ++this.k,
      ok = () => {
        if (k !== this.k || !this.on()) throw PRS;
      },
      bar = v => {
        const e = $('#tkp');
        if (e) e.style.transform = `scaleX(${v})`;
      },
      H = C(f.h),
      A = C(f.a);
    this.job = 1;
    // долго ждать не заставляем
    this.t = setTimeout(() => k === this.k && this.job && this.end(), 9000);
    try {
      bar(0.15);
      await trxLib();
      ok();
      const ads = await POLE3.ads(f, H).catch(() => null);
      ok();
      bar(0.45);
      await new Promise(r => setTimeout(r, 30));
      const S = (this.S = stScene());
      await S.init({
        wx: wxOf(f),
        c1: H.c1,
        c2: H.c2,
        a1: A.c1,
        ink: ink(H.c1),
        name: cn(H),
        away: cn(A),
        ab: H.ab,
        sign: stMU(H) && stOf(H).t === 'ot' ? 'Old Trafford' : venue(f) || cn(H),
        cup: kName(f.k),
        seed: 1 + (hash('город' + (H.k0 || H.n)) % 9000),
        ads,
        live: 1,
        std: stMatch(f, H),
      });
      ok();
      bar(0.9);
      $('#pr3').appendChild(S.r.domElement);
      this.q = Math.min(1.5, window.devicePixelRatio || 1);
      this.fit();
      S.mode('pro');
      S.pv = hash('пролёт' + f.id) % 3;
      S.flyT = 9.5;
      S.warm();
      S.render(0.001);
      S.t0 = S.time;
      bar(1);
      clearTimeout(this.t);
      this.job = 0;
      $('#tkl')?.classList.add('off');
      $('#prt')?.classList.add('on');
      this.last = this.ft = this.fn = this.t1 = 0;
      SFX.on();
      requestAnimationFrame(x => this.loop(x, S));
    } catch (e) {
      if (e !== PRS) console.warn('prolet', e);
      if (k !== this.k) return;
      // не вышло: больше в этот раз не пробуем, матч важнее
      if (e !== PRS) this.bad = 1;
      if (this.on()) this.end();
      else this.close();
    }
  },
  fit() {
    const S = this.S,
      h = $('#pr3');
    if (!S || !h) return;
    const w = h.clientWidth || innerWidth,
      g = h.clientHeight || innerHeight;
    S.r.setPixelRatio(1);
    S.r.setSize(Math.round(w * this.q), Math.round(g * this.q), false);
    S.r.domElement.style.cssText = 'width:100%;height:100%;display:block';
    S.c.aspect = w / g;
    S.c.updateProjectionMatrix();
  },
  loop(t, S) {
    if (S !== this.S) return;
    if (!this.on()) return this.close();
    requestAnimationFrame(x => this.loop(x, S));
    if (document.hidden) return;
    const raw = t - (this.last || t);
    this.last = t;
    if (raw > 0 && raw < 400) {
      this.ft += raw;
      if (++this.fn === 18) {
        const m = this.ft / 18;
        this.ft = this.fn = 0;
        if (m > 30 && this.q > 0.65) {
          this.q = Math.max(0.6, this.q * 0.78);
          this.fit();
        }
      }
    }
    S.render(clamp(raw / 1000, 0, 0.08));
    const p = (S.time - S.t0) / S.flyT;
    SFX.lvl(0.04 + 0.16 * clamp(p, 0, 1));
    // на очень медленном планшете пролёт не тянется дольше пятнадцати секунд
    if (S.flown || t - (this.t1 = this.t1 || t) > 15000) this.end();
  },
  // сцена закрыта полностью, потом всё остальное
  end() {
    const n = this.next;
    this.close();
    if (n) n();
  },
  close() {
    this.k++;
    clearTimeout(this.t);
    this.job = 0;
    this.next = null;
    const s = this.S;
    this.S = null;
    if (!s) return;
    try {
      s.free();
    } catch (e) {}
    if (s.r && s.r.domElement.parentNode) {
      s.r.domElement.remove();
      SFX.off();
    }
  },
};
SCR.pro = a => PRO.html(G.fx[a.f]);
SCR.pro.after = () => PRO.load();
ACT.prN = () => cur().s === 'pro' && PRO.end();
document.addEventListener('pointerup', e => {
  if (cur().s === 'pro' && !e.target.closest('button') && PRO.S && !PRO.job && PRO.S.time - PRO.S.t0 > 0.5) PRO.end();
});
window.addEventListener('resize', () => PRO.S && !PRO.job && PRO.fit());
{
  // своя музыка тренера на время пролёта молчит, слышен стадион
  const mu = MUS.on;
  MUS.on = function () {
    return cur().s !== 'pro' && mu.call(this);
  };
}
{
  const go_ = INT.go;
  INT.go = function (f) {
    if (!PRO.want(f)) return go_.call(this, f);
    PRO.go(f, () => go_.call(this, f));
  };
  // заставка выключена: пролёт идёт прямо перед матчем
  const m = LDG.match,
    p = ACT.play;
  LDG.match = function (f, ...a) {
    if (!PRO.arm || SET.intro || !PRO.want(f)) return m.call(this, f, ...a);
    PRO.arm = 0;
    PRO.go(f, () => m.call(this, f, ...a));
  };
  ACT.play = (...a) => {
    PRO.arm = 1;
    PRO.bad = 0;
    try {
      return p(...a);
    } finally {
      PRO.arm = 0;
    }
  };
  if (typeof uSt !== 'undefined') {
    const o = uSt.m;
    uSt.m = () => {
      const L = o(),
        i = L.findIndex(x => String(x).includes('Выход из тоннеля'));
      L.splice(
        i < 0 ? L.length : i,
        0,
        uSel(
          'sf',
          'Пролёт над стадионом',
          SET.sf ?? 2,
          [
            [2, 'Все матчи'],
            [1, 'Большие матчи'],
            [0, 'Выключен'],
          ],
          v => ACT.stS('sf', v)
        )
      );
      return L;
    };
  }
}
