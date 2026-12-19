'use strict';
// Power hall. Roof steel, turbines, cable runs and distinct numbered bays.
function powerHall({world,staticG,distant,special,lamp,flare,obs,rust,steel,dark,iron,concrete,orange,yellow,rubber,alum,bluelit,warmlit,redlit,decal,warning,fence}){
 const oxidized=rust(0x39716c,.52,.29),cream=rust(0xc3bb99,.78,.1),red=rust(0xab3721,.51,.34);
 const core=unlit(new T.Color(.14,3.8,3.1)),lampFace=unlit(new T.Color(3.2,2.4,1.35));
 const windowLight=unlit(0x8dd5d9,{map:wear}),back=rust(0x37484d);
 const fans=[],doors=[],g=staticG;
 world.fog.color.setHex(0x25424b);world.fog.density=.027;
 function fan(x,y,z,phi,rad){
  const rotor=group(special,x,y,z),housing=group(g,x,y,z);rotor.rotation.y=housing.rotation.y=phi;
  const blades=group(rotor);fans.push(blades);
  for(const [Z,R,M] of [[-.27,1.17,dark],[-.18,1.11,alum],[-.13,1.08,iron],[-.076,.98,windowLight]]){
   cylinder(housing,M,0,0,Z,R*rad,.08,32,'z')
  }
  for(let i=0;i<9;i++){
   const a=group(blades);a.rotation.z=i*TAU/9;
   box(a,dark,0,.54*rad,.04,.235*rad,.815*rad,.05).rotation.y=.52;
  }
  cylinder(blades,steel,0,0,.08,.23*rad,.28,12,'z');
  batch(blades,false);
  for(let i=-6;i<=6;i++){
   const h=Math.sqrt(1-(i/6.6)**2)*rad*2;
   box(housing,iron,i*rad/6.6,0,.25,.028,h,.028)
  }
 }
 function gantry(a,x,y,z,w){
  box(a,iron,x,y,z,w,.3,1.7);
  for(let j=0;j<w;j+=1.75)box(a,yellow,x-w/2+j,y+.65,z+.78,.056,1.26,.056);
  for(let h of [.3,.79,1.27])box(a,h===.3?iron:yellow,x,y+h,z+.78,w,.05,.058);
  for(let j=0;j<w;j+=4)beam(a,dark,V(x-w/2+j,y,z+.64),V(x-w/2+j,y-1.42,z-.86),.15)
 }
 box(distant,back,0,15,0,46,.37,46);
 for(let i=-20;i<=20;i+=5){
  const girder=group(g,i,0,0);
  for(let h of [11.95,13.55])box(girder,iron,0,h,0,.3,.28,42);
  for(let j=0;j<20;j++){
   let z=-20+2*j;
   beam(girder,steel,V(0,12+(j%2)*1.5,z),V(0,13.5-(j%2)*1.5,z+2),.15)
  }
  for(let c of [-1,1])beam(girder,dark,V(0,12,16*c),V(0,8.5,20.7*c),.34);
  box(distant,windowLight,i+2.5,14.75,0,3.1,.11,41);
 }
 for(let side=0;side<4;side++){
  const a=group(g),phi=side*PI/2;a.rotation.y=phi;
  box(a,back,0,7.3,-21.5,43,15,.39);
  for(let i=-18;i<21;i+=6){
   box(a,concrete,i,3.6,-21,5.95,7.2,.51);
   box(a,oxidized,i,1.35,-20.71,5.96,2.58,.15);
   box(a,yellow,i,2.84,-20.59,5.96,.14,.08);
   box(a,iron,i+3,7,-20.48,.5,14,.62);box(a,steel,i+3,4,-20.14,.28,8,.24);
   for(let h of [3.3,6.6,12.7])box(a,steel,i,h,-20.52,6,.22,.33);
   box(a,windowLight,i,10.36,-21.14,5.4,4.14,.21);
   for(let h of [8.36,9.24,10.41,11.38,12.38])box(a,dark,i,h,-20.95,5.5,.1,.2);
   for(let u=-2.4;u<=2.4;u+=.8)box(a,iron,i+u,10.35,-20.94,.054,4.2,.15);
   if(i%12===0){
    const p=V(i,5.65,-20.01).applyAxisAngle(V(0,1,0),phi);
    fan(p.x,p.y,p.z,phi,1.76)
   }else{
    decal(a,side%2?'TURBINE':'03',i,5.13,-20.65,4.84,side%2?2.45:4.15,0,'#e1ddc2');
    box(a,iron,i,6.9,-20.19,3.4,.4,.78);box(a,bluelit,i,6.79,-19.77,3.18,.12,.06)
   }
  }
  gantry(a,0,7.7,-19.46,41);
  for(const s of [-1,1]){
   const x=s*9;
   for(let j=0;j<3;j++){
    cylinder(a,j===1?red:alum,x+j*.44,4,-20,.19,8,12);
    for(let i=0;i<3;i++)cylinder(a,dark,x+j*.44,2.5*i+.42,-20,.244,.09,12)
   }
  }
  if(side%2===0){
   if(side)box(a,dark,0,2.52,-19.6,7.75,5.04,1.22);
   else{
    box(a,dark,0,2.52,-20.3,7.75,5.04,.2);
    box(a,iron,0,2.25,-20.13,3.8,4.5,.105);
    box(a,dark,0,4.63,-19.6,7.76,.42,1.28);
    box(a,steel,0,.036,-19.57,6.8,.07,1.45);
    for(let i=0;i<8;i++)box(a,iron,0,.077,-18.92-i*.16,3.8,.011,.078);
    for(const s of [-1,1]){
     box(a,steel,s*2.88,2.4,-19.6,1.96,4.8,1.19);
     box(a,back,s*1.6,2.3,-19.6,1.2,4.6,1.2);
     box(a,core,s*.843,1.96,-20.02,.053,3.93,.038);
     for(const z of [-19.94,-19.48,-19.12]){
      box(a,alum,s*.961,2.26,z,.13,4.55,.14);
      box(a,core,s*.88,1.91,z,.045,3.81,.045)
     }
    }
    for(let j=0;j<3;j++)box(a,core,0,4.15,-19.16-j*.4,1.8,.088,.14);
    for(let i=0;i<10;i++)box(a,dark,0,.14+i*.36,-20.03,1.62,.038,.057);
    decal(a,'03',0,2.29,-19.98,2.26,1.76,0,'#a8ffe1');
    glow(special,0,3.92,-19.52,0x52ffcf,2.8,.76);
    glow(special,0,.28,-19.08,0x45ffb3,3.66,.47)
   }
   for(const s of [-1,1]){
    const door=side===0?group(special):a;
    if(!side)doors.push({door,s});
    box(door,steel,s*1.59,2.27,-18.905,3.14,4.53,.2);
    for(let j=0;j<13;j++)box(door,iron,s*1.59,.18+j*.34,-18.795,3.1,.059,.09);
    box(a,yellow,s*3.45,2.32,-18.81,.22,4.65,.18);
    box(door,warmlit,s*2.17,2.46,-18.723,.069,3.47,.05);if(!side)batch(door,false)
   }
   box(a,orange,0,5.07,-19,8.2,.79,1.12);decal(a,side===0?'AUSGANG  03':'LAGER  02',0,5.08,-18.417,5,.95);
   obs(0,side===0?-20.07:20.07,8.1,2.6,5.48)
  }
 }
 for(const s of [-1,1]){
  for(let j=0;j<3;j++){
   const x=s*(2.5+j*.84),y=11.11-j*.48;
   cylinder(g,[red,iron,oxidized][j],x,y,0,.31,42,18,'z');
   for(let u=-20;u<=20;u+=4)cylinder(g,alum,x,y,u,.38,.16,18,'z')
  }
 }
 // Crane bridge with rail wheels, chain block and a hanging hoist
 for(const x of [-10.2,10.2])box(g,iron,x,9.35,0,.8,.93,41);
 for(const z of [-3.6,-1.15]){
  box(g,yellow,0,9.04,z,21,.89,.56);
  for(let i=-9;i<10;i+=1.2)box(g,orange,i,9.06,z+.29,.095,.8,.045);
 }
 const chain=group(g,1.82,9,-2.36);
 box(chain,dark,0,0,0,3.95,1.26,3.2);decal(chain,'K  03',0,0,1.62,3.55,1.16);
 for(let side of [-1,1])cylinder(chain,steel,.49*side,-1.85,0,.04,3,7);
 box(chain,yellow,0,-3.35,0,1.42,.51,1);plane(chain,warning,0,-3.34,.515,1.35,.43);
 mesh(chain,new T.TorusGeometry(.36,.085,6,12,PI*1.6),iron,0,-3.94,0).rotation.z=1.44;
 function turbine(x,z,num){
  const t=group(g,x,0,z);
  for(const [m,y,r,h,top] of [[dark,.16,2.54,.32,1],[steel,.46,2.39,.33,.93],[oxidized,1.51,2.21,1.8,1],[dark,2.48,2.34,.18,1],[cream,2.85,2.24,.55,.92],[iron,3.24,2.05,.34,1],[orange,3.55,1.92,.34,1],[steel,3.99,1.77,.56,.67],[iron,4.71,.97,.99,1],[red,6.31,.86,2.25,1],[alum,7.46,.99,.14,1],[dark,7.91,.76,.81,1],[steel,10,.61,4,1]]){
   cylinder(t,m,0,y,0,r,h,32,'y',top)
  }
  for(let i=0;i<24;i++){
   const r=group(t);r.rotation.y=TAU*i/24;
   box(r,steel,0,1.55,2.19,.114,1.83,.24);
   cylinder(r,alum,0,2.59,2.24,.069,.076,6);
   box(r,iron,0,3.26,2.044,.32,.5,.136);
   box(r,core,0,3.29,2.13,.205,.28,.05);
   box(r,iron,0,1.51,.1,.1,.1,.1)
  }
  for(let a=0;a<4;a++){
   const b=group(t);b.rotation.y=a*PI/2;
   box(b,iron,0,1.46,2.268,1.6,1.28,.19);
   decal(b,'0'+num,0,1.49,2.376,1.93,1.49);
   box(b,red,0,1.02,2.372,1.2,.068,.025);
   box(b,alum,0,2.98,2.158,1.2,.086,.14)
  }
  for(const yy of [5.4,6.89,8.47])cylinder(t,iron,0,yy,0,1,.17,24);
  for(const sx of [-1,1])glow(special,x+sx*2.15,3.43,z+.45,0x33ffea,3.8,.47);
  obs(x,z,4.34,4.34,4.4);
  obs(x,z,2.26,4.81,4.02);obs(x,z,4.81,2.26,4.02)
 }
 turbine(-6.1,7.55,1);turbine(6.6,5.45,2);turbine(-6.9,-6.34,3);turbine(6,-8.6,4);
 function control(x,z,rot){
  const a=group(g,x,0,z);a.rotation.y=rot;
  box(a,dark,0,.13,0,3.34,.26,1.17);box(a,steel,0,.61,0,3.29,.87,1.06);
  box(a,cream,0,1.055,0,3.47,.22,1.2);
  for(let j=-1;j<2;j++){
   box(a,iron,j*1.08,1.174,0,1.015,.035,1.09);
   box(a,dark,j*1.08,1.19,-.07,.77,.024,.56);
   for(let b=0;b<5;b++)box(a,b%3?core:warmlit,j*1.08-.32+b*.153,1.21,.36,.076,.031,.087);
   for(let b=0;b<6;b++)box(a,core,j*1.08-.31+b*.114,1.21,-.05,.043,.018,rand()*.36+.052);
   box(a,iron,j*1.08,.61,.535,.95,.75,.054);
   for(let u of [.52,.61,.7,.79])box(a,dark,j*1.08,u,.571,.71,.038,.025)
  }
  obs(x,z,rot?1.2:3.47,rot?3.47:1.2,1.22)
 }
 control(2.15,10.95,0);control(-2.01,-10.65,0);control(-12.2,1.35,PI/2);control(11.9,-.17,PI/2);
 function transformer(x,z,phi){
  const a=group(g,x,0,z);a.rotation.y=phi;
  box(a,iron,0,.18,0,4,.36,2.3);box(a,oxidized,0,1.8,0,3.78,2.93,1.93);box(a,steel,0,3.26,0,3.96,.22,2.08);
  for(const side of [-1,1]){
   for(let j=0;j<17;j++)box(a,steel,j*.16-.94,1.67,1*side,.087,2.48,.36);
   box(a,back,-1.47,1.89,side*1,.68,1.96,.32);
   box(a,redlit,-1.45,2.47,side*1.17,.48,.06,.053);
   for(let i=0;i<4;i++)box(a,alum,-1.49,1.26+.18*i,side*1.17,.43,.059,.04)
  }
  for(let i=-1;i<=1;i++){
   cylinder(a,iron,i,3.91,0,.12,1,10);
   for(let j=0;j<6;j++)cylinder(a,cream,i,3.55+j*.14,0,.26,.075);
   cylinder(a,orange,i,4.51,0,.15,.23)
  }
  obs(x,z,phi?2.37:4,phi?4:2.37,3.43)
 }
 transformer(-1.85,-.28,PI/2);transformer(13.45,11.6,0);transformer(-14.53,-10.3,0);
 transformer(15.79,-6.07,PI/2);transformer(-15.27,5.32,PI/2);
 for(const [x,z,r] of [[-6.1,14.8,0],[6.9,15.2,1],[-13.73,15.1,0],[13.2,-14.53,0],[-8.23,-15,1],[2.98,-3.35,1],[1.26,3.46,0],[-10.81,10.39,1],[-12.26,-4.55,0]]){
  const a=group(g,x,0,z);a.rotation.y=r*PI/2;
  box(a,concrete,0,.55,0,3.69,1.1,.79);
  for(const s of [-1,1]){plane(a,warning,0,.92,s*.405,3.68,.22,s<0?PI:0);box(a,steel,s*1.72,.56,0,.15,1.12,.84)}
  obs(x,z,r?.86:3.71,r?3.71:.86,1.12,'stone')
 }
 for(const [x,z,warm,y,energy] of [[-2.85,11.3,false,7.1,285],[8.65,11.4,true,5.6,208],[-13,-.65,true,6.6,202],[14,2,false,6.8,265],[-10,-13,false,6.5,320],[11.3,-12.1,true,6.1,248],[0,-16.6,true,5.6,114],[1.62,-1.24,false,7.56,345]]){
  for(const s of [-1,1])cylinder(g,steel,x+s*.85,(y+12)/2,z,.031,12-y,6);
  box(g,dark,x,y+.31,z,2.7,.32,.81);
  box(g,warm?warmlit:bluelit,x,y+.085,z,2.39,.18,.55);
  lamp(x,y,z,warm,energy)
 }
 const smokeTex=canvasMap(128,128,k=>{
  const c=k.createRadialGradient(64,64,1,65,66,63);
  c.addColorStop(0,'#d7f0ffae');c.addColorStop(.35,'#9cc8d965');c.addColorStop(1,'#789fad00');k.fillStyle=c;k.fillRect(0,0,128,128)
 });
 const vapor=[];
 for(const [x,z] of [[-4.1,6.4],[6,-6.1],[-8.45,-4.6],[5,7.3]]){
  for(let i=0;i<8;i++){
   const s=new T.Sprite(new T.SpriteMaterial({map:smokeTex,transparent:true,opacity:.1,depthWrite:false,blending:T.AdditiveBlending}));
   special.add(s);vapor.push({s,x,z,phase:i/8})
  }
 }
 // Slanted dust-lit skylight shafts, ending in transparent soft edges.
 const shaft=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 v;void main(){float a=sin(v.x*3.14159)*smoothstep(0.,.95,v.y)*.105;gl_FragColor=vec4(.54,.91,1.,a);}`});
 for(let j=-3;j<=3;j++){
  const x=j*5.7;
  plane(special,shaft,x,6.9,-7+j*.55,4,18).rotation.z=-.49;
  plane(special,shaft,x-1,6.9,6.43,2.68,18).rotation.z=-.49;
 }
 const alarm=[];
 for(const x of [-3.6,3.6]){
  box(g,redlit,x,5.74,-19.05,.3,.38,.31);
  alarm.push(glow(special,x,5.84,-18.83,0xff3d1a,4,.51))
 }
 return (t,evac)=>{
  const open=evac?clamp((game.evacTime-.35)/2.35):0;
  for(const {door,s} of doors)door.position.x=s*.97*open*open*(3-2*open);
  for(let i=0;i<fans.length;i++)fans[i].rotation.z=t*(i%2?.85:-1.25);
  for(const {s,x,z,phase} of vapor){
   const u=(t*.38+phase)%1;
   s.position.set(x+u*.88,.04+u*1.86,z+Math.sin(phase*23+t*.7)*.49);
   s.scale.setScalar(.3+u*3.68);s.material.opacity=.195*Math.sin(u*PI)
  }
  for(const s of alarm)s.material.opacity=(evac?.95:.5)*(.57+.43*Math.cos(t*7))
 }
}
