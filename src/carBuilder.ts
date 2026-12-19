import * as T from 'three';
import {Team} from './teams';
export interface Car{group:T.Group;fronts:T.Group[];wheels:T.Mesh[];brake:T.MeshBasicMaterial}
const wGeo=(w:number)=>new T.CylinderGeometry(0.34,0.34,w,12).rotateZ(Math.PI/2);
export function buildCar(t:Team):Car{
 const g=new T.Group(),L=(c:number)=>new T.MeshLambertMaterial({color:c});
 const p=L(t.primary),s=L(t.secondary),k=L(0x151515);
 const box=(w:number,h:number,l:number,m:T.Material,x:number,y:number,z:number)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,l),m);o.position.set(x,y,z);g.add(o);return o};
 box(0.8,0.45,3.0,p,0,0.45,-0.1); box(0.45,0.25,1.9,p,0,0.36,2.3); box(1.6,0.38,1.5,p,0,0.4,-0.2);
 box(2.1,0.07,0.55,s,0,0.14,3.25); box(0.06,0.25,0.55,s,1.05,0.2,3.25); box(0.06,0.25,0.55,s,-1.05,0.2,3.25);
 box(1.6,0.08,0.5,s,0,1.15,-2.1); box(0.06,0.5,0.55,s,0.8,1.0,-2.1); box(0.06,0.5,0.55,s,-0.8,1.0,-2.1); box(0.1,0.55,0.1,k,0,0.8,-2.0);
 const halo=new T.Mesh(new T.TorusGeometry(0.3,0.04,6,10,Math.PI),k);halo.position.set(0,0.72,0.5);g.add(halo);
 const hel=new T.Mesh(new T.SphereGeometry(0.17,8,6),L(t.secondary));hel.position.set(0,0.78,0.3);g.add(hel);
 // rajtszám az motorfedélen
 const cv=document.createElement('canvas');cv.width=cv.height=64;const x=cv.getContext('2d')!;
 x.fillStyle='#'+t.numColor.toString(16).padStart(6,'0');x.font='bold 44px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(t.num),32,34);
 const num=new T.Mesh(new T.PlaneGeometry(0.7,0.7),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true}));
 num.rotation.set(-Math.PI/2,0,Math.PI);num.position.set(0,0.69,-0.9);g.add(num);
 const brake=new T.MeshBasicMaterial({color:0x440000});box(0.35,0.1,0.05,brake,0,0.7,-1.62);
 const fronts:T.Group[]=[],wheels:T.Mesh[]=[],fg=wGeo(0.4),rg=wGeo(0.55);
 for(const [sx,z,fr] of [[1,1.7,1],[-1,1.7,1],[1,-1.6,0],[-1,-1.6,0]] as const){
  const piv=new T.Group();piv.position.set(sx*1.0,0.34,z);
  const m=new T.Mesh(fr?fg:rg,k);piv.add(m);g.add(piv);wheels.push(m);if(fr)fronts.push(piv);}
 return {group:g,fronts,wheels,brake};}
