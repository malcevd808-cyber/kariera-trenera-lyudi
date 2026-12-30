// Окрестности стадиона для осмотра и пролёта: солнце с тенями, облака, земля, деревья, люди и машины.
// В матч отсюда не попадает ничего, поэтому на его скорость этот файл не влияет.
import * as T from 'three';

const OUT = '\n#include <colorspace_fragment>\n',
  V3 = T.Vector3,
  NOI = `float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
`;

// ---------- солнце ----------
// свет для вида снаружи: день, золотой вечер, ночь, пасмурно
export function sunOf(wx, L) {
  const c = h => {
      const q = new T.Color(h);
      return new V3(q.r, q.g, q.b);
    },
    k = (h, m) => c(h).multiplyScalar(m),
    dull = !!wx.w,
    n = wx.t === 'night';
  if (n) return { sh: 0, dir: new V3(0.45, 1, 0.5).normalize(), sc: k('#c9d8ff', 0.05), sk: k('#454e60', 1.35), gd: k('#2c3340', 0.8), fg: c('#141d2c'), nt: 1, sky: ['#04070e', '#0a1322', '#1a2638'], cl: 0.62, lo: new V3(1, 1, 1), hi: new V3(1, 1, 1), near: 500, far: 2300 };
  if (wx.t === 'dusk')
    return dull
      ? { sh: 0, dir: new V3(-0.7, 0.6, 0.4).normalize(), sc: k('#d8b8a4', 0.22), sk: k('#8b8494', 1.15), gd: k('#5b5752', 0.8), fg: c('#93848a'), nt: 0.65, sky: ['#474c60', '#756f7c', '#a5958f'], cl: 0.2, lo: new V3(1, 1, 1), hi: new V3(1, 1, 1), near: 420, far: 2100 }
      : { sh: 1, dir: new V3(-0.8, 0.44, 0.42).normalize(), sc: k('#ffb066', 1.2), sk: k('#8f9ed0', 0.86), gd: k('#8a705c', 0.7), fg: c('#dfa988'), nt: 0.5, sky: ['#2f4a86', '#a98fa6', '#ffc08a'], cl: 0.56, lo: new V3(0.66, 0.64, 0.86), hi: new V3(1.42, 1.08, 0.78), near: 480, far: 2500 };
  return dull
    ? { sh: 0, dir: new V3(-0.5, 1, 0.42).normalize(), sc: k('#f0f2f4', 0.34), sk: k('#c3cdd6', 1.16), gd: k('#7d7f7a', 0.8), fg: c('#bcc5cb'), nt: wx.w === 'cloud' ? 0 : 0.25, sky: ['#8796a5', '#a4b0ba', '#c6ced3'], cl: 0.16, lo: new V3(1, 1, 1), hi: new V3(1, 1, 1), near: 360, far: 1900 }
    : { sh: 1, dir: new V3(-0.66, 0.92, 0.5).normalize(), sc: k('#fff0d0', 1.24), sk: k('#9dc0ea', 0.82), gd: k('#8f8b74', 0.62), fg: c('#bfd6e8'), nt: 0, sky: ['#2f6fc0', '#76abdf', '#cfe2ef'], cl: 0.5, lo: new V3(0.6, 0.67, 0.84), hi: new V3(1.32, 1.24, 1.08), near: 620, far: 2700 };
}

// ---------- настоящие тени ----------
// карта глубины со стороны солнца. Рисуется один раз на постройку, дальше только читается
export const SHD = `uniform sampler2D tSh;uniform mat4 uSM;uniform float uSR;uniform vec3 uLo,uHi;
float shU(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
float shd(vec3 p,vec3 N){vec4 q=uSM*vec4(p+N*.5,1.);vec3 s=q.xyz*.5+.5;if(s.x<.002||s.x>.998||s.y<.002||s.y>.998||s.z>1.)return 1.;
 vec2 t=s.xy*uSR-.5,f=fract(t);t=(floor(t)+.5)/uSR;float e=1./uSR,z=s.z-.0005;
 vec4 d=vec4(shU(texture2D(tSh,t)),shU(texture2D(tSh,t+vec2(e,0.))),shU(texture2D(tSh,t+vec2(0.,e))),shU(texture2D(tSh,t+vec2(e,e))));
 vec4 c=step(vec4(z),d);return mix(mix(c.x,c.y,f.x),mix(c.z,c.w,f.x),f.y);}
`;
// готовому материалу без расчёта света тень добавляется последним множителем
export const shaded = (fs, p = 'wp') => fs.replace(/void main\s*\(\)\s*\{/, SHD + 'void main(){').replace(/#include <colorspace_fragment>/g, `gl_FragColor.rgb*=mix(uLo,uHi,shd(${p},vec3(0.,1.,0.)));\n#include <colorspace_fragment>`);
export class Sun {
  constructor(S, X) {
    this.S = S;
    this.R = 2048;
    this.W = 340;
    const z = X.dir.clone(),
      x = new V3(0, 1, 0).cross(z).normalize(),
      y = z.clone().cross(x),
      w = this.W,
      H = 620,
      M = new T.Matrix4().set(x.x / w, x.y / w, x.z / w, 0, y.x / w, y.y / w, y.z / w, 0, -z.x / H, -z.y / H, -z.z / H, 0, 0, 0, 0, 1);
    this.rt = new T.WebGLRenderTarget(this.R, this.R, { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true, stencilBuffer: false });
    this.U = { tSh: { value: this.rt.texture }, uSM: { value: M }, uSR: { value: this.R }, uLo: { value: X.lo }, uHi: { value: X.hi } };
  }
  mat(vs = 'void main(){gl_Position=uSM*modelMatrix*vec4(position,1.);}') {
    return new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: { uSM: this.U.uSM },
      vertexShader: 'uniform mat4 uSM;' + vs,
      fragmentShader: 'void main(){vec4 e=fract(vec4(1.,255.,65025.,16581375.)*min(gl_FragCoord.z,.99999));gl_FragColor=e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}',
    });
  }
  bake(L) {
    const s = new T.Scene(),
      r = this.S.r,
      m = [this.mat()],
      c = r.getClearColor(new T.Color()).clone(),
      a = r.getClearAlpha();
    for (const q of L) {
      if (!q || !q.visible) continue;
      let k = m[0];
      if (q.userData.vs) m.push((k = this.mat(q.userData.vs)));
      const o = new T.Mesh(q.geometry, k);
      o.matrixAutoUpdate = false;
      o.matrix.copy(q.matrix);
      o.frustumCulled = false;
      s.add(o);
    }
    r.setRenderTarget(this.rt);
    r.setClearColor(0xffffff, 1);
    r.clear(true, true, false);
    r.render(s, this.S.c);
    r.setRenderTarget(null);
    r.setClearColor(c, a);
    for (const k of m) k.dispose();
  }
  drop() {
    this.rt.dispose();
  }
}

