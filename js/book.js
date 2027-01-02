/* 목표 단계 · 삐약이 졸업 · 병아리 수첩 · 배지 */
const STAGES=[[1,'삐약이 졸업','병아리 3주',21,1],[2,'깃털 옷 입기','중닭 2달',60,0],[3,'씩씩한 청년 닭','4달',120,0],[4,'첫 알 낳기','성체 5~6달',165,0]];
const stg=()=>STAGES.find(s=>s[0]===(S.goal||1))||STAGES[0];
function recOf(){S.rec=S.rec||{cd:0,pen:0,dirty:0,sick:0,empty:0,auto:0,br:[]};return S.rec}
function allChickD(){const a=[];for(let i=0;i<penCount();i++){const L=(S.pens&&i!==S.pen)?S.pens[i].chicks:S.chicks;for(const d of L||[])a.push(d)}return a}
const _dayEnd=dayEnd;
dayEnd=function(){try{if(S&&!S.grad){const r=recOf();let has=0,bad=0;
  for(let pi=0;pi<penCount();pi++)withPen(pi,()=>{if(!S.chicks.length)return;has=1;brSync();const b=S.br;
    if(b.dirt>=CFG.br.sickAt)r.dirty++;if(b.w<=0||b.f<=0){r.empty++;bad=1}if(b.dirt>=CFG.br.sickAt)bad=1;
    if(S.chicks.some(d=>d.sick||d.weak)){r.sick++;bad=1}const bt=brTh();if(bt.tOff||bt.hOff)bad=1;
    for(const d of S.chicks)if(!r.br.includes(d.breed))r.br.push(d.breed)});
  if(has){r.cd++;if(bad)r.pen++;if(S.autoOn||(S.autoDay!=null&&S.autoDay>=Math.floor(S.day)-1))r.auto++}}}catch(e){}
  return _dayEnd.apply(this,arguments)};
const BADGES=[
 ['care','정성 돌봄','소홀한 날 없이 매일 돌봤어요',r=>r.cd>=7&&r.pen===0,'#e98a6a','<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>'],
 ['health','튼튼 병아리','아픈 병아리가 한 번도 없었어요',r=>r.cd>=7&&r.sick===0,'#7fb070','<path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"/>'],
 ['clean','반짝 육추장','패드가 80%까지 더러워진 날이 없어요',r=>r.cd>=7&&r.dirty===0,'#6aaed0','<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>'],
 ['diary','꼬박꼬박 수첩','수첩을 5번 넘게 썼어요',r=>(S.diary||[]).length>=5,'#c9a24a','<path d="M5 19l2-6 9-9 4 4-9 9zM14 6l4 4"/>'],
 ['love','단짝 친구','하트 50개를 모은 병아리가 있어요',()=>allChickD().some(d=>(d.love|0)>=50),'#d77aa0','<path d="M8 17s-5-3-5-7a3 3 0 0 1 5-2 3 3 0 0 1 5 2c0 4-5 7-5 7zM16 15s-4-2.5-4-5.5a2.5 2.5 0 0 1 4-1.6 2.5 2.5 0 0 1 4 1.6c0 3-4 5.5-4 5.5z"/>'],
 ['hand','내 손으로','자동 모드보다 직접 돌본 날이 많아요',r=>r.cd>=7&&r.auto*2<r.cd&&r.pen*2<r.cd,'#e0a050','<path d="M7 20v-8a2 2 0 0 1 4 0V5a2 2 0 0 1 4 0v7h1a3 3 0 0 1 3 3v5z"/>'],
 ['six','여섯 품종','여섯 품종을 모두 길렀어요',r=>BREED_LIST.every(b=>r.br.includes(b[0])||allChickD().some(d=>d.breed===b[0])),'#9a80c8','<ellipse cx="12" cy="13" rx="6" ry="7.5"/>']];
function earned(){const r=recOf();return BADGES.filter(b=>{try{return b[3](r)}catch(e){return false}})}
function badgeSvg(b,sz){return`<span class="bdg" style="--bc:${b[4]};width:${sz}px;height:${sz}px"><svg viewBox="0 0 24 24">${b[5]}</svg></span>`}
function oldest(){return allChickD().sort((a,b)=>a.born-b.born)[0]}
function goalLine(){const s=stg(),o=oldest();if(S.grad)return S.grad.early?`${S.grad.days}일째에 마쳤어요. 수첩을 볼 수 있어요`:`${s[1]} 완료! 수첩을 볼 수 있어요`;if(!o)return`목표: ${s[1]} (${s[2]}) · 병아리가 태어나면 날짜를 세요`;
  const a=ageOf(o),left=Math.max(0,s[3]-a);return`목표: ${s[1]} (${s[2]}) · ${o.name} ${a}일째${left?`, ${left}일 남음`:''}`}
function goalPick(){const cur=S.goal||1;
  dlg(`<b>어디까지 기를까요?</b><br><small>마치기 전에는 언제든 바꿀 수 있어요</small><div class="gpk">${STAGES.map(s=>`<button data-goal="${s[0]}" class="${s[0]===cur?'on':''}" ${s[4]?'':'disabled'}><b>${s[1]}</b><small>${s[2]}${s[4]?'':' · 곧 열려요'}</small></button>`).join('')}</div>`,[['닫기']])}
document.addEventListener('click',e=>{const g=e.target.closest('[data-goal]');if(!g||g.disabled||g.dataset.goal==null)return;S.goal=+g.dataset.goal;save();toast(`목표: ${stg()[1]}`);$('dlg').hidden=true;if(!$('diaryP').hidden)openDiary()});
/* 졸업 확인 */
function gradCheck(){if(!S||S.grad||S.gradAsked===Math.floor(S.day))return;const o=oldest(),s=stg();if(!o||ageOf(o)<s[3]||!s[4])return;if(!$('dlg').hidden)return;
  S.gradAsked=Math.floor(S.day);save();const n=allChickD().length;
  dlg(`<b>${s[1]}!</b><br>${esc(o.name)}${jo(o.name)} 태어난 지 ${ageOf(o)}일째예요.<br>병아리 ${n}마리를 ${s[2]} 동안 ${recOf().pen<=2?'정성껏 잘 길렀어요':'끝까지 길렀어요'}.<br><small>졸업하면 지금까지의 기록으로 병아리 수첩을 만들어요.</small>`,[['조금 더 기르기'],['졸업하고 수첩 만들기',()=>graduate()]])}
function graduate(){const wasG=!!S.grad;if(!S.grad){try{logE(`${stg()[1]}! 병아리 ${allChickD().length}마리가 졸업했어요`);autoSnap('grad','졸업 기념')}catch(e){}const b=earned();S.grad={at:S.day,stage:stg()[0],badges:b.map(x=>x[0]),n:allChickD().length};addPt(30*b.length);save();
  if(b.length)setTimeout(()=>toast(`배지 ${b.length}개를 받았어요 +${30*b.length}P`),400)}if(!wasG||!S.bw)openWrite();else openBook()}
