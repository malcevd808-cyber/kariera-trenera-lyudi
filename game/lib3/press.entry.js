// Press room: a 360 degree picture of the hall becomes a stage, people are real 3D models.
// The camera stands in the centre of the picture and only turns and zooms, so the picture always fits the models.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
const H = 1.52,
  TAU = Math.PI * 2,
  V3 = T.Vector3,
  Q4 = T.Quaternion,
  rnd = (a, b) => a + Math.random() * (b - a),
  clamp = (x, a, b) => (x < a ? a : x > b ? b : x),
  ease = t => t * t * (3 - 2 * t),
  lerp = (a, b, t) => a + (b - a) * t;
const VS =
  'attribute vec3 p0;varying vec3 vP;void main(){vP=p0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS = `precision highp float;uniform sampler2D pano,front,mask,fg,logo;uniform vec3 uWall,uCloth;uniform float uBlur,uLod,uDim,uFg,uCrop;varying vec3 vP;
vec2 eq(vec3 d){return vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.14159265);}
vec4 tap(vec3 d){vec2 q=eq(d),a=(q-vec2(.20751953,.36621094))/vec2(.46386719,.35400391);vec3 c;vec2 mk=vec2(0.);vec2 e=min(a,1.-a);float k=smoothstep(0.,.02,min(e.x,e.y));
 if(k<1.)c=textureLod(pano,vec2(fract(q.x),q.y),max(0.,uLod-1.)).rgb;if(k>0.){vec3 f=textureLod(front,a,uLod).rgb;c=k<1.?mix(c,f,k):f;mk=textureLod(mask,a,max(0.,uLod-1.)).rg;}
 float l=dot(c,vec3(.2126,.7152,.0722));
 if(mk.r>.01){vec3 w=min(vec3(1.),uWall*pow(l/.208,.9));float t=-6.4/d.z;vec2 g=vec2((d.x*t+2.72)/5.44,(3.42-(${H.toFixed(2)}+d.y*t))/3.42);vec4 o=textureLod(logo,g,uLod+.9);w=mix(w,o.rgb*pow(l/.208,.8),o.a);c=mix(c,w,mk.r);}
 if(mk.g>.01){vec3 w=uCloth*pow(l/.193,1.05);w=w/max(1.,max(w.r,max(w.g,w.b)));c=mix(c,w,mk.g);}
 float al=1.;if(uFg>.5){vec2 b=(q-vec2(.45532227,.52490234))/vec2(.08544922,.05126953);al=(b.x<0.||b.x>1.||b.y<0.||b.y>1.)?0.:texture2D(fg,b).a;}return vec4(c,al);}
