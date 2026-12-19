'use strict';
const orbGeo=new T.SphereGeometry(1,16,12);
function orb(g,m,x,y,z,w,h,d){
 const o=mesh(g,orbGeo,m,x,y,z);o.scale.set(w,h,d);return o
}
const roundCache=new Map();
function rounded(g,m,x,y,z,w,h,d,r=.005){
 r=Math.min(w*.49,h*.49,d*.49,r);const key=[w,h,d,r].join('_');
 if(!roundCache.has(key)){
  const geo=new T.BoxGeometry(w,h,d,4,4,4),p=geo.attributes.position,n=geo.attributes.normal,q=V(),core=V(),outer=V(w/2,h/2,d/2),max=outer.clone().subScalar(r),min=max.clone().negate();
  for(let i=0;i<p.count;i++){
   q.fromBufferAttribute(p,i);core.copy(q).clamp(min,max);q.sub(core).normalize();n.setXYZ(i,q.x,q.y,q.z);q.multiplyScalar(r).add(core);p.setXYZ(i,q.x,q.y,q.z)
  }
  roundCache.set(key,geo)
 }
 return mesh(g,roundCache.get(key),m,x,y,z)
}
function muzzleShape(g){
 const m=unlit(new T.Color(3,1.3,.24),{transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,map:canvasMap(256,256,k=>{
   k.translate(128,128);k.fillStyle='#ffeca9';for(let j=0;j<18;j++){k.rotate(2.4);k.beginPath();k.moveTo(-9,0);k.lineTo(0,20+rand()*104);k.lineTo(8,0);k.fill()}
   k.fillStyle='white';k.beginPath();k.arc(0,0,20,0,TAU);k.fill()
 })});
 const b=group(g);plane(b,m,0,0,0,.49,.49);plane(b,m,0,0,-.076,.37,.24,PI/2);glow(b,0,0,0,0xff9835,.84,.9);b.visible=false;return b
}
function arsenal(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,innerWidth/innerHeight,.005,4);
 const key=new T.DirectionalLight(0xc9f0ff,2.4),rim=new T.DirectionalLight(0xff924b,3.8),fill=new T.HemisphereLight(0xc5eaff,0x535566,1.22),flame=new T.PointLight(0xff8a30,0,1.55,2);
 key.position.set(-2,3,1);rim.position.set(1,1,-2);scene.add(key,rim,fill,flame);
 const surface=canvasMap(512,512,k=>{
  k.fillStyle='#cdced0';k.fillRect(0,0,512,512);
  for(let i=0;i<130000;i++){k.fillStyle=rand()>.5?'#00000032':'#ffffff41';k.fillRect(rand()*512,rand()*512,1.4,1.4)}
  for(let i=0;i<250;i++){k.fillStyle=rand()>.5?'#ffffff65':'#27282a46';k.fillRect(rand()*512,rand()*512,.6,rand()**3*56)}
 });
 const finish=(c,r,m)=>solid(c,r,m,{map:surface,bumpMap:surface,roughnessMap:surface,bumpScale:.00032});
 const black=finish(0x191d21,.52,.24),steel=finish(0x525964,.39,.61),grey=finish(0x343d44,.42,.49),tan=finish(0x8c816a,.47,.35),edge=finish(0x73767a,.4,.6),rubber=finish(0x13181a,.86,.06),glove=finish(0x343739,.74,.05),sleeve=finish(0x3f4b4e,.89,.02),orange=solid(0xcf6127),hole=solid(0x05070a),led=unlit(0x50ffdf);
 const textMat=(str,sz=60,c='#e1e2dd')=>solid(0xffffff,.64,.1,{transparent:true,depthWrite:false,map:canvasMap(512,128,k=>{k.font=sz+'px Cond';k.fillStyle=c;k.textAlign='center';k.textBaseline='middle';k.fillText(str,256,64,495)})});
 function screw(g,x,y,z,r,axis='x'){
  cylinder(g,edge,x,y,z,r,.003,12,axis);cylinder(g,hole,x-(axis==='x'?.001:0),y,z+(axis==='z'?.001:0),r*.57,.0034,6,axis)
 }
 function hand(g,x,y,z,pistol){
  let h=group(g,x,y,z);h.rotation.z=pistol?-.13:.2;
  const a=V(-.047,-.02,.024),b=pistol?V(-.16,-.28,.32):V(-.28,-.183,.475);
  const end=b.clone().lerp(a,.8);
  const tube=(m,aa,bb,r,s=1)=>{let p=aa.clone().lerp(bb,.5);let o=cylinder(h,m,p.x,p.y,p.z,r,aa.distanceTo(bb),16,'y',s);o.quaternion.setFromUnitVectors(V(0,1,0),bb.clone().sub(aa).normalize());return o};
  tube(sleeve,b,end,.088,.7);tube(glove,end,a,.059,.76);
  for(let j=0;j<6;j++){
   const k=b.clone().lerp(end,.26+j*.128);
   tube(j===5?black:sleeve,k,k.clone().lerp(a,.13),.082-.0036*j,.93)
  }
  tube(rubber,end,end.clone().lerp(a,.25),.067,.99);
  orb(h,glove,-.034,-.01,0,.056,.055,.085);
  rounded(h,rubber,-.07,-.009,.008,.03,.072,.113,.013);
  for(let j=0;j<4;j++){
   const Z=-.059+j*.03;orb(h,glove,0,-.033,Z,.058,.021,.019);orb(h,black,.038,-.012,Z,.021,.036,.018);
   orb(h,black,-.072,-.002,Z,.018,.028,.016);
  }
  const thumb=orb(h,glove,-.048,.034,-.024,.023,.023,.065);thumb.rotation.x=.24;
  orb(h,rubber,-.043,.05,-.068,.022,.021,.034).rotation.x=.33;
  for(let j=0;j<4;j++)orb(h,black,-.066,.034-j*.002,-.045+j*.009,.008,.017,.004).rotation.x=.27;
 }
 function rifle(){
  const rig=group(scene),g=group(rig);let R=(...a)=>rounded(g,...a),B=(...a)=>box(g,...a),C=(...a)=>cylinder(g,...a);
  // Upper and lower receiver, handguard, barrel and flash hider
  R(grey,0,-.002,-.349,.088,.095,.301,.014);R(black,0,-.054,-.346,.082,.057,.237,.008);
  R(tan,0,.008,-.642,.083,.086,.306,.014);
  R(black,0,.018,-.507,.093,.074,.052);
  for(const [z,r,len,m] of [[-.831,.021,.11,steel],[-.81,.032,.04,black],[-.886,.027,.059,grey],[-.929,.033,.075,black],[-.964,.034,.008,edge]])C(m,0,.005,z,r,len,24,'z');
  for(let i=0;i<5;i++)C(black,0,.005,-.879-i*.014,.031,.008,20,'z');
  R(black,0,.05,-.514,.067,.018,.544);
  for(let i=0;i<36;i++){const z=-.244-.015*i;B(steel,0,.063,z,.063,.01,.009);B(grey,0,.069,z,.049,.004,.009)}
  for(let s of [-1,1]){
   for(let j=0;j<7;j++){
    const z=-.549-j*.034;R(hole,s*.041,.023,z,.004,.012,.025);
    R(grey,s*.0415,-.008,z,.005,.014,.025);
   }
   B(black,s*.045,-.012,-.4,.01,.042,.209);B(grey,s*.052,.003,-.395,.005,.009,.157);
   for(let i=0;i<8;i++)B(steel,s*.045,.015,-.24-i*.012,.004,.048,.005);
   R(grey,s*.047,-.037,-.315,.023,.027,.062);
   B(steel,s*.044,.012,-.415,.009,.02,.094);
   B(black,s*.049,.013,-.421,.004,.012,.087);
   B(edge,s*.052,.01,-.404,.003,.008,.035);
  }
  for(const z of [-.25,-.342,-.45,-.525,-.686,-.757])screw(g,-.049,.022,z,.007);
  plane(g,textMat('VK-4   /   5.56',80),-.051,-.017,-.417,.082,.02,-PI/2);
  R(black,0,.025,-.223,.118,.033,.028);R(grey,0,.025,-.206,.073,.028,.017);
  R(black,0,-.011,-.132,.081,.099,.156,.016);
  for(let i=0;i<8;i++)B(grey,-.042,-.015,-.186+i*.014,.004,.058,.006);
  R(tan,0,-.101,-.45,.077,.061,.116);
  const mag=group(rig,0,-.13,-.45);
  rounded(mag,black,0,-.055,0,.067,.18,.1);for(let i=0;i<4;i++)box(mag,grey,-.034,-.048,-.033+.022*i,.006,.136,.01);
  box(mag,orange,0,-.091,0,.072,.015,.103);
  R(rubber,0,-.119,-.312,.064,.148,.077).rotation.x=-.19;
  // Reflex sight with a real aperture and angled hood
  R(black,0,.08,-.383,.094,.035,.126);
  R(grey,0,.098,-.383,.106,.019,.106);
  const oy=.154;
  for(const s of [-1,1]){
   R(black,s*.049,.145,-.399,.014,.094,.056,.005);
   R(steel,s*.052,.147,-.401,.015,.081,.05,.004);
   R(grey,s*.043,.191,-.399,.014,.033,.055,.004).rotation.z=s*.62;
   R(black,s*.045,.147,-.371,.012,.085,.011,.003);
   C(grey,s*.061,.136,-.398,.022,.017,24,'x');
   C(black,s*.072,.136,-.398,.018,.008,24,'x');
   screw(g,s*.032,.083,-.318,.006,'z')
  }
  R(grey,0,.201,-.399,.082,.013,.055,.006);
  R(black,0,.199,-.371,.082,.009,.008,.002);
  R(black,0,.108,-.381,.078,.017,.089);
  R(steel,0,.088,-.334,.063,.02,.018);
  B(led,-.016,.089,-.324,.011,.002,.001);B(orange,.013,.089,-.324,.012,.002,.001);
  plane(g,textMat('ARX   •   04',98,'#b3b7b2'),0,.078,-.318,.04,.011);
  plane(g,unlit(0x57b8d5,{transparent:true,opacity:.08,depthWrite:false}),0,oy,-.392,.086,.082);
  // Side-mounted light and adjustment knobs
  C(grey,-.068,.014,-.698,.025,.146,24,'z');C(black,-.068,.014,-.753,.03,.048,24,'z');C(black,-.068,.014,-.622,.022,.022,24,'z');
  for(let i=0;i<5;i++)C(steel,-.068,.014,-.639-i*.008,.026,.004,20,'z');
  const grip=group(rig);hand(grip,0,-.052,-.584,false);
  orb(g,rubber,-.022,-.11,-.284,.057,.061,.083);
  batch(g,false);batch(grip,false);
  const flash=muzzleShape(rig);flash.position.set(0,.01,-1.01);
  const dot=glow(rig,0,oy,-.397,0xff2811,.019,1);
  orb(rig,unlit(0xff421e),0,oy,-.396,.0016,.0016,.0016);
  return {rig,grip,flash,mag,oy,dot}
 }
 function pistol(){
  const rig=group(scene),g=group(rig);
  rounded(g,black,0,-.046,-.39,.068,.069,.235,.009);
  rounded(g,rubber,0,-.106,-.313,.064,.168,.088,.014).rotation.x=-.19;
  const slide=group(rig);
  rounded(slide,steel,0,0,-.398,.068,.079,.282,.011);
  rounded(slide,black,0,.027,-.397,.062,.032,.275,.008);
  for(const a of [-1,1]){
   for(let j=0;j<7;j++)box(slide,black,.034*a,0,-.28-.009*j,.005,.053,.004).rotation.x=-.23;
   box(slide,black,a*.022,.051,-.295,.018,.02,.025);
   orb(slide,led,a*.021,.055,-.281,.003,.003,.002)
  }
  box(slide,black,0,.051,-.51,.01,.021,.019);orb(slide,orange,0,.057,-.499,.004,.004,.002);
  cylinder(g,black,0,0,-.548,.024,.044,16,'z');
  rounded(g,grey,0,-.078,-.479,.064,.05,.09);
  plane(slide,textMat('K-12   //   9',87),-.035,0,-.43,.117,.027,-PI/2);
  const grip=group(rig);hand(grip,0,-.106,-.318,true);orb(g,glove,.036,-.1,-.28,.053,.057,.07);
  batch(slide,false);batch(g,false);batch(grip,false);
  const flash=muzzleShape(rig);flash.position.set(0,0,-.596);
  return {rig,grip,flash,slide,oy:.055}
 }
 function shotgun(){
  const rig=group(scene),g=group(rig),grip=group(rig);
  const slate=finish(0x596366,.45,.56),shellRed=finish(0xba391f,.62,.22),brass=finish(0xc29d52,.29,.57);
  const R=(...a)=>rounded(g,...a),C=(...a)=>cylinder(g,...a);
  R(black,0,-.045,-.192,.076,.098,.261,.024).rotation.x=.12;
  R(slate,0,-.01,-.384,.078,.115,.296,.016);
  R(black,0,-.066,-.374,.073,.03,.256,.009);
  R(black,0,.033,-.373,.082,.026,.267,.009);
  R(steel,0,.053,-.373,.076,.022,.251);
  for(let i=0;i<17;i++)box(g,black,0,.066,-.264-i*.014,.068,.011,.0085);
  for(const s of [-1,1]){
   R(grey,s*.026,.086,-.319,.018,.036,.03);
   orb(g,led,s*.021,.093,-.302,.003,.003,.002);
   for(const z of [-.29,-.348,-.479])screw(g,.042*s,-.033,z,.006)
  }
  R(black,0,-.023,-.235,.056,.049,.015);
  R(orange,-.02,-.018,-.226,.009,.005,.008);
  R(hole,-.041,.014,-.39,.006,.035,.16,.003);
  R(steel,-.045,.014,-.41,.006,.021,.111,.003);
  R(black,-.058,.01,-.364,.033,.01,.024);
  plane(g,textMat('SP-8   //  12 GA',79),-.042,-.021,-.408,.117,.027,-PI/2);
  R(black,-.051,-.041,-.329,.023,.05,.172);
  for(let j=0;j<4;j++){
   const z=-.268-.036*j;
   C(shellRed,-.067,-.023,z,.014,.089,18);
   C(brass,-.067,.019,z,.0143,.02,18);C(brass,-.067,.03,z,.0155,.004,20);
   C(black,-.067,.032,z,.005,.0015,12);C(rubber,-.067,-.031,z,.016,.034,14)
  }
  for(const [m,z,y,r,l] of [[black,-.766,.022,.025,.514],[steel,-.765,-.037,.023,.499],[black,-.994,-.037,.027,.077],[grey,-1.02,.022,.029,.041],[steel,-.978,.022,.027,.022],[grey,-.843,-.037,.03,.037]]){
   C(m,0,y,z,r,l,24,'z')
  }
  R(grey,0,.05,-.744,.029,.012,.465,.003);
  for(let j=0;j<18;j++)box(g,black,0,.059,-.54-j*.024,.026,.007,.01);
  R(grey,0,.073,-.952,.019,.042,.034);orb(g,unlit(0xff7831),0,.095,-.934,.006,.006,.003);
  R(black,0,-.007,-.928,.062,.1,.036);
  C(grey,-.051,-.013,-.899,.022,.141,16,'z');
  C(black,-.051,-.013,-.954,.028,.05,16,'z');
  rounded(grip,black,0,-.037,-.722,.084,.093,.239,.023);
  for(let j=0;j<15;j++)rounded(grip,slate,0,-.037,-.622-j*.014,.091,.097,.007,.003);
  hand(grip,0,-.079,-.712,false);orb(g,glove,-.024,-.116,-.249,.055,.062,.079);
  batch(g,false);batch(grip,false);
  const flash=muzzleShape(rig);flash.position.set(0,.026,-1.08);return {rig,grip,flash,oy:.094}
 }
 const guns=[rifle(),pistol(),shotgun()];
 function pose(p,t,env,dt){
  // Damped weapon inertia in the player's local frame.
  const forward=camera.getWorldDirection(V()),right=V(1,0,0).applyQuaternion(camera.quaternion);
  const strafe=right.dot(p.vel),speed=forward.dot(p.vel);
  const inertia=p.inertia??={x:0,y:0,dx:0,dy:0,near:0};
  const dist=rayLevel(camera.position,forward).distance;
  inertia.near=stepTo(inertia.near,clamp((1.04-dist)*1.6)*(1-p.ads),14,dt);
  const slices=Math.max(1,Math.ceil(dt*120)),h=dt/slices;
  for(let i=0;i<slices;i++){
   inertia.dx+=h*((-.004*strafe-inertia.x)*245-22*inertia.dx);
   inertia.dy+=h*((-.0018*speed-(p.land||0)*.24-inertia.y)*310-21*inertia.dy);
   inertia.x+=h*inertia.dx;inertia.y+=h*inertia.dy
  }
  const n=p.weapon,gun=guns[n],{rig,grip,flash,mag,slide,oy}=gun;
  for(const g of guns)g.rig.visible=g===gun;
  const shot=n===2,cycle=shot?clamp((.76-p.cool-.15)/.41):0,pump=Math.sin(cycle*PI);
  const slideOffset=p.slide?Math.sin(PI*p.slide/.69):0,throwMotion=p.throwAnim?Math.sin(p.throwAnim*PI/.52):0;
  const a=p.ads,k=p.kick,move=p.motion*(1-.83*a),sway=p.bob,run=p.run,r=p.reload>0?Math.sin(PI*p.reload/p.reloadMax):0,swap=Math.sin(PI*p.switching/.36);
  const small=clamp(cam.aspect/1.45,.52,1);
  const x=[.194,.148,.181][n]*small,y=[-.25,-.18,-.21][n];
  rig.position.set((x+Math.sin(sway)*.012*move+Math.sin(t*1.6)*.0023)*(1-a)+r*.049-run*.072+p.swayX,
   mix(y,-oy,a)+Math.cos(sway*2)*.009*move+Math.sin(t*2.7)*.002*(1-a)+k*.011-r*.096-swap*.35-run*.052+p.swayY-.036*slideOffset-.26*throwMotion-pump*.019,
   mix(n?.026:.012,n?.052:.09,a)+k*.047-r*.008);
  rig.rotation.set(.066*(1-a)+k*[.047,.186,.139][n]+p.swayY*.86+.013*move*Math.cos(sway)-run*.19+.16*r-swap*.36-pump*.095,
    (n?.119:.137)*(1-a)-.41*r+.57*run+p.swayX*.88,-.041*(1-a)-.65*r+.18*run-.021*move*Math.sin(sway)-.21*slideOffset,'YXZ');
  const weight=(1-a)*(1-r)*(1-swap);
  rig.position.x+=inertia.x*weight;
  rig.position.y+=(inertia.y-.043*inertia.near)*weight;
  rig.position.z+=.105*inertia.near*weight;
  rig.rotation.z+=(inertia.x*1.6-.28*inertia.near)*weight;
  rig.rotation.x-=(.33*inertia.near+inertia.dy*.038)*weight;
  // Match the projected aiming reference to the shot ray at full aim.
  if(a>.01){
   const sight=V(0,oy,n===0?-.396:n===1?-.499:-.934).applyQuaternion(rig.quaternion).add(rig.position);
   const align=Math.pow(a,4);
   rig.position.x-=sight.x*align;rig.position.y-=sight.y*align
  }
  grip.position.set(-.04*r,-.14*r,.26*r+pump*.131);grip.rotation.x=-.16*r;
  if(mag)mag.position.y=-.13-.23*r*r;
  if(slide)slide.position.z=.044*k;
  flash.visible=p.flash>0;if(flash.visible){flash.rotation.z=rand()*TAU;flash.scale.setScalar((shot?1.32:.68)+rand()*.45)}
  flame.position.copy(flash.position).applyQuaternion(rig.quaternion).add(rig.position);flame.intensity=p.flash*(shot?5.4:2.5);
  // Transform nearby fixtures into view space as the player turns.
  const cool=V(-1,2,-1),warm=V(1,1,-1);
  let cold=0,hot=0;
  for(const lt of env.lamps){
   const dir=lt.position.clone().sub(camera.position);
   const falloff=lt.intensity/(dir.lengthSq()+18);
   dir.normalize().transformDirection(camera.matrixWorldInverse);
   if(lt.color.b>lt.color.r){cold+=falloff;cool.addScaledVector(dir,falloff)}
   else{hot+=falloff;warm.addScaledVector(dir,falloff)}
  }
  key.position.copy(cool);rim.position.copy(warm);
  key.intensity=1.28+cold*.94+Math.max(0,env.moon.intensity-1.5)*.8;
  rim.intensity=1.24+hot*1.12;
  fill.intensity=.93+Math.min(.52,(cold+hot)*.063);
  cam.fov=60-3*a;cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 }
 return {scene,cam,pose}
}


