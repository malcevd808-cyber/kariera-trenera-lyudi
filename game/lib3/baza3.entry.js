// The training base seen by the eyes of the coach: a corridor, six rooms and the pitch behind the glass.
// Everything is built from simple bodies. What the club has not bought yet stands as a blue hologram.
import * as T from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Press } from './press.entry.js';
const PI = Math.PI,
  V3 = T.Vector3,
  W = 2.4, // half of the corridor
  D = 8.4, // depth of a room
  H = 3.1,
  END = -33.5;
// s: -1 on the left, 1 on the right
const ROOMS = {
  med: { s: -1, a: -2, b: -11 },
  rec: { s: 1, a: -2, b: -11 },
  gym: { s: -1, a: -12, b: -22 },
  eat: { s: 1, a: -12, b: -22 },
  ac: { s: -1, a: -23, b: -32.5 },
  cab: { s: 1, a: -23, b: -32.5 },
};
const G = (g, x, y, z, ry = 0, rx = 0, rz = 0) => {
    if (rx) g.rotateX(rx);
    if (rz) g.rotateZ(rz);
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return g;
  },
  B = (w, h, d, x, y, z, ry) => G(new T.BoxGeometry(w, h, d), x, y, z, ry),
  C = (r, q, h, x, y, z, n = 24, rx = 0, rz = 0) => G(new T.CylinderGeometry(r, q, h, n), x, y, z, 0, rx, rz),
  O = (r, t, x, y, z, rx = 0, ry = 0) => G(new T.TorusGeometry(r, t, 12, 36), x, y, z, ry, rx);
