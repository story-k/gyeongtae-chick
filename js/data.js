'use strict';
/* =========================================================
   1. 데이터: 가격·확률·품종 (밸런스는 모두 여기서 조정)
   ========================================================= */
const CFG={
  startPt:1800,                          // 처음 자금
  startInv:{egg_tojong:10,feed:100,pad:7}, // 처음 지급품(사료 100, 패드 7일분)
  startFac:{inc:'basic',brood:'basic',feeder:'manual',water:'manual'},
  pack:10,                               // 종란 한 묶음 개수
  fert:.78,                              // 종란이 유정란일 확률
  luckPer:12,luckFert:.15,               // 무정란을 뺄 때마다 행운 +12, 가득 차면 다음 알 유정란 확률 +15%
  incPerf:{basic:.88,premium:.94},       // 부화기 성능(유정란이 깨어날 기본 확률)
  diffK:.05,                             // 품종 난이도 1단계마다 부화율 -5%
  hatchDay:21,lockDay:18,                // 부화일, 이날까지 검란하고 그 뒤엔 알을 건드리지 않음
  early:.06,rotK:.99,                    // 유정란이 중간에 멈출 확률, 멈춘 알을 오래 두면 다른 알이 받는 영향
  tDip:.45,missTemp:.97,                 // 하루 시작에 온도가 떨어질 확률, 온도가 틀린 채 하루가 지나면
  hBand:[50,60],hLock:[63,72],hDrop:5,hStep:5,hTol:5,missHum:.985, // 습도 범위(평소, 마지막 3일), 하루에 마르는 양, 물 보충·환기 한 번, 틀린 채 하루가 지나면
  incAlert:{basic:false,premium:true},   // 고급 부화기만 온도·습도 이상을 알려 줌
  grace:15,penMax:.2,penFull:600,        // 돌발 사건: 15초 안에 고치면 무사, 늦으면 최대 20%까지(600초에 최대)
  evPerMin:.06,evGapMin:4,evMission:.3,evAway:.3, // 사건 확률(켜 둔 1분마다), 최소 간격(분), 미션형 하루마다, 다시 들어올 때
  mis:{pt:2,xp:10,bonus:40},             // 할 일 하나는 조금(2P), 하루 할 일을 다 하면 큰 보너스 40P
  pt:{check:2,adj:3,cand:3,diary:2,goodDay:15,fixFast:10,fixOk:3,candOk:3,hatch:20,feed:.5,feedCap:20,grain:.2,jar:.5,bfeed:2,bpad:2,bwater:2,btemp:2,pad:9,padMin:50},  // 돌볼 때마다 조금씩(1~3P), 큰돈은 하루 할 일 보너스. 패드 갈기 9P(패드 1장 약 7P보다 조금 많게)
  /* 모이로 버는 포인트는 늘 모이 값보다 많게: 한 번 뿌리기(모이 2=2.4P) → 16알 다 먹으면 3.2P + 배고픈 병아리가 먹으면 알마다 +1P(하루 20P까지), 모이통 한 번(모이 0.25=0.3P) → 0.5P */ // 잘 돌볼 때 받는 포인트(종란 10개 400P, 달걀 10개 100P 기준)
  feedThrow:2,feedJar:.25,feedLow:12,      // 모이: 한 번 뿌릴 때 2, 모이통에서 한 번 먹을 때 1 줄어듦, 12 이하면 알림
  feedBag:50,feedPrice:60,feedSOS:10,    // 모이 한 자루 50을 60P, 포인트가 모자라면 하루 한 번 비상 모이 10
  br:{per:10,wDay:100,fDay:100,jarFeed:10,dirtDay:55,padAt:50,sickAt:80,shotAt:100,shot:150,vit:60,emptyDay:1,recGrain:.1,recJar:.3,away:.5}, // 육추장: 10마리가 하루에 물 한 통·모이통 한 통·패드 55%(마릿수에 비례). 50%부터 갈기, 80%↑ 한 마리씩 아픔(모이 더 먹으면 회복), 100% 주사 150P. 모이통·물통이 하루 넘게 비면 영양제 60P·주사 150P. 게임을 꺼 둔 동안은 절반 속도
  brt:{dip:.4,hdip:.3,h:[50,70]},          // 육추장: 하루 시작에 보온등 온도가 떨어질 확률, 습도가 틀어질 확률, 알맞은 습도
  pen:{temp:15,hum:10,water:20,feed:20,dirt:20,sick:10,cap:60},  // 관리 소홀 감점(하루 끝에 확인, 아픈 병아리 한 마리마다 10P, 하루 최대 60P, 0P 아래로는 안 내려감)
  pads:{n:7,price:50},                   // 일반 패드 7장 50P
  padsP:{n:7,price:90,slow:.5,pt:16,lv:5},
  feeds:{feedN:{n:'영양 사료',lv:4,bag:50,price:100,full:1.5,rec:2,earn:1.7,d:'배가 더 오래 부르고, 아픈 병아리가 빨리 나아요'},feedP:{n:'프리미엄 사료',lv:10,bag:50,price:160,full:1.8,rec:2.5,earn:2.7,d:'튼튼하게 자라서 나중에 알을 더 많이 낳아요'}},
  kit:{lv:7,vit:2,shot:2,off:.75},       // 구급상자: 영양제 2·주사 2를 25% 싸게
  soon:[['outdoor','야외 사육장',8,'3주가 된 병아리가 마당에서 뛰어놀아요'],['tree','높은 나무·횃대',9,'저녁에 올려 두면 족제비에게서 안전해요'],['dog','달마시안 보디가드',12,'족제비를 막아 줘서 나무에 안 올려도 돼요'],['roof','지붕 색 꾸미기',13,'닭장 지붕 색을 바꿔요'],['fence','울타리 꾸미기',14,'예쁜 울타리를 둘러요'],['flower','꽃밭 꾸미기',15,'닭장 옆에 꽃밭을 만들어요']],    // 고급 패드 7장 90P: 절반 속도로 더러워지고, 갈 때 16P(1장 약 13P보다 많게)
  eggLv:{1:1,2:3,3:5,4:7},               // (예전 판) 지금은 품종마다 BREED_LIST의 레벨로 열림
  sch:{sleep:[22,7],school:[8,15],aca:null,out:3}, // 실시간 모드 시간표(기본값): 잠자는 시간, 평일 학교, 학원(선택), 외출 버튼 3시간. 이 시간엔 기본 유지 모드
  autoFloor:[0,50,80,100], // 자동 장비 단계별로 지키는 높이(1단계 50% 이상, 2단계 80% 이상, 3단계 늘 가득)
  loveBonus:[[10,10],[30,30],[50,50]], // 병아리마다 친밀도 10·30·50에 처음 닿을 때 한 번씩(수동일 때만)
  lvXp:100,hatchXp:20,candXp:10,fixXp:15
};
/* 6품종(싼 것부터): id, 이름, 난이도(부화율), 종란 1개 값, 알 껍데기 색, 살 수 있는 레벨 */
const BREED_LIST=[
  ['tojong','토종닭',1,40,'#e9c79c',1],['brown','갈색 산란계',1,30,'#c98f5e',2],['leghorn','백색 레그혼',1,35,'#f7f3ea',3],
  ['cheonggye','청계',2,55,'#b9dccf',4],['ginkkori','긴꼬리닭',3,65,'#efd8b6',5],['baekbong','백봉오골계',3,80,'#f0e2c9',6]];
