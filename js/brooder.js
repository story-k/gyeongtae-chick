'use strict';
/* =========================================================
   3~7. 육추장: 병아리 행동, 배경, 소리, 조작, 그리기
   ========================================================= */
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
let W=0,H=0,DPR=1,R=30,box,F,warm,lamp,feeder,waterer,house,pad,bg,ov,glowD,glowN,toySpr;
let T=0,night=false,nt=0,tool='hand',tipped={};
let chicks=[],grains=[],fx=[],ripples=[];
const ptr={down:false,x:0,y:0,lx:0,ly:0,sx:0,sy:0,t0:0,pet:null,carry:false,moved:0};
const toy={on:false,hx:0,hy:0,bx:0,by:0,px:0,py:0,mv:-9};
const LS='gtb-love-v1';let loveSave={};try{loveSave=JSON.parse(localStorage.getItem(LS)||'{}')||{}}catch(e){loveSave={}}

/* =========================================================
   3. 행동: 병아리 한 마리의 생각과 움직임
   ========================================================= */
class Chick{
  constructor(d,i){
    Object.assign(this,d);this.i=i;this.B=BREEDS[d.breed];this.pal=this.B.variants[d.variant];this.seed=13+i*41;
    if(i<3){this.x=warm.x+(i-1)*R*2.6;this.y=warm.y+(i===1?R*.8:-R*.3)}else{this.x=clamp(warm.x+rnd(-4,4)*R,F.l+R,F.r-R);this.y=clamp(warm.y+rnd(-2.5,2.5)*R,F.t+R,F.b)}
    this.face=[.8,-.8,.5][i]??pick([-.8,.8]);this.fs=this.face;this.d=d;this.love=d.love!=null?d.love:(loveSave[d.name]|0);this.home=null;this.ds=1;
    Object.assign(this,{bob:0,jz:0,jv:0,lean:0,sx:1,sy:1,sq:0,sqv:0,crouch:0,hx:0,hy:0,tilt:0,tiltTo:0,wing:0,flap:0,snap:0,
      eye:1,blink:rnd(.5,3),blinkP:-1,eyeMode:'open',beak:0,happy:0,phase:rnd(TAU),moving:false,run:false,asleep:false,ct:rnd(1,5),zt:1,petAcc:0});
    this.thx=this.thy=this.tlean=this.tcrouch=0;
    this.sleepNeed=d.sleepy*.55+rnd(.1);this.hunger=rnd(.25,.5);
    this.setAct({type:'idle',dur:rnd(.4,1.5)});
  }
  get k(){return R*this.size}
  get dir(){return this.face>=0?1:-1}
  setAct(o){this.a=Object.assign({t:0,st:0},o);this.last=o.type;if(!(o.type==='pet'&&o.prev))this.asleep=false}
  jump(h){if(this.jz<=0){this.jv=Math.sqrt(18*h);this.sq+=.12}}
  chirp(kind){this.beak=1;peep(this.pitch,kind);
    if(kind!==2&&Math.random()<.45)fx.push({k:'txt',t:kind===1?'삐약삐약!':'삐약',x:this.x+this.dir*this.k*.8,y:this.y-this.k*(3+this.jz),vx:this.dir*8,vy:-22,life:1.3,max:1.3})}
  zzz(dt){this.zt-=dt;if(this.zt<0){this.zt=rnd(1.4,2.6);fx.push({k:'z',x:this.x+this.k*.5,y:this.y-this.k*2,vx:10,vy:-15,life:2.2,max:2.2,s:rnd(.8,1.2)})}}
  look(dt,a,rate){a.lk=(a.lk??rnd(.2,.8))-dt;if(a.lk<0){a.lk=rnd(.4,1.2)/rate;this.tiltTo=Math.random()<.6?rnd(-.4,.4):0;
    if(Math.random()<.35)this.face=pick([-1,-.85,-.5,0,.5,.85,1]);if(Math.random()<.06*this.curious)this.chirp(0)}}
  /* 부리 끝이 화면의 점 P에 정확히 닿도록 머리 위치를 거꾸로 계산 */
  aim(P,d,L){
    const k=this.k*this.ds,c=Math.cos(this.lean),s=Math.sin(this.lean);
    const wx=(P.x-this.x)/k,wy=(P.y-this.y)/k+this.bob+this.jz;
    const lx=(wx*c+wy*s)/this.sx,ly=(-wx*s+wy*c)/this.sy,bt=beakTip(this.fs),ct=Math.cos(this.tilt),st=Math.sin(this.tilt);
    const px=bt.tx*ct-bt.ty*st,py=bt.tx*st+bt.ty*ct;
    this.thx+=clamp(lx-this.fs*HX-px,-1.4,1.4)*d;this.thy+=clamp(ly-py+HY-this.crouch*.5,-.5,1.8)*d;
    this.tlean+=L*d;this.tiltTo=this.fs*1.15*d;this.snap=1;
  }
  peck(a,dt,sp,P){a.pk=(a.pk||0)+dt*(sp||1);const cy=.38,p=(a.pk%cy)/cy,prev=a.pp??0;a.pp=p;
    const d=p<.3?Math.sin(p/.3*Math.PI/2):p<.45?1:Math.cos((p-.45)/.55*Math.PI/2);
    const k=this.k;this.aim(P||{x:this.x+this.dir*k*1.05,y:this.y-k*.06},d,this.dir*.42);return prev<.38&&p>=.38}
  go(tx,ty,run,dt){
    tx=clamp(tx,F.l+R,F.r-R);ty=clamp(ty,F.t+R*.4,F.b);
    if(!this.goT||Math.hypot(this.goT.x-tx,this.goT.y-ty)>R*.5)this.goT={bd:1e9,st:0};this.goT.x=tx;this.goT.y=ty;
    const dx=tx-this.x,dy=ty-this.y,d=Math.hypot(dx,dy);
    if(d<R*.25)return true;
    this.moving=true;this.run=run;
    const v=R*(run?4.4:2.1)*this.speed*(.45+.95*Math.abs(Math.sin(this.phase)));
    const st=Math.min(d,v*dt);this.x+=dx/d*st;this.y+=dy/d*st;
    this.face=clamp(dx/d*1.6,-1,1);
    return d<R*.35;
  }
  next(){
    if(this.home!=null)return;
    if(this.d&&(this.d.sick===2||this.d.weak)&&!night&&Math.random()<.55){this.start('nap');return}
    if(night){this.toNight();return}
    const others=chicks.filter(o=>o!==this),awake=others.filter(o=>!o.asleep&&o.home==null&&!['nap','carry','house'].includes(o.a.type)),sl=others.find(o=>o.asleep&&o.a.type==='nap');
    const Wt=[['wander',3+this.curious],['peck',2.4],['look',.5+1.6*this.curious],['idle',1.1],['flap',.8*this.flappy],
      ['follow',awake.length?2.8*this.social:0],
      ['nap',Math.max(0,this.sleepNeed-.5)*12*this.sleepy+(sl?Math.max(0,this.sleepNeed-.25)*10*this.social:0)],
      ['eat',brF()>0?Math.max(0,this.hunger-.25)*6:0],['drink',brW()>0?Math.max(0,this.hunger-.3)*5:0],
      ['food',grains.length&&nearestGrain(this)?7+this.hunger*6:0]];/* 바닥에 모이가 남아 있으면 계속 찾아가 먹기 */
    let sum=0;for(const w of Wt){if(w[0]===this.last)w[1]*=.35;sum+=w[1]}
    let r=Math.random()*sum,ty='idle';for(const w of Wt){if((r-=w[1])<0){ty=w[0];break}}
    this.start(ty,awake,sl);
  }
  start(ty,awake,sl){
    switch(ty){
      case 'wander':{const an=rnd(TAU),d=rnd(2,6)*R;this.setAct({type:ty,gx:this.x+Math.cos(an)*d,gy:this.y+Math.sin(an)*d*.7,walk:rnd(.4,1.1),pause:0});break}
      case 'peck':this.setAct({type:ty,n:2+(Math.random()*5|0)});break;
      case 'food':this.setAct({type:'food',delay:rnd(.1,.5)});break;
      case 'look':this.setAct({type:ty,dur:rnd(1.2,2.8)});break;
      case 'flap':{const d=rnd(.55,1);this.setAct({type:ty,dur:d});this.flap=d;this.jump(rnd(.15,.35));if(Math.random()<.6)this.chirp(1);break}
      case 'follow':{const L=pick(awake);if(L.a.type==='idle'||L.a.type==='look')L.start('wander');this.setAct({type:ty,lead:L,off:rnd(-.5,.5),dur:rnd(4,9),mv:true});break}
      case 'nap':{const free=house.slots.findIndex((s,j)=>!s&&j<3);
        if(!sl&&free>=0&&Math.random()<.45){this.setAct({type:'nap',house:free,gx:house.x+HS[free]*R*.8,gy:house.y+R*1.1,f:0,dur:0});break}
        let gx=warm.x+rnd(-1,1)*R,gy=warm.y+rnd(-.6,.6)*R,f=pick([-.6,0,.6]);
        if(sl){let s=pick([-1,1]);if(chicks.some(o=>o!==sl&&o.asleep&&Math.abs(o.x-(sl.x+s*R*1.5))<R*.8))s=-s;gx=sl.x+s*R*1.5;gy=sl.y+rnd(-.25,.25)*R;f=-s*.7}
        this.setAct({type:'nap',gx,gy,f,dur:rnd(8,15)});break}
      case 'eat':case 'drink':{const o=ty==='eat'?feeder:waterer,u=R*.95;let s=this.x<o.x?1:-1;
        const gxOf=s=>o.x-s*u*.8-s*this.k*1.15;if(gxOf(s)<F.l+R||gxOf(s)>F.r-R)s=-s;
        this.setAct({type:ty,o,s,gx:gxOf(s),gy:o.y+this.k*.3,n:ty==='eat'?4+(Math.random()*4|0):2+(Math.random()*2|0)});break}
      default:this.setAct({type:'idle',dur:rnd(.6,2)});
    }
  }
  toNight(){if(this.home!=null||this.a.type==='carry'||this.a.type==='box')return;let sl;
    if(chicks.length<=3)sl=[{dx:-1.5,dy:-.12,f:.75},{dx:0,dy:.2,f:.1},{dx:1.48,dy:-.05,f:-.75}][[1,0,2][this.i]];
    else{const n=chicks.length,rows=Math.ceil(n/4),row=this.i/4|0,col=this.i%4,inRow=Math.min(4,n-row*4);
      sl={dx:(col-(inRow-1)/2)*1.45+(row%2)*.35,dy:(row-(rows-1)/2)*1.05,f:col<inRow/2?.75:-.75}}
    this.setAct({type:'night',gx:warm.x+sl.dx*R,gy:warm.y+sl.dy*R,f:sl.f})}
  /* 몸이 끼어 못 움직이면: 잠깐 갸웃하고, 빈 쪽으로 비켜 돌아간 뒤 하던 일을 계속 */
  unstick(g){const prev=this.a,dx=g.x-this.x,dy=g.y-this.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
    let bl=null,bd=R*2.2;for(const o of chicks){if(o===this||free(o))continue;const dd=Math.hypot(o.x-this.x,o.y-this.y);if(dd<bd){bd=dd;bl=o}}
    const score=s=>{const px=this.x-uy*s*R*1.8+ux*R*.6,py=this.y+ux*s*R*1.1+uy*R*.4;let v=0;
      if(px<F.l+R||px>F.r-R||py<F.t+R*.4||py>F.b)v+=5;for(const o of chicks)if(o!==this&&Math.hypot(o.x-px,o.y-py)<R*1.4)v+=2;
      for(const o of[feeder,waterer])if(Math.hypot(o.x-px,(o.y-py)*1.6)<R*1.5)v+=2;if(Math.abs(px-house.x)<R*3&&Math.abs(py-(house.y-R*.5))<R*1.2)v+=3;return{v,px,py}};
    const A=score(1),Bq=score(-1),c=A.v<Bq.v||(A.v===Bq.v&&Math.random()<.5)?A:Bq;
    this.setAct({type:'detour',prev,gx:c.px,gy:c.py,tilt:pick([-.4,.4])});
    if(bl&&!settled(bl)&&['idle','look','wander','peck','follow'].includes(bl.a.type)){const bx=bl.x-this.x,by=bl.y-this.y,b2=Math.hypot(bx,by)||1;
      bl.setAct({type:'wander',gx:bl.x+bx/b2*R*1.6,gy:bl.y+by/b2*R,walk:2,pause:0})}}
  wake(){this.asleep=false;this.sleepNeed=rnd(.05,.2);this.setAct({type:'stretch'})}
  enterHouse(i,byUser){house.slots[i]=this;this.home=i;this.setAct({type:'house',i,fx:this.x,fy:this.y,fj:this.jz,by:byUser,dur:rnd(80,140)})}
  leaveHouse(){if(this.home!=null)house.slots[this.home]=null;this.asleep=false;this.setAct({type:'leave',fy:this.y})}
  startPet(){const prev=(this.asleep||this.home!=null)?this.a:null;this.setAct({type:'pet',prev,rub:0,wasAsleep:this.asleep});if(!prev)this.face=clamp((ptr.x-this.x)/(R*1.5),-1,1)}
  rubbed(d){const a=this.a;if(a.type!=='pet')return;a.rub=Math.min(1.5,a.rub+d/(R*1.5));this.petAcc+=d;this.sq-=.01;
    if(this.petAcc>R*1.1){this.petAcc=0;addLove(this);if(Math.random()<.3)this.chirp(a.wasAsleep?2:1)}}
  endPet(tap){const a=this.a;if(a.type!=='pet')return;
    if(a.prev){this.a=a.prev;this.asleep=!!a.wasAsleep;if(tap){a.prev.stir=1;peep(this.pitch,2)}return}
    if(tap&&this.d&&(this.d.sick||this.d.weak)&&!play){askCure(this);this.chirp(2);return}
    if(tap){this.setAct({type:'joy',dur:1.2,open:1});this.jump(.25);this.tiltTo=pick([-.38,.38]);this.chirp(0);fx.push({k:'name',c:this,life:2.4,max:2.4})}
    else{this.setAct({type:'joy',dur:1.3});this.jump(.38);this.flap=.6;this.chirp(1)}}
  update(dt){
    const a=this.a;a.t+=dt;this.moving=false;this.run=false;this.snap=0;this.thx=this.thy=this.tlean=this.tcrouch=0;this.eyeMode='open';
    if(!this.asleep&&a.type!=='carry'){this.sleepNeed=Math.min(1.3,this.sleepNeed+dt*.011*this.sleepy);this.hunger=Math.min(1,this.hunger+dt*.008*(this.d&&this.d.sick===1?2.2:1));
      this.ct-=dt;if(this.ct<0){this.ct=rnd(4,11);if(!night&&a.type!=='pet')this.chirp(0)}}
    if(snacks.length&&!night&&!play&&['idle','look','wander','peck','follow','food'].includes(a.type)&&Math.random()<dt*(2+this.hunger*3)){let b=null,bd=1e9;for(const sn of snacks)if(!sn.held&&!sn.e&&sn.z<=1){const cl=chicks.filter(o=>o!==this&&o.a.type==='snack'&&o.a.s===sn).length;if(cl>=2)continue;const d=Math.hypot(sn.x-this.x,sn.y-this.y)+cl*R*3;if(d<bd){bd=d;b=sn}}if(b)this.setAct({type:'snack',s:b,delay:rnd(.05,.3)})}
    if(this.a===a&&grains.length&&!night&&['idle','look','wander','peck','follow'].includes(a.type)&&Math.random()<dt*(.6+this.hunger)&&nearestGrain(this))this.start('food');
    if(this.a!==a){this.anim(dt);return}
    switch(a.type){
      case 'idle':this.look(dt,a,.6);if(a.t>a.dur)this.next();break;
      case 'look':this.look(dt,a,1.7);this.thy-=.08;if(a.t>a.dur)this.next();break;
      case 'wander':
        if(a.pause>0){a.pause-=dt;if(a.pk1)this.peck(a,dt);else this.look(dt,a,1.3)}
        else{if(this.go(a.gx,a.gy,false,dt)){this.next();break}
          a.walk-=dt;if(a.walk<0){a.walk=rnd(.35,1.1);a.pause=rnd(.25,.7);a.pk1=Math.random()<.35;a.pk=0;a.pp=0}}
        if(a.t>12)this.next();break;
      case 'peck':
        if(a.rest>0){a.rest-=dt;this.look(dt,a,2);break}
        if(this.peck(a,dt)){a.n--;if(Math.random()<.3){a.rest=rnd(.2,.55);a.pk=0;a.pp=0}}
        if(a.n<=0)this.next();break;
      case 'flap':if(a.t>a.dur)this.next();break;
      case 'follow':{const L=a.lead;if(!L||L.asleep||L.home!=null||a.t>a.dur){this.next();break}
        const tx=L.x-L.dir*R*1.9*L.size,ty=L.y+a.off*R,d=Math.hypot(tx-this.x,ty-this.y);
        if(d>R*1.2)a.mv=true;else if(d<R*.5)a.mv=false;
        if(a.mv)this.go(tx,ty,d>R*4,dt);
        else{this.face=clamp((L.x-this.x)/R,-1,1);if(L.a.type==='peck'||L.a.type==='food')this.peck(a,dt);else this.look(dt,a,.8)}
        break}
      case 'nap':case 'night':{const N=a.type==='night';
        if(a.st===0){this.eyeMode=N?'drowsy':'open';
          if(this.go(a.gx,a.gy,false,dt)||a.t>9){
            if(a.house!=null){if(!house.slots[a.house]&&!night){this.enterHouse(a.house,false);break}else{a.st=1;a.t=0;a.f=0}}
            else{a.st=1;a.t=0}}
          if(N&&!night)this.next()}
        else if(a.st===1){this.face=a.f;this.tcrouch=Math.min(1,a.t/.8);this.eyeMode=a.t>.45?'sleep':'drowsy';if(a.t>.9){a.st=2;a.t=0;this.asleep=true;this.chirp(2)}}
        else{this.face=a.f;this.tcrouch=1;this.eyeMode='sleep';this.thy=.04;
          if(a.stir>0){a.stir-=dt;this.eyeMode='drowsy';this.tiltTo=.15}else this.tiltTo=.08*Math.sin(T*.5+this.seed);
          this.zzz(dt);
          if(N){if(!night){a.wd=(a.wd??rnd(.2,1.6))-dt;if(a.wd<0)this.wake()}}
          else if(night)this.toNight();else if(a.t>(a.dur||10))this.wake()}
        break}
      case 'house':{const sp=slotPos(a.i),sx=sp.x,sy=sp.y;
        if(a.st===0){const p=Math.min(1,a.t/.42),e=p*p*(3-2*p);this.x=lerp(a.fx,sx,e);this.y=lerp(a.fy,sy,e);this.jz=lerp(a.fj,0,e)+Math.sin(p*Math.PI)*.35;this.jv=0;if(p<.6)this.flap=.1;
          this.face=lerp(this.face,HF[a.i%3],e);if(p>=1){a.st=1;a.t=0;this.jz=0;this.sq-=.12;if(a.by){addLove(this);hook('house')}}}
        else{this.x=sx;this.y=sy;this.face=HF[a.i%3];
          if(a.st===1){this.tcrouch=Math.min(1,a.t/.7);this.eyeMode=a.t>.4?'sleep':'drowsy';if(a.t>.8){a.st=2;a.t=0;this.asleep=true;this.chirp(2)}}
          else{this.tcrouch=1;this.eyeMode='sleep';this.thy=.04;if(a.stir>0){a.stir-=dt;this.eyeMode='drowsy'}this.zzz(dt);if(a.t>a.dur&&!night)this.leaveHouse()}}
        break}
      case 'leave':{const k=this.k;if(a.gy==null){a.gy=house.y+R*1.35;a.h0=Math.max(0,(a.gy-a.fy)/k)}const p=Math.min(1,a.t/(.5+a.h0*.08));
        this.y=a.gy;this.home=null;this.jz=a.h0*(1-p*p)+Math.sin(p*Math.PI)*.45;this.jv=0;this.eyeMode='drowsy';if(a.h0>2&&p<.85)this.flap=.1;if(p>=1){this.home=null;this.jz=0;this.sq-=.12;this.setAct({type:'stretch',up:1})}break}
      case 'stretch':
        if(a.t<.6&&!a.up){this.tcrouch=1-a.t/.6;this.eyeMode='drowsy'}
        else if(!a.f){a.f=1;this.flap=.7;this.jump(.15);this.chirp(0);this.tiltTo=pick([-.3,.3])}
        if(a.t>1.6)this.next();break;
      case 'eat':case 'drink':{const o=a.o,u=R*.95,s=a.s,P={x:o.x-s*u*.8,y:o.y-u*(a.type==='eat'?.27:.2)};
        if(a.st===0){if(this.go(a.gx,a.gy,false,dt)||a.t>8){a.st=1;a.t=0;a.pk=0;a.pp=0}}
        else{this.face=s*.88;if(a.t<.3)break;
          if(a.type==='eat'){if(this.peck(a,dt,.85,P)){a.n--;fx.push({k:'crumb',x:P.x,y:P.y,vx:rnd(-25,25),vy:-35,life:.45,max:.45})}
            if(a.n<=0){this.hunger=Math.max(0,this.hunger-.5*(play?1:feedBoost().full));jarReward(this);this.next()}}
          else{const cy=2.4,tt=a.t-.3,q=(tt%cy)/cy;
            if(q<.16){const e=q/.16;this.aim(P,e*e*(3-2*e),s*.42);a.rp=0}
            else if(q<.3){this.aim(P,1,s*.42);if(!a.rp){a.rp=1;fx.push({k:'ring',x:P.x,y:P.y,life:.7,max:.7});peep(.6,2)}}
            else if(q<.42){const d=1-(q-.3)/.12,e=1-d*d;this.aim(P,d,s*.42);this.thy-=.5*e;this.tiltTo=-s*.85*e;this.tlean-=s*.14*e}
            else{const w=(q-.42)/.58,g=Math.sin(w*Math.PI*3);
              this.thy-=.5-.07*Math.max(0,g);this.tiltTo=-s*(.85-.08*Math.max(0,g));this.tlean-=s*.14;this.snap=1;
              this.beak=Math.max(this.beak,.35+.35*Math.sin(w*Math.PI*8));this.sq+=Math.max(0,g)*.004;
              if(w>.9)this.tiltTo=-s*.85*(1-(w-.9)*10)}
            if(tt>cy*a.n){this.hunger=Math.max(0,this.hunger-.35);this.next()}}}
        break}
      case 'goto':
        if(a.delay>0){a.delay-=dt;this.thy-=.06;this.tiltTo=.25*this.dir;break}
        if(a.st===0){if(this.go(a.gx,a.gy,true,dt)||a.t>6){a.st=1;a.t=0;this.chirp(0);this.tiltTo=pick([-.36,.36]);this.face=clamp((a.px-this.x)/(R*2),-1,1)}}
        else{this.thy-=.1;if(a.t>1.5)this.next()}
        break;
      case 'food':{
        if(a.delay>0){a.delay-=dt;this.thy-=.08;this.tiltTo=.3*this.dir;break}
        if(!a.g||a.g.e)a.g=nearestGrain(this);
        const g=a.g;
        if(!g){if(!a.done){a.done=1;a.t=0;this.chirp(0)}this.look(dt,a,1.5);if(a.t>1.6)this.next();break}
        const k=this.k,s=this.x<g.x?1:-1,sx=clamp(g.x-s*k*1.05,F.l+R,F.r-R),sy=clamp(g.y+k*.12,F.t+R*.4,F.b);
        if(g.z>1||Math.hypot(sx-this.x,sy-this.y)>k*.4){this.go(sx,sy,true,dt);a.pk=0;a.pp=0}
        else{this.face=s*.88;if(this.peck(a,dt,1.1,g)){
          let best=null,bd=k*.5;for(const q of grains){const dd=Math.hypot(q.x-g.x,q.y-g.y);if(!q.e&&q.z<1&&dd<bd){bd=dd;best=q}}
          if(best){best.e=1;feedReward(this,this.hunger>.35);this.hunger=Math.max(0,this.hunger-.06*(play?1:feedBoost().full));fx.push({k:'crumb',x:best.x,y:best.y-2,vx:rnd(-20,20),vy:-30,life:.4,max:.4});if(!a.lv){a.lv=1;addLove(this)}}
          if(Math.random()<.12)this.chirp(0)}}
        if(a.t>25)this.next();break}
      case 'chase':{
        if(!toy.on||night||(T-toy.mv>3&&a.t>2)){this.next();break}
        const k=this.k,s=this.x<toy.bx?1:-1,gy=clamp(toy.by+k*1.6,F.t+R*.4,F.b),sx=toy.bx-s*k*.7;
        if(Math.abs(sx-this.x)>k*.9||Math.abs(gy-this.y)>k*.7)this.go(sx,gy,true,dt);
        else{this.face=s*.85;this.thy-=.12;this.tiltTo=-s*.25;
          a.j=(a.j??rnd(.1,.5))-dt;if(a.j<0){a.j=rnd(.45,1.2);this.jump(rnd(.2,.45));this.flap=.4;if(Math.random()<.4)this.chirp(1);if(!a.lv){a.lv=1;addLove(this);hook('play')}}}
        if(a.t>20)this.next();break}
      case 'pet':{const P=a.prev;
        if(P){this.tcrouch=a.wasAsleep||P.st>=1?1:0;this.eyeMode=a.wasAsleep?'sleep':'drowsy';this.face=P.f??(P.i!=null?HF[P.i%3]:this.face);if(a.wasAsleep)this.zzz(dt)}
        else{this.tcrouch=.25;this.eyeMode=a.rub>.15?'happy':'open';this.thy=-.04;this.tlean=clamp((ptr.x-this.x)/this.k*.07,-.2,.2);this.tiltTo=this.tlean*1.6;this.face=clamp((ptr.x-this.x)/(R*1.5),-1,1)}
        a.rub=Math.max(0,a.rub-dt*1.5);
        if(ptr.pet!==this)this.endPet(false);break}
      case 'carry':{const k=this.k,px=this.x;this.x=approach(this.x,clamp(ptr.x,F.l+R*.6,F.r-R*.6),22,dt);
        const top=ptr.y,gy=clamp(top+k*3.7,F.t+R*.4,F.b+R*.4);this.y=gy;this.jz=Math.max(.15,(gy-top-k*2.55)/k);this.jv=0;
        a.vx=approach(a.vx||0,(this.x-px)/Math.max(dt,.001),8,dt);
        this.tlean=clamp(a.vx/(R*12),-.6,.6)+Math.sin(T*8)*.05;this.flap=.12;this.moving=true;this.run=true;this.thy=-.08;this.tiltTo=Math.sin(T*3)*.15;
        this.face=a.vx>R*.5?.85:a.vx<-R*.5?-.85:this.face;
        a.c=(a.c??.3)-dt;if(a.c<0){a.c=rnd(.5,1.1);this.chirp(1)}
        break}
      case 'drop':
        if(this.jz<=0&&a.t>.05&&!a.l){a.l=1;a.t2=0}
        if(a.l){a.t2+=dt;if(a.t2>.25&&!a.f){a.f=1;this.flap=.45;this.chirp(0);this.tiltTo=pick([-.3,.3])}
          if(a.then&&a.t2>.5){this.start(a.then);break}if(a.t2>1)this.next()}
        break;
      case 'detour':
        if(a.t<.55){this.tiltTo=a.tilt;this.thy-=.06;this.face=clamp((a.gx-this.x)/R,-1,1)*.5;if(!a.c){a.c=1;if(Math.random()<.5)this.chirp(0)}break}
        if(this.go(a.gx,a.gy,false,dt)||a.t>3){const p=a.prev;if(p&&!['pet','carry','drop','detour'].includes(p.type))this.a=p;else this.next()}
        break;
      case 'box':{const sp=boxSlot(a.i);/* 임시 상자: 옹기종기 붙어 삐약삐약 */
        if(a.st===0){const p=Math.min(1,a.t/.4),e=p*p*(3-2*p);this.x=lerp(a.fx,sp.x,e);this.y=lerp(a.fy,sp.y,e);this.jz=Math.sin(p*Math.PI)*1.1;this.jv=0;this.flap=.1;if(p>=1){a.st=1;this.jz=0;this.sq-=.12}}
        else{this.x=sp.x+Math.sin(T*1.3+this.seed)*R*.04;this.y=sp.y;this.jz=0;this.tcrouch=.2;this.look(dt,a,1.8);a.ch=(a.ch??rnd(.4,2))-dt;if(a.ch<0){a.ch=rnd(1,3);this.chirp(Math.random()<.5?0:1);if(Math.random()<.4)this.flap=.3}}
        break}
      case 'snack':{const s=a.s;if(a.delay>0){a.delay-=dt;this.thy-=.08;break}
        if(!s||s.e){this.next();break}const k=this.k,side=this.x<s.x?1:-1;
        if(s.held||s.z>1){const tx=clamp(s.x-side*k*1.2,F.l+R,F.r-R),ty=clamp(s.y+k*.2,F.t+R*.4,F.b);if(Math.hypot(tx-this.x,ty-this.y)>k*.5)this.go(tx,ty,true,dt);
          else{this.face=side*.7;this.thy-=.14;this.tiltTo=-side*.3;a.j=(a.j??rnd(.2,.6))-dt;if(a.j<0){a.j=rnd(.5,1.1);this.jump(rnd(.25,.45));this.flap=.4;if(Math.random()<.5)this.chirp(1)}}break}
        const sx=clamp(s.x-side*k*1.05,F.l+R,F.r-R),sy=clamp(s.y+k*.12,F.t+R*.4,F.b);
        if(Math.hypot(sx-this.x,sy-this.y)>k*.4){this.go(sx,sy,true,dt);a.pk=0;a.pp=0}
        else{this.face=side*.88;if(this.peck(a,dt,1.2,s)){a.n=(a.n||0)+1;s.wig=1;if(a.n>=3&&!s.e){s.e=1;snackEaten(this,s)}}}
        if(a.t>25)this.next();break}
      case 'stay':/* 부화기 안: 막 태어난 병아리는 그 자리에서 */
        if(a.t<(a.wet||0)){this.tcrouch=.7;this.eyeMode=a.t<a.wet*.45?'drowsy':'open'}else{this.tcrouch=.15;this.look(dt,a,.9)}
        a.nx=(a.nx??rnd(1.5,3))-dt;if(a.nx<0&&a.t>(a.wet||0)){a.nx=rnd(2,5);if(Math.random()<.5){this.flap=.45;this.jump(.12)}if(Math.random()<.6)this.chirp(0)}
        break;
      case 'joy':this.eyeMode=a.open?'open':'happy';if(a.open)this.thy-=.08;if(a.t>a.dur)this.next();break;
      default:this.next();
    }
    this.anim(dt);
  }
  anim(dt){
    const ty=this.a.type,carry=ty==='carry';
    if(!carry&&ty!=='house'&&ty!=='leave'&&ty!=='box'&&(this.jz>0||this.jv>0)){this.jv-=dt*9;this.jz+=this.jv*dt;if(this.jz<=0){this.jz=0;this.jv=0;this.sq-=.18}}
    this.sqv+=(-this.sq*180-this.sqv*14)*dt;this.sq+=this.sqv*dt;
    let step=0;
    if(carry){this.phase+=dt*28;this.bob=0}
    else if(this.moving){this.phase+=dt*(this.run?21:14);const s=Math.abs(Math.sin(this.phase));this.bob=s*(this.run?.2:.12);step=-Math.pow(1-s,4)*.08}
    else this.bob=approach(this.bob,0,10,dt);
    const br=Math.sin(T*(this.asleep?1.7:3)+this.seed)*(this.asleep?.03:.012);
    this.sy=1+this.sq+br+step;this.sx=1-this.sq*.7-br*.5-step*.6;
    this.ds=approach(this.ds,this.dsT!=null?this.dsT:this.home!=null?.82*house.sc:1,6,dt);
    this.fs=approach(this.fs,this.face,6,dt);
    const hk=this.snap?40:16;this.hx=approach(this.hx,this.thx,hk,dt);this.hy=approach(this.hy,this.thy,hk,dt);
    this.lean=approach(this.lean,this.tlean+(this.moving&&!carry?this.fs*.07*(this.run?1.6:1):0),this.snap?24:10,dt);
    this.crouch=approach(this.crouch,this.tcrouch,4,dt);
    if(this.moving&&!carry)this.tiltTo=approach(this.tiltTo,0,3,dt);
    this.tilt=approach(this.tilt,this.tiltTo,this.snap?20:7,dt);
    this.flap-=dt;this.wing=this.flap>0?.45+.45*Math.sin(T*(carry?48:42)+this.seed):approach(this.wing,0,10,dt);
    this.happy=approach(this.happy,this.eyeMode==='happy'?1:0,3,dt);
    this.beak=approach(this.beak,0,9,dt);
    const drowsy=this.eyeMode==='drowsy';
    if(this.eyeMode==='open'||drowsy){this.blink-=dt;if(this.blink<0){this.blinkP=0;this.blink=Math.random()<.2?.28:rnd(1.6,5.5)}}
    if(this.blinkP>=0){this.blinkP+=dt/.16;if(this.blinkP>1)this.blinkP=-1}
    this.eye=(drowsy?.42:1)*(this.blinkP>=0?1-Math.sin(this.blinkP*Math.PI):1);
  }
}
const free=c=>c.home!=null||c.a.type==='carry'||c.a.type==='box';
const settled=c=>c.asleep||((c.a.type==='nap'||c.a.type==='night')&&c.a.st>=1)||c.a.type==='pet'||c.a.type==='eat'&&c.a.st||c.a.type==='drink'&&c.a.st;
function separate(){
  for(let i=0;i<chicks.length;i++)for(let j=i+1;j<chicks.length;j++){
    const A=chicks[i],B=chicks[j];if(free(A)||free(B))continue;const sa=settled(A),sb=settled(B);if(sa&&sb)continue;
    const dx=B.x-A.x,dy=(B.y-A.y)*1.6,d=Math.hypot(dx,dy)||.01,m=R*1.35*(A.size+B.size)/2;
    if(d<m){const p=m-d,ux=dx/d,uy=dy/d/1.6,wa=sa?0:sb?1:.5,wb=1-wa;A.x-=ux*p*wa*.35;A.y-=uy*p*wa*.35;B.x+=ux*p*wb*.35;B.y+=uy*p*wb*.35}
  }
  for(const c of chicks){
    if(free(c)||c.a.type==='leave')continue;
    for(const o of[feeder,waterer]){const dx=c.x-o.x,dy=(c.y-o.y)*1.7,d=Math.hypot(dx,dy)||.01,m=R*1.25;if(d<m){c.x+=dx/d*(m-d);c.y+=dy/d*(m-d)/1.7}}
    if(padMode){const dx=(c.x-tbox.x)/(tbox.w/2+R*.6),dy=(c.y-(tbox.y-tbox.h*.5))/(tbox.h*.5+R*.9),d=Math.hypot(dx,dy);if(d<1){const s2=1/Math.max(d,.01);c.x=tbox.x+dx*s2*(tbox.w/2+R*.6);c.y=tbox.y-tbox.h*.5+dy*s2*(tbox.h*.5+R*.9)}}
    {const dx=(c.x-house.x)/(R*3),dy=(c.y-(house.y-R*.5))/(R*1.05),d=Math.hypot(dx,dy);if(d<1){const s=1/Math.max(d,.01);c.x=house.x+dx*s*R*3;c.y=house.y-R*.5+dy*s*R*1.05}}
    c.x=clamp(c.x,F.l+R,F.r-R);c.y=clamp(c.y,F.t+R*.4,F.b);
  }
}
/* 가까운 모이부터, 다른 병아리가 먹으러 간 자리는 피해서 나눠 먹기 */
function nearestGrain(c){let b=null,bd=1e9;const tg=chicks.filter(o=>o!==c&&o.a.type==='food'&&o.a.g&&!o.a.g.e).map(o=>o.a.g);for(const g of grains){if(g.e)continue;if(chicks.some(o=>o!==c&&o.asleep&&o.home==null&&Math.hypot(o.x-g.x,o.y-g.y)<R*1.1))continue;let d=Math.hypot(g.x-c.x,g.y-c.y);for(const t of tg)if(Math.hypot(t.x-g.x,t.y-g.y)<R*1.3)d+=R*2.2;if(d<bd){bd=d;b=g}}return b}
function addLove(c){c.love++;if(c.d&&c.d.id){c.d.love=c.love;save();hook('love')}else try{loveSave[c.name]=c.love;localStorage.setItem(LS,JSON.stringify(loveSave))}catch(e){}
  const y=c.y-c.k*(2.7+c.jz);fx.push({k:'heart',x:c.x+rnd(-.3,.3)*c.k,y,vx:rnd(-8,8),vy:-45,life:1.1,max:1.1,s:rnd(.75,1)});
  fx.push({k:'plus',x:c.x+c.k*.75,y:y+c.k*.2,vx:0,vy:-30,life:1,max:1});renderLove(c);
  /* 친밀도 10·30·50에 처음 닿으면 한 번씩 보너스(수동일 때만) */
  if(!play&&c.d&&c.d.id&&typeof restKind==='function'&&!restKind(Date.now()))for(const [m,v] of CFG.loveBonus)if(c.love>=m&&(c.d.lm||0)<m){c.d.lm=m;
    setTimeout(()=>{addPt(v,c.x,c.y-c.k*(4.2+c.jz));fx.push({k:'pt',t:`친밀도 ${m}!`,x:c.x,y:c.y-c.k*(3.6+c.jz),vx:0,vy:-22,life:2,max:2});c.jump(.35);c.flap=.6;c.chirp(1);toast(`${c.name}${jo(c.name)} 친밀도 ${m}이 됐어요! 보너스 +${v}P`);save()},350);break}}

