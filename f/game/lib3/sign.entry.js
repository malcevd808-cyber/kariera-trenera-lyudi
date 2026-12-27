// Signing of a player: the night stadium, a handshake with the coach, the shirt of the club.
// Every frame is computed from the time alone, so any moment can be shown again and checked.
// The poses come from the first version of the scene (moves.bin, Rocketbox, MIT).
import * as T from 'three';
import { Pitch } from './pitch.entry.js';
import { clamp, rnd } from './press.entry.js';
const PI = Math.PI,
  { sin, cos, min, max, abs, sqrt, exp, floor } = Math,
  HT = 2.3,
  V = (x, y, z) => new T.Vector3(x, y, z),
  Q4 = T.Quaternion,
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
const VS =
  'varying vec3 vP;uniform vec3 uC;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+uC,1.);}';
// the picture of the stadium: below the horizon it lies on the grass, so feet do not swim when the camera moves.
// uO: where the picture was taken, uY: turn of the picture, uF: distance that is sharp
const FS = `precision highp float;uniform sampler2D pano;uniform vec3 uC,uO,uTint,uCol;uniform float uY,uB,uF,uH,uSt,uDim,uSky;varying vec3 vP;
vec4 tap(vec3 d,float r){float t=1e3;vec3 g=d;if(d.y<-.002){t=uC.y/-d.y;vec3 p=uC+d*t-uO;g=normalize(vec3(p.x,-uH,p.z));}
 vec2 q=vec2(.5+(atan(g.x,-g.z)+uY)/6.2831853,.5-asin(clamp(g.y,-1.,1.))/3.14159265);
 return vec4(textureLod(pano,vec2(fract(q.x),q.y),log2(max(r*560.,1.))).rgb,t);}
float coc(float t){return uB*min(1.4,abs(1.-uF/t));}
void main(){vec3 d=normalize(vP);float r=coc(d.y<-.002?uC.y/-d.y:1e3);vec4 c=tap(d,r);vec3 s=c.rgb;
 if(r>.0012){vec3 x=normalize(cross(d,vec3(0.,1.,0.))),y=cross(x,d);float w=1.;
  for(int i=0;i<12;i++){float a=float(i)*2.3999632,k=sqrt((float(i)+.7)/12.);vec3 e=tap(normalize(d+(x*cos(a)+y*sin(a))*k*r),r).rgb;
   float m=1.+3.*smoothstep(.72,1.,dot(e,vec3(.3,.59,.11)));s+=e*m;w+=m;}s/=w;}
 float l=dot(s,vec3(.2126,.7152,.0722));
 // the blue cloth of the photo studio takes the colour of the club
 if(uSt>.5){float m=smoothstep(.05,.3,s.b-max(s.r,s.g*.92)),k=dot(s,vec3(.25,.35,.4));s=mix(s,mix(vec3(dot(uCol,vec3(.3,.59,.11))),uCol,.86)*k*1.6+vec3(max(0.,k-.55)*.9),m);}else s=mix(vec3(l),s,.8);s=mix(s,s*s*(3.-2.*s),.25);
 s+=uTint*uSky*smoothstep(-.05,.35,d.y)*(1.-smoothstep(.35,.95,d.y));gl_FragColor=vec4(s*uDim,1.);}`;

// ---------- motion ----------
class Moves {
  constructor(b) {
    const n = new DataView(b).getUint32(0, true),
      h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
    this.b = h.b;
    this.c = h.c;
    this.D = new Int16Array(b.slice(4 + n));
    const w = this.c.walk,
      s = this.c.stop;
    this.step = this.D[w.r + (w.n - 1) * 3 + 2] / 1e4;
    this.halt = this.D[s.r + (s.n - 1) * 3 + 2] / 1e4;
    this.T = this.buf();
  }
  buf() {
    return { q: new Float32Array(this.b.length * 4), r: [0, 0, 0] };
  }
  // turns of all bones and the place of the hips
  at(k, t, loop, o) {
    const c = this.c[k],
      N = this.b.length,
      D = this.D;
    t = loop ? ((t % c.d) + c.d) % c.d : clamp(t, 0, c.d);
    const f = (t / c.d) * (c.n - 1),
      i = min(c.n - 2, floor(f)),
      u = f - i,
      a = c.q + i * N * 4,
      b = a + N * 4;
    for (let j = 0; j < N * 4; j += 4) {
      let d = 0;
      for (let m = 0; m < 4; m++) d += D[a + j + m] * D[b + j + m];
      const s = d < 0 ? -1 : 1;
      for (let m = 0; m < 4; m++) o.q[j + m] = (D[a + j + m] * (1 - u) + s * D[b + j + m] * u) / 32767;
    }
    for (let m = 0; m < 3; m++) o.r[m] = (D[c.r + i * 3 + m] * (1 - u) + D[c.r + i * 3 + 3 + m] * u) / 100;
    return o;
  }
  // metres that are behind at the moment t: whole steps, then the stop
  gone(t) {
    return floor(t / this.c.walk.d) * this.step + this.at('walk', t, 1, this.T).r[2] / 100;
  }
  stopped(t) {
    return this.at('stop', t, 0, this.T).r[2] / 100;
  }
}
// ---------- a body that is posed from the time ----------
const v0 = V(),
  v1 = V(),
  v2 = V(),
  v3 = V(),
  m0 = new T.Matrix4(),
  Q0 = new Q4(),
  Q1 = new Q4(),
  UP = V(0, 1, 0),
  wp = (o, v) => v.setFromMatrixPosition(o.matrixWorld),
  wq = (o, q) => q.setFromRotationMatrix(m0.extractRotation(o.matrixWorld)),
  // fingers along f, the palm looks at p
  handQ = (f, p) => {
    const x = f.clone().normalize(),
      y = p.clone().addScaledVector(x, -p.dot(x)).normalize();
    return new Q4().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, x.clone().cross(y)));
  };
