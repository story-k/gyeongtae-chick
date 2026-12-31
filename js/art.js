'use strict';
/* =========================================================
   2. 그림: 도구, 색연필 털결 스프라이트, 병아리 그리기
   ========================================================= */
const TAU=Math.PI*2;
const rnd=(a,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const lerp=(a,b,t)=>a+(b-a)*t;
const pick=a=>a[Math.random()*a.length|0];
const seeded=s=>()=>((s=s*16807%2147483647)-1)/2147483646;
const approach=(v,t,k,dt)=>v+(t-v)*Math.min(1,k*dt);
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
const mixC=(a,b,t)=>{const A=hex(a),B=hex(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join()+')'};
const mk=(w,h,s=1)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w*s));c.height=Math.max(1,Math.ceil(h*s));const g=c.getContext('2d');g.scale(s,s);c.g=g;return c};
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}

function fluff(rx,ry,pal,seed,ks,o={}){
  const pad=.32,c=document.createElement('canvas');
  c.width=Math.ceil((rx+pad)*2*ks);c.height=Math.ceil((ry+pad)*2*ks);c.ks=ks;
  const g=c.getContext('2d'),r=seeded(seed),dens=o.dens||1;
  g.translate(c.width/2,c.height/2);g.scale(ks,ks);g.lineCap='round';
  const shape=()=>{g.beginPath();g.ellipse(0,0,rx,ry,0,0,TAU)};
  let gr=g.createRadialGradient(-rx*.3,-ry*.42,0,0,0,Math.max(rx,ry)*1.1);
  gr.addColorStop(0,pal.light);gr.addColorStop(.5,pal.base);gr.addColorStop(1,pal.shade);
  g.fillStyle=gr;shape();g.fill();
  g.save();shape();g.clip();
  if(o.wc){for(let i=0;i<9;i++){const x=(r()*2-1)*rx*.8,y=(r()*2-1)*ry*.8,rad=(.25+r()*.4)*rx,b=g.createRadialGradient(x,y,0,x,y,rad);
    b.addColorStop(0,r()<.6?pal.light:pal.shade);b.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=.18+r()*.2;g.fillStyle=b;g.fillRect(-rx,-ry,rx*2,ry*2)}
    g.globalAlpha=.16;g.strokeStyle=pal.shade;g.lineWidth=.1;g.beginPath();g.ellipse(0,0,rx*.97,ry*.97,0,0,TAU);g.stroke();g.globalAlpha=1}
  if(o.belly){gr=g.createRadialGradient(rx*.15,ry*.35,0,rx*.15,ry*.35,rx*.65);gr.addColorStop(0,pal.light);gr.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=.55;g.fillStyle=gr;g.fillRect(-rx,-ry,rx*2,ry*2);g.globalAlpha=1}
  gr=g.createLinearGradient(0,ry*.15,0,ry);gr.addColorStop(0,'rgba(110,55,20,0)');gr.addColorStop(1,'rgba(110,55,20,.18)');
  g.fillStyle=gr;g.fillRect(-rx,-ry,rx*2,ry*2);
  if(o.stripe&&pal.stripe)o.stripe(g,r,rx,ry,pal.stripe);
  const n=Math.round(380*dens*(rx+ry));
  for(let i=0;i<n;i++){
    const a=r()*TAU,d=Math.sqrt(r())*.95,x=Math.cos(a)*rx*d,y=Math.sin(a)*ry*d,l=.05+r()*.08,an=a*.6+Math.PI*.3+(r()-.5)*.9;
    const pen=r()<(o.wc?.22:.3);g.strokeStyle=pen?pal.line:(r()<.5?pal.light:pal.fluff);g.globalAlpha=pen?.08+r()*.1:.12+r()*.16;g.lineWidth=pen?.012:.016+r()*.016;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(an)*l,y+Math.sin(an)*l);g.stroke();
  }
  g.restore();
  if(o.wc){g.strokeStyle=pal.line;for(let i=0;i<140;i++){const a=r()*TAU,da=.08+r()*.14,j=.97+r()*.08;g.globalAlpha=.08+r()*.14;g.lineWidth=.012+r()*.01;g.beginPath();g.ellipse(0,0,rx*j,ry*j,0,a,a+da);g.stroke()}}
  else{g.strokeStyle=pal.line;g.globalAlpha=.22;g.lineWidth=.035;shape();g.stroke()}
  if(o.wc){g.globalAlpha=1;const hg=g.createRadialGradient(0,0,rx*.85,0,0,rx*1.14);hg.addColorStop(0,'rgba(255,255,255,0)');hg.addColorStop(.55,pal.fluff);hg.addColorStop(1,'rgba(255,255,255,0)');
    g.save();g.scale(1,ry/rx);g.globalAlpha=.45;g.fillStyle=hg;g.beginPath();g.arc(0,0,rx*1.16,0,TAU);g.fill();g.restore()}
  const m=Math.round((o.wc?680:520)*dens*(rx+ry));
  for(let i=0;i<m;i++){
    const a=r()*TAU,d=.82+r()*.16,x=Math.cos(a)*rx*d,y=Math.sin(a)*ry*d,l=(o.wc?.05+r()*.13:.06+r()*.15)*(o.len||1),an=a+(r()-.5)*(o.wc?1.2:.9);
    const lit=(1+Math.cos(a+2.36))/2+(r()-.5)*.3,pen=r()<(o.wc?.12:.18);
    g.strokeStyle=pen?pal.line:lit>.75?pal.light:lit>.45?pal.fluff:lit>.2?pal.base:pal.shade;
    g.globalAlpha=pen?(o.wc?.18+r()*.2:.25+r()*.2):(o.wc?.35+r()*.4:.5+r()*.45);g.lineWidth=pen?.011:(o.wc?.022+r()*.026:.018+r()*.02);
    const ex=x+Math.cos(an)*l,ey=y+Math.sin(an)*l;
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo((x+ex)/2+(r()-.5)*.07,(y+ey)/2+(r()-.5)*.07,ex,ey);g.stroke();
  }
  g.globalAlpha=1;
  gr=g.createRadialGradient(-rx*.35,-ry*.5,0,-rx*.35,-ry*.5,Math.max(rx,ry)*.7);
  gr.addColorStop(0,'rgba(255,253,240,.55)');gr.addColorStop(1,'rgba(255,253,240,0)');
  g.fillStyle=gr;shape();g.fill();
  return c;
}
function crownStripe(g,r,rx,ry,col){g.strokeStyle=col;
  for(let i=0;i<240;i++){const x=(r()-.5)*.3*(1+r()),y=-ry+r()*ry*.8;g.globalAlpha=.1+r()*.18;g.lineWidth=.04;g.beginPath();g.moveTo(x,y);g.lineTo(x+(r()-.5)*.06,y+.09);g.stroke()}}
