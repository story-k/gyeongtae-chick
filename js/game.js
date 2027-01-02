'use strict';
/* =========================================================
   8. 게임: 상태, 저장, 시간 흐름, 오늘 할 일
   ========================================================= */
const SK='gtb-game-v1',RK='gtb-records-v1';
const MODES={
  mission:{n:'미션형',d:'오늘 할 일을 마치면 다음 날로 넘어가요',ms:0},
  d3:{n:'3일형',d:'현실 3일 동안 부화 21일이 흘러요',ms:3*864e5/21},
  d7:{n:'7일형',d:'현실 7일 동안 부화 21일이 흘러요',ms:7*864e5/21},
  d21:{n:'21일형',d:'현실과 똑같은 속도로 하루가 흘러요',ms:864e5}};
/* 오늘 할 일: [이름, 횟수, 하러 가는 곳] */
const MIS={set:['부화기에 알 넣기',1,'inc'],shop:['상점에서 종란 사기',1,'shop'],check:['온도·습도 확인하기',1,'th'],adj:['온도·습도 바로잡기',1,'th'],cand:['검란하기',1,'cand'],diary:['부화 일지 쓰기',1,'diary'],bfeed:['모이 일정량 주기',3,'care','br'],bpad:['패드 확인하기',1,'care','br'],bwater:['물통 확인하기',1,'care','br'],btemp:['육추장 온도·습도 확인하기',1,'care','br']};
const misPlace=k=>MIS[k][3]||'inc',curPlace=()=>scene==='brooder'?'br':['inc','candle','fix'].includes(scene)?'inc':null;
const DIARY_DAYS=[1,7,14,20]; // 첫날, 7일째, 14일째, 부화 하루 전 (선택)
let S=null,scene='start',play=true,incChicks=[];
const $=id=>document.getElementById(id);
const fmt=n=>Math.round(n).toLocaleString('ko-KR');
const jo=w=>{const c=w.charCodeAt(w.length-1)-44032;return c>=0&&c<11172&&c%28?'이':'가'};
const lastJ=w=>{w=String(w).replace(/\s*\([^)]*\)\s*$/,'');const ch=w[w.length-1];if(/[0-9]/.test(ch))return[1,8,0,1,0,0,1,8,8,0][+ch];const c=ch.charCodeAt(0)-44032;return c>=0&&c<11172?c%28:0};
const ro=w=>{const j=lastJ(w);return j===0||j===8?'로':'으로'},eul=w=>lastJ(w)?'을':'를';
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
function save(){if(!S)return;try{localStorage.setItem(SK,JSON.stringify(S))}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SK)||'null');return s&&s.v===1?s:null}catch(e){return null}}
function newState(mode){const now=Date.now();return{v:1,mode,created:now,last:now,day:0,pt:CFG.startPt,xp:0,inv:{...CFG.startInv},fac:{...CFG.startFac},
  br:{w:100,f:100,dirt:0,t:0},inc:null,ev:null,evLast:now,chicks:[],luck:0,mis:null,unl:['tojong'],stat:{set:0,fert:0,hatched:0,cand:0,candOk:0},floors:2,nid:1}}
