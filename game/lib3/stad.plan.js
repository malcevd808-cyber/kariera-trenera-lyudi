// Виды стадионов. План трибун собирается по восьми секторам кольца, поэтому одна трибуна может быть выше другой,
// углы могут пустовать, а стройка идёт только там, где она идёт. Картинок со стороны нет, всё рисует код.
import * as T from 'three';
import { grounds, wall } from './stad.grounds.js';
import { SHD } from './stad.world.js';

const OUT = '\n#include <colorspace_fragment>\n',
  lerp = (a, b, t) => a + (b - a) * t,
  cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const SEC = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];

// ---------- кольцо ----------
// точка пути: [x, z, наружу x, наружу z, длина от начала]
export function ring(a, b, r, open) {
  const o = {};
  let l = 0,
    q0 = null;
  const go = (k, L) => {
    o[k] = L.map(q => {
      if (q0) l += Math.hypot(q[0] - q0[0], q[1] - q0[1]);
      q0 = q;
      return [...q, l];
    });
  };
  const side = (x0, z0, x1, z1, nx, nz, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), lerp(z0, z1, i / n), nx, nz]),
    arc = (cx, cz, t0) =>
      Array.from({ length: 9 }, (_, i) => {
        const t = t0 + (Math.PI / 2) * (i / 8),
          c = Math.cos(t),
          s = Math.sin(t);
        return [cx + c * r, cz + s * r, c, s];
      }),
    e = open || r; // открытые углы: прямая трибуна длиннее
  go('E', side(a, -b + e, a, b - e, 1, 0, 6));
  if (!open) go('SE', arc(a - r, b - r, 0));
  go('S', side(a - e, b, -a + e, b, 0, 1, 10));
  if (!open) go('SW', arc(-a + r, b - r, Math.PI / 2));
  go('W', side(-a, b - e, -a, -b + e, -1, 0, 6));
  if (!open) go('NW', arc(-a + r, -b + r, Math.PI));
  go('N', side(-a + e, -b, a - e, -b, 0, -1, 10));
  if (!open) go('NE', arc(a - r, -b + r, Math.PI * 1.5));
  return o;
}
export const at = (q, d, y) => [q[0] + q[2] * d, y, q[1] + q[3] * d];
// то же, но с формой крыши: 5 подъём, 6 выпуклость наружу, 7 глубина трибуны, 8 высота
export const pt = (q, d, y) => {
  if (q.length < 9) return at(q, d, y);
  if (y > 8) y += q[5] * Math.min(1.1, (y - 8) / (q[8] - 8));
  return at(q, d > q[7] + 0.5 ? d + q[6] : d, y);
};
// форма крыши по пути: длинные стороны выше, середины сторон выпуклые, по краю бегут волны
const form = (P, f, pf, R, fine, L) => {
  if (!f) return P;
  const [a, b, r] = R,
    F = q => {
      const n = Math.abs(q[3]) > Math.abs(q[2]),
        t = cl(n ? q[0] / (a - r) : q[1] / (b - r), -1, 1);
      return [...q.slice(0, 5), (f.l || 0) * q[3] * q[3] + (f.a || 0) * Math.sin((q[4] / L) * 6.2832 * (f.k || 0)), (f.b || 0) * (n ? 0.55 : 0.32) * Math.cos((t * Math.PI) / 2) ** 2, pf.D, pf.Y];
    },
    o = [];
  P.forEach((q, i) => {
    o.push(F(q));
    const w = P[i + 1];
    if (fine && w) {
      const m = q.map((v, j) => (v + w[j]) / 2),
        l = Math.hypot(m[2], m[3]);
      m[2] /= l;
      m[3] /= l;
      o.push(F(m));
    }
  });
  return o;
};
// точка на пути по доле длины
const mid = (P, f) => {
  const l = lerp(P[0][4], P[P.length - 1][4], f),
    i = Math.min(P.length - 2, Math.max(0, P.findIndex(q => q[4] >= l) - 1)),
    w = cl((l - P[i][4]) / Math.max(0.01, P[i + 1][4] - P[i][4])),
    q = P[i].map((v, k) => lerp(v, P[i + 1][k], w)),
    n = Math.hypot(q[2], q[3]);
  q[2] /= n;
  q[3] /= n;
  return q;
};

// ---------- разрез трибуны ----------
// rows: ряды по ярусам. o: r крыша (0 нет), f край крыши от поля, rh запас над последним рядом, rs уклон, ex фасад, tr фермы
export function cut(rows, o = {}) {
  const p = { n: rows, t: [], c: [], x: [], tp: [], o };
  let d = 0,
    y = 1.5;
  rows.forEach((n, i) => {
    const dd = [0.86, 0.84, 0.8][i],
      dy = (o.dy || [0.42, 0.56, 0.66])[i];
    if (i) {
      p.c.push([d, y - 0.3, d, y + 0.3], [d, y + 2.9, d - 3.2, y + 3.5], [d - 3.2, y + 3.5, d - 3.2, y + 5.9]);
      p.x.push([d - 0.05, y + 0.3, d - 0.05, y + 2.9]);
      p.tp.push([d - 3.3, y + 3.9, d - 3.3, y + 5.5]);
      if (i === 1) p.hang = [d - 3.2, y + 1.5];
      d -= 2.8;
      y += 5.3;
    } else p.c.push([-0.25, 0, -0.25, 1.75], [-0.25, 1.75, 0.02, 1.75]);
    p.t.push({ n, d, y, dd, dy, k: [0, 40, 70][i] });
    d += n * dd;
    y += n * dy;
  });
  p.D = d;
  p.H = y;
  p.Y = y + (o.rh ?? 6.5);
  if (o.r !== 0) p.r = { b: d + 1, yb: p.Y, f: o.f ?? d * 0.15, yf: p.Y - (o.rs ?? 2.6), th: o.th ?? 1.5 };
  else p.Y = y + 1.2;
  p.c.push([d, y - 0.2, d, p.Y]);
  p.ex = (o.ex || (() => []))(d, y, p.Y);
  if (p.r && p.ex.length) p.ex[0][1] = p.Y + p.r.th;
  p.key = JSON.stringify([rows, o.r, o.f, o.rh, o.dy]);
  return p;
}

