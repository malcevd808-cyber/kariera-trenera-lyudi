"""Все проверки подряд. Перед запуском соберите игру: npm run web"""
import os, subprocess, sys, time
D = os.path.dirname(os.path.abspath(__file__)); bad = []
# vid сверяет новый вид со старым по файлу vid_old.json. Он остался на компьютере владельца, без него меряем только скорость
if not os.path.exists(os.path.join(D, 'vid_old.json')): os.environ['ONLY'] = 'speed'
for t in ('imena', 'screens', 'vid', 'season', 'faces', 'media', 'deals', 'feed', 'preseason', 'kabinet', 'clicks', 'scenes', 'gala', 'klub', 'sborn', 'telefon', 'muzey', 'centr', 'taktika3', 'styk', 'pole3', 'oblik', 'forma', 'skorost'):
    t0 = time.time(); print(f'--- {t}', flush=True)
    if subprocess.run([sys.executable, os.path.join(D, t + '.py')]).returncode: bad.append(t)
    print(f'    {time.time() - t0:.0f} с', flush=True)
print('\nВСЁ ПРОШЛО' if not bad else '\nНЕ ПРОШЛИ: ' + ', '.join(bad)); sys.exit(bool(bad))
