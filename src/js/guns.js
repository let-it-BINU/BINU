// size: 사람이 들었을 때의 크기. 머리가 큰 체형이라 키가 아니라 머리와 상체에 견주어 맞춘다(장총은 머리 높이의 2.5~2.8배)
// slot: 들어가는 슬롯(side 권총, long 장총) / ammo: 구경. 산탄총끼리는 산탄을 함께 쓴다 / fam: 탄도, 자세, 소리의 갈래. 없으면 자기 이름
// 총기 작동 로직. 화면이나 소리는 모르고, 일어난 일을 on(이벤트)으로만 알린다.
// pen: [한 발이 맞힐 수 있는 최대 인원, 몸을 뚫고 나갈 확률] / feed: 급탄 불량, stove: 탄피 걸림, dbl: 이중 급탄, skip: 튜브에서 산탄이 올라오지 않음, dud: 불발. 파츠(mods.js)를 달면 총마다 따로 바뀐다
// 한 발의 피해는 총이 아니라 구경이 정한다(주인). 같은 구경이면 총열이 짧아도 같다. 새 총에는 ammo만 적고, 새 구경은 여기에 적는다. 산탄은 한 알의 값
// 5.56mm와 5.45mm(둘은 같은 값, 주인): 몸통은 가장 튼튼한 보통 좀비(체력 110)도 네 발이면 쓰러진다. AP탄(0.9배)도 네 발이다. HEADX: 머리의 배율(없으면 4). 두 구경은 피해를 낮춰도 머리는 예전(46의 4배)처럼 한 발이게 높인다
const CALDMG = { '9mm': 36, '.38': 44, '.45': 56, '5.45': 36, '5.56': 36, '7.62x39': 54, '7.62': 92, '6.8': 98, '12.7': 140, '12ga': 38 }, HEADX = { '5.56': 5.1, '5.45': 5.1 }, headX = cal => HEADX[cal] || 4, armX = cal => HEADX[cal] ? .85 : .7; // armX: 가슴을 겨눈 탄이 팔에 맞았을 때의 배율. 두 구경은 팔에만 맞아도 네 발을 넘지 않는다
const GUNS = {
  pistol: { cls: 'hand', name: '글록 19X', short: '글록 19X', size: .74, slot: 'side', ammo: '9mm', cap: 17, maxMags: 6, back: .11, fwd: .06, modes: ['semi'], auto: true,
    pellets: 1, pen: [2, .5], spread: .02, kick: .11, noise: 260, feed: .014, stove: .006, dbl: .004, skip: 0, dud: .004, seat: .3 },
  shotgun: { cls: 'sg', name: '레밍턴 M870 MCS', short: 'M870 MCS', size: .74, slot: 'long', ammo: '12ga', cap: 6, back: .15, fwd: .12, modes: ['safe', 'semi'], auto: false,
    pellets: 9, pen: [2, .25], spread: .0425, kick: .3, noise: 420, stove: 0, dbl: 0, skip: .008, dud: .006, seat: .38 },
  rifle: { cls: 'car', name: '콜트 M4A1 카빈', short: 'M4A1', gas: [.03, .03], rpm: 835, size: .67, slot: 'long', ammo: '5.56', cap: 30, maxMags: 6, back: .16, fwd: .06, modes: ['safe', 'semi', 'auto'], auto: true,
    pellets: 1, pen: [4, .9], spread: .012, kick: .055, noise: 380, feed: .009, stove: .004, dbl: .004, skip: 0, dud: .003, seat: .36 }
};
GUNS.m1014 = { ...GUNS.shotgun, name: '베넬리 M1014', short: 'M1014', fam: 'shotgun', back: .13, fwd: .07, auto: true, gas: [.05, .07] }; // M870과 제원이 같고, 가스로 저절로 왕복한다. gas: 노리쇠가 물러나고 나아가는 초
GUNS.mcx = { ...GUNS.rifle, name: 'SIG MCX', short: 'MCX', fam: 'rifle', rpm: 850, kick: .048, feed: .0035, stove: .0015, dbl: .0015, aim: .88, up: .85 }; // 5.56mm를 M4A1과 함께 쓴다. aim: 모든 퍼짐에 곱하는 값, up: 사격에 드는 상체 스태미나에 곱하는 값
GUNS.mp5 = { cls: 'smg', name: 'H&K MP5 MLI', short: 'MP5', gas: [.03, .03], rpm: 800, size: .67, slot: 'long', ammo: '9mm', cap: 30, maxMags: 6, back: .15, fwd: .06, modes: ['safe', 'semi', 'auto'], auto: true, hk: true, // 글록과 같은 9mm를 쓰고 위력과 관통도 같다. 탄창은 따로다. hk: 장전 손잡이가 홈에 걸리는 총. 다 쏴도 노리쇠가 뒤에 걸리지 않고, Q를 두 번 누르면 뒤에 걸고, 다시 누르면 손바닥으로 내려친다(HK 슬랩)
  pellets: 1, pen: [2, .5], spread: .0085, kick: .03, noise: 270, feed: .006, stove: .003, dbl: .002, skip: 0, dud: .004, seat: .36 };
GUNS.m10 = { cls: 'rev', name: 'S&W M10', short: 'M10', fam: 'revolver', rev: true, fixed: true, size: .74, slot: 'side', ammo: '.38', cap: 6, maxMags: 6, back: .11, fwd: .06, modes: ['double', 'single'], auto: false, // 리볼버. 탄창 대신 실린더에 여섯 발이 들어가고, 예비탄은 모두 낱탄이라 한 발씩 넣는다. 고장은 불발뿐이다. fixed: 개조할 수 없다
  pellets: 1, pen: [2, .45], spread: .018, kick: .12, noise: 260, feed: 0, stove: 0, dbl: 0, skip: 0, dud: .005, seat: .42 };
GUNS.mk14 = { cls: 'dmr', name: 'Mk.14 EBR', short: 'Mk.14', gas: [.03, .03], rpm: 725, size: .67, slot: 'long', ammo: '7.62', cap: 20, maxMags: 6, back: .16, fwd: .06, modes: ['safe', 'semi', 'auto'], auto: true, // 7.62x51mm. 반동은 5.56mm(M4A1)의 2배다(사용자가 정했다)
  pellets: 1, pen: [5, .95], spread: .01, kick: GUNS.rifle.kick * 2, noise: 440, feed: .007, stove: .004, dbl: .003, skip: 0, dud: .003, seat: .4 };
// 7.62x51mm 반자동 지정사수소총. 탄의 세기는 Mk.14과 같고, 연발이 없는 대신 더 곧게 나간다. 길고 무거워(1080mm) 겨누는 것이 조금 느리다. 짧은 행정의 피스톤과 AR식 조작(뒤의 장전 손잡이, 전진기)
GUNS.g28 = { cls: 'dmr', name: 'H&K G28', short: 'G28', fam: 'mk14', clip: true, gas: [.03, .03], size: .67, slot: 'long', ammo: '7.62', cap: 20, maxMags: 6, back: .16, fwd: .06, modes: ['safe', 'semi'], auto: true, aim: .85, up: .9, push: .88,
  pellets: 1, pen: [5, .95], spread: .0072, kick: GUNS.mk14.kick, noise: 440, feed: .005, stove: .003, dbl: .002, skip: 0, dud: .003, seat: .4 };
// 6.8x51mm 자동소총. MCX를 키운 총이라 조작이 같다. 탄은 7.62mm보다 조금 세고 더 잘 뚫는다. 고장은 소총 가운데 가장 잦던 M4A1의 1.2배다(주인이 정했다). 1.2배는 급탄 불량, 탄피 걸림, 이중 급탄, 불발에 똑같이 곱한다
GUNS.m7 = { cls: 'ar', name: 'SIG M7', short: 'M7', fam: 'mk14', clip: true, gas: [.03, .03], rpm: 800, size: .67, slot: 'long', ammo: '6.8', cap: 20, maxMags: 6, back: .16, fwd: .06, modes: ['safe', 'semi', 'auto'], auto: true, aim: .9, up: .92, push: .95,
  pellets: 1, pen: [6, .96], spread: .0105, kick: .114, noise: 445, feed: GUNS.rifle.feed * 1.2, stove: GUNS.rifle.stove * 1.2, dbl: GUNS.rifle.dbl * 1.2, skip: 0, dud: GUNS.rifle.dud * 1.2, seat: .4 };
GUNS.ak74 = { cls: 'ar', name: 'AK-74M', short: 'AK-74M', rpm: 650, size: .67, slot: 'long', ammo: '5.45', cap: 30, maxMags: 6, back: .15, fwd: .055, modes: ['safe', 'auto', 'semi'], auto: true, ak: true, noLock: true, // 5.45x39mm. 피해는 5.56mm와 같고(주인) 반동이 작고 고장이 드물다. 조정간은 실물처럼 안전 다음이 연발이다. noLock: 다 쏴도 노리쇠가 뒤에 걸리지 않는다. ak: 새 탄창을 왼손에 들고 R을 빠르게 두 번 누르면 쳐내기 재장전(KNOCK)을 한다
  pellets: 1, pen: [4, .88], spread: .0135, kick: .045, noise: 385, feed: .0035, stove: .002, dbl: .0015, skip: 0, dud: .004, seat: .42 };
