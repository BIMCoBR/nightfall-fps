'use strict';
let renderer,world,camera,env,guns,proto,p,game,state='menu',lastTime=0,modeQ=-1,nav,keys={},pool=[],fx=[],bullets=[],traces=[],holes=[],bots=[],supplies=[],touchMode=false,lockPending=false;
const mouse={shoot:false,aim:false,joyX:0,joyY:0},ink=$('indicators').getContext('2d');
const specs=[{name:'VK-4',capacity:30,rate:.096,damage:37,reload:1.75},{name:'K-12',capacity:12,rate:.223,damage:49,reload:1.19},{name:'SP-8',capacity:8,rate:.76,damage:24,reload:.51}];
const stepTo=(a,b,r,dt)=>mix(a,b,1-Math.exp(-dt*r)),angle=x=>Math.atan2(Math.sin(x),Math.cos(x)),flatDist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const WAVE=[4,6,8];
const halls=[];
let currentMap=-1;
const levelConfig=[
 {gate:'TOR 07',kits:[[-11,6.6],[11.3,-7.2],[11,16.3],[-7.6,-11.9]]},
 {gate:'AUSGANG 03',kits:[[-14.3,11.38],[12.6,6.4],[-14,-15.86],[10.63,-15.1]]}
];
function switchMap(){
 currentMap=stageMap();
 if(!halls[currentMap]){
  const scene=new T.Scene(),map=environment(scene,!!currentMap);
  if(!renderer.extensions.has('EXT_color_buffer_float')&&!renderer.extensions.has('EXT_color_buffer_half_float'))map.mirror.texture.type=T.UnsignedByteType;
  map.rescue=makeRescue(scene,!!currentMap);
  halls[currentMap]={scene,map}
 }
 const level=halls[currentMap];world=level.scene;env=level.map;
 for(const o of pool)world.add(o.root,o.shade);
 for(const f of [...traces,...fx])world.add(f.o);
 for(const h of holes)world.add(h);
 supplies.forEach((g,i)=>{const [x,z]=levelConfig[currentMap].kits[i];g.position.set(x,0,z);world.add(g)});
 nav=makeNav();resize()
}
function resize(){
 if(!renderer)return;
 const w=innerWidth,h=innerHeight,ratio=Math.min([.82,1.08,1.55][cfg.quality],Math.sqrt([990000,2150000,4000000][cfg.quality]/(w*h)),devicePixelRatio);
 renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 const scale=cfg.quality===2?.7:.46;
 env.mirror.setSize(Math.max(1,Math.round(w*scale*ratio)),Math.max(1,Math.round(h*scale*ratio)));
 $('indicators').width=w;$('indicators').height=h;
 renderer.shadowMap.enabled=cfg.quality>0;env.moon.shadow.needsUpdate=true;
 modeQ=cfg.quality
}
window.addEventListener('resize',resize);
let fxChip,fxSpark;
function build(){
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});
 renderer.autoClear=false;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 $('world').appendChild(renderer.domElement);
 camera=new T.PerspectiveCamera(cfg.fov,1,.04,230);camera.rotation.order='YXZ';
 initMaps();switchMap();
 guns=arsenal();proto=soldierTemplate();
 for(let i=0;i<8;i++){const o=soldier(world,proto);o.root.visible=o.shade.visible=false;pool.push(o)}
 for(let [x,z] of [[-11,6.6],[11.3,-7.2],[11,16.3],[-7.6,-11.9]]){
  const g=group(world,x,0,z),m=solid(0x2e4542),l=unlit(0x87ffcc);
  rounded(g,m,0,.24,0,.76,.45,.53,.034);box(g,l,0,.43,0,.78,.024,.53);
  for(const s of [-1,1]){box(g,l,0,.25,.268*s,.23,.076,.02);box(g,l,0,.25,.268*s,.076,.23,.02)}
  box(g,l,0,.47,0,.29,.02,.081);box(g,l,0,.47,0,.081,.02,.29);
  glow(g,0,.51,0,0x33ffb1,1.1,.69);
  supplies.push(g)
 }
 const bulletMat=unlit(0xffc06d,{transparent:true,opacity:.8,blending:T.AdditiveBlending,depthWrite:false});
 for(let i=0;i<18;i++){const o=box(world,bulletMat,0,-10,0,1,1,1);o.visible=false;traces.push({o,life:0})}
 const spark=unlit(new T.Color(5,1.36,.21)),brass=solid(0xbd8b40,.29,.56),chip=unlit(0x554737);
 fxChip=chip;fxSpark=spark;
 for(let i=0;i<116;i++){
  const shell=i>=100;
  const o=shell?cylinder(world,brass,0,0,0,.009,.04,7):box(world,i%4?spark:chip,0,0,0,.013,.013,.052);
  o.visible=false;fx.push({o,shell,v:V(),life:0})
 }
 const scar=canvasMap(128,128,k=>{
  k.translate(64,64);
  const halo=k.createRadialGradient(0,0,12,0,0,64);
  halo.addColorStop(0,'#100d0ae6');halo.addColorStop(1,'#100d0a00');
  k.fillStyle=halo;k.fillRect(-64,-64,128,128);
  for(let i=0;i<80;i++){
   k.rotate(2.4);k.fillStyle=rand()<.4?'#b4aba2ab':'#302b26ce';
   k.fillRect(12+rand()*19,-1,rand()**3*23,1+rand()*5)
  }
  k.fillStyle='#080707';k.beginPath();k.arc(0,0,19,0,TAU);k.fill()
 });
 const holeMat=unlit(0xffffff,{map:scar,transparent:true,depthWrite:false,side:T.DoubleSide});
 for(let i=0;i<60;i++){let o=mesh(world,new T.PlaneGeometry(.116,.116),holeMat);o.visible=false;holes.push(o)}
 nav=makeNav();resize()
}
function canStand(x,z,r=.36){
 if(Math.max(Math.abs(x),Math.abs(z))>20.7-r)return false;
 return !env.obstacles.some(o=>x>o.l-r&&x<o.r+r&&z>o.t-r&&z<o.b+r)
}
function move(pos,dx,dz,r){
 for(const axis of ['x','z']){
  const d=axis==='x'?dx:dz;if(!d)continue;
  pos[axis]=clamp(pos[axis]+d,-20.69+r,20.69-r);
  for(const o of env.obstacles){
   if(pos===p?.pos&&o.h<=1.36&&pos.y>=o.h-.002)continue;
   if(pos.x<=o.l-r||pos.x>=o.r+r||pos.z<=o.t-r||pos.z>=o.b+r)continue;
   if(axis==='x')pos.x=d>0?o.l-r:o.r+r;else pos.z=d>0?o.t-r:o.b+r
  }
 }
}
// A distance field lets all opponents route around the same moving target.
function makeNav(){
 const N=83,len=N*N,walk=new Uint8Array(len),dist=new Int16Array(len),queue=new Int16Array(len);
 const at=(x,z)=>clamp(Math.round(x*2)+41,0,82)+N*clamp(Math.round(z*2)+41,0,82),X=i=>(i%N-41)*.5,Z=i=>((i/N|0)-41)*.5;
 const near=[1,-1,N,-N],all=[...near,N+1,N-1,-N+1,-N-1];
 for(let i=0;i<len;i++)walk[i]=canStand(X(i),Z(i),.38)?1:0;
 function cell(v){
  let j=at(v.x,v.z),best=Infinity,cell=j;
  if(walk[j])return j;
  for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){let i=j+a+b*N;if(!walk[i])continue;
   let d=(X(i)-v.x)**2+(Z(i)-v.z)**2;if(d<best){best=d;cell=i}
  }return cell
 }
 let prev=-1;
 function update(pos){
  const start=cell(pos);if(start===prev)return;prev=start;
  dist.fill(30000);dist[start]=0;queue[0]=start;
  let head=0,end=1;
  while(head<end){let j=queue[head++];for(let d of near)if(walk[j+d]&&dist[j+d]===30000){dist[j+d]=dist[j]+1;queue[end++]=j+d}}
 }
 function route(v){
  let id=cell(v),b=id;
  for(let d of all){
   if(!walk[id+d]||dist[id+d]>=dist[b])continue;
   if(Math.abs(d)!==1&&Math.abs(d)!==N&&(!walk[id+Math.sign(d)*N]||!walk[id+d-Math.sign(d)*N]))continue;
   b=id+d
  }
  return V(X(b)-v.x,0,Z(b)-v.z).normalize()
 }
 return {update,route}
}
function intersect(o,dir,l,r,t,b,h,bottom=0){
 const ix=1/(dir.x||1e-10),iy=1/(dir.y||1e-10),iz=1/(dir.z||1e-10);
 const x1=(l-o.x)*ix,x2=(r-o.x)*ix,z1=(t-o.z)*iz,z2=(b-o.z)*iz,y1=(bottom-o.y)*iy,y2=(h-o.y)*iy;
 let a=Math.max(0,Math.min(x1,x2),Math.min(y1,y2),Math.min(z1,z2));
 return a<=Math.min(Math.max(x1,x2),Math.max(y1,y2),Math.max(z1,z2))?a:Infinity
}
function rayLevel(o,dir,max=85){
 let distance=max,block=null;
 if(dir.y<0)distance=Math.min(max,-o.y/dir.y);
 for(const ob of env.obstacles){
  const d=intersect(o,dir,ob.l,ob.r,ob.t,ob.b,ob.h);
  if(d<distance){distance=d;block=ob}
 }
 return {distance,block}
}
function visible(a,b){
 const v=b.clone().sub(a),d=v.length();return rayLevel(a,v.normalize(),d).distance>=d-.015
}
function mark(pos,ob){
 if(!ob)return;
 const o=holes[game.decals++%holes.length];o.visible=true;
 const dx=Math.abs(Math.abs(pos.x-ob.x)-ob.w*.5),dz=Math.abs(Math.abs(pos.z-ob.z)-ob.d*.5);
 const n=Math.abs(pos.y-ob.h)<.001?V(0,1,0):dx<dz?V(Math.sign(pos.x-ob.x),0,0):V(0,0,Math.sign(pos.z-ob.z));
 o.position.copy(pos).addScaledVector(n,.013);o.quaternion.setFromUnitVectors(V(0,0,1),n);o.rotateZ(rand()*TAU);o.scale.setScalar(.78+rand()*.45)
}
function trace(a,b,width=.012){
 const f=traces[game.tracers++%traces.length];f.o.visible=true;f.life=.048;
 f.o.position.copy(a).lerp(b,.5);f.o.scale.set(width,width,a.distanceTo(b));f.o.lookAt(b)
}
function particles(pos,shell=false,kind='metal'){
 const stone=kind==='stone';
 for(let j=0;j<(shell?1:stone?4:7);j++){
  const f=fx[shell?100+game.casings++%16:game.sparks++%100];
  if(!shell){
   f.o.material=stone||j===0?fxChip:fxSpark;
   f.o.scale.set(1,1,stone?.32:.65+rand()*1.8)
  }
  f.life=shell?3.5:.08+rand()*.28;f.o.visible=true;f.o.position.copy(pos);
  if(shell)f.v.set(1.7+rand(),1.1+rand(),.32).applyQuaternion(camera.quaternion);
  else{f.v.set(rand()-.5,rand()-.22,rand()-.5).multiplyScalar(5.5);f.o.lookAt(pos.clone().add(f.v))}
 }
}
function updateFX(dt){
 for(const f of fx)if(f.life>0){
  f.life-=dt;f.v.y-=dt*10;f.o.position.addScaledVector(f.v,dt);
  if(f.o.position.y<.012){
   const bounce=Math.abs(f.v.y);
   if(f.shell&&bounce>3)SFX.brass(f.o.position.distanceTo(camera.position));
   f.v.y=bounce*.34;f.o.position.y=.012;f.v.x*=.63;f.v.z*=.63;
   if(f.shell&&bounce<1.6){f.o.rotation.z=PI*.5;f.v.set(0,0,0)}
  }
  if(f.shell&&f.v.lengthSq()>.02){f.o.rotation.x+=dt*14;f.o.rotation.z+=dt*18}
  if(!f.shell)f.o.scale.z*=Math.exp(-dt*5);
  f.o.visible=f.life>0
 }
 for(const f of traces)if(f.life>0){f.life-=dt;f.o.visible=f.life>0}
}
function message(top,bottom,t=2){
 $('banner').children[0].textContent=top;$('banner').children[1].textContent=bottom;game.banner=t
}
function fresh(){
 p={pos:V(0,0,17),vel:V(),yaw:0,pitch:-.025,hp:100,armor:50,ads:0,kick:0,flash:0,motion:0,bob:0,run:0,crouch:0,swayX:0,swayY:0,weapon:cfg.startGun,next:cfg.startGun,switching:0,mag:[30,12,8],reserve:[120,48,32],eject:0,grenades:2,slide:0,slideWait:0,throwAnim:0,airborne:false,slideDir:V(),cool:0,reload:0,reloadMax:0,shotCount:0,damage:0,recoil:0,jump:0};
 game={t:0,evacTime:0,hold:0,hits:0,shake:0,score:0,kills:0,heads:0,wave:0,remaining:0,phase:'ready',delay:1.9,spawnDelay:0,points:0,damageAngle:0,hurt:0,hit:0,kill:false,tip:5,decals:0,casings:0,sparks:0,tracers:0,step:0,banner:0,lastDamage:-9};
 setEffects();bots.length=0;bullets.length=0;
 for(const o of pool)o.root.visible=o.shade.visible=false;
 for(const f of [...traces,...fx]){f.life=0;f.o.visible=false}
 for(const h of holes)h.visible=false;
 for(const g of supplies)g.visible=true;
 env.evac.visible=false;env.torch.intensity=0;$('tlamp').classList.remove('on');
 message(mapNames[currentMap].toUpperCase(),'POSITION HALTEN',1.72);
 $('tip').textContent='WASD  ·  BEWEGEN    /    RECHTSKLICK  ·  ZIELEN    /    F  ·  WAFFENLAMPE';
 $('difficulty').disabled=false
}
const plantPoints=[[.1,8.39],[-8.9,17],[9.2,17],[0,-16],[18,-9],[-18,-9],[-12.6,7.23],[13,7.8],[-1.2,-4.75],[10,1.67],[0,16.9],[16.4,15.2],[-16,15],[11,-17],[-12,-17],[3,1.36],[-11.3,-1.66],[-18,1.8]];
const portPoints=[[.45,7.8],[-11,10],[11,11],[0,-16],[17,0],[-17,-3],[17,17],[-17,17],[-11,-11],[11,-11],[-1,18],[0,-1],[-13,6],[12,4],[4,-16],[-5,4],[2,-10]];
function spawn(){
 const spawnPoints=currentMap?plantPoints:portPoints;
 const first=game.wave===1&&game.remaining===4;
 const spots=spawnPoints.filter(([x,z])=>canStand(x,z,.38)&&flatDist(p.pos,{x,z})>9&&!bots.some(b=>!b.dead&&flatDist(b.pos,{x,z})<3));
 const [x,z]=(first&&flatDist(p.pos,{x:.45,z:7.8})>5)?spawnPoints[0]:spots[(rand()*spots.length)|0]||[0,-16];
 const model=pool.find(m=>!bots.some(b=>b.root===m.root));if(!model)return;
 const {root,body,shade}=model;
 root.position.set(x,0,z);root.rotation.set(0,Math.atan2(p.pos.x-x,p.pos.z-z),0,'YXZ');
 body.rotation.set(0,0,0);root.visible=shade.visible=true;shade.position.set(x,.023,z);
 const wave=game.wave,index=game.total-game.remaining;
 const heavy=(wave>=3||game.finalStage)&&(index===game.total-1||(wave>4&&index%6===1)),scout=!heavy&&wave>=2&&index%3===0;
 const scale=heavy?1.17:scout?.94:1;
 root.scale.setScalar(scale);model.plating.visible=heavy;
 model.sensor.material.color.setHex(heavy?0xffaf26:scout?0xff1138:0xff240d);
 const health=(heavy?296:scout?74:wave>=3?110:96)*Math.min(1.48,1+.046*Math.max(0,wave-3));
 const bot={...model,heavy,scout,maxHp:health,pos:root.position,hp:health,dead:0,gait:0,cool:1.15+rand()*.68,fire:0,stagger:0,aim:0,dir:rand()>.5?1:-1,turn:rand()+1,burst:0,range:5+rand()*5};
 if(scout){bot.range=2.49;bot.flank=1.48}
 if(heavy){bot.range=6.9;message('WARNUNG','SCHWERER GEGNER',1.64);SFX.cue(false)}
 bots.push(bot);game.remaining--
}
function waves(dt){
 if(game.phase==='boss'){bossTick(dt);return}
 game.delay-=dt;game.spawnDelay-=dt;
 if(game.phase==='evac'){
  game.evacTime+=dt;
  if(flatDist(p.pos,env.evac.position)<2.15){
   if(currentMap||game.evacTime>4)game.hold+=dt;
   if(game.hold>=1.15){game.score+=500+Math.round(p.hp*2);if(campaign()&&!currentMap)saveStage();else finish(true)}
  }else game.hold=0;
  return
 }
 if(game.phase!=='fight'){
  if(game.delay>0)return;
  game.wave++;game.total=game.remaining=game.finalStage?[6,9][game.wave-1]:WAVE[game.wave-1]??Math.min(20,game.wave*2+2);game.phase='fight';game.spawnDelay=0;
  message('ANGRIFF','WELLE '+String(game.wave).padStart(2,'0'),1.4);SFX.cue(true)
 }
 const count=bots.filter(b=>!b.dead).length;
 if(game.remaining>0&&game.spawnDelay<=0&&count<Math.min(6,game.wave+2)){
  spawn();game.spawnDelay=game.wave===1?2.35:Math.max(.94,1.76-game.wave*.068);
 }else if(!game.remaining&&!count){
  game.score+=250;if(game.finalStage&&game.wave===2){launchBoss();return}
  game.phase=game.wave<3||cfg.endless===1?'rest':'evac';
  if(game.phase==='rest'){
   p.hp=Math.min(100,p.hp+35);p.armor=Math.min(50,p.armor+25);p.reserve[0]=Math.max(120,p.reserve[0]);p.reserve[1]=Math.max(48,p.reserve[1]);
   p.reserve[2]=Math.max(32,p.reserve[2]);p.grenades=Math.min(3,p.grenades+1);
   if(cfg.endless===1&&game.wave%3===0)for(const g of supplies)g.visible=true;
   $('tip').textContent='TAB  ·  KARTE    /    G  ·  GRANATE    /    1  2  3  ·  WAFFENWECHSEL';game.tip=game.t+5.25;
   game.delay=5.5;message('VERSORGUNG ERHALTEN   /   +250','SEKTOR GESICHERT',2.4)
  }else{
   env.evac.visible=true;message('ALLE WELLEN ABGEWEHRT',currentMap?'ZUM AUSGANG 03':'ZUM TOR 07',2.24)
  }SFX.cue(true)
 }
}
function reload(){
 const w=p.weapon,s=specs[w];if(p.throwAnim>0||p.reload>0||p.switching||p.mag[w]>=s.capacity||!p.reserve[w])return;
 p.reload=p.reloadMax=s.reload;if(w===2)SFX.click(.05,.21);else SFX.reload(s.reload)
}
function changeWeapon(n){
 if(!p||state!=='play'||p.throwAnim||p.switching||p.weapon===n)return;
 p.next=n;p.switching=.36;p.reload=0;SFX.click()
}
function award(msg,duration=1.14){game.points=duration;$('points').textContent=msg}
function player(dt){
 const w=p.weapon,s=specs[w],k=code=>!!keys[code];
 p.flash=Math.max(0,p.flash-dt);p.cool=p.cool>0?p.cool-dt:0;p.throwAnim=Math.max(0,p.throwAnim-dt);
 if(p.eject>0){p.eject-=dt;if(p.eject<=0)particles(V(.17,-.146,-.45).applyQuaternion(camera.quaternion).add(camera.position),true)}
 game.shake=stepTo(game.shake,0,8,dt);p.kick=Math.max(0,p.kick-dt*9);p.recoil*=Math.exp(-dt*8.6);
 if(!p.mag[1]&&!p.reserve[1]&&!p.mag[0]&&!p.reserve[0]&&!p.mag[2]&&!p.reserve[2]){p.reserve[1]=12;award('NOTRESERVE   +12')}
 if(p.switching>0){
  p.switching=Math.max(0,p.switching-dt);if(p.switching<.18)p.weapon=p.next
 }
 if(p.reload>0){
  p.reload=Math.max(0,p.reload-dt);
  if(!p.reload){
   let d=Math.min(p.reserve[w],s.capacity-p.mag[w],w===2?1:99);p.reserve[w]-=d;p.mag[w]+=d;
   if(w===2&&p.mag[w]<8&&p.reserve[w]&&!mouse.shoot)reload()
  }
 }
 if(!touchMode){
  const turn=1.88*(1-p.ads*.53)*dt;
  p.yaw=angle(p.yaw+((k('ArrowLeft')?1:0)-(k('ArrowRight')?1:0))*turn);
  p.pitch=clamp(p.pitch+((k('ArrowUp')?1:0)-(k('ArrowDown')?1:0))*turn*.65,-1.37,1.4)
 }
 const moveZ=(k('KeyW')?1:0)-(k('KeyS')?1:0)-mouse.joyY,moveX=(k('KeyD')?1:0)-(k('KeyA')?1:0)+mouse.joyX;
 const mag=Math.hypot(moveX,moveZ),moving=mag>.04,aim=mouse.aim&&!p.reload&&!p.switching&&!p.throwAnim,duck=k('KeyC')||k('ControlLeft');
 const run=(k('ShiftLeft')||k('ShiftRight')||mouse.joyY<-.92)&&moveZ>0&&!aim&&!mouse.shoot&&!duck;
 p.slideWait=Math.max(0,p.slideWait-dt);p.slide=Math.max(0,p.slide-dt);
 if(duck&&!p.duckWas&&p.run>.54&&!p.airborne&&!p.slideWait&&p.vel.length()>4.2){
  p.slide=.69;p.slideWait=1.28;p.slideDir.copy(p.vel).normalize();SFX.skid()
 }
 p.duckWas=duck;
 p.ads=stepTo(p.ads,aim?1:0,17,dt);p.run=stepTo(p.run,run&&!p.slide?1:0,10,dt);p.crouch=stepTo(p.crouch,duck||p.slide?1:0,15,dt);
 p.swayX*=Math.exp(-dt*11);p.swayY*=Math.exp(-dt*11);
 const speed=(run?7.25:duck?2.16:aim?2.88:4.54)/Math.max(1,mag);
 const sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
 const vx=(moveX*cos-moveZ*sin)*speed,vz=(-moveX*sin-moveZ*cos)*speed;
 if(p.slide){
  p.vel.copy(p.slideDir).multiplyScalar(2.35+p.slide*9.55);
  p.vel.x+=vx*.15;p.vel.z+=vz*.15
 }else{
  p.vel.x=stepTo(p.vel.x,vx,p.airborne?6:16,dt);p.vel.z=stepTo(p.vel.z,vz,p.airborne?6:16,dt)
 }
 if(k('Space')&&!p.airborne&&(!duck||p.slide)){
  p.jump=6.98;p.slide=0;p.airborne=true;SFX.step(false)
 }
 keys.Space=false;
 const steps=Math.ceil(dt*120),sub=dt/steps;
 for(let j=0;j<steps;j++){
  move(p.pos,p.vel.x*sub,p.vel.z*sub,.31);
  let base=0;
  for(const ob of env.obstacles){
   if(ob.h>1.36||p.pos.y<ob.h-.002||p.pos.x<=ob.l-.309||p.pos.x>=ob.r+.309||p.pos.z<=ob.t-.309||p.pos.z>=ob.b+.309)continue;
   base=Math.max(base,ob.h)
  }
  p.jump-=sub*16;p.pos.y+=sub*p.jump;
  if(p.pos.y<=base){
   if(p.jump<-3.1){p.land=.074;SFX.land()}
   p.airborne=false;p.pos.y=base;p.jump=0
  }else p.airborne=true
 }
 p.land=stepTo(p.land||0,0,13,dt);
 for(const b of bots)if(!b.dead){
  const d=flatDist(p.pos,b.pos);if(d<.89&&d>.001)move(p.pos,(p.pos.x-b.pos.x)*(.89-d)/d,(p.pos.z-b.pos.z)*(.89-d)/d,.31)
 }
 const intensity=Math.min(1,p.vel.length()/4)*(p.airborne||p.slide?0:1);
 p.motion=stepTo(p.motion,intensity,10,dt);
 p.bob+=dt*(run?14:aim||duck?8:10.1)*p.motion;
 if(moving&&Math.floor(p.bob/PI)>game.step){game.step=Math.floor(p.bob/PI);SFX.step(run)}
 if(game.t-game.lastDamage>6&&p.hp<70)p.hp=Math.min(70,p.hp+dt*6.5);
 camera.position.copy(p.pos);camera.position.y+=1.665-p.crouch*.63-(cfg.shake?p.land:0)-p.slide*.22+(cfg.shake?Math.cos(2*p.bob)*.023*p.motion:0)+Math.sin(game.t*2)*.002;
 camera.rotation.set(p.pitch+p.recoil+(cfg.shake?game.hurt*.012+game.shake*.029*Math.sin(game.t*91):0),p.yaw+(cfg.shake?game.shake*.025*Math.cos(game.t*115):0),cfg.shake?-Math.sin(p.bob)*.005*p.motion-.012*moveX+p.slide*.084:0,'YXZ');
 camera.fov=cfg.fov*(1-(p.weapon?.21:.35)*p.ads)+p.run*6;camera.updateProjectionMatrix();camera.updateMatrixWorld();
 if(!p.throwAnim&&!p.switching&&(!p.reload||(w===2&&mouse.shoot&&p.mag[w]))&&p.cool<=0){
  if(mouse.shoot&&p.mag[p.weapon]>0&&p.run<.44)shoot();
  if(!p.mag[p.weapon]&&p.reserve[p.weapon]&&p.cool<=0)reload()
 }
 env.muzzle.intensity=clamp(p.flash*23)*41;
 for(const g of supplies)if(g.visible&&flatDist(g.position,p.pos)<1.2&&(p.hp<95||p.armor<40||p.reserve[0]<90||p.reserve[1]<24||p.reserve[2]<16)){
  g.visible=false;p.hp=Math.min(100,p.hp+40);p.armor=Math.min(50,p.armor+30);p.reserve[0]+=60;p.reserve[1]+=24;p.reserve[2]+=12;p.grenades=Math.min(3,p.grenades+1);
  SFX.cue(true);award('VERSORGUNG ERHALTEN')
 }
}
function enemyFire(b,d){
 const from=V(-.13,1.43,.83).multiplyScalar(b.root.scale.y).applyQuaternion(b.root.quaternion).add(b.pos),target=camera.position.clone();
 const shoulder=b.pos.clone().add(V(0,1.45*b.root.scale.y,0));
 if(!visible(shoulder,from))from.copy(shoulder);
 target.y-=.28;
 const error=(.22+d*.031)*[1.46,1,.77][cfg.difficulty];
 target.x+=(rand()-.5)*2*error;target.z+=(rand()-.5)*2*error;target.y+=(rand()-.5)*1.48*error;
 const dir=target.sub(from).normalize(),wall=rayLevel(from,dir,52).distance;
 const right=V(1,0,0).applyQuaternion(camera.quaternion);
 SFX.shot(false,d,clamp(-dir.dot(right),-1,1));
 b.fire=.075;b.flash.rotation.z=rand()*TAU;
 bullets.push({a:from,dir,left:wall,owner:b.pos.clone()})
}
function foes(dt){
 nav.update(p.pos);
 for(let i=bots.length-1;i>=0;i--){
  const b=bots[i],{root,body,legs,pos}=b;
  if(b.dead){
   b.dead+=dt;const v=clamp(b.dead*2.35);
   root.rotation.x=-v*v*1.52;root.rotation.z=v*b.dir*.22;
   pos.y=.23*v-Math.max(0,b.dead-3.1)*1.15;
   if(b.dead>3.64){root.visible=b.shade.visible=false;bots.splice(i,1)}continue
  }
  b.sensor.visible=true;
  const to=V(p.pos.x-pos.x,0,p.pos.z-pos.z),d=to.length();to.normalize();
  root.rotation.y=Math.atan2(to.x,to.z);
  const a=pos.clone();a.y=1.44*b.root.scale.y;
  const see=visible(a,camera.position)&&d<32;
  b.stagger=Math.max(0,b.stagger-dt);b.fire=Math.max(0,b.fire-dt);b.cool-=dt;b.turn-=dt;
  if(b.turn<0){b.dir*=-1;b.turn=.95+rand()*1.28}
  if(!see){b.aim=0;b.cool=Math.max(.24,b.cool);b.burst=0}
  else b.aim=Math.min(1,b.aim+dt*[1,1.28,1.54][cfg.difficulty]);
  if(see&&b.aim>=1&&b.cool<=0&&b.stagger<.05){
   enemyFire(b,d);
   if(++b.burst>=(b.heavy?5:b.scout?2:game.wave>=3?3:2)){b.burst=0;b.cool=(1.34+rand()*.82)*[1.35,1,.74][cfg.difficulty];b.aim=.08}
   else b.cool=.17
  }
  let dir;
  if(!see){
   dir=nav.route(pos);
   if(b.scout&&d>7&&b.flank>0){
    b.flank-=dt;
    const runSide=V(to.z*b.dir,0,-to.x*b.dir);
    const proposed=dir.clone().addScaledVector(runSide,1.3).normalize();
    if(canStand(pos.x+proposed.x, pos.z+proposed.z,.36))dir=proposed
   }
  }
  else{
   let advance=d>b.range?1:d<2.8?-1:0;
   if(!canStand(pos.x+to.z*b.dir*.84,pos.z-to.x*b.dir*.84,.33)&&canStand(pos.x-to.z*b.dir*.84,pos.z+to.x*b.dir*.84,.33)){
    b.dir*=-1;b.turn=.85
   }
   dir=to.clone().multiplyScalar(advance).addScaledVector(V(to.z,0,-to.x),b.dir*(advance?.34:.59))
  }
  for(const other of bots)if(other!==b&&!other.dead){
   const od=flatDist(pos,other.pos);
   if(od<1.38&&od>.01)dir.addScaledVector(pos.clone().sub(other.pos),(1.38-od)*1.8/od)
  }
  const speed=(b.stagger?.24:b.burst?.19:1)*(see?1.42:2.55)*(1+Math.min(game.wave,8)*.095)*(b.heavy?.68:b.scout?1.61:1);
  if(dir.length()>1)dir.normalize();
  const ox=pos.x,oz=pos.z;move(pos,dir.x*speed*dt,dir.z*speed*dt,.317);
  b.shade.position.set(pos.x,.02,pos.z);
  const moved=Math.hypot(pos.x-ox,pos.z-oz);b.gait+=moved*4.85;
  const amt=clamp(moved/(dt*2)),g=Math.sin(b.gait)*amt;
  for(let j=0;j<2;j++){
   const shift=(j===0?1:-1)*g;
   legs[j].rotation.x=shift*.52-.065;
   legs[j].children[1].rotation.x=.1+Math.max(0,shift)*.49
  }
  body.position.y=.9+Math.cos(b.gait*2)*.033*amt;body.rotation.x=-b.stagger*1.46-b.fire*.53+clamp((1.6-camera.position.y)/Math.max(d,2),-.23,.22);
  body.rotation.z=g*.036;b.flash.visible=b.fire>0;
  b.sensor.material.opacity=.55+.43*b.aim;b.sensor.scale.x=.62+b.aim*.48
 }
 for(let i=bullets.length-1;i>=0;i--){
  const b=bullets[i],d=Math.min(dt*54,b.left),old=b.a.clone();
  const hit=intersect(b.a,b.dir,p.pos.x-.29,p.pos.x+.29,p.pos.z-.29,p.pos.z+.29,camera.position.y+.16,p.pos.y);
  b.a.addScaledVector(b.dir,d);b.left-=d;
  if(hit<d&&game.phase==='fight'){
   bullets.splice(i,1);damagePlayer(b.owner,[6,9,13][cfg.difficulty]);if(state!=='play')return
  }else if(b.left<.001){bullets.splice(i,1);if(flatDist(b.a,p.pos)<15)particles(b.a)}
  if(d>.01)trace(old,b.a,.019)
 }
}


