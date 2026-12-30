// Г4. Стадион матча: пять видов по вместимости. Всё рисуется кодом, картинок со стороны нет.
// 1 маленький с одной трибуной, 2 скромный из четырёх трибун, 3 средний, 4 большой, 5 огромный.
import * as T from 'three';
import { raise, rise, crane, tentMat, pt, SKIN_VS, SKIN_FS } from './stad.plan.js';
import { shaded } from './stad.world.js';

const OUT = '\n#include <colorspace_fragment>\n',
  V3 = T.Vector3,
  lerp = (a, b, t) => a + (b - a) * t;
export const kindOf = cap => (!(cap > 0) ? 4 : cap < 8000 ? 1 : cap < 20000 ? 2 : cap < 40000 ? 3 : cap < 70000 ? 4 : 5);

// ---------- геометрия ----------
// путь: точки [x, z, наружу x, наружу z, длина от начала]
const line = (x0, z0, x1, z1, nx, nz, l0 = 0, k = 8) =>
  Array.from({ length: k + 1 }, (_, i) => [lerp(x0, x1, i / k), lerp(z0, z1, i / k), nx, nz, l0 + (Math.hypot(x1 - x0, z1 - z0) * i) / k]);
// ленты вдоль путей одним куском: L = [[путь, строки [d0,y0,d1,y1,номер], растягивать ли к наружному краю]]
const ribbon = L => {
  const p = [],
    u = [],
    r = [],
    ix = [];
  for (const [P, rows, wide = 1] of L)
    rows.forEach((R, k) => {
      const b = p.length / 3,
        m = wide ? 1 + R[0] / 90 : 1;
      for (const q of P) {
        if (q.length > 5) p.push(...pt(q, R[0], R[1]), ...pt(q, R[2], R[3]));
        else p.push(q[0] + q[2] * R[0], R[1], q[1] + q[3] * R[0], q[0] + q[2] * R[2], R[3], q[1] + q[3] * R[2]);
        u.push(q[4] * m, 0, q[4] * m, 1);
        r.push(k, R[4] || 0, k, R[4] || 0);
      }
      for (let i = 0; i < P.length - 1; i++) {
        const a = b + i * 2;
        ix.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    });
  return geo(p, u, r, ix);
};
const geo = (p, u, r, ix) => {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  if (r) g.setAttribute('aR', new T.Float32BufferAttribute(r, 2));
  g.setIndex(ix);
  return g;
};
// бруски и щиты без теней одним куском
class Solid {
  constructor() {
    this.p = [];
    this.u = [];
    this.i = [];
  }
  quad(a, b, c, d) {
    const n = this.p.length / 3;
    this.p.push(...a, ...b, ...c, ...d);
    this.u.push(0, 0, 1, 0, 1, 1, 0, 1);
    this.i.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  box(x, z, w, d, y0, y1) {
    const a = w / 2,
      b = d / 2,
      c = [[x - a, z - b], [x + a, z - b], [x + a, z + b], [x - a, z + b]];
    for (let k = 0; k < 4; k++) {
      const p = c[k],
        q = c[(k + 1) % 4];
      this.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]);
    }
  }
  done() {
    return geo(this.p, this.u, null, this.i);
  }
}
const tier = (n, d0, y0, dd, dy, k0) =>
  Array.from({ length: n }, (_, i) => {
    const d = d0 + i * dd,
      y = y0 + i * dy;
    return { man: [d, y - 0.12, d + 0.02, y + 1.43, k0 + i], seat: [d, y - 0.1, d + dd, y + dy - 0.1, k0 + i] };
  });

// ---------- шейдеры ----------
const VS = 'attribute vec2 aR;varying vec2 u,r;varying vec3 wp;void main(){u=uv;r=aR;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
// кресла цвета клуба, между секторами ступени
const SEAT_FS = `precision highp float;uniform vec3 uA,c1,c2;uniform float uSnow;varying vec2 u,r;varying vec3 wp;
void main(){float x=u.x/.56,f=fract(x),a=clamp(fwidth(x)*1.2,.02,1.);
 float sec=mod(u.x,21.),n=floor(u.x/21.);
 vec3 k=mod(n,5.)==2.&&mod(r.x,6.)<2.?c2:c1;k=mix(k,vec3(dot(k,vec3(.33))),.12)*.62+.012;
 float g=mix(smoothstep(0.,.1+a,min(f,1.-f)),.8,clamp(a*1.6-.4,0.,1.));
 float back=smoothstep(.42,.5,u.y);
 vec3 o=mix(vec3(.05,.055,.062),k*(.55+.45*u.y),back*g);
 o=mix(o,vec3(.82,.86,.92)*.7,uSnow*back*.35);
 if(sec<1.3)o=vec3(.1,.105,.11)*(.7+.5*step(.5,u.y));
 gl_FragColor=vec4(o*uA*mix(1.,.8,step(40.,r.y)),1.);${OUT}}`;
// проходы под трибуну: тёмный проём в три ряда на каждой лестнице
const VOM = 'abs(sec-.65)<1.7&&r.x>4.5&&r.x<8.5&&r.y<90.';
// то же, но с надписью из кресел другого цвета
const SEAT2_FS = SEAT_FS.replace('if(sec<1.3)', `if(${VOM})o=mix(vec3(.17,.175,.18),vec3(.012),step(abs(sec-.65),1.25)*step(r.x,7.5));else if(sec<1.3)`).replace('uniform float uSnow;', 'uniform float uSnow;uniform sampler2D tL;')
  .replace('mod(n,5.)==2.&&mod(r.x,6.)<2.?c2:c1;', 'mod(n,2.)<1.?c1*.9:c1;')
  .replace('float back=', `if(r.y<39.){float y=(r.x-4.)/15.;vec2 q=vec2(-1.);if(wp.z<-44.&&abs(wp.x)<44.)q=vec2((wp.x+44.)/88.,.5+.5*y);else if(wp.x<-60.&&abs(wp.z)<34.)q=vec2((34.-wp.z)/68.,.5*y);
  else if(wp.x>60.&&abs(wp.z)<34.)q=vec2((wp.z+34.)/68.,.5*y);
  if(y>0.&&y<1.&&q.x>=0.){float w=texture2D(tL,q).r;vec3 e=distance(c1,c2)<.3?vec3(dot(c1,vec3(.33))>.3?.03:.85):c2;k=mix(k,e*.78,smoothstep(.35,.65,w));}}
 float back=`);