class Body {
  constructor(m, K, sc) {
    this.m = m;
    this.K = K;
    this.sc = sc;
    this.g = m.g;
    this.A = K.buf();
    this.B = K.buf();
    this.list = K.b.map(n => m.bone[n]);
    this.q0 = {};
    for (const n in m.bone) this.q0[n] = m.bone[n].quaternion.clone();
    this.g.scale.setScalar(0.01 * sc);
    this.g.position.set(0, 0, 0);
    this.g.rotation.set(0, 0, 0);
    this.g.updateMatrixWorld(true);
    this.face = V(0, 0, 1).applyQuaternion(wq(this.b('Head'), new Q4()).invert());
    this.k = m.bone.Bip01.position.y / 89.52;
    this.ph = Math.random() * 3;
    m.bl.visible = true;
    for (const x of m.ms) {
      x.castShadow = x.receiveShadow = true;
      if (x.material.name === 'head') x.material.roughness = 0.66;
    }
  }
  b(n) {
    return this.m.bone['Bip01_' + n];
  }
  hide() {
    this.g.visible = this.m.bl.visible = false;
  }
  // s: {x, z, r, L: [[clip, time, loop, weight]], look: [point, how much], lean, smile, jaw, up, R, Lf}
  pose(s, t) {
    const g = this.g,
      { A, B, K } = this;
    g.visible = this.m.bl.visible = true;
    g.position.set(s.x, 0, s.z);
    g.rotation.y = s.r;
    let W = 0,
      y = 0;
    A.q.fill(0);
    for (const [n, tt, loop, w] of s.L) {
      if (!(w > 0)) continue;
      K.at(n, tt, loop, B);
      y += B.r[1] * w;
      W += w;
      for (let k = 0; k < B.q.length; k += 4) {
        let d = 0;
        for (let j = 0; j < 4; j++) d += A.q[k + j] * B.q[k + j];
        const c = d < 0 ? -w : w;
        for (let j = 0; j < 4; j++) A.q[k + j] += B.q[k + j] * c;
      }
    }
    this.list.forEach(
      (b, i) => b && b.quaternion.set(A.q[i * 4], A.q[i * 4 + 1], A.q[i * 4 + 2], A.q[i * 4 + 3]).normalize()
    );
    this.m.bone.Bip01.position.set(0, (y / W) * this.k, 0);
    g.updateMatrixWorld(true);
    if (s.lean) {
      const ax = V(cos(s.r), 0, -sin(s.r));
      for (const n of ['Spine1', 'Spine2']) this.turn(this.b(n), Q0.setFromAxisAngle(ax, s.lean / 2));
      this.turn(this.b('Neck'), Q0.setFromAxisAngle(ax, -s.lean * 0.7));
    }
    if (s.twist)
      for (const n of ['Spine1', 'Spine2']) this.turn(this.b(n), Q0.setFromAxisAngle(UP, s.twist / 2));
    if (s.look) this.look(s.look[0], s.look[1]);
    if (s.R) this.arm('R', s.R);
    if (s.Lf) this.arm('L', s.Lf);
    const bt = (t * 0.9 + this.ph) % 3.1,
      m = this.m;
    m.set('blink', bt < 0.16 ? sin((bt / 0.16) * PI) : 0);
    m.set('smile', (s.smile || 0) * 1.6);
    m.set('up', (s.up || 0) * 0.5 + (s.smile || 0) * 0.16);
    m.set('aa', s.jaw || 0);
    wp(m.bone.Bip01, v0);
    m.bl.position.set(v0.x, 0.012, v0.z);
    m.bl.scale.setScalar(1.05 * this.sc);
  }
  // turns a bone in the axes of the world
  turn(b, q) {
    const p = wq(b.parent, new Q4()),
      w = p.clone().multiply(b.quaternion);
    b.quaternion.copy(p.invert().multiply(q.clone().multiply(w)));
    b.updateMatrixWorld(true);
  }
  look(p, w) {
    for (const [n, k] of [
      ['Neck', 0.45],
      ['Head', 1],
    ]) {
      const h = this.b('Head'),
        f = this.face.clone().applyQuaternion(wq(h, Q0)),
        d = v1
          .copy(p)
          .sub(wp(h, v0).add(v3.set(0, 0.1, 0)))
          .normalize(),
        q = new Q4().setFromUnitVectors(f, d),
        a = 2 * Math.acos(clamp(abs(q.w), 0, 1)),
        lim = 0.85;
      this.turn(this.b(n), new Q4().slerp(q, k * w * (a > lim ? lim / a : 1)));
    }
  }
  head(o = V()) {
    return wp(this.b('Head'), o).add(v3.set(0, 0.08 * this.sc, 0));
  }
  // the hand goes to the point p with the turn q; w: how much, curl: bend of the fingers
  arm(S, o) {
    const U = this.b(S + '_UpperArm'),
      F = this.b(S + '_Forearm'),
      H = this.b(S + '_Hand'),
      w = o.w === undefined ? 1 : o.w;
    if (w <= 0) return;
    const hw = wq(H, new Q4()),
      from = wp(H, V()),
      to = from.clone().lerp(o.p, w),
      a = wp(U, V()),
      l1 = wp(F, v2).sub(a).length(),
      e0 = wp(F, V()).sub(a),
      l2 = wp(F, v2).distanceTo(from),
      dir = to.clone().sub(a),
      L = min(dir.length(), (l1 + l2) * 0.995);
    dir.normalize();
    const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1),
      pole = o.pole.clone().addScaledVector(dir, -o.pole.dot(dir)).normalize(),
      ew = e0.clone().addScaledVector(dir, -e0.dot(dir)).normalize();
    pole.lerp(ew, 1 - w).normalize();
    const e = a
      .clone()
      .addScaledVector(dir, l1 * ca)
      .addScaledVector(pole, l1 * sqrt(1 - ca * ca));
    this.turn(U, new Q4().setFromUnitVectors(e0.normalize(), e.clone().sub(a).normalize()));
    const f = wp(F, V()),
      h = wp(H, V()),
      // out of reach: the arm is straight and the hand stays on the line
      end = a.clone().addScaledVector(dir, L);
    this.turn(F, new Q4().setFromUnitVectors(h.sub(f).normalize(), end.sub(f).normalize()));
    const want = hw.slerp(o.q, w),
      rel = wq(F, new Q4()).invert().multiply(want).multiply(this.q0[`Bip01_${S}_Hand`].clone().invert()),
      n = sqrt(rel.x * rel.x + rel.w * rel.w) || 1,
      tw = 2 * Math.atan2(rel.x / n, rel.w / n);
    // a part of the turn belongs to the forearm
    F.quaternion.multiply(Q0.setFromAxisAngle(v3.set(1, 0, 0), Math.atan2(sin(tw), cos(tw)) * 0.55));
    F.updateMatrixWorld(true);
    H.quaternion.copy(wq(F, new Q4()).invert().multiply(want));
    H.updateMatrixWorld(true);
    const cu = o.curl || [0.5, 0.6, 0.4],
      th = o.thumb || [0, 0.25, 0.3],
      bend = (n, v) => {
        const b = this.b(n);
        if (b)
          b.quaternion.slerp(
            Q0.copy(this.q0['Bip01_' + n]).multiply(Q1.setFromAxisAngle(v3.set(0, 0, 1), v)),
            w
          );
      };
    for (let i = 1; i < 5; i++)
      for (let j = 0; j < 3; j++)
        bend(`${S}_Finger${i}${j || ''}`, cu[j] * (o.spread ? 1 - (o.spread * (4 - i)) / 4 : 1));
    for (let j = 0; j < 3; j++) bend(`${S}_Finger0${j || ''}`, th[j]);
    U.updateMatrixWorld(true);
  }
}
// ---------- the shirt: threads that hang on the hands ----------
const HX = 0.255,
  CW = 0.92,
  CHH = 0.84,
  NX = 34,
  NY = 31;
