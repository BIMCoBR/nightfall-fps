'use strict';
let stageTwo=false,checkpoint=null,persisted=false;
const stageMap=()=>stageTwo?1:cfg.map;
const saveKey='nightfall-stage2-v1';
try{
 const c=JSON.parse(localStorage.getItem(saveKey));
 if(c&&[0,1,2].includes(c.gun)&&[0,1,2].includes(c.level)&&['score','hits','kills','heads','t','shots'].every(k=>Number.isFinite(c[k])&&c[k]>=0)){
  checkpoint=c;persisted=true
 }
}catch{}
function writeStage(){
 try{localStorage.setItem(saveKey,JSON.stringify(checkpoint));persisted=true}catch{persisted=false}
 $('continueRun').hidden=false
}
function saveStage(){
 const {score,hits,kills,heads,t}=game;
 checkpoint={score,hits,kills,heads,t,shots:p.shotCount,gun:p.weapon,level:cfg.difficulty};
 writeStage();SFX.cue(true);continueStage()
}
function continueStage(){
 if(!checkpoint)return;
 state='checkpoint';resetInput();SFX.ambient(false);
 if(document.pointerLockElement)document.exitPointerLock();
 showMenu('checkpoint');
 $('saved').textContent=persisted?'Checkpoint gespeichert  /  Stufe 02':'Checkpoint für diese Sitzung  /  02';
 $('transfer').textContent=fmt(checkpoint.score)+' Punkte aus Hafen 07  ·  Wähle dein Upgrade für den Bosskampf.'
}
$('continueRun').hidden=!checkpoint;
$('continueRun').onclick=continueStage;
$('cpHome').onclick=()=>$('backHome').click();
let chosen;
[...$('perks').children].forEach((btn,i)=>{
 btn.onpointerdown=e=>{touchMode=e.pointerType!=='mouse'};
 btn.onclick=()=>{
  chosen=i;cfg.map=0;cfg.endless=2;cfg.difficulty=checkpoint.level;syncUI();start(false,true)
 }
});
function setupRun(){
 if(env.nemesis){env.nemesis.root.visible=env.nemesis.zone.visible=false}
 game.chain=game.surge=game.windowEnd=0;
 if(!campaign())return;
 game.finalStage=stageTwo;
 if(stageTwo){
  const {score,hits,kills,heads,t,shots,gun}=checkpoint;
  Object.assign(game,{score,hits,kills,heads,t,perk:chosen,tip:t+6,delay:3.3});
  p.shotCount=shots;p.next=p.weapon=gun;
  message('STUFE 02  /  KRAFTWERK 03',['VAMPIR','TITAN','ENDLOSMAGAZIN'][chosen]+' AKTIV',2.9);
  $('tip').textContent='ZWEI WELLEN ABWEHREN   /   NEMESIS ZERSTÖREN'
 }else{
  message('STUFE 01   /   HAFEN 07','POSITION HALTEN',1.72);
  $('tip').textContent='3 SCHNELLE ABSCHÜSSE   /   ZEITLUPE + VOLLES MAGAZIN'
 }
}
function comboKill(){
 if(!campaign())return 0;
 game.chain=game.t<game.windowEnd?game.chain+1:1;
 game.windowEnd=game.t+5;
 if(game.perk===0){p.hp=Math.min(100,p.hp+20);p.armor=Math.min(50,p.armor+10)}
 if(game.chain>1)SFX.ui(440*Math.pow(2,Math.min(7,game.chain)/6));
 if(game.chain%3===0){
  game.surge=game.t+3.5;p.mag[p.weapon]=specs[p.weapon].capacity;p.reload=0;
  SFX.cue(true)
 }
 return Math.min(8,game.chain-1)*25
}
function buildNemesis(){
 const root=group(world),zone=group(world);
 const metal=solid(0x27323a,.32,.72),cream=solid(0xa6a499,.37,.45),dark=solid(0x070b10),red=unlit(0xff1839),hot=unlit(0xffebe2);
 const ring=(g,m,r,t,x=0,y=0,z=0)=>mesh(g,new T.TorusGeometry(r,t,8,48),m,x,y,z);
 const shell=mesh(root,new T.IcosahedronGeometry(1.09,1),metal);shell.scale.y=.78;
 cylinder(root,dark,0,0,.8,.67,.67,24,'z');
 ring(root,red,.58,.051,0,0,1.14);
 cylinder(root,hot,0,0,1.15,.38,.07,24,'z');
 glow(root,0,0,1.24,0xff1529,3.8,.93);
 glow(root,0,0,1.28,0xff301a,5,.85,.065);
 const fans=[];
 for(const s of [-1,1]){
  const arm=group(root,s*1.52,.23,0);
  box(arm,metal,-s*.54,0,0,1.38,.29,.51);
  ring(arm,cream,.79,.135).rotation.x=PI/2;
  ring(arm,red,.8,.036,0,-.125).rotation.x=PI/2;
  const rotor=group(arm);fans.push(rotor);
  for(let i=0;i<4;i++)box(rotor,dark,0,0,0,.088,.05,1.42).rotation.y=i*PI/4;
  cylinder(arm,metal,0,0,0,.29,.6);
  glow(arm,0,-.38,0,0xff3814,1.55,.73);
  box(root,cream,s*.72,.27,.54,.35,.53,1.1).rotation.z=s*.31;
  cylinder(root,dark,s*.72,-.44,.52,.205,1.42,8,'z');
  cylinder(root,red,s*.72,-.44,1.24,.14,.03,8,'z')
 }
 const floor=mesh(zone,new T.RingGeometry(2.68,2.8,64),red);floor.rotation.x=-PI/2;
 const fill=mesh(zone,new T.CircleGeometry(2.76,64),unlit(0xff1022,{transparent:true,opacity:.2,depthWrite:false}));fill.rotation.x=-PI/2;
 const pulse=ring(zone,hot,2.77,.035);pulse.rotation.x=PI/2;
 const beam=cylinder(zone,hot,0,6,0,.19,12);glow(beam,0,0,0,0xff1a10,6,.86,2);
 glow(zone,0,.12,0,0xff2111,5,.7);
 const shield=mesh(root,new T.IcosahedronGeometry(2.6,2),unlit(0x33eaff,{transparent:true,opacity:.27,wireframe:true,depthWrite:false}));
 shield.scale.y=.68;
 return {root,zone,shield,beam,pulse,fans,red,fill}
}
function launchBoss(){
 const d=env.nemesis??=buildNemesis();
 game.surge=game.windowEnd=0;game.phase='boss';game.maxCore=game.core=[1250,1800,2350][cfg.difficulty];
 d.shield.visible=false;game.strike=1.45;game.impact=0;game.rage=false;game.tip=game.t+6;
 d.root.visible=true;d.zone.visible=false;d.root.position.set(0,3.45,0);
 d.red.color.setHex(0xff1839);
 p.reserve=[180,72,48];p.hp=100;p.armor=50;
 message('BOSS   /   AUFGELADEN','NEMESIS',1.8);
 $('tip').textContent='AUF DEN ROTEN KERN FEUERN   /   MARKIERTE ZONE VERLASSEN';
 SFX.boom()
}
function bossShot(a,dir,limit,damage,flash,j){
 const d=env.nemesis,ray=new T.Ray(a,dir);
 const eye=V(0,0,1.1).applyQuaternion(d.root.quaternion).add(d.root.position);
 const weak=ray.intersectSphere(new T.Sphere(eye,.57),V());
 const hit=weak||ray.intersectSphere(new T.Sphere(d.root.position,1.13),V());
 if(!hit||a.distanceTo(hit)>limit)return false;
 if(j<3){trace(flash,hit,.008);particles(hit)}
 if(d.shield.visible)return true;
 if(weak&&game.perk===0)p.hp=Math.min(100,p.hp+damage*.06);
 damageCore(d,damage*(weak?1.8:1));
 return true
}
function damageCore(d,damage){
 if(d.shield.visible)return;
 game.core-=damage;
 if(!game.rage&&game.core<=game.maxCore*.5){
  game.core=game.maxCore*.5;game.rage=true;d.shield.visible=true;
  game.strike=.42;game.impact=0;d.zone.visible=false;
  game.banner=0;game.tip=0;SFX.cue(false)
 }
 if(game.core<=0){
  d.root.visible=d.zone.visible=false;
  for(let i=0;i<9;i++)particles(d.root.position);
  puff(d.root.position,18,true);SFX.boom();game.shake=1;
  game.score+=1500;game.phase='evac';env.evac.visible=true;game.tip=0;
  message('NEMESIS ZERSTÖRT   /   +1.500','ZUM AUSGANG 03',2.65)
 }
 return true
}
function bossTick(dt){
 const d=env.nemesis,t=game.t;
 if(d.shield.visible)d.shield.rotation.y+=dt*.32;
 d.root.position.set(1.85*Math.sin(t*.91),3.36+.44*Math.sin(t*2.15),1.9*Math.cos(t));
 d.root.lookAt(camera.position);
 for(const f of d.fans)f.rotation.y+=dt*31;
 d.red.color.setHex(game.rage&&Math.sin(t*14)>0?0xff9920:0xff1839);
 game.strike-=dt;
 if(game.impact>0){
  game.impact-=dt;
  if(game.impact<=0)d.zone.visible=false;
 }else if(game.strike<=0){
  if(!d.zone.visible){
   d.zone.visible=true;d.beam.visible=false;d.zone.position.copy(p.pos);d.zone.position.y=.065;
   game.wind=game.rage?1.16:1.62;game.strike=game.wind;SFX.cue(false)
  }else{
   game.impact=.22;game.strike=game.rage?.68:1.05;d.beam.visible=true;
   SFX.boom();puff(d.zone.position,6,true);particles(d.zone.position);
   if(flatDist(p.pos,d.zone.position)<2.8){game.shake=.85;damagePlayer(d.root.position,[24,36,49][cfg.difficulty])}
   else if(d.shield.visible){
    d.shield.visible=false;game.score+=350;particles(d.root.position);SFX.cue(true);
    award('+350  SCHILD GEBROCHEN',1.45)
   }
  }
 }
 if(d.zone.visible){d.pulse.scale.setScalar(game.impact>0?1:Math.max(.01,game.strike/game.wind));d.fill.material.opacity=.26+.12*Math.sin(t*22)}
}