// 7.62x39mm. AK-74M과 몸통과 조작이 같다(ak103.js). 탄이 굵고 느려 한 발이 세고 많이 튄다. like: [소리를 빌리는 총, 총성의 빠르기, 쇳소리의 빠르기]
GUNS.ak103 = { ...GUNS.ak74, name: 'AK-103', short: 'AK-103', fam: 'ak74', clip: true, rpm: 600, ammo: '7.62x39', pen: [4, .88], spread: .0155, kick: .066, up: 1.15, push: 1.3, noise: 395, like: ['ak74', .88] };
GUNS.ks12 = { cls: 'sg', name: 'KS-12T', short: 'KS-12', fam: 'shotgun', clip: true, size: .67, slot: 'long', ammo: '12ga', cap: 5, maxMags: 6, back: .15, fwd: .06, modes: ['safe', 'semi'], auto: true, gas: [.05, .07], ak: true, noLock: true, // AK의 작동부를 쓰는 탄창식 산탄총. clip: 탄도와 산탄은 산탄총(fam)이지만, 탄창과 드는 자세와 손동작은 소총처럼 다룬다. 물렁한 산탄 껍데기를 큰 탄창에서 올리느라 관형 탄창보다 고장이 잦다
  pellets: 9, pen: [2, .25], spread: .0425, kick: .3, noise: 420, feed: .02, stove: .009, dbl: .006, skip: 0, dud: .006, seat: .44 };
// .45 구경 싱글액션 권총. 9mm보다 한 발이 세고 반동도 세다. thumb: 엄지로 올리는 안전장치(공이치기가 젖혀져 있어야 올라가고, 올리면 슬라이드가 잠긴다), push: 쏠 때 총과 몸이 밀리는 정도에 곱하는 값
GUNS.m45 = { cls: 'hand', name: 'M45 MEU', short: 'M45', fam: 'pistol', clip: true, size: .74, slot: 'side', ammo: '.45', cap: 7, maxMags: 6, back: .12, fwd: .06, modes: ['semi', 'safe'], auto: true, thumb: true, up: 1.35, push: 1.55,
  pellets: 1, pen: [2, .45], spread: .019, kick: .18, noise: 275, feed: .012, stove: .006, dbl: .003, skip: 0, dud: .004, seat: .32 };
// 미군의 M17. 글록 19X와 같은 9mm이지만 탄창은 따로다. 총열이 길어 정확하고 반동이 작은 대신, 무거워 겨누는 것이 느리고 고장이 조금 더 잦고 값이 든다. 안전장치는 방아쇠만 막고 슬라이드는 막지 않는다
GUNS.m17 = { ...GUNS.pistol, name: 'SIG M17', short: 'M17', fam: 'pistol', clip: true, cap: 17, modes: ['semi', 'safe'], spread: .0165, kick: .1, aim: .94, up: .94, push: .95, feed: .0175, stove: .0075, dbl: .005, seat: .3, like: ['pistol', .97, .95] };
// 탄창을 손잡이에 꽂는 작고 가벼운 기관단총. MP5와 같은 9mm이고 갈래(fam)도 같지만 탄창은 따로다(clip). 노리쇠가 가벼워 분당 1,100발로 빠르고, 짧고 가벼워 빨리 겨누는 대신 조금 더 퍼지고 튄다. 다 쏘면 노리쇠가 뒤에 걸린다. 조준 시간은 무게가 정한다(weight.js)
GUNS.mp9 = { cls: 'smg', name: 'B&T MP9', short: 'MP9', fam: 'mp5', clip: true, size: .67, slot: 'long', ammo: '9mm', cap: 30, maxMags: 6, back: .13, fwd: .05, modes: ['safe', 'semi', 'auto'], auto: true, gas: [.015, .03], rpm: 1100, aim: 1.12, up: 1.06, push: 1.12,
  pellets: 1, pen: [2, .5], spread: .0105, kick: .034, noise: 275, feed: .007, stove: .0035, dbl: .002, skip: 0, dud: .004, seat: .32 };
// MP9과 MP5의 사이에 있는 기관단총. 연사는 실제 자료대로 1,100발이고, 나머지 값은 둘의 가운데쯤에 둔다. 불투명한 글록식 탄창을 앞의 삽입구에 끼운다
GUNS.apc9 = { cls: 'smg', name: 'B&T APC9 PRO G', short: 'APC9', fam: 'mp5', clip: true, size: .67, slot: 'long', ammo: '9mm', cap: 30, maxMags: 6, back: .14, fwd: .055, modes: ['safe', 'semi', 'auto'], auto: true, gas: [.015, .03], rpm: 1100, aim: 1.06, up: 1.03, push: 1.06,
  pellets: 1, pen: [2, .5], spread: .0095, kick: .032, noise: 272, feed: .0065, stove: .0032, dbl: .002, skip: 0, dud: .004, seat: .34 };
// .45 구경 기관단총. 연사가 느리고 한 발이 세다. 다 쏘면 노리쇠가 뒤에 걸린다
GUNS.ump = { cls: 'smg', name: 'H&K UMP45', short: 'UMP45', fam: 'mp5', clip: true, size: .67, slot: 'long', ammo: '.45', cap: 25, maxMags: 6, back: .15, fwd: .06, modes: ['safe', 'semi', 'auto'], auto: true, gas: [.03, .04], rpm: 600, hk: true, up: 1.2, push: 1.4,
  pellets: 1, pen: [2, .5], spread: .0095, kick: .05, noise: 282, feed: .006, stove: .003, dbl: .002, skip: 0, dud: .004, seat: .36, like: ['mp5', .8, .92] };
// 대우 K2와 K1A. M4A1과 탄창과 탄을 함께 쓴다. M4A1보다 조금 더 퍼지고 튀는 대신 값이 싼 초반 무기다(주인). K1A는 짧아 빨리 겨누지만 더 퍼지고 덜 뚫는다. 피해는 같은 5.56mm라 M4A1과 같다
GUNS.k2 = { ...GUNS.rifle, cls: 'ar', name: '대우 K2', short: 'K2', fam: 'rifle', rpm: 800, spread: .0138, kick: .06, aim: 1.08, up: 1.06, noise: 385, feed: .0075, stove: .0045, dbl: .003, like: ['rifle', .95, .93] };
GUNS.k1 = { ...GUNS.rifle, cls: 'car', name: '대우 K1A', short: 'K1A', fam: 'rifle', rpm: 825, pen: [3, .86], spread: .0165, kick: .064, aim: 1.1, up: 1.12, noise: 395, feed: .011, stove: .0055, dbl: .005, like: ['rifle', 1.06, 1.05] };
// H&K HK416A5. M4A1의 꼴에 짧은 행정의 가스 피스톤을 넣었다. 가스가 총몸으로 들어오지 않아 고장이 적고 정확하지만 무겁다. 탄창과 탄은 M4A1과 함께 쓴다
GUNS.hk416 = { ...GUNS.rifle, cls: 'car', name: 'H&K HK416A5', short: 'HK416', fam: 'rifle', rpm: 850, spread: GUNS.rifle.spread * .92, kick: GUNS.rifle.kick * .96, up: .95, feed: GUNS.rifle.feed * .4, stove: GUNS.rifle.stove * .4, dbl: GUNS.rifle.dbl * .5, like: ['mcx', 1.02, 1.02] };
// 롤러 지연식 7.62x51mm 소총. 탄의 세기는 Mk.14과 같다. 무겁고 반동이 거칠지만 값이 싸고 고장이 드물다. MP5처럼 장전 손잡이를 홈에 걸고 내려친다. 다 쏴도 노리쇠가 뒤에 걸리지 않는다
GUNS.g3 = { cls: 'ar', name: 'H&K G3A3', short: 'G3A3', fam: 'mk14', clip: true, size: .67, slot: 'long', ammo: '7.62', cap: 20, maxMags: 6, back: .18, fwd: .06, modes: ['safe', 'semi', 'auto'], auto: true, hk: true, noLock: true, gas: [.03, .04], rpm: 550, aim: 1.04, up: 1.1, push: 1.06,
  pellets: 1, pen: [5, .95], spread: .0112, kick: .116, noise: 445, feed: .004, stove: .002, dbl: .002, skip: 0, dud: .003, seat: .42, like: ['mk14', .96, .94] };
// FN SCAR-H. 같은 7.62x51mm인데 가볍고 정확하고 고장이 가장 적다. 짧은 행정의 피스톤이라 반동이 곧게 밀린다
GUNS.mk17 = { cls: 'ar', name: 'FN Mk.17', short: 'Mk.17', fam: 'mk14', clip: true, size: .67, slot: 'long', ammo: '7.62', cap: 20, maxMags: 6, back: .15, fwd: .06, modes: ['safe', 'semi', 'auto'], auto: true, gas: [.03, .03], rpm: 600, aim: .88, up: .86, push: .88,
  pellets: 1, pen: [5, .95], spread: .0092, kick: .088, noise: 440, feed: .0028, stove: .0013, dbl: .0012, skip: 0, dud: .003, seat: .38, like: ['g28', 1.03, 1.04] };
for (const t in GUNS) GUNS[t].dmg = CALDMG[GUNS[t].ammo]; // 아래의 m249도 끝에서 같은 표를 읽는다
const tubed = t => GUNS[t].pellets > 1 && !GUNS[t].clip; // 관형 탄창 산탄총인가. 산탄을 한 발씩 넣는 총이다
const MAGITEM = { pistol: 'dmag9', rifle: 'dmag5', mp5: 'dmagk', mk14: 'dmag7', ak74: 'dmag4', m249: 'dmagb', ks12: 'dmags', m45: 'dmagp', mp9: 'dmagt', apc9: 'dmaga', g28: 'dmagh', m7: 'dmag6' }; // 적지 않은 총은 아래에서 'dmag:이름'으로 채운다
for (const t in GUNS) if (GUNS[t].clip && !MAGITEM[t]) MAGITEM[t] = 'dmag:' + t; // // 탄창의 갈래(kin)마다 바닥에 떨어진 탄창의 이름
GUNS.mp5.noLock = true;
// 경기관총. belt: 오픈볼트에 탄띠로 쏘는 총(아래의 Belt). 노리쇠가 뒤에 걸려 있다가 방아쇠를 당기면 전진하며 탄을 물고 들어가 바로 쏜다. mag는 탄통, cap은 탄띠의 발수. back과 fwd: 손으로 당기는 초, 쏠 때의 왕복은 gas
GUNS.m249 = { cls: 'lmg', name: 'M249 경기관총', short: 'M249', size: .67, slot: 'long', ammo: '5.56', cap: 200, maxMags: 2, back: .3, fwd: .06, modes: ['safe', 'auto'], auto: true, belt: true, gas: [.03, .03], rpm: 850,
  pellets: 1, pen: [4, .9], spread: .0145, kick: .03, noise: 400, feed: .0012, stove: .0008, dbl: 0, skip: 0, dud: .001, seat: .4 }; GUNS.m249.dmg = CALDMG[GUNS.m249.ammo];