// ---------- небо ----------
export function sky(X, wx) {
  const c = h => ({ value: new T.Color(h) }),
    m = new T.Mesh(
      new T.SphereGeometry(300, 32, 16),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { a: c(X.sky[0]), b: c(X.sky[1]), c: c(X.sky[2]), uS: { value: X.dir }, uSc: { value: X.sc }, uSk: { value: X.sk }, uC: { value: X.cl }, uT: { value: 0 }, uN: { value: wx.t === 'night' ? 1 : 0 }, uD: { value: wx.w ? 1 : 0 } },
        vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `precision highp float;uniform vec3 a,b,c,uS,uSc,uSk;uniform float uC,uT,uN,uD;varying vec3 v;
${NOI}float fb(vec2 p){float s=0.,k=.5;for(int i=0;i<5;i++){s+=k*ns(p);p=p*2.03+vec2(7.1,3.7);k*=.5;}return s;}
void main(){vec3 d=normalize(v);float y=max(d.y,0.);vec3 o=mix(c,b,smoothstep(0.,.2,y));o=mix(o,a,smoothstep(.1,.65,y));
 float s=max(dot(d,uS),0.)*(1.-uN)*(1.-uD);o+=uSc*(smoothstep(.9992,.9997,s)*3.+pow(s,40.)*.22+pow(s,6.)*.1);
 if(uN>.5){vec2 q=vec2(atan(d.z,d.x)*190.,d.y*230.),i=floor(q);float r=h(i);o+=step(.997,r)*smoothstep(.22,.05,length(fract(q)-.5))*smoothstep(.08,.4,d.y)*(.3+.6*h(i+3.));}
 if(d.y>.005){vec2 q=d.xz/(d.y+.16)*1.5+vec2(uT*.006,0.);float f=fb(q),k=smoothstep(uC,uC+.26,f)*smoothstep(.005,.14,d.y);
  float l=clamp(.55+(f-fb(q+uS.xz*.22))*3.2,0.,1.);vec3 e=mix(mix(uSk*.62,c,.35),min(c*.5+uSc*.62,vec3(1.)),l);e=mix(e,mix(uSk*.5,c,.6),max(uN,uD*.7));o=mix(o,e,k*mix(.92,.55,uN));}
 gl_FragColor=vec4(o,1.);${OUT}}`,
      })
    );
  m.renderOrder = -10;
  m.frustumCulled = false;
  m.scale.setScalar(6);
  return m;
}

