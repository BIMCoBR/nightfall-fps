'use strict';
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI,TAU=PI*2,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b)),mix=(a,b,t)=>a+(b-a)*t;
let seed=7331;
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function canvasMap(w,h,paint,linear=false){
 const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
 const t=new T.CanvasTexture(c);if(!linear)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
}
function noiseTex(n,coarse=false){
 return canvasMap(n,n,k=>{
 const im=k.createImageData(n,n),d=im.data;
 const arrays=[4,8,16,32,64,128,256].map(size=>({size,arr:Float32Array.from({length:size*size},rand)}));
 const smooth=t=>t*t*(3-2*t);
 function val({arr,size},u,v){
  u*=size;v*=size;let x=u|0,y=v|0,fx=smooth(u-x),fy=smooth(v-y),i=(x+1)%size,j=(y+1)%size;
  return mix(mix(arr[x+y*size],arr[i+y*size],fx),mix(arr[x+j*size],arr[i+j*size],fx),fy)
 }
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=4*(x+y*n),u=x/n,v=y/n,r=rand(),f=val(arrays[0],u,v)*.42+val(arrays[1],u,v)*.25+val(arrays[2],u,v)*.155+val(arrays[3],u,v)*.1+val(arrays[4],u,v)*.075,b=(val(arrays[5],u,v)+val(arrays[6],u,v))*.5;
  if(coarse){d[i]=f*255;d[i+1]=b*255;d[i+2]=r*255}
  else {d[i]=d[i+1]=d[i+2]=Math.min(255,97+f*97+b*65+r*69-(r<.04?68:0))}
  d[i+3]=255;
 }
 k.putImageData(im,0,0);
 if(!coarse)for(let i=0;i<1000;i++){k.fillStyle='rgba(25,21,17,'+rand()**3*.36+')';k.fillRect(rand()*n,rand()*n,rand()**3*6+.4,rand()**3*105+2)}
 },coarse);
}
const boxGeo=new T.BoxGeometry(),planeGeo=new T.PlaneGeometry(),groupsCache=new Map();
function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g}
function mesh(g,geo,m,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);g?.add(o);return o}
function box(g,m,x,y,z,w,h,d){const o=mesh(g,boxGeo,m,x,y,z);o.scale.set(w,h,d);return o}
function plane(g,m,x,y,z,w,h,ry=0,rx=0){const o=mesh(g,planeGeo,m,x,y,z);o.scale.set(w,h,1);o.rotation.set(rx,ry,0,'YXZ');return o}
function cylinder(g,m,x,y,z,r,h,n=12,axis='y',top=1){
 const key=n+'-'+top;if(!groupsCache.has(key))groupsCache.set(key,new T.CylinderGeometry(top,1,1,n));
 const o=mesh(g,groupsCache.get(key),m,x,y,z);o.scale.set(r,h,r);if(axis==='z')o.rotation.x=PI/2;else if(axis==='x')o.rotation.z=PI/2;return o
}
function beam(g,m,a,b,w,d=w){
 const dir=b.clone().sub(a),c=a.clone().add(b).multiplyScalar(.5);
 const o=box(g,m,c.x,c.y,c.z,w,dir.length(),d);o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o
}
const solid=(color,roughness=.68,metalness=.15,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
const unlit=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
// Merge static parts sharing a finish into one draw call.
function batch(g,cast=true){
 g.updateMatrixWorld(true);
 const inv=g.matrixWorld.clone().invert(),byMat=new Map(),normal=new T.Matrix3(),v=V();
 g.traverse(o=>{if(!o.isMesh)return;
  if(!byMat.has(o.material))byMat.set(o.material,{p:[],n:[],uv:[],idx:[]});
  const a=byMat.get(o.material),offset=a.p.length/3,geo=o.geometry,att=geo.attributes,mat=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
  normal.getNormalMatrix(mat);
  for(let i=0;i<att.position.count;i++){
   v.fromBufferAttribute(att.position,i).applyMatrix4(mat);a.p.push(v.x,v.y,v.z);
   v.fromBufferAttribute(att.normal,i).applyNormalMatrix(normal);a.n.push(v.x,v.y,v.z);
   a.uv.push(att.uv.getX(i),att.uv.getY(i))
  }
  if(geo.index)for(const id of geo.index.array)a.idx.push(offset+id);else for(let i=0;i<att.position.count;i++)a.idx.push(offset+i)
 });
 g.clear();
 for(const [m,a] of byMat){
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(a.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(a.n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(a.uv,2));geo.setIndex(a.idx);
  const o=mesh(g,geo,m);o.castShadow=cast&&!m.transparent&&!m.isMeshBasicMaterial;o.receiveShadow=true;
 }
 return g
}
let glowMap,wear,noise,shadowMap;
function initMaps(){
 noise=noiseTex(512,true);wear=noiseTex(512);
 for(const t of [wear,noise])t.wrapS=t.wrapT=T.RepeatWrapping;
 glowMap=canvasMap(128,128,k=>{const gr=k.createRadialGradient(64,64,0,64,64,64);[1,.76,.44,.2,.11,.056,.021,0].forEach((a,i)=>gr.addColorStop([0,.045,.095,.2,.33,.52,.76,1][i],'rgba(255,255,255,'+a+')'));k.fillStyle=gr;k.fillRect(0,0,128,128)},true);
 shadowMap=canvasMap(128,128,k=>{const gr=k.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'#000');gr.addColorStop(.4,'#000a');gr.addColorStop(1,'#0000');k.fillStyle=gr;k.fillRect(0,0,128,128)})
}
function glow(g,x,y,z,color,size,opacity=.7,squash=1){
 const o=new T.Sprite(new T.SpriteMaterial({map:glowMap,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending,fog:false,toneMapped:false}));
 o.scale.set(size,size*squash,1);o.position.set(x,y,z);g.add(o);return o
}
function shadow(g,x,z,w,d){
 return plane(g,unlit(0x000000,{map:shadowMap,transparent:true,opacity:.8,depthWrite:false}),x,.018,z,w,d,0,-PI/2)
}
function environment(world,inside=false){
 let tickPlant=null;
 const obstacles=[],lamps=[],beacons=[],staticG=group(world),distant=group(world),special=group(world),floorStuff=group(world);
 const rust=(c,r=.68,m=.18)=>solid(c,r,m,{map:wear,bumpMap:wear,bumpScale:.0018});
 const steel=rust(0x52636c,.48,.48),dark=rust(0x202c33),iron=rust(0x394550),concrete=rust(0x838e91,.89,.02),orange=rust(0xa44b25),yellow=rust(0xe59b32),rubber=solid(0x101419),alum=rust(0x95acb4,.42,.55);
 const bluelit=unlit(new T.Color(3,5,7)),warmlit=unlit(new T.Color(6,1.8,.38)),redlit=unlit(new T.Color(4,.05,.01));
 const obs=(x,z,w,d,h,kind='metal')=>obstacles.push({x,z,w,d,h,l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2,kind});
 const far=unlit(0x0d1e29),farB=unlit(0x172b37);
 world.background=new T.Color(0x344e5e);world.fog=new T.FogExp2(0x263e4d,.025);
 const sky=mesh(world,new T.SphereGeometry(160,28,18),new T.ShaderMaterial({
  uniforms:{noise:{value:noise},flash:{value:0}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D noise;uniform float flash;varying vec3 dir;
  void main(){vec3 v=normalize(dir);vec2 p=v.xz/(max(v.y,0.)+.19)*.18;
  float n=texture2D(noise,p).r*.63+texture2D(noise,p*2.7).r*.24+texture2D(noise,p*5.).r*.13;
  float d=distance(v,normalize(vec3(-.46,.51,-1.)));
  vec3 c=mix(vec3(.044,.094,.13),vec3(.001,.006,.02),smoothstep(.0,.68,v.y));
  c+=(.23+flash*1.6)*vec3(.37,.73,1.)*pow(max(0.,1.-d*.7),4.);
  c*=.14+smoothstep(.25,.79,n)*1.44;
  c+=vec3(.55,.78,.85)*(.009/(d+.03)+flash*.3)*smoothstep(.22,.61,n);
  gl_FragColor=vec4(c*.48,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`
 }));
 const hemi=new T.HemisphereLight(0xb7e6ff,0x354557,.54);world.add(hemi);
 const moon=new T.DirectionalLight(0xb2e5ff,2.4);moon.position.set(-14,28,-19);moon.castShadow=true;
 Object.assign(moon.shadow.camera,{left:-29,right:29,bottom:-29,top:29,near:1,far:90});moon.shadow.mapSize.set(2048,2048);moon.shadow.bias=-.00032;moon.shadow.normalBias=.018;moon.shadow.autoUpdate=false;moon.shadow.needsUpdate=true;world.add(moon);
 const torch=new T.SpotLight(0xfff4de,0,28,.32,.61,1.66);
 torch.castShadow=true;torch.shadow.mapSize.set(768,768);torch.shadow.camera.near=.15;torch.shadow.camera.far=28;torch.shadow.normalBias=.012;torch.shadow.bias=-.00015;torch.shadow.autoUpdate=false;
 world.add(torch,torch.target);
 const muzzle=new T.PointLight(0xff9f4d,0,7);world.add(muzzle);
 function flare(x,y,z,warm,s=1){
  let col=warm?0xff8136:0x9fe5ff;
  glow(special,x,y,z,col,9.8*s,.92);glow(special,x,y,z,warm?0xffcf88:0xe5fbff,2.4*s,.82);glow(special,x,y,z,col,9*s,.58,.035);
 }
 function lamp(x,y,z,warm,energy=140){
  const lt=new T.PointLight(warm?0xff681f:0x91dcff,energy,19,2);lt.position.set(x,y-.32,z);world.add(lt);lamps.push(lt);flare(x,y,z,warm);
  const f=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{tint:{value:lt.color}},
  vertexShader:`varying vec2 coord;varying vec3 norm,eye;void main(){coord=uv;vec4 p=modelViewMatrix*vec4(position,1.);norm=normalMatrix*normal;eye=-p.xyz;gl_Position=projectionMatrix*p;}`,
  fragmentShader:`uniform vec3 tint;varying vec2 coord;varying vec3 norm,eye;
  void main(){float v=pow(coord.y,1.65)*smoothstep(.0,.8,abs(dot(normalize(norm),normalize(eye))));gl_FragColor=vec4(tint,.17*v);
  #include <colorspace_fragment>
  }`});
  mesh(special,new T.CylinderGeometry(.28,y*.61,y,32,1,true),f,x,y*.5,z)
 }
 function beacon(x,y,z){
  box(distant,redlit,x,y,z,.22,.2,.22);beacons.push(glow(special,x,y,z,0xff290d,4,.9))
 }
 const labels={};
 function decal(g,str,x,y,z,w,h,ry=0,c='#eef3ed',bg='',size=169){
  const key=str+c+bg;
  if(!labels[key]){
   let t=canvasMap(512,256,k=>{if(bg){k.fillStyle=bg;k.fillRect(0,0,512,256)}k.fillStyle=c;k.font=size+'px Anton';k.textAlign='center';k.textBaseline='middle';k.fillText(str,256,140,487);
   k.globalCompositeOperation='destination-out';for(let i=0;i<3300;i++){k.globalAlpha=rand()*.65;k.fillRect(rand()*512,rand()*256,rand()*3,rand()*6)}});
   labels[key]=solid(0xffffff,.8,.05,{map:t,transparent:true,depthWrite:false});
  }
  return plane(g,labels[key],x,y,z,w,h,ry)
 }
 const warning=solid(0xffffff,.65,.1,{map:canvasMap(512,64,k=>{k.fillStyle='#192327';k.fillRect(0,0,512,64);k.fillStyle='#efa727';k.transform(1,0,-.55,1,0,0);for(let i=0;i<600;i+=64)k.fillRect(i,0,32,64);for(let i=0;i<3000;i++){k.fillStyle='#1b1d2170';k.fillRect(rand()*550,rand()*64,2,2)}})});
 // Outer wall, steel posts and perimeter fence
 const fence=solid(0x667880,.66,.25,{side:T.DoubleSide,alphaTest:.32,map:canvasMap(512,128,k=>{k.strokeStyle='white';k.lineWidth=1.6;for(let i=-128;i<=640;i+=13){k.beginPath();k.moveTo(i,0);k.lineTo(i+100,128);k.moveTo(i,0);k.lineTo(i-100,128);k.stroke()}})});
 if(!inside){
 for(let side=0;side<4;side++){
  const g=group(staticG);g.rotation.y=side*PI/2;
  for(let i=-18;i<=18;i+=6){
   box(g,concrete,i,.78,-21,5.98,1.56,.5);
   box(g,steel,i,1.59,-21,6,.1,.56);box(g,iron,i-3,1.85,-21,.11,3.7,.12);
   plane(g,fence,i,2.55,-21,6,1.9);box(g,alum,i,3.53,-21,6,.055,.05)
  }
  for(let i=0;i<17;i++){
   let x=rand()*110-55,z=-29-rand()*45,h=4+rand()**2*27,w=4+rand()*11;
   const b=group(distant);b.rotation.y=g.rotation.y;
   box(b,i%2?far:farB,x,h*.5,z,w,h,7);
   for(let j=0;j<h-1;j+=2.6)for(let a=1;a<w-1;a+=1.55)if(rand()>.66)box(b,rand()>.47?bluelit:warmlit,x+a-w/2,j+.8,z+3.51,.85,.46,.05);
   box(b,far,x,h+.95,z,w*.5,1.9,4)
  }
 }
 function crane(x,z,yaw,s){
  const g=group(distant,x,0,z);g.rotation.y=yaw;g.scale.setScalar(s);
  for(const a of [-1,1])for(const b of [-1,1]){
    beam(g,iron,V(6*a,0,4*b),V(3*a,15,2*b),1.15,.88);
    beam(g,steel,V(3*a,16,1.6*b),V(1,25,1.6*b),.55);
    beam(g,dark,V(1,25,1.6*b),V(-21,15,1.6*b),.11);
    beam(g,dark,V(1,25,1.6*b),V(10,15,1.6*b),.16)
  }
  for(const b of [-1,1]){
   box(g,iron,-5,15,1.65*b,35,1.25,1.1);box(g,steel,-5,16.9,1.65*b,35,.11,.12);
   for(let j=-22;j<12;j++)box(g,steel,j,16.25,b*1.65,.07,1.4,.07);
   beam(g,dark,V(-13,15,b),V(-13,8,b),.046);
  }
  box(g,dark,8,17,0,6,3,4);box(g,iron,-13,7.4,0,5.7,1.8,2.5);
  box(g,dark,-4,14,0,2.4,3.2,2.5);box(g,warmlit,-4,13.7,1.27,2.1,1,.04);
  g.updateMatrixWorld();for(const p of [V(1,25.5,0),V(-22,17,1.5),V(10,18.6,0)]){g.localToWorld(p);beacon(p.x,p.y,p.z)}
 }
 crane(14,-31,-.23,1.06);crane(-29,-26,.91,.72);crane(-35,14,-1.86,1.12);crane(33,10,1.3,1.26);crane(-12,33,3,.87);
 for(let i=0;i<13;i++){
  const a=i/13*TAU,r=34+rand()*20,x=Math.sin(a)*r,z=Math.cos(a)*r,h=14+rand()*16;
  cylinder(distant,iron,x,h/2,z,1.15,h,16,'y',.65);for(let j=0;j<3;j++)cylinder(distant,orange,x,h-j*2-1,z,.9,1);
  beacon(x,h+.1,z);
 }


 const paints=[0x345368,0x823e31,0x31524d,0xc08637,0x526576].map(c=>rust(c,.57,.24));
 function container(x,z,rot,id,y=0){
  const g=group(staticG,x,y,z),m=paints[id%paints.length];g.rotation.y=rot?PI/2:0;
  box(g,m,0,1.3,0,6.1,2.52,2.43);
  for(const s of [-1,1]){
   const f=group(g);f.rotation.y=s===1?0:PI;
   for(let j=0;j<20;j++)box(f,m,-2.85+j*.3,1.3,1.23,.172,2.34,.075);
   for(const h of [.11,2.49]){
    box(f,m,0,h,1.24,6.18,.16,.12);box(f,m,3.045,h,0,.12,.17,2.5);
    for(const a of [-1,1])box(f,steel,a*2.99,h,1.25,.18,.17,.14);
   }
   for(const a of [-1,1]){
    box(f,m,a*2.98,1.3,1.24,.15,2.4,.13);
    box(f,m,3.08,1.29,a*.59,.1,2.33,1.15);
    for(const h of [.37,1.15,2.1])box(f,iron,3.15,h,1.07*a,.12,.095,.34);
    for(const j of [.28,.81]){
     cylinder(f,alum,3.17,1.3,j*a,.034,2.35,6);box(f,steel,3.2,1.03,j*a,.05,.06,.36);
    }
   }
   if(id%3!==1)decal(f,id%2?'ARCTIC':'NORD',-.38,1.45,1.274,2.7,1.06,0,'#a5afb0');
   decal(f,'NFU  7042',2.03,2,1.277,1.36,.41);
   plane(f,warning,2.61,.39,1.277,.46,.21);
   plane(f,warning,3.21,1.82,-.53,.39,.24,PI/2);
  }
  obs(x,z,rot?2.57:6.34,rot?6.34:2.57,y+2.6)
 }
 for(const [x,z,r,i,t] of [
 [-6.4,10,1,1,0],[6.4,10,1,0,1],[-15.1,14,0,0,1],[15,14,0,1,0],
 [-13,1.6,0,2,0],[13,1.6,0,1,1],[-16,-9,1,0,1],[16,-9,1,2,0],
 [-6,-8,0,0,0],[6,-8,0,1,0],[-13,-18.5,0,1,1],[14,-18.5,0,0,1],
 [-10,19,0,2,0],[10,19,0,3,1],[-19.1,6.7,1,4,1],[19.1,6.7,1,0,1]
 ]){
  container(x,z,r,i);if(t)container(x,z,r,i+2,2.6)
 }
 function warehouse(x,z,yaw,mark){
  const g=group(staticG,x,0,z);g.rotation.y=yaw;
  box(g,iron,0,4,-2,18,8,4);
  for(let i=-9;i<=9;i+=.3)box(g,steel,i,5.25,.02,.08,5.25,.12);
  box(g,dark,0,6.36,.11,18,.2,.29);box(g,iron,0,8.05,0,18.5,.3,.9);
  for(let j=-8;j<=8;j+=1.36)box(g,j>1&&j<7?warmlit:dark,j,7.23,.12,1.22,1.02,.08);
  for(const s of [-1,1]){
   box(g,concrete,6.27*s,2.75,.16,5.45,5.5,.42);
   box(g,orange,6.27*s,.72,.39,5.44,.52,.06);
   box(g,steel,3.56*s,2.62,.39,.33,5.24,.42);
   box(g,steel,8.8*s,3.15,.42,.3,6.3,.3);
   plane(g,warning,3.57*s,1.2,.614,.32,2.3);
   for(let j=0;j<3;j++){
    const x=(3.5+j*1.35)*s;
    cylinder(g,yellow,x,.61,1.22,.11,1.22);
    cylinder(g,rubber,x,.9,1.22,.115,.21)
   }
  }
  box(g,dark,0,2.59,.05,6.95,5.18,.1);
  for(let i=0;i<32;i++)box(g,steel,0,.09+i*.16,.144,6.9,.132,.11);
  box(g,dark,0,5.32,.66,8,.27,1.7);box(g,warmlit,0,5.13,1.33,4,.09,.13);
  decal(g,mark,-6.27,3.34,.39,5.3,4.7);
  decal(g,'SEKTOR',6.25,3.85,.39,3.9,1.38);decal(g,mark,6.25,2.48,.39,3.8,2.2,0,'#ffb550');
  const lat=yaw!==0;obs(x,z,lat?1.15:18,lat?18:1.15,8.1,'stone');
  const p=V(0,5,1.65).applyAxisAngle(V(0,1,0),yaw);lamp(x+p.x,5,z+p.z,true,155)
 }
 warehouse(0,-19.8,0,'07');warehouse(-20.3,-4.4,PI/2,'04');warehouse(20.3,-4.4,-PI/2,'09');
 const cargo=rust(0x626959),trim=rust(0x303b3c,.58),wood=rust(0x8e7155);
 function crate(x,z,n=1){
  for(let i=0;i<n;i++){
   const g=group(staticG,x,i*1.32,z);
   box(g,cargo,0,.65,0,1.39,1.27,1.39);
   for(let j=0;j<4;j++){
    const s=group(g);s.rotation.y=j*PI/2;
    for(const a of [-1,1]){
     box(s,trim,a*.63,.65,.693,.13,1.3,.07);
     box(s,trim,0,.65+a*.56,.705,1.46,.13,.084);
     box(s,alum,a*.39,.95,.731,.11,.21,.057);
    }
    box(s,trim,0,.95,.72,1.31,.04,.05);
    for(let b=0;b<6;b++)box(s,cargo,b*.16-.4,.5,.7,.082,.55,.055);
    if(j%2===0)decal(s,'NF-7',.3,.51,.74,.34,.21,0,'#101820','#b99754')
   }
   for(let j of [-.61,.61])box(g,trim,j,1.27,0,.16,.096,1.39);
  }
  obs(x,z,1.47,1.47,n*1.32)
 }
 for(let a of [[-3.5,7.7],[3.5,11.9],[-8.75,4.65,2],[-10.25,4.65],[1.6,2.7,2],[.1,2.7],[3.1,2.7],[-2.8,-3.3],[-4.3,-3.3,2],[8.65,-4.35],[10.15,-4.35,2],[13.2,8.6,2],[13.2,7.1],[-13.3,-5],[-11.75,-5],[4.5,-13.7],[-10.6,-14,2],[-4.6,17.4],[10.6,-13.7]])crate(...a);
 function barrier(x,z,rot){
  const g=group(staticG,x,0,z);g.rotation.y=rot?PI/2:0;
  box(g,concrete,0,.2,0,3.8,.4,.83);box(g,concrete,0,.71,0,3.8,.83,.47);
  for(const s of [-1,1]){
   box(g,concrete,0,.46,.29*s,3.8,.35,.15).rotation.x=-s*.48;
   plane(g,warning,0,.91,.24*s,3.8,.25,s>0?0:PI);
  }
  obs(x,z,rot?.83:3.8,rot?3.8:.83,1.13,'stone');
 }
 for(const a of [[-1.6,11.9,0],[4.8,6.05,0],[-5,.15,1],[6,-1.7,1],[-12,9.5,0],[13.8,-2,0],[-3.4,-13.8,0],[1.5,-5.7,0],[-14,-13.5,0],[0,20,0]])barrier(...a);
 function drum(x,z){
  cylinder(staticG,orange,x,.55,z,.37,1.1,20);
  for(const y of [.05,.34,.8,1.1])cylinder(staticG,iron,x,y,z,.382,.043,20);
  cylinder(staticG,concrete,x,.56,z,.372,.16,20);obs(x,z,.72,.72,1.11)
 }
 for(const a of [[-4.58,8.8],[-4.51,9.62],[4.15,2.55],[4.87,2.95],[11.7,9.9],[-8.64,-5.82],[-9.5,-5.57],[-7.6,14.4],[8.58,-12.1]])drum(...a);
 for(const [x,z,warm,y,dir] of [[-8.3,8,false,7.5,1],[9,5,true,6.5,-1],[-9,-6,false,8,1],[10,-12,false,9,-1],[4,19,true,7,-1]]){
  const g=group(staticG,x,0,z);cylinder(g,steel,0,y/2,0,.114,y);cylinder(g,iron,0,1,0,.24,2);
  cylinder(g,yellow,0,.83,0,.25,.3);box(g,steel,dir*.87,y,0,2.1,.14,.12);
  beam(g,iron,V(0,y-1.4,0),V(dir*1.6,y,0),.09);
  for(const a of [-1,1]){
   const f=group(g,dir*1.75,y-.14,a*.37);f.rotation.z=dir*.43;
   box(f,dark,0,0,0,.76,.26,.68);
   box(f,warm?warmlit:bluelit,0,-.15,0,.71,.055,.61);
  }
  lamp(x+dir*1.99,y-.41,z,warm,warm?175:270);obs(x,z,.46,.46,y)
 }
 for(const [ax,az,bx,bz,h,l] of [[-8.3,8,-9,-6,7.5,8],[9,5,10,-12,6.5,9],[-8.3,8,4,19,7.5,7],[-9,-6,-19,-12,8,8],[10,-12,18,-20,9,10]]){
  for(let j=0;j<2;j++){let a=V(ax,h,az);
  for(let i=1;i<=16;i++){const t=i/16,b=V(mix(ax,bx,t),mix(h,l,t)-Math.sin(PI*t)*(1.3+j*.8),mix(az,bz,t));beam(staticG,rubber,a,b,.032);a=b}}
 }
 for(let j=0;j<11;j++){
  const x=rand()*36-18,z=rand()*35-17;
  for(let i=0;i<10;i++)box(staticG,i%3?wood:rubber,x+rand()*2,.019,z+rand()*2,.08+rand()*.16,.025,.02+rand()*.07).rotation.y=rand()*TAU
 }
 for(const [x,z] of [[-5,6.6],[5,13.4],[9.2,2.9],[-8,-6.6],[-15,12.6],[15,-5.7]]){
   box(staticG,iron,x,.86,z,.135,1.72,.14);box(staticG,dark,x,1.55,z,.25,.68,.26);obs(x,z,.22,.21,1.89);box(staticG,warmlit,x,1.62,z+.14,.12,.43,.045);
   glow(special,x,1.62,z+.22,0xff621c,3.9,.87);glow(special,x,1.62,z+.22,0xff9439,3,.64,.06)
 }
 }else{
   tickPlant=powerHall({world,staticG,distant,special,lamp,flare,obs,rust,steel,dark,iron,concrete,orange,yellow,rubber,alum,bluelit,warmlit,redlit,decal,warning,fence});
 }
 batch(staticG);batch(distant,false);


 const surface=canvasMap(2048,2048,(k,n)=>{
  k.fillStyle='#41474c';k.fillRect(0,0,n,n);k.translate(n/2,n/2);k.scale(n/44,n/44);
  const rect=(x,z,w,d,c)=>{k.fillStyle=c;k.fillRect(x,z,w,d)};
  for(let i=-21;i<22;i+=4){rect(-22,i,44,.023,'#262b31');rect(i,-22,.024,44,'#252b2f')}
  for(let s of [-1,1]){
   rect(3.9*s,-20,.105,40,'#d79832');rect(s*4.12,-20,.047,40,'#ab824c');
   rect(s*10.4,-20,.1,40,'#bfbdac');
   for(let j=-20;j<22;j+=4){
    rect(s*10.4,j,s*8,.08,'#a9aca5');rect(2*s,j,.115,1.8,'#bbb8ad')
   }
   for(let i=0;i<20;i++)rect(3.9*s,-18+i*.23,2.4*s,.12,'#b59240')
  }
  for(const z of [-17,5,14.7]){rect(-4,z,8,.12,'#c7c7b9');rect(-4,z+.25,8,.045,'#c7c7b9')}
  for(const j of [-10.8,9.6,18.3]){
   k.save();k.translate(0,j);k.scale(1,1.9);k.fillStyle='#b9bdbb';k.font='1.2px Anton';k.textAlign='center';k.fillText(inside?'03':'07',0,0);k.restore()
  }
  for(const s of [-1,1])for(let j=-18;j<21;j+=8){
   rect(s*3.35,j,.47,1.85,'#151c1f');
   for(let a=0;a<15;a++)rect(s*3.35,j+.12*a,.47,.055,'#83888c')
  }
  if(inside){
   k.strokeStyle='#e7ae4b';k.lineWidth=.09;
   for(const [x,z] of [[-6.1,7.55],[6.6,5.45],[-6.9,-6.34],[6,-8.6]]){
    k.beginPath();k.arc(x,z,2.95,0,TAU);k.stroke();
    for(let i=0;i<48;i++){k.save();k.translate(x,z);k.rotate(TAU*i/48);rect(-.018,3,.12,.17,'#c9963b');k.restore()}
   }
  }
  for(let i=0;i<90000;i++)rect(rand()*44-22,rand()*44-22,rand()*.07,rand()*.09,'#171c2250');
  for(const ob of obstacles){
   k.shadowColor='#000f';k.shadowBlur=42;k.fillStyle='#05090d';k.fillRect(ob.l,ob.t,ob.w,ob.d);
  }
  k.shadowBlur=0
 });
 const mirror=new T.WebGLRenderTarget(640,360,{type:T.HalfFloatType,depthBuffer:true});
 const mirrored=new T.PerspectiveCamera();
 // Pack four projected light masks per texture. Sample in world XZ, no vertical flip.
 function bakeVisibility(first){
  const n=512, pixels=new Uint8Array(n*n*4);
  const c=document.createElement('canvas');c.width=c.height=n;
  const k=c.getContext('2d',{willReadFrequently:true});
  k.setTransform(n/44,0,0,n/44,n/2,n/2);
  for(let channel=0;channel<4;channel++){
   const L=lamps[first+channel].position;
   k.fillStyle='#fff';k.fillRect(-22,-22,44,44);k.fillStyle='#333';
   for(const o of obstacles){
    const scale=L.y/Math.max(.05,L.y-o.h);
    const corners=[[o.l,o.t],[o.r,o.t],[o.r,o.b],[o.l,o.b]];
    const far=corners.map(([x,z])=>[L.x+(x-L.x)*scale,L.z+(z-L.z)*scale]);
    for(let i=0;i<4;i++){
     const j=(i+1)%4;
     k.beginPath();k.moveTo(...corners[i]);k.lineTo(...corners[j]);k.lineTo(...far[j]);k.lineTo(...far[i]);k.fill()
    }
    k.fillRect(o.l,o.t,o.w,o.d)
   }
   const data=k.getImageData(0,0,n,n).data;
   for(let i=0;i<data.length;i+=4)pixels[i+channel]=data[i]
  }
  const map=new T.DataTexture(pixels,n,n);map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
  return map
 }
 const groundM=new T.ShaderMaterial({uniforms:{visibilityA:{value:bakeVisibility(0)},visibilityB:{value:bakeVisibility(4)},outside:{value:inside?0:1},refl:{value:mirror.texture},tex:{value:surface},noise:{value:noise},time:{value:0},useMirror:{value:1},lightPos:{value:lamps.map(l=>l.position)},lightColor:{value:lamps.map(l=>l.color.clone().multiplyScalar(l.intensity*.01))},flash:{value:0},gun:{value:V()},torchDir:{value:V()},torchOn:{value:0}},
 vertexShader:`varying vec3 wp;varying vec4 screen;
 void main(){vec4 pos=modelMatrix*vec4(position,1.);wp=pos.xyz;screen=projectionMatrix*viewMatrix*pos;gl_Position=screen;}`,
 fragmentShader:`uniform float time,useMirror,flash;uniform float torchOn;uniform vec3 torchDir;uniform vec3 gun,lightPos[8],lightColor[8];uniform sampler2D tex,noise,refl,visibilityA,visibilityB;
 uniform float outside;
 varying vec3 wp;varying vec4 screen;
 void main(){
 vec2 uv=wp.xz;
 vec3 n=texture2D(noise,uv*.113).rgb;
 vec3 b=texture2D(noise,uv*.47).bgr;
 float wet=smoothstep(.35,.56,n.r*.68+.24*b.b+n.g*.08);
 vec3 a=texture2D(tex,vec2(wp.x,-wp.z)/44.+.5).rgb;
 float grain=clamp(.44+n.b*.58+b.g*.27+n.g*.29,.3,1.7);
 vec3 v=normalize(cameraPosition-wp);
 float fresnel=pow(1.-clamp(v.y,0.,1.),3.);
 vec2 rip=texture2D(noise,uv*.36+vec2(.01,-.025)*time).gb-.5;
 vec2 distortion=((n.gb-.5)*.064+(b.gr-.5)*.081)*(1.-wet*.89)+rip*.009;
 if(outside>.5 && wet>.08){
  vec2 cell=floor(uv*2.7);
  float seed=fract(sin(dot(mod(cell,100.),vec2(14.31,73.41)))*5371.4);
  float age=fract(time*1.76+seed*9.);
  vec2 delta=fract(uv*2.7)-.5+vec2(seed-.5,fract(seed*17.)-.5)*.37;
  float r=length(delta);
  float pulse=r-age*.31;
  distortion+=delta/(r+.01)*sin(105.*pulse)*exp(-abs(pulse)*31.)*.061*(1.-age)*wet;
 }
 vec2 coord=screen.xy/screen.w*vec2(.5,-.5)+.5;
 coord+=distortion*vec2(.38,1.);
 vec2 smear=vec2(.0018,.0055)*(1.-wet*.89);
 vec3 ref=texture2D(refl,coord).rgb*.5+
 .25*(texture2D(refl,coord+smear).rgb+texture2D(refl,coord-smear).rgb);
 vec4 shadeA=texture2D(visibilityA,uv/44.+.5,1.35);
 vec4 shadeB=texture2D(visibilityB,uv/44.+.5,1.35);
 vec3 ambient=vec3(.105,.18,.24)+flash*vec3(.6,.81,1.);
 vec3 spec=vec3(.0);
 for(int i=0;i<8;i++){
 vec3 toLight=lightPos[i]-wp;float dist=length(toLight);vec3 l=toLight/dist;
 vec3 light=lightColor[i]*min(1.35,23./(dist*dist))*max(.0,l.y);
 float visibility=i<4?shadeA[i]:shadeB[i-4];
 light*=visibility;
 ambient+=light;
 float ss=dot(normalize(vec3(distortion.x*3.,1.,distortion.y*2.)),normalize(v+l));
 spec+=light*(pow(max(0.,ss),38.)*.37+pow(max(0.,ss),240.)*.84);
 }
 float spot=smoothstep(.949,.993,dot(-v,torchDir))*torchOn;
 ambient+=vec3(1.,.96,.89)*spot*min(9.,80./(1.+pow(length(wp-cameraPosition),1.85)));
 vec3 rgb=a*(grain*grain)*(1.-.6*wet)*ambient+spec*(.18+wet*.7);
 rgb+=gun.z*vec3(1.,.51,.19)*a*4./(1.+distance(gun.xy,uv));
 float factor=(.055+fresnel*.12+wet*(.21+.53*fresnel))*mix(.45,1.,smoothstep(.0,.08,a.g));
 rgb+=useMirror*ref*factor+(1.-useMirror)*factor*vec3(.07,.14,.19);
 float depth=length(wp-cameraPosition)*.022;
 rgb=mix(rgb,vec3(.023,.055,.078),1.-exp(-depth*depth));
 gl_FragColor=vec4(rgb,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 plane(floorStuff,groundM,0,0,0,44,44,0,-PI/2);
 // Rain near the player and small impact flashes on wet paving.
 const rainGeo=new T.BufferGeometry(),rainBuf=new Float32Array(1700*6),speeds=[];
 for(let i=0;i<rainBuf.length;i+=6){rainBuf[i]=rand()*40-20;rainBuf[i+1]=rand()*15;rainBuf[i+2]=rand()*40-20;speeds.push(11+rand()*10)}
 rainGeo.setAttribute('position',new T.BufferAttribute(rainBuf,3).setUsage(T.DynamicDrawUsage));
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xc2e8ff,transparent:true,opacity:.195,depthWrite:false,blending:T.AdditiveBlending}));
 rain.frustumCulled=false;floorStuff.add(rain);
 const rings=mesh(floorStuff,planeGeo,new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{time:{value:0}},vertexShader:`varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`varying vec2 p;uniform float time;void main(){vec2 i=floor(p*1.95);float a=fract(sin(dot(i,vec2(54.21,21.34)))*3123.65);
 float t=fract(time*.84+a*16.);float d=length(fract(p*1.95)-.2-.6*vec2(a,fract(a*23.)));
 float k=(1.-smoothstep(.01,.033,abs(d-t*.26)))*(1.-t)*(1.-t);
 gl_FragColor=vec4(.55,.78,.9,k*.26);}`}));
 rings.scale.set(42,42,1);rings.rotation.x=-PI/2;rings.position.y=.006;
 const evac=group(world,0,.026,-16.45);
 const ringMat=unlit(0x43fbd1,{side:T.DoubleSide,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});
 for(let r of [2.05,2.19])mesh(evac,new T.RingGeometry(r,r+.054,64),ringMat).rotation.x=-PI/2;
 for(let a=0;a<6;a++)glow(evac,Math.cos(a*PI/3)*2,.36,Math.sin(a*PI/3)*2,0x33ffbd,1.4,.65,2.1);
 evac.visible=false;
 let thunder=12,storm=0;
 function update(t,dt,camera){
  const pos=camera.position;
  const aim=camera.getWorldDirection(groundM.uniforms.torchDir.value);
  const on=torch.intensity>0;
  groundM.uniforms.torchOn.value=on?1:0;
  torch.position.copy(pos).add(V(.085,-.125,-.04).applyQuaternion(camera.quaternion));
  torch.target.position.copy(pos).addScaledVector(aim,9);
  torch.shadow.needsUpdate=on;
  sky.position.copy(pos);thunder-=dt;storm=Math.max(0,storm-dt*3);
  if(!inside&&thunder<=0){thunder=12+rand()*16;storm=1;SFX.thunder()}
  const f=cfg.lightning&&!inside?(storm>.75?storm:storm<.55?storm*1.6:0):0;
  sky.material.uniforms.flash.value=groundM.uniforms.flash.value=f;moon.intensity=1.45+f*6;hemi.intensity=.54+f*1.8;
  beacons.forEach((s,j)=>s.material.opacity=.3+.68*Math.max(0,Math.sin(t*2.9+j*.56))**4);
  groundM.uniforms.time.value=rings.material.uniforms.time.value=t;
  groundM.uniforms.gun.value.set(muzzle.position.x,muzzle.position.z,muzzle.intensity*.026);
  rain.visible=!inside;rings.visible=!inside&&cfg.quality!==0;ringMat.opacity=.56+.34*Math.sin(t*5);
  if(inside){tickPlant(t,evac.visible);moon.intensity=1.03;hemi.intensity=.74;return}
  const n=[650,1280,1700][cfg.quality];rainGeo.setDrawRange(0,n*2);
  for(let i=0;i<n*6;i+=6){
   let x=rainBuf[i]-dt*2.9,y=rainBuf[i+1]-dt*speeds[i/6],z=rainBuf[i+2];
   if(y<0){y+=15;x=pos.x+rand()*40-20;z=pos.z+rand()*40-20}
   rainBuf[i]=x;rainBuf[i+1]=y;rainBuf[i+2]=z;rainBuf[i+3]=x+.037;rainBuf[i+4]=y+speeds[i/6]*.012;rainBuf[i+5]=z
  }rainGeo.attributes.position.needsUpdate=true
 }
 function reflect(renderer,camera){
  groundM.uniforms.useMirror.value=cfg.quality===0?0:1;
  if(!cfg.quality)return;
  mirrored.copy(camera,false);mirrored.position.y*=-1;mirrored.rotation.x*=-1;mirrored.rotation.z*=-1;
  floorStuff.visible=false;renderer.setRenderTarget(mirror);renderer.clear();renderer.render(world,mirrored);renderer.setRenderTarget(null);floorStuff.visible=true;
 }
 return {obstacles,evac,update,reflect,mirror,moon,muzzle,torch,lamps,sky,floorStuff};
}