/* =========================================================
   4. 육추장: 배경, 집, 물통, 모이통, 조명
   ========================================================= */
function layout(){
  const oF=F;W=innerWidth;H=innerHeight;DPR=Math.min(2,devicePixelRatio||1);
  cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);
  const bw=Math.min(W*.96,H*1.7),top=Math.max(8,H*.03);
  box={l:(W-bw)/2,r:(W+bw)/2,t:top,sw:Math.max(10,bw*.03)};
  F={l:box.l+box.sw,r:box.r-box.sw,t:top+Math.max(play?96:132,H*(play?.21:.24)),b:H-108};
  R=clamp(Math.min(bw*.058,H*.05),23,42);
  const fw=F.r-F.l;
  warm={x:(F.l+F.r)/2+fw*.1,y:F.t+(F.b-F.t)*.5};
  lamp={x:warm.x,y:F.t-R*.3};
  feeder={x:F.l+fw*.4,y:F.t+R*1.3};waterer={x:F.r-fw*.15,y:F.t+R*1.2};
  house={x:F.l+Math.max(fw*.17,R*3.1),y:F.t+(F.b-F.t)*.62,floors:house?house.floors:2,slots:house?house.slots:Array(6).fill(null),straw:[],sc:1};fitHouse();
  {const r=seeded(5);for(let i=0;i<46;i++)house.straw.push({x:(r()*2-1)*1.9,y:-.1-r()*.38,a:r()*3.1,l:.2+r()*.35,c:['#f3d68e','#d9ae5c','#e8c473','#c99445'][r()*4|0]})}
  buildBg();buildOv();
  glowD=mkGlow('255,200,120');glowN=mkGlow('255,96,60');
  toySpr=fluff(.42,.42,{base:'#ff9fb0',light:'#ffdce2',shade:'#e0607a',fluff:'#ffc4cf',line:'#c85a70'},77,R*DPR,{dens:1.3,len:.7});
  for(const c of chicks){
    if(oF&&c.home==null){c.x=F.l+(c.x-oF.l)/(oF.r-oF.l)*fw;c.y=F.t+(c.y-oF.t)/(oF.b-oF.t)*(F.b-F.t)}
    buildSprites(c);if(oF&&!settled(c)&&c.home==null&&c.a.type!=='carry')c.next();
  }
  grains=[];boxLayout();
}
function mkGlow(rgb){const c=mk(256,256),g=c.g,gr=g.createRadialGradient(128,128,0,128,128,128);
  gr.addColorStop(0,`rgba(${rgb},1)`);gr.addColorStop(.45,`rgba(${rgb},.45)`);gr.addColorStop(1,`rgba(${rgb},0)`);g.fillStyle=gr;g.fillRect(0,0,256,256);return c}
