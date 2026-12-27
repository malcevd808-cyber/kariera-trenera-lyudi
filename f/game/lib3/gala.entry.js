// Evening of the Golden Ball: a theatre picture around the camera, a live screen with its reflection on the floor,
// guests in the chairs behind the camera (they face it), the runway and the stage in front.
import * as T from 'three';
import { Pitch } from './pitch.entry.js';
import { lerp, clamp, rnd } from './press.entry.js';
const V3 = T.Vector3,
  HG = 1.6,
  TAU = Math.PI * 2;
// where things are, metres; the camera stands at 0, 1.6, 0 and looks to -z
const HALL = {
  stage: [0, -8.75, 0.16],
  // chairs that look at the camera: x, z, turn, floor
  row: [0.91, 0.275, -0.4, -1.04].map(x => [x, 3.85, Math.PI, -0.45]),
  row2: [0.91, 0.32, -0.39, -0.99].map(x => [x, 4.8, Math.PI, -0.235]),
  side: [
    [2.15, 3.85, Math.PI + 0.22, -0.45],
    [2.77, 3.8, Math.PI + 0.28, -0.45],
    [-2.22, 3.85, Math.PI - 0.22, -0.45],
    [-2.77, 3.8, Math.PI - 0.28, -0.45],
    [2.42, 4.8, Math.PI + 0.2, -0.235],
    [-2.3, 4.8, Math.PI - 0.2, -0.235],
  ],
  // chairs in front, their backs to the camera: x/z, y/z of the top of the back and its width, all as seen
  front: [
    [-0.4495, -0.3375, 0.0916],
    [-0.399, -0.305, 0.069],
    [-0.363, -0.283, 0.066],
    [-0.331, -0.264, 0.063],
    [-0.581, -0.336, 0.0915],
    [-0.476, -0.305, 0.068],
    [-0.592, -0.277, 0.064],
    [0.4495, -0.3375, 0.0916],
    [0.399, -0.305, 0.069],
    [0.363, -0.283, 0.066],
    [0.581, -0.336, 0.0915],
    [0.476, -0.305, 0.068],
  ],
};
const VS =
  'attribute vec3 p0;varying vec3 vP;void main(){vP=p0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// SC: the screen in the picture as x/z and y/z of its left, right, bottom, top edges
