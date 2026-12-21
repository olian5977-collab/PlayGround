(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const scoreEl = document.getElementById('score');
  const coinsEl = document.getElementById('coins');
  const startBtn = document.getElementById('start');

  const world = { w: 4200, h: 720 };
  const keys = { left:false, right:false, jump:false };
  let scale = 1, cameraX = 0, state = 'menu', score = 0, coinCount = 0, tick = 0;

  const player = { x:110, y:500, w:34, h:46, vx:0, vy:0, facing:1, onGround:false, inv:0 };
  const platforms = [
    {x:0,y:650,w:720,h:70,t:'ground'}, {x:800,y:650,w:720,h:70,t:'ground'},
    {x:1600,y:650,w:680,h:70,t:'ground'}, {x:2380,y:650,w:620,h:70,t:'ground'},
    {x:3090,y:650,w:1110,h:70,t:'ground'},
    {x:260,y:520,w:150,h:28,t:'brick'}, {x:470,y:440,w:210,h:28,t:'brick'},
    {x:920,y:530,w:170,h:28,t:'brick'}, {x:1120,y:430,w:150,h:28,t:'brick'},
    {x:1450,y:520,w:150,h:28,t:'brick'}, {x:1740,y:430,w:240,h:28,t:'brick'},
    {x:2130,y:520,w:150,h:28,t:'brick'}, {x:2500,y:470,w:190,h:28,t:'brick'},
    {x:2780,y:390,w:180,h:28,t:'brick'}, {x:3220,y:520,w:170,h:28,t:'brick'},
    {x:3500,y:440,w:190,h:28,t:'brick'}, {x:3760,y:540,w:150,h:28,t:'brick'}
  ];
  const pipes = [{x:640,y:565,w:90,h:85},{x:1300,y:545,w:100,h:105},{x:2240,y:565,w:90,h:85},{x:3460,y:565,w:100,h:85}];
  const enemies = [{x:850,y:610,dir:-1},{x:1680,y:610,dir:-1},{x:2550,y:610,dir:-1},{x:3300,y:610,dir:-1}].map(e=>({...e,w:38,h:40,vx:-55,alive:true,dead:0}));
  const coins = [];
  [[335,475],[535,395],[590,395],[980,485],[1170,385],[1220,385],[1810,385],[1860,385],[1910,385],[2170,475],[2540,425],[2590,425],[2830,345],[2880,345],[3270,475],[3550,395],[3600,395],[3800,495],[3990,455]].forEach(([x,y])=>coins.push({x,y,r:13,taken:false,bob:Math.random()*6}));
  let particles=[];

  function resize(){
    const dpr=Math.min(devicePixelRatio||1,2); canvas.width=innerWidth*dpr; canvas.height=innerHeight*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0); scale=Math.max(.78,Math.min(1.12,innerHeight/720));
  }
  addEventListener('resize',resize); resize();

  function rect(a,b,c,d,fill){ctx.fillStyle=fill;ctx.fillRect(a,b,c,d)}
  function roundRect(x,y,w,h,r,fill){ctx.fillStyle=fill;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}

  function reset(){
    Object.assign(player,{x:110,y:500,vx:0,vy:0,facing:1,onGround:false,inv:0});
    cameraX=0; score=0; coinCount=0; particles=[]; state='play';
    enemies.forEach((e,i)=>{e.x=[850,1680,2550,3300][i];e.y=610;e.dir=-1;e.vx=-55;e.alive=true;e.dead=0});
    coins.forEach(c=>c.taken=false); scoreEl.textContent='000000'; coinsEl.textContent='× 00'; startBtn.style.display='none';
  }
  startBtn.onclick=reset;

  const keyMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump'};
  addEventListener('keydown',e=>{if(keyMap[e.code]){keys[keyMap[e.code]]=true;e.prevent.preventDefault?.()}});
  addEventListener('keyup',e=>{if(keyMap[e.code])keys[keyMap[e.code]]=false});
  function bind(id,name){const b=document.getElementById(id);const on=e=>{e.preventDefault();keys[name]=true;b.classList.add('active')};const off=e=>{e.preventDefault();keys[name]=false;b.classList.remove('active')};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)}
  bind('left','left');bind('right','right');bind('jump','jump');

  function overlaps(a,b){return a.x<a.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
  function pxRect(a,b){return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y}

  function update(dt){
    if(state!=='play')return; tick+=dt;
    const accel=keys.left?-1450:keys.right?1450:0;
    player.vx+=accel*dt; if(!accel)player.vx*=Math.pow(.001,dt); player.vx=Math.max(-280,Math.min(280,player.vx));
    if(keys.jump&&player.onGround){player.vy=-620;player.onGround=false}
    if(!keys.jump&&player.vy<-230)player.vy=-230;
    if(keys.left)player.facing=-1;if(keys.right)player.facing=1;
    player.vy+=1500*dt;

    player.x+=player.vx*dt; collide(false);
    player.y+=player.vy*dt; player.onGround=false; collide(true);

    if(player.x<0)player.x=0;if(player.x+player.w>world.w)player.x=world.w-player.w;
    if(player.y>world.h+100)lose();
    if(player.inv>0)player.inv-=dt;

    enemies.forEach(e=>{if(!e.alive){e.dead-=dt;return}e.x+=e.vx*dt;if(e.x<e.dir<0?0:0){};
      let wall=false; for(const p of [...platforms,...pipes]) if(pxRect({x:e.x+e.dir*8,y:e.y+e.h-8,w:e.w,h:12},p))wall=true;
      if(e.x<700||e.x>1470&&e.x<1550||e.x>2280&&e.x<2380||e.x>3400&&e.x<3490){};
      if(e.x<0||e.x>world.w-40)e.dir*=-1,e.vx=e.dir*55;
      if(pxRect(player,e)){if(player.vy>100&&player.y+player.h-e.y<24){e.alive=false;e.dead=1;player.vy=-420;score+=200;burst(e.x+19,e.y+20,'#fff')}
      else if(player.inv<=0){lose()}}
    });

    coins.forEach(c=>{if(!c.taken&&Math.hypot(player.x+17-c.x,player.y+23-c.y)<38){c.taken=true;coinCount++;score+=100;burst(c.x,c.y,'#ffd54a')}});
    particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=500*dt;p.life-=dt});particles=particles.filter(p=>p.life>0);
    if(player.x>4050){state='win';score+=1000;startBtn.innerHTML='YOU WIN! <small>PLAY AGAIN</small>';startBtn.style.display='block'}
    scoreEl.textContent=String(score).padStart(6,'0');coinsEl.textContent='× '+String(coinCount).padStart(2,'0');
    const vw=innerWidth/scale; cameraX+=(Math.max(0,Math.min(world.w-vw,player.x-vw*.38))-cameraX)*Math.min(1,dt*5);
  }

  function collide(vertical){
    for(const p of [...platforms,...pipes]){
      if(!pxRect(player,p))continue;
      if(vertical){if(player.vy>0&&player.y+player.h-p.y<35){player.y=p.y-player.h;player.vy=0;player.onGround=true}else if(player.vy<0&&p.y+p.h-player.y<28){player.y=p.y+p.h;player.vy=0}else{}}
      else{if(player.vx>0)player.x=p.x-player.w;else if(player.vx<0)player.x=p.x+p.w;player.vx=0}
    }
  }
  function lose(){if(state==='play'){state='dead';startBtn.innerHTML='TRY AGAIN! <small>THEY GOT YOU</small>';startBtn.style.display='block'}}
  function burst(x,y,color){for(let i=0;i<8;i++)particles.push({x,y,vx:(Math.random()-0.5)*220,vy:-100-Math.random()*180,life:.5+Math.random()*.35,color})}

  function draw(){
    ctx.clearRect(0,0,innerWidth,innerHeight); const vw=innerWidth/scale,vh=innerHeight/scale;
    ctx.save();ctx.scale(scale,scale);ctx.translate((innerWidth/scale-vw)/2-cameraX,Math.max(0,(innerHeight/scale-vh)/2));

    const sky=ctx.createLinearGradient(0,0,0,vh);sky.addColorStop(0,'#65bde7');sky.addColorStop(1,'#bfe9ef');ctx.fillStyle=sky;ctx.fillRect(cameraX,0,vw,vh);
    ctx.fillStyle='#f8c95d';ctx.beginPath();ctx.arc(cameraX+vw*.82,115,48,0,Math.PI*2);ctx.fill();
    drawCloud(cameraX+180,120,.9);drawCloud(cameraX+630,75,.65);drawCloud(cameraX+980,145,1);drawCloud(cameraX+1500,90,.8);
    drawHills(cameraX);

    platforms.forEach(p=>{if(p.t==='ground')drawGround(p);else drawBrick(p)});
    pipes.forEach(drawPipe);coins.forEach(drawCoin);enemies.forEach(drawEnemy);
    drawPlayer();particles.forEach(p=>rect(p.x,p.y,5,5,p.color));
    ctx.restore();
  }
  function drawCloud(x,y,s){ctx.fillStyle='rgba(255,255,255,.9)';ctx.beginPath();ctx.arc(x,y,25*s,Math.PI,0);ctx.arc(x+28*s,y-12*s,30*s,Math.PI,0);ctx.arc(x+58*s,y,22*s,Math.PI,0);ctx.fillRect(x-2*s,y,62*s,20*s)}
  function drawHills(off){ctx.fillStyle='#65b38a';for(let i=-1;i<8;i++){let x=i*520-((off*.18)%520);ctx.beginPath();ctx.moveTo(x,650);ctx.quadraticCurveTo(x+180,330,x+360,650);ctx.fill()}ctx.fillStyle='#7fca75';for(let i=-1;i<10;i++){let x=i*340-((off*.28)%340);ctx.beginPath();ctx.moveTo(x,650);ctx.quadraticCurveTo(x+110,470,x+220,650);ctx.fill()}}
  function drawGround(p){ctx.fillStyle='#815b3a';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle='#55a84e';ctx.fillRect(p.x,p.y,p.w,18);ctx.fillStyle='#82c95a';ctx.fillRect(p.x,p.y,p.w,7);ctx.fillStyle='#5d3d2b';for(let y=p.y+24;y<p.y+p.h;y+=22)for(let x=p.x+(y%44?18:0);x<p.x+p.w;x+=44)ctx.fillRect(x,y,6,6)}
  function drawBrick(p){ctx.fillStyle='#d96543';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.strokeStyle='#8f4133';ctx.lineWidth=3;ctx.strokeRect(p.x,p.y,p.w,p.h);for(let x=p.x+40;x<p.x+p.w;x+=40){ctx.beginPath();ctx.moveTo(x,p.y);ctx.lineTo(x,p.y+p.h);ctx.stroke()}ctx.beginPath();ctx.moveTo(p.x,p.y+14);ctx.lineTo(p.x+p.w,p.y+14);ctx.stroke()}
  function drawPipe(p){ctx.fillStyle='#44aa55';ctx.fillRect(p.x,p.y,p.w,p.h);ctx.fillStyle='#77d567';ctx.fillRect(p.x+12,p.y+8,p.w*.24,p.h);ctx.fillStyle='#287d43';ctx.fillRect(p.x+p.w-18,p.y,p.w*.18,p.h);ctx.fillStyle='#63c85e';ctx.fillRect(p.x-7,p.y,p.w+14,28);ctx.strokeStyle='#287d43';ctx.lineWidth=5;ctx.strokeRect(p.x-7,p.y,p.w+14,28)}
  function drawCoin(c){if(c.taken)return;let w=8+Math.abs(Math.sin(tick*5+c.bob))*10;ctx.fillStyle='#f4b82f';ctx.beginPath();ctx.ellipse(c.x,c.y+Math.sin(tick*3+c.bob)*4,w,15,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff18a';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(c.x,c.y+Math.sin(tick*3+c.bob)*4,w*.45,10,0,0,Math.PI*2);ctx.stroke()}
  function drawEnemy(e){if(!e.alive&&e.dead<=0)return;let y=e.y+(e.alive?0:18),h=e.alive?e.h:22;if(!e.alive&&e.dead<=0)return;ctx.fillStyle='#6f4438';ctx.fillRect(e.x,y,e.w,h);ctx.fillStyle='#a86c4a';ctx.fillRect(e.x+4,y+5,e.w-8,12);ctx.fillStyle='#fff';ctx.fillRect(e.x+8,y+10,7,7);ctx.fillRect(e.x+23,y+10,7,7);ctx.fillStyle='#20212a';ctx.fillRect(e.x+11,y+12,4,5);ctx.fillRect(e.x+24,y+12,4,5);ctx.fillStyle='#4a3028';ctx.fillRect(e.x-3,y+h-5,e.w+6,7)}
  function drawPlayer(){const x=player.x,y=player.y,run=Math.sin(tick*14)*4*(Math.abs(player.vx)>20&&player.onGround?1:0);ctx.save();ctx.translate(x+17,y+23);ctx.scale(player.facing,1);ctx.translate(-17,-23);
    ctx.fillStyle='#26384d';ctx.fillRect(7,36,8,10);ctx.fillRect(21,36,8,10);ctx.fillStyle='#d84d43';ctx.fillRect(5,20,25,18);ctx.fillStyle='#f1b98a';ctx.fillRect(9,11,18,12);ctx.fillRect(2,23,7,10);ctx.fillStyle='#663f32';ctx.fillRect(8,7,22,7);ctx.fillRect(7,12,7,5);ctx.fillStyle='#fff';ctx.fillRect(15,13,5,4);ctx.fillStyle='#26384d';ctx.fillRect(18,13,3,5);ctx.fillStyle='#e9e4c8';ctx.fillRect(8,27,20,5);ctx.fillStyle='#26384d';ctx.fillRect(5,41+run*.2,9,5);ctx.fillRect(21,41-run*.2,9,5);ctx.restore()
  }

  let last=performance.now();function loop(now){const dt=Math.min(.032,(now-last)/1000);last=now;update(dt);draw();requestAnimationFrame(loop)}requestAnimationFrame(loop);
})();