const inPad=(x,y)=>pad&&x>pad.x&&x<pad.x+pad.w&&y>pad.y&&y<pad.y+pad.h;
function buildBg(){
  bg=mk(W,H,DPR);const g=bg.g,r=seeded(3),fw=F.r-F.l,fh=H-F.t,wt=box.t,wb=F.t;
  let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#8a5f43');gr.addColorStop(1,'#5a3c2c');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.save();g.shadowColor='rgba(30,12,4,.5)';g.shadowBlur=30;g.fillStyle='#d9ad7c';rr(g,box.l,wt,box.r-box.l,H-wt+40,R*.5);g.fill();g.restore();
  gr=g.createLinearGradient(0,wt,0,wb);gr.addColorStop(0,'#fbe9cc');gr.addColorStop(1,'#efd2a6');g.fillStyle=gr;g.fillRect(box.l,wt,box.r-box.l,wb-wt);
  const pw0=R*2.2;for(let x=box.l+pw0;x<box.r;x+=pw0){g.fillStyle='rgba(176,122,72,.22)';g.fillRect(x,wt,1.5,wb-wt);g.fillStyle='rgba(255,250,235,.4)';g.fillRect(x+1.5,wt,1,wb-wt)}
  g.strokeStyle='rgba(176,122,72,.1)';g.lineWidth=1;
  for(let i=0;i<(box.r-box.l)/6;i++){const x=box.l+r()*(box.r-box.l),y=wt+r()*(wb-wt),l=20+r()*60;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+(r()-.5)*3,y+l*.3,x+(r()-.5)*3,y+l*.6,x+(r()-.5)*2,y+l);g.stroke()}
  gr=g.createLinearGradient(0,wb-R*.55,0,wb);gr.addColorStop(0,'#d7a16b');gr.addColorStop(1,'#b8804c');g.fillStyle=gr;g.fillRect(box.l,wb-R*.5,box.r-box.l,R*.5);
  g.fillStyle='rgba(255,240,215,.6)';g.fillRect(box.l,wb-R*.5,box.r-box.l,1.5);
  const wr=Math.min((wb-wt)*.3,R*1.7),wx=F.l+fw*.18,wy=wt+(wb-wt)*.45;
  g.fillStyle='#c48a55';g.beginPath();g.arc(wx,wy,wr+R*.22,0,TAU);g.fill();
  g.save();g.beginPath();g.arc(wx,wy,wr,0,TAU);g.clip();
  gr=g.createLinearGradient(0,wy-wr,0,wy+wr);gr.addColorStop(0,'#bfe3f2');gr.addColorStop(1,'#f7ead0');g.fillStyle=gr;g.fillRect(wx-wr,wy-wr,wr*2,wr*2);
  g.fillStyle='#ffe08a';g.beginPath();g.arc(wx+wr*.35,wy-wr*.25,wr*.22,0,TAU);g.fill();
  g.fillStyle='#b9d98f';g.beginPath();g.ellipse(wx-wr*.35,wy+wr*.75,wr*.9,wr*.5,0,0,TAU);g.fill();g.fillStyle='#9fcb7a';g.beginPath();g.ellipse(wx+wr*.55,wy+wr*.85,wr*.8,wr*.45,0,0,TAU);g.fill();
  g.restore();g.strokeStyle='#c48a55';g.lineWidth=R*.12;g.beginPath();g.moveTo(wx-wr,wy);g.lineTo(wx+wr,wy);g.moveTo(wx,wy-wr);g.lineTo(wx,wy+wr);g.stroke();
  g.strokeStyle='rgba(255,240,210,.7)';g.lineWidth=2;g.beginPath();g.arc(wx,wy,wr+R*.12,Math.PI*1.1,Math.PI*1.6);g.stroke();
  gr=g.createLinearGradient(0,wb,0,H);gr.addColorStop(0,'#e4c596');gr.addColorStop(.25,'#f2dcb4');gr.addColorStop(1,'#ecd1a3');g.fillStyle=gr;g.fillRect(F.l,wb,fw,fh);
  for(let y=wb+R*.9,i=0;y<H;y+=R*(1.1+i*.12),i++){g.fillStyle='rgba(176,122,72,.16)';g.fillRect(F.l,y,fw,1.4);
    for(let x=F.l+((i*137)%5)*R*.8;x<F.r;x+=R*(4+(i%3))){g.fillRect(x,y-R*(1.1+(i-1)*.12),1.2,R*(1.1+(i-1)*.12))}}
  const pw=Math.min(fw*.5,R*12),phh=Math.min((F.b-F.t)*.5,R*7.5);pad={x:warm.x-pw/2,y:warm.y-phh/2,w:pw,h:phh};
  const cols=['#f8e7c2','#ead09f','#dcb782','#fdf3de','#d4a76c','#f3dcb0'],n=fw*fh/110;
  const shav=onPad=>{for(let i=0;i<n;i++){const x=F.l+r()*fw,y=wb+r()*fh,ip=inPad(x,y);if(ip!==onPad||(onPad&&r()<.96))continue;
    g.fillStyle=cols[r()*6|0];g.globalAlpha=.5+r()*.45;const s=(.8+r()*2.2)*R/30;
    g.beginPath();g.ellipse(x,y,s*2.2,s*.85,r()*Math.PI,0,TAU);g.fill();
    if(r()<.15){g.strokeStyle='rgba(190,140,80,.45)';g.lineWidth=.9;const a0=r()*6;g.beginPath();g.arc(x,y,s*1.7,a0,a0+2.4);g.stroke()}}g.globalAlpha=1};
  shav(false);
  g.fillStyle='rgba(110,60,20,.14)';rr(g,pad.x+3,pad.y+6,pw,phh,R*.5);g.fill();
  gr=g.createLinearGradient(0,pad.y,0,pad.y+phh);gr.addColorStop(0,'#fff8ea');gr.addColorStop(1,'#f4e4c8');g.fillStyle=gr;rr(g,pad.x,pad.y,pw,phh,R*.5);g.fill();
  g.save();rr(g,pad.x,pad.y,pw,phh,R*.5);g.clip();g.strokeStyle='rgba(236,170,140,.38)';g.setLineDash([5,5]);g.lineWidth=1.3;
  for(let d=-phh;d<pw+phh;d+=R*1.3){g.beginPath();g.moveTo(pad.x+d,pad.y);g.lineTo(pad.x+d-phh,pad.y+phh);g.stroke();g.beginPath();g.moveTo(pad.x+d-phh,pad.y);g.lineTo(pad.x+d,pad.y+phh);g.stroke()}
  g.strokeStyle='rgba(220,150,120,.55)';rr(g,pad.x+6,pad.y+6,pw-12,phh-12,R*.35);g.stroke();g.setLineDash([]);g.restore();
  shav(true);
  gr=g.createLinearGradient(0,wb,0,wb+R*1.6);gr.addColorStop(0,'rgba(120,70,30,.28)');gr.addColorStop(1,'rgba(120,70,30,0)');g.fillStyle=gr;g.fillRect(F.l,wb,fw,R*1.6);
  for(const s of[0,1]){const x=s?F.r:box.l;gr=g.createLinearGradient(x,0,x+box.sw,0);gr.addColorStop(0,s?'#b57a46':'#d39a62');gr.addColorStop(1,s?'#d39a62':'#b57a46');g.fillStyle=gr;g.fillRect(x,wt,box.sw,H-wt);
    const ex=s?F.r:F.l;gr=g.createLinearGradient(ex,0,ex+(s?-R:R),0);gr.addColorStop(0,'rgba(120,70,30,.2)');gr.addColorStop(1,'rgba(120,70,30,0)');g.fillStyle=gr;g.fillRect(s?ex-R:ex,wb,R,fh)}
  gr=g.createLinearGradient(0,H-R*.8,0,H);gr.addColorStop(0,'#c98d55');gr.addColorStop(1,'#93603a');g.fillStyle=gr;g.fillRect(box.l,H-R*.8,box.r-box.l,R*.8);
  const sw2=R*4.3,sh=R*1.25,sx=F.l+fw*.45-sw2/2,sy=wt+(wb-wt)*.42-sh/2;
  g.strokeStyle='#8a5a34';g.lineWidth=1.5;g.beginPath();g.moveTo(sx+sw2*.2,sy);g.lineTo(sx+sw2/2,sy-R*.5);g.lineTo(sx+sw2*.8,sy);g.stroke();
  g.fillStyle='#6b4226';g.beginPath();g.arc(sx+sw2/2,sy-R*.5,2.5,0,TAU);g.fill();
  g.save();g.shadowColor='rgba(80,40,15,.3)';g.shadowBlur=6;g.shadowOffsetY=3;g.fillStyle='#fff5e2';rr(g,sx,sy,sw2,sh,R*.3);g.fill();g.restore();
  g.strokeStyle='#e2b98a';g.lineWidth=2;rr(g,sx+3,sy+3,sw2-6,sh-6,R*.22);g.stroke();
  g.fillStyle='#7a4a2a';g.font=`${R*.55}px Jua,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('경태네 육추장',sx+sw2/2,sy+sh/2+1);
  const dw=R*2.6,dh=R*2,dx=F.r-fw*.18,dy=wt+(wb-wt)*.46;
  g.save();g.translate(dx,dy);g.rotate(.07);g.shadowColor='rgba(80,40,15,.25)';g.shadowBlur=5;g.shadowOffsetY=2;g.fillStyle='#fffefa';g.fillRect(-dw/2,-dh/2,dw,dh);g.shadowColor='transparent';
  g.fillStyle='rgba(240,225,150,.75)';g.fillRect(-dw/2-4,-dh/2-5,R*.8,R*.32);g.fillRect(dw/2-R*.8+4,-dh/2-5,R*.8,R*.32);
  g.lineCap='round';g.strokeStyle='#f2c230';g.lineWidth=2.2;
  for(let i=0;i<26;i++){const a=r()*TAU,rd=R*(.4+r()*.12);g.beginPath();g.arc(-R*.1,R*.15,rd,a,a+1.4);g.stroke()}
  g.fillStyle='#3b2618';g.beginPath();g.arc(-R*.25,R*.05,2,0,TAU);g.arc(R*.05,R*.05,2,0,TAU);g.fill();
  g.fillStyle='#f08a2c';g.beginPath();g.moveTo(-R*.15,R*.18);g.lineTo(-R*.02,R*.18);g.lineTo(-R*.09,R*.3);g.fill();
  g.strokeStyle='#f08a2c';g.lineWidth=1.8;g.beginPath();g.moveTo(-R*.25,R*.58);g.lineTo(-R*.28,R*.78);g.moveTo(0,R*.58);g.lineTo(R*.02,R*.78);g.stroke();
  g.strokeStyle='#ff9a3c';for(let i=0;i<8;i++){const a=i/8*TAU;g.beginPath();g.moveTo(R*.8+Math.cos(a)*R*.2,-R*.52+Math.sin(a)*R*.2);g.lineTo(R*.8+Math.cos(a)*R*.32,-R*.52+Math.sin(a)*R*.32);g.stroke()}
  g.fillStyle='#ffb347';g.beginPath();g.arc(R*.8,-R*.52,R*.14,0,TAU);g.fill();
  g.restore();
}
function buildOv(){
  ov=mk(W,H);const g=ov.g,gr=g.createRadialGradient(W/2,H*.55,Math.min(W,H)*.4,W/2,H*.55,Math.max(W,H)*.85);
  gr.addColorStop(0,'rgba(60,28,8,0)');gr.addColorStop(1,'rgba(60,28,8,.26)');g.fillStyle=gr;g.fillRect(0,0,W,H);
  const r=seeded(9),n=W*H/45;for(let i=0;i<n;i++){g.fillStyle=r()<.5?'rgba(110,65,30,.05)':'rgba(255,248,230,.06)';g.fillRect(r()*W,r()*H,1.2,1.2)}
}
/* 병아리 똥: 갈색 동글 덩이에 하얀 꼭지(귀엽게) */
function poop(x,y,s){ctx.fillStyle='rgba(80,50,20,.18)';ctx.beginPath();ctx.ellipse(x,y+s*.35,s*1.2,s*.35,0,0,TAU);ctx.fill();
  ctx.fillStyle='#9a6a3a';ctx.beginPath();ctx.ellipse(x,y,s*1.1,s*.55,0,0,TAU);ctx.fill();ctx.fillStyle='#a8784a';ctx.beginPath();ctx.ellipse(x-s*.1,y-s*.4,s*.75,s*.42,0,0,TAU);ctx.fill();
  ctx.fillStyle='#fbf6ea';ctx.beginPath();ctx.ellipse(x+s*.05,y-s*.72,s*.38,s*.26,0,0,TAU);ctx.fill();ctx.fillStyle='rgba(255,255,255,.55)';ctx.beginPath();ctx.ellipse(x-s*.45,y-s*.2,s*.18,s*.1,-.5,0,TAU);ctx.fill()}
/* 자동 장비가 설치된 통: 금속·유리 몸통, 눈금 창, 초록 불빛, 졸졸 내려오는 물·모이. 단계가 오를수록 더 멋지게 */
function objName(t,x,y){ctx.font=`${R*.36}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(t).width+R*.4;ctx.fillStyle='rgba(255,250,238,.78)';rr(ctx,x-w/2,y-R*.24,w,R*.48,R*.24);ctx.fill();ctx.fillStyle='rgba(110,66,34,.9)';ctx.fillText(t,x,y+.5)}
function drawAuto(o,water,lv,t){const u=R*.95,x=o.x,y=o.y,gold=t>=3,met=(a,b)=>{const g=ctx.createLinearGradient(x-u,0,x+u,0);g.addColorStop(0,a);g.addColorStop(.35,'#ffffff');g.addColorStop(.6,b);g.addColorStop(1,a);return g};
  const mA=gold?'#b8892e':t>=2?'#7d8f9c':'#8c979e',mB=gold?'#f3d27a':t>=2?'#cfdde6':'#c9d1d6';
  ctx.fillStyle='rgba(60,40,20,.22)';ctx.beginPath();ctx.ellipse(x,y+u*.05,u*1.5,u*.42,0,0,TAU);ctx.fill();
  ctx.fillStyle=met(mA,mB);ctx.beginPath();ctx.ellipse(x,y-u*.18,u*1.3,u*.42,0,0,TAU);ctx.fill();
  ctx.fillStyle=water?(lv>0?'#bfe8f5':'#a9bcc4'):(lv>0?'#efcd6e':'#cba37a');ctx.beginPath();ctx.ellipse(x,y-u*.27,u*1.08,u*.28,0,0,TAU);ctx.fill();
  if(lv>0&&!water)for(let i=0;i<20;i++){const a=i*2.4,d=.55+(i%5)/11;ctx.fillStyle=i%3?'#c99a3a':'#f6dc84';ctx.beginPath();ctx.ellipse(x+Math.cos(a)*u*.95*d,y-u*.27+Math.sin(a)*u*.22*d,2,1.4,a,0,TAU);ctx.fill()}
  if(lv>0&&water){ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1.2;const rp=(T*.8)%1;ctx.beginPath();ctx.ellipse(x,y-u*.27,u*.9*rp,u*.22*rp,0,0,TAU);ctx.stroke()}
  const top=y-u*(2.35+(t-1)*.12),bw=u*1.15,bt=y-u*.55;
  ctx.fillStyle=met(mA,mB);rr(ctx,x-bw*.62,bt-u*.12,bw*1.24,u*.34,u*.12);ctx.fill();
  ctx.fillStyle='rgba(235,248,255,.35)';rr(ctx,x-bw/2,top,bw,bt-top,u*.28);ctx.fill();
  const hh=(bt-top-u*.12)*lv;if(hh>1){const g=ctx.createLinearGradient(x-bw/2,0,x+bw/2,0);if(water){g.addColorStop(0,'rgba(80,170,210,.85)');g.addColorStop(.5,'rgba(140,210,235,.9)');g.addColorStop(1,'rgba(70,150,195,.85)')}else{g.addColorStop(0,'rgba(220,170,60,.92)');g.addColorStop(.5,'rgba(250,215,110,.95)');g.addColorStop(1,'rgba(205,150,45,.92)')}
    ctx.fillStyle=g;rr(ctx,x-bw/2+3,bt-hh-2,bw-6,hh,Math.min(u*.22,hh/2));ctx.fill();if(water){ctx.fillStyle='rgba(255,255,255,.5)';for(let i=0;i<3;i++){const by=bt-((T*.35+i*.33)%1)*hh;ctx.beginPath();ctx.arc(x-bw*.15+i*bw*.15,by,1.8,0,TAU);ctx.fill()}}
    else{ctx.fillStyle='rgba(160,110,30,.6)';for(let i=0;i<12;i++)ctx.fillRect(x-bw*.35+(i*37%9)/9*bw*.7,bt-hh+(i*53%7)/7*Math.max(2,hh-4),2,2)}}
  ctx.strokeStyle='rgba(120,150,170,.55)';ctx.lineWidth=1.5;rr(ctx,x-bw/2,top,bw,bt-top,u*.28);ctx.stroke();
  ctx.strokeStyle='rgba(90,110,125,.6)';ctx.lineWidth=1;for(let i=1;i<5;i++){const gy=bt-(bt-top-u*.12)*i/5;ctx.beginPath();ctx.moveTo(x+bw/2-2,gy);ctx.lineTo(x+bw/2-(i%2?6:10),gy);ctx.stroke()}
  ctx.fillStyle='rgba(255,255,255,.65)';ctx.fillRect(x-bw*.34,top+u*.2,u*.1,bt-top-u*.45);
  ctx.fillStyle=met(mA,mB);ctx.beginPath();ctx.ellipse(x,top+u*.04,bw*.58,u*.17,0,0,TAU);ctx.fill();rr(ctx,x-bw*.58,top-u*.18,bw*1.16,u*.24,u*.1);ctx.fill();
  ctx.fillStyle=gold?'#e8b13a':'#6f7d86';ctx.beginPath();ctx.arc(x,top-u*.24,u*.12,0,TAU);ctx.fill();
  const on=lv>.02,bl=.55+.45*Math.sin(T*3);ctx.save();ctx.shadowColor=on?'#4be06a':'#e05a3a';ctx.shadowBlur=on?8*bl:6;ctx.fillStyle=on?`rgba(80,225,110,${.6+.4*bl})`:'#e05a3a';ctx.beginPath();ctx.arc(x+bw*.42,bt+u*.05,u*.08,0,TAU);ctx.fill();ctx.restore();
  for(let i=0;i<t;i++){ctx.fillStyle=gold?'#fff1b8':'#f6c84a';ctx.beginPath();ctx.arc(x-bw*.38+i*u*.2,bt+u*.05,u*.055,0,TAU);ctx.fill()}
  if(on){const ph=(T*1.6)%1,dy=bt+u*.2+ph*u*.12;ctx.globalAlpha=1-ph;ctx.fillStyle=water?'#7cc8e4':'#e7bd55';ctx.beginPath();if(water){ctx.moveTo(x,dy-3);ctx.quadraticCurveTo(x+2.6,dy+1,x,dy+3);ctx.quadraticCurveTo(x-2.6,dy+1,x,dy-3)}else ctx.ellipse(x,dy,2,1.5,ph*3,0,TAU);ctx.fill();ctx.globalAlpha=1}
  if(!(lv<.25||hoverObj===(water?'water':'feed')||objK===(water?'water':'feed'))){objName(water?'자동급수기':'자동모이주기',x,y+u*.28+R*.31);return}const tx=`자동 ${t}단계 · ${water?'물':'모이'} ${Math.round(lv*100)}%`;ctx.font=`${R*.42}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(tx).width+R*.5;
  ctx.fillStyle=gold?'rgba(255,243,205,.95)':'rgba(232,246,236,.95)';rr(ctx,x-w/2,y+u*.28,w,R*.6,R*.3);ctx.fill();ctx.fillStyle=gold?'#8a5a10':'#2f6a3d';ctx.fillText(tx,x,y+u*.28+R*.31)}
function drawJar(o,water){
  const lv=water?brW():brF(),full=lv>0;
  if(!play&&S&&S.fac&&(water?S.fac.autoW:S.fac.autoF)){drawAuto(o,water,lv,tierOf(water?'autoW':'autoF'));return}
  const u=R*.95,x=o.x,y=o.y;
  ctx.fillStyle='rgba(95,52,22,.2)';ctx.beginPath();ctx.ellipse(x,y,u*1.35,u*.38,0,0,TAU);ctx.fill();
  let gr=ctx.createLinearGradient(0,y-u*.5,0,y);gr.addColorStop(0,water?'#8ccde0':'#e07a58');gr.addColorStop(1,water?'#5a9fb8':'#b04d34');
  ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(x,y-u*.2,u*1.22,u*.4,0,0,TAU);ctx.fill();
  ctx.fillStyle=water?(full?'#c6ebf4':'#9fb8c0'):(full?'#ecc867':'#c99a6a');ctx.beginPath();ctx.ellipse(x,y-u*.3,u*1.02,u*.27,0,0,TAU);ctx.fill();
  if(full&&!water){for(let i=0;i<22;i++){const a=i*2.4,d=.55+(i%5)/11;ctx.fillStyle=i%3?'#c99a3a':'#f6dc84';ctx.beginPath();ctx.ellipse(x+Math.cos(a)*u*.95*d,y-u*.3+Math.sin(a)*u*.24*d,2.1,1.5,a,0,TAU);ctx.fill()}}
  else if(full){ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.ellipse(x-u*.55,y-u*.36,u*.22,u*.045,0,0,TAU);ctx.ellipse(x+u*.65,y-u*.22,u*.15,u*.035,0,0,TAU);ctx.fill()}
  gr=ctx.createLinearGradient(x-u*.6,0,x+u*.6,0);gr.addColorStop(0,'rgba(255,255,255,.35)');gr.addColorStop(.3,'rgba(255,255,255,.65)');gr.addColorStop(1,'rgba(255,255,255,.25)');
  ctx.fillStyle=gr;rr(ctx,x-u*.56,y-u*1.75,u*1.12,u*1.45,u*.3);ctx.fill();
  ctx.fillStyle=water?'rgba(130,200,225,.75)':'rgba(238,200,90,.9)';if(lv>.02){const hh=u*.8*lv;rr(ctx,x-u*.48,y-u*.35-hh,u*.96,hh,Math.min(u*.2,hh/2));ctx.fill()}
  if(!water&&full){ctx.fillStyle='rgba(190,140,50,.7)';for(let i=0;i<10;i++)ctx.fillRect(x-u*.4+(i*37%9)/9*u*.8,y-u*1.05+(i*53%7)/7*u*.6,2,2)}
  ctx.fillStyle='rgba(255,255,255,.8)';ctx.fillRect(x-u*.38,y-u*1.6,u*.11,u*1.1);
  ctx.fillStyle=water?'#5aa7c2':'#c65b3e';ctx.beginPath();ctx.ellipse(x,y-u*1.76,u*.48,u*.15,0,0,TAU);ctx.fill();
  if(!play&&(lv<.25||hoverObj===(water?'water':'feed')||objK===(water?'water':'feed'))){const t=lv<=0?(water?'물이 없어요!':'모이가 없어요!'):(water?'물 ':'모이 ')+Math.round(lv*100)+'%',low=lv<.25;if(lv<=0)ctx.globalAlpha=.6+.4*Math.sin(T*6);ctx.font=`${R*.42}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(t).width+R*.5;
    ctx.fillStyle=low?'rgba(255,214,200,.95)':'rgba(255,250,238,.9)';rr(ctx,x-w/2,y+u*.28,w,R*.6,R*.3);ctx.fill();ctx.fillStyle=low?'#b0401a':'#7a4a2a';ctx.fillText(t,x,y+u*.28+R*.31);ctx.globalAlpha=1}
  else if(!play)objName(water?'급수기':'모이통',x,y+u*.28+R*.31);
}
function fitHouse(){const need=(.25+(house.floors-1)*3+2.95+2.1)*R;house.sc=Math.min(1,(house.y-box.t-6)/need)}
const hu=()=>R*house.sc;
function slotPos(j){const u=hu(),k=j/3|0,yb=house.y-.25*u-k*3*u;return{x:house.x+HS[j%3]*u,y:yb-.1*u+(j%3===1?.08*u:0)}}
function houseTop(){const u=hu();return house.y-.25*u-(house.floors-1)*3*u-2.95*u}
function overHouse(c){const u=hu(),bx=c.x,by=c.y-c.k*(c.jz+1.2);return Math.abs(bx-house.x)<u*3&&by>houseTop()-u&&by<house.y+R*.6}
function drawHouse(){
  const x=house.x,y=house.y,u=hu(),f=house.floors,w=5.4*u,dw=3.9*u,FH=3*u,top=houseTop(),prem=f>=3;
  const ybk=k=>y-.25*u-k*FH;
  ctx.fillStyle='rgba(95,52,22,.22)';ctx.beginPath();ctx.ellipse(x,y+.05*u,w*.6,u*.5,0,0,TAU);ctx.fill();
  const door=k=>{const yb=ybk(k);ctx.moveTo(x-dw/2,yb);ctx.lineTo(x-dw/2,yb-1.3*u);ctx.ellipse(x,yb-1.3*u,dw/2,.95*u,0,Math.PI,TAU);ctx.lineTo(x+dw/2,yb);ctx.closePath()};
  for(let k=0;k<f;k++){const yb=ybk(k),g=ctx.createRadialGradient(x,yb-.5*u,u*.3,x,yb-1.2*u,dw*.8);g.addColorStop(0,mixC('#a06a40','#7a3a2a',nt));g.addColorStop(1,'#432a18');
    ctx.fillStyle=g;ctx.beginPath();door(k);ctx.fill();
    ctx.fillStyle='#e6c27a';ctx.beginPath();ctx.ellipse(x,yb-.12*u,dw*.5,.38*u,0,0,TAU);ctx.fill();
    ctx.lineCap='round';ctx.lineWidth=1.3;for(const s of house.straw){ctx.strokeStyle=s.c;ctx.beginPath();ctx.moveTo(x+s.x*u,yb+s.y*u);ctx.lineTo(x+s.x*u+Math.cos(s.a)*s.l*u,yb+s.y*u+Math.sin(s.a)*s.l*u*.35);ctx.stroke()}}
  for(const c of chicks.filter(c=>c.home!=null).sort((a,b)=>a.y-b.y))drawChick(c);
  const fac=()=>{ctx.beginPath();ctx.rect(x-w/2,top,w,y-top);for(let k=0;k<f;k++)door(k)};
  let g=ctx.createLinearGradient(0,top,0,y);g.addColorStop(0,'#f6d2a2');g.addColorStop(1,'#d9a26a');ctx.fillStyle=g;fac();ctx.fill('evenodd');
  ctx.save();fac();ctx.clip('evenodd');
  ctx.strokeStyle='rgba(160,100,55,.28)';ctx.lineWidth=1.5;for(let i=1;i<6;i++){const xx=x-w/2+w*i/6;ctx.beginPath();ctx.moveTo(xx,top);ctx.lineTo(xx,y);ctx.stroke()}
  g=ctx.createLinearGradient(0,top,0,top+u*.6);g.addColorStop(0,'rgba(120,60,25,.35)');g.addColorStop(1,'rgba(120,60,25,0)');ctx.fillStyle=g;ctx.fillRect(x-w/2,top,w,u*.6);
  ctx.restore();
  const hi=ptr.carry&&ptr.pet&&overHouse(ptr.pet);
  for(let k=0;k<f;k++){ctx.strokeStyle='#b0733f';ctx.lineWidth=.15*u;ctx.beginPath();door(k);ctx.stroke();
    if(hi){ctx.strokeStyle=`rgba(255,226,120,${.6+.3*Math.sin(T*8)})`;ctx.lineWidth=.1*u;ctx.stroke()}}
  for(let k=1;k<f;k++){const yb=ybk(k);ctx.fillStyle='#c48548';ctx.fillRect(x-w/2-.15*u,yb-.04*u,w+.3*u,.2*u);
    if(prem){ctx.fillStyle='#f2c14e';ctx.fillRect(x-w/2-.15*u,yb-.04*u,w+.3*u,.05*u)}
    ctx.fillStyle='#d79a5c';for(const sx of[-1,1])for(let i=0;i<3;i++){const px=x+sx*(dw/2+.25*u+i*.28*u);ctx.fillRect(px-.04*u,yb-.42*u,.08*u,.4*u)}
    ctx.fillRect(x-w/2-.1*u,yb-.45*u,(w-dw)/2-.05*u,.07*u);ctx.fillRect(x+dw/2+.15*u,yb-.45*u,(w-dw)/2-.05*u,.07*u)}
  ctx.fillStyle='#c48548';ctx.fillRect(x-w/2-.08*u,y-.3*u,w+.16*u,.3*u);
  const hy=top+.36*u;ctx.fillStyle='#6b3d1f';heart(x,hy+.1*u,.3*u);ctx.fillStyle=mixC('#ffd88a','#ff9a6a',nt);heart(x,hy+.08*u,.21*u);
  const rl=x-w/2-.55*u,rr2=x+w/2+.55*u,rb=top+.25*u,rt=top-1.85*u;
  const roof=()=>{ctx.beginPath();ctx.moveTo(rl,rb);ctx.quadraticCurveTo(x-w*.22,rt+.35*u,x,rt);ctx.quadraticCurveTo(x+w*.22,rt+.35*u,rr2,rb);ctx.quadraticCurveTo(x,rb-.3*u,rl,rb);ctx.closePath()};
  g=ctx.createLinearGradient(0,rt,0,rb);g.addColorStop(0,prem?'#6fbcb0':'#ea7a5c');g.addColorStop(1,prem?'#3f8f86':'#c4523a');ctx.fillStyle=g;roof();ctx.fill();
  ctx.save();roof();ctx.clip();ctx.strokeStyle=prem?'rgba(30,80,75,.35)':'rgba(140,45,30,.35)';ctx.lineWidth=1.4;
  for(let j=0;j<4;j++){const yy=rt+.55*u+j*.42*u;for(let xx=rl;xx<rr2;xx+=.55*u){ctx.beginPath();ctx.arc(xx+(j%2)*.27*u,yy,.28*u,0,Math.PI);ctx.stroke()}}
  ctx.restore();
  ctx.strokeStyle='rgba(255,230,210,.6)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(rl+.3*u,rb-.15*u);ctx.quadraticCurveTo(x-w*.22,rt+.45*u,x-.15*u,rt+.12*u);ctx.stroke();
  if(prem){ctx.strokeStyle='#7a4a2a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,rt);ctx.lineTo(x,rt-1.1*u);ctx.stroke();
    ctx.fillStyle='#ffcf4a';ctx.beginPath();ctx.moveTo(x,rt-1.1*u);ctx.quadraticCurveTo(x+.5*u,rt-.95*u+Math.sin(T*4)*.06*u,x+.9*u,rt-.9*u);ctx.quadraticCurveTo(x+.5*u,rt-.7*u,x,rt-.65*u);ctx.fill()}
  ctx.fillStyle=prem?'#2f6f68':'#a8402c';ctx.beginPath();ctx.arc(x,rt,.17*u,0,TAU);ctx.fill();
}
function drawLamp(){
  const x=lamp.x,y=lamp.y+Math.sin(T*.7)*1.2,u=R*1.15;
  ctx.strokeStyle='#6b4a36';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,y-u*1.1);ctx.stroke();
  let gr=ctx.createLinearGradient(x-u,0,x+u,0);gr.addColorStop(0,'#8d9295');gr.addColorStop(.35,'#f2f4f4');gr.addColorStop(1,'#71777a');
  ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(x-u*.22,y-u*1.15);ctx.lineTo(x+u*.22,y-u*1.15);ctx.quadraticCurveTo(x+u*.35,y-u*.5,x+u*1.05,y);ctx.lineTo(x-u*1.05,y);ctx.quadraticCurveTo(x-u*.35,y-u*.5,x-u*.22,y-u*1.15);ctx.fill();
  gr=ctx.createRadialGradient(x,y,0,x,y,u*1.05);gr.addColorStop(0,mixC('#fff6cf','#ffc09a',nt));gr.addColorStop(1,mixC('#ffb347','#d9462f',nt));
  ctx.fillStyle=gr;ctx.beginPath();ctx.ellipse(x,y,u*1.05,u*.27,0,0,TAU);ctx.fill();
  ctx.fillStyle='#5b5f62';rr(ctx,x-u*.18,y-u*1.3,u*.36,u*.2,3);ctx.fill();
}
function heart(x,y,s){ctx.beginPath();ctx.moveTo(x,y+s*.35);ctx.bezierCurveTo(x-s*1.1,y-s*.35,x-s*.45,y-s*1.05,x,y-s*.45);ctx.bezierCurveTo(x+s*.45,y-s*1.05,x+s*1.1,y-s*.35,x,y+s*.35);ctx.fill()}
function drawToy(){
  ctx.lineCap='round';ctx.strokeStyle='#8b5a2b';ctx.lineWidth=R*.16;ctx.beginPath();ctx.moveTo(toy.hx,toy.hy);ctx.lineTo(toy.hx+R*.9,toy.hy-R*2.3);ctx.stroke();
  ctx.strokeStyle='rgba(120,70,60,.8)';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(toy.hx,toy.hy);ctx.lineTo(toy.bx,toy.by-R*.35);ctx.stroke();
  const ang=Math.atan2(toy.bx-toy.hx,toy.by-toy.hy);
  ctx.save();ctx.translate(toy.bx,toy.by);ctx.rotate(-ang);
  for(const [c,a] of[['#73c2bd',-.5],['#f6b04a',.45]]){ctx.save();ctx.rotate(a);ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(0,-R*.75,R*.18,R*.5,0,0,TAU);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(0,-R*.3);ctx.lineTo(0,-R*1.2);ctx.stroke();ctx.restore()}
  ctx.scale(R,R);blit(toySpr,0,0);ctx.restore();
}