function backStripe(g,r,rx,ry,col){g.strokeStyle=col;
  for(const yb of[-.62,-.3]){for(let i=0;i<280;i++){const u=(r()*2-1)*.85,x=u*rx,y=yb*ry+.32*ry*u*u+(r()-.5)*.1;g.globalAlpha=.1+r()*.16;g.lineWidth=.05;g.beginPath();g.moveTo(x,y);g.lineTo(x+.07,y+(r()-.5)*.04);g.stroke()}}}
function buildSprites(c){
  const ks=R*c.size*DPR,p=c.pal,wp={light:p.fluff,base:p.base,shade:p.shade,fluff:p.light,line:p.line};
  c.spr={body:fluff(1,.82,p,c.seed,ks,{stripe:backStripe,belly:1,wc:1}),head:fluff(.64,.6,p,c.seed+1,ks,{stripe:crownStripe,wc:1}),
    wing:fluff(.2,.28,wp,c.seed+2,ks,{dens:1.3,len:.7,wc:1}),wingS:fluff(.36,.23,wp,c.seed+4,ks,{dens:1.3,len:.7,wc:1}),
    tail:(c.B&&c.B.tail)?fluff(.18*c.B.tail,.12*(1+(c.B.tail-1)*.35),wp,c.seed+3,ks,{dens:1.6,len:1.2,wc:1}):fluff(.18,.12,wp,c.seed+3,ks,{dens:1.5,len:1,wc:1})};
}
function blit(img,x,y){const s=img.ks;ctx.drawImage(img,x-img.width/s/2,y-img.height/s/2,img.width/s,img.height/s)}
function beakTip(fs){const af=Math.abs(fs),bx=fs*.56,by=.07;return{bx,by,tx:bx+fs*.24,ty:by+.16*(1-af)+.04}}

