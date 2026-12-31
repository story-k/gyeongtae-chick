/* 화면 둘러보기: 버튼을 하나씩 비추고 한 줄로 알려 주기 (초등 4학년 기준) */
const TOUR_TOP=[['#dayT','오늘이 며칠째인지 보여 줘요.'],['#ptT','내 포인트예요. 물건을 살 때 써요.'],['#amB','진짜 시간 모드에서 자동·수동을 바꿔요. 내가 돌볼 땐 "수동"을 눌러요.'],['#nav','여기를 눌러 부화기와 육추장(병아리 집)을 오가요.']];
const TOUR_END=[['#nextF','할 일을 다 하면 여기를 눌러 다음 날로 가요.'],['#shopB','상점: 알, 모이, 간식, 패드를 사요.'],['#invB','가방: 산 물건이 들어 있어요. 팔 수도 있어요.'],['#camB','사진을 찍어요.'],['#galB','찍은 사진을 모아 봐요.'],['#diaryB','수첩: 오늘 있었던 일을 적어요.'],['#chickB','병아리마다 배부름과 하트를 봐요.'],['#menuB','메뉴: 매뉴얼, 소리, 마치기가 여기 있어요.']];
const TOUR={inc:[...TOUR_TOP,['[data-a="set"]','이 버튼을 눌러 알을 부화기에 넣어요.'],['[data-a="th"]','이 버튼을 눌러 온도와 습도를 맞춰요. 매일 한 번!'],['[data-a="cand"]','검란(알 속 비춰 보기)을 해요. 매일 한 번!'],['[data-a="fix"]','부화기가 고장 나면 이 버튼을 눌러 고쳐요.'],['[data-a="move"]','깨어난 병아리를 육추장으로 옮겨요.'],...TOUR_END],
  brooder:[...TOUR_TOP,['[data-t="hand"]','손: 병아리를 쓰다듬거나 끌어서 옮겨요.'],['[data-t="feed"]','모이 주기: 바닥에 모이를 뿌려요.'],['[data-t="toy"]','함께 놀기: 깃털로 놀아 줘요.'],['[data-t="treat"]','간식: 밀웜 같은 간식을 손으로 줘요.'],['#bs','재우기: 병아리를 집에 넣어 재워요.'],['#qsW','빠른 칸: 자주 쓰는 물건을 넣어 두고 바로 써요.'],
    [null,'물통, 모이통, 보온등, 패드는 화면에서 직접 눌러도 돌볼 수 있어요.'],...TOUR_END]};
let TS=null;
function vis(el){if(!el)return false;const r=el.getBoundingClientRect();if(r.width<4||r.height<4)return false;let e=el;while(e&&e!==document.body){const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||e.hidden)return false;e=e.parentElement}return true}
function startTour(){if(!S||play)return;markTour();closePanels();$('man').hidden=true;const sc=scene==='inc'?'inc':'brooder';const steps=TOUR[sc].map(([q,t])=>[q?document.querySelector(q):null,t,q]).filter(([el,,q])=>!q||vis(el));
  if(!steps.length)return;TS={steps,i:0,sc};$('tour').hidden=false;drawTour()}
function drawTour(){const {steps,i}=TS,[el,t]=steps[i],hl=$('tourH'),bb=$('tourB'),W0=innerWidth,H0=innerHeight;
  $('tourT').textContent=t;$('tourN').textContent=`${i+1} / ${steps.length}`;$('tourPv').disabled=i===0;$('tourNx').textContent=i===steps.length-1?'다 봤어요':'다음';
  let r=el?el.getBoundingClientRect():null;
  if(r){const p=6;hl.style.cssText=`left:${r.left-p}px;top:${r.top-p}px;width:${r.width+p*2}px;height:${r.height+p*2}px`;hl.hidden=false}else hl.hidden=true;
  const bw2=Math.min(320,W0-24);bb.style.width=bw2+'px';const bh=bb.offsetHeight||110;
  let x=r?r.left+r.width/2-bw2/2:(W0-bw2)/2,y=r?(r.bottom+14+bh<H0?r.bottom+14:r.top-14-bh):(H0-bh)/2;
  x=Math.max(12,Math.min(W0-bw2-12,x));y=Math.max(12,Math.min(H0-bh-12,y));bb.style.left=x+'px';bb.style.top=y+'px'}
const TK='gtb-tour-seen';const tourSeen=()=>{try{return!!localStorage.getItem(TK)}catch(e){return true}};function markTour(){try{localStorage.setItem(TK,'1')}catch(e){}}
/* 이미 게임을 하던 기기는 본 것으로 치기 */
try{if(!tourSeen()&&localStorage.getItem(SK))markTour()}catch(e){}
function endTour(){TS=null;$('tour').hidden=true;markTour()}
$('tourNx').addEventListener('click',e=>{e.stopPropagation();if(!TS)return;if(TS.i<TS.steps.length-1){TS.i++;drawTour()}else endTour()});
$('tourPv').addEventListener('click',e=>{e.stopPropagation();if(TS&&TS.i>0){TS.i--;drawTour()}});
$('tourX').addEventListener('click',e=>{e.stopPropagation();endTour()});
$('tourBook').addEventListener('click',e=>{e.stopPropagation();endTour();openMan()});
$('manTour').addEventListener('click',()=>{$('man').hidden=true;unlockAudio();if(S&&!play&&$('start').hidden){startTour();return}if(loadSave()){$('bCont').click();setTimeout(startTour,700)}else dlg('<b>화면 둘러보기</b><br>새 게임을 시작하면 게임 화면에서 버튼을 하나씩 알려 줘요.',[['닫기'],['새 게임 시작',()=>$('bNew').click()]])});
addEventListener('resize',()=>{if(TS)drawTour()});
$('manB2').addEventListener('click',()=>{closePanels();openMan()});
/* 첫 판 첫날에 한 번 저절로 (건너뛰기 있음) */
setInterval(()=>{try{if(S&&!play&&!tourSeen()&&S.goalAsked&&$('dlg').hidden&&$('start').hidden&&$('man').hidden&&!TS)startTour()}catch(e){}},2600);