const FS = `precision highp float;uniform sampler2D pano,front,mask,art;uniform float uBlur,uLod,uDim,uGold,uArt;varying vec3 vP;
const vec4 SC=vec4(-.4025,.3985,-.1015,.3605);
vec2 eq(vec3 d){return vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.14159265);}
float GL=0.;
vec3 tap(vec3 d){vec2 q=eq(d),a=(q-vec2(.34130859,.21972656))/vec2(.31738281,.48828125);vec3 c;vec2 e=min(a,1.-a);float k=smoothstep(0.,.03,min(e.x,e.y));
 if(k<1.)c=textureLod(pano,vec2(fract(q.x),q.y),max(0.,uLod-1.)).rgb;if(k>0.){vec3 f=textureLod(front,a,uLod).rgb;c=k<1.?mix(c,f,k):f;}
 if(d.z<-.2){vec2 t=d.xy/-d.z;
  // the blue light of the empty screen becomes warm
  float bl=max(0.,c.b-max(c.r,c.g*.8)*1.03);c=vec3(c.r+bl*.34,min(c.g,c.r+bl*.3)*.98+bl*.06,c.b-bl);
float ed=.0012+uBlur*.8;
  float s=smoothstep(-ed,ed,t.x-SC.x)*smoothstep(-ed,ed,SC.y-t.x)*smoothstep(-ed,ed,t.y-SC.z)*smoothstep(-ed,ed,SC.w-t.y);
  if(s>0.){vec2 g=vec2((t.x-SC.x)/(SC.y-SC.x),(SC.w-t.y)/(SC.w-SC.z));vec3 w=textureLod(art,g,max(uLod*.9,GL)).rgb*uArt;
   float b=max(0.,c.r-.075);w=w*(1.-b*.35)+vec3(1.,.74,.42)*b*.55;c=mix(c,w,s);}
  float m=k>0.?textureLod(mask,a,max(0.,uLod-1.)).r:0.;
  if(m>.01){float y=-t.y-.25;vec2 g=vec2((t.x-SC.x)/(SC.y-SC.x),1.-(-t.y-.245)/.456);
   vec3 w=textureLod(art,clamp(g,0.,1.),max(uLod*.9,GL)+2.2).rgb*uArt;float l=dot(c,vec3(.2126,.7152,.0722))/.345;
   vec3 dk=vec3(.018,.014,.012);c=mix(c,dk+w*(.2+.34*l)*(.72+.28*smoothstep(-.7,-.25,t.y)),m);}
 }
 return c;}
void main(){vec3 d=normalize(vP);vec2 gg=fwidth(d.xy/min(d.z,-.05)*vec2(2582.,2807.));GL=clamp(log2(max(gg.x,gg.y))+.2,0.,5.);vec3 c=tap(d);if(uBlur>0.){vec3 r=normalize(cross(d,vec3(0.,1.,0.)))*uBlur,u=normalize(cross(r,d))*uBlur;c+=tap(normalize(d+r*.92+u*.38))+tap(normalize(d-r*.92-u*.38))+tap(normalize(d+u*.92-r*.38))+tap(normalize(d-u*.92+r*.38))+tap(normalize(d+r*.3+u*.42))+tap(normalize(d-r*.42+u*.3))+tap(normalize(d-r*.3-u*.42))+tap(normalize(d+r*.42-u*.3));c/=9.;}
 c=mix(c,c*vec3(1.16,.98,.66)+vec3(.05,.03,0.)*smoothstep(-.3,.6,d.y),uGold);gl_FragColor=vec4(c*uDim,1.);}`;
// light beams: soft cones that add light
const BF =
  'uniform vec3 c;uniform float a;varying vec2 u;varying float f;void main(){float e=1.-abs(u.x*2.-1.);float g=pow(u.y,1.7)*smoothstep(0.,.5,e)*e;gl_FragColor=vec4(c*g*a,1.);}';