// ---------- освещённые тела одним куском ----------
export class Skin {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
    this.c = [];
    this.i = [];
    this.m = {};
  }
  col(h) {
    if (!this.m[h]) {
      const c = new T.Color(h);
      this.m[h] = [c.r, c.g, c.b];
    }
    return this.m[h];
  }
  quad(a, b, c, d, h, k = 0, uv) {
    const s = this.p.length / 3,
      e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      f = [d[0] - a[0], d[1] - a[1], d[2] - a[2]],
      n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]],
      l = Math.hypot(...n) || 1,
      C = this.col(h),
      w = Math.hypot(...e),
      g = Math.hypot(...f);
    this.p.push(...a, ...b, ...c, ...d);
    for (let i = 0; i < 4; i++) {
      this.n.push(n[0] / l, n[1] / l, n[2] / l);
      this.c.push(C[0], C[1], C[2], k);
    }
    this.u.push(...(uv || [0, 0, w, 0, w, g, 0, g]));
    this.i.push(s, s + 1, s + 2, s, s + 2, s + 3);
  }
  two(a, b, c, d, h, k, uv) {
    this.quad(a, b, c, d, h, k, uv);
    this.quad(d, c, b, a, h, k, uv && [uv[6], uv[7], uv[4], uv[5], uv[2], uv[3], uv[0], uv[1]]);
  }
  // полоса вдоль пути, как в разрезе: снизу вверх видна с поля, сверху вниз видна снаружи
  rib(P, R, h, k = 0, v0 = 0) {
    const s = this.p.length / 3,
      dd = R[2] - R[0],
      dy = R[3] - R[1],
      l = Math.hypot(dd, dy) || 1,
      C = this.col(h),
      m = 1 + Math.max(R[0], R[2]) / 90;
    // длина по самой стене: на углах рисунок фасада не растягивается
    let U0 = P[0][4] * m,
      Q = null;
    for (const q of P) {
      const A = pt(q, R[0], R[1]),
        B = pt(q, R[2], R[3]);
      if (Q) U0 += Math.max(Math.hypot(A[0] - Q[0][0], A[2] - Q[0][2]), Math.hypot(B[0] - Q[1][0], B[2] - Q[1][2]));
      Q = [A, B];
      this.p.push(...A, ...B);
      for (let i = 0; i < 2; i++) {
        this.n.push((-q[2] * dy) / l, dd / l, (-q[3] * dy) / l);
        this.c.push(C[0], C[1], C[2], k);
      }
      this.u.push(U0, dy < 0 ? R[1] : v0, U0, dy < 0 ? R[3] : v0 + l);
    }
    for (let i = 0; i < P.length - 1; i++) {
      const a = s + i * 2;
      this.i.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  box(x, y, z, w, g, d, h, k = 0, ry = 0, top = h) {
    const c = Math.cos(ry),
      s = Math.sin(ry),
      q = (a, b, e) => [x + (a * w * c) / 2 + (e * d * s) / 2, y + b * g, z - (a * w * s) / 2 + (e * d * c) / 2];
    this.quad(q(-1, 0, 1), q(1, 0, 1), q(1, 1, 1), q(-1, 1, 1), h, k);
    this.quad(q(1, 0, -1), q(-1, 0, -1), q(-1, 1, -1), q(1, 1, -1), h, k);
    this.quad(q(1, 0, 1), q(1, 0, -1), q(1, 1, -1), q(1, 1, 1), h, k);
    this.quad(q(-1, 0, -1), q(-1, 0, 1), q(-1, 1, 1), q(-1, 1, -1), h, k);
    this.quad(q(-1, 1, 1), q(1, 1, 1), q(1, 1, -1), q(-1, 1, -1), top, 0);
  }
  // брус между двумя точками, k 11 решётка
  beam(a, b, w, h, k = 0) {
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...e) || 1,
      t = e.map(v => v / l),
      up = Math.abs(t[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0],
      s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]],
      g = Math.hypot(...s),
      r = s.map(v => (v / g) * (w / 2)),
      o = [r[1] * t[2] - r[2] * t[1], r[2] * t[0] - r[0] * t[2], r[0] * t[1] - r[1] * t[0]],
      P = (q, i, j) => [q[0] + r[0] * i + o[0] * j, q[1] + r[1] * i + o[1] * j, q[2] + r[2] * i + o[2] * j],
      C = [[-1, -1], [1, -1], [1, 1], [-1, 1]],
      uv = k === 11 ? [0, 0, 1, 0, 1, l / w, 0, l / w] : null;
    for (let i = 0; i < 4; i++) {
      const m = C[i],
        n = C[(i + 1) % 4];
      this.quad(P(a, n[0], n[1]), P(a, m[0], m[1]), P(b, m[0], m[1]), P(b, n[0], n[1]), h, k, uv);
    }
  }
  tube(x, z, r, y0, y1, n, h, k = 0, r1 = r, top = h) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.2832,
        b = ((i + 1) / n) * 6.2832,
        A = [Math.cos(a), Math.sin(a)],
        B = [Math.cos(b), Math.sin(b)],
        w = (6.2832 * r) / n;
      this.quad([x + B[0] * r, y0, z + B[1] * r], [x + A[0] * r, y0, z + A[1] * r], [x + A[0] * r1, y1, z + A[1] * r1], [x + B[0] * r1, y1, z + B[1] * r1], h, k, [-(i + 1) * w, y0, -i * w, y0, -i * w, y1, -(i + 1) * w, y1]);
      this.quad([x + B[0] * r1, y1, z + B[1] * r1], [x + A[0] * r1, y1, z + A[1] * r1], [x, y1, z], [x, y1, z], top, 0);
    }
  }
  done() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('aC', new T.Float32BufferAttribute(this.c, 4));
    g.setIndex(this.i);
    return g;
  }
}
export const SKIN_VS = 'attribute vec4 aC;varying vec2 u;varying vec3 n,wp;varying vec4 c;void main(){u=uv;c=aC;vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}';
// материалы: 0 краска, 1 бетон, 2 стекло, 3 металл, 4 кирпич с окнами, 5 панели со светом, 6 открытый каркас, 7 кровля, 8 светлая плёнка,
// 11 решётка, 12 леса с сеткой, 14 пандусы лентами, 15 роспись в цветах клуба, 16 горит сам
// с меткой EXT, только для осмотра и пролёта: 17 рёбра, 18 стальные волны, 19 мозаика панелей, 20 колоннада, 22 кирпич с арками, 23 решётка по плёнке,
// 24 бетонные рёбра, 25 плитка, 26 трава, 27 вход со светом
export const SKIN_FS = `precision highp float;uniform vec3 uS,uSc,uSk,uGd,uFg,c1,c2;uniform float uNt,uFar;
varying vec2 u;varying vec3 n,wp;varying vec4 c;
#ifdef EXT
uniform float uNr,uSn;
#ifdef SH
${SHD}
#endif
#endif
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float gr(float x,float s,float w){float f=(fract(x/s+.5)-.5)*s,a=fwidth(x)+1e-4;return clamp(.5+(w-abs(f))/a,0.,1.)*min(1.,2.*w/a);}
void main(){vec3 N=normalize(n);if(!gl_FrontFacing)N=-N;vec3 o=c.rgb,em=vec3(0.),V=normalize(cameraPosition-wp);int k=int(c.a+.5);
 float fx=fwidth(u.x),fy=fwidth(u.y),gl=0.,D=distance(cameraPosition,wp);vec3 warm=vec3(1.,.74,.42);
 if(k==1){o*=.93+.12*h(floor(u/vec2(4.,3.)));o*=1.-.3*max(gr(u.x,4.,.05),gr(u.y,3.,.05));}
 else if(k==3){o*=1.+.13*sin(u.x*10.47)*clamp(1.-fx*3.,0.,1.);o*=1.-.22*gr(u.y,6.,.06);gl=.35;}
 else if(k==6){float s=max(gr(u.y,3.9,.42),gr(u.x,7.4,.42));vec3 i=vec3(.045,.05,.056)+uNt*warm*.22*step(.3,h(floor(u/vec2(7.4,3.9))));
  // за каркасом видны лестницы и люди
  vec2 q=u/vec2(7.4,3.9),f=fract(q);i=mix(i,vec3(.16,.155,.15),step(abs(f.x-f.y),.09)*step(.62,h(floor(q)+4.)));o=mix(i,o,s);em=(1.-s)*uNt*warm*.12;}
 else if(k==7){o*=1.-.2*gr(u.x,3.2,.06);o*=.95+.07*h(floor(u/vec2(3.2,9.)));
#ifdef EXT
  o*=(.96+.08*h(floor(u/vec2(12.8,60.))))*(1.-.1*gr(u.y,9.,.08));
#endif
  gl=.2;}
 else if(k==8){o*=1.-.18*gr(u.x,5.,.07);em=c.rgb*(.1+uNt*.28);
#ifdef EXT
  o*=.8*(1.-.16*gr(u.y,9.,.07))*(.93+.12*h(floor(u/vec2(5.,9.))))*(1.-.12*gr(u.x,5.,.12));em*=.6;
#endif
 }
 else if(k==11){float e=min(u.x,1.-u.x),f=fract(u.y),g=min(abs(f-u.x),min(e,min(f,1.-f)*1.));if(fx<.5&&g>.1+fx*.5)discard;if(fx>=.5)o*=.75;}
 else if(k==14){float f=fract((u.y+u.x*.045)/3.3);o*=mix(1.,.2,smoothstep(.56,.62,f)*(1.-smoothstep(.95,1.,f)));em=uNt*warm*.12*step(.6,f);}
 else if(k==16)em=c.rgb*(.35+uNt*.6);
#ifdef EXT
 else if(k==2){float f=pow(1.-abs(dot(N,V)),3.);vec2 q=floor(u/vec2(1.6,3.6));vec3 r=reflect(-V,N+(vec3(h(q),h(q+5.),h(q+7.))-.5)*.05),s=mix(uFg,uSk,clamp(r.y*1.4+.1,0.,1.));
  o=mix(c.rgb*.5,s*.85,(.2+.6*f)*(.75+.45*h(q)));float m=max(gr(u.x,1.6,.05),gr(u.y,3.6,.13));em=uNt*warm*step(.42,h(q+3.))*(.4+.5*h(q+9.))*(1.-m);o=mix(o,vec3(.2,.21,.22),m*.8);
  o+=uSc*pow(max(dot(r,uS),0.),180.)*1.4;o=o*mix(1.,.35,uNt)*mix(.7,1.,smoothstep(-1.,6.,wp.y))+em;gl_FragColor=vec4(mix(o,uFg,smoothstep(uNr,uFar,D)),1.);${OUT}return;}
 else if(k==4){vec2 q=u/vec2(3.4,3.5),f=fract(q);float d=clamp(1.-fx*5.,0.,1.);o*=mix(1.,.82+.36*h(floor(u*vec2(4.,12.))),d);o*=.94+.1*h(floor(q*vec2(.25,1.)));
  float w=step(.24,f.x)*step(f.x,.76)*step(.28,f.y)*step(f.y,.78);o=mix(o,vec3(.62,.6,.55),step(.2,f.x)*step(f.x,.8)*step(.21,f.y)*step(f.y,.28)*.8);o=mix(o,vec3(.05,.07,.09)+uSk*.18,w);em=uNt*w*warm*step(.55,h(floor(q)))*.8;}
 else if(k==5){o*=1.-.86*uNt;vec2 q=vec2(u.x/7.+u.y/6.,u.x/7.-u.y/6.),f=fract(q);float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)),b=smoothstep(0.,.35,e);
  o*=.74+.3*b+.12*h(floor(q));o*=1.-.45*(1.-smoothstep(.0,.05+fx*.2,e));em=uNt*mix(c1,c.rgb,.07)*(.2+.9*b)*(.6+.5*h(floor(q)+5.));gl=.3*b;}
 else if(k==12){o=mix(o*(.86+.16*sin(u.x*1.7+sin(u.y*.8)*1.4)),vec3(.42,.43,.44),max(gr(u.x,2.6,.05),gr(u.y,2.1,.06)));}
 else if(k==15){vec3 a=mod(floor(u.x/11.),2.)<.5?c1:c2;o=mix(a,c.rgb,.12)*(.95+.1*h(floor(u/vec2(5.5,3.))));float w=gr(u.x-5.5,11.,3.2)*step(fract(u.y/6.4),.42)*step(3.,u.y);o=mix(o,vec3(.05),w*.85);em=uNt*w*warm*.2;}
 else if(k==17){float t=u.x/1.7,f=fract(t),a=clamp(1.-fx*.9,0.,1.),b=smoothstep(0.,.16,f)*(1.-smoothstep(.42,.6,f)),v=.5+.5*sin(u.x*.07+u.y*.16);o*=mix(.72,.34+.8*b,a)*(.88+.2*v);o*=1.-.3*gr(u.y,5.,.1);
  em=uNt*mix(vec3(.8,.85,1.),c1,.7)*(1.-b*a)*(.1+.35*v);gl=.25*b;}
 else if(k==18){float y=u.y+1.6*sin(u.x*.05)+.7*sin(u.x*.13+1.7),f=fract(y/1.5),a=clamp(1.-fy*1.1,0.,1.),b=.5+.5*sin(u.x*.05+u.y*.21+1.);o*=mix(.86,.52+.62*smoothstep(0.,.55,f)*(1.-smoothstep(.86,1.,f)),a);
  vec3 r=reflect(-V,normalize(N+vec3(0.,(f-.5)*.9*a,0.)));o=mix(o,mix(uFg,uSk,clamp(r.y+.2,0.,1.)),.3)*(.84+.26*b);em=uNt*vec3(.75,.85,1.)*(1.-smoothstep(.0,.2,f))*a*.45*b;gl=.7;}
 else if(k==19){vec2 q=floor(u/vec2(3.,2.2));float r=h(q),v=.5+.5*sin(q.x*.09+q.y*.35);o=r+v*.5<.62?c1:r+v*.5<1.02?c.rgb:c.rgb*.62;o*=.9+.16*h(q+7.);o*=1.-.35*max(gr(u.x,3.,.05),gr(u.y,2.2,.05));em=uNt*o*.16;gl=.3;}
 else if(k==20){float f=abs(fract(u.x/6.8)-.5)*6.8,w=smoothstep(1.55-fx*.6,1.65+fx*.6,f);o*=mix(.2+.1*step(f,.9),.92+.12*h(floor(u/vec2(3.4,1.7))),w);o*=1.-.2*gr(u.y,1.7,.03)*w;em=uNt*warm*(1.-w)*.3*exp(-u.y/9.);}
 else if(k==22){float d=clamp(1.-fx*5.,0.,1.);o*=mix(1.,.8+.38*h(floor(u*vec2(4.,12.))),d);o*=.93+.1*h(floor(u/vec2(9.,30.)));vec2 q=vec2(fract(u.x/5.6)*5.6-2.8,mod(u.y,8.6));
  float a=max(step(abs(q.x),1.35)*step(1.4,q.y)*step(q.y,5.2),step(length(q-vec2(0.,5.2)),1.35)),r=max(step(abs(q.x),1.62)*step(1.1,q.y)*step(q.y,5.2),step(length(q-vec2(0.,5.2)),1.66));
  o=mix(o,vec3(.62,.58,.5),(r-a)*.9);o=mix(o,vec3(.05,.07,.09)+uSk*.2,a);o=mix(o,vec3(.5,.5,.48),a*max(gr(q.x,1.35,.05),gr(q.y,1.3,.05)));em=uNt*a*warm*step(.35,h(floor(u/vec2(5.6,8.6))))*.75;o*=1.-.3*gr(u.y,8.6,.16);}
 else if(k==23){vec2 q=vec2(u.x/6.2,u.y/5.4);vec2 a=vec2(q.x+q.y*.5,q.x-q.y*.5);float l=max(max(gr(a.x*5.4,5.4,.2),gr(a.y*5.4,5.4,.2)),gr(q.y*5.4,5.4,.16));float r=h(floor(a*2.)*.5+floor(q.y));o*=mix(.74+.2*r,1.08,l);em=uNt*mix(vec3(.85,.9,1.),c1,.6)*(1.-l)*(.12+.42*r);gl=.25;}
 else if(k==24){float f=abs(fract(u.x/5.2)-.5)*5.2,w=smoothstep(1.55-fx*.6,1.75+fx*.6,f),s=gr(u.y,4.8,.5);o*=mix(mix(.17,.7,s),.9+.14*h(floor(u/vec2(5.2,2.4))),w);o*=1.-.1*smoothstep(1.,3.,u.y/9.)*0.;em=uNt*uNt*warm*(1.-w)*(1.-s)*.3*step(.5,h(floor(u/vec2(5.2,4.8))));}
 else if(k==25){vec2 q=floor(u/.9),z=floor(u/vec2(7.2,5.4));o*=.8+.34*h(q)*clamp(1.-fx,0.,1.)+.16*h(z);o=mix(o,vec3(.85,.86,.82),step(.86,h(z+3.))*.75);gl=.2;}
 else if(k==26){o*=.72+.5*h(floor(u*1.7))*clamp(1.-fx*1.2,0.,1.)+.2*sin(u.x*.2)*sin(u.y*.3);}
 else if(k==27){em=warm*(.12+.75*uNt)*(.6+.4*h(floor(u*vec2(1.4,.5))));o*=.4;}
 if(uSn>.5)o=mix(o,vec3(.76,.81,.88),smoothstep(.6,.9,N.y)*(.72+.25*h(floor(wp.xz*.7))));
#endif
 float d=max(dot(N,uS),0.);
#ifdef EXT
#ifdef SH
 if(d>0.)d*=shd(wp,N);
#endif
 vec3 l=uSc*d+mix(uGd,uSk*.72,.5+.5*N.y);
 o+=gl*(uSc*d*pow(max(dot(reflect(-V,N),uS),0.),26.)+mix(uFg,uSk,.5)*pow(1.-max(dot(N,V),0.),4.)*.5);
#else
 vec3 l=uSc*d+mix(uGd,uSk*.62,.5+.5*N.y);
#endif
 l+=uNt*vec3(.52,.42,.3)*exp(-wp.y/16.)*(1.-abs(N.y));
 o=o*l*mix(.72,1.,smoothstep(-1.,9.,wp.y))+em;
#ifdef EXT
 vec3 x=max(o-.55,0.);o=min(o,.55)+x/(1.+x*1.5);
 gl_FragColor=vec4(mix(o,uFg,smoothstep(uNr,uFar,D)),1.);
#else
 gl_FragColor=vec4(mix(o,uFg,smoothstep(400.,uFar,D)),1.);
#endif
 ${OUT}}`;

