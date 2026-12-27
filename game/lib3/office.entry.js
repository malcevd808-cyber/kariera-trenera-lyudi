// The office of the president: a picture of the room around the camera, the president at the desk or at the window,
// the coach in front of the desk. The camera only turns and zooms, so the people stay where the picture wants them.
import * as T from 'three';
import { Press } from './press.entry.js';
const HO = 1.35,
  V3 = T.Vector3;
// where things are, metres; the desk is in front (-z), the window on the right (+x), the wall with photos behind
const ROOM = {
  desk: [0, -3.15, 0],
  // the coach: his back in the wide shot, his face against the wall with the photos
  back: [0.74, -1.42, Math.PI + 0.3],
  coach: [0.98, 0.92, Math.PI + 0.26],
  win: [1.62, -0.42, 0],
};
const VS =
  'attribute vec3 p0;varying vec3 vP;void main(){vP=p0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
// uTint: the blue curtains take the colour of the club; the flames move a little
const FS = `precision highp float;uniform sampler2D pano,front;uniform vec3 uTint;uniform float uBlur,uLod,uDim,uT,uFire;varying vec3 vP;
vec2 eq(vec3 d){return vec2(.5+atan(d.x,-d.z)/6.2831853,.5-asin(clamp(d.y,-1.,1.))/3.14159265);}
vec3 tap(vec3 d){vec2 q=eq(d);
 vec2 z=(q-vec2(.5005,.5475))/vec2(.0165,.026);float w=smoothstep(1.,.35,length(z));
 if(w>0.)q+=w*vec2(sin(uT*7.+q.y*900.)*.00035,sin(uT*9.+q.x*700.)*.0005-abs(sin(uT*5.3+q.x*400.))*.0009)*smoothstep(1.,-.6,z.y);
 vec2 a=(q-vec2(.3671875,.25))/vec2(.421875,.5);vec3 c;vec2 e=min(a,1.-a);float k=smoothstep(0.,.02,min(e.x,e.y));
 if(k<1.)c=textureLod(pano,vec2(fract(q.x),q.y),max(0.,uLod-1.)).rgb;if(k>0.){vec3 f=textureLod(front,a,uLod).rgb;c=k<1.?mix(c,f,k):f;}
 if(w>0.)c*=1.+w*(uFire-1.)*smoothstep(.15,.5,c.r);
 float l=dot(c,vec3(.2126,.7152,.0722)),yw=atan(d.x,-d.z),m=smoothstep(.004,.04,c.b-max(c.r*.98,c.g*1.02))*smoothstep(-.42,-.3,d.y)*(step(abs(yw),.24)+step(1.17,yw)*step(yw,1.98))*(1.-smoothstep(.33,.44,l));
 c=mix(c,uTint*(l*2.7+.004),m*.96);return c;}
void main(){vec3 d=normalize(vP);vec3 c=tap(d);if(uBlur>0.){vec3 r=normalize(cross(d,vec3(0.,1.,0.)))*uBlur,u=normalize(cross(r,d))*uBlur;c+=tap(normalize(d+r*.92+u*.38))+tap(normalize(d-r*.92-u*.38))+tap(normalize(d+u*.92-r*.38))+tap(normalize(d-u*.92+r*.38))+tap(normalize(d+r*.3+u*.42))+tap(normalize(d-r*.42+u*.3))+tap(normalize(d-r*.3-u*.42))+tap(normalize(d+r*.42-u*.3));c/=9.;}
 c=mix(c,c*c*(3.-2.*c),.2)*uDim;gl_FragColor=vec4(c,1.);}`;
