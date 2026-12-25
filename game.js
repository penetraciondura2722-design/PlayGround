const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);

let W=0,H=0,scale=1,started=false,paused=false;
let money=0,served=0,day=1,minute=480;
const upgrades={pump:false,shop:false,lights:false};
const story={suspect:'',clues:0,cashGap:0,competitor:38,rank:1,chapter:1};
const carWorld={x:500,y:540,angle:Math.PI/2,speed:0,inCar:false};
const player={x:500,y:430,w:30,h:38,dir:'down',step:0,anim:0};
const keys={};
const stations=[{x:330,y:290},{x:520,y:290},{x:710,y:290}];
const cars=[];
const decor=[];
const seeds=[31,47,63,79,95];

function resize(){
  const dpr=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight;
  canvas.width=W*dpr; canvas.height=H*dpr; canvas.style.width=W+'px'; canvas.style.height=H+'px';
  ctx.setTransform(dpr,0,0,dpr,0,0); scale=Math.max(.72,Math.min(1.25,W/1100));
}
addEventListener('resize',resize); resize();

function rnd(n){ const x=Math.sin(n*12.9898)*43758.5453; return x-Math.floor(x); }
for(let i=0;i<150;i++) decor.push({x:rnd(i+1)*2200-600,y:rnd(i+91)*1100-250,t:rnd(i+211)});

function worldPoint(wx,wy){ const ox=W/2-540*scale, oy=H/2-410*scale; return {x:ox+wx*scale,y:oy+wy*scale}; }
function inBounds(x,y){ const p=worldPoint(x,y); return p.x>-100&&p.x<W+100&&p.y>-100&&p.y<H+100; }

function spawnCar(){
  if(cars.length>=4) return;
  const spot=stations[Math.floor(Math.random()*stations.length)];
  if(cars.some(c=>c.spot===spot)) return;
  const palette=['#d95e43','#e7c85d','#5a91a5','#7d6b88','#e8e2ba'];
  cars.push({spot, x:spot.x, y:180, targetY:spot.y+44, type:Math.floor(Math.random()*4), color:palette[Math.floor(Math.random()*palette.length)], state:'arriving', wait:0});
}

function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function roundRect(x,y,w,h,r,c){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=c;ctx.fill();}
function line(x1,y1,x2,y2,c,w=1){ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}

function draw(){
  ctx.save(); ctx.scale(scale,scale);
  const ox=-540+(W/2/scale), oy=-410+(H/2/scale); ctx.translate(ox,oy);

  rect(-300,-300,1800,1200,'#86ad72');
  // sandy road
  rect(-300,145,1800,375,'#d9c994');
  rect(-300,290,1800,7,'#b9ad82');
  rect(-300,485,1800,7,'#b9ad82');
  ctx.setLineDash([26,24]); line(-300,365,1500,365,'#eee7ba',5); ctx.setLineDash([]);

  // road texture
  for(let i=0;i<55;i++){const x=(i*73)%1300-120,y=(i*137)%500+150; rect(x,y,2+rnd(i)*5,2+rnd(i+2)*4,'#c2b77f');}

  // station building
  roundRect(220,190,620,190,8,'#4f6f5d');
  rect(232,202,596,166,'#dce0be');
  rect(232,202,596,35,'#f1e8c5');
  rect(220,174,620,28,'#315242');
  // roof supports / awning
  rect(220,202,620,12,'#edc56a');
  rect(220,214,620,18,'#ef7042');
  // windows/door
  rect(268,250,155,118,'#2f4a40'); rect(278,260,135,108,'#79a38d');
  line(345,260,345,368,'#315242',7); line(278,314,413,314,'#315242',5);
  rect(695,250,105,118,'#2f4a40'); rect(705,260,85,108,'#79a38d');
  rect(465,250,145,118,'#335245'); rect(475,260,125,108,'#a4bea0');
  // sign
  roundRect(492,82,150,72,8,'#26382f'); rect(500,90,134,56,'#f1e7c2');
  ctx.fillStyle='#e76142';ctx.font='bold 15px Nunito';ctx.textAlign='center';ctx.fillText('RUTA',567,112);ctx.font='900 30px Black Han Sans';ctx.fillText('84',567,137);
  // pump islands
  stations.forEach((s,i)=>{
    roundRect(s.x-75,s.y+10,150,54,8,'#c7bc90'); roundRect(s.x-62,s.y+18,124,38,5,'#ece2bc');
    rect(s.x-53,s.y-20,106,44,'#f1ead0'); rect(s.x-48,s.y-14,96,32,upgrades.pump?'#70a489':'#ef7042');
    ctx.fillStyle='#26382f';ctx.font='900 18px DM Mono';ctx.textAlign='center';ctx.fillText(i===0?'RON':i===1?'DIE':'GAS',s.x,s.y+8);
    roundRect(s.x-18,s.y-55,36,38,5,'#ef7042'); rect(s.x-12,s.y-49,24,26,'#26382f');
  });

  // roadside details
  roundRect(115,220,80,150,5,'#526b57'); rect(125,232,60,35,'#ecdfaf'); ctx.fillStyle='#26382f';ctx.font='900 11px Nunito';ctx.textAlign='center';ctx.fillText('TIENDA',155,254);rect(126,280,58,70,'#315242');
  // vending/bags
  roundRect(810,340,75,42,5,'#d96b4c');roundRect(820,348,55,25,3,'#f2dda2');
  // desert plants
  decor.forEach(d=>{if(d.x<-300||d.x>1100||d.y<130||d.y>600)return; const p=d.t>.5?'#4f7e58':'#6e955d';ctx.fillStyle=p;ctx.beginPath();ctx.ellipse(d.x,d.y,5,10,0,0,7);ctx.fill();});
  // fence left
  for(let x=-220;x<105;x+=55){rect(x,100,5,85,'#b4a96f');}line(-220,125,105,125,'#a99f69',4);line(-220,158,105,158,'#a99f69',4);

  // coche del jugador
  if(!carWorld.inCar) drawRoadCar(carWorld.x,carWorld.y,'#596458',false); 
  else drawRoadCar(carWorld.x,carWorld.y,'#596458',true);
  // cars
  cars.forEach(c=>drawCar(c));
  if(!carWorld.inCar) drawPlayer();
  ctx.restore();
}