const gDay=()=>Math.floor(S.day)+1;
const eggDay=()=>S.inc?S.day-S.inc.start:0;
const incDayN=()=>Math.min(CFG.hatchDay,Math.floor(eggDay())+1);
const ageOf=d=>Math.floor(S.day-d.born)+1;
const lv=()=>1+Math.floor(S.xp/CFG.lvXp);
/* 포인트: 받을 때 작게 +P가 떠오름 */
function addPt(n,x,y){if(!S||play||!n)return;S.pt+=n;renderHud();fx.push({k:'pt',t:`+${n}P`,x:x??W/2,y:y??Math.min(H*.42,250),vx:0,vy:-28,life:1.4,max:1.4});
  const el=$('ptT');el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump')}
/* 모이 보유량: 쓰면 줄고, 떨어지면 상점에서 사요 */
/* 사료 종류: 보통 모이·영양 사료·프리미엄 사료. 고른 사료가 있으면 그걸 먼저 써요 */
const fk=()=>{if(!S)return'feed';const k=S.feedKind;return k&&k!=='feed'&&(S.inv[k]||0)>0?k:'feed'};
const feedBoost=()=>{const k=fk();return k==='feed'?{full:1,rec:1,earn:1}:CFG.feeds[k]};
const hasFeed=()=>play||!S||(S.inv[fk()]||0)>0;
function useFeed(n){if(play||!S)return true;const k=fk(),f=S.inv[k]||0;if(f<=0)return false;const was=f;S.inv[k]=Math.max(0,f-n);if(k!=='feed'&&S.inv[k]<=0){S.feedKind='feed';toast(`${CFG.feeds[k].n}가 다 떨어져서 보통 모이로 바꿔요`)}
  if(k==='feed'&&was>CFG.feedLow&&S.inv.feed<=CFG.feedLow)toast(S.inv.feed?`모이가 ${Math.floor(S.inv.feed)}만큼 남았어요. 상점에서 사 두세요`:'모이가 다 떨어졌어요');save();renderHud();return true}
function feedEmpty(){toast('모이가 떨어졌어요. 상점에서 모이를 사 주세요');click(.5)}
function earn(v,c){if(restKind(Date.now()))return;S.fAcc=(S.fAcc||0)+v;const n=Math.floor(S.fAcc+1e-9);if(n>0){S.fAcc-=n;addPt(n,c.x+c.k*.8,c.y-c.k*2.6)}}
function feedReward(c,hungry){if(play||!S)return;const d=Math.floor(S.day);if(!S.feed||S.feed.d!==d)S.feed={d,n:0};
  const fb=feedBoost();let v=CFG.pt.grain*fb.earn;if(hungry&&S.feed.n<CFG.pt.feedCap){S.feed.n++;v+=CFG.pt.feed}earn(v,c);recover(c,CFG.br.recGrain*fb.rec);if(fk()==='feedP'&&c.d)c.d.pf=(c.d.pf||0)+1}
function jarReward(c){if(!play&&S){const fb=feedBoost();earn(CFG.pt.jar*fb.earn,c);recover(c,CFG.br.recJar*fb.rec);if(fk()==='feedP'&&c.d)c.d.pf=(c.d.pf||0)+1}}
function newAt(L){const out=[];for(const [id,n,,,,l] of BREED_LIST)if(l===L)out.push(n+' 종란');for(const [k,d] of Object.entries(DEV))if(d.lv===L)out.push(d.n);for(const f of Object.values(CFG.feeds))if(f.lv===L)out.push(f.n);if(CFG.padsP.lv===L)out.push('고급 패드');if(CFG.kit.lv===L)out.push('구급상자');for(const [,n,l] of CFG.soon)if(l===L)out.push(n+'(곧 열려요)');return out}
function addXp(n){const l=lv();S.xp+=n;if(lv()>l){const items=[];for(let L=l+1;L<=lv();L++)items.push(...newAt(L));if(items.length){S.newShop=1;setTimeout(()=>toast(`레벨 ${lv()}! 새 물건이 열렸어요: ${items.slice(0,4).join(', ')}`),300)}else toast(`레벨 ${lv()}이 되었어요!`);renderDot()}renderHud()}
function renderDot(){const b=$('shopB');if(b)b.classList.toggle('dot',!!(S&&S.newShop))}
function toast(t){tip(t)}

/* ---------- 실시간 모드 시간표: 잠자는 시간·학교·학원·외출엔 '기본 유지 모드'(모두 멈춤) ---------- */
const sch=()=>S.sch||(S.sch=JSON.parse(JSON.stringify(CFG.sch)));
const inH=(h,[a,b])=>a<b?h>=a&&h<b:h>=a||h<b;
function restKind(t){if(!S||!MODES[S.mode].ms)return null;const c=sch(),d=new Date(t),h=d.getHours()+d.getMinutes()/60,wk=d.getDay()>0&&d.getDay()<6;
  let k=null;if(inH(h,c.sleep))k='sleep';else if(wk&&c.school&&inH(h,c.school))k='school';else if(wk&&c.aca&&inH(h,c.aca))k='aca';
  if(k&&S.manU&&t<S.manU)k=null;if(!k&&S.autoOn)k='auto';return k}
const REST_N={sleep:'잠자는 시간',school:'학교 시간',aca:'학원 시간',auto:'자동'};
function activeFrac(a,b){if(b<=a)return 1;const st=Math.max(6e4,(b-a)/600);let n=0,on=0;for(let t=a+st/2;t<b;t+=st){n++;if(!restKind(t))on++}return n?on/n:1}
function schText(){const c=sch(),f=([a,b])=>`${a}시~${b}시`;return`잠: ${f(c.sleep)} · 학교(평일): ${c.school?f(c.school):'없음'} · 학원(평일): ${c.aca?f(c.aca):'없음'}`}
function openSch(){closePanels();const c=sch(),hs=(id,v)=>`<select id="${id}">${Array.from({length:24},(_,h)=>`<option value="${h}"${h===v?' selected':''}>${h}시</option>`).join('')}</select>`,
  row=(n,k,v,opt)=>`<div class="schR"><b>${n}</b>${opt?`<label><input type="checkbox" id="${k}On"${v?' checked':''}> 있어요</label>`:''}${hs(k+'A',(v||[16,18])[0])}~${hs(k+'B',(v||[16,18])[1])}</div>`;
  dlg(`<b>내 시간표</b><br><small>이 시간엔 병아리들이 알아서 놀고 쉬어요. 모이·물·패드·온도가 그대로 유지되고, 감점이나 아픔도 없어요.</small>${row('잠자는 시간','sl',c.sleep)}${row('학교 (평일)','sc',c.school,1)}${row('학원 (평일)','ac',c.aca,1)}`,
    [['닫기'],['저장하기',()=>{const g=k=>[+$(k+'A').value,+$(k+'B').value],ok=a=>a[0]!==a[1];const sl=g('sl');if(ok(sl))c.sleep=sl;c.school=$('scOn').checked&&ok(g('sc'))?g('sc'):null;c.aca=$('acOn').checked&&ok(g('ac'))?g('ac'):null;save();toast('시간표를 저장했어요');renderRest(true)}]])}
/* 자동 / 수동 스위치: 자동=유지 모드(안 아프고 안 줄지만 포인트·좋은 기록은 없음), 수동=직접 돌보기 */
function toggleAuto(){if(!MODES[S.mode].ms)return;tick();const r=restKind(Date.now());
  if(r&&r!=='auto'){let t=Date.now();while(restKind(t)===r&&t<Date.now()+864e5)t+=3e5;S.manU=t;S.autoOn=false;toast(`${REST_N[r]}이지만 수동으로 돌볼게요`)}
  else if(S.autoOn){S.autoOn=false;toast('수동 모드예요. 직접 돌보면 포인트와 좋은 기록을 얻어요')}
  else{S.autoOn=true;S.manU=0;toast('자동 모드예요. 병아리들이 그대로 잘 지내요 (포인트·좋은 기록은 없어요)')}save();renderRest(true)}
let restWas=undefined;
function renderRest(force){const rt=!!MODES[S.mode].ms;document.body.classList.toggle('rt',rt);const r=restKind(Date.now());const ab=$('amB');if(ab){ab.hidden=!rt;ab.className=r?'auto':'man';ab.innerHTML=r?`<i></i>자동${r!=='auto'?` · ${REST_N[r]}`:''}`:'<i></i>수동'}
  const st=$('schB');if(st)st.textContent='내 시간표: '+schText();
  if(r!==restWas||force){if(restWas!==undefined&&!r&&restWas)toast(restWas==='sleep'?'잘 잤어요! 병아리들도 일어났어요. 이제 수동으로 돌봐요':restWas==='auto'?'수동 모드예요':'다녀왔어요? 병아리들이 기다렸어요. 이제 수동으로 돌봐요');if(!r)S.manU=S.manU&&Date.now()<S.manU?S.manU:0;
    if(scene==='brooder'||scene==='start'){if(r==='sleep'&&!night)setNight(true);else if(!r&&restWas==='sleep'&&night)setNight(false)}restWas=r}
}
function tick(){
  if(!S||play)return;const now=Date.now(),m=MODES[S.mode];if(m.ms&&restKind(now)==='auto')S.autoDay=Math.floor(S.day);
  const gap=now-S.last,mul=m.ms?activeFrac(S.last,now)*(gap>12e4?CFG.br.away:1):1;if(m.ms)S.day+=Math.max(0,gap)/m.ms;S.last=now;
  if(S.chicks.length)brSync(mul);if(S.pens)for(let i=0;i<S.pens.length;i++)if(i!==S.pen&&S.pens[i].chicks.length)withPen(i,()=>brSync(mul));
  if(!S.mis||S.mis.day!==Math.floor(S.day))newMissions();
  if(S.inc&&!S.ev&&m.ms&&!restKind(now)&&eggDay()+1<CFG.hatchDay&&now-S.evLast>CFG.evGapMin*6e4&&Math.random()<CFG.evPerMin/60*evMul())startEvent();
  renderHud();renderRest();renderQuick();if(scene==='brooder')renderLove();if(!$('chkP').hidden)renderChk();renderAlert();if(scene==='inc')renderAct();
}
function nextDay(){if(S.mis&&!S.mis.ended){dayEnd();S.mis.ended=1}S.day=Math.floor(S.day)+1;S.last=Date.now();tick();
  if(S.inc&&!S.ev&&eggDay()+1<CFG.hatchDay&&Math.random()<CFG.evMission*evMul())startEvent();
  toast(`${gDay()}일째 아침이에요`);save();renderMis()}
/* 하루가 끝날 때: 잘 돌봤으면 포인트, 소홀했으면 감점 */
function dayEnd(){const inc=S.inc,pen=[],good=[];let cut=0;
  if(inc&&inc.eggs.some(e=>e.st==='in')){
    const th=thState(),hm=th.h<th.b[0]-CFG.hTol||th.h>th.b[1]+CFG.hTol;
    if(!th.tOff&&!hm&&!S.ev)good.push('부화기');
    if(th.tOff){for(const e of inc.eggs)e.hp*=CFG.missTemp;cut+=CFG.pen.temp;pen.push('부화기 온도')}
    if(hm){for(const e of inc.eggs)e.hp*=CFG.missHum;cut+=CFG.pen.hum;pen.push('부화기 습도')}
    const rot=inc.eggs.filter(e=>e.st==='in'&&e.dd!=null&&eggDay()>e.dd+5).length;
    if(rot){for(const e of inc.eggs)e.hp*=Math.pow(CFG.rotK,rot);setTimeout(()=>toast('자라다 멈춘 알이 상해서 다른 알들이 조금 힘들어해요'),4200)}}
  for(let pi=0;pi<penCount();pi++)withPen(pi,()=>{  if(S.chicks.length){brSync();const b=S.br;
    if(b.w<=0){cut+=CFG.pen.water;pen.push('급수기 물')}if(b.f<=0){cut+=CFG.pen.feed;pen.push('모이통')}if(b.dirt>=CFG.br.sickAt){cut+=CFG.pen.dirt;pen.push('더러운 패드')}{const ns=S.chicks.filter(d=>d.sick||d.weak).length;if(ns){cut+=CFG.pen.sick*ns;pen.push(`아픈 병아리 ${ns}마리`)}}const bt=brTh();if(bt.tOff){cut+=CFG.pen.temp;pen.push('육추장 온도')}if(bt.hOff){cut+=CFG.pen.hum;pen.push('육추장 습도')}
    if(b.w>0&&b.f>0&&b.dirt<CFG.br.sickAt&&!bt.tOff&&!bt.hOff)good.push(penName(pi))}});
  if(good.length&&MODES[S.mode].ms&&S.autoDay===Math.floor(S.day)-1)good.length=0;if(good.length)setTimeout(()=>{addPt(CFG.pt.goodDay*good.length);toast(`어제 ${good.join('과 ')}을 잘 돌봤어요 +${CFG.pt.goodDay*good.length}P`)},1200);
  if(cut){cut=Math.min(cut,CFG.pen.cap,S.pt);S.pt-=cut;setTimeout(()=>{toast(`관리가 소홀했어요 (${pen.join(', ')}) -${cut}P`);fx.push({k:'pt',t:`-${cut}P`,x:W/2,y:Math.min(H*.42,250),vx:0,vy:-28,life:1.6,max:1.6});renderHud()},2600)}
  save()}
function newMissions(){
  const td=Math.floor(S.day),prev=S.mis,inc=S.inc;
  if(prev&&prev.day<td&&!prev.ended)dayEnd();
  const ks=[];
  if(inc&&inc.eggs.some(e=>e.st==='in')){
    if(Math.random()<CFG.tDip)inc.t=37.5-rnd(.6,1.4);
    ks.push('check','adj');if(incDayN()<=CFG.lockDay)ks.push('cand');if(DIARY_DAYS.includes(incDayN()))ks.push('diary')}
  else if(!inc&&!S.chicks.length)ks.push(eggStock().length?'set':'shop');
  if(S.chicks.length){ks.push('bfeed','bpad','bwater','btemp');const b=S.br;if(Math.random()<CFG.brt.dip)b.tC=brBand()[0]-rnd(1,2.5);if(Math.random()<CFG.brt.hdip)b.h=pick([-1,1])*rnd(12,18)+60}
  S.mis={day:td,list:ks.map(k=>k==='diary'?{k,c:0,opt:1}:{k,c:(k==='bwater'&&S.fac.autoW&&S.br&&S.br.w>0)?1:(k==='bfeed'&&S.fac.autoF&&(S.inv.feed||0)>=CFG.br.jarFeed)?3:0}),bonus:0};save();renderMis()}
/* ---------- 육추장 돌보기: 급수기 물, 모이통, 패드(똥 게이지), 아픈 병아리 ---------- */
function brInit(){S.br=S.br||{w:100,f:100,dirt:0,t:S.day};S.fac=Object.assign({inc:'basic',brood:'basic',autoW:false,autoF:false,lampP:false},S.fac);for(const k of Object.keys(DEV))S.inv[k]=S.inv[k]|0;if(S.inv.pad==null)S.inv.pad=0}
function brSync(mul){const b=S.br,n=S.chicks.length,dt0=S.day-b.t;b.t=S.day;if(!n||dt0<=0)return;if(MODES[S.mode].ms&&restKind(Date.now()))for(const d of S.chicks)d.au=(d.au||0)+dt0;const dt=dt0*(mul??1);if(dt<=0)return;const k=n/CFG.br.per;
  const wasF=b.f,wasW=b.w;const wu=CFG.br.wDay*k*dt;b.w=Math.max(0,b.w-wu);
  const fu=CFG.br.fDay*k*dt;b.f=Math.max(0,b.f-fu);autoTop();
  const was=b.dirt;b.dirt=Math.min(100,b.dirt+CFG.br.dirtDay*k*dt*(S.fac.brood==='premium'?.6:1)*(b.padT==='padP'?CFG.padsP.slow:1));
  if(b.dirt>=CFG.br.sickAt){let tries=Math.max(1,Math.round(dt*4));while(tries-->0&&Math.random()<Math.min(1,dt*4)){const ok=S.chicks.filter(d=>!d.sick);if(!ok.length)break;const d=pick(ok);d.sick=b.dirt>=CFG.br.shotAt?2:1;d.rec=0;
    setTimeout(()=>toast(d.sick===2?`${d.name}${jo(d.name)} 많이 아파요. 주사를 맞혀야 해요`:`${d.name}${jo(d.name)} 아파요. 모이를 평소보다 더 먹여 주세요`),800);break}}
  if(b.dirt>=CFG.br.shotAt)for(const d of S.chicks)if(d.sick===1||d.sick===true){d.sick=2}
  /* 모이통·물통이 반나절 넘게 비어 있으면: 모이 없음→기운 없음(영양제), 물 없음→탈수(주사) */
  b.fz=b.f<=0?(b.fz||0)+dt:0;b.wz=b.w<=0?(b.wz||0)+dt:0;
  if(b.fz>=CFG.br.emptyDay){const ok=S.chicks.filter(d=>!d.weak&&d.sick!==2);if(ok.length&&Math.random()<Math.min(1,dt*6+.2)){const d=pick(ok);d.weak=1;b.fz=CFG.br.emptyDay*.5;setTimeout(()=>toast(`${d.name}${jo(d.name)} 모이를 못 먹어 기운이 없어요. 영양제가 필요해요`),900)}}
  if(b.wz>=CFG.br.emptyDay){const ok=S.chicks.filter(d=>d.sick!==2);if(ok.length&&Math.random()<Math.min(1,dt*6+.2)){const d=pick(ok);d.sick=2;d.why='water';b.wz=CFG.br.emptyDay*.5;setTimeout(()=>toast(`${d.name}${jo(d.name)} 물을 못 마셔 탈수가 왔어요. 주사를 맞혀야 해요`),1000)}}
  if((b.f<=0&&wasF>0)||(b.w<=0&&wasW>0))setTimeout(()=>toast(b.w<=0?'급수기 물이 떨어졌어요! 빨리 채워 주세요':'모이통이 비었어요! 빨리 채워 주세요'),500);
  if(was<CFG.br.padAt&&b.dirt>=CFG.br.padAt)setTimeout(()=>toast('똥 게이지가 50%가 넘었어요. 패드를 갈아 줄 때예요'),400);
  if(was<CFG.br.sickAt&&b.dirt>=CFG.br.sickAt)setTimeout(()=>toast('패드가 많이 더러워졌어요. 병아리가 아플 수 있어요'),400)}
/* ---------- 육추장 여러 개: 지금 보는 육추장만 S.br·S.chicks·S.fac에 풀어 두고, 나머지는 S.pens에 보관 ---------- */
const tierOf=k=>(S.tier&&S.tier[k])||1;
/* 자동 장비: 단계마다 '이 아래로는 안 내려가게' 지켜요(1단계 50%, 2단계 80%, 3단계 늘 가득). 모이는 가방 모이로 채워요 */
const autoFloor=k=>CFG.autoFloor[tierOf(k)];
function autoTop(){const b=S.br;if(!b)return;if(S.fac.autoW)b.w=Math.max(b.w,autoFloor('autoW'));
  if(S.fac.autoF){const fl=autoFloor('autoF');if(b.f<fl){const kk=fk(),need=(fl-b.f)/100*CFG.br.jarFeed,have=S.inv[kk]||0,use=Math.min(need,have);S.inv[kk]=have-use;b.f+=use/CFG.br.jarFeed*100;if(use<need-1e-6&&!S.afWarn){S.afWarn=1;setTimeout(()=>toast('가방에 모이가 없어서 자동모이주기가 채우지 못해요. 상점에서 모이를 사 주세요'),600)}else if(use>=need-1e-6)S.afWarn=0}}}
const PENF=['autoW','autoF','brood','lampP'];
function penCount(){return S.pens?S.pens.length:1}
function packPen(){if(!S.pens)return;const p=S.pens[S.pen];p.br=S.br;p.chicks=S.chicks;for(const k of PENF)p[k]=S.fac[k];p.floors=S.floors}
function loadPen(i){const p=S.pens[i];S.pen=i;S.br=p.br;S.chicks=p.chicks;for(const k of PENF)S.fac[k]=p[k];S.floors=p.floors}
function withPen(i,fn){if(!S.pens||i===S.pen)return fn();const cur=S.pen;packPen();loadPen(i);try{fn()}finally{packPen();loadPen(cur)}}
function penName(i){const p=S.pens?S.pens[i]:null,brood=p?(i===S.pen?S.fac.brood:p.brood):S.fac.brood;return`육추장${penCount()>1?i+1:''}${brood==='premium'?' (고급)':''}`}
function rebuildBrooder(){if(typeof chicks==='undefined')return;chicks=S.chicks.map((d,i)=>{const c=new Chick(d,i);buildSprites(c);return c});house.slots=Array(house.slots.length).fill(null);setFloors(S.fac.brood==='premium'?4:Math.min(2,S.floors||2));grains=[];snacks=[];renderLove()}
function addPen(){if(!S.pens)S.pens=[{}],S.pen=0;packPen();S.pens.push({br:{w:100,f:100,dirt:0,t:S.day},chicks:[],autoW:false,autoF:false,lampP:false,brood:'basic',floors:2});save();renderNav();toast(`${penName(S.pens.length-1)}${eul(penName(S.pens.length-1))} 만들었어요. 병아리 이름표를 눌러 옮길 수 있어요`)}
function switchPen(i){if(!S.pens||i===S.pen){go('brooder');return}brSync();packPen();loadPen(i);brSync();rebuildBrooder();save();go('brooder');renderNav();if(!$('careP').hidden)renderCare();toast(`${penName(i)} · ${S.chicks.length}마리`)}
function movePen(d,j){if(!S.pens||j===S.pen)return;S.chicks=S.chicks.filter(x=>x!==d);packPen();S.pens[j].chicks.push(d);if(!S.pens[j].chicks.length)S.pens[j].br.t=S.day;rebuildBrooder();save();renderNav();toast(`${d.name}${jo(d.name)} ${penName(j)}${ro(penName(j))} 갔어요`)}
function renderNav(){const nav=$('nav');if(!nav||!S)return;const n=penCount();let h='';
  for(let i=0;i<n;i++){const c=i===S.pen||!S.pens?S.chicks.length:S.pens[i].chicks.length;h+=`<button data-pen="${i}" class="pen${scene==='brooder'&&(i===(S.pen||0))?' on':''}">${penName(i)}${S.chicks&&(n>1||c)?` · ${c}마리`:''}</button>`}
  const old=nav.querySelectorAll('[data-go="brooder"],[data-pen]');if(old.length){const tmp=document.createElement('span');tmp.innerHTML=h;const first=old[0];for(const b of [...tmp.children])nav.insertBefore(b,first);for(const o of old)o.remove()}}
function ownCount(k){let n=S.inv[k]|0;if(k==='broodP'){for(let i=0;i<penCount();i++)n+=(S.pens&&i!==S.pen?S.pens[i].brood:S.fac.brood)==='premium'?1:0;return n}
  if(k==='autoW'||k==='autoF'||k==='lampP'){for(let i=0;i<penCount();i++)n+=(S.pens&&i!==S.pen?S.pens[i][k]:S.fac[k])?1:0;return n}if(k==='incP')return n+(S.fac.inc==='premium'?1:0);return n}
const devMax=k=>k==='pen'?3:k==='incP'?1:penCount();
/* 아픈 병아리: 모이를 더 먹으면 회복(많이 아프면 주사만) */
function recover(c,v){const d=c.d;if(play||!d||!(d.sick===1||d.sick===true))return;d.rec=(d.rec||0)+v;if(d.rec>=1){d.sick=0;d.rec=0;toast(`${d.name}${jo(d.name)} 모이를 잘 먹고 다 나았어요!`);c.setAct({type:'joy',dur:1.2});c.jump(.3);save()}}
/* 육추장 보온등 온도·습도: 병아리가 어릴수록 따뜻하게 */
function brBand(){const a=S.chicks.length?Math.min(...S.chicks.map(ageOf)):1;return a<=7?[32,35]:a<=14?[29,32]:[26,29]}
function brTh(){const b=S.br,t=brBand();if(b.tC==null||S.fac.lampP)b.tC=(t[0]+t[1])/2;if(b.h==null)b.h=60;return{t:b.tC,h:b.h,tb:t,tOff:b.tC<t[0]||b.tC>t[1],hOff:b.h<CFG.brt.h[0]||b.h>CFG.brt.h[1]}}
function brAdj(k){const b=S.br,was=brTh();if(k==='t+')b.tC=Math.round((b.tC+.5)*10)/10;else if(k==='t-')b.tC=Math.round((b.tC-.5)*10)/10;else b.h=clamp(b.h+(k==='h+'?5:-5),20,95);
  click(k.endsWith('+')?1.3:1);const t=brTh();if(!t.tOff&&!t.hOff){hook('btemp');if(was.tOff||was.hOff)toast('육추장 온도와 습도가 딱 좋아졌어요!')}save();renderCare()}
const brW=()=>play||!S||!S.br?1:clamp(S.br.w/100,0,1),brF=()=>play||!S||!S.br?1:clamp(S.br.f/100,0,1),brDirt=()=>play||!S||!S.br?0:S.br.dirt;
function fillWater(){brSync();if(S.fac.autoW&&tierOf('autoW')>=3){toast('자동급수기가 알아서 채우고 있어요');return}S.br.w=100;click(1.3);hook('bwater');toast('급수기에 물을 가득 채웠어요');save();renderCare()}
function fillFeed(){brSync();if(S.fac.autoF&&tierOf('autoF')>=3){toast('자동모이주기가 알아서 채우고 있어요');return}const need=(100-S.br.f)/100*CFG.br.jarFeed;if(need<=.01){toast('모이통이 가득 차 있어요');hook('bfeed',3);return}
  const kk=fk(),have=S.inv[kk]||0;if(have<=0){feedEmpty();return}const take=Math.min(need,have);S.inv[kk]=have-take;S.br.f+=take/CFG.br.jarFeed*100;click(1.2);hook('bfeed',3);
  toast(take<need?'모이가 모자라서 조금만 채웠어요':'모이통을 가득 채웠어요');save();renderHud();renderCare()}
let padUse=null;
function padKind(){const a=S.inv.pad|0,b=S.inv.padP|0;if(padUse==='padP'&&b>0)return'padP';if(padUse==='pad'&&a>0)return'pad';return a>0?'pad':b>0?'padP':null}
function doPadChange(){brSync();if(S.br.dirt<CFG.br.padAt){toast(`아직 깨끗해요. 똥 게이지 ${CFG.br.padAt}%부터 갈 수 있어요`);return}const ty=padKind();if(!ty){toast('패드가 없어요. 상점에서 사 주세요');return}S.inv[ty]--;const was=S.br.dirt;S.br.dirt=0;S.br.padT=ty;click(1.1);hook('bpad');const gp=ty==='padP'?CFG.padsP.pt:CFG.pt.pad,nm=ty==='padP'?'고급 패드':'새 패드';if(was>=CFG.pt.padMin){addPt(gp);toast(`${nm}로 갈았어요. 보송보송! +${gp}P`)}else toast(`${nm}로 갈았어요. 아직 깨끗했지만 보송보송!`);save();renderCare()}
function cure(id,kind){const d=S.chicks.find(d=>d.id===id);if(!d)return;kind=kind||(d.sick===2?'shot':'vit');if(kind==='shot'?d.sick!==2:!d.weak)return;
  const nm=kind==='shot'?'주사':'영양제',price=CFG.br[kind],inv='m_'+kind;
  if((S.inv[inv]|0)>0)S.inv[inv]--;else{if(S.pt<price){toast(`${nm} 값 ${price}P가 모자라요`);return}S.pt-=price;fx.push({k:'pt',t:`-${price}P`,x:W/2,y:Math.min(H*.42,250),vx:0,vy:-28,life:1.4,max:1.4})}
  if(kind==='shot'){d.sick=0;d.why=0}else d.weak=0;d.rec=0;toast(`${d.name}${jo(d.name)} ${kind==='shot'?'주사를 맞고':'영양제를 먹고'} ${d.sick||d.weak?'조금 나아졌어요':'다 나았어요!'}`);
  const c=chicks.find(c=>c.d===d);if(c){c.setAct({type:'joy',dur:1.2});c.jump(.3)}save();renderHud();renderCare()}
/* 이름 짓기: 부화 직후, 그리고 이름표를 눌러 언제든 */
function nameDlg(d,born){const c=[...chicks,...incChicks].find(c=>c.d===d);
  dlg(`<b>${born?'알에서 나왔어요!':esc(d.name)}</b><br>${born?'이 병아리에게 이름을 지어 주세요.':`${ageOf(d)}일째 · 친밀도 ${d.love}${d.sick?' · 아파요':d.weak?' · 기운 없어요':''}${c?`<br><span class="fbl">배부름 <u class="fb"><em style="width:${Math.round(fullOf(c)*100)}%;background:${fullCol(fullOf(c))}"></em></u> ${Math.round(fullOf(c)*100)}%</span>`:''}`}<br><input id="nameI" maxlength="8" value="${esc(d.name)}" aria-label="병아리 이름">`,
    [...(!born&&S.pens&&S.chicks.includes(d)?S.pens.map((p,j)=>j===S.pen?null:[`${penName(j)}${ro(penName(j))} 옮기기`,()=>movePen(d,j)]).filter(Boolean):[]),[born?'그냥 둘게요':'닫기'],[born?'이름 정하기':'이름 바꾸기',()=>{const v=($('nameI').value||'').replace(/[<>&"'\\]/g,'').trim().slice(0,8);if(!v||v===d.name)return;
      d.name=v;for(const o of[...chicks,...incChicks])if(o.d===d)o.name=v;save();renderLove();toast(`이제 ${v}${jo(v)}라고 불러요`);if(c){c.chirp(1);fx.push({k:'name',c,life:2.4,max:2.4})}}]]);
  setTimeout(()=>{const i=$('nameI');if(i&&i.focus&&born)i.focus()},50)}
function askCure(c){const d=c.d,has=k=>(S.inv['m_'+k]|0)>0,lab=k=>has(k)?`(가방에 ${S.inv['m_'+k]}개)`:`(${CFG.br[k]}P)`;
  if(d.sick===2)dlg(`<b>${esc(c.name)}${jo(c.name)} 많이 아파요</b><br>${d.why==='water'?'물을 오래 못 마셔서 탈수가 왔어요.':'패드가 너무 더러워서 병이 깊어졌어요.'}<br>주사를 맞혀야 나아요.`,[['나중에'],[`주사 맞히기 ${lab('shot')}`,()=>cure(d.id,'shot')]]);
  else if(d.weak)dlg(`<b>${esc(c.name)}${jo(c.name)} 기운이 없어요</b><br>모이를 오래 못 먹었어요. 영양제를 먹여야 나아요.`,[['나중에'],[`영양제 먹이기 ${lab('vit')}`,()=>cure(d.id,'vit')]]);
  else dlg(`<b>${esc(c.name)}${jo(c.name)} 아파요</b><br>모이를 평소보다 더 먹으면 나아요.<br>회복 ${Math.round((d.rec||0)*100)}%`,[['알았어요']])}
function openCare(){if(!S.chicks.length){toast('아직 육추장에 병아리가 없어요');return}closePanels();brSync();renderCare();$('careP').hidden=false;if(S.br.dirt<50)hook('bpad');if(S.br.w>=50)hook('bwater');{const t=brTh();if(!t.tOff&&!t.hOff)hook('btemp')}}
function renderCare(){if($('careP').hidden&&!$('careP')._first){$('careP')._first=1}const b=S.br,bar=(v,bad)=>`<div class="bar"><i class="fill${bad?' bad':''}" style="width:${clamp(v,0,100)}%"></i></div>`;
  const sick=S.chicks.filter(d=>d.sick||d.weak);
  const th=brTh();
  const idle=['autoW','autoF','lampP'].filter(k=>!S.fac[k]&&(S.inv[k]|0)>0);
  $('careG').innerHTML=(idle.length?`<div class="cg" data-sec="water feed"><b>가방에 설치 안 한 장비가 있어요</b>${idle.map(k=>`<button data-inv="use:${k}">${DEV[k].n} 설치하기</button>`).join('')}</div>`:'')+`<div class="cg" data-sec="lamp"><b>보온등 온도</b><span class="${th.tOff?'bad':''}">${th.t.toFixed(1)}℃</span><small class="rg">알맞은 온도 ${th.tb[0]}~${th.tb[1]}℃ (자랄수록 낮게)</small><div class="r2"><button data-bt="t-">보온등 올리기 (시원하게)</button><button data-bt="t+">보온등 내리기 (따뜻하게)</button></div></div>`+
    `<div class="cg" data-sec="lamp"><b>습도</b><span class="${th.hOff?'bad':''}">${Math.round(th.h)}%</span><small class="rg">알맞은 습도 ${CFG.brt.h[0]}~${CFG.brt.h[1]}%</small><div class="r2"><button data-bt="h-">환기하기</button><button data-bt="h+">물 뿌리기</button></div></div>`+
    `<div class="cg" data-sec="water"><b>급수기 물</b><span>${Math.round(b.w)}%</span>${bar(b.w,b.w<25)}<button data-c="w">${S.fac.autoW&&tierOf('autoW')>=3?'자동급수기 사용 중':S.fac.autoW?`물 채우기 (자동 ${tierOf('autoW')}단계: ${autoFloor('autoW')}% 지킴)`:'물 채우기'}</button></div>`+
    `<div class="cg" data-sec="feed"><b>모이통</b><span>${Math.round(b.f)}%</span>${bar(b.f,b.f<25)}<button data-c="f">${S.fac.autoF&&tierOf('autoF')>=3?'자동모이주기 사용 중':`모이통 채우기 (모이 ${Math.floor(S.inv.feed||0)})${S.fac.autoF?` · 자동 ${tierOf('autoF')}단계: ${autoFloor('autoF')}% 지킴`:''}`}</button></div>`+
    `<div class="cg" data-sec="pad"><b>똥 게이지 (패드 오염)</b><span class="${b.dirt>=CFG.br.sickAt?'bad':''}">${Math.round(b.dirt)}%</span>${bar(b.dirt,b.dirt>=50)}<small class="rg">지금 깔린 패드: ${b.padT==='padP'?'고급 (천천히 더러워져요)':'일반'}</small>${b.dirt<CFG.br.padAt?`<button data-c="p" class="dim">${CFG.br.padAt}%부터 갈 수 있어요 (일반 ${S.inv.pad|0} · 고급 ${S.inv.padP|0}장)</button>`:`<div class="r2"><button data-c="p" ${(S.inv.pad|0)?'':'class="dim"'}>일반 패드로 갈기 (${S.inv.pad|0}장)</button><button data-c="pp" ${(S.inv.padP|0)?'':'class="dim"'}>고급 패드로 갈기 (${S.inv.padP|0}장)</button></div>`}</div>`+
    (sick.length?`<div class="cg" data-sec="pad water feed"><b>아픈 병아리</b><span class="bad">${sick.length}마리</span>${sick.map(d=>(d.sick===2?`<button data-cure="${d.id}:shot">${esc(d.name)} 주사 맞히기 (${(S.inv.m_shot|0)?'가방에서':CFG.br.shot+'P'})</button>`:d.sick?`<small class="rg">${esc(d.name)}: 모이를 더 먹이면 나아요 (회복 ${Math.round((d.rec||0)*100)}%)</small>`:'')+(d.weak?`<button data-cure="${d.id}:vit">${esc(d.name)} 영양제 먹이기 (${(S.inv.m_vit|0)?'가방에서':CFG.br.vit+'P'})</button>`:'')).join('')}</div>`:'');
  setTimeout(renderObj,0);
  $('careM').textContent=`병아리 ${S.chicks.length}마리가 하루에 물 ${Math.round(CFG.br.wDay*S.chicks.length/CFG.br.per)}%, 모이통 ${Math.round(CFG.br.fDay*S.chicks.length/CFG.br.per)}%를 먹어요. 패드는 똥 게이지 ${CFG.br.padAt}%부터 갈 수 있고, ${CFG.br.sickAt}%가 넘으면 병아리가 아플 수 있어요. 모이통·물통이 오래 비면 영양제·주사가 필요해요.`}
/* ---------- 화면 속 물건을 눌러 바로 돌보기: 보온등·물통·모이통·패드 옆에 작은 조절판 ---------- */
let objK=null;const OBJ_T={lamp:'보온등 · 습도',water:'급수기',feed:'모이통',pad:'패드'};
function openObj(k,x,y){if(!S||play||!S.chicks.length)return;closePanels();brSync();objK=k;const el=$("objP");el.hidden=false;renderCare();renderObj();
  const w=Math.min(300,innerWidth-16);el.style.width=w+'px';const h=el.offsetHeight||220;el.style.left=Math.round(clamp(x-w/2,8,innerWidth-w-8))+'px';el.style.top=Math.round(clamp(y+R*1.2,90,innerHeight-h-90))+'px';
  if(k==='lamp'){const t=brTh();if(!t.tOff&&!t.hOff)hook('btemp')}else if(k==='water'){if(S.br.w>=50)hook('bwater')}else if(k==='pad'){if(S.br.dirt<50)hook('bpad')}click(1.2)}
function renderObj(){const el=$('objP');if(!el||el.hidden||!objK)return;const tmp=document.createElement('div');tmp.innerHTML=$('careG').innerHTML||'';
  if(!tmp.querySelectorAll){return}const parts=[...tmp.querySelectorAll('[data-sec]')].filter(d=>(d.getAttribute('data-sec')||'').split(' ').includes(objK)).map(d=>d.outerHTML).join('');
  el.innerHTML=`<div class="oh"><b>${penCount()>1?penName(S.pen)+' · ':''}${OBJ_T[objK]}</b><button class="x" data-objx="1">닫기</button></div>${parts}`}
function closeObj(){objK=null;const el=$('objP');if(el)el.hidden=true}
$('objP').addEventListener('click',e=>{if(e.target.closest('[data-objx]'))closeObj()});
/* ---------- 병아리 상태: 카드마다 얼굴·이름·품종·나이·하트·다음 보너스·배부름·건강·육추장 ---------- */
let chkSort='love';
const faceSvg=(col)=>`<svg viewBox="0 0 34 34"><circle cx="17" cy="18" r="13" fill="${col}" stroke="rgba(90,50,20,.35)"/><circle cx="12.5" cy="16" r="1.9" fill="#2a1a10"/><circle cx="21.5" cy="16" r="1.9" fill="#2a1a10"/><path d="M15 20l2 2.2 2-2.2z" fill="#f0a030"/><circle cx="10" cy="21" r="2.2" fill="rgba(255,140,140,.45)"/><circle cx="24" cy="21" r="2.2" fill="rgba(255,140,140,.45)"/></svg>`;
function openChk(){renderChk();$('chkP').hidden=false}
function renderChk(){if(!S)return;const all=[];for(let i=0;i<penCount();i++){const L=(S.pens&&i!==S.pen)?S.pens[i].chicks:S.chicks;for(const d of L)all.push({d,i,c:i===(S.pen||0)?chicks.find(c=>c.d===d):null})}
  const full=o=>o.c?clamp(1-o.c.hunger,0,1):null;
  all.sort((a,b)=>chkSort==='love'?a.d.love-b.d.love:chkSort==='loveD'?b.d.love-a.d.love:(full(a)??2)-(full(b)??2));
  $('chkS').innerHTML=[['love','하트 적은 순'],['loveD','하트 많은 순'],['hungry','배고픈 순']].map(([k,n])=>`<button data-chks="${k}" class="${chkSort===k?'on':''}">${n}</button>`).join('');
  $('chkL').innerHTML=all.length?all.map(o=>{const d=o.d,f=full(o),nb=CFG.loveBonus.find(([m])=>d.love<m),col=o.c?o.c.pal.base:'#f3d36a',sick=d.sick===2?'많이 아파요 (주사)':d.sick?'아파요 (모이 더 먹이기)':d.weak?'기운 없어요 (영양제)':'';
    return`<button class="ck${o.c?'':' other'}" data-chk="${d.id}"><span class="ckh">${faceSvg(col)}<span><b>${esc(d.name)}</b><br><small>${esc((BINFO[d.breed]||{name:''}).name)} · ${ageOf(d)}일째</small></span></span>
      <span>❤ ${d.love}${nb?` <small>· ${nb[0]-d.love}개 더 모으면 +${nb[1]}P</small>`:' <small>· 보너스 다 받았어요</small>'}</span>
      <span>배부름 ${f==null?'<small>다른 육추장에 있어요</small>':`<u class="fb"><em style="width:${Math.round(f*100)}%;background:${f<.25?'#e0442a':f<.5?'#f0a040':'#7cc35a'}"></em></u> ${Math.round(f*100)}%`}</span>
      <span class="${sick?'hp':'ok'}">${sick||'건강해요'}</span>${penCount()>1?`<small>${penName(o.i)}</small>`:''}</button>`}).join(''):'<p>아직 병아리가 없어요</p>'}
document.addEventListener('click',e=>{const s=e.target.closest('[data-chks]');if(s){chkSort=s.dataset.chks;renderChk();return}
  const b=e.target.closest('[data-chk]');if(!b)return;const id=+b.dataset.chk;let pi=S.pen||0;if(S.pens)S.pens.forEach((p,i)=>{if(i!==S.pen&&p.chicks.some(d=>d.id===id))pi=i});
  if(pi!==(S.pen||0)){switchPen(pi);openChk()}else if(scene!=='brooder'){go('brooder')}const c=chicks.find(c=>c.d&&c.d.id===id);if(c){c.glow=3;fx.push({k:'name',c,life:3,max:3});c.chirp(0)}});
/* ---------- 가방: 장비를 꺼내 설치하고, 다 쓰면 넣어 두기 ---------- */
const ICON={egg:'<ellipse cx="12" cy="13" rx="7" ry="9" fill="#f1d9b4" stroke="#b8865a"/>',feed:'<path d="M5 8h14l-2 13H7z" fill="#e5c08a" stroke="#9a6a3a"/><path d="M8 8c1-3 7-3 8 0" fill="none" stroke="#9a6a3a"/><circle cx="12" cy="14" r="2" fill="#f6d36a"/>',
  pad:'<rect x="3" y="6" width="18" height="12" rx="3" fill="#fff6e6" stroke="#d9a87a"/><path d="M6 9l12 6M6 15l12-6" stroke="#f0b8a0" stroke-dasharray="2 2"/>',
  autoW:'<rect x="8" y="2" width="8" height="12" rx="3" fill="#bfe6f2" stroke="#4f97b0"/><ellipse cx="12" cy="18" rx="8" ry="3" fill="#8cc9de" stroke="#4f97b0"/><path d="M12 14v2" stroke="#4f97b0"/>',
  autoF:'<rect x="8" y="2" width="8" height="12" rx="3" fill="#f6dc94" stroke="#b5762f"/><ellipse cx="12" cy="18" rx="8" ry="3" fill="#ecc867" stroke="#b5762f"/><circle cx="10" cy="18" r="1" fill="#b5762f"/><circle cx="14" cy="18" r="1" fill="#b5762f"/>',
  broodP:'<path d="M3 11l9-7 9 7" fill="#6fbcb0" stroke="#2f6f68"/><rect x="5" y="11" width="14" height="10" rx="2" fill="#f6d2a2" stroke="#b0733f"/><path d="M10 21v-5a2 2 0 0 1 4 0v5" fill="#7a4a2a"/>',
  incP:'<rect x="3" y="5" width="18" height="15" rx="4" fill="#fffaf1" stroke="#c9a06a"/><rect x="5.5" y="7.5" width="13" height="7" rx="2" fill="#f7b36a"/><ellipse cx="9" cy="11" rx="1.6" ry="2" fill="#fff3dc"/><ellipse cx="13" cy="11" rx="1.6" ry="2" fill="#fff3dc"/><rect x="6" y="16" width="6" height="2.5" rx="1" fill="#24382b"/>'};
ICON.vit='<rect x="8" y="7" width="8" height="14" rx="2.5" fill="#f6c27a" stroke="#b5762f"/><rect x="9" y="3" width="6" height="4" rx="1" fill="#7ab87a" stroke="#3f7a3f"/><path d="M12 11v6M9 14h6" stroke="#fff" stroke-width="1.6"/>';
ICON.shot='<path d="M5 19l4-4" stroke="#8a8a8a" stroke-width="1.4"/><rect x="8" y="6" width="6" height="12" rx="1.5" transform="rotate(45 11 12)" fill="#d8eef6" stroke="#4f97b0"/><path d="M15 4l5 5M17.5 6.5l-2 2" stroke="#4f97b0" stroke-width="1.6"/>';
ICON.padP='<rect x="3" y="6" width="18" height="12" rx="3" fill="#eaf6ff" stroke="#6a9ad8"/><path d="M6 9l12 6M6 15l12-6" stroke="#a9c8ee" stroke-dasharray="2 2"/><path d="M18 4l.9 1.9 2.1.3-1.5 1.4.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.4 2.1-.3z" fill="#f6c84a"/>';
ICON.feedN='<path d="M5 8h14l-2 13H7z" fill="#cfe8b0" stroke="#5f8a3a"/><path d="M8 8c1-3 7-3 8 0" fill="none" stroke="#5f8a3a"/><path d="M12 11v6M9 14h6" stroke="#4f7a2a" stroke-width="1.8"/>';ICON.feedP='<path d="M5 8h14l-2 13H7z" fill="#f6dc8a" stroke="#a8781a"/><path d="M8 8c1-3 7-3 8 0" fill="none" stroke="#a8781a"/><path d="M12 11l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" fill="#e8a020"/>';ICON.kit='<rect x="4" y="7" width="16" height="12" rx="2.5" fill="#fff" stroke="#d05050"/><path d="M9 7V5h6v2" fill="none" stroke="#d05050"/><path d="M12 10v6M9 13h6" stroke="#e05a5a" stroke-width="2.2"/>';ICON.lampP='<path d="M12 2v5" stroke="#7a5a3a"/><path d="M5 15a7 6 0 0 1 14 0z" fill="#f3d27a" stroke="#b8892e"/><ellipse cx="12" cy="16" rx="5" ry="2" fill="#ffe9a0"/><circle cx="17" cy="9" r="1.6" fill="#5cc86a"/>';ICON.soon='<rect x="4" y="9" width="16" height="11" rx="2" fill="#efe2c8" stroke="#b89a70"/><path d="M8 9V7a4 4 0 0 1 8 0v2" fill="none" stroke="#b89a70" stroke-width="1.8"/><circle cx="12" cy="14.5" r="1.6" fill="#b89a70"/>';
const ico=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
function devOn(k){return k==='incP'?S.fac.inc==='premium':k==='broodP'?S.fac.brood==='premium':k==='pen'?false:!!S.fac[k]}
/* ---------- 칸칸 가방·상점: 종류 탭, 칸마다 그림+개수, 누르면 아래 설명 카드에서 사기·쓰기·팔기, 끌어서 자리 바꾸기·빠른 칸에 놓기 ---------- */
const CATS=[['all','전체'],['food','먹이'],['pad','패드'],['dev','장비'],['med','약'],['egg','종란']];
let invTab='all',shopTab='all',invSel=null,shopSel=null;
const eggSvg=sh=>`<svg viewBox="0 0 24 24"><ellipse cx="12" cy="13" rx="7" ry="9" fill="${sh}" stroke="#b8865a"/><ellipse cx="9.5" cy="9.5" rx="2" ry="3" fill="rgba(255,255,255,.55)"/></svg>`;
const snkIco=k=>`<svg viewBox="-12 -12 24 24">${snackSvg(k)}</svg>`;
function gridHTML(list,tab,sel,kind){const tabs=`<div class="gtab">${CATS.map(([c,n])=>`<button data-gtab="${kind}:${c}" class="${tab===c?'on':''}">${n}</button>`).join('')}</div>`;
  const L=list.filter(e=>tab==='all'||e.cat===tab);
  const cells=L.map(e=>`<button class="gc${e.on?' on':''}${e.lock?' lock':''}${sel===e.key?' sel':''}" data-cell="${kind}:${e.key}" aria-label="${esc(e.name)}">${e.icon}${(e.short||e.name)?`<u class="gn">${esc(e.short||String(e.name).replace(/\s*\d+(개|장|병)$/,'').replace(/\s*\(\d+\)$/,''))}</u>`:''}${e.n!=null?`<i>${e.n}</i>`:''}${e.price!=null?`<em>${e.lock?'🔒':fmt(e.price)+'P'}</em>`:''}${e.on?'<s>설치</s>':''}</button>`).join('');
  const blanks=kind==='inv'?Math.max(0,(Math.ceil(Math.max(L.length,16)/4)*4)-L.length):0;
  const cur=L.find(e=>e.key===sel)||null;
  const card=cur?`<div class="gcard"><div class="gch">${cur.icon}<div><b>${esc(cur.name)}</b><small>${cur.sub}</small></div></div><div class="gca">${cur.acts}</div></div>`:`<div class="gcard none">${kind==='inv'?'칸을 누르면 쓰기·팔기를 할 수 있어요. 끌어서 자리를 바꾸거나 아래 빠른 칸에 놓을 수 있어요':'칸을 누르면 설명을 보고 살 수 있어요'}</div>`;
  return tabs+`<div class="ggrid">${cells}${'<span class="gc empty"></span>'.repeat(blanks)}</div>`+card}
function invList(){const L=[],add=e=>L.push(e);
  for(const [k,d] of Object.entries(DEV)){if(k==='pen'){const n=S.inv.pen|0,ex=penCount()-1;if(!n&&!ex)continue;add({key:k,cat:'dev',icon:ico('broodP'),name:'육추기 하나 더',n:n||null,on:ex>0,sub:`${ex?`육추장 ${penCount()}개 쓰는 중`:''}${n?` · 보관 ${n}개`:''}`,acts:`${n?'<button data-inv="use:pen" class="pri">꺼내 설치</button>':''}${ex?'<button data-inv="store:pen">빈 육추장 넣어 두기</button>':''}${refBtn('pen')}`});continue}
    const on=devOn(k),n=S.inv[k]|0;if(!on&&!n)continue;const t=d.up?` · ${tierOf(k)}단계`:'';
    add({key:k,cat:'dev',icon:ico(k),name:d.n,n:n||null,on,sub:esc(d.d)+t+(on?' · 지금 쓰는 중':'')+(n?` · 보관 ${n}개`:''),acts:`${n?`<button data-inv="use:${k}" class="pri">꺼내 설치</button>`:''}${on?`<button data-inv="store:${k}">넣어 두기</button>`:''}${refBtn(k)}`})}
  for(const [id,name,,,shell] of [...BREED_LIST,...BREED_OLD]){const n=S.inv['egg_'+id]|0;if(n>0)add({key:'egg_'+id,cat:'egg',icon:eggSvg(shell),short:BINFO[id].short,name:name+' 종란',n,sub:'부화기에서 알 넣기를 누르면 써요',acts:refBtn('egg_'+id)})}
  const f=Math.floor(S.inv.feed||0);add({key:'feed',cat:'food',icon:ico('feed'),name:'모이',n:f,sub:'모이 주기와 모이통 채우기에 써요',acts:refBtn('feed')});
  for(const [fk2,fd] of Object.entries(CFG.feeds)){const n=Math.floor(S.inv[fk2]||0);if(n>0)add({key:fk2,cat:'food',icon:ico(fk2),short:fd.n,name:fd.n,n,on:fk()===fk2,sub:fd.d+(fk()===fk2?' · 지금 이 사료를 써요':''),acts:(fk()===fk2?'<button data-inv="feedk:feed">보통 모이로 바꾸기</button>':`<button data-inv="feedk:${fk2}" class="pri">이 사료 쓰기</button>`)+refBtn(fk2)})}
  add({key:'pad',cat:'pad',icon:ico('pad'),short:'일반',name:'일반 패드',n:S.inv.pad|0,sub:'싸지만 빨리 더러워져요 · 똥 게이지 50%부터 갈 수 있어요',acts:`<button data-inv="padgo">패드 갈러 가기</button>${refBtn('pad')}`});
  if((S.inv.padP|0)>0)add({key:'padP',cat:'pad',icon:ico('padP'),short:'고급',name:'고급 패드',n:S.inv.padP|0,sub:'절반 속도로 더러워져서 오래가요',acts:`<button data-inv="padgo">패드 갈러 가기</button>${refBtn('padP')}`});
  for(const [k,d] of Object.entries(SNACKS)){const n=S.inv['sn_'+k]|0;if(n>0)add({key:'sn_'+k,cat:'food',icon:snkIco(k),name:d.n,n,sub:`친밀도 +${d.love} · 배부름 ${Math.round(d.full*100)}`,acts:`<button data-inv="snack:${k}" class="pri">손에 들고 주기</button>${quickList().includes('sn_'+k)?`<button data-inv="unquick:sn_${k}">빠른 칸에서 빼기</button>`:`<button data-inv="quick:sn_${k}">빠른 칸에 두기</button>`}${refBtn('sn_'+k)}`})}
  for(const k of['vit','shot']){const n=S.inv['m_'+k]|0;if(n>0)add({key:'m_'+k,cat:'med',icon:ico(k),name:k==='vit'?'영양제':'주사',n,sub:k==='vit'?'기운 없는 병아리에게 써요':'많이 아프거나 탈수가 온 병아리에게 써요',acts:`<button data-inv="med:${k}" class="pri">아픈 병아리 보기</button>${quickList().includes('m_'+k)?`<button data-inv="unquick:m_${k}">빠른 칸에서 빼기</button>`:`<button data-inv="quick:m_${k}">빠른 칸에 두기</button>`}${refBtn('m_'+k)}`})}
  const ord=S.invOrder||(S.invOrder=[]);for(const e of L)if(!ord.includes(e.key))ord.push(e.key);L.sort((a,b)=>ord.indexOf(a.key)-ord.indexOf(b.key));return L}
function renderInv(){const el=$('invL');if(!el)return;const h=gridHTML(invList(),invTab,invSel,'inv');if(el._h!==h){el._h=h;el.innerHTML=h}renderQuick()}
function shopList(){const L=[];
  for(const [id,name,diff,price,shell] of BREED_LIST){const p=price*CFG.pack,o=eggOpen(id);L.push({key:'egg_'+id,cat:'egg',icon:eggSvg(shell),short:BINFO[id].short,name:`${name} 종란 ${CFG.pack}개`,n:(S.inv['egg_'+id]|0)||null,price:p,lock:!o,sub:`난이도 ${'★'.repeat(diff)} · 가진 알 ${S.inv['egg_'+id]|0}개`,acts:o?`<button data-buy="${id}" class="pri" ${S.pt<p?'disabled':''}>${fmt(p)}P에 사기</button>`:`<span class="lk">Lv.${BINFO[id].lv}부터 살 수 있어요</span>`})}
  const f=Math.floor(S.inv.feed||0);L.push({key:'feed',cat:'food',icon:ico('feed'),name:`모이 한 자루 (${CFG.feedBag})`,n:f,price:CFG.feedPrice,sub:`지금 모이 ${f}`,acts:`<button data-buyf="1" class="pri" ${S.pt<CFG.feedPrice?'disabled':''}>${fmt(CFG.feedPrice)}P에 사기</button>`});
  if(f<5&&S.pt<CFG.feedPrice&&S.sos!==Math.floor(S.day))L.push({key:'sos',cat:'food',icon:ico('feed'),name:`비상 모이 (${CFG.feedSOS})`,price:0,sub:'포인트가 모자랄 때 하루 한 번',acts:'<button data-buyf="sos" class="pri">받기</button>'});
  L.push({key:'pad',cat:'pad',icon:ico('pad'),short:'일반',name:`일반 패드 ${CFG.pads.n}장`,n:S.inv.pad|0,price:CFG.pads.price,sub:`싸지만 빨리 더러워져요 · 갈 때 +${CFG.pt.pad}P · 가진 것 ${S.inv.pad|0}장`,acts:`<button data-buyp="1" class="pri" ${S.pt<CFG.pads.price?'disabled':''}>${fmt(CFG.pads.price)}P에 사기</button>`});
  for(const [k2,fd] of Object.entries(CFG.feeds)){const o=lv()>=fd.lv;L.push({key:k2,cat:'food',icon:ico(k2),short:fd.n,name:`${fd.n} 한 자루 (${fd.bag})`,n:Math.floor(S.inv[k2]||0)||null,price:fd.price,lock:!o,sub:`${fd.d} · 가진 것 ${Math.floor(S.inv[k2]||0)}`,acts:o?`<button data-buyx="${k2}" class="pri" ${S.pt<fd.price?'disabled':''}>${fmt(fd.price)}P에 사기</button>`:`<span class="lk">Lv.${fd.lv}부터 살 수 있어요</span>`})}
  {const K=CFG.kit,p=Math.round((K.vit*CFG.br.vit+K.shot*CFG.br.shot)*K.off),o=lv()>=K.lv;L.push({key:'kit',cat:'med',icon:ico('kit'),short:'구급상자',name:'구급상자',price:p,lock:!o,sub:`영양제 ${K.vit}병과 주사 ${K.shot}개를 따로 사는 것보다 ${Math.round((1-K.off)*100)}% 싸게`,acts:o?`<button data-buyx="kit" class="pri" ${S.pt<p?'disabled':''}>${fmt(p)}P에 사기</button>`:`<span class="lk">Lv.${K.lv}부터 살 수 있어요</span>`})}
  for(const [k2,n2,l2,d2] of CFG.soon)L.push({key:'soon_'+k2,cat:'dev',icon:ico('soon'),short:n2,name:n2,lock:true,price:null,sub:d2,acts:`<span class="lk">${lv()>=l2?'곧 열려요 (다음 성장 단계에서 만들어요)':`Lv.${l2}부터 열려요`}</span>`});
  L.push({key:'padP',cat:'pad',icon:ico('padP'),short:'고급',name:`고급 패드 ${CFG.padsP.n}장`,n:(S.inv.padP|0)||null,price:CFG.padsP.price,sub:`절반 속도로 더러워져서 오래가요 · 갈 때 +${CFG.padsP.pt}P · 가진 것 ${S.inv.padP|0}장`,lock:lv()<CFG.padsP.lv,acts:lv()<CFG.padsP.lv?`<span class="lk">Lv.${CFG.padsP.lv}부터 살 수 있어요</span>`:`<button data-buyp="P" class="pri" ${S.pt<CFG.padsP.price?'disabled':''}>${fmt(CFG.padsP.price)}P에 사기</button>`});
  for(const [k,d] of Object.entries(SNACKS))L.push({key:'sn_'+k,cat:'food',icon:snkIco(k),name:`${d.n} ${d.qty}개`,n:(S.inv['sn_'+k]|0)||null,price:d.price,sub:`친밀도 +${d.love} · 배부름 ${Math.round(d.full*100)} · 가진 것 ${S.inv['sn_'+k]|0}`,acts:`<button data-buys="${k}" class="pri" ${S.pt<d.price?'disabled':''}>${fmt(d.price)}P에 사기</button>`});
  for(const k of['vit','shot'])L.push({key:'m_'+k,cat:'med',icon:ico(k),name:k==='vit'?'영양제 1병':'주사 1개',n:(S.inv['m_'+k]|0)||null,price:CFG.br[k],sub:(k==='vit'?'모이를 오래 못 먹어 기운 없는 병아리에게':'많이 아프거나 탈수가 온 병아리에게')+` · 가진 것 ${S.inv['m_'+k]|0}`,acts:`<button data-buym="${k}" class="pri" ${S.pt<CFG.br[k]?'disabled':''}>${fmt(CFG.br[k])}P에 사기</button>`});
  for(const [k,d] of Object.entries(DEV)){const o=lv()>=d.lv,have=k==='pen'?penCount()-1+(S.inv.pen|0):ownCount(k),mx=devMax(k),full=have>=mx,t=tierOf(k),up=d.up&&t<3&&have>0?d.up[t]:0;
    const sub=esc(d.d)+(k==='pen'?` · 육추장 ${penCount()}개 (최대 ${mx+1}개)`:k==='incP'?(have?' · 이미 있어요':''):` · 보유 ${have} / 육추장 ${penCount()}`)+(d.up&&have?` · 지금 ${t}단계`:'');
    L.push({key:k,cat:'dev',icon:ico(k==='pen'?'broodP':k),name:d.n,n:have||null,price:d.price,lock:!o,sub,acts:(full?'<span class="lk own">보유 중</span>':o?`<button data-buyd="${k}" class="pri" ${S.pt<d.price?'disabled':''}>${fmt(d.price)}P에 사기</button>`:`<span class="lk">Lv.${d.lv}부터 살 수 있어요</span>`)+(up?`<button data-upg="${k}" ${S.pt<up?'disabled':''}>${t+1}단계로 올리기 ${fmt(up)}P</button>`:'')})}
  return L}
function renderShop(){const el=$('shopL');if(!el)return;const h=gridHTML(shopList(),shopTab,shopSel,'shop');if(el._h!==h){el._h=h;el.innerHTML=h}
  $('shopP').textContent=`가진 포인트 ${fmt(S.pt)}P · Lv.${lv()} · 행운 게이지 ${S.luck}%`;$('shopN').textContent='레벨이 오르면 자물쇠가 풀리고 더 많은 품종과 장비가 열려요'}
/* 빠른 칸: 아래 도구줄 끝. 채우면 옆에 빈 칸이 하나 더 생겨요(최대 3칸). 간식이면 손에 들고 주기, 약이면 아픈 병아리 보기 */
const QMAX=3;
function quickList(){if(!S)return[];if(typeof S.quick==='string')S.quick=[S.quick];if(!Array.isArray(S.quick))S.quick=[];S.quick=S.quick.filter(k=>k&&(S.inv[k]|0)>0).slice(0,QMAX);return S.quick}
function renderQuick(){const w=$('qsW');if(!w||!S)return;const Q=quickList();let h='';
  Q.forEach((k,i)=>{const ic=k.startsWith('sn_')?snkIco(k.slice(3)):ico(k.slice(2)),on=tool==='treat'&&k.startsWith('sn_')&&snackSel===k.slice(3);
    h+=`<button class="qsb${on?' on':''}" data-q="${i}" aria-label="빠른 칸 ${i+1}">${ic}<i>${S.inv[k]|0}</i><span>${k.startsWith('sn_')?SNACKS[k.slice(3)].n:k==='m_vit'?'영양제':'주사'}</span></button>`});
  if(Q.length<QMAX)h+=`<button class="qsb empty" data-q="${Q.length}" aria-label="빈 빠른 칸"><b>+</b><span>빠른 칸</span></button>`;if(w._h!==h){w._h=h;w.innerHTML=h}}
function useQuick(i){if(!S)return;const k=quickList()[i];if(!k){toast('가방에서 간식이나 약을 끌어다 놓거나, 칸을 누르고 "빠른 칸에 두기"를 눌러 주세요');openInv();return}
  if(k.startsWith('sn_')){go('brooder');snackSel=k.slice(3);setTool('treat');renderSnackBar();tip('병아리 앞에 간식을 내려놓아 주세요')}else{go('brooder');openObj('pad',innerWidth/2,innerHeight*.3)}renderQuick()}
function putQuick(k,at){const Q=quickList();const i=Q.indexOf(k);if(i>=0){toast('이미 빠른 칸에 있어요');return}if(at!=null&&at<Q.length)Q[at]=k;else if(Q.length<QMAX)Q.push(k);else Q[QMAX-1]=k;save();renderQuick();toast('빠른 칸에 놓았어요');renderInv()}
function invAct2(a,k){if(a==='feedk'){S.feedKind=k;save();renderInv();renderHud();toast(k==='feed'?'보통 모이를 써요':`이제 ${CFG.feeds[k].n}를 먼저 써요`);return true}if(a==='quick'){putQuick(k);return true}if(a==='unquick'){S.quick=quickList().filter(x=>x!==k);save();renderQuick();renderInv();toast('빠른 칸에서 뺐어요');return true}
  if(a==='snack'){closePanels();go('brooder');snackSel=k;setTool('treat');renderSnackBar();return true}
  if(a==='med'){closePanels();go('brooder');openObj('pad',innerWidth/2,innerHeight*.3);return true}
  if(a==='padgo'){closePanels();go('brooder');openObj('pad',innerWidth/2,innerHeight*.3);return true}return false}
/* 칸 끌기: 가방 안에서 자리 바꾸기, 아래 빠른 칸에 놓기 */
let gdrag=null;
document.addEventListener('pointerdown',e=>{const c=e.target.closest('[data-cell]');if(!c||!c.dataset.cell.startsWith('inv:'))return;gdrag={c,k:c.dataset.cell.slice(4),x:e.clientX,y:e.clientY,ghost:null}});
document.addEventListener('pointermove',e=>{if(!gdrag)return;if(!gdrag.ghost){if(Math.hypot(e.clientX-gdrag.x,e.clientY-gdrag.y)<10)return;const g=gdrag.c.cloneNode(true);g.className='gc ghost';document.body.appendChild(g);gdrag.ghost=g}
  gdrag.ghost.style.left=e.clientX+'px';gdrag.ghost.style.top=e.clientY+'px';e.preventDefault()},{passive:false});
document.addEventListener('pointerup',e=>{if(!gdrag)return;const d=gdrag;gdrag=null;if(!d.ghost)return;d.ghost.remove();d.c._noclick=Date.now();
  const t=document.elementFromPoint(e.clientX,e.clientY);if(!t)return;{const q=t.closest('.qsb');if(q){if(/^(sn_|m_)/.test(d.k))putQuick(d.k,+q.dataset.q);else toast('빠른 칸에는 간식이나 약을 놓을 수 있어요');return}}
  const o=t.closest('[data-cell]');if(o&&o.dataset.cell.startsWith('inv:')){const k2=o.dataset.cell.slice(4),ord=S.invOrder,i=ord.indexOf(d.k),j=ord.indexOf(k2);if(i>=0&&j>=0&&i!==j){ord[i]=k2;ord[j]=d.k;save();renderInv()}}});
function invAct(v){const [a,k]=v.split(':');if(invAct2(a,k))return;
  if(k==='pen'){if(a==='use'&&(S.inv.pen|0)>0){S.inv.pen--;addPen()}else if(a==='store'){const i=S.pens?S.pens.findIndex((p,i)=>i>0&&(i===S.pen?S.chicks:p.chicks).length===0):-1;if(i<1){toast('빈 육추장이 없어요. 병아리를 먼저 다른 육추장으로 옮겨 주세요');return}if(i===S.pen)switchPen(0);S.pens.splice(i,1);if(S.pen>i)S.pen--;S.inv.pen=(S.inv.pen|0)+1;if(S.pens.length===1){loadPen(0);S.pens=null;S.pen=0}save();renderNav();toast('빈 육추장을 가방에 넣어 두었어요')}renderInv();return}
  if(k==='incP'&&S.inc&&S.inc.eggs.some(e=>e.st==='in'||e.st==='hatched')){toast('부화기에 알이 있을 땐 바꿀 수 없어요');return}
  if(a==='use'){if((S.inv[k]|0)<=0)return;S.inv[k]--;if(k==='incP')S.fac.inc='premium';else if(k==='broodP'){S.fac.brood='premium';setFloors(4)}else{brSync();S.fac[k]=true;autoTop();if(S.mis)S.mis.list.forEach(m=>{if(m.k==='bwater'&&k==='autoW')hook('bwater');if(m.k==='bfeed'&&k==='autoF')hook('bfeed',3)})}toast(`${DEV[k].n}를 설치했어요`);if(!$('careP').hidden)renderCare()}
  else{if(!devOn(k))return;S.inv[k]++;if(k==='incP')S.fac.inc='basic';else if(k==='broodP'){S.fac.brood='basic';setFloors(2)}else{brSync();S.fac[k]=false}toast(`${DEV[k].n}를 가방에 넣어 두었어요`)}
  click(1.1);save();renderInv();renderHud()}
function openInv(){closePanels();renderInv();$('invP').hidden=false}
/* 온도와 습도: 온도는 가끔 떨어지고, 습도는 날마다 조금씩 마름 */
const hTarget=()=>incDayN()>=CFG.lockDay?CFG.hLock:CFG.hBand;
function hum(){const i=S.inc;return clamp(i.h-(S.day-i.hT)*CFG.hDrop*(S.fac.inc==='premium'?.6:1),20,95)}
function thState(){const i=S.inc,b=hTarget();let t=i.t;if(S.ev)t-=Math.min(3.5,(Date.now()-S.ev.t0)/1000*.04);const h=hum();
  return{t,h,b,tOff:Math.abs(i.t-37.5)>.3,hOff:h<b[0]||h>b[1]}}
function openTh(){if(!S.inc)return;closePanels();renderTh();$('thP').hidden=false;
  if(!S.mis.list.find(m=>m.k==='check'&&misDone(m)))hook('check');const th=thState();if(!th.tOff&&!th.hOff)hook('adj')}
function renderTh(){const th=thState(),b=th.b,pct=(v,a,z)=>clamp((v-a)/(z-a)*100,0,100);
  const g=(lab,v,u,a,z,lo,hi,off,btn)=>`<div class="gau"><b>${lab}</b><span class="${off?'bad':'ok'}">${v}${u}</span><div class="bar"><i class="band" style="left:${pct(lo,a,z)}%;width:${pct(hi,a,z)-pct(lo,a,z)}%"></i><i class="mk" style="left:${pct(parseFloat(v),a,z)}%"></i></div><div class="row">${btn}</div></div>`;
  $('thG').innerHTML=g('온도',th.t.toFixed(1),'℃',35.5,39.5,37.2,37.8,th.tOff,'<button data-th="t-">조금 내리기</button><button data-th="t+">조금 올리기</button>')+
    g('습도',Math.round(th.h),'%',30,85,b[0],b[1],th.hOff,'<button data-th="h-">환기하기</button><button data-th="h+">물 보충</button>');
  $('thM').textContent=S.ev?'부화기에 문제가 생겨서 온도가 떨어지고 있어요. 먼저 고쳐 주세요.':th.tOff||th.hOff?`초록 칸 안으로 맞춰 주세요. 온도 37.2~37.8℃, 습도 ${b[0]}~${b[1]}%`+(incDayN()>=CFG.lockDay?' (마지막 3일은 습도를 높여요)':''):'딱 좋아요! 알들이 포근해해요.'}
function thAdj(k){const i=S.inc;if(!i)return;const was=thState();
  if(k==='t+')i.t=Math.round((i.t+.2)*10)/10;else if(k==='t-')i.t=Math.round((i.t-.2)*10)/10;
  else{const h=hum()+(k==='h+'?CFG.hStep:-CFG.hStep);i.h=clamp(h,20,95);i.hT=S.day;if(k==='h+')fx.push({k:'txt',t:'졸졸',x:IL.win.l+IL.win.w*.9,y:IL.win.t+IL.win.h*.8,vx:0,vy:-20,life:1,max:1})}
  click(k.endsWith('+')?1.3:1);const th=thState();if((was.tOff||was.hOff)&&!th.tOff&&!th.hOff){hook('adj');toast('온도와 습도가 딱 좋아졌어요!')}save();renderTh();renderAlert()}
const misDone=m=>m.c>=MIS[m.k][1],need=()=>S.mis.list.filter(m=>!m.opt);
function hook(k,n=1){if(play||!S||!S.mis)return;const m=S.mis.list.find(m=>m.k===k&&!misDone(m));if(!m)return;m.c=Math.min(MIS[k][1],m.c+n);
  if(misDone(m)){const p=CFG.pt[k]??CFG.mis.pt;addPt(p);addXp(CFG.mis.xp);toast(`할 일 완료: ${MIS[k][0]} +${p}P`);
    if(!m.opt&&need().every(misDone)&&!S.mis.bonus){S.mis.bonus=1;addPt(CFG.mis.bonus);setTimeout(()=>toast(S.mode==='mission'?'오늘 할 일을 다 했어요! 다음 날로 갈 수 있어요':`오늘 할 일을 다 했어요! 보너스 +${CFG.mis.bonus}P`),1800)}}
  save();renderMis()}

/* ---------- 돌발 사건: 정전과 고장 ---------- */
function evMul(){const e=S.inc?S.inc.eggs:[];return 1+((e.length?e.reduce((s,x)=>s+BINFO[x.b].diff,0)/e.length:1)-1)*.25}
function startEvent(type){S.ev={type:type||pick(['outage','broken']),t0:Date.now()};S.evLast=Date.now();save();renderAlert();if(scene==='inc')renderAct();alarm()}
function fixEvent(){const d=(Date.now()-S.ev.t0)/1000,pen=d<=CFG.grace?0:Math.min(CFG.penMax,(d-CFG.grace)/CFG.penFull*CFG.penMax);
  if(S.inc)for(const e of S.inc.eggs)e.hp*=1-pen;S.ev=null;addXp(CFG.fixXp);const fp=pen<.01?CFG.pt.fixFast:pen<.08?CFG.pt.fixOk:0;setTimeout(()=>addPt(fp),300);save();renderAlert();
  toast(pen<.01?'빨리 고쳐서 알들이 무사해요!':pen<.08?'알들이 조금 추웠지만 괜찮아요':'알들이 많이 추웠어요. 다음엔 더 빨리 와 주세요');go('inc')}
function alarm(){if(!AC||muted)return;const t0=AC.currentTime+.02;for(let i=0;i<3;i++){const o=AC.createOscillator(),g=AC.createGain(),t=t0+i*.28;o.type='triangle';o.frequency.setValueAtTime(880,t);o.frequency.setValueAtTime(660,t+.12);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.18,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.24);o.connect(g);g.connect(master);o.start(t);o.stop(t+.26)}}
function click(f=1){if(!AC||muted)return;const t=AC.currentTime+.005,o=AC.createOscillator(),g=AC.createGain();o.type='square';o.frequency.setValueAtTime(900*f,t);o.frequency.exponentialRampToValueAtTime(300*f,t+.05);
  g.gain.setValueAtTime(.08,t);g.gain.exponentialRampToValueAtTime(.0001,t+.07);o.connect(g);g.connect(master);o.start(t);o.stop(t+.08)}

/* =========================================================
   9. 부화기 화면: 알 넣기, 알 돌보기, 부화
   ========================================================= */
let IL=null,eggSprs={},incBg=null,HQ=null,hatchGap=1.5;
function incLayout(){
  const ra=W<H?.78:.62;let w=Math.min(W*.94,660),h=w*ra;const mh=Math.max(160,Math.min(H*.52,H-362));if(h>mh){h=mh;w=h/ra}
  const x=W/2,y=Math.max(230+h/2,Math.min(H*.52,H-132-h/2)),b={l:x-w/2,t:y-h/2,w,h};
  const win={l:b.l+w*.07,t:b.t+h*.12,w:w*.86,h:h*.56},pan={l:b.l+w*.07,t:win.t+win.h+h*.06,w:w*.86,h:h*.19};
  const eu=Math.min(win.w/6*.7,win.h*.34/1.28),pos=[];
  for(let r=0;r<2;r++)for(let c=0;c<6;c++)pos.push({x:win.l+win.w*(c+.5+(r?.0:.0))/6,y:win.t+win.h*(r?.9:.5),s:r?1:.9});
  IL={b,win,pan,eu,pos,disp:{l:pan.l+pan.h*.2,t:pan.t+pan.h*.18,w:Math.min(pan.w*.42,pan.h*3.6),h:pan.h*.64}};
  eggSprs={};buildIncBg();
}
function eggShape(g){g.beginPath();g.moveTo(0,-.64);g.bezierCurveTo(.3,-.64,.5,-.2,.5,.12);g.bezierCurveTo(.5,.44,.28,.64,0,.64);g.bezierCurveTo(-.28,.64,-.5,.44,-.5,.12);g.bezierCurveTo(-.5,-.2,-.3,-.64,0,-.64);g.closePath()}
function eggSpr(col){const k=col;if(eggSprs[k])return eggSprs[k];
  const ks=IL.eu*DPR*1.4,c=mk(1.3,1.5,ks),g=c.g,r=seeded(col.length*7+parseInt(col.slice(1,3),16));c.ks=ks;g.translate(.65,.75);
  let gr=g.createRadialGradient(-.16,-.28,0,0,0,.75);gr.addColorStop(0,mixC(col,'#ffffff',.65));gr.addColorStop(.55,col);gr.addColorStop(1,mixC(col,'#7a4a26',.3));
  g.fillStyle=gr;eggShape(g);g.fill();g.save();eggShape(g);g.clip();
  for(let i=0;i<7;i++){const x=(r()-.5)*.8,y=(r()-.5)*1.1,b=g.createRadialGradient(x,y,0,x,y,.25+r()*.2);b.addColorStop(0,r()<.5?mixC(col,'#ffffff',.5):mixC(col,'#8a5a30',.25));b.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=.25;g.fillStyle=b;g.fillRect(-.7,-.8,1.4,1.6)}
  g.globalAlpha=1;for(let i=0;i<70;i++){g.fillStyle=mixC(col,'#5a3418',.35+r()*.3);g.globalAlpha=.12+r()*.25;g.beginPath();g.arc((r()-.5)*.9,(r()-.5)*1.2,.006+r()*.014,0,TAU);g.fill()}
  g.restore();g.globalAlpha=.35;g.strokeStyle=mixC(col,'#5a3418',.5);g.lineWidth=.02;eggShape(g);g.stroke();
  g.globalAlpha=.55;g.fillStyle='#fff';g.beginPath();g.ellipse(-.2,-.32,.07,.15,-.4,0,TAU);g.fill();g.globalAlpha=1;
  return eggSprs[k]=c}
function zig(top){ctx.beginPath();const ys=-.14;ctx.moveTo(-.7,top?-.9:.9);ctx.lineTo(-.7,ys);for(let i=0;i<=8;i++)ctx.lineTo(-.56+i*.14,ys+(i%2?-.08:.06));ctx.lineTo(.7,ys);ctx.lineTo(.7,top?-.9:.9);ctx.closePath()}
/* 알 하나: 바닥 (x,y), 폭 u. part: 'top'|'bot'은 깨진 조각, crack 0~1은 금 */
function drawEgg(col,x,y,u,rot,o={}){
  ctx.fillStyle='rgba(95,52,22,.22)';ctx.beginPath();ctx.ellipse(x,y,u*.45,u*.11,0,0,TAU);ctx.fill();
  ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.scale(u,u);ctx.translate(0,-.64);if(o.a!=null)ctx.globalAlpha=o.a;
  if(o.part){ctx.save();zig(o.part==='top');ctx.clip()}
  blit(eggSpr(col),0,0);
  if(o.part){ctx.restore();ctx.strokeStyle='rgba(120,80,45,.55)';ctx.lineWidth=.025;ctx.beginPath();const ys=-.14;for(let i=0;i<=8;i++){const px=-.56+i*.14,py=ys+(i%2?-.08:.06);i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke()}
  if(o.crack>0){ctx.strokeStyle='rgba(110,70,40,.75)';ctx.lineWidth=.028;ctx.lineJoin='round';ctx.beginPath();const n=Math.ceil(o.crack*8),ys=-.14;
    for(let i=0;i<=n;i++){const px=-.56+i*.14,py=ys+(i%2?-.08:.06);i?ctx.lineTo(px,py):ctx.moveTo(px,py)}ctx.stroke()}
  ctx.restore();ctx.globalAlpha=1}
function buildIncBg(){
  incBg=mk(W,H,DPR);const g=incBg.g,{b,win,pan}=IL,r=seeded(21);
  let gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#f8e6c8');gr.addColorStop(1,'#ecd0a6');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.strokeStyle='rgba(176,122,72,.12)';for(let x=0;x<W;x+=26){g.lineWidth=1;g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}
  const ty=b.t+b.h*.93;gr=g.createLinearGradient(0,ty,0,H);gr.addColorStop(0,'#d39a62');gr.addColorStop(.06,'#b77c47');gr.addColorStop(1,'#8a5734');g.fillStyle=gr;g.fillRect(0,ty,W,H-ty);
  g.fillStyle='rgba(255,236,205,.55)';g.fillRect(0,ty,W,2);g.strokeStyle='rgba(90,50,25,.18)';for(let i=0;i<14;i++){const y=ty+8+r()*(H-ty);g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(W*.3,y+r()*6-3,W*.7,y+r()*6-3,W,y);g.stroke()}
  // 부화 일지 공책
  const nx=Math.max(8,b.l-b.w*.02),ny=ty+12;if(H-ny>60){g.save();g.translate(nx+40,ny+30);g.rotate(-.12);g.fillStyle='#fffaf0';g.shadowColor='rgba(60,30,10,.25)';g.shadowBlur=6;g.fillRect(-42,-26,84,56);g.shadowColor='transparent';
    g.fillStyle='#7cc2b9';g.fillRect(-42,-26,8,56);g.strokeStyle='rgba(120,160,200,.5)';for(let i=0;i<5;i++){g.beginPath();g.moveTo(-28,-14+i*9);g.lineTo(36,-14+i*9);g.stroke()}
    g.fillStyle='#7a4a2a';g.font='12px Jua,sans-serif';g.fillText('부화 일지',-24,-16);g.restore()}
  // 부화기 몸통
  g.save();g.shadowColor='rgba(70,35,12,.35)';g.shadowBlur=24;g.shadowOffsetY=10;gr=g.createLinearGradient(0,b.t,0,b.t+b.h);gr.addColorStop(0,'#fffaf1');gr.addColorStop(1,'#efdcbf');g.fillStyle=gr;rr(g,b.l,b.t,b.w,b.h,b.h*.12);g.fill();g.restore();
  g.strokeStyle='#d8b88c';g.lineWidth=2;rr(g,b.l+1,b.t+1,b.w-2,b.h-2,b.h*.12);g.stroke();
  g.fillStyle='#c98f58';for(const s of[-1,1]){rr(g,b.l+b.w/2+s*b.w*.36-12,b.t+b.h-4,24,10,4);g.fill()}
  g.fillStyle='#e9cfa6';rr(g,b.l+b.w*.4,b.t-b.h*.035,b.w*.2,b.h*.06,b.h*.03);g.fill();
  g.fillStyle='#8a5530';g.font=`${Math.max(12,b.h*.055)}px Jua,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('경태네 부화기',b.l+b.w/2,b.t+b.h*.065);
  g.fillStyle='#f3e1c3';rr(g,pan.l,pan.t,pan.w,pan.h,pan.h*.25);g.fill();g.strokeStyle='#dcbf95';g.lineWidth=1.5;g.stroke();
  g.fillStyle='rgba(80,40,15,.15)';rr(g,win.l-4,win.t-4,win.w+8,win.h+8,win.h*.14);g.fill();
}
function drawInc(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.drawImage(incBg,0,0,W,H);
  const {win,pan,eu,pos,disp}=IL,ev=S&&S.ev,now=Date.now(),inc=S&&S.inc;
  ctx.save();rr(ctx,win.l,win.t,win.w,win.h,win.h*.12);ctx.clip();
  const fl=ev&&ev.type==='broken'?.75+.25*Math.sin(T*23)*Math.sin(T*7):1;
  let gr=ctx.createRadialGradient(win.l+win.w/2,win.t,win.h*.1,win.l+win.w/2,win.t+win.h*.4,win.w*.7);gr.addColorStop(0,'#ffe9b0');gr.addColorStop(1,'#f3a65e');ctx.fillStyle=gr;ctx.fillRect(win.l,win.t,win.w,win.h);
  ctx.fillStyle='#e9c48e';rr(ctx,win.l+win.w*.02,win.t+win.h*.5-eu*.06,win.w*.96,win.h*.06,6);ctx.fill();
  ctx.fillStyle='#e2b47b';ctx.fillRect(win.l,win.t+win.h*.9-eu*.05,win.w,win.h*.2);
  ctx.fillStyle='rgba(150,95,50,.25)';for(let i=0;i<24;i++){ctx.beginPath();ctx.arc(win.l+win.w*(i+.5)/24,win.t+win.h*.96,2,0,TAU);ctx.fill()}
  // 알과 병아리
  if(inc){const order=[...inc.eggs.keys()].sort((a,b)=>pos[a].y-pos[b].y);
    for(const i of order){const e=inc.eggs[i],p=pos[i];if(!p||e.st==='out')continue;const u=eu*p.s,col=BINFO[e.b].shell;
      const h=HQ&&HQ.i===i?HQ:null,c=incChicks.find(c=>c.ei===i);
      if(e.st==='hatched'&&(!h||h.t>1.9)){const tt=h?Math.min(1,(h.t-1.9)/.45):1,side=i%2?-1:1;
        drawEgg(col,p.x+side*u*.85*tt,p.y-u*Math.sin(tt*Math.PI)*.9,u*.95,side*2.3*tt,{part:'top'});
        if(c)drawChick(c);drawEgg(col,p.x,p.y,u,0,{part:'bot'})}
      else{let rot=0,crack=0;if(h){rot=Math.sin(h.t*22)*.13*Math.min(1,h.t/.5)*((h.t%.9)<.6?1:.15);crack=clamp((h.t-.5)/1.2,0,1)}
        else if(e.st==='in'){e.wb=Math.max(0,(e.wb||0)-.016);rot=Math.sin(T*18+i)*.12*e.wb;if(incDayN()>=19&&Math.random()<.002)e.wb=1}
        drawEgg(col,p.x,p.y,u,rot,{crack,a:e.st==='dud'?.55:1});
        if(!h){const t=BINFO[e.b].short;ctx.font=`${Math.max(9,u*.36)}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';const tw=ctx.measureText(t).width+6,ly=p.y+u*.92;ctx.fillStyle='rgba(255,250,238,.82)';rr(ctx,p.x-tw/2,ly-u*.22,tw,u*.44,u*.2);ctx.fill();ctx.fillStyle='#7a4a2a';ctx.fillText(t,p.x,ly+.5)}}}}
  if(ev&&ev.type==='outage'){ctx.fillStyle='rgba(22,28,60,.6)';ctx.fillRect(win.l,win.t,win.w,win.h)}
  else if(fl<1){ctx.fillStyle=`rgba(40,30,40,${(1-fl)*.8})`;ctx.fillRect(win.l,win.t,win.w,win.h)}
  ctx.restore();
  // 유리
  gr=ctx.createLinearGradient(win.l,win.t,win.l+win.w,win.t+win.h);gr.addColorStop(0,'rgba(255,255,255,.28)');gr.addColorStop(.35,'rgba(255,255,255,.05)');gr.addColorStop(.6,'rgba(255,255,255,.16)');gr.addColorStop(1,'rgba(255,255,255,.02)');
  ctx.fillStyle=gr;rr(ctx,win.l,win.t,win.w,win.h,win.h*.12);ctx.fill();ctx.strokeStyle='#cfa877';ctx.lineWidth=3;ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,.6)';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(win.l+win.w*.06,win.t+win.h*.3);ctx.lineTo(win.l+win.w*.14,win.t+win.h*.1);ctx.stroke();
  // 화면판: 온도, 습도, 21일 달력
  const blink=Math.sin(T*8)>0;ctx.fillStyle=ev&&ev.type==='outage'?'#151a17':'#24382b';rr(ctx,disp.l,disp.t,disp.w,disp.h,6);ctx.fill();
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`${disp.h*.5}px Jua,sans-serif`;
  const th=inc?thState():{t:37.5,h:55},tC=th.t+Math.sin(T*.4)*.05,warnOn=CFG.incAlert[S.fac.inc]&&inc&&(th.tOff||th.hOff);
  if(!ev){ctx.fillStyle=warnOn&&blink?'#ffcf6a':'#a6f2a0';ctx.fillText(`${tC.toFixed(1)}℃  ${Math.round(th.h)}%`,disp.l+disp.w/2,disp.t+disp.h*.54)}
  else if(ev.type==='broken'){ctx.fillStyle=blink?'#ff7a6a':'#7a2f28';ctx.fillText(`ERR  ${tC.toFixed(1)}℃`,disp.l+disp.w/2,disp.t+disp.h*.54)}
  else{ctx.fillStyle=blink?'rgba(255,120,100,.6)':'rgba(255,120,100,.15)';ctx.fillText('정전',disp.l+disp.w/2,disp.t+disp.h*.54)}
  ctx.fillStyle=ev?(blink?'#ff5a4a':'#7a2f28'):'#6fe07a';ctx.beginPath();ctx.arc(disp.l+disp.w+pan.h*.3,disp.t+disp.h/2,pan.h*.1,0,TAU);ctx.fill();
  const cx0=disp.l+disp.w+pan.h*.65,cw=pan.l+pan.w-cx0-pan.h*.2,n=incDayN(),dr=Math.min(cw/7/2*.62,pan.h/3/2*.62);
  for(let d=0;d<21;d++){const cx=cx0+cw*((d%7)+.5)/7,cy=pan.t+pan.h*((d/7|0)+.5)/3,done=inc&&d<n-1,cur=inc&&d===n-1;
    ctx.fillStyle=done?'#f2a64a':cur?(blink?'#ffcf6a':'#f2a64a'):'rgba(160,110,60,.22)';ctx.beginPath();ctx.arc(cx,cy,dr*(cur?1.15:1),0,TAU);ctx.fill()}
  drawFx();
}
function incUpdate(dt){
  for(const c of incChicks)c.update(dt);
  const inc=S&&S.inc;if(!inc)return;
  if(HQ){HQ.t+=dt;if(HQ.t>1.9&&!HQ.pop){HQ.pop=1;const c=incChicks.find(c=>c.ei===HQ.i);if(c){c.chirp(1);fx.push({k:'name',c,life:2.6,max:2.6})}click(.7)}
    if(HQ.t>3.4){const e=inc.eggs[HQ.i];HQ=null;renderAct();renderAlert();if(e&&e.cd)nameDlg(e.cd,true)}return}
  if(S.ev||!$('dlg').hidden)return;
  /* 어느 알이 먼저 깨질지 랜덤, 사이 간격도 조금씩 달라요. 다 끝나면 몇 마리인지 알려 줘요 */
  if(hatchGap>0){hatchGap-=dt;return}
  const ready=inc.eggs.map((e,i)=>i).filter(i=>{const e=inc.eggs[i];return e.st==='in'&&eggDay()+1>=CFG.hatchDay+(e.off||0)});
  if(!ready.length){if(!inc.ann&&inc.eggs.some(e=>e.st==='hatched')&&!inc.eggs.some(e=>e.st==='in')){inc.ann=1;save();const n=inc.eggs.filter(e=>e.st==='hatched').length,dud=inc.eggs.filter(e=>e.st==='dud').length;
    setTimeout(()=>{dlg(`<b>부화가 끝났어요!</b><br>병아리 <b>${n}마리</b>가 태어났어요${dud?`<br><small>깨어나지 못한 알 ${dud}개</small>`:''}`,[['조금 더 볼래요'],['육추장으로 옮기기',()=>moveToBrooder()]]);click(1.6)},500)}return}
  const due=ready[Math.floor(Math.random()*ready.length)];hatchGap=rnd(1.4,3.8);const e=inc.eggs[due],ok=e.fert&&e.dd==null&&Math.random()<CFG.incPerf[S.fac.inc]*e.hp*(1-(BINFO[e.b].diff-1)*CFG.diffK);
  if(!ok){e.st='dud';save();renderAct();return}
  e.st='hatched';e.cd=newChickData(e.b);{const p=IL.pos[due];setTimeout(()=>addPt(CFG.pt.hatch,p.x,p.y-IL.eu*1.6),2000)}save();const c=mkIncChick(e.cd,due);c.a.wet=2.2;HQ={i:due,t:0};
}
function newChickData(b){const used=new Set([...S.chicks.map(d=>d.name),...S.inc.eggs.filter(e=>e.cd).map(e=>e.cd.name)]);
  let name=pick(NAMES.filter(n=>!used.has(n)));if(!name)name=pick(NAMES)+(S.nid%9+2);
  const bs=(BREEDS[b]&&BREEDS[b].size)||1;return{id:S.nid++,name,breed:BREEDS[b]?b:'tojong',variant:b==='tojong'||!BREEDS[b]?(Math.random()<.5?'yellow':pick(['stripe','cream'])):'a',size:rnd(.88,1.05)*bs,speed:rnd(.85,1.2),curious:rnd(.3,.95),
    sleepy:rnd(.3,.9),social:rnd(.3,.95),flappy:rnd(.3,.9),pitch:rnd(.95,1.18),born:S.day,love:0}}
function mkIncChick(d,i){const c=new Chick(d,40+i);c.d=d;buildSprites(c);const p=IL.pos[i],u=IL.eu*p.s;
  c.x=p.x;c.y=p.y-u*.16;c.ei=i;c.dsT=u*.6/c.k;c.ds=c.dsT;c.face=i%2?.6:-.6;c.setAct({type:'stay',wet:0});incChicks.push(c);return c}
function rebuildIncChicks(){incChicks=[];if(!S||!S.inc)return;S.inc.eggs.forEach((e,i)=>{if(e.st==='hatched'&&e.cd)mkIncChick(e.cd,i)})}
function eggStock(){return Object.keys(S.inv).filter(k=>k.startsWith('egg_')&&S.inv[k]>0).map(k=>k.slice(4))}
function setEggs(){const st=eggStock();if(!st.length)return;const list=[];for(const id of st)while(list.length<12&&S.inv['egg_'+id]>0){S.inv['egg_'+id]--;list.push(id)}
  const n=list.length,b=list[0];let f=CFG.fert;
  if(S.luck>=100){f+=CFG.luckFert;S.luck=0;setTimeout(()=>toast('행운 게이지가 가득! 이번 알은 유정란이 많을 거예요'),1500)}
  S.inc={start:Math.floor(S.day*1000)/1000,t:37.5,h:56,hT:S.day,eggs:list.map((b,i)=>{const fe=Math.random()<f;return{b,fert:fe,hp:1,st:'in',sd:i*97+((S.nid*31+S.stat.set)%997),dd:fe&&Math.random()<CFG.early?3+(Math.random()*6|0):null,off:S.mode==='mission'?0:rnd(-.35,.35)}})};
  S.stat.set+=n;S.stat.fert+=S.inc.eggs.filter(e=>e.fert).length;
  save();hook('set');if(S.mis){const keep=S.mis.list.filter(m=>misPlace(m.k)==='br'||(m.k==='set'&&misDone(m)));S.mis.list=[...keep,{k:'check',c:0},{k:'adj',c:0},{k:'cand',c:0},...(DIARY_DAYS.includes(1)?[{k:'diary',c:0,opt:1}]:[])];renderMis()}else newMissions();incChicks=[];toast(`${new Set(list).size>1?'여러 품종':BINFO[b].name} 알 ${n}개를 넣었어요. 따뜻하게 품어 줄게요`);renderAct();renderMis()}
function moveToBrooder(){const inc=S.inc,ds=inc.eggs.filter(e=>e.st==='hatched'&&e.cd).map(e=>e.cd);brSync();if(!S.chicks.length)S.br={w:100,f:100,dirt:0,t:S.day};
  for(const d of ds){S.chicks.push(d);const c=new Chick(d,chicks.length);buildSprites(c);chicks.push(c);c.x=clamp(warm.x+rnd(-3,3)*R,F.l+R,F.r-R);c.y=clamp(warm.y+rnd(-1.5,1.5)*R,F.t+R,F.b);
    c.setAct({type:'joy',dur:1.4});c.jump(.3);fx.push({k:'name',c,life:2.4,max:2.4})}
  S.stat.hatched+=ds.length;addXp(ds.length*CFG.hatchXp);S.inc=null;incChicks=[];save();renderLove();if(S.mis){S.mis.list=S.mis.list.filter(m=>!['check','adj','cand','diary','set'].includes(m.k)||misDone(m));renderMis()}if(ds.length&&S.mis&&!S.mis.list.some(m=>m.k==='bwater')){S.mis.list.push({k:'bfeed',c:S.fac.autoF?3:0},{k:'bpad',c:0},{k:'bwater',c:S.fac.autoW?1:0},{k:'btemp',c:0});renderMis()}
  go('brooder');toast(ds.length?`병아리 ${ds.length}마리가 육추장에 왔어요!`:'부화기를 비웠어요');}
function incTap(x,y){
  const inc=S.inc;if(!inc)return;
  for(const c of incChicks)if(inChick(c,x,y,1.3)){c.jump(.22);c.flap=.45;c.chirp(0);addLove(c);return}
  const {pos,eu,disp}=IL;
  if(x>disp.l&&x<disp.l+disp.w&&y>disp.t&&y<disp.t+disp.h){click(1.4);openTh();return}
  for(let i=inc.eggs.length-1;i>=0;i--){const e=inc.eggs[i],p=pos[i],u=eu*p.s;if(e.st!=='in'||!p)continue;
    if(Math.abs(x-p.x)<u*.55&&y<p.y+u*.1&&y>p.y-u*1.35){e.wb=1;const d=incDayN();
      fx.push({k:'txt',t:d>=19&&e.fert&&e.dd==null?'삐…':'톡',x:p.x,y:p.y-u*1.5,vx:0,vy:-20,life:1.1,max:1.1});
      if(d>=19&&e.fert&&e.dd==null)peep(1.25,2);else click(.6);return}}
}

/* ---------- 검란: 불빛에 비춰 유정란, 무정란 가리기 ---------- */
let CD=null;
/* 검란할 때 보이는 모습: kind 'fert'(자라는 알) | 'inf'(무정란) | 'dead'(멈춘 알), day=실제 날, gd=자란 날 */
function candleArt(g,x,y,u,kind,day,gd,seed){const r=seeded(seed+7),ac=.1+day*.0065,ab=-.64+ac*1.35;
  g.save();g.translate(x,y);g.scale(u,u);g.translate(0,-.64);g.save();eggShape(g);g.clip();
  let gr=g.createRadialGradient(0,.25,0,0,0,.8);gr.addColorStop(0,'#ffe9a0');gr.addColorStop(.6,'#f6a247');gr.addColorStop(1,'#a8501f');g.fillStyle=gr;g.fillRect(-.6,-.7,1.2,1.4);
  const yx=-.02+r()*.04;g.fillStyle='rgba(190,95,25,.2)';g.beginPath();g.arc(yx,.03,.22,0,TAU);g.fill();
  const ex=-.04+r()*.08,ey=-.1+r()*.06;g.lineCap='round';
  if(kind!=='inf'){
    if(gd<=2){g.strokeStyle='rgba(255,250,225,.35)';g.lineWidth=.015;g.beginPath();g.arc(ex,ey,.05+gd*.02,0,TAU);g.stroke()}
    if(kind==='dead'&&gd>=2){g.strokeStyle='rgba(150,25,15,.7)';g.lineWidth=.03;g.beginPath();g.ellipse(ex,ey+.03,.1+gd*.018,.08+gd*.015,r()*.5,0,TAU);g.stroke();
      g.lineWidth=.012;for(let k=0;k<3;k++){const a=r()*TAU;g.beginPath();g.moveTo(ex+Math.cos(a)*.06,ey+Math.sin(a)*.06);g.lineTo(ex+Math.cos(a)*.18,ey+Math.sin(a)*.16);g.stroke()}}
    else if(kind==='fert'&&gd>=3){const L=Math.min(.36,.06+(gd-2)*.045),va=(gd>14?Math.max(0,(18-gd)/4):1)*.6;g.strokeStyle=`rgba(140,30,20,${va})`;
      const br=(x0,y0,a,l,w,dp)=>{const x1=x0+Math.cos(a)*l,y1=y0+Math.sin(a)*l;g.lineWidth=w;g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2+(r()-.5)*l*.5,(y0+y1)/2+(r()-.5)*l*.5,x1,y1);g.stroke();
        if(dp>0){br(x1,y1,a+.3+r()*.5,l*.62,w*.7,dp-1);br(x1,y1,a-.3-r()*.5,l*.62,w*.7,dp-1)}};
      for(let k=0;k<6;k++)br(ex,ey,k/6*TAU+r()*.6,L*(.7+r()*.4),.028,3);
      if(gd<9){const sr=.025+gd*.009;gr=g.createRadialGradient(ex,ey,0,ex,ey,sr*1.6);gr.addColorStop(0,'rgba(90,15,10,.95)');gr.addColorStop(1,'rgba(110,25,15,0)');g.fillStyle=gr;g.beginPath();g.arc(ex,ey,sr*1.6,0,TAU);g.fill()}
      if(gd>=5&&gd<12){g.fillStyle='rgba(15,5,5,.9)';g.beginPath();g.arc(ex+.03,ey-.02,.018+(gd-5)*.005,0,TAU);g.fill()}
      if(gd>=7){const m=.12+(gd-7)*.04;gr=g.createRadialGradient(0,.12,0,0,.12,m);gr.addColorStop(0,'rgba(55,14,8,.95)');gr.addColorStop(.75,'rgba(70,18,10,.8)');gr.addColorStop(1,'rgba(80,20,10,0)');g.fillStyle=gr;g.beginPath();g.arc(0,.12,m,0,TAU);g.fill()}
      if(gd>=17){gr=g.createLinearGradient(0,ab,0,ab+.14);gr.addColorStop(0,'rgba(50,12,6,0)');gr.addColorStop(1,'rgba(50,12,6,.9)');g.fillStyle=gr;g.fillRect(-.6,ab,1.2,1.4)}
      if(gd>=19){g.fillStyle='rgba(40,10,5,.85)';g.beginPath();g.moveTo(.02,ab+.05);g.lineTo(.09,ab-.07);g.lineTo(.13,ab+.04);g.fill()}}}
  g.fillStyle='rgba(255,247,215,.6)';g.beginPath();g.ellipse(0,-.64,.44,ac*1.35,0,0,TAU);g.fill();
  g.strokeStyle='rgba(160,90,40,.35)';g.lineWidth=.012;g.beginPath();g.ellipse(0,-.64,.44,ac*1.35,0,0,Math.PI);g.stroke();
  g.restore();g.strokeStyle='rgba(255,220,160,.5)';g.lineWidth=.012;eggShape(g);g.stroke();g.restore()}
/* 실제 알 속 모습(비교 자료용 그림) */
function insideArt(g,x,y,u,kind,d){const ac=.1+d*.0065,ab=-.64+ac*1.35;
  g.save();g.translate(x,y);g.scale(u,u);g.translate(0,-.64);g.fillStyle='#f6ead6';eggShape(g);g.fill();g.save();eggShape(g);g.clip();
  g.fillStyle='#fdf9ef';g.fillRect(-.6,-.7,1.2,1.4);g.fillStyle='#ffffff';g.beginPath();g.ellipse(0,-.64,.44,ac*1.35,0,0,TAU);g.fill();
  g.strokeStyle='rgba(170,140,100,.5)';g.lineWidth=.01;g.beginPath();g.ellipse(0,-.64,.44,ac*1.35,0,0,Math.PI);g.stroke();
  const live=kind==='fert',yr=!live||d<13?.27:Math.max(.08,.27-(d-13)*.025),yy=live&&d>=15?.32:.08;
  let gr=g.createRadialGradient(-.06,yy-.06,0,0,yy,yr);gr.addColorStop(0,'#ffe07a');gr.addColorStop(1,'#eaa52c');g.fillStyle=gr;g.beginPath();g.arc(0,yy,yr,0,TAU);g.fill();
  g.lineCap='round';
  if(kind==='dead'){g.strokeStyle='rgba(170,40,30,.6)';g.lineWidth=.02;g.beginPath();g.arc(0,.04,.16,0,TAU);g.stroke()}
  if(live){
    if(d>=2&&d<=16){g.strokeStyle='rgba(205,60,50,.6)';g.lineWidth=.012;const r=seeded(4);for(let k=0;k<Math.min(10,2+d);k++){const a=k/10*TAU+r(),l=Math.min(.25,.05+d*.02);g.beginPath();g.moveTo(0,-.02);g.quadraticCurveTo(Math.cos(a)*l*.6+(r()-.5)*.06,-.02+Math.sin(a)*l*.6,Math.cos(a)*l,-.02+Math.sin(a)*l*.9);g.stroke()}}
    if(d<=1){g.strokeStyle='#fffdf5';g.lineWidth=.022;g.beginPath();g.arc(0,-.04,.05,0,TAU);g.stroke()}
    else if(d<=6){g.strokeStyle='#ec9a92';g.lineWidth=.03+.006*d;const ra=.03+.012*d;g.beginPath();g.arc(0,-.04,ra,.35*Math.PI,1.75*Math.PI);g.stroke();
      const hx=Math.cos(1.75*Math.PI)*ra,hy=-.04+Math.sin(1.75*Math.PI)*ra;g.fillStyle='#ec9a92';g.beginPath();g.arc(hx,hy,.02+.008*d,0,TAU);g.fill();
      if(d>=4){g.fillStyle='#2a1410';g.beginPath();g.arc(hx+.008,hy,.008+.003*d,0,TAU);g.fill()}}
    else if(d<=12){const s=.08+(d-7)*.022,c=mixC('#ec9a92','#f2c0a0',(d-7)/5);g.fillStyle=c;g.beginPath();g.ellipse(.02,0,s,s*.8,.3,0,TAU);g.fill();
      g.beginPath();g.arc(-s*.65,-s*.65,s*.62,0,TAU);g.fill();g.fillStyle='#24120c';g.beginPath();g.arc(-s*.75,-s*.7,s*.26,0,TAU);g.fill();
      g.fillStyle='#e8a15a';g.beginPath();g.moveTo(-s*1.2,-s*.6);g.lineTo(-s*1.45,-s*.45);g.lineTo(-s*1.15,-s*.4);g.fill();
      g.strokeStyle=c;g.lineWidth=.02;g.beginPath();g.moveTo(s*.4,s*.5);g.lineTo(s*.55,s*1.05);g.moveTo(0,s*.6);g.lineTo(-.02,s*1.1);g.stroke();
      if(d>=10){g.fillStyle='rgba(240,200,120,.8)';for(let k=0;k<10;k++){g.beginPath();g.arc(.02+Math.cos(k)*s*.6,Math.sin(k*1.7)*s*.5,.008,0,TAU);g.fill()}}}
    else{const t=clamp((d-13)/5,0,1),s=Math.min(.44,.22+(d-13)*.035),c=mixC('#f0b8a0','#f8d777',t),by=d>=18?.08:.06;
      g.fillStyle=c;g.beginPath();g.ellipse(0,by,s,s*.92,0,0,TAU);g.fill();
      const hx=d>=18?s*.2:-s*.55,hy=d>=18?Math.max(ab+s*.42,by-s*.85):by-s*.55,hr=s*.5;g.beginPath();g.arc(hx,hy,hr,0,TAU);g.fill();
      g.strokeStyle='rgba(200,140,60,.5)';g.lineWidth=.012;for(let k=0;k<14;k++){const a=k*.45;g.beginPath();g.moveTo(Math.cos(a)*s*.8,by+Math.sin(a)*s*.75);g.lineTo(Math.cos(a)*s*.95,by+Math.sin(a)*s*.88);g.stroke()}
      g.strokeStyle='#4a2a1a';g.lineWidth=.016;g.beginPath();g.arc(hx-hr*.15,hy,hr*.28,.1*Math.PI,.9*Math.PI);g.stroke();
      g.fillStyle='#ef9a3c';g.beginPath();if(d>=19){g.moveTo(hx+hr*.3,hy-hr*.5);g.lineTo(hx+hr*.55,hy-hr*1.15);g.lineTo(hx+hr*.75,hy-hr*.4)}else{g.moveTo(hx-hr*.9,hy);g.lineTo(hx-hr*1.35,hy+hr*.15);g.lineTo(hx-hr*.85,hy+hr*.35)}g.fill()}}
  g.restore();g.strokeStyle='rgba(150,110,70,.5)';g.lineWidth=.015;eggShape(g);g.stroke();g.restore()}
function eggKind(e,d){return!e.fert?['inf',d]:e.dd!=null&&d>e.dd?['dead',e.dd]:['fert',d]}
function startCandle(){const d=incDayN();if(d>CFG.lockDay){toast('마지막 3일은 알을 건드리지 않아요');return}
  const idx=S.inc.eggs.map((e,i)=>e.st==='in'?i:-1).filter(i=>i>=0);if(!idx.length)return;CD={idx,k:0,out:0,flip:0};closePanels();go('candle')}
function candleAns(keep){const i=CD.idx[CD.k],e=S.inc.eggs[i],d=incDayN(),[kind]=eggKind(e,d);e.lc=d;S.stat.cand++;
  if(keep===(kind==='fert'))S.stat.candOk++;click(keep?1.2:.8);
  if(!keep){e.st='out';CD.out++;if(kind==='fert')toast('앗, 자라고 있던 알이었어요…');
    else{S.luck=Math.min(100,S.luck+CFG.luckPer);addPt(CFG.pt.candOk);toast(kind==='inf'?`무정란이었어요. 행운 게이지 +${CFG.luckPer}%`:`자라다 멈춘 알이었어요. 잘 꺼냈어요! 행운 +${CFG.luckPer}%`)}}
  save();CD.k++;CD.flip=0;if(CD.k>=CD.idx.length)endCandle(true);else renderAct()}
function endCandle(all){if(all){hook('cand');if(S.inc.cxp!==Math.floor(S.day)){S.inc.cxp=Math.floor(S.day);addXp(CFG.candXp)}
  setTimeout(()=>toast(`오늘 검란 끝! 알 ${CD?CD.idx.length-CD.out:0}개가 부화기에 있어요`),CD&&CD.out?2600:0)}
  save();go('inc');CD=null;renderAct()}
function drawCandle(){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#1c130f';ctx.fillRect(0,0,W,H);
  if(!CD||CD.k>=CD.idx.length)return;const i=CD.idx[CD.k],e=S.inc.eggs[i],d=incDayN(),u=Math.min(W*.46,(H-382)/1.8,300),x=W/2,y=Math.min(H-140-u*.38,Math.max(242+u*1.42,H*.47+u*.45));
  CD.flip=Math.min(1,(CD.flip||0)+.06);const sl=(1-CD.flip)*(1-CD.flip)*W*.6;
  let gr=ctx.createRadialGradient(x,y+u*.1,0,x,y,u*1.4);gr.addColorStop(0,'rgba(255,200,110,.55)');gr.addColorStop(1,'rgba(255,200,110,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#3a2a20';rr(ctx,x-u*.32,y+u*.02,u*.64,u*.36,u*.08);ctx.fill();ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.ellipse(x,y+u*.03,u*.2,u*.05,0,0,TAU);ctx.fill();
  const [kind,gd]=eggKind(e,d);candleArt(ctx,x+sl,y,u,kind,d,gd,e.sd||i*97);
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f6e6cc';ctx.font='18px Jua,sans-serif';
  const ty=Math.max(236,y-u*1.42);ctx.fillText(`${i+1}번 알 · 부화 ${d}일째 · ${CD.k+1}/${CD.idx.length}`,x,ty);
  if(e.lc&&e.lc<d){const tu=Math.min(u*.3,70),tx=Math.max(tu*.7,x-u*.9),tyy=y-u*.25;const [k2,g2]=eggKind(e,e.lc);candleArt(ctx,tx,tyy,tu,k2,e.lc,g2,e.sd||i*97);
    ctx.font='13px Jua,sans-serif';ctx.fillStyle='#d9c2a0';ctx.fillText(`지난번 ${e.lc}일째`,tx,tyy+16);
    if(kind!=='inf'){ctx.font='15px Jua,sans-serif';ctx.fillStyle=kind==='dead'?'#ffb0a0':'#cfe8b0';ctx.fillText(kind==='dead'&&g2===gd?'지난번이랑 똑같아 보여요…':kind==='dead'?'지난번보다 안 자란 것 같아요':'지난번보다 자랐어요',x,ty+24)}}
}
function openRef(){closePanels();const rows=[...CANDLE_REF.map(([d,t,s])=>['fert',d,t,s]),...CANDLE_SPECIAL.map(([k,t,s])=>[k,12,t,s])];
  $('refL').innerHTML=rows.map((r,j)=>`<li class="rf"><canvas data-j="${j}"></canvas><canvas data-j="${j}" data-in="1"></canvas><div><b>${esc(r[2])}</b><small>${esc(r[3])}</small></div></li>`).join('');
  $('refP').hidden=false;const dpr=DPR;
  for(const c of $('refL').querySelectorAll('canvas')){const r=rows[+c.dataset.j],w=c.clientWidth||72,h=c.clientHeight||92;c.width=w*dpr;c.height=h*dpr;const g=c.getContext('2d');g.scale(dpr,dpr);
    if(c.dataset.in)insideArt(g,w/2,h-6,w*.8,r[0],r[1]);else{g.fillStyle='#1c130f';rr(g,0,0,w,h,10);g.fill();candleArt(g,w/2,h-6,w*.8,r[0],r[1],r[0]==='dead'?5:r[1],53)}}}

/* ---------- 미니게임: 부화기 수리(나사 조이기), 정전 대비(손 발전기 돌리기) ---------- */
let MG=null;
/* 고치기 미니게임 5가지 중 하나: 나사 조이기·발전기 돌리기·전선 잇기·불빛 순서 기억·톱니바퀴 맞추기 */
const WCOL=['#e0504a','#3a7fd8','#f2c230','#4fb35a','#a060d0'];
function startFix(){if(!S.ev)return;const k=pick(S.ev.type==='broken'?['fix','wire','gear']:['crank','simon','wire']);
  if(k==='fix')MG={k,sc:[0,0,0,0].map(()=>({n:0,a:rnd(TAU),w:0}))};else if(k==='crank')MG={k,p:0,a:0,v:0};
  else if(k==='wire'){const n=4,r=[...Array(n).keys()].sort(()=>Math.random()-.5);MG={k,n,R:r,done:Array(n).fill(false),drag:null}}
  else if(k==='simon'){MG={k,seq:Array.from({length:4},()=>Math.floor(Math.random()*4)),i:0,show:1,t:-.6,lit:-1,lt:0}}
  else MG={k,g:[0,0,0].map(()=>1+Math.floor(Math.random()*3)),a:[0,0,0],fan:0,ok:0};go('fix')}
function mgGeom(){const s=Math.min(W*.8,(H-370)/.95,420),x=W/2,y=Math.max(236+s*.5,Math.min(H*.5,H-130-s*.45));return{s,x,y}}
function drawMG(dt){
  ctx.setTransform(DPR,0,0,DPR,0,0);ctx.fillStyle='#3b2a22';ctx.fillRect(0,0,W,H);const {s,x,y}=mgGeom();if(!MG)return;
  if(MG.k==='fix'){ctx.save();ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=20;let gr=ctx.createLinearGradient(0,y-s/2,0,y+s/2);gr.addColorStop(0,'#e8e2d6');gr.addColorStop(1,'#bdb3a2');ctx.fillStyle=gr;rr(ctx,x-s/2,y-s/2,s,s*.8,s*.06);ctx.fill();ctx.restore();
    ctx.strokeStyle='rgba(90,80,70,.35)';ctx.lineWidth=2;for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(x-s*.3,y-s*.4+i*s*.2);ctx.lineTo(x+s*.3,y-s*.4+i*s*.2);ctx.stroke()}
    if(MG.sc.some(q=>q.n<3)&&Math.random()<.3)fx.push({k:'crumb',x:x+rnd(-.08,.08)*s,y:y-s*.02,vx:rnd(-90,90),vy:rnd(-120,-40),life:.35,max:.35});
    ctx.strokeStyle='#d24a3a';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(x-s*.12,y);ctx.quadraticCurveTo(x,y-s*.08,x-.02*s,y+.02*s);ctx.stroke();ctx.strokeStyle='#3a6fc2';ctx.beginPath();ctx.moveTo(x+s*.12,y+s*.02);ctx.quadraticCurveTo(x,y+s*.1,x+.02*s,y+.01*s);ctx.stroke();
    MG.sc.forEach((q,j)=>{const qx=x+(j%2?.38:-.38)*s,qy=y-s/2+(j<2?.14:.66)*s,r=s*.065,up=(3-q.n)/3;q.w=Math.max(0,q.w-dt*3);
      ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(qx+up*6,qy+up*8,r,r*.9,0,0,TAU);ctx.fill();
      ctx.save();ctx.translate(qx,qy-up*6);ctx.rotate(q.a+Math.sin(T*30)*q.w*.2);let g=ctx.createRadialGradient(-r*.3,-r*.3,0,0,0,r);g.addColorStop(0,'#fafafa');g.addColorStop(1,q.n>=3?'#9aa3a8':'#c9a24a');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();
      ctx.strokeStyle='#5d5650';ctx.lineWidth=r*.22;ctx.beginPath();ctx.moveTo(-r*.6,0);ctx.lineTo(r*.6,0);ctx.stroke();ctx.restore();
      if(q.n<3){ctx.fillStyle='#ffd96a';ctx.font=`${r*.8}px Jua,sans-serif`;ctx.textAlign='center';ctx.fillText(`${3-q.n}`,qx,qy-r*1.7)}})}
  else if(MG.k==='wire'){const L=x-s*.36,Rr=x+s*.36,top=y-s*.36,gap=s*.72/(MG.n-1),r=s*.05;ctx.fillStyle='#2c3a44';rr(ctx,x-s*.46,y-s*.46,s*.92,s*.92,s*.06);ctx.fill();
    for(let i=0;i<MG.n;i++){const ly=top+i*gap,ry=top+MG.R.indexOf(i)*gap;if(MG.done[i]){ctx.strokeStyle=WCOL[i];ctx.lineWidth=s*.035;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(L,ly);ctx.bezierCurveTo(x,ly,x,ry,Rr,ry);ctx.stroke()}}
    if(MG.drag){const i=MG.drag.i,ly=top+i*gap;ctx.strokeStyle=WCOL[i];ctx.lineWidth=s*.035;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(L,ly);ctx.lineTo(MG.drag.x,MG.drag.y);ctx.stroke()}
    for(let i=0;i<MG.n;i++){for(const [px,py] of[[L,top+i*gap],[Rr,top+MG.R.indexOf(i)*gap]]){ctx.fillStyle='#1a2228';ctx.beginPath();ctx.arc(px,py,r*1.35,0,TAU);ctx.fill();ctx.fillStyle=WCOL[i];ctx.beginPath();ctx.arc(px,py,r,0,TAU);ctx.fill()}}}
  else if(MG.k==='simon'){const c=s*.2,pos=[[-1,-1],[1,-1],[-1,1],[1,1]],cols=['#e0504a','#3a7fd8','#f2c230','#4fb35a'];ctx.fillStyle='#efe6d6';rr(ctx,x-s*.46,y-s*.46,s*.92,s*.92,s*.08);ctx.fill();
    if(MG.show){MG.t+=dt;const step=Math.floor(MG.t/.6);MG.lit=MG.t>=0&&step<MG.seq.length&&(MG.t%.6)<.42?MG.seq[step]:-1;if(MG.t>=MG.seq.length*.6){MG.show=0;MG.i=0;MG.lit=-1}}
    else if(MG.lt>0){MG.lt-=dt;if(MG.lt<=0)MG.lit=-1}
    pos.forEach(([a,b],j)=>{const on=MG.lit===j;ctx.save();if(on){ctx.shadowColor=cols[j];ctx.shadowBlur=24}ctx.fillStyle=on?cols[j]:mixC(cols[j],'#ffffff',.55);ctx.beginPath();ctx.arc(x+a*c*1.05,y+b*c*1.05,c*.82,0,TAU);ctx.fill();ctx.restore()});
    ctx.fillStyle='#6b4129';ctx.font=`${s*.06}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(MG.show?'잘 봐요!':`${MG.i}/${MG.seq.length}`,x,y);
    {const bw=s*.34,bh=s*.075,bx=x-bw/2,by=y+s*.38,dim=MG.re||MG.show;ctx.fillStyle=dim?'rgba(255,250,240,.35)':'#ffd96a';rr(ctx,bx,by,bw,bh,bh/2);ctx.fill();ctx.fillStyle=dim?'rgba(255,250,240,.6)':'#5a3215';ctx.font=`${s*.05}px Jua,sans-serif`;ctx.fillText(MG.re?'다시 보기 (다 썼어요)':'다시 보기 (1번)',x,by+bh/2)}}
  else if(MG.k==='gear'){const gr=s*.15,gx=[x-s*.3,x,x+s*.3],gy=y+s*.06;ctx.fillStyle='#e9dfcf';rr(ctx,x-s*.46,y-s*.46,s*.92,s*.92,s*.06);ctx.fill();
    for(let j=0;j<3;j++){MG.a[j]=approach(MG.a[j],MG.g[j]*Math.PI/2+(MG.ok?T*(j%2?-3:3):0),12,dt);ctx.save();ctx.translate(gx[j],gy);ctx.rotate(MG.a[j]);ctx.fillStyle=MG.g[j]%4===0?'#c9a24a':'#9aa3a8';
      ctx.beginPath();for(let t=0;t<12;t++){const a0=t/12*TAU;ctx.lineTo(Math.cos(a0)*gr*1.18,Math.sin(a0)*gr*1.18);ctx.lineTo(Math.cos(a0+TAU/24)*gr*.92,Math.sin(a0+TAU/24)*gr*.92)}ctx.closePath();ctx.fill();
      ctx.fillStyle='#5d5650';ctx.beginPath();ctx.arc(0,0,gr*.28,0,TAU);ctx.fill();ctx.fillStyle='#e0504a';ctx.beginPath();ctx.moveTo(0,-gr*.95);ctx.lineTo(gr*.18,-gr*.6);ctx.lineTo(-gr*.18,-gr*.6);ctx.closePath();ctx.fill();ctx.restore();
      ctx.strokeStyle='rgba(224,80,74,.5)';ctx.setLineDash([4,4]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(gx[j],gy-gr*1.5);ctx.lineTo(gx[j],gy-gr*1.25);ctx.stroke();ctx.setLineDash([])}
    MG.fan+=(MG.ok?14:0)*dt;ctx.save();ctx.translate(x,y-s*.3);ctx.rotate(MG.fan);ctx.fillStyle='#7aa6c8';for(let b=0;b<4;b++){ctx.rotate(TAU/4);ctx.beginPath();ctx.ellipse(s*.07,0,s*.07,s*.025,0,0,TAU);ctx.fill()}ctx.restore();
    if(MG.ok){MG.okT=(MG.okT||0)+dt;if(MG.okT>.9){MG=null;fixEvent();return}}}
  else{MG.p=Math.max(0,MG.p-dt*4);MG.v=approach(MG.v,0,3,dt);MG.a+=MG.v*dt;
    const bw=s*.8,bh=s*.12,by=y-s*.48;ctx.fillStyle='#1f1612';rr(ctx,x-bw/2,by,bw,bh,bh/2);ctx.fill();ctx.fillStyle=MG.p>70?'#7fd36a':'#f2b84b';rr(ctx,x-bw/2+3,by+3,(bw-6)*MG.p/100,bh-6,(bh-6)/2);ctx.fill();
    ctx.fillStyle='#fff3dc';ctx.font=`${bh*.6}px Jua,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(`전기 ${Math.round(MG.p)}%`,x,by+bh/2);
    const wr=s*.3,wy=y+s*.12;ctx.fillStyle='#6b4a36';ctx.beginPath();ctx.arc(x,wy,wr*1.08,0,TAU);ctx.fill();ctx.fillStyle='#e3a04f';ctx.beginPath();ctx.arc(x,wy,wr,0,TAU);ctx.fill();
    ctx.save();ctx.translate(x,wy);ctx.rotate(MG.a);ctx.strokeStyle='#8a5530';ctx.lineWidth=wr*.12;for(let k=0;k<4;k++){ctx.rotate(TAU/4);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(wr*.9,0);ctx.stroke()}
    ctx.fillStyle='#c4523a';ctx.beginPath();ctx.arc(wr*.78,0,wr*.18,0,TAU);ctx.fill();ctx.restore();ctx.fillStyle='#6b4a36';ctx.beginPath();ctx.arc(x,wy,wr*.14,0,TAU);ctx.fill()}
  drawFx();
}
function mgTap(x,y){if(!MG)return;const {s,x:cx,y:cy}=mgGeom();
  if(MG.k==='fix'){MG.sc.forEach((q,j)=>{const qx=cx+(j%2?.38:-.38)*s,qy=cy-s/2+(j<2?.14:.66)*s;if(q.n<3&&Math.hypot(x-qx,y-qy)<s*.12){q.n++;q.a+=TAU/6;q.w=1;click(q.n>=3?1.5:1)}});
    if(MG.sc.every(q=>q.n>=3)){MG=null;fixEvent()}}
  else if(MG.k==='wire'){const L=cx-s*.36,top=cy-s*.36,gap=s*.72/(MG.n-1);for(let i=0;i<MG.n;i++)if(!MG.done[i]&&Math.hypot(x-L,y-(top+i*gap))<s*.09){MG.drag={i,x,y};click(.8);return}}
  else if(MG.k==='simon'){if(MG.show)return;{const bw=s*.34,bh=s*.075,by=cy+s*.38;if(Math.abs(x-cx)<bw/2&&y>by&&y<by+bh){if(MG.re){toast('다시 보기는 한 번만 쓸 수 있어요');return}MG.re=1;MG.show=1;MG.t=-.4;MG.i=0;click(1.1);return}}const c=s*.2,pos=[[-1,-1],[1,-1],[-1,1],[1,1]];const j=pos.findIndex(([a,b])=>Math.hypot(x-(cx+a*c*1.05),y-(cy+b*c*1.05))<c*.85);if(j<0)return;MG.lit=j;MG.lt=.25;
    if(MG.seq[MG.i]===j){MG.i++;click(1+j*.15);if(MG.i>=MG.seq.length){setTimeout(()=>{if(MG&&MG.k==='simon'){MG=null;fixEvent()}},350)}}else{click(.4);toast('앗, 순서가 달라요. 다시 보여 줄게요');MG.show=1;MG.t=-.8;MG.i=0}}
  else if(MG.k==='gear'){if(MG.ok)return;const gr=s*.15,gx=[cx-s*.3,cx,cx+s*.3],gy=cy+s*.06;const j=gx.findIndex(g=>Math.hypot(x-g,y-gy)<gr*1.3);if(j<0)return;MG.g[j]=(MG.g[j]+1)%4;click(.9+j*.1);if(MG.g.every(v=>v===0)){MG.ok=1;click(1.6)}}
  else{MG.p=Math.min(100,MG.p+9);MG.v+=7;click(.9);if(MG.p>=100){MG=null;fixEvent()}}}
function mgMove(x,y){if(MG&&MG.k==='wire'&&MG.drag){MG.drag.x=x;MG.drag.y=y}}
function mgUp(x,y){if(!MG||MG.k!=='wire'||!MG.drag)return;const {s,x:cx,y:cy}=mgGeom(),Rr=cx+s*.36,top=cy-s*.36,gap=s*.72/(MG.n-1),i=MG.drag.i;MG.drag=null;
  const slot=[...Array(MG.n).keys()].find(k=>Math.hypot(x-Rr,y-(top+k*gap))<s*.1);if(slot==null)return;if(MG.R[slot]===i){MG.done[i]=true;click(1.4);if(MG.done.every(Boolean)){setTimeout(()=>{if(MG&&MG.k==='wire'){MG=null;fixEvent()}},300)}}else{click(.4);toast('색이 같은 단자끼리 이어 주세요')}}

/* =========================================================
   10. 화면 전환과 화면 위 버튼
   ========================================================= */
function go(sc){if(sc!=='brooder'){closeObj();if(typeof tool!=='undefined'&&tool==='treat')setTool('hand')}scene=sc;document.body.dataset.scene=sc;if(sc==='inc'&&S&&!incChicks.length)rebuildIncChicks();
  for(const b of document.querySelectorAll('#nav [data-go]'))b.classList.toggle('on',b.dataset.go===sc);renderNav();renderAct();renderAlert();renderHud();renderNotes();renderMis()}
function renderHud(){if(!S)return;$('dayT').textContent=`${gDay()}일째`+(S.inc&&S.inc.eggs&&S.inc.eggs.some(e=>e.st==='in')?` · 부화 ${Math.min(CFG.hatchDay,Math.floor(eggDay())+1)}일째`:'');$('modeT').textContent=MODES[S.mode].n;$('ptT').textContent=fmt(S.pt)+'P';$('lvT').textContent='Lv.'+lv();const fe=$('feedT'),f=Math.floor(S.inv.feed||0);fe.textContent=`모이 ${f}`+(S.chicks.length&&S.br?` · 똥 ${Math.round(S.br.dirt)}%`:'');fe.classList.toggle('low',f<=CFG.feedLow||(S.br&&S.br.dirt>=CFG.br.sickAt));fe.hidden=!S.chicks.length&&f>=CFG.feedLow}
function renderMis(){if(!S||!S.mis)return;const pl=curPlace()||(S.inc&&!S.chicks.length?'inc':'br'),here=S.mis.list.filter(m=>misPlace(m.k)===pl||(!S.mis.list.some(x=>misPlace(x.k)===pl))),
    L=here.filter(m=>!m.opt),n=L.filter(misDone).length,other=need().filter(m=>!misDone(m)&&!here.includes(m));
  $('misB').textContent=`할 일 ${n}/${L.length}`;$('misB').classList.toggle('done',n===L.length);
  $('misL').innerHTML=here.length?here.map(m=>`<li class="${misDone(m)?'ok':''}${m.opt?' opt':''}"><i></i>${esc(MIS[m.k][0])}${m.opt?'<em>선택</em>':''}${MIS[m.k][1]>1&&!misDone(m)?`<small>${m.c}/${MIS[m.k][1]}</small>`:''}${misDone(m)?'<small>했어요</small>':`<button data-a="m_${MIS[m.k][2]}">하러 가기</button>`}</li>`).join(''):'<li>오늘은 할 일이 없어요</li>';
  $('misH').textContent=pl==='br'?'육추장 할 일':'부화기 할 일';
  const all=dayDone();const nb=$('nextB');nb.hidden=S.mode!=='mission';nb.className=all?'pri':'dim';const nf=$('nextF');nf.hidden=false;const mm=S.mode==='mission';nf.className=all&&mm?'pri':'dim';{const NL=need(),dn=NL.filter(misDone).length,tt=NL.length||1,fr=dn/tt,C=2*Math.PI*15,sub=nextSub();const h=`<svg class="ring" viewBox="0 0 38 38"><circle cx="19" cy="19" r="15" fill="#fffaf0" stroke="#ead6b4" stroke-width="5"/><circle cx="19" cy="19" r="15" fill="none" stroke="${fr>=1?'#5cae35':'#f0a040'}" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(C*fr).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 19 19)"/><text x="19" y="23" text-anchor="middle" font-size="11" font-family="Jua" fill="#6b4129">${dn}/${NL.length}</text></svg><span class="nt">${mm?(all?'다음 날로':'할 일'):'오늘 할 일'}${sub?`<small>${sub}</small>`:''}</span>`;if(nf._h!==h){nf._h=h;nf.innerHTML=h}}if(scene==='inc')renderAct();
  $('misT').textContent=(other.length?`${misPlace(other[0].k)==='inc'?'부화기':'육추장'} 탭에도 할 일이 ${other.length}개 남았어요. `:'')+(S.mode==='mission'?(all?'다 했어요! 다음 날로 갈 수 있어요':'필수 할 일을 모두 마치면 다음 날로 갈 수 있어요'):`할 일을 하면 5~10P, 모두 하면 보너스 ${CFG.mis.bonus}P`)}
function renderAct(){const A=$('act'),I=$('info');let h='',info='';
  if(scene==='inc'&&S){const inc=S.inc;
    if(!inc){const st=eggStock();info='따뜻한 부화기가 알을 기다려요';h=st.length?`<button class="pri" data-a="set">알 넣기 (${Math.min(12,st.reduce((a,id)=>a+S.inv['egg_'+id],0))}개)</button>`:'<button class="pri" data-a="shop">상점에서 종란 사기</button>'}
    else{const d=incDayN(),left=inc.eggs.filter(e=>e.st==='in').length,hat=inc.eggs.filter(e=>e.st==='hatched').length;
      info=S.ev?'부화기에 문제가 생겼어요!':HQ?'삐약! 알을 깨고 나오고 있어요':!left?`부화가 끝났어요. 병아리 ${hat}마리`:d>=CFG.hatchDay?'곧 알이 깨어나요! 잠깐만 지켜봐 주세요':d>CFG.lockDay?`부화 ${d}일째 · 곧 태어나요! 이제 알을 건드리지 않아요`:`부화 ${d}일째 · 알 속에서 병아리가 자라요`;
      if(S.ev)h='<button class="warn" data-a="fix">'+(S.ev.type==='broken'?'고치러 가기':'발전기 돌리기')+'</button>';
      else if(!left&&!HQ)h=`<button class="pri" data-a="move">${hat?`병아리 ${hat}마리 육추장으로 옮기기`:'부화기 비우기'}</button>`;
      else if(!HQ){const md=k=>S.mis&&S.mis.list.some(m=>m.k===k&&!misDone(m))?'pri':'';
        h=`<button class="${md('check')||md('adj')}" data-a="th">온도·습도</button>`+(d<=CFG.lockDay&&left?`<button class="${md('cand')}" data-a="cand">검란하기</button>`:'')}}
    if(S.mode==='mission'&&!S.ev&&!HQ)h+=`<button class="${dayDone()?'pri':'dim'}" data-a="next">다음 날로${nextSub()?`<small class="ns">${nextSub()}</small>`:''}</button>`;
    info+=`<span class="luck" title="행운 게이지"><i style="width:${S.luck}%"></i></span><small>행운 ${S.luck}%</small>`}
  else if(scene==='candle'&&CD){info='자라는 알은 날마다 달라져요. 변화가 없는 알은 꺼내 주세요';h='<button class="pri" data-a="keep">그대로 두기</button><button data-a="out">꺼내기</button><button data-a="ref">비교 자료</button><button data-a="cdone">그만</button>'}
  else if(scene==='fix'&&MG)info={fix:'헐거워진 나사 4개를 톡톡 눌러 조여 주세요',crank:'손잡이를 빠르게 톡톡 눌러 전기를 채워 주세요',wire:'같은 색 단자끼리 손가락으로 선을 그어 이어 주세요',simon:'불빛이 켜진 순서를 잘 보고 똑같이 눌러 주세요',gear:'톱니바퀴를 눌러 돌려서 빨간 표시를 모두 위로 맞춰 주세요'}[MG.k];
  if(A._h!==h){A._h=h;A.innerHTML=h}A.hidden=!h;if(I._h!==info){I._h=info;I.innerHTML=info}I.hidden=!info}
function renderAlert(){const el=$('alert');if(!S||play){el.hidden=true;return}let h='';
  if(S.ev&&scene!=='fix')h=`<b>${S.ev.type==='broken'?'부화기가 고장 났어요!':'정전이에요! 부화기가 식고 있어요'}</b><button data-a="fix">${S.ev.type==='broken'?'고치기':'발전기 돌리기'}</button>`;
  else if(S.inc&&scene!=='inc'&&(S.inc.eggs.some(e=>e.st==='in'&&eggDay()+1>=CFG.hatchDay+(e.off||0))||HQ))h='<b>삐약! 알이 깨어나고 있어요</b><button data-go="inc">보러 가기</button>';
  else if(S.inc&&CFG.incAlert[S.fac.inc]&&scene!=='fix'&&S.inc.eggs.some(e=>e.st==='in')&&thState().hOff&&hum()<thState().b[0])h='<b>부화기 습도가 낮아요</b><button data-th="h+">물 보충</button>';
  if(el._h!==h){el._h=h;el.innerHTML=h}el.hidden=!h}
const eggOpen=id=>lv()>=(BINFO[id].lv||99);
let dlgFn=null;function dlg(html,btns){$('dlgT').innerHTML=html;$('dlgB').innerHTML=btns.map((b,i)=>`<button data-i="${i}" class="${i===btns.length-1?'pri':''}">${esc(b[0])}</button>`).join('');dlgFn=btns;$('dlg').hidden=false}
$('dlgB').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$('dlg').hidden=true;const f=dlgFn[+b.dataset.i][1];if(f)f()});

