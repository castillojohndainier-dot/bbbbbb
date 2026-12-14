(() => {
  "use strict";
  const canvas = document.getElementById("game");
  const ctx = canvas.getContext("2d");
  const $ = id => document.getElementById(id);
  const scoreEl=$("score"), bestEl=$("best"), madeEl=$("made"), shotsEl=$("shots");
  const overlay=$("overlay"), overlayTitle=$("overlayTitle"), overlayText=$("overlayText");
  const playBtn=$("playBtn"), pauseBtn=$("pauseBtn"), newBtn=$("newBtn"), highBtn=$("highBtn");
  const installBtn=$("installBtn"), toast=$("toast");

  let W=800,H=500,dpr=1, running=false, paused=false, dragging=false, pointerId=null;
  let score=0,made=0,shots=0,best=0,ball,hoop,aim={x:0,y:0},particles=[];
  let lastTime=0, raf=0, netPulse=0, returnTimer=0, shotAge=0, shotScored=false;
  let toastTimer=0, installPrompt=null;

  try { best=Math.max(0,Number(localStorage.getItem("bulletBallerBest"))||0); } catch {}
  bestEl.textContent=best;

  function spawnBall(){
    ball={x:W*.19,y:H*.78,vx:0,vy:0,r:Math.max(13,Math.min(23,W*.028)),active:false,trail:[],rotation:0};
    dragging=false; pointerId=null; shotAge=0; shotScored=false; returnTimer=0;
  }
  function layout(){
    const rect=canvas.getBoundingClientRect();
    if(!rect.width || !rect.height) return;
    W=rect.width; H=rect.height; dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(W*dpr); canvas.height=Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    hoop={x:W*.77,y:H*.36,rimW:Math.min(90,W*.13)};
    if(!ball || !ball.active) spawnBall();
    draw();
  }
  function updateUI(){
    scoreEl.textContent=score; bestEl.textContent=best; madeEl.textContent=made; shotsEl.textContent=shots;
  }
  function showOverlay(title,message,buttonText="PLAY NOW"){
    overlayTitle.textContent=title; overlayText.textContent=message;
    playBtn.innerHTML=buttonText+" <span>→</span>"; overlay.classList.remove("hidden");
  }
  function hideOverlay(){overlay.classList.add("hidden");}
  function notify(message){
    toast.textContent=message; toast.classList.add("show"); clearTimeout(toastTimer);
    toastTimer=setTimeout(()=>toast.classList.remove("show"),1500);
  }
  function start(){
    score=made=shots=0; paused=false; running=true; particles=[]; netPulse=0; spawnBall(); updateUI();
    hideOverlay(); pauseBtn.disabled=false; pauseBtn.textContent="Ⅱ Pause";
    lastTime=performance.now(); if(!raf) raf=requestAnimationFrame(loop);
  }
  function togglePause(){
    if(!running)return;
    paused=!paused;
    if(paused){pauseBtn.textContent="▶ Resume";showOverlay("GAME PAUSED","Your score is safe.","RESUME");}
    else{pauseBtn.textContent="Ⅱ Pause";hideOverlay();lastTime=performance.now();if(!raf)raf=requestAnimationFrame(loop);}
  }
  function pointerPosition(e){const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};}
  function pointerDown(e){
    if(!running||paused||ball.active)return;
    const p=pointerPosition(e);
    if(Math.hypot(p.x-ball.x,p.y-ball.y)<=ball.r*2.3){
      dragging=true;pointerId=e.pointerId;aim=p;
      try{canvas.setPointerCapture(e.pointerId);}catch{}
      e.preventDefault();draw();
    }
  }
  function pointerMove(e){if(!dragging||e.pointerId!==pointerId)return;aim=pointerPosition(e);e.preventDefault();draw();}
  function pointerUp(e){
    if(!dragging||e.pointerId!==pointerId)return;
    const p=pointerPosition(e);dragging=false;pointerId=null;
    const dx=ball.x-p.x,dy=ball.y-p.y,power=Math.hypot(dx,dy);
    if(power<10){draw();return;}
    const scale=Math.min(1.3,Math.max(.78,power/105));
    ball.vx=Math.max(-17,Math.min(17,dx*.235*scale));
    ball.vy=Math.max(-19,Math.min(-4,dy*.235*scale));
    ball.active=true;ball.trail=[];ball.rotation=0;shotAge=0;shotScored=false;returnTimer=0;
    shots++;updateUI();e.preventDefault();draw();
  }
  canvas.addEventListener("pointerdown",pointerDown);
  canvas.addEventListener("pointermove",pointerMove);
  canvas.addEventListener("pointerup",pointerUp);
  canvas.addEventListener("pointercancel",pointerUp);

  playBtn.addEventListener("click",()=>{if(paused){paused=false;pauseBtn.textContent="Ⅱ Pause";hideOverlay();lastTime=performance.now();if(!raf)raf=requestAnimationFrame(loop);}else start();});
  pauseBtn.addEventListener("click",togglePause);
  newBtn.addEventListener("click",()=>{start();notify("New game started!");});
  highBtn.addEventListener("click",()=>notify("Personal best: "+best+" points"));

  function addParticles(x,y,color,count=18){
    for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*3.5;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,life:1,color});}
  }
  function update(dt){
    netPulse=Math.max(0,netPulse-.025*dt);
    particles=particles.filter(p=>p.life>0);
    for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=.06*dt;p.life-=.025*dt;}
    if(!ball.active)return;
    shotAge+=dt;
    const oldX=ball.x,oldY=ball.y;
    ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;ball.vy+=.22*dt;ball.vx*=Math.pow(.999,dt);ball.rotation+=ball.vx*.014;
    ball.trail.push({x:ball.x,y:ball.y});if(ball.trail.length>9)ball.trail.shift();

    const left=hoop.x-hoop.rimW*.5,right=hoop.x+hoop.rimW*.5;
    // Score when the descending ball passes through the clear opening.
    if(!shotScored && ball.vy>0 && oldY+ball.r*.35<hoop.y && ball.y+ball.r*.35>=hoop.y &&
       ball.x>left+ball.r*.55 && ball.x<right-ball.r*.55){
      score+=2;made++;shotScored=true;netPulse=1;returnTimer=42;
      addParticles(hoop.x,hoop.y,"#ffb35c",25);notify("SWISH! +2 POINTS");
      if(score>best){best=score;try{localStorage.setItem("bulletBallerBest",String(best));}catch{}}
      updateUI();
    }
    // Gentle rim deflection for missed shots.
    if(!shotScored && Math.abs(ball.y-hoop.y)<ball.r*.55+5 && ball.vy>0){
      if(Math.abs(ball.x-left)<ball.r*.72){ball.vx=-Math.abs(ball.vx)*.55;ball.vy=-Math.abs(ball.vy)*.3;}
      else if(Math.abs(ball.x-right)<ball.r*.72){ball.vx=Math.abs(ball.vx)*.55;ball.vy=-Math.abs(ball.vy)*.3;}
    }
    if(shotScored){returnTimer-=dt;if(returnTimer<=0){spawnBall();return;}}
    const floorY=H*.93;
    if(!shotScored && ball.y+ball.r>=floorY && ball.vy>0){
      addParticles(Math.max(ball.r,Math.min(W-ball.r,ball.x)),floorY,"#f3b36c",7);
      spawnBall();return;
    }
    if(!shotScored && (ball.y>H+35||ball.x>W+35||ball.x<-35||shotAge>190)){spawnBall();return;}
    if(!Number.isFinite(ball.x)||!Number.isFinite(ball.y)||shotAge>220)spawnBall();
  }

  function roundedRect(x,y,w,h,r){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
  }
  function drawCourt(){
    const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,"#07172f");sky.addColorStop(.5,"#123e67");sky.addColorStop(1,"#171d2a");
    ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
    const glow=ctx.createRadialGradient(W*.5,H*.18,5,W*.5,H*.18,W*.62);glow.addColorStop(0,"#1c7bb755");glow.addColorStop(1,"#06122600");ctx.fillStyle=glow;ctx.fillRect(0,0,W,H*.62);
    ctx.fillStyle="#0a2543";ctx.fillRect(0,H*.09,W,H*.48);ctx.strokeStyle="#1b4c70";ctx.lineWidth=2;
    for(let x=0;x<W;x+=W/8){ctx.beginPath();ctx.moveTo(x,H*.09);ctx.lineTo(x,H*.57);ctx.stroke();}
    for(let i=0;i<9;i++){ctx.fillStyle=i%2?"#22cfff":"#ff9a3d";ctx.globalAlpha=.7;ctx.fillRect(W*(i+.25)/9,H*.13,Math.max(3,W*.006),5);}ctx.globalAlpha=1;
    const floor=ctx.createLinearGradient(0,H*.58,0,H);floor.addColorStop(0,"#d58a43");floor.addColorStop(.55,"#a9572b");floor.addColorStop(1,"#572c25");ctx.fillStyle=floor;ctx.fillRect(0,H*.58,W,H*.42);
    ctx.strokeStyle="#f7c17b55";ctx.lineWidth=1;
    for(let i=1;i<9;i++){const y=H*(.58+i*i*.006);ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();}
    for(let i=0;i<9;i++){ctx.beginPath();ctx.moveTo(W*.5,H*.58);ctx.lineTo(W*i/8,H);ctx.stroke();}
    ctx.strokeStyle="#f8d2a1";ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(0,H*.61);ctx.lineTo(W,H*.61);ctx.stroke();
    // Backboard and support
    ctx.strokeStyle="#26384a";ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(hoop.x+hoop.rimW*.58,H*.18);ctx.lineTo(hoop.x+hoop.rimW*.58,hoop.y+3);ctx.stroke();
    ctx.fillStyle="#f8fbff";ctx.strokeStyle="#43586c";ctx.lineWidth=3;roundedRect(hoop.x-hoop.rimW*.42,H*.16,hoop.rimW*.88,H*.19,5);ctx.fill();ctx.stroke();
    ctx.strokeStyle="#d74e22";ctx.lineWidth=3;ctx.strokeRect(hoop.x-hoop.rimW*.12,H*.24,hoop.rimW*.3,H*.075);
    // Net
    const top=hoop.y+3,bottom=hoop.y+H*.12,swing=Math.sin((1-netPulse)*Math.PI*3)*netPulse*hoop.rimW*.11;
    ctx.strokeStyle="#f9f2e7";ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(hoop.x-hoop.rimW*.39,top);ctx.quadraticCurveTo(hoop.x-hoop.rimW*.25+swing,top+(bottom-top)*.83,hoop.x-hoop.rimW*.22+swing,bottom);ctx.lineTo(hoop.x+hoop.rimW*.22+swing,bottom);ctx.quadraticCurveTo(hoop.x+hoop.rimW*.25+swing,top+(bottom-top)*.83,hoop.x+hoop.rimW*.39,top);ctx.stroke();
    for(let i=0;i<6;i++){const tx=hoop.x-hoop.rimW*.34+i*hoop.rimW*.136,bx=hoop.x+(i-2.5)*hoop.rimW*.088+swing*(i/5-.5);ctx.beginPath();ctx.moveTo(tx,top);ctx.quadraticCurveTo((tx+bx)/2+swing*.25,top+(bottom-top)*.55,bx,bottom);ctx.stroke();}
    ctx.save();ctx.shadowBlur=18;ctx.shadowColor="#ff5b22";ctx.strokeStyle="#ff7a2d";ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(hoop.x,hoop.y,hoop.rimW/2,7,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  function drawBall(){
    ctx.save();ctx.translate(ball.x,ball.y);ctx.rotate(ball.rotation||0);
    ctx.fillStyle="#0004";ctx.beginPath();ctx.ellipse(3,ball.r*.95,ball.r*1.05,ball.r*.3,0,0,Math.PI*2);ctx.fill();
    const g=ctx.createRadialGradient(-ball.r*.35,-ball.r*.4,ball.r*.1,0,0,ball.r*1.2);g.addColorStop(0,"#ffb35c");g.addColorStop(.6,"#f47b22");g.addColorStop(1,"#b94316");
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,ball.r,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="#3a2119";ctx.lineWidth=Math.max(1.5,ball.r*.09);ctx.beginPath();ctx.arc(0,0,ball.r*.98,0,Math.PI*2);ctx.moveTo(-ball.r,-ball.r*.05);ctx.quadraticCurveTo(0,ball.r*.3,ball.r,-ball.r*.05);ctx.moveTo(-ball.r*.15,-ball.r);ctx.quadraticCurveTo(ball.r*.42,0,-ball.r*.15,ball.r);ctx.stroke();ctx.restore();
  }
  function draw(){
    if(!ball||!hoop)return;ctx.clearRect(0,0,W,H);drawCourt();
    for(const p of particles){ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,Math.max(0,3.5*p.life),0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
    if(ball.active){ball.trail.forEach((p,i)=>{ctx.globalAlpha=(i+1)/ball.trail.length*.18;ctx.fillStyle="#f47722";ctx.beginPath();ctx.arc(p.x,p.y,ball.r*(i+1)/ball.trail.length,0,Math.PI*2);ctx.fill();});ctx.globalAlpha=1;}
    if(dragging){const dx=ball.x-aim.x,dy=ball.y-aim.y;ctx.strokeStyle="#fff";ctx.lineWidth=4;ctx.setLineDash([7,6]);ctx.beginPath();ctx.moveTo(ball.x,ball.y);ctx.lineTo(ball.x+dx*1.5,ball.y+dy*1.5);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#fff";ctx.font="bold 12px Arial";ctx.fillText("AIM & RELEASE",Math.min(W-105,ball.x+15),Math.max(20,ball.y-30));}
    drawBall();
    if(running&&!paused&&!ball.active&&!dragging){ctx.fillStyle="#fff";ctx.globalAlpha=.8;ctx.font="bold 12px Arial";ctx.textAlign="center";ctx.fillText("DRAG BACK TO SHOOT",ball.x,ball.y+ball.r+27);ctx.textAlign="start";ctx.globalAlpha=1;}
  }
  function loop(now){
    raf=0;if(!running||paused)return;
    const dt=Math.min(2.2,(now-lastTime)/16.667||1);lastTime=now;
    try{update(dt);draw();}catch(err){console.error("Bullet Baller:",err);spawnBall();draw();}
    raf=requestAnimationFrame(loop);
  }

  window.addEventListener("resize",layout);
  window.addEventListener("orientationchange",()=>setTimeout(layout,150));
  layout();

  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();installPrompt=e;installBtn.hidden=false;});
  installBtn.addEventListener("click",async()=>{
    if(!installPrompt){notify("Open browser menu and choose Install app or Add to Home screen.");return;}
    installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;installBtn.hidden=true;
  });
  window.addEventListener("appinstalled",()=>{installBtn.hidden=true;notify("Bullet Baller installed!");});

  if("serviceWorker" in navigator && (location.protocol==="https:" || location.hostname==="localhost")){
    window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(err=>console.warn("Service worker registration failed:",err)));
  }
})();
