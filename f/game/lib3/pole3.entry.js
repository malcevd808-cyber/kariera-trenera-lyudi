// Матч в 3D: одна сцена на трансляцию и на повтор гола. Метры, y вверх; x и z это координаты движка минус центр поля.
import * as T from 'three';
import { Press, clamp, lerp, ease } from './press.entry.js';
import { Crew } from './pole3.live.js';
import { Arena, kindOf } from './pole3.arena.js';
import { tkan, tkU, bend, bones as tkB } from './telo.js';

// ---------- шейдеры ----------
const OUT = '\n#include <colorspace_fragment>\n';
const GRASS_VS =
  'varying vec2 p;varying vec3 e;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;e=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
const GRASS_FS = `precision highp float;
uniform sampler2D tB,tN;uniform vec3 uG,uSun,uRc;uniform float uOut,uDay,uWet,uSnow,uNight;uniform vec4 uRing;varying vec2 p;varying vec3 e;
float ln(float d,float w,float a){a=max(a,.0005);return clamp(.5+(w-abs(d))/a,0.,1.)*min(1.,2.*w/a);}
void main(){
 vec2 fw=max(abs(dFdx(p)),abs(dFdy(p)));float D=length(e);
 vec3 n1=texture2D(tN,p*.021).rgb,n2=texture2D(tN,p*.13+.37).rgb;
 vec2 q=abs(p);
 float inn=step(q.x,52.5)*step(q.y,34.);
 // полосы стрижки: поперёк поля, шириной 5,5 м, по краям плавный переход
 float b=p.x/5.5+.5,bf=fract(b*.5)*2.,bw=clamp(fw.x/5.5*1.5,.012,.5);
 float s=smoothstep(0.,bw,bf)-smoothstep(1.-bw*.5,1.+bw*.5,bf);
 // вторая стрижка вдоль поля едва видна
 float b2=fract(p.y/17.+.25),s2=step(.5,b2);
 vec3 V=normalize(e);
 vec3 lo=vec3(.026,.088,.018),hi=vec3(.050,.142,.027);
 vec3 c=mix(lo,hi,mix(.5,s,.9)*mix(1.,.75,1.-inn));
 c*=.95+.1*s2*inn;
 c*=.72+.56*n1.r;
 c=mix(c,c*vec3(1.22,1.02,.78),smoothstep(.52,.85,n2.r)*.4);
 // вытоптанные места у ворот и в центре
 float we=max(1.-length(vec2((q.x-48.5)/4.6,p.y/6.5)),.6*(1.-length(p/3.5)));
 we=max(0.,we)*smoothstep(.3,.75,n2.g+n1.g*.3);c=mix(c,vec3(.088,.082,.034),we*.55);
 // травинки
 float k1=clamp(1.-D/34.,0.,1.),k2=clamp(1.-D/110.,0.,1.);
 vec3 g1=texture2D(tB,p*.62).rgb,g2=texture2D(tB,p.yx*.157+.2).rgb;
 float l1=dot(g1,vec3(.333)),l2=dot(g2,vec3(.333));
 c*=mix(1.,.2+l1*1.85,k1*.95)*mix(1.,.58+l2*.98,k2*.7);
 c*=mix(vec3(1.),g1*2.2+.06,k1*.3);
 // разметка 12 см, углы и дуги считаются точно
 float a=max(fw.x,fw.y),ax=fw.x,ay=fw.y,L=0.,w=.06;
 float inX=step(q.x,52.56),inY=step(q.y,34.06);
 L=max(L,ln(q.y-34.,w,ay)*inX);
 L=max(L,ln(q.x-52.5,w,ax)*inY);
 L=max(L,ln(p.x,w,ax)*inY);
 float r=length(p);
 L=max(L,ln(r-9.15,w,a));L=max(L,clamp((.13-r)/a+.5,0.,1.));
 float X=52.5-q.x;
 L=max(L,ln(X-16.5,w,ax)*step(q.y,20.22)*step(0.,X));
 L=max(L,ln(q.y-20.16,w,ay)*step(X,16.56)*step(-.06,X));
 L=max(L,ln(X-5.5,w,ax)*step(q.y,9.22)*step(0.,X));
 L=max(L,ln(q.y-9.16,w,ay)*step(X,5.56)*step(-.06,X));
 float rp=length(vec2(X-11.,p.y));
 L=max(L,clamp((.12-rp)/a+.5,0.,1.));
 L=max(L,ln(rp-9.15,w,a)*step(16.5,X));
 L=max(L,ln(length(vec2(X,34.-q.y))-1.,w,a)*step(0.,X)*step(q.y,34.));
 L*=.86*(.74+.26*mix(1.,l1*1.7,k1))*(1.-.45*smoothstep(.6,.9,n2.g));
 // снег
 if(uSnow>.5){vec3 n3=texture2D(tN,p*.47+.6).rgb;float sn=clamp(.27+(n1.r-.5)*.55+(n2.r-.5)*.3+(n3.g-.5)*.5+(l2-.45)*.7*k2,.04,.62);c=mix(c,vec3(.6,.66,.74),sn);}
 c*=uG;
 // свет: пятна прожекторов, блеск мокрой травы, мягкий край
 float nd=clamp(1.-dot(p/vec2(92.,70.),p/vec2(92.,70.)),0.,1.);
 c*=mix(1.,.74+.44*nd,uNight);
 // ясный день: тень трибуны лежит на поле, граница мягкая
 if(uDay>.5)c*=mix(vec3(.5,.56,.66),vec3(1.1,1.07,1.),smoothstep(-.7,.7,p.x*.16-p.y+17.+uOut*22.));
 float fr=pow(1.-clamp(V.y,0.,1.),3.);
 c+=vec3(.045,.07,.045)*fr*(.35+.5*n1.r);
 if(uWet>.5){vec3 h=normalize(V+normalize(vec3(uSun.x,uSun.y*.55,-abs(uSun.z)-.6)));c+=vec3(.34,.38,.44)*pow(max(h.y,0.),46.)*(.3+n2.g)*.26+vec3(.02,.026,.034)*fr*2.4;}
 c=mix(c,vec3(.80,.84,.82)*mix(1.,.93+.1*nd,uNight),L);
 // кольцо под игроком с мячом
 if(uRing.w>0.){float d=length(p-uRing.xy);c=mix(c,uRc,(ln(d-uRing.z,.045,a*1.1))*uRing.w);}
 // за щитами бетонная дорожка
 float o=max(q.x-57.8,q.y-38.8),g=smoothstep(-.1,.1,o);
 // у маленьких стадионов дальше ограды снова трава, только некошеная
 if(uOut>.5&&o>0.){g*=1.-smoothstep(6.5,8.5,o+n2.r*2.);c*=vec3(.95,.8,.8)*(.55+.7*n2.g);}
 c=mix(c,vec3(.045,.05,.058)*uG*(.8+.4*n1.r),g);
 gl_FragColor=vec4(c,1.);${OUT}}`;

// каждый зритель это клетка ленты: свой человек из листа, свой цвет, своё движение
const CROWD_VS =
  'attribute vec2 aR;varying vec2 u;varying vec2 r;varying vec3 wp;void main(){u=uv;r=aR;wp=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
const CROWD_FS = `precision highp float;
uniform sampler2D t,m;uniform float uT,uJ,uSnow,uE,uF;uniform vec2 uAw;uniform vec3 uA,c1,c2,c3;varying vec2 u,r;varying vec3 wp;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
void main(){
 float W=.56,x=u.x/W+r.x*.37,id=floor(x),fx=fract(x);
 vec2 dx=dFdx(vec2(u.x/W,u.y)),dy=dFdy(vec2(u.x/W,u.y));
 vec2 k=vec2(id,r.x*7.+3.);float a=h1(k),b=h1(k+17.3),c=h1(k+41.7),d=h1(k+71.1);
 // проходы между секторами
 float sec=mod(u.x,21.);if(sec<1.3&&r.y<90.)discard;
 if(a>1.-uE-step(90.,r.y)*.34)discard;
 // гости сидят в одном углу
 float away=step(uAw.x,wp.x)*step(wp.z,uAw.y);
 // перед игрой трибуна за воротами держит картину из листов
 if(uF>0.&&wp.x<-60.&&r.y<39.&&d<uF*1.3){vec2 q=vec2(wp.z*.9,(r.x-9.)*1.15);float l=length(q);
  float s=mod(floor((wp.z+66.)/5.5),2.);vec3 e=(l<8.?(l<5.6?s<.5:true):s>.5)?c1:c2;
  if(u.y<.3||u.y>.94||fx<.05||fx>.95)discard;
  gl_FragColor=vec4(e*uA*(.8+.2*h1(k+8.))*(.9+.1*sin(uT*2.+a*6.)),1.);
  #include <colorspace_fragment>
  return;}
 float J=uJ*(1.-away*.9);
 float ph=a*6.28+uT*(2.2+b*2.6),up=step(c,J*.92),bob=mix(.012*sin(ph),.085*abs(sin(ph*1.6)),up);
 float pose=up>.5?2.+floor(d*2.):(d<.12?1.:0.);
 float man=floor(b*8.);
 vec2 q=vec2((c>.5?fx:1.-fx),clamp(u.y-bob-.01-b*.05,0.,1.));
 vec2 uvA=vec2((man+mix(.03,.97,q.x))/8.,(3.-pose+mix(.005,.995,q.y))/4.);
 vec2 s=vec2(.94/8.,.99/4.);
 vec4 T=textureGrad(t,uvA,dx*s,dy*s);
 float lod=max(length(dx),length(dy));
 if(T.a<mix(.5,.3,clamp(lod*3.,0.,1.)))discard;
 T.rgb/=max(T.a,.5);
 float M=textureGrad(m,uvA,dx*s,dy*s).r;
 float cc=h1(k+5.5);
 vec3 civ=cc<.18?vec3(.03,.035,.05):cc<.34?vec3(.09,.1,.13):cc<.48?vec3(.42,.42,.43):cc<.58?vec3(.05,.09,.2):cc<.66?vec3(.2,.045,.04):cc<.74?vec3(.24,.2,.13):vec3(.13,.15,.16);
 float fan=mix(.62,.86,away);
 vec3 col=h1(k+9.1)<fan?(away>.5?c3:(h1(k+2.2)<.86?c1:c2)):civ;
 vec3 o=mix(T.rgb,T.rgb*col*1.25+.006,M);
 o*=.62+.38*smoothstep(0.,.6,u.y);
 // верхний ярус дальше от света
 o*=mix(1.05,.78,step(40.,r.y))*uA*1.08;
 gl_FragColor=vec4(o,1.);${OUT}}`;

const LED_VS =
  'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}';
// лист 2 столбца, 6 строк, каждая реклама 4:1
const LED_FS = `precision highp float;uniform sampler2D t;uniform float uT,uN,uB;varying vec2 u;
void main(){float A=5.76,x=u.x/A,cy=floor(uT/9.),f=fract(uT/9.)*9.,sl=smoothstep(8.2,9.,f);
 vec2 dx=dFdx(u),dy=dFdy(u);float id=floor(x),fx=fract(x);
 if(!gl_FrontFacing){gl_FragColor=vec4(.012,.014,.018,1.);return;}
 float y=u.y+sl,ro=cy+floor(y);y=fract(y);float n=mod(id*5.+ro*7.+floor(id/12.),uN);
 vec2 c=vec2((mod(n,2.)+mix(.004,.996,fx))/2.,1.-(floor(n/2.)+1.-mix(.01,.99,y))/6.);
 vec2 s=vec2(1./A/2.,1./6.);
 vec3 o=textureGrad(t,c,dx*s,dy*s).rgb*uB;
 // стыки панелей видны только вблизи
 float p=fract(u.x/.96),e=abs(dx.x)+abs(dy.x);o*=1.-.35*(1.-smoothstep(.004,.012,min(p,1.-p)))*clamp(1.-e*90.,0.,1.);
 float ed=step(.97,u.y)+step(u.y,.02);o=mix(o,vec3(.02),clamp(ed,0.,1.));
 gl_FragColor=vec4(o,1.);${OUT}}`;

const NET_VS = `attribute float aF;uniform float uT,uA;uniform vec4 uH;varying vec2 u;void main(){u=uv;vec3 p=position;
 float d=length((p-uH.xyz)*vec3(.5,.9,.72));float g=exp(-d*d*.95);
 p+=normal*aF*(.05+.018*sin(uT*1.3+p.z*1.7+p.y*2.));
 p+=normal*aF*uA*(1.05*g+.12*sin(d*5.-uT*22.)*exp(-d*.6));
 p.x+=aF*uA*g*.25;p.y-=aF*.03;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`;
const NET_FS = `uniform float uC;varying vec2 u;
// нить 8 мм, клетка 12 см: вблизи тонкая, издали ровная дымка
void main(){vec2 g=u*4.,f=max(fwidth(g),vec2(1e-4)),d=abs(fract(g-.5)-.5),w=vec2(.034),c=clamp((w-d)/f+.5,0.,1.)*min(vec2(1.),2.*w/f+.12);
 float a=max(c.x,c.y);gl_FragColor=vec4(vec3(uC),a*.85);${OUT}}`;

const SKY_FS = `uniform vec3 a,b,c;varying vec3 v;void main(){float y=normalize(v).y;vec3 o=mix(c,b,smoothstep(0.,.22,y));o=mix(o,a,smoothstep(.15,.75,y));gl_FragColor=vec4(o,1.);${OUT}}`;