/* =========================================================
   5. 소리: 직접 합성한 삐약 소리
   ========================================================= */
let AC=null,master=null,muted=false;
function unlockAudio(){if(AC){if(AC.state==='suspended')AC.resume();return}
  try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=.5;master.connect(AC.destination)}catch(e){AC=null}}
function peep(p,kind){if(!AC||muted)return;const t0=AC.currentTime+.01,n=kind===1?2:1;
  for(let i=0;i<n;i++){const t=t0+i*.15,o=AC.createOscillator(),g=AC.createGain(),f=(kind===2?2600:3700)*p*rnd(.95,1.06);
    o.type='sine';o.frequency.setValueAtTime(f*(kind===1?.92:1),t);o.frequency.linearRampToValueAtTime(f*(kind===1?1.12:1.05),t+.03);o.frequency.exponentialRampToValueAtTime(f*.7,t+.13);
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(kind===2?.1:.28,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.15);
    o.connect(g);g.connect(master);o.start(t);o.stop(t+.17)}}

/* =========================================================
   6. 조작: 마우스와 터치
   ========================================================= */
function inChick(c,x,y,grow=1){const k=c.k*c.ds,dx=(x-c.x)/(k*1.25*grow),dy=(y-(c.y-k*(c.jz+1.4-c.crouch*.35)))/(k*1.55*grow);return dx*dx+dy*dy<1}
function hitChick(x,y){let b=null;for(const c of chicks){if(inChick(c,x,y)&&(!b||c.y>b.y))b=c}return b}
/* 화면 속 물건 찾기(눌러서 돌보기) */
function objAt(x,y){if(play||!S||!S.chicks||!S.chicks.length||padMode)return null;
  if(Math.hypot(x-lamp.x,(y-(lamp.y+R*.35))*1.3)<R*1.7)return'lamp';
  for(const [o,k] of[[feeder,'feed'],[waterer,'water']]){const tall=(k==='water'?S.fac.autoW:S.fac.autoF)?2.6:1.9;if(Math.abs(x-o.x)<R*1.5&&y<o.y+R*.9&&y>o.y-R*tall)return k}
  if(pad&&x>pad.x&&x<pad.x+pad.w&&y>pad.y&&y<pad.y+R*1.7)return'pad';return null}
