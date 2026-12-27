// Award ceremony: the stadium picture of the player, his team in the kit of the club and the cup.
import * as T from 'three';
import { Press, lerp, clamp, ease, rnd } from './press.entry.js';
// the wall between the pitch and the stands on pano.webp (4096x2048): column, top, bottom
const WALL = [
  [
    [812, 1067, 1085.5],
    [1140, 1067, 1085],
    [1280, 1066, 1083],
    [1420, 1064.4, 1077.6],
    [1500, 1063.6, 1076],
    [1600, 1063, 1074.4],
    [1732, 1062.6, 1073],
  ],
  [
    [2363, 1063.6, 1073.6],
    [2420, 1064, 1074.6],
    [2500, 1064.4, 1076],
    [2600, 1066, 1079.4],
    [2700, 1067.4, 1083],
    [2820, 1068, 1085],
    [2960, 1067.6, 1085.6],
    [3270, 1067.4, 1085.4],
  ],
];
const V3 = T.Vector3,
  HT = 2.3,
  TAU = Math.PI * 2;
const VS =
  'attribute vec3 p0;varying vec3 vP;void main(){vP=p0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const FS = `precision highp float;uniform sampler2D pano,front,mask,art,ads,adt;uniform float uBlur,uLod,uDim,uSky;uniform vec3 uTint;varying vec3 vP;
vec2 eq(vec3 d){return vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.14159265);}
float GL=0.,AL=0.;
// boards on the low wall around the pitch: adt keeps the top and the bottom of the wall and the place along it for 1024 directions
vec3 board(vec3 c,vec2 q){float y=q.y*2048.;if(y<1059.||y>1090.)return c;float s=q.x*1024.-.5;int i=int(floor(s));vec4 a=texelFetch(adt,ivec2(clamp(i,0,1023),0),0),b=texelFetch(adt,ivec2(clamp(i+1,0,1023),0),0);
 if(a.w*b.w<.5)return c;a=mix(a,b,s-floor(s));float v=(y-a.x)/(a.y-a.x),e=.09;float k=smoothstep(-e,e,v)*(1.-smoothstep(1.-e,1.+e,v));if(k<=0.)return c;
 float n=mod(floor(a.z),12.);vec2 u=clamp(vec2(fract(a.z),v),vec2(.006,.03),vec2(.994,.97));u=vec2((mod(n,2.)+u.x)/2.,(floor(n/2.)+u.y)/6.);vec3 w=textureLod(ads,u,AL).rgb*(1.02-.3*v);return mix(c,w,k);}
vec3 tap(vec3 d){vec2 q=eq(d),a=(q-vec2(.36621094,.31738281))/vec2(.26757813,.390625);vec3 c;float m=0.;vec2 e=min(a,1.-a);float k=smoothstep(0.,.03,min(e.x,e.y));
 if(k<1.)c=textureLod(pano,vec2(fract(q.x),q.y),max(0.,uLod-1.)).rgb;if(k>0.){vec3 f=textureLod(front,a,uLod).rgb;c=k<1.?mix(c,f,k):f;m=textureLod(mask,a,max(0.,uLod-1.)).r;}
 c=board(c,q);
 if(m>.01){float t=-7.6/d.z;vec2 g=vec2((d.x*t+3.99)/7.98,(5.34-(2.3+d.y*t))/5.34);if(g.y>0.){float l=dot(c,vec3(.2126,.7152,.0722))/.41;vec3 w=textureLod(art,g,max(uLod*.9,GL)).rgb*(.55+.5*l);c=mix(c,w,m);}}
 return c;}