/* 상점에서 살 때: 연타 막기, 비싼 물건은 한 번 묻기, 산 뒤엔 말풍선과 가방 통통. 산 기록은 환불에 써요 */
const BUYK=['buy','buyf','buyp','buyd','buys','buym','buyx'];let buyT=0;
function buyPrice(b){const d=b.dataset;if(d.buyx)return d.buyx==='kit'?Math.round((CFG.kit.vit*CFG.br.vit+CFG.kit.shot*CFG.br.shot)*CFG.kit.off):CFG.feeds[d.buyx].price;if(d.buy)return BINFO[d.buy].price*CFG.pack;if(d.buyf)return d.buyf==='sos'?0:CFG.feedPrice;if(d.buyp)return d.buyp==='P'?CFG.padsP.price:CFG.pads.price;if(d.buyd)return DEV[d.buyd].price;if(d.buys)return SNACKS[d.buys].price;if(d.buym)return CFG.br[d.buym];return 0}
function buyName(b){const d=b.dataset;if(d.buyx)return d.buyx==='kit'?'구급상자':CFG.feeds[d.buyx].n+' 한 자루';return d.buy?`${BINFO[d.buy].name} 종란 ${CFG.pack}개`:d.buyf?(d.buyf==='sos'?'비상 모이':'모이 한 자루'):d.buyp?`${d.buyp==='P'?'고급':'일반'} 패드 ${CFG.pads.n}장`:d.buyd?DEV[d.buyd].n:d.buys?`${SNACKS[d.buys].n} ${SNACKS[d.buys].qty}개`:d.buym==='shot'?'주사':'영양제'}
function buyKey(b){const d=b.dataset;if(d.buyx)return d.buyx==='kit'?['m_shot',CFG.kit.shot]:[d.buyx,CFG.feeds[d.buyx].bag];return d.buy?['egg_'+d.buy,CFG.pack]:d.buyf?['feed',CFG.feedBag]:d.buyp?[d.buyp==='P'?'padP':'pad',CFG.pads.n]:d.buyd?[d.buyd,1]:d.buys?['sn_'+d.buys,SNACKS[d.buys].qty]:['m_'+d.buym,1]}
function popAt(r,t,neg){const e=document.createElement('div');e.className='buyPop'+(neg?' back':'');e.textContent=t;e.style.left=Math.round(Math.min(innerWidth-90,Math.max(90,r.left+r.width/2)))+'px';e.style.top=Math.round(Math.max(40,r.top-6))+'px';document.body.appendChild(e);setTimeout(()=>e.remove(),1700);
  const ib=$('invB');if(ib&&!neg){ib.classList.remove('bump');void ib.offsetWidth;ib.classList.add('bump')}}