class Cloth {
  // cut: a picture of the shirt, white is cloth
  constructor(cut) {
    const c = document.createElement('canvas'),
      x = c.getContext('2d', { willReadFrequently: true }),
      M = 136;
    c.width = c.height = M;
    x.drawImage(cut, 0, 0, M, M);
    const d = x.getImageData(0, 0, M, M).data,
      on = (i, j) => {
        const a = clamp(floor((i / NX) * M), 0, M - 1),
          b = clamp(floor((j / NY) * M), 0, M - 1);
        for (let q = -2; q <= 2; q += 2)
          for (let r = -2; r <= 2; r += 2)
            if (d[(clamp(b + q, 0, M - 1) * M + clamp(a + r, 0, M - 1)) * 4] > 90) return 1;
        return 0;
      },
      id = (i, j) => j * (NX + 1) + i,
      cell = (i, j) =>
        i >= 0 &&
        j >= 0 &&
        i < NX &&
        j < NY &&
        (on(i, j) || on(i + 1, j) || on(i, j + 1) || on(i + 1, j + 1) || on(i + 0.5, j + 0.5)),
      N = (NX + 1) * (NY + 1),
      use = new Uint8Array(N),
      ix = [];
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++)
        if (cell(i, j)) {
          const a = id(i, j),
            b = id(i + 1, j),
            e = id(i, j + 1),
            f = id(i + 1, j + 1);
          use[a] = use[b] = use[e] = use[f] = 1;
          if ((i + j) % 2) ix.push(a, e, b, b, e, f);
          else ix.push(a, e, f, a, f, b);
        }
    this.N = N;
    this.use = use;
    this.o = new Float32Array(N * 3);
    const uv = new Float32Array(N * 2);
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const k = id(i, j);
        this.o[k * 3] = (i / NX - 0.5) * CW;
        this.o[k * 3 + 1] = (-j / NY) * CHH;
        uv[k * 2] = i / NX;
        uv[k * 2 + 1] = 1 - j / NY;
      }
    const C = [],
      link = (a, b, s) => {
        if (!use[a] || !use[b]) return;
        const dx = this.o[a * 3] - this.o[b * 3],
          dy = this.o[a * 3 + 1] - this.o[b * 3 + 1];
        C.push(a, b, sqrt(dx * dx + dy * dy), s);
      };
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const a = id(i, j);
        if (i < NX) link(a, id(i + 1, j), 1);
        if (j < NY) link(a, id(i, j + 1), 1);
        if (i < NX && j < NY) {
          link(a, id(i + 1, j + 1), 0.3);
          link(id(i + 1, j), id(i, j + 1), 0.3);
        }
        if (i < NX - 2) link(a, id(i + 3, j), 0.025);
        if (j < NY - 2) link(a, id(i, j + 3), 0.05);
      }
    this.C = new Float32Array(C);
    this.p = new Float32Array(N * 3);
    this.q = new Float32Array(N * 3);
    this.w = new Float32Array(N).fill(1);
    this.t = 0;
    const g = (this.g = new T.BufferGeometry());
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * 3), 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(ix);
    this.b = g.clone();
    this.b.setIndex(ix);
    this.pin = [];
  }
  // hands hold the cloth in two places; x: half of the distance between them
  hold(x, y = -0.03, r = 0.036) {
    this.pin = [];
    this.w.fill(1);
    for (const s of [-1, 1])
      for (let k = 0; k < this.N; k++) {
        if (!this.use[k]) continue;
        const dx = this.o[k * 3] - s * x,
          dy = this.o[k * 3 + 1] - y;
        if (dx * dx + dy * dy < r * r) {
          this.pin.push(k, s);
          this.w[k] = 0;
        }
      }
  }
  // the cloth lies flat in the place M; bend makes the first folds
  lay(M) {
    for (let k = 0; k < this.N; k++) {
      const x = this.o[k * 3],
        y = this.o[k * 3 + 1],
        d = -y / CHH;
      v0.set(
        x * (1 - 0.14 * d),
        y,
        (sin(x * 26 + 0.6 + y * 2) * 0.045 + sin(x * 47 + y * 6) * 0.014) * d - max(0, abs(x) - 0.27) * 0.5
      ).applyMatrix4(M);
      this.p.set([v0.x, v0.y, v0.z], k * 3);
      this.q.set([v0.x, v0.y, v0.z], k * 3);
    }
    this.t = 0;
  }
  // M: the place of the shirt between the hands
  run(dt, M, n = 11) {
    const { p, q, w, C, use, N } = this;
    this.t += dt;
    const g = -9.8 * dt * dt,
      t = this.t;
    for (let k = 0; k < N; k++) {
      if (!use[k] || !w[k]) continue;
      const i = k * 3,
        air = (sin(t * 1.7 + p[i] * 5) + sin(t * 2.9 + p[i + 1] * 7)) * 0.32 * dt * dt;
      for (let a = 0; a < 3; a++) {
        const v = (p[i + a] - q[i + a]) * 0.965;
        q[i + a] = p[i + a];
        p[i + a] += v + (a === 1 ? g : a === 2 ? air : 0);
      }
    }
    for (let k = 0; k < this.pin.length; k += 2) {
      const i = this.pin[k];
      // the cloth is gathered in the hand
      const s = this.pin[k + 1];
      v0.set(s * this.hx + (this.o[i * 3] - s * HX) * 0.7, this.o[i * 3 + 1], 0.004).applyMatrix4(M);
      p[i * 3] = q[i * 3] = v0.x;
      p[i * 3 + 1] = q[i * 3 + 1] = v0.y;
      p[i * 3 + 2] = q[i * 3 + 2] = v0.z;
    }
    for (let it = 0; it < n; it++)
      for (let c = 0; c < C.length; c += 4) {
        const a = C[c],
          b = C[c + 1],
          wa = w[a],
          wb = w[b],
          s = wa + wb;
        if (!s) continue;
        const i = a * 3,
          j = b * 3,
          x = p[j] - p[i],
          y = p[j + 1] - p[i + 1],
          z = p[j + 2] - p[i + 2],
          l = sqrt(x * x + y * y + z * z) || 1e-6,
          k = ((l - C[c + 2]) / l / s) * C[c + 3];
        p[i] += x * k * wa;
        p[i + 1] += y * k * wa;
        p[i + 2] += z * k * wa;
        p[j] -= x * k * wb;
        p[j + 1] -= y * k * wb;
        p[j + 2] -= z * k * wb;
      }
  }
  show() {
    const a = this.g.attributes,
      b = this.b.attributes;
    a.position.array.set(this.p);
    a.position.needsUpdate = true;
    this.g.computeVertexNormals();
    const n = a.normal.array;
    for (let i = 0; i < n.length; i++) {
      b.position.array[i] = this.p[i] - n[i] * 0.012;
      b.normal.array[i] = n[i];
    }
    b.position.needsUpdate = b.normal.needsUpdate = true;
  }
}
// ---------- the scene ----------
const KZ = 0.45,
  PZ = -0.45,
  NW = 2,
  // the photo is taken in another place of the grass
  SZ = -5;