/* 예전 판의 품종(저장된 병아리·알을 위해서만 남겨 둠, 상점엔 안 나옴) */
const BREED_OLD=[['rir','로드아일랜드레드',1,45,'#cf9f72'],['silky','실키',2,80,'#f1e3cb'],['ogol','오골계',2,80,'#e8cdab'],['cochin','코친',2,70,'#ddb68c'],['plymouth','플리머스록',2,60,'#dcbb95'],['orpington','오핑턴',2,70,'#dfc099'],['wyandotte','와이언도트',2,70,'#d8b28a'],['sussex','서섹스',2,60,'#ead4b5'],['australorp','오스트랄롭',2,70,'#d9b790'],['brahma','브라마',3,100,'#e5c7a0'],['polish','폴리쉬',3,100,'#f4eee2'],['araucana','아라우카나',3,110,'#b8d8d0'],['marans','마란',3,100,'#93613f'],['hamburg','함부르크',3,90,'#f5f0e5'],['minorca','미노르카',3,90,'#f7f3ea'],['ancona','앙코나',3,90,'#f4eee0'],['serama','세라마',4,130,'#f1e1c9'],['shamo','샤모',4,140,'#e1c19b'],['pekin','페킨',4,130,'#eedfc6']].map(b=>[...b,99]);
const SHORT={tojong:'토종닭',brown:'갈색 산란',leghorn:'레그혼',cheonggye:'청계',ginkkori:'긴꼬리',baekbong:'백봉오골'};
const BINFO=Object.fromEntries([...BREED_LIST,...BREED_OLD].map(([id,name,diff,price,shell,lv])=>[id,{id,name,diff,price,shell,lv,short:SHORT[id]||name}]));
const NAMES=['보리','밤톨','콩이','노랑이','솜이','율무','두부','호두','땅콩','별이','감자','깨비','쌀이','몽실','뽀송','꼬미','도토리','찰떡','방울','삐삐',
  '모찌','호떡','잣이','유자','귤이','봄이','달콩','토리','나리','송이','구름','밀키','팥이','초코','버터','누룽지','단추','해님','콩떡','알밤'];