const LTU = 'precision highp float;uniform vec3 uA,uS,uSc,uSk,uGd;uniform float uNt;varying vec2 u,r;varying vec3 wp;';
const CONC_FS = `${LTU}void main(){float f=(fract(u.x/6.+.5)-.5)*6.,a=fwidth(u.x)+1e-4,g=clamp(.5+(.04-abs(f))/a,0.,1.)*min(1.,.08/a);
 vec3 o=vec3(.082,.09,.104)*(.8+.35*u.y)*(1.-.35*g);gl_FragColor=vec4(o*uA,1.);${OUT}}`;
// бетонные ступени стройки: подступёнок темнее
const RAW_FS = `${LTU}float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){float s=mix(mod(r.x,2.),.62,clamp(fwidth(u.y)*2.4-.3,0.,1.));vec3 o=mix(vec3(.17,.165,.155),vec3(.36,.355,.335),s)*(.94+.08*h(floor(vec2(u.x/6.,0.))));gl_FragColor=vec4(o*uA*.95,1.);${OUT}}`;
// крыша снизу: фермы и прогоны
const ROOF_FS = `precision highp float;uniform vec3 uA,c1;varying vec2 u,r;varying vec3 wp;
void main(){vec3 o=vec3(.055,.064,.078);float a=fwidth(u.x),b=fwidth(u.y)*6.;
 float t=abs(fract(u.x/7.)-.5)*7.;o+=.05*(1.-smoothstep(.12,.2+a,t))*clamp(1.3-a*2.,0.,1.);
 float q=abs(fract(u.y*6.)-.5)/6.;o+=.022*(1.-smoothstep(.008,.014+b*.2,q))*clamp(1.-b,0.,1.);
 if(r.y>.5)o=c1*.5+.03;
 gl_FragColor=vec4(o*uA,1.);${OUT}}`;
// ложи за стеклом
const BOX_FS = `precision highp float;uniform vec3 uA;varying vec2 u,r;varying vec3 wp;
float h(float n){return fract(sin(n*12.9898)*43758.5453);}
void main(){float x=u.x/4.2,i=floor(x),f=fract(x);vec3 o=vec3(.03,.036,.045)*uA;
 float w=step(.04,f)*step(f,.96)*step(.12,u.y)*step(u.y,.9);
 vec3 l=mix(vec3(.55,.42,.26),vec3(.42,.46,.5),h(i+3.))*(.35+.5*h(i))*(.7+.4*u.y);
 l*=1.-.55*step(u.y,.42)*step(.35,h(floor(x*6.)+7.));o=mix(o,l,w);gl_FragColor=vec4(o,1.);${OUT}}`;

const FLAG_VS = `attribute vec4 aP;attribute vec4 aD;uniform float uT,uJ;varying vec2 u;varying vec4 q;varying float sh;
void main(){u=uv;q=aD;float ph=aD.z*40.,w=uT*(1.7+aD.w)+ph;
 // древко качается, полотно бежит волной
 float sw=sin(w)*(.32+.3*uJ);vec3 p=vec3(0.);
 float L=aP.w,k=step(.03,uv.x);
 float W=L*.62*k,x=(uv.x-.03)/.97;
 vec2 b=vec2(sin(sw),cos(sw));float hh=L*(k<.5?uv.y:mix(.52,1.,uv.y));
 vec2 f=vec2(cos(sw*.6),-sin(sw*.6)-.12);
 p.xy=b*hh+f*W*x;p.x+=k<.5?(uv.x-.015)*1.6:0.;
 float r=sin(x*7.-uT*(6.+2.*aD.w)+ph);p.z=r*.16*x*k;p.y-=.1*x*x*k*L*.3;
 sh=.86+.2*r*x*k;
 vec3 e=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
 vec3 o=aP.xyz+e*p.x+vec3(0.,p.y,0.)+cross(e,vec3(0.,1.,0.))*p.z;
 gl_Position=projectionMatrix*viewMatrix*vec4(o,1.);}`;
const FLAG_FS = `precision highp float;uniform vec3 uA,c1,c2,c3;varying vec2 u;varying vec4 q;varying float sh;
void main(){vec3 a=q.x>.5?c3:c1,b=q.x>.5?vec3(.75):c2,o;float t=q.y;vec2 p=vec2((u.x-.03)/.97,u.y);
 if(distance(a,b)<.25)b=dot(a,vec3(.33))>.4?vec3(.03):vec3(.8);
 o=t<1.?(p.y>.5?a:b):t<2.?(p.x<.5?a:b):t<3.?(abs(p.y-.5)<.17?b:a):t<4.?(max(step(abs(p.x-.38),.09),step(abs(p.y-.5),.13))>.5?b:a):t<5.?(length((p-.5)*vec2(1.5,1.))<.26?b:a):(mod(floor(p.x*5.),2.)<.5?a:b);
 if(u.x<.03)o=vec3(.35,.33,.3);
 gl_FragColor=vec4(o*uA*sh*1.05+.004,1.);${OUT}}`;

const SMOKE_VS = `attribute vec4 aP;attribute vec4 aD;uniform float uT,uK;uniform vec3 c1,c3;varying vec2 q;varying vec4 c;
void main(){float life=7.5,t=fract(uT/life+aD.x),n=floor(uT/life+aD.x);
 float a=fract(sin(n*7.31+aD.y*91.7)*4375.5),b=fract(sin(n*3.17+aD.y*47.1)*9137.3);
 vec3 o=aP.xyz;o.y+=.6+t*9.+t*t*4.;o.x+=(a-.5)*5.*t+t*3.4*aD.w;o.z+=(b-.5)*7.*t;
 float s=mix(.9,8.5,sqrt(t))*(.8+.5*a),ro=(a-.5)*3.+t*(b-.5)*3.;
 vec2 r=vec2(position.x*cos(ro)-position.y*sin(ro),position.x*sin(ro)+position.y*cos(ro))*s;
 vec4 e=viewMatrix*vec4(o,1.);e.xy+=r;q=position.xy*2.;
 float f=smoothstep(0.,.08,t)*pow(1.-t,1.5)*.95*uK*step(a,.3+uK);
 vec3 k=aD.z>.5?c3:c1;float l=dot(k,vec3(.3,.5,.2));k=mix(k,vec3(1.),l<.08?.55:.25);
 c=vec4(mix(k*1.35,vec3(.55),t*.3),f);gl_Position=projectionMatrix*e;}`;
