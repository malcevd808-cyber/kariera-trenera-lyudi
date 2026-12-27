import subprocess, zipfile, os, sys
N=sys.argv[1]; R='/home/claude/kariera-trenera-lyudi'; B='7cf944a'
g=lambda *a: subprocess.run(['git','-C',R,*a],capture_output=True,text=True,check=True).stdout.split('\n')
ch=[l.split('\t') for l in g('diff','--name-status','--no-renames',B,'--','game','tests','docs','tools') if l]
new=[p for s,p in ch if s in 'AM' and not p.startswith('game/dist')]; dele=[p for s,p in ch if s=='D']
new+=['art/lyudi/'+f for f in sorted(os.listdir(R+'/art/lyudi')) if f.endswith(('.py','.c'))]
os.makedirs(R+'/sdacha',exist_ok=True); out=f'{R}/sdacha/lyudi-{N}.zip'
if os.path.exists(out): os.remove(out)
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
    for p in new: z.write(f'{R}/{p}',p)
    z.writestr('UDALIT.txt','\n'.join(dele)+'\n')
    for f in sorted(os.listdir('/tmp/k/kadry')): z.write('/tmp/k/kadry/'+f,'kadry/'+f)
print(out,round(os.path.getsize(out)/1e6,2),'МБ','новых и изменённых',len(new),'удалить',len(dele)); print('\n'.join(new))