const BREEDS={
  tojong:{name:'토종닭',
    variants:{
      yellow:{base:'#f8dc7c',light:'#fff8dc',shade:'#dfa84c',fluff:'#fbe9a8',line:'#b8722f',stripe:null},
      stripe:{base:'#d39a5c',light:'#f4d6a6',shade:'#94612f',fluff:'#e8bf86',line:'#7a4e26',stripe:'#5e391d'},
      cream:{base:'#f4e2ba',light:'#fffcf2',shade:'#d3ae78',fluff:'#faefd8',line:'#ae7f4e',stripe:null}},
    beak:'#f28a2c',beakDark:'#b9561f',leg:'#f0a067',cheek:'255,140,120'}
};
const CHICK_DATA=[
  {name:'보리',breed:'tojong',variant:'yellow',size:1.06,speed:.85,curious:.45,sleepy:.9,social:.55,flappy:.4,pitch:.95},
  {name:'밤톨',breed:'tojong',variant:'stripe',size:1,speed:1.15,curious:.95,sleepy:.35,social:.35,flappy:.9,pitch:1.06},
  {name:'콩이',breed:'tojong',variant:'cream',size:.9,speed:1,curious:.5,sleepy:.6,social:.95,flappy:.6,pitch:1.16},
  ...[['노랑이','yellow',.95,1.05,.7,.5,.6,.7,1.1],['솜이','cream',1.02,.9,.4,.8,.8,.3,1],['율무','stripe',.92,1.1,.8,.4,.5,.8,1.12],
    ['두부','cream',.85,.95,.6,.7,.9,.5,1.2],['호두','stripe',1.05,.9,.55,.6,.4,.6,1],['땅콩','yellow',.9,1.2,.9,.3,.5,.9,1.15],
    ['별이','yellow',1,1,.6,.6,.7,.6,1.05],['감자','stripe',.95,.85,.4,.9,.6,.4,.98],['깨비','cream',.9,1.1,.85,.45,.6,.85,1.14]]
    .map(([name,variant,size,speed,curious,sleepy,social,flappy,pitch])=>({name,breed:'tojong',variant,size,speed,curious,sleepy,social,flappy,pitch}))
];
const TIPS={treat:'간식을 골라 누르면 집어 들어요. 병아리 앞에 내려놓아 주세요. 바닥에 떨어진 간식도 다시 집을 수 있어요',care:'',hand:'문지르면 쓰다듬기, 끌면 들어 옮기기, 떨어진 간식은 집어서 다시 주기',feed:'누른 곳에 모이를 뿌려요',toy:'끌어서 깃털 장난감을 흔들어 보세요',night:'쉿, 병아리들이 잠들어요',day:'좋은 아침이에요',carry:'병아리 집에 내려놓으면 쏙 들어가 자요'};
const HS=[-1.15,0,1.15],HF=[.55,.15,-.55],HY=1.98,HX=.45;
/* 검란 비교 자료: 날짜, 제목, 설명 (앨라배마 대학 협력지도국, 일리노이 대학 협력지도국 자료 참고) */
const CANDLE_REF=[
  [1,'1일째','노른자 위의 배반이 둥근 고리처럼 커져요. 불빛으로는 무정란과 거의 구별이 안 돼요.'],
  [3,'3일째','심장이 뛰기 시작하고 핏줄이 생겨요. 붉은 점에서 가는 핏줄이 거미처럼 퍼져 보여요.'],
  [5,'5일째','뇌와 눈이 빠르게 자라요. 핏줄 한가운데 검은 눈이 콕 보여요.'],
  [7,'7일째','날개와 다리가 자라고, 부리 끝에 알을 깰 작은 이(난치)가 생겨요. 가운데가 검은 덩어리로 보이고 꿈틀거리기도 해요.'],
  [10,'10일째','솜털이 돋기 시작하고 부리가 단단해져요. 어두운 부분이 알의 절반쯤 돼요.'],
  [14,'14일째','병아리 모습이 거의 갖춰져요. 공기주머니 아래가 대부분 어둡고, 가장자리에만 핏줄이 보여요.'],
  [18,'18일째','부리를 공기주머니 쪽으로 돌리고 노른자를 배 속으로 넣기 시작해요. 공기주머니만 밝고 나머지는 꽉 차 보여요. 검란은 이날까지예요.'],
  [20,'20일째','부리로 공기주머니를 뚫고 숨을 쉬다가 껍데기를 깨기 시작해요. 공기주머니에 부리 그림자가 비쳐요.']];