function campaignHud(k,w,h){
 if(!campaign())return;
 k.save();k.textAlign='center';k.shadowColor='#03080b';k.shadowBlur=5;
 const compact=h<580||w<760,t=game.t,x=w/2;
 k.font=(compact?14:19)+'px Cond';
 if(game.surge>t&&game.phase==='fight'){
  const alpha=Math.min(1,(game.surge-t)*3);
  const grad=k.createLinearGradient(0,0,w,0);
  grad.addColorStop(0,'rgba(40,255,225,'+.22*alpha+')');grad.addColorStop(.14,'transparent');grad.addColorStop(.86,'transparent');grad.addColorStop(1,'rgba(40,255,225,'+.22*alpha+')');
  k.fillStyle=grad;k.fillRect(0,0,w,h)
 }
 if(game.windowEnd>t&&game.chain>=2&&game.phase!=='boss'){
  const y=h*.05+(compact?38:55),rx=w*.95-(touchMode?55:15);
  k.textAlign='right';k.fillStyle=game.surge>t?'#70fff4':'#ffb268';
  k.fillText(game.chain+'×  '+(game.surge>t?'ZEITLUPE':'SERIE'),rx,y);
  k.fillRect(rx,y+6,-90*(game.windowEnd-t)/5,3);
  k.textAlign='center'
 }
 if(game.phase==='boss'){
  const d=env.nemesis,r=Math.min(w*.22,210),y=compact?49:78;
  k.fillStyle='#061219dd';k.fillRect(x-r,y-3,2*r,12);
  k.fillStyle=game.rage?'#ff8b38':'#ff354c';k.fillRect(x-r+2,y,(2*r-4)*game.core/game.maxCore,6);
  const c=d.root.position.clone().project(camera);
  if(c.z>1||Math.abs(c.x)>.95||Math.abs(c.y)>.96){
   const a=angle(Math.atan2(d.root.position.x-p.pos.x,p.pos.z-d.root.position.z)+p.yaw);
   k.fillStyle='#ffe2c6';k.fillText(Math.abs(a)<.52?(c.y>0?'▲ NEMESIS':'▼ NEMESIS'):a>0?'NEMESIS ▶':'◀ NEMESIS',x,h*.4)
  }
  if(d.shield.visible){
   k.fillStyle='#78faff';k.fillRect(x-r+2,y,2*r-4,6);
   k.fillText('ANGRIFF AUSWEICHEN  /  SCHILD BRECHEN',x,y+26)
  }
  if(d.zone.visible&&game.impact<=0){
   const danger=flatDist(p.pos,d.zone.position)<2.8;
   k.fillStyle=danger?'#ff493c':'#80ffd4';
   k.fillText((danger?'⚠  AUSWEICHEN':'✓  SICHER')+'   '+game.strike.toFixed(1)+' s',x,h*.615);
   if(danger){k.strokeStyle='#ff331d88';k.lineWidth=8;k.strokeRect(0,0,w,h)}
  }
 }
 k.restore()
}