let hoverObj=null;
function callChicks(x,y){
  x=clamp(x,F.l+R,F.r-R);y=clamp(y,F.t+R*.6,F.b);ripples.push({x,y,t:0});
  if(night)return;
  chicks.forEach((c,i)=>{if(c.asleep||c.home!=null||settled(c)||c.a.type==='carry')return;const an=i*2.1+rnd(.4);
    c.setAct({type:'goto',gx:x+Math.cos(an)*R*1.4,gy:y+Math.sin(an)*R*.8,px:x,delay:(1-c.curious)*.5+rnd(.15)})});
}
function throwFood(x,y){
  if(!useFeed(CFG.feedThrow)){feedEmpty();return}
  x=clamp(x,F.l+R*.6,F.r-R*.6);y=clamp(y,F.t+R*.8,F.b);
  for(let i=0;i<16;i++)grains.push({x,y,z:R*2.2,vx:rnd(-1,1)*R*2.2,vy:rnd(-1,1)*R*1.2,vz:rnd(60,260),e:0});
  if(grains.length>70)grains.splice(0,grains.length-70);hook('bfeed');
  if(night)return;
  for(const c of chicks){if(c.home!=null||['pet','food','carry','snack'].includes(c.a.type))continue;if(c.asleep&&Math.random()<.2)continue;c.setAct({type:'food',delay:rnd(.1,.3)+(1-c.hunger)*.55+(1-c.curious)*.2})}
}
function startCarry(c){ptr.carry=true;if(c.home!=null){house.slots[c.home]=null;c.home=null}unboxChick(c);
  c.asleep=false;c.crouch=Math.min(c.crouch,.3);c.setAct({type:'carry'});c.chirp(1);if(!tipped.carry){tipped.carry=1;tip(TIPS.carry)}}
