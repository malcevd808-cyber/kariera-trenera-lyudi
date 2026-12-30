await trxLib(); let n=0; while(!userFx()&&n++<60){endDay();G.cer=null}
lab.log('матч',!!userFx(),'планшет',!!TBL());
const nodes={}; const q0=document.querySelector; document.querySelector=s=>/^#\w+$/.test(s)?(nodes[s]=nodes[s]||document.createElement('div')):null;
TK3.on=()=>true; window.__f=TK3.loop; TK3.loop=()=>{}; const op=TK3.open||TK3.go||TK3.start; lab.log(Object.keys(TK3).join(' '));
SET.tk=1;SET.p3=1;TKS.f=null;
const pr=(TK3.load).call(TK3); await pr; for(let i=0;i<100&&!TK3.S;i++)await lab.W(100);
await lab.W(500);
const S=TK3.S; const M={}; S.s.traverse(o=>{if(o.isMesh&&o.visible){const w=o.isInstancedMesh?'inst':o.isSkinnedMesh?'man:'+(o.material.name||''):o.name||'room';const g=o.geometry;M[w]=(M[w]||0)+Math.round((g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1))}}); lab.log(M);
const R=[];for(const u of [0,.14,.28,.42,.56,.7,.84,1]){const to=u*S.len;let g=0;while(S.t<to-1e-3&&g++<400){const d=Math.min(.05,to-S.t),r=S.r.render;S.fr=1;if(S.t+d<to-1e-3)S.r.render=()=>{};S.render(d);S.r.render=r} R.push([S.r.info.render.calls,S.r.info.render.triangles]); if(u===.28||u===.56)await lab.save('tk'+u*100,S.r.domElement)}
lab.log(R.map(x=>x.join('/')).join('  '),'предел 280000, самое большое',Math.max(...R.map(x=>x[1])));
{const L=[];S.s.traverse(o=>{if(o.isMesh&&o.name==='strand')L.push(o.geometry.index.count/3+(o.castShadow?'т':''))});lab.log(L.join(' '));let sh=0;S.s.traverse(o=>{if(o.isMesh&&o.visible&&o.castShadow){const g=o.geometry;sh+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});lab.log('тень',sh);}