// things to buy: [room, x, z, half of the width and depth for the walls, parts [geometry, material]]. x goes from the corridor inside the room
const EQ = {
  cryo: [
    'med',
    6.8,
    -4,
    1.25,
    0.85,
    () => [
      [C(0.72, 0.72, 2.2, 0, 1.1, 0, 28), 'white'],
      [B(0.9, 1.7, 0.1, 0.0, 1.05, 0.7), 'glass'],
      [C(0.76, 0.76, 0.12, 0, 0.06, 0), 'dark'],
      [C(0.76, 0.76, 0.12, 0, 2.2, 0), 'dark'],
      [B(0.06, 1.6, 0.12, 0.5, 1.05, 0.68), 'glow'],
      [B(0.06, 1.6, 0.12, -0.5, 1.05, 0.68), 'glow'],
    ],
  ],
  mrt: [
    'med',
    6.3,
    -8.7,
    1.55,
    0.9,
    () => [
      [O(0.78, 0.42, 0, 1.15, 0, 0, PI / 2), 'white'],
      [B(0.9, 0.5, 1.7, 0, 0.25, 0), 'white'],
      [B(2.7, 0.16, 0.56, 0.55, 0.95, 0), 'soft'],
      [B(0.5, 0.9, 0.5, 1.5, 0.45, 0), 'grey'],
      [B(0.05, 0.24, 0.4, -0.45, 1.98, 0), 'glow'],
    ],
  ],
  pool: [
    'rec',
    5.6,
    -8,
    2.1,
    1.7,
    () => [
      [B(4.2, 0.5, 0.25, 0, 0.25, -1.6), 'tile'],
      [B(4.2, 0.5, 0.25, 0, 0.25, 1.6), 'tile'],
      [B(0.25, 0.5, 3.4, -2.0, 0.25, 0), 'tile'],
      [B(0.25, 0.5, 3.4, 2.0, 0.25, 0), 'tile'],
      [B(3.9, 0.06, 3.1, 0, 0.38, 0), 'water'],
      [C(0.03, 0.03, 1.1, -1.5, 0.95, 1.6, 10), 'steel'],
      [C(0.03, 0.03, 1.1, -1, 0.95, 1.6, 10), 'steel'],
    ],
  ],
  beds: [
    'rec',
    6.6,
    -3.5,
    1.5,
    1,
    () =>
      [-1, 0, 1].flatMap(i => [
        [B(0.8, 0.32, 1.9, i * 1.05, 0.3, 0), 'dark'],
        [B(0.76, 0.16, 1.84, i * 1.05, 0.52, 0), 'soft'],
        [B(0.6, 0.12, 0.34, i * 1.05, 0.64, -0.7), 'white'],
        [B(0.76, 0.05, 1.1, i * 1.05, 0.62, 0.35), 'club'],
      ]),
  ],
  gym: [
    'gym',
    6.5,
    -14.6,
    1.6,
    1.1,
    () =>
      [-1.1, 0.0, 1.1].flatMap(x => [
        [B(0.08, 2.1, 0.08, x - 0.35, 1.05, -0.4), 'club'],
        [B(0.08, 2.1, 0.08, x + 0.35, 1.05, -0.4), 'club'],
        [B(0.78, 0.08, 0.08, x, 2.1, -0.4), 'club'],
        [B(0.5, 1, 0.24, x, 0.6, -0.42), 'dark'],
        [B(0.42, 0.1, 1, x, 0.5, 0.3), 'soft'],
        [B(0.42, 0.7, 0.1, x, 0.9, -0.16), 'soft'],
      ]),
  ],
  gps: [
    'gym',
    7.4,
    -19.6,
    0.5,
    1.2,
    () => [
      [B(0.1, 1.9, 2.2, 0.3, 0.95, 0), 'dark'],
      ...[0, 1, 2, 3, 4, 5].flatMap(i => [
        [B(0.1, 0.42, 0.3, 0.16, 1.35 - ((i / 3) | 0) * 0.6, -0.7 + (i % 3) * 0.7), 'club'],
        [B(0.04, 0.1, 0.08, 0.1, 1.42 - ((i / 3) | 0) * 0.6, -0.7 + (i % 3) * 0.7), 'glow'],
      ]),
    ],
  ],
  chef: [
    'eat',
    6.6,
    -14,
    1,
    1.9,
    () => [
      [B(0.8, 0.95, 3.6, 0, 0.47, 0), 'wood'],
      [B(0.95, 0.06, 3.7, -0.02, 0.98, 0), 'stone'],
      [B(0.5, 0.4, 3.4, 0.1, 1.5, 0), 'glass'],
      ...[-1.3, -0.65, 0, 0.65, 1.3].map((z, i) => [
        C(0.22, 0.17, 0.09, -0.05, 1.05, z, 18),
        i % 2 ? 'club' : 'white',
      ]),
      [B(0.5, 0.7, 1.6, 0.7, 2.2, 0), 'steel'],
    ],
  ],
  play: [
    'eat',
    6,
    -19.8,
    1.6,
    1.4,
    () => [
      [B(1.5, 0.3, 0.8, 0, 0.85, 0.4), 'wood'],
      [B(1.36, 0.04, 0.68, 0, 1.0, 0.4), 'green'],
      ...[-0.5, -0.17, 0.17, 0.5].map(x => [
        G(new T.CylinderGeometry(0.018, 0.018, 1.3, 8), x, 1.08, 0.4, 0, PI / 2),
        'steel',
      ]),
      ...[-0.6, 0.6].flatMap(x => [0.1, 0.7].map(z => [B(0.09, 0.8, 0.09, x, 0.4, z), 'dark'])),
      [B(2.2, 1.25, 0.08, 0, 1.6, -1.25), 'screen'],
      [B(2.3, 0.4, 0.4, 0, 0.2, -1.1), 'dark'],
    ],
  ],
  data: [
    'ac',
    6.8,
    -25.2,
    0.8,
    1.6,
    () => [
      [B(0.8, 0.06, 3, 0, 0.76, 0), 'wood'],
      [B(0.6, 0.72, 0.06, 0, 0.37, -1.4), 'dark'],
      [B(0.6, 0.72, 0.06, 0, 0.37, 1.4), 'dark'],
      ...[-0.95, 0, 0.95].flatMap(z => [
        [B(0.05, 0.5, 0.82, 0.2, 1.15, z), 'screen'],
        [B(0.1, 0.16, 0.1, 0.22, 0.85, z), 'dark'],
      ]),
    ],
  ],
  house: [
    'ac',
    5.8,
    -30.3,
    1.1,
    0.9,
    () => [
      [B(2, 0.7, 1.5, 0, 0.35, 0), 'wood'],
      [B(1.8, 0.03, 1.3, 0, 0.72, 0), 'green'],
      [B(1.1, 0.42, 0.42, 0, 0.94, -0.25), 'white'],
      [B(1.16, 0.05, 0.48, 0, 1.17, -0.25), 'club'],
      [B(0.36, 0.3, 0.6, 0.55, 0.88, 0.2), 'white'],
      ...[-0.4, -0.2, 0, 0.2, 0.4].map(x => [B(0.09, 0.12, 0.02, x, 0.98, -0.03), 'glow']),
    ],
  ],
  kick: [
    'pole',
    3.6,
    -41,
    0.7,
    0.7,
    () => [
      [B(0.9, 0.5, 0.9, 0, 0.45, 0), 'club'],
      [C(0.2, 0.2, 0.7, 0, 0.95, 0.1, 20, 0.9), 'dark'],
      [C(0.24, 0.24, 0.12, -0.5, 0.24, 0.3, 18, 0, PI / 2), 'dark'],
      [C(0.24, 0.24, 0.12, 0.5, 0.24, 0.3, 18, 0, PI / 2), 'dark'],
      [G(new T.SphereGeometry(0.12, 18, 12), 0.1, 0.12, 0.95), 'white'],
    ],
  ],
  heat: [
    'pole',
    -4.6,
    -39,
    0.8,
    0.5,
    () => [
      [B(1.4, 1.1, 0.7, 0, 0.55, 0), 'steel'],
      [B(1.2, 0.08, 0.72, 0, 0.85, 0.01), 'warm'],
      [B(1.2, 0.08, 0.72, 0, 0.6, 0.01), 'warm'],
      [B(1.2, 0.08, 0.72, 0, 0.35, 0.01), 'warm'],
    ],
  ],
};
// ordinary furniture: x from the corridor inside, z of the world
const FUR = {
  med: (v, my) => [
    ...(my ? [] : [-4.4, -8.8]).flatMap(z => [
      [B(0.8, 0.1, 2, 2.6, 0.72, z), 'soft'],
      [B(0.7, 0.66, 1.8, 2.6, 0.34, z), 'white'],
      [B(0.6, 0.1, 0.36, 2.6, 0.82, z - 0.75), 'white'],
    ]),
    [B(0.45, 2, 2.4, 8, 1, -6.4), 'white'],
    [B(0.03, 0.5, 0.14, 7.76, 1.35, -6.4), 'red'],
    [B(0.03, 0.14, 0.5, 7.76, 1.35, -6.4), 'red'],
  ],
  rec: () => [
    ...[-4, -6].flatMap(z => [
      [C(0.55, 0.48, 0.8, 1.9, 0.4, z - 5, 26), 'steel'],
      [C(0.5, 0.5, 0.04, 1.9, 0.76, z - 5, 26), 'water'],
    ]),
    [B(0.8, 0.12, 2, 2.4, 0.7, -3.8), 'club'],
    [B(0.6, 0.64, 1.7, 2.4, 0.32, -3.8), 'dark'],
  ],
  gym: () => [
    ...[-13.6, -15.2, -16.8].flatMap(z => [
      [B(1.7, 0.16, 0.75, 2.7, 0.12, z), 'dark'],
      [B(1.4, 0.03, 0.5, 2.75, 0.21, z), 'grey'],
      [B(0.06, 1.2, 0.7, 1.95, 0.8, z), 'steel'],
      [B(0.1, 0.35, 0.6, 1.92, 1.42, z), 'dark'],
    ]),
    [B(2.6, 0.1, 0.5, 4.6, 0.5, -21.4), 'dark'],
    ...[0, 1, 2, 3, 4, 5, 6].map(i => [
      C(0.1, 0.1, 0.34, 3.5 + i * 0.36, 0.64, -21.4, 14, PI / 2),
      i % 2 ? 'grey' : 'club',
    ]),
    [B(1.8, 0.04, 1.8, 4.6, 0.02, -18.6), 'club'],
  ],
  eat: () =>
    [
      [-14, 2.8],
      [-17.6, 2.8],
      [-17.2, 6],
    ].flatMap(([z, x]) => [
      [C(0.72, 0.72, 0.05, x, 0.75, z, 30), 'wood'],
      [C(0.06, 0.06, 0.74, x, 0.37, z, 12), 'dark'],
      [C(0.36, 0.36, 0.04, x, 0.03, z, 20), 'dark'],
      ...[0, 1, 2, 3].flatMap(i => [
        [
          C(
            0.21,
            0.21,
            0.06,
            x + Math.cos(i * 1.57 + 0.78) * 1.02,
            0.46,
            z + Math.sin(i * 1.57 + 0.78) * 1.02,
            18
          ),
          'club',
        ],
        [
          C(
            0.03,
            0.12,
            0.44,
            x + Math.cos(i * 1.57 + 0.78) * 1.02,
            0.22,
            z + Math.sin(i * 1.57 + 0.78) * 1.02,
            10
          ),
          'dark',
        ],
      ]),
    ]),
  ac: v => [
    [B(1.7, 0.06, 0.8, 2.8, 0.76, -27.8), 'wood'],
    [B(0.06, 0.74, 0.7, 2.1, 0.37, -27.8), 'dark'],
    [B(0.06, 0.74, 0.7, 3.5, 0.37, -27.8), 'dark'],
    [B(0.6, 0.4, 0.05, 2.8, 1.02, -27.7), 'screen'],
    ...(v
      ? []
      : [
          [B(2.4, 0.42, 0.7, 3.2, 0.22, -31.9), 'club'],
          [B(2.4, 0.5, 0.2, 3.2, 0.6, -32.2), 'club'],
        ]),
  ],
  cab: v => [
    [B(0.9, 0.07, 2.2, 5.6, 0.77, -27.6), 'wood'],
    [B(0.8, 0.74, 0.08, 5.6, 0.38, -28.6), 'wood'],
    [B(0.8, 0.74, 0.08, 5.6, 0.38, -26.6), 'wood'],
    [B(0.05, 0.42, 0.7, 5.75, 1.05, -27.6), 'screen'],
    ...(v
      ? []
      : [
          [B(0.6, 0.1, 0.6, 6.7, 0.5, -27.6), 'dark'],
          [B(0.12, 0.8, 0.6, 7, 0.95, -27.6), 'dark'],
        ]),
    [B(0.5, 1.9, 3, 8.1, 0.95, -30.6), 'wood'],
    ...[-31.5, -30.6, -29.7].map(z => [C(0.12, 0.08, 0.34, 7.9, 2.08, z, 18), 'gold']),
    [B(2.2, 1.4, 0.06, 4.4, 1.7, -32.42), 'screen'],
  ],
};
// things of the NVIDIA set (CC BY 4.0, simplified by baza3.nv.py): [thing, x, z of the world, turn, size, half width and depth of the obstacle]
const NV = [
  ['chair', -3.6, -2.8, -0.7, 1, 0.35, 0.35],
  ['aid', 10.2, -6.4, -PI / 2, 1, 0.35, 0.6],
  ['sofa', 3.6, -20.9, -PI / 2, 1, 1.1, 0.5],
  ['sofa', -5.6, -31.7, -PI / 2, 1, 1.1, 0.5],
  ['sofa', 4.4, -24, PI / 2, 1, 1.1, 0.5],
  ['boss', 9.1, -27.6, PI / 2, 1.1, 0.35, 0.35],
  ['plant', -1.98, 0.9, 0, 0.85, 0.3, 0.3],
  ['plant', 1.98, -11.5, 1, 0.8, 0.3, 0.3],
  ['plant', -1.98, -22.5, 2, 0.85, 0.3, 0.3],
  ['plant', 9.9, -31.9, 4, 0.9, 0.3, 0.3],
];
// models made by the owner of the game: file, size, turn. While a file is missing the simple body stands there
const GL = { mrt: ['mrt.glb', 2.9, PI / 2], cryo: ['cryo.glb', 2.4, PI / 2], bed: ['stol.glb', 0, 0] };
class Baza extends Press {
  constructor(cv, base, mdir) {
    super(cv, base);
    this.mdir = mdir;
    this.r.toneMappingExposure = 1.05;
    this.U = {};
    this.c.near = 0.06;
    this.c.far = 120;
    this.c.fov = 66;
    this.p = { x: 0, z: 0.6, yaw: 0, pit: 0, v: 0, b: 0 };
    this.mv = { x: 0, y: 0 };
    this.ob = [];
    this.eq = {};
    this.spots = [];
    this.t = 0;
  }
  // o: clips, col (club), own { id: 1 }, art (canvas of the wall), pano (address of the picture outside)
  async init(o) {
    const F = k => this.base + k,
      [wood, floor, env, cb, kn, nv] = await Promise.all([
        this.tex(F('wood.webp'), 1, { an: 4 }),
        this.tex(F('floor.webp'), 1, { an: 4 }),
        this.tex(F('env.webp'), 0, { an: 1, mip: false }),
        fetch(o.clips).then(r => r.arrayBuffer()),
        this.tex(this.mdir + 'p/body_kn.webp', 0, { up: 1 }),
        fetch(F('nv.bin'))
          .then(r => (r.ok ? r.arrayBuffer() : null))
          .catch(() => null),
      ]);
    this.kn = kn;
    this.setClips(cb);
    for (const t of [wood, floor]) t && (t.wrapS = t.wrapT = T.MirroredRepeatWrapping);
    this.envLight(env);
    this.s.environmentIntensity = 1.15;
    this.sprites();
    this.s.background = new T.Color('#AEBFD0');
    const M = (c, r, m = 0, x = {}) =>
        new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...x }),
      E = (c, i = 1.4) => M('#0B0E14', 0.5, 0, { emissive: c, emissiveIntensity: i });
    this.M = {
      white: M('#E9EDF1', 0.45),
      grey: M('#6B7380', 0.6),
      dark: M('#1D222B', 0.55),
      soft: M('#39506E', 0.8),
      steel: M('#B9C0C8', 0.32, 0.8),
      glass: M('#9FD0EA', 0.08, 0.1, { transparent: true, opacity: 0.35 }),
      glow: E('#5FD4FF', 2.2),
      warm: E('#FF8A3C', 1.8),
      tile: M('#CFE3EA', 0.35),
      water: M('#2C9CC9', 0.06, 0.15, {
        transparent: true,
        opacity: 0.86,
        emissive: '#0C4E6B',
        emissiveIntensity: 0.5,
      }),
      club: M(o.col, 0.55),
      wood: M('#FFFFFF', 0.55, 0, { map: wood }),
      stone: M('#2A2E36', 0.25),
      green: M('#3F8B49', 0.9),
      leaf: M('#2E6A35', 0.75, 0, { side: T.DoubleSide }),
      bark: M('#6B5038', 0.9),
      red: M('#D8323A', 0.5),
      gold: M('#D9A93B', 0.28, 0.9),
      screen: M('#05070B', 0.4, 0, {
        emissive: '#FFFFFF',
        emissiveIntensity: 1,
        emissiveMap: this.board(o.col),
      }),
      wall: M('#E4E3DE', 0.88),
      cloth: M(o.col, 0.8),
      ceil: M('#D6D8DA', 0.95, 0, { emissive: '#C8CDD2', emissiveIntensity: 0.42 }),
      frame: M('#F4F5F6', 0.4),
      lamp: E('#FFFFFF', 2.3),
    };
    this.holo = new T.MeshBasicMaterial({
      color: '#56B9FF',
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: T.DoubleSide,
    });
    this.line = new T.LineBasicMaterial({ color: '#8FD6FF', transparent: true, opacity: 0.55 });
    this.house(floor, o);
    this.mine = {};
    await Promise.all(
      Object.entries(GL).map(async ([k, [f, z, ry]]) => {
        const g = await new GLTFLoader().loadAsync(F(f)).catch(() => null);
        if (!g) return;
        g.scene.updateMatrixWorld(true);
        const L = [];
        g.scene.traverse(o => o.isMesh && L.push(o));
        const q = L[0].geometry.clone().applyMatrix4(L[0].matrixWorld);
        q.computeBoundingBox();
        const b = q.boundingBox;
        q.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2);
        // the table: two metres long, along the room
        const w = b.max.x - b.min.x,
          d = b.max.z - b.min.z,
          z1 = z || 2 / Math.max(w, d);
        q.scale(z1, z1, z1);
        q.rotateY(z ? ry : w > d ? PI / 2 : 0);
        L[0].material.envMapIntensity = 1;
        this.mine[k] = { g: q, m: L[0].material };
      })
    );
    this.nvOn = !!nv;
    if (nv) this.things(nv);
    for (const k in ROOMS) this.group(FUR[k](!!nv, !!this.mine.bed), ROOMS[k].s, [ROOMS[k].s * W, 0, 0]);
    if (this.mine.bed)
      for (const z of [-4.4, -8.8]) {
        const e = new T.Mesh(this.mine.bed.g, this.mine.bed.m);
        e.position.set(-(W + 2.6), 0, z);
        this.s.add(e);
      }
    for (const k in EQ) this.put(k, !!o.own[k]);
    const L = (c, i, p) => {
      const l = new T.DirectionalLight(c, i);
      l.position.set(...p);
      this.s.add(l);
    };
    L('#FFF6E8', 1.35, [3, 8, 4]);
    L('#DDE8FF', 0.55, [-5, 4, -6]);
    this.s.add(new T.HemisphereLight('#FFFFFF', '#8B8478', 0.55));
  }
  things(buf) {
    const n = new DataView(buf).getUint32(0, true),
      H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
    let np = 0;
    for (const k in H) for (const m in H[k].m) np = Math.max(np, H[k].m[m][0] + H[k].m[m][1]);
    const P = new Int16Array(buf, 4 + n, np * 3),
      I = new Uint16Array(buf, 4 + n + ((np * 6 + 3) & ~3)),
      by = {},
      made = {};
    for (const [k, x, z, ry, s] of NV)
      for (const m in H[k].m) {
        const [a, b, c, d] = H[k].m[m];
        let g = made[k + m];
        if (!g) {
          g = new T.BufferGeometry();
          g.setAttribute(
            'position',
            new T.BufferAttribute(
              Float32Array.from(P.subarray(a * 3, (a + b) * 3), v => v / 8000),
              3
            )
          );
          g.setIndex(new T.BufferAttribute(I.slice(c, c + d), 1));
          g = made[k + m] = toCreasedNormals(g, k === 'sofa' || m === 'leaf' ? 1.3 : 0.75);
          g.setAttribute('uv', new T.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        }
        const q = g.clone();
        q.scale(s, s, s);
        q.rotateY(ry);
        q.translate(x, 0, z);
        (by[m] = by[m] || []).push(q);
      }
    for (const m in by) this.s.add(new T.Mesh(mergeGeometries(by[m]), this.M[m] || this.M.grey));
    const sh = NV.map(([, x, z, , , w, d]) => {
      const g = new T.PlaneGeometry(w * 3, d * 3);
      g.rotateX(-PI / 2);
      g.translate(x, 0.011, z);
      return g;
    });
    this.s.add(
      new T.Mesh(
        mergeGeometries(sh),
        new T.MeshBasicMaterial({ map: this.dark(), transparent: true, depthWrite: false, opacity: 0.55 })
      )
    );
  }
  // what the screens show: a scheme and a graph
  board(col) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const x = c.getContext('2d');
    x.fillStyle = '#0C1A2E';
    x.fillRect(0, 0, 256, 160);
    x.strokeStyle = 'rgba(255,255,255,.6)';
    x.lineWidth = 2;
    x.strokeRect(12, 26, 130, 96);
    x.strokeRect(12, 50, 22, 48);
    x.strokeRect(120, 50, 22, 48);
    x.beginPath();
    x.moveTo(77, 26);
    x.lineTo(77, 122);
    x.stroke();
    x.fillStyle = col;
    for (let i = 0; i < 10; i++)
      (x.beginPath(), x.arc(34 + (i % 4) * 26, 38 + ((i * 37) % 76), 4.5, 0, 7), x.fill());
    x.fillStyle = '#69B7FF';
    for (let i = 0; i < 7; i++) x.fillRect(156 + i * 13, 118 - 14 - ((i * 29) % 60), 8, 14 + ((i * 29) % 60));
    x.fillStyle = '#fff';
    x.fillRect(12, 10, 90, 6);
    x.fillRect(156, 10, 60, 6);
    x.fillStyle = 'rgba(255,255,255,.4)';
    for (let i = 0; i < 3; i++) x.fillRect(12, 132 + i * 8, 200 - i * 40, 3);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    return t;
  }
  group(L, sx = 1, at = [0, 0, 0], par = this.s) {
    // [geometry, material] into one body for a material
    const by = {};
    for (const [g, m] of L) (by[m] = by[m] || []).push(g.index ? g.toNonIndexed() : g);
    const out = [];
    for (const m in by) {
      const g = mergeGeometries(by[m]);
      if (sx < 0) {
        g.scale(-1, 1, 1);
        const p = g.attributes;
        for (const k of ['position', 'normal', 'uv']) {
          const a = p[k],
            n = a.itemSize;
          for (let i = 0; i < a.count; i += 3)
            for (let j = 0; j < n; j++) {
              const v = a.array[i * n + j];
              a.array[i * n + j] = a.array[(i + 1) * n + j];
              a.array[(i + 1) * n + j] = v;
            }
        }
      }
      g.translate(...at);
      const e = new T.Mesh(g, this.M[m]);
      par.add(e);
      out.push(e);
    }
    return out;
  }
  house(floor, o) {
    const w = [],
      wn = [],
      add = (g, m) => w.push([g, m]);
    // a strip of the colour of the club leads to the pitch
    for (const x of [-0.95, 0.95]) add(B(0.12, 0.012, 34.8, x, 0.006, -15.8), 'cloth');
    // the corridor and the rooms
    const fl = new T.PlaneGeometry(2 * (W + D) + 0.4, 36.5);
    fl.rotateX(-PI / 2);
    fl.translate(0, 0, -16.2);
    const u = fl.attributes.uv,
      p = fl.attributes.position;
    for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2);
    this.s.add(new T.Mesh(fl, new T.MeshStandardMaterial({ map: floor, roughness: 0.42 })));
    const ce = new T.PlaneGeometry(2 * (W + D) + 0.4, 36.5);
    ce.rotateX(PI / 2);
    ce.translate(0, H, -16.2);
    add(ce, 'ceil');
    for (let z = -1; z > END; z -= 3.6) add(B(1.5, 0.04, 0.35, 0, H - 0.02, z), 'lamp');
    add(B(2 * W, H, 0.12, 0, H / 2, 1.95), 'wall');
    for (const k in ROOMS) {
      const r = ROOMS[k],
        s = r.s,
        c = (r.a + r.b) / 2,
        n = r.a - r.b,
        x0 = s * W,
        x1 = s * (W + D),
        o2 = 1.25; // half of the opening
      // the wall of the corridor with an opening in the middle
      add(B(0.14, H, n / 2 - o2, x0, H / 2, r.a - (n / 2 - o2) / 2), 'wall');
      add(B(0.14, H, n / 2 - o2, x0, H / 2, r.b + (n / 2 - o2) / 2), 'wall');
      add(B(0.14, H - 2.4, o2 * 2, x0, 2.4 + (H - 2.4) / 2, c), 'wall');
      add(B(0.2, 2.42, 0.08, x0, 1.21, c - o2), 'cloth');
      add(B(0.2, 2.42, 0.08, x0, 1.21, c + o2), 'cloth');
      add(B(0.2, 0.08, o2 * 2, x0, 2.42, c), 'cloth');
      add(B(0.16, 0.5, n / 2 - o2, x0, 0.62, r.a - (n / 2 - o2) / 2), 'cloth');
      add(B(0.16, 0.5, n / 2 - o2, x0, 0.62, r.b + (n / 2 - o2) / 2), 'cloth');
      add(B(0.12, H, n, x1, H / 2, c), 'wall');
      add(B(0.14, 0.2, n, x1 - s * 0.01, 1.38, c), 'cloth');
      add(B(D, H, 0.12, s * (W + D / 2), H / 2, r.a + 0.06), 'wall');
      add(B(D, H, 0.12, s * (W + D / 2), H / 2, r.b - 0.06), 'wall');
      for (const q of [0.3, 0.72])
        for (const y of [0.27, 0.73]) add(B(1.6, 0.04, 0.5, s * (W + D * q), H - 0.02, r.a - n * y), 'lamp');
      // red lines on the white walls of the medical room, as in the picture of the owner
      if (k === 'med')
        for (const y of [0.55, 0.95, 1.38, 1.8, 2.2])
          for (const z of [r.a - 0.005, r.b + 0.005]) add(B(D, 0.035, 0.02, s * (W + D / 2), y, z), 'red');
      // windows: the picture of the pitch in a white frame
      for (const [i, q] of [0.28, 0.72].entries()) {
        const z = r.a - n * q,
          pl = new T.PlaneGeometry(2.7, 1.15),
          pu = pl.attributes.uv;
        for (let j = 0; j < pu.count; j++)
          pu.setXY(j, 0.1 + i * 0.42 + (r.a % 5) * 0.05 + pu.getX(j) * 0.36, 0.5 + pu.getY(j) * 0.46);
        pl.rotateY((-s * PI) / 2);
        pl.translate(x1 - s * 0.075, 2.28, z);
        wn.push(pl);
        add(B(0.1, 0.08, 2.86, x1 - s * 0.08, 2.88, z), 'frame');
        add(B(0.16, 0.08, 2.86, x1 - s * 0.1, 1.68, z), 'frame');
        for (const e of [-1.39, 0, 1.39]) add(B(0.1, 1.2, 0.07, x1 - s * 0.08, 2.28, z + e), 'frame');
      }
    }
    // between the rooms and at the entrance
    for (const s of [-1, 1]) {
      add(B(0.14, H, 4, s * W, H / 2, 0), 'wall');
      add(B(0.14, H, 1, s * W, H / 2, -11.5), 'wall');
      add(B(0.14, H, 1, s * W, H / 2, -22.5), 'wall');
      add(B(0.14, H, 1.1, s * W, H / 2, -33), 'wall');
    }
    // the glass to the pitch
    for (const x of [-W + 0.05, -1.1, 1.1, W - 0.05]) add(B(0.1, H, 0.12, x, H / 2, END), 'dark');
    add(B(2 * W, 0.12, 0.12, 0, 2.5, END), 'dark');
    add(B(1.2, 2.44, 0.03, -1.7, 1.25, END), 'glass');
    add(B(1.2, 2.44, 0.03, 1.7, 1.25, END), 'glass');
    this.group(w);
    this.s.add(new T.Mesh(mergeGeometries(wn), new T.MeshBasicMaterial({ map: this.pn, toneMapped: false })));
    // outside: grass, lines, a goal and the picture around
    const gr = new T.PlaneGeometry(70, 46, 1, 1);
    gr.rotateX(-PI / 2);
    gr.translate(0, -0.02, END - 23);
    const gc = document.createElement('canvas');
    gc.width = gc.height = 256;
    const x = gc.getContext('2d');
    x.fillStyle = '#4C7F3A';
    x.fillRect(0, 0, 256, 256);
    x.fillStyle = '#437334';
    x.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 5200; i++) {
      x.fillStyle = `rgba(${20 + Math.random() * 90},${70 + Math.random() * 90},30,.35)`;
      x.fillRect(Math.random() * 256, Math.random() * 256, 1, 3);
    }
    const gt = new T.CanvasTexture(gc);
    gt.wrapS = gt.wrapT = T.RepeatWrapping;
    gt.repeat.set(9, 7);
    gt.colorSpace = T.SRGBColorSpace;
    gt.anisotropy = 8;
    this.s.add(new T.Mesh(gr, new T.MeshStandardMaterial({ map: gt, roughness: 1 })));
    const q = [];
    q.push(
      [B(24, 0.01, 0.1, 0, 0, END - 12), 'white'],
      [B(0.1, 0.01, 12, -12, 0, END - 6), 'white'],
      [B(0.1, 0.01, 12, 12, 0, END - 6), 'white']
    );
    for (const s of [-1, 1]) q.push([C(0.06, 0.06, 2.44, s * 3.66, 1.22, END - 13, 14), 'white']);
    q.push([C(0.06, 0.06, 7.4, 0, 2.44, END - 13, 14, 0, PI / 2), 'white']);
    for (let i = 0; i < 9; i++)
      q.push([
        G(new T.ConeGeometry(0.2, 0.22, 16), -5 + i * 1.25, 0.1, END - 5 - Math.abs(4 - i) * 0.35),
        'warm',
      ]);
    this.group(q);
    // the upper part of the picture (hedge, trees, sky) stands around the pitch
    const cy = new T.CylinderGeometry(33, 33, 15, 64, 1, true, PI * 0.4, PI * 1.2),
      cu = cy.attributes.uv;
    for (let i = 0; i < cu.count; i++) cu.setXY(i, cu.getX(i) * 2.2 + 0.3, 0.592 + cu.getY(i) * 0.4);
    const bg = new T.Mesh(
      cy,
      new T.MeshBasicMaterial({ map: pano0(o, this), side: T.DoubleSide, toneMapped: false })
    );
    bg.position.set(0, 7.2, END - 4);
    this.s.add(bg);
    this.bg = bg;
    // the wall at the entrance with the name of the club
    const at = new T.CanvasTexture(o.art);
    at.colorSpace = T.SRGBColorSpace;
    const am = new T.Mesh(
      new T.PlaneGeometry(4.2, 1.9),
      new T.MeshStandardMaterial({ map: at, transparent: true, roughness: 0.8 })
    );
    am.position.set(0, 1.7, 1.86);
    am.rotation.y = PI;
    this.s.add(am);
  }
  sideOf(k) {
    return ROOMS[k] ? ROOMS[k].s : 0;
  }
  place(k) {
    const [r, x, z] = EQ[k],
      s = this.sideOf(r);
    return s ? [s * (W + x), z] : [x, z];
  }
  // a thing of the club or its hologram
  put(k, own) {
    const [r, , , hw, hd, f] = EQ[k],
      s = this.sideOf(r) || 1,
      [x, z] = this.place(k),
      old = this.eq[k];
    if (old) {
      this.s.remove(old.g);
      if (!this.mine[k]) old.g.traverse(o => o.geometry && o.geometry.dispose());
      this.ob = this.ob.filter(o => o.k !== k);
    }
    const g = new T.Group(),
      my = this.mine[k];
    if (own) {
      if (my) g.add(new T.Mesh(my.g, my.m));
      else this.group(f(), s, [0, 0, 0], g);
      const sh = new T.Mesh(
        new T.PlaneGeometry(hw * 2.9, hd * 2.9),
        new T.MeshBasicMaterial({ map: this.dark(), transparent: true, depthWrite: false, opacity: 0.6 })
      );
      sh.rotation.x = -PI / 2;
      sh.position.y = 0.012;
      g.add(sh);
      this.ob.push({ k, x, z, w: hw, d: hd });
    } else if (my) g.add(new T.Mesh(my.g, this.holo));
    else {
      const G1 = mergeGeometries(
        f().map(([q]) => {
          const n = q.index ? q.toNonIndexed() : q;
          if (s < 0) n.scale(-1, 1, 1);
          return n;
        })
      );
      g.add(new T.Mesh(G1, this.holo), new T.LineSegments(new T.EdgesGeometry(G1, 35), this.line));
    }
    g.position.set(x, r === 'pole' ? 0 : 0, z);
    this.s.add(g);
    this.eq[k] = { g, own };
  }
  dark() {
    if (this.dk) return this.dk;
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d'),
      g = x.createRadialGradient(32, 32, 8, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,.75)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return (this.dk = new T.CanvasTexture(c));
  }
  stand(m, x, z, yaw, clip, at = 0) {
    m.at(x, z, yaw);
    m.play(clip, { fade: 0, at });
    m.tick(0.02);
    m.px = x;
    m.pz = z;
    this.ob.push({ k: 'm', x, z, w: 0.25, d: 0.25 });
  }
  room(x = this.p.x, z = this.p.z) {
    if (z < END) return 'pole';
    if (Math.abs(x) < W) return '';
    for (const k in ROOMS) {
      const r = ROOMS[k];
      if (r.s * x > 0 && z < r.a && z > r.b) return k;
    }
    return '';
  }
  // may one stand here
  free1(x, z) {
    const e = 0.32;
    if (z < END) {
      if (z < END - 21 || Math.abs(x) > 15) return false;
      if (z > END - 0.35 && Math.abs(x) > 0.85) return false;
    } else {
      if (z > 1.5) return false;
      if (z < END + 0.35 && Math.abs(x) > 0.85) return false;
      const a = Math.abs(x);
      if (a > W - e) {
        let ok = false;
        for (const k in ROOMS) {
          const r = ROOMS[k];
          if (r.s * x < 0) continue;
          const c = (r.a + r.b) / 2;
          if (a < W + e) ok = ok || Math.abs(z - c) < 1.25 - 0.25;
          else ok = ok || (a < W + D - e && z < r.a - e && z > r.b + e);
        }
        if (!ok) return false;
      }
    }
    return !this.ob.some(o => Math.abs(x - o.x) < o.w + 0.26 && Math.abs(z - o.z) < o.d + 0.26);
  }
  walls() {
    // furniture of the rooms: rough boxes
    const A = (k, x, z, w, d) => this.ob.push({ k: 'f', x: ROOMS[k].s * (W + x), z, w, d });
    if (this.nvOn) for (const [, x, z, , , w, d] of NV) this.ob.push({ k: 'f', x, z, w, d });
    for (const z of [-4.4, -8.8]) A('med', 2.6, z, 0.4, 1);
    A('med', 8, -6.4, 0.25, 1.2);
    (A('rec', 1.9, -9, 0.5, 0.5), A('rec', 1.9, -11, 0.5, 0.5), A('rec', 2.4, -3.8, 0.4, 1));
    for (const z of [-13.6, -15.2, -16.8]) A('gym', 2.7, z, 0.85, 0.36);
    A('gym', 4.6, -21.4, 1.3, 0.25);
    (A('eat', 2.8, -14, 0.8, 0.8), A('eat', 2.8, -17.6, 0.8, 0.8), A('eat', 6, -17.2, 0.8, 0.8));
    (A('ac', 2.8, -27.8, 0.85, 0.4), A('ac', 3.2, -32, 1.2, 0.4));
    (A('cab', 5.6, -27.6, 0.45, 1.1), A('cab', 6.8, -27.6, 0.3, 0.3), A('cab', 8.1, -30.6, 0.25, 1.5));
  }
  render(dt) {
    this.t += dt;
    const p = this.p,
      m = this.mv,
      l = Math.hypot(m.x, m.y),
      v = Math.min(1, l) * 3.1,
      k = Math.min(1, dt * 9);
    // forward is where he looks
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      tx = l > 0.05 ? ((m.x * c - m.y * s) / Math.max(1, l)) * 3.1 : 0,
      tz = l > 0.05 ? ((-m.x * s - m.y * c) / Math.max(1, l)) * 3.1 : 0;
    p.vx = (p.vx || 0) + (tx - (p.vx || 0)) * k;
    p.vz = (p.vz || 0) + (tz - (p.vz || 0)) * k;
    const nx = p.x + p.vx * dt,
      nz = p.z + p.vz * dt;
    if (this.free1(nx, p.z)) p.x = nx;
    else p.vx = 0;
    if (this.free1(p.x, nz)) p.z = nz;
    else p.vz = 0;
    const sp = Math.hypot(p.vx, p.vz);
    p.b += sp * dt * 2.6;
    const cm = this.c;
    cm.position.set(p.x, 1.68 + Math.sin(p.b * 2) * 0.018 * Math.min(1, sp), p.z);
    cm.rotation.order = 'YXZ';
    cm.rotation.set(p.pit, p.yaw, Math.sin(p.b) * 0.003 * sp);
    this.holo.opacity = 0.17 + 0.06 * Math.sin(this.t * 2.2);
    for (const q of this.men) {
      const d = Math.hypot(q.px - p.x, q.pz - p.z);
      q.g.visible = d < 16 && (this.room(q.px, q.pz) === this.room() || d < 9);
      if (!q.g.visible) continue;
      // those who are near look at the coach
      q.lk = (q.lkc = q.lkc || new V3()).copy(cm.position);
      q.lw = d < 3.6 ? 0.8 : 0;
      q.tick(dt);
    }
    this.r.render(this.s, cm);
  }
  // where a point of the world is on the screen, 0…1; null behind the back
  scr(x, y, z) {
    const v = (this.v3 = this.v3 || new V3()).set(x, y, z).project(this.c);
    return v.z > 1 ? null : [(v.x + 1) / 2, (1 - v.y) / 2];
  }
}
const pano0 = (o, S) => S.pn;
const it = Baza.prototype.init;
Baza.prototype.init = async function (o) {
  this.pn = await this.tex(o.pano, 1, { an: 4, up: 1 });
  this.pn.wrapS = T.MirroredRepeatWrapping;
  return it.call(this, o);
};
export { Baza, EQ as BZEQ, ROOMS as BZR };