function drawEye(x,y,r,open,mode,vis){
  ctx.lineCap='round';
  if(mode==='happy'){ctx.strokeStyle='#3a2418';ctx.lineWidth=.065;ctx.beginPath();ctx.arc(x,y+r*.7,r*1.1,Math.PI*1.15,Math.PI*1.85);ctx.stroke();return}
  if(mode==='sleep'||open<.15){ctx.strokeStyle='#3a2418';ctx.lineWidth=.055;ctx.beginPath();ctx.arc(x,y-r*.5,r*1.05,Math.PI*.2,Math.PI*.8);ctx.stroke();return}
  ctx.save();ctx.translate(x,y);ctx.scale(vis,1);
  ctx.fillStyle='rgba(120,70,30,.35)';ctx.beginPath();ctx.ellipse(0,0,r*1.25,r*1.25*open,0,0,TAU);ctx.fill();
  ctx.fillStyle='#140c08';ctx.beginPath();ctx.ellipse(0,0,r,r*open,0,0,TAU);ctx.fill();
  ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(-r*.3,-r*.32*open,r*.34,0,TAU);ctx.fill();
  ctx.restore();
}
function drawBeak(fs,open,B){
  const {bx,by,tx,ty}=beakTip(fs),vx=tx-bx,vy=ty-by,l=Math.hypot(vx,vy)||1,nx=-vy/l*.12,ny=vx/l*.12;
  const b1x=bx-nx,b1y=by-ny,b2x=bx+nx,b2y=by+ny;
  if(open>.05){ctx.fillStyle=B.beakDark;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(tx-vx*.1,ty+open*.1);ctx.lineTo(b2x,b2y);ctx.closePath();ctx.fill()}
  const gr=ctx.createLinearGradient(b1x,b1y,b2x,b2y);gr.addColorStop(0,'#ffc46e');gr.addColorStop(1,B.beak);ctx.fillStyle=gr;
  ctx.beginPath();ctx.moveTo(b1x,b1y);ctx.quadraticCurveTo((b1x+tx)/2-nx*.35,(b1y+ty)/2-ny*.35,tx,ty);
  if(open>.05)ctx.quadraticCurveTo((bx+tx)/2,(by+ty)/2+.01,bx,by+.01);else ctx.quadraticCurveTo((b2x+tx)/2+nx*.2,(b2y+ty)/2+ny*.2,b2x,b2y);
  ctx.closePath();ctx.fill();ctx.strokeStyle=B.beakDark;ctx.lineWidth=.028;ctx.lineJoin='round';ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.7)';ctx.beginPath();ctx.ellipse((b1x*2+tx)/3,(b1y*2+ty)/3,.04,.025,Math.atan2(vy,vx),0,TAU);ctx.fill();
}
function drawChick(c){
  const k=c.k*c.ds,B=c.B,p=c.pal,fs=c.fs,af=Math.abs(fs),dir=fs>=0?1:-1,sp=c.spr,cr=c.crouch;
  const side=clamp((af-.3)/.4,0,1);
  ctx.save();ctx.translate(c.x,c.y);ctx.scale(k,k);
  ctx.fillStyle='rgba(95,52,22,.2)';ctx.beginPath();ctx.ellipse(0,.02,Math.max(.25,.92+cr*.15-c.jz*.25),Math.max(.08,.24-c.jz*.04),0,0,TAU);ctx.fill();
  ctx.translate(0,-(c.bob+c.jz));
  const pv=c.a.type==='carry'?-2.5:0;ctx.translate(0,pv);ctx.rotate(c.lean);ctx.translate(0,-pv);ctx.scale(c.sx,c.sy);
  if(cr<.85){
    ctx.globalAlpha=1-cr/.85;ctx.strokeStyle=B.leg;ctx.lineCap='round';ctx.lineJoin='round';
    for(const s of[-1,1]){
      const ph=c.phase+(s>0?Math.PI:0),mv=c.moving,lift=mv?Math.max(0,Math.sin(ph))*.15:c.jz>0?.08:0;
      const hip=s*.22*(1-side*.6)+fs*.05,fx2=hip+(mv?Math.cos(ph)*.12*dir*(.4+side):0)+fs*.04;
      const kx=(hip+fx2)/2+dir*.05,ky=-.24-lift*.5;
      ctx.strokeStyle=B.leg;ctx.lineWidth=.065;ctx.beginPath();ctx.moveTo(hip,-.5);ctx.lineTo(kx,ky);ctx.lineTo(fx2,-lift);ctx.stroke();
      ctx.fillStyle=B.leg;ctx.beginPath();ctx.arc(kx,ky,.042,0,TAU);ctx.arc(fx2,-lift,.038,0,TAU);ctx.fill();
      ctx.lineWidth=.036;ctx.beginPath();
      for(const [tx,ty] of[[dir*.2,.02],[dir*.11+.06*s*(1-side),.06],[-dir*.09,.015]]){ctx.moveTo(fx2,-lift);ctx.quadraticCurveTo(fx2+tx*.55,-lift+ty*.3-.02,fx2+tx,-lift+ty)}
      ctx.stroke();ctx.strokeStyle='rgba(150,70,30,.5)';ctx.lineWidth=.012;ctx.beginPath();ctx.moveTo(hip+.03,-.5);ctx.lineTo(kx+.03,ky);ctx.lineTo(fx2+.02,-lift);ctx.stroke();ctx.strokeStyle=B.leg;
    }
    ctx.globalAlpha=1;
  }
  const by=-1.14+cr*.34;
  if(side>0){ctx.save();ctx.globalAlpha=side;ctx.translate(-fs*.9,by-.3);ctx.rotate(-dir*.7+Math.sin(T*3+c.seed)*.05);blit(sp.tail,0,0);ctx.restore()}
  if(B.tail&&side<1){ctx.save();ctx.globalAlpha=1-side;ctx.translate(fs*.2,by-.62);ctx.rotate(-1.35+Math.sin(T*3+c.seed)*.06);blit(sp.tail,.1,0);ctx.restore();ctx.globalAlpha=1}
  ctx.save();ctx.translate(0,by);ctx.scale(1+cr*.07,1-cr*.08);blit(sp.body,0,0);ctx.restore();
  if(side<1){ctx.globalAlpha=1-side;for(const s of[-1,1]){ctx.save();ctx.translate(s*.8+fs*.05,by-.28);ctx.rotate(s*.18-s*c.wing*1.5);blit(sp.wing,s*.02,.26);ctx.restore()}ctx.globalAlpha=1}
  if(side>0){ctx.save();ctx.globalAlpha=side;ctx.translate(fs*.05,by-.2);ctx.scale(dir,1);ctx.rotate(.12+c.wing*1.5);blit(sp.wingS,-.28,.1);ctx.restore()}
  ctx.save();ctx.translate(fs*HX+c.hx,-HY+cr*.5+c.hy);ctx.rotate(c.tilt);
  blit(sp.head,0,0);
  const sw=-c.lean*1.4+Math.sin(T*2.3+c.seed)*.08-c.hx*.15;
  for(const [ox,len,cu] of(B.crest?[[-.2,.36,-.9],[-.12,.46,-.5],[-.03,.52,-.15],[.06,.5,.2],[.15,.42,.6],[.22,.32,.95],[0,.4,0]]:[[-.1,.26,-.6],[.03,.33,.25],[.14,.22,.75]])){const x0=ox*.8+fs*.12,y0=-.54;
    ctx.lineCap='round';ctx.strokeStyle=p.line;ctx.globalAlpha=.45;ctx.lineWidth=.075;
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.quadraticCurveTo(x0+cu*.14+sw*.2,y0-len*.7,x0+cu*.2+sw*.35,y0-len);ctx.stroke();
    ctx.globalAlpha=1;ctx.strokeStyle=B.crest?'#ffffff':p.fluff;ctx.lineWidth=B.crest?.07:.045;ctx.stroke()}
  const ns=dir,farV=clamp((.7-af)/.3,0,1);
  const eyes=[-1,1].map(s=>{const near=s===ns;return{s,near,x:fs*.26+s*.22*(1-af),r:near?.085:.075*(1-.25*af),v:near?1:farV}}).filter(e=>e.v>.05);
  for(const e of eyes){const gx=e.x-ns*.03*af+e.s*.06*(1-af),gy=.17,g=ctx.createRadialGradient(gx,gy,0,gx,gy,.16);
    g.addColorStop(0,`rgba(${B.cheek},${(.1+c.happy*.3)*e.v})`);g.addColorStop(1,`rgba(${B.cheek},0)`);ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(gx,gy,.17,.12,0,0,TAU);ctx.fill()}
  for(const e of eyes)drawEye(e.x,-.09,e.r,c.eye,c.eyeMode==='happy'?'happy':c.eyeMode==='sleep'?'sleep':'open',e.v);
  drawBeak(fs,c.beak,B);
  ctx.restore();ctx.restore();
}