const rect=b=>b&&b.getBoundingClientRect?b.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0};
/* 팔기: 가방에 있는 물건을 원하는 개수만큼. 산 지 하루 안이면 산 값 그대로, 그 뒤나 처음 받은 물건은 90% */
const SELL_N={feed:'모이',pad:'일반 패드',padP:'고급 패드',m_vit:'영양제',m_shot:'주사'};
function unitP(k){if(k.startsWith('egg_'))return BINFO[k.slice(4)].price;if(k==='feed')return CFG.feedPrice/CFG.feedBag;if(k==='pad')return CFG.pads.price/CFG.pads.n;if(k==='padP')return CFG.padsP.price/CFG.padsP.n;if(CFG.feeds[k])return CFG.feeds[k].price/CFG.feeds[k].bag;if(k.startsWith('sn_')){const d=SNACKS[k.slice(3)];return d.price/d.qty}if(k.startsWith('m_'))return CFG.br[k.slice(2)];if(DEV[k])return DEV[k].price;return 0}
function sellName(k){if(CFG.feeds[k])return CFG.feeds[k].n;return k.startsWith('egg_')?BINFO[k.slice(4)].name+' 종란':k.startsWith('sn_')?SNACKS[k.slice(3)].n:DEV[k]?DEV[k].n:SELL_N[k]||k}
function sellCalc(k,n,apply){const L=((S.pur=S.pur||{})[k]=S.pur[k]||[]);let left=n,v=0;for(let i=L.length-1;i>=0&&left>0;i--){const r=L[i],u=r.p/r.n,m=Math.min(left,r.n),full=S.day-r.d<1;v+=m*u*(full?1:.9);left-=m;if(apply){r.p-=u*m;r.n-=m;if(r.n<=1e-9)L.splice(i,1)}}v+=left*unitP(k)*.9;return Math.floor(v+1e-6)}
const sellHave=k=>Math.floor((S.inv[k]||0)+1e-9);
const refBtn=k=>sellHave(k)>0?`<button class="ref" data-sell="${k}">팔기</button>`:'';
function openSell(k){const h=sellHave(k);if(h<=0)return;const pack=k==='feed'||CFG.feeds[k]?10:k==='pad'||k==='padP'?CFG.pads.n:k.startsWith('sn_')?SNACKS[k.slice(3)].qty:k.startsWith('egg_')?CFG.pack:1,unit=k==='feed'||CFG.feeds[k]?10:1;
  const opts=[...new Set([unit,pack,h].filter(n=>n>0&&n<=h))].sort((a,b)=>a-b);
  dlg(`<b>${esc(sellName(k))} 팔기</b><br>가방에 ${h}${k==='feed'?'':'개'} 있어요.<br><small>산 지 하루 안이면 산 값 그대로, 그 뒤나 처음 받은 물건은 90%를 받아요.</small>`,
    [['안 팔래요'],...opts.map(n=>[`${n===h&&opts.length>1?'모두 ':''}${n}${k==='feed'?'':'개'} 팔기 +${fmt(sellCalc(k,n))}P`,()=>doSell(k,n)])])}