const CANDLE_SPECIAL=[['inf','무정란','날이 지나도 노른자 그림자만 맑게 비치고, 공기주머니만 조금씩 커져요. 꺼내 주세요.'],
  ['dead','자라다 멈춘 알','핏줄이 사라지고 붉은 고리(혈환)나 줄무늬가 보여요. 오래 두면 상하니 꺼내 주세요.']];
/* 장비: 상점에서 사서 가방에 넣어 두고, 꺼내 설치하거나 다시 넣어 둠 */
const DEV={autoW:{n:'자동급수기',lv:2,price:250,d:'물이 일정 높이 아래로 안 내려가게 지켜요 (1단계 50%·2단계 80%·3단계 가득)',up:[0,200,400]},
  autoF:{n:'자동모이주기',lv:2,price:300,d:'가방 모이로 모이통을 일정 높이 이상 지켜요 (1단계 50%·2단계 80%·3단계 가득)',up:[0,250,500]},
  lampP:{n:'고급 보온등',lv:6,price:500,d:'육추장 온도를 병아리 나이에 맞춰 저절로 맞춰요'},
  pen:{n:'육추기 하나 더',lv:2,price:600,d:'육추장을 하나 더 만들어 병아리를 나눠 길러요'},
  broodP:{n:'고급 육추기',lv:3,price:700,d:'병아리 집이 4층이 되고, 패드가 천천히 더러워져요'},
  incP:{n:'고급 부화기',lv:3,price:900,d:'더 잘 깨어나고, 습도가 천천히 마르고, 온도·습도가 틀리면 알려 줘요'}};
/* 품종별 병아리 색: [바탕, 줄무늬, 크기] */
const mixH=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
const CHICK_COL={brown:['#e9b877','#c98a4a'],leghorn:['#fbf0b8'],rir:['#d9a066','#a8642c'],cheonggye:['#c9a57a','#6e4a2c'],silky:['#f7ecd4',null,.95],ogol:['#6a5a54'],cochin:['#f7d77a',null,1.06],
  plymouth:['#6a6668'],orpington:['#f2cf86'],wyandotte:['#cfa36e','#6e4a2c'],sussex:['#f5e6be'],australorp:['#4f494a'],ginkkori:['#c9945c','#5e391d'],baekbong:['#fbf6ec'],
  brahma:['#f6e3a6',null,1.08],polish:['#f8dd86'],araucana:['#b98d5e','#5a3a20'],marans:['#76625a'],hamburg:['#858081'],minorca:['#57504f'],ancona:['#d8c070','#5a4a30'],
  serama:['#f6d982',null,.8],shamo:['#c79a6a','#7a4e26',1.05],pekin:['#f4e2b4',null,.85]};
for(const [id,[b,st,sz]] of Object.entries(CHICK_COL))if(BINFO[id])BREEDS[id]={name:BINFO[id].name,size:sz||1,
  variants:{a:{base:b,light:mixH(b,'#ffffff',.55),shade:mixH(b,'#5a3418',.35),fluff:mixH(b,'#ffffff',.3),line:mixH(b,'#3a2010',.55),stripe:st||null}},
  beak:'#f28a2c',beakDark:'#b9561f',leg:'#f0a067',cheek:'255,140,120'};
/* 백봉오골계: 흰 솜털에 검은 피부 느낌(부리·다리 짙게), 청계: 줄무늬 */
if(BREEDS.baekbong)Object.assign(BREEDS.baekbong,{beak:'#6a5a58',beakDark:'#3a2e2c',leg:'#5a4c4c',cheek:'200,150,170',crest:1});
if(BREEDS.ginkkori)Object.assign(BREEDS.ginkkori,{tail:2.4});
if(BREEDS.cheonggye)Object.assign(BREEDS.cheonggye,{leg:'#7f9a78'});
if(BREEDS.leghorn)Object.assign(BREEDS.leghorn,{leg:'#f2c060'});
if(BREEDS.brown)Object.assign(BREEDS.brown,{leg:'#e8b070'});
