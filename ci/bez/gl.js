// WebGL2 поверх OpenGL ES 3.2 (Mesa llvmpipe): только для снимков при работе, в игру не входит
import { dlopen, linkSymbols, FFIType as F, ptr, toArrayBuffer, CString } from 'bun:ffi';
const p = F.ptr, i = F.i32, u = F.u32, f = F.f32, v = F.void, i64 = F.i64;
export const C = dlopen('/tmp/k/gl/ctx.so', {
  newctx: { args: [], returns: p }, cur: { args: [p], returns: i }, info: { args: [], returns: v }, proc: { args: [F.cstring], returns: p },
  bgra2rgba: { args: [p, p, i, i, i, i, i], returns: v }, rgba2bgra: { args: [p, p, i, i, i], returns: v }, flipcopy: { args: [p, p, i, i, i, i], returns: v }, cp: { args: [p, p, F.f64], returns: v },
}).symbols;
const S = {
  glActiveTexture: [[u]], glAttachShader: [[u, u]], glBindAttribLocation: [[u, u, p]], glBindBuffer: [[u, u]], glBindBufferBase: [[u, u, u]], glBindFramebuffer: [[u, u]], glBindRenderbuffer: [[u, u]], glBindTexture: [[u, u]], glBindVertexArray: [[u]],
  glBlendColor: [[f, f, f, f]], glBlendEquation: [[u]], glBlendEquationSeparate: [[u, u]], glBlendFunc: [[u, u]], glBlendFuncSeparate: [[u, u, u, u]], glBlitFramebuffer: [[i, i, i, i, i, i, i, i, u, u]], glBufferData: [[u, i64, p, u]], glBufferSubData: [[u, i64, i64, p]],
  glCheckFramebufferStatus: [[u], u], glClear: [[u]], glClearBufferfv: [[u, i, p]], glClearBufferiv: [[u, i, p]], glClearBufferuiv: [[u, i, p]], glClearColor: [[f, f, f, f]], glClearDepthf: [[f]], glClearStencil: [[i]], glColorMask: [[i, i, i, i]], glCompileShader: [[u]],
  glCopyTexSubImage2D: [[u, i, i, i, i, i, i, i]], glCreateProgram: [[], u], glCreateShader: [[u], u], glCullFace: [[u]], glDeleteBuffers: [[i, p]], glDeleteFramebuffers: [[i, p]], glDeleteProgram: [[u]], glDeleteRenderbuffers: [[i, p]], glDeleteShader: [[u]], glDeleteTextures: [[i, p]], glDeleteVertexArrays: [[i, p]],
  glDepthFunc: [[u]], glDepthMask: [[i]], glDisable: [[u]], glDisableVertexAttribArray: [[u]], glDrawArrays: [[u, i, i]], glDrawArraysInstanced: [[u, i, i, i]], glDrawBuffers: [[i, p]], glDrawElements: [[u, i, u, p]], glDrawElementsInstanced: [[u, i, u, p, i]], glEnable: [[u]], glEnableVertexAttribArray: [[u]], glFinish: [[]], glFlush: [[]],
  glFramebufferRenderbuffer: [[u, u, u, u]], glFramebufferTexture2D: [[u, u, u, u, i]], glFramebufferTextureLayer: [[u, u, u, i, i]], glFrontFace: [[u]], glGenBuffers: [[i, p]], glGenFramebuffers: [[i, p]], glGenRenderbuffers: [[i, p]], glGenTextures: [[i, p]], glGenVertexArrays: [[i, p]], glGenerateMipmap: [[u]],
  glGetActiveAttrib: [[u, u, i, p, p, p, p]], glGetActiveUniform: [[u, u, i, p, p, p, p]], glGetAttribLocation: [[u, p], i], glGetError: [[], u], glGetFloatv: [[u, p]], glGetIntegerv: [[u, p]], glGetProgramInfoLog: [[u, i, p, p]], glGetProgramiv: [[u, u, p]], glGetShaderInfoLog: [[u, i, p, p]], glGetShaderiv: [[u, u, p]], glGetString: [[u], p], glGetStringi: [[u, u], p],
  glGetUniformBlockIndex: [[u, p], u], glGetUniformLocation: [[u, p], i], glInvalidateFramebuffer: [[u, i, p]], glLineWidth: [[f]], glLinkProgram: [[u]], glPixelStorei: [[u, i]], glPolygonOffset: [[f, f]], glReadBuffer: [[u]], glReadPixels: [[i, i, i, i, u, u, p]], glRenderbufferStorage: [[u, u, i, i]], glRenderbufferStorageMultisample: [[u, i, u, i, i]],
  glScissor: [[i, i, i, i]], glShaderSource: [[u, i, p, p]], glStencilFunc: [[u, i, u]], glStencilMask: [[u]], glStencilOp: [[u, u, u]], glTexImage2D: [[u, i, i, i, i, i, u, u, p]], glTexImage3D: [[u, i, i, i, i, i, i, u, u, p]], glTexParameterf: [[u, u, f]], glTexParameteri: [[u, u, i]], glTexStorage2D: [[u, i, u, i, i]], glTexStorage3D: [[u, i, u, i, i, i]],
  glTexSubImage2D: [[u, i, i, i, i, i, u, u, p]], glTexSubImage3D: [[u, i, i, i, i, i, i, i, u, u, p]], glUniformBlockBinding: [[u, u, u]], glUseProgram: [[u]], glVertexAttribDivisor: [[u, u]], glVertexAttribIPointer: [[u, i, u, i, p]], glVertexAttribPointer: [[u, i, u, i, i, p]], glViewport: [[i, i, i, i]],
  glUniform1f: [[i, f]], glUniform2f: [[i, f, f]], glUniform3f: [[i, f, f, f]], glUniform4f: [[i, f, f, f, f]], glUniform1i: [[i, i]], glUniform2i: [[i, i, i]], glUniform3i: [[i, i, i, i]], glUniform4i: [[i, i, i, i, i]], glUniform1ui: [[i, u]], glUniform2ui: [[i, u, u]], glUniform3ui: [[i, u, u, u]], glUniform4ui: [[i, u, u, u, u]],
  glDetachShader: [[u, u]],
};
for (const n of [1, 2, 3, 4]) { for (const t of ['f', 'i', 'ui']) S[`glUniform${n}${t}v`] = [[i, i, p]]; S[`glVertexAttrib${n}fv`] = [[u, p]]; if (n > 1) S[`glUniformMatrix${n}fv`] = [[i, i, i, p]]; }
let G = null;
const link = () => {
  const o = {};
  for (const k in S) { const a = C.proc(Buffer.from(k + '\0')); if (!a) throw new Error('нет ' + k); o[k] = { args: S[k][0], returns: S[k][1] || v, ptr: a }; }
  G = linkSymbols(o).symbols;
};
const Z = s => Buffer.from(s + '\0'), I1 = new Int32Array(64), F1 = new Float32Array(64), U1 = new Uint32Array(64), CH = new Uint8Array(65536);
const PT = d => (d == null ? null : d.byteLength === 0 ? null : ptr(d));
const K = {}; // константы
const CONST = `DEPTH_BUFFER_BIT 256 STENCIL_BUFFER_BIT 1024 COLOR_BUFFER_BIT 16384 POINTS 0 LINES 1 LINE_LOOP 2 LINE_STRIP 3 TRIANGLES 4 TRIANGLE_STRIP 5 TRIANGLE_FAN 6 ZERO 0 ONE 1 SRC_COLOR 768 ONE_MINUS_SRC_COLOR 769 SRC_ALPHA 770 ONE_MINUS_SRC_ALPHA 771 DST_ALPHA 772 ONE_MINUS_DST_ALPHA 773 DST_COLOR 774 ONE_MINUS_DST_COLOR 775 SRC_ALPHA_SATURATE 776 FUNC_ADD 32774 FUNC_SUBTRACT 32778 FUNC_REVERSE_SUBTRACT 32779 MIN 32775 MAX 32776 CONSTANT_COLOR 32769 ONE_MINUS_CONSTANT_COLOR 32770 CONSTANT_ALPHA 32771 ONE_MINUS_CONSTANT_ALPHA 32772 ARRAY_BUFFER 34962 ELEMENT_ARRAY_BUFFER 34963 STREAM_DRAW 35040 STATIC_DRAW 35044 DYNAMIC_DRAW 35048 FRONT 1028 BACK 1029 FRONT_AND_BACK 1032 CULL_FACE 2884 BLEND 3042 DITHER 3024 STENCIL_TEST 2960 DEPTH_TEST 2929 SCISSOR_TEST 3089 POLYGON_OFFSET_FILL 32823 SAMPLE_ALPHA_TO_COVERAGE 32926 SAMPLE_COVERAGE 32928 NO_ERROR 0 INVALID_ENUM 1280 INVALID_VALUE 1281 INVALID_OPERATION 1282 OUT_OF_MEMORY 1285 CW 2304 CCW 2305 BYTE 5120 UNSIGNED_BYTE 5121 SHORT 5122 UNSIGNED_SHORT 5123 INT 5124 UNSIGNED_INT 5125 FLOAT 5126 HALF_FLOAT 5131 DEPTH_COMPONENT 6402 ALPHA 6406 RGB 6407 RGBA 6408 LUMINANCE 6409 LUMINANCE_ALPHA 6410 RED 6403 RG 33319 RED_INTEGER 36244 RG_INTEGER 33320 RGB_INTEGER 36248 RGBA_INTEGER 36249 DEPTH_STENCIL 34041 UNSIGNED_SHORT_4_4_4_4 32819 UNSIGNED_SHORT_5_5_5_1 32820 UNSIGNED_SHORT_5_6_5 33635 UNSIGNED_INT_24_8 34042 UNSIGNED_INT_5_9_9_9_REV 35902 UNSIGNED_INT_10F_11F_11F_REV 35899 UNSIGNED_INT_2_10_10_10_REV 33640 FRAGMENT_SHADER 35632 VERTEX_SHADER 35633 MAX_VERTEX_ATTRIBS 34921 MAX_VERTEX_UNIFORM_VECTORS 36347 MAX_VARYING_VECTORS 36348 MAX_COMBINED_TEXTURE_IMAGE_UNITS 35661 MAX_VERTEX_TEXTURE_IMAGE_UNITS 35660 MAX_TEXTURE_IMAGE_UNITS 34930 MAX_FRAGMENT_UNIFORM_VECTORS 36349 MAX_TEXTURE_SIZE 3379 MAX_CUBE_MAP_TEXTURE_SIZE 34076 MAX_SAMPLES 36183 SAMPLES 32937 MAX_UNIFORM_BUFFER_BINDINGS 35375 DELETE_STATUS 35712 LINK_STATUS 35714 VALIDATE_STATUS 35715 ACTIVE_UNIFORMS 35718 ACTIVE_ATTRIBUTES 35721 COMPILE_STATUS 35713 SHADER_TYPE 35663 NEVER 512 LESS 513 EQUAL 514 LEQUAL 515 GREATER 516 NOTEQUAL 517 GEQUAL 518 ALWAYS 519 KEEP 7680 REPLACE 7681 INCR 7682 DECR 7683 INVERT 5386 INCR_WRAP 34055 DECR_WRAP 34056 VENDOR 7936 RENDERER 7937 VERSION 7938 SHADING_LANGUAGE_VERSION 35724 NEAREST 9728 LINEAR 9729 NEAREST_MIPMAP_NEAREST 9984 LINEAR_MIPMAP_NEAREST 9985 NEAREST_MIPMAP_LINEAR 9986 LINEAR_MIPMAP_LINEAR 9987 TEXTURE_MAG_FILTER 10240 TEXTURE_MIN_FILTER 10241 TEXTURE_WRAP_S 10242 TEXTURE_WRAP_T 10243 TEXTURE_WRAP_R 32882 TEXTURE_BASE_LEVEL 33084 TEXTURE_MAX_LEVEL 33085 TEXTURE_COMPARE_MODE 34892 TEXTURE_COMPARE_FUNC 34893 COMPARE_REF_TO_TEXTURE 34894 TEXTURE_2D 3553 TEXTURE_3D 32879 TEXTURE_2D_ARRAY 35866 TEXTURE_CUBE_MAP 34067 TEXTURE_CUBE_MAP_POSITIVE_X 34069 TEXTURE_CUBE_MAP_NEGATIVE_X 34070 TEXTURE0 33984 ACTIVE_TEXTURE 34016 REPEAT 10497 CLAMP_TO_EDGE 33071 MIRRORED_REPEAT 33648 LOW_FLOAT 36336 MEDIUM_FLOAT 36337 HIGH_FLOAT 36338 FRAMEBUFFER 36160 RENDERBUFFER 36161 READ_FRAMEBUFFER 36008 DRAW_FRAMEBUFFER 36009 COLOR_ATTACHMENT0 36064 COLOR_ATTACHMENT1 36065 DEPTH_ATTACHMENT 36096 STENCIL_ATTACHMENT 36128 DEPTH_STENCIL_ATTACHMENT 33306 NONE 0 FRAMEBUFFER_COMPLETE 36053 FRAMEBUFFER_BINDING 36006 UNPACK_ALIGNMENT 3317 UNPACK_ROW_LENGTH 3314 UNPACK_SKIP_ROWS 3315 UNPACK_SKIP_PIXELS 3316 UNPACK_SKIP_IMAGES 32877 UNPACK_IMAGE_HEIGHT 32878 PACK_ALIGNMENT 3333 UNPACK_FLIP_Y_WEBGL 37440 UNPACK_PREMULTIPLY_ALPHA_WEBGL 37441 UNPACK_COLORSPACE_CONVERSION_WEBGL 37443 BROWSER_DEFAULT_WEBGL 37444 UNIFORM_BUFFER 35345 INVALID_INDEX 4294967295 PIXEL_PACK_BUFFER 35051 PIXEL_UNPACK_BUFFER 35052 TRANSFORM_FEEDBACK_BUFFER 35982 COPY_READ_BUFFER 36662 COPY_WRITE_BUFFER 36663 SYNC_GPU_COMMANDS_COMPLETE 37143 SYNC_FLUSH_COMMANDS_BIT 1 WAIT_FAILED 37149 TIMEOUT_EXPIRED 37147 ALREADY_SIGNALED 37146 CONDITION_SATISFIED 37148 SCISSOR_BOX 3088 VIEWPORT 2978 COLOR 6144 DEPTH 6145 STENCIL 6146 R8 33321 RG8 33323 RGB8 32849 RGBA8 32856 SRGB8 35905 SRGB8_ALPHA8 35907 R16F 33325 RG16F 33327 RGB16F 34843 RGBA16F 34842 R32F 33326 RG32F 33328 RGB32F 34837 RGBA32F 34836 R11F_G11F_B10F 35898 RGB9_E5 35901 RGB10_A2 32857 RGB565 36194 RGBA4 32854 RGB5_A1 32855 R8UI 33330 R8I 33329 R16UI 33332 R16I 33331 R32UI 33334 R32I 33333 RG8UI 33336 RG16UI 33338 RG32UI 33340 RGBA8UI 36220 RGBA16UI 36214 RGBA32UI 36208 RGBA32I 36226 RGBA16I 36232 RGBA8I 36238 DEPTH_COMPONENT16 33189 DEPTH_COMPONENT24 33190 DEPTH_COMPONENT32F 36012 DEPTH24_STENCIL8 35056 DEPTH32F_STENCIL8 36013 FLOAT_VEC2 35664 FLOAT_VEC3 35665 FLOAT_VEC4 35666 INT_VEC2 35667 INT_VEC3 35668 INT_VEC4 35669 BOOL 35670 FLOAT_MAT2 35674 FLOAT_MAT3 35675 FLOAT_MAT4 35676 SAMPLER_2D 35678 SAMPLER_CUBE 35680 RASTERIZER_DISCARD 35977 IMPLEMENTATION_COLOR_READ_FORMAT 35739 IMPLEMENTATION_COLOR_READ_TYPE 35738`.split(/\s+/);
for (let q = 0; q < CONST.length; q += 2) K[CONST[q]] = +CONST[q + 1];
class Obj { constructor(id) { this.id = id; } }
const id = o => (o ? o.id : 0), loc = l => (l ? l.id : -1);
let CUR = null;
const EXT = { EXT_color_buffer_float: {}, EXT_color_buffer_half_float: {}, OES_texture_float_linear: {}, OES_texture_half_float_linear: {}, EXT_texture_filter_anisotropic: { TEXTURE_MAX_ANISOTROPY_EXT: 34046, MAX_TEXTURE_MAX_ANISOTROPY_EXT: 34047 } };
export let pix = null; // (источник) => {w,h,d:Uint8Array RGBA непремульт}
export const setPix = q => (pix = q);
export class GL2 {
  constructor(canvas, at = {}) {
    this.canvas = canvas; this.at = { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, ...at };
    this.cx = C.newctx(); if (!this.cx) throw new Error('нет GL'); this.on(); if (!G) { link(); C.info(); }
    G.glGetIntegerv(3379, I1); this.st = { flip: 0, pre: 0 }; this.w = this.h = 0; this.size(); this.tri = this.calls = 0;
  }
  on() { if (CUR !== this) { C.cur(this.cx); CUR = this; } return this; }
  get drawingBufferWidth() { return this.w; } get drawingBufferHeight() { return this.h; }
  size() {
    const w = Math.max(1, this.canvas.width | 0), h = Math.max(1, this.canvas.height | 0); if (w === this.w && h === this.h) return;
    this.on(); this.w = w; this.h = h;
    if (this.f0) { G.glDeleteFramebuffers(2, new Uint32Array([this.f0, this.f1])); G.glDeleteRenderbuffers(3, new Uint32Array(this.rb)); }
    G.glGenFramebuffers(2, U1); [this.f0, this.f1] = U1; G.glGenRenderbuffers(3, U1); this.rb = [U1[0], U1[1], U1[2]]; const s = this.at.antialias ? 4 : 0;
    G.glBindRenderbuffer(36161, this.rb[0]); s ? G.glRenderbufferStorageMultisample(36161, s, 32856, w, h) : G.glRenderbufferStorage(36161, 32856, w, h);
    G.glBindRenderbuffer(36161, this.rb[1]); s ? G.glRenderbufferStorageMultisample(36161, s, 35056, w, h) : G.glRenderbufferStorage(36161, 35056, w, h);
    G.glBindRenderbuffer(36161, this.rb[2]); G.glRenderbufferStorage(36161, 32856, w, h); G.glBindRenderbuffer(36161, id(this.bR));
    G.glBindFramebuffer(36160, this.f0); G.glFramebufferRenderbuffer(36160, 36064, 36161, this.rb[0]); G.glFramebufferRenderbuffer(36160, 33306, 36161, this.rb[1]);
    G.glDisable(3089); G.glClearColor(0, 0, 0, 0); G.glClear(16384 | 256 | 1024);
    G.glBindFramebuffer(36160, this.f1); G.glFramebufferRenderbuffer(36160, 36064, 36161, this.rb[2]);
    G.glBindFramebuffer(36160, this.bF ? this.bF.id : this.f0);
  }
  // что нарисовано на холсте: RGBA премультиплицированный, верх сверху
  read() {
    this.on(); const { w, h } = this, sc = this.sc;
    if (sc) G.glDisable(3089);
    G.glBindFramebuffer(36008, this.f0); G.glBindFramebuffer(36009, this.f1); G.glBlitFramebuffer(0, 0, w, h, 0, 0, w, h, 16384, 9728); G.glBindFramebuffer(36008, this.f1);
    const a = new Uint8Array(w * h * 4), b = new Uint8Array(w * h * 4); G.glPixelStorei(3333, 4); G.glReadPixels(0, 0, w, h, 6408, 5121, a); C.flipcopy(a, b, w, h, 1, 0);
    G.glBindFramebuffer(36160, this.bF ? this.bF.id : this.f0); if (sc) G.glEnable(3089); if (!this.at.alpha) for (let q = 3; q < b.length; q += 4) b[q] = 255; return { w, h, d: b };
  }
  getContextAttributes() { return this.at; } isContextLost() { return false; } getSupportedExtensions() { return Object.keys(EXT); }
  getExtension(n) { return EXT[n] || null; }
  getShaderPrecisionFormat() { return { rangeMin: 127, rangeMax: 127, precision: 23 }; }
  getParameter(x) {
    this.on();
    if (x === 7938) return 'WebGL 2.0'; if (x === 35724) return 'WebGL GLSL ES 3.00'; if (x === 7936 || x === 7937) return 'llvmpipe';
    if (x === 34047) return 16; if (x === 3088 || x === 2978) { G.glGetIntegerv(x, I1); return I1.slice(0, 4); }
    if (x === 36006) return this.bF || null; G.glGetIntegerv(x, I1); return I1[0];
  }
  getInternalformatParameter() { return new Int32Array([4]); }
  getError() { this.on(); return G.glGetError(); }
  gen(n) { this.on(); G['glGen' + n](1, U1); return new Obj(U1[0]); }
  del(n, o) { if (o && o.id) { this.on(); G['glDelete' + n](1, new Uint32Array([o.id])); o.id = 0; } }
  createBuffer() { return this.gen('Buffers'); } createFramebuffer() { return this.gen('Framebuffers'); } createRenderbuffer() { return this.gen('Renderbuffers'); } createTexture() { return this.gen('Textures'); } createVertexArray() { return this.gen('VertexArrays'); }
  deleteBuffer(o) { this.del('Buffers', o); } deleteFramebuffer(o) { if (this.bF === o) this.bindFramebuffer(36160, null); this.del('Framebuffers', o); } deleteRenderbuffer(o) { this.del('Renderbuffers', o); } deleteTexture(o) { this.del('Textures', o); } deleteVertexArray(o) { this.del('VertexArrays', o); }
  createShader(t) { return new Obj(this.on() && G.glCreateShader(t)); } createProgram() { return new Obj(this.on() && G.glCreateProgram()); }
  deleteShader(o) { if (o) this.on(), G.glDeleteShader(o.id); } deleteProgram(o) { if (o) this.on(), G.glDeleteProgram(o.id); } detachShader() {}
  shaderSource(s, t) { this.on(); s.src = t; const b = Z(t), a = new BigUint64Array([BigInt(ptr(b))]); G.glShaderSource(s.id, 1, a, null); }
  getShaderSource(s) { return s.src; } compileShader(s) { this.on(); G.glCompileShader(s.id); } attachShader(a, b) { this.on(); G.glAttachShader(a.id, b.id); } linkProgram(a) { this.on(); G.glLinkProgram(a.id); }
  getShaderParameter(s, x) { this.on(); G.glGetShaderiv(s.id, x, I1); return x === 35663 ? I1[0] : !!I1[0]; } getProgramParameter(s, x) { this.on(); if (x === 37297) return true; G.glGetProgramiv(s.id, x, I1); return x === 35718 || x === 35721 || x === 35382 ? I1[0] : !!I1[0]; }
  getShaderInfoLog(s) { this.on(); G.glGetShaderInfoLog(s.id, 60000, I1, CH); return Buffer.from(CH.buffer, 0, I1[0]).toString(); } getProgramInfoLog(s) { this.on(); G.glGetProgramInfoLog(s.id, 60000, I1, CH); const t = Buffer.from(CH.buffer, 0, I1[0]).toString(); return t; }
  bindAttribLocation(a, n, s) { this.on(); G.glBindAttribLocation(a.id, n, Z(s)); } getAttribLocation(a, s) { this.on(); return G.glGetAttribLocation(a.id, Z(s)); }
  getUniformLocation(a, s) { this.on(); const n = G.glGetUniformLocation(a.id, Z(s)); return n < 0 ? null : new Obj(n); } getUniformBlockIndex(a, s) { this.on(); return G.glGetUniformBlockIndex(a.id, Z(s)); }
  act(n, a, k) { this.on(); const l = new Int32Array(1), s = new Int32Array(1), t = new Uint32Array(1); G[n](a.id, k, 256, l, s, t, CH); return { name: Buffer.from(CH.buffer, 0, l[0]).toString(), size: s[0], type: t[0] }; }
  getActiveAttrib(a, k) { return this.act('glGetActiveAttrib', a, k); } getActiveUniform(a, k) { return this.act('glGetActiveUniform', a, k); }
  bindBuffer(t, o) { this.on(); G.glBindBuffer(t, id(o)); } bindBufferBase(t, k, o) { this.on(); G.glBindBufferBase(t, k, id(o)); }
  bindFramebuffer(t, o) { this.on(); if (t !== 36008) this.bF = o; G.glBindFramebuffer(t, o ? o.id : this.f0); } bindRenderbuffer(t, o) { this.on(); this.bR = o; G.glBindRenderbuffer(t, id(o)); }
  bindTexture(t, o) { this.on(); G.glBindTexture(t, id(o)); } bindVertexArray(o) { this.on(); G.glBindVertexArray(id(o)); } useProgram(o) { this.on(); G.glUseProgram(id(o)); }
  bufferData(t, d, m, o = 0, n = 0) { this.on(); if (typeof d === 'number') G.glBufferData(t, d, null, m); else { if (n || o) d = d.subarray(o, n ? o + n : undefined); G.glBufferData(t, d.byteLength, PT(d), m); } }
  bufferSubData(t, at, d, o = 0, n = 0) { this.on(); if (n || o) d = d.subarray(o, n ? o + n : undefined); G.glBufferSubData(t, at, d.byteLength, PT(d)); }
  drawBuffers(L) { this.on(); G.glDrawBuffers(L.length, new Uint32Array(L.map(x => (x === 1029 && !this.bF ? 36064 : x)))); } readBuffer(x) { this.on(); G.glReadBuffer(x === 1029 ? 36064 : x); }
  enable(x) { this.on(); if (x === 3089) this.sc = 1; G.glEnable(x); } disable(x) { this.on(); if (x === 3089) this.sc = 0; G.glDisable(x); }
  clear(x) { this.on(); if (this.w !== Math.max(1, this.canvas.width) || this.h !== Math.max(1, this.canvas.height)) this.size(); G.glClear(x); } clearDepth(x) { this.on(); G.glClearDepthf(x); }
  colorMask(a, b, c, d) { this.on(); G.glColorMask(+a, +b, +c, +d); } depthMask(a) { this.on(); G.glDepthMask(+a); }
  cnt(m, n, k = 1) { this.calls++; if (m === 4) this.tri += (n / 3) * k; }
  drawArrays(m, a, n) { this.on(); this.cnt(m, n); G.glDrawArrays(m, a, n); } drawArraysInstanced(m, a, n, k) { this.on(); this.cnt(m, n, k); G.glDrawArraysInstanced(m, a, n, k); }
  drawElements(m, n, t, o) { this.on(); this.cnt(m, n); G.glDrawElements(m, n, t, o || null); } drawElementsInstanced(m, n, t, o, k) { this.on(); this.cnt(m, n, k); G.glDrawElementsInstanced(m, n, t, o || null, k); }
  framebufferRenderbuffer(a, b, c, o) { this.on(); G.glFramebufferRenderbuffer(a, b, c, id(o)); } framebufferTexture2D(a, b, c, o, l) { this.on(); G.glFramebufferTexture2D(a, b, c, id(o), l); } framebufferTextureLayer(a, b, o, l, k) { this.on(); G.glFramebufferTextureLayer(a, b, id(o), l, k); }
  invalidateFramebuffer() {} fenceSync() { this.on(); G.glFinish(); return {}; } clientWaitSync() { return 37146; } deleteSync() {}
  pixelStorei(x, y) { this.on(); if (x === 37440) this.st.flip = +y; else if (x === 37441) this.st.pre = +y; else if (x !== 37443) G.glPixelStorei(x, +y); }
  readPixels(x, y, w, h, a, b, d) { this.on(); if (!this.bF) { this.read(); G.glBindFramebuffer(36008, this.f1); } G.glReadPixels(x, y, w, h, a, b, typeof d === 'number' ? null : d); if (!this.bF) G.glBindFramebuffer(36008, this.f0); }
  src(s, fm, ty) {
    const P = pix(s), n = P.w * P.h; let o = new Uint8Array(n * 4); C.flipcopy(P.d, o, P.w, P.h, P.ib ? 0 : this.st.flip, this.st.pre && !P.ib ? 1 : 0);
    const k = { 6408: 4, 6407: 3, 33319: 2, 6403: 1 }[fm] || 4; if (k < 4) { const q = new Uint8Array(n * k); for (let a = 0, b = 0; a < n; a++) for (let c = 0; c < k; c++) q[b++] = o[a * 4 + c]; o = q; }
    if (ty === 5126 || ty === 5131) { const q = new Float32Array(o.length); for (let a = 0; a < o.length; a++) q[a] = o[a] / 255; o = q; ty = 5126; } this.on(); G.glPixelStorei(3317, 1); return { w: P.w, h: P.h, d: o, ty };
  }
  dat(d, w, h, k, o) { if (d && this.st.flip && d.byteLength) { const r = d.byteLength / h, a = new Uint8Array(d.buffer, d.byteOffset, d.byteLength), b = new Uint8Array(d.byteLength); for (let y = 0; y < h; y++) b.set(a.subarray(y * r, y * r + r), (h - 1 - y) * r); return b; } return d; }
  texImage2D(t, l, f, a, b, c, d, e, g) { this.on(); if (arguments.length === 6) { const s = this.src(c, a, b); G.glTexImage2D(t, l, f, s.w, s.h, 0, a, s.ty, s.d); } else G.glTexImage2D(t, l, f, a, b, c, d, e, PT(this.dat(g, a, b))); }
  texSubImage2D(t, l, x, y, a, b, c, d, e) { this.on(); if (arguments.length === 7) { const s = this.src(c, a, b); G.glTexSubImage2D(t, l, x, y, s.w, s.h, a, s.ty, s.d); } else if (e && e.byteLength === undefined) { const s = this.src(e, c, d); G.glTexSubImage2D(t, l, x, y, s.w, s.h, c, s.ty, s.d); } else G.glTexSubImage2D(t, l, x, y, a, b, c, d, PT(this.dat(e, a, b))); }
  texImage3D(t, l, f, a, b, c, d, e, g, h) { this.on(); G.glTexImage3D(t, l, f, a, b, c, d, e, g, PT(h)); } texSubImage3D(t, l, x, y, z, a, b, c, d, e, g) { this.on(); G.glTexSubImage3D(t, l, x, y, z, a, b, c, d, e, PT(g)); }
  vertexAttribPointer(a, b, c, d, e, g) { this.on(); G.glVertexAttribPointer(a, b, c, +d, e, g || null); } vertexAttribIPointer(a, b, c, d, e) { this.on(); G.glVertexAttribIPointer(a, b, c, d, e || null); }
  uniform1f(l, a) { if (l) this.on(), G.glUniform1f(l.id, a); } uniform2f(l, a, b) { if (l) this.on(), G.glUniform2f(l.id, a, b); } uniform3f(l, a, b, c) { if (l) this.on(), G.glUniform3f(l.id, a, b, c); } uniform4f(l, a, b, c, d) { if (l) this.on(), G.glUniform4f(l.id, a, b, c, d); }
  uniform1i(l, a) { if (l) this.on(), G.glUniform1i(l.id, a); } uniform2i(l, a, b) { if (l) this.on(), G.glUniform2i(l.id, a, b); } uniform3i(l, a, b, c) { if (l) this.on(), G.glUniform3i(l.id, a, b, c); } uniform4i(l, a, b, c, d) { if (l) this.on(), G.glUniform4i(l.id, a, b, c, d); }
  uniform1ui(l, a) { if (l) this.on(), G.glUniform1ui(l.id, a); }
  uniformBlockBinding(a, b, c) { this.on(); G.glUniformBlockBinding(a.id, b, c); }
}
Object.assign(GL2.prototype, K); Object.assign(GL2, K);
for (const n of [1, 2, 3, 4]) {
  for (const [t, A] of [['f', Float32Array], ['i', Int32Array], ['ui', Uint32Array]]) { const g = `glUniform${n}${t}v`; GL2.prototype[`uniform${n}${t}v`] = function (l, d) { if (!l) return; if (!(d instanceof A)) d = new A(d); this.on(); G[g](l.id, d.length / n, d); }; }
  if (n > 1) { const g = `glUniformMatrix${n}fv`; GL2.prototype[`uniformMatrix${n}fv`] = function (l, t, d) { if (!l) return; if (!(d instanceof Float32Array)) d = new Float32Array(d); this.on(); G[g](l.id, d.length / (n * n), +t, d); }; }
  const h = `glVertexAttrib${n}fv`; GL2.prototype[`vertexAttrib${n}fv`] = function (a, d) { this.on(); G[h](a, d instanceof Float32Array ? d : new Float32Array(d)); };
}
for (const k in S) { const n = k[2].toLowerCase() + k.slice(3); if (!GL2.prototype[n]) GL2.prototype[n] = function (...a) { this.on(); return G[k](...a.map(x => (x === true ? 1 : x === false ? 0 : x))); }; }
