export interface CarState{x:number;z:number;h:number;vx:number;vz:number;steer:number}
export interface Input{t:number;b:number;s:number} // s: +1 bal, -1 jobb
export const MAX=90;
export function step(c:CarState,i:Input,dt:number,off:boolean){
 let f=c.vx*Math.sin(c.h)+c.vz*Math.cos(c.h);
 const ms=0.5/(1+Math.abs(f)*0.06);
 c.steer+=(i.s*ms-c.steer)*Math.min(1,dt*(i.s?8:5)); // visszatérítés
 c.h+=c.steer*f/6*dt;
 const sh=Math.sin(c.h),ch=Math.cos(c.h);
 f=c.vx*sh+c.vz*ch; let l=c.vx*ch-c.vz*sh;
 const maxF=off?35:MAX;
 let a=i.t*30*Math.max(0,1-f/maxF)-0.0015*f*Math.abs(f)-(i.t?0:2*Math.sign(f));
 if(i.b)a+=f>1?-65:-12;
 f+=a*dt; if(off&&f>maxF)f-=(f-maxF)*3*dt; f=Math.max(f,-15);
 l*=Math.exp(-(off?1.8:(i.b&&f>20?4:5.5))*dt);
 c.vx=f*sh+l*ch; c.vz=f*ch-l*sh;
 c.x+=c.vx*dt; c.z+=c.vz*dt;}