setInterval(()=>{try{if(S&&!S.goalAsked&&!S.grad&&$('dlg').hidden&&$('start').hidden&&!play){S.goalAsked=1;save();goalPick();return}gradCheck()}catch(e){}},2500);
/* 수첩 보기·인쇄 */
function openBook(){const s=STAGES.find(x=>x[0]===(S.grad?S.grad.stage:S.goal||1))||STAGES[0],L=allChickD().sort((a,b)=>a.born-b.born);
  const got=S.grad?BADGES.filter(b=>S.grad.badges.includes(b[0])):earned(),ph=selPh();
  const colOf=d=>(BREEDS[d.breed]&&BREEDS[d.breed].variants[d.variant]||{}).base||'#f3d36a';
  const sum=d=>{const g=d.lg||{},sc=g.sc|0;return`태어난 지 ${ageOf(d)}일 · 하트 ${d.love|0}개`+(sc?` · ${sc}번 아팠다가 ${d.sick||d.weak?'지금 낫는 중이에요':'씩씩하게 나았어요'}`:' · 한 번도 안 아팠어요')};
  const chickRows=L.map(d=>`<div class="bkc">${faceSvg(colOf(d))}<div><b>${esc(d.name)}</b><small>${esc((BINFO[d.breed]||{name:''}).name)} · ${Math.max(1,Math.floor(d.born)+1)}일째에 태어남</small><small>${sum(d)}</small></div></div>`).join('')||'<p class="bkn">아직 태어난 병아리가 없어요.</p>';
  const phItems=ph.map(p=>`<figure class="bkpic"><img src="${phSrc(p)}"${bw().px&&PXC[p.id]?' class="px"':''} alt=""><figcaption><b>${esc(p.lb)}</b> · ${p.d}일째${p.nm?`<br><small>${esc(p.nm)}</small>`:''}</figcaption></figure>`),photos=ph.length?phItems.join('')
    :L.slice(0,6).map(d=>`<figure class="bkpic none">${faceSvg(colOf(d))}<figcaption>${esc(d.name)}<br><small>사진첩에서 고르면 여기에 붙어요</small></figcaption></figure>`).join('')||'<p class="bkn">사진을 찍으면 여기에 붙어요.</p>';
  const lg=(S.log||[]),byDay={};for(const e of lg)(byDay[e.d]=byDay[e.d]||[]).push(e.t);
  const tl=Object.keys(byDay).map(Number).sort((a,b)=>a-b).map(d=>`<li><b>${d}일째</b>${byDay[d].map(t=>`<span>${esc(t)}</span>`).join('')}</li>`).join('')||'<li class="bkn">아직 기록이 없어요.</li>';
  const di=(S.diary||[]).map(d=>`<li><b>${esc(d.lb)}</b><span>${esc(d.txt)}</span></li>`).join('');
  $('bookIn').innerHTML=diplomaPage()+`<section class="bkp cover"><small>《경태의 병아리》</small><h1>${S.grad&&S.grad.early?`${S.grad.days}일째까지 기른`:`${s[1]} 단계까지 기른`}<br>병아리 수첩</h1>${ph.length?`<img class="bkcv" src="${phSrc(ph[0])}" alt="">`:''}<p>${S.grad?'':'(미리 보기 · 아직 졸업 전이에요)'}${S.test?' · 시험 모드 판':''}</p><p>게임 ${gDay()}일째 · 부화한 병아리 ${S.stat.hatched|0}마리</p>
    <div class="bkbs">${got.length?got.map(b=>`<figure>${badgeSvg(b,64)}<figcaption>${b[1]}</figcaption></figure>`).join(''):'<small>받은 배지가 아직 없어요</small>'}</div></section>
  <section class="bkp"><h2>우리 병아리들</h2>${chickRows}</section>
  ${chickPages(L)}
  ${ph.length?chunk4(phItems):`<section class="bkp"><h2>사진</h2><div class="bkph">${photos}</div></section>`}
  ${candlePage()}
  ${statPage()}
  <section class="bkp"><h2>우리의 기록</h2><ul class="bkd bktl">${tl}</ul></section>
  <section class="bkp mine"><h2>내가 쓴 일지</h2>${di?`<ul class="bkd">${di}</ul>`:'<p class="bkn">직접 쓴 일지가 아직 없어요. 수첩에 적으면 여기에 따로 모여요.</p>'}</section>
  <section class="bkp"><h2>배지 모음</h2><div class="bkall">${BADGES.map(b=>`<div class="${got.includes(b)?'':'no'}">${badgeSvg(b,46)}<span><b>${b[1]}</b><small>${b[2]}</small></span></div>`).join('')}</div></section>${writtenPages()}${teacherPage()}`;
  $('bookX8').textContent=bw().px?'사진: 8비트 ✓':'사진: 8비트로';if(bw().px&&selPh().some(p=>!PXC[p.id])){bookPx(1);return}closePanels();$('bookImg').hidden=true;$('bookIn').hidden=false;$('bookI').textContent='그림으로 저장';bookMsg('');$('book').hidden=false}

/* 사진 (판마다 따로, 저장 기록과 다른 칸에) */
const PHK='gtb-photos-v1',PH_MAX=30;let PEND=null;
function phAll(){try{return JSON.parse(localStorage.getItem(PHK)||'{}')}catch(e){return{}}}
function phList(){if(!S)return[];const L=phAll()[S.created]||[];if(L.some(p=>!p.id)){L.forEach((p,i)=>{if(!p.id)p.id=1e12+i});try{const A=phAll();A[S.created]=L;localStorage.setItem(PHK,JSON.stringify(A))}catch(e){}}return L}
function phSave(list){const a=phAll();a[S.created]=list.slice(-PH_MAX);const ks=Object.keys(a).sort((x,y)=>(+y===S.created)-(+x===S.created)||y-x);for(const k of ks.slice(2))delete a[k];
  try{localStorage.setItem(PHK,JSON.stringify(a));return true}catch(e){delete a[ks[1]];try{localStorage.setItem(PHK,JSON.stringify(a));return true}catch(e2){toast('사진을 저장할 자리가 모자라요');return false}}}
function grabImg(){const w=400,h=Math.round(w*cv.height/Math.max(1,cv.width))||360,o=document.createElement('canvas');o.width=w;o.height=h;const g=o.getContext('2d');g.drawImage(cv,0,0,w,h);return o.toDataURL('image/jpeg',.62)}
function snap(lb,auto){if(!S||(scene!=='brooder'&&scene!=='inc'))return false;let img;try{img=grabImg()}catch(e){return false}if(!img||img.length<200)return false;
  const nm=(scene==='inc'?incChicks:chicks).map(c=>c.d&&c.d.name).filter(Boolean).join(', '),ph={id:Math.max(Date.now(),...phList().map(p=>p.id+1)),img,lb,d:gDay(),nm,auto:auto?1:0};try{click(1.6)}catch(e){}fx.push({k:'ring',x:W/2,y:H/2,life:.5,max:.5});
  const L=phList();if(L.length>=PH_MAX){PEND=ph;openGal();return'pend'}
  L.push(ph);if(!phSave(L))return false;toast(auto?`찰칵! ${lb} 사진을 사진첩에 넣었어요 (${L.length}/${PH_MAX})`:`찰칵! 사진첩에 넣었어요 (${L.length}/${PH_MAX})`);return true}