function doSell(k,n){n=Math.min(n,sellHave(k));if(n<=0)return;const v=sellCalc(k,n,true);S.inv[k]=Math.max(0,(S.inv[k]||0)-n);S.pt+=v;popAt({left:innerWidth/2,top:innerHeight*.45,width:0},`${esc(sellName(k))} ${n}${k==='feed'?'':'개'} 팔았어요 +${fmt(v)}P`,1);click(1.3);save();renderInv();renderHud();if(!$('shop').hidden)renderShop()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-go],[data-buy],[data-th],[data-buyf],[data-buyp],[data-buyd],[data-c],[data-cure],[data-inv],[data-buys],[data-bt],[data-buym],[data-buyx],[data-sell],[data-upg],[data-pen],[data-cell],[data-gtab]');if(!b)return;unlockAudio();
  if(b.dataset.sell){openSell(b.dataset.sell);return}
  if(b.dataset.gtab){const [kd,c]=b.dataset.gtab.split(':');if(kd==='inv'){invTab=c;renderInv()}else{shopTab=c;renderShop()}return}
  if(b.dataset.cell){if(b._noclick&&Date.now()-b._noclick<400)return;const [kd,k]=b.dataset.cell.split(/:(.*)/);if(kd==='inv'){invSel=invSel===k?null:k;renderInv()}else{shopSel=shopSel===k?null:k;renderShop()}click(1.5);return}
  if(b.dataset.pen){closePanels();switchPen(+b.dataset.pen);return}
  if(b.dataset.upg&&Date.now()-buyT<900)return;if(b.dataset.upg){buyT=Date.now();onAct0(b);return}
  if(BUYK.some(k=>b.dataset[k])&&!b._ok){if(Date.now()-buyT<900||b.disabled)return;const p=buyPrice(b);
    if(p>=150&&S.pt>=p){dlg(`<b>정말 살까요?</b><br>${esc(buyName(b))}<br>${fmt(p)}P를 써요. (지금 ${fmt(S.pt)}P)`,[['안 살래요'],['살게요',()=>{b._ok=1;onAct(b);b._ok=0}]]);return}}
  onAct(b)});