// ---------- виды ----------
const RED = '#c8202c',
  up = r => (r.length === 1 ? (r[0] > 34 ? [r[0] + 7] : [Math.min(r[0], 22), 16]) : r.length === 2 ? [r[0], 13, Math.max(16, r[1] - 4)] : r.map((v, i) => v + [2, 2, 6][i]));
// на сколько вырос клуб: 0 как было, 1 чуть, 2 ярус, 3 большая перестройка
export const level = g => (g >= 1.235 ? 3 : g >= 1.115 ? 2 : g >= 1.045 ? 1 : 0);

// фасады и крыши обычных клубов. v вариант: единицы фасад, десятки крыша, сотни расстановка
const dig = v => [v % 10, Math.floor(v / 10) % 10, Math.floor(v / 100)],
  BASE = ['#1b252d', 2],
  WALL = {
    met: wall(2.4, [-2.8, 'c1', 0], [6, '#b9c1c8', 3], [0, '#2a343c', 2]),
    bri: wall(1.8, [-2.6, 'c1', 0], [0, '#8a4a38', 4]),
    kar: wall(2.4, [-1.6, '#e2e4e5', 0], [0, '#c6cbd0', 6]),
    reb: wall(2.4, [-1.6, '#e8e5dc', 0], [0, '#d3cec2', 24]),
    ste: wall(3, [-2.6, '#eef0f2', 0], [0, '#26343f', 2]),
    ark: wall(2, [-2.2, '#e6e1d5', 1], [0, '#9b5642', 22]),
    lam: wall(4, [-1.8, 'c1', 0], [6, '#d5dade', 17, 6], [0, ...BASE]),
    moz: wall(3, [-1.6, '#eef0f2', 0], [5, '#e6e9ec', 19], [0, ...BASE]),
    rom: wall(4, [0.5, '#e6e8e6', 23, 8], [5, '#dde0de', 23, 4], [0, ...BASE]),
    kra: wall(2, [-1.4, '#ece8dd', 1], [0, '#e4dfd3', 15]),
    tem: wall(2.4, [-2, 'c1', 0], [7, '#3f4a53', 3], [0, '#c9c4b8', 1]),
    pod: wall(3, [0.72, '#eef1f4', 5, 8], [0.42, '#eef1f4', 5, 9], [6, '#e6eaed', 5, 5], [0, ...BASE]),
    vol: wall(3, [0.5, '#cfd5d9', 18, 9], [6, '#c3c9ce', 18, 5], [0, ...BASE]),
    pli: wall(2.4, [-1.6, '#eceeef', 0], [5, 'c1', 25], [0, '#c4c1b8', 1]),
    pov: wall(9, [8, '#2f3a43', 5, 4], [0, ...BASE]),
    cvt: wall(3, [-1.4, '#eef0f1', 0], [8, 'c1', 17, 5], [0, '#d5d1c7', 1]),
    kol: wall(2.6, [-2, '#e2dccd', 1], [0, '#d6cfbe', 20]),
  },
  SET = {
    eng: ['bri', 'met', 'ark', 'tem', 'ste', 'kar', 'pli', 'reb', 'cvt', 'moz'],
    bowl: ['met', 'kar', 'ste', 'lam', 'tem', 'moz', 'cvt', 'reb', 'pli', 'bri'],
    track: ['kar', 'reb', 'kol', 'kra', 'met', 'ark', 'ste', 'tem', 'pli', 'cvt'],
    aren: ['pod', 'lam', 'rom', 'vol', 'pov', 'moz', 'cvt', 'ste', 'pli', 'tem'],
    lat: ['kra', 'reb', 'kar', 'pli', 'ark', 'kol', 'met', 'bri', 'cvt', 'moz'],
    pod: ['kar', 'bri', 'ste', 'tem', 'lam', 'met', 'ark', 'cvt', 'reb', 'pli'],
  },
  FAC = (t, a) => WALL[SET[t][a % 10]],
  ROOF = i => ['#cfd5da', '#9aa2a9', '#eef0f1', 'c1', '#66727b', '#b9b3a4', '#e0e4e7', '#7f8b84', '#c7ccd0', '#4d565e'][i % 10];