const SMOKE_FS = `precision highp float;uniform sampler2D t;uniform vec3 uA;varying vec2 q;varying vec4 c;
void main(){float a=texture2D(t,q*.5+.5).a*c.a;if(a<.004)discard;gl_FragColor=vec4(c.rgb*(uA*.8+.16),a);${OUT}}`;
const FIRE_VS = `attribute vec4 aP;uniform float uT,uK;varying vec2 q;varying float f;
void main(){vec4 e=viewMatrix*vec4(aP.xyz+vec3(0.,.5,0.),1.);f=uK*(.75+.25*sin(uT*31.+aP.w*9.)*sin(uT*17.+aP.w));e.xy+=position.xy*2.6*(.8+.3*f);q=position.xy*2.;gl_Position=projectionMatrix*e;}`;
const FIRE_FS = `precision highp float;varying vec2 q;varying float f;void main(){float d=length(q),a=pow(max(0.,1.-d),3.)*1.1+smoothstep(.16,.04,d);gl_FragColor=vec4(vec3(1.,.32,.16)*a*f,1.);${OUT}}`;

const TREE_VS = `attribute vec4 aP;uniform float uT;varying vec2 u;varying float d;void main(){u=uv;d=fract(aP.w*7.7);vec3 e=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));
 float s=aP.w;vec3 o=vec3(aP.x,-.2,aP.z)+e*position.x*s*.8*aP.y+vec3(0.,uv.y*s,0.);o.x+=uv.y*uv.y*sin(uT*.8+aP.x)*.12;gl_Position=projectionMatrix*viewMatrix*vec4(o,1.);}`;
const TREE_FS = `precision highp float;uniform sampler2D t;uniform vec3 uA;varying vec2 u;varying float d;void main(){vec4 c=texture2D(t,u);if(c.a<.5)discard;gl_FragColor=vec4(c.rgb*mix(vec3(.8,.9,.7),vec3(1.1,1.05,.95),d)*uA*.55,1.);${OUT}}`;