// 탄띠 재장전의 순서(사용자가 준 영상을 프레임으로 재었다). 전체 시간에 대한 비율. up: 덮개가 열리는 동안, off: 탄통이 빠진다, on: 새 탄통이 걸린다, lay: 탄띠를 받침에 올려 누르는 동안, down: 덮개를 내려치는 동안
const BELT = { out: { dur: 1.6, up: [.14, .34], off: .74 }, drop: { dur: 1.1, up: [.2, .44], off: .78 }, in: { dur: 3, on: .3, lay: [.45, .76], down: [.86, .93] }, tac: { dur: 4.4, up: [.06, .13], off: .25, on: .57, lay: [.66, .81], down: [.86, .92] }, push: .24 };
// AK 쳐내기 재장전(사용자가 준 영상을 프레임으로 재었다). 전체 시간에 대한 비율. hit: 새 탄창으로 멈치와 꽂힌 탄창을 친다, hook: 새 탄창의 앞턱을 건다, lock: 뒤로 젖혀 멈치에 물린다
const KNOCK = { dur: 1, hit: .27, hook: .52, lock: .8 };
const MODE_NAME = { safe: '안전', semi: '단발', auto: '연발', double: '더블액션', single: '싱글액션' };
// 무기마다 두 가지 자세 [기본, Space로 바꾼 자세]. spread: 늘 더해지는 퍼짐(라디안) / burst: 연속 사격으로 퍼지는 정도의 배율 / cost: 정조준 사격에 드는 상체 스태미나 배율 / walk: 정조준하고 걷는 속도
const STANCE = {
  pistol: [{ name: '삼각형', full: '현대식 삼각형 자세', spread: 0, burst: 1, cost: 1, walk: 62 }, { name: '중심축', full: '중심축 유지 자세', spread: .035, burst: .45, cost: .5, walk: 62 }],
  shotgun: [{ name: '견착', full: '견착 재장전 자세', spread: 0, burst: 1, cost: 1, walk: 62 }, { name: '컴피티션', full: '컴피티션 재장전 자세', spread: 0, burst: 1, cost: 1, walk: 62 }],
  rifle: [{ name: '견착', full: '일반 견착 자세', spread: 0, burst: 1, cost: 1, walk: 62 }, { name: '액티브 에이밍', full: '액티브 에이밍 자세', spread: .022, burst: .45, cost: .5, walk: 80 }]
};
STANCE.mp5 = STANCE.rifle.map(s => ({ ...s, spread: s.spread * .68 })); // SMG는 액티브 에이밍에서도 소총보다 덜 퍼진다
STANCE.mp9 = STANCE.ump = STANCE.apc9 = STANCE.mp5; STANCE.revolver = STANCE.m17 = STANCE.m45 = STANCE.pistol; STANCE.mk14 = STANCE.hk416 = STANCE.k1 = STANCE.k2 = STANCE.g3 = STANCE.mk17 = STANCE.g28 = STANCE.m7 = STANCE.ak74 = STANCE.ak103 = STANCE.ks12 = STANCE.rifle; STANCE.m249 = STANCE.rifle.map((s, i) => ({ ...s, walk: i ? 62 : 46 })); // 경기관총은 무거워 조준하고 걷는 것이 느리다
// 리볼버의 시간(초). pull: 더블액션에서 방아쇠를 끝까지 당기는 시간(이만큼 누르고 있어야 나간다), cock: 엄지로 공이치기를 젖히는 시간, rest: 싱글액션에서 쏘고 나서 다시 젖히기 시작할 때까지, open, dump, shut: 실린더 열기, 탄피 털기, 닫기, one: 낱탄 한 발 넣기, down: 공이치기를 살살 내리기
const REV = { pull: .2, cock: .42, rest: .1, open: .26, dump: .34, shut: .18, one: .38, down: .26 };
const SLAP = { dur: .46, up: .38, top: .46, hit: .6 }; // HK 슬랩. 손을 머리 높이로 들어(up) 잠깐 멈췄다가(top) 내려친다(hit)
// 폐쇄 확인(E): 약실이 완전히 닫히도록 친다. hits: 손이 닿는 순간들(전체 동작에 대한 비율), hold: 닿은 채 누르고 있는 비율. 한 번 치면 탄창 하나만큼 쏘는 동안 고장이 SEALED배로 준다
const SEALED = .3, SEAL = {
  pistol: { dur: .44, hits: [.5], hold: .08, label: '슬라이드 치기' }, m17: { dur: .44, hits: [.5], hold: .08, label: '슬라이드 치기' }, m45: { dur: .44, hits: [.5], hold: .08, label: '슬라이드 치기' }, rifle: { dur: .64, hits: [.38, .66], hold: .06, label: '전진기 치기' }, hk416: { dur: .64, hits: [.38, .66], hold: .06, label: '전진기 치기' }, mcx: { dur: .58, hits: [.42], hold: .26, label: '전진기 누르기' },
  g28: { dur: .58, hits: [.42], hold: .26, label: '전진기 누르기' }, m7: { dur: .52, hits: [.48], hold: .16, label: '옆 손잡이 밀기' }, // M7은 전진기가 없고 왼쪽의 옆 장전 손잡이를 앞으로 민다
  shotgun: { dur: .64, hits: [.4, .68], hold: .06, label: '튜브 치기' }, m1014: { dur: .48, hits: [.5], hold: .09, label: '노리쇠 치기' },
  k1: { dur: .5, hits: [.5], hold: .1, label: '장전 손잡이 치기' }, k2: { dur: .5, hits: [.5], hold: .1, label: '장전 손잡이 치기' }, g3: { dur: .56, hits: [.45], hold: .2, label: '노리쇠 밀기' }, mk17: { dur: .5, hits: [.5], hold: .1, label: '장전 손잡이 치기' },
  mp5: { dur: .56, hits: [.45], hold: .2, label: '노리쇠 밀기' }, apc9: { dur: .55, hits: [.45], hold: .2, label: '노리쇠 밀기' }, ump: { dur: .55, hits: [.45], hold: .2, label: '노리쇠 밀기' }, mp9: { dur: .54, hits: [.45], hold: .2, label: '노리쇠 밀기' }, mk14: { dur: .5, hits: [.5], hold: .1, label: '장전 손잡이 치기' }, ks12: { dur: .5, hits: [.5], hold: .1, label: '장전 손잡이 치기' }, ak74: { dur: .5, hits: [.5], hold: .1, label: '장전 손잡이 치기' }, ak103: { dur: .5, hits: [.5], hold: .1, label: '장전 손잡이 치기' }
};

class Gun {
  constructor(type, o = {}) {
    this.type = type; this.mods = { ...(newPart(type, o.mods) || {}) }; this.own = (o.own || []).map(k => type === 'mp5' && k === 'sight.dot' ? 'sight.exps' : k); this.fit(); // mods: 단 파츠 { 자리: 이름 }, own: 사 둔 파츠 ['자리.이름']
    this.slide = 0; this.mot = 'idle'; this.gas = false; this.cycled = false; this.locked = this.notched = false; this.reach = 1;
    this.chamber = o.chamber || null;       // 약실: null | live | spent | dud
    this.cocked = !!o.chamber;
    this.mag = 'mag' in o ? o.mag : null;   // { n, seated, tapped }
    this.tube = o.tube || 0;
    this.mode = this.d.modes.includes(o.mode) ? o.mode : this.d.modes[0]; // 예전 저장에 남은 권총 안전 상태도 여기서 풀린다
    this.alt = !!o.alt;                     // Space로 바꾼 두 번째 자세인가
    this.jam = null;                        // feed | stove | double
    this.act = null; this.queue = []; this.clk = 0; this.outAt = -9; this.peek = null; this.swapOld = null; // swapOld: 전술 재장전 중 뽑아 든 헌 탄창의 잔탄 / peek: R을 누른 채 잔탄을 보고 있는 탄창
    this.trig = 0; this.checking = false; this.force = null; this.noJam = false; this.seal = 0; this.tight = false; // seal: 폐쇄를 확인한 효과가 남은 발수, tight: 방금 쏜 발에 그 효과가 있었는가
    this.inv = { mags: o.mags || [], hand: null, sel: 0 }; if (this.boxed) this.absorb(o.loose || 0); else this.inv.loose = o.loose || 0; // loose: 산탄총의 산탄과 리볼버의 낱탄. 탄창을 쓰는 총에는 낱탄이 없고, 예전 저장에 남은 낱탄은 탄창으로 바꿔 담는다
    this.on = () => {}; this.rnd = Math.random;
  }
  fit() { const { d, fx } = modFit(this.type, this.mods, powerOf(this)); this.d = d; this.fx = fx; }
  get fam() { return GUNS[this.type].fam || this.type; } // 총의 갈래. 산탄총 두 가지는 탄도, 자세, 산탄을 함께 쓴다
  get kin() { return GUNS[this.type].clip ? this.type : this.fam; } // 탄창의 갈래. 같은 갈래끼리 탄창을 나누어 쓴다
  get isTube() { return this.kin === 'shotgun'; }
  get boxed() { return !this.isTube && !this.d.rev; } // 탄창이나 탄통으로만 탄을 받는 총
  get semi() { return this.isTube && this.d.auto; } // 반자동 산탄총
  get stance() { return STANCE[this.kin][this.alt ? 1 : 0]; }
  // 견착 자세의 산탄총은 약실이 비었거나, 튜브까지 다 쏘고 빈 탄피만 남았으면 약실에 바로 넣는다
  get canPort() { return this.isTube && !this.alt && (!this.chamber || (this.chamber === 'spent' && !this.tube)); }
  cancel() { this.act = null; this.queue = []; }

