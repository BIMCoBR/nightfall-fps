'use strict';
window.SFX=(()=>{
 let ac,master,amb,noiseBuf,echo,playing=false;
 function volume(){if(!ac)return;master.gain.setTargetAtTime(cfg.muted?0:cfg.volume*.008,ac.currentTime,.025)}
 function init(){
  if(ac){ac.resume().catch(()=>{});return}
  if(!window.AudioContext)return;
  ac=new AudioContext();
  master=ac.createGain();const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-13;limiter.ratio.value=7;
  master.connect(limiter);limiter.connect(ac.destination);volume();
  const buffer=(secs,ch)=>ac.createBuffer(ch,Math.floor(ac.sampleRate*secs),ac.sampleRate);
  noiseBuf=buffer(3,1);const array=noiseBuf.getChannelData(0);for(let i=0;i<array.length;i++)array[i]=Math.random()*2-1;
  const impulse=buffer(1.38,2);
  for(let i=0;i<2;i++){
   let a=impulse.getChannelData(i);
   for(let j=0;j<a.length;j++){let t=j/ac.sampleRate;a[j]=(Math.random()*2-1)*Math.pow(1-j/a.length,3.8)*(t<.07?.014:t<.21?1:.52)}
  }
  echo=ac.createConvolver();echo.buffer=impulse;
  let wet=ac.createGain();wet.gain.value=.29;echo.connect(wet);wet.connect(master);
  amb=ac.createGain();amb.gain.value=.0001;amb.connect(master);
  for(let [hz,v,type] of [[1150,.081,'lowpass'],[3800,.024,'highpass'],[94,.19,'lowpass']]){
   const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();
   src.loop=true;src.buffer=noiseBuf;src.playbackRate.value=.85+Math.random()*.3;
   filter.type=type;filter.frequency.value=hz;gain.gain.value=v;
   src.connect(filter);filter.connect(gain);gain.connect(amb);src.start()
  }
  for(const f of [40,40.2,60.1,79.8]){
   let o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.017;o.connect(g);g.connect(amb);o.start()
  }
 }
 function tone(type,hz,end,v,d,delay=0,pan=0,reverb=false,attack=.003){
  if(!ac||cfg.muted||!cfg.volume)return;
  const time=ac.currentTime+delay;let node,osc,freq;
  if(['bandpass','lowpass','highpass'].includes(type)){
   osc=ac.createBufferSource();osc.buffer=noiseBuf;osc.loop=true;node=ac.createBiquadFilter();node.type=type;node.Q.value=.74;
   osc.connect(node);freq=node.frequency;
  }else{osc=node=ac.createOscillator();osc.type=type;freq=osc.frequency}
  freq.setValueAtTime(hz,time);freq.exponentialRampToValueAtTime(end,time+d*.8);
  const gain=ac.createGain(),panner=ac.createStereoPanner();
  gain.gain.setValueAtTime(.00001,time);gain.gain.exponentialRampToValueAtTime(v,time+attack);gain.gain.exponentialRampToValueAtTime(.00001,time+d);
  panner.pan.value=clamp(pan,-1,1);node.connect(gain);gain.connect(panner);panner.connect(master);if(reverb)panner.connect(echo);
  if(osc.buffer)osc.start(time,Math.random()*1.7);else osc.start(time);osc.stop(time+d+.04)
 }
 const click=(t=0,v=.18)=>{tone('bandpass',3200,1200,v,.085,t);tone('triangle',890,540,v*.58,.052,t+.018)};
 function shot(pistol=false,dist=0,pan=0){
  const v=dist?Math.min(.62,5.4/dist):1,drift=.94+Math.random()*.12;
  tone('lowpass',(dist?1700:4400)*drift,170,.93*v,.32,0,pan,true,.001);
  tone('bandpass',(pistol?3700:2100)*drift,550,.81*v,.19,.003,pan,true,.001);
  tone('sine',pistol?185:153,42,.86*v,.238,.002,pan,false);
  tone('lowpass',550,85,.72*v,.62,.042,pan,true);
  tone('highpass',4500,7600,.2*v,.096,.018,pan);
  if(!dist){
   click(.068,.095);
   if(p.weapon===2){tone('lowpass',820,72,.72,.69,.006,0,true);tone('sine',112,34,.69,.38)}
   const indoor=currentMap===1;
   for(const side of [-1,1]){
    const wall=rayLevel(camera.position,V(side,0,0).applyQuaternion(camera.quaternion)).distance;
    const d=Math.min(wall,30);
    tone('bandpass',indoor?1950:1020,290,(indoor?.24:.14)/(1+d*.086),indoor?.39:.27,.012+d/171,side*.73,true)
   }
  }
 }
 function ui(f){if(ac)tone('sine',f,f*.92,.082,.09)}
 let beat=-1,rotorTick=-1;
 function music(t,phase,wave,map){
  if(!ac||!playing||cfg.muted||!cfg.music)return;
  const tempo=.3125,b=Math.floor(t/tempo);
  if(beat===b)return;beat=b;
  const step=b%16,bass=[41.2,32.7,36.71,30.87][(b>>4)%4],level=phase==='fight'?1:.45;
  if(step===0||step===8){
   tone('sine',bass*2.005,bass*2,.072*level,2.38,0,-.18,true,.24);
   tone('triangle',bass*3,bass*3.01,.027*level,2.95,0,.26,true,.35)
  }
  if(step%4===0||step===11||step===14){
   tone('sine',bass*1.52,bass,.139*level,.46,0,0,false,.01);
   if(phase==='fight')tone('lowpass',220,62,.143,.243)
  }
  if(phase==='fight'&&wave>=2&&step%2)tone('highpass',5700,3300,.019,.118,0,step%4>1?.41:-.41);
  if(phase==='evac'&&step%2===0)tone('triangle',330,494,.044,.39,0,-.27,true);
  if(map&&step===13)tone('bandpass',1530,938,.055,.65,0,.56,true)
 }
 function ambient(on){playing=on;if(amb)amb.gain.setTargetAtTime(on?.92:0,ac.currentTime,.14)}
 return {init,ui,volume,ambient,shot,click,music,
 rotor(t,f){
  let index=Math.floor(t*8.6);
  if(index===rotorTick||f<.04||!playing)return;
  rotorTick=index;
  tone('lowpass',310,85,.18*f,.33,0,Math.sin(t*.51)*.36,true,.014);
  tone('sine',69,47,.081*f,.22,0,-.12)
 },
 skid(){tone('bandpass',870,205,.27,.87,0,-.1,false,.04);tone('lowpass',407,110,.48,.72)},
 land(){tone('lowpass',330,58,.51,.35);tone('bandpass',2100,700,.16,.29,.03)},
 boom(){tone('sine',108,31,.99,.84,0,0,true);tone('lowpass',3800,86,1.14,1.62,0,0,true);tone('lowpass',480,51,.93,2.56,.106,-.16,true);tone('bandpass',1350,248,.7,.62,.034,.31,true)},
 pump(){tone('lowpass',1090,52,.96,.9,0,0,true);tone('sine',97,31,.81,.39);tone('bandpass',1300,272,.54,.42,.18,-.21);click(.26,.26);click(.49,.24)},
 brass(d){const v=.057/(1+d*.3);tone('triangle',3440,3080,v,.088,0,.68);tone('sine',4850,4530,v*.45,.13,.012,.65)},
 impact(stone,d,pan){
  const v=.19/(1+d*.09);
  tone(stone?'lowpass':'bandpass',stone?1150:4130,340,v,.21,d/343,pan,true);
  if(!stone)tone('triangle',2600+Math.random()*1500,1290,v*.31,.22,d/343+.011,pan,true)
 },
 step(run){if(currentMap===0)tone('highpass',2200,6400,run?.047:.023,.27,.026,Math.sin(p.bob+1)*.32);tone('lowpass',540,80,.27,.25);tone('bandpass',1700,740,run?.078:.045,.24,.02)},
 reload(d){click(0);click(d*.31,.26);tone('lowpass',580,250,.32,.4,d*.51);click(d*.59);click(d*.88,.23)},
 hit(head,kill){tone('bandpass',1700,260,.4,.15);if(head)tone('sine',1750,1300,.16,.18);if(kill){tone('triangle',790,340,.16,.21,.03);tone('sine',120,64,.28,.32)}},
 hurt(){tone('lowpass',630,130,.75,.44);tone('sine',91,48,.4,.43)},
 thunder(){tone('lowpass',224,62,.85,2.95,.36,-.33,true,.06);tone('lowpass',180,49,.86,3.4,.72,.24,true,.11)},
 cue(win){(win?[330,494,660,988]:[494,330,247]).forEach((f,i)=>tone('triangle',f,f,.14,.56,.14*i,0,true))}
 }
})();
