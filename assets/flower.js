
"use strict";
/* Flower Collection engine — same-to-same animation as Sarcasticzain/White-Flower
   (MIT, Copyright (c) 2026 Sarcastic_Developer), 4K-class render, premium pass.
   Original parameters: IMG_H=760, MARGIN=90, feather 45, glow lum>0.55 blur 16,
   breathing glow 0.14+0.12*sin(t*1.1), water from 80%, ripple 3.2*sin(row*0.13+t*2.2),
   N=3500 particles, S=90 twinkles, breathing zoom crop 2..7, t+=0.035/frame. */
const THEME=window.FLOWER_THEME;
document.documentElement.style.setProperty('--hint',THEME.hint);
document.documentElement.style.setProperty('--border',THEME.border);
const IMG_H=760,MARGIN=90,N=3500,S=90;let K=3;
const stage=document.getElementById('stage'),sctx=stage.getContext('2d');
const wrap=document.getElementById('wrap');
const img=new Image();
let CW=0,CH=0,IW=0,WATER_Y0=0,SW=0,SH=0;
let baseBig,glowC,particlesC,pData,pImg,bokeh=[];
let SX,SY,SCOL,life,speed,rise,sway,TX,TY,TPH,sprites={};
let t=0,last=performance.now(),ready=false;
let seed=5;
function rng(){seed|=0;seed=seed+0x6D2B79F5|0;let x=Math.imul(seed^seed>>>15,1|seed);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296;}
function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}