const RAIN_VS = `attribute vec4 aS;uniform float uT,uSnow,uP;uniform vec3 uC;varying float a;varying vec2 q;void main(){
 vec3 B=uP>.008?vec3(46.,26.,46.):vec3(14.,9.,14.);float sp=mix(15.,1.5,uSnow)*(.8+.4*aS.w);
 vec3 o=aS.xyz*B;o.y-=uT*sp;o.x+=mix(uT*-1.6,sin(uT*.8+aS.w*30.)*.9,uSnow);o=mod(o-uC,B)-B*.5+uC;
 vec4 e=viewMatrix*vec4(o,1.);float w=uP*mix(1.,3.4,uSnow)*(.7+.6*aS.w);
 vec4 e2=viewMatrix*vec4(o+vec3(.05,mix(.62,0.,uSnow),0.),1.);
 e.x+=position.x*w;if(uSnow>.5)e.y+=(position.y*2.-1.)*w;else e.xyz+=(e2.xyz-e.xyz)*position.y;
 q=position.xy;a=mix(.34,.85,uSnow)*step(.1,o.y)*smoothstep(1.,4.,-e.z);gl_Position=projectionMatrix*e;}`;
const RAIN_FS =
  'uniform float uSnow;varying float a;varying vec2 q;void main(){float k=uSnow>.5?1.-smoothstep(.5,1.,length(vec2(q.x,q.y*2.-1.))):1.-abs(q.x);gl_FragColor=vec4(.8,.86,.94,a*k);}';

