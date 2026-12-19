'use strict';
// A north-up plan drawn from the actual level collision volumes.
let planVisible=false;
function tacticalMap(k){
 const w=innerWidth,h=innerHeight;
 const L=Math.floor(Math.min(w*.78,h*.69,540)),u=L/43;
 const left=Math.round(w*.5-L*.5),top=Math.round(h*.5-L*.5);
 k.save();k.translate(left,top);k.shadowBlur=0;
 k.fillStyle='rgba(4,13,20,.93)';k.fillRect(-15,-44,L+30,L+86);
 k.strokeStyle='#7192a1';k.lineWidth=1;k.strokeRect(-15,-44,L+30,L+86);
 k.fillStyle='#ff7840';k.textAlign='left';k.font='17px Cond';
 k.fillText(mapNames[currentMap].toUpperCase(),0,-15);
 k.fillStyle='#cee2e8';k.textAlign='right';k.font='14px Cond';k.fillText('N  ↑',L,-15);
 k.fillStyle='#10212a';k.fillRect(0,0,L,L);k.strokeStyle='#31505c';k.strokeRect(0,0,L,L);
 k.lineWidth=.67;
 for(let i=1;i<10;i++){
  const n=Math.round(i*L/10)+.5;
  k.beginPath();k.moveTo(n,0);k.lineTo(n,L);k.moveTo(0,n);k.lineTo(L,n);k.stroke()
 }
 k.translate(L*.5,L*.5);
 for(const ob of env.obstacles){
  k.fillStyle=ob.h>1.36?'#526874':'#344b58';
  k.strokeStyle=ob.h>1.36?'#9aacb2':'#647b84';
  k.fillRect(ob.l*u,ob.t*u,ob.w*u,ob.d*u);k.strokeRect(ob.l*u,ob.t*u,ob.w*u,ob.d*u)
 }
 const playerX=p.pos.x*u,playerZ=p.pos.z*u,dir=-p.yaw-PI/2;
 const grad=k.createRadialGradient(playerX,playerZ,0,playerX,playerZ,9*u);
 grad.addColorStop(0,'#d7f0ff52');grad.addColorStop(1,'#d7f0ff00');
 k.fillStyle=grad;k.beginPath();k.moveTo(playerX,playerZ);k.arc(playerX,playerZ,9*u,dir-.74,dir+.74);k.fill();
 k.textAlign='center';k.fillStyle='#6bf5bc';
 for(const item of supplies)if(item.visible){
  let x=item.position.x*u,y=item.position.z*u;
  k.fillRect(x-1.6,y-5.5,3.2,11);k.fillRect(x-5.5,y-1.6,11,3.2)
 }
 for(const bot of bots)if(!bot.dead){
  const pos=bot.pos;
  k.fillStyle=bot.heavy?'#ffa72c':'#ff6237';
  k.beginPath();k.arc(pos.x*u,pos.z*u,bot.heavy?6:4,0,TAU);k.fill()
 }
 if(game.phase==='boss'){const v=env.nemesis.root.position;k.fillStyle='#ff2547';k.beginPath();k.arc(v.x*u,v.z*u,8,0,TAU);k.fill()}
 if(cfg.endless!==1){
  const x=env.evac.position.x*u,z=env.evac.position.z*u;
  k.strokeStyle=game.phase==='evac'?'#69ffcd':'#88a4b1';k.lineWidth=2;k.beginPath();k.arc(x,z,2.1*u,0,TAU);k.stroke();
  k.fillStyle=k.strokeStyle;k.font='13px Cond';k.fillText(currentMap?'03':'07',x,z+4)
 }
 k.save();k.translate(playerX,playerZ);k.rotate(-p.yaw);
 k.fillStyle='#fff';k.lineWidth=2.5;k.strokeStyle='#031017';k.beginPath();k.moveTo(0,-10);k.lineTo(7,8);k.lineTo(0,5);k.lineTo(-7,8);k.closePath();k.stroke();k.fill();k.restore();
 k.translate(-L*.5,L*.5);
 k.textAlign='left';k.fillStyle='#68f3bc';k.font='14px Cond';k.fillText('+  VERSORGUNG',0,26);
 k.textAlign='right';k.fillStyle='#ff7948';k.fillText('●  GEGNER',L,26);
 if(cfg.endless!==1&&L>305){k.textAlign='center';k.fillStyle='#d5effe';k.fillText('○  AUSGANG',L*.54,26)}
 k.restore()
}