function penZones(){if(play||!S||!S.pens||S.pens.length<2)return[];const o=S.pens.map((p,j)=>j).filter(j=>j!==S.pen),w=Math.min(R*7,(F.r-F.l-R)/o.length-R*.5),h=R*1.9;
  return o.map((j,k)=>({j,x:F.l+R*.5+k*(w+R*.5),y:F.t+R*.3,w,h}))}
function dropChick(c){
  {const z=penZones().find(z=>ptr.x>=z.x&&ptr.x<=z.x+z.w&&ptr.y>=z.y-R&&ptr.y<=z.y+z.h+R*.6);if(z&&c.d){movePen(c.d,z.j);return}}
  if(overBox(c)&&boxChick(c)){c.chirp(1);afterDrop();return}
  if(overHouse(c)&&house.slots.some(s=>!s)){let best=-1,bd=1e9;const bx=c.x,by=c.y-c.k*(c.jz+1.2);
    house.slots.forEach((s,j)=>{if(!s){const q=slotPos(j),d=Math.hypot(q.x-bx,q.y-hu()-by);if(d<bd){bd=d;best=j}}});c.enterHouse(best,true)}
  else{const near=o=>Math.hypot(c.x-o.x,(c.y-o.y)*1.6)<R*3.4;c.setAct({type:'drop',then:near(waterer)?'drink':near(feeder)?'eat':null})}
  afterDrop()}
