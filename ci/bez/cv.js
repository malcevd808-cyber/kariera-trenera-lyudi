// Canvas 2D поверх cairo и картинки: только для снимков при работе
import { dlopen, FFIType as F, ptr, toArrayBuffer } from 'bun:ffi';
import { GL2, C, setPix } from './gl.js';
const p = F.ptr, i = F.i32, d = F.f64, v = F.void;
const D = s => Array.from(s, c => ({ p, i, d, s: F.cstring }[c]));
const q = {}; const def = (n, a, r = v) => (q['cairo_' + n] = { args: D(a), returns: r });
def('image_surface_create', 'iii', p); def('image_surface_get_data', 'p', p); def('image_surface_get_stride', 'p', i); def('surface_flush', 'p'); def('surface_mark_dirty', 'p'); def('surface_destroy', 'p'); def('create', 'p', p); def('destroy', 'p');
for (const n of ['save', 'restore', 'new_path', 'close_path', 'fill', 'fill_preserve', 'stroke', 'stroke_preserve', 'clip_preserve', 'clip', 'paint', 'reset_clip', 'identity_matrix', 'new_sub_path']) def(n, 'p');
def('move_to', 'pdd'); def('line_to', 'pdd'); def('curve_to', 'pdddddd'); def('rectangle', 'pdddd'); def('arc', 'pddddd'); def('arc_negative', 'pddddd'); def('scale', 'pdd'); def('translate', 'pdd'); def('rotate', 'pd'); def('transform', 'pp'); def('set_matrix', 'pp'); def('get_matrix', 'pp');
def('set_source_rgba', 'pdddd'); def('set_source', 'pp'); def('set_source_surface', 'ppdd'); def('get_source', 'p', p); def('set_operator', 'pi'); def('set_line_width', 'pd'); def('set_line_cap', 'pi'); def('set_line_join', 'pi'); def('set_miter_limit', 'pd'); def('set_dash', 'ppid'); def('paint_with_alpha', 'pd'); def('set_fill_rule', 'pi'); def('get_current_point', 'ppp'); def('has_current_point', 'p', i);
def('pattern_create_linear', 'dddd', p); def('pattern_create_radial', 'dddddd', p); def('pattern_create_for_surface', 'p', p); def('pattern_add_color_stop_rgba', 'pddddd'); def('pattern_destroy', 'p'); def('pattern_set_filter', 'pi'); def('pattern_set_extend', 'pi'); def('select_font_face', 'psii'); def('set_font_size', 'pd'); def('show_text', 'ps'); def('text_path', 'ps'); def('text_extents', 'psp'); def('font_extents', 'pp'); def('push_group', 'p'); def('pop_group_to_source', 'p'); def('mask_surface', 'ppdd');
const c = Object.fromEntries(Object.entries(dlopen('libcairo.so.2', q).symbols).map(([k, f]) => [k.slice(6), f]));
const W = dlopen('libwebp.so.7', { WebPDecodeRGBA: { args: [p, F.u64, p, p], returns: p }, WebPFree: { args: [p], returns: v } }).symbols;
const Z = s => Buffer.from(String(s) + '\0');
const NC = { white: '#fff', black: '#000', red: '#f00', transparent: 'rgba(0,0,0,0)', none: 'rgba(0,0,0,0)' };
export const color = s => {
  s = String(s).trim().toLowerCase(); s = NC[s] || s; let m;
  if (s[0] === '#') { let h = s.slice(1); if (h.length < 5) h = [...h].map(x => x + x).join(''); const n = [0, 2, 4, 6].map(k => (k < h.length ? parseInt(h.slice(k, k + 2), 16) / 255 : 1)); return n; }
  if ((m = s.match(/^rgba?\(([^)]+)\)/))) { const a = m[1].split(/[\s,/]+/).filter(Boolean).map(x => (/%$/.test(x) ? (parseFloat(x) / 100) : +x)); return [a[0] / 255, a[1] / 255, a[2] / 255, a[3] ?? 1]; }
  if ((m = s.match(/^hsla?\(([^)]+)\)/))) { const a = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat), S = a[1] / 100, L = a[2] / 100, k = n => (n + a[0] / 30) % 12, A = S * Math.min(L, 1 - L), f = n => L - A * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)); return [f(0), f(8), f(4), a[3] ?? 1]; }
  return [0, 0, 0, 1];
};
const OP = { 'source-over': 2, 'source-in': 3, 'source-out': 4, 'source-atop': 5, 'destination-over': 7, 'destination-in': 8, 'destination-out': 9, 'destination-atop': 10, xor: 11, lighter: 12, copy: 1, multiply: 14, screen: 15, overlay: 16, darken: 17, lighten: 18, 'color-dodge': 19, 'color-burn': 20, 'hard-light': 21, 'soft-light': 22, difference: 23, exclusion: 24, hue: 25, saturation: 26, color: 27, luminosity: 28 };
class Grad { constructor(k, a) { this.pt = c['pattern_create_' + k](...a); } addColorStop(o, s) { c.pattern_add_color_stop_rgba(this.pt, o, ...color(s)); } }
class Path { constructor(s) { this.o = []; if (s) this.svg(typeof s === 'string' ? s : ''); }
  svg(t) { const L = t.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g) || []; let k = 0, x = 0, y = 0, sx = 0, sy = 0, cx = 0, cy = 0, op = ''; const n = () => +L[k++];
    while (k < L.length) { if (/[a-zA-Z]/.test(L[k])) op = L[k++]; const r = op === op.toLowerCase(), X = r ? x : 0, Y = r ? y : 0;
      switch (op.toUpperCase()) { case 'M': x = X + n(); y = Y + n(); sx = x; sy = y; this.moveTo(x, y); op = r ? 'l' : 'L'; break; case 'L': x = X + n(); y = Y + n(); this.lineTo(x, y); break; case 'H': x = X + n(); this.lineTo(x, y); break; case 'V': y = Y + n(); this.lineTo(x, y); break;
        case 'C': { const a = [X + n(), Y + n(), X + n(), Y + n(), X + n(), Y + n()]; cx = a[2]; cy = a[3]; x = a[4]; y = a[5]; this.bezierCurveTo(...a); break; } case 'S': { const a = [2 * x - cx, 2 * y - cy, X + n(), Y + n(), X + n(), Y + n()]; cx = a[2]; cy = a[3]; x = a[4]; y = a[5]; this.bezierCurveTo(...a); break; }
        case 'Q': { const a = [X + n(), Y + n(), X + n(), Y + n()]; x = a[2]; y = a[3]; this.quadraticCurveTo(...a); break; } case 'Z': this.closePath(); x = sx; y = sy; break; default: k++; } if (!/[cCsS]/.test(op)) { cx = x; cy = y; } } }
  addPath(q) { this.o.push(...q.o); } }
