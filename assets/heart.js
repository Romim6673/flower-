
"use strict";
/* Heartbeat intro: realistic heart beats with ECG line; tap -> petal burst ->
   this page's flower blooms. Flower asset+engine load only after the tap,
   so the heartbeat stays perfectly smooth and lag free. */
(function(){
  const scene=document.createElement('div');scene.id='heartScene';
  scene.innerHTML='<img id="heartBg" alt=""><img id="heartImg" alt="Realistic beating heart">'+
    '<div id="heartGlow"></div><canvas id="ecg"></canvas>'+
    '<div id="tapHint">Tap My Heart \u2665</div>';
  document.body.appendChild(scene);
  const burst=document.createElement('canvas');burst.id='burst';
  document.body.appendChild(burst);
  const img=document.getElementById('heartImg'),bg=document.getElementById('heartBg');
  img.src=window.HEART_IMG;bg.src=window.HEART_IMG;
  const ecg=document.getElementById('ecg'),ectx=ecg.getContext('2d');
  function sizeEcg(){ecg.width=innerWidth*devicePixelRatio;ecg.height=innerHeight*devicePixelRatio;}
  sizeEcg();addEventListener('resize',sizeEcg);
  function ecgY(x,time){
    const phase=((x/innerWidth)*1.6+time/1.15)%1;let y=0;
    y+=0.10*Math.exp(-Math.pow((phase-0.18)/0.035,2));
    y-=0.14*Math.exp(-Math.pow((phase-0.30)/0.012,2));
    y+=1.00*Math.exp(-Math.pow((phase-0.335)/0.016,2));
    y-=0.28*Math.exp(-Math.pow((phase-0.375)/0.014,2));
    y+=0.22*Math.exp(-Math.pow((phase-0.58)/0.055,2));
    return y;
  }
  let bloomed=false;
  function drawEcg(now){
    if(bloomed)return;
    requestAnimationFrame(drawEcg);
    const dpr=devicePixelRatio,W=innerWidth,H=innerHeight,time=now/1000;
    ectx.setTransform(dpr,0,0,dpr,0,0);ectx.clearRect(0,0,W,H);
    const midY=H*0.50,amp=H*0.085;
    for(const [width,alpha,blur] of [[7,0.20,18],[3,0.55,10],[1.6,0.95,4]]){
      ectx.beginPath();
      for(let x=0;x<=W;x+=3){
        const y=midY-ecgY(x,time)*amp;
        x===0?ectx.moveTo(x,y):ectx.lineTo(x,y);
      }
      ectx.strokeStyle='rgba(255,'+(90+Math.round(60*alpha))+',20,'+alpha+')';
      ectx.lineWidth=width;ectx.shadowColor='rgba(255,60,0,.9)';ectx.shadowBlur=blur;
      ectx.stroke();
    }
    ectx.shadowBlur=0;
  }
  requestAnimationFrame(drawEcg);
  const bctx=burst.getContext('2d');let petals=[],burstStart=0;
  function petalBurst(){
    burst.style.display='block';
    burst.width=innerWidth*devicePixelRatio;burst.height=innerHeight*devicePixelRatio;
    petals=[];
    for(let i=0;i<110;i++){
      const a=Math.random()*Math.PI*2,sp=60+Math.random()*340;
      petals.push({x:innerWidth/2,y:innerHeight*0.46,vx:Math.cos(a)*sp,
        vy:Math.sin(a)*sp-70,r:3+Math.random()*8,rot:Math.random()*6.28,
        vr:(Math.random()-.5)*7,gold:Math.random()>0.3});
    }
    burstStart=performance.now();requestAnimationFrame(drawBurst);
  }
  function drawBurst(now){
    const dt=Math.min(50,now-(drawBurst.last||now))/1000;drawBurst.last=now;
    const dpr=devicePixelRatio;
    bctx.setTransform(dpr,0,0,dpr,0,0);bctx.clearRect(0,0,innerWidth,innerHeight);
    const age=(now-burstStart)/1000;
    if(age>2.2){bctx.clearRect(0,0,innerWidth,innerHeight);burst.style.display='none';return;}
    for(const p of petals){
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=150*dt;p.vx*=0.985;p.rot+=p.vr*dt;
      bctx.save();bctx.translate(p.x,p.y);bctx.rotate(p.rot);
      bctx.globalAlpha=Math.max(0,1-age/2.0);
      bctx.fillStyle=p.gold?'rgba(255,205,110,.95)':'rgba(255,120,150,.95)';
      bctx.shadowColor=p.gold?'rgba(255,190,80,.9)':'rgba(255,90,130,.9)';
      bctx.shadowBlur=12;
      bctx.beginPath();bctx.ellipse(0,0,p.r,p.r*0.45,0,0,6.283);bctx.fill();
      bctx.restore();
    }
    requestAnimationFrame(drawBurst);
  }
  function load(src,cb){const sc=document.createElement('script');sc.src=src;sc.onload=cb;document.body.appendChild(sc);}
  scene.addEventListener('click',()=>{
    if(bloomed)return;bloomed=true;
    /* music: starts on the heartbeat tap, loops forever, no on/off icon.
       The file ncs_copyfree.mp3 sits in the site root (uploaded by Shihab). */
    try{
      const prefix0=window.FLOWER_PREFIX||'';
      const audio=new Audio(prefix0+'ncs_copyfree.mp3');
      audio.loop=true;audio.preload='auto';audio.volume=0;window.__music=audio;
      const playPromise=audio.play();
      if(playPromise)playPromise.catch(()=>{});
      const fadeStart=performance.now();
      (function fade(){
        const k=Math.min(1,(performance.now()-fadeStart)/2000);
        audio.volume=0.85*k;
        if(k<1)requestAnimationFrame(fade);
      })();
    }catch(e){}
    petalBurst();
    document.body.classList.add('bloomed');
    setTimeout(()=>{scene.style.display='none';},1300);
    const prefix=window.FLOWER_PREFIX||'';
    const key=(window.FLOWER_THEME&&window.FLOWER_THEME.key)||'golden';
    load(prefix+'assets/data-'+key+'.js',()=>load(prefix+'assets/flower.js',()=>{}));
  });
})();