const TYPES = {
  // «Олд Траффорд»: север в три яруса, запад, восток и северные углы в два, юг низкий, за ним железная дорога
  ot(L) {
    const tr = { st: 10.6, up: 7.5, c: '#eef1f4' },
      m = '#c3c9cf',
      three = { f: 5, rs: 3.4, rh: 6, tr: { ...tr, in: 1 }, ex: (D, H, Y) => [[D + 3, Y + 1.4, D + 3, Y - 7, '#dfe3e7', 3], [D + 3, Y - 7, D + 3, Y - 10, RED, 0], [D + 3, Y - 10, D + 3, 9, m, 3], [D + 3, 9, D + 3, 0, '#8a4a3a', 4]] },
      two = { f: 5, rs: 2.8, rh: 6, tr: { ...tr, in: 1 }, ex: (D, H, Y) => [[D + 3, Y + 1.4, D + 3, Y - 6, '#dfe3e7', 3], [D + 3, Y - 6, D + 3, Y - 8.4, RED, 0], [D + 3, Y - 8.4, D + 3, 8, m, 3], [D + 3, 8, D + 3, 0, '#8a4a3a', 4]] },
      east = { ...two, tr: { ...tr, in: 1 }, ex: (D, H, Y) => [[D + 3, Y + 1.4, D + 3, Y - 6.5, RED, 0], [D + 3, Y - 6.5, D + 11, 6.2, '#1d2a34', 2], [D + 11, 6.2, D + 11, 5, RED, 0], [D + 11, 5, D + 11, 0, '#26323a', 2]] },
      low = { f: 5, rs: 1.8, rh: 5.4, tr: { ...tr, up: 3.6, in: 1 }, ex: (D, H, Y) => [[D + 2, Y + 1.4, D + 2, Y - 3, RED, 0], [D + 2, Y - 3, D + 2, 0, '#8f4d3c', 4]] },
      A = cut([26, 12, 26], three),
      B = cut([26, 20], two),
      E = cut([26, 20], east),
      C = cut([27], low);
    const s = { N: A, W: B, E, NW: B, NE: B, S: C, SE: C, SW: C };
    const BS = cut([26, 20], { ...two, tr: { ...tr, in: 1 } });
    if (L > 0) s.SE = s.SW = BS;
    if (L > 1) s.S = BS;
    if (L > 2) {
      s.NW = s.NE = s.W = A;
      s.E = cut([26, 12, 26], { ...three, ex: east.ex });
    }
    return { R: [63, 45, 15], s, seat: 1, tw: ['N', 'W'], ot: 1 };
  },
  // новая арена «Юнайтед»: три яруса под белым шатром на трёх мачтах
  shat() {
    const o = { r: 0, dy: [0.42, 0.58, 0.7], ex: (D, H, Y) => [[D + 5, Y, D + 8, Y * 0.62, '#e9ecef', 5], [D + 8, Y * 0.62, D + 4, 9, '#e9ecef', 5], [D + 4, 9, D + 4, 0, '#1b252d', 2]] },
      A = cut([27, 18, 32], o);
    return { R: [63, 45, 17], s: Object.fromEntries(SEC.map(k => [k, A])), seat: 1, tent: 1 };
  },
  // английский: четыре отдельные трибуны
  eng(L, cap, v) {
    const [a, i, x] = dig(v),
      mk = (r, j) =>
        cut(r, {
          f: r.length > 1 ? 4 : 2.4,
          rh: r.length > 1 ? 5.4 : 4.2,
          rs: 1.6,
          rc: ROOF(i),
          post: r.length === 1 && i % 3 !== 1,
          gab: j === 0 && (a + i) % 4 === 1,
          tr: r.length > 1 ? { st: 12, up: 5, c: '#e6eaee', in: 1 } : null,
          // одна трибуна обычно новее и обшита иначе
          ex: FAC(j === (x + 1) % 4 ? 'eng' : 'eng', j === (x + 1) % 4 ? a + 3 : a),
        }),
      Q = cap < 13000 ? [[15], [10], [12], [9]] : cap < 22000 ? [[21], [14], [18], [13]] : cap < 32000 ? [[27], [20], [23], [20]] : cap < 45000 ? [[20, 13], [23], [27], [24]] : [[24, 21], [24, 11], [24, 17], [22, 10]];
    if (x % 2) [Q[2], Q[3]] = [Q[3], Q[2]];
    if (L > 0) Q[0] = Q[0].map((x, i, a) => (i === a.length - 1 ? x + 5 : x));
    if (L > 1) Q[2] = up(Q[2]);
    if (L > 2) ((Q[0] = up(Q[0])), (Q[1] = up(Q[1])));
    const s = { N: mk(Q[0], 0), E: mk(Q[1], 1), W: mk(Q[2], 2), S: mk(Q[3], 3) },
      // у части клубов углы застроены
      shut = L > 2 && cap > 20000;
    if (!shut && x % 3 === 2) return { R: [63, 45, 13], s: { ...s, NW: s.W, NE: s.E, SW: s.S, SE: s.S } };
    return { R: [63, 45, 15, shut ? 0 : 13], s: shut ? { ...s, NW: s.E, NE: s.E, SW: s.S, SE: s.S } : s, open: 1, mast: 36 };
  },
  // сплошная чаша под крышей
  bowl(L, cap, v) {
    const [a, i, x] = dig(v),
      base = cap < 26000 ? [22] : cap < 40000 ? [29] : cap < 58000 ? [19, 22] : [20, 14, 20],
      mk = r => cut(r, { f: r.length > 1 ? 8 : 5, rc: ROOF(i), rk: i % 4 === 2 ? 8 : 7, tr: (a + i) % 2 ? { st: 13, up: 4.6, c: '#eceff2', in: 1 } : null, ex: FAC('bowl', a) }),
      A = mk(base),
      B = mk(up(base)),
      M = mk(x % 2 && base.length === 1 ? [Math.round(base[0] * 0.62), Math.round(base[0] * 0.55)] : base),
      s = Object.fromEntries(SEC.map(k => [k, A]));
    // главная трибуна у части клубов выше остальных
    s.N = M;
    if (L > 0) s.N = B;
    if (L > 1) s.S = s.NE = s.NW = B;
    if (L > 2) for (const k of SEC) s[k] = B;
    return { R: [63, 45, 15 + (a % 3) * 4], s };
  },
  // олимпийский: беговая дорожка между полем и трибунами
  track(L, cap, v) {
    const [a, i] = dig(v),
      base = cap < 36000 ? [24] : cap < 52000 ? [31] : [22, 20],
      ro = cap > 60000 ? 1 : i % 3,
      mk = (r, roof) => cut(r, { r: roof ? 1 : 0, f: r.length > 1 ? 9 : 7, rc: ROOF(i + 2), tr: roof ? { st: 15, up: 5, c: '#dfe3e6' } : null, ex: FAC('track', a) }),
      A = mk(base, ro === 1),
      M = mk(base, ro > 0),
      B = mk(up(base), 1),
      s = { E: A, SE: A, S: M, SW: A, W: A, NW: A, N: M, NE: A };
    if (L > 0) s.N = B;
    if (L > 1) s.S = B;
    if (L > 2) for (const k of SEC) s[k] = B;
    return { R: [88, 64, 50], s, track: (a + i) % 4 === 1 ? '#2d5f8e' : '#a8452f', mast: ro === 1 ? 0 : 52 };
  },
  // с башнями по углам
  bash(L, cap, v) {
    const big = cap > 45000,
      mk = r =>
        cut(r, {
          f: 9,
          rh: 7,
          rc: '#aeb6bd',
          ex: (D, H, Y) => (big ? [[D + 3, Y + 1, D + 3, 3, '#cdc9c1', 14], [D + 3, 3, D + 3, 0, '#4d4f52', 1]] : [[D + 2, Y + 1, D + 2, 0, '#b5563c', 6]]),
        }),
      A = mk(big ? [20, 15, 21] : [26, 10]),
      B = mk(big ? [22, 17, 27] : [22, 13, 16]),
      s = Object.fromEntries(SEC.map(k => [k, A]));
    if (L > 0) s.N = B;
    if (L > 1) s.S = B;
    if (L > 2) for (const k of SEC) s[k] = B;
    return { R: [63, 45, big ? 13 : 8], s, bash: big ? 2 : 1 };
  },
  // крутые трибуны, крыша висит на пилонах
  pyl(L, cap) {
    const mk = r => cut(r, { f: 4, rh: 6, dy: [0.47, 0.62, 0.7], rc: '#a9b1b8', ex: (D, H, Y) => [[D + 2.5, Y + 1.2, D + 2.5, Y - 4, '#e4e7e9', 3], [D + 2.5, Y - 4, D + 2.5, 8, '#59636b', 3], [D + 2.5, 8, D + 2.5, 0, 'c1', 0]] }),
      A = mk(cap > 65000 ? [28, 24] : cap > 45000 ? [22, 17] : [27]),
      B = mk(cap > 65000 ? [28, 18, 22] : cap > 45000 ? [22, 13, 16] : [22, 16]),
      s = Object.fromEntries(SEC.map(k => [k, A]));
    if (L > 0) s.N = B;
    if (L > 1) s.S = B;
    if (L > 2) for (const k of SEC) s[k] = B;
    return { R: [63, 45, 9], s, pyl: 1 };
  },
  // современная арена со светящимся боком
  aren(L, cap, v) {
    const [a, i] = dig(v),
      base = cap < 26000 ? [27] : cap < 48000 ? [20, 17] : [21, 13, 21],
      mk = r => cut(r, { f: 7, rh: 6.5, rc: ['#dfe4e8', '#c3cad0', '#eef0f1', '#8d979f'][i % 4], rk: i % 2 ? 7 : 8, ex: FAC('aren', a) }),
      A = mk(base),
      B = mk(up(base)),
      s = Object.fromEntries(SEC.map(k => [k, A]));
    if (L > 0) s.N = B;
    if (L > 1) s.S = s.NE = s.NW = B;
    if (L > 2) for (const k of SEC) s[k] = B;
    return { R: [63, 45, 21], s, seat: 1, form: { l: [0, 5, 3, 7][i % 4], b: 7, k: i % 3 === 2 ? 6 : 0, a: i % 3 === 2 ? 1.4 : 0 } };
  },
  // южноамериканский: бетон, крутые ярусы под открытым небом
  lat(L, cap, v) {
    const [a, i] = dig(v),
      base = cap < 24000 ? [22] : cap < 42000 ? [31] : cap < 60000 ? [18, 22] : [18, 13, 22],
      mk = (r, roof) => cut(r, { r: roof ? 1 : 0, f: 12, dy: [0.46, 0.68, 0.8], rc: ['#b8b2a6', '#e3e0d6', '#8f959a'][i % 3], ex: FAC('lat', a) }),
      A = mk(base),
      N = mk((a + i) % 2 ? base : up(base), i % 2 === 0),
      B = mk(up(base), 0),
      s = Object.fromEntries(SEC.map(k => [k, A]));
    s.N = N;
    // часть чаш старая и неровная: дальний торец ниже
    if (i % 3 === 1 && base.length > 1) s.E = s.NE = s.SE = mk([base[0]], 0);
    if (L > 0) s.S = B;
    if (L > 1) s.W = B;
    if (L > 2) for (const k of SEC) if (k !== 'N') s[k] = B;
    return { R: [63, 45, 15 + (a % 3) * 5], s, mast: 46 };
  },
  // подкова: одна сторона открыта, там табло
  pod(L, cap, v) {
    const [a, i] = dig(v),
      base = cap < 26000 ? [21] : cap < 40000 ? [28] : [19, 19],
      mk = r => cut(r, { f: r.length > 1 ? 6 : 4, rc: ROOF(i), tr: (a + i) % 2 ? null : { st: 14, up: 4, c: '#e9ecef', in: 1 }, ex: FAC('pod', a) }),
      A = mk(base),
      B = mk(up(base)),
      s = { S: A, SW: A, W: A, NW: A, N: A };
    if (L > 0) s.N = B;
    if (L > 1) ((s.E = mk([14])), (s.NW = B));
    if (L > 2) ((s.W = s.SW = s.S = B), (s.E = s.NE = s.SE = A));
    return { R: [63, 45, 15], s, open: 1, board: L < 2 };
  },
  // маленький городской
  mal(L, cap, v) {
    const [a, i, x] = dig(v),
      n = cap > 5500 ? 13 : cap > 3000 ? 10 : 8,
      w = [[0, '#94503c', 4], [0, '#aab2ba', 3], [0, '#a65a42', 22], [0, '#cfc9bb', 1], [0, '#33404a', 2]][i % 5],
      mk = (r, roof) => cut(r, { r: roof ? 1 : 0, f: 1.4, rh: 3.6, rs: 1, th: 0.7, rc: ['#a7afb6', 'c1', '#7c868e', '#e4e7e9', 'c2', '#4d565e'][a % 6], post: 1, ex: wall(0.8, [-2, a % 2 ? '#eceeef' : 'c1', 0], w) }),
      s = { N: mk([n], 1) },
      o = ['W', 'E', 'S'][x % 3];
    if (L > 0 || cap > 5500) s[o] = mk([7], 1);
    if (cap > 3000 && x % 2) s[o === 'E' ? 'W' : 'E'] = mk([5], 0);
    if (L > 1) s.S = mk([8], 1);
    if (L > 2) ((s.N = mk([n + 6], 1)), (s.E = mk([7], 1)));
    return { R: [63, 45, 15, 17], s, open: 1, mast: 21, small: 1 };
  },
};
Object.assign(TYPES, grounds(cut, up));
export const plan = q => {
  const f = TYPES[q.t] || TYPES.bowl,
    P = f(level(q.cap / (q.cap0 || q.cap)), q.cap0 || q.cap, q.v || 0);
  P.t = q.t;
  P.ring = ring(...P.R);
  P.L = Math.max(...Object.values(P.ring).map(p => p[p.length - 1][4]));
  return P;
};