function drawCar(c){
  const x=c.x,y=c.y;
  ctx.save();ctx.translate(x,y);
  roundRect(-46,-25,92,50,15,c.color);roundRect(-30,-38,60,20,10,c.color);
  roundRect(-24,-34,20,14,5,'#88a79b');roundRect(5,-34,20,14,5,'#88a79b');
  rect(-38,-12,76,22,c.color);rect(-42,-4,84,12,c.color);
  roundRect(-36,20,18,12,5,'#26382f');roundRect(18,20,18,12,5,'#26382f');
  rect(-46,-16,8,16,'#f0c45d');rect(38,-16,8,16,'#f0c45d');
  ctx.restore();
}

function drawRoadCar(x,y,color,active){
  ctx.save();ctx.translate(x,y);ctx.rotate(carWorld.angle);
  roundRect(-27,-15,54,30,8,color);roundRect(-10,-12,20,24,4,'#324037');
  roundRect(-33,-13,7,10,2,'#d4bd79');roundRect(-33,3,7,10,2,'#d4bd79');
  ctx.restore();
}

function drawPlayer(){
  const p=worldPoint(player.x,player.y); ctx.save();ctx.translate(p.x/scale,p.y/scale);
  // shadow
  ctx.fillStyle='rgba(38,54,47,.22)';ctx.beginPath();ctx.ellipse(0,16,15,6,0,0,7);ctx.fill();
  // legs
  rect(-10,7,8,16,'#315245');rect(3,7,8,16,'#315245');
  // body
  roundRect(-14,-10,28,23,6,'#d9a43f');rect(-14,-8,28,7,'#ef7042');
  // arms
  rect(-19,-5,7,18,'#c98f67');rect(12,-5,7,18,'#c98f67');
  // head
  ctx.fillStyle='#c98f67';ctx.beginPath();ctx.arc(0,-20,11,0,7);ctx.fill();
  ctx.fillStyle='#5b4033';ctx.beginPath();ctx.arc(0,-24,12,Math.PI,7);ctx.fill();ctx.fillStyle='#c98f67';ctx.fillRect(-10,-23,20,5);
  ctx.restore();
}

function update(dt){
  if(!started||paused)return;
  let dx=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);
  let dy=(keys.ArrowDown||keys.s?1:0)-(keys.ArrowUp||keys.w?1:0);
  if(dx||dy){ const len=Math.hypot(dx,dy);dx/=len;dy/=len;player.x+=dx*170*dt;player.y+=dy*170*dt;player.anim+=dt*10;if(dx>0)player.dir='right';if(dx<0)player.dir='left';if(dy>0)player.dir='down';if(dy<0)player.dir='up'; }
  player.x=Math.max(-20,Math.min(1060,player.x));player.y=Math.max(100,Math.min(650,player.y));
  // conducción lenta y top-down: entrar/salir con E
  if(carWorld.inCar){
    const accel=(keys.ArrowUp||keys.w?1:0)-(keys.ArrowDown||keys.s?1:0);
    const steer=(keys.ArrowRight||keys.d?1:0)-(keys.ArrowLeft||keys.a?1:0);
    carWorld.speed+=accel*38*dt;carWorld.speed*=Math.pow(.985,dt*60);
    carWorld.speed=Math.max(-55,Math.min(95,carWorld.speed));
    if(Math.abs(carWorld.speed)>3)carWorld.angle+=steer*1.7*dt*(carWorld.speed/70);
    carWorld.x+=Math.cos(carWorld.angle)*carWorld.speed*dt;
    carWorld.y+=Math.sin(carWorld.angle)*carWorld.speed*dt;
    carWorld.x=Math.max(-350,Math.min(1450,carWorld.x));carWorld.y=Math.max(-150,Math.min(850,carWorld.y));
  }
  minute+=dt*5; if(minute>=1080){minute=480;day++; toast('Cae la noche — nuevo turno');}
  cars.forEach(c=>{if(c.state==='arriving'){c.y+=35*dt;if(c.y>=c.targetY)c.state='waiting';}});
}