// reflections for gold: a dark room with soft lamps, as in a photo studio
function goldEnv(r) {
  const s = new T.Scene(),
    p = new T.PMREMGenerator(r),
    box = (w, h, x, y, z, c, k) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
  s.background = new T.Color(0.16, 0.11, 0.06);
  box(1.9, 7, -4.6, 1.5, 3.8, '#FFF0D8', 9);
  box(1.3, 7, 4.8, 1.2, 3.4, '#FFE4BC', 7);
  box(5, 2.6, 0, 6, 1.5, '#FFFFFF', 6);
  box(1.4, 6, -4.6, 1, -4.4, '#FFD9A0', 6);
  box(1.4, 6, 4.6, 1, -4.4, '#FFF1DD', 6);
  const e = p.fromScene(s, 0.02);
  p.dispose();
  return e;
}
// the prize of the game: five golden petals rise in a spiral and hold a cut crystal ball
function trophy(env) {
  const G = new T.Group(),
    gold = new T.MeshStandardMaterial({
      color: '#F0B544',
      metalness: 1,
      roughness: 0.19,
      side: T.DoubleSide,
      envMap: env,
      envMapIntensity: 1.25,
    }),
    dark = new T.MeshStandardMaterial({
      color: '#14100E',
      roughness: 0.16,
      metalness: 0.35,
      envMap: env,
    }),
    add = (g, m, y = 0) => {
      const o = new T.Mesh(g, m);
      o.position.y = y;
      o.frustumCulled = false;
      G.add(o);
      return o;
    },
    lathe = (P, m, y) =>
      add(
        new T.LatheGeometry(
          P.map(p => new T.Vector2(...p)),
          64
        ),
        m,
        y
      );
  lathe(
    [
      [0, 0],
      [0.2, 0],
      [0.205, 0.012],
      [0.19, 0.07],
      [0.165, 0.1],
      [0, 0.1],
    ],
    dark,
    0
  );
  lathe(
    [
      [0.168, 0.098],
      [0.175, 0.106],
      [0.16, 0.12],
      [0.07, 0.135],
      [0.045, 0.16],
      [0, 0.16],
    ],
    gold,
    0
  );
  const N = 5,
    U = 40,
    W = 8;
  for (let n = 0; n < N; n++) {
    const P = [],
      I = [];
    for (let i = 0; i <= U; i++) {
      const u = i / U,
        a = (n / N) * TAU + u * 2.3,
        r = 0.035 + 0.17 * Math.pow(Math.sin(u * Math.PI * 0.62), 1.6) + 0.03 * u * u,
        y = 0.13 + u * 0.72,
        w = 0.46 * Math.sin(Math.PI * Math.min(1, u * 0.94 + 0.06)) * (1 - 0.25 * u) + 0.02;
      for (let j = 0; j <= W; j++) {
        const v = j / W - 0.5,
          b = a + v * w * 2.1,
          q = r + 0.02 * (1 - 4 * v * v);
        P.push(Math.cos(b) * q, y + v * w * 0.18, Math.sin(b) * q);
      }
    }
    for (let i = 0; i < U; i++)
      for (let j = 0; j < W; j++) {
        const k = i * (W + 1) + j;
        I.push(k, k + 1, k + W + 1, k + 1, k + W + 2, k + W + 1);
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    add(g, gold);
  }
  const ball = add(
    new T.IcosahedronGeometry(0.15, 2),
    new T.MeshStandardMaterial({
      color: '#FFEFC4',
      metalness: 1,
      roughness: 0.05,
      flatShading: true,
      envMap: env,
      envMapIntensity: 1.5,
    }),
    0.8
  );
  // a corner looks up, so the prize repeats itself five times in a turn
  ball.rotation.z = -Math.atan(1 / ((1 + Math.sqrt(5)) / 2));
  return G;
}
class Gala extends Pitch {
  constructor(cv, base, mdir) {
    super(cv, base, mdir);
    this.H = HG;
    this.c.position.set(0, HG, 0);
    this.r.toneMappingExposure = 1.04;
    // people in suits: the head on the common suit body lies in the folder of the evening
    const gl = this.gl0;
    this.bod = base + 'm/S_';
    this.gl = { loadAsync: u => gl.loadAsync(u.replace(/^.*\/p\/P_/, base + 'm/S_')) };
    this.bm = [];
    this.mir = [];
  }
  async init(o) {
    this.o = o;
    const F = k => this.base + k;
    const [pano, front, mask, env, cb, kn] = await Promise.all([
      this.tex(F('pano.webp'), 0, { an: 1 }),
      this.tex(F('front.webp'), 0, { an: 1 }),
      this.tex(F('mask.webp'), 0, { an: 1 }),
      this.tex(F('env.webp'), 0, { an: 1, mip: false }),
      fetch(o.clips).then(r => r.arrayBuffer()),
      this.tex(this.mdir + 'Business_Male_02_nb.webp', 0, { up: 1 }),
    ]);
    if (!pano || !front) throw new Error('hall');
    this.kn = kn;
    this.setClips(cb);
    const a = new T.CanvasTexture(o.art);
    a.flipY = false;
    a.anisotropy = 4;
    this.U = {
      pano: { value: pano },
      front: { value: front },
      mask: { value: mask },
      art: { value: a },
      uBlur: { value: 0 },
      uLod: { value: 0 },
      uDim: { value: 1 },
      uGold: { value: 0 },
      uArt: { value: 1 },
      uSky: { value: 0 },
      uTint: { value: new V3() },
    };
    const g = new T.SphereGeometry(40, 96, 64);
    g.setAttribute('p0', new T.BufferAttribute(g.attributes.position.array.slice(), 3));
    const sp = new T.Mesh(
      g,
      new T.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: FS,
        uniforms: this.U,
        side: T.DoubleSide,
        depthWrite: false,
        depthTest: false,
      })
    );
    sp.position.set(0, HG, 0);
    sp.renderOrder = -10;
    sp.frustumCulled = false;
    this.s.add(sp);
    this.light(env);
    this.s.environmentIntensity = 0.7;
    const rim = new T.DirectionalLight('#FFD9A0', 1.8);
    this.s.add(rim, rim.target);
    this.rim = rim;
    this.sprites();
    this.mood('stage');
  }
  // a person whose face can do more than smile: m.ex = { up, brow, aa, ... } is laid over the usual mood
  async add(...o) {
    const m = await super.add(...o),
      f = m.mimic.bind(m),
      e = {};
    m.ex = null;
    m.exv = 5;
    m.mimic = dt => {
      f(dt);
      for (const k in m.ex || {}) e[k] = e[k] || 0;
      for (const k in e) {
        const to = (m.ex && m.ex[k]) || 0;
        e[k] += (to - e[k]) * Math.min(1, dt * m.exv);
        if (e[k] > 0.004)
          m.set(
            k,
            clamp(
              e[k] + (k === 'smile' || k === 'aa' || k === 'up' ? m.face[k] || 0 : 0),
              0,
              k === 'smile' ? 2 : 1
            )
          );
      }
      // the body turns to a neighbour slowly, not at once
      if (m.ty != null && !m.path) {
        const d = m.ty - m.g.rotation.y;
        m.g.rotation.y += clamp(d, -dt * 1.5, dt * 1.5);
      }
    };
    return m;
  }
  // the screen shows another picture
  screen(cv) {
    const t = this.U.art.value;
    t.image = cv;
    t.needsUpdate = true;
  }
  // light follows the side the camera looks at
  mood(k) {
    const p = (l, a, b, c, i) => {
      l.position.set(...a);
      l.target.position.set(...b);
      l.color.set(c);
      if (i != null) l.intensity = i;
    };
    this.md = k;
    if (k === 'hall') {
      p(this.key, [3.4, 4.6, -1.5], [0, 0.6, 4], '#FFDDB0');
      p(this.kf, [-4.5, 2.2, 1], [0, 0.6, 4], '#FFB870', 0.55);
      p(this.rim, [-2, 5, 9], [0, 1.2, 4], '#FFC98A', 2.2);
      this.kb = 1.25;
      this.s.environmentIntensity = 0.5;
    } else {
      p(this.key, [-3.4, 5.4, -1.5], [0, 1.4, -8.6], '#FFEBCF');
      p(this.kf, [3.6, 4, -2.5], [0, 1.2, -8.6], '#FFF4E4', 1.1);
      p(this.rim, [3, 6, -14], [0, 1.4, -7], '#FFD18C', 3.6);
      this.kb = 2;
      this.s.environmentIntensity = 0.7;
    }
  }
  // a guest in a chair that looks at the camera; a soft shadow lies on the back of the chair
  seat(m, p) {
    m.fy = p[3];
    m.at(p[0], p[1], p[2]);
    m.bl.visible = false;
    const b = new T.Mesh(this.blobG, this.blobM);
    b.position.set(p[0], p[3] + 0.72, p[1] + 0.2);
    b.scale.set(1.25, 1.5, 1);
    b.rotation.y = Math.PI;
    b.renderOrder = -7;
    this.s.add(b);
  }
  // the painted back of a chair hides those who sit behind it
  back(x, y, z, w = 0.6, h = 1) {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      this.hid || (this.hid = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }))
    );
    o.position.set(x, y - h / 2, z);
    o.renderOrder = -8;
    this.s.add(o);
  }
  // a guest in front, seen from behind over the back of the chair
  ahead(m, q) {
    const z = 0.55 / q[2],
      y = HG + q[1] * z,
      x = q[0] * z,
      // the row up to the runway: legs of the guest must not show between the chairs
      l = x < 0 ? x - 0.4 : 1.5,
      r = x < 0 ? -1.5 : x + 0.4;
    this.back((l + r) / 2, y, -z, r - l, 2.2);
    m.fy = y - 0.96;
    m.at(x * 1.05, -z - 0.42, Math.PI);
    m.bl.visible = false;
  }
  // beam from a lamp at `a` to the point `b`
  beam(a, b, w, col, k) {
    const A = new V3(...a),
      B = new V3(...b),
      l = A.distanceTo(B),
      g = new T.PlaneGeometry(1, 1, 1, 10),
      q = g.attributes.position;
    for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) * lerp(w, w * 0.07, q.getY(i) + 0.5));
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        blending: T.AdditiveBlending,
        uniforms: { c: { value: new T.Color(col) }, a: { value: k } },
        vertexShader:
          'varying vec2 u;varying float f;void main(){u=uv;f=0.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: BF,
      })
    );
    const y = A.clone().sub(B).normalize(),
      mid = A.clone().add(B).multiplyScalar(0.5),
      z = new V3(0, HG, 0).sub(mid).normalize(),
      x = new V3().crossVectors(y, z).normalize();
    z.crossVectors(x, y);
    m.matrixAutoUpdate = false;
    m.matrix.makeBasis(x, y.clone().multiplyScalar(l), z).setPosition(mid);
    m.renderOrder = 5;
    m.frustumCulled = false;
    this.s.add(m);
    this.bm.push(m);
    return m;
  }
  // the glossy floor returns a dim picture of a person
  mirror(m, y0 = 0, far = 1.75) {
    for (const o of m.ms.slice()) {
      const a = o.material.clone();
      a.side = o.material.side === T.DoubleSide ? T.DoubleSide : T.BackSide;
      a.transparent = true;
      a.alphaToCoverage = false;
      // without its own key three.js gives both floors the same program
      a.customProgramCacheKey = () => 'mirror' + y0 + '_' + far;
      a.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader
          .replace('void main() {', 'varying float vHt;void main() {')
          .replace(
            '#include <project_vertex>',
            `vec4 mvPosition=modelMatrix*vec4(transformed,1.);vHt=mvPosition.y-${y0.toFixed(2)};mvPosition.y=${(y0 * 2).toFixed(2)}-mvPosition.y;mvPosition=viewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;`
          );
        s.fragmentShader = s.fragmentShader
          .replace('void main() {', 'varying float vHt;void main() {')
          .replace(
            '#include <dithering_fragment>',
            `#include <dithering_fragment>\ngl_FragColor.a*=.42*(1.-smoothstep(${(far * 0.06).toFixed(3)},${far.toFixed(3)},vHt));`
          );
      };
      const c = new T.SkinnedMesh(o.geometry, a);
      c.bind(o.skeleton, o.bindMatrix);
      c.bindMode = o.bindMode;
      c.morphTargetInfluences = o.morphTargetInfluences;
      c.morphTargetDictionary = o.morphTargetDictionary;
      c.frustumCulled = false;
      c.renderOrder = -6;
      o.parent.add(c);
      c.position.copy(o.position);
      c.quaternion.copy(o.quaternion);
      c.scale.copy(o.scale);
      c.visible = o.visible;
      this.mir.push(c);
    }
  }
  prize(h = 0.42) {
    this.genv = goldEnv(this.r);
    const G = trophy(this.genv.texture);
    G.scale.setScalar(h / 0.93);
    G.visible = false;
    this.s.add(G);
    this.pz = G;
    this.pzh = h;
    return G;
  }
  // the prize stands at a point; a model of the owner comes as a sheet of turned pictures
  prizeImg(img, m) {
    this.cup(img, m, this.pzh * 1.06);
    this.tq.visible = false;
    this.tq.renderOrder = 7;
  }
  setPrize(x, y, z, a = 0) {
    if (this.tq) {
      this.tq.visible = true;
      this.setCup(x, y - this.tqh * 0.01, z, a, 0);
      this.tq.lookAt(0, HG, 0);
    } else {
      this.pz.visible = true;
      this.pz.position.set(x, y, z);
      this.pz.rotation.y = a;
    }
  }
  noPrize() {
    this.pz.visible = false;
    if (this.tq) this.tq.visible = false;
  }
  // a cream envelope with a golden seal; the card comes out of it
  envelope() {
    const G = new T.Group(),
      cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 176;
    const x = cv.getContext('2d');
    x.fillStyle = '#F3E6C8';
    x.fillRect(0, 0, 256, 176);
    x.strokeStyle = '#C9A24A';
    x.lineWidth = 5;
    x.strokeRect(8, 8, 240, 160);
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(8, 8);
    x.lineTo(128, 104);
    x.lineTo(248, 8);
    x.stroke();
    x.fillStyle = '#C08A1E';
    x.beginPath();
    x.arc(128, 100, 21, 0, 7);
    x.fill();
    x.fillStyle = '#F0C75E';
    x.beginPath();
    x.arc(128, 100, 14, 0, 7);
    x.fill();
    const t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    const a = new T.Mesh(
        new T.BoxGeometry(0.25, 0.172, 0.006),
        new T.MeshStandardMaterial({ map: t, roughness: 0.7 })
      ),
      b = new T.Mesh(
        new T.BoxGeometry(0.225, 0.15, 0.003),
        new T.MeshStandardMaterial({ color: '#E9B949', roughness: 0.32, metalness: 0.75 })
      );
    b.position.z = -0.006;
    G.add(a, b);
    G.visible = false;
    this.s.add(G);
    this.evc = b;
    return G;
  }
  openEnvelope(k) {
    this.evc.position.y = k * 0.12;
  }
  noBeams() {
    for (const b of this.bm) {
      this.s.remove(b);
      b.geometry.dispose();
      b.material.dispose();
    }
    this.bm = [];
  }
  // a guest goes to the graphics chip piece by piece, so the picture never stops
  async ready(m) {
    const nx = () => new Promise(r => requestAnimationFrame(r)),
      L = new Set();
    for (const x of m.ms)
      for (const k in x.material) {
        const t = x.material[k];
        if (t && t.isTexture && t !== this.s.environment) L.add(t);
      }
    for (const t of L) {
      await nx();
      if (this.gone) return;
      this.r.initTexture(t);
    }
    await nx();
    if (this.gone) return;
    // one dot in the corner: the body itself is sent now, not when the camera turns to him
    const c = this.c,
      v = m.g.visible,
      b = m.body.visible,
      up = [];
    this.s.traverse(o => o.isLight && (o.layers.enable(1), up.push(o)));
    m.g.traverse(o => o.layers.enable(1));
    m.g.visible = m.body.visible = true;
    c.layers.set(1);
    this.r.setScissor(0, 0, 1, 1);
    this.r.setScissorTest(true);
    this.r.render(this.s, c);
    this.r.setScissorTest(false);
    c.layers.set(0);
    m.g.traverse(o => o.layers.disable(1));
    up.forEach(o => o.layers.disable(1));
    m.g.visible = v;
    m.body.visible = b;
  }
  free() {
    this.gone = 1;
    if (this.genv) this.genv.dispose();
    super.free();
  }
  // golden paper falls over the runway and the stage
  gold(n) {
    this.paper(['#F6C453', '#FFE7A8', '#D9972B', '#FFD66E', '#C98A22'], n);
    const g = this.pp.geometry,
      p = g.attributes.aP,
      v = g.attributes.aV,
      r = g.attributes.aR;
    for (let i = 0; i < n; i++) {
      if (r.getY(i) > 0) p.setXYZ(i, rnd(-4.6, 4.6), rnd(4.5, 7), rnd(-9.5, -2.4));
      else {
        const s = i % 2 ? 1 : -1;
        p.setXYZ(i, s * 3.4, 0.5, -8.4);
        v.setZ(i, rnd(-1, 5));
      }
    }
  }
}
export { Gala, HALL, goldEnv, trophy };
