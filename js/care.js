'use strict';
/* =========================================================
   7-2. 육추장 손돌봄: 패드 갈 때 임시 상자, 손으로 주는 간식
   ========================================================= */
/* 간식: 이름, 한 묶음 값, 묶음 개수, 친밀도, 포만감 */
const SNACKS={mealworm:{n:'밀웜',price:30,qty:10,love:2,full:.25},cater:{n:'애벌레',price:40,qty:10,love:2,full:.35},
  worm:{n:'지렁이',price:45,qty:10,love:3,full:.45},leaf:{n:'배춧잎',price:15,qty:10,love:1,full:.12}};
let padMode=0,snacks=[],snackSel=null;const tbox={x:0,y:0,w:0,h:0,slots:Array(12).fill(null)};
function boxLayout(){tbox.w=R*6.6;tbox.h=R*1.5;tbox.x=F.r-tbox.w/2-R*.4;tbox.y=F.b+R*.15}
function boxSlot(i){const c=i%4,r=i/4|0;return{x:tbox.x-tbox.w/2+tbox.w*(c+.5)/4+(r%2)*R*.25,y:tbox.y-tbox.h+R*(.25+r*.3)}}
const boxed=c=>c.a&&c.a.type==='box';
function overBox(c){const fy=c.y-c.k*(c.jz||0);return padMode&&Math.abs(c.x-tbox.x)<tbox.w/2+R*.6&&fy>tbox.y-tbox.h-R*2.2&&fy<tbox.y+R}
function boxChick(c){if(c.home!=null){house.slots[c.home]=null;c.home=null}const i=tbox.slots.findIndex(s=>!s);if(i<0)return false;
  tbox.slots[i]=c;c.asleep=false;c.setAct({type:'box',i,fx:c.x,fy:c.y});c.dsT=.74;return true}