// тень: тело, прижатое к траве вдоль луча. Копий столько, сколько прожекторов
const SH_VS = `#include <common>
#include <skinning_pars_vertex>
uniform vec2 uL[4];
void main(){
#include <skinbase_vertex>
vec3 transformed=position;
#include <skinning_vertex>
vec3 p=transformed;vec2 l=uL[gl_InstanceID];p.xz-=l*max(p.y,0.);p.y=.014;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;

const V3 = T.Vector3,
  TAU = Math.PI * 2,
  NB = 23,
  PAR = [-1, 0, 1, 2, 3, 4, 5, 5, 7, 8, 9, 5, 11, 12, 13, 2, 15, 16, 17, 2, 19, 20, 21],
  GAIT = ['slow', 'walk', 'jog', 'run', 'sprint'],
  ss = (a, b, x) => ease(clamp((x - a) / (b - a), 0, 1)),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

// ---------- движения ----------
const Moves0 = function (buf) {
  const d = new DataView(buf),
    jl = d.getUint32(0, true),
    pn = d.getUint32(4, true);
  this.c = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl))).c;
  this.P = new Float32Array(buf.slice(8 + jl, 8 + jl + pn * 4));
  this.Q = new Int16Array(buf.slice(8 + jl + pn * 4));
};
export class Moves {
  constructor(buf) {
    const d = new DataView(buf),
      jl = d.getUint32(0, true),
      pn = d.getUint32(4, true),
      h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl)));
    this.P = new Float32Array(buf.slice(8 + jl, 8 + jl + pn * 4));
    this.Q = new Int16Array(buf.slice(8 + jl + pn * 4));
    this.bones = h.bones;
    this.g = GAIT.map(k => h.g[k]);
    this.c = h.c;
    for (const k in h.c) {
      const c = h.c[k];
      c.n = k;
      c.d = (c.o[1] - 1) / c.f;
      c.t1 = c.t + c.d;
    }
  }
  // дополнительные движения для людей у поля
  more(buf) {
    const M = new Moves0(buf);
    const a = this.Q.length / (NB * 4),
      P = new Float32Array(this.P.length + M.P.length),
      Q = new Int16Array(this.Q.length + M.Q.length);
    P.set(this.P);
    P.set(M.P, a * 3);
    Q.set(this.Q);
    Q.set(M.Q, this.Q.length);
    this.P = P;
    this.Q = Q;
    for (const k in M.c) {
      const c = (this.c[k] = M.c[k]);
      c.o[0] += a;
      c.n = k;
      c.d = (c.o[1] - 1) / c.f;
      c.t1 = c.t + c.d;
    }
  }
  // прибавляет кадр к накопителю с весом w
  add(o, f, loop, w, q, p) {
    const n = o[1];
    let i = Math.floor(f);
    const u = f - i;
    let j = i + 1;
    if (loop) {
      i = ((i % n) + n) % n;
      j = ((j % n) + n) % n;
    } else {
      i = clamp(i, 0, n - 1);
      j = clamp(j, 0, n - 1);
    }
    const Q = this.Q,
      P = this.P,
      a = (o[0] + i) * NB * 4,
      b = (o[0] + j) * NB * 4,
      k = w / 32767;
    for (let m = 0; m < NB * 4; m += 4) {
      const x0 = Q[a + m],
        y0 = Q[a + m + 1],
        z0 = Q[a + m + 2],
        w0 = Q[a + m + 3];
      let v = x0 * Q[b + m] + y0 * Q[b + m + 1] + z0 * Q[b + m + 2] + w0 * Q[b + m + 3] < 0 ? -u : u;
      const x = x0 * (1 - u) + Q[b + m] * v,
        y = y0 * (1 - u) + Q[b + m + 1] * v,
        z = z0 * (1 - u) + Q[b + m + 2] * v,
        s = w0 * (1 - u) + Q[b + m + 3] * v,
        g = q[m] * x + q[m + 1] * y + q[m + 2] * z + q[m + 3] * s < 0 ? -k : k;
      q[m] += x * g;
      q[m + 1] += y * g;
      q[m + 2] += z * g;
      q[m + 3] += s * g;
    }
    const c = (o[0] + i) * 3,
      e = (o[0] + j) * 3;
    for (let m = 0; m < 3; m++) p[m] += (P[c + m] * (1 - u) + P[e + m] * u) * w;
  }
}
const norm = q => {
  for (let m = 0; m < NB * 4; m += 4) {
    const l = 1 / (Math.hypot(q[m], q[m + 1], q[m + 2], q[m + 3]) || 1);
    q[m] *= l;
    q[m + 1] *= l;
    q[m + 2] *= l;
    q[m + 3] *= l;
  }
};
const blend = (A, B, w, from, to) => {
  for (let m = from * 4; m < to * 4; m += 4) {
    const s = A[m] * B[m] + A[m + 1] * B[m + 1] + A[m + 2] * B[m + 2] + A[m + 3] * B[m + 3] < 0 ? -w : w;
    for (let i = 0; i < 4; i++) A[m + i] = A[m + i] * (1 - w) + B[m + i] * s;
  }
};
// O[o] = A[a] * B[b]
const qm = (O, o, A, a, B, b) => {
  const x = A[a],
    y = A[a + 1],
    z = A[a + 2],
    w = A[a + 3],
    X = B[b],
    Y = B[b + 1],
    Z = B[b + 2],
    W = B[b + 3];
  O[o] = w * X + x * W + y * Z - z * Y;
  O[o + 1] = w * Y - x * Z + y * W + z * X;
  O[o + 2] = w * Z + x * Y - y * X + z * W;
  O[o + 3] = w * W - x * X - y * Y - z * Z;
};
const rot = (O, Q, q, x, y, z) => {
  const a = Q[q],
    b = Q[q + 1],
    c = Q[q + 2],
    w = Q[q + 3],
    tx = 2 * (b * z - c * y),
    ty = 2 * (c * x - a * z),
    tz = 2 * (a * y - b * x);
  O[0] = x + w * tx + b * tz - c * ty;
  O[1] = y + w * ty + c * tx - a * tz;
  O[2] = z + w * tz + a * ty - b * tx;
};
const VARY = {
  shot: ['shot', 'shot2', 'shot3'],
  poke: ['poke2', 'poke3'],
  fall: ['fall', 'fall2'],
  head: ['head', 'head2'],
};
const TQ = new Float32Array(NB * 4),
  TP = new Float32Array(3),
  R3 = new Float32Array(3),
  q1 = new Float32Array(4),
  q2 = new Float32Array(4),
  q3 = new Float32Array(4),
  U1 = new V3(),
  U2 = new V3(),
  U3 = new V3(),
  U4 = new V3(),
  UY = new V3(0, 1, 0),
  UQ = new T.Quaternion(),
  UM = new T.Matrix4();

// ---------- лента матча: последние секунды, по ним рисуется и трансляция, и повтор ----------
export class Tape {
  constructor(n = 32, sec = 14) {
    this.n = n;
    this.cap = sec * 20;
    this.S = [];
    this.E = [];
  }
  clear() {
    this.S.length = 0;
    this.E.length = 0;
  }
  push(s) {
    this.S.push(s);
    if (this.S.length > this.cap) {
      this.S.shift();
      const t = this.S[0].t - 1;
      while (this.E.length && this.E[0].te < t) this.E.shift();
    }
  }
  ev(e) {
    let i = this.E.length;
    while (i && this.E[i - 1].te > e.te) i--;
    this.E.splice(i, 0, e);
  }
  // номер кадра слева от t
  at(t) {
    const S = this.S;
    let a = 0,
      b = S.length - 1;
    if (b < 0) return -1;
    if (t >= S[b].t) return b;
    while (a + 1 < b) {
      const m = (a + b) >> 1;
      S[m].t <= t ? (a = m) : (b = m);
    }
    return a;
  }
  man(k, t, o) {
    const i = this.at(t);
    if (i < 0) return false;
    const A = this.S[i],
      B = this.S[i + 1] || A,
      j = k * 4,
      a = A.p,
      b = B.p;
    if (!(a[j] > -90)) {
      if (!(b[j] > -90)) return false;
      o.x = b[j];
      o.z = b[j + 1];
      o.vx = b[j + 2];
      o.vz = b[j + 3];
      return true;
    }
    const jump = !(b[j] > -90) || Math.abs(b[j] - a[j]) + Math.abs(b[j + 1] - a[j + 1]) > 1.6,
      u = B === A || jump ? 0 : clamp((t - A.t) / (B.t - A.t), 0, 1);
    o.x = lerp(a[j], b[j], u);
    o.z = lerp(a[j + 1], b[j + 1], u);
    o.vx = lerp(a[j + 2], b[j + 2], u);
    o.vz = lerp(a[j + 3], b[j + 3], u);
    o.jump = jump;
    return true;
  }
}

// ---------- футболист ----------
let UIDN = 0;
class Fig {
  constructor(S, k, o) {
    this.S = S;
    this.k = k;
    Object.assign(this, {
      team: o.team,
      gk: o.gk,
      nm: o.nm,
      sc: clamp((o.ht || 181) / 181, 0.9, 1.11),
      foot: o.foot ? 1 : 0,
    });
    this.uid = UIDN++;
    this.q = new Float32Array(NB * 4);
    this.rp = new Float32Array(3);
    this.wq = new Float32Array(NB * 4);
    this.wp = new Float32Array(NB * 3);
    this.on = false;
    this.x = this.z = this.vx = this.vz = this.yaw = 0;
    this.ph = Math.random();
    this.it = Math.random() * 5;
    this.act = null;
    this.aw = 0;
    this.up = null;
    this.uw = 0;
    this.tw = 0;
    this.ln = this.lr = 0;
    this.lock = [0, 1].map(() => ({ on: 0, x: 0, z: 0, ox: 0, oz: 0, sw: 0, up: 0, l0: 0 }));
    this.o = { x: 0, z: 0, vx: 0, vz: 0 };
    this.back = 0;
    // кого ведёт сцена, а не лента: drv место, lp движение на месте, rg руки, eye куда смотрит, hop прыжок
    this.drv = this.rg = this.eye = this.lp = this.fy = this.hop = this.sway = null;
  }
  // m: { geo, inv, off, map }
  body(m) {
    const S = this.S,
      bones = Array.from({ length: NB }, () => new T.Bone()),
      sk = new T.Skeleton(
        bones,
        bones.map(() => new T.Matrix4())
      );
    sk.update = () => {};
    sk.computeBoneTexture();
    this.sk = sk;
    this.m = m;
    const g = new T.BufferGeometry();
    for (const k in m.at) g.setAttribute(k, m.at[k]);
    g.setIndex(m.ix);
    // складки на форме идут за позой: числа берутся из костей этого человека
    this.tk = m.tk ? tkU(m.tk, (this.k || 0) * 31) : null;
    if (this.tk) {
      this.tb = tkB(n => S.K.bones.indexOf(n));
      this.tk.uLo.value = m.lo;
    }
    const mat = S.manMat(m.map, this.tk),
      me = (this.me = new T.SkinnedMesh(g, mat));
    me.bindMode = 'detached';
    me.bind(sk, new T.Matrix4());
    me.frustumCulled = false;
    me.renderOrder = 4;
    me.matrixAutoUpdate = false;
    const sg = new T.InstancedBufferGeometry();
    for (const k of ['position', 'skinIndex', 'skinWeight']) sg.setAttribute(k, m.at[k]);
    sg.setIndex(m.ix);
    sg.setDrawRange(m.L[2][0], m.L[2][1]);
    sg.instanceCount = S.shN;
    const sh = (this.sh = new T.SkinnedMesh(sg, S.shM));
    sh.bindMode = 'detached';
    sh.bind(sk, new T.Matrix4());
    sh.frustumCulled = false;
    sh.renderOrder = 2;
    sh.matrixAutoUpdate = false;
    S.s.add(me, sh);
    this.lod(1);
    this.show(false);
  }
  lod(n) {
    if (this.ld === n) return;
    this.ld = n;
    this.me.geometry.setDrawRange(this.m.L[n][0], this.m.L[n][1]);
  }
  show(v) {
    this.me.visible = v;
    this.sh.visible = v && !this.nosh;
  }
  // время внутри записи: лежащий может задержаться
  at(A, t) {
    const u = t - A.te,
      d = u - A.fz;
    if (!A.stay || !(d > 0)) return u;
    if (d > A.stay) return u - A.stay;
    // лежит не как кукла: корпус чуть качается
    const w = Math.sin((Math.PI * Math.max(1, Math.round(A.stay / 1.7)) * d) / A.stay);
    return A.fz + 0.16 * w * w;
  }
  snap(x, z, yaw) {
    this.x = x;
    this.z = z;
    this.vx = this.vz = 0;
    if (yaw !== undefined) this.yaw = yaw;
    this.lock[0].on = this.lock[1].on = 0;
    this.act = null;
    this.aw = 0;
  }
  // шаг по времени: место, поворот, фаза бега
  step(dt, t, tape, ball) {
    const o = this.o;
    if (!(this.drv ? this.drv(o, t, dt) : tape.man(this.k, t + 0.1, o))) {
      this.on = false;
      return;
    }
    if (this.eye) ball = this.eye;
    if (!this.on) {
      this.on = true;
      this.snap(o.x, o.z, Math.atan2(ball.x - o.x, ball.z - o.z));
    }
    const A = this.act,
      c = A && this.S.K.c[A.c],
      at = A ? this.at(A, t) : 0;
    if (A && at > c.t1 - 0.02) this.endAct();
    let ex = o.x - this.x,
      ez = o.z - this.z,
      er = Math.hypot(ex, ez);
    if (er > 26 || (er > 9 && A && A.snap)) {
      this.snap(o.x, o.z);
      ex = ez = er = 0;
    }
    const ev = Math.hypot(o.vx, o.vz);
    let dx = o.vx + ex * 2.6,
      dz = o.vz + ez * 2.6;
    if (ev < 0.45 && er < 0.45) dx = dz = 0;
    if (this.hold > t) dx = dz = 0;
    const dv = Math.hypot(dx, dz),
      mv = Math.max(8.6, ev + 2.2);
    if (dv > mv) {
      dx *= mv / dv;
      dz *= mv / dv;
    }
    let hold = 0;
    if (this.act && A) {
      // бросок, подкат, падение: тело едет само, движок догоняем потом
      if (A.free) {
        const f = Math.exp(-dt * (A.drag || 3.2));
        dx = this.vx * f;
        dz = this.vz * f;
        hold = 2;
      } else if (A.slow) {
        dx *= A.slow;
        dz *= A.slow;
      }
    }
    if (hold === 2) {
      this.vx = dx;
      this.vz = dz;
    } else {
      const ax = dx - this.vx,
        az = dz - this.vz,
        al = Math.hypot(ax, az),
        lim = 17 * dt,
        k = Math.min(1, dt * 9, lim / (al || 1));
      this.vx += ax * k;
      this.vz += az * k;
    }
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    const v = Math.hypot(this.vx, this.vz);
    this.v = v;
    // куда повёрнут корпус
    const bx = ball.x - this.x,
      bz = ball.z - this.z,
      by = Math.atan2(bx, bz),
      my = Math.atan2(this.vx, this.vz),
      off = Math.abs(wrap(by - my));
    if (v > 0.9 && v < 3.3 && off > (this.back ? 1.45 : 1.9) && er < 3) this.back = 1;
    else if (v > 3.7 || off < 1.2 || v < 0.3) this.back = 0;
    let ty = v > 0.75 ? (this.back ? my + Math.PI : my) : this.hold > t ? this.yaw : (this.fy ?? by);
    if (A && A.yaw !== undefined && at < (A.yt ?? 0.25)) ty = A.yaw;
    else if (this.act && A && A.free) ty = this.yaw;
    const dy = wrap(ty - this.yaw),
      yr = (A && A.yaw !== undefined ? 11 : lerp(8.5, 4.6, clamp(v / 8, 0, 1))) * dt,
      s = clamp(dy * Math.min(1, dt * 11), -yr, yr);
    this.yaw = wrap(this.yaw + s);
    // наклон в повороте и при разгоне
    const w = dt > 0 ? s / dt : 0;
    this.lr += (clamp(w * v * 0.02, -0.2, 0.2) - this.lr) * Math.min(1, dt * 7);
    // на разгоне корпус уходит вперёд, при торможении назад
    const ac = dt > 0 && hold !== 2 ? (v - (this.v0 ?? v)) / dt : 0;
    this.v0 = v;
    this.la =
      (this.la || 0) +
      (clamp(ac * 0.022 * (this.back ? -1 : 1), -0.15, 0.17) - (this.la || 0)) * Math.min(1, dt * 6);
    // голова и плечи следят за мячом
    const lk =
      A && !A.look
        ? 0
        : clamp(wrap(by - this.yaw), -1.35, 1.35) * (Math.abs(wrap(by - this.yaw)) > 2.5 ? 0.3 : 1);
    this.tw += (lk - this.tw) * Math.min(1, dt * 5);
    // фаза
    const G = this.S.K.g;
    let i = 0;
    while (i < 3 && v > G[i + 1].v) i++;
    const u = clamp((v - G[i].v) / (G[i + 1].v - G[i].v), 0, 1),
      st = lerp(G[i].s, G[i + 1].s, u) * this.sc * (v > 5.83 ? Math.pow(v / 5.83, 0.5) : 1);
    this.gi = i;
    this.gu = u;
    this.rate = ((this.back ? -1 : 1) * v) / st;
    let ra = this.rate;
    if (this.act && A.ph !== undefined && t < A.te - 0.03) {
      // к касанию опорная нога должна стоять на траве
      const er_ = A.ph - this.ph - ra * (A.te - t),
        d = er_ - Math.round(er_);
      ra += clamp(d / (A.te - t), -0.3 * ra, 0.3 * ra);
    }
    this.ph += ra * dt;
    this.ph -= Math.floor(this.ph);
    this.it += dt;
    const tu = this.up ? 1 : 0;
    this.uw += clamp(tu - this.uw, -dt * 4, dt * 4);
    if (this.act) this.aw = Math.min(ss(A.t0, A.t0 + 0.13, t), 1 - ss(c.t1 - 0.16, c.t1 - 0.01, at));
  }
  // у одного действия несколько записей. Выбор зависит от события, поэтому в повторе он тот же
  vary(e, n) {
    const l = n.endsWith('L') ? 'L' : '',
      b = l ? n.slice(0, -1) : n,
      V = VARY[b],
      k = V && V[Math.floor(Math.abs(Math.sin(e.te * 12.9898 + this.k * 78.233)) * 9973) % V.length] + l;
    return k && this.S.K.c[k] ? k : n;
  }
  start(e, t) {
    const c = this.S.K.c[e.c];
    if (!c) return;
    if (this.act && this.act.te > e.te) return;
    // начатый бросок или падение не обрывается
    if (this.act && this.act.free && t - this.act.te < this.S.K.c[this.act.c].t1 - 0.5 && !e.force) return;
    const A = (this.act = { ...e, t0: Math.max(t, e.te + c.t) }),
      v = this.v || 0;
    if (e.kick) {
      // на бегу бьёт та нога, которая к касанию свободна
      A.lk = 1 - ss(1.8, 3.6, v);
      if (v > 2.4 && !this.back) {
        const p = this.ph + this.rate * (e.te - t),
          u = p - Math.floor(p);
        A.c = A.c.replace(/L$/, '') + (u > 0.23 && u < 0.73 ? 'L' : '');
        A.ph = u > 0.23 && u < 0.73 ? 0.48 : 0.98;
      }
    }
    A.c = this.vary(e, A.c);
    this.aw = 0;
  }
  endAct() {
    const A = this.act,
      c = this.S.K.c[A.c];
    if (A.free) {
      // то, что тело проехало внутри записи, становится местом игрока
      const P = this.S.K.P,
        l = (c.o[0] + c.o[1] - 1) * 3,
        x = P[l] * (A.sx || 1) * this.sc,
        z = P[l + 2] * this.sc,
        s = Math.sin(this.yaw),
        k = Math.cos(this.yaw);
      this.x += x * k + z * s;
      this.z += -x * s + z * k;
      this.lock[0].on = this.lock[1].on = 0;
    }
    this.act = null;
    this.aw = 0;
    if (!A.kick || A.lk > 0.6) this.ph = A.c.endsWith('L') ? 0.02 : 0.5;
  }
  // мяч у соперника рядом: защитник стоит в стойке, а не прямо
  guard() {
    const b = this.S.ball,
      o = !this.gk && !this.drv && this.k < 100 && b.own >= 0 ? this.S.fig(b.own) : null,
      d = o && o.team !== this.team ? Math.hypot(b.x - this.x, b.z - this.z) : 99;
    return (this.gd = d < (this.gd ? 15 : 12));
  }
  pose(t) {
    const K = this.S.K,
      G = K.g,
      q = this.q,
      p = this.rp,
      v = this.v || 0,
      s = this.sc;
    q.fill(0);
    p.fill(0);
    const wi = 1 - ss(0.12, 0.75, v),
      A = this.act,
      ac = A && K.c[A.c];
    if (wi > 0.001) {
      const nm =
        (this.lp && K.c[this.lp] && this.lp) ||
        (this.guard() && K.c.guard ? (this.uid % 2 ? 'guard' : 'guard2') : 0) ||
        (this.gk && this.S.live(this) ? 'ready' : this.gk || this.uid % 2 ? 'idle' : 'idle2');
      if (nm !== this.l1) {
        // смена движения на месте идёт плавно
        this.l0 = this.l1;
        this.l1 = nm;
        this.lt = this.it;
      }
      const u = this.l0 ? ss(0, 0.45, this.it - this.lt) : 1,
        one = (n, w) => {
          const c = K.c[n],
            z = c.o[1] - 1,
            f = ((this.it + (this.uid % 7) * 0.4) * c.f) % (2 * z);
          K.add(c.o, f > z ? 2 * z - f : f, 0, w, q, p);
        };
      one(nm, wi * u);
      if (u < 1) one(this.l0, wi * (1 - u));
    }
    if (wi < 0.999) {
      const i = this.gi || 0,
        u = this.gu || 0,
        f = this.ph * 32;
      K.add(G[i].o, f, 1, (1 - wi) * (1 - u), q, p);
      if (u > 0) K.add(G[i + 1].o, f, 1, (1 - wi) * u, q, p);
    }
    norm(q);
    if (this.uw > 0.001 && (this.up || this.lup)) {
      if (this.up) this.lup = this.up;
      const c = K.c[this.lup];
      TQ.fill(0);
      TP.fill(0);
      const z = c.o[1] - 1,
        f = (this.it * c.f) % (2 * z);
      K.add(c.o, f > z ? 2 * z - f : f, 0, 1, TQ, TP);
      blend(q, TQ, ease(this.uw), 3, 15);
    }
    if (ac && this.aw > 0.001) {
      TQ.fill(0);
      TP.fill(0);
      K.add(ac.o, (this.at(A, t) - ac.t) * ac.f, 0, 1, TQ, TP);
      const w = this.aw,
        k = A.kick ? A.lk : 1;
      if (k > 0.99) blend(q, TQ, w, 0, NB);
      else {
        // удар на бегу: бьёт одна нога, вторая продолжает шаг, плечи помогают наполовину
        const l = A.c.endsWith('L') ? 15 : 19;
        blend(q, TQ, w * k, 0, 2);
        blend(q, TQ, w * (0.35 + 0.65 * k), 2, 15);
        blend(q, TQ, w * k, l === 15 ? 19 : 15, l === 15 ? 23 : 19);
        blend(q, TQ, w * (0.8 + 0.2 * k), l, l + 4);
      }
      TP[0] *= A.sx || 1;
      if (A.sy) TP[1] = 0.16 + (TP[1] - 0.16) * A.sy;
      for (let i = 0; i < 3; i++) p[i] = lerp(p[i], TP[i], w * k);
      // в броске и подкате место тела задаёт запись, поэтому вес не должен тянуть его назад
    }
    norm(q);
    // разворот плеч и головы к мячу: у костей позвоночника ось x идёт вверх
    const tw = this.tw * (1 - this.aw * (A && A.look ? 0.2 : 1));
    if (Math.abs(tw) > 0.01)
      for (const [b, k] of [
        [3, 0.12],
        [4, 0.16],
        [5, 0.28],
        [6, 0.4],
      ]) {
        const a = tw * k * 0.5;
        q1[0] = Math.sin(a);
        q1[1] = q1[2] = 0;
        q1[3] = Math.cos(a);
        qm(q2, 0, q, b * 4, q1, 0);
        q.set(q2, b * 4);
      }
    // корень
    const W = this.wq,
      N = this.wp,
      sw = this.sway ? this.sway(t) : null,
      yw = this.yaw + (A && A.spin ? A.spin * ss(-0.12, 0.42, t - A.te) : 0) + (sw ? sw[2] : 0),
      hy = yw / 2,
      hr = (-this.lr * (1 - this.aw)) / 2;
    // yaw * roll
    const cy = Math.cos(hy),
      sy = Math.sin(hy),
      cr = Math.cos(hr),
      sr = Math.sin(hr);
    q1[0] = sy * 0 + 0;
    q1[1] = sy * cr;
    q1[2] = cy * sr;
    q1[3] = cy * cr;
    q1[0] = sy * sr;
    const la = (this.la || 0) * (1 - this.aw);
    if (Math.abs(la) > 0.004) {
      q3[0] = Math.sin(la / 2);
      q3[3] = Math.cos(la / 2);
      qm(q2, 0, q1, 0, q3, 0);
      q1.set(q2);
    }
    qm(W, 0, q, 0, q, 0);
    qm(W, 0, q1, 0, q, 0);
    const S1 = Math.sin(yw),
      C1 = Math.cos(yw),
      px = (p[0] + Math.sin(2 * hr) * -0.6) * s,
      pz = (p[2] + Math.sin(la) * 0.6) * s;
    N[0] = this.x + px * C1 + pz * S1;
    N[1] = p[1] * s;
    N[2] = this.z - px * S1 + pz * C1;
    if (sw) {
      N[0] += sw[0];
      N[2] += sw[1];
    }
    this.hy = 0;
    if (this.hop) {
      const h = this.hop,
        u = (t - h.a) / h.d;
      if (u > 0 && u < 1) N[1] += this.hy = h.h * (h.lie ? ss(0, 0.12, u) : 4 * u * (1 - u));
      else if (u >= 1) this.hop = null;
    }
    this.fk(1);
    if (!this.hy) this.feet();
    const R = this.rg;
    if (R) {
      const w = ss(R.a, R.a + 0.28, t) * (1 - ss(R.b - 0.28, R.b, t));
      if (w > 0.002) R.fn(this, t, w);
      if (t > R.b) this.rg = null;
    }
    this.mats();
  }
  fk(from, to = NB) {
    const W = this.wq,
      N = this.wp,
      O = this.m.off,
      s = this.sc;
    for (let i = from; i < to; i++) {
      const P = PAR[i];
      qm(W, i * 4, W, P * 4, this.q, i * 4);
      rot(R3, W, P * 4, O[i * 3] * s, O[i * 3 + 1] * s, O[i * 3 + 2] * s);
      N[i * 3] = N[P * 3] + R3[0];
      N[i * 3 + 1] = N[P * 3 + 1] + R3[1];
      N[i * 3 + 2] = N[P * 3 + 2] + R3[2];
    }
  }
  // стопа, вставшая на траву, стоит на месте, пока её не поднимут
  // Стопа, которая стоит на траве, остаётся на месте, как бы ни менялся темп. Когда тело ушло
  // слишком далеко, нога отрывается и переступает, а не едет по газону.
  feet() {
    const G = this.S.K.g[this.gu > 0.5 ? (this.gi || 0) + 1 : this.gi || 0],
      f = Math.floor(this.ph * 32) & 31,
      N = this.wp,
      v = this.v || 0,
      s = this.sc,
      dt = this.S.dt,
      A = this.aw > 0.3 ? this.act : null,
      run = v > 0.75 && (!A || (A.kick && A.lk < 0.5));
    for (let e = 0; e < 2; e++) {
      const L = this.lock[e],
        O = this.lock[1 - e],
        n = (e ? 21 : 17) * 3,
        h = (e ? 19 : 15) * 3,
        a = n + 3; // держим носок: на нём стопа перекатывается
      let st = 0;
      if (!this.S.quick) {
        if (run) st = (e ? G.r : G.l)[f] === '1';
        // бьёт одна нога, на траве держим только опорную
        else if (!A || (!A.free && !(A.kick && e === (A.c.endsWith('L') ? 0 : 1))))
          st = N[a + 1] < 0.055 * s && v < 3.2;
      }
      if (L.sw > 0) {
        // переступает: по дуге к своему месту
        const w = L.sw;
        L.sw = Math.max(0, w - dt / 0.24);
        const k = w > 0 ? ss(0, 1, L.sw) / Math.max(1e-3, ss(0, 1, w)) : 0;
        L.ox *= k;
        L.oz *= k;
        L.up = (0.045 + 0.2 * L.l0) * Math.sin(Math.PI * L.sw);
        if (L.sw === 0 || run) L.sw = 0;
      } else {
        if (st && !L.on && (L.ox * L.ox + L.oz * L.oz < 0.0036 || !run)) {
          L.on = 1;
          L.x = N[a] + L.ox;
          L.z = N[a + 2] + L.oz;
        } else if (!st) L.on = 0;
        if (L.on) {
          L.ox = L.x - N[a];
          L.oz = L.z - N[a + 2];
          const o = Math.hypot(L.ox, L.oz),
            far = Math.hypot(N[n] + L.ox - N[h], N[n + 1] - N[h + 1], N[n + 2] + L.oz - N[h + 2]) > 0.812 * s;
          if (o > 0.6) L.on = L.ox = L.oz = 0;
          else if (run) {
            if (o > 0.32 || (far && o > 0.05)) L.on = 0;
          } else if ((o > 0.13 && !(O.sw > 0)) || o > 0.3 || (far && o > 0.05)) {
            L.on = 0;
            L.sw = 1;
            L.l0 = o;
          }
          L.up = 0;
        } else {
          const k = Math.exp(-dt * 13);
          L.ox *= k;
          L.oz *= k;
          L.up = Math.min(0.09, 0.45 * Math.hypot(L.ox, L.oz));
        }
      }
      if (Math.abs(L.ox) + Math.abs(L.oz) + L.up > 0.004)
        this.leg(e, N[n] + L.ox, N[n + 1] + L.up, N[n + 2] + L.oz);
    }
  }
  // кисть в точку: локоть остаётся там, где его держит движение, bk уводит его назад
  arm(e, x, y, z, w = 1, bk) {
    const h = e ? 12 : 8,
      N = this.wp,
      W = this.wq,
      O = this.m.off,
      s = this.sc,
      a = Math.hypot(O[h * 3 + 3], O[h * 3 + 4], O[h * 3 + 5]) * s,
      b = Math.hypot(O[h * 3 + 6], O[h * 3 + 7], O[h * 3 + 8]) * s,
      j = h * 3 + 6,
      H = U1.set(N[h * 3], N[h * 3 + 1], N[h * 3 + 2]),
      Kn = U2.set(N[h * 3 + 3], N[h * 3 + 4], N[h * 3 + 5]).sub(H),
      D = U3.set(lerp(N[j], x, w), lerp(N[j + 1], y, w), lerp(N[j + 2], z, w)).sub(H);
    const l = clamp(D.length(), Math.abs(a - b) + 0.03, (a + b) * 0.995);
    D.normalize();
    const c = clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1),
      sn = Math.sqrt(1 - c * c),
      F = U4.copy(Kn).normalize();
    // локоть смотрит вниз, наружу и немного назад
    const sd = e ? -1 : 1,
      S1 = Math.sin(this.yaw),
      C1 = Math.cos(this.yaw),
      B = bk ? 1.2 : 0.5;
    F.x = lerp(F.x, sd * C1 * 0.6 - S1 * B, w);
    F.y = lerp(F.y, -0.75, w);
    F.z = lerp(F.z, -sd * S1 * 0.6 - C1 * B, w);
    F.addScaledVector(D, -F.dot(D));
    if (F.lengthSq() < 1e-6) return;
    F.normalize();
    const kx = H.x + D.x * a * c + F.x * a * sn,
      ky = H.y + D.y * a * c + F.y * a * sn,
      kz = H.z + D.z * a * c + F.z * a * sn,
      turn = (i, from, to) => {
        UQ.setFromUnitVectors(from, to);
        q1[0] = UQ.x;
        q1[1] = UQ.y;
        q1[2] = UQ.z;
        q1[3] = UQ.w;
        qm(q2, 0, q1, 0, W, i * 4);
        W.set(q2, i * 4);
      };
    F.set(kx - H.x, ky - H.y, kz - H.z).normalize();
    turn(h, Kn.normalize(), F);
    Kn.set(N[j] - N[h * 3 + 3], N[j + 1] - N[h * 3 + 4], N[j + 2] - N[h * 3 + 5]).normalize();
    F.set(H.x + D.x * l - kx, H.y + D.y * l - ky, H.z + D.z * l - kz).normalize();
    turn(h + 1, Kn, F);
    turn(h + 2, Kn, F);
    N[h * 3 + 3] = kx;
    N[h * 3 + 4] = ky;
    N[h * 3 + 5] = kz;
    N[j] = H.x + D.x * l;
    N[j + 1] = H.y + D.y * l;
    N[j + 2] = H.z + D.z * l;
  }
  leg(e, tx, ty, tz) {
    const h = e ? 19 : 15,
      N = this.wp,
      W = this.wq,
      s = this.sc,
      a = 0.399 * s,
      b = 0.3967 * s,
      H = U1.set(N[h * 3], N[h * 3 + 1], N[h * 3 + 2]),
      Kn = U2.set(N[h * 3 + 3], N[h * 3 + 4], N[h * 3 + 5]).sub(H),
      D = U3.set(tx, ty, tz).sub(H);
    const l = Math.min(D.length(), (a + b) * 0.999);
    D.normalize();
    const c = clamp((a * a + l * l - b * b) / (2 * a * l), -1, 1),
      sn = Math.sqrt(1 - c * c),
      F = U4.copy(Kn).addScaledVector(D, -Kn.dot(D));
    if (F.lengthSq() < 1e-6) return;
    F.normalize();
    const kx = H.x + D.x * a * c + F.x * a * sn,
      ky = H.y + D.y * a * c + F.y * a * sn,
      kz = H.z + D.z * a * c + F.z * a * sn;
    // бедро
    F.set(kx, ky, kz).sub(H).normalize();
    Kn.normalize();
    UQ.setFromUnitVectors(Kn, F);
    q1[0] = UQ.x;
    q1[1] = UQ.y;
    q1[2] = UQ.z;
    q1[3] = UQ.w;
    qm(q2, 0, q1, 0, W, h * 4);
    W.set(q2, h * 4);
    // голень
    Kn.set(N[h * 3 + 6] - N[h * 3 + 3], N[h * 3 + 7] - N[h * 3 + 4], N[h * 3 + 8] - N[h * 3 + 5]).normalize();
    N[h * 3 + 3] = kx;
    N[h * 3 + 4] = ky;
    N[h * 3 + 5] = kz;
    F.set(H.x + D.x * l - kx, H.y + D.y * l - ky, H.z + D.z * l - kz).normalize();
    UQ.setFromUnitVectors(Kn, F);
    q1[0] = UQ.x;
    q1[1] = UQ.y;
    q1[2] = UQ.z;
    q1[3] = UQ.w;
    qm(q2, 0, q1, 0, W, (h + 1) * 4);
    W.set(q2, (h + 1) * 4);
    const ax = H.x + D.x * l - N[h * 3 + 6],
      ay = H.y + D.y * l - N[h * 3 + 7],
      az = H.z + D.z * l - N[h * 3 + 8];
    for (const i of [h + 2, h + 3]) {
      N[i * 3] += ax;
      N[i * 3 + 1] += ay;
      N[i * 3 + 2] += az;
    }
  }
  mats() {
    const M = this.sk.boneMatrices,
      I = this.m.inv,
      W = this.wq,
      N = this.wp,
      s = 0.01 * this.sc;
    for (let i = 0; i < NB; i++) {
      const j = i * 4,
        x = W[j],
        y = W[j + 1],
        z = W[j + 2],
        w = W[j + 3],
        a0 = (1 - 2 * (y * y + z * z)) * s,
        a1 = 2 * (x * y + z * w) * s,
        a2 = 2 * (x * z - y * w) * s,
        b0 = 2 * (x * y - z * w) * s,
        b1 = (1 - 2 * (x * x + z * z)) * s,
        b2 = 2 * (y * z + x * w) * s,
        c0 = 2 * (x * z + y * w) * s,
        c1 = 2 * (y * z - x * w) * s,
        c2 = (1 - 2 * (x * x + y * y)) * s,
        o = i * 16;
      for (let c = 0; c < 4; c++) {
        const X = I[o + c * 4],
          Y = I[o + c * 4 + 1],
          Z = I[o + c * 4 + 2];
        M[o + c * 4] = a0 * X + b0 * Y + c0 * Z;
        M[o + c * 4 + 1] = a1 * X + b1 * Y + c1 * Z;
        M[o + c * 4 + 2] = a2 * X + b2 * Y + c2 * Z;
        M[o + c * 4 + 3] = c === 3 ? 1 : 0;
      }
      M[o + 12] += N[i * 3];
      M[o + 13] += N[i * 3 + 1];
      M[o + 14] += N[i * 3 + 2];
    }
    this.sk.boneTexture.needsUpdate = true;
    if (this.tk) bend(this.tk, M, this.tb);
  }
  joint(i, o) {
    return o.set(this.wp[i * 3], this.wp[i * 3 + 1], this.wp[i * 3 + 2]);
  }
  free() {
    this.S.s.remove(this.me, this.sh);
    this.me.geometry.dispose();
    this.sh.geometry.dispose();
    this.me.material.dispose();
    this.m.map.dispose();
    this.sk.dispose();
  }
}

// ---------- стадион ----------
const rr = (a, b, r, n) => {
  // скруглённый прямоугольник: точки, нормали наружу, длина
  const P = [],
    add = (x, z, nx, nz) => {
      const q = P[P.length - 1],
        l = q ? q[4] + Math.hypot(x - q[0], z - q[1]) : 0;
      P.push([x, z, nx, nz, l]);
    },
    side = (x0, z0, x1, z1, nx, nz, k) => {
      for (let i = 0; i <= k; i++) add(lerp(x0, x1, i / k), lerp(z0, z1, i / k), nx, nz);
    },
    arc = (cx, cz, a0) => {
      for (let i = 1; i < n; i++) {
        const t = a0 + ((Math.PI / 2) * i) / n;
        add(cx + Math.cos(t) * r, cz + Math.sin(t) * r, Math.cos(t), Math.sin(t));
      }
    };
  side(a, -b + r, a, b - r, 1, 0, 6);
  arc(a - r, b - r, 0);
  side(a - r, b, -a + r, b, 0, 1, 10);
  arc(-a + r, b - r, Math.PI / 2);
  side(-a, b - r, -a, -b + r, -1, 0, 6);
  arc(-a + r, -b + r, Math.PI);
  side(-a + r, -b, a - r, -b, 0, -1, 10);
  arc(a - r, -b + r, Math.PI * 1.5);
  add(a, -b + r, 1, 0);
  return P;
};
const cvs = (w, h, f) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  f(c.getContext('2d'), w, h);
  return c;
};
const seedR = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export class Pole3 extends Press {
  constructor(cv, base, mdir) {
    // контекст берём сами: нужен трафарет для теней
    super(
      (cv.getContext('webgl2', {
        alpha: false,
        antialias: true,
        stencil: true,
        depth: true,
        powerPreference: 'high-performance',
      }),
      cv),
      base
    );
    this.mdir = mdir;
    this.K = null;
    this.r.toneMapping = T.NoToneMapping;
    this.r.autoClear = true;
    this.c.near = 0.5;
    this.c.far = 420;
    this.figs = [];
    this.heads = {};
    this.now = 0;
    this.dt = 0;
    this.shN = 4;
    this.tick = 0;
    this.ball = { x: 0, y: 0.11, z: 0, vx: 0, vz: 0 };
    this.cm = { x: 0, z: 0, vx: 0, f: 23, px: 0, py: 21, pz: 72, ty: 0 };
    this.sh_ = 0;
    this.cheer = [0, 0];
    this.warn = 0;
    this.crew = new Crew(this);
  }
  async init(o) {
    this.o = o;
    const F = k => this.base + k,
      [mb, lb, cr, crm, vb, rb] = await Promise.all([
        fetch(F('mot.bin')).then(r => r.arrayBuffer()),
        fetch(F('lod.bin'))
          .then(r => (r.ok ? r.arrayBuffer() : null))
          .catch(() => null),
        this.tex(F('crowd.webp'), 1, { an: 2, up: 1 }),
        this.tex(F('crowdm.webp'), 0, { an: 2, up: 1 }),
        fetch(F('live.bin'))
          .then(r => (r.ok ? r.arrayBuffer() : null))
          .catch(() => null),
        fetch(F('moc.bin'))
          .then(r => (r.ok ? r.arrayBuffer() : null))
          .catch(() => null),
      ]);
    this.K = new Moves(mb);
    // без этого файла матч идёт как раньше: люди у поля не появятся
    if (vb) this.K.more(vb);
    // записи с живого футболиста: заменяют выставленные позами удар, пас, аут, стойку вратаря и добавляют новые
    if (rb) this.K.more(rb);
    this.live3 = !!vb;
    // Man из Press ждёт свой список костей: нужен, если игрока ставит obMan
    this.K.b = this.K.bones;
    if (lb) {
      const jl = new DataView(lb).getUint32(0, true);
      this.LD = JSON.parse(new TextDecoder().decode(new Uint8Array(lb, 4, jl)));
      this.LI = new Uint16Array(lb.slice(4 + jl));
    } else this.LD = {};
    this.sprites();
    this.look(o.wx);
    this.field();
    this.goals();
    this.stands(cr, crm);
    this.leds(o.ads);
    this.balls();
    this.weather();
    this.marks();
    if (this.live3) this.crew.props({ col: [o.c1, o.a1] });
  }
  // ---------- свет и погода ----------
  look(w) {
    const t = w.t,
      wet = w.w === 'rain',
      snow = w.w === 'snow',
      cl = w.w === 'cloud' || wet || snow,
      L = {
        night: {
          sky: ['#05080f', '#0d1626', '#1b2a40'],
          hemi: ['#dfe9ff', '#2b3a2c', 1.25],
          key: ['#f3f7ff', 2.1],
          k2: ['#dfe9ff', 1.0],
          g: [1, 1.02, 1.02],
          st: 0.5,
          amb: [0.82, 0.9, 1.05],
          dir: [0.45, 1, 0.5],
          sh: 0.24,
          n: 4,
        },
        dusk: {
          sky: ['#1d2440', '#6b4a5c', '#e0946a'],
          hemi: ['#ffd9c2', '#3a3a30', 1.25],
          key: ['#ffc58a', 2.2],
          k2: ['#cfdcff', 0.9],
          g: [1.26, 0.98, 0.76],
          st: 0.6,
          amb: [1.25, 0.92, 0.78],
          dir: [0.5, 1, 0.35],
          sh: 0.26,
          n: 4,
        },
        day: {
          sky: ['#3f7fc4', '#86b4dd', '#d6e6f0'],
          hemi: ['#e8f3ff', '#5b6b45', 1.5],
          key: ['#fff4dc', 2.9],
          k2: ['#dcebff', 0.5],
          g: [1.42, 1.32, 1.06],
          st: 0.95,
          amb: [1.08, 1.06, 1],
          dir: [-0.62, 1, 0.42],
          sh: 0.5,
          n: 1,
        },
      }[t];
    if (cl && t !== 'night') {
      L.sky = t === 'day' ? ['#8d9aa8', '#a9b4be', '#c9d1d6'] : ['#3a3e4e', '#6d6670', '#a08a84'];
      L.key[1] *= 0.62;
      L.hemi[2] *= 1.25;
      L.sh *= 0.6;
      L.g = L.g.map(v => v * 0.9);
      L.st *= 0.92;
    }
    if (wet) L.g = L.g.map(v => v * 0.86);
    this.L = L;
    this.wet = wet;
    this.snow = snow;
    const h = new T.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]),
      k = new T.DirectionalLight(L.key[0], L.key[1]),
      k2 = new T.DirectionalLight(L.k2[0], L.k2[1]),
      rim = new T.DirectionalLight(L.k2[0], t === 'day' ? 0.5 : 1.3);
    k.position.set(L.dir[0], L.dir[1], L.dir[2]);
    k2.position.set(-L.dir[0], L.dir[1], L.dir[2] * 1.2);
    rim.position.set(0.3, 0.7, -1);
    this.s.add(h, k, k2, rim);
    this.shN = L.n;
    const D =
      L.n === 1
        ? [[L.dir[0], L.dir[2]]]
        : [
            [0.62, 0.5],
            [-0.62, 0.5],
            [0.62, -0.5],
            [-0.62, -0.5],
          ];
    while (D.length < 4) D.push([0, 0]);
    this.shM = new T.ShaderMaterial({
      vertexShader: SH_VS,
      fragmentShader: 'uniform float a;void main(){gl_FragColor=vec4(0.,.012,.0,a);}',
      uniforms: { a: { value: L.sh }, uL: { value: D.map(d => new T.Vector2(d[0], d[1])) } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      stencilWrite: true,
      stencilRef: 0,
      stencilFunc: T.EqualStencilFunc,
      stencilZPass: T.IncrementStencilOp,
    });
    const sky = new T.Mesh(
      new T.SphereGeometry(300, 24, 12),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: {
          a: { value: new T.Color(L.sky[0]) },
          b: { value: new T.Color(L.sky[1]) },
          c: { value: new T.Color(L.sky[2]) },
        },
        vertexShader:
          'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: SKY_FS,
      })
    );
    sky.renderOrder = -10;
    sky.frustumCulled = false;
    this.s.add(sky);
  }
  // ---------- газон ----------
  field() {
    const R = seedR(77),
      blade = cvs(512, 512, (x, w, h) => {
        x.fillStyle = '#6f6f6f';
        x.fillRect(0, 0, w, h);
        x.lineCap = 'round';
        for (let i = 0; i < 15000; i++) {
          const X = R() * w,
            Y = R() * h,
            a = -Math.PI / 2 + (R() - 0.5) * 1.5,
            l = 6 + R() * 13,
            c = 60 + R() * 150,
            q = R();
          x.strokeStyle = `rgba(${c * (0.92 + q * 0.2)},${c},${c * (0.8 + q * 0.15)},.75)`;
          x.lineWidth = 0.9 + R() * 1.3;
          for (const ox of X < 20 ? [0, w] : X > w - 20 ? [0, -w] : [0])
            for (const oy of Y < 20 ? [0, h] : Y > h - 20 ? [0, -h] : [0]) {
              x.beginPath();
              x.moveTo(X + ox, Y + oy);
              x.quadraticCurveTo(
                X + ox + Math.cos(a) * l * 0.5,
                Y + oy + Math.sin(a) * l * 0.6,
                X + ox + Math.cos(a) * l + (q - 0.5) * 5,
                Y + oy + Math.sin(a) * l
              );
              x.stroke();
            }
        }
      }),
      // плавный шум, повторяется без швов
      noise = cvs(256, 256, (x, w, h) => {
        const im = x.createImageData(w, h),
          N = Array.from({ length: 3 }, () => Array.from({ length: 4096 }, () => R())),
          n = (L, s, X, Y) => {
            const a = Math.floor(X),
              b = Math.floor(Y),
              f = ease(X - a),
              g = ease(Y - b),
              q = (i, j) => L[(((j % s) + s) % s) * 64 + (((i % s) + s) % s)];
            return lerp(lerp(q(a, b), q(a + 1, b), f), lerp(q(a, b + 1), q(a + 1, b + 1), f), g);
          };
        for (let j = 0, o = 0; j < h; j++)
          for (let i = 0; i < w; i++, o += 4) {
            const u = i / w,
              v = j / h;
            im.data[o] = 255 * (n(N[0], 6, u * 6, v * 6) * 0.6 + n(N[1], 14, u * 14, v * 14) * 0.4);
            im.data[o + 1] = 255 * (n(N[1], 28, u * 28, v * 28) * 0.5 + n(N[2], 60, u * 60, v * 60) * 0.5);
            im.data[o + 2] = 255 * n(N[2], 40, u * 40, v * 40);
            im.data[o + 3] = 255;
          }
        x.putImageData(im, 0, 0);
      }),
      tx = c => {
        const t = new T.CanvasTexture(c);
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.anisotropy = 8;
        return t;
      };
    this.gU = {
      tB: { value: tx(blade) },
      tN: { value: tx(noise) },
      uG: { value: new V3(...this.L.g) },
      uWet: { value: this.wet ? 1 : 0 },
      uSnow: { value: this.snow ? 1 : 0 },
      uOut: { value: kindOf(this.o.cap) < 3 ? 1 : 0 },
      uDay: { value: this.o.wx.t === 'day' && !this.o.wx.w ? 1 : 0 },
      uNight: { value: this.L.n === 4 ? 1 : 0 },
      uRing: { value: new T.Vector4(0, 0, 0, 0) },
      uRc: { value: new T.Color('#fff') },
      uSun: { value: new V3(this.L.dir[0], this.L.dir[1], this.L.dir[2]).normalize() },
    };
    const m = new T.Mesh(
      new T.PlaneGeometry(260, 200),
      new T.ShaderMaterial({ vertexShader: GRASS_VS, fragmentShader: GRASS_FS, uniforms: this.gU })
    );
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = -2;
    m.frustumCulled = false;
    this.s.add(m);
  }
  // ---------- ворота ----------
  goals() {
    const pm = new T.MeshStandardMaterial({ color: '#f4f6f7', roughness: 0.35 });
    this.net = [];
    const HW = 3.66,
      GH = 2.44,
      B = 2.1,
      Tp = 1.0;
    for (const s of [-1, 1]) {
      const g = new T.Group(),
        cyl = (a, b, r) => {
          const d = b.clone().sub(a),
            o = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 10), pm);
          o.position.copy(a).addScaledVector(d, 0.5);
          o.quaternion.setFromUnitVectors(new V3(0, 1, 0), d.normalize());
          o.updateMatrix();
          return o.geometry.applyMatrix4(o.matrix);
        },
        v = (x, y, z) => new V3(x, y, z),
        parts = [
          cyl(v(0, 0, -HW - 0.06), v(0, GH + 0.06, -HW - 0.06), 0.06),
          cyl(v(0, 0, HW + 0.06), v(0, GH + 0.06, HW + 0.06), 0.06),
          cyl(v(0, GH + 0.06, -HW - 0.12), v(0, GH + 0.06, HW + 0.12), 0.06),
          cyl(v(0, GH, -HW - 0.06), v(Tp, GH, -HW - 0.06), 0.022),
          cyl(v(0, GH, HW + 0.06), v(Tp, GH, HW + 0.06), 0.022),
          cyl(v(Tp, GH, -HW - 0.06), v(B, 0, -HW - 0.06), 0.022),
          cyl(v(Tp, GH, HW + 0.06), v(B, 0, HW + 0.06), 0.022),
          cyl(v(B, 0.03, -HW - 0.06), v(B, 0.03, HW + 0.06), 0.022),
        ],
        p = [],
        n = [],
        ix = [];
      let base = 0;
      for (const q of parts) {
        p.push(...q.attributes.position.array);
        n.push(...q.attributes.normal.array);
        for (const i of q.index.array) ix.push(i + base);
        base += q.attributes.position.count;
        q.dispose();
      }
      const fg = new T.BufferGeometry();
      fg.setAttribute('position', new T.Float32BufferAttribute(p, 3));
      fg.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      fg.setIndex(ix);
      const fr = new T.Mesh(fg, pm);
      fr.renderOrder = 3;
      g.add(fr);
      // сетка: верх, задняя стенка, бока
      const P = [],
        U = [],
        N = [],
        F = [],
        I = [],
        pan = (nu, nv, fn, nr) => {
          const b = P.length / 3;
          for (let j = 0; j <= nv; j++)
            for (let i = 0; i <= nu; i++) {
              const [x, y, z, uu, vv] = fn(i / nu, j / nv);
              P.push(x, y, z);
              U.push(uu / 0.48, vv / 0.48);
              N.push(...nr);
              F.push(
                Math.sin((Math.PI * i) / nu) *
                  (j === 0 || j === nv ? 0.12 : Math.pow(Math.sin((Math.PI * j) / nv), 0.6))
              );
            }
          for (let j = 0; j < nv; j++)
            for (let i = 0; i < nu; i++) {
              const a = b + j * (nu + 1) + i;
              I.push(a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1);
            }
        },
        L = Math.hypot(B - Tp, GH);
      pan(20, 9, (u, w) => [lerp(Tp, B, w), GH * (1 - w), lerp(-HW, HW, u), u * 7.32, w * L], [
        GH / L,
        (B - Tp) / L,
        0,
      ]);
      pan(18, 3, (u, w) => [w * Tp, GH, lerp(-HW, HW, u), u * 7.32, w * Tp], [0, 1, 0]);
      for (const e of [-1, 1])
        pan(5, 7, (u, w) => [u * lerp(Tp, B, w), GH * (1 - w), e * (HW + 0.02), u * lerp(Tp, B, w), w * GH], [
          0,
          0,
          e,
        ]);
      const ng = new T.BufferGeometry();
      ng.setAttribute('position', new T.Float32BufferAttribute(P, 3));
      ng.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      ng.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
      ng.setAttribute('aF', new T.Float32BufferAttribute(F, 1));
      ng.setIndex(I);
      const u = {
          uT: { value: 0 },
          uH: { value: new T.Vector4(0, 0, 0, 0) },
          uA: { value: 0 },
          uC: { value: this.L.n === 4 ? 0.95 : 0.9 },
        },
        nm = new T.Mesh(
          ng,
          new T.ShaderMaterial({
            vertexShader: NET_VS,
            fragmentShader: NET_FS,
            uniforms: u,
            transparent: true,
            depthWrite: false,
            side: T.DoubleSide,
          })
        );
      nm.renderOrder = 7;
      nm.frustumCulled = false;
      g.add(nm);
      g.position.x = s * 52.56;
      g.scale.x = s;
      this.s.add(g);
      this.net.push(u);
    }
    // флажки
    const fm = new T.MeshStandardMaterial({ color: '#ffd21f', roughness: 0.6, side: T.DoubleSide }),
      pg = new T.CylinderGeometry(0.02, 0.02, 1.5, 6),
      po = new T.InstancedMesh(pg, pm, 4),
      fl = new T.InstancedMesh(new T.PlaneGeometry(0.42, 0.3), fm, 4);
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([a, b], i) => {
      po.setMatrixAt(i, UM.makeTranslation(a * 52.5, 0.75, b * 34));
      fl.setMatrixAt(i, UM.makeTranslation(a * 52.5 + 0.21, 1.34, b * 34));
    });
    po.frustumCulled = fl.frustumCulled = false;
    po.renderOrder = fl.renderOrder = 3;
    this.s.add(po, fl);
  }
  // ---------- трибуны ----------
  stands(cr, crm) {
    this.arena = new Arena(this, rr, cr, crm, CROWD_VS, CROWD_FS);
  }
  // ---------- щиты ----------
  leds(cv) {
    const t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 8;
    const p = [],
      u = [],
      ix = [],
      wall = (x0, z0, x1, z1, s0) => {
        const b = p.length / 3,
          l = Math.hypot(x1 - x0, z1 - z0);
        p.push(x0, 0.04, z0, x0, 0.98, z0, x1, 0.04, z1, x1, 0.98, z1);
        u.push(s0, 0, s0, 1, s0 + l, 0, s0 + l, 1);
        ix.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      },
      X = 57.6,
      Z = 38.6;
    wall(-X, -Z, X, -Z, 0);
    wall(X, -Z, X, Z, 200);
    wall(-X, Z, -X, -Z, 400);
    wall(X, Z, -X, Z, 600);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(u, 2));
    g.setIndex(ix);
    this.lU = {
      t: { value: t },
      uT: { value: 0 },
      uN: { value: 12 },
      uB: { value: this.L.n === 4 ? 0.95 : 0.8 },
    };
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({ vertexShader: LED_VS, fragmentShader: LED_FS, uniforms: this.lU })
    );
    m.renderOrder = -1;
    m.frustumCulled = false;
    this.s.add(m);
  }
  // ---------- мяч ----------
  balls() {
    // двенадцать тёмных пятиугольников и швы
    const ph = (1 + Math.sqrt(5)) / 2,
      C = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) C.push([0, a, b * ph], [a, b * ph, 0], [b * ph, 0, a]);
    const N = C.map(c => new V3(...c).normalize()),
      cv = cvs(256, 128, (x, w, h) => {
        const im = x.createImageData(w, h),
          v = new V3();
        for (let j = 0, o = 0; j < h; j++)
          for (let i = 0; i < w; i++, o += 4) {
            const a = (i / w) * TAU,
              b = (j / h) * Math.PI;
            v.set(-Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b));
            let m1 = -1,
              m2 = -1;
            for (const n of N) {
              const d = n.dot(v);
              if (d > m1) {
                m2 = m1;
                m1 = d;
              } else if (d > m2) m2 = d;
            }
            const dark = m1 > 0.935 ? 1 : 0,
              seam = m1 - m2 < 0.012 || Math.abs(m1 - 0.935) < 0.006 ? 1 : 0,
              c = dark ? 34 : seam ? 150 : 246;
            im.data[o] = c;
            im.data[o + 1] = c + (dark ? 4 : 0);
            im.data[o + 2] = c + (dark ? 12 : 0);
            im.data[o + 3] = 255;
          }
        x.putImageData(im, 0, 0);
      }),
      t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    this.bm = new T.Mesh(
      new T.SphereGeometry(0.11, 24, 16),
      new T.MeshStandardMaterial({
        map: t,
        roughness: 0.42,
        emissive: '#ffffff',
        emissiveMap: t,
        emissiveIntensity: 0.16,
      })
    );
    // на снегу играют оранжевым мячом
    if (this.snow) {
      this.bm.material.color.set('#ff8a2a');
      this.bm.material.emissive.set('#ff7a1a');
    }
    this.bm.renderOrder = 5;
    this.bm.frustumCulled = false;
    this.s.add(this.bm);
    // мягкие пятна под ногами и под мячом
    this.blob = new T.InstancedMesh(this.blobG, this.blobM, 72);
    this.blob.renderOrder = 1;
    this.blob.frustumCulled = false;
    this.s.add(this.blob);
    // след быстрого удара
    this.trN = 14;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.trN * 6), 3));
    g.setAttribute('a', new T.BufferAttribute(new Float32Array(this.trN * 2), 1));
    const ix = [];
    for (let i = 0; i < this.trN - 1; i++)
      ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
    g.setIndex(ix);
    this.trail = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader:
          'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying float v;void main(){gl_FragColor=vec4(1.,1.,1.,v);}',
      })
    );
    this.trail.frustumCulled = false;
    this.trail.renderOrder = 6;
    this.s.add(this.trail);
    this.tp = [];
  }
  // ---------- дождь и снег ----------
  weather() {
    if (!this.wet && !this.snow) return;
    const n = this.wet ? 900 : 1100,
      g = new T.InstancedBufferGeometry(),
      a = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) a[i] = Math.random();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0], 3));
    g.setIndex([0, 1, 2, 2, 1, 3]);
    g.setAttribute('aS', new T.InstancedBufferAttribute(a, 4));
    g.instanceCount = n;
    this.rU = {
      uT: { value: 0 },
      uC: { value: new V3() },
      uF: { value: new V3() },
      uSnow: { value: this.snow ? 1 : 0 },
      uP: { value: 0.002 },
    };
    const m = new T.Mesh(
      g,
      new T.ShaderMaterial({
        vertexShader: RAIN_VS,
        fragmentShader: RAIN_FS,
        uniforms: this.rU,
        transparent: true,
        depthWrite: false,
      })
    );
    m.frustumCulled = false;
    m.renderOrder = 9;
    this.s.add(m);
  }
  marks() {}
  // ---------- люди ----------
  manMat(map, tk) {
    const m = new T.MeshStandardMaterial({ map, alphaTest: 0.4, roughness: 0.74, side: T.DoubleSide });
    // к концу матча лицо блестит от пота: голова лежит в правом верхнем углу листа
    this.swU = this.swU || { value: 0 };
    this.wtU = this.wtU || { value: this.wet ? 1 : 0 };
    m.onBeforeCompile = q => {
      q.uniforms.uSw = this.swU;
      q.uniforms.uWt = this.wtU;
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uSw,uWt;')
        .replace(
          '#include <normal_fragment_begin>',
          '#include <normal_fragment_begin>\nif(vMapUv.x>.667&&vMapUv.y<=.5)normal=normalize(vNormal);'
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
// пот виден после часа игры, под дождём мокрые волосы и форма темнее и блестят
if(vMapUv.x>.667){if(vMapUv.y>.5)roughnessFactor=mix(.6,.32,max(smoothstep(.5,.92,uSw),uWt));else{diffuseColor.rgb*=1.-.45*uWt;roughnessFactor=mix(roughnessFactor,.36,uWt);}}
else{diffuseColor.rgb*=1.-.16*uWt;roughnessFactor=mix(roughnessFactor,.52,uWt);}`
        );
      if (tk) tkan(q, tk, 1);
    };
    m.customProgramCacheKey = () => (tk ? 'man2' : 'man1');
    return m;
  }
  async head(id) {
    return (this.heads[id] =
      this.heads[id] ||
      (async () => {
        const M = this.mdir,
          im = async (k, s) => {
            try {
              const l = new T.ImageBitmapLoader();
              l.setOptions({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
              return await l.loadAsync(M + id + '_' + k + '.webp');
            } catch (e) {
              return null;
            }
          },
          [g, h, o] = await Promise.all([this.gl.loadAsync(M + 'p/P_' + id + '.glb'), im('h'), im('o')]),
          ms = [];
        g.scene.traverse(x => x.isMesh && ms.push(x));
        return { ...this.merge(ms, this.LD[id]), h, o };
      })());
  }
  // три сетки одного человека становятся одной, 80 костей становятся 23
  merge(ms, ld) {
    const B = this.K.bones,
      N = ms.reduce((s, m) => s + m.geometry.attributes.position.count, 0),
      pos = new Float32Array(N * 3),
      nor = new Float32Array(N * 3),
      uv = new Float32Array(N * 2),
      si = new Uint8Array(N * 4),
      sw = new Float32Array(N * 4),
      I = [[], [], []],
      sk = ms[0].skeleton,
      near = b => {
        while (b && B.indexOf(b.name) < 0) b = b.parent;
        return b ? B.indexOf(b.name) : 0;
      };
    const inv = new Float32Array(NB * 16),
      off = new Float32Array(NB * 3);
    B.forEach((n, i) => {
      const j = sk.bones.findIndex(b => b.name === n);
      if (j < 0) return; // корень держит только место, вершин на нём нет
      inv.set(sk.boneInverses[j].elements, i * 16);
      const p = sk.bones[j].position;
      if (i) off.set([p.x / 100, p.y / 100, p.z / 100], i * 3);
    });
    let b = 0;
    for (const m of ms) {
      const G = m.geometry,
        A = G.attributes,
        n = A.position.count,
        k = m.material.name,
        // место части на общем листе 1536x1024: тело слева, голова и волосы справа
        R =
          k === 'body' ? [0, 0, 2 / 3, 1] : k === 'head' ? [2 / 3, 0.5, 1 / 3, 0.5] : [2 / 3, 0, 1 / 3, 0.5],
        map = m.skeleton.bones.map(near);
      for (let i = 0; i < n; i++) {
        const q = b + i;
        pos[q * 3] = A.position.getX(i);
        pos[q * 3 + 1] = A.position.getY(i);
        pos[q * 3 + 2] = A.position.getZ(i);
        nor[q * 3] = A.normal.getX(i);
        nor[q * 3 + 1] = A.normal.getY(i);
        nor[q * 3 + 2] = A.normal.getZ(i);
        uv[q * 2] = R[0] + clamp(A.uv.getX(i), 0.002, 0.998) * R[2];
        uv[q * 2 + 1] = R[1] + clamp(A.uv.getY(i), 0.002, 0.998) * R[3];
        for (let z = 0; z < 4; z++) {
          si[q * 4 + z] = map[A.skinIndex.getComponent(i, z)];
          sw[q * 4 + z] = A.skinWeight.getComponent(i, z);
        }
      }
      // волосы от obMan приносят свои наборы: вблизи, вдали, тень
      if (G.userData.I) {
        G.userData.I.forEach((L, w) => {
          for (const v of L) I[w].push(v + b);
        });
        b += n;
        continue;
      }
      const ix = G.index.array,
        l = ld && ld[k] && ld[k][0] === (G.userData.n0 || n) ? ld[k] : null;
      for (const v of ix) I[0].push(v + b);
      for (const w of [1, 2])
        if (l) for (let i = 0; i < l[w][1]; i++) I[w].push(this.LI[l[w][0] + i] + b);
        else for (const v of ix) I[w].push(v + b);
      b += n;
    }
    const at = {
        position: new T.BufferAttribute(pos, 3),
        normal: new T.BufferAttribute(nor, 3),
        uv: new T.BufferAttribute(uv, 2),
        skinIndex: new T.BufferAttribute(si, 4),
        skinWeight: new T.BufferAttribute(sw, 4),
      },
      L = [];
    let s = 0;
    for (const x of I) {
      L.push([s, x.length]);
      s += x.length;
    }
    return { at, ix: new T.BufferAttribute(new Uint16Array([].concat(...I)), 1), inv, off, L };
  }
  // o: { team, gk, nm, ht, foot, head, kit } или { man } от функции obMan
  async player(k, o) {
    let m, h, hr, kit;
    if (o.man) {
      const M = o.man,
        ms = (M.ms || []).filter(x => x.visible),
        img = n => {
          const x = ms.find(q => q.material.name === n);
          return x && x.material.map && x.material.map.image;
        };
      if (!ms.length) throw new Error('obMan');
      m = this.merge(ms, this.LD[M.ld] || null);
      kit = img('body');
      h = img('head');
      hr = img('hair');
      const tb = ms.find(q => q.userData.tk);
      if (tb) {
        m.tk = tb.userData.tk.uB.value;
        m.lo = tb.userData.tk.uLo.value;
      }
      // лист в Press перевёрнут уже при загрузке
      m.flip = 1;
      M.g.removeFromParent();
      if (M.bl) M.bl.removeFromParent();
      this.men = this.men.filter(x => x !== M);
    } else {
      m = { ...(await this.head(o.head)) };
      kit = o.kit;
      h = m.h;
      hr = m.o;
    }
    if (this.dead) throw new Error('gone');
    const Q = o.q || this.o.q || 683,
      c = document.createElement('canvas');
    c.width = Math.round(Q * 1.5);
    c.height = Q;
    const x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    const put = (im, X, Y, w, fl) => {
      if (!im) return;
      if (!fl) return x.drawImage(im, X, Y, w, w);
      x.save();
      x.translate(X, Y + w);
      x.scale(1, -1);
      x.drawImage(im, 0, 0, w, w);
      x.restore();
    };
    put(kit, 0, 0, Q, m.flip && !(kit instanceof HTMLCanvasElement));
    put(h, Q, 0, Q / 2, m.flip);
    put(hr, Q, Q / 2, Q / 2, m.flip);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    m.map = t;
    const f = new Fig(this, k, o);
    f.pid = o.pid;
    f.nosh = o.nosh;
    f.body(m);
    const old = this.figs.findIndex(z => z.k === k);
    if (old >= 0) {
      this.figs[old].free();
      this.figs.splice(old, 1);
    }
    this.figs.push(f);
    this.r.initTexture(t);
    return f;
  }
  fig(k) {
    return this.figs.find(f => f.k === k);
  }
  // вратарь стоит в стойке, когда мяч близко
  live(f) {
    return Math.hypot(this.ball.x - f.x, this.ball.z - f.z) < 34;
  }
  // ---------- один шаг времени матча ----------
  seek(tape, t) {
    this.tape = tape;
    this.now = t;
    this.run = (this.run || 0) + 1;
    for (const e of tape.E) if (t >= e.te + (e.c ? this.K.c[e.c].t : 0)) e.fired = this.run;
    const b = this.tball(t, {});
    if (b) Object.assign(this.ball, { x: b.x, y: 0.11 + b.z, z: b.y, vx: 0, vz: 0 });
    this.boff = null;
    this.bkey = undefined;
    this.tp.length = 0;
    this.gh = 0;
    this.cn = null;
    if (this.hit) this.hit.u.uA.value = 0;
    this.hit = null;
    this.crew.seek(t);
    for (const f of this.figs) {
      f.on = false;
      f.act = null;
      f.aw = 0;
      f.up = f.lup = null;
      f.uw = 0;
      f.v = 0;
      for (const l of f.lock) l.ox = l.oz = l.sw = l.up = 0;
    }
    // люди вступают уже на ходу: коротко прогоняем шаг без показа
    for (const f of this.figs) {
      f.step(0.001, t, tape, this.ball);
      if (f.on) {
        f.vx = f.o.vx;
        f.vz = f.o.vz;
        const v = Math.hypot(f.vx, f.vz);
        if (v > 1) f.yaw = Math.atan2(f.vx, f.vz);
        f.posed = 0;
      }
    }
    this.dt = 0;
  }
  advance(dt) {
    this.sub = Math.max(1, Math.ceil(dt / 0.04));
    const d = dt / this.sub,
      E = this.tape.E;
    for (let i = 0; i < this.sub; i++) {
      const t = (this.now += d);
      // события, до начала которых дошло время
      for (let j = 0; j < E.length; j++) {
        const e = E[j];
        if (e.te - 1.3 > t) break;
        if (e.fired === this.run) continue;
        if (t >= e.te + (e.c ? this.K.c[e.c].t : 0)) {
          e.fired = this.run;
          this.fire(e, t);
        }
      }
      this.crew.step(d, t);
      for (const f of this.figs) {
        f.step(d, t, this.tape, this.ball);
        if (f.gk && f.k < 100 && f.up !== 'sad') f.up = this.ball.held === f ? 'hold' : null;
      }
      this.moveBall(d, t);
    }
    this.dt = dt;
    this.quick = this.sub > 3;
  }
  fire(e, t) {
    this.crew.fire(e, t);
    if (e.k === 'act') {
      const f = this.fig(e.id);
      if (f && f.on) f.start(e.dive ? this.dive(f, e) : e, t);
    } else if (e.k === 'up') {
      for (const f of this.figs)
        if (e.id === undefined ? f.team === e.team && !f.gk : f.k === e.id) f.up = e.c2;
    } else if (e.k === 'noup') for (const f of this.figs) f.up = null;
    else if (e.k === 'goal') {
      if (t - e.te < 0.3) this.hitNet(e.side, e.z, e.y, e.v);
      this.cheer[e.home ? 0 : 1] = 1;
    } else if (e.k === 'snap') {
      const f = this.fig(e.id);
      if (f && Math.hypot(f.x - e.x, f.z - e.z) > 2.2) f.snap(e.x, e.z, e.yaw);
    } else if (e.k === 'place') {
      for (const q of e.L) {
        const f = this.fig(q.id);
        if (f) f.snap(q.x, q.z, q.yaw);
      }
      this.cutF = 1;
    }
  }
  // какой бросок нужен, видно только в момент старта: где вратарь и куда придёт мяч
  dive(f, e) {
    const D = e.dive,
      dx = D.x - f.x,
      dz = D.z - f.z,
      lat = dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw),
      n = Math.abs(lat) / f.sc,
      s = lat > 0 ? 'L' : '';
    const c1 = this.K.c['leap' + s];
    if (n < 0.6) return { ...e, c: D.y < 0.7 && this.K.c.scoop ? 'scoop' : 'catch' };
    // верхний мяч недалеко: прыжок с места, вратарь приземляется на ноги
    if (c1 && D.y > 1.45 && n < c1.x * 1.35)
      return { ...e, c: 'leap' + s, free: 1, drag: 9, sx: clamp(n / c1.x, 0.45, 1.35) * (D.miss ? 0.8 : 1) };
    const c = (D.y < 0.75 ? 'diveLo' : D.y < 1.65 ? 'diveMid' : 'diveHi') + s;
    return { ...e, c, free: 1, drag: 9, sx: clamp(n / this.K.c[c].x, 0.4, 1.3) * (D.miss ? 0.74 : 1) };
  }
  hitNet(side, z, y, v) {
    const u = this.net[side > 0 ? 1 : 0];
    u.uH.value.set(1.6, y, z, 0);
    this.hit = { u, t: 0, a: clamp(v / 26, 0.5, 1.15) };
  }
  // место мяча по ленте, без сглаживания
  tball(t, o) {
    const T_ = this.tape,
      i = T_.at(t);
    if (i < 0) return null;
    const A = T_.S[i],
      B = T_.S[i + 1] || A,
      a = A.b,
      b = B.b,
      j = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 2.4 || A.bm !== B.bm,
      u = A === B ? 0 : clamp((t - A.t) / (B.t - A.t), 0, 1);
    if (j && A !== B) {
      // смена состояния между кадрами: продолжаем движение прошлого
      const Z = T_.S[i - 1],
        g = Z && Z.bm === A.bm ? 1 : 0,
        d = g ? (t - A.t) / Math.max(0.01, A.t - Z.t) : 0;
      o.x = a[0] + (g ? a[0] - Z.b[0] : 0) * d;
      o.y = a[1] + (g ? a[1] - Z.b[1] : 0) * d;
      o.z = Math.max(0, a[2] + (g ? a[2] - Z.b[2] : 0) * d);
    } else {
      o.x = lerp(a[0], b[0], u);
      o.y = lerp(a[1], b[1], u);
      o.z = lerp(a[2], b[2], u);
    }
    o.m = A.bm;
    o.own = A.bo;
    return o;
  }
  moveBall(dt, t) {
    const B = this.ball,
      b = this.tball(t, (this.tb = this.tb || {}));
    if (!b) return;
    let x = b.x,
      y = 0.11 + b.z,
      z = b.y,
      held = null;
    const E = this.tape.E;
    // гол: мяч влетает в сетку и падает
    let G = null,
      H = null,
      Ki = null;
    for (const e of E) {
      if (e.te > t + 0.45) break;
      if (e.k === 'goal' && t >= e.te && t < e.te + e.d) G = e;
      if (e.k === 'fly' && t >= e.te && t < e.te + e.d) H = e;
      if (e.k === 'act' && e.kick && e.kick !== 2 && t < e.te && t > e.te - 0.42) Ki = e;
    }
    if (G) {
      const s = t - G.te,
        D = 1.75,
        k = 1 - Math.exp((-G.v * s) / D);
      x = G.x + G.side * D * k * (s < 0.35 ? 1 : 1 - 0.18 * ss(0.35, 1.1, s));
      z = G.z + G.vz * Math.min(s, 0.12) * 0.8;
      z = clamp(z, -3.45, 3.45);
      const y0 = G.y,
        f = s < 0.1 ? 0 : s - 0.1,
        fall = y0 - 0.35 * f - 4.9 * f * f;
      y = Math.max(0.11, fall);
      if (fall < 0.11) {
        const tb = 0.1 + Math.sqrt(Math.max(0, y0) / 4.9),
          w = s - tb;
        y = 0.11 + Math.max(0, 0.22 * Math.sin(clamp(w / 0.32, 0, 1) * Math.PI));
      }
      this.boff = null;
    } else if (H) {
      // улетел за линию: катится дальше, пока судья не поставит новый
      const s = t - H.te,
        k = (1 - Math.exp(-1.4 * s)) / 1.4;
      x = clamp(H.x + H.vx * k, -57.3, 57.3);
      z = clamp(H.z + H.vz * k, -38.3, 38.3);
      y = H.y + H.vy * s - 4.9 * s * s;
      if (y < 0.11) y = 0.11 + Math.abs(Math.sin(s * 7)) * 0.16 * Math.exp(-2.4 * s);
      this.boff = null;
      this.gh = 1;
    } else {
      const f = b.own >= 0 ? this.fig(b.own) : null;
      if (f && f.on) {
        const A = f.act;
        if (f.gk && this.tape.S[this.tape.at(t)].gh) held = f;
        else {
          // ведёт мяч: рабочая нога толкает его вперёд раз в два шага, потом он катится и замедляется, а игрок догоняет
          const v = f.v || 0,
            u0 = f.ph - (f.foot ? 0.93 : 0.43),
            u = u0 - Math.floor(u0),
            far = 0.05 + 0.75 * ss(1.2, 7.5, v),
            c =
              0.44 +
              0.1 * clamp(v / 4, 0, 1) +
              far * (u < 0.38 ? 1 - Math.pow(1 - u / 0.38, 2) : 1 - Math.pow((u - 0.38) / 0.62, 2)),
            sd = (f.foot ? 0.09 : -0.09) * (1 - Math.sin(Math.PI * u) * 0.8),
            dir = v > 1 ? Math.atan2(f.vx, f.vz) : f.yaw;
          x = f.x + Math.sin(dir) * c + Math.cos(dir) * sd;
          z = f.z + Math.cos(dir) * c - Math.sin(dir) * sd;
          y = 0.11;
        }
      }
      if (Ki && Ki.kick === 1) {
        const f2 = this.fig(Ki.id);
        if (f2 && f2.on && b.own === Ki.id && !held) {
          const w = ss(Ki.te - 0.3, Ki.te - 0.03, t),
            sd = Ki.c.endsWith('L') ? 0.1 : -0.1,
            s = Math.sin(f2.yaw),
            c = Math.cos(f2.yaw);
          x = lerp(x, f2.x + s * 0.42 + c * sd, w);
          z = lerp(z, f2.z + c * 0.42 - s * sd, w);
        }
      }
      if (this.gh) {
        this.gh = 0;
        this.boff = null;
        B.x = x;
        B.y = y;
        B.z = z;
        this.tp.length = 0;
      }
    }
    // руки держат мяч: бросок, ловля, аут
    for (const e of E) {
      if (e.te > t + 1.3) break;
      if (e.k === 'hands' && t >= e.te && t < e.te + e.d) held = this.fig(e.id);
    }
    if (held && held.on && held.me.visible) {
      held.joint(10, U1);
      held.joint(14, U2);
      // от запястья до ладони
      const f = held,
        d = 0.1;
      rot(R3, f.wq, 40, d, 0, 0);
      U1.x += R3[0];
      U1.y += R3[1];
      U1.z += R3[2];
      rot(R3, f.wq, 56, d, 0, 0);
      U2.x += R3[0];
      U2.y += R3[1];
      U2.z += R3[2];
      U1.add(U2).multiplyScalar(0.5);
      x = U1.x + Math.sin(f.yaw) * 0.05;
      y = Math.max(0.11, U1.y);
      z = U1.z + Math.cos(f.yaw) * 0.05;
    }
    const key = G ? 'g' : H ? 'h' : held ? 'k' + held.k : b.m + b.own;
    if (key !== this.bkey) {
      // без скачка: разница уходит за четверть секунды
      const dx = B.x - x,
        dy = B.y - y,
        dz = B.z - z;
      if (this.bkey !== undefined && Math.hypot(dx, dz) < 5.5 && !G)
        this.boff = { x: dx, y: dy, z: dz, t: 0 };
      else if (!G) this.tp.length = 0;
      this.bkey = key;
    }
    if (this.boff) {
      const o = this.boff;
      o.t += dt;
      const k = 1 - ss(0, 0.22, o.t);
      if (k <= 0) this.boff = null;
      x += o.x * k;
      y += o.y * k;
      z += o.z * k;
    }
    if (dt > 0) {
      const vx = (x - B.x) / dt,
        vz = (z - B.z) / dt,
        v = Math.hypot(vx, vz);
      if (v < 60) {
        B.vx = lerp(B.vx, vx, Math.min(1, dt * 14));
        B.vz = lerp(B.vz, vz, Math.min(1, dt * 14));
        if (v > 0.05) {
          U1.set(vz / v, 0, -vx / v);
          UQ.setFromAxisAngle(U1, clamp((v * dt) / 0.11, -0.9, 0.9));
          this.bm.quaternion.premultiply(UQ);
        }
      }
    }
    B.x = x;
    B.y = Math.max(0.11, y);
    B.z = z;
    B.m = b.m;
    B.own = held ? held.k : b.own;
    B.held = held;
    this.tp.push([x, B.y, z, t]);
    while (this.tp.length > 24) this.tp.shift();
  }
  // ---------- камеры ----------
  shot(name, dt, o = {}) {
    const c = this.cm,
      B = this.ball,
      k = x => 1 - Math.exp(-dt * x);
    if (name === 'tv' || name === 'top') {
      const top = name === 'top',
        W = Math.tan(((c.f || 23) * Math.PI) / 360) * this.c.aspect * 74,
        lim = Math.max(0, 57 - W * 0.8),
        gx = clamp(B.x + clamp(B.vx * 0.42, -7, 7), -lim, lim),
        near = ss(22, 40, Math.abs(B.x)),
        f = top ? 30 : lerp(20.5, 17.5, near) + 4.5 * ss(18, 32, B.z);
      if (o.cut || this.cn !== name) {
        c.x = gx;
        c.z = B.z;
        c.f = f;
        c.vx = 0;
      }
      this.cn = name;
      // пружина без рывков
      const w = 2.5,
        a = (gx - c.x) * w * w - c.vx * 2 * w;
      const d = Math.min(dt, 0.1);
      c.vx += a * d;
      c.x += c.vx * d;
      c.z += (clamp(B.z, -30, 30) - c.z) * k(1.5);
      c.f += (f - c.f) * k(0.9);
      if (top) {
        this.c.position.set(c.x * 0.8, 50, 62);
        U1.set(c.x * 0.95, 0, c.z * 0.18 + 1.5);
      } else {
        this.c.position.set(c.x * 0.8, 18.5, 72);
        U1.set(c.x, 0.6, c.z * 0.42 - 2.5 + Math.max(0, c.z - 14) * 0.5);
      }
      this.fov(c.f);
      this.c.lookAt(U1);
    } else {
      this.cn = name;
      if (o.cut) this.c0 = null;
      const t = this.c0 || (this.c0 = { p: o.p.clone(), t: o.t.clone(), f: o.f });
      t.p.lerp(o.p, k(o.k || 5));
      t.t.lerp(o.t, k(o.kt || 7));
      t.f += (o.f - t.f) * k(3);
      this.c.position.copy(t.p);
      this.fov(t.f);
      this.c.lookAt(t.t);
    }
    if (this.sh_ > 0) {
      this.sh_ = Math.max(0, this.sh_ - dt * 1.6);
      this.c.rotation.x += Math.sin(this.time * 47) * this.sh_ * 0.0016;
      this.c.rotation.y += Math.sin(this.time * 39) * this.sh_ * 0.0016;
    }
  }
  fov(f) {
    if (Math.abs(this.c.fov - f) > 0.001) {
      this.c.fov = f;
      this.c.updateProjectionMatrix();
    }
  }
  // ---------- кадр ----------
  render(dt, close) {
    this.time += dt;
    this.tick++;
    const c = this.c,
      t = this.now;
    c.updateMatrixWorld(true);
    UM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const M = UM.elements,
      foc = 1 / Math.tan((c.fov * Math.PI) / 360);
    // когда крупно стоят сразу многие, хватает двух теней от прожекторов вместо четырёх
    this.shA = this.near > 9 ? Math.min(2, this.shN) : this.shN;
    let n = 0,
      near = 0;
    const P = c.position;
    for (const f of this.figs) {
      if (!f.on) {
        f.show(false);
        continue;
      }
      const x = f.x,
        z = f.z,
        w = M[3] * x + M[7] + M[11] * z + M[15],
        cx = (M[0] * x + M[4] + M[8] * z + M[12]) / w,
        cy = (M[1] * x + M[5] + M[9] * z + M[13]) / w,
        d = Math.hypot(P.x - x, P.y - 1, P.z - z),
        r = (2.6 * foc) / d,
        vis = w > 0 && Math.abs(cx) < 1 + r && Math.abs(cy) < 1 + r * 1.4;
      f.show(vis);
      // за кадром считаем только тех, у кого действие: им нужен мяч в руках
      if (!vis && !(f.act || f.gk)) continue;
      // высота игрока на экране, пикселей
      const px = ((1.8 * foc) / d / 2) * (this.hh || 700);
      f.lod(px > 150 ? 0 : 1);
      if (vis && px > 150) near++;
      f.sh.geometry.instanceCount = this.shA;
      if (
        f.nosh && f.lp && px < 90
          ? (this.tick + f.k) % 4 === 0 || !f.posed
          : px > 30 || (this.tick + f.k) % 2 || f.act || !f.posed
      )
        f.pose(t);
      f.posed = 1;
      const s = f.wp[1] > 1.15 ? 0.7 : 1,
        lx = (f.wp[17 * 3] + f.wp[21 * 3] + f.wp[0] * 2) / 4,
        lz = (f.wp[17 * 3 + 2] + f.wp[21 * 3 + 2] + f.wp[2] * 2) / 4;
      if (vis && n < 70 && !f.nosh) this.spot(n++, lx, lz, 1.15 * s);
    }
    this.near = near;
    const B = this.ball;
    if (B.held) {
      // руки уже посчитаны для этого кадра
      this.tp.length = 0;
    }
    this.bm.position.set(B.x, B.y, B.z);
    const far = Math.hypot(P.x - B.x, P.z - B.z),
      bs = far > 45 ? 1.36 : 1;
    this.bm.scale.setScalar(bs);
    if (bs > 1 && B.y < 0.2) this.bm.position.y = 0.11 * bs;
    this.spot(n++, B.x, B.z, 0.42 + clamp(B.y - 0.11, 0, 4) * 0.12);
    this.blob.count = n;
    this.blob.instanceMatrix.needsUpdate = true;
    // хвост за быстрым мячом
    {
      const p = this.trail.geometry.attributes.position.array,
        a = this.trail.geometry.attributes.a.array,
        L = this.tp,
        v = Math.hypot(B.vx, B.vz),
        on = (B.m === 'shot' || (B.m === 'pass' && B.y > 0.6)) && v > 9 ? 1 : 0;
      this.tv = (this.tv || 0) + (on - (this.tv || 0)) * Math.min(1, dt * 8);
      this.trail.visible = this.tv > 0.03 && L.length > 3;
      if (this.trail.visible) {
        c.getWorldDirection(U3);
        for (let i = 0; i < this.trN; i++) {
          const q = L[Math.max(0, L.length - 1 - i)],
            e = L[Math.max(0, L.length - 2 - i)],
            w = 0.075 * bs * (1 - i / this.trN);
          U1.set(q[0] - e[0], q[1] - e[1], q[2] - e[2]);
          U2.crossVectors(U1, U3).normalize().multiplyScalar(w);
          p[i * 6] = q[0] + U2.x;
          p[i * 6 + 1] = q[1] + U2.y;
          p[i * 6 + 2] = q[2] + U2.z;
          p[i * 6 + 3] = q[0] - U2.x;
          p[i * 6 + 4] = q[1] - U2.y;
          p[i * 6 + 5] = q[2] - U2.z;
          a[i * 2] = a[i * 2 + 1] = 0.3 * this.tv * (1 - i / this.trN) * (i >= L.length - 2 ? 0 : 1);
        }
        this.trail.geometry.attributes.position.needsUpdate = true;
        this.trail.geometry.attributes.a.needsUpdate = true;
      }
    }
    if (this.hit) {
      const h = this.hit;
      h.t += this.dt;
      h.u.uA.value = h.a * Math.exp(-2.1 * h.t) * Math.min(1, h.t / 0.07) * (0.62 + 0.38 * Math.cos(h.t * 9));
      if (h.t > 3) {
        h.u.uA.value = 0;
        this.hit = null;
      }
    }
    for (const u of this.net) u.uT.value = this.time;
    for (let i = 0; i < 2; i++) this.cheer[i] = Math.max(0, this.cheer[i] - dt / 9);
    this.arena.step(
      this.time,
      dt,
      Math.min(1, Math.max(this.cheer[0] * 2, this.buzz || 0)),
      this.crew.sc.length ? 0 : t
    );
    this.lU.uT.value = this.time;
    if (this.rU) {
      this.rU.uT.value = this.time;
      c.getWorldDirection(this.rU.uF.value);
      this.rU.uC.value.copy(P).addScaledVector(this.rU.uF.value, close ? 9 : 34);
      this.rU.uP.value = close ? 0.0045 : 0.012;
    }
    // ближняя трибуна видна с изнанки, её не рисует видеокарта, а козырёк над камерой убираем сами
    this.crew.hold();
    this.roof.visible = !(P.z > 52 && P.y > this.arena.top);
    this.r.render(this.s, c);
  }
  // предмет в кисти: ось y предмета идёт вдоль руки. i кость кисти, d сколько от запястья
  grip(f, i, m, d) {
    rot(R3, f.wq, i * 4, 1, 0, 0);
    m.position.set(f.wp[i * 3] + R3[0] * d, f.wp[i * 3 + 1] + R3[1] * d, f.wp[i * 3 + 2] + R3[2] * d);
    U1.set(R3[0], R3[1], R3[2]);
    m.quaternion.setFromUnitVectors(UY, U1);
  }
  spot(i, x, z, s) {
    const e = this.blob.instanceMatrix.array,
      o = i * 16;
    e.fill(0, o, o + 16);
    e[o] = s;
    e[o + 6] = -s;
    e[o + 9] = s;
    e[o + 12] = x;
    e[o + 13] = 0.008;
    e[o + 14] = z;
    e[o + 15] = 1;
  }
  ring(x, z, c, a) {
    this.gU.uRing.value.set(x, z, 0.62, a);
    if (c) this.gU.uRc.value.set(c);
  }
  size(w, h) {
    this.hh = h;
    super.size(w, h);
  }
  // точка поля на экране, доли 0..1
  screen(x, y, z, o) {
    U1.set(x, y, z).project(this.c);
    o.x = (U1.x + 1) / 2;
    o.y = (1 - U1.y) / 2;
    o.ok = U1.z < 1;
    return o;
  }
  warm() {
    for (const f of this.figs) {
      f.on = true;
      f.v = 0;
      f.pose(0);
      f.show(true);
    }
    this.s.traverse(o => {
      for (const a of [].concat(o.material || [])) {
        for (const k in a) if (a[k] && a[k].isTexture) this.r.initTexture(a[k]);
        for (const k in a.uniforms || {})
          if (a.uniforms[k].value && a.uniforms[k].value.isTexture) this.r.initTexture(a.uniforms[k].value);
      }
    });
    this.r.compile(this.s, this.c);
    for (const f of this.figs) f.on = false;
  }
  free() {
    if (this.dead) return;
    this.dead = 1;
    for (const f of this.figs) f.free();
    this.figs = [];
    this.U = {};
    this.s.traverse(o => {
      for (const a of [].concat(o.material || []))
        for (const k in a.uniforms || {})
          if (a.uniforms[k].value && a.uniforms[k].value.isTexture) a.uniforms[k].value.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    for (const k in this.heads)
      Promise.resolve(this.heads[k])
        .then(h => {
          h.h && h.h.close && h.h.close();
          h.o && h.o.close && h.o.close();
        })
        .catch(() => {});
    this.heads = {};
    super.free();
  }
}