// ---------- земля ----------
export const groundMat = (U, t, X, o) =>
  new T.ShaderMaterial({
    defines: X.sh ? { SH: 1 } : {},
    uniforms: { ...U, t: { value: t }, uP: { value: new T.Vector2(o.hx, o.hz) }, uSn: { value: o.snow ? 1 : 0 }, uWt: { value: o.wet ? 1 : 0 }, uNr: { value: X.near } },
    vertexShader: 'varying vec3 wp;varying vec2 u;void main(){u=uv;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `precision highp float;uniform sampler2D t;uniform vec3 uS,uSc,uSk,uGd,uFg;uniform vec2 uP;uniform float uNt,uFar,uSn,uWt,uNr;varying vec3 wp;varying vec2 u;
#ifdef SH
${SHD}
#endif
${NOI}float ln(float x,float s,float w){float f=(fract(x/s+.5)-.5)*s,a=fwidth(x)+1e-4;return clamp(.5+(w-abs(f))/a,0.,1.)*min(1.,2.*w/a);}
void main(){bool far=u.x<0.||u.x>1.||u.y<0.||u.y>1.;vec2 q=far?abs(fract(u*1.6)*2.-1.)*.22+.015:u;vec3 o=texture2D(t,q).rgb;
 float D=distance(cameraPosition,wp),mx=max(o.r,max(o.g,o.b)),mn=min(o.r,min(o.g,o.b)),gn=smoothstep(.03,.12,(mx-mn)/mx*step(o.r,o.g)),k=clamp(1.-D/420.,0.,1.);
 float n1=ns(wp.xz*.09),n2=ns(wp.xz*.7),n3=ns(wp.xz*3.1);
 // трава, плитка и асфальт
 float k2=clamp(1.-D/200.,0.,1.),n4=ns(wp.xz*9.);
 // у травы мелкие кочки и пучки вместо крупных размытых пятен
 o*=mix(.86+.24*n1+.1*(n3-.5),.88+.16*n1+.26*(n2-.5)*k+.34*(n3-.5)*k+.3*(n4-.5)*k2,gn);
 float pv=(1.-gn)*step(.22,mx)*step(abs(wp.x),uP.x+6.)*step(abs(wp.z),uP.y+6.);
 vec2 c=floor(wp.xz/vec2(2.4,1.2));o*=mix(1.,(.9+.2*h(c))*(1.-.34*max(ln(wp.x,2.4,.03),ln(wp.z,1.2,.03))),pv*k);
 if(uWt>.5)o*=mix(.62,.85,gn);
 if(uSn>.5)o=mix(o,vec3(.74,.79,.86),clamp(.55+.5*n1+.3*(n2-.5)-(1.-gn)*(mx<.16?.75:.25),0.,.95));
 float d=max(uS.y,0.);
#ifdef SH
 d*=shd(wp,vec3(0.,1.,0.));
#endif
 vec3 b=o;o*=uSc*d+uSk*.66;
 // огни вокруг
 vec2 w=fract(wp.xz/38.)-.5;o+=uNt*b*vec3(1.,.72,.42)*(.08+.62*exp(-dot(w,w)*20.));
 if(uWt>.5){vec3 V=normalize(cameraPosition-wp);float f=pow(1.-max(V.y,0.),4.);o=mix(o,uFg*.9,f*.5*(1.-gn)*(.5+.5*n1));}
 gl_FragColor=vec4(mix(o,uFg,smoothstep(uNr,uFar,D)),1.);${OUT}}`,
  });

// ---------- деревья ----------
const TV = `attribute vec4 aP;attribute vec2 aT;attribute float aK;
vec3 tr(vec3 p){float c=cos(aP.w),s=sin(aP.w);p*=aP.z;p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c);return p+vec3(aP.x,-.1,aP.y);}
`;
export function trees(U, X, L, o) {
  const p = [],
    n = [],
    k = [],
    blob = (x, y, z, r, d) => {
      const g = new T.IcosahedronGeometry(1, d),
        a = g.index ? g.toNonIndexed().attributes.position : g.attributes.position,
        v = new V3();
      for (let i = 0; i < a.count; i++) {
        v.set(a.getX(i), a.getY(i), a.getZ(i));
        const w = 1 + 0.16 * Math.sin(v.x * 5.1 + x * 9) * Math.sin(v.y * 4.3 + y * 7) + 0.08 * Math.sin(v.z * 7.7);
        p.push(x + v.x * r * w, y + v.y * r * w * 0.92, z + v.z * r * w);
        n.push(v.x, v.y, v.z);
        k.push(1);
      }
      g.dispose();
    };
  // высота дерева 1
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * 6.283,
      b = ((i + 1) / 5) * 6.283,
      A = [Math.cos(a) * 0.035, Math.sin(a) * 0.035],
      B = [Math.cos(b) * 0.035, Math.sin(b) * 0.035];
    for (const [q, y] of [[A, 0], [B, 0.45], [B, 0], [A, 0], [A, 0.45], [B, 0.45]]) {
      p.push(q[0], y, q[1]);
      n.push(q[0] * 28, 0, q[1] * 28);
      k.push(0);
    }
  }
  // o.lo: дальние деревья в пять раз проще
  if (o.lo) blob(0, 0.55, 0, 0.42, 0);
  else {
    blob(0, 0.6, 0, 0.36, 1);
    blob(0.2, 0.42, 0.1, 0.23, 0);
    blob(-0.19, 0.45, -0.09, 0.24, 0);
    blob(-0.03, 0.42, 0.21, 0.22, 0);
  }
  const g = new T.InstancedBufferGeometry(),
    a = new Float32Array(L.length * 4),
    t = new Float32Array(L.length * 2);
  L.forEach((q, i) => {
    a.set(q.slice(0, 4), i * 4);
    t.set(q.slice(4, 6), i * 2);
  });
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('aK', new T.Float32BufferAttribute(k, 1));
  g.setAttribute('aP', new T.InstancedBufferAttribute(a, 4));
  g.setAttribute('aT', new T.InstancedBufferAttribute(t, 2));
  g.instanceCount = L.length;
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      defines: X.sh ? { SH: 1 } : {},
      uniforms: { ...U, uSn: { value: o.snow ? 1 : 0 }, uNr: { value: X.near } },
      vertexShader: `${TV}varying vec3 wp,n;varying vec3 c;void main(){wp=tr(position);float C=cos(aP.w),S=sin(aP.w);n=vec3(normal.x*C-normal.z*S,normal.y,normal.x*S+normal.z*C);c=vec3(aK,aT);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `precision highp float;uniform vec3 uS,uSc,uSk,uGd,uFg;uniform float uNt,uFar,uSn,uNr;varying vec3 wp,n,c;
#ifdef SH
${SHD}
#endif
${NOI}void main(){vec3 N=normalize(n);float D=distance(cameraPosition,wp),k=clamp(1.-D/260.,0.,1.);
 float f=ns(wp.xz*2.6+wp.y*3.1)*.6+ns(wp.zx*6.+wp.y*5.3)*.4;
 vec3 g=mix(mix(vec3(.05,.105,.03),vec3(.13,.17,.045),c.y),vec3(.2,.14,.05),step(.9,c.z)*.7);
 vec3 o=c.x<.5?vec3(.07,.05,.035):g*mix(.95,.45+1.1*f,k);
 if(uSn>.5)o=mix(o,vec3(.7,.75,.82),c.x*smoothstep(.05,.7,N.y+f*.5-.25)*.85);
 float d=max(dot(N,uS)*.8+.2,0.);
#ifdef SH
 d*=mix(.45,1.,shd(wp,N*1.6));
#endif
 vec3 l=uSc*d+mix(uGd*.7,uSk*.72,.5+.5*N.y);l+=uNt*vec3(.5,.36,.2)*exp(-wp.y/5.)*.7;
 gl_FragColor=vec4(mix(o*l,uFg,smoothstep(uNr,uFar,D)),1.);${OUT}}`,
    })
  );
  m.userData.vs = `${TV}void main(){gl_Position=uSM*vec4(tr(position),1.);}`;
  m.frustumCulled = false;
  m.renderOrder = -7;
  return m;
}