  get busy() { return !!this.act || !!this.peek || this.mot === 'hand' || (this.mot === 'fwd' && !this.gas); }
  // 파우치: 순서를 지키고, 휠로 고른 칸(sel)을 꺼낸다
  best() { const m = this.inv.mags; this.inv.sel = Math.max(0, m.indexOf(Math.max(...m))); }
  // 왼손에 탄창이 있으면 빈 칸도 고를 수 있다 (거기서 F = 넣기). 번호는 mags.length지만 화면에서는 맨 왼쪽이고, 휠은 돌고 도니 순서가 맞는다
  get slots() { return this.inv.mags.length + (this.inv.hand ? 1 : 0); }
  pick(dir) { const n = this.slots; if (n) this.inv.sel = (this.inv.sel + dir + n) % n; }
  // 새로 들어온 탄창은 맨 왼쪽 빈 칸 자리에 꽂히고, 고르던 칸은 그대로 따라간다
  addMag(n) { const v = this.inv; v.mags.unshift(n); if (++v.sel >= this.slots) this.best(); }

  // 탄은 탄창째로만 받는다. 파우치가 다 찼으면 탄이 가장 적은 탄창과 바꾼다
  get room() { return Math.max(0, this.d.maxMags - this.inv.mags.length) + this.inv.mags.filter(n => n < this.d.cap).length; } // 가득 찬 탄창을 몇 개 더 받을 수 있는가
  put(n) { const m = this.inv.mags; if (m.length < this.d.maxMags) { this.addMag(n); return true; } const i = m.indexOf(Math.min(...m)); if (m[i] >= n) return false; m[i] = n; return true; }
  supply(k) { let u = 0; while (u < k && this.put(this.d.cap)) u++; if (u && !this.inv.hand) this.best(); return u; } // 가득 찬 탄창 k개. 실제로 받은 수를 돌려준다
  absorb(n) { const { mags: m } = this.inv, { cap, maxMags } = this.d; for (let i = 0; i < m.length && n > 0; i++) { const k = Math.min(n, Math.max(0, cap - m[i])); m[i] += k; n -= k; } while (n > 0 && m.length < maxMags) { m.push(Math.min(n, cap)); n -= cap; } } // 저장을 옮기거나 탄창 크기가 바뀔 때, 남은 탄을 탄창에 나누어 담는다

  // --- 손동작: 한 번에 하나, 다음 동작은 세 개까지 예약 ---
  // mag: 탄창 빼기, 끼우기 / emer: 바로 버리기 / pouch: 꺼내기, 넣기 / tap: 탄창 치기 / seal: 폐쇄 확인 / rack: 노리쇠 왕복 / mode: 조정간
  do(name, env = {}) {
    const v = this.inv, q = this.queue, a = this.act;
    if (name === 'mode') { const m = this.d.modes; if (m.length < 2) return this.on('msg', '글록은 방아쇠 안전장치뿐이라 조작할 것이 없다'); if (this.d.thumb && this.mode !== 'safe' && (this.locked || this.slide > .02 || !this.cocked)) return this.on('msg', this.locked || this.slide > .02 ? '슬라이드가 닫혀야 안전장치를 올릴 수 있다' : '공이치기가 젖혀져 있어야 안전장치를 올릴 수 있다'); if (this.d.ak && this.slide > .02 && m[(m.indexOf(this.mode) + 1) % m.length] === 'safe') return this.on('msg', '노리쇠가 끝까지 닫혀야 안전 레버를 올릴 수 있다'); this.mode = m[(m.indexOf(this.mode) + 1) % m.length]; this.on('mode'); return; }
    if (name === 'mag' && !this.isTube) {   // R을 빠르게 두 번: 긴급 제거
      if (a && (a.name === 'out' || (a.name === 'tac' && this.swapOld === null)) && !q.length) { if (this.bumps) return this.bump(env, a.t * .5); this.act = { name: 'drop', t: 0, dur: .05, label: '탄창 버리기', done: () => this.dropMag() }; return; }
      if (a && (a.name === 'in' || a.name === 'tac' || a.name === 'bump')) return;
      if (q.length && q[q.length - 1][0] === 'mag') { q[q.length - 1][0] = 'emer'; return; }
      if (!this.busy && !this.mag && v.hand && v.hand.old && this.clk - this.outAt < .16) { this.on('dropMag', v.hand.n); v.hand = null; this.best(); return; }
    }
    if (name === 'hold') { if (this.holdable) this.hold = true; return; }
    if (this.busy && this.d.hk && name === 'rack' && q.length && q[q.length - 1][0] === 'rack') { q[q.length - 1][0] = 'park'; return; } // 다른 동작을 하는 동안 Q를 두 번 눌러 두었다
    if (this.busy) { if (q.length < 3) q.push([name, env]); return; }
    const go = (n, dur, done, label) => { this.act = { name: n, t: 0, dur, done, label }; };
    if (this.barred && (name === 'rack' || name === 'park' || name === 'seal')) return this.on('barred');
    if (name === 'rack' || name === 'park') { this.rack(); if (name === 'park' && this.holdable) this.hold = true; return; }
    if (name === 'seal') { // 노리쇠 전진기를 누르거나, 슬라이드 뒤, 튜브, 노리쇠를 쳐서 끝까지 닫는다
      const bolt = this.fam === 'pistol' ? '슬라이드' : '노리쇠'; if (this.locked) return this.on('msg', bolt + '가 열려 있다. Q로 먼저 전진시켜라'); if (this.jam) return this.on('dry', this.jam); if (this.gas || this.slide > .02) return;
      const S = SEAL[this.type]; let i = 0; go('seal', S.dur, () => {}, S.label);
      this.act.tick = a => { while (i < S.hits.length && a.t >= S.hits[i] * S.dur) { i++; this.on('sealHit', i); if (i === S.hits.length) { this.seal = this.d.cap; this.on('sealed'); } } }; return;
    }
    if (this.isTube) {
      if (name === 'mag' || name === 'emer') {
        if (v.loose <= 0) return this.on('msg', '남은 산탄이 없다');
        if (this.canPort) { // 약실 직접 삽탄: 펌프를 당겨 열고, 배출구로 한 발 넣고, 밀어 닫는다
          const wide = this.locked; this.locked = false; if (!wide) this.on('pull'); go('port', .62, () => { this.mot = 'fwd'; }, '약실에 삽탄'); if (wide) { this.act.t = .13; this.act.open = true; this.cycled = false; } // 다 쏘고 노리쇠가 열려 있으면 바로 넣는다
          this.act.tick = a => {
            if (!a.open) { this.slide = Math.min(1, a.t / .13); if (this.slide >= 1) { a.open = true; this.opened(); this.cycled = false; this.on('back'); } return; }
            this.slide = 1; if (!a.fed && a.t >= .5) { a.fed = true; v.loose--; this.chamber = 'live'; this.on('shellIn'); this.on('ported'); }
          };
          return;
        }
        if (this.tube >= this.d.cap) return this.on('msg', '튜브가 가득 찼다');
        if (this.alt) { // 듀얼 로드: 두 발을 한 번에 쥐고 연달아 밀어 넣는다
          const n = Math.min(2, v.loose, this.d.cap - this.tube), put = () => { v.loose--; this.tube++; this.on('shellIn'); };
          this.on('draw'); go('dual', n > 1 ? .5 : .36, () => { put(); this.on('dual'); }, n > 1 ? '두 발 장전' : '한 발 장전');
          this.act.n = n; this.act.tick = a => { if (n > 1 && !a.first && a.t >= a.dur * .78) { a.first = true; put(); } }; return;
        }
        this.on('draw'); go('in', this.d.seat, () => { v.loose--; this.tube++; this.on('shellIn'); }, '튜브에 장전');
      } else if (name === 'tap') this.on('msg', '산탄총에는 탄창이 없다'); else if (name === 'pouch') this.on('msg', '산탄은 R로 바로 넣는다');
      return;
    }
    if (name === 'emer' && this.bumps) this.bump(env);
    else if (name === 'emer' && this.mag) go('drop', .09, () => this.dropMag(), '탄창 버리기');
    else if (name === 'mag' || name === 'emer') {
      if (this.mag && v.hand && this.jam !== 'double') { // 전술 재장전: 꽂힌 탄창과 왼손 탄창을 한 동작으로 교환
        go('tac', .7, () => { const n = v.hand.n; v.hand = { n: this.swapOld }; this.swapOld = null; v.sel = v.mags.length; /* 빈 칸: 이어서 F면 바로 넣는다 */ this.seat(n, env.moving); this.on('tac'); }, '전술 재장전');
        this.act.tick = a => {
          if (this.swapOld !== null) return;
          if (this.magHeld && a.t >= .2) this.act = { name: 'out', t: .2, dur: .26, label: '탄창 빼기', done: () => { this.peek = { n: this.mag.n }; this.mag = null; this.on('peek'); } }; // 길게 누르면 잔탄 확인
          else if (a.t >= .25) { this.swapOld = this.mag.n; this.mag = null; this.on('magOut'); }
        };
      } else if (this.mag) {
        this.on('magOut');
        go('out', .26, () => { const n = this.mag.n; this.mag = null; if (this.magHeld) { this.peek = { n }; this.on('peek'); return; } this.outAt = this.clk; if (v.hand) { this.addMag(n); this.on('stow'); } else v.hand = { n, old: true }; }, v.hand ? '빼서 넣기' : '탄창 빼기');
      } else if (v.hand) go('in', this.d.seat, () => { const n = v.hand.n; v.hand = null; this.best(); this.seat(n, env.moving); }, '탄창 끼우기');
      else this.on('msg', 'F로 탄창을 먼저 꺼내라');
    } else if (name === 'pouch') {
      if (v.hand && v.sel < v.mags.length) go('swap', .21, () => { // 전술 재장전: 왼손과 고른 칸을 맞바꾼다
        const n = v.mags[v.sel]; v.mags[v.sel] = v.hand.n; v.hand = { n }; this.on('swap');
      }, '탄창 바꾸기');
      else if (v.hand) go('stow', .26, () => { this.addMag(v.hand.n); v.hand = null; this.best(); this.on('stow'); }, '파우치에 넣기');
      else if (!v.mags.length) this.on('msg', '파우치에 탄창이 없다');
      else go('draw', .3, () => { v.sel = Math.min(v.sel, v.mags.length - 1); v.hand = { n: v.mags.splice(v.sel, 1)[0] }; this.best(); this.on('draw'); }, '탄창 꺼내기');
    } else if (name === 'tap') {
      if (!this.mag) return this.on('msg', '꽂힌 탄창이 없다');
      go('tap', .13, () => {
        this.mag.seated = this.mag.tapped = true; this.on('tap');
        if (this.jam === 'feed') { this.jam = null; this.chamber = 'live'; this.cycled = false; this.mot = 'fwd'; this.on('cleared'); }
      }, '탄창 치기');
    }
  }
  get barred() { return !!(this.d.ak || this.d.thumb) && this.mode === 'safe'; } // 1911의 안전장치는 슬라이드의 홈에 걸린다. AK의 안전 레버는 장전 손잡이가 지나는 홈을 막는다. 탄창은 그대로 빼고 끼울 수 있다
  get bumps() { return !!this.d.ak && !!this.mag && !!this.inv.hand && this.inv.hand.n > 0 && this.jam !== 'double'; } // 쳐내기 재장전을 할 수 있는가
  bump(env, t = 0) { // AK: 왼손에 든 새 탄창으로 멈치를 밀며 꽂힌 탄창을 앞으로 쳐내고, 앞턱을 걸어 뒤로 젖혀 끼운다. 쳐낸 탄창은 버린다
    const v = this.inv; this.act = { name: 'bump', t, dur: KNOCK.dur, label: '탄창 쳐내기', done: () => {}, tick: a => { const k = a.t / a.dur;
      if (!a.hit && k >= KNOCK.hit) { a.hit = true; a.old = this.mag.n; this.mag = null; this.on('bump', a.old); }
      if (a.hit && !a.hook && k >= KNOCK.hook) { a.hook = true; this.on('hook'); }
      if (a.hook && !a.lock && k >= KNOCK.lock) { a.lock = true; const n = v.hand.n; v.hand = null; this.best(); this.seat(n, env.moving); this.on('bumped'); } } };
  }
  seat(n, moving) { const bad = !this.noJam && this.rnd() < (moving ? .16 : .05); this.mag = { n, seated: !bad, tapped: false }; this.on('magIn', bad); }
  dropMag() { const n = this.mag.n; this.mag = null; this.on('magOut'); this.on('dropMag', n); }
  stow() { this.act = null; this.queue = []; if (this.swapOld !== null) { this.addMag(this.swapOld); this.swapOld = null; } if (this.peek) { this.mag = { n: this.peek.n, seated: true, tapped: false }; this.peek = null; } if (this.inv.hand) { this.addMag(this.inv.hand.n); this.inv.hand = null; this.best(); } }
  get hung() { return this.locked && !!this.d.hk && (!!this.d.noLock || !!this.notched); } // 장전 손잡이가 위의 홈에 걸려 있는가. UMP는 다 쏘면 노리쇠만 멈치에 걸리고 손잡이는 앞에 남는다
  get holdable() { return !!this.d.hk && this.mot === 'hand' && !this.hold; } // 당긴 장전 손잡이를 홈에 걸 수 있는 동안
  rack() { // Q 짧게: 고정돼 있으면 전진, 아니면 끝까지 당겼다 놓기
    if (this.gas) return; this.hold = false; this.reach = 1;
    if (this.hung) { this.act = { name: 'slap', t: 0, dur: SLAP.dur, label: 'HK 슬랩', done: () => {}, tick: a => { if (!a.hit && a.t >= SLAP.hit * SLAP.dur) { a.hit = true; this.locked = this.notched = false; this.mot = 'fwd'; this.on('slap'); } } }; return; } // MP5: 홈에 걸린 장전 손잡이를 손바닥으로 내려친다
    if (this.locked && this.d.hk) { this.locked = false; this.reach = 0; this.mot = 'hand'; this.wait = .17; return this.on('pull'); } // UMP: 멈치에 걸린 노리쇠까지 손잡이를 당긴다. 놓으면 전진하고, Q를 한 번 더 누르면 홈에 걸린다
    if (this.locked) { this.locked = false; this.mot = 'fwd'; return; }
    if (this.jam === 'double' && this.mag) { this.slide = .62; return this.on('stuck'); }
    this.mot = 'hand'; this.wait = this.d.hk ? .17 : .04; /* 두 번째 Q를 기다린다 */ this.on('pull');
  }