function autoSnap(k,lb){S.ph=S.ph||[];if(S.ph.includes(k))return;if(scene!=='brooder'||!chicks.length){S.phWait=S.phWait||{};S.phWait[k]=lb;return}if(snap(lb,1)){S.ph.push(k);if(S.phWait)delete S.phWait[k];save()}}
$('camB').addEventListener('click',()=>{unlockAudio();snap(scene==='inc'?'부화기':'육추장',0)});
/* 게임 기록으로 저절로 채워지는 날짜별 기록 */
const bat=w=>{const c=w.charCodeAt(w.length-1)-44032;return c>=0&&c<11172&&c%28>0},wa=w=>bat(w)?'과':'와',ira=w=>bat(w)?'이라는':'라는';
function logE(t,day){S.log=S.log||[];const d=Math.max(1,day||gDay());if(S.log.some(e=>e.d===d&&e.t===t))return;S.log.push({d,t});S.log.sort((a,b)=>a.d-b.d);if(S.log.length>120)S.log.shift();save()}
const _setEggs=setEggs;setEggs=function(){const had=!!S.inc;const r=_setEggs.apply(this,arguments);try{if(!had&&S.inc)logE(`알 ${S.inc.eggs.length}개를 부화기에 넣었어요`)}catch(e){}return r};
const _doPad=doPadChange;doPadChange=function(){const was=S.br.dirt;const r=_doPad.apply(this,arguments);try{if(S.br.dirt<was){S.padN=(S.padN|0)+1;if(S.padN===1)logE('처음으로 패드를 갈았어요');else if(S.padN%5===0)logE(`패드를 ${S.padN}번째 갈았어요`)}}catch(e){}return r};
function logScan(){if(!S||play)return;const born={};
  for(const d of allChickD()){const g=d.lg=d.lg||{};
    if(!g.b){g.b=1;g.n=d.name;g.si=d.sick||d.weak?1:0;g.sc=g.si;for(const m of[50,30,10])if((d.love|0)>=m){g.lv=m;break}const bd=Math.floor(d.born)+1;(born[bd]=born[bd]||[]).push(d.name);continue}
    if(g.n!==d.name){logE(`${g.n}에게 '${d.name}'${ira(d.name)} 새 이름을 지어 줬어요`);g.n=d.name}
    const ill=!!(d.sick||d.weak);if(ill&&!g.si){g.si=1;g.sc=(g.sc|0)+1;(g.sd=g.sd||[]).push(gDay());if(g.sd.length>20)g.sd.shift();logE(`${d.name}${jo(d.name)} 아팠어요`)}else if(!ill&&g.si){g.si=0;logE(`${d.name}${jo(d.name)} 다 나았어요`)}
    for(const m of[10,30,50])if((d.love|0)>=m&&!(g.lv>=m)){g.lv=m;logE(`${d.name}${wa(d.name)} 하트 ${m}개를 모았어요`)}}
  for(const bd of Object.keys(born).map(Number).sort((a,b)=>a-b)){const first=!S.lgBorn;S.lgBorn=1;logE(first?`첫 병아리가 태어났어요: ${born[bd].join(', ')}`:`${born[bd].join(', ')} 태어났어요`,bd)}
  const o=oldest();if(o){const a=ageOf(o);if(a>=1)autoSnap('born','태어난 날');if(a>=7)autoSnap('d7','7일째');if(a>=14)autoSnap('d14','14일째');
    const og=o.lg=o.lg||{};for(const m of[7,14])if(a>=m&&!og['m'+m]){og['m'+m]=1;logE(`${o.name}${jo(o.name)} 태어난 지 ${m}일이 됐어요`,Math.max(1,Math.floor(o.born)+m))}}
  if(S.phWait&&scene==='brooder'&&chicks.length)for(const k of Object.keys(S.phWait))autoSnap(k,S.phWait[k])}
setInterval(()=>{try{logScan()}catch(e){}},3000);
$('bookX').addEventListener('click',()=>{$('book').hidden=true});
/* 수첩 저장: 파일(HTML, 열어서 인쇄·PDF) 또는 쪽마다 그림 */
const FREE=(()=>{try{return window.self===window.top&&!window.claude}catch(e){return false}})();
let DL=FREE?{save:({filename,data})=>{const u=URL.createObjectURL(data),a=document.createElement('a');a.href=u;a.download=filename;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(u);a.remove()},2000);return Promise.resolve()}}:null;
if(FREE)setTimeout(()=>{$('bookD').hidden=false;$('bookP').hidden=false},0);
try{if(!FREE)window.claude&&window.claude.use&&window.claude.use('downloads').then(d=>{DL=d;$('bookD').hidden=!d}).catch(()=>{})}catch(e){}
function bookMsg(t){const m=$('bookM');m.textContent=t;m.hidden=!t}
function bookHTML(){const css=[...document.querySelectorAll('style')].map(x=>x.textContent).join('\n'),who=S.bw&&S.bw.name?S.bw.name:'';
  return`<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>병아리 수첩${who?' - '+esc(who):''}</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&display=swap"><style>${css}
html,body{overflow:auto!important;height:auto!important;position:static!important;touch-action:auto!important;user-select:text!important}body{margin:0;background:#f3e4c8;font-family:Jua,sans-serif;color:#6b4129}#book{position:static!important;overflow:visible!important}.bkdel{display:none}.ptop{text-align:center;padding:14px}.ptop button{font:18px Jua,sans-serif;background:#ffd96a;border:2px solid #e3a23a;border-radius:18px;padding:10px 24px;color:#5a3215}.ptop p{margin:6px 0 0;font-size:14px}@media print{.ptop{display:none}}</style></head>
<body><div class="ptop"><button onclick="print()">인쇄하기</button><p>인쇄 창에서 'PDF로 저장'을 고르면 PDF 파일이 돼요.<br>색이 안 나오면 인쇄 창의 '설정 더보기'에서 '배경 그래픽'을 켜 주세요.</p></div><div id="book"><div id="bookIn">${$('bookIn').innerHTML}</div></div></body></html>`}
$('bookP').addEventListener('click',()=>{try{window.print()}catch(e){bookMsg('인쇄가 안 되면 "수첩 파일로 저장"을 써 주세요.')}});
$('bookD').addEventListener('click',()=>{if(!DL){bookMsg('이 화면에서는 파일 저장을 쓸 수 없어요. "그림으로 저장"을 써 주세요.');return}const name=`병아리수첩${S.bw&&S.bw.name?'_'+S.bw.name:''}.html`;
  DL.save({filename:name,data:new Blob([bookHTML()],{type:'text/html'})}).then(()=>bookMsg(`"${name}" 파일을 저장했어요. 파일을 열어 '인쇄하기'를 누르면 인쇄하거나 PDF로 저장할 수 있어요.`)).catch(()=>bookMsg('파일을 저장하지 못했어요. "그림으로 저장"을 써 주세요.'))});
