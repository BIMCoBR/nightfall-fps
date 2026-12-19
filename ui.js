'use strict';
const $=id=>document.getElementById(id);
const icons={
lamp:'M5 3h14v5l-4 5v8H9v-8L5 8zM5 7h14 M10 13h4',
map:'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3z M9 2v17 M15 5v17',
edit:'M3 7h3m5 0h10 M3 17h10m5 0h3 M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
grenade:'M8 7V4h7v3 M12 4l5-1 5 7 M12 7a7 7 0 1 1-.01 0 M6 12h12 M6 16h12 M10 8v12m4-12v12',
jump:'M3 20h18 M12 4v12 M6 10l6-6 6 6',
sound:'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 5q7 7 0 14',
muted:'M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6',
full:'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
small:'M3 9h6V3 M15 3v6h6 M21 15h-6v6 M9 21v-6H3',
play:'M5 3 21 12 5 21Z',pause:'M8 5v14 M16 5v14',
keys:'M3 5h18q1 0 1 1v12q0 1-1 1H3q-1 0-1-1V6q0-1 1-1Z M6 9h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M6 12h.1m3.9 0h.1m3.9 0h.1m3.9 0h.1M8 15.5h8',
settings:'M10 2h4l.6 2.7 2 .9L19 4.2l2.8 3-1.6 2.4.7 1.8L23 12v3l-2.7.5-.9 1.7 1.1 2.3-3.1 2.1-2-1.6-2 .4L13 23H9.8L9 20.1l-1.9-.9-2.2 1.1-2.3-3 1.5-2-.7-1.9L1 13V9.5L4 9l.9-1.9-1-2.2 3.2-2.1 2 1.6Z M15.7 12a3.7 3.7 0 1 1-7.4 0 3.7 3.7 0 1 1 7.4 0',
cup:'M6 3H18V9a6 6 0 0 1-12 0Z M6 5H2q0 7 5 7m11-7h4q0 7-5 7 M12 15v5 M8 21h8',
pin:'M12 22S4 14 4 9a8 8 0 1 1 16 0c0 5-8 13-8 13Z M14.8 9a2.8 2.8 0 1 1-5.6 0 2.8 2.8 0 1 1 5.6 0',
close:'M5 5l14 14m0-14L5 19',cross:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',shield:'M12 2l8 3v7q0 6-8 10-8-4-8-10V5Z',home:'M2 11l10-9 10 9M5 9v12h5v-6h4v6h5V9',
aim:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v6m0 10v6M1 12h6m10 0h6',
target:'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 12h.1',
reload:'M4 10a8 8 0 1 1 2 8 M4 4v6h6',swap:'M3 7h17l-4-4M21 17H4l4 4'
};
const svg=n=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[n]+'"/></svg>';
document.querySelectorAll('[data-icon]').forEach(n=>n.innerHTML=svg(n.dataset.icon));
const cfg={map:0,endless:0,startGun:0,records:{},music:true,aimSens:58,light:100,shake:true,difficulty:1,quality:1,sens:50,volume:65,fov:73,showfps:false,lightning:true,muted:false,best:0};
try{Object.assign(cfg,JSON.parse(localStorage.getItem('nightfall07-v1')))}catch{}
if(!cfg.campaignV1){cfg.campaignV1=true;cfg.endless=2;cfg.map=0}
const campaign=()=>cfg.endless===2;
const mapNames=['Hafen 07','Kraftwerk 03'],gunInfo=['Sturmgewehr  ·  30 Schuss  ·  Vollautomatisch','Pistole  ·  12 Schuss  ·  Präzise auf kurze Distanz','Pumpgun  ·  8 Patronen  ·  Streut im Nahkampf'];
const recordKey=()=>[cfg.map,cfg.endless,cfg.difficulty].join('-');
const personalBest=()=>cfg.records[recordKey()]??(recordKey()==='0-0-1'?cfg.best:0);
function syncMission(){
 for(const row of document.querySelectorAll('.optionGroup'))[...row.children].forEach((el,j)=>el.setAttribute('aria-pressed',j===cfg[row.dataset.setting]?'true':'false'));
 const l=mapNames[cfg.map];
 $('mapLabel').textContent=l;$('loc').textContent=$('loadingName').textContent=l.toUpperCase();
 $('localTime').textContent=cfg.map?'04:36 UHR':'02:14 UHR';
 $('modeLabel').textContent=cfg.endless===1?'Endlos':'Evakuierung';
 $('brief').textContent=cfg.endless===1?'Halte so lange wie möglich durch. Mit jeder Welle werden die Gegner stärker.':'Überlebe drei Angriffswellen '+(cfg.map?'im Kraftwerk':'im Frachthafen')+' und erreiche die Evakuierungszone.';
 $('modeInfo').textContent=cfg.endless===1?'Überlebe so viele Wellen wie möglich. Nach jeder Welle erhältst du Nachschub.':'Wehre drei Wellen ab und erreiche '+(cfg.map?'Ausgang 03 im Kraftwerk.':'Tor 07 im Hafen.');
 if(campaign()){
 $('mapLabel').textContent='2 Stufen';$('modeLabel').textContent='Kampagne';
 $('brief').textContent='Kämpfe dich durch den Hafen. Sichere den Checkpoint und zerstöre die Kampfdrohne im Kraftwerk.';
 $('modeInfo').textContent='Stufe 01 · Hafen 07 → Checkpoint & Upgrade → Stufe 02 · Kraftwerk 03';
}
$('gunInfo').textContent=gunInfo[cfg.startGun];$('best').textContent=fmt(personalBest())
}
for(const row of document.querySelectorAll('.optionGroup'))[...row.children].forEach((el,j)=>el.onclick=()=>{
 if(row.dataset.setting==='map'&&campaign())cfg.endless=0;
 cfg[row.dataset.setting]=j;if(campaign())cfg.map=0;syncMission();save()
});
const save=()=>{try{localStorage.setItem('nightfall07-v1',JSON.stringify(cfg))}catch{}};
const fmt=v=>Math.round(v).toLocaleString('de-DE');
function syncUI(){
 syncMission();
 $('mute').innerHTML=svg(cfg.muted||!cfg.volume?'muted':'sound');
 $('mute').title=cfg.muted||!cfg.volume?'Ton einschalten':'Ton ausschalten';
 window.SFX?.volume();
 save();
}
syncUI();
$('mute').onclick=()=>{if(!cfg.volume){cfg.volume=65;$('volume').value=65;cfg.muted=false}else cfg.muted=!cfg.muted;syncUI();window.SFX?.ui(540)};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}};
$('full').hidden=!document.fullscreenEnabled;
document.addEventListener('fullscreenchange',()=>{$('full').innerHTML=svg(document.fullscreenElement?'small':'full')});
$('rows').innerHTML=[['Bewegen','W A S D'],['Umsehen','Maus Pfeiltasten'],['Feuern','Linksklick'],['Visier','Rechtsklick'],['Nachladen','R'],['Waffenlampe','F'],['Waffe wechseln','1 2 3 Mausrad'],['Granate werfen','G'],['Sprinten','Umschalt'],['Ducken','C'],['Springen / Aufsteigen','Leertaste'],['Rutschen','Sprint + C'],['Pause','Esc P'],['Karte einblenden','Tab'],['Ton','M']].map(([label,keys])=>'<div class="row">'+label+'<div>'+keys.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')+'</div></div>').join('');
document.querySelectorAll('[data-panel]').forEach(btn=>btn.onclick=()=>{
 $('done').textContent=btn.dataset.panel==='missions'?'Übernehmen':'Zurück';
 $('panel').classList.toggle('choosing',btn.dataset.panel==='missions');
 for(const id of ['settings','controls','missions'])$(id).hidden=btn.dataset.panel!==id;
 for(const el of $('settings').querySelectorAll('input,select')){
   el.value=cfg[el.id];el.checked=!!cfg[el.id];
   function update(){if(el.type==='range')el.nextElementSibling.textContent=el.value+(el.id==='fov'?'°':['aimSens','light','volume'].includes(el.id)?'%':'')}
   el.oninput=()=>{cfg[el.id]=el.type==='checkbox'?el.checked:+el.value;if(el.id==='volume')cfg.muted=false;update();syncUI()};update();
 }
 $('panel').showModal()
});
$('done').onclick=$('close').onclick=()=>$('panel').close();
$('panel').onclick=e=>{if(e.target===$('panel')){const b=$('panel').getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)$('panel').close()}};
document.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{if(!b.closest('#touch'))window.SFX?.ui(360)}));
function textureTitle(){
 const c=document.createElement('canvas'),k=c.getContext('2d');c.width=850;c.height=210;
 for(let i=0;i<30000;i++){k.fillStyle='rgba(6,15,20,'+Math.random()**3*.47+')';k.fillRect(Math.random()*850,Math.random()*210,Math.random()**6*3+0.6,Math.random()*1.7)}
 $('home').style.setProperty('--wear','url('+c.toDataURL()+')');
}
textureTitle();
document.addEventListener('mousemove',e=>{if(!$('menu').hidden&&!$('panel').open)$('art').style.transform='translate('+((.5-e.clientX/innerWidth)*1.5)+'%, '+((.5-e.clientY/innerHeight)*1.3)+'%)'});
{
const r=$('rain'),k=r.getContext('2d'),drops=Array.from({length:190},()=>[Math.random(),Math.random(),Math.random()]),sparks=Array.from({length:36},()=>[Math.random(),Math.random(),Math.random()]);
let last=0;
function drizzle(t){
 requestAnimationFrame(drizzle);
 if($('menu').hidden||t-last<31||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const dt=Math.min(.07,(t-last)*.001);last=t;
 if(r.width!==innerWidth||r.height!==innerHeight){r.width=innerWidth;r.height=innerHeight}
 k.clearRect(0,0,r.width,r.height);
 for(const d of drops){
  const l=(d[2]*18+6),s=dt*(.65+d[2]*1.3);
  d[0]-=s*.22*r.height/r.width;d[1]+=s;
  if(d[0]<0)d[0]++;if(d[1]>1)d[1]--;
  k.strokeStyle='rgba(198,230,252,'+(.055+.2*d[2])+')';k.beginPath();k.moveTo(d[0]*r.width,d[1]*r.height);k.lineTo(d[0]*r.width+l*.22,d[1]*r.height-l);k.stroke();
 }
 k.fillStyle='#ff883a';k.shadowBlur=6;k.shadowColor='#ff5a14';
 for(const d of sparks){d[0]=(d[0]-dt*.04+1)%1;d[1]=(d[1]-dt*(.04+d[2]*.08)+1)%1;k.globalAlpha=d[2]*Math.sin(d[1]*Math.PI);k.fillRect(d[0]*r.width,d[1]*r.height,d[2]*4,1.5)}
 k.shadowBlur=0;k.globalAlpha=1;
}
requestAnimationFrame(drizzle)
}