function onAct(b){if(BUYK.some(k=>b.dataset[k])){buyT=Date.now();const p0=S.pt,r=rect(b),nm=buyName(b),[key,n]=buyKey(b);
    onAct0(b);const sp=p0-S.pt;if(sp>0){(S.pur=S.pur||{})[key]=S.pur[key]||[];S.pur[key].push({d:S.day,p:sp,n});save()}
    if(sp>0||b.dataset.buyf==='sos')popAt(r,`구매 완료! ${nm}${sp>0?` -${fmt(sp)}P`:''} · 가방에 넣었어요`);return}
  onAct0(b)}
function onAct0(b){
  if(b.dataset.bt){brAdj(b.dataset.bt);return}
  if(b.dataset.buym){const k=b.dataset.buym,p=CFG.br[k];if(S.pt<p)return;S.pt-=p;S.inv['m_'+k]=(S.inv['m_'+k]|0)+1;toast(`${k==='shot'?'주사':'영양제'}를 샀어요. 가방에 넣어 두었어요`);save();renderShop();renderHud();return}
  if(b.dataset.buys){const k=b.dataset.buys,d=SNACKS[k];if(S.pt<d.price)return;S.pt-=d.price;S.inv['sn_'+k]=(S.inv['sn_'+k]|0)+d.qty;toast(`${d.n} ${d.qty}개를 샀어요. 육추장의 '간식' 버튼으로 줄 수 있어요`);save();renderShop();renderHud();renderSnackBar();return}
  if(b.dataset.c){const c=b.dataset.c;if(c==='p'||c==='pp'){padUse=c==='pp'?'padP':'pad';if((S.inv[padUse]|0)<=0&&S.br.dirt>=CFG.br.padAt){toast(`${c==='pp'?'고급':'일반'} 패드가 없어요. 상점에서 사 주세요`);return}startPad()}else({w:fillWater,f:fillFeed})[c]();return}if(b.dataset.cure){const [i,k]=b.dataset.cure.split(':');cure(+i,k);return}if(b.dataset.inv){invAct(b.dataset.inv);return}
  if(b.dataset.buyx){const k=b.dataset.buyx,p=buyPrice(b);if(S.pt<p)return;if(k==='kit'){if(lv()<CFG.kit.lv)return;S.pt-=p;S.inv.m_vit=(S.inv.m_vit|0)+CFG.kit.vit;S.inv.m_shot=(S.inv.m_shot|0)+CFG.kit.shot;toast(`구급상자를 샀어요. 영양제 ${CFG.kit.vit}병, 주사 ${CFG.kit.shot}개`)}
    else{if(lv()<CFG.feeds[k].lv)return;S.pt-=p;S.inv[k]=(S.inv[k]||0)+CFG.feeds[k].bag;if(!S.feedKind||S.feedKind==='feed'){S.feedKind=k}toast(`${CFG.feeds[k].n}를 샀어요. 이제 이 사료를 먼저 써요`)}save();renderShop();renderHud();return}
  if(b.dataset.buyp){const P=b.dataset.buyp==='P',c=P?CFG.padsP:CFG.pads,k=P?'padP':'pad';if(S.pt<c.price)return;S.pt-=c.price;S.inv[k]=(S.inv[k]|0)+c.n;toast(`${P?'고급':'일반'} 패드 ${c.n}장을 샀어요`);save();renderShop();renderHud();return}
  if(b.dataset.upg){const k=b.dataset.upg,t=tierOf(k),p=DEV[k].up[t];if(t>=3||S.pt<p)return;S.pt-=p;(S.tier=S.tier||{})[k]=t+1;brSync();autoTop();popAt(rect(b),`${DEV[k].n} ${t+1}단계! -${fmt(p)}P`);toast(t+1>=3?`${DEV[k].n} 3단계: 이제 늘 가득 채워요`:`${DEV[k].n} ${t+1}단계: ${CFG.autoFloor[t+1]}% 아래로는 안 내려가요`);save();renderShop();renderHud();return}
  if(b.dataset.buyd){const k=b.dataset.buyd,d=DEV[k];if(S.pt<d.price||lv()<d.lv||(k==='pen'?penCount()-1+(S.inv.pen|0):ownCount(k))>=devMax(k))return;S.pt-=d.price;S.inv[k]=(S.inv[k]|0)+1;if((k==='autoW'||k==='autoF'||k==='lampP')&&!S.fac[k]&&S.chicks.length){S.inv[k]--;brSync();S.fac[k]=true;autoTop();toast(`${d.n}를 ${penName(S.pen||0)}에 바로 설치했어요`)}else toast(`${d.n}를 샀어요. 가방에서 꺼내 설치해 주세요`);save();renderShop();renderHud();return}
  if(b.dataset.buyf){if(b.dataset.buyf==='sos'){S.sos=Math.floor(S.day);S.inv.feed=(S.inv.feed||0)+CFG.feedSOS;toast(`비상 모이 ${CFG.feedSOS}을 받았어요`)}
    else{if(S.pt<CFG.feedPrice)return;S.pt-=CFG.feedPrice;S.inv.feed=(S.inv.feed||0)+CFG.feedBag;toast(`모이 한 자루를 샀어요 (모이 ${S.inv.feed})`)}save();renderShop();renderHud();return}
  if(b.dataset.th){thAdj(b.dataset.th);return}
  if(b.dataset.go){closePanels();go(b.dataset.go);return}
  if(b.dataset.buy){const id=b.dataset.buy,p=BINFO[id].price*CFG.pack;if(S.pt<p||!eggOpen(id))return;S.pt-=p;S.inv['egg_'+id]=(S.inv['egg_'+id]|0)+CFG.pack;save();renderShop();renderHud();toast(`${BINFO[id].name} 종란 ${CFG.pack}개를 샀어요`);hook('shop');if(S.mis&&!S.inc&&need().every(misDone))newMissions();return}
  const a=b.dataset.a;
  if(a==='set')setEggs();else if(a==='shop')openShop();else if(a==='cand')startCandle();else if(a==='keep'||a==='out')candleAns(a==='keep');
  else if(a==='move')moveToBrooder();else if(a==='fix')startFix();else if(a==='th')openTh();else if(a==='ref')openRef();else if(a==='cdone')endCandle();else if(a==='next')tryNext();else if(a==='diaryopen'){notesOpen=false;renderNotes();openDiary()}
  else if(a&&a.startsWith('m_')){const t=a.slice(2);closePanels();if(t==='shop')openShop();else if(t==='diary')openDiary();else if(t==='care'){go('brooder');openCare()}else{go('inc');if(t==='th')openTh();else if(t==='cand'&&S.inc)startCandle()}}}