function hud(dt){
 const w=innerWidth,h=innerHeight,x=w*.5,y=h*.5,k=ink;
 const small=w<760||h<580,n=p.weapon,s=specs[n];
 const show=(id,value)=>{let el=$(id);if(el.textContent!==value)el.textContent=value};
 game.banner-=dt;game.hurt=Math.max(0,game.hurt-dt*1.6);game.points-=dt;game.hit-=dt;
 $('banner').style.opacity=clamp(game.banner*4);
 $('points').style.opacity=clamp(game.points*3);
 $('hurt').style.opacity=clamp(game.hurt*.74+clamp(1-p.hp/39)*(.45+.16*Math.cos(game.t*5)));
 show('gcount',String(p.grenades));$('abilities').style.opacity=p.grenades?1:.5;
 show('hp',String(Math.ceil(p.hp)));show('armor',String(p.armor));show('weapon',s.name);show('clip',String(p.mag[n]).padStart(2,'0'));show('reserve',game.perk===2?'∞':String(p.reserve[n]));
 $('hpBar').style.width=p.hp+'%';$('hpBar').style.background=p.hp<32?'#ff633b':'#f1f8ff';
 $('magBar').style.width=100*p.mag[n]/s.capacity+'%';$('clip').style.color=p.mag[n]<=s.capacity*.22?'#ff8347':'white';$('firemode').style.width=n?'5px':'21px';
 show('score',fmt(game.score)+' PKT.');
 const rest=game.phase==='rest',evac=game.phase==='evac';
 const alive=bots.filter(b=>!b.dead);
 show('wave',game.phase==='boss'?'ENDGEGNER':evac?'EVAKUIERUNG':'WELLE  '+String(Math.max(1,game.wave)).padStart(2,'0')+(cfg.endless===1?'  /  ∞':game.finalStage?'  /  02':'  /  03'));
 show('count',game.phase==='boss'?'NEMESIS':evac?levelConfig[currentMap].gate:rest?'WEITER IN '+Math.ceil(game.delay)+' S':game.wave===0?'BEREITMACHEN':(game.remaining+alive.length)+' GEGNER');
 $('tip').style.opacity=keys.Tab||planVisible?0:clamp((game.tip-game.t)*2);$('tip').hidden=touchMode;
 show('hint',p.reload?'NACHLADEN':!p.mag[n]?(p.reserve[n]?'':'WAFFE WECHSELN'):p.mag[n]<s.capacity*.24&&!p.ads?(touchMode?'NACHLADEN':'[ R ]   NACHLADEN'):'');
 k.clearRect(0,0,w,h);campaignHud(k,w,h);k.lineCap='round';k.shadowColor='#03090e';k.shadowBlur=3;k.textAlign='center';
 function line(x1,y1,x2,y2,c,width=1){k.strokeStyle=c;k.lineWidth=width;k.beginPath();k.moveTo(x1,y1);k.lineTo(x2,y2);k.stroke()}
 function diamond(x,y,r,c){k.beginPath();k.moveTo(x,y-r);k.lineTo(x+r,y);k.lineTo(x,y+r);k.lineTo(x-r,y);k.closePath();k.fillStyle=c;k.fill()}
 function arc(r,a,b,c,size){k.beginPath();k.arc(x,y,r,a,b);k.strokeStyle=c;k.lineWidth=size;k.stroke()}
 if(w>585){
  const gap=small?1.42:2.55,cy=small?31:50;
  let degrees=(-p.yaw*180/PI%360+360)%360;
  k.font=(small?'13':'15')+'px Cond';
  for(let i=Math.floor((degrees-64)/5)*5;i<degrees+65;i+=5){
   const sx=x+(i-degrees)*gap,j=(i+360)%360;k.globalAlpha=clamp((65-Math.abs(i-degrees))/18);
   line(sx,cy,sx,cy+(i%15===0?8:4),'#d0e0e0',1);
   if(i%15===0){k.fillStyle=i%45===0?'#fff':'#c3d2d7';k.fillText(i%45===0?['N','NO','O','SO','S','SW','W','NW'][j/45]:j,sx,cy-7)}
  }
  k.globalAlpha=1;
  for(const b of alive){
   const a=angle(Math.atan2(b.pos.x-p.pos.x,p.pos.z-b.pos.z)+p.yaw)*180/PI;
   if(Math.abs(a)<=67)diamond(x+gap*a,cy+15,4.5,'#ff6334')
  }
  line(x,cy,x,cy+9,'#ff793d',3);
 }
 for(const b of alive){
  const a=angle(Math.atan2(b.pos.x-p.pos.x,p.pos.z-b.pos.z)+p.yaw);
  if(Math.abs(a)>1.16||w<=585){
   const r=Math.min(w*.33,h*.29),sx=x+Math.sin(a)*r,sy=y-Math.cos(a)*r;
   k.save();k.translate(sx,sy);k.rotate(a);line(-4,3,0,-2,'#ff7b51',2);line(0,-2,4,3,'#ff7b51',2);k.restore()
  }
 }
 for(const b of alive){
  if(!b.heavy||b.hp===b.maxHp)continue;
  const center=b.pos.clone().add(V(0,2.52,0));
  if(!visible(camera.position,center))continue;
  center.project(camera);if(center.z>=1||center.z<0)continue;
  const sx=x+x*center.x,sy=y-y*center.y;
  line(sx-28,sy,sx+28,sy,'#131a21',6);line(sx-27,sy,sx-27+54*b.hp/b.maxHp,sy,'#ffb35a',3)
 }
 if(effects.fuse>0){
  const at=effects.grenade.position;
  if(at.distanceTo(camera.position)<6.1&&visible(camera.position,at)){
   const a=angle(Math.atan2(at.x-p.pos.x,p.pos.z-at.z)+p.yaw),rad=Math.min(w*.28,h*.25);
   const sx=x+rad*Math.sin(a),sy=y-rad*Math.cos(a);
   diamond(sx,sy,15,'#ff511e');k.fillStyle='#120f0a';k.font='bold 19px sans-serif';k.fillText('!',sx,sy+7)
  }
 }
 if(game.hurt){
  const a=game.damageAngle+p.yaw-PI/2;
  k.globalAlpha=game.hurt;arc(Math.min(h,w)*.16,a-.33,a+.33,'#ff3e24',4);k.globalAlpha=1
 }
 if(p.ads<.94&&p.run<.75&&!p.reload&&!p.switching){
  const gap=5+p.kick*7+p.motion*4,size=small?4:7;
  k.globalAlpha=1-p.ads;
  for(const sign of [-1,1]){line(x+sign*gap,y,x+sign*(gap+size),y,'white',1.7);line(x,y+sign*gap,x,y+sign*(gap+size),'white',1.7)}
  k.fillStyle='white';k.fillRect(x-1,y-1,2,2);k.globalAlpha=1
 }
 if(game.hit>0){
  let r=game.kill?17:13;
  for(let a of [-1,1])for(let b of [-1,1])line(x+6*a,y+6*b,x+r*a,y+r*b,game.kill?'#ff632b':'#fff',2.24)
 }
 if(p.reload){arc(22,-PI/2,1.5*PI,'#fff4',2.6);arc(22,-PI/2,-PI/2+TAU*(1-p.reload/p.reloadMax),'#ff7634',2.7)}
 if(evac){
  const goal=env.evac.position,v=goal.clone();v.y+=1.75;v.project(camera);
  const a=angle(Math.atan2(goal.x-p.pos.x,p.pos.z-goal.z)+p.yaw);
  let u=clamp(x+x*v.x,68,w-68),z=clamp(y-y*v.y,h*.34,h*.68);
  if(v.z>1||v.z<0){u=a>0?w-75:75;z=y}
  const dist=Math.ceil(flatDist(goal,p.pos));
  if(flatDist(p.pos,goal)>=2.15){diamond(u,z,12,'#49ffca');diamond(u,z,8,'#0e3338');diamond(u,z,4,'#49ffca');
  k.font='18px Cond';k.fillStyle='#87ffdb';k.fillText(levelConfig[currentMap].gate+'  ·  '+dist+' m',u,z+34)}
  if(flatDist(p.pos,goal)<2.15){
   k.fillStyle='#92ffe0';k.font='21px Cond';k.fillText(!currentMap&&game.evacTime<4?'ABHOLUNG IN '+Math.ceil(4-game.evacTime)+' S':'EVAKUIERUNG',x,y+66);
   arc(34,-PI/2,1.5*PI,'#fff5',3);arc(34,-PI/2,-PI/2+TAU*clamp(game.hold/1.15),'#59ffd2',3.65)
  }
 }
}
function draw(dt){
 env.rescue(game.phase==='evac',game.evacTime);
 env.update(game.t,dt,camera);guns.pose(p,game.t,env,dt);
 env.reflect(renderer,camera);renderer.clear();renderer.render(world,camera);
 renderer.clearDepth();renderer.render(guns.scene,guns.cam);hud(dt);
 const openPlan=!!(keys.Tab||planVisible);
 $('hud').classList.toggle('planning',openPlan);
 if(openPlan)tacticalMap(ink)
}
let frames=0,frameStart=0;
function loop(time){
 requestAnimationFrame(loop);if(state!=='play')return;
 const dt=clamp((time-lastTime)*.001,.001,.058);lastTime=time;
 game.t+=dt;SFX.music(game.t,game.phase,game.wave,currentMap);player(dt);waves(dt);if(state!=='play')return;
 foes(game.surge>game.t?dt*.46:dt);if(state!=='play')return;
 effectsTick(dt);if(state!=='play')return;updateFX(dt);draw(dt);
 if(cfg.showfps){
  frames++;if(time-frameStart>500){$('fps').textContent=Math.round(1000*frames/(time-frameStart))+' FPS';frames=0;frameStart=time}
 }
}
function resetInput(){
 keys={};planVisible=false;mouse.shoot=mouse.aim=false;mouse.joyX=mouse.joyY=0;
 touches.clear();$('stick').firstElementChild.style.transform='';$('tads').style.background=''
}
function showMenu(which,pause=false){
 for(const name of ['home','end','loading','checkpoint'])$(name).hidden=name!==which;
 const plant=which!=='home'&&(which==='checkpoint'||stageMap()===1)||which==='home'&&cfg.map===1;
 $('loc').textContent=mapNames[+plant].toUpperCase();$('localTime').textContent=plant?'04:36 UHR':'02:14 UHR';
 $('menu').hidden=false;$('menu').classList.toggle('pause',pause);$('hud').hidden=true
}
function endMenu(title,over,action){
 showMenu('end',state==='pause');$('outcome').textContent=title;$('overline').textContent=over;
 $('resume').lastElementChild.textContent=action;
 $('stats').innerHTML=[['PUNKTE',fmt(game.score)],['ABSCHÜSSE',game.kills],['KOPFTREFFER',game.heads]].map(([k,v])=>'<div>'+k+'<b>'+v+'</b></div>').join('');
 const accuracy=p.shotCount?Math.round(game.hits*100/p.shotCount):0;
 $('breakdown').textContent='WELLE '+Math.max(1,game.wave)+'   ·   '+accuracy+' % PRÄZISION   ·   '+Math.floor(game.t/60)+':'+String(Math.floor(game.t%60)).padStart(2,'0')+' MIN';
 $('difficulty').disabled=state==='pause';resetInput();SFX.ambient(false);
 if(document.pointerLockElement)document.exitPointerLock()
}
function pause(){
 if(state!=='play')return;state='pause';endMenu('Pause','EINSATZ UNTERBROCHEN','Weiterspielen')
}
function finish(success){
 if(state!=='play')return;
 state='done';SFX.cue(success);
 let best=game.score>personalBest();
 if(best){cfg.records[recordKey()]=game.score;syncUI()}
 game.retry=game.finalStage&&!success;
 endMenu(success&&game.finalStage?'Sieg':success?'Evakuiert':cfg.endless===1?'Ende des Einsatzes':'Gefallen',best?'NEUE BESTLEISTUNG':success?'EINSATZ ERFOLGREICH':'EINSATZ GESCHEITERT',game.retry?'Ab Checkpoint':'Erneut spielen')
}
function toggleLamp(){
 env.torch.intensity=env.torch.intensity?0:94;SFX.click(0,.14);
 $('tlamp').classList.toggle('on',!!env.torch.intensity)
}
function requestLook(){
 if(touchMode||lockPending||document.pointerLockElement||!$('stage').requestPointerLock)return;
 lockPending=true;
 try{const task=$('stage').requestPointerLock();task?.catch(()=>{lockPending=false})}catch{lockPending=false}
 setTimeout(()=>lockPending=false,550)
}
async function start(resume=false,second=false){
 if(state==='loading'||state==='play')return;
 if(!resume)stageTwo=second;
 $('loadingName').textContent=mapNames[stageMap()].toUpperCase();
 state='loading';resetInput();showMenu('loading');
 try{SFX.init()}catch{}
 requestLook();
 await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 try{
  if(!renderer)build();else if(currentMap!==stageMap())switchMap();if(modeQ!==cfg.quality)resize();
  renderer.toneMappingExposure=1.04*cfg.light*.01;
  if(!resume){fresh();setupRun()}
  player(.001);draw(.001);
  $('hud').hidden=false;$('menu').hidden=true;$('touch').hidden=!touchMode;
  $('fps').hidden=!cfg.showfps;frames=0;lastTime=frameStart=performance.now();
  state='play';SFX.ambient(true);
  if(!touchMode&&!document.pointerLockElement&&!lockPending){$('tip').textContent='UMSEHEN  ·  MAUS ODER PFEILTASTEN';game.tip=game.t+3.5}
 }catch(e){
  console.error(e);if(document.pointerLockElement)document.exitPointerLock();
  $('error').textContent='Die 3D-Grafik konnte nicht starten. Aktiviere die Grafikbeschleunigung in Chrome oder Edge und lade die Seite neu.';
  $('loading').querySelector('h2').textContent='WebGL nicht verfügbar';$('loading').querySelector('.loading').hidden=true;state='error'
 }
}
for(const btn of [$('start'),$('resume')]){
 btn.addEventListener('pointerdown',e=>{touchMode=e.pointerType==='touch'||e.pointerType==='pen'});
 btn.onclick=()=>btn.id==='resume'&&state==='done'&&game.retry?continueStage():start(btn.id==='resume'&&state==='pause')
}
$('backHome').onclick=()=>{state='menu';$('difficulty').disabled=false;showMenu('home')};
document.addEventListener('pointerlockchange',()=>{
 lockPending=false;if(!document.pointerLockElement&&state==='play'&&!touchMode)pause()
});
document.addEventListener('pointerlockerror',()=>{lockPending=false});
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
document.addEventListener('keydown',e=>{
 if($('panel').open||e.metaKey||e.altKey||e.repeat)return;
 const code=e.code;
 if(code==='KeyM'){$('mute').click();return}
 if(state==='pause'&&code==='KeyP'){start(true);return}
 if(state!=='play')return;
 if(['Space','ControlLeft','Tab','KeyW','KeyS','KeyA','KeyD'].includes(code))e.preventDefault();
 keys[code]=true;
 if(code==='Escape'||code==='KeyP'){pause();return}
 if(code==='KeyR')reload();
 if(code==='KeyF')toggleLamp()
 if(code==='KeyG')throwGrenade();
 if(['Digit1','Digit2','Digit3'].includes(code))changeWeapon(+code.at(-1)-1)
});
document.addEventListener('keyup',e=>{keys[e.code]=false});
function look(dx,dy,scale=1){
 if(!p||state!=='play')return;
 const mult=cfg.sens*.000044*(1-p.ads*(1-cfg.aimSens*.01))*scale;
 p.yaw=angle(p.yaw-dx*mult);p.pitch=clamp(p.pitch-dy*mult,-1.37,1.4);
 p.swayX=clamp(p.swayX+dx*.000105,-.023,.023)*(1-p.ads);
 p.swayY=clamp(p.swayY-dy*.00009,-.022,.022)*(1-p.ads)
}
document.addEventListener('mousemove',e=>{if(state==='play'&&!touchMode)look(e.movementX,e.movementY)});
document.addEventListener('mousedown',e=>{
 if(state!=='play'||touchMode)return;
 if(!document.pointerLockElement)requestLook();
 if(e.button===0){mouse.shoot=true;if(p.cool<=0&&(!p.reload||p.weapon===2)&&!p.switching&&p.mag[p.weapon]&&p.run<.44)shoot()}
 if(e.button===2)mouse.aim=true
});
document.addEventListener('mouseup',e=>{if(e.button===0)mouse.shoot=false;if(e.button===2)mouse.aim=false});
document.addEventListener('contextmenu',e=>{if(state==='play')e.preventDefault()});
document.addEventListener('wheel',e=>{if(state==='play')changeWeapon((p.weapon+(e.deltaY>0?1:2))%3)},{passive:true});
const touches=new Map();
$('touch').addEventListener('pointerdown',e=>{
 if(state!=='play'||!touchMode)return;
 const id=e.target.closest('button')?.id;
 if(id==='tlamp'){toggleLamp();return}
 if(id==='tmap'){planVisible=!planVisible;return}
 if(id==='tpause'){pause();return}
 if(id==='tswap'){changeWeapon((1+p.weapon)%3);return}
 if(id==='tgrenade'){throwGrenade();return}
 if(id==='tjump'){keys.Space=true;return}
 if(id==='treload'){reload();return}
 if(id==='tads'){mouse.aim=!mouse.aim;$('tads').style.background=mouse.aim?'#ff682b88':'';return}
 const type=id==='tfire'?'fire':e.clientX<innerWidth*.37?'stick':'look';
 if(type==='fire')mouse.shoot=true;
 $('touch').setPointerCapture(e.pointerId);touches.set(e.pointerId,{x:e.clientX,y:e.clientY,type})
});
$('touch').addEventListener('pointermove',e=>{
 let s=touches.get(e.pointerId);if(!s)return;
 let x=e.clientX-s.x,y=e.clientY-s.y;
 if(s.type==='stick'){
  const r=Math.max(36,Math.hypot(x,y));mouse.joyX=x/r;mouse.joyY=y/r;
  $('stick').firstElementChild.style.transform='translate('+mouse.joyX*34+'px,'+mouse.joyY*34+'px)'
 }else{look(x,y,2.1);s.x=e.clientX;s.y=e.clientY}
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])$('touch').addEventListener(event,e=>{
 const s=touches.get(e.pointerId);if(!s)return;touches.delete(e.pointerId);
 if(s.type==='fire')mouse.shoot=false;
 if(s.type==='stick'){mouse.joyX=mouse.joyY=0;$('stick').firstElementChild.style.transform=''}
});
requestAnimationFrame(loop);