// ---------- сборка ----------
// A арена матча. q: { t, cap0, cap, v, w: { cap: сколько станет, p: готово 0…1 } }, o: { ext снаружи тоже, near камера за южной трибуной }
export function raise(A, q, o) {
  const P = plan(q),
    N = q.w && !q.w.nw ? plan({ ...q, cap: q.w.cap }) : null,
    sk = (A.sk = new Skin()),
    R = P.ring,
    C1 = A.S.o.c1,
    hue = h => (h === 'c1' ? C1 : h === 'c2' ? A.S.o.c2 : h),
    diff = N ? SEC.filter(k => (P.s[k] ? P.s[k].key : '') !== (N.s[k] ? N.s[k].key : '')) : [];
  A.P = P;
  A.RA = P.R[0];
  A.RB = P.R[1];
  A.raw = [];
  A.roofN = [];
  A.cranes = [];
  A.signs = [];
  const near = k => o.near && (k === 'S' || k === 'SE' || k === 'SW'),
    // путь с формой крыши этого вида
    lift = (p, pf) => form(p, P.form, pf, P.R, o.ext, P.L);
  A.lift = lift;
  // N меняет и сам путь, если углы закрылись
  const path = k => (N && diff.includes(k) && N.ring[k]) || R[k];

  // прямой стороне хватает двух точек: кресла и люди рисует шейдер по длине, вид тот же, треугольников вдвое меньше
  const thin = p => (p.length < 9 || p[0][2] === p[p.length - 1][2] ? [p[0], p[p.length - 1]] : p);
  const seats = (p, pf, full, men) => {
      p = thin(p);
      for (const t of pf.t) {
        const n = Math.round(t.n * full);
        if (!n) continue;
        const rows = Array.from({ length: n }, (_, i) => [t.d + i * t.dd, t.y + i * t.dy, i]);
        if (men) A.men.push([p, rows.map(([d, y, i]) => [d, y - 0.12, d + 0.02, y + 1.43, t.k + i])]);
        A.seats.push([p, rows.map(([d, y, i]) => [d, y - 0.1, d + t.dd, y + t.dy - 0.1, t.k + i])]);
      }
    },
    steps = (p, pf, n0, n1) => {
      const all = pf.t.flatMap(t => Array.from({ length: t.n }, (_, i) => [t.d + i * t.dd, t.y + i * t.dy, t.d + (i + 1) * t.dd, t.y + (i + 1) * t.dy])),
        L = all.slice(Math.round(all.length * n0), Math.round(all.length * n1));
      if (!L.length) return;
      const g = [];
      for (const [d, y, e, f] of L) g.push([d, y - 0.1, d, f - 0.1], [d, f - 0.1, e, f - 0.1]);
      A.raw.push([thin(p), g]);
    },
    shell = (p, pf) => {
      p = thin(p);
      A.conc.push([p, pf.c]);
      if (pf.x.length) A.box.push([p, pf.x]);
      if (pf.tp.length) A.tape.push([p, pf.tp]);
    },
    roof = (k, p, pf) => {
      const r = pf.r;
      if (!r) return;
      p = P.form || o.ext ? lift(p, pf) : thin(p);
      if (p[0].length > 5) A.conc.push([p, [[pf.D, pf.Y - 0.3, pf.D, pf.Y + 0.6]]]);
      (near(k) ? A.roofN : A.roofs).push([p, [[r.b, r.yb, r.f, r.yf], [r.f, r.yf, r.f, r.yf + r.th, 1]]]);
      A.lamp.push([p, [[r.f - 0.08, r.yf + 0.25, r.f - 0.08, r.yf + r.th - 0.2]]]);
      if (near(k)) return;
      const e = pf.ex.length ? pf.ex[0][0] : r.b;
      sk.rib(p, [r.f, r.yf + r.th, e, r.yb + r.th], hue(pf.o.rc || '#d3d8dd'), pf.o.rk || 7);
    },
    // фермы над крышей и колонны за трибуной
    truss = (p, pf, part = 1) => {
      const t = pf.o.tr,
        r = pf.r;
      if (!t || !r) return;
      const n = Math.max(1, Math.round((p[p.length - 1][4] - p[0][4]) / t.st)),
        D = pf.D + 4,
        w = 0.42;
      p = lift(p, pf);
      for (let i = 0; i <= n; i++) {
        if ((i + 0.5) / (n + 1) > part) break;
        const g = mid(p, n ? i / n : 0.5),
          a = pt(g, D, r.yb + r.th + t.up),
          b = pt(g, D, r.yb + r.th + 0.4),
          c = pt(g, r.f + 1, r.yf + r.th + 0.5),
          e = pt(g, r.f + 1, r.yf + r.th + 0.9),
          m = 5;
        if (!o.ext) {
          // в матче ферма это верхний пояс и один щит с решёткой: вместо 88 треугольников 12
          sk.beam(a, e, w, t.c);
          const l = Math.hypot(a[0] - e[0], a[2] - e[2]) / 4;
          sk.two(b, c, e, a, t.c, 11, [0, 0, 0, l, 1, l, 1, 0]);
          continue;
        }
        sk.beam(a, e, w, t.c);
        sk.beam(b, c, w * 0.8, t.c);
        if (o.ext && !t.in) {
          sk.beam(at(g, D, 0), a, w * 1.5, t.c);
          sk.beam(at(g, D + 5, 0), at(g, D, r.yb - 2), w, t.c);
        }
        for (let j = 0; j < m; j++) {
          const u = [0, 1, 2].map(x => lerp(a[x], e[x], j / m)),
            v = [0, 1, 2].map(x => lerp(b[x], c[x], (j + 0.6) / m)),
            z = [0, 1, 2].map(x => lerp(a[x], e[x], (j + 1) / m));
          sk.beam(u, v, w * 0.5, t.c);
          if (j < m - 1) sk.beam(v, z, w * 0.5, t.c);
        }
      }
    },
    // торец трибуны там, где сосед другой
    cap = (g, pf, hh = '#aeb4ba') => {
      const f = (d, y) => at(g, d, y),
        W = pf.ex.length ? pf.ex[0][0] : pf.D;
      pf.t.forEach((t, i) => {
        const y0 = i ? t.y - 1.9 : 0,
          e = t.d + t.n * t.dd,
          y = t.y + t.n * t.dy;
        sk.two(f(t.d - 0.25, y0), f(e, y0), f(e, y), f(t.d - 0.25, t.y), hh, 1);
      });
      if (o.ext) for (const [d, y, e, v] of pf.ex) sk.two(f(pf.D - 0.1, v), f(e, v), f(d, y), f(pf.D - 0.1, y), hh, 1);
      else sk.two(f(pf.D - 0.1, 0), f(W, 0), f(W, pf.Y), f(pf.D - 0.1, pf.Y), hh, 1);
      if (pf.t.length > 1) sk.two(f(pf.t[1].d + 2.7, 0), f(pf.D, 0), f(pf.D, pf.H), f(pf.t[1].d + 2.7, pf.t[1].y - 2.4), hh, 1);
      if (pf.r) {
        const t = pf.t[pf.t.length - 1],
          m = t.d + t.n * t.dd * 0.45 - t.d * 0.45,
          y = t.y + (m - t.d) * (t.dy / t.dd) + 1.4,
          ry = d => lerp(pf.r.yf, pf.r.yb, (d - pf.r.f) / (pf.r.b - pf.r.f));
        sk.two(f(m, y), f(pf.D, pf.H), f(pf.D, pf.Y), f(m, ry(m)), '#7f8a93', 3);
        sk.two(f(pf.r.f, pf.r.yf), f(pf.r.b, pf.r.yb), f(pf.r.b, pf.r.yb + pf.r.th), f(pf.r.f, pf.r.yf + pf.r.th), hue(pf.o.rc || '#d3d8dd'), 0);
      }
    },
    out = (p, pf) => {
      p = lift(p, pf);
      for (const [a, b, c, d, h, k] of pf.ex) sk.rib(p, [a, b, c, d], hue(h), k);
    };

  // трибуна готова
  const built = (k, p, pf) => {
    seats(p, pf, 1, !o.empty);
    shell(p, pf);
    roof(k, p, pf);
    if (!near(k)) truss(p, pf);
    if (o.ext) out(p, pf);
    if (pf.o.post && pf.r && !near(k)) for (let i = 0; i <= 8; i++) ((g => sk.beam(at(g, pf.r.f + 0.7, 1), at(g, pf.r.f + 0.7, pf.r.yf), 0.24, '#e7eaec'))(mid(p, i / 8)));
    if (pf.o.gab && pf.r && !near(k)) {
      const g = [-0.09, 0, 0.09].map(x => mid(p, 0.5 + x)),
        a = at(g[0], pf.r.f - 0.1, pf.r.yf + 1.4),
        b = at(g[1], pf.r.f - 0.1, pf.r.yf + 5.6),
        c = at(g[2], pf.r.f - 0.1, pf.r.yf + 1.4);
      sk.two(a, c, b, b, C1, 0);
    }
  };
  // стройка: ограда, снятая крыша, каркас, бетон, кресла, фермы
  const works = (k, p, p0, p1, x) => {
    const D = Math.max(p0 ? p0.D : 0, p1.D),
      col = '#e4a11b';
    if (x < 0.14 && p0) {
      seats(p, p0, 1, 0);
      shell(p, p0);
      roof(k, p, p0);
      if (!near(k)) truss(p, p0);
      if (o.ext) out(p, p0);
    } else {
      A.conc.push([p, p1.c.slice(0, 2)]);
      const c = cl((x - 0.12) / 0.45),
        s = cl((x - 0.6) / 0.3);
      // бетон растёт вверх, за ним идут кресла
      const n0 = p0 && p0.t[0].n === p1.t[0].n ? p0.t[0].n / p1.t.reduce((a, t) => a + t.n, 0) : 0.18,
        cc = lerp(n0, 1, c);
      let left = s;
      steps(p, p1, s, cc);
      if (s > 0) {
        const all = p1.t.reduce((a, t) => a + t.n, 0);
        left = Math.round(all * s);
        for (const t of p1.t) {
          const m = Math.min(t.n, left);
          left -= m;
          if (m) seats(p, { t: [{ ...t, n: m }] }, 1, 0);
        }
      }
      if (cc > 0.98) shell(p, { ...p1, c: p1.c.slice(2) });
      // каркас из балок
      if (!near(k)) {
        const n = Math.max(1, Math.round((p[p.length - 1][4] - p[0][4]) / 8)),
          h = p1.H * cl(0.35 + x * 1.3);
        for (let i = 0; i <= n; i++) {
          const g = mid(p, i / n);
          sk.beam(at(g, p1.D + 1, 0), at(g, p1.D + 1, h), 0.6, col);
          sk.beam(at(g, p1.D * 0.55, 0), at(g, p1.D * 0.55, Math.min(h, p1.H * 0.5)), 0.6, col);
          p1.t.forEach(t => {
            const e = t.d + t.n * t.dd,
              y = t.y + t.n * t.dy;
            if (t.y - 1 < h) sk.beam(at(g, t.d + 1, t.y - 1.4), at(g, lerp(t.d + 1, e, cl((h - t.y) / (y - t.y))), lerp(t.y - 1.4, y - 1, cl((h - t.y) / (y - t.y)))), 0.5, col);
          });
          for (let y = 6; y < h; y += 6.5) if (i < n) sk.beam(at(g, p1.D + 1, y), at(mid(p, (i + 1) / n), p1.D + 1, y), 0.35, col);
        }
        truss(p, p1, cl((x - 0.62) / 0.2));
      }
      if (x > 0.84) roof(k, x > 0.93 ? p : p.slice(0, Math.max(2, Math.ceil(p.length * 0.55))), p1);
      if (o.ext) {
        if (x < 0.9) sk.rib(p, [p1.D + 3.4, p1.H * cl(0.25 + x), p1.D + 3.4, 0], '#3f7a56', 12);
        if (x > 0.7) out(p.slice(0, Math.max(2, Math.ceil(p.length * cl((x - 0.7) / 0.28)))), p1);
      }
    }
    if (o.ext) {
      sk.rib(p, [D + 15, 2.6, D + 15, 0], C1, 0);
      sk.rib(p, [D + 14.9, 0, D + 14.9, 2.6], '#e8eaec', 0);
    }
    if (k.length === 1 || !diff.some(d => d.length === 1)) {
      const c = [0.22, 0.78].slice(0, k === 'N' || k === 'S' || diff.length < 3 ? 2 : 1);
      for (const f of c) {
        const g = mid(p, f),
          a = at(g, D + 7, 0);
        A.cranes.push([a[0], a[2], p1.Y + 16 + f * 9, f * 5 + A.cranes.length * 1.7]);
      }
    }
  };
  // очередь: стройка идёт по секторам друг за другом, поэтому закрыта только часть мест
  const m = diff.length,
    prog = i => (m < 2 ? q.w.p : cl((q.w.p - (i / m) * 0.55) / 0.45));
  A.busy = {};
  for (const k of SEC) {
    const p = path(k),
      i = diff.indexOf(k),
      a = P.s[k],
      b = N && N.s[k];
    if (i >= 0 && b) {
      const x = prog(i);
      if (x >= 1) built(k, p, b);
      else if (x > 0.001) {
        works(k, p, a, b, x);
        A.busy[k] = x;
      } else if (a) built(k, p, a);
    } else if (a) built(k, p, a);
  }
  // торцы
  const now = k => (A.busy[k] || (diff.includes(k) && prog(diff.indexOf(k)) >= 1 && N.s[k]) ? N.s[k] : P.s[k]);
  SEC.forEach((k, i) => {
    const a = now(k);
    if (!a || near(k)) return;
    const p = path(k),
      l = now(SEC[(i + 7) % 8]),
      r = now(SEC[(i + 1) % 8]);
    if (A.busy[k] && A.busy[k] >= 0.14 && A.busy[k] < 0.6) return;
    if (!l || l.key !== a.key) cap(p[0], a);
    if (!r || r.key !== a.key) cap(p[p.length - 1], a);
  });
  extras(A, P, o, sk, hue, now);
  // какие трибуны стоят сегодня: по ним вешают буквы
  A.cur = Object.fromEntries(SEC.filter(k => now(k) && !(A.busy[k] >= 0.14)).map(k => [k, now(k)]));
  return P;
}