// ---------- город: кварталы между улицами ----------
const lerp2 = (a, b, t) => a + (b - a) * t;
// один план и для рисунка земли, и для домов. o: { V, H улицы, mid половина квартала со стадионом, small, brit, free(x, z, e), infill места у площади }
const BR = ['#8d5342', '#9a6450', '#7b4a3c', '#a8765d'],
  LG = ['#c4bfb4', '#a4aab0', '#d3ccbd', '#8d959c', '#b8a68e'],
  RF = ['#5a4f4c', '#6b4a40', '#4c5054', '#7a5a4a'],
  FLAT = ['#6d6f70', '#7d7a72', '#5b5f63'];
export function town(R, o) {
  const L = [],
    lanes = [],
    pick = q => q[(R() * q.length) | 0],
    add = (x0, z0, x1, z1, near) => {
      const x = (x0 + x1) / 2,
        z = (z0 + z1) / 2,
        ok = [[x, z], [x0, z0], [x1, z0], [x0, z1], [x1, z1]].filter(q => o.free(q[0], q[1], 1)).length;
      if (ok < 2) return;
      const d = Math.hypot(x, z),
        w = x1 - x0,
        g = z1 - z0,
        q = R();
      let k;
      if (ok < 5 || w < 26 || g < 26) k = 'green';
      else if (near) k = q < 0.4 ? 'park' : q < 0.7 ? 'shop' : 'block';
      else if (o.small) k = q < 0.5 ? 'villa' : q < 0.72 ? 'row' : q < 0.84 ? 'park' : q < 0.92 ? 'pitch' : 'block';
      else if (o.brit) k = q < 0.46 ? 'row' : q < 0.62 ? 'block' : q < 0.7 ? 'villa' : q < 0.79 ? 'slab' : q < 0.86 ? 'park' : q < 0.9 ? 'pitch' : q < 0.96 || d < 320 ? 'shop' : 'tower';
      else k = q < 0.46 ? 'block' : q < 0.62 ? 'slab' : q < 0.7 ? 'row' : q < 0.79 ? 'park' : q < 0.83 ? 'pitch' : q < 0.92 || d < 320 ? 'shop' : 'tower';
      L.push({ k, x0, z0, x1, z1, x, z, w, g, d, s: R() });
    };
  for (let i = 0; i < o.V.length - 1; i++)
    for (let j = 0; j < o.H.length - 1; j++) {
      const a = o.V[i] + 9.5,
        b = o.V[i + 1] - 9.5,
        c = o.H[j] + 9.5,
        e = o.H[j + 1] - 9.5;
      if (a < o.mid && b > -o.mid && c < o.mid && e > -o.mid) continue;
      const n = Math.max(1, Math.round((b - a) / 64)),
        m = Math.max(1, Math.round((e - c) / 64)),
        W = (b - a + 8) / n,
        G = (e - c + 8) / m;
      for (let u = 1; u < n; u++) lanes.push([a + u * W - 4, c - 5, a + u * W - 4, e + 5]);
      for (let v = 1; v < m; v++) lanes.push([a - 5, c + v * G - 4, b + 5, c + v * G - 4]);
      for (let u = 0; u < n; u++) for (let v = 0; v < m; v++) add(a + u * W, c + v * G, a + (u + 1) * W - 8, c + (v + 1) * G - 8);
    }
  for (const q of o.infill || []) if (q[2] - q[0] > 18 && q[3] - q[1] > 18) add(...q, 1);
  const B = [], // дома: x, z, ширина, глубина, высота, цвет стен, материал, цвет крыши, двускатная вдоль x 1 или z 2
    TR = [], // деревья
    CR = [], // машины во дворах
    D = [], // рисунок земли: [цвет, x0, z0, x1, z1]
    LN = []; // тонкие линии
  const tr = (x, z, h) => o.free(x, z, -4) && TR.push([x, z, h || 6 + R() * 5, R() * 6.3, R(), R()]);
  for (const l of L) {
    const { x0, z0, x1, z1, x, z, w, g, d } = l,
      lawn = pick(['#5f8040', '#688a47', '#587a3c', '#6d8a50']),
      box = (...q) => B.push(q);
    D.push(['#aaa79c', x0 - 1.6, z0 - 1.6, x1 + 1.6, z1 + 1.6], [lawn, x0, z0, x1, z1]);
    if (l.k === 'row') {
      // два ряда домов спинами друг к другу, между ними сады с дорожками и сараями
      const n = Math.max(3, Math.floor((w - 4) / 7.4)),
        W = (w - 4) / n;
      for (const e of [-1, 1]) {
        const zz = e < 0 ? z0 + 8.6 : z1 - 8.6,
          c = pick(BR),
          rf = pick(RF);
        D.push(['#b3aea2', x0, e < 0 ? z0 : z1 - 3.6, x1, e < 0 ? z0 + 3.6 : z1]);
        for (let i = 0; i < n; ) {
          const m = Math.min(n - i, 1 + ((R() * 3) | 0)),
            c1 = R() < 0.25 ? pick(BR) : R() < 0.1 ? '#d9d3c4' : c;
          box(x0 + 2 + (i + m / 2) * W, zz, m * W, 9.2, 5.6 + R() * 0.8, c1, 4, rf, 1);
          i += m;
        }
        for (let i = 0; i < n; i++) {
          const a = x0 + 2 + i * W,
            y0 = e < 0 ? z0 + 13.6 : z + 0.5,
            y1 = e < 0 ? z - 0.5 : z1 - 13.6;
          D.push([pick(['#5d7f3e', '#6f8f4a', '#7a8a55', '#66843f', '#8c8466']), a + 0.4, y0, a + W - 0.4, y1]);
          if (R() < 0.5) D.push(['#9c9484', a + 0.6, e < 0 ? y0 : y1 - 4, a + W - 0.6, e < 0 ? y0 + 4 : y1]);
          LN.push(['#3f5a2c', a, y0, a, y1]);
          if (R() < 0.3) box(a + W / 2, e < 0 ? y1 - 2 : y0 + 2, 2.6, 2.2, 2.2, pick(['#6b5a46', '#7c7a74', '#59664f']), 0, '#4d4a46');
          else if (R() < 0.45) tr(a + W * R(), lerp2(y0, y1, 0.3 + R() * 0.6), 4 + R() * 3.5);
        }
      }
      LN.push(['#3f5a2c', x0, z, x1, z]);
    } else if (l.k === 'villa') {
      // отдельные дома в садах
      const n = Math.max(2, Math.round(w / 21)),
        m = Math.max(2, Math.round(g / 25));
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          const a = x0 + ((i + 0.5) * w) / n,
            b = z0 + ((j + 0.5) * g) / m;
          D.push([pick(['#5d7f3e', '#6f8f4a', '#66843f', '#7b9152']), a - w / n / 2 + 0.6, b - g / m / 2 + 0.6, a + w / n / 2 - 0.6, b + g / m / 2 - 0.6]);
          LN.push(['#3b552a', a - w / n / 2, b - g / m / 2, a - w / n / 2, b + g / m / 2], ['#3b552a', a - w / n / 2, b - g / m / 2, a + w / n / 2, b - g / m / 2]);
          D.push(['#a8a294', a - 1.4, j ? b : b - g / m / 2, a + 1.4, j ? b + g / m / 2 : b]);
          box(a + (R() - 0.5) * 3, b, 9 + R() * 3, 8 + R() * 2, 4.4 + R() * 2, pick(['#e0dac8', '#d8cbb2', '#c9b79c', ...BR]), 4, pick(['#8a4f3c', '#7a5a4a', '#5a4f4c', '#4c5054']), 1 + ((R() * 2) | 0));
          for (let t = 0; t < 2; t++) tr(a + (R() < 0.5 ? -1 : 1) * (7 + R() * 2), b + (R() - 0.5) * (g / m - 4), 4.5 + R() * 4);
        }
    } else if (l.k === 'block') {
      // дома по краю квартала, внутри зелёный двор
      const D1 = 11,
        n = Math.max(1, Math.round(w / 30)),
        m = Math.max(1, Math.round((g - D1 * 2) / 28)),
        h0 = l.d < 330 ? 11 + R() * 7 : 13 + R() * 14,
        gap = (R() * (n * 2 + m * 2)) | 0,
        u = pick([4, 4, 4, 1, 2]);
      let q = 0;
      D.push(['#b5b1a6', x0, z0, x1, z1], [lawn, x0 + D1 + 4, z0 + D1 + 4, x1 - D1 - 4, z1 - D1 - 4]);
      LN.push(['#c9c3b2', x0 + D1 + 4, z0 + D1 + 4, x1 - D1 - 4, z1 - D1 - 4], ['#c9c3b2', x1 - D1 - 4, z0 + D1 + 4, x0 + D1 + 4, z1 - D1 - 4]);
      for (const e of [-1, 1])
        for (let i = 0; i < n; i++) if (q++ !== gap) box(x0 + ((i + 0.5) * w) / n, e < 0 ? z0 + D1 / 2 + 1 : z1 - D1 / 2 - 1, w / n, D1, h0 + ((R() * 3) | 0) * 3.2, R() < 0.55 ? pick(BR) : pick(LG), u, pick(FLAT));
      for (const e of [-1, 1])
        for (let i = 0; i < m; i++) if (q++ !== gap) box(e < 0 ? x0 + D1 / 2 + 0.5 : x1 - D1 / 2 - 0.5, z0 + D1 + 1 + ((i + 0.5) * (g - D1 * 2 - 2)) / m, D1, (g - D1 * 2 - 2) / m, h0 + ((R() * 3) | 0) * 3.2, R() < 0.55 ? pick(BR) : pick(LG), u, pick(FLAT));
      if (w > 44 && g > 44) for (let i = 0; i < 6; i++) tr(lerp2(x0 + 17, x1 - 17, R()), lerp2(z0 + 17, z1 - 17, R()), 6 + R() * 4);
    } else if (l.k === 'slab') {
      // высокие дома рядами, между ними газоны и стоянка
      const n = Math.max(2, Math.floor(g / 27)),
        h = 14 + ((R() * 5) | 0) * 3.2,
        c = pick(LG);
      for (let i = 0; i < n; i++) {
        const b = z0 + ((i + 0.35) * g) / n;
        box(x, b, w - 10, 12, h + ((R() * 2) | 0) * 3.2, R() < 0.7 ? c : pick(BR), 4, pick(FLAT));
        D.push(['#6b6e70', x0 + 4, b + 9.5, x1 - 4, b + 15]);
        for (let a = x0 + 6; a < x1 - 6; a += 2.9) if (R() < 0.5) CR.push([a, b + 12.2]);
        for (let t = 0; t < 4; t++) tr(x0 + 4 + R() * (w - 8), b - 9, 6 + R() * 4);
      }
    } else if (l.k === 'tower') {
      const c = pick(['#8fa3b5', '#7d8c99', '#a9b2b8', '#6f8291']),
        t = 17 + R() * 8;
      D.push(['#b9b5aa', x0, z0, x1, z1], [lawn, x0 + 3, z1 - 16, x1 - 3, z1 - 3]);
      box(x, z - 5, w - 16, g - 28, 6 + R() * 4, pick(LG), 2, pick(FLAT));
      box(x + (R() - 0.5) * 14, z - 6, t, t, 38 + R() * 52, c, R() < 0.7 ? 2 : 4, '#5b6166');
      for (let i = 0; i < 5; i++) tr(x0 + 6 + (i * (w - 12)) / 4, z1 - 9, 6 + R() * 2);
    } else if (l.k === 'shop') {
      // магазины и мастерские: большие низкие крыши и стоянка
      D.push(['#a5a298', x0, z0, x1, z1], ['#5b5f63', x0 + 3, z1 - 21, x1 - 3, z1 - 3]);
      const c = pick(['#c9ccce', '#a9b1b6', '#b9ab95', '#8f5f4c']),
        h = 6 + R() * 5;
      if (R() < 0.5) box(x, z0 + (g - 24) / 2 + 1, w - 6, g - 27, h, c, 3, pick(['#a7acae', '#7f8588', '#8d8a82']));
      else for (const e of [-1, 1]) box(x + (e * w) / 4, z0 + (g - 24) / 2 + 1, w / 2 - 5, g - 27, h + R() * 3, e < 0 ? c : pick(LG), 3, pick(['#a7acae', '#7f8588', '#8d8a82']), R() < 0.4 ? 2 : 0);
      for (const b of [z1 - 17.5, z1 - 6.5]) for (let a = x0 + 6; a < x1 - 5; a += 2.9) if (R() < 0.62) CR.push([a, b]);
      LN.push(['#d9d9d2', x0 + 5, z1 - 12, x1 - 5, z1 - 12]);
    } else if (l.k === 'pitch') {
      // поле для своих: в городе, где любят футбол, такие в каждом районе
      const a = Math.min(w / 2 - 4, 27),
        b = Math.min(g / 2 - 8, 17);
      for (let i = 0; i < 8; i++) D.push([i % 2 ? '#4f8f3c' : '#5b9b45', x - a + (i * a) / 4, z - b, x - a + ((i + 1) * a) / 4, z + b]);
      for (const q of [[-a, -b, a, -b], [-a, b, a, b], [-a, -b, -a, b], [a, -b, a, b], [0, -b, 0, b], [-a, -7, -a + 7, -7], [-a, 7, -a + 7, 7], [-a + 7, -7, -a + 7, 7], [a, -7, a - 7, -7], [a, 7, a - 7, 7], [a - 7, -7, a - 7, 7]]) LN.push(['#f1f1ea', x + q[0], z + q[1], x + q[2], z + q[3]]);
      box(x, z0 + 4, 20, 5, 3.4, '#b8a68e', 1, '#6d6f70');
      for (let i = 0; i < 12; i++) tr(x0 + (i % 2 ? 2 : w - 2), z0 + 3 + ((i >> 1) * (g - 6)) / 5, 6 + R() * 4);
    } else {
      // парк или просто зелень
      LN.push(['#c6bfa9', x0, z0 + g * l.s, x1, z1 - g * l.s * 0.8, 1], ['#c6bfa9', x0 + w * 0.3, z0, x1 - w * 0.25, z1, 1]);
      if (l.k === 'park' && w > 40 && l.s < 0.45) D.push(['#b9b2a0', x - 12, z - 9, x + 12, z + 9], ['#3d6f8a', x - 10.6, z - 7.6, x + 10.6, z + 7.6]);
      else if (l.k === 'park' && l.s > 0.75) D.push(['#a55c42', x - 9, z - 15, x + 9, z + 15], ['#3f6f9a', x - 7, z - 12.6, x + 7, z + 12.6]);
      for (let i = 0, n = ((w * g) / 170) | 0; i < n; i++) tr(x0 + 2 + R() * (w - 4), z0 + 2 + R() * (g - 4), 6 + R() * 6);
    }
  }
  return { L, lanes, B, TR, CR, D, LN, FT: [] };
}
// дома квартала в сетку. m упростить дальние
export function houses(sk, B, R, plain) {
  for (const [x, z, w, g, h, c, k, rf, gb] of B) {
    if (gb) {
      const X = gb === 1 ? w / 2 : g / 2, // половина вдоль конька
        Z = gb === 1 ? g / 2 : w / 2,
        t = Z * 0.72,
        q = (a, y, b) => (gb === 1 ? [x + a, y, z + b] : [x + b, y, z - a]);
      sk.box(x, 0, z, w, h, g, c, k);
      sk.quad(q(-X, h, Z + 0.3), q(X, h, Z + 0.3), q(X, h + t, 0), q(-X, h + t, 0), rf, 7);
      sk.quad(q(X, h, -Z - 0.3), q(-X, h, -Z - 0.3), q(-X, h + t, 0), q(X, h + t, 0), rf, 7);
      sk.quad(q(X, h, Z), q(X, h, -Z), q(X, h + t, 0), q(X, h + t, 0), c, 4);
      sk.quad(q(-X, h, -Z), q(-X, h, Z), q(-X, h + t, 0), q(-X, h + t, 0), c, 4);
      if (!plain && R() < 0.75) sk.box(...q(X * 0.8, h + t * 0.45, 0.6), 0.9, t * 0.55 + 1.3, 1.1, '#7b4a3c');
      continue;
    }
    sk.box(x, 0, z, w, h, g, c, k, 0, rf);
    if (plain || h < 5) continue;
    sk.box(x, h, z, w - 1.4, 0.5, g - 1.4, '#8c8d8a', 0, 0, rf);
    if (w > 14 && g > 14) for (let i = 0; i < 3; i++) sk.box(x + (R() - 0.5) * w * 0.6, h + 0.4, z + (R() - 0.5) * g * 0.6, 2 + R() * 3, 1.4 + R(), 2 + R() * 2, '#9a9c9c', 1);
    else if (h > 9) sk.box(x + (R() - 0.5) * w * 0.4, h + 0.5, z + (R() - 0.5) * g * 0.4, 3.6, 2.4, 3.6, '#9a9c9c', 1);
    if (h > 40) sk.box(x, h + 0.5, z, w * 0.55, 4.5, g * 0.55, '#8d959c', 1);
  }
}
// дальний город: рисунок земли там отражает юго-западный угол карты, и дома стоят по нему же
export function outskirts(sk, T_, R, SZ, o) {
  const K = 1.6,
    A = 0.22,
    E = 0.015,
    lo = (E - 0.5) * SZ,
    hi = (E + A - 0.5) * SZ,
    B = T_.B.filter(b => b[0] > lo + 6 && b[0] < hi - 6 && b[1] > lo + 6 && b[1] < hi - 6 && b[4] > 3.5),
    TR = T_.TR.filter((t, i) => i % 3 === 0 && t[0] > lo && t[0] < hi && t[1] > lo && t[1] < hi),
    m = 1 / (A * 2 * K),
    f = (x, n, e) => ((n + (1 + (e * ((x + SZ / 2) / SZ - E)) / A) / 2) / K - 0.5) * SZ,
    far = [],
    town_ = R() * 6.28;
  for (let i = -3; i <= 4; i++)
    for (let j = -3; j <= 4; j++)
      for (const e of [-1, 1])
        for (const u of [-1, 1]) {
          for (const b of B) {
            const x = f(b[0], i, e),
              z = f(b[1], j, u),
              d = Math.hypot(x, z);
            if (Math.max(Math.abs(x), Math.abs(z)) < SZ / 2 + 14 || d > 1230 || o.wet(x, z, 20) || (o.rz && z > o.rz - 16 && z < o.rz + 36)) continue;
            const c = Math.cos(Math.atan2(z, x) - town_),
              up = c > 0.72 && d > 640 && b[2] * b[3] > 150 && R() < 0.4 * (o.small ? 0.2 : 1);
            far.push([x, z, b[2] * m, b[3] * m, up ? 34 + R() * 70 : b[4] * (0.9 + R() * 0.4), up ? '#8fa3b5' : b[5], up && R() < 0.6 ? 2 : b[6], b[7]]);
          }
          for (const t of TR) {
            const x = f(t[0], i, e),
              z = f(t[1], j, u);
            if (Math.max(Math.abs(x), Math.abs(z)) > SZ / 2 + 8 && Math.hypot(x, z) < 900 && !o.wet(x, z, 4)) T_.FT.push([x, z, t[2] * 1.3, t[3], t[4], t[5]]);
          }
        }
  houses(sk, far, R, 1);
  return far.length;
}

