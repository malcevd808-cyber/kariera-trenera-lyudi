from PIL import Image, ImageDraw, ImageFont
import os, glob
O='/tmp/k/o/'; D='/tmp/k/kadry'; os.makedirs(D, exist_ok=True)
FF=[f for f in glob.glob('/usr/share/fonts/**/*.ttf', recursive=True) if 'DejaVuSans.ttf' in f or 'LiberationSans-Regular' in f]
F=lambda s: ImageFont.truetype(FF[0], s) if FF else ImageFont.load_default()
op=lambda p: Image.open(O+p).convert('RGB')
def col(items, w):  # друг под другом
    ims=[(t, i.resize((w, round(i.height*w/i.width)), Image.LANCZOS)) for t,i in items]
    H=sum(i.height+34 for _,i in ims); W=Image.new('RGB',(w,H),'#11151d'); y=0; d=ImageDraw.Draw(W)
    for t,i in ims: d.text((10,y+6),t,fill='#fff',font=F(20)); W.paste(i,(0,y+34)); y+=i.height+34
    return W
def row(ims, gap=16):
    W=Image.new('RGB',(sum(i.width for i in ims)+gap*(len(ims)-1),max(i.height for i in ims)),'#11151d'); x=0
    for i in ims: W.paste(i,(x,0)); x+=i.width+gap
    return W
def save(im,n): im.save(f'{D}/{n}.jpg',quality=86,optimize=True,progressive=True); print(n,im.size,os.path.getsize(f'{D}/{n}.jpg')//1024,'КБ')
def cells(im,n,cols,z):  # первые n клеток, переложенные в cols колонок
    C=im.width//z; W=Image.new('RGB',(cols*z,-(-n//cols)*z),'#2b3140')
    for i in range(n): W.paste(im.crop((i%C*z,i//C*z,i%C*z+z,i//C*z+z)),(i%cols*z,i//cols*z))
    return W
def L0():
    a=[]
    for v in ('old','lab'):
        t='БЫЛО' if v=='old' else 'СТАЛО'; k=op(f'{v}-proba/krupno.jpg'); b=op(f'{v}-baza/krupno.jpg'); m=op(f'{v}-match/krupno.jpg')
        c=row([op(f'{v}-proba/kartochka-{n}.jpg').crop((0,0,1280,800)).resize((640,400)) for n in ('svetlyy','temnyy','lyseyushchiy')],8)
        a.append(col([(t+': крупно, три придуманных человека',k),('карточка игрока',c),('раздевалка и поле базы, крупно',b.crop((0,0,1680,840))),('матч, крупно, первые восемь',m.crop((0,0,1680,840))),('матч, телекамера',op(f'{v}-match/tv.jpg'))],1000))
    save(row(a),'L0')
def L1():
    a=[]
    for v in ('old','lab'):
        t='БЫЛО' if v=='old' else 'СТАЛО'; m=op(f'{v}-match/krupno.jpg')
        a.append(col([(t+': 16 разных основ',cells(op(f'{v}-prich+lic/lic.jpg'),16,4,250)),('матч, шестнадцать человек',m)],1000))
    s=row(a); mm=op('lab-prich+mim/mim.jpg'); ly=op('lab-lyudi/lyudi.jpg')
    save(col([('',s),('шесть выражений (раньше их не было)',mm),('новые головы тренеров, журналистов, врачей, гостей',ly)],2016),'L1')
def L2():
    a=[]
    for v in ('old','lab'):
        t='БЫЛО' if v=='old' else 'СТАЛО'
        a.append(col([(t+': причёски 0–22',cells(op(f'{v}-prich+vol/vol.jpg'),23,4,250)),('бороды 0–7, светлая и тёмная кожа',cells(op(f'{v}-prich+bor/bor.jpg'),16,4,250))],1000))
    save(row(a),'L2')
import sys
for n in sys.argv[1:]: globals()[n]()
