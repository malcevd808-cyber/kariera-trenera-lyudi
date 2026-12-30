// Turns a trophy model chosen by the player into rotating frames. Loaded only when a model is imported.
import * as T from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

// photo studio for reflections: dark room with a few soft boxes
function studio() {
  const s = new T.Scene(),
    box = (w, h, x, y, z, c, k) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.background = new T.Color(0.06, 0.065, 0.075);
  box(1.7, 7, -5, 1.5, 3.6, '#FFE9CF', 12);
  box(1.1, 7, 5.2, 1.2, 3.2, '#CFE2FF', 10);
  box(5, 2.6, 0, 6, 1.5, '#FFFFFF', 7);
  box(1.2, 6, -4.6, 1, -4.4, '#DDE9FF', 8);
  box(1.2, 6, 4.6, 1, -4.4, '#FFF1DD', 8);
  box(9, 0.8, 0, -1.2, 6, '#8FA3BF', 1.5);
  return s;
}
const base = n => decodeURIComponent(String(n)).split(/[\\/]/).pop().toLowerCase(),
  ext = n => base(n).split('.').pop();
// files: [{name,blob}]. Finds the model among them, takes textures from the rest
async function parse(files) {
  const by = {},
    urls = [];
  for (const f of files) by[base(f.name)] = f;
  const of = (...e) => {
    for (const x of e) {
      const L = files.filter(f => ext(f.name) === x).sort((a, b) => b.blob.size - a.blob.size);
      if (L[0]) return L[0];
    }
  };
  const main = of('glb', 'gltf', 'fbx', 'obj', 'stl');
  if (!main) throw new Error('none');
  const kind = ext(main.name),
    buf = await main.blob.arrayBuffer();
  const M = new T.LoadingManager();
  let busy = 0,
    wake = null;
  M.onStart = () => {
    busy = 1;
  };
  M.onLoad = () => {
    busy = 0;
    wake && wake();
  };
  M.setURLModifier(u => {
    if (/^(blob|data):/.test(u)) return u;
    const f = by[base(u)];
    if (!f) return u;
    const l = URL.createObjectURL(f.blob);
    urls.push(l);
    return l;
  });
  const idle = () =>
    busy
      ? new Promise(r => {
          wake = r;
          setTimeout(r, 15000);
        })
      : null;
  try {
    let o;
    if (kind === 'glb' || kind === 'gltf') {
      const l = new GLTFLoader(M),
        d = new DRACOLoader();
      d.setDecoderPath('./');
      d.setDecoderConfig({ type: 'js' });
      l.setDRACOLoader(d);
      l.setMeshoptDecoder(MeshoptDecoder);
      try {
        const g = await l.parseAsync(buf, '');
        o = g.scene || g.scenes[0];
      } finally {
        setTimeout(() => d.dispose(), 4000);
      }
    } else if (kind === 'fbx') o = new FBXLoader(M).parse(buf, '');
    else if (kind === 'obj') {
      const l = new OBJLoader(M),
        q = of('mtl');
      if (q) {
        const m = new MTLLoader(M).parse(await q.blob.text(), '');
        m.preload();
        l.setMaterials(m);
      }
      o = l.parse(new TextDecoder().decode(buf));
    } else {
      const g = new STLLoader().parse(buf);
      o = new T.Mesh(
        g,
        new T.MeshStandardMaterial({
          color: '#D9DCE0',
          metalness: 1,
          roughness: 0.25,
          vertexColors: !!g.hasColors,
        })
      );
    }
    await idle();
    return o;
  } finally {
    setTimeout(() => urls.forEach(u => URL.revokeObjectURL(u)), 3000);
  }
}
class Stage {
  constructor(cv) {
    this.r = new T.WebGLRenderer({
      canvas: cv,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.r.toneMapping = T.ACESFilmicToneMapping;
    this.r.setClearColor(0, 0);
    this.s = new T.Scene();
    const p = new T.PMREMGenerator(this.r);
    this.env = p.fromScene(studio(), 0.02);
    p.dispose();
    this.s.environment = this.env.texture;
    const k = new T.DirectionalLight('#FFF3E2', 1.4),
      f = new T.DirectionalLight('#CFE0FF', 0.7);
    k.position.set(-3, 4, 4);
    f.position.set(4, 2, -3);
    this.s.add(k, f);
    this.spin = new T.Group();
    this.tilt = new T.Group();
    this.spin.add(this.tilt);
    this.s.add(this.spin);
    this.c = new T.PerspectiveCamera(19, 1, 0.1, 100);
    this.o = { rx: 0, rz: 0, ry: 0, exp: 0, mt: 0 };
  }
  async load(files) {
    const m = await parse(files);
    if (!m) throw new Error('empty');
    this.m = m;
    this.mat = new Map();
    const drop = [];
    let n = 0;
    m.traverse(o => {
      if (!o.isMesh) {
        if (o.isLight || o.isCamera || o.isPoints || o.isLine) drop.push(o);
        return;
      }
      if (!o.geometry.attributes.position || !o.geometry.attributes.position.count) {
        drop.push(o);
        return;
      }
      n++;
      if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      o.frustumCulled = false;
      const L = [].concat(o.material).map(a => {
        let b = a;
        if (!a.isMeshStandardMaterial)
          b = new T.MeshStandardMaterial({
            color: a.color || '#ffffff',
            map: a.map || null,
            normalMap: a.normalMap || null,
            transparent: !!a.transparent,
            opacity: a.opacity ?? 1,
            side: a.side,
            alphaTest: a.alphaTest || 0,
            vertexColors: !!a.vertexColors,
            roughness: 0.45,
            metalness: a.map ? 0.15 : 0.3,
          });
        if (!this.mat.has(b))
          this.mat.set(b, {
            c: b.color.clone(),
            v: b.vertexColors,
            map: b.map,
            m: b.metalness,
            r: b.roughness,
            mm: b.metalnessMap,
            rm: b.roughnessMap,
            e: b.emissive.clone(),
            em: b.emissiveMap,
          });
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) if (b[k]) b[k].anisotropy = 8;
        return b;
      });
      o.material = Array.isArray(o.material) ? L : L[0];
    });
    drop.forEach(o => o.removeFromParent());
    if (!n) throw new Error('empty');
    this.tilt.add(m);
    // a model with the vertical axis along Z comes lying on its back
    this.s.updateMatrixWorld(true);
    const z = new T.Box3().setFromObject(m).getSize(new T.Vector3());
    if (z.y < z.z * 0.8 && z.z > z.x * 0.9) this.o.rx = 3;
    this.fit();
  }
  // brings the model to one height and finds the part of the picture it fills while turning
  fit() {
    const t = this.tilt,
      m = this.m;
    t.scale.setScalar(1);
    t.position.set(0, 0, 0);
    t.rotation.set((this.o.rx * Math.PI) / 2, 0, (this.o.rz * Math.PI) / 2, 'ZXY');
    this.spin.rotation.set(0, 0, 0);
    this.s.updateMatrixWorld(true);
    const b = new T.Box3().setFromObject(m, true),
      c = b.getCenter(new T.Vector3()),
      h = Math.max(1e-6, b.max.y - b.min.y),
      v = new T.Vector3(),
      B = 24,
      R = new Float64Array(B);
    m.traverse(o => {
      if (!o.isMesh) return;
      const p = o.geometry.attributes.position,
        st = Math.max(1, Math.floor(p.count / 150000));
      for (let i = 0; i < p.count; i += st) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
        const j = Math.min(B - 1, Math.max(0, Math.floor(((v.y - b.min.y) / h) * B))),
          r = Math.hypot(v.x - c.x, v.z - c.z);
        if (r > R[j]) R[j] = r;
      }
    });
    const k = 2 / h;
    t.scale.setScalar(k);
    t.position.set(-c.x * k, -(b.min.y + h / 2) * k, -c.z * k);
    const cam = this.c;
    cam.clearViewOffset();
    cam.aspect = 1;
    cam.position.set(0, 0.55, 9);
    const far = Math.max(...R) * k;
    if (far > 1.6) cam.position.multiplyScalar(far / 1.6);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld(true);
    let x = 0,
      y0 = 9,
      y1 = -9;
    for (let j = 0; j < B; j++)
      if (R[j])
        for (const yy of [j / B, (j + 1) / B])
          for (let a = 0; a < 24; a++) {
            v.set(
              Math.cos((a * Math.PI) / 12) * R[j] * k,
              yy * 2 - 1,
              Math.sin((a * Math.PI) / 12) * R[j] * k
            ).project(cam);
            x = Math.max(x, Math.abs(v.x));
            y0 = Math.min(y0, v.y);
            y1 = Math.max(y1, v.y);
          }
    const H = y1 - y0;
    this.box = [-x - H * 0.012, x + H * 0.012, y0 - H * 0.036, y1 + H * 0.012];
  }
  asp() {
    const b = this.box;
    return (b[1] - b[0]) / (b[3] - b[2]);
  }
  // 0 as in the file, 1 shiny, 2 silver, 3 gold
  look() {
    const s = this.o.mt;
    for (const [a, q] of this.mat) {
      a.color.copy(q.c);
      a.map = q.map;
      a.vertexColors = q.v;
      a.metalness = q.m;
      a.roughness = q.r;
      a.metalnessMap = q.mm;
      a.roughnessMap = q.rm;
      a.emissive.copy(q.e);
      a.emissiveMap = q.em;
      if (s) {
        a.metalness = 1;
        a.metalnessMap = null;
        a.roughnessMap = null;
        a.roughness = s === 1 ? 0.24 : 0.2;
      }
      if (s > 1) {
        a.map = null;
        a.vertexColors = false;
        a.color.set(s === 2 ? '#E4E7EB' : '#E8B64C');
        a.emissive.set(0);
        a.emissiveMap = null;
      }
      a.needsUpdate = true;
    }
    this.r.toneMappingExposure = 1.08 * Math.pow(2, this.o.exp / 4);
  }
  size(w, h) {
    this.r.setPixelRatio(1);
    this.r.setSize(w, h, false);
    const b = this.box,
      F = 1000;
    this.c.setViewOffset(
      F,
      F,
      ((b[0] + 1) / 2) * F,
      ((1 - b[3]) / 2) * F,
      ((b[1] - b[0]) / 2) * F,
      ((b[3] - b[2]) / 2) * F
    );
  }
  draw(a) {
    this.spin.rotation.y = this.o.ry + a;
    this.r.render(this.s, this.c);
  }
  // a trophy that looks the same after a part of a turn needs fewer frames, so they can be denser
  sym() {
    const as = this.asp(),
      h = 200,
      w = Math.max(20, Math.round(h * as)),
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    this.size(w * 2, h * 2);
    const get = a => {
        this.draw(a);
        x.clearRect(0, 0, w, h);
        x.drawImage(this.r.domElement, 0, 0, w, h);
        return x.getImageData(0, 0, w, h).data;
      },
      A = [0, 0.37, 0.9].map(a => [a, get(a)]);
    for (const n of [12, 8, 6, 5, 4, 3, 2]) {
      let bad = 0;
      for (const [a, d] of A) {
        const e = get(a + (Math.PI * 2) / n);
        let s = 0,
          k = 0,
          mx = 0;
        for (let i = 0; i < d.length; i += 4) {
          if (!d[i + 3] && !e[i + 3]) continue;
          const q =
            Math.abs(d[i] * d[i + 3] - e[i] * e[i + 3]) / 255 +
            Math.abs(d[i + 1] * d[i + 3] - e[i + 1] * e[i + 3]) / 255 +
            Math.abs(d[i + 2] * d[i + 3] - e[i + 2] * e[i + 3]) / 255;
          s += q;
          k++;
          if (q > 150) mx++;
        }
        if (s / k / 3 > 2.6 || mx / k > 0.006) {
          bad = 1;
          break;
        }
      }
      if (!bad) return n;
    }
    return 1;
  }
  async sheet(on) {
    this.look();
    const as = this.asp(),
      n = this.sym();
    let H = 560,
      W = Math.round(H * as);
    if (W > 460) {
      W = 460;
      H = Math.round(W / as);
    }
    W = Math.max(2, (W >> 1) << 1);
    H = Math.max(2, (H >> 1) << 1);
    const F = {
      1: [90, 84, 80, 72, 66, 60, 54, 48],
      2: [48, 44, 40],
      3: [32, 28],
      4: [24],
      5: [20],
      6: [18],
      8: [14],
      12: [14],
    }[n];
    const f = F.find(z => W * H * z <= 16e6) || F[F.length - 1],
      c = Math.min(f, Math.max(1, Math.floor(4000 / W)), 12),
      cv = document.createElement('canvas');
    cv.width = c * W;
    cv.height = Math.ceil(f / c) * H;
    const x = cv.getContext('2d');
    x.imageSmoothingQuality = 'high';
    this.size(W * 2, H * 2);
    for (let i = 0; i < f; i++) {
      this.draw(((i / f) * Math.PI * 2) / n);
      x.drawImage(this.r.domElement, (i % c) * W, Math.floor(i / c) * H, W, H);
      if (i % 4 === 3) {
        on && on(i + 1, f);
        await new Promise(r => setTimeout(r));
      }
    }
    return { cv, m: { n, full: 1, f, c, w: W, h: H, W, H } };
  }
  free() {
    if (this.m)
      this.m.traverse(o => {
        if (o.isMesh) {
          o.geometry.dispose();
          [].concat(o.material).forEach(a => {
            for (const k in a) if (a[k] && a[k].isTexture) a[k].dispose();
            a.dispose();
          });
        }
      });
    this.env.dispose();
    this.r.dispose();
    this.r.forceContextLoss();
  }
}
import { Press, SEAT } from './press.entry.js';
import { Pitch } from './pitch.entry.js';
import { Gala, HALL, goldEnv, trophy } from './gala.entry.js';
import { Sign } from './sign.entry.js';
import { Tunnel } from './tunnel.entry.js';
import { Office, ROOM } from './office.entry.js';
import { Taktika } from './taktika3.entry.js';
import { Baza, BZEQ, BZR } from './baza3.entry.js';
import { Pole3, Tape } from './pole3.entry.js';
import { Stadion, STSITE } from './stad.entry.js';
import { GNAMES as STGR } from './stad.grounds.js';
import { REF, AR, FOUR, COACH as COACHES, MED, SUB } from './pole3.live.js';
import { Kit as ObKit, Studio as ObStudio, SKIN as ObSkin, HAIR as ObHair } from './oblik.entry.js';
window.TRX = { Stadion, STSITE, STGR, Taktika, Baza, BZEQ, BZR, Office, ROOM, Stage, Press, SEAT, Pitch, Gala, Sign, Tunnel, HALL, goldEnv, trophy, Pole3, Tape, REF, AR, FOUR, COACHES, MED, SUB, ObKit, ObStudio, ObSkin, ObHair };