function unboxChick(c){if(boxed(c))tbox.slots[c.a.i]=null;c.dsT=null}
function drawBox(){if(!padMode)return;const x=tbox.x,by=tbox.y,w=tbox.w,h=tbox.h,rim=R*.55;
  ctx.fillStyle='rgba(95,52,22,.25)';ctx.beginPath();ctx.ellipse(x,by,w*.58,R*.35,0,0,TAU);ctx.fill();
  ctx.fillStyle='#b98a55';ctx.beginPath();ctx.moveTo(x-w/2,by-h);ctx.lineTo(x-w/2+R*.4,by-h-rim);ctx.lineTo(x+w/2-R*.4,by-h-rim);ctx.lineTo(x+w/2,by-h);ctx.closePath();ctx.fill();
  ctx.fillStyle='#7a5530';ctx.beginPath();ctx.moveTo(x-w/2+R*.2,by-h);ctx.lineTo(x-w/2+R*.5,by-h-rim*.75);ctx.lineTo(x+w/2-R*.5,by-h-rim*.75);ctx.lineTo(x+w/2-R*.2,by-h);ctx.closePath();ctx.fill();
  for(const c of tbox.slots.filter(Boolean).sort((a,b)=>a.y-b.y))drawChick(c);
  ctx.fillStyle='#d9a96c';for(const s of[-1,1]){ctx.beginPath();ctx.moveTo(x+s*w/2,by-h);ctx.lineTo(x+s*(w/2+R*.9),by-h-R*.5);ctx.lineTo(x+s*(w/2+R*.55),by-h+R*.25);ctx.lineTo(x+s*w/2,by-h+R*.2);ctx.closePath();ctx.fill()}
  let g=ctx.createLinearGradient(0,by-h,0,by);g.addColorStop(0,'#e3b47a');g.addColorStop(1,'#c99559');ctx.fillStyle=g;rr(ctx,x-w/2,by-h,w,h,R*.12);ctx.fill();
  ctx.fillStyle='rgba(255,240,200,.55)';ctx.fillRect(x-R*.35,by-h,R*.7,h);ctx.strokeStyle='rgba(120,80,40,.35)';ctx.lineWidth=1.5;rr(ctx,x-w/2,by-h,w,h,R*.12);ctx.stroke();
  ctx.fillStyle='#7a4a2a';ctx.font=`${R*.42}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('임시 상자',x-w*.28,by-h*.45);
  const hi=ptr.carry&&ptr.pet&&overBox(ptr.pet);if(hi){ctx.strokeStyle=`rgba(255,226,120,${.6+.3*Math.sin(T*8)})`;ctx.lineWidth=4;rr(ctx,x-w/2-4,by-h-rim-4,w+8,h+rim+8,R*.3);ctx.stroke()}}
function startPad(){if(!S||!S.chicks.length)return;brSync();if(S.br.dirt<CFG.br.padAt){toast(`아직 깨끗해요. 똥 게이지 ${CFG.br.padAt}%부터 갈 수 있어요`);return}if((S.inv.pad|0)+(S.inv.padP|0)<=0){toast('패드가 없어요. 상점에서 사 주세요');return}
  closePanels();go('brooder');if(night)setNight(false);setTool('hand');padMode=1;boxLayout();renderPadBar();tip('병아리들을 임시 상자로 옮겨 주세요')}
function padAll(){if(padMode===1){for(const c of chicks)if(!boxed(c)){if(ptr.pet===c){ptr.pet=null;ptr.carry=false}boxChick(c)}peep(1.1,1)}
  else if(padMode===2){for(const c of chicks)if(boxed(c))popOut(c);endPad()}renderPadBar()}
function popOut(c){unboxChick(c);c.x=clamp(tbox.x-rnd(1.5,6)*R,F.l+R,F.r-R);c.y=clamp(tbox.y-rnd(1,3.5)*R,F.t+R,F.b);c.jz=1;c.jv=2.5;c.setAct({type:'drop'})}
function padChange(){if(chicks.some(c=>!boxed(c))){tip('아직 육추장에 병아리가 남아 있어요');return}doPadChange();padMode=2;
  for(let i=0;i<14;i++)fx.push({k:'ring',x:pad.x+Math.random()*pad.w,y:pad.y+Math.random()*pad.h,life:.9,max:.9});renderPadBar();tip('새 패드 완성! 이제 병아리들을 다시 넣어 주세요')}
function endPad(){padMode=0;renderPadBar()}
function padCancel(){for(const c of chicks)if(boxed(c))popOut(c);endPad()}
function renderPadBar(){const el=$('padBar');document.body.classList.toggle('padmode',!!padMode);if(!padMode){el.hidden=true;return}
  const n=chicks.filter(boxed).length,all=n===chicks.length;
  el.innerHTML=padMode===1?`<span>상자 안 ${n}/${chicks.length}</span><button data-pm="all">모두 옮기기</button><button class="${all?'pri':'dim'}" data-pm="change">패드 갈기</button><button data-pm="cancel">그만</button>`
    :`<span>상자 안 ${n}마리</span><button class="pri" data-pm="all">모두 넣기</button>`;el.hidden=false}
document.getElementById('padBar').addEventListener('click',e=>{const b=e.target.closest('[data-pm]');if(!b)return;unlockAudio();({all:padAll,change:padChange,cancel:padCancel})[b.dataset.pm]()});
function afterDrop(){if(!padMode)return;if(padMode===2&&!chicks.some(boxed))endPad();else renderPadBar()}

/* ---------- 간식: 하나씩 집어서 주기 ---------- */
function renderSnackBar(){const el=$('snackBar');if(tool!=='treat'||play||!S||scene!=='brooder'){el.hidden=true;return}
  const own=Object.keys(SNACKS).filter(k=>(S.inv['sn_'+k]|0)>0);if(!own.includes(snackSel))snackSel=own[0]||null;
  el.innerHTML=own.length?own.map(k=>`<button data-sn="${k}" class="${k===snackSel?'on':''}"><svg viewBox="-12 -12 24 24">${snackSvg(k)}</svg>${SNACKS[k].n} ${S.inv['sn_'+k]}</button>`).join(''):'<span>간식이 없어요. 상점에서 사 주세요</span><button data-a="shop">상점</button>';el.hidden=false}
document.getElementById('snackBar').addEventListener('click',e=>{const b=e.target.closest('[data-sn]');if(!b)return;snackSel=b.dataset.sn;renderSnackBar()});
function snackSvg(k){return k==='leaf'?'<path d="M-8 6C-8-4 0-9 8-8 8 2 2 8-8 6z" fill="#8fd17a" stroke="#4f9a40"/><path d="M-6 4L5-5" stroke="#4f9a40"/>'
  :k==='worm'?'<path d="M-9 3q3-6 6 0t6 0 6-2" fill="none" stroke="#f2a0a8" stroke-width="4" stroke-linecap="round"/><circle cx="8" cy="0" r="1" fill="#5a2a2a"/>'
  :k==='cater'?'<circle cx="-6" cy="2" r="3.2" fill="#9bd36a"/><circle cx="-1" cy="1" r="3.4" fill="#a8dc78"/><circle cx="4.5" cy="0" r="3.8" fill="#b4e486"/><circle cx="5.5" cy="-1" r=".9" fill="#2a3a1a"/>'
  :'<path d="M-8 3q4-5 8-2t8-2" fill="none" stroke="#e8b85a" stroke-width="3.6" stroke-linecap="round"/><circle cx="7" cy="-1.5" r=".8" fill="#5a3a1a"/>'}
function grabSnack(x,y){if(!S||play)return;if(!snackSel||(S.inv['sn_'+snackSel]|0)<=0){toast('간식이 없어요. 상점에서 사 주세요');renderSnackBar();return}
  S.inv['sn_'+snackSel]--;save();renderSnackBar();const s={k:snackSel,x,y:clamp(y+R*1.6,F.t+R,F.b),hx:x,hy:y,z:0,held:true,e:0,wig:0};snacks.push(s);
  chicks.filter(c=>!c.asleep&&c.home==null&&!boxed(c)&&!['carry','pet'].includes(c.a.type)).sort((a,b)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(b.x-x,b.y-y)).slice(0,2)
    .forEach((c,i)=>c.setAct({type:'snack',s,delay:i*.12+rnd(.05,.2)}))}
/* 바닥에 떨어진 간식을 손으로 다시 집기: 병아리들이 쳐다보며 따라와요 */
function pickSnack(x,y){if(!S||play)return false;let b=null,bd=R*1.2;for(const sn of snacks)if(!sn.held&&!sn.e){const d=Math.hypot(sn.x-x,sn.y-sn.z-y);if(d<bd){bd=d;b=sn}}if(!b)return false;
  b.held=true;b.hx=x;b.hy=Math.min(y,F.b-R);b.z=0;b.vz=0;b.wig=1;click(1.4);
  chicks.filter(c=>!c.asleep&&c.home==null&&!boxed(c)&&!['carry','pet'].includes(c.a.type)&&!(c.a.type==='snack'&&c.a.s!==b)).sort((a,c)=>Math.hypot(a.x-x,a.y-y)-Math.hypot(c.x-x,c.y-y)).slice(0,2)
    .forEach((c,i)=>c.setAct({type:'snack',s:b,delay:i*.1+rnd(.05,.15)}));return true}
function moveSnack(x,y){const s=snacks.find(s=>s.held);if(!s)return;s.hx=x;s.hy=Math.min(y,F.b-R);s.x=clamp(x,F.l+R*.6,F.r-R*.6);s.y=clamp(s.hy+R*1.6,F.t+R*.6,F.b)}
function dropSnack(){const s=snacks.find(s=>s.held);if(!s)return;s.held=false;s.z=Math.max(0,s.y-s.hy);s.vz=0}
function updSnacks(dt){for(const s of snacks){if(!s.held&&s.z>0){s.vz-=1500*dt;s.z=Math.max(0,s.z+s.vz*dt)}s.wig=Math.max(0,s.wig-dt*2)}snacks=snacks.filter(s=>!s.e)}
function drawSnack(s){const x=s.held?s.hx:s.x,y=s.held?s.hy:s.y-s.z,sc=R/14;
  if(!s.held||true){ctx.fillStyle='rgba(95,52,22,.2)';ctx.beginPath();ctx.ellipse(s.x,s.y+1,R*.35,R*.12,0,0,TAU);ctx.fill()}
  ctx.save();ctx.translate(x,y+Math.sin(T*9+x)*(s.held?2:1));ctx.rotate(Math.sin(T*6+x)*(.15+s.wig*.3));ctx.scale(sc,sc);
  ctx.lineCap='round';
  if(s.k==='leaf'){ctx.fillStyle='#8fd17a';ctx.strokeStyle='#4f9a40';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-8,6);ctx.bezierCurveTo(-8,-4,0,-9,8,-8);ctx.bezierCurveTo(8,2,2,8,-8,6);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-6,4);ctx.lineTo(5,-5);ctx.stroke()}
  else if(s.k==='cater'){for(const [cx,r,c] of[[-6,3.2,'#9bd36a'],[-1,3.4,'#a8dc78'],[4.5,3.8,'#b4e486']]){ctx.fillStyle=c;ctx.beginPath();ctx.arc(cx,Math.sin(T*8+cx)*.8,r,0,TAU);ctx.fill()}
    ctx.fillStyle='#2a3a1a';ctx.beginPath();ctx.arc(5.8,-1,.9,0,TAU);ctx.fill();ctx.strokeStyle='#6a9a40';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(5,-3.5);ctx.lineTo(6.5,-6);ctx.moveTo(7,-3);ctx.lineTo(9,-5);ctx.stroke()}
  else{const pink=s.k==='worm';ctx.strokeStyle=pink?'#f2a0a8':'#e8b85a';ctx.lineWidth=pink?4:3.6;ctx.beginPath();for(let i=0;i<=12;i++){const u=-9+i*1.5,v=Math.sin(i*.9+T*8)*2;i?ctx.lineTo(u,v):ctx.moveTo(u,v)}ctx.stroke();
    ctx.strokeStyle=pink?'rgba(255,230,235,.6)':'rgba(255,240,200,.6)';ctx.lineWidth=1;ctx.stroke();ctx.fillStyle='#5a3a2a';ctx.beginPath();ctx.arc(9,Math.sin(12*.9+T*8)*2-.6,.8,0,TAU);ctx.fill()}
  ctx.restore();
  if(s.held){ctx.strokeStyle='rgba(120,80,50,.5)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y-R*.45,R*.25,Math.PI*.2,Math.PI*.8,true);ctx.stroke()}}
function snackEaten(c,s){const d=SNACKS[s.k];c.hunger=Math.max(0,c.hunger-d.full);for(let i=0;i<d.love;i++)setTimeout(()=>addLove(c),i*220);
  c.setAct({type:'joy',dur:1.3});c.jump(.35);c.flap=.6;c.chirp(1);for(const o of chicks)if(o!==c&&o.a.type==='snack'&&o.a.s===s)o.setAct({type:'look',dur:rnd(.6,1.2)})}