  // held: { check, mag, trig, moving }, pull: 이번 프레임에 방아쇠를 새로 당겼는가
  update(dt, held, pull) {
    const d = this.d; this.clk += dt; this.magHeld = !!held.mag;
    this.trig = held.trig ? 1 : Math.max(0, this.trig - dt * 12);
    if (this.act) {
      this.act.t += dt; if (this.act.tick) this.act.tick(this.act);
      if (this.act.t >= this.act.dur) {
        const a = this.act; this.act = null; a.done();
      }
    }
    if (this.peek && !held.mag && !this.act) { // 손을 떼면 자동으로 다시 끼운다
      this.act = { name: 'in', t: 0, dur: this.d.seat, label: '다시 끼우기', done: () => { const n = this.peek.n; this.peek = null; this.seat(n, held.moving); } };
    }
    if (!this.busy && !this.gas && this.queue.length) this.do(...this.queue.shift());
    this.checking = false;

    if (this.gas) {                         // 발사 가스로 자동 왕복
      if (this.mot === 'back') {
        this.slide += dt / (d.gas ? d.gas[0] : .03);
        if (this.slide >= 1) {
          this.slide = 1;
          if (this.force === 'stove' || (!this.noJam && this.rnd() < d.stove * (this.tight ? SEALED : 1))) {
            this.force = null; this.chamber = null; this.jam = 'stove'; this.cocked = true; this.cycled = false;
            this.slide = .45; this.mot = 'idle'; this.gas = false; this.on('jam', 'stove'); return;
          }
          this.opened();
          if (this.dry && !d.noLock) { this.locked = true; this.notched = false; this.gas = false; this.mot = 'idle'; this.on('lock'); }
          else this.mot = 'fwd';
        }
      } else {
        this.slide -= dt / (d.gas ? d.gas[1] : .045);
        const m = this.mag;
        if (this.slide < .5 && this.cycled && m && m.seated && m.n >= 1 && this.jamRoll !== this.shotId) {
          this.jamRoll = this.shotId; const risk = (m.tapped ? .2 : 1) * (this.tight ? SEALED : 1);
          if (this.force === 'feed' || (!this.noJam && this.rnd() < d.feed * risk)) {
            this.force = null; m.n--; this.jam = 'feed'; this.cycled = false; this.slide = .4; this.mot = 'idle'; this.gas = false; this.on('jam', 'feed'); return;
          }
          if (m.n >= 2 && (this.force === 'double' || (!this.noJam && this.rnd() < d.dbl * risk))) {
            this.force = null; m.n -= 2; this.chamber = 'live'; this.jam = 'double'; this.cycled = false;
            this.slide = .5; this.mot = 'idle'; this.gas = false; this.on('jam', 'double'); return;
          }
        }
        if (this.slide <= 0) this.closed();
      }
    } else if (this.mot === 'hand') {       // 손으로 끝까지 당겼다 놓기
      if (this.reach < 1) { this.reach = Math.min(1, this.reach + dt / d.back); if (this.reach >= 1) this.on('back'); }
      else if (this.slide < 1) { this.slide += dt / d.back; if (this.slide >= 1) { this.slide = 1; this.opened(); this.on('back'); } }
      else if (this.hold) { this.hold = false; this.locked = this.notched = true; this.mot = 'idle'; this.act = { name: 'notch', t: 0, dur: .16, label: '노리쇠 후퇴 고정', done: () => {} }; this.on('lock'); } // MP5: 당긴 장전 손잡이를 위로 돌려 홈에 건다
      else if ((this.wait -= dt) <= 0) {
        if (this.dry && !d.noLock) { this.locked = true; this.notched = false; this.mot = 'idle'; this.on('lock'); } else this.mot = 'fwd';
      }
    } else if (this.mot === 'fwd') {
      this.slide -= dt / d.fwd; if (this.slide <= 0) this.closed();
    } else if (this.jam === 'double') this.slide = Math.max(.5, this.slide - dt * 2);
    else if (!this.locked && !this.jam && !(this.act && this.act.name === 'port')) {   // Q 길게: 살짝 후퇴시켜 약실 확인
      if (held.check && this.barred && !this.act && !this.told) { this.told = true; this.on('barred'); } if (!held.check) this.told = false;
      const c = held.check && !this.act && !this.barred;
      this.slide = c ? Math.min(.32, this.slide + dt * 3) : Math.max(0, this.slide - dt * 4);
      this.checking = c && this.slide >= .3;
    }
    if (d.rpm) this.beat = held.trig && this.lastFired ? this.beat - dt : 0; // rpm: 실제 총의 분당 발수. 게임은 1/60초씩 나아가므로 남는 시간을 다음 발로 넘겨 평균을 맞춘다. gas의 왕복이 이보다 짧아야 한다
    if (held.trig && (pull || (this.mode === 'auto' && this.lastFired && this.cocked && this.slide === 0 && !(d.rpm && this.beat > dt * .6)))) this.trigger();
    if (!held.trig) this.lastFired = false;
  }
  get dry() { return this.isTube ? this.semi && !this.tube : !!this.mag && this.mag.seated && this.mag.n === 0; } // 다음 탄이 없어 노리쇠가 뒤에 걸리는가
  opened() {
    if (this.chamber) { this.on('eject', this.chamber); this.chamber = null; }
    if (this.jam) { this.on('eject', this.jam === 'stove' ? 'spent' : 'live'); this.jam = null; this.on('cleared'); }
    this.cocked = true; this.cycled = true;
  }
  closed() {
    this.slide = 0; this.mot = 'idle'; const hand = !this.gas; this.gas = false; if (hand && this.d.auto) this.seal = 0; /* 자동총의 노리쇠를 손으로 다시 닫았으면 폐쇄도 다시 확인해야 한다. 펌프는 쏠 때마다 손으로 닫으므로 그대로 둔다 */
    if (this.cycled) {
      if (this.isTube) { if (this.tube > 0) { if (!this.noJam && this.rnd() < this.d.skip * (this.tight ? SEALED : 1)) this.on('skip'); else { this.tube--; this.chamber = 'live'; } } }
      else if (this.mag && this.mag.seated && this.mag.n > 0) { this.mag.n--; this.chamber = 'live'; }
    }
    this.cycled = false; if (hand) this.on('fwd');
  }
  trigger() {
    if (this.mode === 'safe') return this.on('dry', 'safe');
    if (this.jam) return this.on('dry', this.jam);
    if (this.locked) return this.on('dry', 'open');
    if (this.slide > .02) return;
    if (!this.cocked) return this.on('dry', this.chamber || 'empty');
    if (this.act && (this.isTube || this.act.name === 'seal')) { this.act = null; this.queue = []; }
    this.cocked = false;
    if (this.chamber !== 'live') { this.on('click'); return this.on('dry', this.chamber || 'empty'); }
    if (this.force === 'dud' || (!this.noJam && this.rnd() < this.d.dud * (this.seal > 0 ? SEALED : 1))) {
      this.force = null; this.chamber = 'dud'; this.on('click'); this.on('jam', 'dud'); return;
    }
    this.chamber = 'spent'; this.lastFired = true; if (this.d.rpm) this.beat = (this.beat || 0) + 60 / this.d.rpm;
    this.shotId = (this.shotId || 0) + 1; this.tight = this.seal > 0; if (this.tight) this.seal--;
    this.on('fire');
    if (this.d.auto) { this.gas = true; this.mot = 'back'; }
  }
  // 지금 상태에서 다음에 할 일 (초보자 안내용)
  hint() { const s = this.next(); return this.barred && /Q/.test(s) ? this.d.thumb ? 'B로 안전장치부터 내려라. 슬라이드가 잠겨 있다' : 'B로 안전 레버부터 내려라. 노리쇠가 막혀 있다' : s; }
  next() {
    const v = this.inv, h = v.hand, some = v.mags.some(n => n); if (this.gas || this.peek) return '';
    if (this.jam === 'feed') return '급탄 불량! C로 탄창을 쳐라';
    if (this.jam === 'double') return this.mag ? '이중 급탄! R로 탄창을 먼저 빼라' : '이중 급탄! Q를 짧게 눌러 털어내라';
    if (this.jam === 'stove') return '탄피 걸림! Q를 짧게 눌러 털어내라';
    if (this.chamber === 'dud') return '불발탄! Q를 짧게 눌러 뽑아내라';
    if (this.isTube) {
      if (this.act) return '';
      if (this.canPort && !this.tube && v.loose) return 'R로 약실에 바로 넣어라';
      if (this.chamber === 'spent') return 'Q를 짧게 눌러 펌프질';
      if (!this.chamber) return this.tube ? this.locked ? 'Q를 짧게 눌러 노리쇠를 전진시켜라' : 'Q를 짧게 눌러 약실에 올려라' : v.loose ? this.semi ? 'R로 산탄을 넣고 Q로 노리쇠를 전진시켜라' : 'R로 산탄을 넣고 Q로 펌프질' : '산탄이 없다. 숫자 키로 무기를 바꿔라';
    } else {
      if (this.mag && !this.mag.seated) return '탄창이 덜 꽂혔다. C로 쳐 올려라';
      const none = !this.chamber;
      if (none && this.mag && this.mag.n === 0) return h && h.n ? this.d.ak ? 'R을 빠르게 두 번 눌러 왼손의 새 탄창으로 쳐내라' : 'R로 왼손 탄창과 교환해라' : some ? '탄창이 비었다. R을 빠르게 두 번 눌러 버려라' : '탄이 없다. 무기를 바꾸거나 V로 밀어내라';
      if (none && !this.mag) return h ? (h.n ? 'R로 탄창을 끼워라' : some ? v.mags[v.sel] ? 'F로 새 탄창과 바꿔라' : '휠로 탄이 든 탄창을 골라라' : '탄이 없다. 무기를 바꿔라') : v.mags.length ? 'F로 탄창을 꺼내라' : '예비 탄창이 없다';
      if (this.hung) return 'Q를 눌러 장전 손잡이를 내려쳐라'; if (this.locked) return `Q를 짧게 눌러 ${this.fam === 'pistol' ? '슬라이드' : '노리쇠'}를 전진시켜라`;
      if (none) return 'Q를 짧게 눌러 약실에 올려라';
    }
    if (this.mode === 'safe') return 'B로 안전장치를 풀어라';
    if (!this.cocked) return 'Q를 짧게 눌러라';
    return '';
  }
}
// 리볼버. 실린더의 약실 여섯 개(cyl: live | spent | dud | null)를 하나씩 돌려 쏜다. 노리쇠가 없어 불발 말고는 고장이 없고, 불발이면 방아쇠를 다시 당겨 다음 약실을 쏜다
// locked: 실린더가 열려 있다, slide: 실린더가 열린 정도(0~1), ham: 공이치기가 젖혀진 정도(0~1), rot: 지금까지 돌아간 약실의 수
class Revolver extends Gun {
  constructor(type, o = {}) {
    super(type, { ...o, ...(GUNS[type].fixed ? { mods: {}, own: [] } : {}), mags: [], loose: (o.loose || 0) + (o.mags || []).reduce((a, n) => a + n, 0), mag: null, chamber: null }); const me = this; this.cocked = false; this.ham = 0; this.pulling = false; this.pullK = 0; this.view = false; this.shotAt = -9; this.want = false;
    this.cyl = Array.from({ length: this.d.cap }, (_, i) => o.cyl ? o.cyl[i] || null : i < (o.mag ? o.mag.n : 0) ? 'live' : null); this.rot = o.rot === undefined ? this.d.cap - 1 : o.rot;
    this.box = { get n() { return me.cyl.filter(q => q === 'live').length; }, set n(v) { me.fillTo(v); }, seated: true, tapped: false }; // 다른 총의 탄창처럼 읽고 채울 수 있게 한다
  }
  get mag() { return this.box; } set mag(v) { if (this.cyl && v) this.fillTo(v.n); }
  get at() { return this.rot % this.d.cap; }
  get chamber() { return this.cyl ? this.cyl[this.at] : null; } set chamber(v) { /* 약실은 실린더(cyl)가 정한다 */ }
  get busy() { return super.busy || !!this.view; }
  get left() { return this.box.n; }
  get used() { return this.cyl.filter(q => q === 'spent' || q === 'dud').length; }
  get pose() { return this.slide > .02 ? Math.min(1, this.slide) : this.ham > .15 ? 1 + this.ham : 0; } // 손에 든 그림에 넘기는 값. 0 닫힘, 0~1 실린더가 열린 정도, 1~2 공이치기가 젖혀진 정도
  fillTo(n) { if (n === this.box.n) return; this.cyl = this.cyl.map((_, i) => i < n ? 'live' : null); this.rot = this.cocked ? this.d.cap : this.d.cap - 1; }
  addMag(n) { this.inv.loose += n; } // 파우치에 탄창이 없다. 탄창으로 주는 탄도 낱탄으로 받는다
  more() { if (this.magHeld && !this.queue.length && this.inv.loose && this.left < this.d.cap) this.do('mag'); } // R을 누르고 있으면 이어서 넣는다
  spin() { this.rot++; }
  line() { for (let i = 1; i <= this.d.cap; i++) if (this.cyl[(this.at + i) % this.d.cap] === 'live') { this.rot += i - 1; return; } } // 실린더를 닫으며 다음에 돌아올 약실을 산 탄에 맞춘다
  ease() { if (this.cocked) { this.cocked = false; this.rot += this.d.cap - 1; } } // 젖힌 공이치기를 내리면 그 탄이 다시 다음 차례가 된다
  shut() { this.act = { name: 'close', t: 0, dur: REV.shut, label: '실린더 닫기', done: () => { this.locked = false; this.line(); this.on('cylShut'); } }; }
  stow() { super.stow(); this.view = false; this.pulling = this.want = false; this.pullK = this.ham = 0; this.ease(); if (this.locked) { this.locked = false; this.slide = 0; this.line(); } }

