"""Общие помощники проверок: сервер с игрой, браузер, запуск карьеры, ручные часы для съёмки сцен."""
import asyncio, http.server, functools, os, platform, sys, threading
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WWW = os.environ.get('WWW') or os.path.join(ROOT, 'game', 'dist')  # WWW=папка: проверить копию игры
OUT = os.path.join(ROOT, 'tests', 'out')
os.makedirs(OUT, exist_ok=True)
TABLET, PHONE = {'width': 1280, 'height': 800}, {'width': 780, 'height': 360}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

    def end_headers(self):  # без этого браузер берёт файлы прошлой версии из кэша, и update.py проверяет старый код
        self.send_header('Cache-Control', 'no-store'); super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # со стандартной очередью 5 Windows отклоняет часть запросов, и картинки не доходят


def serve(folder=WWW, port=0):
    srv = Server(('127.0.0.1', port), functools.partial(Quiet, directory=folder))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/index.html'


def flags():
    f = ['--no-sandbox', '--autoplay-policy=no-user-gesture-required']
    # на сервере без видеокарты 3D считает процессор
    if platform.system() == 'Linux' or os.environ.get('SOFTGL'):
        f += ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    return f


async def browser(p):
    try: return await p.chromium.launch(channel='chrome', args=flags())
    except Exception: return await p.chromium.launch(args=flags())


def watch(page, errors):
    page.on('pageerror', lambda e: errors.append((str(e) + ' ' + (e.stack or ''))[:500]))
    page.on('console', lambda m: errors.append(m.text[:300]) if m.type == 'error' and '404' not in m.text else None)


async def career(page, url, club='Arsenal', sound=0):
    """Открывает игру и начинает карьеру."""
    await page.goto(url)
    await page.wait_for_selector('.mm', timeout=60000)
    await page.wait_for_timeout(500)
    await page.evaluate("""([c,s,l])=>{SET.snd=s;SET.hn=0;SET.look=l;NC.club=DB.clubs.findIndex(x=>x[0]===c);NC.nm='Тест';ACT.startC()}""", [club, sound, os.environ.get('LOOK') or 'Male_Adult_08'])  # LOOK=id: сцены с другим тренером
    await page.wait_for_selector('.cen,.u-cen', timeout=60000)  # .cen: версии до 3.4, нужны update.py


# Ручные часы: время в игре идёт только по команде __step(мс). Так сцену можно снять кадр за кадром
CLOCK = """()=>{let t=performance.now(),Q=[],T=[],id=1;window.requestAnimationFrame=f=>{Q.push(f);return id++};
const rs=window.setTimeout;window.setTimeout=(f,ms)=>{const i=id++;T.push([i,t+(ms||0),f]);return i};
window.clearTimeout=i=>{T=T.filter(x=>x[0]!==i)};performance.now=()=>t;
window.__step=async ms=>{t+=ms;const d=T.filter(x=>x[1]<=t);T=T.filter(x=>x[1]>t);d.forEach(x=>x[2]());const q=Q;Q=[];q.forEach(f=>f(t));await new Promise(r=>rs(r,0))};
Math.random=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(91)}"""


async def until(page, js, tries=700):
    for _ in range(tries):
        if await page.evaluate('async()=>{await __step(5);return !!(' + js + ')}'): return
        await page.wait_for_timeout(100)
    raise RuntimeError('не дождались: ' + js)


def report(name, errors):
    print(('ОШИБКИ' if errors else 'OK    '), name)
    for e in list(dict.fromkeys(errors))[:12]: print('   ', e)
    return not errors


def run(main):
    ok = asyncio.run(main())
    sys.exit(0 if ok else 1)