function initToy(){toy.hx=warm.x;toy.hy=warm.y-R*3.2;toy.bx=toy.px=warm.x;toy.by=toy.py=toy.hy+R*2.2;toy.mv=T}
function moveToy(x,y){if(Math.hypot(x-toy.hx,y-toy.hy)>1.5)toy.mv=T;toy.hx=x;toy.hy=Math.min(y,F.b-R*2)}
cv.addEventListener('pointerdown',e=>{if(scene!=='brooder')return;unlockAudio();try{cv.setPointerCapture(e.pointerId)}catch(_){}
  ptr.down=true;ptr.x=ptr.lx=ptr.sx=e.clientX;ptr.y=ptr.ly=ptr.sy=e.clientY;ptr.moved=0;ptr.t0=T;ptr.carry=false;
  ptr.snack=false;if((tool==='hand'||tool==='treat')&&pickSnack(ptr.x,ptr.y)){ptr.snack=true;return}
  if(tool==='hand'){const c=hitChick(ptr.x,ptr.y);if(c){ptr.pet=c;c.startPet()}else{const o=objAt(ptr.x,ptr.y);if(o){ptr.down=false;openObj(o,ptr.x,ptr.y);return}callChicks(ptr.x,ptr.y)}}
  else if(tool==='feed')throwFood(ptr.x,ptr.y);
  else if(tool==='toy')moveToy(ptr.x,ptr.y);
  else if(tool==='treat'){const c=hitChick(ptr.x,ptr.y);if(c&&padMode&&boxed(c)){ptr.pet=c;c.startPet()}else grabSnack(ptr.x,ptr.y)}
});
cv.addEventListener('pointermove',e=>{if(scene!=='brooder')return;
  ptr.x=e.clientX;ptr.y=e.clientY;const d=Math.hypot(ptr.x-ptr.lx,ptr.y-ptr.ly);ptr.lx=ptr.x;ptr.ly=ptr.y;
  if(e.pointerType==='mouse'&&!ptr.down){hoverObj=tool==='hand'&&!hitChick(ptr.x,ptr.y)?objAt(ptr.x,ptr.y):null;cv.style.cursor=hoverObj?'pointer':''}
  if(tool==='toy'&&(ptr.down||e.pointerType==='mouse'))moveToy(ptr.x,ptr.y);
  if((tool==='treat'||ptr.snack)&&ptr.down)moveSnack(ptr.x,ptr.y);
  if(ptr.pet&&ptr.down&&!ptr.carry){ptr.moved+=d;const c=ptr.pet;
    if(!inChick(c,ptr.x,ptr.y,1.5)&&Math.hypot(ptr.x-ptr.sx,ptr.y-ptr.sy)>c.k*.8)startCarry(c);else c.rubbed(d)}
});
const up=()=>{if(tool==='treat'||ptr.snack)dropSnack();ptr.snack=false;if(ptr.pet){const c=ptr.pet;ptr.pet=null;if(ptr.carry)dropChick(c);else c.endPet(ptr.moved<10)}ptr.carry=false;ptr.down=false};
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);

/* ========== 화면 위 버튼과 친밀도 ========== */
const tipEl=document.getElementById('tip'),btns=[...document.querySelectorAll('#bar button')],bs=document.getElementById('bs'),snd=document.getElementById('snd'),loveEl=document.getElementById('love');
let tipTo=0;
function tip(s){tipEl.textContent=s;tipEl.style.opacity=1;clearTimeout(tipTo);tipTo=setTimeout(()=>tipEl.style.opacity=0,3400)}
const HEART='<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2.2 0 3.6 1.3 5.4 3.3 1.8-2 3.2-3.3 5.4-3.3 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z"/></svg>';
let showAll=false;
const fullOf=c=>clamp(1-c.hunger,0,1),fullCol=f=>f<.25?'#e0442a':f<.5?'#f0a040':'#7cc35a';
const fullBar=c=>{if(play)return'';const f=Math.round(fullOf(c)*10)/10;return`<u class="fb" title="배부름 ${Math.round(f*100)}%"><em style="width:${f*100}%;background:${fullCol(f)}"></em></u>`};
function renderLove(pop){const chip=c=>`<button data-i="${chicks.indexOf(c)}" class="${c===pop?'pop':''}"><i style="background:${c.pal.base}"></i>${c.name}${c.d&&(c.d.sick||c.d.weak)?'<b class="sk">+</b>':''} ${HEART}${c.love}${fullBar(c)}</button>`;
  const set=h=>{if(loveEl._h!==h){loveEl._h=h;loveEl.innerHTML=h}};
  if(chicks.length<=3){set(chicks.map(chip).join(''));return}
  const list=showAll?chicks:[...chicks].sort((a,b)=>a.love-b.love||a.i-b.i).slice(0,3);
  set((showAll?'':'<b>보살펴 줄 친구</b>')+list.map(chip).join('')+`<button class="all" data-all="1">${showAll?'접기':'모두 보기'}</button>`)}
loveEl.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;unlockAudio();
  if(b.dataset.all){showAll=!showAll;renderLove();return}
  const c=chicks[+b.dataset.i];if(c){c.glow=2.5;fx.push({k:'name',c,life:2.5,max:2.5});c.chirp(0);if(!play&&c.d&&c.d.id)nameDlg(c.d)}});
function setTool(t){tool=t;if(t!=='treat'){const s=snacks.find(s=>s.held);if(s)s.held=false}setTimeout(()=>renderSnackBar(),0);toy.on=t==='toy';if(toy.on)initToy();for(const b of btns)if(b!==bs)b.classList.toggle('on',b.dataset.t===t);tip(TIPS[t])}
const MOON='<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',SUN='<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>';
function setNight(on){night=on;if(on){setTool('hand');for(const c of chicks)c.toNight()}
  bs.querySelector('svg').innerHTML=on?SUN:MOON;bs.querySelector('span').textContent=on?'깨우기':'재우기';
  for(const b of btns)if(b.dataset.t==='feed'||b.dataset.t==='toy')b.classList.toggle('off',on);tip(on?TIPS.night:TIPS.day)}
for(const b of btns)b.addEventListener('click',()=>{unlockAudio();const t=b.dataset.t;if(!t)return;if(t==='sleep'){setNight(!night);return}if(night)return;setTool(t)});
const CK='gtb-count-v1';
function setCount(n){n=clamp(n|0,1,12);
  while(chicks.length>n){const c=chicks.pop();if(c.home!=null)house.slots[c.home]=null;if(ptr.pet===c){ptr.pet=null;ptr.carry=false}}
  while(chicks.length<n){const c=new Chick(CHICK_DATA[chicks.length],chicks.length);buildSprites(c);chicks.push(c);if(night)c.toNight();fx.push({k:'name',c,life:1.6,max:1.6})}
  document.getElementById('cn').textContent=n+'마리';document.getElementById('cm').disabled=n<=1;document.getElementById('cp').disabled=n>=12;
  try{localStorage.setItem(CK,String(n))}catch(e){}renderLove()}
const FK='gtb-floors-v1',hb=document.getElementById('hb');
function setFloors(n){n=clamp(n|0,1,4);for(const c of chicks)if(c.home!=null&&c.home>=n*3)c.leaveHouse();
  house.floors=n;house.slots=Array.from({length:n*3},(_,j)=>house.slots[j]||null);fitHouse();
  hb.textContent=n>=3?n+'층집 · 고급':n+'층집';hb.classList.toggle('prem',n>=3);if(play)try{localStorage.setItem(FK,String(n))}catch(e){}else if(S){S.floors=n;save()}}
hb.addEventListener('click',()=>{unlockAudio();const n=house.floors%4+1;setFloors(n);tip(n>=3?'고급 사양: '+n+'층집, '+n*3+'마리까지 들어가요':n+'층집, '+n*3+'마리까지 들어가요')});
document.getElementById('cm').addEventListener('click',()=>{unlockAudio();setCount(chicks.length-1)});
document.getElementById('cp').addEventListener('click',()=>{unlockAudio();setCount(chicks.length+1)});
snd.addEventListener('click',()=>{unlockAudio();muted=!muted;snd.textContent=muted?'소리 꺼짐':'소리 켜짐'});

/* =========================================================
   7. 매 프레임 갱신과 그리기
   ========================================================= */