  do(name, env = {}) {
    const v = this.inv, q = this.queue, go = (n, dur, done, label) => { this.act = { name: n, t: 0, dur, done, label }; };
    if (name === 'mode') { this.mode = this.mode === 'double' ? 'single' : 'double'; this.on('mode'); return this.on('msg', this.mode === 'double' ? '더블액션: 방아쇠를 끝까지 당겨야 나간다. E를 길게 누르면 미리 코킹한다' : '싱글액션: 살짝 당기면 바로 나간다. 쏠 때마다 저절로 코킹한다'); }
    if (name === 'seal' || name === 'hold') return; // E는 update가 누르고 있는 동안을 본다
    if (name === 'tap') return this.on('msg', '리볼버에는 칠 탄창이 없다. 불발이면 방아쇠를 다시 당겨라');
    if (this.act && this.act.name === 'cock' && !this.act.hand && name !== 'rack') { this.act = null; } // 다른 일을 시키면 저절로 하던 코킹은 그만둔다
    if (this.busy) { if (q.length < 3) q.push([name, env]); return; }
    if (name === 'rack' || name === 'park') {
      if (this.locked) return this.shut(); if (!this.cocked) return this.on('msg', this.mode === 'double' ? '공이치기가 내려가 있다. E를 길게 누르면 코킹한다' : '실린더는 닫혀 있다. R로 연다');
      if (this.mode === 'single') return this.on('msg', '싱글액션에서는 늘 코킹해 둔다. B로 더블액션으로 바꿔라');
      go('decock', REV.down, () => { this.ease(); this.on('decock'); }, '공이치기 내리기'); return;
    }
    if (name === 'mag' || name === 'emer') {
      if (!this.locked) { this.ease(); this.pulling = false; go('open', REV.open, () => { this.locked = true; if (this.magHeld && this.left) { this.view = true; this.on('peek'); } else if (this.used) this.dump(); else this.more(); }, '실린더 열기'); this.on('cylOpen'); return; }
      name = 'fill'; // 열려 있으면 R도 G처럼 한 발씩 넣는다. 누르고 있으면 이어서 넣는다
    }
    if (name === 'fill') {
      if (!this.locked) return this.on('msg', 'R로 실린더를 먼저 열어라'); if (this.used) return this.dump(); if (this.left >= this.d.cap) return this.on('msg', '실린더가 가득 찼다. Q로 닫아라'); if (v.loose <= 0) return this.on('msg', '낱탄이 없다');
      go('one', REV.one, () => { for (let i = 1; i <= this.d.cap; i++) { const k = (this.at + i) % this.d.cap; if (!this.cyl[k]) { this.cyl[k] = 'live'; v.loose--; break; } } this.on('fill'); this.more(); }, '한 발 넣기'); return;
    }
    if (name === 'pouch') this.on('msg', '리볼버는 낱탄으로만 장전한다. R로 실린더를 열어 한 발씩 넣어라');
  }
  dump() { // 이젝터 로드를 눌러 빈 탄피와 불발탄을 털어낸다. 아직 쏘지 않은 탄은 남는다
    if (!this.used) return; this.act = { name: 'dump', t: 0, dur: REV.dump, label: '탄피 털기', done: () => this.more(), tick: a => { if (!a.out && a.t >= REV.dump * .45) { a.out = true; this.cyl.forEach((q, i) => { if (q === 'spent' || q === 'dud') { this.cyl[i] = null; this.on('eject', q); } }); this.on('dump'); } } };
  }
  cock(hand) { // 엄지로 공이치기를 젖힌다. hand: E를 누르고 있는 동안에만 젖힌다
    this.act = { name: 'cock', t: 0, dur: REV.cock, hand, label: '코킹', done: () => { this.spin(); this.cocked = true; this.ham = 1; this.held = hand; this.on('cocked'); }, tick: a => { if (hand && !this.cockHeld) { this.act = null; this.on('msg', 'E를 끝까지 눌러야 코킹된다'); } } };
  }