void main(){vec3 d=normalize(vP);vec2 gg=fwidth(vec2(-7.6/min(d.z,-.05)*d.x/7.98*2048.,-7.6/min(d.z,-.05)*d.y/5.34*1370.));GL=clamp(log2(max(gg.x,gg.y))+.25,0.,5.);AL=clamp(log2(fwidth(d.x)+fwidth(d.z)+1e-6)+12.2,0.,3.);vec3 c=tap(d);if(uBlur>0.){vec3 r=normalize(cross(d,vec3(0.,1.,0.)))*uBlur,u=normalize(cross(r,d))*uBlur;c+=tap(normalize(d+r*.92+u*.38))+tap(normalize(d-r*.92-u*.38))+tap(normalize(d+u*.92-r*.38))+tap(normalize(d-u*.92+r*.38))+tap(normalize(d+r*.3+u*.42))+tap(normalize(d-r*.42+u*.3))+tap(normalize(d-r*.3-u*.42))+tap(normalize(d+r*.42-u*.3));c/=9.;}
 c+=uTint*uSky*smoothstep(-.05,.35,d.y)*(1.-smoothstep(.35,.95,d.y));gl_FragColor=vec4(c*uDim,1.);}`;
// falling paper: everything is computed on the graphics chip from the birth time
const CV = `attribute vec3 aP,aV,aC;attribute vec4 aR;uniform float uT;varying vec3 vC;varying float vS;
mat3 rot(vec3 a,float g){float s=sin(g),c=cos(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y-a.z*s,o*a.z*a.x+a.y*s,o*a.x*a.y+a.z*s,o*a.y*a.y+c,o*a.y*a.z-a.x*s,o*a.z*a.x-a.y*s,o*a.y*a.z+a.x*s,o*a.z*a.z+c);}
void main(){float t=uT-aR.x;vec3 p=aP;float al=step(0.,t);if(aR.y>0.){t=mod(max(t,0.),aR.y);}t=max(t,0.);float k=1.7;vec3 v=aV;p+=v*(1.-exp(-k*t))/k;float fall=.95+.35*fract(aR.z*7.);p.y-=fall*max(0.,t-(1.-exp(-k*t))/k);p.x+=sin(t*2.1+aR.z*40.)*.16;p.z+=cos(t*1.7+aR.z*31.)*.13;
 float g=0.;if(p.y<.02){g=1.;p.y=.02;}vec3 ax=normalize(vec3(sin(aR.z*91.),cos(aR.z*57.),sin(aR.z*23.)));mat3 m=rot(ax,g>.5?1.4:t*(4.+6.*fract(aR.z*13.))+aR.z*20.);vec3 q=m*(position*vec3(aR.w,aR.w*1.7,1.));vS=.55+.65*abs((m*vec3(0.,0.,1.)).y)+.2*abs((m*vec3(0.,0.,1.)).z);vC=aC;vec4 e=viewMatrix*vec4(p+q,1.);gl_Position=projectionMatrix*e;if(al<.5||e.z>-1.1)gl_Position=vec4(2.,2.,2.,1.);}`;
const CF = 'varying vec3 vC;varying float vS;void main(){gl_FragColor=vec4(vC*vS,1.);}';
const FV = `attribute vec3 aV,aC;attribute vec2 aR;uniform float uT,uS;uniform vec3 uO;varying vec4 vC;void main(){float t=uT-aR.x;float k=1.5;vec3 p=uO+aV*(1.-exp(-k*t))/k;p.y-=1.1*t*t*.5;float l=clamp(t/aR.y,0.,1.);vC=vec4(aC*(1.+.5*(1.-l)),step(0.,t)*(1.-l)*(1.-l)*(.75+.25*sin(t*37.+aV.x*9.)));vec4 e=viewMatrix*vec4(p,1.);gl_PointSize=uS*(1.2-l*.6)*30./-e.z;gl_Position=projectionMatrix*e;if(t<0.||l>=1.)gl_Position=vec4(2.,2.,2.,1.);}`;
const FF =
  'varying vec4 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=max(0.,1.-d);gl_FragColor=vec4(vC.rgb,vC.a*(a*a*.8+smoothstep(.7,1.,a)*.6));}';
class Pitch extends Press {
  constructor(cv, base, mdir) {
    super(cv, base);
    this.mdir = mdir;
    this.H = HT;
    this.c.position.set(0, HT, 0);
    this.r.toneMappingExposure = 1.02;
    this.bx = [];
    this.tq = null;
  }
  // sheet: 12 boards, two in a row. Every board is four times longer than it is high
  boards(sheet) {
    const D = new Float32Array(1024 * 4);
    if (sheet)
      WALL.forEach((L, k) => {
        let u = k * 6;
        for (let i = 0; i < 1024; i++) {
          const x = i * 4 + 2,
            j = L.findIndex((p, n) => n && x <= p[0]);
          if (j < 1 || x < L[0][0]) continue;
          const a = L[j - 1],
            b = L[j],
            t = (x - a[0]) / (b[0] - a[0]),
            y0 = a[1] + (b[1] - a[1]) * t,
            y1 = a[2] + (b[2] - a[2]) * t;
          u += 1 / (y1 - y0);
          D.set([y0, y1, u, 1], i * 4);
        }
      });
    const d = new T.DataTexture(D, 1024, 1, T.RGBAFormat, T.FloatType);
    d.needsUpdate = true;
    let s = null;
    if (sheet) {
      s = new T.CanvasTexture(sheet);
      s.flipY = false;
      s.generateMipmaps = true;
      s.minFilter = T.LinearMipmapLinearFilter;
      s.anisotropy = 4;
    }
    return [s, d];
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
      this.tex(this.mdir + 'p/body_kn.webp', 0, { up: 1 }),
    ]);
    this.kn = kn;
    this.setClips(cb);
    const a = new T.CanvasTexture(o.art);
    a.flipY = false;
    const [ads, adt] = this.boards(o.ads);
    this.U = {
      ads: { value: ads },
      adt: { value: adt },
      pano: { value: pano },
      front: { value: front },
      mask: { value: mask },
      art: { value: a },
      uBlur: { value: 0 },
      uLod: { value: 0 },
      uDim: { value: 1 },
      uSky: { value: 0 },
      uTint: { value: new V3(...(o.tint || [0.3, 0.4, 0.8])) },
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
    sp.position.set(0, HT, 0);
    sp.renderOrder = -10;
    sp.frustumCulled = false;
    this.s.add(sp);
    this.light(env);
    this.key.position.set(-9, 8, 5);
    this.key.target.position.set(0, 1.6, -5);
    this.key.color.set('#EAF3FF');
    this.kf.position.set(9, 8, 5);
    this.kf.target.position.set(0, 1.6, -5);
    this.kf.color.set('#F2F6FF');
    this.kf.intensity = 1.0;
    this.kb = 2.3;
    this.s.environmentIntensity = 0.62;
    const rim = new T.DirectionalLight('#CFE4FF', 1.5);
    rim.position.set(-6, 7, -16);
    rim.target.position.set(0, 1.5, -5);
    this.s.add(rim, rim.target);
    // the wall hides what flies behind it
    const hd = new T.Mesh(
      new T.PlaneGeometry(7.96, 5.3),
      new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
    );
    hd.position.set(0, 2.65, -7.6);
    hd.renderOrder = -8;
    this.s.add(hd);
    this.sprites();
    this.plinth(o.col || '#1B2430');
  }
  plinth(col) {
    const g = new T.Group(),
      w = new T.MeshStandardMaterial({ color: '#F1F3F6', roughness: 0.35 }),
      d = new T.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.1 }),
      c = (r, h, y, m, r2) => {
        const o = new T.Mesh(new T.CylinderGeometry(r2 || r, r, h, 48), m);
        o.position.y = y;
        g.add(o);
      };
    c(0.27, 0.06, 0.03, w);
    c(0.2, 0.82, 0.46, d, 0.18);
    c(0.25, 0.05, 0.895, w);
    g.position.set(0, 0.7, -4.86);
    this.s.add(g);
    this.pl = g;
    const b = new T.Mesh(this.blobG, this.blobM);
    b.rotation.x = -Math.PI / 2;
    b.position.set(0, 0.706, -4.86);
    b.scale.setScalar(1);
    b.renderOrder = 2;
    this.s.add(b);
    this.plb = b;
  }
  // the cup is a turning picture prepared by the game: frames of one sheet
  cup(img, m, h = 0.74) {
    const t = new T.Texture(img);
    t.colorSpace = T.SRGBColorSpace;
    t.needsUpdate = true;
    t.generateMipmaps = false;
    t.minFilter = T.LinearFilter;
    this.cm_ = m;
    const as = m.w / m.h,
      mt = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { t: { value: t }, f: { value: new T.Vector4(0, 0, 1, 1) }, g: { value: 1 } },
        vertexShader:
          'uniform vec4 f;varying vec2 u;void main(){u=vec2(f.x+uv.x*f.z,f.y+uv.y*f.w);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'uniform sampler2D t;uniform float g;varying vec2 u;void main(){vec4 c=texture2D(t,u);if(c.a<.02)discard;vec3 q=pow(c.rgb/max(c.a,.001),vec3(1./2.2))*g;gl_FragColor=vec4(q,c.a);}',
      });
    const o = new T.Mesh(new T.PlaneGeometry(h * as, h), mt);
    o.renderOrder = 6;
    this.s.add(o);
    this.tq = o;
    this.tqh = h;
    this.tqw = h * as;
    this.ta = 0;
    this.tr = 0;
    return o;
  }
  setCup(x, y, z, a, r) {
    const o = this.tq,
      m = this.cm_;
    if (!o) return;
    o.position.set(x, y + this.tqh * 0.462, z);
    o.lookAt(0, HT, 0);
    o.rotateZ(r || 0);
    if (m.f > 1) {
      const full = m.full || m.n > 1;
      let k = full ? (((((a / TAU) * m.n) % 1) + 1) % 1) * m.f : (Math.sin(a) * 0.5 + 0.5) * (m.f - 1);
      const i = Math.floor(k) % m.f,
        W = m.c * m.w,
        Hh = Math.ceil(m.f / m.c) * m.h;
      o.material.uniforms.f.value.set(
        ((i % m.c) * m.w) / W,
        1 - ((Math.floor(i / m.c) + 1) * m.h) / Hh,
        m.w / W,
        m.h / Hh
      );
    }
  }
  // paper: burst from two guns and a slow rain
  paper(cols, n) {
    const g = new T.InstancedBufferGeometry(),
      q = new T.PlaneGeometry(1, 1);
    g.index = q.index;
    g.setAttribute('position', q.attributes.position);
    const P = [],
      V = [],
      C = [],
      R = [],
      c = new T.Color();
    for (let i = 0; i < n; i++) {
      const gun = i < n * 0.55,
        s = i % 2 ? 1 : -1;
      if (gun) {
        const a = rnd(0.75, 1.35),
          v = rnd(6, 14.5);
        P.push(s * 3.2, 0.3, -4.4);
        V.push(-s * Math.cos(a) * v * rnd(0.35, 1), Math.sin(a) * v, rnd(-2.2, 3.6));
        R.push(rnd(0, 0.28), 0);
      } else {
        P.push(rnd(-7, 7), rnd(6.5, 9.5), rnd(-9, -2.2));
        V.push(rnd(-0.4, 0.4), 0, rnd(-0.3, 0.3));
        R.push(rnd(0.6, 9), 9.5);
      }
      R.push(Math.random(), rnd(0.022, 0.042));
      c.set(cols[i % cols.length]).convertLinearToSRGB();
      C.push(c.r, c.g, c.b);
    }
    for (const [k, a, s] of [
      ['aP', P, 3],
      ['aV', V, 3],
      ['aC', C, 3],
      ['aR', R, 4],
    ])
      g.setAttribute(k, new T.InstancedBufferAttribute(new Float32Array(a), s));
    g.instanceCount = n;
    const m = new T.ShaderMaterial({
      vertexShader: CV,
      fragmentShader: CF + '',
      uniforms: { uT: { value: -1 } },
      side: T.DoubleSide,
    });
    const o = new T.Mesh(g, m);
    o.frustumCulled = false;
    o.renderOrder = 8;
    o.visible = false;
    this.s.add(o);
    this.pp = o;
  }
  boom() {
    if (this.pp) {
      this.pp.visible = true;
      this.pp.material.uniforms.uT.value = 0;
      this.pt = this.time;
    }
    this.flash = 1.6;
    this.shake = 1;
  }
  // salute above the stands
  salute(cols, at) {
    const n = 240,
      o = at || new T.Vector3(rnd(-19, 19), rnd(14, 24), rnd(-32, -26)),
      V = [],
      C = [],
      R = [],
      c = new T.Color(cols[(Math.random() * cols.length) | 0])
        .convertLinearToSRGB()
        .lerp(new T.Color(1, 1, 1), 0.04),
      d = new T.Color('#FFFFFF');
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU,
        u = rnd(-1, 1),
        s = Math.sqrt(1 - u * u),
        v = rnd(8, 12.5);
      V.push(Math.cos(a) * s * v, u * v, Math.sin(a) * s * v);
      const k = Math.random() < 0.2 ? d : c;
      C.push(k.r, k.g, k.b);
      R.push(0, rnd(1.1, 2.1));
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aV', new T.BufferAttribute(new Float32Array(V), 3));
    g.setAttribute('aC', new T.BufferAttribute(new Float32Array(C), 3));
    g.setAttribute('aR', new T.BufferAttribute(new Float32Array(R), 2));
    const m = new T.Points(
      g,
      new T.ShaderMaterial({
        vertexShader: FV,
        fragmentShader: FF,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { uT: { value: 0 }, uO: { value: o }, uS: { value: this.r.domElement.height / 34 } },
      })
    );
    m.frustumCulled = false;
    m.renderOrder = -4;
    this.s.add(m);
    this.bx.push(m);
    this.U.uTint.value.set(c.r, c.g, c.b);
    this.U.uSky.value = 0.13;
  }
  // small flashes of cameras in the stands
  star() {
    const y = (Math.random() < 0.5 ? -1 : 1) * rnd(0.5, 2.4),
      p = rnd(0.0, 0.13),
      d = 30;
    this.pop(Math.sin(y) * d, HT + Math.tan(p) * d, -Math.cos(y) * d, rnd(0.7, 1.5));
  }
  // how high the person can lift the cup
  reachY(m) {
    m.g.updateMatrixWorld(true);
    const a = new V3(),
      b = new V3(),
      c = new V3();
    m.bone.Bip01_L_UpperArm.getWorldPosition(a);
    m.bone.Bip01_L_Forearm.getWorldPosition(b);
    m.bone.Bip01_L_Hand.getWorldPosition(c);
    return a.y + (a.distanceTo(b) + b.distanceTo(c)) + 0.05;
  }
  man(m, x, z, y, up = 0.7) {
    m.fy = up;
    m.at(x, z, y);
    m.g.position.y = up;
    return m;
  }
  fx(dt) {
    for (const b of this.bx) {
      b.material.uniforms.uT.value += dt;
    }
    this.bx = this.bx.filter(b => {
      if (b.material.uniforms.uT.value < 2.2) return true;
      this.s.remove(b);
      b.geometry.dispose();
      b.material.dispose();
      return false;
    });
    this.U.uSky.value *= Math.exp(-dt * 2.4);
    if (this.pp && this.pp.visible) this.pp.material.uniforms.uT.value += dt;
  }
  render(dt) {
    this.fx(dt);
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 1.5);
      const k = this.shake * this.shake * 0.012;
      this.cam.y += rnd(-k, k);
      this.cam.p += rnd(-k, k);
    }
    super.render(dt);
  }
}
export { Pitch };
