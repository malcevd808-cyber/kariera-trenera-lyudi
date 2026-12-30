// bun lab.js сцена.js папка [ARG]: то же, что ci/lab.mjs, но без браузера
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
import { boot, run } from './dom.js'; import { Canvas } from './cv.js';
const [file, OUT, ARG = ''] = process.argv.slice(2), R = process.env.R || '/tmp/k/dist', src = fs.readFileSync(file, 'utf8'); fs.mkdirSync(OUT, { recursive: true });
boot(R); process.on('unhandledRejection', e => console.log('отказ', (e && e.stack || e || '').toString().slice(0, 500)));
const L = [...fs.readFileSync(R + '/index.html', 'utf8').matchAll(/<script src="([^"]+)"/g)].map(m => m[1]); let bad = 0;
run(L.map(f => fs.readFileSync(R + '/' + f, 'utf8')).join('\n;\n'));
const save = (n, c, q = 0.9) => { const r = c.rgba(), f = path.join(OUT, n + (/png$/.test(n) ? '' : '.jpg')); fs.writeFileSync('/tmp/k/gl/raw' + process.pid, r.d); const s = spawnSync('python3', ['-I', '-c', `from PIL import Image;import sys;a=open(sys.argv[1],'rb').read();im=Image.frombytes('RGBA',(int(sys.argv[2]),int(sys.argv[3])),a);im=im if sys.argv[4].endswith('png') else im.convert('RGB');im.save(sys.argv[4],**({} if sys.argv[4].endswith('png') else dict(quality=int(float(sys.argv[5])*100))))`, '/tmp/k/gl/raw' + process.pid, r.w, r.h, f, q]); if (s.status) console.log(s.stderr.toString()); fs.unlinkSync('/tmp/k/gl/raw' + process.pid); };
globalThis.lab = { save: async (n, c, q) => save(n, c, q), shot: async () => {}, log: (...a) => console.log(...a.map(x => (typeof x === 'string' ? x : JSON.stringify(x)))), W: ms => new Promise(r => setTimeout(r, ms)) };
{ const T0 = '/tmp/k/orig/kariera/tests/', c = (fs.readFileSync(T0 + 'pole3.py', 'utf8').match(/CLK = """([\s\S]*?)"""/) || [])[1]; if (c) run('lab.clk=' + c); }
const NODES = {}; document.querySelector = s => (/^[#.][\w#. -]+$/.test(s) && process.env.DOM ? (NODES[s] = NODES[s] || document.createElement(/cv|canvas/.test(s) ? 'canvas' : 'div')) : null);
const opt = JSON.parse((src.match(/^\/\/ opt (.*)$/m) || [])[1] || '{}'); globalThis.CanvasRenderingContext2D = new Canvas(1,1).getContext('2d').constructor; globalThis.LAB_ARG = ARG; globalThis.LAB_CLOCK = (fs.readFileSync('/tmp/k/orig/kariera/tests/lib.py', 'utf8').match(/CLOCK = """([\s\S]*?)"""/) || [])[1] || '';
if (!opt.raw) run(`SET.snd=0;SET.hn=0;SET.look='Male_Adult_08';NC.club=DB.clubs.findIndex(x=>x[0]===${JSON.stringify(opt.club || 'Manchester United')});NC.nm='Тест';try{ACT.startC()}catch(e){console.log('startC',e.message)}`);
await run('buLoad()'); await new Promise(r => setTimeout(r, 100));
try { await run(`(async()=>{${src}\n})()`); } catch (e) { console.log('ОШИБКА', (e.stack || e).toString().slice(0, 1500)); bad = 1; }
process.exit(bad);