function openShop(){closePanels();if(S)S.newShop=0;renderDot();renderShop();$('shop').hidden=false}
function closePanels(){for(const id of['shop','misP','menuP','thP','refP','diaryP','careP','invP','chkP'])$(id).hidden=true;closeObj()}
$('invB').addEventListener('click',()=>{unlockAudio();openInv()});$('careB').addEventListener('click',()=>{unlockAudio();openCare()});
/* ---------- 병아리 수첩: 원할 때 쓰는 짧은 일지 ---------- */
function diaryLabel(){if(S.inc&&S.inc.eggs.some(e=>e.st==='in'))return`알을 품은 지 ${incDayN()}일째`;
  const o=[...S.chicks].sort((a,b)=>a.born-b.born)[0];return o?`${o.name}${jo(o.name)} 태어난 지 ${ageOf(o)}일째`:`${gDay()}일째`}
/* 수첩 포인트: 하루 한 번, 성실히 쓴 만큼(같은 글자 반복·의미 없는 나열은 세지 않음) */
const DIARY_PT=[[20,3],[50,6],[100,10]];
function realLen(t){const s=t.replace(/\s+/g,'').replace(/(.)\1{2,}/g,'$1$1').replace(/[ㄱ-ㅎㅏ-ㅣ]/g,'').replace(/[^가-힣a-zA-Z0-9.,!?~]/g,'');return new Set(s).size<4?0:s.length}
function diaryReward(t){const d=Math.floor(S.day);if(S.dPt===d)return;const n=realLen(t);let p=0;for(const [m,v] of DIARY_PT)if(n>=m)p=v;if(!p)return;S.dPt=d;setTimeout(()=>{addPt(p);toast(`수첩을 정성껏 썼어요 +${p}P`)},600)}
function diaryCount(){const n=realLen($('diaryT').value),nx=DIARY_PT.find(([m])=>n<m),done=S&&S.dPt===Math.floor(S.day);
  $('diaryC').textContent=done?`${n}자 · 오늘 수첩 포인트는 받았어요`:nx?`${n}자 · ${nx[0]-n}자 더 쓰면 ${nx[1]}P`:`${n}자 · 최고 ${DIARY_PT[2][1]}P`}