// ---------- люди и машины: идут по прямым, место считает видеокарта ----------
// L: [x, z, dx, dz, длина, начало, скорость, подпрыгивание, r, g, b]
const box = (P, x, y, z, w, h, d, c, k) => {
  const a = w / 2,
    e = d / 2,
    v = [[x - a, z + e], [x + a, z + e], [x + a, z - e], [x - a, z - e]],
    q = (A, B, C, D, n) => {
      for (const i of [A, B, C, A, C, D]) {
        P.p.push(...i);
        P.n.push(...n);
        P.c.push(...c, k);
      }
    };
  for (let i = 0; i < 4; i++) {
    const s = v[i],
      t = v[(i + 1) % 4],
      nx = [0, 1, 0, -1][i],
      nz = [1, 0, -1, 0][i];
    q([s[0], y, s[1]], [t[0], y, t[1]], [t[0], y + h, t[1]], [s[0], y + h, s[1]], [nx, 0, nz]);
  }
  q([v[0][0], y + h, v[0][1]], [v[1][0], y + h, v[1][1]], [v[2][0], y + h, v[2][1]], [v[3][0], y + h, v[3][1]], [0, 1, 0]);
};
// вид 0 свой цвет, 1 цвет из списка, 2 фары, 3 огни сзади
const SHAPE = {
  man: P => {
    box(P, 0, 0, 0, 0.34, 0.86, 0.26, [0.035, 0.045, 0.075], 0);
    box(P, 0, 0.84, 0, 0.5, 0.66, 0.3, [1, 1, 1], 1);
    box(P, 0, 1.52, 0, 0.22, 0.25, 0.22, [0.45, 0.27, 0.18], 0);
  },
  car: P => {
    box(P, 0, 0.3, 0, 1.8, 0.62, 4.3, [1, 1, 1], 1);
    box(P, 0, 0.92, -0.25, 1.56, 0.5, 2.2, [0.02, 0.03, 0.04], 0);
    box(P, 0, 0.52, 2.12, 1.6, 0.2, 0.12, [1, 0.95, 0.8], 2);
    box(P, 0, 0.56, -2.12, 1.6, 0.18, 0.12, [0.9, 0.05, 0.03], 3);
  },
  bus: P => {
    box(P, 0, 0.35, 0, 2.5, 2.9, 11.5, [1, 1, 1], 1);
    box(P, 0, 1.6, 0.05, 2.54, 1.05, 11.2, [0.02, 0.03, 0.04], 0);
    box(P, 0, 0.6, 5.72, 2.1, 0.25, 0.12, [1, 0.95, 0.8], 2);
    box(P, 0, 0.7, -5.72, 2.1, 0.25, 0.12, [0.9, 0.05, 0.03], 3);
  },
};
export function movers(U, X, kind, L) {
  const P = { p: [], n: [], c: [] };
  SHAPE[kind](P);
  const g = new T.InstancedBufferGeometry(),
    put = (n, j) => {
      const a = new Float32Array(L.length * n);
      L.forEach((q, i) => a.set(q.slice(j, j + n), i * n));
      return new T.InstancedBufferAttribute(a, n);
    };
  g.setAttribute('position', new T.Float32BufferAttribute(P.p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(P.n, 3));
  g.setAttribute('aC', new T.Float32BufferAttribute(P.c, 4));
  g.setAttribute('aA', put(4, 0));
  g.setAttribute('aB', put(4, 4));
  g.setAttribute('aT', put(3, 8));
  g.instanceCount = L.length;
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      defines: X.sh ? { SH: 1 } : {},
      uniforms: { ...U, uT: { value: 0 }, uNr: { value: X.near } },
      vertexShader: `attribute vec4 aC,aA,aB;attribute vec3 aT;uniform float uT;varying vec3 wp,n;varying vec4 c;void main(){
 float t=mod(aB.y+uT*aB.z,aB.x),e=min(1.,min(t,aB.x-t)*1.4);vec2 d=aA.zw;vec3 p=position*(aB.z>0.?e:1.);
 p.y+=abs(sin(uT*7.+aB.y*9.))*aB.w;vec2 o=aA.xy+d*t;
 wp=vec3(o.x+p.x*d.y+p.z*d.x,p.y,o.y-p.x*d.x+p.z*d.y);n=vec3(normal.x*d.y+normal.z*d.x,normal.y,-normal.x*d.x+normal.z*d.y);
 c=vec4(aC.a==1.?aT:aC.rgb,aC.a);gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`,
      fragmentShader: `precision highp float;uniform vec3 uS,uSc,uSk,uGd,uFg;uniform float uNt,uFar,uNr;varying vec3 wp,n;varying vec4 c;
#ifdef SH
${SHD}
#endif
void main(){vec3 N=normalize(n);float d=max(dot(N,uS),0.);
#ifdef SH
 d*=shd(wp,vec3(0.,1.,0.));
#endif
 vec3 l=uSc*d+mix(uGd,uSk*.72,.5+.5*N.y)+uNt*vec3(.5,.38,.24)*.8;vec3 o=c.rgb*l;if(c.a>1.5)o=c.rgb*(.3+uNt*(c.a>2.5?1.1:2.2));
 gl_FragColor=vec4(mix(o,uFg,smoothstep(uNr,uFar,distance(cameraPosition,wp))),1.);${OUT}}`,
    })
  );
  m.frustumCulled = false;
  m.renderOrder = -6;
  return m;
}
// холмы по краю земли, чтобы город не обрывался
export function hills(U, X, R) {
  const p = [],
    ix = [],
    N = 96;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * 6.2832,
      h = 26 + 40 * Math.abs(Math.sin(a * 3 + R) * Math.sin(a * 7.3 + R * 2)) + 14 * Math.sin(a * 17 + R);
    p.push(Math.cos(a) * 1650, -4, Math.sin(a) * 1650, Math.cos(a) * 1780, Math.max(8, h), Math.sin(a) * 1780);
    if (i < N) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(ix);
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      side: T.DoubleSide,
      uniforms: U,
      vertexShader: 'void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 uSk,uSc,uFg;void main(){gl_FragColor=vec4(mix(vec3(.12,.17,.13)*(uSk+uSc*.5),uFg,.62),1.);${OUT}}`,
    })
  );
  m.frustumCulled = false;
  m.renderOrder = -9;
  return m;
}
// зарево над чашей вечером
export function glow(X, h, r) {
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { uK: { value: X.nt } },
      vertexShader: `varying vec2 q;varying float up;void main(){q=position.xy*2.;vec4 e=viewMatrix*vec4(0.,${h.toFixed(1)},0.,1.);e.xy+=position.xy*vec2(${(r * 4.2).toFixed(1)},${(r * 2.4).toFixed(1)});e.z-=${(r * 1.1).toFixed(1)};up=1.-smoothstep(.3,.75,normalize(cameraPosition).y);gl_Position=projectionMatrix*e;}`,
      fragmentShader: `precision highp float;uniform float uK;varying vec2 q;varying float up;void main(){float d=length(q);gl_FragColor=vec4(vec3(.62,.75,1.)*pow(max(0.,1.-d),2.4)*smoothstep(-.02,.4,q.y)*1.5*.26*uK*up,1.);${OUT}}`,
    })
  );
  m.frustumCulled = false;
  m.renderOrder = 8;
  return m;
}
