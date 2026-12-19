import * as T from 'three';
import {TEAMS} from './teams';
import {getTrack,TRACK_IDS,Track} from './tracks';
import {buildCar,Car} from './carBuilder';
import {step,CarState,MAX} from './physics';
import {NullNet,NetSync} from './netSync';
const $=(i:string)=>document.getElementById(i) as any;
const net:NetSync=new NullNet();
const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'});
document.body.prepend(renderer.domElement);
const scene=new T.Scene(),cam=new T.PerspectiveCamera(65,1,0.5,1800),HOR=0xf2a25c;
scene.fog=new T.Fog(HOR,250,1200);
const sky=(()=>{const g=new T.SphereGeometry(1500,16,12),p=g.attributes.position,col:number[]=[],top=new T.Color(0x23305e),mid=new T.Color(0xd9645a),hor=new T.Color(HOR),c=new T.Color();
 for(let i=0;i<p.count;i++){const y=p.getY(i)/1500;if(y<0.3)c.copy(hor).lerp(mid,Math.max(y,0)/0.3);else c.copy(mid).lerp(top,Math.min((y-0.3)/0.5,1));col.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));
 const m=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,fog:false,depthWrite:false}));m.renderOrder=-1;scene.add(m);return m})();
scene.add(new T.HemisphereLight(0xffd9b0,0x445533,1.2));
const sun=new T.DirectionalLight(0xffb070,1.3);sun.position.set(-1,0.5,0.3);scene.add(sun);
const shadow=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d')!,gr=x.createRadialGradient(32,32,2,32,32,32);
 gr.addColorStop(0,'rgba(0,0,0,.6)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
 const m=new T.Mesh(new T.PlaneGeometry(3,5.4).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));m.position.y=0.04;return m})();
let quality='low';
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='low'?1:1.25));renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
// menü
TEAMS.forEach(t=>$('team').add(new Option(t.name,t.id)));
TRACK_IDS.forEach(([id,n])=>$('track').add(new Option(n,id)));
const h=new URLSearchParams(location.hash.slice(1));
if(h.get('track'))$('track').value=h.get('track');if(h.get('seed'))$('seed').value=h.get('seed');
$('go').onclick=()=>start();
$('rnd').onclick=()=>{$('track').value='random';$('seed').value=String(1+Math.floor(Math.random()*999999));start()};
const keys:Record<string,boolean>={};
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='Escape'){running=false;$('menu').style.display='flex';$('hud').style.display='none'}if(e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>keys[e.code]=false);
// állapot
let track:Track|null=null,car:Car|null=null,st:CarState,running=false,started=false,idx=0,total=0,laps=0,lapStart=0,best=0,lastLap=0,dist=0;
const fmt=(ms:number)=>{const m=Math.floor(ms/60000),s=(ms%60000)/1000;return m+':'+(s<10?'0':'')+s.toFixed(2)};
function dispose(o:T.Object3D){o.traverse(c=>{const m=c as T.Mesh;if(m.geometry)m.geometry.dispose()});scene.remove(o)}
function start(){
 if(track)dispose(track.group);if(car)dispose(car.group);
 if($('track').value==='random'&&!$('seed').value)$('seed').value=String(1+Math.floor(Math.random()*999999));
 const seed=+$('seed').value||1;
 track=getTrack($('track').value,seed);scene.add(track.group);
 car=buildCar(TEAMS[$('team').selectedIndex]);scene.add(car.group,shadow);
 const t0=track.tan[0];st={x:track.pts[0].x,z:track.pts[0].z,h:Math.atan2(t0.x,t0.z),vx:0,vz:0,steer:0};
 idx=0;total=0;laps=0;best=0;lastLap=0;started=false;quality=$('q').value;resize();
 location.hash=`track=${$('track').value}&seed=${seed}`;net.join(String(seed),TEAMS[$('team').selectedIndex].id);
 $('menu').style.display='none';$('hud').style.display='block';running=true;}
function locate(){const P=track!.pts,N=track!.N;let b=1e12,bi=idx;
 for(let o=-15;o<=15;o++){const j=(idx+o+N)%N,dx=st.x-P[j].x,dz=st.z-P[j].z,d=dx*dx+dz*dz;if(d<b){b=d;bi=j}}
 let dl=bi-idx;if(dl>N/2)dl-=N;if(dl<-N/2)dl+=N;total+=dl;idx=bi;dist=Math.sqrt(b);}
function update(dt:number,now:number){
 const k=(a:string,b:string)=>keys[a]||keys[b]?1:0;
 const inp={t:k('KeyW','ArrowUp'),b:k('KeyS','ArrowDown')||(keys.Space?1:0),s:k('KeyA','ArrowLeft')-k('KeyD','ArrowRight')};
 if(!started&&inp.t){started=true;lapStart=now}
 locate();const T_=track!,C=car!,w=T_.width/2;
 step(st,inp,dt,dist>w+1.3);
 const lim=w+7;if(dist>lim){const c=T_.pts[idx],kk=lim/dist;st.x=c.x+(st.x-c.x)*kk;st.z=c.z+(st.z-c.z)*kk;st.vx*=0.7;st.vz*=0.7}
 if(started&&total>=(laps+1)*T_.N){laps++;lastLap=now-lapStart;lapStart=now;if(!best||lastLap<best)best=lastLap}
 const sh=Math.sin(st.h),ch=Math.cos(st.h),f=st.vx*sh+st.vz*ch;
 C.group.position.set(st.x,0,st.z);C.group.rotation.y=st.h;shadow.position.set(st.x,0.04,st.z);shadow.rotation.y=st.h;
 C.wheels.forEach(m=>m.rotation.x-=f*dt/0.34);C.fronts.forEach(p=>p.rotation.y=st.steer);
 C.brake.color.setHex(inp.b?0xff0000:0x440000);
 const tx=st.x-sh*9,tz=st.z-ch*9,a=1-Math.exp(-6*dt);
 cam.position.x+=(tx-cam.position.x)*a;cam.position.z+=(tz-cam.position.z)*a;cam.position.y=3.6;
 cam.lookAt(st.x+sh*6,1,st.z+ch*6);sky.position.copy(cam.position);
 net.sendState({x:st.x,z:st.z,h:st.h,v:f});
 const sec=Math.floor((((total%T_.N)+T_.N)%T_.N)/(T_.N/3))+1;
 $('spd').textContent=Math.round(Math.abs(f)*3.6)+' km/h';$('gear').textContent=f<-1?'R':'G'+Math.min(8,1+Math.floor(Math.max(f,0)/(MAX/8)));
 $('lap').textContent=`Kör ${laps+1}: ${started?fmt(now-lapStart):'-'}  (előző: ${lastLap?fmt(lastLap):'-'})`;
 $('best').textContent='Legjobb: '+(best?fmt(best):'-');$('sec').textContent=`${T_.name} · Szektor ${sec}`+(dist>w+1.3?' · pályán kívül!':'');}
let last=performance.now(),fT=0,fN=0;
function loop(now:number){requestAnimationFrame(loop);const dt=Math.min((now-last)/1000,0.05);last=now;
 fN++;fT+=dt;if(fT>0.5){$('fps').textContent=Math.round(fN/fT)+' FPS';fN=0;fT=0}
 if(running&&track)update(dt,now);renderer.render(scene,cam)}
requestAnimationFrame(loop);
