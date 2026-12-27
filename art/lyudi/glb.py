import json,numpy as np
T={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}
class G:
    def __init__(s,name,d='/tmp/k/o/dump/dump/'):
        s.j=json.load(open(d+name+'.json')); s.b=open(d+name+'.bin','rb').read()
    def acc(s,i,raw=0):
        a=s.j['accessors'][i]; t=np.dtype(T[a['t']]); x=np.frombuffer(s.b,t,a['count']*a['n'],a['o']).reshape(a['count'],a['n'])
        if raw or not a['norm']: return x.astype('f8') if not raw else x
        return np.maximum(x/np.iinfo(t).max,-1)
def quat(q):
    x,y,z,w=q
    return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def world(g):
    N=g.j['nodes']; W=[None]*len(N); par={c:i for i,n in enumerate(N) for c in n.get('children',[])}
    def f(i):
        if W[i] is None:
            n=N[i]; M=np.eye(4)
            if 'matrix' in n: M=np.array(n['matrix']).reshape(4,4).T
            else:
                M[:3,:3]=quat(n.get('rotation',[0,0,0,1]))*np.array(n.get('scale',[1,1,1])); M[:3,3]=n.get('translation',[0,0,0])
            W[i]=f(par[i])@M if i in par else M
        return W[i]
    return [f(i) for i in range(len(N))]
def bind(n):
    """точки модели в см в позе привязки: {материал: (V,I,UV,joints(names),weights)}"""
    g=G(n); W=world(g); s=g.j['skins'][0]; ib=g.acc(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    nm=[g.j['nodes'][j]['name'] for j in s['joints']]; M=np.array([W[j]@ib[k] for k,j in enumerate(s['joints'])]); o={}
    for nd in g.j['nodes']:
        if 'mesh' not in nd: continue
        for p in g.j['meshes'][nd['mesh']]['primitives']:
            a=p['attributes']; P=g.acc(a['POSITION']); J=g.acc(a['JOINTS_0'],1).astype(int); w=g.acc(a['WEIGHTS_0']); w=w/w.sum(1,keepdims=True)
            H=np.c_[P,np.ones(len(P))]; X=np.einsum('nk,nkij,nj->ni',w,M[J],H)[:,:3]
            o[g.j['materials'][p['material']]['name']]=(X,g.acc(p['indices'],1).reshape(-1,3).astype(int),g.acc(a['TEXCOORD_0']),J,w)
    return o,nm
