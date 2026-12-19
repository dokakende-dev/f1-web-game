import * as T from 'three';
export interface Track{name:string;width:number;N:number;pts:T.Vector3[];tan:T.Vector3[];group:T.Group}
interface Def{name:string;w:number;p:number[][]}
const DEFS:Record<string,Def>={
silverstone:{name:'Silverstone',w:14,p:[[0,0],[250,0],[330,-60],[300,-160],[200,-200],[230,-290],[120,-340],[0,-300],[-60,-220],[-180,-250],[-280,-170],[-250,-60],[-120,-30]]},
hungaroring:{name:'Hungaroring',w:12,p:[[0,0],[180,0],[260,-50],[240,-130],[140,-140],[100,-200],[170,-270],[80,-330],[-40,-300],[-30,-220],[-130,-190],[-200,-110],[-120,-50]]},
monaco:{name:'Monaco',w:10,p:[[0,0],[140,0],[190,-40],[170,-100],[100,-110],[90,-170],[150,-210],[120,-270],[20,-250],[-40,-190],[-110,-200],[-150,-120],[-90,-50]]}};
export const TRACK_IDS=[['silverstone','Silverstone'],['hungaroring','Hungaroring'],['monaco','Monaco'],['random','🎲 Random pálya']];
function rng(s:number){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/** Csillag-alakú (sugár = f(szög)) zárt görbe -> garantáltan önmetszés-mentes. */
export function randomDef(seed:number):Def{
 const r=rng(seed),R=230+r()*70,n=28,H=[2,3,4,5].map(k=>({k,a:0.35/k*(0.4+0.6*r()),ph:r()*6.283}));
 const p:number[][]=[];
 for(let i=0;i<n;i++){const th=i/n*6.283185,rad=R*(1+H.reduce((s,h)=>s+h.a*Math.cos(h.k*th+h.ph),0));p.push([Math.cos(th)*rad*1.25,Math.sin(th)*rad]);}
 return {name:'Random #'+seed,w:13,p};}
function ribbon(P:T.Vector3[],tan:T.Vector3[],o0:number,o1:number,y:number,col?:(i:number)=>T.Color){
 const N=P.length,pos:number[]=[],c:number[]=[],ix:number[]=[];
 for(let i=0;i<N;i++){const nx=-tan[i].z,nz=tan[i].x;
  pos.push(P[i].x+nx*o0,y,P[i].z+nz*o0,P[i].x+nx*o1,y,P[i].z+nz*o1);
  if(col){const k=col(i);c.push(k.r,k.g,k.b,k.r,k.g,k.b)}
  const a=2*i,b=2*((i+1)%N);ix.push(a,a+1,b,a+1,b+1,b);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 if(col)g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);return g;}
function wall(P:T.Vector3[],tan:T.Vector3[],o:number){
 const N=P.length,pos:number[]=[],ix:number[]=[];
 for(let i=0;i<N;i++){const nx=-tan[i].z*o,nz=tan[i].x*o;
  pos.push(P[i].x+nx,0,P[i].z+nz,P[i].x+nx,1.1,P[i].z+nz);const a=2*i,b=2*((i+1)%N);ix.push(a,a+1,b,a+1,b+1,b);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ix);return g;}
export function getTrack(id:string,seed:number):Track{
 const d=id==='random'?randomDef(seed):DEFS[id];
 const curve=new T.CatmullRomCurve3(d.p.map(([x,z])=>new T.Vector3(x,0,z)),true,'centripetal');
 const N=Math.ceil(curve.getLength()/4),P=curve.getSpacedPoints(N).slice(0,N);
 const tan=P.map((_,i)=>P[(i+1)%N].clone().sub(P[(i-1+N)%N]).normalize());
 const g=new T.Group(),B=(c:number,ex:T.MeshBasicMaterialParameters={})=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,...ex}),w=d.w/2;
 const ground=new T.Mesh(new T.PlaneGeometry(4000,4000).rotateX(-Math.PI/2),B(0x4f6b3a));ground.position.y=-0.05;g.add(ground);
 g.add(new T.Mesh(ribbon(P,tan,-w,w,0.01),B(0x3a3a40)));
 const kc=(i:number)=>new T.Color(Math.floor(i/2)%2?0xd01010:0xffffff),km=B(0xffffff,{vertexColors:true});
 g.add(new T.Mesh(ribbon(P,tan,w,w+1.3,0.02,kc),km),new T.Mesh(ribbon(P,tan,-w,-w-1.3,0.02,kc),km));
 const wm=B(0xcfcfd6);g.add(new T.Mesh(wall(P,tan,w+7),wm),new T.Mesh(wall(P,tan,-w-7),wm));
 // rajtvonal + szektorvonalak (vizuális ellenőrzőpontok: 0, 1/3, 2/3)
 [0,1/3,2/3].forEach((f,k)=>{const i=Math.floor(N*f),m=new T.Mesh(new T.PlaneGeometry(d.w,k?0.6:2).rotateX(-Math.PI/2),B(k?0xffd400:0xffffff));
  m.position.set(P[i].x,0.03,P[i].z);m.rotation.y=Math.atan2(tan[i].x,tan[i].z);g.add(m);});
 return {name:d.name,width:d.w,N,pts:P,tan,group:g};}
