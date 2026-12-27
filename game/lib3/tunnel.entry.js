// Two teams walk out of the tunnel to the light. The picture of the tunnel is laid on the walls of a simple box,
// so the camera can walk inside it. Every frame is computed from the time alone, as in sign.entry.js
import * as T from 'three';
import { Sign, Body, Moves, V, mix, ss } from './sign.entry.js';
const PI = Math.PI,
  // the box, metres: half of the width, height, where the tunnel ends; the picture was taken at 0, 1.6, 0
  HW = 1.65,
  TOP = 3.7,
  END = -5.85,
  EYE = 1.6;
const f1 = x => x.toFixed(2),
  VS =
    'varying vec3 vP;uniform vec3 uC;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+uC,1.);}';
const FS = `precision highp float;uniform sampler2D pano,front,art;uniform vec3 uC,uCol;uniform float uB,uF,uDim,uGl;varying vec3 vP;
// where the look meets the box; w: 1 left wall, 2 right wall, 0 the rest
vec4 hit(vec3 d){float t=60.,w=0.;bool in_=uC.z>${f1(END)};
 if(d.y<-.001)t=min(t,-uC.y/d.y);
 if(in_&&d.y>.001){float a=(${f1(TOP)}-uC.y)/d.y;if(uC.z+d.z*a>${f1(END)})t=min(t,a);}
 if(in_&&abs(d.x)>.0005){float a=(sign(d.x)*${f1(HW)}-uC.x)/d.x;if(a>0.&&a<t&&uC.z+d.z*a>${f1(END)}){t=a;w=d.x<0.?1.:2.;}}
 // the stadium hangs like a poster in the way out: near it the walls of the picture would come into the sky
 if(in_&&d.z<-.001){float a=(${f1(END)}-uC.z)/d.z;if(a<t){t=a;w=0.;}}
 if(d.z>.001){float a=(4.6-uC.z)/d.z;if(a<t){t=a;w=0.;}}
 return vec4(uC+d*t,w+t*.001);}
vec3 tap(vec3 d,float r){vec4 h=hit(d);float w=floor(h.w+.0005);if(w>2.5)w=0.;vec3 g=normalize(h.xyz-vec3(0.,${f1(EYE)},0.));
 vec2 q=vec2(.5+atan(g.x,-g.z)/6.2831853,.5-asin(clamp(g.y,-1.,1.))/3.14159265),a=(q-vec2(.375,.27783203))/vec2(.25,.44433594);
 float l=log2(max(r*560.,1.));vec2 e=min(a,1.-a);float k=smoothstep(0.,.03,min(e.x,e.y));vec3 c=vec3(0.);
 if(k<1.)c=textureLod(pano,vec2(fract(q.x),q.y),max(0.,l-1.)).rgb;if(k>0.)c=mix(c,textureLod(front,a,l+1.).rgb*.5+textureLod(front,a,l).rgb*.5,k);
 // the blue light of the tunnel takes the colour of the hosts
 float m=h.z<${f1(END + 0.02)}?0.:smoothstep(.015,.12,c.b-max(c.r,c.g*.95)),v=dot(c,vec3(.25,.35,.4));c=mix(c,uCol*v*1.65+vec3(max(0.,v-.5)*1.1),m);
 // the crest on the big panels of both walls
 if(w>.5){vec2 p=vec2((h.z+4.93)/2.55,(2.98-h.y)/2.9);if(w<1.5)p.x=1.-p.x;if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.){vec4 o=textureLod(art,p,l*.7);c=mix(c,o.rgb*(.25+v*2.2),o.a);}}
 return c;}
void main(){vec3 d=normalize(vP);vec4 h=hit(d);float t=distance(h.xyz,uC),r=uB*min(1.4,abs(1.-uF/t));vec3 s=tap(d,r);
 if(r>.0012){vec3 x=normalize(cross(d,vec3(0.,1.,0.))),y=cross(x,d);float w=1.;
  for(int i=0;i<10;i++){float a=float(i)*2.3999632,k=sqrt((float(i)+.7)/10.);vec3 e=tap(normalize(d+(x*cos(a)+y*sin(a))*k*r),r);float m=1.+3.*smoothstep(.7,1.,dot(e,vec3(.3,.59,.11)));s+=e*m;w+=m;}s/=w;}
 // light in the air near the way out
 vec3 e=normalize(vec3(0.,1.9,${f1(END - 1.5)})-uC);float g=pow(max(dot(d,e),0.),14.);s+=vec3(.72,.86,1.)*g*uGl;
 gl_FragColor=vec4(s*uDim,1.);}`;