  update(dt, held, pull) { // held.cock: E를 누르고 있다, held.free: 총을 다룰 수 있다
    this.clk += dt; this.magHeld = !!held.mag; this.cockHeld = !!held.cock; if (!held.cock) this.held = false; const free = held.free !== false;
    if (this.act) { const a = this.act; a.t += dt; if (a.tick) a.tick(a); if (this.act === a && a.t >= a.dur) { this.act = null; a.done(); } }
    if (this.view && !held.mag && !this.act) { this.view = false; this.shut(); }
    if (!this.busy && this.queue.length) this.do(...this.queue.shift());
    this.checking = false; const wide = this.act && this.act.name === 'open' ? ease1(this.act.t / this.act.dur) : this.act && this.act.name === 'close' ? 1 - ease1(this.act.t / this.act.dur) : this.locked ? 1 : 0; this.slide = wide;
    if (pull && held.trig) this.trigger(); const shutUp = !this.locked && this.slide < .02;
    if (this.pulling) { if (!held.trig || !shutUp) this.pulling = false; else if ((this.pullK += dt / REV.pull) >= 1) { this.pulling = false; this.pullK = 0; this.spin(); this.strike(); } } else this.pullK = Math.max(0, this.pullK - dt * 7);
    if (this.want && !held.trig) this.want = false; if (this.want && this.cocked && !this.busy) { this.want = false; this.strike(); }
    if (free && shutUp && !this.act && !this.cocked && !this.pulling) { if (this.mode === 'single') { if (this.left && this.clk - this.shotAt > REV.rest) this.cock(false); } else if (held.cock && !this.held) this.cock(true); }
    const a = this.act; this.ham = this.cocked ? a && a.name === 'decock' ? 1 - a.t / a.dur : 1 : this.pulling ? this.pullK : a && a.name === 'cock' ? ease1(Math.min(1, a.t / a.dur * 1.25 - .15)) : Math.max(0, this.ham - dt * 9);
    this.trig = this.pulling ? this.pullK : held.trig ? 1 : Math.max(this.pullK, this.trig - dt * 12); // 젖혀 두면 방아쇠도 뒤로 물러나 있다(그림)
  }
  get turn() { const a = this.act; return this.rot + (this.pulling ? this.pullK : a && a.name === 'cock' ? Math.max(0, this.ham) : a && a.name === 'decock' ? -(a.t / a.dur) : this.cocked ? 0 : this.pullK); } // 그림에서 돌아간 약실의 수
  trigger() {
    if (this.locked || this.slide > .02) return this.on('dry', 'open'); const a = this.act; if (a && a.name === 'cock' && !a.hand) { this.want = true; return; } if (a && ['open', 'dump', 'close', 'one', 'decock'].includes(a.name)) return;
    if (this.cocked) return this.strike(); if (a && a.name === 'cock') this.act = null;
    if (this.mode === 'single') { if (this.left) { this.want = true; return; } this.on('click'); return this.on('dry', 'empty'); }
    this.pulling = true; this.pullK = 0; this.on('squeeze');
  }
  strike() { // 공이치기가 떨어진다
    this.cocked = false; this.ham = 0; this.shotAt = this.clk; this.held = true; const i = this.at;
    if (this.cyl[i] !== 'live') { this.on('click'); return this.on('dry', this.cyl[i] || 'empty'); }
    if (this.force === 'dud' || (!this.noJam && this.rnd() < this.d.dud)) { this.force = null; this.cyl[i] = 'dud'; this.on('click'); this.on('jam', 'dud'); return; }
    this.cyl[i] = 'spent'; this.lastFired = true; this.shotId = (this.shotId || 0) + 1; this.tight = false; this.on('fire');
  }
  hint() {
    if (this.view || this.act) return ''; const n = this.left, more = this.inv.loose > 0;
    if (n && !this.locked) return this.chamber === 'dud' && !this.cocked ? '불발! 방아쇠를 다시 당겨 다음 탄을 쏴라' : '';
    if (!n && !more) return '탄이 없다. 무기를 바꾸거나 V로 밀어내라'; if (!this.locked) return 'R로 실린더를 열어라'; if (this.used) return 'R로 빈 탄피를 털어내라';
    return n >= this.d.cap || !more ? 'Q로 실린더를 닫아라' : n ? 'R로 한 발씩 더 넣거나 Q로 닫아라' : 'R로 낱탄을 넣어라. 누르고 있으면 이어서 넣는다';
  }
}
const ease1 = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
// 오픈볼트 경기관총(M249). 쏠 준비가 된 상태는 노리쇠가 뒤에 걸린 것(locked, cocked, slide 1)이고 약실은 늘 비어 있다
// 방아쇠를 당기면 노리쇠가 전진(gas, fwd)하며 탄띠의 탄을 물고 들어가 쏘고, 가스로 물러난다(gas, back). 방아쇠를 놓았으면 멈치(시어)에 걸려 뒤에 멈추고, 누르고 있으면 다시 전진한다
// 탄띠가 끝나면 노리쇠는 빈 약실로 전진해 닫힌 채 멈춘다. 안전은 노리쇠가 뒤에 있을 때만 걸린다. 덮개(lid)를 열어 탄띠를 받침에 깔고 닫아야 급탄된다
class Belt extends Gun {
  constructor(type, o = {}) { super(type, { ...o, chamber: null }); this.lid = !this.mag; this.ready(!!o.chamber); }
  ready(on) { this.slide = on ? 1 : 0; this.locked = this.cocked = !!on; this.cycled = false; this.mot = 'idle'; this.gas = false; if (!on && this.mode === 'safe') this.mode = 'auto'; } // 노리쇠를 뒤에 걸거나 앞에 둔다. 저장한 총을 되살릴 때도 쓴다
  get T() { return this.act ? BELT[this.act.name] : null; }
  get actK() { return this.act ? Math.min(1, this.act.t / this.act.dur) : 0; }
  get lidK() { const T = this.T, k = this.actK, v = q => ease1((k - q[0]) / (q[1] - q[0])); return T && T.up && !this.lid && !(T.down && k >= T.down[0]) ? v(T.up) : T && T.down && k >= T.down[0] ? 1 - Math.max(0, Math.min(1, (k - T.down[0]) / (T.down[1] - T.down[0]))) ** 2 : this.lid ? 1 : 0; } // 덮개가 열린 정도
  get layK() { const T = this.T, k = this.actK; return T && T.lay && k >= T.on ? ease1((k - T.lay[0]) / (T.lay[1] - T.lay[0])) : this.mag ? 1 : 0; } // 탄띠가 받침에 놓인 정도
  get handle() { return this.mot === 'hand' ? this.slide : this.act && this.act.name === 'push' ? 1 - ease1(this.actK) : 0; } // 장전 손잡이는 당길 때만 움직이고, 손으로 다시 앞에 밀어 둔다
  get semi() { return false; }
  get barred() { return false; }

