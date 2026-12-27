// The dressing room before a match: the camera flies between the players on the benches to the big tactics display.
// The room is built from simple boxes, so the camera may go anywhere; wood, floor and light come from the picture of the player
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Press } from './press.entry.js';
const PI = Math.PI,
  V3 = T.Vector3,
  ss = (a, b, v) => {
    const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return k * k * (3 - 2 * k);
  },
  // metres: half of the width, the plane of the lockers, height, front and back walls, the step and the first locker
  HW = 3.3,
  LX = 2.7,
  TOP = 3.25,
  Z0 = -6.4,
  Z1 = 6.6,
  LW = 0.92,
  LZ = 4.14,
  LN = 10,
  SEATY = 0.47,
  // the display: height and place of its middle
  SH = 1.36,
  SY = 1.34,
  SZ = -1.9;
const box = (w, h, d, x, y, z, uv = 1) => {
  const g = new T.BoxGeometry(w, h, d),
    p = g.attributes.position,
    n = g.attributes.normal,
    u = g.attributes.uv;
  g.translate(x, y, z);
  // the grain of the wood always goes up, one sheet is 0.9 x 1.8 m
  if (uv)
    for (let i = 0; i < p.count; i++) {
      const a = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i),
        b = Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : p.getY(i);
      u.setXY(i, a / 0.9 + x * 0.37 + z * 0.21, b / 1.8 + x * 0.13);
    }
  return g;
};
class Taktika extends Press {
  constructor(cv, base, mdir) {
    super(cv, base);
    this.mdir = mdir;
    this.r.toneMappingExposure = 1.12;
    this.r.shadowMap.enabled = true;
    this.r.shadowMap.type = T.PCFSoftShadowMap;
    // people sit almost still: their shadows are drawn anew every third frame
    this.r.shadowMap.autoUpdate = false;
    this.fr = 0;
    this.U = {};
    this.c.near = 0.05;
    this.c.far = 30;
    this.t = 0;
    this.len = 6.4;
  }
  // o: clips, col (club), art (canvas for the wall), crest, screen (canvas), asp (of the window)
  async init(o) {
    this.o = o;
    const F = k => this.base + k,
      [wood, floor, env, cb, kn] = await Promise.all([
        this.tex(F('wood.webp'), 1, { an: 8 }),
        this.tex(F('floor.webp'), 1, { an: 8 }),
        this.tex(F('env.webp'), 0, { an: 1, mip: false }),
        fetch(o.clips).then(r => r.arrayBuffer()),
        this.tex(this.mdir + 'p/body_kn.webp', 0, { up: 1 }),
      ]);
    this.kn = kn;
    this.setClips(cb);
    for (const t of [wood, floor]) t && (t.wrapS = t.wrapT = T.MirroredRepeatWrapping);
    this.envLight(env);
    this.s.environmentIntensity = 0.62;
    this.sprites();
    const col = new T.Color(o.col),
      M = (c, r, m = 0, x = {}) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x }),
      add = (g, m, sh = 1) => {
        const e = new T.Mesh(g, m);
        e.receiveShadow = true;
        e.castShadow = !!sh;
        this.s.add(e);
        return e;
      };
    this.hall(wood, floor, col, M, add);
    this.display(o, M, add);
    // light: one lamp above with shadows, soft light from the front and from behind
    const L = (c, i, p, q) => {
      const l = new T.DirectionalLight(c, i);
      l.position.set(...p);
      l.target.position.set(...q);
      this.s.add(l, l.target);
      return l;
    };
    this.key = L('#FFF1DC', 2.35, [0.9, 6.4, 1.6], [0, 0, -0.4]);
    const c = this.key.shadow.camera;
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(c, { left: -4, right: 4, top: 7, bottom: -7, near: 1, far: 11 });
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.025;
    this.key.shadow.radius = 5;
    L('#DDE8FF', 0.42, [0, 2.4, 7], [0, 1, -2]);
    L('#FFE9D2', 0.22, [0, 3.2, -7], [0, 1, 2]);
    // from the middle of the room to both rows, so the wood and the shirts inside the lockers are seen
    L('#FFE6C4', 0.62, [5, 3.1, 0.6], [-3, 1, -0.2]);
    L('#FFE6C4', 0.62, [-5, 3.1, 0.6], [3, 1, -0.2]);
    // warm pools of light over the lockers
    for (const s of [-1, 1])
      for (const z of [-2.6, 1.8]) {
        const p = new T.PointLight('#FFD9A0', 3.4, 4.6, 1.7);
        p.position.set(s * (HW - 1.15), 2.25, z);
        this.s.add(p);
      }
    this.r.compile(this.s, this.c);
  }
  hall(wood, floor, col, M, add) {
    // the shell
    floor && floor.repeat.set(3, 6);
    const D = Z1 - Z0,
      mid = (Z0 + Z1) / 2,
      fl = add(new T.PlaneGeometry(HW * 2, D), M('#77726D', 0.42, 0.05, { map: floor, envMapIntensity: 1.5 }), 0);
    fl.rotation.x = -PI / 2;
    fl.position.z = mid;
    const wall = M('#3B3E45', 0.88),
      ce = add(
        new T.PlaneGeometry(HW * 2, D),
        M('#2C2E33', 0.95, 0, { emissive: '#24262B', emissiveIntensity: 0.5 }),
        0
      );
    ce.rotation.x = PI / 2;
    ce.position.set(0, TOP, mid);
    for (const s of [-1, 1]) {
      const w = add(new T.PlaneGeometry(D, TOP), wall, 0);
      w.rotation.y = (-s * PI) / 2;
      w.position.set(s * HW, TOP / 2, mid);
    }
    const dark = M(col.clone().multiplyScalar(0.5), 0.7),
      f = add(new T.PlaneGeometry(HW * 2, TOP), dark, 0);
    f.position.set(0, TOP / 2, Z0);
    const b = add(new T.PlaneGeometry(HW * 2, TOP), wall, 0);
    b.rotation.y = PI;
    b.position.set(0, TOP / 2, Z1);
    // the big crest and the name on the far wall
    if (this.o.art) {
      const a = new T.Mesh(
        new T.PlaneGeometry(1.35, 1.35),
        new T.MeshBasicMaterial({
          map: this.cvt2(this.o.art),
          transparent: true,
          depthWrite: false,
          color: '#D9D9D9',
        })
      );
      a.position.set(0, 2.66, Z0 + 0.02);
      this.s.add(a);
    }
    // the crest on the floor
    if (this.o.crest) {
      const c = document.createElement('canvas'),
        n = 512,
        x = c.getContext('2d'),
        i = this.o.crest,
        k = Math.min((n * 0.96) / (i.width || 1), (n * 0.96) / (i.height || 1));
      c.width = c.height = n;
      x.drawImage(i, (n - i.width * k) / 2, (n - i.height * k) / 2, i.width * k, i.height * k);
      const a = new T.Mesh(
        new T.PlaneGeometry(1.5, 1.5),
        new T.MeshStandardMaterial({
          map: this.cvt2(c),
          transparent: true,
          depthWrite: false,
          roughness: 0.5,
          opacity: 0.92,
        })
      );
      a.rotation.x = -PI / 2;
      a.position.set(0, 0.004, 2.5);
      a.receiveShadow = true;
      a.renderOrder = 1;
      this.s.add(a);
    }
    // one locker: sides, back, top box, shelf, seat box, boots below
    const W = LW,
      d = 0.6,
      parts = [
        box(0.035, 2.3, d, -W / 2 + 0.0175, 1.15, 0),
        box(0.035, 2.3, d, W / 2 - 0.0175, 1.15, 0),
        box(W, 2.3, 0.02, 0, 1.15, -d / 2 + 0.01),
        box(W, 0.035, d, 0, 2.2825, 0),
        box(W - 0.07, 0.03, d - 0.04, 0, 1.86, -0.01),
        box(W - 0.074, 0.385, 0.02, 0, 2.07, d / 2 - 0.02),
        box(W - 0.07, 0.03, d - 0.02, 0, SEATY - 0.095, 0),
        box(W - 0.07, 0.03, d - 0.02, 0, 0.09, 0),
        box(W - 0.07, 0.075, 0.03, 0, 0.0375, d / 2 - 0.05),
      ],
      seat = new T.BoxGeometry(W - 0.09, 0.085, d - 0.04, 8, 1, 6),
      q = seat.attributes.position;
    // the seat is a little soft
    for (let i = 0; i < q.count; i++)
      if (q.getY(i) > 0) {
        const e = Math.max(Math.abs(q.getX(i)) / (W / 2 - 0.045), Math.abs(q.getZ(i)) / (d / 2 - 0.02));
        q.setY(i, q.getY(i) - 0.022 * Math.pow(e, 6));
      }
    seat.computeVertexNormals();
    seat.translate(0, SEATY - 0.0425, 0.012);
    const metal = mergeGeometries([
        box(0.16, 0.012, 0.012, 0.0, 2.0, d / 2, 0),
        box(0.34, 0.03, 0.02, 0, 1.76, -d / 2 + 0.03, 0),
        box(0.018, 0.05, 0.05, -0.12, 1.73, -d / 2 + 0.05, 0),
        box(0.018, 0.05, 0.05, 0.12, 1.73, -d / 2 + 0.05, 0),
      ]),
      led = box(W, 0.035, 0.05, 0, 2.318, d / 2 - 0.05, 0),
      n = LN * 2,
      mk = (g, m, sh) => {
        const e = new T.InstancedMesh(g, m, n);
        e.castShadow = !!sh;
        e.receiveShadow = true;
        e.frustumCulled = false;
        this.slots.forEach((s, i) => e.setMatrixAt(i, s.m));
        this.s.add(e);
        return e;
      };
    this.slots = [];
    for (const s of [-1, 1])
      for (let i = 0; i < LN; i++) {
        const m = new T.Matrix4().makeRotationY((-s * PI) / 2);
        m.setPosition(s * (LX + d / 2), 0, LZ - i * LW);
        this.slots.push({ s, i, z: LZ - i * LW, m });
      }
    mk(mergeGeometries(parts), M('#FFFFFF', 0.52, 0, { map: wood, envMapIntensity: 1.15 }), 1);
    mk(seat, M('#5C6067', 0.72), 1);
    mk(metal, M('#C9CDD3', 0.3, 0.9));
    mk(led, new T.MeshBasicMaterial({ color: '#FFF7EA', toneMapped: false }));
    // the frame of the double door
    for (const s of [-1, 1]) {
      const g = add(new T.BoxGeometry(0.92, 2.3, 0.05), M('#3A3D43', 0.55));
      g.position.set(s * 0.47, 1.15, Z1 - 0.03);
      const h = add(new T.BoxGeometry(0.03, 0.4, 0.04), M('#C9CDD3', 0.3, 0.9));
      h.position.set(s * 0.09, 1.1, Z1 - 0.08);
    }
    // the oval lamp and its glow
    const pts = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * PI * 2;
      pts.push(new V3(Math.cos(a) * 1.35, 0, Math.sin(a) * 3.3));
    }
    const ring = new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 160, 0.035, 8, true),
      new T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false })
    );
    ring.position.set(0, TOP - 0.1, 0.2);
    this.s.add(ring);
    const gl = document.createElement('canvas');
    gl.width = 128;
    gl.height = 256;
    const x = gl.getContext('2d');
    x.filter = 'blur(9px)';
    x.strokeStyle = 'rgba(255,250,240,.95)';
    x.lineWidth = 12;
    x.beginPath();
    x.ellipse(64, 128, 34, 84, 0, 0, 7);
    x.stroke();
    const hl = new T.Mesh(
      new T.PlaneGeometry(5.1, 10),
      new T.MeshBasicMaterial({
        map: this.cvt2(gl),
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        opacity: 0.7,
      })
    );
    hl.rotation.x = PI / 2;
    hl.position.set(0, TOP - 0.012, 0.2);
    this.s.add(hl);
    // dark air where the lockers meet the floor
    const ao = document.createElement('canvas');
    ao.width = 64;
    ao.height = 4;
    const y = ao.getContext('2d'),
      gr = y.createLinearGradient(0, 0, 64, 0);
    gr.addColorStop(0, 'rgba(0,0,0,.55)');
    gr.addColorStop(0.4, 'rgba(0,0,0,.2)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    y.fillStyle = gr;
    y.fillRect(0, 0, 64, 4);
    const am = new T.MeshBasicMaterial({
      map: this.cvt2(ao),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    for (const s of [-1, 1]) {
      const a = new T.Mesh(new T.PlaneGeometry(0.7, LN * LW), am);
      a.rotation.set(-PI / 2, 0, s < 0 ? 0 : PI);
      a.position.set(s * (LX - 0.35), 0.003, LZ - ((LN - 1) * LW) / 2);
      this.s.add(a);
    }
  }
  cvt2(c) {
    const t = this.cvt(c);
    t.anisotropy = 8;
    return t;
  }
  // the display on its stand: black frame, the picture of the menu on it
  display(o, M, add) {
    const w = SH * o.asp,
      fr = M('#17181B', 0.42, 0.55),
      mt = M('#24262B', 0.38, 0.65),
      ru = M('#0C0C0E', 0.85),
      G = new T.Group(),
      B = (a, b, c, x, y, z, m) => {
        const e = add(new T.BoxGeometry(a, b, c), m);
        e.position.set(x, y, z);
        G.add(e);
        return e;
      };
    B(w + 0.07, SH + 0.07, 0.05, 0, SY, -0.03, fr);
    const sx = w * 0.3;
    for (const s of [-1, 1]) {
      B(0.07, 1.1, 0.045, s * sx, SY - 0.75, -0.08, mt);
      B(0.09, 0.055, 0.74, s * sx, 0.125, -0.05, mt);
      for (const z of [-0.36, 0.26]) {
        const e = add(new T.CylinderGeometry(0.055, 0.055, 0.045, 24), ru);
        e.rotation.z = PI / 2;
        e.position.set(s * sx, 0.055, z);
        G.add(e);
      }
    }
    B(sx * 2, 0.045, 0.06, 0, 0.16, -0.08, mt);
    this.st = this.cvt2(o.screen);
    this.st.minFilter = T.LinearMipmapLinearFilter;
    const m = (this.sm = new T.MeshBasicMaterial({ map: this.st, toneMapped: false })),
      sc = new T.Mesh(new T.PlaneGeometry(w, SH), m);
    sc.position.set(0, SY, 0);
    G.add(sc);
    G.position.z = SZ;
    this.s.add(G);
    this.G = G;
    // its light on the floor and on those who stand near
    const l = (this.gl2 = new T.PointLight(o.glow || '#5C7CFF', 0, 5, 1.6));
    l.position.set(0, 1.2, SZ + 0.7);
    this.s.add(l);
    this.sw = w;
  }
  // a player on the bench of the locker k
  sitDown(m, k, clip, at) {
    const s = this.slots[k];
    m.slot = s;
    m.at(0, 0, (-s.s * PI) / 2);
    m.play(clip, { fade: 0, at });
    for (let i = 0; i < 3; i++) m.tick(0.02);
    m.g.updateMatrixWorld(true);
    // the hips must be on the seat, whatever the motion has in it
    const p = new V3();
    (m.bone.Bip01_Pelvis || m.root).getWorldPosition(p);
    m.at(s.s * (LX + 0.24) - p.x, s.z - p.z, (-s.s * PI) / 2, m.sc || 1);
    m.fy = SEATY + 0.095 - p.y;
    m.g.position.y = m.fy;
    m.bl.scale.setScalar(0.001);
    m.bl.visible = false;
    m.ms.forEach(x => {
      x.castShadow = x.material.name !== 'hair' && x.material.name !== 'glass';
      x.receiveShadow = true;
    });
  }
  // shirts on the hooks of the free lockers: canvases with a transparent field around the shirt
  shirts(L) {
    const g = new T.PlaneGeometry(0.72, 0.72, 16, 16),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / 0.36,
        y = p.getY(i) / 0.36;
      // the body is round, below it falls in folds
      p.setZ(i, 0.075 * Math.sqrt(Math.max(0, 1 - x * x)) + 0.012 * Math.sin(x * 9 + y) * (0.6 - y * 0.5));
    }
    g.computeVertexNormals();
    for (const [k, c] of L) {
      const s = this.slots[k],
        m = new T.Mesh(
          g,
          new T.MeshStandardMaterial({
            map: this.cvt2(c),
            alphaTest: 0.5,
            side: T.DoubleSide,
            roughness: 0.88,
          })
        );
      m.position.set(s.s * (LX + 0.6 - 0.14), 1.4, s.z);
      m.rotation.y = (-s.s * PI) / 2;
      m.castShadow = m.receiveShadow = true;
      this.s.add(m);
    }
  }
  // boots under the seats and bottles near the feet
  async things(url, L) {
    const bo = new T.LatheGeometry(
        [
          [0, 0],
          [0.032, 0],
          [0.034, 0.01],
          [0.034, 0.12],
          [0.03, 0.135],
          [0.034, 0.15],
          [0.03, 0.185],
          [0.012, 0.205],
          [0.012, 0.225],
          [0, 0.225],
        ].map(a => new T.Vector2(...a)),
        14
      ),
      q = L.length,
      M4 = new T.Matrix4(),
      E = new T.Euler(),
      Q = new T.Quaternion(),
      S = new V3(1, 1, 1),
      b = new T.InstancedMesh(bo, new T.MeshStandardMaterial({ color: '#E9EEF2', roughness: 0.25 }), q);
    b.castShadow = true;
    L.forEach((o, i) => {
      const s = this.slots[o.k];
      M4.makeTranslation(s.s * (LX - 0.1), 0, s.z + 0.34);
      b.setMatrixAt(i, M4);
    });
    this.s.add(b);
    try {
      const f = await this.gl0.loadAsync(url);
      let m;
      f.scene.updateMatrixWorld(true);
      f.scene.traverse(x => x.isMesh && (m = x));
      const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
      g.computeBoundingBox();
      const B = g.boundingBox;
      g.translate(-(B.min.x + B.max.x) / 2, -B.min.y, -(B.min.z + B.max.z) / 2);
      const k = 0.3 / (B.max.x - B.min.x),
        n = new T.InstancedMesh(
          g,
          new T.MeshStandardMaterial({
            map: m.material.map,
            normalMap: m.material.normalMap,
            roughness: 0.4,
          }),
          LN
        );
      this.slots
        .filter(s => (s.i + (s.s > 0)) % 2)
        .forEach((s, i) => {
          E.set(0, s.s > 0 ? 0 : PI, 0);
          Q.setFromEuler(E);
          M4.compose(new V3(s.s * (LX + 0.24), 0.108, s.z - 0.12), Q, S.setScalar(k));
          n.setMatrixAt(i, M4);
          n.setColorAt(
            i,
            new T.Color(['#FFFFFF', '#2B2E34', '#E8512E', '#D9F23C', '#3E8CFF', '#F4F4F4'][(i * 7) % 6])
          );
        });
      n.receiveShadow = true;
      n.frustumCulled = false;
      this.s.add(n);
    } catch (e) {
      console.warn('taktika', e.message);
    }
  }
  // the coach beside the display
  stand(m, clip) {
    const x = this.sw / 2 + 0.52;
    m.at(Math.min(x, LX - 0.35), SZ + 0.32, -0.5);
    m.play(clip, { fade: 0, at: 2 });
    m.tick(0.02);
    m.bl.scale.setScalar(0.9);
    m.ms.forEach(x => {
      x.castShadow = x.material.name !== 'hair' && x.material.name !== 'glass';
      x.receiveShadow = true;
    });
    this.me = m;
  }
  warm() {
    this.men.forEach(m => (m.g.visible = true));
    this.s.traverse(o => {
      for (const a of [].concat(o.material || []))
        for (const k in a) if (a[k] && a[k].isTexture) this.r.initTexture(a[k]);
    });
    this.r.compile(this.s, this.c);
  }
  // the way of the camera: u from 0 to 1
  path(u) {
    const F = 40,
      d = SH / 2 / Math.tan((F * PI) / 360),
      end = SZ + d,
      P = [
        [0.55, 1.78, 6.1],
        [-0.5, 1.5, 3.9],
        [-0.62, 1.32, 2.4],
        [0.42, 1.3, 1.35],
        [0.12, SY, end + 0.55],
        [0, SY, end],
      ],
      Lk = [
        [-0.1, 1.05, -2],
        [-1.5, 1.05, 0.6],
        [1.5, 1.08, -0.7],
        [1.0, 1.15, -1.7],
        [0.02, SY, SZ],
        [0, SY, SZ],
      ],
      at = [0, 0.22, 0.42, 0.64, 0.87, 1],
      cr = (A, i, k) => {
        const p0 = A[Math.max(0, i - 1)],
          p1 = A[i],
          p2 = A[Math.min(A.length - 1, i + 1)],
          p3 = A[Math.min(A.length - 1, i + 2)],
          t0 = at[Math.max(0, i - 1)],
          t1 = at[i],
          t2 = at[Math.min(at.length - 1, i + 1)],
          t3 = at[Math.min(at.length - 1, i + 2)],
          h = t2 - t1;
        return p1.map((v, a) => {
          const m1 = i ? ((p2[a] - p0[a]) / (t2 - t0)) * h : 0,
            m2 = i + 2 < A.length ? ((p3[a] - p1[a]) / (t3 - t1)) * h : 0,
            q = k * k,
            c = q * k;
          return (2 * c - 3 * q + 1) * v + (c - 2 * q + k) * m1 + (-2 * c + 3 * q) * p2[a] + (c - q) * m2;
        });
      };
    let i = 0;
    while (i < at.length - 2 && u > at[i + 1]) i++;
    const k = Math.min(1, Math.max(0, (u - at[i]) / (at[i + 1] - at[i])));
    return { p: cr(P, i, k), l: cr(Lk, i, k), f: 54 + (F - 54) * ss(0.45, 1, u) };
  }
  look(u) {
    const o = this.path(u);
    this.c.position.set(...o.p);
    this.c.up.set(0, 1, 0);
    this.c.lookAt(...o.l);
    if (this.c.fov !== o.f) {
      this.c.fov = o.f;
      this.c.updateProjectionMatrix();
    }
    // a hand holds the camera, at the end it stands still
    const h = 0.0035 * (1 - ss(0.75, 0.97, u)),
      t = this.t;
    this.c.rotateX(h * Math.sin(t * 1.9) + h * 0.5 * Math.sin(t * 4.3));
    this.c.rotateY(h * Math.sin(t * 1.3 + 1));
  }
  render(dt) {
    this.t += dt;
    const u = Math.min(1, this.t / this.len),
      e = u < 1 ? u + 0.045 * Math.sin(u * PI * 2) * -1 * (1 - u) : 1;
    this.look(Math.min(1, Math.max(0, e)));
    const p = this.c.position;
    for (const m of this.men) {
      if (m.slot) {
        // some look at the one who comes in, the others at the display
        const z = m.slot.z - p.z,
          w = m.eye ? ss(-2.6, -0.6, z) * (1 - ss(0.5, 1.6, z)) : 0;
        m.body.visible = m.slot.z < p.z + 1.2;
        m.lk = w > 0.05 ? (m.lkc = m.lkc || new V3()).copy(p) : (m.lkd = m.lkd || new V3(0, 1.3, SZ));
        m.lw = w > 0.05 ? w * 0.85 : m.eye ? 0.25 : 0.4;
      }
      if (m.body.visible) m.tick(dt);
      if (m.fy) m.g.position.y = m.fy;
    }
    const on = ss(0.3, 0.75, u);
    this.sm.color.setScalar(0.25 + 0.75 * on);
    this.gl2.intensity = 2.2 * on;
    this.r.shadowMap.needsUpdate = this.fr++ % 3 === 0;
    this.r.render(this.s, this.c);
  }
}
export { Taktika };