function prepare(){
  const srcW=720,srcH=1048;
  IW=Math.round(srcW*IMG_H/srcH);
  CW=IW+2*MARGIN;CH=IMG_H+2*MARGIN;
  WATER_Y0=MARGIN+Math.floor(IMG_H*0.80);
  SW=Math.round(CW*K);SH=Math.round(CH*K);
  const base=makeCanvas(CW,CH),bctx=base.getContext('2d',{willReadFrequently:true});
  bctx.fillStyle='#000';bctx.fillRect(0,0,CW,CH);
  bctx.drawImage(img,MARGIN,MARGIN,IW,IMG_H);
  const id=bctx.getImageData(0,0,CW,CH),d=id.data;
  const fx=new Float32Array(CW),fy=new Float32Array(CH);
  for(let x=0;x<CW;x++)fx[x]=Math.min(1,Math.max(0,Math.min(x-MARGIN,CW-MARGIN-1-x)/45));
  for(let y=0;y<CH;y++)fy[y]=Math.min(1,Math.max(0,Math.min(y-MARGIN,CH-MARGIN-1-y)/45));
  const lum=new Float32Array(CW*CH);
  for(let y=0;y<CH;y++){const row=y*CW,fyy=fy[y];
    for(let x=0;x<CW;x++){const i=row+x,o=i*4,f=fyy*fx[x];
      d[o]*=f;d[o+1]*=f;d[o+2]*=f;lum[i]=(d[o]+d[o+1]+d[o+2])/3/255;}}
  bctx.putImageData(id,0,0);
  const bright=makeCanvas(CW,CH),brctx=bright.getContext('2d');
  const bid=brctx.createImageData(CW,CH),bd=bid.data;
  for(let i=0;i<CW*CH;i++)if(lum[i]>0.55){const o=i*4;bd[o]=d[o];bd[o+1]=d[o+1];bd[o+2]=d[o+2];bd[o+3]=255;}
  brctx.putImageData(bid,0,0);
  glowC=makeCanvas(CW,CH);const g=glowC.getContext('2d');
  g.filter='blur(16px)';g.drawImage(bright,0,0);g.filter='none';
  const glowWarm=makeCanvas(CW,CH);const gw=glowWarm.getContext('2d');
  gw.filter='blur(38px)';gw.drawImage(bright,0,0);gw.filter='none';
  gw.globalCompositeOperation='source-in';
  gw.fillStyle=THEME.glow;gw.fillRect(0,0,CW,CH);
  g.globalCompositeOperation='lighter';g.globalAlpha=0.35;g.drawImage(glowWarm,0,0);
  g.globalAlpha=1;g.globalCompositeOperation='source-over';
  const ys=[],xs=[],yMax=CH-MARGIN-Math.floor(IMG_H*0.2);
  for(let y=0;y<yMax;y++)for(let x=0;x<CW;x++)if(lum[y*CW+x]>0.6){ys.push(y);xs.push(x);}
  SX=new Float32Array(N);SY=new Float32Array(N);SCOL=new Float32Array(N*3);
  life=new Float32Array(N);speed=new Float32Array(N);rise=new Float32Array(N);sway=new Float32Array(N);
  for(let i=0;i<N;i++){const p=Math.floor(rng()*ys.length),x=xs[p],y=ys[p],o=(y*CW+x)*4;
    SX[i]=x;SY[i]=y;for(let k=0;k<3;k++)SCOL[i*3+k]=Math.min(255,d[o+k]*1.3+40);
    life[i]=rng();speed[i]=0.0015+rng()*0.0035;rise[i]=30+rng()*120;sway[i]=rng()*6.28;}
  TX=new Float32Array(S);TY=new Float32Array(S);TPH=new Float32Array(S);
  for(let i=0;i<S;i++){TX[i]=rng()*CW;TY[i]=rng()*CH*0.8;TPH[i]=rng()*6.28;}
  bokeh=[];
  for(let i=0;i<42;i++)bokeh.push({x:rng()*CW,y:rng()*CH*0.85,r:2.5+rng()*7,
    ph:rng()*6.28,sp:0.25+rng()*0.6,warm:rng()>0.35});
  baseBig=makeCanvas(SW,SH);
  const bb=baseBig.getContext('2d');
  bb.fillStyle='#000';bb.fillRect(0,0,SW,SH);
  bb.imageSmoothingEnabled=true;bb.imageSmoothingQuality='high';
  bb.drawImage(img,MARGIN*K,MARGIN*K,IW*K,IMG_H*K);
  bb.globalCompositeOperation='destination-in';
  const mask=makeCanvas(SW,SH),mctx=mask.getContext('2d');
  let hg=mctx.createLinearGradient(0,0,SW,0);
  hg.addColorStop(0,'rgba(0,0,0,0)');
  hg.addColorStop(Math.max(0,(MARGIN-45)*K/SW),'rgba(0,0,0,0)');
  hg.addColorStop(MARGIN*K/SW,'rgba(0,0,0,1)');
  hg.addColorStop((CW-MARGIN)*K/SW,'rgba(0,0,0,1)');
  hg.addColorStop(Math.min(1,(CW-MARGIN+45)*K/SW),'rgba(0,0,0,0)');
  hg.addColorStop(1,'rgba(0,0,0,0)');
  mctx.fillStyle=hg;mctx.fillRect(0,0,SW,SH);
  mctx.globalCompositeOperation='destination-in';
  let vg=mctx.createLinearGradient(0,0,0,SH);
  vg.addColorStop(0,'rgba(0,0,0,0)');
  vg.addColorStop(Math.max(0,(MARGIN-45)*K/SH),'rgba(0,0,0,0)');
  vg.addColorStop(MARGIN*K/SH,'rgba(0,0,0,1)');
  vg.addColorStop((CH-MARGIN)*K/SH,'rgba(0,0,0,1)');
  vg.addColorStop(Math.min(1,(CH-MARGIN+45)*K/SH),'rgba(0,0,0,0)');
  vg.addColorStop(1,'rgba(0,0,0,0)');
  mctx.fillStyle=vg;mctx.fillRect(0,0,SW,SH);
  bb.drawImage(mask,0,0);
  bb.globalCompositeOperation='destination-over';
  bb.fillStyle='#000';bb.fillRect(0,0,SW,SH);
  bb.globalCompositeOperation='source-over';
  sprites={};
  for(const [name,col] of [['warm',THEME.bokeh],['cool','190,225,255']]){
    const sp=makeCanvas(128,128),sc=sp.getContext('2d');
    const gr=sc.createRadialGradient(64,64,0,64,64,64);
    gr.addColorStop(0,`rgba(${col},1)`);gr.addColorStop(1,`rgba(${col},0)`);
    sc.fillStyle=gr;sc.fillRect(0,0,128,128);
    sprites[name]=sp;
  }
  particlesC=makeCanvas(CW,CH);
  pImg=particlesC.getContext('2d').createImageData(CW,CH);
  pData=pImg.data;
  stage.width=SW;stage.height=SH;
  resize();ready=true;
  const ld=document.getElementById('loading');if(ld)ld.remove();
}
function resize(){
  if(!SW)return;
  const scale=Math.min(innerWidth/SW,innerHeight/SH);
  const w=Math.round(SW*scale),h=Math.round(SH*scale);
  stage.style.width=w+'px';stage.style.height=h+'px';
  wrap.style.width=w+'px';wrap.style.height=h+'px';
  applyTransform();
}
addEventListener('resize',resize);
function addPx(x,y,r,g,b){
  if(x<0||y<0||x>=CW||y>=CH)return;
  const o=(y*CW+x)*4;
  pData[o]=Math.min(255,pData[o]+r);pData[o+1]=Math.min(255,pData[o+1]+g);
  pData[o+2]=Math.min(255,pData[o+2]+b);pData[o+3]=255;
}
function draw(){
  const ctx=sctx;
  ctx.setTransform(1,0,0,1,0,0);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='low';
  ctx.fillStyle='#000';ctx.fillRect(0,0,SW,SH);
  const m=(2+5*(0.5+0.5*Math.sin(t*1.1)))*K;
  const zs=SW/(SW-2*m);
  ctx.setTransform(zs,0,0,zs,-m*zs,-m*zs);
  const wy=Math.round(WATER_Y0*K), wEnd=Math.round((CH-MARGIN)*K);
  ctx.drawImage(baseBig,0,0,SW,wy,0,0,SW,wy);
  const strip=8, rows=(CH-MARGIN)-WATER_Y0;
  for(let y=wy;y<wEnd;y+=strip){
    const row=y/K, depth=(row-WATER_Y0)/Math.max(1,rows-1);
    const shift=3.2*Math.sin(row*0.13+t*2.2)*(0.3+depth)*K;
    ctx.drawImage(baseBig,0,y,SW,strip,shift,y,SW,strip);
  }
  ctx.drawImage(baseBig,0,wEnd,SW,SH-wEnd,0,wEnd,SW,SH-wEnd);
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<26;i++){
    const yy=wy+((i*37+t*14)%Math.max(1,(wEnd-wy)));
    const depth=(yy-wy)/Math.max(1,(wEnd-wy));
    const len=SW*(0.10+0.22*Math.abs(Math.sin(i*2.7+t*0.6)));
    const xx=SW/2+Math.sin(i*5.1+t*0.8)*SW*0.22-len/2;
    ctx.globalAlpha=0.05*(1-depth)*(0.5+0.5*Math.sin(t*2+i));
    ctx.fillStyle=i%3?THEME.shimmer:'#bfe6ff';
    ctx.fillRect(xx,yy,len,Math.max(1,K*0.7));
  }
  ctx.globalAlpha=1;
  const pulse=0.14+0.12*Math.sin(t*1.1);
  ctx.globalAlpha=Math.max(0,pulse*1.02);
  ctx.drawImage(glowC,0,0,SW,SH);
  ctx.globalAlpha=1;
  pData.fill(0);
  for(let i=0;i<N;i++){
    const ph=Math.sin(life[i]*Math.PI);
    const px=SX[i]+Math.sin(t*1.3+sway[i])*6+life[i]*10;
    const py=SY[i]-life[i]*rise[i];
    if(px<=1||px>=CW-2||py<=1||py>=CH-2)continue;
    const xi=px|0,yi=py|0,a=ph*0.62;
    const r=SCOL[i*3]*a,g=SCOL[i*3+1]*a,b=SCOL[i*3+2]*a;
    addPx(xi,yi,r,g,b);
    addPx(xi+1,yi,r*.22,g*.22,b*.22);addPx(xi-1,yi,r*.22,g*.22,b*.22);
    addPx(xi,yi+1,r*.22,g*.22,b*.22);addPx(xi,yi-1,r*.22,g*.22,b*.22);
  }
  for(let i=0;i<S;i++){
    const b=Math.min(255,Math.max(0,120+130*Math.sin(t*3+TPH[i])));
    const xi=TX[i]|0,yi=TY[i]|0;
    addPx(xi,yi,b,b,b);
    addPx(xi+1,yi,b*.5,b*.5,b*.5);addPx(xi-1,yi,b*.5,b*.5,b*.5);
    addPx(xi,yi+1,b*.5,b*.5,b*.5);addPx(xi,yi-1,b*.5,b*.5,b*.5);
  }
  particlesC.getContext('2d').putImageData(pImg,0,0);
  ctx.imageSmoothingQuality='high';
  ctx.drawImage(particlesC,0,0,SW,SH);
  ctx.imageSmoothingQuality='low';
  for(const p of bokeh){
    const yy=((p.y-t*p.sp*6)%(CH*0.9)+CH*0.9)%(CH*0.9);
    const xx=p.x+Math.sin(t*0.5+p.ph)*10;
    const a=0.03+0.07*(0.5+0.5*Math.sin(t*1.4+p.ph));
    const rad=p.r*K;
    ctx.globalAlpha=a;
    ctx.drawImage(sprites[p.warm?'warm':'cool'],xx*K-rad,yy*K-rad,rad*2,rad*2);
    ctx.globalAlpha=1;
  }
  ctx.globalCompositeOperation='source-over';
  ctx.setTransform(1,0,0,1,0,0);
}
let frameCount=0,frameTimeSum=0,adapted=false;
function frame(now){
  requestAnimationFrame(frame);
  if(!ready)return;
  const rawDt=now-last;
  const dt=Math.min(50,rawDt);last=now;
  if(!adapted){frameCount++;frameTimeSum+=Math.min(rawDt,100);
    if(frameCount>=120){adapted=true;
      if(frameTimeSum/frameCount>42&&K>2.2){K=2.2;seed=5;prepare();}}}
  t+=0.035*(dt/16.667);
  for(let i=0;i<N;i++){life[i]+=speed[i]*(dt/16.667);if(life[i]>=1)life[i]=0;}
  draw();
}
img.onload=()=>{prepare();requestAnimationFrame(frame);};
img.src=window.FLOWER_IMG;
/* pinch / double-tap zoom, swipe to change flower */
let zoom=1,panX=0,panY=0;
const pointers=new Map();let pinchD=0,lastTap=0,swipeStart=null;
function applyTransform(){
  const maxPanX=innerWidth*(zoom-1)/2+60,maxPanY=innerHeight*(zoom-1)/2+60;
  panX=Math.max(-maxPanX,Math.min(maxPanX,panX));
  panY=Math.max(-maxPanY,Math.min(maxPanY,panY));
  if(zoom<=1){zoom=1;panX=0;panY=0;}
  wrap.style.transform=`translate(${panX}px,${panY}px) scale(${zoom})`;
}
stage.addEventListener('pointerdown',e=>{
  stage.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===1)swipeStart={x:e.clientX,y:e.clientY,time:performance.now()};
  if(pointers.size===2){
    const p=[...pointers.values()];
    pinchD=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);swipeStart=null;
  }
  const now=performance.now();
  if(pointers.size===1&&now-lastTap<320){
    if(zoom>1){zoom=1;panX=0;panY=0;}
    else{zoom=2.6;panX=(innerWidth/2-e.clientX)*1.2;panY=(innerHeight/2-e.clientY)*1.2;}
    applyTransform();hideHint();swipeStart=null;
  }
  lastTap=now;
});
stage.addEventListener('pointermove',e=>{
  if(!pointers.has(e.pointerId))return;
  const prev=pointers.get(e.pointerId);
  pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pointers.size===2){
    const p=[...pointers.values()];
    const d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);
    if(pinchD>0){zoom=Math.max(1,Math.min(6,zoom*d/pinchD));applyTransform();hideHint();}
    pinchD=d;
  }else if(zoom>1){
    panX+=e.clientX-prev.x;panY+=e.clientY-prev.y;applyTransform();
  }
});
const endPointer=e=>{
  if(swipeStart&&zoom<=1&&pointers.size===1){
    const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y;
    if(Math.abs(dx)>70&&Math.abs(dy)<60&&performance.now()-swipeStart.time<600){
      const order=THEME.order,idx=order.indexOf(THEME.key);
      const next=order[(idx+(dx<0?1:order.length-1))%order.length];
      location.href='../'+next+'/';
    }
  }
  swipeStart=null;
  pointers.delete(e.pointerId);pinchD=0;
};
stage.addEventListener('pointerup',endPointer);
stage.addEventListener('pointercancel',endPointer);
addEventListener('wheel',e=>{
  zoom=Math.max(1,Math.min(6,zoom*(e.deltaY<0?1.12:0.89)));
  applyTransform();hideHint();
},{passive:true});
addEventListener('keydown',e=>{
  const order=THEME.order,idx=order.indexOf(THEME.key);
  if(e.key==='ArrowRight')location.href='../'+order[(idx+1)%order.length]+'/';
  if(e.key==='ArrowLeft')location.href='../'+order[(idx+order.length-1)%order.length]+'/';
  if((e.key==='s'||e.key==='S')&&ready){
    const a=document.createElement('a');
    a.download=THEME.key+'_flower_4k.png';
    a.href=stage.toDataURL('image/png');a.click();
  }
});
let hintHidden=false;
function hideHint(){if(!hintHidden){hintHidden=true;const h=document.getElementById('hint');if(h)h.style.opacity='0';}}
setTimeout(hideHint,6000);
window.__render=(time)=>{if(ready){t=time;draw();}};
window.__ready=()=>ready;
window.__size=()=>[SW,SH];