function loadH2C(){const one=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});return window.html2canvas?Promise.resolve():one('https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js')}
$('bookI').addEventListener('click',async()=>{const box=$('bookImg');if(!box.hidden){box.hidden=true;$('bookIn').hidden=false;$('bookI').textContent='그림으로 저장';bookMsg('');return}
  bookMsg('수첩을 그림으로 만들고 있어요...');try{await loadH2C();const secs=[...$('bookIn').querySelectorAll('.bkp')];box.innerHTML='';
    for(let i=0;i<secs.length;i++){bookMsg(`수첩을 그림으로 만들고 있어요... (${i+1}/${secs.length})`);const c=await html2canvas(secs[i],{backgroundColor:'#fffaf0',scale:Math.min(2,(window.devicePixelRatio||1)),ignoreElements:e=>e.classList&&e.classList.contains('bkdel')});
      const im=new Image();im.src=c.toDataURL('image/png');im.alt=`병아리 수첩 ${i+1}쪽`;box.appendChild(im)}
    box.hidden=false;$('bookIn').hidden=true;$('bookI').textContent='수첩으로 돌아가기';bookMsg('폰에서는 그림을 길게 눌러 "사진에 저장", 컴퓨터에서는 오른쪽 클릭해서 "이미지 저장"을 골라 주세요.')}
  catch(e){bookMsg('그림을 만들지 못했어요. 화면을 캡처해서 저장해 주세요.')}});
/* 수첩 창에 목표 줄 */
const _openDiary=openDiary;
openDiary=function(){_openDiary.apply(this,arguments);let g=$('goalRow');if(!g){g=document.createElement('div');g.id='goalRow';$('diaryH').before(g)}
  g.innerHTML=`<span>${esc(goalLine())}</span><button data-gp>목표 바꾸기</button><button data-bk>${S.grad?'수첩 보기':'수첩 미리 보기'}</button>`};
document.addEventListener('click',e=>{const t=e.target.closest('[data-gp],[data-bk]');if(!t)return;if('gp' in t.dataset){if(S.grad){toast('이미 졸업했어요');return}goalPick()}else if('bk' in t.dataset)openBook()});

/* 시험 모드 (김작가님 확인용) */
function testMark(){const B=document.body.dataset;B.test=S&&S.test?'1':'';B.done=S&&!play&&S.grad?'1':'';B.canend=S&&!play&&(S.grad||allChickD().length)?'1':'';const d=$('doneBar');if(d)d.hidden=!(S&&!play&&S.grad&&$('start').hidden);const e=$('endB');if(e)e.textContent=S&&S.grad?'병아리 수첩 보기':'여기서 마치고 수첩 만들기'}
function testOpen(){closePanels();if(!S.test){dlg('<b>시험 모드</b><br>날짜를 건너뛰고 포인트를 받아서 빠르게 확인하는 모드예요.<br><small>켜면 이 판은 배지와 기록에 들어가지 않아요.</small>',[['그만두기'],['시험 모드 켜기',()=>{S.test=1;save();testMark();setTimeout(testOpen,50)}]]);return}
  dlg(`<b>시험 모드</b><div class="gpk">${[['inc18','부화 18일째로'],['hatch','바로 부화시키기'],['br7','육추 7일째로'],['br14','육추 14일째로'],['br20','졸업 하루 전으로'],['pt','포인트 1000P 받기'],['mis','오늘 할 일 모두 완료']].map(([k,n])=>`<button data-tj="${k}">${n}</button>`).join('')}</div>`,[['닫기']])}
function setBorn(n){let any=0;for(let i=0;i<penCount();i++)withPen(i,()=>{for(const d of S.chicks){d.born=Math.floor(S.day)-(n-1);any=1}});return any}
document.addEventListener('click',e=>{const b=e.target.closest('[data-tj]');if(!b||!b.dataset.tj||!S||!S.test)return;const k=b.dataset.tj;$('dlg').hidden=true;
  if(k==='inc18'||k==='hatch'){if(!S.inc){if(!eggStock().length)S.inv.egg_tojong=(S.inv.egg_tojong|0)+6;setEggs()}S.inc.start=S.day-(k==='inc18'?17:CFG.hatchDay-1);S.inc.eggs.forEach(e=>{e.hp=1});toast(k==='hatch'?'알이 곧 깨어나요':'부화 18일째로 옮겼어요');go('inc')}
  else if(k.startsWith('br')){const n=+k.slice(2);if(!setBorn(n)){toast('먼저 병아리를 부화시켜 주세요');return}S.gradAsked=-1;toast(`병아리가 태어난 지 ${n}일째예요`);go('brooder')}
  else if(k==='pt'){S.pt+=1000;toast('+1000P')}
  else if(k==='mis'&&S.mis){for(const m of S.mis.list)m.c=MIS[m.k][1];renderMis();toast('오늘 할 일을 모두 마쳤어요')}
  save();renderHud()});
$('testB').addEventListener('click',testOpen);
const _earned=earned;earned=function(){return S&&S.test?[]:_earned()};

/* 기르기 기록: 숫자로 저절로 세기 (예전 판은 지금부터 0으로 세기 시작) */
function st2(){if(!S.st2)S.st2={egg:{},out:0,feed:0,sn:{},water:0,cure:{vit:0,shot:0},fix:0,earn:0,pt0:S.pt,since:gDay()};return S.st2}
const _setEggs2=setEggs;setEggs=function(){const had=!!S.inc;const r=_setEggs2.apply(this,arguments);try{if(!had&&S.inc){const t=st2();for(const e of S.inc.eggs)t.egg[e.b]=(t.egg[e.b]|0)+1}
    if(!had&&S.inc){const F=S.inc.eggs.filter(e=>e.fert&&e.dd==null),r=Math.random();let k=r<.15?0:r<.75?1:2;k=Math.min(k,F.length>=5?2:F.length>=2?1:0);for(let j=0;j<k;j++){const e=F.splice(Math.random()*F.length|0,1)[0];e.dd=5+(Math.random()*5|0)}}}catch(e){}return r};