class Tunnel extends Sign {
  constructor(cv, base, mdir) {
    super(cv, base, mdir, '');
    // football kits: heads on the common body
    const gl = this.gl0;
    this.bod = '';
    this.gl = { loadAsync: u => gl.loadAsync(u) };
    this.r.toneMappingExposure = 1.08;
    this.SH = SHOTS;
    this.L = [];
  }
  async init(o) {
    const F = k => o.dir + k,
      [pano, front, env, mb, kn] = await Promise.all([
        this.tex(F('pano.webp'), 0, { an: 1 }),
        this.tex(F('front.webp'), 0, { an: 1 }),
        this.tex(F('env.webp'), 0, { an: 1, mip: false }),
        fetch(o.moves).then(r => r.arrayBuffer()),
        this.tex(this.mdir + 'p/body_kn.webp', 0, { up: 1 }),
      ]);
    if (!pano || !front) throw new Error('tunnel');
    pano.wrapS = T.RepeatWrapping;
    this.kn = kn;
    this.pn = [pano, front];
    this.K = new Moves(mb);
    const art = new T.CanvasTexture(o.art);
    art.flipY = false;
    art.generateMipmaps = true;
    art.minFilter = T.LinearMipmapLinearFilter;
    this.U = {
      pano: { value: pano },
      front: { value: front },
      art: { value: art },
      uC: { value: V(0, 1.5, 0) },
      uCol: { value: V(...o.col) },
      uB: { value: 0 },
      uF: { value: 3 },
      uDim: { value: 1 },
      uGl: { value: 0.25 },
      uSky: { value: 0 },
      uTint: { value: V(0, 0, 0) },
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
    this.s.environmentIntensity = 0.85;
    const L = (c, i, p, q) => {
      const l = new T.DirectionalLight(c, i);
      l.position.set(...p);
      l.target.position.set(...q);
      this.s.add(l, l.target);
      return l;
    };
    // the floodlights of the stadium shine into the tunnel and throw long shadows to the camera
    this.key = L('#E4EFFF', 4.4, [0.7, 4.6, -13], [0, 0.6, -1]);
    this.rim = L('#9FC0FF', 0.55, [-4, 2.6, -1], [0, 1, -1.5]);
    this.rm2 = L('#9FC0FF', 0.55, [4, 2.6, -1], [0, 1, -1.5]);
    this.fill = L('#C9D8F2', 0.6, [0.6, 2.4, 6], [0, 1, 0]);
    this.fls = L('#FFFFFF', 0, [0, 2, 5], [0, 1, 0]);
    const k = this.key,
      c = k.shadow.camera;
    k.castShadow = true;
    k.shadow.mapSize.set(1536, 1536);
    Object.assign(c, { left: -2.6, right: 2.6, top: 4.6, bottom: -4.2, near: 1, far: 24 });
    k.shadow.bias = -0.0006;
    k.shadow.normalBias = 0.02;
    k.shadow.radius = 4;
    const gr = new T.Mesh(new T.PlaneGeometry(9, 22), new T.ShadowMaterial({ opacity: 0.62 }));
    gr.rotation.x = -PI / 2;
    gr.position.set(0, 0.004, -3);
    gr.receiveShadow = true;
    gr.renderOrder = -6;
    this.s.add(gr);
    this.gr = gr;
    this.sprites();
    // the air at the way out: soft light in front of those who are already there
    const hz = this.flM.clone();
    hz.color.set('#CFE2FF');
    hz.opacity = 0.3;
    this.hz = new T.Sprite(hz);
    this.hz.position.set(0, 1.9, END - 0.4);
    this.hz.scale.set(9, 7, 1);
    this.hz.renderOrder = 25;
    this.s.add(this.hz);
  }
  // m: a loaded person, o: lane, row, walk, phase, size
  join(m, o) {
    const b = new Body(m, this.K, o.s || 1);
    Object.assign(b, o);
    b.hy = 1.66 * (o.s || 1);
    this.L.push(b);
    return b;
  }
  cutTo(s) {
    for (const b of this.L) b.hide();
    this.U.uDim.value = s.dim || 1;
    // faces: the light comes from one side and is softer, the edge of the hair is lit from behind
    const f = s.n === 'face';
    this.key.position.set(f ? (this.v ? -4.6 : 4.6) : 0.7, f ? 4.4 : 4.6, f ? -9.5 : -13);
    this.key.intensity = f ? 2.5 : 4.4;
    this.fill.position.set(f ? (this.v ? 2.4 : -2.4) : 0.6, f ? 3.4 : 2.4, 6);
    this.fill.intensity = f ? 2.2 : 0.6;
    this.s.environmentIntensity = f ? 0.6 : 0.85;
  }
  // z of the first row at the moment u of a shot that starts at z0
  march(z0, u, o = {}) {
    const K = this.K;
    for (const b of this.L) {
      if (o.only && !o.only(b)) {
        b.hide();
        continue;
      }
      const w = b.w || 'walk',
        c = K.c[w],
        // all go with the speed of the group, the length of the step is their own
        st = K.D[c.r + (c.n - 1) * 3 + 2] / 1e4,
        sp = 1.3 / (st / c.d) / b.sc,
        t = u * sp + b.p0,
        go =
          (Math.floor(t / c.d) - Math.floor(b.p0 / c.d)) * st +
          (K.at(w, t, 1, K.T).r[2] - K.at(w, b.p0, 1, this.tb || (this.tb = K.buf())).r[2]) / 100,
        z = z0 + b.row * 1.02 + (b.dz || 0) - go * b.sc,
        x = b.x + (b.dx || 0),
        look = o.look && o.look(b, z, x);
      b.pose(
        {
          x,
          z,
          r: PI,
          L: [[w, t, 1, 1]],
          look: look || [V(x * 0.7, 1.7, z - 6), 0.6],
          smile: b.sm || 0,
          up: b.eb || 0,
        },
        u + b.p0 * 3
      );
      b.z = z;
    }
  }
  spark() {}
  free() {
    this.U.art.value.dispose();
    super.free();
  }
  warm() {
    for (const b of this.L) b.g.visible = true;
    this.s.traverse(o => {
      for (const a of [].concat(o.material || []))
        for (const k in a) if (a[k] && a[k].isTexture) this.r.initTexture(a[k]);
    });
    for (const k of ['pano', 'front', 'art']) this.r.initTexture(this.U[k].value);
    this.r.compile(this.s, this.c);
  }
}
const SHOTS = {
  // backs with names, the light is far ahead
  back: {
    d: 2.4,
    cam(s, k, v) {
      const e = ss(0, 1, k),
        x = v ? -1 : 1;
      return [
        [x * mix(0.34, 0.12, e), mix(1.05, 1.5, e), mix(3.9, 2.35, e)],
        [x * mix(-0.1, 0, e), mix(1.35, 1.42, e), -5],
        mix(47, 41, e),
        0.004,
        3.2,
      ];
    },
    go(s, u) {
      s.U.uGl.value = 0.26;
      s.march(-1.9, u);
    },
  },
  // the captains side by side
  face: {
    d: 2.1,
    sh: 0.008,
    cam(s, k, v, u = 1) {
      const z = -0.9 - 1.3 * u,
        x = v ? -1 : 1;
      return [
        [x * mix(-0.7, -0.12, ss(0, 1, k)), 1.52, z - mix(2.35, 2.05, k)],
        [x * 0.06, 1.44, z],
        34,
        0.014,
        2.1,
      ];
    },
    go(s, u) {
      s.U.uGl.value = 0;
      s.march(-0.9, u, {
        only: b => !b.ref,
        look: (b, z, x) =>
          b.cap && u > 0.75 && u < 1.6 && b.side
            ? [V(-x, 1.6, z - 0.7), 0.55]
            : [V(x * 0.6, 1.62, z - 5), 0.7],
      });
    },
  },
  // boots on the floor
  feet: {
    d: 1.1,
    cam(s, k, v, u = 0.5) {
      const x = v ? -1 : 1,
        z = -1.6 - 1.3 * u;
      return [[x * 0.02, 0.2, z + 2.9], [x * -0.25, 0.52, z - 1.5], 38, 0.008, 2.6];
    },
    go(s, u) {
      s.U.uGl.value = 0.22;
      s.march(-1.6, u);
    },
  },
  // out into the light
  out: {
    d: 2.3,
    cam(s, k, v) {
      const e = ss(0, 1, k),
        x = v ? 1 : -1;
      return [
        [x * mix(0.2, 0.02, e), mix(1.45, 1.75, e), mix(-0.4, -3.6, e)],
        [0, mix(1.5, 1.9, e), -12],
        mix(44, 52, e),
        0.004,
        5,
      ];
    },
    go(s, u) {
      const k = u / 2.3;
      s.U.uGl.value = 0.3 + 1.1 * ss(0.55, 1, k);
      s.march(-4.6, u);
      s.hz.material.opacity = 0.3 + 0.5 * ss(0.5, 1, k);
    },
  },
};
export { Tunnel };