class Office extends Press {
  constructor(cv, base, mdir) {
    super(cv, base);
    this.mdir = mdir;
    this.H = HO;
    this.c.position.set(0, HO, 0);
    this.r.toneMappingExposure = 1.02;
  }
  // o: clips, tint, crest
  async init(o) {
    this.o = o;
    const F = k => this.base + k,
      [pano, front, env, cb] = await Promise.all([
        this.tex(F('pano.webp'), 0, { an: 1 }),
        this.tex(F('front.webp'), 0, { an: 1 }),
        this.tex(F('env.webp'), 0, { an: 1, mip: false }),
        fetch(o.clips).then(r => r.arrayBuffer()),
      ]);
    if (!pano || !front) throw new Error('office');
    pano.wrapS = T.RepeatWrapping;
    this.setClips(cb);
    this.U = {
      pano: { value: pano },
      front: { value: front },
      uTint: { value: new V3(...o.tint) },
      uBlur: { value: 0 },
      uLod: { value: 0 },
      uDim: { value: 1 },
      uT: { value: 0 },
      uFire: { value: 1 },
    };
    const g = new T.SphereGeometry(30, 96, 64);
    g.setAttribute('p0', new T.BufferAttribute(g.attributes.position.array.slice(), 3));
    const sp = new T.Mesh(
      g,
      new T.ShaderMaterial({
        vertexShader: VS,
        fragmentShader: FS,
        uniforms: this.U,
        side: T.BackSide,
        depthWrite: false,
        depthTest: false,
      })
    );
    sp.position.set(0, HO, 0);
    sp.renderOrder = -10;
    sp.frustumCulled = false;
    this.s.add(sp);
    // the desk hides the legs: only its depth
    const dk = new T.Mesh(new T.BoxGeometry(2, 0.765, 0.6), new T.MeshBasicMaterial({ colorWrite: false }));
    dk.position.set(0, 0.3825, -2.4);
    dk.renderOrder = -5;
    this.s.add(dk);
    this.chair();
    if (o.crest) this.crest(o.crest);
    this.envLight(env);
    this.s.environmentIntensity = 0.62;
    const L = (c, i, p, q) => {
      const l = new T.DirectionalLight(c, i);
      l.position.set(...p);
      l.target.position.set(...q);
      this.s.add(l, l.target);
      return l;
    };
    this.lit = {
      // the big lamp above, the window, the fire behind the president
      key: L('#FFE2BC', 1.55, [-1.5, 3.4, 0.6], [0, 1, -3]),
      win: L('#DCE9FF', 1.15, [4.5, 2.2, -1.2], [0, 1.1, -2]),
      fire: L('#FF8A3C', 1.5, [0.5, 0.7, -5.4], [0, 1.2, -2.6]),
      cf: L('#FFE7C8', 0, [-1.6, 2.6, -2.6], [1, 1.3, 1]),
      cr: L('#CFE0FF', 0, [3.4, 2.4, 0.6], [1, 1.3, 1]),
    };
    this.key = this.lit.key;
    this.kb = 1.55;
    this.sprites();
  }
  // a high leather chair behind the president
  chair() {
    const w = 0.3,
      h = 0.72,
      r = 0.12,
      s = new T.Shape();
    s.moveTo(-w + 0.05, 0);
    s.lineTo(w - 0.05, 0);
    s.lineTo(w, h - r);
    s.quadraticCurveTo(w, h, w - r, h + 0.02);
    s.quadraticCurveTo(0, h + 0.07, -w + r, h + 0.02);
    s.quadraticCurveTo(-w, h, -w, h - r);
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
        depth: 0.05,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.04,
        bevelSegments: 6,
        curveSegments: 18,
      }),
      m = new T.MeshStandardMaterial({ color: '#3A1B10', roughness: 0.42, envMapIntensity: 0.9 }),
      c = new T.Group();
    c.add(new T.Mesh(g, m));
    const b = new T.SphereGeometry(0.011, 12, 8),
      bm = new T.MeshStandardMaterial({ color: '#1F0D07', roughness: 0.35 });
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < (j % 2 ? 3 : 4); i++) {
        const x = new T.Mesh(b, bm);
        x.position.set((i - (j % 2 ? 1 : 1.5)) * 0.15, 0.18 + j * 0.145, 0.093);
        x.scale.z = 0.5;
        c.add(x);
      }
    c.position.set(ROOM.desk[0], 0.56, ROOM.desk[1] - 0.36);
    c.rotation.x = -0.1;
    this.ch = c;
    this.s.add(c);
  }
  // the crest of the club above the fire
  crest(i) {
    const c = document.createElement('canvas'),
      n = 512,
      x = c.getContext('2d'),
      w = i.width || 1,
      h = i.height || 1,
      k = Math.min((n * 0.94) / w, (n * 0.94) / h);
    c.width = c.height = n;
    x.shadowColor = 'rgba(0,0,0,.6)';
    x.shadowBlur = 18;
    x.shadowOffsetY = 8;
    x.drawImage(i, (n - w * k) / 2, (n - h * k) / 2, w * k, h * k);
    const m = new T.Mesh(
      new T.PlaneGeometry(0.74, 0.74),
      new T.MeshBasicMaterial({ map: this.cvt(c), transparent: true, color: '#A8947C', depthWrite: false })
    );
    m.position.set(0.02, 2.24, -4.4);
    m.renderOrder = -8;
    this.s.add(m);
    this.cre = m;
  }
  // which way the light falls: 0 the desk, 1 the coach, 2 the window
  lamp(k) {
    const L = this.lit,
      a = [
        [1.55, 1.15, 1.5, 0, 0],
        [0.5, 0.2, 0, 1.7, 1.5],
        [1.5, 1.5, 0, 1.3, 2.3],
      ][k];
    this.kb = a[0];
    ['key', 'win', 'fire', 'cf', 'cr'].forEach((n, i) => (L[n].intensity = a[i]));
    this.fk = a[2];
    if (this.cre) this.cre.visible = k === 0;
    this.ch.visible = k === 0;
  }
  render(dt) {
    const t = (this.U.uT.value += dt),
      f = 1 + 0.16 * Math.sin(t * 6.1) * Math.sin(t * 2.3 + 1) + 0.1 * Math.sin(t * 13.7 + 2);
    this.U.uFire.value = f;
    if (this.fk) this.lit.fire.intensity = this.fk * f;
    super.render(dt);
  }
}
export { Office, ROOM };