const _cand=candleAns;candleAns=function(keep){try{if(!keep)st2().out++}catch(e){}return _cand.apply(this,arguments)};
const _useFeed=useFeed;useFeed=function(n){const ok=_useFeed.apply(this,arguments);try{if(ok&&!play&&S){st2().feed+=n;if(chicks.length&&scene==='brooder'&&!(S.ph||[]).includes('feed'))setTimeout(()=>autoSnap('feed','처음 모이 주는 날'),1800)}}catch(e){}return ok};
const _grab=grabSnack;grabSnack=function(){const k=snackSel,had=S&&(S.inv['sn_'+k]|0);const r=_grab.apply(this,arguments);try{if(S&&!play&&k&&(S.inv['sn_'+k]|0)<had){const t=st2();const first=!t.sn[k];t.sn[k]=(t.sn[k]|0)+1;
  if(first){logE(`처음으로 ${SNACKS[k].n}${eul(SNACKS[k].n)} 줬어요`);if(!(S.ph||[]).includes('snack'))setTimeout(()=>autoSnap('snack',`${SNACKS[k].n} 주는 날`),2600)}}}catch(e){}return r};
const _fillW=fillWater;fillWater=function(){const w=S.br.w;const r=_fillW.apply(this,arguments);try{if(S.br.w>w+1)st2().water++}catch(e){}return r};
const _cure=cure;cure=function(id,kind){const d=S.chicks.find(d=>d.id===id),was=d&&JSON.stringify([d.sick,d.weak]);const r=_cure.apply(this,arguments);try{if(d&&JSON.stringify([d.sick,d.weak])!==was){const t=st2(),k=kind||(was.startsWith('[2')?'shot':'vit');t.cure[k]=(t.cure[k]|0)+1;logE(`${d.name}${eul(d.name)} ${k==='shot'?'주사':'영양제'}로 치료했어요`)}}catch(e){}return r};
const _fixEv=fixEvent;fixEvent=function(){const had=!!S.ev;const r=_fixEv.apply(this,arguments);try{if(had&&!S.ev){st2().fix++;if(st2().fix===1)logE('처음으로 부화기 고장을 고쳤어요')}}catch(e){}return r};
const _addPt=addPt;addPt=function(n){try{if(S&&!play&&n>0)st2().earn+=n}catch(e){}return _addPt.apply(this,arguments)};
function statPage(){const t=st2(),r=recOf(),L=allChickD().sort((a,b)=>a.born-b.born),nm=(BREED_LIST.find(b=>b[0])&&0)||0;
  const bn=id=>(BINFO[id]||{name:id}).name,eggN=Object.values(t.egg).reduce((a,b)=>a+b,0),days=Math.max(1,gDay()-t.since+1);
  const eggs=Object.keys(t.egg).map(k=>`${bn(k)} ${t.egg[k]}개`).join(', ')||'아직 없어요';
  const sn=Object.keys(SNACKS).filter(k=>t.sn[k]).map(k=>`<span class="mchip"><svg viewBox="-12 -12 24 24">${snackSvg(k)}</svg>${SNACKS[k].n} ${t.sn[k]}번</span>`).join('')||'아직 없어요';
  const jar=x=>Math.round(x/CFG.br.jarFeed*10)/10,tier=k=>S.fac[k]?`${tierOf(k)}단계`:'없음',spent=Math.max(0,t.pt0+t.earn-S.pt);
  const fac=[`부화기: ${S.fac.inc==='premium'?'고급 부화기':'기본 부화기'}`,`육추기: ${S.fac.brood==='premium'?'고급 육추기':'기본 육추기'} ${penCount()}칸`,`보온등: ${S.fac.lampP?'고급 보온등':'기본 보온등'}`,`자동급수기: ${tier('autoW')}`,`자동모이주기: ${tier('autoF')}`].join('<br>');
  const row=(ic,k,v)=>`<tr><td class="ti">${ic}</td><th>${k}</th><td>${v}</td></tr>`;
  return`<section class="bkp"><h2>기르기 기록</h2><table class="bkst">
  ${row(eggSvg('#f1e2c8'),'넣은 알',`${eggN}개<br><small>${eggs}</small>`)}
  ${row(eggSvg('#e8e0d0'),'검란으로 꺼낸 알',`${t.out}개`)}
  ${row(faceSvg('#f3d36a'),'태어난 병아리',`${S.stat.hatched|0}마리<br><small>${L.map(d=>esc(d.name)).join(', ')||'-'}</small>`)}
  ${row('🌾','준 모이',`모이통 ${jar(t.feed)}통 분량<br><small>병아리와 지낸 날 하루 평균 ${jar(t.feed/Math.max(1,r.cd))}통</small>`)}
  ${row('🐛','준 간식',sn)}
  ${row('💧','물 채우기',`${t.water}번`)}
  ${row('🧻','패드 갈기',`${S.padN|0}번`)}
  ${row('💊','치료',`영양제 ${t.cure.vit|0}번 · 주사 ${t.cure.shot|0}번`)}
  ${row('🔧','고친 고장',`${t.fix}번`)}
  ${row('🏠','쓴 시설',fac)}
  ${row('⭐','포인트',`모은 포인트 ${t.earn}P · 쓴 포인트 ${spent}P<br><small>지금 ${S.pt}P · 레벨 ${lv()}</small>`)}
  ${row('✋','돌본 날',`직접 돌본 날 ${Math.max(0,r.cd-r.auto)}일 · 자동 ${r.auto}일`)}
  </table>${t.since>1?`<p class="bkn">숫자 기록은 ${t.since}일째부터 셌어요.</p>`:''}</section>`}
