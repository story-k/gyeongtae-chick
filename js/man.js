/* 매뉴얼: 그림책처럼 넘겨 보는 게임 안내서 */
function manPages(){const C=CFG,B=C.br,P=C.pt,ic=id=>{const e=$(id),v=e&&e.querySelector&&e.querySelector('svg');return v&&v.outerHTML?`<span class="mic">${v.outerHTML}</span>`:''};
  const chip=t=>`<span class="mbtn">${t}</span>`,row=(i,t)=>`<li class="mrw">${i}<span>${t}</span></li>`,list=a=>`<ul class="mrl">${a.map(([i,t])=>row(i,t)).join('')}</ul>`;
  return[
 ['경태의 병아리',`${faceSvg('#f3d36a')}${list([[eggSvg('#f1e2c8'),'알을 따뜻하게 품어 병아리로 깨워요.'],[faceSvg('#e9b877'),'병아리를 21일 동안 돌봐요.'],[chip('졸업'),'21일이 되면 <b>삐약이 졸업</b>!'],[ic('diaryB'),'기른 기록이 <b>병아리 수첩</b>이 돼요.']])}<p class="mnote">아래 '화면 둘러보기 다시 보기'를 누르면 게임 화면에서 버튼을 하나씩 알려 줘요.</p>`],
 ['처음 시작하기',list([[chip('새 게임'),'시작 화면에서 눌러요.'],[chip('미션형'),'할 일을 다 하면 다음 날로. 처음엔 이걸 추천해요.'],[chip('3일형'),'진짜 시간이 흘러요. 밤과 학교 시간엔 자동으로 돌봐 줘요.'],[chip('수동'),'내가 직접 돌볼 땐 위쪽 버튼을 "수동"으로!']])],
 ['부화기에서 매일 할 일',`${list([[chip('알 넣기'),'이 버튼을 눌러 알을 넣어요.'],[chip('온도·습도'),'이 버튼을 눌러 숫자를 맞춰요.'],[chip('검란하기'),'알 속을 불빛에 비춰 봐요. 안 자라는 알은 빼요.'],[chip('다음 날로'),'할 일을 다 하면 눌러요.']])}<p class="mnote">${C.hatchDay}일째에 알이 깨어나요!</p>`],
 ['육추장에서 매일 할 일',`${list([[chip('모이통'),'눌러서 모이를 채워요.'],[chip('물통'),'눌러서 물을 채워요. 물은 공짜!'],[chip('패드'),'똥이 많아지면 눌러서 갈아요.'],[chip('보온등'),'눌러서 온도를 맞춰요.']])}<p class="mnote">화면에 있는 물건을 직접 눌러요.</p>`],
 ['병아리와 놀기',list([[chip('손'),'쓰다듬으면 하트가 생겨요. 끌어서 옮길 수도 있어요.'],[chip('모이 주기'),'바닥에 모이를 뿌려요.'],[chip('함께 놀기'),'깃털로 놀아 줘요.'],[chip('간식'),'밀웜 같은 간식을 줘요.'],[chip('재우기'),'집에 넣어 재워요.'],[ic('chickB'),'배부름과 하트를 봐요.']])],
 ['포인트',`${list([[chip('+P'),'할 일을 하면 포인트가 생겨요.'],[chip('+P'),'하루를 잘 돌보면 더 많이 생겨요.'],[chip('-P'),'물·모이가 떨어지거나 더러우면 줄어요.'],[chip('주사'),'많이 아프면 주사가 필요해요. 비싸요!']])}<p class="mnote">아프기 전에 패드를 갈고, 물·모이를 채워요.</p>`],
 ['상점과 가방',list([[ic('shopB'),'알, 모이, 간식, 패드, 장비를 사요.'],[ic('invB'),'산 물건이 들어 있어요. 다시 팔 수도 있어요.'],[chip('빠른 칸'),'아래 빈칸에 자주 쓰는 물건을 넣어요.'],[chip('Lv'),'레벨이 오르면 새 물건이 열려요.']])],
 ['고장 고치기',`<p>부화기가 고장 나면 빨리 고쳐요!</p>${list([[chip('나사'),'나사 4개를 눌러 조여요.'],[chip('손잡이'),'손잡이를 빠르게 눌러요.'],[chip('전선'),'같은 색 단자끼리 이어요.'],[chip('불빛'),'불빛이 켜진 순서대로 눌러요.'],[chip('톱니'),'톱니를 눌러 빨간 표시를 위로!']])}`],
 ['사진과 수첩',`${list([[ic('camB'),'사진을 찍어요.'],[ic('galB'),'사진을 모아 봐요. 30장까지!'],[ic('diaryB'),'오늘 일을 적어요.'],[chip('졸업'),'졸업하면 수첩을 만들고 저장해요.']])}<div class="mrow">${BADGES.map(b=>`<span class="mchip">${badgeSvg(b,30)}${b[1]}</span>`).join('')}</div>`],
 ['꼭 알아 둘 것',`${list([[chip('기기'),'같은 기기, 같은 브라우저로 들어와야 이어서 할 수 있어요.'],[chip('밤'),'밤과 학교 시간에는 자동으로 돌봐 줘요.'],[chip('메뉴'),'메뉴에서 매뉴얼을 언제든 다시 볼 수 있어요.']])}`]]}
let manI=0;
function openMan(){manI=0;$('man').hidden=false;renderMan()}
function renderMan(){const P=manPages(),[t,b]=P[manI];$('manIn').innerHTML=`<h2>${t}</h2>${b}`;$('manN').textContent=`${manI+1} / ${P.length}`;$('manPv').disabled=manI===0;$('manNx').textContent=manI===P.length-1?'다 봤어요':'다음 쪽'}
$('manPv').addEventListener('click',()=>{if(manI>0){manI--;renderMan()}});
$('manNx').addEventListener('click',()=>{const n=manPages().length;if(manI<n-1){manI++;renderMan()}else $('man').hidden=true});
$('manX').addEventListener('click',()=>{$('man').hidden=true});
$('manB').addEventListener('click',openMan);