class Sign extends Pitch {
  constructor(cv, base, mdir, sdir) {
    super(cv, base, mdir);
    this.sdir = sdir;
    const gl = this.gl0;
    this.bod = sdir + 'S_';
    this.gl = { loadAsync: u => gl.loadAsync(u.replace(/^.*\/p\/P_/, sdir + 'S_')) };
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = T.PCFSoftShadowMap;
    this.r.toneMappingExposure = 1.05;
    this.t = 0;
    this.shots = [];
    this.v = 0;
    this.white = 0;
  }
  async init(o) {
    const F = k => this.base + k,
      [pano, env, mb, kn, st] = await Promise.all([
        this.tex(F('pano.webp'), 0, { an: 1 }),
        this.tex(F('env.webp'), 0, { an: 1, mip: false }),
        fetch(o.moves).then(r => r.arrayBuffer()),
        this.tex(this.mdir + 'Business_Male_02_nb.webp', 0, { up: 1 }),
        o.studio ? this.tex(o.studio, 0, { an: 1 }) : null,
      ]);
    if (!pano) throw new Error('pitch');
    pano.wrapS = T.RepeatWrapping;
    if (st) st.wrapS = T.RepeatWrapping;
    // the shirt is shown on the pitch or in the photo studio
    this.pn = [pano, st];
    this.kn = kn;
    this.K = new Moves(mb);
    this.U = {
      pano: { value: pano },
      uC: { value: V(0, 1.5, 0) },
      uO: { value: V(0, 0, 0) },
      uY: { value: 0 },
      uH: { value: HT },
      uSt: { value: 0 },
      uCol: { value: V(...(o.tint || [0.3, 0.4, 0.8])) },
      uB: { value: 0 },
      uF: { value: 3 },
      uDim: { value: 1 },
      uSky: { value: 0 },
      uTint: { value: V(...(o.tint || [0.3, 0.4, 0.8])) },
    };
    const sp = new T.Mesh(
      new T.SphereGeometry(30, 64, 48),
      new T.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: FS,
        uniforms: this.U,
        side: T.BackSide,
        depthWrite: false,
        depthTest: false,
      })
    );
    sp.renderOrder = -10;
    sp.frustumCulled = false;
    this.s.add(sp);
    this.envLight(env);
    this.s.environmentIntensity = 0.5;
    const L = (c, i) => {
      const l = new T.DirectionalLight(c, i);
      this.s.add(l, l.target);
      return l;
    };
    this.key = L('#FFF3E2', 2.1);
    this.rim = L('#BFD8FF', 2.7);
    this.rm2 = L('#DCEBFF', 1.6);
    this.fill = L('#E3ECFF', 0.45);
    this.fls = L('#FFFFFF', 0);
    const k = this.key,
      c = k.shadow.camera;
    k.castShadow = true;
    k.shadow.mapSize.set(1024, 1024);
    Object.assign(c, { left: -1.9, right: 1.9, top: 1.9, bottom: -1.9, near: 1, far: 14 });
    k.shadow.bias = -0.0006;
    k.shadow.normalBias = 0.018;
    k.shadow.radius = 3;
    const gr = new T.Mesh(new T.PlaneGeometry(16, 16), new T.ShadowMaterial({ opacity: 0.42 }));
    gr.rotation.x = -PI / 2;
    gr.position.set(0, 0.004, -2.5);
    gr.receiveShadow = true;
    gr.renderOrder = -6;
    this.s.add(gr);
    this.gr = gr;
    this.sprites();
    // flashes of the stands stay behind the people
    this.flM.depthTest = true;
  }
  // o: front, back, in: pictures of the shirt; cf, cb: its shape
  shirt(o) {
    const t = (c, s = 1) => {
        const x = new T.CanvasTexture(c);
        if (s) x.colorSpace = T.SRGBColorSpace;
        x.anisotropy = 8;
        return x;
      },
      m = (a, c, side) =>
        new T.MeshStandardMaterial({
          map: a,
          alphaMap: c,
          alphaTest: 0.5,
          alphaToCoverage: true,
          side,
          color: '#DADADA',
          roughness: 0.78,
          envMapIntensity: 0.7,
          normalMap: this.weave(),
          normalScale: new T.Vector2(0.35, 0.35),
        }),
      cf = t(o.cf, 0),
      cb = t(o.cb, 0);
    this.tx = { front: t(o.front), back: t(o.back), inf: t(o.inf), inb: t(o.inb), cf, cb };
    this.cl = new Cloth(o.cb);
    this.sa = new T.Mesh(this.cl.g, m(this.tx.back, cb, T.DoubleSide));
    this.sb = new T.Mesh(this.cl.b, m(this.tx.inf, cf, T.DoubleSide));
    for (const x of [this.sa, this.sb]) {
      x.frustumCulled = false;
      x.castShadow = x.receiveShadow = true;
      x.visible = false;
      this.s.add(x);
    }
    this.M = new T.Matrix4();
  }
  // threads of the cloth
  weave() {
    if (this.wv) return this.wv;
    const c = document.createElement('canvas'),
      n = 64;
    c.width = c.height = n;
    const x = c.getContext('2d'),
      d = x.createImageData(n, n);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = sin((i / n) * PI * 16),
          b = sin((j / n) * PI * 16 + (floor(i / 4) % 2) * PI);
        d.data.set([128 + a * 46, 128 + b * 46, 235, 255], (j * n + i) * 4);
      }
    x.putImageData(d, 0, 0);
    const t = (this.wv = new T.CanvasTexture(c));
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.repeat.set(26, 24);
    t.anisotropy = 4;
    return t;
  }
  // which side of the shirt looks at the camera
  side(f) {
    const a = this.sa.material,
      b = this.sb.material,
      X = this.tx;
    if (this.sd === f) return;
    this.sd = f;
    a.map = f ? X.front : X.back;
    a.alphaMap = f ? X.cf : X.cb;
    b.map = f ? X.inb : X.inf;
    b.alphaMap = f ? X.cb : X.cf;
  }
  async cast(p, c) {
    const [a, b] = await Promise.all([
      this.add(p.id, 1, p.sm ?? 0, p.kit ? () => p.kit : null),
      this.add(c.id, 1, c.sm ?? 0, null),
    ]);
    this.P = new Body(a, this.K, p.s || 1);
    this.C = new Body(b, this.K, c.s || 1);
    // heights of the eyes when the people stand
    this.P.pose({ x: 0, z: 0, r: 0, L: [['idle', 0, 1, 1]] }, 1);
    this.C.pose({ x: 0, z: 0, r: 0, L: [['idle', 0, 1, 1]] }, 1);
    this.hp = this.P.head().y;
    this.hc = this.C.head().y;
    this.hm = (this.hp + this.hc) / 2;
    this.W1 = NW * this.K.c.walk.d;
    this.HS = this.W1 + 1.02;
    this.from = PZ - (NW * this.K.step + this.K.halt) * this.P.sc;
  }
  // the list of shots: [name, seconds]
  plan(l, v = 0) {
    let a = 0;
    this.shots = l.map(([n, d, o]) => {
      const S = this.SH || SHOTS,
        s = { ...S[n], n, d: d || S[n].d, a, ...o };
      a += s.d;
      return s;
    });
    this.v = v;
    this.len = a;
    this.t = 0;
    this.i = -1;
  }
  size(w, h) {
    super.size(w, h);
    this.wd = w / h;
  }
  // ---------- light and camera ----------
  lamps(p, q, sd) {
    const d = V(p[0] - q[0], 0, p[2] - q[2]).normalize(),
      r = V(-d.z, 0, d.x).multiplyScalar(sd),
      set = (l, f, s, u) => {
        l.target.position.set(q[0], 1, q[2]);
        l.position.set(q[0], u, q[2]).addScaledVector(d, f).addScaledVector(r, s);
        l.target.updateMatrixWorld();
        l.updateMatrixWorld();
      };
    set(this.key, 2.7, 3.7, 4.6);
    set(this.rim, -4.5, -3.6, 5);
    set(this.rm2, -4.5, 4.2, 4.2);
    set(this.fill, 4, -4, 1.8);
    set(this.fls, 4, 0.3, 1.9);
  }
  view(p, q, f, t, k = 0.006) {
    const c = this.c,
      a = this.wd || 1.6;
    c.position.set(p[0] + k * sin(t * 1.7), p[1] + k * sin(t * 2.3 + 1), p[2] + k * sin(t * 1.3 + 2));
    c.up.set(k * 0.6 * sin(t * 1.1), 1, 0);
    c.lookAt(q[0] + k * sin(t * 1.9 + 3), q[1] + k * sin(t * 1.5), q[2]);
    // a wide screen shows less at the top and at the bottom
    f = a > 1.7 ? (2 * Math.atan(Math.tan((f * PI) / 360) * mix(1, 0.9, ss(1.7, 2.2, a))) * 180) / PI : f;
    if (c.fov !== f) {
      c.fov = f;
      c.updateProjectionMatrix();
    }
    c.updateMatrixWorld();
    this.U.uC.value.copy(c.position);
  }
  // a new shot: who is seen, where the picture of the stadium lies, the light
  cutTo(s) {
    this.P.hide();
    this.C.hide();
    this.sa.visible = this.sb.visible = false;
    this.cu = -1;
    const [p, q] = s.cam(this, 0.5, this.v);
    this.U.uO.value.set(p[0], 0, p[2]);
    this.U.uY.value = (s.az[this.v] * PI) / 180 - Math.atan2(q[0] - p[0], -(q[2] - p[2]));
    const st = s.st && this.pn[1] ? 1 : 0;
    if (st) this.U.uY.value = Math.atan2(p[0], -(q[2] - p[2])) * 0.6;
    this.U.pano.value = this.pn[st];
    this.U.uSt.value = st;
    this.U.uH.value = st ? 1.6 : HT;
    this.U.uDim.value = st ? 0.86 : s.dim || 1;
    this.gr.material.opacity = st ? 0.3 : 0.42;
    this.lamps(p, q, (s.sd || [1, -1])[this.v]);
    this.key.intensity = st ? 2.3 : 2.1;
    this.rim.intensity = st ? 1.7 : 2.7;
    this.fill.intensity = st ? 0.8 : 0.45;
  }
  // draws the moment t
  draw(t) {
    let i = this.shots.findIndex(s => t < s.a + s.d);
    if (i < 0) i = this.shots.length - 1;
    const s = this.shots[i],
      u = min(t - s.a, s.d),
      cut = i !== this.i;
    if (cut) {
      this.i = i;
      this.cutTo(s);
      this.ev && this.ev(s.n, s);
    }
    s.go(this, u, t, this.v);
    const k = u / s.d,
      [p, q, f, b, fo] = s.cam(this, k, this.v, u);
    this.view(p, q, f, t, s.sh);
    this.U.uB.value = b || 0;
    this.U.uF.value = fo || V(...p).distanceTo(v0.set(...q));
    this.fls.intensity = this.flash * 2.2;
  }
  render(dt) {
    this.time += dt;
    this.fx(dt);
    this.flash = max(0, this.flash - dt * 7);
    for (const f of this.fl) {
      f.t -= dt;
      f.s.material.opacity = clamp(f.t / 0.12, 0, 1);
      if (f.t <= 0) this.s.remove(f.s);
    }
    this.fl = this.fl.filter(f => f.t > 0);
    this.draw(this.t);
    this.r.render(this.s, this.c);
  }
  // a flash of a camera in the stands, somewhere in the picture
  spark() {
    const c = this.c,
      f = (c.fov * PI) / 360,
      d = V(0, 0, -1).applyQuaternion(c.quaternion),
      a = Math.atan2(d.x, -d.z) + rnd(-1, 1) * f * (this.wd || 1.6),
      e = rnd(0.02, 0.26),
      n = 27;
    this.pop(
      c.position.x + sin(a) * n * cos(e),
      c.position.y + sin(e) * n,
      c.position.z - cos(a) * n * cos(e),
      rnd(0.8, 1.7) * (this.U.uB.value > 0.008 ? 1.5 : 1)
    );
  }
  // salute behind the people in the last shot
  fire(cols) {
    this.salute(cols, V(rnd(-8, 8), rnd(6, 10.5), -29));
  }
  free() {
    for (const t of this.pn || []) t && t.dispose();
    for (const k in this.tx) this.tx[k].dispose();
    super.free();
  }
  // weak devices: no shadows
  low() {
    this.key.castShadow = false;
  }
  // everything goes to the graphics chip before the first frame
  warm() {
    for (const b of [this.P, this.C]) b.g.visible = true;
    this.sa.visible = this.sb.visible = true;
    this.s.traverse(o => {
      for (const a of [].concat(o.material || []))
        for (const k in a) if (a[k] && a[k].isTexture) this.r.initTexture(a[k]);
    });
    for (const k in this.tx) this.r.initTexture(this.tx[k]);
    for (const t of this.pn) t && this.r.initTexture(t);
    this.r.compile(this.s, this.c);
  }
  // ---------- parts of the shots ----------
  // the player walks and stops at the coach; u: seconds from the start of the walk
  walk(u) {
    const K = this.K,
      st = u - this.W1,
      k = ss(-0.12, 0.12, st),
      i = ss(1.5, 1.95, st);
    return {
      x: 0,
      z: this.from + (st < 0 ? K.gone(u) : NW * K.step + K.stopped(st)) * this.P.sc,
      r: 0,
      L: [
        ['walk', u, 1, 1 - k],
        ['stop', max(0, st), 0, k * (1 - i)],
        ['idle', u, 1, i],
      ],
    };
  }
  meet(u, t, o = {}) {
    const HS = this.HS,
      W1 = this.W1,
      k = clamp((u - HS + 0.62) / 0.62, 0, 1),
      p = this.walk(u),
      n = ss(HS + 0.2, HS + 0.6, u),
      // near: how much closer the coach stands
      cz = KZ - (o.near || 0),
      c = {
        x: 0,
        z: cz,
        r: PI,
        L: [
          ['idle', t + 3, 1, 1 - n],
          ['nod', max(0, u - HS - 0.2), 0, n],
        ],
      };
    p.look = [V(0, this.hc, cz), 0.75 * ss(W1 - 1.2, W1, u)];
    c.look = [V(0, this.hp, p.z), 0.8];
    p.lean = c.lean = 0.12 * ss(0, 1, k);
    p.smile = mix(0.25, 1, ss(W1 - 0.4, HS + 0.2, u));
    c.smile = 0.9 * ss(W1 - 0.9, HS - 0.4, u);
    p.up = ss(HS, HS + 0.5, u) * (1 - ss(HS + 1, HS + 1.6, u));
    c.jaw = o.talk ? 0.3 * max(0, sin(t * 9) * sin(t * 3.1 + 1)) : 0;
    // palms: the hands meet in the middle, a few shakes up and down
    const h = u - HS,
      pump = h > 0 && h < 1.9 ? 0.03 * sin(h * 10.5) * (1 - h / 1.9) : 0,
      m = V(0, 1.05 * this.midK() + pump, (cz + PZ) / 2),
      fp = V(0.24, 0.05, 1).normalize(),
      fc = V(-0.24, 0.05, -1).normalize(),
      pp = V(1, 0, -0.24).normalize(),
      pc = V(-1, 0, 0.24).normalize(),
      at = (f, q, s) =>
        m
          .clone()
          .addScaledVector(f, -0.058 * s)
          .addScaledVector(q, -0.027 * s),
      g = mix(0.2, 1, ss(0.8, 1, k)),
      curl = [0.22 * g, 0.62 * g, 0.55 * g],
      w = ss(0, 1, k),
      R = (f, q, x, z, s) => ({
        p: at(f, q, s),
        q: handQ(f, q),
        pole: V(x, -1, z),
        w,
        curl,
        spread: 0.25,
        thumb: [0.1, 0.3 * g, 0.35 * g],
      });
    p.R = R(fp, pp, -0.55, -0.35, this.P.sc);
    c.R = R(fc, pc, 0.55, 0.35, this.C.sc);
    this.P.pose(p, t);
    // the other hand of the coach lies on the shoulder of the player
    if (o.pat > 0) {
      const a = wp(this.P.b('R_UpperArm'), V()),
        s = this.P.sc;
      c.Lf = {
        p: a.add(V(-0.035 * s, 0.085 * s, 0.105)),
        q: handQ(V(0.1, 0.12, -1), V(0.2, -1, -0.1)),
        pole: V(-0.7, -0.75, 0.25),
        w: ss(0, 1, o.pat),
        curl: [0.12, 0.3, 0.25],
        spread: 0.2,
        thumb: [-0.1, 0.1, 0.1],
      };
      c.lean += 0.05 * ss(0, 1, o.pat);
    }
    this.C.pose(c, t);
  }
  midK() {
    return (this.P.sc + this.C.sc) / 2;
  }
  // the cloth lives by steps of the same length, so the picture depends only on the time
  cloth(u, hx, place) {
    const c = this.cl,
      D = 1 / 60;
    if (this.cu < 0 || u < this.cu - 1e-4) {
      c.hx = hx;
      c.hold(HX);
      place(0, this.M);
      c.lay(this.M);
      for (let i = 0; i < 70; i++) c.run(D, this.M, 8);
      this.cu = 0;
    }
    let n = 0;
    while (this.cu + D <= u + 1e-6 && n++ < 400) {
      this.cu += D;
      place(this.cu, this.M);
      c.run(D, this.M);
    }
    place(u, this.M);
    c.show();
    this.sa.visible = this.sb.visible = true;
  }
  // how a hand holds the shirt: x is the place on the shirt, f and n: fingers and palm in the axes of the shirt
  grip(x, f, n, pole, o = {}) {
    const r = v => v.clone().transformDirection(this.M);
    return {
      p: V(x + (o.dx || 0), -0.022 + (o.dy || 0), o.dz ?? -0.074).applyMatrix4(this.M),
      q: handQ(r(f), r(n)),
      pole,
      w: o.w,
      curl: o.curl || [1.15, 1.2, 0.6],
      thumb: o.thumb || [0.2, 0.3, 0.3],
    };
  }
  // both hold the shirt for the photographers; u: seconds, up: how high it is
  photo(u, t, o) {
    const hx = 0.237,
      y1 = 1.44 * mix(1, this.midK(), 0.8),
      E = V(),
      place = (v, M) => {
        const a = ss(0.05, 0.95, v),
          j = v > 0.7 ? 0.022 * sin((v - 0.7) * 9) * exp(-(v - 0.7) * 3) : 0,
          sw = sin(v * 2.2) * 0.006;
        M.makeRotationFromEuler(new T.Euler(0, mix(o.t0 ?? -0.8, 0, ss(0, 1.05, v)), sw)).setPosition(
          mix(0.05, 0, a),
          mix(1.12 * this.midK(), y1, a) + j,
          SZ + mix(0.4, 0.33, a)
        );
      };
    this.side(0);
    this.cloth(u, hx, place);
    const cam = E.copy(this.c.position),
      sm = 0.6 + 0.4 * ss(0.6, 1.3, u),
      H = i => this.grip(-hx * i, V(i * 0.15, 0.12, 1), V(-i * 0.25, -1, 0), V(-i * 0.6, -1, -0.1)),
      lk = [cam, 0.85 * ss(0.1, 0.8, u)];
    this.P.pose(
      { x: -0.41, z: SZ, r: 0.1, L: [['idle', t, 1, 1]], look: lk, smile: sm, up: 0.3, Lf: H(1) },
      t
    );
    this.C.pose(
      { x: 0.43, z: SZ - 0.03, r: -0.12, L: [['idle', t + 4, 1, 1]], look: lk, smile: sm * 0.9, R: H(-1) },
      t
    );
  }
}
// az: the direction of the stadium picture behind the people, for both versions of the camera
const SHOTS = {
  // the lights of the stadium, the player comes out of them
  fly: {
    d: 2.2,
    az: [-108, 110],
    dim: 0.95,
    sd: [-1, 1],
    cam(s, k, v) {
      const e = ss(0.1, 0.85, k),
        x = v ? -0.62 : 0.62;
      return [
        [x * mix(1.25, 1, e), mix(0.75, 1.12, e), 0.1],
        [x * mix(-0.2, -0.05, e), mix(4.6, 1.22, e), -4.6],
        mix(50, 38, e),
        0.004 * ss(0.4, 1, k),
        4,
      ];
    },
    go(s, u, t) {
      s.P.pose(
        {
          x: 0,
          z: -6.3 + s.K.gone(u) * s.P.sc,
          r: 0,
          L: [['walk', u, 1, 1]],
          look: [V(0.5, 1.6, 1), 0.5],
          smile: 0.3,
        },
        t
      );
    },
  },
  // he walks to the coach
  come: {
    d: 2.2,
    az: [-82, 84],
    cam(s, k, v) {
      const e = ss(0, 1, k),
        x = v ? 1 : -1;
      return [
        [x * mix(3.9, 2.8, e), mix(1.5, 1.42, e), mix(-2.5, -0.62, e)],
        [-x * 0.1, mix(1.08, 1.2, e), mix(-1.65, -0.2, e)],
        mix(43, 36, e),
        0.009,
      ];
    },
    go(s, u, t) {
      s.meet(u + 0.85, t);
    },
  },
  // hands meet
  shake: {
    d: 1.1,
    az: [-82, 84],
    cam(s, k, v) {
      const x = v ? 1 : -1;
      return [[x * mix(2.3, 2.15, k), 1.42, mix(-0.5, -0.36, k)], [0, 1.27 * s.midK(), 0], 34, 0.011];
    },
    go(s, u, t, v) {
      s.meet(s.HS - 0.42 + u, t);
    },
  },
  grip: {
    d: 0.85,
    az: [-84, 86],
    sh: 0.004,
    cam(s, k, v) {
      const x = v ? 1 : -1;
      return [[x * 1.05, 1.2, -0.42 + k * 0.06], [0, 1.06 * s.midK(), 0], 25, 0.017];
    },
    go(s, u, t) {
      s.meet(s.HS + 0.5 + u, t);
    },
  },
  // the face of the player over the shoulder of the coach
  face: {
    d: 1.85,
    az: [-100, 92],
    sh: 0.004,
    cam(s, k, v) {
      const x = v ? -1 : 1;
      return [[x * mix(0.74, 0.66, k), s.hc - 0.02, 1.0], [x * 0.1, s.hp - 0.13, PZ], 27, 0.018, 1.7];
    },
    // from the first side the hand on the shoulder does not hide the player
    go(s, u, t, v) {
      s.meet(s.HS + 1.5 + u, t, { near: 0.2, pat: v ? 0 : (u + 0.2) / 0.8 });
    },
  },
  // the coach holds out the shirt
  give: {
    d: 1.5,
    az: [-84, 88],
    cam(s, k, v) {
      const x = v ? 1 : -1;
      return [[x * mix(1.95, 1.8, k), 1.42, mix(-0.12, -0.04, k)], [0, 1.3 * s.midK(), 0.02], 38, 0.012];
    },
    go(s, u, t, v) {
      const x = v ? 1 : -1,
        hx = 0.232,
        r = PI - x * 0.78,
        F = V(sin(r), 0, cos(r)),
        cx = -x * 0.12,
        cz = KZ + 0.02,
        y = 1.3 * s.midK();
      s.side(1);
      // the coach shows the front of the shirt to the player and to the camera
      s.cloth(u, hx, (w, M) => {
        const e = ss(0, 0.8, w),
          d = mix(0.34, 0.43, e);
        M.makeRotationFromEuler(new T.Euler(mix(0.18, 0, e), r - x * mix(0.16, 0, e), 0)).setPosition(
          cx + F.x * d,
          mix(y - 0.16, y, e),
          cz + F.z * d
        );
      });
      const H = i =>
        s.grip(i * hx, V(-i * 0.2, 0.12, 1), V(i * 0.25, -1, 0), V(F.z * i * 0.7, -1, -F.x * i * 0.7));
      s.C.pose(
        {
          x: cx,
          z: cz,
          r,
          L: [['idle', t + 2, 1, 1]],
          look: [V(0, s.hp, PZ), 0.8],
          smile: 0.9,
          jaw: 0.25 * max(0, sin(t * 9) * sin(t * 3.1 + 1)),
          Lf: H(1),
          R: H(-1),
        },
        t
      );
      const w = ss(0.2, 1, u);
      s.P.pose(
        {
          x: -x * 0.05,
          z: PZ - 0.06,
          r: x * -0.3,
          L: [['idle', t, 1, 1]],
          look: [
            V(cx + F.x * 0.43, y + 0.02, cz + F.z * 0.43 + 0.15).lerp(V(cx, s.hc, cz), ss(0.75, 1.3, u)),
            0.85,
          ],
          smile: 1,
          up: 0.4,
          lean: 0.05 * w,
          [v ? 'Lf' : 'R']: {
            ...s.grip(0, V(1, 0, 0), V(0, 1, 0), V(x * 0.7, -1, -0.4), {}),
            p: V(x * 0.3, -0.17, 0.045).applyMatrix4(s.M),
            q: handQ(V(x * 0.55, 0.05, 0.8), V(-F.x, -0.1, -F.z)),
            w,
            curl: [0.3, 0.45, 0.35],
          },
        },
        t
      );
    },
  },
  // the name and the number, flashes
  show: {
    d: 3.8,
    az: [-98, 100],
    dim: 0.92,
    cam(s, k, v, u = 1.8) {
      const e = ss(0, 0.8, k),
        x = v ? -1 : 1;
      return [
        [x * mix(0.95, 0.16, e), mix(1.5, 1.4, e), SZ + mix(3.5, 2.95, e)],
        [0, mix(1.16, 1.27, e) * s.midK(), SZ + 0.1],
        mix(38, 28.5, e),
        0.014,
      ];
    },
    go(s, u, t) {
      s.photo(u, t, {});
      // flashes of the photographers, the last one ends the scene
      const e = s.shots[s.i].d - 0.16;
      if (u < 1) s.lf = -1;
      for (const x of [1.35, 1.95, 2.4, 2.85, 3.3, 3.7, 4.1, 4.5, e]) {
        if (x > e || (x < e && x > e - 0.3) || u < x || (s.lf ?? -1) >= x) continue;
        s.lf = x;
        s.flash = x === e ? 1.25 : 0.75;
        s.ev && s.ev(x === e ? 'last' : 'flash', x);
      }
    },
  },
};
export { Sign, Body, Moves, V, mix, ss };
