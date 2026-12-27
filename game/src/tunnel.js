'use strict';
// ---------- the teams come out of the tunnel before a big match ----------
// SET.tn: 0 never, 1 big matches (derby, final, the late rounds of Europe, two strong sides), 2 every match
function tnBig(f) {
  if (isFr(f.k)) return f.r === 'F';
  if (f.r === 'F' || isDrb(f)) return true;
  if (EUR[f.k] && (f.ko || typeof f.r !== 'number')) return true;
  const t = LG[f.k]
    ? table(f.k)
        .slice(0, 4)
        .map(x => x.c)
    : [];
  if (t.includes(f.h) && t.includes(f.a) && f.r >= 8) return true;
  return Math.min(C(f.h).r, C(f.a).r) >= 84;
}
const tnOn = f => SET.p3 !== 0 && SET.tn !== 0 && (SET.tn === 2 || tnBig(f));
// the panel on the wall: crest of the hosts and their colours
function tnArt(c, cr) {
  const v = document.createElement('canvas');
  v.width = v.height = 1024;
  const x = v.getContext('2d');
  if (cr) {
    const h = 520,
      w = (h * (cr.width || 1)) / (cr.height || 1);
    x.globalAlpha = 0.95;
    x.drawImage(cr, 512 - w / 2, 170, w, h);
  }
  x.globalAlpha = 0.9;
  x.fillStyle = '#FFFFFF';
  x.textAlign = 'center';
  const t = cn(c).toUpperCase(),
    F = z => `900 ${z}px "Flex Wide","Golos Text",sans-serif`;
  x.font = F(92);
  const w = x.measureText(t).width;
  if (w > 860) x.font = F((92 * 860) / w);
  x.fillText(t, 512, 830);
  return v;
}
const TUN = Object.assign(Object.create(PRS), {
  S: null,
  k: 0,
  wt: null,
  vr: 0,
  rd: 0,
  on() {
    const c = cur();
    return c.s === 'intro' && c.a.f === this.f;
  },
  // who walks: the captain first, then the strongest of the line-up
  team(i, f, n) {
    const T = tacOf(i ? f.a : f.h),
      L = T.xi.filter(id => id != null && P(id)).map(P),
      cap =
        (T.cap != null && L.find(p => p.id === T.cap)) ||
        L.filter(p => p.pos[0] !== 'GK').sort((a, b) => b.o - a.o)[0],
      gk = L.find(p => p.pos[0] === 'GK' && p !== cap);
    return [cap, gk, ...L.filter(p => p !== cap && p !== gk).sort((a, b) => b.o - a.o)]
      .filter(Boolean)
      .slice(0, n);
  },
  // loads while the poster of the match is on the screen
  async pre(f) {
    this.close();
    const tk = ++this.k,
      ok = () => {
        if (tk !== this.k || !this.on()) throw PRS;
      };
    this.f = f.id;
    this.rd = 0;
    try {
      await trxLib();
      ok();
      const H = C(f.h),
        A = C(f.a),
        K = kits(H, A),
        G2 = fmGks(H, A, K),
        cv = document.createElement('canvas'),
        S = new TRX.Tunnel(cv, 'img/pitch/', 'img/press/m/');
      this.S = S;
      const n = TBL() ? 5 : 4,
        L = [this.team(0, f, n), this.team(1, f, n)],
        all = [...L[0], ...L[1]],
        [hd, crH, crA] = await Promise.all([
          headsFor(all),
          crImg(H),
          crImg(A),
          kitBase(),
          document.fonts ? document.fonts.load('900 60px "Flex Wide"', cn(H)) : 0,
        ]);
      await S.init({
        dir: 'img/tunnel/',
        moves: 'img/sign/moves.bin',
        col: cl3(uSolid(H)),
        art: tnArt(H, crH),
      });
      ok();
      const plan = [],
        seen = [];
      L.forEach((T, i) =>
        T.forEach((p, j) => {
          const c = i ? A : H,
            bu = !j && !PH[pkey(p)] && buOn() && buGet(faceOf(p)),
            // the captains are shown close, they must not look like brothers
            h0 = hd[all.indexOf(p)],
            h = !(h0 && h0.ob) && bu && HEADS[bu.h] && !seen.includes(bu.h) ? bu.h : h0,
            k = p.pos[0] === 'GK' ? G2[i] : K[i],
            r = seeded(hash('tn' + p.id));
          seen.push(h);
          plan.push({
            id: h,
            kt: () => kitSkin(h, k, { no: p.no, nm: sn(p), cr: i ? crA : crH }),
            o: {
              p,
              side: i,
              cap: j ? 0 : 1,
              row: j,
              x: i ? 0.72 : -0.72,
              dx: (r() - 0.5) * 0.16,
              dz: j ? (r() - 0.5) * 0.26 : 0,
              w: ['walk', 'walk2', 'walk3'][Math.floor(r() * 3)],
              p0: r() * 1.05,
              s: clamp((p.ht || 181) / 181, 0.92, 1.1),
              eb: r() * 0.3,
            },
          });
        })
      );
      // the referee goes first, between the captains
      const rf =
        Object.keys(HEADS).find(h => !plan.some(x => String(x.id) === h) && HEADS[h][2] < 70) ||
        'Male_Adult_08';
      plan.push({
        id: rf,
        kt: () => kitSkin(rf, { c: '#15181E', d: '#E8F04A', p: 's' }, {}),
        o: { row: -0.75, x: 0, w: 'walk', p0: 0.3, s: 1, ref: 1 },
      });
      const q = plan.slice(),
        work = async () => {
          while (q.length) {
            const z = q.shift();
            try {
              const c = await z.kt(),
                m = await S.add(z.id, 1, z.o.cap ? 0 : 512, () => c);
              ok();
              S.join(m, z.o);
            } catch (e) {
              if (e === PRS) throw e;
              console.warn('tunnel', z.id, e.message);
            }
          }
        };
      await Promise.all([work(), work()]);
      ok();
      if (S.L.filter(b => b.cap).length < 2) throw new Error('team');
      this.cp = [0, 1].map(i => S.L.find(b => b.cap && b.side === i).p);
      S.plan([['back'], ['face'], ['feet'], ['out']], this.vr++ % 2);
      this.q = Math.min(1.5, window.devicePixelRatio || 1);
      S.size(Math.round(innerWidth * this.q), Math.round(innerHeight * this.q));
      S.warm();
      S.draw(0);
      S.i = -1;
      this.rd = 1;
      if (this.want) this.want();
    } catch (e) {
      if (e === PRS) {
        // the coach has left the poster: nothing must stay in the memory
        if (tk === this.k) this.close();
        return;
      }
      console.warn('tunnel', e);
      if (tk === this.k) {
        this.close();
        this.rd = -1;
        if (this.want) this.want();
      }
    }
  },
  html(f) {
    const T = i => {
      const p = this.cp[i],
        c = C(i ? f.a : f.h);
      return `<div class="tn-c ${i ? '' : 'r'}">${badge(c)}<div><span>Капитан «${esc(cn(c))}»</span><b class="wd" style="${uFit(sn(p), TN(12, 17), TN(1.3, 1.9))}">${esc(sn(p))}</b></div></div>`;
    };
    return `<div class="scr prs" id="tnn"><div class="pr3" id="pr3"></div><div class="prv sg-v"></div><div class="tn-t" id="tnt">${compPic(f.k) || ''}<div><b class="wd" style="${uFit(kName(f.k), TN(20, 28), TN(1.7, 2.6))}">${kName(f.k)}</b><span>${[rName(f), isDrb(f) ? 'дерби' : '', esc(venue(f) || '')].filter(Boolean).join(', ')}</span></div></div><div id="tnc">${T(0)}${T(1)}</div><div class="sg-w" id="sgw"></div><button class="b sg-s" data-a="inN">Пропустить</button></div>`;
  },
  // the canvas is put on the screen, the clock starts
  show() {
    const S = this.S,
      h = $('#pr3');
    if (!S || !h) return INT.next();
    h.appendChild(S.cv);
    this.fit();
    S.t = 0;
    this.last = 0;
    this.ft = this.fn = 0;
    S.ev = n => {
      $('#tnt')?.classList.toggle('on', n === 'back');
      $('#tnc')?.classList.toggle('on', n === 'face');
      SFX.lvl({ back: 0.05, face: 0.08, feet: 0.12, out: 0.26 }[n] || 0.05);
    };
    SFX.on();
    requestAnimationFrame(t => this.loop(t, S));
  },
  loop(t, S) {
    if (S !== this.S) return;
    if (!this.on() || cur().a.i !== 't') return this.close();
    requestAnimationFrame(x => this.loop(x, S));
    if (document.hidden) return;
    const raw = t - (this.last || t),
      dt = clamp(raw / 1000, 0, 0.08);
    this.last = t;
    if (raw > 0 && raw < 400) {
      this.ft += raw;
      if (++this.fn === 30) {
        const m = this.ft / 30;
        this.ft = this.fn = 0;
        if (m > 27) {
          if (this.q > 0.62) {
            this.q = Math.max(0.6, this.q * 0.8);
            this.fit();
          } else S.low();
        }
      }
    }
    S.t += dt;
    S.render(dt);
    // white light at the end
    const w = clamp((S.t - S.len + 0.55) / 0.5, 0, 1),
      e = $('#sgw');
    if (e && w) e.style.opacity = w;
    if (S.t >= S.len) INT.next();
  },
  close() {
    this.k++;
    this.want = null;
    const s = this.S;
    this.S = null;
    if (s) {
      try {
        s.free();
      } catch (e) {}
      if (s.cv.parentNode) SFX.off();
    }
    this.rd = 0;
  },
});
// the poster, the tunnel, the line-ups, the match
{
  const go_ = INT.go,
    nx = INT.next,
    en = INT.end,
    scr = SCR.intro;
  INT.go = function (f) {
    go_.call(this, f);
    if (tnOn(f)) TUN.pre(f);
  };
  INT.next = function () {
    if (cur().s !== 'intro') {
      TUN.close();
      return nx.call(this);
    }
    const a = cur().a;
    if (a.i === 't') {
      clearTimeout(this.t);
      TUN.close();
      a.i = 1;
      a.wh = 1;
      render();
      return this.arm();
    }
    if (a.i === 0 && TUN.S) {
      clearTimeout(this.t);
      if (TUN.rd !== 1) {
        // the poster waits for the tunnel, but not for long
        if (a.w) {
          TUN.close();
          return nx.call(this);
        }
        a.w = 1;
        TUN.want = () => cur().a === a && a.i === 0 && this.next();
        this.t = setTimeout(() => this.next(), 5000);
        return;
      }
      a.i = 't';
      return render();
    }
    nx.call(this);
  };
  INT.end = function () {
    if (!LDG.e) TUN.close();
    en.call(this);
  };
  SCR.intro = a => (a.i === 't' ? TUN.html(G.fx[a.f]) : scr(a) + (a.wh ? '<div class="tn-w"></div>' : ''));
  SCR.intro.after = a => {
    if (a.i !== 't') return;
    if (a.go) return INT.next();
    a.go = 1;
    TUN.show();
  };
}
window.addEventListener('resize', () => {
  if (TUN.S && $('#tnn')) TUN.fit();
});
document.addEventListener('pointerup', e => {
  const c = cur();
  if (c.s === 'intro' && c.a.i === 't' && !e.target.closest('button') && TUN.S && TUN.S.t > 0.4) INT.next();
});
