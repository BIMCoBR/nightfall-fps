'use strict';
let effects;
function makeEffects(){
 const root=group(),grenade=group(root),olive=solid(0x415039),steel=solid(0x292f32),led=unlit(new T.Color(3,.45,.05));
 orb(grenade,olive,0,0,0,.068,.084,.068);
 cylinder(grenade,steel,0,.066,0,.042,.054);
 box(grenade,steel,.052,.03,0,.025,.134,.03).rotation.z=.22;
 cylinder(grenade,led,0,.026,0,.07,.017);
 for(const d of [-1,1])cylinder(grenade,steel,0,.045*d,0,.062,.015);
 glow(grenade,0,0,0,0xff5924,.78,.86);
 const blast=new T.PointLight(0xff8238,0,14,1.77);root.add(blast);
 const core=glow(root,0,0,0,0xffad48,4.8,1.15),trail=[];
 const dust=canvasMap(128,128,k=>{
  for(let i=0;i<130;i++){
   const x=64+(rand()-.5)*68,y=64+(rand()-.5)*68,r=9+rand()*22;
   let c=k.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,'#e1e9ed38');c.addColorStop(1,'#ddedf200');k.fillStyle=c;k.fillRect(x-r,y-r,2*r,2*r)
  }
 });
 for(let i=0;i<20;i++){
  const o=new T.Sprite(new T.SpriteMaterial({map:dust,transparent:true,opacity:.35,color:0xbbc5c6,depthWrite:false}));
  root.add(o);o.visible=false;trail.push({o,v:V(),timer:0,max:1})
 }
 const glowShot=glow(root,0,0,0,0xffb35d,2.4,.75);
 return {root,grenade,blast,core,trail,glowShot,throwV:V(),fuse:0,bright:0,next:0}
}
function setEffects(){
 if(!effects)effects=makeEffects();world.add(effects.root);
 effects.bright=effects.fuse=effects.blast.intensity=0;
 effects.core.visible=effects.glowShot.visible=effects.grenade.visible=false;
 for(const f of effects.trail){f.timer=0;f.o.visible=false}
}
function puff(pos,count,explosion=false){
 for(let i=0;i<count;i++){
  const f=effects.trail[effects.next++%effects.trail.length];
  f.timer=f.max=explosion?1.26+rand()*1.08:.29+rand()*.41;
  f.v.set(rand()-.5,rand()*.48+.32,rand()-.5).multiplyScalar(explosion?2.54:.64);
  f.o.visible=true;f.o.position.copy(pos);f.o.material.rotation=rand()*6;
  f.o.material.color.setHex(explosion?0x838991:0xd9e1d9);f.big=explosion
 }
}
function throwGrenade(){
 if(state!=='play'||!p.grenades||effects.fuse||p.switching||p.throwAnim||p.reload)return;
 p.grenades--;p.throwAnim=.52;SFX.click(0,.3);
 const f=effects;
 f.grenade.position.copy(camera.position);f.grenade.visible=true;f.fuse=1.48;
 camera.getWorldDirection(f.throwV);
 f.throwV.multiplyScalar(14.55);f.throwV.y+=3.05;
 f.grenade.position.y-=.088
}
function bang(at){
 const f=effects;f.grenade.visible=false;f.fuse=0;f.bright=.44;
 f.core.visible=true;f.blast.position.copy(at);f.blast.position.y+=.61;f.core.position.copy(f.blast.position);
 for(let i=0;i<6;i++)particles(f.blast.position);puff(f.blast.position,14,true);
 SFX.boom();game.shake=clamp(1.05-flatDist(at,p.pos)/20,.092,1);
 let hits=0,dead=0,total=0;
 if(game.phase==='boss'){
  const d=env.nemesis,r=at.distanceTo(d.root.position);
  if(r<7&&visible(f.blast.position,d.root.position)){damageCore(d,360*(1-r/7));hits++}
 }
 for(const b of bots)if(!b.dead){
  const center=b.pos.clone().add(V(0,1.14,0)),dist=center.distanceTo(at);if(dist>6.36)continue;
  const clear=visible(f.blast.position,center);
  if(!clear&&dist>2.7)continue;
  const damage=Math.ceil(285*clamp(1-(dist-1.42)/5.07)*(clear?1:.27));
  const result=wound(b,damage,false);
  hits++;if(result){dead++;total+=result}
 }
 if(hits){SFX.hit(false,dead>0);game.hit=.22;game.kill=!!dead}
 if(dead)award('+'+total+'   GRANATE'+(dead>1?'   ×'+dead:''));
 const d=camera.position.distanceTo(at);
 if(d<5.4&&visible(f.blast.position,camera.position)&&game.phase==='fight')damagePlayer(at,Math.ceil(81*(1-d/5.4)))
}
function effectsTick(dt){
 const f=effects;f.glowShot.visible=p.flash>.012;
 if(f.glowShot.visible){f.glowShot.position.copy(env.muzzle.position);f.glowShot.material.opacity=p.flash*6.8}
 if(f.fuse>0){
  const pos=f.grenade.position,v=f.throwV;
  let time=dt;
  while(time>1e-5){
   const sub=Math.min(time,1/120);time-=sub;v.y-=sub*16.5;
   for(const axis of ['x','z','y']){
    const next=pos[axis]+v[axis]*sub,prior=pos[axis];pos[axis]=next;
    const stop=pos.y<.087||Math.max(Math.abs(pos.x),Math.abs(pos.z))>20.44||pos.y>13||
     env.obstacles.some(o=>pos.x>o.l-.071&&pos.x<o.r+.071&&pos.y<o.h+.071&&pos.z>o.t-.071&&pos.z<o.b+.071);
    if(stop){
     pos[axis]=prior;
     if(Math.abs(v[axis])>2.05)SFX.click(0,.126);
     v[axis]*=-.36;
     if(axis==='y'){v.x*=.8;v.z*=.8}
    }
   }
  }
  f.grenade.rotation.x+=dt*v.length()*1.4;f.grenade.rotation.z+=dt*2.7;
  f.fuse-=dt;
  if(f.fuse<=0)bang(pos)
 }
 f.bright=Math.max(0,f.bright-dt);
 const brightness=f.bright/.44;f.blast.intensity=760*brightness**3;
 f.core.material.opacity=brightness*brightness*1.65;f.core.visible=brightness>0;
 f.core.scale.setScalar(4.2+6*(1-brightness));
 for(const s of f.trail)if(s.timer>0){
  s.timer=Math.max(0,s.timer-dt);const u=1-s.timer/s.max;
  s.o.position.addScaledVector(s.v,dt*(1-.65*u));s.o.material.rotation+=dt*.32;
  s.o.scale.setScalar((s.big?3.5:.49)*(.35+u));s.o.material.opacity=(s.big?.53:.27)*(1-u);s.o.visible=!!s.timer
 }
}
function wound(b,damage,head){
 if(b.dead)return 0;
 b.hp-=damage;b.stagger=b.heavy?.061:.142;
 if(b.hp>0)return 0;
 b.dead=.0001;b.flash.visible=false;b.sensor.visible=false;
 game.kills++;if(head)game.heads++;
 const gain=(b.heavy?250:b.scout?125:100)+(head?75:0);
 const bonus=comboKill();game.score+=gain+bonus;return gain+bonus
}
function damagePlayer(origin,damage){
 if(state!=='play')return;
 const absorbed=Math.min(p.armor,Math.ceil(damage*.72));
 p.armor-=absorbed;p.hp=Math.max(0,p.hp-damage+absorbed);
 game.damageAngle=Math.atan2(origin.x-p.pos.x,p.pos.z-origin.z);
 game.lastDamage=game.t;game.hurt=1;SFX.hurt();
 if(p.hp<=0)finish(false)
}
function hitScan(a,dir){
 let {distance,block}=rayLevel(a,dir),victim=null,head=false;
 for(const b of bots)if(!b.dead){
  const {x,z}=b.pos,scale=b.root.scale.y,top=(b.body.position.y+.77)*scale;
  const hw=.205*scale,bw=.317*scale;
  const hd=intersect(a,dir,x-hw,x+hw,z-hw,z+hw,top+.224*scale,top-.161*scale);
  const bd=intersect(a,dir,x-bw,x+bw,z-bw,z+bw,top-.142*scale,.063);
  if(Math.min(hd,bd)<distance){victim=b;head=hd<=bd||hd<bd+.164;distance=Math.min(hd,bd)}
 }
 return {distance,block,victim,head,pos:a.clone().addScaledVector(dir,distance)}
}
function shoot(){
 if(!p||state!=='play'||p.throwAnim||p.switching||p.run>.44)return;
 const w=p.weapon,s=specs[w],shotgun=w===2;
 if(p.cool>0||p.mag[w]<=0||(p.reload>0&&!shotgun))return;
 p.reload=0;
 p.cool=s.rate+Math.max(p.cool,-.036);if(game.perk!==2)p.mag[w]--;p.flash=shotgun?.094:.061;p.shotCount++;
 SFX.shot(w===1,0,0);if(shotgun){SFX.pump();p.eject=.275}
 const origin=camera.position.clone(),forward=camera.getWorldDirection(V()),right=V(1,0,0).applyQuaternion(camera.quaternion),up=V(0,1,0).applyQuaternion(camera.quaternion);
 const offset=(x,y,z)=>V(x,y,z).applyQuaternion(camera.quaternion).add(origin);
 const flash=offset(.078*(1-p.ads),-.14,-.94);
 env.muzzle.position.copy(flash);
 if(!shotgun)particles(offset(.153,-.118,-.42),true);
 puff(flash,shotgun?4:1);
 let hit=false,crit=false,kill=0,gain=0,heavy=false;
 const spread=(.0028+p.motion*.013+p.kick*.007)*(1-p.ads*.92)*(1-.5*p.crouch)+(p.airborne?.02:0);
 const angleOffset=rand()*TAU;
 for(let j=0;j<(shotgun?10:1);j++){
  const a=j*2.4+angleOffset,size=Math.sqrt(j/9)*(.065-p.ads*.029);
  const dir=forward.clone().addScaledVector(right,Math.cos(a)*size+(rand()-.5)*spread).addScaledVector(up,Math.sin(a)*size+(rand()-.5)*spread).normalize();
  const {distance,block,victim,head,pos}=hitScan(origin,dir);
  if(game.phase==='boss'&&bossShot(origin,dir,distance,s.damage*(game.perk===1?1.5:1),flash,j)){hit=true;continue}
  if(distance>1&&j<3)trace(flash,pos,.008);
  if(victim){
   const fall=shotgun?clamp(1-(distance-9)*.036,.36,1):1;
   let damage=s.damage*fall*(head?(shotgun?1.72:3.1):1);
   if(victim.heavy)damage*=head?.81:.86;
   const points=wound(victim,damage*(game.perk===1?1.5:1),head);
   if(points){kill++;gain+=points;heavy=heavy||victim.heavy}
   hit=true;crit=crit||head;
   particles(pos)
  }else if(distance<64){const stone=!block||block.kind==='stone';
   if(j<3)particles(pos,false,stone?'stone':'metal');
   mark(pos,block);
   if(!j){SFX.impact(stone,distance,dir.dot(right));if(distance>1.3)puff(pos,stone?4:1)}}
 }
 if(hit){
  game.hits++;game.hit=.2;game.kill=!!kill;
  if(kill)award('+'+gain+'   '+(heavy?'PANZERUNG DURCHBROCHEN':kill>1?'DOPPELTREFFER':crit?'KOPFTREFFER':'AUSGESCHALTET'));
  SFX.hit(crit,!!kill)
 }
 p.kick=1;
 p.recoil=Math.min(.11,p.recoil+[.013,.024,.052][w]*(1-.46*p.ads)*(1-.28*p.crouch));
 p.yaw+=(rand()-.5)*.006*(1-.64*p.ads)
}