  do(name, env = {}) {
    const v = this.inv, q = this.queue, a = this.act;
    if (name === 'mode') {
      if (this.mode === 'auto' && !(this.locked && !this.gas)) return this.on('msg', '노리쇠를 뒤로 당겨 걸어야 안전을 걸 수 있다'); this.mode = this.mode === 'safe' ? 'auto' : 'safe'; this.on('mode'); return;
    }
    if (name === 'mag') { // R을 빠르게 두 번: 덮개를 열고 탄통을 떨어뜨린다
      if (a && (a.name === 'out' || (a.name === 'tac' && this.mag && !a.off)) && !q.length && this.actK < BELT[a.name].off) { const l = this.lidK, D = BELT.drop; this.start('drop'); this.act.t = D.dur * (D.up[0] * (l > 0 ? 1 : .6) + (D.up[1] - D.up[0]) * l); return; }
      if (a && (a.name === 'in' || a.name === 'tac' || a.name === 'drop')) return;
      if (q.length && q[q.length - 1][0] === 'mag') { q[q.length - 1][0] = 'emer'; return; }
    }
    if (name === 'hold') return; if (this.busy || this.gas) { if (q.length < 3) q.push([name, env]); return; }
    if (name === 'rack' || name === 'park') return this.rack();
    if (name === 'seal') return this.on('msg', '오픈볼트는 약실을 미리 닫아 두지 않는다. Q로 노리쇠를 뒤에 걸어라');
    if (name === 'tap') return this.on('msg', this.jam ? '탄띠로 쏘는 총이다. Q로 노리쇠를 당겨 털어내라' : '탄통은 걸쇠에 걸려 있어 칠 필요가 없다');
    if (name === 'mag' || name === 'emer') {
      if (this.mag) return this.start(name === 'emer' ? 'drop' : v.hand ? 'tac' : 'out'); if (v.hand) return this.start('in'); return this.on('msg', 'F로 탄통을 먼저 꺼내라');
    }
    super.do(name, env); // 꺼내기, 넣기, 바꾸기
  }
  start(name) { // 탄띠 재장전. 덮개를 열고, 탄통을 빼고, 새 탄통을 걸고, 탄띠를 깔고, 덮개를 내려친다
    const T = BELT[name], v = this.inv, once = (a, key, at, fn) => { if (!a[key] && a.t >= at * a.dur) { a[key] = true; fn(); } };
    this.act = { name, t: 0, dur: T.dur, label: { out: '탄통 빼기', drop: '탄통 버리기', in: '탄띠 걸기', tac: '탄띠 교체' }[name], done: () => { if (name === 'tac') this.on('tac'); }, tick: a => {
      if (this.magHeld && (name === 'out' || name === 'tac') && a.t >= .2 && a.t < T.up[0] * a.dur + .02 && !this.lid) { this.act = null; this.peek = { n: this.mag.n, look: true }; this.on('peek'); return; } // R을 길게: 탄통을 떼지 않고 남은 탄띠를 본다
      if (T.up && !this.lid) once(a, 'grab', T.up[0], () => this.on('lidUp')); if (T.up) once(a, 'open', T.up[1], () => { this.lid = true; });
      if (T.off) once(a, 'off', T.off, () => { const n = a.n = this.mag.n; this.mag = null; if (name === 'drop') this.on('dropMag', n); else if (name === 'tac') this.addMag(n); else v.hand = { n, old: true }; this.on('boxOff'); });
      if (T.on) once(a, 'on', T.on, () => { this.mag = { n: v.hand.n, seated: true, tapped: false }; v.hand = null; this.best(); this.on('boxOn'); });
      if (T.lay) once(a, 'lay', T.lay[0], () => this.on('beltLay')); if (T.down) once(a, 'shut', T.down[1], () => { this.lid = false; this.on('lidDown'); }); } };
  }
  stow() { const a = this.act; super.stow(); if (a && this.mag && BELT[a.name] && a.name !== 'push') this.lid = false; if (this.mot === 'hand' || (a && a.name === 'push')) this.ready(this.slide >= 1); if (this.gas) this.ready(true); }
  rack() { // 장전 손잡이를 끝까지 당겨 노리쇠를 뒤에 걸고, 손잡이는 다시 앞으로 밀어 둔다
    if (this.gas) return; if (this.locked) return this.on('msg', '노리쇠는 이미 뒤에 걸려 있다. 방아쇠를 당기면 전진하며 쏜다'); this.mot = 'hand'; this.on('pull');
  }
  update(dt, held, pull) {
    const d = this.d; this.clk += dt; this.magHeld = !!held.mag; this.trig = held.trig ? 1 : Math.max(0, this.trig - dt * 12); this.checking = false;
    if (this.act) { const a = this.act; a.t += dt; if (a.tick) a.tick(a); if (this.act === a && a.t >= a.dur) { this.act = null; a.done(); } }
    if (this.peek && !held.mag && !this.act) this.peek = null;
    if (!this.busy && !this.gas && this.queue.length) this.do(...this.queue.shift());
    if (held.check && !this.told && !this.busy && !this.gas) { this.told = true; this.on('msg', this.locked ? '오픈볼트: 노리쇠가 뒤에 걸려 있고 약실은 비어 있다' : '노리쇠가 앞에 있다. Q를 짧게 눌러 뒤에 걸어라'); } if (!held.check) this.told = false;
    if (this.gas) this.beat = Math.max(-dt, this.beat - dt);
    if (this.gas && this.mot === 'back') {
      this.slide += dt / d.gas[0]; if (this.slide >= 1) { this.slide = 1;
        if (this.force === 'stove' || (!this.noJam && this.rnd() < d.stove)) { this.force = null; this.chamber = null; this.jam = 'stove'; this.slide = .45; this.mot = 'idle'; this.gas = false; this.cocked = false; this.on('jam', 'stove'); return; }
        this.opened(); if (held.trig && this.mode === 'auto' && !this.act) this.mot = 'fwd'; else { this.gas = false; this.mot = 'idle'; this.locked = true; this.on('caught'); } } // 방아쇠를 놓으면 시어가 노리쇠를 뒤에 잡는다
    } else if (this.gas) { this.slide -= dt / d.gas[1]; if (this.slide <= 0) { if (this.beat > dt * .6) this.slide = .02; else this.closed(); } }
    else if (this.mot === 'hand') { this.slide += dt / d.back; if (this.slide >= 1) { this.slide = 1; this.opened(); this.locked = true; this.mot = 'idle'; this.on('back'); this.act = { name: 'push', t: 0, dur: BELT.push, label: '손잡이 밀어 두기', done: () => this.on('pushed') }; } }
    if (held.trig && pull) this.trigger();
  }
  closed() { // 노리쇠가 끝까지 전진했다. 물고 온 탄이 있으면 닫히는 순간 나간다
    this.slide = 0; const m = this.mag, d = this.d;
    if (this.lid || !m || !m.n) { this.gas = false; this.mot = 'idle'; this.cocked = false; this.on('slam'); return this.on('dry', 'empty'); }
    m.n--; if (this.force === 'feed' || (!this.noJam && this.rnd() < d.feed)) { this.force = null; this.jam = 'feed'; this.slide = .4; this.gas = false; this.mot = 'idle'; this.cocked = false; return this.on('jam', 'feed'); }
    if (this.force === 'dud' || (!this.noJam && this.rnd() < d.dud)) { this.force = null; this.chamber = 'dud'; this.gas = false; this.mot = 'idle'; this.cocked = false; this.on('slam'); return this.on('jam', 'dud'); }
    this.chamber = 'spent'; this.lastFired = true; this.shotId = (this.shotId || 0) + 1; this.mot = 'back'; this.beat += 60 / d.rpm; this.on('fire');
  }
  trigger() {
    if (this.act || this.peek || this.gas || this.mot === 'hand') return; if (this.mode === 'safe') return this.on('dry', 'safe'); if (this.jam) return this.on('dry', this.jam); if (!this.locked) return this.on('dry', this.chamber || 'fwd');
    this.locked = false; this.cocked = false; this.gas = true; this.beat = 0; this.mot = 'fwd'; this.on('sear');
  }
  hint() {
    const v = this.inv, h = v.hand, some = v.mags.some(n => n); if (this.gas || this.peek || this.act) return '';
    if (this.jam === 'feed') return '급탄 불량! Q로 노리쇠를 당겨 털어내라'; if (this.jam === 'stove') return '탄피 걸림! Q로 노리쇠를 당겨 털어내라'; if (this.chamber === 'dud') return '불발탄! Q로 노리쇠를 당겨 뽑아내라';
    if (!this.mag) return h ? h.n ? 'R로 탄통을 걸고 탄띠를 깔아라' : some ? v.mags[v.sel] ? 'F로 새 탄통과 바꿔라' : '휠로 탄이 든 탄통을 골라라' : '탄이 없다. 무기를 바꿔라' : v.mags.length ? 'F로 탄통을 꺼내라' : '예비 탄통이 없다';
    if (!this.mag.n) return h && h.n ? 'R로 덮개를 열고 새 탄띠로 갈아라' : some ? '탄띠가 끝났다. F로 새 탄통을 꺼내라' : '탄이 없다. 무기를 바꾸거나 V로 밀어내라';
    if (!this.locked) return 'Q를 짧게 눌러 노리쇠를 뒤에 걸어라'; return this.mode === 'safe' ? 'B로 안전장치를 풀어라' : '';
  }
}
const makeGun = (type, o) => GUNS[type].rev ? new Revolver(type, o) : GUNS[type].belt ? new Belt(type, o) : new Gun(type, o); // 총을 만들 때는 늘 이것을 쓴다
if (typeof module !== 'undefined') module.exports = { Gun, Revolver, Belt, makeGun, GUNS, SEAL, KNOCK, BELT };