function tick(t){const dt=Math.min(.033,(tick.last?t-tick.last:16)/1000);tick.last=t;update(dt);draw();updateClock();requestAnimationFrame(tick)}
requestAnimationFrame(tick);

function updateClock(){const h=Math.floor(minute/60)%24,m=Math.floor(minute%60);$('clock').textContent=String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');const names=['LUN','MAR','MIÉ','JUE','VIE','SÁB','DOM'];$('dayName').textContent=names[(day-1)%7]+' '+day;}

function toast(text){const el=$('toast');el.textContent=text;el.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove('show'),1800)}

function interact(){
  if(!started||paused)return;
  let nearest=null,dist=999;
  cars.forEach(c=>{const d=Math.hypot(player.x-c.x,player.y-c.y);if(d<dist){dist=d;nearest=c}});
  if(carWorld.inCar){carWorld.inCar=false;player.x=carWorld.x;player.y=carWorld.y+35;toast('Bajaste del vehículo');return}
  if(Math.hypot(player.x-carWorld.x,player.y-carWorld.y)<55&&!carWorld.inCar){carWorld.inCar=true;toast('Conduciendo');return}
  if(nearest&&dist<95){ openDialog(nearest); return; }
  // shop interaction
  if(Math.hypot(player.x-155,player.y-315)<70){toast('Tienda cerrada — vuelve mañana');return;}
  toast('Explora cerca de los vehículos');
}

function openDialog(car){
  paused=true;const d=$('dialog');d.hidden=false;
  $('portrait').textContent='🚗';$('speaker').textContent=['MARTA','ELENI','TOMÁS','ROBERTO'][car.type];
  $('dialogText').textContent=['¿Me llenas el tanque y limpias el vidrio?','Unas 20 pesitos de nafta, por favor.','Estoy justo de tiempo, ¡rápido!','¿Cómo va el turno, joven?'][car.type];
  $('dialogAction').onclick=()=>serve(car,d);
}
function serve(car,d){
  d.hidden=true;paused=false;
  const earnings=40+(upgrades.pump?10:0)+(upgrades.shop?15:0);
  money+=earnings;served++;cars.splice(cars.indexOf(car),1);$('money').textContent=money;
  $('questProgress').style.width=Math.min(100,served/3*100)+'%';$('questCount').textContent=Math.min(served,3)+' / 3';
  toast('+ $'+earnings+' · ¡Buen servicio!');
  if(served===3){setTimeout(()=>{toast('Meta cumplida: $100 extra');money+=100;$('money').textContent=money},600)}
  story.cashGap+=Math.floor(Math.random()*8)+3;
  if(served===8&&story.clues===0){story.clues=1;story.suspect='Empleado del turno noche';toast('Pista: falta efectivo en el cierre')}
}

$('startBtn').onclick=()=>{$('startScreen').classList.add('off');started=true;spawnCar();setTimeout(spawnCar,3000);toast('Atiende a los conductores')};
$('actionBtn').addEventListener('pointerdown',e=>{e.preventDefault();interact()});
$('dialogAction').addEventListener('pointerdown',e=>e.stopPropagation());
document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key;const set=e=>{e.preventDefault();keys[key]=true};b.addEventListener('pointerdown',set);b.addEventListener('pointerup',()=>keys[key]=false);b.addEventListener('pointerleave',()=>keys[key]=false);});
document.querySelectorAll('.slot').forEach(s=>s.onclick=()=>{document.querySelectorAll('.slot').forEach(x=>x.classList.remove('selected'));s.classList.add('selected')});
addEventListener('keydown',e=>{const k=e.key.length===1?e.key.toLower:e.key;if(k==='e'||k==='E')interact();keys[k]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventEvent?.()});
addEventListener('keyup',e=>{const k=e.key.length===1?e.key.toLower:e.key;keys[k]=false});
setInterval(()=>{if(started&&!paused&&cars.length<(upgrades.lights?4:3)&&Math.random()<(upgrades.lights?.75:.5))spawnCar()},5000);

$('upgradeFab').onclick=()=>{paused=true;$('upgradePanel').hidden=false};
$('closeUpgrades').onclick=()=>{$('upgradePanel').hidden=true;paused=false};
document.querySelectorAll('.upgrade').forEach(btn=>btn.onclick=()=>{
  const type=btn.dataset.upgrade;
  const costs={pump:250,shop:500,lights:800};
  if(upgrades[type]){toast('Mejora ya instalada');return}
  if(money<costs[type]){toast('Te faltan $'+(costs[type]-money));return}
  money-=costs[type];upgrades[type]=true;$('money').textContent=money;
  btn.classList.add('done');btn.querySelector('b').textContent='LISTO';toast('¡Mejora instalada!');
  if(type==='shop')toast('Kiosco expreso activo');
});