// что есть только у этого вида: мачты, башни, пилоны, шатёр, табло
function extras(A, P, o, sk, hue, now) {
  const [a, b, r] = P.R,
    N = now('N') || P.s.N,
    W = now('W') || N,
    E = now('E') || W,
    // для крыш и мачт путь с подъёмом, если он у этого вида есть
    R = Object.fromEntries(SEC.filter(k => P.ring[k]).map(k => [k, now(k) ? A.lift(P.ring[k], now(k)) : P.ring[k]]));
  if (P.tw && o.ext)
    for (const k of P.tw)
      for (const f of k === 'N' ? [0.01, 0.17, 0.83, 0.99] : [0.03, 0.97]) {
        const pf = now(k),
          g = at(mid(R[k], f), pf.D + 7, 0);
        sk.box(g[0], 0, g[2], k === 'N' ? 7 : 8, pf.Y - 8, k === 'N' ? 8 : 7, '#e3e6e9', 3);
        sk.box(g[0], pf.Y - 8, g[2], 7.4, 1.6, 7.4, hue('c1'), 0);
      }
  if (P.mast) {
    const x = a + (P.small ? 4 : W.D * 0.35 + 5),
      z = b + (P.small ? 2 : N.D * 0.35 + 6);
    if (P.track || !P.open) {
      for (const i of [-1, 1]) for (const j of [-1, 1]) if (!(o.near && j > 0)) A.mast(i * (a * 0.72 + W.D * 0.8), j * (b * 0.74 + N.D * 0.86), Math.max(P.mast, N.Y + 14));
    } else for (const i of [-1, 1]) for (const j of [-1, 1]) A.mast(i * x, j * z, P.mast);
  }
  if (P.bash) {
    // круглые башни с пандусами или квадратные, на них лежат красные балки
    const d = N.D + 5,
      y = N.Y + 9,
      L = [];
    for (const k of ['SE', 'SW', 'NW', 'NE']) L.push(at(mid(R[k], 0.5), d - 1, 0));
    if (P.bash > 1) for (const [k, f] of [['N', 0.25], ['N', 0.75], ['S', 0.25], ['S', 0.75], ['E', 0.5], ['W', 0.5]]) L.push(at(mid(R[k], f), (now(k) || N).D + 6, 0));
    L.forEach((g, i) => {
      if (o.near && g[2] > 0) return;
      if (P.bash > 1) sk.tube(g[0], g[2], 5.4, 0, i < 4 ? y : N.Y - 3, 14, '#cfcbc3', 14);
      else sk.box(g[0], 0, g[2], 9, y, 9, '#b5563c', 6, 0, '#8d3f2c');
    });
    const c = L.slice(0, 4);
    for (const [i, j] of [[0, 1], [2, 3], [1, 2], [3, 0]]) {
      if (o.near && c[i][2] > 0 && c[j][2] > 0) continue;
      sk.beam([c[i][0], y + 1.6, c[i][2]], [c[j][0], y + 1.6, c[j][2]], P.bash > 1 ? 4.2 : 2.6, P.bash > 1 ? '#c23a2b' : '#e8e8e6', 11);
    }
  }
  if (P.pyl) {
    const h = P.pc || ['#f2c414', '#e8ebee', 'c1'][(A.S.o.std.v || 0) % 3];
    for (const [k, f] of [['N', 0], ['N', 1], ['S', 0], ['S', 1], ['E', 0], ['E', 1], ['W', 0], ['W', 1]]) {
      if (o.near && (k === 'S' || f === (k === 'E' ? 1 : 0))) if (k === 'S' || k === 'E' || k === 'W') continue;
      const pf = now(k) || N,
        g = mid(R[k], f),
        t = pt(g, pf.D + 2, pf.Y + 21);
      sk.beam(at(g, pf.D + 4.5, 0), t, 1.9, hue(h));
      sk.beam(at(g, pf.D + 12, 0), pt(g, pf.D + 3, pf.Y + 6), 0.9, hue(h));
      for (const e of [0.12, 0.4, 0.7, 1]) sk.beam(t, pt(mid(R[k], f ? 1 - e * 0.45 : e * 0.45), pf.D * 0.3, pf.r.yf + 1.8), 0.22, '#e6e9ec');
      sk.beam(t, pt(g, pf.D * 0.25, pf.r.yf + 1.8), 0.3, '#e6e9ec');
    }
  }
  if (P.board) {
    const x = a + 9;
    sk.box(x + 0.6, 4, 0, 1, 11, 26, '#15181c', 0);
    sk.quad([x, 5, 12], [x, 5, -12], [x, 14, -12], [x, 14, 12], hue('c1'), 16);
    for (const z of [-9, 9]) sk.beam([x + 0.6, 0, z], [x + 0.6, 4, z], 0.7, '#8b939a');
  }
  if (P.tent) A.tent = tent(A, P, o, sk, 1);
  if (P.fam) famous(A, P, o, sk, hue, now, R, { N, W, E, a, b });
  if (o.ext && !P.tent) dress(A, P, sk, hue, now);
  if (A.S.o.std.arch) {
    // арка над трибуной
    let q = null;
    const S = 26;
    for (let i = 0; i <= S; i++) {
      const t = (i / S) * Math.PI,
        g = [Math.cos(t) * 118, Math.sin(t) * 100, -b - 12 - Math.sin(t) * 16];
      if (q) sk.beam(q, g, 3.6, '#f1f3f5', 11);
      if (i > 3 && i < S - 3 && i % 2) sk.beam(g, [g[0] * 0.62, N.Y + 1, -b - 8], 0.18, '#dfe3e6');
      q = g;
    }
  }
}