// красная дорожка: восемь полос вокруг газона
const track = (U, rr, c) => {
  const p = [],
    u = [],
    ix = [],
    P = rr(80, 57, 50, 14);
  P.forEach((q, i) => {
    for (const d of [-11, 0]) {
      p.push(q[0] + q[2] * d, 0.02, q[1] + q[3] * d);
      u.push(q[4], (d + 11) / 11);
    }
    if (i < P.length - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  return [
    [
      g,
      new T.ShaderMaterial({
        side: T.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        uniforms: { ...U, c: { value: new T.Color(c) } },
        vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader: `precision highp float;uniform vec3 c,uA;varying vec2 u;void main(){float f=(fract(u.y*8.+.5)-.5)/8.*11.,a=fwidth(u.y)*11.+1e-4,w=clamp(.5+(.05-abs(f))/a,0.,1.)*min(1.,.1/a);
 gl_FragColor=vec4(mix(c*.8,vec3(.8),w*.8)*uA,1.);
 #include <colorspace_fragment>
}`,
      }),
    ],
  ];
};
const cvs = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
};
const seedR = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export class Arena {
  // S сцена матча, rr строит путь по скруглённому прямоугольнику, cr и crm лист зрителей и его маска
  constructor(S, rr, cr, crm, CVS, CFS) {
    const o = S.o,
      L = S.L,
      A = L.amb.map(v => v * L.st),
      C = c => ({ value: new T.Color(c) }),
      k = (this.k = kindOf(o.cap));
    this.S = S;
    this.A = A;
    this.R = seedR(1 + ((o.cap || 40000) % 9973));
    this.spots = []; // откуда машут и где дым: [путь, d, y]
    this.U = { uA: { value: new V3(...A) }, c1: C(o.c1), c2: C(o.c2), c3: C(o.a1), uSnow: { value: S.snow || o.cold ? 1 : 0 }, uT: { value: 0 }, uJ: { value: 0 }, uK: { value: 0 } };
    S.cU = {
      t: { value: cr },
      m: { value: crm },
      uS: { value: new T.Vector4(0, 0, 0, 0) },
      uE: { value: [0, 0.36, 0.2, 0.09, 0.045, 0.035][k] },
      uAw: { value: new T.Vector2(k === 1 ? 20 : k === 2 ? 60 : 30, k === 1 ? 0 : k === 2 ? 60 : -20) },
      uF: { value: 0 },
      ...this.U,
    };
    this.basic = (r, g, b, side) => new T.MeshBasicMaterial({ color: new T.Color(r * A[0], g * A[1], b * A[2]), side: side ? T.DoubleSide : T.FrontSide });
    // в осмотре и пролёте (S.X, S.sun из stad.world.js) на трибуны ложится настоящая тень, в матче этого нет
    const SH = (this.SH = !!(S.X && S.X.sh)),
      SU = SH ? S.sun.U : {};
    this.sh = (vs, fs, more, opt, sun) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: SH && sun ? shaded(fs) : fs, uniforms: { ...this.U, ...(sun ? SU : {}), ...more }, ...opt });
    this.men = [];
    this.seats = [];
    this.conc = [];
    this.roofs = [];
    this.box = [];
    this.tape = [];
    this.lamp = [];
    this.solid = new Solid();
    this.top = 24;
    this.RA = 63;
    this.RB = 45;
    this.all = [];
    const add = (this.add = (g, m, ord = -6) => {
      const q = new T.Mesh(g, m);
      if (o.off) g.translate(o.off[0], 0, o.off[1]);
      q.renderOrder = ord;
      q.frustumCulled = false;
      q.matrixAutoUpdate = false;
      S.s.add(q);
      this.all.push(q);
      return q;
    });
    // вид стадиона приходит из игры (stadion.js). Без него всё по-старому, пять чаш по вместимости
    if (o.std) {
      this.std(o);
      if (this.P.track) for (const [g, m] of track(this.U, rr, this.P.track)) add(g, m, -1.5);
      add(ribbon(this.seats), this.sh(VS, SEAT2_FS, { tL: { value: this.letters() } }, null, 1));
    } else {
      const P = rr(63, 45, 15, 7);
      [0, this.small, this.modest, this.middle, this.big, this.huge][k].call(this, P, rr);
      add(ribbon(this.seats), this.sh(VS, SEAT_FS));
    }
    add(ribbon(this.conc), o.std ? this.lit(VS, SH ? shaded(CONC_FS) : CONC_FS) : this.basic(0.05, 0.058, 0.07));
    if (this.solid.i.length) add(this.solid.done(), this.basic(0.085, 0.092, 0.1, 1));
    if (this.box.length) add(ribbon(this.box), this.sh(VS, BOX_FS));
    const none = [[line(0, 300, 1, 300, 0, 1), [[0, 0, 0, 0.1]]]];
    S.roof = add(ribbon(this.roofs.length ? this.roofs : none), this.sh(VS, ROOF_FS));
    if (o.std) {
      // над камерой крыша южной трибуны убирается, остальные видны
      S.roof = add(ribbon(this.roofN.length ? this.roofN : none), this.sh(VS, ROOF_FS));
      this.skin();
    }
    // издали цвет клуба не должен растворяться в сером
    if (o.std) {
      CFS = CFS.replace(',dy*s).r;', ',dy*s).r;M=mix(M,max(M,.86),clamp(lod*2.2-.25,0.,1.));').replace('discard;', `discard;if(${VOM})discard;`);
      if (SH) CFS = shaded(CFS);
    }
    if (this.men.length) S.crowd = add(ribbon(this.men), new T.ShaderMaterial({ vertexShader: CVS, fragmentShader: CFS, uniforms: SH ? { ...S.cU, ...SU } : S.cU }), -5);
    this.lights();
    if (o.bare) return;
    this.name();
    this.cloth();
    this.flags();
    if (o.derby) this.smoke();
    if (!o.ext && (o.std ? this.P.open || this.P.small || k < 3 : k < 3)) this.outside();
    this.tifo = o.derby || k === 5 ? 1 : 0;
    S.cU.uF.value = this.tifo;
  }
  // ---------- вид стадиона по плану из stad.plan.js ----------
  std(o) {
    const q = o.std;
    if (q.rise) rise(this, q, { ext: 1 });
    else {
      const P = raise(this, q, { ext: o.ext, near: !o.ext, empty: o.empty }),
        W = P.s.W || P.s.N,
        S = P.s.S;
      // флаги и полотна только там, где сейчас сидят люди
      const up = ['W', 'NW', 'N', 'E'].filter(k => P.s[k] && !this.busy[k]);
      this.spots = up.map(k => [P.ring[k], P.s[k].t[0].n]);
      if (!up.length) this.spots = [[P.ring.S, P.s.S ? P.s.S.t[0].n : 8]];
      this.home = [this.spots[0][0]];
      this.hang = P.s.W && !this.busy.W && W.hang;
      this.top = S ? (S.r ? S.r.yf - 1 : S.H) : 24;
      if (q.t === 'ot') this.S.cU.uAw.value.set(52, -12);
      if (P.small) this.rails(P);
    }
  }
  rails(P) {
    if (!P.s.E) this.rail(line(60.5, -40, 60.5, 41, 1, 0, 300));
    if (!P.s.S) this.rail(line(60.5, 41.5, -60.5, 41.5, 0, 1, 400), 1);
    if (!P.s.W) this.rail(line(-60.5, 41, -60.5, -40, -1, 0, 600));
  }
  // освещённый материал: фасады, фермы, краны
  lit(vs, fs, more, opt) {
    const L = this.S.L,
      n = L.n === 4,
      C = (c, k) => {
        const q = new T.Color(c).multiplyScalar(k);
        return new V3(q.r, q.g, q.b);
      };
    const X = this.S.X;
    if (X && !this.LU) this.LU = { uS: { value: X.dir }, uSc: { value: X.sc }, uSk: { value: X.sk }, uGd: { value: X.gd }, uFg: { value: X.fg }, uNt: { value: X.nt }, uFar: { value: X.far }, uNr: { value: X.near }, uSn: { value: this.S.snow ? 1 : 0 }, ...(X.sh ? this.S.sun.U : {}) };
    this.LU = this.LU || {
      uS: { value: new V3(...L.dir).normalize() },
      uSc: { value: C(L.key[0], n ? 0.05 : 0.28 * L.key[1]) },
      uSk: { value: C(L.sky[1], n ? 1.5 : 1).add(new V3(0.05, 0.05, 0.05)) },
      uGd: { value: C(n ? '#39404c' : '#8a8a80', n ? 0.6 : 0.9) },
      uFg: { value: C(L.sky[2], 1) },
      uNt: { value: n ? 1 : 0 },
      uFar: { value: 1500 },
    };
    return new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: { ...this.U, ...this.LU, ...more }, ...opt });
  }
  skin() {
    const m = this.lit(SKIN_VS, SKIN_FS, null, { defines: this.S.X ? (this.SH ? { EXT: 1, SH: 1 } : { EXT: 1 }) : {} });
    if (this.raw.length) this.add(ribbon(this.raw), this.lit(VS, this.SH ? shaded(RAW_FS) : RAW_FS));
    if (this.sk.i.length) this.add(this.sk.done(), m);
    if (this.tent) this.add(this.tent.g, tentMat({ ...this.U, ...this.LU }, this.tent.part), -5);
    this.jib = this.cranes.map(([x, z, h, a]) => {
      const [g, j] = crane(h),
        [ox, oz] = this.S.o.off || [0, 0];
      g.translate(x, 0, z);
      this.add(g, m);
      const q = new T.Mesh(j, m);
      q.frustumCulled = false;
      q.matrixAutoUpdate = false;
      q.renderOrder = -6;
      this.S.s.add(q);
      this.all.push(q);
      return { q, x: x + ox, z: z + oz, h, a };
    });
    this.turn(0);
  }
  turn(t) {
    for (const c of this.jib || []) c.q.matrix.makeRotationY(c.a + Math.sin(t * 0.07 + c.a * 3) * 0.9).setPosition(c.x, c.h, c.z);
  }
  // надпись из кресел: название на дальней трибуне, сокращение за воротами
  letters() {
    const o = this.S.o,
      t = new T.CanvasTexture(
        cvs(1024, 256, (x, w, h) => {
          x.fillStyle = '#000';
          x.fillRect(0, 0, w, h);
          x.fillStyle = '#fff';
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.font = '900 118px "Flex Wide",sans-serif';
          x.fillText(o.name.toUpperCase(), w / 2, 66, w * 0.96);
          x.fillText((o.ab || o.name.slice(0, 3)).toUpperCase(), w / 2, 194, w * 0.6);
        })
      );
    t.anisotropy = 8;
    return t;
  }
  drop() {
    for (const q of this.all) {
      this.S.s.remove(q);
      q.geometry.dispose();
      for (const k in q.material.uniforms || {}) {
        const v = q.material.uniforms[k].value;
        if (v && v.isTexture && k === 'tL') v.dispose();
      }
      if (q.material.map) q.material.map.dispose();
      q.material.dispose();
    }
    this.all = [];
    this.jib = [];
  }
  put(P, rows, wide) {
    this.men.push([P, rows.map(q => q.man), wide]);
    this.seats.push([P, rows.map(q => q.seat), wide]);
  }
  // отдельная прямая трибуна: длина, ряды, крыша
  stand(P, n, o) {
    const rows = tier(n, 0, o.y || 1.35, 0.88, 0.45, 0),
      D = n * 0.88,
      H = (o.y || 1.35) + n * 0.45;
    this.put(P, rows, 0);
    this.conc.push([P, [[-0.25, 0, -0.25, 1.55], [-0.25, 1.55, 0.02, 1.55], [D, H - 0.2, D, o.roof ? H + 4.4 : H + 1.1]], 0]);
    const S = this.solid,
      e = [P[0], P[P.length - 1]];
    for (const q of e) {
      const at = (d, y) => [q[0] + q[2] * d, y, q[1] + q[3] * d];
      S.quad(at(-0.25, 0), at(D, 0), at(D, H), at(-0.25, 1.5));
      if (o.roof) S.quad(at(D * 0.45, 1.5 + D * 0.23), at(D, H), at(D, H + 4.4), at(D * 0.45, H + 3.2));
    }
    if (o.roof) {
      const f = o.reach ?? 0.12 * D;
      this.roofs.push([P, [[D + 0.2, H + 4.4, f, H + 3.4], [f, H + 3.4, f, H + 4.3, 1]], 0]);
      this.lamp.push([P, [[f - 0.06, H + 3.5, f - 0.06, H + 4.2]], 0]);
      if (o.post)
        for (let i = 0; i < P.length; i++) S.box(P[i][0] + P[i][2] * (f + 0.5), P[i][1] + P[i][3] * (f + 0.5), 0.2, 0.2, 1.5, H + 3.5);
    }
    return { D, H };
  }
  // мачта с прожекторами
  mast(x, z, h) {
    const S = this.solid,
      a = Math.atan2(-x, -z),
      c = Math.cos(a),
      s = Math.sin(a);
    S.box(x, z, 0.55, 0.55, 0, h);
    const at = (u, y, d) => [x + c * u + s * d, y, z - s * u + c * d];
    S.quad(at(-2.6, h - 1.6, 0.35), at(2.6, h - 1.6, 0.35), at(2.6, h + 2.2, 0.35), at(-2.6, h + 2.2, 0.35));
    (this.masts = this.masts || []).push([at(-2.5, h - 1.5, 0.42), at(2.5, h - 1.5, 0.42), at(2.5, h + 2.1, 0.42), at(-2.5, h + 2.1, 0.42)]);
  }
  rail(P, tall) {
    // ограда у поля и редкие зрители вдоль неё
    this.conc.push([P, [[0, 0, 0, 0.95]], 0]);
    this.men.push([P, [[0.45, 0.02, 0.46, 1.6, 90], ...(tall ? [[1.25, 0.05, 1.26, 1.66, 91]] : [])], 0]);
  }
  // 1. одна трибуна, вокруг ограда, деревья и мачты
  small() {
    const P = line(-36, -45, 36, -45, 0, -1);
    this.stand(P, 12, { roof: 1, post: 1, reach: 1.4 });
    this.spots = [[P, 12]];
    this.home = [line(-36, -45, -14, -45, 0, -1)];
    this.rail(line(60.5, -40, 60.5, 41, 1, 0, 300));
    this.rail(line(60.5, 41.5, -60.5, 41.5, 0, 1, 400), 1);
    this.rail(line(-60.5, 41, -60.5, -40, -1, 0, 600));
    for (const x of [-66, 66]) for (const z of [-46, 46]) this.mast(x, z, 21);
    this.lamp = [];
  }
  // 2. четыре трибуны, углы открыты
  modest() {
    const far = line(-46, -45, 46, -45, 0, -1),
      l = line(-63, 30, -63, -30, -1, 0, 200),
      r = line(63, -30, 63, 30, 1, 0, 300),
      n = line(46, 45, -46, 45, 0, 1, 400);
    this.stand(far, 20, { roof: 1, post: 0, reach: 3 });
    this.stand(l, 14, { roof: 1, post: 1, reach: 1.6 });
    this.stand(r, 14, {});
    this.stand(n, 14, {});
    this.spots = [[l, 14], [far, 16]];
    this.home = [l];
    for (const x of [-71, 71]) for (const z of [-53, 53]) this.mast(x, z, 28);
    this.lamp = [];
  }
  // 3. сплошная чаша в один ярус под крышей
  middle(P) {
    this.put(P, tier(27, 0, 1.5, 0.86, 0.47, 0));
    this.conc.push([P, [[-0.25, 0, -0.25, 1.75], [-0.25, 1.75, 0.02, 1.75], [23.4, 13.6, 23.4, 14.4], [23.4, 17.2, 23.4, 20.8]]]);
    this.box.push([P, [[23.35, 14.4, 23.35, 17.2]]]);
    this.roofs.push([P, [[24, 21, 5.5, 19.6], [5.5, 19.6, 5.5, 21.2, 1]]]);
    this.lamp.push([P, [[5.4, 19.8, 5.4, 21]]]);
    this.spots = [[P, 24]];
    this.top = 19.4;
  }
  // 4. два яруса
  big(P) {
    this.put(P, tier(19, 0, 1.5, 0.86, 0.42, 0));
    this.put(P, tier(24, 13.6, 13.2, 0.84, 0.56, 40));
    this.conc.push([P, [[-0.25, 0, -0.25, 1.75], [-0.25, 1.75, 0.02, 1.75], [16.6, 9.2, 16.6, 11.2], [16.6, 11.2, 13.2, 11.6], [13.2, 11.6, 13.2, 13.9], [33.6, 26, 33.6, 33]]]);
    this.tape.push([P, [[13.1, 12.1, 13.1, 13.5]]]);
    this.roofs.push([P, [[36, 33.4, 9, 30.6], [9, 30.6, 9, 32.4, 1]]]);
    this.lamp.push([P, [[8.9, 30.9, 8.9, 32.1]]]);
    this.spots = [[P, 18]];
  }
  // 5. три яруса, ложи за стеклом
  huge(P) {
    this.put(P, tier(20, 0, 1.5, 0.86, 0.43, 0));
    this.put(P, tier(15, 14.4, 15.4, 0.84, 0.56, 40));
    this.put(P, tier(24, 23, 26.8, 0.8, 0.66, 70));
    this.conc.push([P, [[-0.25, 0, -0.25, 1.75], [-0.25, 1.75, 0.02, 1.75], [17.2, 9.8, 17.2, 10.4], [17.2, 13, 14, 13.6], [14, 13.6, 14, 16], [27, 23.6, 27, 24.6], [27, 24.6, 22.6, 25], [22.6, 25, 22.6, 27.4], [42.2, 42, 42.2, 48]]]);
    this.box.push([P, [[17.15, 10.4, 17.15, 13]]]);
    this.tape.push([P, [[13.9, 14, 13.9, 15.6]]], [P, [[22.5, 25.5, 22.5, 26.9]]]);
    this.roofs.push([P, [[43, 48.6, 13, 44], [13, 44, 13, 46.4, 1]]]);
    this.lamp.push([P, [[12.9, 44.4, 12.9, 45.8]]]);
    this.spots = [[P, 19]];
    this.top = 40;
  }
  // ---------- свет ----------
  lights() {
    if (this.S.L.n !== 4) {
      this.masts = null;
      return;
    }
    const lp = cvs(256, 32, (x, w, h) => {
        x.fillStyle = '#000';
        x.fillRect(0, 0, w, h);
        for (let i = 0; i < 5; i++) {
          const g = x.createRadialGradient(26 + i * 51, 16, 1, 26 + i * 51, 16, 22);
          g.addColorStop(0, '#fff');
          g.addColorStop(0.35, '#eaf3ff');
          g.addColorStop(1, 'rgba(120,170,255,0)');
          x.fillStyle = g;
          x.fillRect(i * 51, 0, 52, h);
        }
      }),
      t = new T.CanvasTexture(lp),
      m = new T.MeshBasicMaterial({ map: t, blending: T.AdditiveBlending, transparent: true, depthWrite: false });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (this.lamp.length) {
      t.repeat.set(1 / 9, 1);
      this.add(ribbon(this.lamp), m, -4);
    }
    if (this.masts) {
      const c = this.lamp.length ? m.clone() : m,
        q = new Solid();
      if (c !== m) {
        c.map = t.clone();
        c.map.needsUpdate = true;
      }
      c.map.repeat.set(1, 3);
      c.side = T.DoubleSide;
      for (const a of this.masts) q.quad(...a);
      this.add(q.done(), c, -4);
    }
  }
  // лента с названием клуба между ярусами
  name() {
    if (!this.tape.length) return;
    const o = this.S.o,
      t = new T.CanvasTexture(
        cvs(2048, 64, (x, w, h) => {
          x.fillStyle = o.c1;
          x.fillRect(0, 0, w, h);
          x.fillStyle = o.ink;
          x.font = '900 40px "Flex Wide",sans-serif';
          x.textBaseline = 'middle';
          x.textAlign = 'center';
          x.fillText(o.name.toUpperCase(), w * 0.25, h * 0.54, w * 0.42);
          x.fillText(o.cup.toUpperCase(), w * 0.75, h * 0.54, w * 0.42);
        })
      );
    t.colorSpace = T.SRGBColorSpace;
    t.wrapS = T.RepeatWrapping;
    t.repeat.set(1 / 46, 1);
    t.anisotropy = 8;
    this.add(ribbon(this.tape), new T.MeshBasicMaterial({ map: t, color: new T.Color(0.85, 0.85, 0.85) }), -4);
  }
  // ---------- баннеры на ограждении трибун ----------
  cloth() {
    const o = this.S.o,
      A = this.A,
      W = ['ВМЕСТЕ ДО КОНЦА', o.name.toUpperCase(), 'НАШ ГОРОД, НАШ КЛУБ', 'МЫ С ВАМИ', 'ДВЕНАДЦАТЫЙ ИГРОК', 'ТОЛЬКО ВПЕРЁД', 'ЗА НАШИ ЦВЕТА', (o.away || 'ГОСТИ').toUpperCase()],
      H = 128,
      t = new T.CanvasTexture(
        cvs(1024, H * 8, (x, w) => {
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          W.forEach((s, i) => {
            const y = i * H,
              aw = i === 7,
              inv = i % 3 === 1,
              bg = aw ? o.a1 : inv ? o.c2 : o.c1,
              lum = c => {
                const q = new T.Color(c);
                return q.r * 0.3 + q.g * 0.55 + q.b * 0.15;
              },
              fg0 = aw ? '#ffffff' : inv ? o.c1 : o.c2,
              fg = Math.abs(lum(bg) - lum(fg0)) > 0.12 ? fg0 : lum(bg) > 0.35 ? '#111418' : '#ffffff';
            x.fillStyle = bg;
            x.fillRect(0, y, w, H);
            x.fillStyle = fg;
            x.fillRect(0, y + 7, w, 5);
            x.fillRect(0, y + H - 12, w, 5);
            x.font = '900 76px "Flex Wide",sans-serif';
            x.fillText(s, w / 2, y + H * 0.54, w * 0.92);
            // складки ткани
            for (let k = 0; k < 14; k++) {
              x.fillStyle = `rgba(0,0,0,${0.05 + (k % 3) * 0.035})`;
              x.fillRect(((k * 73 + i * 31) % 1024) | 0, y, 9 + (k % 4) * 5, H);
            }
          });
        })
      );
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const p = [],
      u = [],
      ix = [],
      put = (x, z, nx, nz, l, h, y, i) => {
        // полотно лежит на борту лицом к полю
        const b = p.length / 3,
          tx = -nz,
          tz = nx,
          s = l / 2;
        for (const [a, e] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
          p.push(x + tx * a * s - nx * 0.06, y + e * h, z + tz * a * s - nz * 0.06);
          u.push(a > 0 ? 1 : 0, 1 - (i + 1 - e) / 8);
        }
        ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      },
      Z = 0.25 - this.RB,
      X = this.RA - 0.25,
      Q = this.P;
    if (Q && Q.small) put(-26, Z, 0, -1, 9, 1.1, 0.42, 1);
    else if (this.k === 1) {
      put(-26, -44.75, 0, -1, 9, 1.1, 0.42, 1);
      put(27, -44.75, 0, -1, 8, 1.0, 0.45, 7);
      put(-12, 41.4, 0, 1, 8, 0.9, 0.05, 3);
      put(-60.4, 12, -1, 0, 8, 0.9, 0.05, 0);
      put(-60.4, -14, -1, 0, 8, 0.9, 0.05, 5);
    } else {
      const q = Q ? 21 : this.k === 2 ? 20 : 24,
        no = k => Q && (!Q.s[k] || this.busy[k]);
      // за воротами дома, вдоль дальней и ближней трибун
      if (!no('W')) [-q, -q / 3, q / 3, q].forEach((z, i) => put(-X, z, -1, 0, 11, 1.25, 0.45, [0, 2, 6, 4][i]));
      [-38, 38].forEach((x, i) => put(x, Z, 0, -1, 11, 1.25, 0.45, [1, 3][i]));
      if (!no('S')) [-34, -12, 12, 34].forEach((x, i) => put(x, -Z, 0, 1, 11, 1.25, 0.45, [5, 1, 0, 3][i]));
      if (!no('E')) {
        [-8, 10].forEach((z, i) => put(X, z, 1, 0, 11, 1.25, 0.45, [6, 5][i]));
        put(X, this.k === 2 ? 24 : -25, 1, 0, 9, 1.2, 0.45, 7);
      }
      if (Q ? this.hang : this.k > 3) {
        const d = Q ? this.hang[0] : this.k === 5 ? 14 : 13.2,
          y = Q ? this.hang[1] : this.k === 5 ? 11.6 : 10.2;
        [-22, 0, 22].forEach((z, i) => put(-this.RA - d + 0.2, z, -1, 0, 16, 1.9, y, [4, 1, 0][i]));
      }
    }
    this.add(geo(p, u, null, ix), new T.MeshBasicMaterial({ map: t, color: new T.Color(A[0] * 0.95, A[1] * 0.95, A[2] * 0.95), side: T.DoubleSide }), -4);
  }
  // место на трибуне: доля пути и ряд
  at(P, f, i, kind) {
    const L = P[P.length - 1][4] - P[0][4],
      l = P[0][4] + f * L,
      j = Math.max(0, P.findIndex(q => q[4] > l) - 1),
      a = P[j],
      b = P[j + 1] || a,
      w = (l - a[4]) / Math.max(0.01, b[4] - a[4]),
      d = i * (kind < 3 ? 0.88 : 0.86) - 0.15,
      nx = lerp(a[2], b[2], w),
      nz = lerp(a[3], b[3], w);
    return [lerp(a[0], b[0], w) + nx * d, 1.35 + i * (kind < 3 ? 0.45 : 0.43) + 1, lerp(a[1], b[1], w) + nz * d];
  }
  inst(g0, n, set, more = {}) {
    const g = new T.InstancedBufferGeometry();
    g.index = g0.index;
    g.setAttribute('position', g0.attributes.position);
    g.setAttribute('uv', g0.attributes.uv);
    const P = new Float32Array(n * 4),
      D = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const [p, d] = set(i);
      P.set(p, i * 4);
      D.set(d || [0, 0, 0, 0], i * 4);
    }
    g.setAttribute('aP', new T.InstancedBufferAttribute(P, 4));
    g.setAttribute('aD', new T.InstancedBufferAttribute(D, 4));
    g.instanceCount = n;
    Object.assign(g, more);
    return g;
  }
  // ---------- флаги ----------
  flags() {
    const R = this.R,
      k = this.k,
      N = [0, 9, 26, 44, 60, 80][k] + (this.S.o.derby ? 16 : 0),
      aw = Math.round(N * 0.12),
      // дом: трибуна за левыми воротами, гости: угол, куда их сажает рисунок трибун
      find = ok => {
        for (let t = 0; t < 60; t++) {
          const s = this.spots[(R() * this.spots.length) | 0],
            q = this.at(s[0], R(), 1 + R() * (s[1] - 2), k);
          if (ok(q)) return q;
        }
        return this.at(this.spots[0][0], R(), 4, k);
      },
      g0 = new T.PlaneGeometry(1, 1, 14, 1);
    // первый столбец полотна это древко
    const U = g0.attributes.uv;
    for (let i = 0; i < U.count; i++) {
      const c = Math.round(U.getX(i) * 14);
      U.setX(i, c === 0 ? 0 : c === 1 ? 0.0299 : 0.0301 + ((c - 2) / 12) * 0.9699);
    }
    const g = this.inst(g0, N, i => {
      const a = i < aw,
        q = find(a ? p => (k === 1 ? p[0] > 22 : k === 2 ? p[0] > 60 || p[0] > 30 : p[0] > 32 && p[2] < -22) : k === 1 ? p => p[0] < 14 : i % 4 ? p => p[0] < -58 && p[2] < 36 : p => p[2] < 30 && !(p[0] > 26 && p[2] < -16));
      return [
        [q[0], q[1], q[2], a ? 2.4 : 2.3 + R() * 1.5 * (i % 7 ? 1 : 1.6)],
        [a ? 1 : 0, Math.floor(R() * 6) + 0.5, R(), R()],
      ];
    });
    this.add(g, this.sh(FLAG_VS, FLAG_FS, null, { side: T.DoubleSide }), -4);
  }
  // ---------- дым и огни на дерби ----------
  smoke() {
    const R = this.R,
      k = this.k,
      n = k === 1 ? 2 : k === 2 ? 3 : 4,
      F = [];
    for (let i = 0; i < n; i++) {
      const home = i < n - 1 || k === 1;
      let q;
      if (k === 1) q = this.at(this.home[0], 0.2 + i * 0.6, 4, k);
      else if (k === 2) q = home ? this.at(this.home[0], 0.25 + i * 0.5, 6, k) : [66, 4, 12];
      else {
        const P = this.spots[0][0],
          i0 = Math.max(0, P.findIndex(a => a[2] < -0.99)),
          z = -16 + i * 16;
        q = home ? [P[i0][0] - 5.2, 5, z] : [58, 6.4, -45.5];
      }
      F.push([q[0], q[1], q[2], home ? 0 : 1]);
    }
    const t = new T.CanvasTexture(
        cvs(128, 128, (x, w) => {
          // клуб дыма: несколько мягких пятен
          for (let i = 0; i < 26; i++) {
            const a = R() * 6.28,
              r = Math.sqrt(R()) * w * 0.24,
              X = w / 2 + Math.cos(a) * r,
              Y = w / 2 + Math.sin(a) * r,
              s = w * (0.1 + R() * 0.13),
              g = x.createRadialGradient(X, Y, 0, X, Y, s);
            g.addColorStop(0, 'rgba(255,255,255,.5)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            x.fillStyle = g;
            x.fillRect(0, 0, w, w);
          }
        })
      ),
      pl = new T.PlaneGeometry(1, 1),
      M = 20;
    this.add(
      this.inst(pl, n * M, i => {
        const f = F[(i / M) | 0];
        return [f, [(i % M) / M + R() * 0.05, R(), f[3], f[3] ? -1 : 1]];
      }),
      this.sh(SMOKE_VS, SMOKE_FS, { t: { value: t } }, { transparent: true, depthWrite: false }),
      3
    );
    this.add(this.inst(pl, n, i => [[F[i][0], F[i][1], F[i][2], i * 2.3]]), this.sh(FIRE_VS, FIRE_FS, null, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }), 4);
    this.fire = 1;
  }
  // ---------- что видно за оградой маленького стадиона ----------
  outside() {
    const R = this.R,
      A = this.A,
      night = this.S.L.n === 4,
      ring = [];
    for (let i = 0; i <= 48; i++) {
      const a = (-i / 48) * Math.PI * 2;
      ring.push([Math.cos(a) * 128, Math.sin(a) * 98, Math.cos(a), Math.sin(a), i * 15]);
    }
    ring.reverse();
    ring.forEach((q, i) => (q[4] = i * 15));
    const town = new T.CanvasTexture(
      cvs(2048, 128, (x, w, h) => {
        x.clearRect(0, 0, w, h);
        // дома и за ними кроны
        for (let X = 0; X < w; ) {
          const W = 34 + R() * 70,
            H = 26 + R() * 40;
          if (R() < 0.62) {
            const c = 70 + R() * 60;
            x.fillStyle = `rgb(${c * 1.05},${c},${c * 0.92})`;
            x.fillRect(X, h - H, W, H);
            x.fillStyle = `rgb(${c * 0.62},${c * 0.45},${c * 0.4})`;
            x.beginPath();
            x.moveTo(X - 3, h - H);
            x.lineTo(X + W * 0.5, h - H - 10 - R() * 9);
            x.lineTo(X + W + 3, h - H);
            x.fill();
            for (let i = 0; i < W / 13 - 1; i++)
              for (let j = 0; j < H / 15 - 1; j++) {
                x.fillStyle = night && R() < 0.5 ? '#ffd98a' : 'rgba(20,26,34,.8)';
                x.fillRect(X + 5 + i * 13, h - H + 6 + j * 15, 6, 8);
              }
          }
          X += W + R() * 26;
        }
        for (let i = 0; i < 420; i++) {
          const c = 34 + R() * 26;
          x.fillStyle = `rgb(${c * 0.75},${c * 1.15},${c * 0.6})`;
          x.beginPath();
          x.arc(R() * w, h - 4 - R() * 22, 7 + R() * 12, 0, 7);
          x.fill();
        }
      })
    );
    town.colorSpace = T.SRGBColorSpace;
    town.wrapS = T.RepeatWrapping;
    town.repeat.set(1 / 180, 1);
    this.add(ribbon([[ring, [[0, 0, 0, 13]], 0]]), new T.MeshBasicMaterial({ map: town, alphaTest: 0.5, side: T.DoubleSide, color: new T.Color(A[0] * 0.8, A[1] * 0.8, A[2] * 0.85) }), -8);
    const tree = new T.CanvasTexture(
      cvs(128, 160, (x, w, h) => {
        x.fillStyle = '#4a3a2a';
        x.fillRect(w / 2 - 4, h * 0.62, 8, h * 0.38);
        for (let i = 0; i < 150; i++) {
          const a = R() * 6.28,
            r = Math.sqrt(R()),
            Y = h * 0.4 + Math.sin(a) * r * h * 0.3,
            c = 42 + (1 - Y / h) * 60 + R() * 22;
          x.fillStyle = `rgb(${c * 0.72},${c * 1.12},${c * 0.5})`;
          x.beginPath();
          x.arc(w / 2 + Math.cos(a) * r * w * 0.36, Y, 6 + R() * 9, 0, 7);
          x.fill();
        }
      })
    );
    tree.colorSpace = T.SRGBColorSpace;
    const n = 64;
    this.add(
      this.inst(new T.PlaneGeometry(1, 1), n, i => {
        const a = (i / n) * 6.283 + R() * 0.08,
          far = 1 + R() * 0.24;
        return [[Math.cos(a) * 92 * far, 0.8 + R() * 0.35, Math.sin(a) * 74 * far, 8 + R() * 6]];
      }),
      this.sh(TREE_VS, TREE_FS, { t: { value: tree } }, { side: T.DoubleSide }),
      -7
    );
  }
  // ---------- кадр ----------
  step(t, dt, joy, live) {
    const U = this.U;
    U.uT.value = t;
    U.uJ.value = joy;
    this.turn(t);
    if (this.fire) {
      const k = Math.min(1, 0.45 + joy * 0.6 + (live < 25 ? 0.4 : 0));
      U.uK.value += (k - U.uK.value) * Math.min(1, dt * 0.7);
    }
    // картины из листов держат до начала игры, потом опускают
    if (this.tifo) {
      const F = this.S.cU.uF;
      F.value = Math.max(0, Math.min(1, F.value + (live > 1.5 ? -dt / 3 : 0)));
    }
  }
}