function update(dt){
  T+=dt;nt=approach(nt,night?1:0,1.5,dt);
  if(ptr.pet&&ptr.down&&!ptr.carry&&T-ptr.t0>.42&&ptr.moved<R*.3)startCarry(ptr.pet);
  for(const c of chicks){
    if(c.glow>0)c.glow-=dt;
    if(toy.on&&!night&&T-toy.mv<.5&&!c.asleep&&c.home==null&&!['chase','pet','food','carry','drop'].includes(c.a.type)&&!settled(c)&&Math.random()<dt*(1+2*c.curious))c.setAct({type:'chase'});
    c.update(dt);
  }
  separate();
  for(const c of chicks){const g=c.goT;if(!g)continue;
    if(!c.moving||free(c)||c.a.type==='detour'){g.st=Math.max(0,g.st-dt);continue}
    const d=Math.hypot(c.x-g.x,c.y-g.y);if(d<g.bd-R*.12){g.bd=d;g.st=0}else{g.st+=dt;if(g.st>1.1){g.st=0;g.bd=1e9;c.unstick(g)}}}
  for(const g of grains){if(g.z>0||g.vz>0){g.vz-=1500*dt;g.z+=g.vz*dt;g.x+=g.vx*dt;g.y+=g.vy*dt;
    if(g.z<=0){g.z=0;if(g.vz<-250){g.vz*=-.3;g.vx*=.5;g.vy*=.5}else g.vz=0}}
    g.x=clamp(g.x,F.l+4,F.r-4);g.y=clamp(g.y,F.t+R*.3,F.b+R*.3)}
  grains=grains.filter(g=>!g.e);
  if(toy.on){const nx=toy.bx+(toy.bx-toy.px)*.985,ny=toy.by+(toy.by-toy.py)*.985+1800*dt*dt;toy.px=toy.bx;toy.py=toy.by;toy.bx=nx;toy.by=ny;
    const dx=toy.bx-toy.hx,dy=toy.by-toy.hy,d=Math.hypot(dx,dy)||1,L=R*2.2;if(d>L){toy.bx=toy.hx+dx/d*L;toy.by=toy.hy+dy/d*L}}
  updFx(dt);updSnacks(dt);
  for(const r of ripples)r.t+=dt;ripples=ripples.filter(r=>r.t<.8);
}
function draw(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.globalAlpha=1;
  ctx.drawImage(bg,0,0,W,H);
  {const dd=brDirt();if(dd>3&&pad){const r=seeded(31),n=Math.round(dd/4);for(let i=0;i<n;i++){const x=pad.x+r()*pad.w,y=pad.y+r()*pad.h,s=R*(.25+r()*.45);ctx.fillStyle=`rgba(150,112,60,${.04+dd/100*.12})`;ctx.beginPath();ctx.ellipse(x,y,s*1.3,s*.8,r()*3,0,TAU);ctx.fill()}
    {const r2=seeded(77),m=Math.round(dd/5);for(let i=0;i<m;i++){const x=pad.x+R*.6+r2()*(pad.w-R*1.2),y=pad.y+R*1.3+r2()*(pad.h-R*1.6),g=clamp((dd-i*5)/25,.35,1);poop(x,y,R*.26*g*(.8+r2()*.4))}}
    if(!play){const px=pad.x+pad.w-R*1.1,py=pad.y+R*1.05,lv=dd<25?1:dd<50?2:dd<80?3:4,sz=R*.32;for(let i=0;i<lv;i++){const row=i<2?0:i<3?1:2,col=i<2?i:0;poop(px+(row===0?(col-.5)*sz*1.5:0),py-row*sz*.9,sz*(1.05-row*.15))}}
    ctx.font=`${R*.42}px Jua,sans-serif`;ctx.textAlign='left';ctx.textBaseline='top';ctx.fillStyle=dd>=CFG.br.sickAt?'#b0401a':'rgba(122,74,42,.85)';if(play||dd>=CFG.br.padAt||hoverObj==='pad'||objK==='pad')ctx.fillText(`똥 게이지 ${Math.round(dd)}%`,pad.x+R*.35,pad.y+R*.3);else if(!play){const pn=S&&S.br&&S.br.padT==='padP'?'고급 패드':'패드';ctx.save();objName(pn,pad.x+R*1.3,pad.y+R*.55);ctx.restore()}
    if(!play&&dd>CFG.br.sickAt){const q=clamp((dd-CFG.br.sickAt)/(100-CFG.br.sickAt),0,1),col=mixC('#f5a030','#e02a1a',q),bl=.55+.45*Math.sin(T*(5+q*6)),tw=ctx.measureText(`똥 게이지 ${Math.round(dd)}%`).width,lx=pad.x+R*.35+tw+R*.7,ly=pad.y+R*.52,lr=R*.36;
      ctx.save();ctx.shadowColor=col;ctx.shadowBlur=R*(.6+bl*.9);ctx.globalAlpha=.5+bl*.5;ctx.fillStyle=col;ctx.beginPath();ctx.arc(lx,ly,lr,0,TAU);ctx.fill();ctx.restore();
      ctx.fillStyle='rgba(255,255,255,.7)';ctx.beginPath();ctx.arc(lx-lr*.3,ly-lr*.3,lr*.28,0,TAU);ctx.fill();ctx.strokeStyle='rgba(90,30,10,.5)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(lx,ly,lr,0,TAU);ctx.stroke();
      ctx.fillStyle=col;ctx.fillText(q>=1?'주사가 필요해요':'경고',lx+lr+R*.2,pad.y+R*.3)}}}
  const gx=warm.x,gy=warm.y-(F.b-F.t)*.05,gr=Math.max(F.r-F.l,F.b-F.t)*.6;
  ctx.globalCompositeOperation='lighter';
  ctx.globalAlpha=(.2+.025*Math.sin(T*1.7)+.012*Math.sin(T*6.3))*(1-nt);if(ctx.globalAlpha>.01)ctx.drawImage(glowD,gx-gr,gy-gr*.72,gr*2,gr*1.44);
  ctx.globalAlpha=.22*nt;if(nt>.01)ctx.drawImage(glowN,gx-gr*.7,gy-gr*.5,gr*1.4,gr);
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  for(const r of ripples){ctx.strokeStyle=`rgba(255,250,232,${(1-r.t/.8)*.9})`;ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(r.x,r.y,R*(.3+r.t*1.6),R*(.15+r.t*.8),0,0,TAU);ctx.stroke()}
  for(const g of grains){ctx.fillStyle='rgba(95,52,22,.25)';ctx.beginPath();ctx.ellipse(g.x,g.y+1,R*.08,R*.04,0,0,TAU);ctx.fill();
    ctx.fillStyle='#f1d06c';ctx.beginPath();ctx.ellipse(g.x,g.y-g.z,R*.09,R*.065,(g.x%3),0,TAU);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.6)';ctx.beginPath();ctx.arc(g.x-R*.03,g.y-g.z-R*.02,R*.025,0,TAU);ctx.fill()}
  const carried=chicks.filter(c=>c.a.type==='carry');
  const ents=[...chicks.filter(c=>c.home==null&&c.a.type!=='carry'&&c.a.type!=='box').map(c=>({y:c.y,d:()=>drawChick(c)})),...snacks.filter(s=>!s.held).map(s=>({y:s.y,d:()=>drawSnack(s)})),{y:tbox.y,d:drawBox},{y:feeder.y,d:()=>drawJar(feeder,0)},{y:waterer.y,d:()=>drawJar(waterer,1)},{y:house.y,d:drawHouse}].sort((a,b)=>a.y-b.y);
  for(const e of ents)e.d();
  for(const s of snacks)if(s.held)drawSnack(s);
  if(carried.length)for(const z of penZones()){const on=ptr.x>=z.x&&ptr.x<=z.x+z.w&&ptr.y>=z.y-R&&ptr.y<=z.y+z.h+R*.6;ctx.fillStyle=on?'rgba(255,217,106,.95)':'rgba(255,250,238,.88)';ctx.strokeStyle=on?'#e3a23a':'#d9b88a';ctx.lineWidth=2;ctx.setLineDash([6,4]);rr(ctx,z.x,z.y,z.w,z.h,R*.6);ctx.fill();ctx.stroke();ctx.setLineDash([]);
    ctx.fillStyle='#7a4a2a';ctx.font=`${R*.6}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(`${penName(z.j)}${ro(penName(z.j))}`,z.x+z.w/2,z.y+z.h/2)}
  if(hoverObj&&!play){const a=.35+.2*Math.sin(T*5);ctx.save();ctx.strokeStyle=`rgba(255,210,90,${a+.25})`;ctx.lineWidth=3;ctx.shadowColor='rgba(255,200,80,.8)';ctx.shadowBlur=10;ctx.beginPath();
    if(hoverObj==='lamp')ctx.ellipse(lamp.x,lamp.y+R*.4,R*1.6,R*1.1,0,0,TAU);else if(hoverObj==='pad')rr(ctx,pad.x+4,pad.y+4,pad.w-8,pad.h-8,R*.6);else{const o=hoverObj==='feed'?feeder:waterer,tall=(hoverObj==='water'?S.fac.autoW:S.fac.autoF)?2.6:1.9;rr(ctx,o.x-R*1.45,o.y-R*tall,R*2.9,R*(tall+.9),R*.7)}
    ctx.stroke();ctx.restore()}
  for(const c of carried)drawChick(c);
  if(!play)for(const c of chicks)if(c.d&&!c.d.sick&&!c.d.weak&&c.home==null&&!c.asleep&&c.hunger>.72){const kk=c.k*c.ds,x=c.x+kk*.7,y=c.y-kk*(3+c.jz)+Math.sin(T*3+c.i)*2;ctx.fillStyle='rgba(255,250,238,.95)';ctx.beginPath();ctx.arc(x,y,R*.3,0,TAU);ctx.fill();ctx.strokeStyle='#f0a040';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle='#e0a040';ctx.beginPath();ctx.ellipse(x,y+R*.06,R*.17,R*.08,0,0,TAU);ctx.fill();ctx.fillStyle='#f6d36a';for(let i=-1;i<=1;i++){ctx.beginPath();ctx.arc(x+i*R*.07,y-R*.02,R*.035,0,TAU);ctx.fill()}}
  if(!play)for(const c of chicks)if(c.d&&(c.d.sick||c.d.weak)&&c.home==null){const kk=c.k*c.ds,x=c.x+kk*.7,y=c.y-kk*(3+c.jz)+Math.sin(T*3)*2;ctx.fillStyle='rgba(255,255,255,.95)';ctx.beginPath();ctx.arc(x,y,R*.28,0,TAU);ctx.fill();ctx.strokeStyle='#e8a0a0';ctx.lineWidth=1.5;ctx.stroke();ctx.fillStyle=c.d.sick===2?'#e05a5a':c.d.sick?'#f0a040':'#e0b020';ctx.fillRect(x-R*.06,y-R*.17,R*.12,R*.34);ctx.fillRect(x-R*.17,y-R*.06,R*.34,R*.12)}
  for(const c of chicks)if(c.glow>0){const kk=c.k*c.ds,a=Math.min(1,c.glow)*(.55+.35*Math.sin(T*9));ctx.strokeStyle=`rgba(255,205,80,${a})`;ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(c.x,c.y-kk*(c.jz+1.25),kk*1.55,kk*1.75,0,0,TAU);ctx.stroke();ctx.fillStyle=`rgba(255,235,150,${a*.25})`;ctx.fill()}
  if(toy.on)drawToy();
  if(nt>.01){const g=ctx.createRadialGradient(warm.x,warm.y,R*2,warm.x,warm.y,Math.max(W,H)*.8);
    g.addColorStop(0,`rgba(40,18,30,${.15*nt})`);g.addColorStop(1,`rgba(14,14,40,${.64*nt})`);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
    ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.16*nt;ctx.drawImage(glowN,gx-gr*.55,gy-gr*.42,gr*1.1,gr*.84);ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'}
  drawLamp();
  if(!play&&S&&S.br&&chicks.length&&!(brTh().tOff||brTh().hOff||hoverObj==='lamp'||objK==='lamp'))objName('보온등',lamp.x,lamp.y+R*.75+R*.3);
  if(!play&&S&&S.br&&chicks.length&&(brTh().tOff||brTh().hOff||hoverObj==='lamp'||objK==='lamp')){const th=brTh(),t=`보온등 ${th.t.toFixed(1)}℃`;ctx.font=`${R*.42}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const w=ctx.measureText(t).width+R*.5,y=lamp.y+R*.75;
    ctx.fillStyle=th.tOff?'rgba(255,214,200,.95)':'rgba(255,250,238,.9)';rr(ctx,lamp.x-w/2,y-R*.3,w,R*.6,R*.3);ctx.fill();ctx.fillStyle=th.tOff?'#b0401a':'#7a4a2a';ctx.fillText(t,lamp.x,y)}
  if(!play&&!chicks.length){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${R*.62}px Jua,sans-serif`;ctx.lineWidth=5;ctx.lineJoin='round';
    ctx.strokeStyle='rgba(255,250,238,.95)';ctx.fillStyle='#7a4a2a';for(const [t,dy] of[['아직 병아리가 없어요',-R*.5],['부화기에서 알을 돌봐 주세요',R*.4]]){ctx.strokeText(t,warm.x,warm.y+dy);ctx.fillText(t,warm.x,warm.y+dy)}}
  drawFx();
  ctx.drawImage(ov,0,0,W,H);
}
function updFx(dt){for(const p of fx){p.life-=dt;if(p.vx!==undefined){p.x+=p.vx*dt;p.y+=p.vy*dt}}fx=fx.filter(p=>p.life>0)}
function drawFx(){
  ctx.textAlign='center';ctx.textBaseline='middle';
  for(const p of fx){ctx.globalAlpha=Math.min(1,p.life/p.max*1.8);
    if(p.k==='heart'){const s=R*.26*p.s,x=p.x+Math.sin(p.life*6)*3;ctx.fillStyle='#ff7d95';heart(x,p.y,s);ctx.fillStyle='rgba(255,255,255,.75)';ctx.beginPath();ctx.arc(x-s*.4,p.y-s*.45,s*.16,0,TAU);ctx.fill()}
    else if(p.k==='plus'){ctx.font=`${R*.48}px Jua,sans-serif`;ctx.lineWidth=3.5;ctx.lineJoin='round';ctx.strokeStyle='rgba(255,250,240,.95)';ctx.strokeText('+1',p.x,p.y);ctx.fillStyle='#e8557a';ctx.fillText('+1',p.x,p.y)}
    else if(p.k==='txt'){ctx.font=`700 ${R*.6}px Gaegu,Jua,sans-serif`;ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle='rgba(255,250,235,.95)';ctx.strokeText(p.t,p.x,p.y);ctx.fillStyle='#8a5530';ctx.fillText(p.t,p.x,p.y)}
    else if(p.k==='z'){ctx.font=`${R*.5*p.s}px Jua,sans-serif`;ctx.lineWidth=3;ctx.strokeStyle='rgba(60,40,70,.5)';ctx.strokeText('z',p.x,p.y);ctx.fillStyle='#fff6e0';ctx.fillText('z',p.x,p.y)}
    else if(p.k==='ring'){const q=1-p.life/p.max;ctx.strokeStyle=`rgba(255,255,255,${.9*(1-q)})`;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(p.x,p.y,R*(.1+q*.35),R*(.03+q*.1),0,0,TAU);ctx.stroke()}
    else if(p.k==='pt'){ctx.font=`${R*.5}px Jua,sans-serif`;ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle='rgba(255,250,238,.95)';ctx.strokeText(p.t,p.x,p.y);ctx.fillStyle='#d98a12';ctx.fillText(p.t,p.x,p.y)}
    else if(p.k==='crumb'){ctx.fillStyle='#e7c45e';ctx.beginPath();ctx.arc(p.x,p.y,R*.04,0,TAU);ctx.fill()}
    else if(p.k==='name'){const c=p.c;if(!chicks.includes(c)&&!incChicks.includes(c))continue;const kk=c.k*c.ds,x=c.x,y=c.y-kk*(3.2+c.jz);ctx.font=`${R*.55}px Jua,sans-serif`;
      const nm=c.d&&c.d.born!=null&&S?c.name+' · '+ageOf(c.d)+'일째':c.name,n=String(c.love),w1=ctx.measureText(nm).width,w2=ctx.measureText(n).width,hs=R*.2,w=w1+w2+hs*2+R*1.05,h=R*.88,x0=x-w/2;
      ctx.fillStyle='rgba(255,250,238,.97)';rr(ctx,x0,y-h/2,w,h,h/2);ctx.fill();ctx.beginPath();ctx.moveTo(x-5,y+h/2-1);ctx.lineTo(x+5,y+h/2-1);ctx.lineTo(x,y+h/2+6);ctx.fill();
      ctx.textAlign='left';ctx.fillStyle='#7a4a2a';ctx.fillText(nm,x0+R*.35,y+1);
      const hx=x0+R*.35+w1+R*.2+hs;ctx.fillStyle='#ff7d95';heart(hx,y+hs*.25,hs*1.6);ctx.fillStyle='#e8557a';ctx.fillText(n,hx+hs+R*.08,y+1);ctx.textAlign='center'}}
  ctx.globalAlpha=1;
}