// арка из решётки: концы на земле или на крыше
const arch = (sk, a, b, h, w, c, bow = [0, 0], S = 22, from = 0) => {
  let q = null;
  for (let i = 0; i <= S; i++) {
    const t = (i / S) * Math.PI,
      f = (1 - Math.cos(t)) / 2,
      k = Math.sin(t),
      g = [lerp(a[0], b[0], f) + bow[0] * k, lerp(a[1], b[1], f) + h * k, lerp(a[2], b[2], f) + bow[1] * k];
    if (q && g[1] >= from) sk.beam(q, g, w, c, 11);
    q = g;
  }
};
// приметы известных стадионов
function famous(A, P, o, sk, hue, now, R, { N, W, E, a, b }) {
  const DN = N.D,
    DW = W.D;
  // спицы: наклонные мачты по кругу и тросы к краю крыши
  if (P.spk)
    for (let i = 0; i < P.spk; i++) {
      const L = SEC.filter(k => R[k]),
        T0 = L.reduce((x, k) => x + R[k][R[k].length - 1][4] - R[k][0][4], 0);
      let l = ((i + 0.5) / P.spk) * T0,
        k = L[0];
      for (const q of L) {
        const e = R[q][R[q].length - 1][4] - R[q][0][4];
        if (l <= e) {
          k = q;
          break;
        }
        l -= e;
      }
      if (o.near && k[0] === 'S') continue;
      const pf = now(k) || N,
        g = mid(R[k], l / Math.max(1, R[k][R[k].length - 1][4] - R[k][0][4])),
        t = pt(g, pf.D + 7, pf.Y + (P.sph || 12));
      sk.beam(pt(g, pf.D + 2.5, pf.Y - 6), t, 1, P.spc);
      if (!pf.r) continue;
      sk.beam(t, pt(g, pf.r.f + 1, pf.r.yf + 1.6), 0.26, '#eef0f2');
      if (o.ext) sk.beam(t, pt(g, pf.D + 4, pf.Y - 12), 0.22, '#eef0f2');
    }
  // две пары мачт над торцами или четыре по углам
  if (P.amast)
    for (const k of P.amast > 1 ? ['NE', 'NW', 'SE', 'SW'] : ['E', 'W'])
      for (const f of P.amast > 1 ? [0.5] : [-1, 1]) {
        if (o.near && (k[0] === 'S' || (k.length === 1 && f > 0 === (k === 'E')))) continue;
        const pf = now(k) || N,
          g = P.amast > 1 ? mid(R[k], 0.5) : mid(R[k], 0.5 + f * 0.16),
          t = pt(g, pf.D * 0.95, pf.Y + (P.amast > 1 ? 22 : 34)),
          h = P.amast > 1 ? '#e9ecee' : '#f1f3f4';
        sk.beam(at(g, pf.D + 10, 0), t, 1.8, h);
        if (P.amast > 1) sk.beam([t[0], t[1] - 1, t[2]], [t[0], t[1] + 5, t[2]], 4.4, '#dfe6ea', 11);
        else sk.beam(at(mid(R[k], 0.5 + f * 0.05), pf.D + 10, 0), t, 1.4, h);
        for (const e of [-0.42, -0.2, 0.1, 0.4]) sk.beam(t, pt(mid(R[k], cl(0.5 + (P.amast > 1 ? e : f * 0.16 + e))), pf.r.f + 2, pf.r.yf + 2), 0.24, '#e9ecee');
        sk.beam(t, pt(g, pf.D + 13, 9), 0.3, '#e9ecee');
      }
  // четыре световые башни по углам
  if (P.lt)
    for (const i of [-1, 1])
      for (const j of [-1, 1]) {
        if (o.near && j > 0) continue;
        const x = i * (a + DW * 0.72 + 3),
          z = j * (b + DN * 0.72 + 3),
          h = N.Y + 34;
        for (const [p, q] of [[-2.4, -2.4], [2.4, -2.4], [2.4, 2.4], [-2.4, 2.4]]) sk.beam([x + p, 0, z + q], [x + p, h, z + q], 0.8, '#c3c9ce');
        for (const [p, q, w, e] of [[0, -2.4, 4.8, 0.12], [0, 2.4, 4.8, 0.12], [-2.4, 0, 0.12, 4.8], [2.4, 0, 0.12, 4.8]]) sk.box(x + p, 8, z + q, w, h - 9, e, '#dfe8ee', 16);
        for (const u of [-1, 1]) sk.beam([x, h - 3, z], [x * 0.55 + u * i * 9, N.Y, z * 0.5 - u * j * 9], 0.28, '#dfe3e6');
      }
  // круглые пандусы вокруг чаши
  if (P.ramp && o.ext) {
    const L = [['NE', 0.5], ['SE', 0.5], ['SW', 0.5], ['NW', 0.5], ['N', 0.3], ['N', 0.7], ['S', 0.3], ['S', 0.7]].slice(0, P.ramp);
    for (const [k, f] of L) {
      const pf = now(k) || N,
        g = at(mid(R[k], f), pf.D + (R[k][0][6] != null ? 11 : 9) + (k.length === 1 ? (P.form ? P.form.b : 0) : 0), 0);
      sk.tube(g[0], g[2], 6.4, 0, pf.Y * 0.72, 16, '#c9ccce', 14, 6.4, '#8b9196');
    }
  }
  // арки вдоль длинных сторон
  if (P.arc) {
    const [, h, f, c] = P.arc;
    for (const j of [-1, 1]) {
      if (o.near && j > 0) continue;
      const z = j * (b + DN * f * 0.42),
        x = a + DW + 6,
        y = f > 1 ? N.Y - 6 : N.Y + 1;
      arch(sk, [-x, y - 8, z], [x, y - 8, z], h + 8, 3.4, c, [0, 0], 26);
      for (let i = 1; i < 12; i++) {
        const t = (i / 12) * 2 - 1,
          k = Math.sqrt(1 - t * t);
        sk.beam([x * t, y - 8 + (h + 8) * k, z], [x * t, N.Y + 1, j * (b + DN * (f > 1 ? 0.15 : 0.6))], 0.24, '#e9ecee');
      }
    }
  }
  // красные арки над каждой стороной
  if (P.arc4)
    for (const [k, d] of [['N', DN], ['S', DN], ['E', DW], ['W', DW]]) {
      if (o.near && k === 'S') continue;
      const pf = now(k) || N,
        p = R[k],
        m = mid(p, 0.5),
        y = pf.Y - 2,
        e0 = at(p[0], d * 0.42, y),
        e1 = at(p[p.length - 1], d * 0.42, y),
        ex = k === 'N' || k === 'S' ? [Math.sign(e0[0]) * 24, 0] : [0, Math.sign(e0[2]) * 20];
      arch(sk, [e0[0] + ex[0], y, e0[2] + ex[1]], [e1[0] - ex[0], y, e1[2] - ex[1]], 19 + (P.form ? P.form.l * m[3] * m[3] : 0), 2.6, P.arc4, [0, 0], 20);
      for (let i = 1; i < 10; i++) {
        const f = i / 10,
          t = f * 2 - 1,
          s = [lerp(e0[0] + ex[0], e1[0] - ex[0], f), y + (19 + (P.form ? P.form.l * m[3] * m[3] : 0)) * Math.sqrt(1 - t * t), lerp(e0[2] + ex[1], e1[2] - ex[1], f)],
          g = mid(p, cl(f * 1.3 - 0.15));
        sk.beam(s, pt(g, d * 0.15, pf.r.yf + 1.6), 0.2, '#dfe3e6');
        sk.beam(s, pt(g, d * 0.75, pf.r.yb + 0.5), 0.2, '#dfe3e6');
      }
    }
  // тросы через поле между двумя крышами
  if (P.cab) for (let i = -8; i <= 8; i++) sk.beam([i * 6, N.Y - 1.4, -b - N.r.f], [i * 6, N.Y - 1.4, b + N.r.f], 0.16, '#d9dcde');
  // скала за воротами
  if (P.rock) {
    const h = (i, j) => (j < 1 ? 0 : [9, 24, 34, 41, 44][Math.min(4, j - 1)] * (0.82 + 0.3 * Math.abs(Math.sin(i * 2.7 + j * 1.9)))),
      q = (i, j) => [-a - 7 - j * (j < 3 ? 5 : 13) - 3 * Math.sin(i * 1.7 + j), h(i, j), i * 9 + 2 * Math.sin(j * 3 + i)];
    for (let i = -9; i < 9; i++) for (let j = 0; j < 6; j++) sk.quad(q(i + 1, j), q(i, j), q(i, j + 1), q(i + 1, j + 1), ['#8d8577', '#9a9182', '#7f7869', '#a39a8a'][(i * 3 + j * 5 + 40) & 3], j > 3 ? 26 : 0);
  }
  // узкая высокая башня рядом со стадионом
  if (P.towr && o.ext) {
    const pf = now('S') || N,
      z = b + pf.D + 10;
    if (P.towr > 1) {
      sk.box(a * 0.4, 0, z + 6, 6, 74, 4, '#dfe6ea', 1);
      sk.box(a * 0.4, 62, z + 6, 8, 9, 6, hue('c1'), 0);
    } else {
      sk.box(0, 0, z, 3.4, 56, 5.4, '#e4dfd2', 1);
      sk.box(0, 44, z, 5.6, 2.4, 7.4, '#d9d3c4', 0);
      sk.beam([0, 56, z], [0, 66, z], 0.4, '#8a8f94');
    }
  } else if (P.towr > 1 && !o.ext) sk.box(-a * 0.4, 0, -b - N.D - 14, 6, 74, 4, '#dfe6ea', 1);
  // колонны широкого навеса
  if (P.col && o.ext)
    for (const k of SEC) {
      const pf = now(k),
        p = R[k];
      if (!p || !pf) continue;
      const m = Math.max(1, Math.round((p[p.length - 1][4] - p[0][4]) / 12));
      for (let i = 0; i <= m; i++) {
        const g = mid(p, i / m),
          t = pt(g, pf.D + 18.6, pf.Y - 0.6);
        sk.beam(at(g, pf.D + 16 + (P.form ? P.form.b * 0.4 : 0), 0), t, 0.8, '#eceff1');
        sk.beam(at(g, pf.D + 16 + (P.form ? P.form.b * 0.4 : 0), pf.Y * 0.55), pt(g, pf.D + 8, pf.Y - 0.6), 0.5, '#eceff1');
      }
    }
  // домик в углу у реки
  if (P.hut) {
    const x = a - 3,
      z = -b - 6;
    sk.box(x, 0, z, 13, 7.5, 9, '#9d5540', o.ext ? 22 : 0);
    sk.quad([x - 7, 7.5, z + 5], [x + 7, 7.5, z + 5], [x + 7, 11, z], [x - 7, 11, z], '#4a4c50', 7);
    sk.quad([x + 7, 7.5, z - 5], [x - 7, 7.5, z - 5], [x - 7, 11, z], [x + 7, 11, z], '#4a4c50', 7);
    sk.box(x, 4, z + 5, 11, 1, 1.6, '#e9ecee', 0);
  }
}
// подробности снаружи: входы с козырьками, лестничные башни, полотна, техника на крыше, прожекторы, скамейки
function dress(A, P, sk, hue, now) {
  const v = A.S.o.std.v || 0,
    bil = P.small ? 34 : 24;
  A.gates = [];
  for (const k of SEC) {
    const pf = now(k),
      raw = P.ring[k];
    if (!pf || !raw || !pf.ex.length || (A.busy[k] && A.busy[k] < 1)) continue;
    const p = A.lift(raw, pf),
      L = pf.ex[pf.ex.length - 1],
      d0 = L[2],
      len = p[p.length - 1][4] - p[0][4],
      n = Math.max(1, Math.round((len * (1 + pf.D / 90)) / bil)),
      flat = Math.abs(L[0] - L[2]) < 2.6 && L[1] > 5.4,
      grass = L[5] === 26;
    // цоколь
    sk.rib(p, [d0 + 1.6, 0.5, d0 - 0.2, 0.5], '#b3b2ab', 1);
    sk.rib(p, [d0 + 1.6, 0.5, d0 + 1.6, 0], '#8f8e88', 1);
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n,
        g = mid(p, f),
        ry = Math.atan2(g[2], g[3]),
        c = pt(g, d0 + 0.4, 0),
        out = d => pt(g, d0 + d, 0);
      if (!P.small || i % 2 === 0) A.gates.push([c[0], c[2], g[2], g[3]]);
      if (grass) {
        const s = out(1);
        sk.box(s[0], 0, s[2], 9, 5, 8, '#dfe3e5', 1, ry);
        continue;
      }
      const h = Math.min(4.3, L[1] - 1);
      sk.box(c[0], 0.1, c[2], P.small ? 3 : 6.4, h, 1.2, '#20262b', 27, ry, '#5b6268');
      const q = out(2.3);
      if (flat || P.fam) sk.box(q[0], h + 0.1, q[2], P.small ? 3.6 : 8.2, 0.4, 4.2, i % 2 ? hue('c1') : '#e6e8ea', 0, ry);
      // полотна в цветах клуба между входами
      if (flat && L[1] > 9 && n > 1 && ![2, 15, 19, 20].includes(L[5])) {
        const w = mid(p, (i + 1) / n),
          b0 = Math.max(4, L[1] * 0.35),
          b1 = Math.min(L[1] - 0.6, b0 + 8.5),
          m = pt(w, d0 + 0.45, 0),
          t = [w[3] * 1.15, -w[2] * 1.15],
          Q = (s, y) => [m[0] + t[0] * s, y, m[2] + t[1] * s];
        if (i < n - 1) sk.two(Q(-1, b0), Q(1, b0), Q(1, b1), Q(-1, b1), hue((i + v) % 3 ? 'c1' : 'c2'), 0);
      }
    }
    // лестничные башни у бетонных и каркасных чаш
    if (!P.fam && !P.small && flat && (v >> 1) % 2 && k.length === 2 && !P.bash) {
      const g = mid(p, 0.5),
        c = pt(g, d0 + 2, 0),
        ry = Math.atan2(g[2], g[3]);
      sk.box(c[0], 0, c[2], 8, pf.Y - 2, 6, v % 3 ? '#c6cbd0' : '#8f4c3a', v % 3 ? 1 : 22, ry);
      const e = pt(g, d0 + 5.1, 0);
      sk.box(e[0], 1, e[2], 3, pf.Y - 5, 0.4, '#27333c', 2, ry);
    }
    // крыша: дорожка для рабочих, техника, прожекторы по краю
    if (pf.r) {
      const r = pf.r,
        W = pf.ex[0][0] - r.f,
        yy = d => lerp(r.yf, r.yb, (d - r.f) / (r.b - r.f)) + r.th;
      const da = r.f + 1.4;
      if (![23, 24].includes(pf.o.rk)) sk.rib(p, [da, yy(da) + 0.35, da + 1.1, yy(da + 1.1) + 0.35], '#8b9298', 3);
      const m = Math.max(1, Math.round(len / 13));
      for (let i = 0; i < m; i++) {
        const g = mid(p, (i + 0.5) / m),
          ry = Math.atan2(g[2], g[3]),
          a = pt(g, r.f + 0.6, yy(r.f + 0.6) + 0.5);
        sk.box(a[0], a[1], a[2], 3.6, 0.9, 0.5, '#2a2f34', 0, ry);
        const b = pt(g, r.f + 0.28, yy(r.f + 0.6) + 0.6);
        sk.box(b[0], b[1], b[2], 3.2, 0.7, 0.2, '#f4f7ff', 16, ry);
        if ([7, 3].includes(pf.o.rk || 7) && i % 2 && W > 14) {
          const e = pt(g, r.f + W * 0.62, yy(r.f + W * 0.62));
          sk.box(e[0], e[1], e[2], 4.4, 1.5, 2.6, '#9aa1a7', 3, ry);
        }
      }
      // солнечные батареи или светлая полоса у края
      if (!P.fam && (pf.o.rk || 7) === 7 && W > 12 && k.length === 1) {
        if (v % 5 === 2) sk.rib(p, [r.f + W * 0.3, yy(r.f + W * 0.3) + 0.3, r.f + W * 0.56, yy(r.f + W * 0.56) + 0.3], '#1f2c44', 2);
        else if (v % 5 > 2) sk.rib(p, [r.f + 3, yy(r.f + 3) + 0.12, r.f + 3 + W * 0.2, yy(r.f + 3 + W * 0.2) + 0.12], '#e6eef2', 8);
      }
    }
  }
  // скамейки запасных у ближней бровки
  for (const x of [-15, 15]) {
    const z = P.R[1] - 3.4;
    sk.box(x, 0, z + 0.9, 9, 2.1, 0.12, '#8fa3ad', 2);
    sk.box(x, 2, z, 9.2, 0.12, 2, hue('c1'), 0);
    sk.box(x, 0.1, z + 0.4, 8.4, 0.5, 0.6, hue('c1'), 0);
    for (const e of [-4.5, 4.5]) sk.box(x + e, 0, z, 0.1, 2.1, 1.9, '#8fa3ad', 2);
  }
}