$('diaryT').addEventListener('input',diaryCount);
function openDiary(){setTimeout(diaryCount,0);closePanels();S.diary=S.diary||[];$('diaryH').textContent=diaryLabel();
  $('diaryL').innerHTML=S.diary.length?S.diary.map(d=>`<li><b>${esc(d.lb)}</b><span>${esc(d.txt)}</span></li>`).join(''):'<li class="none">아직 기록이 없어요. 첫 기록을 남겨 보세요.</li>';$('diaryP').hidden=false}
$('diaryS').addEventListener('click',()=>{const t=$('diaryT').value.trim();if(!t){toast('한 줄이라도 적어 주세요');return}
  S.diary=S.diary||[];S.diary.push({lb:diaryLabel(),txt:t.slice(0,200),at:S.day});diaryReward(t);if(S.diary.length>200)S.diary.shift();$('diaryT').value='';save();hook('diary');openDiary();renderNotes();toast('수첩에 적었어요')});
$('diaryB').addEventListener('click',()=>{unlockAudio();openDiary()});
/* 부화기 옆 포스트잇: 넓은 화면은 늘 보이고, 좁은 화면은 눌러서 펼침 */
let notesOpen=false;
function renderNotes(){const el=$('notes');if(!S||play||scene!=='inc'||!IL){el.hidden=true;return}
  const all=S.diary||[],last=all.slice(-3).reverse(),free=IL.b.l-20,wide=free>=150,cut=t=>t.length>70?t.slice(0,70)+'…':t;
  const pins=last.length?last.map((d,i)=>`<div class="pin c${i}"><b>${esc(d.lb)}</b>${esc(cut(d.txt))}</div>`).join(''):'<div class="pin c0 hint"><b>병아리 수첩</b>오늘 알은 어땠나요? 눌러서 적어 보세요</div>';
  let h,css;
  if(wide){h=pins;css=`left:10px;top:${IL.b.t}px;width:${Math.min(210,free-10)}px`}
  else{if(!all.length){el.hidden=true;return}css=notesOpen?`left:10px;top:236px;width:${Math.min(260,W-20)}px`:`left:10px;top:${Math.round(IL.b.t+IL.b.h+12)}px;width:110px`;
    h=notesOpen?pins+'<button data-a="diaryopen">수첩 열기</button>':`<div class="pin c0 mini"><b>수첩 메모</b>${all.length}장</div>`}
  el.className=wide?'wide':notesOpen?'open':'';if(el._h!==h){el._h=h;el.innerHTML=h}el.style.cssText=css;el.hidden=false}
$('notes').addEventListener('click',e=>{if(e.target.closest('button'))return;unlockAudio();const wide=IL&&IL.b.l-20>=150;if(wide)openDiary();else{notesOpen=!notesOpen;renderNotes()}});
for(const el of document.querySelectorAll('[data-close]'))el.addEventListener('click',()=>closePanels());
$('shopB').addEventListener('click',()=>{unlockAudio();openShop()});
$('misB').addEventListener('click',()=>{unlockAudio();const h=!$('misP').hidden;closePanels();if(!h){renderMis();$('misP').hidden=false}});
const dayDone=()=>!S.mis||need().every(misDone);
function nextSub(){if(!S||!S.mis)return'';const L=need(),pl=[...new Set(L.map(m=>misPlace(m.k)))];if(pl.length<2)return'';return pl.map(p=>{const n=L.filter(m=>misPlace(m.k)===p&&!misDone(m)).length;return`${p==='inc'?'부화기':'육추장'} ${n?n+'개 남음':'✓'}`}).join(' · ')}
function tryNext(){if(!dayDone()){const left=need().filter(m=>!misDone(m)).map(m=>(misPlace(m.k)==='inc'?'부화기: ':'육추장: ')+MIS[m.k][0]);toast(`아직 남은 할 일: ${left.join(', ')}`);click(.5);return}closePanels();nextDay();renderAct()}
$('nextB').addEventListener('click',()=>{unlockAudio();tryNext()});$('nextF').addEventListener('click',()=>{unlockAudio();if(S.mode==='mission'&&dayDone())tryNext();else $('misB').click()});
$('qsW').addEventListener('click',e=>{const b=e.target.closest('.qsb');if(!b)return;unlockAudio();useQuick(+b.dataset.q)});
$('chickB').addEventListener('click',()=>{unlockAudio();const h=!$('chkP').hidden;closePanels();if(!h)openChk()});
$('stat').addEventListener('click',e=>{if(e.target.closest('#amB'))return;$('stat').classList.toggle('more')});
$('menuB').addEventListener('click',()=>{unlockAudio();const h=!$('menuP').hidden;closePanels();if(!h)$('menuP').hidden=false});
$('skipB').addEventListener('click',()=>{closePanels();if(S.mode==='mission')nextDay();else{S.day+=1;tick();toast(`시험용: 하루가 지났어요 (${gDay()}일째)`);save()}});
$('homeB').addEventListener('click',()=>{closePanels();showStart()});
$('homeB2').addEventListener('click',()=>showStart());
$('newB2').addEventListener('click',()=>{closePanels();askNew()});
cv.addEventListener('pointerdown',e=>{if(scene==='brooder'||scene==='start'||!S)return;unlockAudio();const x=e.clientX,y=e.clientY;
  if(scene==='inc')incTap(x,y);else if(scene==='fix')mgTap(x,y)});
cv.addEventListener('pointermove',e=>{if(scene==='fix')mgMove(e.clientX,e.clientY)});cv.addEventListener('pointerup',e=>{if(scene==='fix')mgUp(e.clientX,e.clientY)});

/* ---------- 처음 화면: 이어하기, 새 게임(시간 모드), 놀이터 ---------- */
function showStart(){scene='start';document.body.dataset.scene='start';$('start').hidden=false;$('smode').hidden=true;$('smain').hidden=false;
  const s=S||loadSave();$('bCont').hidden=!s;if(s)$('bCont').innerHTML=`이어하기<small>${MODES[s.mode].n} · ${Math.floor(s.day)+1}일째 · 병아리 ${s.chicks.length}마리</small>`;
  if(!play||!chicks.length){play=true;document.body.classList.add('play');chicks=[];house.slots.fill(null);layout();let n0=3;try{n0=+localStorage.getItem(CK)||3}catch(e){}setCount(n0);let f0=2;try{f0=+localStorage.getItem(FK)||2}catch(e){}setFloors(f0)}
  renderAlert()}
$('smodes').innerHTML=Object.entries(MODES).map(([k,m])=>`<button data-m="${k}"><b>${m.n}</b><small>${m.d}</small></button>`).join('');
$('bCont').addEventListener('click',()=>{unlockAudio();enterGame(S||loadSave())});
$('bNew').addEventListener('click',()=>{unlockAudio();$('smain').hidden=true;$('smode').hidden=false});
$('bBack').addEventListener('click',()=>{$('smain').hidden=false;$('smode').hidden=true});
$('bPlay').addEventListener('click',()=>{unlockAudio();$('start').hidden=true;scene='brooder';document.body.dataset.scene='brooder';tip(TIPS.hand)});
$('smodes').addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(!b)return;unlockAudio();const m=b.dataset.m;
  if(S||loadSave())dlg('지금 농장은 처음부터 다시 시작해요.<br>포인트, 시설, 병아리는 모두 사라지고 기록만 남아요.',[['그만두기'],['새로 시작',()=>startNew(m)]]);else startNew(m)});
function askNew(){showStart();$('smain').hidden=true;$('smode').hidden=false}
function startNew(mode){const old=S||loadSave();if(old&&!old.test)try{const R0=JSON.parse(localStorage.getItem(RK)||'[]');R0.push({mode:old.mode,days:Math.floor(old.day)+1,hatched:old.stat.hatched,end:Date.now(),diary:(old.diary||[]).slice(-60)});localStorage.setItem(RK,JSON.stringify(R0.slice(-30)))}catch(e){}
  S=newState(mode);save();enterGame(S,true)}
/* 다시 열었을 때: 없는 동안 있었던 일 */
function awaySum(away){if(!S)return;const L=[];const b=S.br;
  if(S.chicks.length&&b){if(b.w<25)L.push(`급수기 물이 ${Math.round(b.w)}% 남았어요`);if(b.f<25)L.push(`모이통이 ${Math.round(b.f)}% 남았어요`);if(b.dirt>=CFG.br.padAt)L.push(`패드가 ${Math.round(b.dirt)}% 더러워졌어요`)}
  const sick=S.chicks.filter(d=>d.sick||d.weak).length;if(sick)L.push(`아픈 병아리가 ${sick}마리 있어요`);
  if(S.inc&&S.inc.eggs.some(e=>e.st==='in')){const d=Math.floor(eggDay())+1;L.push(d>=CFG.hatchDay?'알이 곧 깨어나요!':`알을 품은 지 ${d}일째예요`)}if(S.ev)L.push('부화기에 문제가 생겼어요');if((S.inv.feed||0)<=CFG.feedLow)L.push(`가방 모이가 ${Math.floor(S.inv.feed||0)}만큼 남았어요`);
  dlg(`<b>자리를 비운 동안 ${away}일이 지났어요</b>${L.length?'<br>'+L.map(t=>'· '+esc(t)).join('<br>'):'<br>병아리들이 잘 지냈어요!'}`,[['확인']])}
function enterGame(s,fresh){if(!s)return;S=s;play=false;document.body.classList.remove('play');$('start').hidden=true;
  const before=Math.floor(S.day);if(S.ev&&!S.ev.t0)S.ev=null;layout();
  if(S.pens&&S.pens[S.pen||0]&&!S.pens[S.pen||0].br)packPen();brInit();if(S.inc&&S.inc.t==null)Object.assign(S.inc,{t:37.5,h:56,hT:S.day});if(S.mis&&S.mis.list.some(m=>!MIS[m.k]))S.mis=null;
  chicks=S.chicks.map((d,i)=>{const c=new Chick(d,i);buildSprites(c);return c});house.slots=Array(house.slots.length).fill(null);setFloors(S.fac.brood==='premium'?4:Math.min(2,S.floors||2));
  if(night)setNight(false);setTool('hand');tick();renderNav();renderDot();rebuildIncChicks();renderLove();renderMis();
  const away=Math.floor(S.day)-before;
  if(!fresh&&away>=1){if(S.inc&&!S.ev&&eggDay()+1<CFG.hatchDay&&Math.random()<CFG.evAway)startEvent();setTimeout(()=>awaySum(away),700)}
  go(S.inc||!S.chicks.length?'inc':'brooder');
  if(fresh)dlg(`<b>${MODES[S.mode].n}으로 시작해요</b><br>토종닭 종란 10개, 기본 부화기와 육추기, 사료, 병아리 패드 7일분, 기본 소품, ${fmt(CFG.startPt)}P를 받았어요.<br>먼저 부화기에 알을 넣어 볼까요?${MODES[S.mode].ms?`<br><br><small>잠자는 시간·학교 시간엔 저절로 <b>자동</b>이 되어 병아리들이 그대로 지내요. 위쪽 자동/수동 버튼으로 바꿀 수 있고, 직접 돌보는 <b>수동</b>일 때 포인트와 좋은 기록이 쌓여요. 시간표는 메뉴에서 바꿔요.</small>`:''}`,[['알 넣으러 가기']])}

/* =========================================================
   11. 매 프레임
   ========================================================= */
let last=performance.now();
function frame(now){const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;
  if(scene==='brooder'||scene==='start'){update(dt);draw()}
  else{T+=dt;updFx(dt);if(scene==='inc'){incUpdate(dt);drawInc()}else if(scene==='candle')drawCandle();else drawMG(dt)}
  requestAnimationFrame(frame)}
function relayout(){layout();incLayout();if(typeof renderNotes==='function'&&S)renderNotes()}
relayout();
chicks=[];setCount(3);
let rz=0;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{relayout();if(S)rebuildIncChicks()},150)});
if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('20px Jua'),document.fonts.load('700 20px Gaegu')]).then(()=>{buildBg();buildIncBg()}).catch(()=>{});
setInterval(tick,1000);
addEventListener('visibilitychange',()=>{if(!document.hidden)tick();else save()});
window.claude?.hot?.snapshot?.(()=>({scene:scene==='candle'||scene==='fix'?'inc':scene,dr:$('diaryT').value}));
const boot=d=>{showStart();if(d&&d.dr)$('diaryT').value=d.dr;if(d&&d.scene&&d.scene!=='start'){const s=loadSave();if(s){enterGame(s);if(d.scene==='brooder'||d.scene==='inc')go(d.scene)}}};
if(window.claude?.hot?.ready)window.claude.hot.ready(boot);else boot(window.claude?.hot?.data??{});
requestAnimationFrame(frame);
$('amB').addEventListener('click',()=>{unlockAudio();toggleAuto()});
$('schB').addEventListener('click',()=>{unlockAudio();openSch()});
/* 창(가방·상점·수첩 등): 윗줄을 잡고 끌어 옮기기, 접기, 마지막 자리 기억, 화면 밖으로는 안 나감 */
const PK='gtb-panel-pos';let PP={};try{PP=JSON.parse(localStorage.getItem(PK)||'{}')||{}}catch(e){}
function placePanel(p,x,y){const w=p.offsetWidth||320,h=Math.min(p.offsetHeight||200,innerHeight-20);x=clamp(x,6,Math.max(6,innerWidth-w-6));y=clamp(y,6,Math.max(6,innerHeight-Math.min(h,60)-6));p.style.left=x+'px';p.style.top=y+'px';p.style.transform='none';return[x,y]}
for(const p of document.querySelectorAll('.panel')){const h2=p.querySelector('h2'),x=p.querySelector('.x');if(!h2)continue;const hd=document.createElement('div');hd.className='ph';
  const grip=document.createElement('span');grip.className='grip';grip.textContent='⠿';grip.setAttribute('aria-hidden','true');const fold=document.createElement('button');fold.className='fold';fold.textContent='접기';
  p.insertBefore(hd,p.firstChild);hd.appendChild(grip);hd.appendChild(h2);hd.appendChild(fold);if(x)hd.appendChild(x);
  fold.addEventListener('click',e=>{e.stopPropagation();p.classList.toggle('mini');fold.textContent=p.classList.contains('mini')?'펴기':'접기'});
  let drag=null;hd.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;const r=p.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top};try{hd.setPointerCapture(e.pointerId)}catch(_){}hd.classList.add('drag');e.preventDefault()});
  hd.addEventListener('pointermove',e=>{if(!drag)return;placePanel(p,e.clientX-drag.dx,e.clientY-drag.dy)});
  const end=()=>{if(!drag)return;drag=null;hd.classList.remove('drag');PP[p.id]=[parseFloat(p.style.left),parseFloat(p.style.top)];try{localStorage.setItem(PK,JSON.stringify(PP))}catch(e){}};
  hd.addEventListener('pointerup',end);hd.addEventListener('pointercancel',end);
  if(PP[p.id])placePanel(p,PP[p.id][0],PP[p.id][1]);
  new MutationObserver(()=>{if(!p.hidden&&PP[p.id])requestAnimationFrame(()=>placePanel(p,PP[p.id][0],PP[p.id][1]))}).observe(p,{attributes:true,attributeFilter:['hidden']})}
addEventListener('resize',()=>{for(const p of document.querySelectorAll('.panel'))if(PP[p.id])placePanel(p,PP[p.id][0],PP[p.id][1])});
