'use strict';
function makeRescue(world,inside){
 const root=group(world);root.visible=false;
 const spot=new T.SpotLight(inside?0x36ffbe:0xbcecff,0,24,.36,.78,1.64);
 world.add(spot,spot.target);spot.target.position.set(0,.1,-16.45);
 const pulse=glow(root,0,.37,-16.45,0x24fac4,8,.35,.34);
 const flareSmoke=[];
 const tex=canvasMap(128,128,k=>{
  for(let i=0;i<60;i++){
   const x=64+(rand()-.5)*53,y=64+(rand()-.5)*53,r=9+rand()*25;
   const c=k.createRadialGradient(x,y,0,x,y,r);c.addColorStop(0,'#e0fffd61');c.addColorStop(1,'#93dbbf00');
   k.fillStyle=c;k.fillRect(x-r,y-r,2*r,2*r)
  }
 });
 for(let s of [-1,1]){
  const flare=group(root,s*2.15,0,-15.86);
  cylinder(flare,solid(0x415053),0,.136,0,.077,.27);glow(flare,0,.29,0,0x11ffba,2.4,.95);
  for(let i=0;i<11;i++){
   const o=new T.Sprite(new T.SpriteMaterial({map:tex,color:0x36edba,depthWrite:false,transparent:true,opacity:.11,blending:T.AdditiveBlending}));
   flare.add(o);flareSmoke.push({s,o,u:i/11})
  }
 }
 const rescueBeam=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
 vertexShader:`varying vec3 n;varying vec3 eye;varying float h;void main(){n=normalMatrix*normal;h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec3 n;varying vec3 eye;varying float h;void main(){float a=abs(dot(normalize(n),normalize(eye)));gl_FragColor=vec4(.57,.89,1.,.34*(.18+.82*h)*smoothstep(.0,.63,a));}`});
 const lightShaft=mesh(root,new T.CylinderGeometry(.15,2.76,1,44,1,true),rescueBeam);
 const helo=group(root),main=group(helo),rotor=group(helo,0,1.68,0),tailRotor=group(helo,.36,1.11,6.84);
 const nav=[];
 if(!inside){
  const skin=solid(0x36434a,.53,.42,{map:wear}),dark=solid(0x162028,.49,.52),trim=solid(0x5c6971,.46,.54),rubber=solid(0x13181b),paint=solid(0xaa602d),glass=solid(0x172b37,.23,.71,{emissive:0x102027}),turq=unlit(new T.Color(.26,2,1.6));
  orb(main,skin,0,-.17,-.69,1.31,1.16,2.64);
  orb(main,skin,0,.04,.68,1.21,.97,2.05);
  rounded(main,skin,0,-.46,.04,2.37,1.27,3.54,.41);
  orb(main,glass,0,.28,-1.69,1.24,.878,1.46);
  beam(main,trim,V(0,-.06,-3.15),V(0,1.15,-1.78),.106);
  cylinder(main,skin,0,.43,4.35,.76,5.25,18,'z',.22);
  for(const z of [5.66,6.05])cylinder(main,paint,0,.43,z,.36,.21,16,'z');
  beam(main,skin,V(0,.3,6.52),V(0,2.3,7.2),.2,.89);
  box(main,skin,0,.58,5.56,3.47,.125,.6);
  for(const s of [-1,1]){
   const side=group(main);side.rotation.y=s*PI/2;
   rounded(main,dark,s*.56,.99,.39,.82,.59,2.82,.29);
   cylinder(main,trim,s*.58,1,1.74,.317,.72,18,'z');
   cylinder(main,dark,s*.58,1,2.12,.245,.09,18,'z');
   beam(main,trim,V(.93*s,-.17,-2.61),V(.73*s,.93,-1.84),.082);
   rounded(main,skin,1.18*s,-.08,.12,.165,1.51,2.32,.08);
   rounded(main,glass,1.274*s,.207,.064,.073,.64,1.84,.034);
   box(main,skin,1.32*s,.207,-.35,.065,.69,.096);
   box(main,paint,1.3*s,-.243,.086,.055,.14,2.24);
   for(const z of [-1.4,1.55]){
    beam(main,trim,V(.94*s,-.65,z),V(1.38*s,-1.58,z),.106);
    cylinder(main,rubber,1.4*s,-1.51,z,.31,.23,18,'x');
    cylinder(main,trim,1.4*s,-1.51,z,.14,.25,18,'x')
   }
   const badge=canvasMap(256,128,k=>{k.font='96px Cond';k.fillStyle='#eee';k.fillText('TF 07',8,102)});
   plane(side,unlit(0xa6b8bf,{map:badge,transparent:true}),0,-.55,1.32,1.09,.51);
   nav.push(glow(helo,1.42*s,.49,.42,s>0?0x20ff98:0xff2a18,2.16,.85))
  }
  cylinder(main,dark,0,1.39,0,.16,.62,16);
  cylinder(rotor,trim,0,0,0,.38,.17,16);
  for(let i=0;i<4;i++){
   const r=group(rotor);r.rotation.y=i*PI/2;
   box(r,dark,3.35,0,0,6.65,.057,.29);box(r,paint,6.5,0,0,.26,.061,.302)
  }
  for(const a of [0,PI/2])box(tailRotor,dark,0,0,0,.067,2.22,.13).rotation.x=a;
  orb(main,turq,.47,-.85,-2.14,.165,.173,.147);
  glow(helo,.47,-.94,-2.24,0xbeeeff,5.47,.96);glow(helo,.47,-.94,-2.24,0xd7faff,8.35,.7,.056);
  nav.push(glow(helo,0,2.35,7.21,0xff4631,3.7,.88));
  batch(main,false);batch(rotor,false);
  mesh(rotor,new T.CircleGeometry(6.7,48),unlit(0x101b23,{transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide})).rotation.x=-PI/2
 }
 const from=V(),to=V(),axis=V(0,1,0);
 return (active,time)=>{
  root.visible=active;
  if(!active){spot.intensity=0;return}
  pulse.material.opacity=.35+.17*Math.sin(6*time);
  if(!inside){
   const f=Math.max(0,1-time/5)**2;
   helo.position.set(-32*f+Math.sin(time*.85)*.61,8.9+f*10+Math.sin(time*1.66)*.24,-14.9-f*11);
   helo.rotation.set(.075+.03*Math.sin(2*time),-2.59+f*1.05,.08*Math.sin(time*.9)-f*.21,'YXZ');
   rotor.rotation.y=time*33;tailRotor.rotation.x=time*46;
   for(const o of nav)o.material.opacity=.22+Math.max(0,Math.sin(time*8))*.78;
   from.set(.47,-.94,-2.24).applyQuaternion(helo.quaternion).add(helo.position);
   spot.intensity=485*(1-f);
   SFX.rotor(time,1-f)
  }else{
   from.set(0,5.25,-17.8);spot.intensity=164
  }
  spot.position.copy(from);
  to.set(Math.sin(time*1.44)*.81,0,-16.45+Math.cos(time*1.1)*.84);
  spot.target.position.copy(to);lightShaft.position.copy(from).lerp(to,.5);lightShaft.scale.y=to.distanceTo(from);
  lightShaft.quaternion.setFromUnitVectors(axis,from.sub(to).normalize());
  for(const {o,s,u} of flareSmoke){
   const f=(time*.46+u)%1;
   o.position.set(s*f*.48+Math.sin(time*1.49+f*3.4)*f*.66,.32+3.45*f,.68*f);
   o.material.rotation=u*TAU+time*.42;o.scale.setScalar(.36+f*2.75);o.material.opacity=.36*Math.sin(PI*f)
  }
 }
}
