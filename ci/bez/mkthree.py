import re,glob
s=open('/home/claude/kariera-trenera-lyudi/game/src/trx.js').read()
i=s.find('attribute vec3 p0;varying vec3 vP'); i=s.rfind(';var ',0,i)+1
# внутри может быть несколько объявлений: ищем начало модуля press (H=1.52)
j=s.rfind('1.52',0,i+400); a=s.rfind('var ',0,j)
print(a,i,repr(s[a:a+160]))
lib=s[len('(()=>{'):a]
used=set(re.findall(r'\bT\.([A-Za-z0-9_]+)'," ".join(open(f).read() for f in glob.glob('/home/claude/kariera-trenera-lyudi/game/lib3/*.js'))))-{'a','rgb'}
const=dict(SrcAlphaFactor=204,CustomBlending=5,OneFactor=201,ZeroFactor=200,OneMinusSrcAlphaFactor=205,DoubleSide=2,BackSide=1,FrontSide=0,SRGBColorSpace='srgb',RepeatWrapping=1000,ClampToEdgeWrapping=1001,MirroredRepeatWrapping=1002,AdditiveBlending=2,LinearMipmapLinearFilter=1008,LinearFilter=1006,NearestFilter=1003,PCFSoftShadowMap=2,PCFShadowMap=1,ACESFilmicToneMapping=4,NoToneMapping=0,RGBAFormat=1023,RGBADepthPacking=3201,IncrementStencilOp=34055,FloatType=1015,HalfFloatType=1016,EqualStencilFunc=514,NoColorSpace='',LinearSRGBColorSpace='srgb-linear',UnsignedByteType=1009,StaticDrawUsage=35044,DynamicDrawUsage=35048)
m={}
def cls_at(pos):
    # имя класса, внутри которого стоит pos: последнее "NAME=class" / "class NAME" перед pos
    L=[x for x in re.finditer(r'(?:([\w$]+)=class(?:\s+([\w$]+))?(?:\s+extends\s+[\w$.]+)?\{|class\s+([\w$]+)(?:\s+extends\s+[\w$.]+)?\{)',lib[:pos])]
    x=L[-1]; return x.group(1) or x.group(3)
for n in sorted(used):
    if n in const: continue
    c=None
    for p in (r'this\.type="%s"'%n, r'this\.is%s=!0'%n):
        k=re.search(p,lib)
        if k: c=cls_at(k.start()); break
    if not c:
        k=re.search(r'([\w$]+)\.prototype\.is%s=!0;var ([\w$]+)=\1'%n,lib) or re.search(r'([\w$]+)\.prototype\.is%s=!0'%n,lib)
        if k: c=k.group(2) if k.lastindex==2 else k.group(1)
    m[n]=c
print({k:v for k,v in m.items() if v}); print('нет:',[k for k,v in m.items() if not v])
open('lib.js','w').write(lib)
def find(p):
    k=re.search(p,lib); return cls_at(k.start()) if k else None
m['Skeleton']='Ti'; m['LoadingManager']=find(r'this\.itemStart=function')
k=re.search(r'([\w$]+)=class extends yt\{constructor\(\w+,\w+,\w+\)\{super\(new Float32Array',lib); m['Float32BufferAttribute']=k.group(1) if k else None
m['PMREMGenerator']=find(r'this\._lodMax=')
b={}
b['GLTFLoader']=find(r'setMeshoptDecoder\(\w+\)\{return'); b['DRACOLoader']=find(r'setDecoderPath\('); b['FBXLoader']=find(r'THREE\.FBXLoader: Unknown format'); b['OBJLoader']=find(r'THREE\.OBJLoader: Unexpected line'); b['STLLoader']=find(r"THREE\.STLLoader: Something")
b['MTLLoader']=find(r'setMaterialOptions\(')
k=re.search(r'function ([\w$]+)\(r,t=!1\)\{[^}]{0,400}',lib); 
i=lib.find('.mergeGeometries() failed'); f=[x for x in re.finditer(r'function ([\w$]+)\(',lib[:i])][-1]; b['mergeGeometries']=f.group(1)
i=[x for x in re.finditer(r'toNonIndexed\(\)',lib)]; 
for x in i: print('nonidx',lib[max(0,x.start()-260):x.start()+60])
i=lib.find('ready:'); print('mesh',[ (lib[max(0,x.start()-200):x.start()+60]) for x in re.finditer(r'decodeGltfBuffer:',lib)][:2])
print({k:m[k] for k in ['Skeleton','LoadingManager','Float32BufferAttribute','PMREMGenerator']},b)
import json; json.dump([m,b,const],open('names.json','w'))
m['PMREMGenerator']=find(r'fromScene\(\w'); b['toCreasedNormals']='Qg'
i=lib.find('decodeGltfBuffer:'); 
k=[x for x in re.finditer(r'(?:var |,|;)([\w$]+)=\(?function\(\)\{',lib[:i])]; print('меш', lib[k[-1].start():k[-1].start()+80]); b['MeshoptDecoder']=k[-1].group(1)
print(m['PMREMGenerator'],b)
out=lib.rstrip().rstrip(';')+';\n'
out+='export {'+','.join(f'{v} as {k}' for k,v in {**m,**b}.items())+'};\n'+''.join(f'export const {k}={json.dumps(v)};\n' for k,v in const.items())
open('three.js','w').write(out)