/* 병아리별 간식·검란 기록·아이 이름 */
const _snE=snackEaten;snackEaten=function(c,s){try{if(c&&c.d&&s&&!play){const m=c.d.snk=c.d.snk||{};m[s.k]=(m[s.k]|0)+1}}catch(e){}return _snE.apply(this,arguments)};
const _cand2=candleAns;candleAns=function(keep){try{const i=CD.idx[CD.k],e=S.inc.eggs[i],[kind]=eggKind(e,incDayN());S.cl=S.cl||[];S.cl.push([incDayN(),keep?1:0,kind==='fert'?1:0,e.b]);if(S.cl.length>400)S.cl.splice(0,S.cl.length-400);if(!keep&&kind==='inf')logE('검란해서 무정란을 꺼냈어요');if(!keep&&kind==='dead')logE('자라다 멈춘 알을 알아채고 꺼냈어요')}catch(e){}return _cand2.apply(this,arguments)};
const cleanN=v=>(v||'').replace(/[<>&"'\\]/g,'').trim().slice(0,10);
function askPname(then){dlg(`<b>졸업장에 들어갈 이름</b><br>병아리를 기른 사람의 이름을 적어 주세요.<br><input id="pnI" maxlength="10" value="${esc(S.pname||'')}" aria-label="이름">`,[['나중에',()=>then&&then()],['이름 넣기',()=>{const v=cleanN($('pnI').value);if(v){S.pname=v;save()}then&&then()}]])}
const _grad=graduate;graduate=function(){const first=!S.grad;const r=_grad.apply(this,arguments);try{if(S.grad&&!S.grad.date)S.grad.date=new Date().toLocaleDateString('ko-KR');save();}catch(e){}return r};

function diplomaPage(){if(S.grad&&S.grad.early)return'';const n=allChickD().length,s=STAGES.find(x=>x[0]===(S.grad?S.grad.stage:S.goal||1))||STAGES[0];
  return`<section class="bkp dip"><div class="dipin"><small>《경태의 병아리》</small><h1>${s[1]}장</h1><p class="dipn">이름: <b>${S.pname?esc(S.pname):'<span class="blank"></span>'}</b></p>
  <p>위 어린이는 병아리 ${n}마리를 ${s[2]} 동안<br>${recOf().pen<=2?'정성껏 돌보아':'끝까지 돌보아'} ${s[1]}을 하였기에<br>이 졸업장을 줍니다.</p>
  <p class="dipd">${S.grad&&S.grad.date?S.grad.date:'(졸업하면 날짜가 들어가요)'}</p><p class="dips">경태의 병아리 농장</p>
  <div class="dipb">${(S.grad?BADGES.filter(b=>S.grad.badges.includes(b[0])):[]).map(b=>badgeSvg(b,38)).join('')}</div></div></section>`}
function chickPages(L){const colOf=d=>(BREEDS[d.breed]&&BREEDS[d.breed].variants[d.variant]||{}).base||'#f3d36a';
  return L.map((d,i)=>{const g=d.lg||{},m=d.snk||{},fav=Object.keys(m).sort((a,b)=>m[b]-m[a])[0],sd=(g.sd||[]);
    return`<section class="bkp bkone"><div class="bkoh">${faceSvg(colOf(d))}<div><h2>${esc(d.name)}</h2><small>${esc((BINFO[d.breed]||{name:''}).name)} · ${i+1}번째로 태어남</small></div></div>
    <table class="bkst">
    <tr><th>태어난 날</th><td>게임 ${Math.max(1,Math.floor(d.born)+1)}일째</td></tr>
    <tr><th>지금</th><td>태어난 지 ${ageOf(d)}일</td></tr>
    <tr><th>하트</th><td>❤ ${d.love|0}개</td></tr>
    <tr><th>좋아한 간식</th><td>${fav?`<span class="mchip"><svg viewBox="-12 -12 24 24">${snackSvg(fav)}</svg>${SNACKS[fav].n} ${m[fav]}번</span>`:'아직 간식을 못 먹었어요'}</td></tr>
    <tr><th>내가 하고 싶은 말</th><td>${bwPer(d)}</td></tr>
    <tr><th>아팠던 날</th><td>${sd.length?sd.map(x=>`${x}일째`).join(', '):(g.sc?`${g.sc}번`:'한 번도 안 아팠어요')}</td></tr>
    </table></section>`}).join('')}
function candlePage(){const L=S.cl||[];if(!L.length)return`<section class="bkp"><h2>검란 기록</h2><p class="bkn">검란을 하면 날짜별로 여기에 남아요.</p></section>`;
  const by={};for(const [d,k,f,b] of L)(by[d]=by[d]||[]).push([k,f,b]);
  const shell=b=>(BREED_LIST.find(x=>x[0]===b)||[])[4]||'#f1e2c8';
  return`<section class="bkp"><h2>검란 기록</h2><p class="bkn">알을 불빛에 비춰 본 날마다 남긴 기록이에요. ✕는 꺼낸 알이에요.</p><ul class="bkd bkcl">${Object.keys(by).map(Number).sort((a,b)=>a-b).map(d=>{const a=by[d],out=a.filter(x=>!x[0]).length,live=a.filter(x=>x[1]).length;
    return`<li><b>부화 ${d}일째</b><span class="clr">${a.map(([k,f,b])=>`<i class="${k?'':'out'}${f?' live':''}">${eggSvg(shell(b))}</i>`).join('')}</span><small>${a.length}개 살펴봄 · 자라는 알 ${live}개${out?` · 무정란 ${out}개 꺼냄`:''}</small></li>`}).join('')}</ul></section>`}
const teacherPage=()=>{const t=bw().tch;return`<section class="bkp tch"><h2>선생님 한마디</h2>${t.m==='type'&&t.t?`<p class="bwt">${esc(t.t)}</p>`:'<div class="lines"></div>'}<p class="dips">선생님 <span class="blank"></span></p></section>`};
/* 수첩 만들기: 이름·느낀 점·하고 싶은 말·선생님 한마디 (타이핑 또는 손으로 쓰기) */
function bw(){S.bw=S.bw||{};const w=S.bw;w.feel=w.feel||{m:'type',t:''};w.msg=w.msg||{m:'type',t:''};w.tch=w.tch||{m:'hand',t:''};w.per=w.per||{};if(w.name==null)w.name=S.pname||'';return w}
const BWF=[['feel','기르고 나서 느낀 점','병아리를 기르며 즐거웠던 일, 힘들었던 일, 새로 알게 된 것을 적어요 (50~300자)',300],['msg','병아리들에게 하고 싶은 말','병아리들에게 마음을 전해요 (20~200자)',200],['tch','선생님 한마디','선생님이 써 주시는 칸이에요. 인쇄해서 손으로 써도 돼요',200]];
function bwPer(d){const t=bw().per[d.id];return t?esc(t):'<span class="blank wide"></span>'}
function openWrite(){const w=bw(),L=allChickD().sort((a,b)=>a.born-b.born);closePanels();$('book').hidden=false;
  $('bookIn').innerHTML=`<section class="bkp bwf"><h2>병아리 수첩 만들기</h2><p class="bkn">다 쓰면 '수첩 완성하기'를 눌러요. 나중에 수첩에서 다시 고칠 수 있어요.</p>
  <label>기른 사람 이름 <small>(졸업장에 들어가요)</small><input id="bwN" maxlength="10" value="${esc(w.name)}"></label>
  ${BWF.map(([k,n,h,mx])=>{const f=w[k];return`<div class="bwk"><b>${n}</b><div class="bwm"><button data-bwm="${k}:type" class="${f.m==='type'?'on':''}">지금 타이핑하기</button><button data-bwm="${k}:hand" class="${f.m==='hand'?'on':''}">인쇄해서 손으로 쓰기</button></div>
    ${f.m==='type'?`<textarea id="bw_${k}" maxlength="${mx}" rows="4" placeholder="${h}">${esc(f.t)}</textarea>`:'<p class="bkn">인쇄본에 줄 그은 빈칸이 생겨요.</p>'}</div>`}).join('')}
  ${phPickHTML()}
  ${L.length?`<div class="bwk"><b>병아리마다 한마디 <small>(쓰고 싶은 병아리만, 40자)</small></b>${L.map(d=>`<label class="bwp">${esc(d.name)}<input data-bwp="${d.id}" maxlength="40" value="${esc(w.per[d.id]||'')}"></label>`).join('')}</div>`:''}
  <div class="bwbtn"><button data-bwdone class="pri">수첩 완성하기</button></div></section>`}
function bwRead(){const w=bw();try{for(const el of document.querySelectorAll('[data-bwp]'))w.per[el.dataset.bwp]=String(el.value||'').replace(/[<>]/g,'').trim().slice(0,40)}catch(e){}const n=$('bwN');if(n&&n.value!=null){w.name=cleanN(n.value);S.pname=w.name}
  for(const [k] of BWF){const t=$('bw_'+k);if(w[k].m==='type'&&t&&t.value!=null)w[k].t=String(t.value).replace(/[<>]/g,'').slice(0,300)}
  try{for(const el of document.querySelectorAll('[data-bwp]'))w.per[el.dataset.bwp]=String(el.value||'').replace(/[<>]/g,'').trim().slice(0,40)}catch(e){}}
document.addEventListener('click',e=>{const m=e.target.closest('[data-bwm],[data-bwdone],[data-bwed]');if(!m)return;
  if(m.dataset.bwm){bwRead();const [k,v]=m.dataset.bwm.split(':');bw()[k].m=v;save();openWrite()}
  else if('bwdone' in m.dataset){bwRead();const w=bw();if(!w.bwPt&&!(S.test)){const n=realLen((w.feel.t||'')+(w.msg.t||''));let p=0;for(const [mn,v] of DIARY_PT)if(n>=mn)p=v;if(p){w.bwPt=1;setTimeout(()=>{addPt(p*2);toast(`수첩에 마음을 담아 썼어요 +${p*2}P`)},400)}}save();openBook()}
  else if('bwed' in m.dataset)openWrite()});
function writtenPages(){const w=bw(),blk=(f)=>f.m==='type'&&f.t?`<p class="bwt">${esc(f.t)}</p>`:'<div class="lines"></div>';
  return`<section class="bkp mine2"><h2>기르고 나서 느낀 점</h2>${blk(w.feel)}<p class="dips">${w.name?esc(w.name):'<span class="blank"></span>'}</p></section>
  <section class="bkp mine2"><h2>병아리들에게 하고 싶은 말</h2>${blk(w.msg)}</section>`}
const _fillF=fillFeed;fillFeed=function(){const k=fk(),h=S.inv[k]||0;const r=_fillF.apply(this,arguments);try{const used=h-(S.inv[k]||0);if(used>0&&!play){st2().feed+=used;if(chicks.length&&scene==='brooder'&&!(S.ph||[]).includes('feed'))setTimeout(()=>autoSnap('feed','처음 모이 주는 날'),1800)}}catch(e){}return r};
/* 중간에 마치기 · 마친 판은 보기만 */
function finishEarly(){const o=oldest();if(!o)return;const a=ageOf(o),full=a>=21;
  dlg(full?`<b>삐약이 졸업을 할까요?</b><br>병아리가 ${a}일째예요. 졸업하면 졸업장과 수첩을 받아요.<br><small>마친 판은 더 기를 수 없고 보기만 할 수 있어요.</small>`
    :`<b>여기서 마칠까요?</b><br>병아리가 ${a}일째예요. 지금 마치면 사진·기록·배지가 담긴 수첩을 받아요.<br>졸업장은 21일을 다 채워야 받을 수 있어요.<br><small>마친 판은 더 기를 수 없고 보기만 할 수 있어요.</small>`,
    [['계속 기르기'],[full?'졸업하기':'여기서 마치기',()=>{if(full){graduate();return}const b=earned();try{logE(`${a}일째에 기르기를 마쳤어요`);autoSnap('grad','마친 날')}catch(e){}
      S.grad={at:S.day,stage:stg()[0],early:1,days:a,badges:b.map(x=>x[0]),n:allChickD().length,date:new Date().toLocaleDateString('ko-KR')};addPt(30*b.length);save();testMark();openWrite()}]])}
$('endB').addEventListener('click',()=>{closePanels();if(S.grad)openBook();else finishEarly()});
$('doneNew').addEventListener('click',()=>{$('book').hidden=true;askNew()});
const _tick=tick;tick=function(){if(S&&!play&&S.grad){S.last=Date.now();return}return _tick.apply(this,arguments)};
{let n=0,t0=0;$('saveNote').addEventListener('click',()=>{const t=Date.now();n=t-t0<700?n+1:1;t0=t;if(n>=5){n=0;testOpen()}})}
setTimeout(testMark,300);setInterval(testMark,2000);
/* 사진첩(갤러리): 30장 보관, 크게 보기·지우기·저장, 수첩에 넣을 사진 4장/8장 고르기 */
function selPh(){const w=bw(),L=phList(),n=w.phN||4;if(w.phSel)w.phSel=w.phSel.filter(id=>L.some(p=>p.id===id));if(!w.phSel||(!w.phSel.length&&!w.phPicked)){const au=L.filter(p=>p.auto);w.phSel=(au.length?au:L).slice(0,n).map(p=>p.id)}return w.phSel.map(id=>L.find(p=>p.id===id)).filter(Boolean).slice(0,n)}
function phPickHTML(){const w=bw(),L=phList(),n=w.phN||4;selPh();
  if(!L.length)return`<div class="bwk"><b>수첩에 넣을 사진</b><p class="bkn">찍은 사진이 없어요. 육추장에서 '사진' 버튼으로 찍을 수 있어요.</p></div>`;
  return`<div class="bwk"><b>수첩에 넣을 사진 <small>(${w.phSel.length}/${n}장 골랐어요)</small></b><div class="bwm"><button data-phn="4" class="${n===4?'on':''}">4장 넣기</button><button data-phn="8" class="${n===8?'on':''}">8장 넣기</button><button data-phn="12" class="${n===12?'on':''}">12장 넣기</button></div>
  <div class="gpick">${L.map(p=>`<button data-phs="${p.id}" class="${w.phSel.includes(p.id)?'on':''}"><img src="${p.img}" alt=""><small>${esc(p.lb)}</small></button>`).join('')}</div></div>`}
document.addEventListener('click',e=>{const t=e.target.closest('[data-phs],[data-phn]');if(!t)return;bwRead();const w=bw();selPh();
  w.phPicked=1;if(t.dataset.phn){w.phN=+t.dataset.phn;w.phSel=w.phSel.slice(0,w.phN)}else{const id=+t.dataset.phs,i=w.phSel.indexOf(id);if(i>=0)w.phSel.splice(i,1);else if(w.phSel.length>=(w.phN||4)){toast(`${w.phN||4}장까지 고를 수 있어요. 다른 사진을 먼저 빼 주세요`);return}else w.phSel.push(id)}
  save();openWrite()});
let galV=null,galPx=0;
function openGal(){closePanels();galV=null;$('gal').hidden=false;renderGal()}
function renderGal(){const L=phList(),box=$('galIn');
  if(galV!=null){const p=L.find(x=>x.id===galV);if(!p){galV=null;return renderGal()}
    box.innerHTML=`<h2>${esc(p.lb)} <small>${p.d}일째</small></h2><img class="gbig${galPx?' px':''}" src="${galPx&&PXC[p.id]?PXC[p.id]:p.img}" alt="">${p.nm?`<p class="bkn">${esc(p.nm)}</p>`:''}
    <div class="mnav"><button data-gback>목록으로</button>${PEND?`<button data-gdel="${p.id}" class="pri">이 사진 지우고 새 사진 넣기</button>`:`<button data-g8="${p.id}">${galPx?'그대로 보기':'8비트로 보기'}</button><button data-gsave="${p.id}">${galPx?'8비트 그림 저장':'내 기기에 저장'}</button><button data-gdel="${p.id}">지우기</button>`}</div><p id="galM" class="bkn">${DL?'':'저장: 폰에서는 사진을 길게 눌러 "사진에 저장", 컴퓨터에서는 오른쪽 클릭해서 "이미지 저장"을 골라 주세요.'}</p>`;return}
  box.innerHTML=`<h2>사진첩 <small>${L.length}/${PH_MAX}장</small></h2>${PEND?`<p class="bkmsg">사진첩이 가득 찼어요. 지울 사진을 하나 골라 주세요. 지우면 방금 찍은 '${esc(PEND.lb)}' 사진이 들어가요.</p>`:'<p class="bkn">사진을 누르면 크게 보고, 저장하거나 지울 수 있어요. 수첩에 넣을 사진은 수첩을 만들 때 골라요.</p>'}
  <div class="gpick">${L.length?L.map(p=>`<button data-gv="${p.id}"><img src="${p.img}" alt=""><small>${esc(p.lb)} · ${p.d}일째</small></button>`).join(''):'<p class="bkn">아직 찍은 사진이 없어요.</p>'}</div>${PEND?'<div class="mnav"><button data-gskip>새 사진 넣지 않기</button></div>':''}`}
function dataBlob(u){const [h,b]=u.split(','),bin=atob(b),a=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)a[i]=bin.charCodeAt(i);return new Blob([a],{type:(h.match(/:(.*?);/)||[])[1]||'image/jpeg'})}
document.addEventListener('click',e=>{const t=e.target.closest('[data-gv],[data-gback],[data-gdel],[data-gsave],[data-gskip],[data-g8]');if(!t)return;const D=t.dataset;
  if(D.g8){const p=phList().find(x=>x.id===+D.g8);if(!p)return;if(galPx){galPx=0;renderGal();return}px8Of(p).then(()=>{galPx=1;renderGal()}).catch(()=>toast('8비트 그림으로 바꾸지 못했어요'));return}
  if(D.gv){galV=+D.gv;galPx=0;renderGal()}else if('gback' in D){galV=null;renderGal()}
  else if('gskip' in D){PEND=null;toast('새 사진은 넣지 않았어요');renderGal()}
  else if(D.gdel){const id=+D.gdel,L=phList().filter(p=>p.id!==id);if(PEND){L.push(PEND);toast(`'${PEND.lb}' 사진을 넣었어요`);PEND=null}else toast('사진을 지웠어요');phSave(L);const w=bw();if(w.phSel)w.phSel=w.phSel.filter(x=>x!==id);save();galV=null;renderGal()}
  else if(D.gsave){const p=phList().find(x=>x.id===+D.gsave);if(!p)return;if(!DL){$('galM').textContent='폰에서는 사진을 길게 눌러 "사진에 저장", 컴퓨터에서는 오른쪽 클릭해서 "이미지 저장"을 골라 주세요.';return}
    DL.save({filename:`병아리사진_${p.d}일째_${p.lb}${galPx?'_8비트.png':'.jpg'}`,data:dataBlob(galPx&&PXC[p.id]?PXC[p.id]:p.img)}).then(()=>{$('galM').textContent='사진을 저장했어요.'}).catch(()=>{$('galM').textContent='저장하지 못했어요. 사진을 길게 누르거나 오른쪽 클릭해서 저장해 주세요.'})}});
$('galB').addEventListener('click',()=>{unlockAudio();openGal()});$('galX').addEventListener('click',()=>{$('gal').hidden=true;if(PEND){toast('사진첩이 가득 차서 새 사진은 넣지 않았어요');PEND=null}});
function chunk4(items){const out=[];for(let i=0;i<items.length;i+=4)out.push(`<section class="bkp phpg"><h2>사진${items.length>4?` ${i/4+1}`:''}</h2><div class="bkph">${items.slice(i,i+4).join('')}</div></section>`);return out.join('')}
/* 8비트 그림: 원본은 두고, 보여 주거나 저장할 때만 바꾸기. 팔레트는 우리 그림책 색에서 뽑음 */
const PAL8=['#2e1f17','#5b3a26','#8a5a34','#b9824e','#d9a86a','#f0cf8f','#fff3d6','#ffffff','#f6c84a','#e99a2c','#d0643a','#a8423a','#e98a9a','#f4c6c8','#7fb070','#4f7f4a','#9ccfd0','#5a9ec0','#7a7f9a','#c9c3b8'].map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
const PXC={};
function px8(src,cols=120){return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{try{const w=cols,h=Math.max(1,Math.round(cols*im.height/im.width)),a=document.createElement('canvas');a.width=w;a.height=h;const g=a.getContext('2d');g.drawImage(im,0,0,w,h);
  const d=g.getImageData(0,0,w,h),p=d.data;for(let i=0;i<p.length;i+=4){let b=0,bd=1e9;for(let k=0;k<PAL8.length;k++){const c=PAL8[k],e=(p[i]-c[0])**2*.3+(p[i+1]-c[1])**2*.59+(p[i+2]-c[2])**2*.11;if(e<bd){bd=e;b=k}}p[i]=PAL8[b][0];p[i+1]=PAL8[b][1];p[i+2]=PAL8[b][2]}g.putImageData(d,0,0);
  const S2=Math.max(3,Math.round(480/w)),o=document.createElement('canvas');o.width=w*S2;o.height=h*S2;const og=o.getContext('2d');og.imageSmoothingEnabled=false;og.drawImage(a,0,0,o.width,o.height);ok(o.toDataURL('image/png'))}catch(e){no(e)}};im.onerror=no;im.src=src})}
function px8Of(p){if(PXC[p.id])return Promise.resolve(PXC[p.id]);return px8(p.img).then(u=>PXC[p.id]=u)}
function phSrc(p){return bw().px&&PXC[p.id]?PXC[p.id]:p.img}
async function bookPx(on){const w=bw();w.px=on?1:0;save();if(on){bookMsg('사진을 8비트 그림으로 바꾸고 있어요...');try{for(const p of selPh())await px8Of(p);bookMsg('')}catch(e){w.px=0;bookMsg('8비트 그림으로 바꾸지 못했어요.')}}openBook()}
$('bookX8').addEventListener('click',()=>bookPx(!bw().px));