// ---------- шатёр на трёх мачтах ----------
const TENT_VS = 'varying vec2 u;varying vec3 wp,n;void main(){u=uv;wp=(modelMatrix*vec4(position,1.)).xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}';
const TENT_FS = `precision highp float;uniform vec3 uS,uSc,uSk,uGd,uFg,c1;uniform float uNt,uK;varying vec2 u;varying vec3 wp,n;
float gr(float x,float s,float w){float f=(fract(x/s+.5)-.5)*s,a=fwidth(x)+1e-4;return clamp(.5+(w-abs(f))/a,0.,1.)*min(1.,2.*w/a);}
void main(){if(uK<1.&&fract(u.x+.08)>uK)discard;vec3 N=normalize(n);bool top=gl_FrontFacing;if(!top)N=-N;
 float s=max(gr(u.x*72.,1.,.035),gr(u.y*9.,1.,.02));vec3 o=vec3(.86,.88,.9);
 float d=max(dot(N,uS),0.);vec3 l=uSc*(d*.85+(top?.12:.34))+uSk*.5;
 o=o*l*(1.-.32*s);
 float g=smoothstep(.0,.5,u.y)*(1.-smoothstep(.55,1.,u.y));
 o+=uNt*mix(vec3(.62,.64,.7),c1*1.2+.03,smoothstep(.35,.95,u.y)*.85)*(top?.2+.16*g:.42)*(1.-.4*s);
 gl_FragColor=vec4(mix(o,uFg,smoothstep(300.,1200.,distance(cameraPosition,wp))*.6),1.);${OUT}}`;
export const MASTS = [[0, -176, 184], [-172, 84, 140], [172, 84, 140]];
export function tent(A, P, o, sk, part, mast = 1) {
  const Y = P.s.N.Y,
    // в матче шатёр виден только снизу и издали
    NA = o.ext ? 108 : 72,
    NR = o.ext ? 22 : 13,
    p = [],
    u = [],
    ix = [],
    H = (x, z, k) => {
      let y = Y + 9 - 3 * k - (Y - 24) * Math.pow(cl((k - 0.68) / 0.32), 1.3);
      for (const [mx, mz, mh] of MASTS) y += mh * 0.46 * Math.exp(-Math.hypot(x - mx, z - mz) / 17) + mh * 0.1 * Math.exp(-Math.hypot(x - mx, z - mz) / 60);
      return y;
    },
    edge = t => {
      let r = 152;
      for (const [mx, mz] of MASTS) r += 58 * Math.pow(Math.max(0, Math.cos(t - Math.atan2(mz, mx))), 5);
      return r + 7 * Math.cos(t * 12);
    };
  for (let i = 0; i <= NA; i++) {
    const t = (i / NA) * Math.PI * 2,
      c = Math.cos(t),
      s = Math.sin(t),
      e = edge(t);
    for (let j = 0; j <= NR; j++) {
      const k = j / NR,
        x = lerp(c * 50, c * e * 1.06, k),
        z = lerp(s * 33, s * e * 0.98, k);
      p.push(x, H(x, z, k), z);
      u.push(i / NA, k);
    }
  }
  for (let i = 0; i < NA; i++)
    for (let j = 0; j < NR; j++) {
      const a = i * (NR + 1) + j;
      ix.push(a, a + NR + 1, a + 1, a + 1, a + NR + 1, a + NR + 2);
    }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
  g.setIndex(ix);
  g.computeVertexNormals();
  // мачты: светлые лезвия, ванты к краям шатра
  for (const [x, z, h] of MASTS) {
    if (o.near && z > 0) continue;
    const l = Math.hypot(x, z),
      ox = (x / l) * 9,
      oz = (z / l) * 9,
      n = Math.max(1, Math.round(7 * mast)),
      q = f => [lerp(x + ox, x - ox * 0.4, f), h * f, lerp(z + oz, z - oz * 0.4, f)];
    for (let i = 0; i < n; i++) sk.beam(q(i / 7), q((i + 1) / 7), lerp(6, 1.6, i / 7), i === 6 ? hueOf(A) : '#eef1f3');
    if (mast >= 1 && part > 0.05) {
      const t0 = Math.atan2(z, x);
      for (let i = -4; i <= 4; i++) {
        const t = t0 + i * 0.17,
          e = edge(t);
        sk.beam(q(0.97), [Math.cos(t) * e * 1.06, H(Math.cos(t) * e * 1.06, Math.sin(t) * e * 0.98, 1), Math.sin(t) * e * 0.98], 0.4, '#dfe4e8');
        if (i % 2 === 0) sk.beam(q(0.97), [Math.cos(t) * 50, Y + 9, Math.sin(t) * 33], 0.3, '#dfe4e8');
      }
    }
  }
  // опоры по краю
  if (o.ext && part > 0.05)
    for (let i = 0; i < 24; i++) {
      const t = ((i + 0.5) / 24) * 6.2832,
        e = edge(t) - 3,
        x = Math.cos(t) * e * 1.05,
        z = Math.sin(t) * e * 0.97;
      if (i / 24 < part) sk.beam([x, 0, z], [x, H(x, z, 0.97) - 0.3, z], 0.9, '#e6eaed');
    }
  return part > 0.05 ? { g, part } : null;
}
const hueOf = A => A.S.o.c1;
export const tentMat = (U, k) => new T.ShaderMaterial({ vertexShader: TENT_VS, fragmentShader: TENT_FS, uniforms: { ...U, uK: { value: k } }, side: T.DoubleSide });

// новая арена строится рядом: котлован, чаша, каркас, мачты, шатёр
export function rise(A, q, o) {
  const P = plan({ t: q.t, cap0: q.cap, cap: q.cap, v: q.v }),
    sk = (A.sk = new Skin()),
    x = q.p,
    C1 = A.S.o.c1;
  A.P = P;
  A.raw = [];
  A.roofN = [];
  A.cranes = [];
  SEC.forEach((k, i) => {
    const p = P.ring[k],
      pf = P.s[k];
    if (!p || !pf) return;
    const all = pf.t.reduce((a, t) => a + t.n, 0),
      y = cl((x - 0.08) / 0.5 - (i % 3) * 0.05),
      s = cl((x - 0.55) / 0.3),
      n = Math.max(1, Math.round((p[p.length - 1][4] - p[0][4]) / 9)),
      h = pf.H * cl((x - 0.03) / 0.42),
      g = [];
    pf.t
      .flatMap(t => Array.from({ length: t.n }, (_, j) => [t.d + j * t.dd, t.y + j * t.dy, t.d + (j + 1) * t.dd, t.y + (j + 1) * t.dy]))
      .slice(Math.round(all * s), Math.round(all * y))
      .forEach(([d, a, e, f]) => g.push([d, a - 0.1, d, f - 0.1], [d, f - 0.1, e, f - 0.1]));
    if (g.length) A.raw.push([p, g]);
    let left = Math.round(all * s);
    for (const t of pf.t) {
      const m = Math.min(left, t.n);
      left -= m;
      if (m) A.seats.push([p, Array.from({ length: m }, (_, j) => [t.d + j * t.dd, t.y + j * t.dy - 0.1, t.d + (j + 1) * t.dd, t.y + (j + 1) * t.dy - 0.1, t.k + j])]);
    }
    if (y > 0) A.conc.push([p, pf.c.slice(0, y > 0.97 ? 99 : 2)]);
    if (h > 1)
      for (let j = 0; j <= n; j++) {
        const m = mid(p, j / n);
        sk.beam(at(m, pf.D + 1.5, 0), at(m, pf.D + 1.5, h), 0.9, '#b8bec4');
        sk.beam(at(m, pf.D * 0.6, 0), at(m, pf.D * 0.6, Math.min(h, pf.H * 0.55)), 0.9, '#b8bec4');
        for (let v = 7; v < h; v += 7) if (j < n) sk.beam(at(m, pf.D + 1.5, v), at(mid(p, (j + 1) / n), pf.D + 1.5, v), 0.5, '#b8bec4');
      }
    if (x > 0.6 && o.ext && (i + 1) / 8 <= cl((x - 0.58) / 0.3)) for (const [a, b, c, d, hh, kk] of pf.ex) sk.rib(p, [a, b, c, d], hh === 'c1' ? C1 : hh, kk);
    if (pf.r && x > 0.72 && (i + 1) / 8 <= cl((x - 0.7) / 0.26)) {
      A.roofs.push([p, [[pf.r.b, pf.r.yb, pf.r.f, pf.r.yf], [pf.r.f, pf.r.yf, pf.r.f, pf.r.yf + pf.r.th, 1]]]);
      sk.rib(p, [pf.r.f, pf.r.yf + pf.r.th, pf.ex[0][0], pf.r.yb + pf.r.th], '#eef0f2', 8);
    }
    if (k.length === 2 && x < 0.95) {
      const c = at(mid(p, 0.5), pf.D + 14, 0);
      A.cranes.push([c[0], c[2], pf.Y + 22 + i * 2, i * 1.3]);
    }
    // забор вокруг площадки
    if (x < 0.985) sk.rib(p, [pf.D + 24, 2.8, pf.D + 24, 0], C1, 0);
    if (x < 0.985) sk.rib(p, [pf.D + 23.9, 0, pf.D + 23.9, 2.8], '#e8eaec', 0);
  });
  if (P.tent) A.tent = tent(A, P, o, sk, cl((x - 0.72) / 0.26), cl((x - 0.3) / 0.35));
  return P;
}

// ---------- кран: башня стоит, стрела поворачивается ----------
export function crane(h) {
  const a = new Skin(),
    b = new Skin(),
    c = '#f0b51d';
  a.beam([0, 0, 0], [0, h, 0], 1.9, c, 11);
  a.box(0, 0, 0, 5, 1, 5, '#9a9a96', 1);
  b.box(0, 0, 0, 2.2, 1.6, 2.2, c, 0);
  b.box(1.5, 0.2, 0, 1.6, 2, 1.6, '#e9ecee', 0);
  b.beam([0, 1.8, 0], [0, 8, 0], 1.3, c, 11);
  b.beam([0, 2.4, 0], [44, 2.4, 0], 1.5, c, 11);
  b.beam([0, 2.4, 0], [-13, 2.4, 0], 1.5, c, 11);
  b.box(-12, 0.2, 0, 3, 2.6, 2, '#8f9499', 1);
  b.beam([0, 8, 0], [30, 3.2, 0], 0.16, '#333');
  b.beam([0, 8, 0], [-12, 3.2, 0], 0.16, '#333');
  b.beam([27, 2, 0], [27, -14, 0], 0.12, '#333');
  b.box(27, -16, 0, 5, 0.7, 1.2, '#c8553a', 0);
  return [a.done(), b.done()];
}