void main(){vec3 d=normalize(vP);vec4 c=tap(d);
 float B=uFg>.5?uBlur*.3:uBlur;if(B>0.){vec3 r=normalize(cross(d,vec3(0.,1.,0.)))*B,u=normalize(cross(r,d))*B;c+=tap(normalize(d+r*.92+u*.38));c+=tap(normalize(d-r*.92-u*.38));c+=tap(normalize(d+u*.92-r*.38));c+=tap(normalize(d-u*.92+r*.38));c+=tap(normalize(d+r*.3+u*.42))+tap(normalize(d-r*.42+u*.3))+tap(normalize(d-r*.3-u*.42))+tap(normalize(d+r*.42-u*.3));c/=9.;}
 c.rgb=mix(c.rgb,c.rgb*c.rgb*(3.-2.*c.rgb),.22)*uDim;gl_FragColor=c;}`;
const dir = (px, py) => {
  const a = (px / 8192 - 0.5) * TAU,
    b = (0.5 - py / 4096) * Math.PI;
  return new V3(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b));
};
// ---------- motion ----------
class Clips {
  constructor(buf) {
    const d = new DataView(buf),
      jl = d.getUint32(0, true),
      h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl)));
    let pn = 0;
    for (const k in h.clips) pn = Math.max(pn, h.clips[k].p + h.clips[k].n * 3);
    this.b = h.bones;
    this.c = h.clips;
    this.P = new Float32Array(buf.slice(8 + jl, 8 + jl + pn * 4));
    this.Q = new Int16Array(buf.slice(8 + jl + pn * 4));
    this.skip = this.b.map(n => /lip/i.test(n));
    const q = new Q4(),
      r = new Q4(-0.5, -0.5, -0.5, 0.5).invert(),
      f = new V3();
    for (const k in this.c) {
      const c = this.c[k],
        y = i => {
          const b = c.b.find(x => this.b[x[0]] === 'Bip01');
          if (!b) return 0;
          const j = b[1] + (b[2] > 1 ? i : 0) * 4;
          q.set(this.Q[j], this.Q[j + 1], this.Q[j + 2], this.Q[j + 3])
            .normalize()
            .multiply(r);
          f.set(0, 0, 1).applyQuaternion(q);
          return Math.atan2(f.x, f.z);
        };
      c.y0 = y(0);
      c.y1 = y(c.n - 1);
      const e = c.p + (c.n - 1) * 3;
      c.e = [this.P[e] / 100, this.P[e + 2] / 100];
    }
  }
  // out: 4 numbers per bone, w: how much is filled
  q(c, t, out, w) {
    const f = clamp(t * c.f, 0, c.n - 1),
      i = Math.min(c.n - 2, Math.floor(f)),
      u = f - i,
      Q = this.Q;
    for (const [b, o, n] of c.b) {
      if (this.skip[b]) continue;
      const j = b * 4;
      if (n === 1) {
        for (let k = 0; k < 4; k++) out[j + k] = Q[o + k] / 32767;
      } else {
        const a = o + i * 4,
          z = a + 4;
        const s = Q[a] * Q[z] + Q[a + 1] * Q[z + 1] + Q[a + 2] * Q[z + 2] + Q[a + 3] * Q[z + 3] < 0 ? -1 : 1;
        for (let k = 0; k < 4; k++) out[j + k] = (Q[a + k] * (1 - u) + Q[z + k] * u * s) / 32767;
      }
      w[b] = 1;
    }
  }
  p(c, t, o) {
    const f = clamp(t * c.f, 0, c.n - 1),
      i = Math.min(c.n - 2, Math.floor(f)),
      u = f - i,
      a = c.p + i * 3,
      P = this.P;
    return o.set(lerp(P[a], P[a + 3], u), lerp(P[a + 1], P[a + 4], u), lerp(P[a + 2], P[a + 5], u));
  }
}
const mixQ = (A, B, k, w) => {
  for (let b = 0; b < w.length; b++) {
    if (!w[b]) continue;
    const j = b * 4,
      s = A[j] * B[j] + A[j + 1] * B[j + 1] + A[j + 2] * B[j + 2] + A[j + 3] * B[j + 3] < 0 ? -1 : 1;
    for (let i = 0; i < 4; i++) A[j + i] = A[j + i] * (1 - k) + B[j + i] * k * s;
  }
};
const VIS = {
  а: 'aa',
  я: 'aa',
  о: 'O',
  ё: 'O',
  у: 'U',
  ю: 'U',
  е: 'E',
  э: 'E',
  и: 'E',
  ы: 'E',
  й: 'E',
  м: 'P',
  б: 'P',
  п: 'P',
  ф: 'F',
  в: 'F',
  с: 'S',
  з: 'S',
  ш: 'S',
  щ: 'S',
  ж: 'S',
  ч: 'S',
  ц: 'S',
  т: 'S',
  д: 'S',
  н: 'S',
  л: 'S',
  р: 'S',
};
class Man {
  constructor(P, id) {
    this.P = P;
    this.id = id;
    this.g = new T.Group();
    this.still = 0;
    this.g.visible = false;
    const n = P.K.b.length;
    this.A = new Float32Array(n * 4);
    this.B = new Float32Array(n * 4);
    this.C = new Float32Array(n * 4);
    this.L = new Float32Array(n * 4);
    this.w = new Uint8Array(n);
    this.w2 = new Uint8Array(n);
    this.w3 = new Uint8Array(n);
    this.t = 0;
    this.fd = 0;
    this.up = null;
    this.upw = 0;
    this.face = {};
    this.bt = rnd(1, 4);
    this.say = null;
    this.lk = null;
    this.lw = 0;
    this.lq = [0, 0];
    this.seed = Math.random() * 100;
    this.mood = 0;
  }
  async load(nm) {
    const P = this.P,
      K = this.kit,
      M = P.mdir || P.base + 'm/',
      g = await P.gl.loadAsync(M + (K ? 'p/P_' : '') + this.id + '.glb'),
      tx = (k, c) => P.tex(M + this.id + '_' + k + '.webp', c, { up: 1, sm: this.sm && k !== 'o' });
    const [b, h, o, nb, nh] = await Promise.all([
      K ? P.cvt(K(this.id)) : tx('b', 1),
      tx('h', 1),
      tx('o', 1),
      K ? P.kn : nm ? tx('nb') : null,
      nm ? tx('nh') : null,
    ]);
    this.bone = {};
    g.scene.traverse(x => {
      if (x.isBone || /^Bip01/.test(x.name)) this.bone[x.name] = x;
      if (x.isMesh) {
        x.frustumCulled = false;
        this.mesh = this.mesh || x;
        (this.ms = this.ms || []).push(x);
        const n = x.material.name,
          s = n === 'head';
        x.material = new T.MeshStandardMaterial(
          n === 'hair' || n === 'glass'
            ? { map: o, alphaTest: 0.42, side: T.DoubleSide, roughness: 0.62, envMapIntensity: 0.8 }
            : {
                map: s ? h : b,
                normalMap: s ? nh : nb,
                // рисунков прежних голов в игре больше нет: если новая голова не собралась, лицо ровного тона
                color: s && !h ? 0xc79a7c : 0xffffff,
                roughness: s ? 0.58 : 0.86,
                envMapIntensity: s ? 1 : 0.9,
              }
        );
        if (n === 'hair') {
          x.material.alphaToCoverage = true;
        }
        x.material.name = n;
        if (!o && (n === 'hair' || n === 'glass')) x.visible = false;
      }
    });
    this.bs = P.K.b.map(n => this.bone[n]);
    this.root = this.bone.Bip01;
    this.g.scale.setScalar(0.01);
    this.g.add(g.scene);
    this.body = g.scene;
    this.morph = this.ms.map(m => m.morphTargetDictionary || {});
    P.s.add(this.g);
    const bl = new T.Mesh(P.blobG, P.blobM);
    bl.rotation.x = -Math.PI / 2;
    bl.renderOrder = 2;
    this.bl = bl;
    P.s.add(bl);
    bl.visible = false;
    return this;
  }
  at(x, z, y, s = 1) {
    this.g.position.set(x, this.fy || 0, z);
    this.g.rotation.y = y;
    this.g.scale.setScalar(0.01 * s);
    this.sc = s;
    this.g.visible = true;
    this.bl.visible = true;
    return this;
  }
  // base motion; o: loop, fade, from
  play(n, o = {}) {
    const c = this.P.K.c[n];
    if (!c) return;
    if (this.c && o.fade !== 0) {
      this.snap = 1;
      this.fd = this.fl = o.fade || 0.35;
      this.C.set(this.A);
      this.w3.set(this.w);
      this.rp = (this.rp || new V3()).copy(this.root.position);
    }
    this.c = c;
    this.n = n;
    this.t = o.at || 0;
    this.lp = o.loop !== false;
    this.sp = o.sp || 1;
    this.walk = !!o.walk;
    this.done = o.done || null;
  }
  upper(n, o = {}) {
    const c = n && this.P.K.c[n];
    if (!c) {
      this.upt = 0;
      return;
    }
    this.up = c;
    this.upn = n;
    this.ut = o.at || 0;
    this.upt = o.w || 1;
    this.once = o.once ? 1 : 0;
  }
  pose(dt) {
    const K = this.P.K,
      c = this.c;
    if (!c) return;
    this.t += dt * this.sp;
    const F = 0.6;
    if (this.lp) {
      if (this.walk) this.t %= c.d;
      else if (this.t > c.d) this.t = this.t - c.d + F;
    } else if (this.t >= c.d) {
      this.t = c.d;
      if (this.done) {
        const f = this.done;
        this.done = null;
        f();
        if (this.c !== c) return this.pose(0);
      }
    }
    K.q(c, this.t, this.A, this.w);
    K.p(c, this.t, PV);
    if (this.lp && !this.walk && this.t > c.d - F) {
      const k = (this.t - c.d + F) / F;
      K.q(c, this.t - c.d + F, this.B, this.w2);
      mixQ(this.A, this.B, ease(k), this.w2);
    }
    if (this.walk) {
      PV.x = 0;
      PV.z = 0;
    }
    if (this.fd > 0) {
      const k = ease(1 - this.fd / this.fl);
      this.fd = Math.max(0, this.fd - dt);
      this.B.set(this.A);
      this.A.set(this.C);
      mixQ(this.A, this.B, k, this.w);
      if (!this.freeRoot) PV.lerpVectors(this.rp, PV, k);
    }
    this.upw += clamp((this.upt || 0) - this.upw, -dt * 2.6, dt * 2.6);
    if (this.up && this.upw > 0.001) {
      this.ut += dt;
      const u = this.up;
      if (this.ut > u.d - F) {
        if (this.once) this.upt = 0;
        else if (this.ut > u.d) this.ut -= u.d - F;
      }
      K.q(u, Math.min(this.ut, u.d), this.L, this.w2);
      if (!this.once && this.ut > u.d - F) {
        this.w3.fill(0);
        K.q(u, this.ut - u.d + F, this.B, this.w3);
        mixQ(this.L, this.B, ease((this.ut - u.d + F) / F), this.w3);
      }
      for (let b = 0; b < K.b.length; b++)
        if (this.P.low[b] || (this.P.spn[b] && /table/.test(this.n))) this.w2[b] = 0;
      this.arms(ease(this.upw));
    }
    for (let b = 0; b < this.bs.length; b++) {
      const x = this.bs[b];
      if (!x || !this.w[b]) continue;
      const j = b * 4;
      x.quaternion.set(this.A[j], this.A[j + 1], this.A[j + 2], this.A[j + 3]).normalize();
    }
    this.root.position.copy(PV);
  }
  // while seated an arm leaves its rest only when the gesture really raises it, hanging arms stay on the table or on the knees
  arms(k) {
    const w = this.w2,
      S = this.P.side,
      sit = /sit_/.test(this.n) && /talk/.test(this.upn || ''),
      r = [1, 1, 1];
    if (sit)
      for (const s of [1, 2]) {
        const j = this.P.fore[s] * 4,
          a = 2 * Math.acos(Math.min(1, Math.abs(this.L[j + 3])));
        r[s] = ease(clamp((a - 1) / 0.6, 0, 1));
      }
    for (let b = 0; b < w.length; b++) {
      if (!w[b]) continue;
      const u = k * r[S[b]];
      if (u < 0.002) continue;
      const j = b * 4,
        A = this.A,
        B = this.L,
        s = A[j] * B[j] + A[j + 1] * B[j + 1] + A[j + 2] * B[j + 2] + A[j + 3] * B[j + 3] < 0 ? -1 : 1;
      for (let i = 0; i < 4; i++) A[j + i] = A[j + i] * (1 - u) + B[j + i] * u * s;
    }
  }
  look(dt) {
    const hd = this.bone.Bip01_Head,
      nk = this.bone.Bip01_Neck;
    const on = this.lk ? 1 : 0;
    this.lw += clamp(on - this.lw, -dt * 2, dt * 2);
    if (this.lw < 0.01 || !hd) return;
    this.g.updateMatrixWorld(true);
    hd.getWorldPosition(A1);
    const tg = this.lk || this.lp0;
    if (!tg) return;
    this.lp0 = tg;
    A2.copy(tg).sub(A1);
    hd.getWorldQuaternion(Q1);
    const fy = this.g.rotation.y;
    const wy = Math.atan2(A2.x, A2.z),
      wp = Math.atan2(A2.y, Math.hypot(A2.x, A2.z));
    A3.set(0, 1, 0).applyQuaternion(Q1);
    const hy = Math.atan2(A3.x, A3.z),
      hp = Math.asin(clamp(A3.y / A3.length(), -1, 1));
    let dy = Math.atan2(Math.sin(wy - hy), Math.cos(wy - hy)),
      dp = wp - hp;
    const lim = 1.05,
      by = Math.atan2(Math.sin(wy - fy), Math.cos(wy - fy));
    if (Math.abs(by) > lim) dy -= by - Math.sign(by) * lim;
    const k = Math.min(1, dt * 4);
    this.lq[0] += (clamp(dy, -1.1, 1.1) * 0.82 - this.lq[0]) * k;
    this.lq[1] += (clamp(dp, -0.45, 0.45) * 0.7 - this.lq[1]) * k;
    for (const [b, m] of [
      [nk, 0.4],
      [hd, 0.6],
    ]) {
      const y = this.lq[0] * m * this.lw,
        p = this.lq[1] * m * this.lw;
      b.parent.getWorldQuaternion(Q1);
      Q2.setFromAxisAngle(UP, y);
      A3.set(Math.cos(fy + this.lq[0]), 0, -Math.sin(fy + this.lq[0]));
      Q3.setFromAxisAngle(A3, -p);
      Q2.premultiply(Q3);
      Q4_.copy(Q1).invert().multiply(Q2).multiply(Q1);
      b.quaternion.premultiply(Q4_);
      b.updateMatrixWorld(true);
    }
  }
  // new place on the floor while the body stays where it is
  rebase(x, z, y) {
    const g = this.g,
      r = this.root;
    g.updateMatrixWorld(true);
    r.getWorldPosition(A1);
    r.getWorldQuaternion(Q1);
    this.at(x, z, y, this.sc);
    g.updateMatrixWorld(true);
    g.worldToLocal(A1);
    g.getWorldQuaternion(Q2).invert();
    Q1.premultiply(Q2);
    r.position.copy(A1);
    r.quaternion.copy(Q1);
    const i = this.P.K.b.indexOf('Bip01') * 4;
    this.A[i] = Q1.x;
    this.A[i + 1] = Q1.y;
    this.A[i + 2] = Q1.z;
    this.A[i + 3] = Q1.w;
  }
  go(pts, o = {}) {
    const c = new T.CatmullRomCurve3(
      pts.map(p => new V3(p[0], 0, p[1])),
      false,
      'centripetal'
    );
    c.arcLengthDivisions = 300;
    this.path = { c, l: c.getLength(), s: 0, v: o.v || 1.36, f: o.done };
    if (!this.walk || !this.c)
      this.play(o.clip || 'm_walk_neutral_02', { walk: 1, fade: o.fade ?? 0, sp: (o.v || 1.36) / 1.35 });
    c.getTangentAt(0, A1);
    this.at(pts[0][0], pts[0][1], Math.atan2(A1.x, A1.z), this.sc || 1);
  }
  step(dt) {
    const p = this.path;
    if (!p) return;
    p.s += p.v * dt;
    const u = Math.min(1, p.s / p.l);
    p.c.getPointAt(u, A1);
    p.c.getTangentAt(u, A2);
    this.g.position.set(A1.x, this.fy || 0, A1.z);
    this.g.rotation.y = Math.atan2(A2.x, A2.z);
    if (u >= 1) {
      this.path = null;
      p.f && p.f();
    }
  }
  // from the walk into the chair at the table
  sit(x, z, then) {
    this.rebase(x - 0.65, z, Math.PI / 2);
    this.play('m_sit_down_table_left', {
      loop: false,
      fade: 0.35,
      sp: 1.15,
      done: () => {
        this.rebase(x, z, 0);
        this.play('m_sit_table_idle_neutral_01', { fade: 0.5 });
        then && then();
      },
    });
  }
  rise(then) {
    const x = this.g.position.x,
      z = this.g.position.z;
    this.play('m_sit_stand_up_table_left', {
      loop: false,
      fade: 0.4,
      sp: 1.1,
      done: () => {
        this.rebase(x + 0.55, z + 0.25, Math.PI / 2);
        then && then();
      },
    });
  }
  prop() {
    const on = this.up && /take_picture/.test(this.upn || '') && this.upw > 0.55;
    if (!on) {
      if (this.pc) this.pc.visible = false;
      return;
    }
    if (!this.pc) {
      const g = new T.Group(),
        m = new T.MeshStandardMaterial({ color: '#15171A', roughness: 0.5, metalness: 0.2 }),
        q = new T.MeshStandardMaterial({ color: '#0A0D14', roughness: 0.12, metalness: 0.6 }),
        a = new T.Mesh(new T.BoxGeometry(0.135, 0.09, 0.06), m),
        t = new T.Mesh(new T.BoxGeometry(0.05, 0.032, 0.05), m),
        l = new T.Mesh(new T.CylinderGeometry(0.036, 0.04, 0.085, 20), m),
        e = new T.Mesh(new T.CylinderGeometry(0.031, 0.031, 0.004, 20), q);
      t.position.y = 0.058;
      l.rotation.x = e.rotation.x = Math.PI / 2;
      l.position.z = 0.068;
      e.position.z = 0.112;
      g.add(a, t, l, e);
      this.pc = g;
      this.P.s.add(g);
    }
    this.bone.Bip01_L_Hand.getWorldPosition(A1);
    this.bone.Bip01_R_Hand.getWorldPosition(A2);
    this.bone.Bip01_Head.getWorldQuaternion(Q1);
    A3.set(0, 1, 0).applyQuaternion(Q1);
    const y = Math.atan2(A3.x, A3.z);
    A1.add(A2).multiplyScalar(0.5);
    this.pc.position.set(
      A1.x + Math.sin(y) * 0.05 * this.sc,
      A1.y + 0.055 * this.sc,
      A1.z + Math.cos(y) * 0.05 * this.sc
    );
    this.pc.rotation.set(-Math.asin(clamp(A3.y, -1, 1)) * 0.6, y, 0, 'YXZ');
    this.pc.scale.setScalar(this.sc);
    this.pc.visible = this.g.visible;
  }
  speak(txt, sp = 15) {
    this.say = { s: txt.toLowerCase(), i: 0, t: 0, sp };
  }
  set(k, v) {
    for (let i = 0; i < this.ms.length; i++) {
      const q = this.morph[i][k];
      if (q !== undefined) this.ms[i].morphTargetInfluences[q] = v;
    }
  }
  mimic(dt) {
    this.bt -= dt;
    let bl = 0;
    if (this.bt < 0.16) {
      bl = this.bt > 0.08 ? (0.16 - this.bt) / 0.08 : this.bt / 0.08;
      if (this.bt <= 0) {
        this.bt = rnd(1.6, 5.5);
        bl = 0;
      }
    }
    this.set('blink', clamp(bl, 0, 1));
    const w = { aa: 0, E: 0, O: 0, U: 0, P: 0, F: 0, S: 0 };
    if (this.say) {
      const s = this.say;
      s.t += dt * s.sp;
      const i = Math.floor(s.t);
      if (i >= s.s.length) this.say = null;
      else {
        const a = VIS[s.s[i]],
          b = VIS[s.s[i + 1]],
          u = s.t - i;
        if (a) w[a] += (1 - u) * 0.62;
        if (b) w[b] += u * 0.62;
      }
    }
    const f = this.face,
      k = Math.min(1, dt * 16);
    for (const n in w) {
      f[n] = (f[n] || 0) + (w[n] - (f[n] || 0)) * k;
      this.set(n, f[n]);
    }
    const m = this.mood,
      k2 = Math.min(1, dt * 3);
    for (const [n, v] of [
      ['smile', m > 0 ? m * 0.55 : 0],
      ['brow', m < 0 ? -m * 0.7 : 0],
      ['sad', m < 0 ? -m * 0.35 : 0],
      ['up', this.say ? 0.18 + 0.18 * Math.sin(this.t * 2.3 + this.seed) : 0],
    ]) {
      f[n] = (f[n] || 0) + (v - (f[n] || 0)) * k2;
      this.set(n, f[n]);
    }
  }
  tick(dt) {
    if (!this.g.visible) return;
    this.step(dt);
    this.pose(dt);
    this.look(dt);
    if (this.reach) this.reach(dt);
    this.mimic(dt);
    this.prop();
    if (this.bl.visible) {
      this.root.getWorldPosition(A1);
      this.bl.position.set(A1.x, (this.fy || 0) + 0.012, A1.z);
      const s =
        (this.n || '').includes('walk') ||
        ((this.n || '').includes('idle_neutral_01') && !(this.n || '').includes('sit'))
          ? 0.85
          : 1.05;
      this.bl.scale.set(s * this.sc, s * this.sc, 1);
    }
  }
  // both hands go to points in space; w: how much
  hands(L, R, w = 1) {
    if (w < 0.002) return;
    this.g.updateMatrixWorld(true);
    for (const [s, t, sg] of [
      ['L', L, 1],
      ['R', R, -1],
    ]) {
      if (!t) continue;
      const u = this.bone[`Bip01_${s}_UpperArm`],
        f = this.bone[`Bip01_${s}_Forearm`],
        h = this.bone[`Bip01_${s}_Hand`];
      u.getWorldPosition(H1);
      f.getWorldPosition(H2);
      h.getWorldPosition(H3);
      const a = H1.distanceTo(H2),
        b = H2.distanceTo(H3);
      H4.copy(H3).lerp(t, w);
      H5.copy(H4).sub(H1);
      const d = clamp(H5.length(), 0.05, (a + b) * 0.995);
      H5.normalize();
      const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1),
        y = this.g.rotation.y;
      // elbows look outside and down
      H6.set(
        Math.cos(y) * sg * 0.9 + Math.sin(y) * 0.35,
        -0.55,
        -Math.sin(y) * sg * 0.9 + Math.cos(y) * 0.35
      );
      H6.addScaledVector(H5, -H6.dot(H5)).normalize();
      H7.copy(H1)
        .addScaledVector(H5, a * ca)
        .addScaledVector(H6, a * Math.sqrt(1 - ca * ca));
      this.aimBone(u, H2.sub(H1), H7.sub(H1));
      u.updateMatrixWorld(true);
      f.getWorldPosition(H2);
      h.getWorldPosition(H3);
      H4.copy(H1).addScaledVector(H5, d);
      this.aimBone(f, H3.sub(H2), H4.sub(H2));
      f.updateMatrixWorld(true);
    }
  }
  aimBone(b, from, to) {
    Q1.setFromUnitVectors(from.normalize(), to.normalize());
    b.getWorldQuaternion(Q2);
    b.parent.getWorldQuaternion(Q3).invert();
    b.quaternion.copy(Q3.multiply(Q1.multiply(Q2)));
  }
  head(o) {
    this.bone.Bip01_Head.getWorldPosition(o);
    o.y += 0.07 * this.sc;
    return o;
  }
}
const H1 = new V3(),
  H2 = new V3(),
  H3 = new V3(),
  H4 = new V3(),
  H5 = new V3(),
  H6 = new V3(),
  H7 = new V3(),
  PV = new V3(),
  A1 = new V3(),
  A2 = new V3(),
  A3 = new V3(),
  Q1 = new Q4(),
  Q2 = new Q4(),
  Q3 = new Q4(),
  Q4_ = new Q4(),
  UP = new V3(0, 1, 0);
// ---------- hall ----------
// [x,z,turn,size]
const SEAT = {
  c: [0, -4.42, 0, 1],
  b: [
    [0.58, 2.98, Math.PI + 0.12],
    [0.17, 2.95, Math.PI + 0.05],
    [-0.27, 2.95, Math.PI],
    [-0.7, 2.98, Math.PI - 0.08],
    [-1.13, 3.0, Math.PI - 0.16],
    [1.48, 4.35, Math.PI + 0.22],
    [1.03, 4.33, Math.PI + 0.16],
    [0.57, 4.32, Math.PI + 0.1],
    [0.05, 4.32, Math.PI],
    [-0.52, 4.32, Math.PI - 0.05],
    [-1.07, 4.34, Math.PI - 0.12],
    [-1.56, 4.36, Math.PI - 0.2],
  ].map(a => [...a, 0.86]),
  l: [0, 1, 2, 3, 4, 5, 6].map(i => [-2.52 - 0.02 * i, -2.72 - i * 0.36, 1.0, 0.86]),
  r: [0, 1, 2, 3, 4, 5, 6].map(i => [2.55 + 0.02 * i, -2.72 - i * 0.36, -1.0, 0.86]),
};
class Press {
  constructor(cv, base) {
    this.cv = cv;
    this.base = base;
    const r = (this.r = new T.WebGLRenderer({
      canvas: cv,
      antialias: true,
      powerPreference: 'high-performance',
    }));
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.autoClear = true;
    this.s = new T.Scene();
    this.c = new T.PerspectiveCamera(45, 1.6, 0.05, 60);
    this.c.rotation.order = 'YXZ';
    this.H = H;
    this.c.position.set(0, H, 0);
    this.gl = new GLTFLoader();
    this.gl.setMeshoptDecoder(MeshoptDecoder);
    // gl may be replaced by a scene with other bodies: gl0 stays the loader itself, bod is the start of their addresses
    this.gl0 = this.gl;
    this.bod = '';
    this.tl = new T.ImageBitmapLoader();
    this.tl.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    this.tf = new T.ImageBitmapLoader();
    this.tf.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    this.th = new T.ImageBitmapLoader();
    this.th.setOptions({
      imageOrientation: 'flipY',
      premultiplyAlpha: 'none',
      colorSpaceConversion: 'none',
      resizeWidth: 512,
      resizeHeight: 512,
      resizeQuality: 'high',
    });
    this.V = (x, y, z) => new V3(x, y, z);
    this.men = [];
    this.tt = {};
    this.cam = { y: 0, p: 0, f: 45, b: 0 };
    this.time = 0;
    this.fl = [];
    this.flash = 0;
  }
  async tex(u, srgb, o = {}) {
    let b;
    try {
      b = await (o.up ? (o.sm ? this.th : this.tf) : this.tl).loadAsync(u);
    } catch (e) {
      return null;
    }
    const t = new T.Texture(b);
    t.flipY = false;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = o.an ?? 4;
    if (o.mip === false) {
      t.generateMipmaps = false;
      t.minFilter = T.LinearFilter;
    }
    t.needsUpdate = true;
    return t;
  }
  async init(o) {
    this.o = o;
    const F = k => this.base + k;
    const [pano, front, mask, fg, env, cb] = await Promise.all([
      this.tex(F('pano.webp'), 0, { an: 1 }),
      this.tex(F('front.webp'), 0, { an: 1 }),
      this.tex(F('mask.webp'), 0, { an: 1 }),
      this.tex(F('fg.webp'), 0, { an: 1, mip: false }),
      this.tex(F('env.webp'), 0, { an: 1, mip: false }),
      fetch(F('clips.bin')).then(r => r.arrayBuffer()),
    ]);
    this.setClips(cb);
    const lg = new T.CanvasTexture(o.logo);
    lg.flipY = false;
    this.lg = lg;
    this.U = {
      pano: { value: pano },
      front: { value: front },
      mask: { value: mask },
      fg: { value: fg },
      logo: { value: lg },
      uWall: { value: new V3(...o.wall) },
      uCloth: { value: new V3(...o.cloth) },
      uBlur: { value: 0 },
      uLod: { value: 0 },
      uDim: { value: 1 },
    };
    const mat = (fgOn, x = {}) =>
      new T.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: FS,
        uniforms: { ...this.U, uFg: { value: fgOn }, uCrop: { value: 0 } },
        side: T.DoubleSide,
        depthWrite: false,
        ...x,
      });
    const p0 = (g, off) => {
      const a = g.attributes.position;
      g.setAttribute('p0', new T.BufferAttribute(a.array.slice(), 3));
      return g;
    };
    const sp = new T.Mesh(p0(new T.SphereGeometry(30, 96, 64)), mat(0, { depthTest: false }));
    sp.position.set(0, H, 0);
    sp.renderOrder = -10;
    sp.frustumCulled = false;
    this.s.add(sp);
    const patch = new T.PlaneGeometry(1, 1, 24, 8),
      pp = patch.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const d = dir(3730 + (pp.getX(i) + 0.5) * 700, 2150 + (0.5 - pp.getY(i)) * 210).multiplyScalar(2);
      pp.setXYZ(i, d.x, d.y, d.z);
    }
    const fm = new T.Mesh(p0(patch), mat(1, { transparent: true, depthTest: false }));
    fm.position.set(0, H, 0);
    fm.renderOrder = 20;
    fm.frustumCulled = false;
    this.s.add(fm);
    // what stands in front of people: table and lectern, only their depth
    const dm = new T.MeshBasicMaterial({ colorWrite: false }),
      bx = (w, h, d, x, y, z) => {
        const m = new T.Mesh(new T.BoxGeometry(w, h, d), dm);
        m.position.set(x, y, z);
        m.renderOrder = -5;
        this.s.add(m);
      };
    bx(2.62, 0.752, 0.96, 0, 0.376, -3.49);
    bx(0.78, 0.94, 0.4, 0, 0.47, -2.42);
    this.door(mat);
    this.light(env);
    this.sprites();
  }
  door(mat) {
    const D = 3.42,
      z0 = 0.45,
      z1 = -0.445,
      top = 2.235,
      W = z0 - z1,
      g = new T.PlaneGeometry(W, top, 6, 12),
      a = g.attributes.position,
      p = new Float32Array(a.count * 3);
    for (let i = 0; i < a.count; i++) {
      const u = a.getX(i) + W / 2,
        v = a.getY(i) + top / 2;
      p[i * 3] = -D;
      p[i * 3 + 1] = v - H;
      p[i * 3 + 2] = z0 - u;
      a.setXYZ(i, u, v, 0);
    }
    g.setAttribute('p0', new T.BufferAttribute(p, 3));
    const m = mat(0);
    m.depthWrite = true;
    this.leaf = new T.Mesh(g, m);
    this.leaf.position.set(-D - 0.01, 0, z0);
    this.leaf.rotation.y = Math.PI / 2;
    this.leaf.renderOrder = -7;
    this.leaf.visible = false;
    this.s.add(this.leaf);
    const box = new T.Group();
    box.visible = false;
    const tx = f => {
        const c = document.createElement('canvas');
        c.width = c.height = 256;
        f(c.getContext('2d'));
        const t = new T.CanvasTexture(c);
        t.colorSpace = T.SRGBColorSpace;
        return t;
      },
      gr = (L, v) => x => {
        const q = v ? x.createLinearGradient(0, 0, 0, 256) : x.createLinearGradient(0, 0, 256, 0);
        L.forEach((c, i) => q.addColorStop(i / (L.length - 1), c));
        x.fillStyle = q;
        x.fillRect(0, 0, 256, 256);
      };
    const pl = (w, h, t) => {
      const o = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ map: t, side: T.DoubleSide, toneMapped: false })
      );
      o.renderOrder = -8;
      box.add(o);
      return o;
    };
    const L = 3.2;
    let o = pl(
      3.4,
      2.5,
      tx(x => {
        gr(['#8b8a88', '#a5a3a0', '#6f6e6c'], 1)(x);
        x.fillStyle = 'rgba(255,240,215,.35)';
        x.fillRect(0, 0, 256, 26);
        x.fillStyle = '#3a3b3e';
        x.fillRect(0, 236, 256, 20);
      })
    );
    o.position.set(-D - L, 1.25, 0);
    o.rotation.y = Math.PI / 2;
    o = pl(L, 2.5, tx(gr(['#5c5b5a', '#87857f'], 0)));
    o.position.set(-D - L / 2, 1.25, 1.2);
    o = pl(L, 2.5, tx(gr(['#77756f', '#504f4e'], 0)));
    o.position.set(-D - L / 2, 1.25, -1.2);
    o.rotation.y = Math.PI;
    o = pl(L, 2.4, tx(gr(['#3c3d40', '#55565a'], 0)));
    o.rotation.x = -Math.PI / 2;
    o.position.set(-D - L / 2, 0.001, 0);
    o = pl(L, 2.4, tx(gr(['#b9b2a6', '#8e8a84'], 0)));
    o.rotation.x = Math.PI / 2;
    o.position.set(-D - L / 2, 2.5, 0);
    this.box = box;
    this.s.add(box);
    // the wall around the door hides the corridor
    const hid = new T.MeshBasicMaterial({ colorWrite: false }),
      hw = (w, h, z, y) => {
        const o = new T.Mesh(new T.PlaneGeometry(w, h), hid);
        o.position.set(-D, y, z);
        o.rotation.y = Math.PI / 2;
        o.renderOrder = -9;
        box.add(o);
      };
    hw(3, 3.4, z0 + 1.5, 1.7);
    hw(3, 3.4, z1 - 1.5, 1.7);
    hw(1, 1.2, (z0 + z1) / 2, top + 0.6);
    hid.side = T.DoubleSide;
  }
  envLight(env) {
    const pm = new T.PMREMGenerator(this.r),
      s = new T.Scene(),
      m = new T.Mesh(
        new T.SphereGeometry(5, 48, 32),
        new T.ShaderMaterial({
          side: T.BackSide,
          uniforms: { e: { value: env } },
          vertexShader:
            'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
          fragmentShader:
            'uniform sampler2D e;varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=texture2D(e,vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.14159265)).rgb;c=pow(c,vec3(2.2));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*(1.4+22.*smoothstep(.45,1.,l)),1.);}',
        })
      );
    s.add(m);
    const e = pm.fromScene(s, 0.01);
    this.s.environment = e.texture;
    this.s.environmentIntensity = 0.95;
    pm.dispose();
  }
  light(env) {
    this.envLight(env);
    const k = new T.DirectionalLight('#FFF1DE', 1.5);
    k.position.set(-1.6, 4.2, 1.5);
    k.target.position.set(0, 1, -4.4);
    const b = new T.DirectionalLight('#DCE8FF', 1.1);
    b.position.set(1.5, 4, -7);
    b.target.position.set(0, 1.1, -4);
    const f = new T.DirectionalLight('#FFF4E6', 0.9);
    f.position.set(1.5, 3.5, -3);
    f.target.position.set(0, 1, 3.4);
    this.s.add(k, k.target, b, b.target, f, f.target);
    this.key = k;
    this.kf = f;
  }
  cvt(c) {
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  setClips(cb) {
    this.K = new Clips(cb);
    this.side = this.K.b.map(n => (/_L_/.test(n) ? 1 : /_R_/.test(n) ? 2 : 0));
    this.fore = [0, this.K.b.indexOf('Bip01_L_Forearm'), this.K.b.indexOf('Bip01_R_Forearm')];
    this.spn = this.K.b.map(n => (/Spine/.test(n) ? 1 : 0));
    this.low = this.K.b.map(n => (/Thigh|Calf|Foot|Toe|Pelvis|^Bip01$/.test(n) ? 1 : 0));
  }
  sprites() {
    const bc = document.createElement('canvas');
    bc.width = bc.height = 128;
    const x = bc.getContext('2d'),
      g = x.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,.62)');
    g.addColorStop(0.45, 'rgba(0,0,0,.34)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    this.blobM = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(bc),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    this.blobG = new T.PlaneGeometry(1, 1);
    const fc = document.createElement('canvas');
    fc.width = fc.height = 128;
    const y = fc.getContext('2d'),
      q = y.createRadialGradient(64, 64, 0, 64, 64, 64);
    q.addColorStop(0, 'rgba(255,255,255,1)');
    q.addColorStop(0.12, 'rgba(255,255,255,.9)');
    q.addColorStop(0.35, 'rgba(210,228,255,.28)');
    q.addColorStop(1, 'rgba(190,215,255,0)');
    y.fillStyle = q;
    y.fillRect(0, 0, 128, 128);
    this.flM = new T.SpriteMaterial({
      map: new T.CanvasTexture(fc),
      blending: T.AdditiveBlending,
      depthTest: false,
      transparent: true,
      toneMapped: false,
    });
  }
  async add(id, nm, sm, kit) {
    const m = new Man(this, id);
    m.sm = sm;
    m.kit = kit;
    await m.load(nm);
    this.men.push(m);
    return m;
  }
  // sends everything to the graphics chip before the first frame
  warm() {
    this.men.forEach(m => {
      m.v0 = m.g.visible;
      m.g.visible = true;
    });
    if (this.box) this.box.visible = this.leaf.visible = true;
    this.s.traverse(o => {
      for (const a of [].concat(o.material || []))
        for (const k in a) if (a[k] && a[k].isTexture) this.r.initTexture(a[k]);
    });
    for (const k in this.U) {
      const v = this.U[k].value;
      if (v && v.isTexture) this.r.initTexture(v);
    }
    this.r.compile(this.s, this.c);
    if (this.box) this.openDoor(0);
    this.men.forEach(m => {
      m.g.visible = m.v0;
    });
  }
  openDoor(a) {
    this.box.visible = this.leaf.visible = a > 0.002;
    this.leaf.rotation.y = Math.PI / 2 + a * 1.72;
  }
  size(w, h) {
    this.r.setPixelRatio(1);
    this.r.setSize(w, h, false);
    this.c.aspect = w / h;
    this.c.updateProjectionMatrix();
  }
  view(y, p, f, b = 0) {
    Object.assign(this.cam, { y, p, f, b });
  }
  // direction to a point, in the terms of view()
  aim(v) {
    const d = A1.copy(v);
    d.y -= this.H;
    return [Math.atan2(d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))];
  }
  render(dt) {
    this.time += dt;
    {
      const hf = Math.atan(Math.tan((this.cam.f * Math.PI) / 360) * this.c.aspect) + 0.3;
      for (const m of this.men) {
        let out = false;
        if (!m.path && m.g.visible) {
          const p = m.g.position,
            a = Math.atan2(p.x, -p.z) - this.cam.y;
          out = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > hf;
        }
        m.body.visible = !out;
        if (m.pc && out) m.pc.visible = false;
        if (!out || m.path || !m.lp) m.tick(dt);
      }
    }
    const c = this.cam,
      t = this.time,
      k = (c.f / 45) * 0.0042;
    this.c.rotation.set(
      c.p + k * Math.sin(t * 0.61) + k * 0.4 * Math.sin(t * 1.7),
      -(c.y + k * 1.3 * Math.sin(t * 0.43 + 1)),
      0
    );
    if (this.c.fov !== c.f) {
      this.c.fov = c.f;
      this.c.updateProjectionMatrix();
    }
    this.U.uBlur.value = c.b * 0.0042;
    this.U.uLod.value = c.b * 2.2;
    this.flash = Math.max(0, this.flash - dt * 7);
    this.key.intensity = (this.kb || 1.5) + this.flash * 5;
    for (const f of this.fl) {
      f.t -= dt;
      f.s.material.opacity = clamp(f.t / 0.12, 0, 1);
      if (f.t <= 0) this.s.remove(f.s);
    }
    this.fl = this.fl.filter(f => f.t > 0);
    this.r.render(this.s, this.c);
  }
  // flash of a photographer
  pop(x, y, z, s = 1) {
    const p = new T.Sprite(this.flM.clone());
    p.position.set(x, y, z);
    p.scale.setScalar(s);
    p.renderOrder = 30;
    this.s.add(p);
    this.fl.push({ s: p, t: 0.16 });
  }
  free() {
    this.s.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material)
        for (const a of [].concat(o.material)) {
          for (const k in a) if (a[k] && a[k].isTexture) a[k].dispose();
          a.dispose();
        }
      if (o.isSkinnedMesh) o.skeleton.dispose();
    });
    for (const k in this.U) {
      const v = this.U[k].value;
      if (v && v.isTexture) v.dispose();
    }
    this.s.environment && this.s.environment.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
  }
}
export { Press, SEAT, lerp, clamp, ease, rnd };