for (const n of ['moveTo', 'lineTo', 'bezierCurveTo', 'quadraticCurveTo', 'closePath', 'rect', 'arc', 'ellipse', 'roundRect', 'arcTo']) Path.prototype[n] = function (...a) { this.o.push([n, a]); };
export { Path };
export class ImageData { constructor(a, w, h) { if (typeof a === 'number') { this.width = a; this.height = w; this.data = new Uint8ClampedArray(a * w * 4); } else { this.data = a; this.width = w; this.height = h ?? a.length / 4 / w; } this.colorSpace = 'srgb'; } }
export class Bitmap { constructor(w, h, d) { this.width = w; this.height = h; this.naturalWidth = w; this.naturalHeight = h; this.d = d; } close() {}
  surf() { if (!this.sf) { this.sf = c.image_surface_create(0, this.width, this.height); C.rgba2bgra(this.d, c.image_surface_get_data(this.sf), this.width, this.height, c.image_surface_get_stride(this.sf)); c.surface_mark_dirty(this.sf); } return this.sf; } }
export const decode = u8 => {
  const s = String.fromCharCode(...u8.subarray(0, 12)); if (!s.startsWith('RIFF')) throw new Error('картинка не webp: ' + s);
  const w = new Int32Array(1), h = new Int32Array(1), r = W.WebPDecodeRGBA(u8, u8.length, w, h); if (!r) throw new Error('webp');
  const o = new Uint8Array(toArrayBuffer(r, 0, w[0] * h[0] * 4).slice(0)); W.WebPFree(r); return new Bitmap(w[0], h[0], o);
};
const srcSurf = s => (s instanceof Canvas ? s.surf() : s.bm ? s.bm.surf() : s.surf());
const M6 = new Float64Array(6), EX = new Float64Array(6);
export class Canvas {
  constructor(w = 300, h = 150) { this._w = w; this._h = h; this.style = {}; this.dataset = {}; this.className = ''; this.nodeName = this.tagName = 'CANVAS'; }
  get width() { return this._w; } set width(x) { this._w = Math.max(0, x | 0); this.drop(); } get height() { return this._h; } set height(x) { this._h = Math.max(0, x | 0); this.drop(); }
  drop() { if (this.sf) { c.destroy(this.cr); c.surface_destroy(this.sf); this.sf = 0; } if (this.x2) this.x2.reset(); }
  mk() { if (!this.sf) { this.sf = c.image_surface_create(0, Math.max(1, this._w), Math.max(1, this._h)); this.cr = c.create(this.sf); c.set_miter_limit(this.cr, 10); } return this.cr; }
  getContext(k, at) { if (k === '2d') { if (this.g) return null; return (this.x2 = this.x2 || new Ctx2(this)); } if (/webgl2/.test(k)) return (this.g = this.g || new GL2(this, at)); return null; }
  surf() { if (this.g) { const r = this.g.read(); const b = new Bitmap(r.w, r.h, r.d); b.sf = c.image_surface_create(0, r.w, r.h); const st = c.image_surface_get_stride(b.sf), P = new Uint8Array(st * r.h); for (let a = 0; a < r.w * r.h * 4; a += 4) { P[a] = r.d[a + 2]; P[a + 1] = r.d[a + 1]; P[a + 2] = r.d[a]; P[a + 3] = r.d[a + 3]; } C.cp(P, c.image_surface_get_data(b.sf), P.length); c.surface_mark_dirty(b.sf); return b.sf; } this.mk(); c.surface_flush(this.sf); return this.sf; }
  rgba(pre = 0) { const s = this.surf(), w = this.g ? this.g.w : Math.max(1, this._w), h = this.g ? this.g.h : Math.max(1, this._h), o = new Uint8Array(w * h * 4); C.bgra2rgba(c.image_surface_get_data(s), o, w, h, c.image_surface_get_stride(s), 0, pre); if (this.g) c.surface_destroy(s); return { w, h, d: o }; }
  toDataURL(t='') { return new String('data:image/webp;base64,cv'); } toBlob(f) { f(this); } setAttribute() {} getAttribute() { return null; } remove() {} addEventListener() {} removeEventListener() {} getBoundingClientRect() { return { left: 0, top: 0, width: this._w, height: this._h }; } get clientWidth() { return this._w; } get clientHeight() { return this._h; } get offsetWidth() { return this._w; } get offsetHeight() { return this._h; } get isConnected() { return true; } getRootNode() { return globalThis.document; }
  captureStream() { return null; } get ownerDocument() { return globalThis.document; }
}
Canvas.prototype.classList = { add() {}, remove() {}, toggle() {}, contains: () => false };
class Ctx2 {
  constructor(cv) { this.canvas = cv; this.reset(); }
  reset() { this.s = { fillStyle: '#000', strokeStyle: '#000', globalAlpha: 1, globalCompositeOperation: 'source-over', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', miterLimit: 10, font: '10px sans-serif', textAlign: 'start', textBaseline: 'alphabetic', imageSmoothingEnabled: true, imageSmoothingQuality: 'low', shadowBlur: 0, shadowColor: 'rgba(0,0,0,0)', shadowOffsetX: 0, shadowOffsetY: 0, filter: 'none', letterSpacing: '0px', direction: 'ltr', fontKerning: 'auto' }; this.k = []; }
  get c() { return this.canvas.mk(); }
  save() { c.save(this.c); this.k.push({ ...this.s }); } restore() { if (this.k.length) { c.restore(this.c); this.s = this.k.pop(); } }
  src(st, a = this.s.globalAlpha) { const cr = this.c; if (st instanceof Grad) c.set_source(cr, st.pt); else if (st && st.pt) c.set_source(cr, st.pt); else { const k = color(st); c.set_source_rgba(cr, k[0], k[1], k[2], k[3] * a); } c.set_operator(cr, OP[this.s.globalCompositeOperation] ?? 2); return cr; }
  path(P) { if (!P) return; this.beginPath(); for (const [n, a] of P.o) this[n](...a); }
  dr(k, st, P, r) { if (P instanceof Path) this.path(P); else r = P; const cr = this.src(st), g = typeof st === 'object' && this.s.globalAlpha < 1; if (g) { c.save(cr); if (k === 'fill') c.clip_preserve(cr); }
    if (k === 'fill') { c.set_fill_rule(cr, r === 'evenodd' ? 1 : 0); if (g) { c.paint_with_alpha(cr, this.s.globalAlpha); c.restore(cr); } else c.fill_preserve(cr); } else { this.ln(); c.stroke_preserve(cr); if (g) c.restore(cr); } }
  ln() { const s = this.s, cr = this.c; c.set_line_width(cr, s.lineWidth); c.set_line_cap(cr, { butt: 0, round: 1, square: 2 }[s.lineCap] || 0); c.set_line_join(cr, { miter: 0, round: 1, bevel: 2 }[s.lineJoin] || 0); }
  fill(P, r) { this.dr('fill', this.s.fillStyle, P, r); } stroke(P) { this.dr('stroke', this.s.strokeStyle, P); }
  clip(P, r) { if (P instanceof Path) this.path(P); else r = P; c.set_fill_rule(this.c, r === 'evenodd' ? 1 : 0); c.clip_preserve(this.c); }
  beginPath() { c.new_path(this.c); } closePath() { c.close_path(this.c); } moveTo(x, y) { c.move_to(this.c, x, y); } lineTo(x, y) { c.line_to(this.c, x, y); } bezierCurveTo(...a) { c.curve_to(this.c, ...a); }
  cpt() { const x = new Float64Array(1), y = new Float64Array(1); c.get_current_point(this.c, x, y); return [x[0], y[0]]; }
  quadraticCurveTo(a, b, x, y) { const [X, Y] = this.cpt(); c.curve_to(this.c, X + (2 / 3) * (a - X), Y + (2 / 3) * (b - Y), x + (2 / 3) * (a - x), y + (2 / 3) * (b - y), x, y); }
  rect(x, y, w, h) { c.rectangle(this.c, x, y, w, h); } arc(x, y, r, a, b, n) { c[n ? 'arc_negative' : 'arc'](this.c, x, y, Math.max(0, r), a, b); }
  arcTo(a, b, x, y) { this.lineTo(a, b); this.lineTo(x, y); }
  ellipse(x, y, rx, ry, ro, a, b, n) { const cr = this.c, m = new Float64Array(6); c.get_matrix(cr, m); c.translate(cr, x, y); c.rotate(cr, ro); c.scale(cr, rx || 1e-6, ry || 1e-6); c[n ? 'arc_negative' : 'arc'](cr, 0, 0, 1, a, b); c.set_matrix(cr, m); }
  roundRect(x, y, w, h, r) { r = Math.min(Array.isArray(r) ? r[0] : r || 0, w / 2, h / 2); const cr = this.c; c.new_sub_path(cr); c.arc(cr, x + w - r, y + r, r, -Math.PI / 2, 0); c.arc(cr, x + w - r, y + h - r, r, 0, Math.PI / 2); c.arc(cr, x + r, y + h - r, r, Math.PI / 2, Math.PI); c.arc(cr, x + r, y + r, r, Math.PI, Math.PI * 1.5); c.close_path(cr); }
  own(f) { const P = this.canvas; c.save(this.c); f(this.c); c.restore(this.c); }
  fillRect(x, y, w, h) { const o = this.kp(); c.new_path(this.c); c.rectangle(this.c, x, y, w, h); this.dr('fill', this.s.fillStyle); c.new_path(this.c); } strokeRect(x, y, w, h) { c.new_path(this.c); c.rectangle(this.c, x, y, w, h); this.dr('stroke', this.s.strokeStyle); c.new_path(this.c); } kp() {}
  clearRect(x, y, w, h) { const cr = this.c; c.save(cr); c.new_path(cr); c.rectangle(cr, x, y, w, h); c.set_operator(cr, 0); c.fill(cr); c.restore(cr); }
  scale(x, y) { c.scale(this.c, x || 1e-9, y || 1e-9); } translate(x, y) { c.translate(this.c, x, y); } rotate(a) { c.rotate(this.c, a); } transform(...a) { c.transform(this.c, new Float64Array(a)); } setTransform(...a) { if (typeof a[0] === 'object') a = [a[0].a, a[0].b, a[0].c, a[0].d, a[0].e, a[0].f]; c.set_matrix(this.c, new Float64Array(a)); } resetTransform() { c.identity_matrix(this.c); } getTransform() { c.get_matrix(this.c, M6); const [a, b, C, d, e, f] = M6; return { a, b, c: C, d, e, f }; }
  createLinearGradient(...a) { return new Grad('linear', a); } createRadialGradient(...a) { return new Grad('radial', a); } createConicGradient() { return new Grad('linear', [0, 0, 1, 1]); }
  createPattern(s) { const o = { pt: c.pattern_create_for_surface(srcSurf(s)), s }; c.pattern_set_extend(o.pt, 1); return o; }
  setLineDash(a) { c.set_dash(this.c, a.length ? new Float64Array(a) : null, a.length, 0); } getLineDash() { return []; }
  drawImage(s, ...a) { const w = s.g ? s.g.w : s.naturalWidth || s.width, h = s.g ? s.g.h : s.naturalHeight || s.height; if (!w || !h) return; let sx = 0, sy = 0, sw = w, sh = h, x, y, W = w, H = h; if (a.length === 2) [x, y] = a; else if (a.length === 4) [x, y, W, H] = a; else [sx, sy, sw, sh, x, y, W, H] = a; if (!sw || !sh || !W || !H) return;
    let sf = srcSurf(s); const cr = this.c; let tmp = 0;
    if (sf === this.canvas.sf) { tmp = c.image_surface_create(0, w, h); const t = c.create(tmp); c.set_source_surface(t, sf, 0, 0); c.paint(t); c.destroy(t); sf = tmp; }
    c.save(cr); c.translate(cr, x, y); c.scale(cr, W / sw, H / sh); c.new_path(cr); c.rectangle(cr, 0, 0, sw, sh); c.clip(cr); c.set_source_surface(cr, sf, -sx, -sy); const pt = c.get_source(cr); c.pattern_set_filter(pt, this.s.imageSmoothingEnabled ? 1 : 0); c.pattern_set_extend(pt, 3); c.set_operator(cr, OP[this.s.globalCompositeOperation] ?? 2); c.paint_with_alpha(cr, this.s.globalAlpha); c.restore(cr); if (tmp) c.surface_destroy(tmp); if (s.g) c.surface_destroy(sf); }
  getImageData(x, y, w, h) { const o = this.canvas.rgba(), r = new ImageData(w, h); for (let k = 0; k < h; k++) { const Y = y + k; if (Y < 0 || Y >= o.h) continue; const a = Math.max(0, -x), b = Math.min(w, o.w - x); if (b > a) r.data.set(o.d.subarray((Y * o.w + x + a) * 4, (Y * o.w + x + b) * 4), (k * w + a) * 4); } return r; }
  putImageData(I, x, y) { const cr = this.c, w = I.width, h = I.height, b = new Bitmap(w, h, new Uint8Array(I.data.buffer, I.data.byteOffset, I.data.byteLength)); c.save(cr); c.reset_clip(cr); c.identity_matrix(cr); c.new_path(cr); c.rectangle(cr, x, y, w, h); c.set_source_surface(cr, b.surf(), x, y); c.set_operator(cr, 1); c.fill(cr); c.restore(cr); c.surface_destroy(b.sf); }
  createImageData(w, h) { return typeof w === 'object' ? new ImageData(w.width, w.height) : new ImageData(w, h); }
  ft() { const m = this.s.font.match(/([\d.]+)px/), b = /\b(bold|[6-9]00)\b/.test(this.s.font); c.select_font_face(this.c, Z('Inter'), /italic/.test(this.s.font) ? 1 : 0, b ? 1 : 0); c.set_font_size(this.c, m ? +m[1] : 10); }
  measureText(t) { this.ft(); c.text_extents(this.c, Z(t), EX); const [, yb, w, h, xa] = EX; return { width: xa, actualBoundingBoxAscent: -yb, actualBoundingBoxDescent: h + yb, actualBoundingBoxLeft: 0, actualBoundingBoxRight: w, fontBoundingBoxAscent: -yb, fontBoundingBoxDescent: 0 }; }
  txt(t, x, y, mw) { this.ft(); const w = this.measureText(t).width, a = this.s.textAlign, k = mw && w > mw ? mw / w : 1, sz = +(this.s.font.match(/([\d.]+)px/) || [0, 10])[1], bl = this.s.textBaseline; const X = a === 'center' ? -w / 2 : a === 'right' || a === 'end' ? -w : 0, Y = bl === 'middle' ? sz * 0.36 : bl === 'top' || bl === 'hanging' ? sz * 0.75 : bl === 'bottom' ? -sz * 0.2 : 0; const cr = this.c; c.save(cr); c.new_path(cr); c.translate(cr, x, y); c.scale(cr, k, 1); c.move_to(cr, X, Y); c.text_path(cr, Z(t)); }
  fillText(t, x, y, w) { this.txt(t, x, y, w); this.dr('fill', this.s.fillStyle); c.restore(this.c); c.new_path(this.c); } strokeText(t, x, y, w) { this.txt(t, x, y, w); this.dr('stroke', this.s.strokeStyle); c.restore(this.c); c.new_path(this.c); }
  getContextAttributes() { return {}; }
}
for (const k of ['fillStyle', 'strokeStyle', 'globalAlpha', 'globalCompositeOperation', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'font', 'textAlign', 'textBaseline', 'imageSmoothingEnabled', 'imageSmoothingQuality', 'shadowBlur', 'shadowColor', 'shadowOffsetX', 'shadowOffsetY', 'filter', 'letterSpacing', 'direction', 'fontKerning']) Object.defineProperty(Ctx2.prototype, k, { get() { return this.s[k]; }, set(x) { this.s[k] = x; } });
setPix(s => { if (s instanceof Canvas) return s.rgba(); let ib = 1; if (s.bm) { s = s.bm; ib = 0; } if (s.data) return { w: s.width, h: s.height, d: s.data }; return { w: s.width, h: s.height, d: s.d, ib: ib }; });