function soldierTemplate(){
 const base=group(),body=group(base,0,.91,0),legs=[];
 const cloth=solid(0x384044,.85,.05,{map:wear}),vest=solid(0x242b2c,.68,.16,{map:wear}),hard=solid(0x4c585b,.43,.32,{map:wear}),boots=solid(0x121619),gun=solid(0x202327,.34,.62),mask=solid(0x171b1c,.89),band=solid(0xdd4a1f),red=unlit(new T.Color(4,.05,.01)),lens=unlit(new T.Color(3,.23,.09));
 const torso=group(body);
 orb(torso,cloth,0,.276,0,.265,.354,.17);
 orb(torso,cloth,0,-.013,-.012,.253,.148,.168);
 orb(torso,cloth,0,.491,-.002,.306,.147,.158);
 rounded(torso,vest,0,.523,-.092,.47,.165,.209,.061);
 const patch=solid(0xa6a386,.69,.08),fabric=solid(0x596068,.86,.06,{map:wear});
 for(let s of [-1,1]){
  const strap=rounded(torso,fabric,s*.167,.526,.104,.096,.167,.145,.041);
  strap.rotation.z=s*.14;
  for(let i=0;i<5;i++)rounded(torso,vest,s*.214,.21+i*.057,.143,.06,.02,.065,.005);
  rounded(torso,hard,s*.177,.531,.175,.064,.06,.033,.01);
  rounded(torso,patch,s*.226,.088,.154,.032,.036,.018,.006);
  orb(torso,cloth,s*.13,-.049,0,.15,.135,.145);
  rounded(torso,vest,s*.14,-.095,.087,.164,.081,.069,.023);
  cylinder(torso,gun,s*.231,.628,-.202,.013,.342,6).rotation.z=s*.126
 }
 for(let x of [-.08,0,.08])box(torso,patch,x,.43,.239,.045,.009,.009);
 rounded(torso,vest,0,.336,.042,.461,.473,.315,.075);
 rounded(torso,hard,0,.396,.185,.338,.271,.075,.036);
 rounded(torso,vest,0,.388,-.188,.388,.497,.176,.05);
 for(let i=0;i<4;i++){rounded(torso,fabric,(i-1.5)*.101,.206,.204,.091,.18,.091,.018);box(torso,vest,(i-1.5)*.101,.241,.249,.09,.045,.009)}
 for(let i=0;i<3;i++)box(torso,vest,0,.357+i*.051,.221,.32,.021,.014);
 for(const a of [-1,1]){
  rounded(torso,hard,a*.17,.469,.133,.079,.257,.106,.022);
  rounded(torso,cloth,.252*a,.05,.015,.122,.16,.19,.027);
  const shoulder=V(a*.265,.499,0),elbow=V(a*.36,.264,.17),wrist=V(-.124,.411,a===1?.49:.27);
  orb(torso,cloth,shoulder.x,.467,0,.119,.14,.132);
  const limb=(from,to,r,m)=>{
   const center=from.clone().lerp(to,.5),o=orb(torso,m,center.x,center.y,center.z,r,from.distanceTo(to)*.63,r);
   o.quaternion.setFromUnitVectors(V(0,1,0),to.clone().sub(from).normalize())
  };
  limb(shoulder,elbow,.095,cloth);limb(elbow,wrist,.084,cloth);
  orb(torso,vest,wrist.x,wrist.y,wrist.z,.084,.085,.083);
  orb(torso,hard,elbow.x,elbow.y,elbow.z,.092,.096,.083);
  cylinder(torso,band,.298*a,.415,.04,.113,.064).rotation.x=-.58;
  for(let j=0;j<2;j++)box(torso,red,a*.32,.47+j*.035,.118,.074,.02,.018);
 }
 // Helmet, balaclava, comms and luminous visor
 cylinder(torso,mask,0,.624,0,.128,.26);orb(torso,vest,0,.595,.036,.182,.067,.145);
 orb(torso,mask,0,.762,.048,.14,.188,.144);
 orb(torso,hard,0,.84,.025,.173,.147,.187);
 rounded(torso,vest,0,.834,.053,.349,.067,.36,.027);
 rounded(torso,boots,0,.757,.165,.304,.104,.124,.04);
 rounded(torso,lens,0,.767,.232,.249,.036,.023,.011);
 box(torso,red,0,.764,.246,.151,.02,.008);
 for(const a of [-1,1])rounded(torso,gun,a*.153,.761,.016,.067,.151,.115,.025);
 for(let a of [-1,1]){
  rounded(torso,hard,a*.17,.758,.02,.059,.112,.098,.022);
  rounded(torso,vest,a*.125,.86,.192,.053,.041,.013,.005)
 }
 for(let i=0;i<3;i++)box(torso,hard,0,.641+i*.021,.218,.088,.006,.008);
 rounded(torso,vest,0,.667,.174,.165,.097,.083,.045);
 box(torso,gun,0,.889,.194,.079,.096,.065);
 box(torso,hard,0,.025,0,.48,.088,.34);
 box(torso,gun,-.133,.491,.359,.099,.124,.518);box(torso,gun,-.133,.393,.366,.083,.165,.108);
 cylinder(torso,gun,-.133,.508,.687,.036,.257,10,'z');
 cylinder(torso,hard,-.133,.602,.332,.048,.129,12,'z');
 batch(torso,false);
 for(const a of [-1,1]){
  const hip=group(base,.144*a,.903,0),thigh=group(hip);
  orb(thigh,fabric,0,-.215,.009,.131,.302,.128);
 orb(thigh,cloth,0,-.374,.016,.115,.218,.114);
 for(let j=0;j<3;j++)box(thigh,vest,.121*a,-.222+j*.032,.094,.1,.016,.035);rounded(thigh,vest,.078*a,-.219,0,.132,.188,.19,.026);
  cylinder(thigh,boots,0,-.29,.009,.125,.043);
  rounded(thigh,hard,0,-.426,.08,.173,.165,.113,.04);
  batch(thigh,false);
  const shin=group(hip,0,-.427,.024),parts=group(shin);
  orb(parts,fabric,0,-.161,-.041,.103,.25,.111);
 rounded(parts,vest,0,-.126,.04,.14,.167,.066,.029);
  rounded(parts,boots,0,-.348,-.067,.169,.175,.2,.043);
  rounded(parts,boots,0,-.415,.007,.19,.117,.314,.03);batch(parts,false);
  hip.rotation.z=a*.095;legs.push(hip)
 }
 return base
}
function soldier(world,prototype){
 const root=prototype.clone(),body=root.children[0],legs=root.children.slice(1);
 world.add(root);
 const plating=group(body);
 const plate=solid(0x536064,.44,.47,{map:wear}),stripe=solid(0xe98e37,.41,.42),straps=solid(0x1d2123);
 for(let s of [-1,1]){
  rounded(plating,plate,.32*s,.512,.054,.21,.23,.302,.048).rotation.z=-s*.32;
  rounded(plating,stripe,.35*s,.454,.187,.134,.051,.035,.007);
  rounded(plating,plate,.17*s,.241,-.102,.128,.449,.25,.034);
  for(let i=0;i<3;i++)rounded(plating,straps,s*.16,.215+i*.107,.247,.118,.074,.115,.021)
 }
 rounded(plating,plate,0,.425,.26,.282,.243,.073,.026);
 rounded(plating,straps,0,.7,.234,.25,.072,.054,.015);
 rounded(plating,plate,0,.885,.061,.41,.132,.404,.048);
 rounded(plating,stripe,0,.893,.269,.18,.036,.018);
 for(let j=0;j<4;j++)box(plating,stripe,0,.37+.047*j,.301,.157,.013,.01);
 batch(plating,false);plating.visible=false;
 const sensor=glow(body,0,.765,.258,0xff240d,.84,.88,.45);
 const flash=muzzleShape(body);flash.position.set(-.133,.508,.853);
 const shade=shadow(world,0,0,1.52,1.06);
 return {root,body,legs,sensor,flash,shade,plating}
}
