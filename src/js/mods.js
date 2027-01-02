// 총기 개조: 파츠의 목록과 효과, 그리고 파츠 그림. 파츠는 격리거점 방어의 상점(shop.js)에서 산다
const isAk = t => t === 'ak74' || t === 'ak103'; // 몸통이 AK-74M인 총(ak103.js)
const isCan = id => /^can(-|$)/.test(id || ''); // 소음기인가. can은 그 총의 것, can-제품은 같은 구경의 다른 총의 것(canfit.js)
const KIT = {}, TWINAT = {}; // KIT: 새 총의 그림과 탄창을 한곳에 적는 표(kit.js). 총마다 mag, magSmall, small, draw, hud, at을 적으면 아래의 갈림길마다 먼저 쓴다. TWINAT: 쌍둥이 총
const MSLOT = ['mount', 'sight', 'barrel', 'guard', 'muzzle', 'fore', 'laser', 'grip', 'stock', 'mag', 'ammo'];
const MSLOTNAME = { mount: '상부 레일', sight: '조준경', barrel: '총열', guard: '핸드가드', muzzle: '총구', fore: '전방 손잡이', laser: '레이저, 조명', grip: '피스톨 그립', stock: '개머리판', mag: '탄창', ammo: '탄종' };
const slotName = (t, s) => t === 'm17' && s === 'barrel' ? '슬라이드' : MSLOTNAME[s]; // M17은 슬라이드를 통째로 바꾼다
const AMMONAME = { ap: 'AP탄', hp: 'HP탄', blk: '.300 BLK', sub: '.300 아음속' };
// 효과(fx)는 곱하는 배율이다. fall: 거리에 따른 퍼짐 / up: 사격에 드는 상체 스태미나 / spread: 모든 퍼짐 / hip: 총을 들어 조준하는 데 걸리는 시간. 무게가 아닌 까닭(길이, 배율, 눈높이)만 적는다. 무게는 weight.js에 g으로 적는다 / burst: 연사로 늘어나는 퍼짐 / walk: 정조준하고 걷는 속도 / jam: 탄창 때문에 생기는 고장 / seat: 탄창을 끼우는 시간 / active: 액티브 에이밍 (권총은 중심축)로 정조준할 때의 퍼짐(장총과 권총의 레이저)
// 배율이 아닌 것. cap: 장탄 수, maxMags: 파우치에 드는 탄창 수, see: 자동 조준 거리에 더하는 값, beam: 레이저, lamp: 조명, pen: 관통 [최대 인원, 확률]
// quiet: 소음기. 총소리가 매우 큼(같은 층 전체)에서 시끄러움(좌우 방까지)으로 준다. 다른 이점은 없고 가스가 되돌아와 고장이 조금 는다
// 탄종. dmg: 피해 / keep: 몸을 뚫고 남는 힘 / ap: 여러 명을 뚫는다 / hp: 살에서 벌어져 멈춘다
const MODS = {
  rifle: {
    base: { sight: '접이식 뒤 가늠자', barrel: '14.5인치 총열', guard: 'KAC 레일 총열덮개', muzzle: 'A2 소염기', fore: '없음', laser: '없음', grip: 'A2 손잡이', stock: 'M4 개머리판', mag: 'STANAG 30발', ammo: 'M855 보통탄' },
    sight: [{ id: 'dot', name: 'M68 도트 조준경', price: 160, fx: { fall: .65 } }, { id: 'acog', name: 'ACOG 4배율 조준경', price: 340, fx: { fall: .38, hip: 1.2 } }],
    barrel: [{ id: 'b115', name: '11.5인치 총열', price: 120, fx: { fall: 1.1, spread: 1.04, hip: .92, walk: 1.08 } }, { id: 'b103', name: '10.3인치 총열', price: 150, fx: { fall: 1.18, spread: 1.08, hip: .85, walk: 1.15 } }], // 짧을수록 빨리 겨누고 탄은 느려진다. 그림은 art.js의 m4Barrel, 줄어드는 길이는 M4CUT
    guard: [{ id: 'mk16', name: 'Geissele Mk16', price: 280, rail: 'lok', fx: {} }, { id: 'ris2', name: 'DD RIS II', price: 260, rail: 'pic', fx: {} }], // 핸드가드는 레일이나 M-LOK을 줄 뿐 성능을 바꾸지 않는다(주인). 다른 것은 무게뿐이다(weight.js). 총열 길이에 맞는 것이 저절로 달린다(art.js의 MK16)
    muzzle: [{ id: 'can', name: 'KAC QDC 소음기', price: 260, fx: { quiet: 1, jam: 1.2 } }],
    fore: [{ id: 'ang', name: 'Magpul AFG2', price: 130, fx: { up: .88, burst: .82 } }, { id: 'vert', name: 'KAC 수직 손잡이', price: 170, fx: { up: .78 } }],
    laser: [{ id: 'light', name: '슈어파이어 조명', price: 90, fx: { lamp: 1, see: 100 } }, { id: 'beam', name: 'AN/PEQ-15 레이저', price: 220, fx: { beam: 1, active: .5 } }, { id: 'both', name: 'PEQ-15 + 조명', price: 290, fx: { beam: 1, lamp: 1, see: 100, active: .5 } }],
    grip: [{ id: 'ergo', name: 'Magpul K2 그립', price: 80, fx: { up: .92 } }, { id: 'miad', name: 'MIAD 그립', price: 140, fx: { up: .86 } }],
    stock: [{ id: 'crane', name: 'SOPMOD 개머리판', price: 150, fx: { up: .86 } }, { id: 'prs', name: 'PRS GEN3 개머리판', price: 240, fx: { up: .74, walk: .85 } }],
    mag: [{ id: 'pmag', name: 'PMAG 30발', price: 140, fx: { jam: .4 } }, { id: 'ext', name: '60발 드럼 탄창', price: 260, fx: { cap: 60, maxMags: 3, jam: 2.4, seat: 1.25 } }],
    ammo: [{ id: 'ap', name: 'M995 AP탄 (검은 탄두)', price: 320, fx: { ap: 1, dmg: .9, pen: [7, .97], keep: .88 } }, { id: 'hp', name: 'HP탄 (할로 포인트)', price: 260, fx: { hp: 1, dmg: 1.4, pen: [1, 0] } }]
  },
  pistol: {
    base: { sight: '기본 가늠쇠', muzzle: '기본 총구', fore: '장착 불가', laser: '없음', grip: 'Gen5 손잡이', stock: '장착 불가', mag: '순정 15발', ammo: '9mm 보통탄' },
    none: { fore: '권총 레일은 짧아 전방 손잡이를 달 수 없다', stock: '권총에는 개머리판을 달지 않는다' },
    sight: [{ id: 'night', name: '야광 가늠쇠', price: 50, fx: { fall: .85 } }, { id: 'rmr', name: 'RMR 슬라이드 도트', price: 130, fx: { fall: .66 } }], fore: [],
    muzzle: [{ id: 'can', name: '오브시디언 9 소음기', price: 180, fx: { quiet: 1, jam: 1.2 } }],
    laser: [{ id: 'light', name: 'TLR-1 조명', price: 60, fx: { lamp: 1, see: 60 } }, { id: 'both', name: 'TLR-8 레이저 조명', price: 170, aim: '중심축', fx: { beam: 1, lamp: 1, see: 60, active: .5 } }],
    grip: [{ id: 'sleeve', name: '고무 그립 슬리브', price: 45, fx: { up: .85 } }, { id: 'tail', name: '비버테일 백스트랩', price: 90, fx: { up: .74 } }], stock: [],
    mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 70, fx: { jam: .45 } }, { id: 'ext', name: '33발 확장 탄창', price: 150, fx: { cap: 33, maxMags: 4, jam: 2.2, seat: 1.2 } }],
    ammo: [{ id: 'ap', name: '9mm AP탄 (검은 탄두)', price: 180, fx: { ap: 1, dmg: .9, pen: [4, .9], keep: .85 } }, { id: 'hp', name: '9mm HP탄 (할로 포인트)', price: 140, fx: { hp: 1, dmg: 1.45, pen: [1, 0] } }]
  },
  shotgun: {
    base: { sight: '구슬 가늠쇠', muzzle: '기본 총구', fore: '호두나무 펌프', laser: '없음', grip: '일자형 손목', stock: '호두나무 개머리판', mag: '6발 튜브', ammo: '12게이지 벅샷' }, none: { ammo: '벅샷은 납 구슬 아홉 개라 AP, HP 탄두가 없다' },
    sight: [{ id: 'ghost', name: '고스트 링 가늠자', price: 60, fx: { fall: .82 } }, { id: 'dot', name: 'M68 도트 조준경', price: 150, fx: { fall: .66 } }],
    muzzle: [{ id: 'can', name: '살보 12 소음기', price: 280, fx: { quiet: 1, jam: 1.2 } }],
    fore: [{ id: 'syn', name: '고무 홈 펌프', price: 60, fx: { up: .9 } }, { id: 'vert', name: '수직 손잡이 펌프', price: 140, fx: { up: .78 } }],
    laser: [{ id: 'light', name: '튜브 클램프 조명', price: 70, fx: { lamp: 1, see: 60 } }, { id: 'both', name: '클램프 레이저 조명', price: 190, fx: { beam: 1, lamp: 1, see: 60, spread: .88, hip: .7 } }],
    grip: [{ id: 'pg', name: '택티컬 피스톨 그립', price: 110, fx: { up: .84 } }],
    stock: [{ id: 'pad', name: '젤 충격 흡수 패드', price: 70, fx: { up: .86 } }, { id: 'kick', name: '킥라이트 완충 개머리판', price: 190, fx: { up: .7 } }],
    mag: [{ id: 'spring', name: '강화 스프링과 송탄 컵', price: 70, fx: { jam: .3 } }, { id: 'ext', name: '9발 연장 튜브', price: 160, fx: { cap: 9, jam: 2.6 } }], ammo: []
  },
  m1014: {
    base: { sight: '고스트 링 가늠자', muzzle: '기본 총구', fore: '폴리머 핸드가드', laser: '없음', grip: '피스톨 그립', stock: '신축식 개머리판', mag: '6발 튜브', ammo: '12게이지 벅샷' }, none: { ammo: '벅샷은 납 구슬 아홉 개라 AP, HP 탄두가 없다' },
    muzzle: [{ id: 'can', name: '살보 12 소음기', price: 280, fx: { quiet: 1, jam: 1.2 } }],
    sight: [{ id: 'dot', name: 'M68 도트 조준경', price: 160, fx: { fall: .66 } }], fore: [{ id: 'vert', name: '수직 손잡이 핸드가드', price: 150, fx: { up: .78 } }],
    laser: [{ id: 'light', name: '튜브 클램프 조명', price: 70, fx: { lamp: 1, see: 60 } }, { id: 'both', name: '클램프 레이저 조명', price: 190, fx: { beam: 1, lamp: 1, see: 60, spread: .88, hip: .7 } }],
    grip: [{ id: 'ergo', name: '고무 인체공학 그립', price: 110, fx: { up: .84 } }],
    stock: [{ id: 'pad', name: '젤 충격 흡수 패드', price: 70, fx: { up: .86 } }, { id: 'fix', name: '고정식 전술 개머리판', price: 190, fx: { up: .7 } }],
    mag: [{ id: 'spring', name: '강화 스프링과 송탄 컵', price: 70, fx: { jam: .3 } }, { id: 'ext', name: '9발 연장 튜브', price: 160, fx: { cap: 9, jam: 2.6 } }], ammo: []
  }
};
MODS.mcx = { ...MODS.rifle, barrel: [], guard: [], // 레일과 탄창 규격이 같아 M4A1의 파츠가 거의 다 맞는다
  base: { sight: '접이식 가늠자', muzzle: '3갈래 소염기', fore: 'M-LOK 핸드가드', laser: '없음', grip: 'SIG 손잡이', stock: '접이식 개머리판', mag: '반투명 30발', ammo: 'M855 보통탄' },
  muzzle: [{ id: 'can', name: 'SIG SRD556 소음기', price: 260, fx: { quiet: 1, jam: 1.2 } }],
  fore: [{ ...MODS.rifle.fore[0], name: 'Magpul AFG M-LOK' }, MODS.rifle.fore[1]], // 핸드가드가 M-LOK이라 레일용 AFG2가 아니라 M-LOK용을 단다. 성능은 같다
  // .300 블랙아웃(7.62x35mm): 탄창과 노리쇠는 5.56mm와 같고 총열만 바꾼다. 가까이에서는 5.56mm보다 세지만 무거운 탄이라 멀수록 빨리 처진다(총구 에너지는 125그레인 약 1.1배, 아음속 220그레인 약 0.45배)
  ammo: [...MODS.rifle.ammo, { id: 'blk', name: '.300 블랙아웃', price: 280, fx: { dmg: 1.53, fall: 1.3, burst: .94 } }, { id: 'sub', name: '.300 블랙아웃 아음속탄', price: 340, fx: { dmg: 1.15, fall: 1.6, burst: .8, sub: 1, pen: [2, .6] } }],
  stock: [{ id: 'sl', name: 'SL 개머리판', price: 150, fx: { up: .86 } }, MODS.rifle.stock[1]]
};
MODS.m10 = { base: { sight: '경사 가늠쇠', muzzle: '기본 총구', fore: '없음', laser: '없음', grip: '호두나무 손잡이', stock: '없음', mag: '6발 실린더', ammo: '.38 보통탄' }, none: {} }; for (const s of MSLOT) { MODS.m10[s] = []; MODS.m10.none[s] = 'M10은 개조할 수 없다'; } // 사용자가 정했다. 조명도 탄종도 없다(GUNS의 fixed)
MODS.mp5 = { // 구경이 같아 탄종은 글록과 같은 것을 쓴다
  base: { sight: '원통 가늠자', muzzle: '3-러그 총구', fore: '삼면 레일 총열덮개', laser: '없음', grip: '기본 손잡이', stock: '신축식 개머리판', mag: '곡선 30발', ammo: '9mm 보통탄' },
  sight: [], muzzle: [{ id: 'can', name: '3-러그 소음기', price: 230, fx: { quiet: 1, jam: 1.2 } }],
  fore: [{ id: 'vert', name: '수직 손잡이', price: 150, fx: { up: .78 } }],
  laser: [{ id: 'light', name: '레일 조명', price: 80, fx: { lamp: 1, see: 80 } }, { id: 'beam', name: 'AN/PEQ-15 레이저', price: 190, fx: { beam: 1, active: .5 } }, { id: 'both', name: '레이저 + 조명', price: 250, fx: { beam: 1, lamp: 1, see: 80, active: .5 } }],
  grip: [{ id: 'ergo', name: '고무 그립 슬리브', price: 70, fx: { up: .88 } }],
  stock: [{ id: 'pad', name: '두꺼운 고무 어깨받침', price: 80, fx: { up: .86 } }, { id: 'fix', name: '고정식 개머리판', price: 190, fx: { up: .74, walk: .9 } }],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 110, fx: { jam: .42 } }, { id: 'ext', name: '50발 드럼 탄창', price: 230, fx: { cap: 50, maxMags: 3, jam: 2.3, seat: 1.25 } }], ammo: MODS.pistol.ammo
};
MODS.mp9 = { // 조준경과 조명은 fitGun이, 9mm 탄종은 글록의 것을 물려준다. 그림은 mp9.js
  base: { sight: '기본 가늠자', muzzle: '3-러그 총구', fore: '일체형 앞 손잡이', laser: '없음', grip: '일체형 손잡이', stock: '접이식 개머리판', mag: '반투명 30발', ammo: '9mm 보통탄' }, none: { fore: '앞 손잡이가 몸통과 한 몸이다', grip: '손잡이가 탄창 삽입구와 한 몸이다', stock: '접이식 개머리판은 바꾸지 않는다' },
  muzzle: [{ id: 'can', name: 'B&T 퀵 소음기', price: 240, fx: { quiet: 1, jam: 1.2 } }],
  mag: [{ id: 'short', name: '반투명 20발 탄창', price: 60, fx: { cap: 20, maxMags: 8, jam: .75, seat: .85 } }, { id: 'spring', name: '강화 스프링 탄창', price: 110, fx: { jam: .42 } }]
};
MODS.apc9 = { // 조준경, 전방 손잡이, 조명은 fitGun이, 9mm 탄종은 글록의 것을 물려준다. 그림은 apc9.js
  base: { sight: '접이식 가늠자', muzzle: '3-러그 총구', fore: '없음', laser: '없음', grip: '일체형 손잡이', stock: '접이식 개머리판', mag: '불투명 30발', ammo: '9mm 보통탄' }, none: { grip: '손잡이가 아랫총몸과 한 몸이다' },
  muzzle: [{ id: 'can', name: '3-러그 소음기', price: 230, fx: { quiet: 1, jam: 1.2 } }], stock: [{ id: 'skel', name: '뼈대 개머리판', price: 110, fx: { walk: 1.05, up: 1.05 } }],
  mag: [{ id: 'short', name: '불투명 20발 탄창', price: 60, fx: { cap: 20, maxMags: 8, jam: .75, seat: .85 } }, { id: 'spring', name: '강화 스프링 탄창', price: 110, fx: { jam: .42 } }]
};
MODS.ump = { // 조준경, 전방 손잡이, 조명은 fitGun이 넣는다. 탄종은 M45와 같은 .45. 그림은 ump.js
  base: { sight: '고정 가늠자', muzzle: '걸쇠 달린 총구', fore: '없음', laser: '없음', grip: '일체형 손잡이', stock: '접이식 개머리판', mag: '폴리머 25발', ammo: '.45 보통탄' }, none: { grip: '손잡이가 아랫총몸과 한 몸이다', stock: '접이식 개머리판은 바꾸지 않는다' },
  muzzle: [{ id: 'can', name: 'B&T UMP45 소음기', price: 250, fx: { quiet: 1, jam: 1.2 } }], mag: [{ id: 'short', name: '폴리머 10발 탄창', price: 50, fx: { cap: 10, maxMags: 9, jam: .7, seat: .8 } }, { id: 'spring', name: '강화 스프링 탄창', price: 110, fx: { jam: .42 } }]
};
MODS.k2 = { // 레일이 없는 총이라 조준경은 총몸 위에 얹는 레일에, 전방 손잡이와 조명은 K2C1의 핸드가드로 바꾸고 단다. AR 개머리판은 어댑터를 거쳐 단다(주인, k2.js). 손잡이는 전용 규격이라 ADVK만 맞는다
  base: { sight: '회전식 가늠자', guard: '폴리머 총열덮개', muzzle: 'K2 소염기', fore: '없음', laser: '없음', grip: 'K2 손잡이', stock: '접이식 개머리판', mag: 'STANAG 30발', ammo: 'K100 보통탄' }, none: {},
  guard: [{ id: 'c1', name: 'K2C1 레일 핸드가드', price: 140, rail: 'pic', fx: {} }, { id: 'grunt', name: 'MITS Grunt 레일', price: 290, rail: 'lok', top: true, fx: {} }], muzzle: [{ id: 'can', name: 'KAC NT4 소음기', price: 230, fx: { quiet: 1, jam: 1.2 } }], stock: [{ id: 'c1', name: 'K2C1 신축식 개머리판', price: 110, fx: { up: .92, walk: 1.03 } }], mag: MODS.rifle.mag
};
MODS.k1 = { base: { ...MODS.k2.base, muzzle: 'K1A 소염기', grip: 'K1A 손잡이', stock: '신축식 철사 개머리판' }, none: MODS.k2.none, guard: [{ id: 'ris', name: 'K1A 레일 총열덮개', price: 130, rail: 'pic', fx: {} }, { id: 'opc', name: 'MITS OPC 레일', price: 280, rail: 'lok', top: true, fx: {} }], muzzle: MODS.k2.muzzle, stock: [], mag: MODS.rifle.mag };
MODS.g3 = { // 레일이 없는 총이라 조준경은 집게 받침 위에, 전방 손잡이와 조명은 레일 핸드가드로 바꾸고 단다(g3.js)
  base: { sight: '원통 가늠자', muzzle: '새장형 소염기', guard: '폴리머 핸드가드', fore: '없음', laser: '없음', grip: '일체형 손잡이', stock: '고정식 개머리판', mag: '강철 20발', ammo: 'M80 보통탄' }, none: { grip: '손잡이가 방아쇠 뭉치와 한 몸이다' },
  guard: [{ id: 'ras', name: 'G3 레일 핸드가드', price: 130, rail: 'pic', fx: {} }], muzzle: [{ id: 'can', name: 'B&T 7.62mm 소음기', price: 290, fx: { quiet: 1, jam: 1.2 } }], stock: [{ id: 'a4', name: 'G3A4 신축식 개머리판', price: 130, fx: { walk: 1.05, up: 1.06 } }],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 140, fx: { jam: .42 } }, { id: 'ext', name: '50발 드럼 탄창', price: 280, fx: { cap: 50, maxMags: 3, jam: 2.4, seat: 1.3 } }]
};
MODS.mk17 = { // 윗레일이 총몸 끝까지 이어지고 손잡이는 AR 규격이다. 그림은 mk17.js
  base: { sight: '접이식 가늠자', muzzle: 'PWS 소염기', fore: '없음', laser: '없음', grip: 'FN 손잡이', stock: '접이식 신축 개머리판', mag: '강철 20발', ammo: 'M80 보통탄' },
  muzzle: [{ id: 'can', name: 'FN 7.62mm QD 소음기', price: 320, fx: { quiet: 1, jam: 1.2 } }], stock: [{ id: 'ssr', name: 'Mk.20 정밀 개머리판', price: 190, fx: { up: .78, walk: .92 } }],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 140, fx: { jam: .42 } }, { id: 'ext', name: '강철 25발 탄창', price: 200, fx: { cap: 25, maxMags: 5, jam: 1.3, seat: 1.08 } }]
};
MODS.mk14 = { // 조준경, 전방 손잡이, 조명, 손잡이, 개머리판은 fitGun이 넣는다. 7.62mm라 소음기, 탄창, 탄종은 따로다
  base: { sight: '구멍 가늠자', muzzle: '홈 소염기', fore: 'EBR 레일 섀시', laser: '없음', grip: '기본 손잡이', stock: 'EBR 신축식 개머리판', mag: '강철 20발', ammo: 'M80 보통탄' },
  muzzle: [{ id: 'can', name: '7.62mm 소음기', price: 300, fx: { quiet: 1, jam: 1.2 } }],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 140, fx: { jam: .42 } }, { id: 'ext', name: '50발 드럼 탄창', price: 280, fx: { cap: 50, maxMags: 3, jam: 2.4, seat: 1.3 } }],
  ammo: [{ id: 'ap', name: 'M993 AP탄 (검은 탄두)', price: 360, fx: { ap: 1, dmg: .9, pen: [8, .98], keep: .9 } }, { id: 'hp', name: '7.62mm HP탄 (할로 포인트)', price: 300, fx: { hp: 1, dmg: 1.4, pen: [1, 0] } }]
};
MODS.g28 = { // 접이식 가늠자가 기본이다. 실총의 망원조준경은 아직 없다(주인이 나중으로 미뤘다). 공통 부착물은 fitGun이 넣는다. 그림은 g28.js
  base: { sight: '접이식 가늠자', guard: 'G28 레일 핸드가드', muzzle: '갈퀴 소염기', fore: '없음', laser: '없음', grip: 'HK 손잡이', stock: '뺨받침 개머리판', mag: '반투명 20발', ammo: 'M80 보통탄' }, none: { grip: 'HK 전용 손잡이라 AR 손잡이가 맞지 않는다' },
  guard: [{ id: 'mlok', name: 'Geissele M110A1', price: 300, rail: 'lok', fx: {} }], // 미육군 M110A1의 M-LOK 핸드가드
  muzzle: [{ id: 'can', name: '7.62mm QD 소음기', price: 300, fx: { quiet: 1, jam: 1.2 } }], stock: [{ id: 'slim', name: 'E1 얇은 개머리판', price: 120, fx: { walk: 1.05, up: 1.06 } }],
  mag: [{ id: 'short', name: '반투명 10발 탄창', price: 60, fx: { cap: 10, maxMags: 8, jam: .75, seat: .85 } }, { id: 'spring', name: '강화 스프링 탄창', price: 140, fx: { jam: .42 } }], ammo: MODS.mk14.ammo
};
MODS.m7 = { // 윗레일이 길어 조준경은 저마다 얹는다. 접이식 경첩 뒤가 AR 스톡튜브이고 손잡이도 AR 규격이라 함께 맞는다. 핸드가드가 M-LOK이라 M-LOK용 손잡이를 단다. 그림은 m7.js
  base: { sight: '없음', muzzle: '3갈래 소염기', fore: '없음', laser: '없음', grip: 'SIG 손잡이', stock: '접이식 개머리판', mag: '강철 20발', ammo: '6.8mm 보통탄' },
  muzzle: [{ id: 'can', name: 'SIG SLX 소음기', price: 320, fx: { quiet: 1, jam: 1.2 } }], fore: [...MODS.mcx.fore],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 140, fx: { jam: .42 } }, { id: 'ext', name: '강철 25발 탄창', price: 200, fx: { cap: 25, maxMags: 5, jam: 1.3, seat: 1.08 } }],
  ammo: [{ id: 'ap', name: '6.8mm AP탄 (검은 탄두)', price: 400, fx: { ap: 1, dmg: .9, pen: [9, .985], keep: .92 } }, { id: 'hp', name: '6.8mm HP탄 (할로 포인트)', price: 320, fx: { hp: 1, dmg: 1.4, pen: [1, 0] } }]
};
MODS.m249 = { // 조준경은 급탄 덮개 위의 레일에 달려 덮개와 함께 들린다. 전방 손잡이와 조명은 총열덮개의 레일에 단다(m249.js)
  base: { sight: '고리형 가늠자', barrel: '긴 총열', muzzle: '새장형 소염기', guard: '폴리머 총열덮개', fore: '없음', laser: '없음', grip: '홈 난 폴리머 손잡이', stock: '고정식 폴리머 개머리판', mag: '200발 탄통', ammo: 'M855 보통탄' }, none: { grip: '손잡이가 방아쇠 뭉치와 한 몸이다' },
  barrel: [{ id: 'short', name: 'Para 짧은 총열', price: 180, fx: { spread: 1.14, hip: .85, walk: 1.18 } }], // 레일 총열덮개와 한 벌이다. 총열에 붙는 부착물의 자리가 함께 옮겨진다(m249.js의 SHORTAT)
  guard: [{ id: 'ras', name: 'M249 레일 총열덮개', price: 130, rail: 'pic', fx: {} }], // 긴 총열에만. Para의 짧은 총열은 레일 총열덮개와 한 벌이다
  stock: [{ id: 'para', name: 'Para 접이식 개머리판', price: 120, fx: { hip: .92, walk: 1.06 } }],
  mag: [{ id: 'soft', name: '100발 천 탄낭', price: 160, fx: { cap: 100, maxMags: 4, jam: .7 } }]
};
MODS.ak74 = { // 조준경, 전방 손잡이, 조명, 개머리판은 fitGun이 넣는다. 레일이 없는 총이라 조준경은 먼지 덮개 위의 레일에, 나머지는 레일 총열덮개를 끼우고 단다(art.js)
  base: { sight: '탄젠트 가늠자', muzzle: 'AK-74 제퇴기', fore: '폴리머 총열덮개', laser: '없음', grip: '폴리머 손잡이', stock: '접이식 폴리머 개머리판', mag: '폴리머 30발', ammo: '7N10 보통탄' },
  muzzle: [{ id: 'can', name: 'PBS-4 소음기', price: 260, fx: { quiet: 1, jam: 1.2 } }],
  grip: [{ id: 'ergo', name: 'Magpul K2 AK 그립', price: 80, fx: { up: .92 } }],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 130, fx: { jam: .42 } }, { id: 'ext', name: '6L31 60발 탄창', price: 270, fx: { cap: 60, maxMags: 3, jam: 2.2, seat: 1.25 } }],
  ammo: [{ id: 'ap', name: '7N24 AP탄 (검은 탄두)', price: 320, fx: { ap: 1, dmg: .9, pen: [7, .97], keep: .88 } }, { id: 'hp', name: '5.45mm HP탄 (할로 포인트)', price: 260, fx: { hp: 1, dmg: 1.4, pen: [1, 0] } }]
};
MODS.m17 = { // RMR, 조명, 레이저 조명은 fitGun이 글록의 것을 물려준다. 탄종도 글록과 같다. 그림은 m17.js
  base: { sight: '트리튬 가늠자', barrel: 'M17 슬라이드', muzzle: '기본 총구', fore: '장착 불가', laser: '없음', grip: 'M17 손잡이 틀', stock: '장착 불가', mag: '순정 17발', ammo: '9mm 보통탄' }, none: { fore: '권총 레일은 짧아 전방 손잡이를 달 수 없다', stock: '권총에는 개머리판을 달지 않는다' },
  barrel: [{ id: 'm18', name: 'M18 슬라이드', price: 110, fx: { spread: 1.14, hip: .86, walk: 1.08, up: 1.05 } }], // 20mm 짧고 가볍다. 빨리 겨누지만 조금 더 퍼진다
  muzzle: [{ id: 'can', name: 'SIG SRD9 소음기', price: 190, fx: { quiet: 1, jam: 1.2 } }], grip: [{ id: 'xs', name: 'X-시리즈 손잡이 틀', price: 90, fx: { up: .78 } }],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 70, fx: { jam: .45 } }, { id: 'ext', name: '21발 확장 탄창', price: 90, fx: { cap: 21, maxMags: 5, jam: 1.3, seat: 1.08 } }]
};
MODS.m45 = { // RMR, 조명, 레이저 조명은 fitGun이 글록의 것을 물려준다. 그림은 m45.js
  base: { sight: '야광 가늠쇠', muzzle: '기본 총구', fore: '장착 불가', laser: '없음', grip: 'G10 손잡이', stock: '장착 불가', mag: '순정 7발', ammo: '.45 보통탄' }, none: { fore: '권총 레일은 짧아 전방 손잡이를 달 수 없다', stock: '권총에는 개머리판을 달지 않는다' },
  muzzle: [{ id: 'can', name: '오스프리 45 소음기', price: 210, fx: { quiet: 1, jam: 1.2 } }], grip: [{ id: 'slim', name: '얇은 검은 G10 손잡이', price: 50, fx: { up: .85 } }, { id: 'wrap', name: '손가락 홈 고무 손잡이', price: 95, fx: { up: .74 } }],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 75, fx: { jam: .45 } }, { id: 'ext', name: '10발 확장 탄창', price: 130, fx: { cap: 10, maxMags: 5, jam: 1.25, seat: 1.1 } }],
  ammo: [{ id: 'ap', name: '.45 AP탄 (검은 탄두)', price: 220, fx: { ap: 1, dmg: .9, pen: [3, .85], keep: .85 } }, { id: 'hp', name: '.45 HP탄 (할로 포인트)', price: 170, fx: { hp: 1, dmg: 1.45, pen: [1, 0] } }]
};
MODS.ks12 = { // 조준경, 앵글 그립, 조명, 레이저, SOPMOD와 PRS 개머리판은 fitGun이 넣는다. 그림은 ks12.js
  base: { sight: '기둥 가늠쇠', muzzle: '홈 총구 마개', fore: '레일 총열덮개', laser: '없음', grip: 'IMI 손잡이', stock: 'SIG형 개머리판', mag: '폴리머 5발', ammo: '12게이지 벅샷' }, none: { ammo: '벅샷은 납 구슬 아홉 개라 AP, HP 탄두가 없다' },
  muzzle: [{ id: 'brake', name: 'KS-12T 제퇴기', price: 120, fx: { up: .84, burst: .8 } }, { id: 'can', name: '살보 12 소음기', price: 280, fx: { quiet: 1, jam: 1.2 } }],
  fore: [{ id: 'vert', name: 'IMI 수직 손잡이', price: 150, fx: { up: .78 } }],
  grip: [{ id: 'ergo', name: 'Magpul K2 AK 그립', price: 80, fx: { up: .92 } }],
  stock: [{ id: 'm4', name: 'M4 개머리판', price: 90, fx: { walk: 1.04 } }, { id: 'sl', name: 'SL 개머리판', price: 150, fx: { up: .86 } }],
  mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 120, fx: { jam: .5 } }, { id: 'ext', name: '폴리머 10발 탄창', price: 220, fx: { cap: 10, maxMags: 4, jam: 1.6, seat: 1.2 } }], ammo: []
};
const EXPS = { id: 'exps', name: 'EOTech EXPS3', price: 190, fx: { fall: .62 } }; // 모든 주무기에 맞는 홀로그램 조준경. 파일 끝의 addPart가 총마다 넣는다
const AR15 = ['rifle', 'mcx', 'm7', 'ks12']; // PRS GEN3를 달 수 있는 총: AR-15 계열과, AR의 스톡튜브를 쓰는 KS-12
const CLASH = { rifle: [[['barrel', 'b103'], ['guard', 'ris2']]] }; // 함께 달 수 없는 부착물의 짝. DD RIS II는 14.5인치용과 11.5인치용뿐이라 10.3인치 총열에는 맞지 않는다
const clashOf = (type, m, slot, id) => { for (const q of CLASH[type] || []) for (const [a, b] of [q, [q[1], q[0]]]) if (a[0] === slot && a[1] === id && m[b[0]] === b[1]) return b; return null; }; // 이 부착물과 부딪치는, 이미 단 부착물 [자리, 이름]
// 레일이나 M-LOK이 없는 핸드가드에는 전방 손잡이, 조명, 레이저를 달 수 없고 칸도 나오지 않는다(주인). RAILG: 처음 달린 핸드가드에 레일이 없는 총과, 바꾸면 되는 핸드가드의 첫 이름
const RAILG = { k1: 'ris', k2: 'c1', g3: 'ras', m249: 'ras', ak74: 'ras', ak103: 'ras' }, paraOn = (t, m) => t === 'm249' && !!m && m.barrel === 'short';
// 윗면에 레일이 없는 총: 마운트나 레일(mount)부터 달아야 광학 조준경을 달 수 있다(주인). 값은 예전 저장의 조준경에 함께 달아 주는 마운트의 이름
const TOPG = { ak74: 'b33', ak103: 'b33', ks12: 'dog', k1: 'kr', k2: 'kr', g3: 'bt', shotgun: 'pr' }, topGuard = (t, m) => !!m && !!m.guard && !!(modOf(t, 'guard', m.guard) || {}).top /* 윗레일까지 한 몸인 핸드가드(grunt.js) */, topped = (t, m) => !TOPG[t] || !!(m && m.mount) || topGuard(t, m), sightOk = (t, m, id) => topped(t, m) || !opticOn({ sight: id });
const railed = (t, m) => !RAILG[t] || !!(m && m.guard) || paraOn(t, m), slotOn = (t, m, s) => s === 'sight' ? topped(t, m) || MODS[t].sight.some(q => sightOk(t, m, q.id)) /* M870의 고스트 링은 총몸에 바로 박는다 */ : s === 'fore' || s === 'laser' ? railed(t, m) : s === 'mount' ? !topGuard(t, m) : s !== 'guard' || !paraOn(t, m); // slotOn: 지금 이 자리에 부착물을 달 수 있는가
function railFit(t, m) { if (paraOn(t, m)) delete m.guard; if (topGuard(t, m)) delete m.mount; if (!railed(t, m)) { delete m.fore; m.laser = ''; } if (!topped(t, m) && opticOn(m)) delete m.sight; return m; } // 레일이 사라지면 거기 단 것도 떼어 낸다
function railAdd(t, m) { if (!railed(t, m) && (m.fore || m.laser && m.laser !== 'light')) m.guard = RAILG[t]; if (!topped(t, m) && opticOn(m)) m.mount = TOPG[t]; return m; } // 핸드가드의 부착물이 있으면 레일 핸드가드를 함께 단다: 예전 저장과 무작위로 고른 동료의 총
const newPart = (type, m) => m && (!railed(type, m) && (m.fore || m.laser) || !topped(type, m) && opticOn(m) || m.mount && topGuard(type, m)) ? newPart(type, railFit(type, railAdd(type, { ...m }))) :  m && m.guard && clashOf(type, m, 'guard', m.guard) ? newPart(type, { ...m, guard: '' }) /* 함께 달아 둔 예전 저장은 기본 총열덮개로 돌린다 */ : m && (m.stock === 'prs' && !AR15.includes(type)) ? newPart(type, { ...m, stock: '' }) : type === 'mp5' && m && m.sight === 'dot' ? { ...m, sight: 'exps' } : m; // 없앤 MP5 홀로그램 조준경을 달고 있던 저장은 EXPS3로 바꿔 준다
const ironOff = (t, m) => !mitsOf(t, m) /* Grunt와 OPC의 레일은 가늠자 언덕의 바로 앞에서 끝나고 언덕은 총몸과 한 몸이라 사진처럼 남는다 */ && (opticOn(m) || (t === 'k1' || t === 'k2') && !!(m && m.mount)); // K1A와 K2의 레일은 가늠자 언덕의 자리에 얹는다
const modOf = (type, slot, id) => MODS[type][slot].find(q => q.id === id), modKey = m => MSLOT.map(s => m && m[s] || '').join() + (m && m.at ? '@' + ['sight', 'fore', 'laser', 'flip'].map(s => (s === 'flip' ? m.laser : m[s]) && m.at[s] || 0) + (m.at.stock ? '/' + m.at.stock : '') : ''); // at: 옮긴 자리(slide.js)
const MODFX = { fall: 1, up: 1, spread: 1, hip: 1, burst: 1, walk: 1, see: 0, beam: 0, lamp: 0, jam: 1, seat: 1, dmg: 1, ap: 0, hp: 0, quiet: 0, active: 1, long: 0, sub: 0 }; // sub: 아음속탄. 소음기와 함께 쓰면 같은 방에만 들린다
const RAIL = { on: (() => { try { return JSON.parse(localStorage.getItem('chamber.lamp')) ?? true; } catch { return true; } })(), mode: (() => { try { return JSON.parse(localStorage.getItem('chamber.lampmode')) || 'both'; } catch { return 'both'; } })() }; // 총에 단 조명과 레이저를 켰는지(L). 끄면 그 파츠의 효과가 없다. mode: 둘을 함께 단 총에서 켤 것 both, laser, lamp (L 길게)
const LAMPFX = { laser: ['lamp', 'see'], lamp: ['beam', 'active', 'spread', 'hip'] }, railCut = id => LZLAMP[id] && LZDEV[id] && LAMPFX[RAIL.mode] || []; // 켜지 않은 쪽의 효과
function modFit(type, mods, pow) { // pow: 배율을 바꾸는 조준경의 지금 배율. fxs에 그 배율이 있으면 fx 대신 쓴다
   // 파츠를 모두 반영한 총의 제원 d와 효과 fx
  const d = { ...GUNS[type] }, fx = { ...MODFX }; for (const s of MSLOT) { const q = mods[s] && (s !== 'laser' || RAIL.on) && modOf(type, s, mods[s]); const qx = q && (q.fxs && q.fxs[pow] || q.fx), no = s === 'laser' ? railCut(mods[s]) : []; if (q) for (const k in qx) if (no.includes(k)) continue; else if (k === 'cap' || k === 'maxMags' || k === 'pen' || k === 'keep') d[k] = qx[k]; else if (MODFX[k]) fx[k] *= qx[k]; else fx[k] = Math.max(fx[k], qx[k]); }
  d.kg = gunG(type, mods); fx.hip *= heftOf(type, d.kg); /* 무거울수록 늦게 겨눈다(weight.js). 조명을 꺼도 무게는 그대로다 */ d.dmg *= fx.dmg; d.feed *= fx.jam; d.dbl *= fx.jam; d.skip *= fx.jam; if (fx.quiet) d.stove *= 1.2; d.seat *= type === 'shotgun' ? 1 : fx.seat; return { d, fx };
}
function modSet(g, slot, id) { // 파츠를 달거나(id) 떼어 낸다(빈 값). 새 탄창에 들어가지 않는 탄은 다른 탄창으로 옮겨 담는다
  if (id) g.mods[slot] = id; else delete g.mods[slot]; railFit(g.type, g.mods); g.fit(); const v = g.inv; let over = 0; const cut = n => { const k = Math.min(n, g.d.cap); over += n - k; return k; };
  if (g.isTube) { g.tube = cut(g.tube); v.loose += over; } else { if (g.mag) g.mag.n = cut(g.mag.n); v.mags = v.mags.map(cut); while (v.mags.length > g.d.maxMags) over += v.mags.pop(); g.absorb(over); g.best(); }
}
function modText(q) { // 상점에 적는 효과
  const f = q.fx, o = q.top ? ['윗레일과 M-LOK 제공, 조준경을 바로 달 수 있음'] : q.rail ? [q.rail === 'lok' ? 'M-LOK 제공' : '피카티니 레일 제공'] : f.sub ? ['소음기와 쓰면 매우 조용함'] : f.quiet ? ['총소리가 좌우 방까지만 들림'] : q.id === 'acog' || q.id === 'elcan' ? ['겨누면 화면을 1.4배로 당김'] : [], pc = k => `${Math.round(Math.abs(1 - f[k]) * 100)}%`; if (f.fall) o.push(`거리 명중 감소 ${f.fall > 1 ? '+' : '-'}${pc('fall')}`); if (f.up) o.push(`스태미나 소모 -${pc('up')}`); if (f.burst) o.push(`연사 퍼짐 -${pc('burst')}`); if (f.spread) o.push(f.spread > 1 ? '명중률 하락' : '명중률 상승'); if (f.active) o.push(`${q.aim || '액티브 에이밍'} 명중률 상승`); if (f.lamp) o.push('시야, 조준 거리 증가'); if (f.long) o.push(`조준 거리 +${Math.round(f.long / 22)}m`);
  if (f.cap) o.push(`${f.cap}발`); if (f.jam) o.push(f.jam < 1 ? `기능고장 -${pc('jam')}` : `기능고장 ${f.jam}배`); if (f.hip > 1) o.push('조준이 조금 느림'); else if (f.hip && !f.beam) o.push('조준이 빠름'); if (f.walk) o.push(f.walk > 1 ? '조준 이동 빠름' : '조준 이동 느림'); if (f.dmg) o.push(`피해 ${f.dmg > 1 ? '+' : '-'}${pc('dmg')}`); if (f.ap) o.push(`최대 ${f.pen[0]}명 관통`); if (f.hp) o.push('관통 없음'); const s = POWERS[q.id]; return (s ? `${s[0]}배: ` : '') + o.join(', ') + (s ? ` / Alt+휠로 ${s.slice(1).join(', ')}배 전환` : '');
}

// ---------- 손에 든 크기의 파츠. 원점은 손잡이 ----------
const TAN = ['#d8c296', '#a78d5c', '#6e5a36'];
const can = (c, x, y, w, h) => { V(c, ['#6d727c', '#41454e', '#24262c', '#141519'], x, y, w, h); R(c, '#8f95a1', x + .5, y + .5, w - 1, .5); for (let i = 1; i < 4; i++) R(c, '#17181c', x + w * i / 4, y + .5, .5, h - 1); R(c, '#050506', x + w - .5, y + h / 2 - .5, .5, 1); }; // 소음기
const holo = (c, x, y) => { // EXPS3. x: 뒤 끝, y: 레일 윗면. 덮개, 옆면의 다이얼 둘, 앞의 건전지통
  R(c, '#0f1013', x + .5, y - .5, 4, .5); V(c, ['#4a4e58', '#2b2e35', '#17181c'], x, y - 2.5, 4, 2); V(c, ['#6a6f79', '#3a3e47'], x + .5, y - 4, 2.5, 1.5); R(c, '#9aa0ac', x + .5, y - 4.5, 2.5, .5); R(c, '#8fd0e6', x + 3, y - 4, .5, 1.5); V(c, ['#5b606b', '#1b1d21'], x + 4, y - 2.5, 1.5, 1.5); R(c, '#08090c', x + 1, y - 2, .5, .5); R(c, '#08090c', x + 2.5, y - 1.5, .5, .5);
};
const afgMlok = c => { P(c, ['#50545e', '#33363e', '#1f2126'], [[10.5, 0], [15.5, 0], [15.5, 1], [14.5, 1], [14.5, .5], [13.5, .5], [12, 1.5], [11.5, 2.5], [10.5, 2.5]]); R(c, '#17181c', 11, .5, 1, .5); } /* AFG M-LOK: 구멍이 없다 */;
const can2 = (c, x, y, w, h, back = .2, cols = ['#5d626c', '#3a3d46', '#24262c', '#141519'], hi = '#858b97') => { V(c, CANK, x, y + .2, w * back, h - .4); V(c, cols, x + w * back, y, w * (1 - back), h); R(c, hi, x + w * back + .5, y + .5, w * (1 - back) - 1, .5); R(c, '#0c0d10', x + w * back, y, .4, h); R(c, 'rgba(0,0,0,.45)', x + w * .94, y + .3, .4, h - .6); R(c, '#050506', x + w - .5, y + h / 2 - .5, .5, 1); }; // 결합부와 매끈한 통이 나뉜 새 소음기
const SMALLMOD = {
  rifle(c, m) {
    if (m.muzzle) can(c, 29 - m4Cut(m)[1], -3.8, 8.7, 3);
    if (!m.sight) { V(c, ['#6a6e76', '#26282d'], -3.5, -6, 4, 1.5); R(c, '#1b1c20', -2.5, -5.5, 1.5, .5); P(c, '#3a3c42', [[-3, -6], [-3, -8.5], [-2, -8.5], [-1.5, -6]]); R(c, '#aab0bc', -3, -8.5, .5, 1.5); }
    else if (m.sight === 'fold') R(c, '#33363d', -3.5, -5, 2, .5);
    if (m.sight === 'dot') { V(c, ['#6a6f79', '#1f2126'], -.5, -8.5, 6, 2.5); R(c, '#24262c', 1, -6, 3, 1.5); R(c, '#8fd0e6', 5, -8, .5, 1.5); R(c, '#ff4a3e', -.5, -7.5, .5, .5); R(c, '#8d939f', 2, -9, 1.5, .5); }
    if (m.sight === 'acog') { V(c, ['#7d838f', '#24262c'], -2, -7.5, 5, 2); V(c, ['#8d939f', '#2a2d35'], 2.5, -8.5, 5, 3.5); R(c, '#ff5a3e', 2.5, -9, 4, .5); R(c, '#24262c', 0, -5.5, 5, 1); R(c, '#ffc76a', 7.5, -8, .5, 2.5); }
    if (m.fore === 'vert') { V(c, ['#50545e', '#1f2126'], 11.5, -.5, 2, 4.5); for (let i = 0; i < 3; i++) R(c, '#757b87', 11.5, .5 + i * 1.2, 2, .5); }
    if (m.fore === 'ang' && m.guard === 'mk16') { c.save(); c.translate(0, -.5); afgMlok(c); c.restore(); } else if (m.fore === 'ang') { P(c, ['#50545e', '#33363e', '#1f2126'], [[8.5, -.5], [15, -.5], [15, 1], [14, 1], [14, .5], [13, .5], [12, 1.5], [10, 2.5], [10, 3], [9, 3], [8.5, 1]]); R(c, '#0b0c0f', 9.5, .5, 1.5, .5); R(c, '#0b0c0f', 9.5, 1, .5, .5); R(c, '#8d939f', 12, 0, .5, .5); } // 세모 창, 조임 나사, 앞쪽 턱
    if (m.laser === 'beam' || m.laser === 'both') { V(c, TAN, 11, -6.5, 4.5, 2); R(c, '#4a3c22', 12, -6, 1.5, .5); R(c, '#ff5a4d', 15.5, -6, .5, .5); }
    if (m.laser === 'light' || m.laser === 'both') { V(c, ['#6a6f79', '#1f2126'], 12.5, -3.5, 4.5, 1.5); V(c, ['#8d939f', '#24262c'], 16.5, -4, 2, 2.5); R(c, '#eefaff', 18.5, -3.5, .5, 1.5); }
  },
  ak74(c, m) { if (m.muzzle === 'can') can(c, 30.6, -3.6, 10.8, 2.8); if (m.sight) { V(c, ['#6a6f79', '#24262c'], -.6, -4.7, 11.2, .6); for (let i = 0; i < 11; i++) R(c, '#a5aab3', -.6 + i, -4.7, .5, .5); } },
  m17(c, m) { if (m.muzzle) { c.save(); c.translate(m.barrel === 'm18' ? -.9 : 0, 0); V(c, ['#6d727c', '#41454e', '#24262c', '#141519'], 8.3, -3.6, 12, 3.2); R(c, '#8f95a1', 8.8, -3.1, 11, .5); for (const q of [10, 18.5]) R(c, '#17181c', q, -3.6, .5, 3.2); c.restore(); } },
  m45(c, m, x) { // x: 슬라이드의 왼쪽 끝
    if (m.muzzle) { V(c, ['#8d939f', '#2d3037'], 8.6, -2.9, 1.2, 1.9); P(c, ['#6d727c', '#41454e', '#24262c', '#141519'], [[9.6, -3.9], [22.1, -3.9], [22.1, .8], [10.4, .8], [9.6, 0]]); R(c, '#8f95a1', 10.1, -3.4, 11.5, .5); for (const q of [11.6, 20.3]) R(c, '#17181c', q, -3.4, .5, 3.8); R(c, '#050506', 21.6, -2.4, .5, 1); }
    if (m.sight === 'rmr') { V(c, ['#6a6f79', '#1f2126'], x + 1.3, -5.9, 2.5, 2.4); R(c, '#8fd0e6', x + 3.3, -5.4, .5, 1.5); R(c, '#ff4a3e', x + 1.8, -4.9, .5, .5); }
  },
  g28(c, m) { if (m.muzzle) { V(c, ['#9298a3', '#26282d'], 26.5, -3.3, 2, 2); V(c, ['#c9c0b2', '#8d8578', '#4a443b'], 28, -3.9, 9, 3.1); R(c, '#e6dfd2', 28.5, -3.7, 8, .4); R(c, '#3b362f', 29.5, -3.9, .4, 3.1); R(c, '#3b362f', 35.5, -3.9, .4, 3.1); R(c, '#050506', 36.6, -2.8, .4, .8); } },
  k1(c, m) { if (m.muzzle) can2(c, 22.5, -4, 9.5, 3.1); },
  k2(c, m) { if (m.muzzle) can2(c, 30.1, -4, 8.6, 3.1); },
  g3(c, m) { if (m.muzzle) can2(c, 30.3, -3.8, 12, 2.7); },
  mk17(c, m) { if (m.muzzle) can2(c, 29.5, -4, 10.7, 3.1, .12, CANT, '#e6d3ab'); },
  ump(c, m) { if (m.muzzle) can2(c, 17.2, -4, 11, 3, .12); },
  apc9(c, m) { if (m.muzzle) { V(c, ['#9298a3', '#26282d'], 13.1, -4.1, 2.2, 2.5); R(c, '#0c0d10', 14.2, -4.1, .4, 2.5); can(c, 15.3, -4.4, 9.3, 3.1); } },
  mp9(c, m) { if (m.muzzle) { V(c, ['#9298a3', '#26282d'], 9.9, -3.9, 2.4, 2.6); R(c, '#0c0d10', 11, -3.9, .4, 2.6); can(c, 12.3, -4.2, 9.3, 3.2); } },
  ks12(c, m) { if (m.muzzle === 'can') can(c, 34.4, -3.8, 8.5, 3.2); if (m.sight) { V(c, ['#6a6f79', '#24262c'], -.6, -4.7, 10.6, .6); for (let i = 0; i < 11; i++) R(c, '#a5aab3', -.6 + i, -4.7, .5, .5); } if (m.fore === 'vert') { V(c, ['#50545e', '#33363e', '#1f2126'], 15, -.4, 3.4, 1.2); P(c, ['#50545e', '#1f2126'], [[15.5, .8], [17.9, .8], [17.5, 3.5], [17.8, 6], [15.5, 6], [15.3, 3.5]]); L(c, '#7a808c', 16.9, 1.6, 16.3, 4, .5); } },
  mk14(c, m) { // 가늠자를 떼고 조준경을 얹으면 총몸 위에 레일을 깐다
    if (m.muzzle) can(c, 26.2, -3.9, 11.5, 3.1);
    if (!m.sight) { P(c, ['#6a6e76', '#26282d'], [[-2.6, -3.6], [-2.4, -5], [-.2, -5], [.2, -3.6]]); R(c, '#17181b', -2, -6, 1.4, 1); R(c, '#aab0bc', -2, -6, 1.4, .5); } else if (m.sight !== '-') { R(c, '#4d5159', -2.5, -4.5, 10, .5); for (let i = 0; i < 10; i++) R(c, '#17181c', i - 2, -4.5, .5, .5); }
  },
  mp5(c, m) {
    if (m.muzzle) can(c, 17, -3.9, 8.8, 3);
    if (m.fore === 'vert') { P(c, ['#8d6c40', '#5d4527', '#3a2a16'], [[10, -.5], [12.5, -.5], [12.2, 3.5], [12.6, 4.5], [10, 4.5], [10.3, 3.5]]); for (let i = 0; i < 3; i++) R(c, '#2a1e10', 10.5, .5 + i, 1.5, .5); }
    if (m.laser === 'beam' || m.laser === 'both') { V(c, TAN, 9.5, -2.8, 4.5, 1.7); R(c, '#4a3c22', 10.5, -2.3, 1.5, .5); R(c, '#ff5a4d', 14, -2.3, .5, .5); }
    if (m.laser === 'light') { V(c, ['#6a6f79', '#1f2126'], 11, -2.8, 4, 1.5); V(c, ['#8d939f', '#24262c'], 14.5, -3.2, 2, 2.3); R(c, '#eefaff', 16.5, -2.8, .5, 1.5); } if (m.laser === 'both') { V(c, ['#6a6f79', '#1f2126'], 12.8, -1, 3, 1.5); R(c, '#eefaff', 15.8, -.7, .5, 1); }
  },
  mcx(c, m) { SMALLMOD.rifle(c, { ...m, muzzle: '', sight: m.sight || 'fold', fore: m.fore === 'ang' ? '' : m.fore }); if (m.fore === 'ang') afgMlok(c); if (m.muzzle) can(c, 22, -3.3, 8.7, 3); if (!m.sight) { V(c, ['#5b606b', '#17181c'], -3.5, -5.5, 2.5, 1); V(c, ['#5b606b', '#17181c'], 18.5, -5.5, 2, 1); } },
  pistol(c, m, x) { // x: 슬라이드가 물러난 위치
    if (m.muzzle) { V(c, ['#8d939f', '#2d3037'], 8, -3, 1, 2); can(c, 8.8, -3.7, 7.5, 3.3); }
    if (m.sight === 'night') { R(c, '#7cffa0', x + .5, -4, 1, .5); R(c, '#ffb03a', x + 9.5, -4, .5, .5); }
    if (m.sight === 'rmr') { V(c, ['#6a6f79', '#1f2126'], x + 1.5, -6, 2.5, 2.5); R(c, '#8fd0e6', x + 3.5, -5.5, .5, 1.5); R(c, '#ff4a3e', x + 2, -5, .5, .5); }
    if (m.laser) { V(c, ['#6a6f79', '#1f2126'], 5.5, 1, 3.5, 2); R(c, '#eefaff', 9, 1.5, .5, 1); if (m.laser === 'both') { R(c, '#24262c', 6, 3, 2.5, 1); R(c, '#ff5a4d', 8.5, 3, .5, .5); } }
    if (m.grip === 'sleeve') P(c, ['#3a3c43', '#17181c'], [[-1.8, 2.5], [2, 2.5], [1, 5.5], [-3, 5.5]]); if (m.grip === 'tail') P(c, ['#7a808c', '#33363d'], [[-4, -.5], [-1.5, -.5], [-1.5, 1.5], [-3.5, 6], [-4.8, 6], [-2.8, 2]]);
  },
  shotgun(c, m, x) { // x: 펌프의 위치
    if (m.muzzle) can(c, 23.2, -4.2, 9.6, 3.4);
    if (m.sight === 'ghost') { R(c, '#2b2e36', 0, -5, 1.5, 1.5); R(c, '#aab0bc', 0, -5, 1.5, .5); R(c, '#ffb03a', 23, -4.5, .5, 1); } 
    if (m.fore) { V(c, ['#5b606b', '#33363d', '#1c1e23'], x, -1.5, 9, 3.5); for (let i = 0; i < 7; i++) R(c, '#15161a', x + 1 + i, 0, .5, 1.5); if (m.fore === 'vert') P(c, ['#50545e', '#1f2126'], [[x + 3, 2], [x + 5.5, 2], [x + 5, 6], [x + 2.5, 6]]); }
    if (m.laser) { V(c, ['#6a6f79', '#1f2126'], 17.5, 1, 4.5, 2); R(c, '#eefaff', 22, 1.5, .5, 1); if (m.laser === 'both') { V(c, ['#6a6f79', '#1f2126'], 18, 3, 3, 1); R(c, '#ff5a4d', 21, 3, .5, .5); } }
    if (m.mag === 'ext') { V(c, ['#8d939f', '#2a2d35'], 22.5, -1, 4, 1.5); R(c, '#c5cad3', 26.5, -1, .5, 1.5); } if (m.mag === 'spring') R(c, '#e0483a', 22, -1, .5, 1.5);
  },
  m1014(c, m) { SMALLMOD.shotgun(c, { sight: m.sight, muzzle: m.muzzle, laser: m.laser, mag: m.mag }); if (m.fore === 'vert') P(c, ['#50545e', '#1f2126'], [[10.5, 1.5], [13, 1.5], [12.5, 5.5], [10, 5.5]]); }
};

// ---------- 총기 확대 그림의 파츠 ----------
const ribs = (c, x, y, w, n, st, col = '#1d1f24', hi = '#737985') => { for (let i = 0; i < n; i++) { R(c, col, x, y + i * st, w, .5); R(c, hi, x, y + i * st + .5, w, .5); } };
const lens = (c, x, y, h, cols = ['#ffffff', '#bfe6f5', '#6aa5bd']) => { V(c, cols, x, y, 1.5, h); R(c, '#ffffff', x + .5, y + 1, .5, h * .3); };
const bigCan = (c, x, y, w, h, name, rings = 5) => { // 소음기: 결합부, 통, 가로 홈, 앞마개
  V(c, PARK, x, y + h * .14, 8, h * .72); for (let i = 0; i < 4; i++) R(c, '#1d1f24', x + 1 + i * 1.8, y + h * .14, .5, h * .72); V(c, ['#80858f', '#585c66', '#3a3d45', '#2a2c32', '#1c1d21', '#121316'], x + 7, y, w - 7, h); R(c, '#a5aab3', x + 8, y + .5, w - 10, .5); R(c, 'rgba(255,255,255,.12)', x + 8, y + h * .22, w - 10, 1);
  for (let i = 0; i < rings; i++) { const X = x + w - 5 - i * 3.2; R(c, '#0c0d10', X, y + .5, 1, h - 1); R(c, '#70757f', X + 1, y + .5, .5, h * .5); } R(c, '#0c0d10', x + 12, y + .5, .5, h - 1); V(c, ['#6a6f79', '#1d1f24'], x + w - 1.5, y + 1, 2.5, h - 2); R(c, '#050506', x + w + .5, y + h / 2 - 1.5, .5, 3); micro(c, name, x + 15, y + h * .36, '#aab0bc');
};
const railJaw = (c, x, y, w, d = 3.5, nuts = [.5], cols = ['#565a63', '#3c3f47', '#292b30', '#1b1c20']) => { // 피카티니 레일을 옆에서 무는 집게. y: 레일 윗면, d: 톱니를 덮고 내려오는 깊이, nuts: 조임 나사의 자리(0~1). 레일에 다는 것은 모두 이만큼 내려와야 떠 보이지 않는다
  P(c, '#0b0c0e', [[x - .5, y - 1], [x + w + .5, y - 1], [x + w + .5, y + d - 1], [x + w - 1, y + d + .5], [x + 1, y + d + .5], [x - .5, y + d - 1]]); P(c, cols, [[x, y - 1], [x + w, y - 1], [x + w, y + d - 1], [x + w - 1, y + d], [x + 1, y + d], [x, y + d - 1]]); R(c, '#8d939f', x + .5, y - .5, w - 1, .5); R(c, '#111216', x + 1, y + d - 1, w - 2, .5);
  for (const n of nuts) { const a = hq(x + w * n), b = hq(y + d / 2 - .5); R(c, '#0b0c0e', a - 2, b - 1, 4, 2.5); R(c, '#0b0c0e', a - 1.5, b - 1.5, 3, 3.5); R(c, '#9aa0ab', a - 1.5, b - 1, 3, 2.5); R(c, '#5c616c', a - 1.5, b + .5, 3, 1); R(c, '#17181c', a - 1, b, 2, .5); }
};
let rasUp = false; // M4A1의 RAS를 쓰는 중. RAS의 윗레일은 총몸보다 2.5칸 높다
const peqSide = (c, txt = true) => { // AN/PEQ-15의 옆면. 실물 117 x 41mm(레일 윗면에서 35mm, 집게가 6mm 덮는다). 8.5가 레일의 윗면이다
  P(c, '#0b0c0e', [[145.5, 8], [173, 8], [173, 9.5], [171.5, 11], [147, 11], [145.5, 9.5]]); P(c, ['#8a7347', '#6e5a36', '#4a3c22'], [[146, 7.5], [172.5, 7.5], [172.5, 9.5], [171, 10.5], [147.5, 10.5], [146, 9.5]]); R(c, '#b89d68', 146.5, 9, 25.5, .5); { R(c, '#0b0c0e', 156.5, 7.5, 6.5, 3.5); V(c, ['#8d939f', '#33363d'], 157, 8, 5.5, 2.5); for (let i = 0; i < 3; i++) R(c, '#17181c', 158 + i * 1.5, 8, .5, 2.5); } // 몸통과 한 덩어리인 집게와 조임 손잡이
  P(c, TAN, [[143, 0], [146, -1.5], [172, -1.5], [175, .5], [175, 6], [173, 8], [145, 8], [143, 6.5]]); R(c, '#f0dfb8', 146, -1.5, 26, .5); R(c, '#5a4828', 143, 5, 32, .5); V(c, ['#6e5a36', '#33291a'], 148, 1, 5, 3); V(c, ['#8d939f', '#33363d'], 156, -2.5, 5, 1.5); R(c, '#17181c', 164, 0, 6, 3); R(c, '#e0483a', 165, 1, 1, 1); if (txt) micro(c, 'PEQ15', 156, 2.5, '#4a3a1e'); for (const y of [0, 4]) { V(c, ['#33363d', '#0d0e11'], 174.5, y, 2.5, 3); R(c, y ? '#8a4ac0' : '#ff5a4d', 176.5, y + 1, .5, 1); }
};
const peqTop = (c, x, y) => { // AN/PEQ-15의 윗면. 실물 117 x 71mm
  R(c, '#0b0c0e', x + 10.5, y - 3, 9, 4); V(c, ['#8d939f', '#33363d'], x + 11, y - 2.5, 8, 3); for (let i = 0; i < 5; i++) R(c, '#17181c', x + 12 + i * 1.5, y - 2.5, .5, 3); // 조임 손잡이
  P(c, TAN, [[x, y + 2], [x + 2.5, y], [x + 29.5, y], [x + 32, y + 2], [x + 32, y + 16], [x + 29.5, y + 18], [x + 2.5, y + 18], [x, y + 16]]); R(c, '#f0dfb8', x + 2.5, y, 27, .5); R(c, '#5a4828', x, y + 9.5, 32, .5); R(c, '#c9b07c', x, y + 10, 32, .5); R(c, '#5a4828', x + 27, y + .5, .5, 17);
  P(c, '#33291a', [[x + 4, y + 2.5], [x + 5, y + 1.5], [x + 9, y + 1.5], [x + 10, y + 2.5], [x + 10, y + 6.5], [x + 9, y + 7.5], [x + 5, y + 7.5], [x + 4, y + 6.5]]); R(c, '#8d7850', x + 5, y + 2.5, 4, 4); R(c, '#17181c', x + 6.5, y + 2.5, 1, 2.5); // 방식을 고르는 손잡이
  R(c, '#17181c', x + 14, y + 3, 9, 4); R(c, '#e0483a', x + 15, y + 4.5, 1, 1); micro(c, 'PEQ15', x + 4, y + 12.5, '#4a3a1e'); V(c, ['#6e5a36', '#33291a'], x + 20, y + 11.5, 5, 4); for (const [a, k] of [[1.5, '#ff5a4d'], [7, '#8a4ac0'], [12.5, '#8a4ac0']]) { V(c, ['#33363d', '#0d0e11'], x + 31.5, y + a, 3, 4); R(c, k, x + 34, y + a + 1.5, .5, 1); }
};
const lampAt = (c, M, x, y) => { scoutBig(c, M.mm, x, y); }; // 그 총의 비율에 맞춘 M600. (x, y)가 몸통의 가운데다
const tubeRing = c => { R(c, '#0b0c0e', 210.5, 20, 9, 11); V(c, PARK, 211, 20, 8, 11); R(c, '#8d939f', 211, 21, 8, .5); R(c, '#111216', 211, 25, 8, .5); }; // 산탄총의 탄창관을 감싸는 고리
const tlrClaw = (c, x, w) => { P(c, '#0b0c0e', [[x - .5, 21], [x + w + .5, 21], [x + w + .5, 25], [x - .5, 25]]); V(c, PARK, x, 21.5, w, 3.5); R(c, '#8d939f', x, 21.5, w, .5); pin(c, x + w / 2, 23.5, 1); }; // 권총 총몸의 레일을 양옆에서 무는 턱
const lowRail = (c, x, y, u = RAILU, n = 7) => { V(c, ['#50545e', '#1d1f24'], x, y, n * u, 1.5); for (let i = 0; i < n; i++) { const a = hq(x + i * u); V(c, ['#50545e', '#24262b'], a, y + 1.5, 2, 1.5); R(c, '#747a86', a, y + 2.5, 2, .5); } }; // M-LOK 핸드가드의 아랫면에 대는 짧은 피카티니 레일. y: 핸드가드의 아랫면
const holoBig = (c, X, Y, size = 1) => { // size: 총마다 그린 비율이 달라 곱하는 배율(MOUNT의 eo).  EOTech EXPS3 (검은색)의 오른쪽 면. 사용자가 준 사진의 점을 그대로 옮겼다. X: 뒤 끝, Y: 레일 윗면. 사진의 506이 레일 윗면이고, 그 밑의 받침과 분리 손잡이는 레일 옆을 물고 내려온다
  const K = 30 / 570 * size, q = pts => pts.map(([x, y]) => [X + (x - 72) * K, Y + (y - 506) * K]), el = (x, y, r, s = 1) => q(Array.from({ length: 18 }, (_, i) => [x + Math.cos(i * .349) * r * s, y + Math.sin(i * .349) * r])), l = (k, x0, y0, x1, y1, w = .5) => { const [a, b] = q([[x0, y0], [x1, y1]]); L(c, k, a[0], a[1], b[0], b[1], w); };
  P(c, ['#3d414a', '#24262c', '#121316'], q([[432, 318], [560, 320], [612, 344], [642, 390], [642, 440], [612, 484], [545, 492], [490, 470]])); l('#7c828e', 440, 322, 560, 324); P(c, '#0a0b0d', q([[478, 336], [502, 336], [502, 400], [484, 400]])); // 건전지통을 잡는 팔
  P(c, ['#2f323a', '#1a1b1f', '#0c0d10'], q([[95, 516], [234, 516], [234, 560], [95, 560]])); P(c, ['#3a3e47', '#1d1f24', '#0d0e11'], q([[230, 488], [506, 488], [506, 552], [494, 566], [240, 566], [230, 552]])); P(c, '#0a0b0d', q([[74, 495], [92, 495], [92, 540], [74, 540]])); // 레일을 무는 받침
  P(c, ['#5a5e69', '#40444d', '#30333a', '#26282e', '#1c1d22'], q([[152, 135], [396, 135], [402, 200], [420, 262], [440, 316], [472, 346], [500, 488], [278, 490], [256, 520], [94, 520], [81, 504], [81, 372], [88, 328], [112, 298], [140, 268], [156, 222], [160, 172]]));
  l('#b4bac5', 154, 137, 394, 137); l('#747a86', 160, 172, 154, 222); l('#747a86', 140, 268, 90, 326); l('#686d78', 82, 372, 82, 500); l('#0c0d10', 402, 200, 438, 314); l('#0c0d10', 276, 488, 498, 488); // 덮개의 모서리
  for (const [x, y, r] of [[225, 360, 60], [409, 408, 62]]) { P(c, '#6a6f7a', el(x, y, r + 7)); P(c, ['#0a0b0d', '#1a1b1f'], el(x, y, r)); P(c, ['#474b54', '#24262b'], el(x, y, r * .62)); l('#0a0b0d', x - 26, y, x + 26, y, .8); l('#8d939f', x - 26, y - 11, x + 26, y - 11); } // 영점 다이얼 둘
  P(c, ['#50545e', '#24262b'], el(564, 410, 66)); P(c, '#30333a', el(564, 410, 52)); l('#0a0b0d', 564, 350, 564, 470, .8); l('#7c828e', 520, 366, 540, 350); l('#0a0b0d', 582, 408, 612, 408); l('#0a0b0d', 597, 393, 597, 423); // 건전지 마개
  l('#0a0b0d', 413, 310, 450, 280); l('#0a0b0d', 450, 280, 500, 284); l('#0a0b0d', 500, 284, 534, 322); // 마개를 묶은 줄
  l('#70757f', 97, 518, 232, 518); l('#70757f', 234, 491, 504, 491); l('#4d515a', 242, 562, 492, 562); l('#4d515a', 97, 556, 232, 556); // 레일과 갈라 보이게 하는 받침의 모서리
  P(c, '#0e0f12', el(352, 527, 26, 3)); P(c, ['#d8d4cc', '#7b7770'], el(366, 527, 27)); P(c, '#15161a', el(366, 527, 11)); P(c, '#0a0b0d', el(118, 474, 20)); // 빠른 분리 손잡이와 나사
  { let [[x, y]] = q([[247, 196]]); if (size > 1.2) { x = hq(x); y = hq(y); R(c, '#e8ecf2', x, y, 4.5, 3.5); for (const [a, b, w, h] of [[.5, .5, 1, 2.5], [2, .5, 2, .5], [2, 1.5, 2, .5], [2, 2.5, 2, .5]]) R(c, '#30333a', x + a, y + b, w, h); R(c, '#aab0bc', x, y + 4, 4.5, .5); } else { R(c, '#e8ecf2', x, y, 3.5, 2.5); R(c, '#30333a', x + .5, y + .5, .5, 1.5); R(c, '#30333a', x + 1.5, y + .5, 1.5, .5); R(c, '#30333a', x + 1.5, y + 1.5, 1.5, .5); R(c, '#aab0bc', x, y + 3.2, 3.5, .5); } } // 흰 표지
};
function mcxAdapter(c) { // MCX 총몸 뒤의 레일에 끼우는 접이식 스톡튜브 어댑터. 사진의 점을 옮긴다: 1155가 총몸에 닿는 끝, 관의 높이가 9칸
  const X = x => hq(66.5 + (x - 1155) * .047), Y = y => hq(13 + (y - 448) * .047), PZ = (a, l) => P(c, a, l.map(([x, y]) => [X(x), Y(y)])), LZ = (a, x, y, u, v) => L(c, a, X(x), Y(y), X(u), Y(v), .5), OL = '#0a0b0d';
  PZ(OL, [[40, 440], [970, 440], [1000, 470], [1000, 640], [810, 645], [690, 690], [40, 690]]); PZ(['#6a6e77', '#4a4d55', '#3b3e45', '#33353b', '#26282d', '#1c1d21'], [[48, 452], [960, 452], [960, 636], [800, 638], [684, 676], [50, 676]]); LZ('#9298a3', 50, 456, 958, 456); LZ('#1b1c20', 50, 598, 958, 598); LZ('#5d616a', 50, 612, 958, 612); // 각진 스톡튜브
  for (const x of [855, 921]) { const a = X(x), b = Y(543); R(c, OL, a - 1, b - 1.5, 2, 3); R(c, OL, a - 1.5, b - 1, 3, 2); R(c, '#6d727b', a - 1, b - 1, 2, .5); R(c, '#a5aab3', a - .5, b - .5, 1, 1); } // 나사 둘
  PZ(['#565a62', '#2b2d32'], [[960, 448], [975, 448], [1002, 470], [1002, 632], [960, 638]]); PZ(OL, [[990, 462], [1060, 462], [1060, 625], [990, 625]]); PZ(['#83878f', '#5b5e66', '#43464d'], [[1002, 474], [1048, 474], [1048, 618], [1002, 618]]); // 관의 끝과 경첩의 뒤쪽 판
  PZ(OL, [[1045, 480], [1085, 440], [1160, 440], [1160, 660], [1118, 660], [1118, 620], [1045, 610]]); PZ(['#8b9099', '#666a72', '#4d5058', '#3a3c42'], [[1056, 490], [1092, 452], [1153, 452], [1153, 648], [1128, 648], [1122, 608], [1056, 600]]); LZ('#c5cad3', 1092, 454, 1150, 454); LZ(OL, 1060, 498, 1118, 498); // 총몸에 무는 앞쪽 판
  { const a = X(1083), b = Y(548); R(c, OL, a - 1, b - 1.5, 2.5, 3); R(c, OL, a - 1.5, b - 1, 3.5, 2); R(c, '#9298a3', a - .5, b - 1, 1.5, 2); R(c, '#26282d', a, b - .5, .5, 1); } // 경첩의 축
  PZ(OL, [[985, 612], [1120, 606], [1120, 660], [1096, 690], [1092, 762], [996, 762], [1000, 700], [980, 700]]); PZ(['#777b84', '#55585f', '#3b3d43', '#2a2c31'], [[1000, 622], [1110, 618], [1108, 655], [1086, 690], [1082, 750], [1006, 750], [1010, 690]]); PZ('#17181b', [[1018, 694], [1076, 694], [1072, 738], [1016, 738]]); LZ('#9298a3', 1018, 742, 1074, 742); LZ('#a5aab3', 1066, 620, 1066, 655); // 접을 때 누르는 걸쇠
}
function prsBig(c, F) { // Magpul PRS GEN3, 늘리지 않은 상태. 사진(옆모습)을 잰 비율 그대로: 아래 수는 확대한 사진의 점이고 Z가 그림의 자리로 옮긴다. F는 총몸의 끝판에 맞닿는 목의 앞 끝
  const k = .0706, X = x => F + (x - 1440) * k, Y = y => 13 + (y - 125) * k, /* 실물 길이 11.1인치(282mm), 높이 5.2인치(132mm) */ Z = l => l.map(([x, y]) => [X(x), Y(y)]), PZ = (col, l) => P(c, col, Z(l)), LZ = (col, x, y, u, v, w = .5) => L(c, col, X(x), Y(y), X(u), Y(v), w), RZ = (col, x, y, w, h) => R(c, col, X(x), Y(y), Math.max(.5, w * k), Math.max(.5, h * k)), E = 1440;
  PZ(POLY, [[245, 128], [E, 125], [E, 345], [1030, 345], [940, 480], [905, 640], [260, 702], [245, 690]]); // 총몸: 곧은 윗선, 비스듬한 손아귀, 뒤로 갈수록 깊어지는 아랫면
  PZ(['#3a3835', '#262523', '#171615'], [[135, 145], [165, 130], [255, 130], [262, 705], [175, 712], [145, 675], [130, 600], [130, 230]]); for (let y = 190; y < 660; y += 22) RZ('#575450', 128, y, 16, 11); LZ('#66625d', 235, 150, 245, 680); LZ('#0c0d10', 300, 135, 358, 697); // 어깨 받침과 잔골
  PZ(['#7b808a', '#565b65', '#42464f'], [[440, 108], [975, 108], [968, 140], [862, 410], [835, 438], [600, 440], [566, 415], [435, 190]]); LZ('#aab0bc', 445, 112, 970, 112); LZ('#17181b', 435, 190, 570, 420); LZ('#17181b', 570, 424, 835, 442); LZ('#17181b', 835, 442, 975, 120); // 뺨받이
  LZ('#8d939f', 250, 132, 435, 130); LZ('#8d939f', 978, 128, E, 128); LZ('#17181b', 1085, 130, 1085, 190); LZ('#17181b', 1085, 190, 1165, 335); LZ('#777c87', 1030, 340, E, 340); LZ('#777c87', 1028, 345, 940, 480); LZ('#1b1c20', 380, 610, 880, 585); // 앞쪽 목의 선
  PZ(['#868b95', '#6b707a'], [[1090, 130], [E, 130], [E, 178], [1090, 178]]); LZ('#9a9fa8', 1092, 182, E, 182); PZ(['#4a4e57', '#3e424a'], [[1092, 190], [E, 190], [E, 285], [1140, 285]]); PZ(['#565b65', '#4a4e57', '#33363d'], [[1140, 285], [E, 285], [E, 338], [1165, 338]]); LZ('#6b707a', 1000, 186, 1082, 186); LZ('#17181b', 1085, 130, 1085, 190); LZ('#17181b', 1085, 190, 1165, 338); // 목의 면: 둥근 윗면, 어두운 옆면, 빛을 되받는 아랫면
  P(c, '#0c0d10', [[F - .5, 13.5], [F - 1.5, 14.5], [F - 2, 16], [F - 2, 19.5], [F - 1.5, 21], [F - .5, 22]]); R(c, '#8d939f', F - 1.5, 15.5, 1, 4.5); R(c, '#dfe4ec', F - 1, 15.5, .5, 2); R(c, '#0c0d10', F - .5, 13, .5, 14.5); // 총몸과 맞닿는 끝. 오목하게 판 자리로 캐슬넛이 조금만 보인다
  PZ('#17181b', [[1195, 270], [1215, 258], [1255, 258], [1275, 270], [1275, 320], [1255, 335], [1215, 335], [1195, 320]]); PZ('#8d939f', [[1208, 275], [1225, 268], [1248, 268], [1262, 280], [1262, 312], [1245, 325], [1222, 325], [1208, 312]]); RZ('#0c0d10', 1220, 282, 30, 30); // 멜빵 고리 구멍
  RZ('#0c0d10', 430, 300, 72, 178); for (let y = 315; y < 465; y += 30) { RZ('#8d939f', 440, y, 52, 12); RZ('#3a3c42', 440, y + 12, 52, 12); } // 뺨받이 높이를 조절하는 톱니바퀴
  RZ('#0c0d10', 360, 360, 55, 205); V(c, ['#6a6f79', '#2a2c31'], X(368), Y(370), 38 * k, 180 * k); PZ('#0c0d10', [[345, 330], [362, 305], [402, 305], [420, 330], [420, 365], [402, 385], [362, 385], [345, 365]]); PZ('#aab0bc', [[355, 335], [368, 318], [396, 318], [408, 335], [408, 360], [396, 372], [368, 372], [355, 360]]); RZ('#0c0d10', 370, 335, 25, 25); RZ('#c5cad3', 375, 530, 22, 18); // 뒤쪽 멈치 손잡이
  LZ('#0c0d10', 420, 462, 660, 462); LZ('#777c87', 420, 525, 660, 525); PZ('#0c0d10', [[655, 465], [675, 452], [830, 452], [850, 465], [850, 515], [830, 525], [675, 525], [655, 515]]); for (let x = 672; x < 840; x += 24) { if (x > 705 && x < 790 || x < 690 || x > 800) { RZ('#aab0bc', x, 470, 12, 42); RZ('#3a3c42', x + 12, 470, 10, 42); } } // 길이를 조절하는 톱니바퀴
  micro(c, 'PRS', X(650), Y(560), '#b9c1ce');
}
const MODBIG = {
  rifle: {
    sight(c) { // 레일 뒤쪽에 세워 둔 접이식 뒤 가늠자. 왼쪽은 좌우를 맞추는 둥근 손잡이
      P(c, PARK, [[75.5, 8.5], [76.5, 6], [97, 6], [98.5, 8.5]]); R(c, '#c5cad3', 77, 6, 20, .5); for (const x of [79, 91]) { R(c, '#121317', x, 6.8, 4, 1.5); R(c, '#8f949d', x + .5, 7, 3, .5); }
      P(c, M4C, [[82, 6], [82, 1.5], [84, 0], [94.5, 0], [97, 2], [97, 6]]); R(c, '#b0b5be', 84, 0, 10.5, .5); L(c, '#17181b', 91.5, .5, 91.5, 6, .5); micro(c, '300', 85, 2, '#dfe4ec'); pin(c, 94.2, 3.4, 1.5);
      const ring = (r, x = 79.5, y = 2.8) => Array.from({ length: 16 }, (_, i) => [x + Math.cos(i * .3927) * r, y + Math.sin(i * .3927) * r]); P(c, '#0c0d10', ring(4)); P(c, ['#9298a2', '#50535b', '#25272c'], ring(3.5)); for (let i = 0; i < 10; i++) { const a = i * .628; R(c, '#17181c', 79.2 + Math.cos(a) * 3, 2.5 + Math.sin(a) * 3, .5, .5); } P(c, '#17181c', ring(1.8)); P(c, ['#c5cad3', '#5c616c'], ring(1.4)); R(c, '#17181c', 78.5, 2.5, 2, .5); // 톱니 난 손잡이
      P(c, '#0c0d10', [[85, 0], [85.7, -8], [85.2, -10.5], [86.5, -13], [90, -13], [91.3, -10.5], [90.8, -8], [91.5, 0]]); P(c, DARK, [[85.5, 0], [86.2, -8], [85.7, -10.5], [87, -12.5], [89.5, -12.5], [90.8, -10.5], [90.3, -8], [91, 0]]); hole(c, () => R(c, '#000', 87.5, -10.5, 1.5, 2)); L(c, '#c5cad3', 86, -.5, 86.5, -8, .5); R(c, '#dfe4ec', 87, -12.5, 2.5, .5); R(c, '#17181c', 88, -7, .5, 6); R(c, '#8f949d', 88.5, -7, .5, 6); for (let k = 0; k < 4; k++) R(c, '#c5cad3', 89.3, -6 + k * 1.5, .5, .5); // 세운 가늠자 잎, 보는 구멍과 거리 눈금
    },
    'sight.dot'(c) {
      if (!lent) MOUNT.rifle.under(c);
      P(c, PARK, [[98, 0], [121, 0], [122, 4], [125, 8], [95, 8], [97, 4]]); for (let i = 0; i < 6; i++) R(c, '#1d1f24', 101 + i * 3.4, 4.5, 1.5, 1.5); railJaw(c, 95, 8.5, 30, 3.5, [.2, .8]); P(c, SLIDE, [[93, -9], [96, -11], [122, -11], [124, -12], [129, -12], [129, 3], [124, 3], [122, 2], [96, 2], [93, 0]]); R(c, '#c5cad3', 97, -11, 25, .5); R(c, '#25272d', 98, -10, .5, 11.5); R(c, '#25272d', 120.5, -10.5, .5, 12); R(c, '#8f95a1', 121, -10.5, .5, 12); R(c, '#111216', 98.5, -11.5, 5, 15); V(c, PARK, 99, -11.5, 4, 15); R(c, '#111216', 99, -3, 4, .5); pin(c, 101, -1, 1); /* 통을 감아 받침에 잇는 고리 */ V(c, SLIDE, 104, -13, 9, 3); for (let i = 0; i < 4; i++) R(c, '#25272d', 105 + i * 2, -13, .5, 3);
      V(c, ['#8f95a1', '#33363d'], 105, -7, 8, 7); for (let i = 0; i < 5; i++) R(c, '#1d1f24', 106 + i * 1.5, -6.5, .5, 6); micro(c, 'M68', 114, -3.5, '#e8ecf2'); P(c, ['#d9f4ff', '#5fa3c4', '#1c3f58'], [[128, -10.5], [131, -9.5], [131, .5], [128, 1.5]]); R(c, '#ffffff', 129, -9, .5, 4); R(c, '#4d1b20', 92.5, -7, 1.5, 6); R(c, '#ff5a4d', 92.5, -5, 1, 1.5);
    },
    'sight.acog'(c) { // 앞이 굵은 배율 조준경. 위쪽 붉은 줄은 빛을 모으는 광섬유
      if (!lent) P(c, DARK, [[76, 8.5], [78, 5], [84, 5], [86, 8.5]]); P(c, PARK, [[94, -2], [122, -2], [122.5, 3], [124, 8], [92, 8], [93.5, 3]]); for (const x of [98, 112]) { V(c, ['#8d939f', '#2d3037'], x, 3, 6, 4); R(c, '#17181c', x + 2.5, 3, .5, 4); } railJaw(c, 92, 8.5, 32, 3.5, [.28, .72]);
      P(c, SLIDE, [[86, -8.5], [89, -10], [96, -10], [99, -8.5], [109, -8.5], [116, -13], [134, -14], [136, -13], [136, 1], [134, 2], [116, 1.5], [109, -1], [99, -.5], [96, 1], [89, 1], [86, -.5]]); L(c, '#c5cad3', 116, -12.5, 134, -13.5, .5); R(c, '#c5cad3', 89, -10, 7, .5); R(c, '#17181c', 96, -9.5, .5, 10); R(c, '#17181c', 116, -12.5, .5, 14); R(c, '#17181c', 132, -13.5, .5, 15);
      P(c, ['#ff9a6a', '#e23a22', '#8a1a10'], [[107, -9.5], [115, -14.5], [131, -15.5], [131, -13.5], [116, -12.5], [108, -8]]); L(c, '#ffd2a8', 109, -10, 115, -14, .5); V(c, SLIDE, 101, -11, 5, 3); V(c, ['#8f95a1', '#33363d'], 100, -7, 6, 5); for (let i = 0; i < 4; i++) R(c, '#1d1f24', 100.5 + i * 1.5, -6.5, .5, 4); micro(c, 'ACOG', 117.5, -8, '#dfe4ec'); micro(c, '4X32', 117.5, -4.5, '#aab0bc'); P(c, ['#ffe9b0', '#e0a040', '#6a3a14'], [[135.5, -12.5], [138, -11.5], [138, -.5], [135.5, .5]]); R(c, '#fff', 136.5, -11, .5, 4); P(c, ['#4b505a', '#1d1f24'], [[84, -8.5], [86.5, -9], [86.5, 0], [84, -.5]]);
    },
    'muzzle.can'(c) { bigCan(c, 253, 9.5, 53, 12.5, 'KAC 5.56'); },
    'fore.vert'(c) { railJaw(c, 153.5, 27, 17, 2.5, [.2]); V(c, PARK, 154, 29, 16, 1); P(c, POLY, [[156, 29], [168, 29], [169, 33], [167.5, 48], [169, 54], [168, 56], [156, 56], [155, 54], [156.5, 48], [155, 33]]); ribs(c, 156.5, 35, 11.5, 7, 2.2); L(c, '#8d939f', 156, 30, 157, 54, .5); R(c, '#17181c', 156, 54, 12, .5); },
    'fore.ang'(c) { // Magpul AFG2: 옆모습 사진에서 잰 점(길이 1500)을 50칸으로 줄여 그린다. 왼쪽이 탄창 쪽
      const X = x => hq(134 + (x - 25) / 30), Y = y => hq(26.5 + (y - 105) / 30), M = l => l.map(([x, y]) => [X(x), Y(y)]), S = (a, x, y, u, v) => L(c, a, X(x), Y(y), X(u), Y(v), .5);
      P(c, ['#5c616b', '#444851', '#363a42', '#2a2d34', '#23262c'], M([[25, 105], [1450, 105], [1475, 132], [1525, 135], [1505, 290], [1480, 345], [1450, 357], [1405, 345], [1378, 300], [1360, 215], [1050, 212], [960, 250], [880, 305], [852, 350], [850, 418], [820, 418], [780, 395], [700, 410], [340, 640], [335, 735], [285, 767], [245, 740], [200, 640], [70, 245], [25, 190]]));
      hole(c, () => P(c, '#000', M([[235, 215], [515, 215], [530, 240], [515, 265], [325, 400], [275, 400], [258, 375]])));
      R(c, '#1b1d22', 134, 27.5, 47.5, .5); R(c, '#7f8590', 134, 28, 49.5, .5); for (const x of [420, 1260]) R(c, '#14161a', X(x), 27, 3, 1); // 레일을 무는 턱과 홈
      S('#7f8590', 45, 210, 85, 330); S('#7f8590', 85, 330, 215, 690); S('#17191d', 225, 225, 265, 400); S('#17191d', 265, 400, 285, 530); // 뒤 기둥의 모서리
      S('#8d939f', 330, 415, 540, 265); S('#6b717c', 310, 545, 700, 320); S('#6b717c', 700, 320, 1000, 195); S('#1b1d22', 390, 455, 620, 325); // 비스듬한 팔의 모서리와 잔무늬
      for (let i = 0; i < 9; i++) { const x = X(400 + i * 36), y = Y(602 - i * 23); L(c, '#0f1013', x - .5, y - 2.5, x, y, .5); L(c, '#747a86', x, y - 2.5, x + .5, y - .5, .5); } // 손바닥이 닿는 홈
      for (let i = 0; i < 4; i++) { const x = X(890 + i * 36), y = Y(300 - i * 23); L(c, '#0f1013', x - .5, y - 1.5, x, y, .5); } for (let i = 0; i < 9; i++) { const x = X(1060) + i; R(c, i % 2 ? '#6b717c' : '#0f1013', x, 28.5, .5, 1.5); } // 손가락이 닿는 앞쪽 홈
      S('#7f8590', 790, 385, 835, 355); S('#7f8590', 1385, 230, 1400, 320); // 가운데 돌기와 앞쪽 턱
      for (const [x, y] of [[145, 250], [253, 613], [1455, 250]]) { const a = X(x), b = Y(y); R(c, '#111216', a - 1, b - 1.5, 2, 3); R(c, '#111216', a - 1.5, b - 1, 3, 2); R(c, '#7f8590', a - .5, b - 1, 1, 2); R(c, '#7f8590', a - 1, b - .5, 2, 1); R(c, '#1b1d22', a - .5, b - .5, 1, 1); } // 육각 나사 셋
      { const a = X(800), b = Y(195); P(c, '#111216', [[a - 1.5, b - 2.5], [a + 1.5, b - 2.5], [a + 2.5, b - 1.5], [a + 2.5, b + 1.5], [a + 1.5, b + 2.5], [a - 1.5, b + 2.5], [a - 2.5, b + 1.5], [a - 2.5, b - 1.5]]); P(c, ['#c3c8d1', '#8d939f', '#646973'], [[a - 1, b - 2], [a + 1, b - 2], [a + 2, b - 1], [a + 2, b + 1], [a + 1, b + 2], [a - 1, b + 2], [a - 2, b + 1], [a - 2, b - 1]]); L(c, '#17191d', a - 1.5, b + 1, a + 1.5, b - 1, .5); } // 일자 홈 조임 나사
    },

    'laser.light'(c) { V(c, PARK, 170, 14, 12, 8); V(c, SLIDE, 166, 13, 24, 7.5); for (let i = 0; i < 5; i++) R(c, '#1d1f24', 169 + i * 2, 13, .5, 7.5); V(c, SLIDE, 189, 11.5, 11, 10.5); for (let i = 0; i < 4; i++) R(c, '#17181c', 191 + i * 2, 12, .5, 9.5); V(c, ['#646973', '#2d3037'], 163, 14, 3, 5.5); R(c, '#c5cad3', 166, 13, 23, .5); lens(c, 200, 12.5, 8.5); micro(c, 'M600', 178, 15.5, '#cfd5de'); },
    'laser.beam'(c) { c.save(); if (rasUp && !lent) c.translate(0, -2.5); peqSide(c); c.restore(); },
    'laser.both'(c) { MODBIG.rifle['laser.light'](c); MODBIG.rifle['laser.beam'](c); },
    grip(c) { // A2 손잡이. 사진을 두 배로 키운 점을 적는다: 네모난 목, 뒤로 많이 누운 몸통, 손가락 턱, 밖으로 퍼진 바닥
      const X = x => hq(76.5 + (x - 565) * .045), Y = y => hq(30 + (y - 5) * .045), M = l => l.map(([x, y]) => [X(x), Y(y)]), S = (a, x, y, u, v) => L(c, a, X(x), Y(y), X(u), Y(v), .5);
      const out = [[565, 5], [562, 50], [550, 95], [525, 150], [205, 620], [180, 645], [175, 670], [190, 690], [340, 740], [520, 772], [560, 768], [588, 745], [590, 710], [575, 680], [585, 640], [690, 480], [705, 455], [740, 440], [785, 440], [787, 425], [765, 385], [765, 355], [785, 310], [820, 253], [857, 245], [857, 40], [840, 12], [810, 5]];
      P(c, '#0c0d10', M(out).map(([x, y]) => [x + (x < 75 ? -.25 : .25), y + .25])); P(c, ['#6d727c', '#555962', '#43464d', '#383b41', '#2b2d32'], M(out.map(([x, y]) => [x + (x < 400 ? 9 : -9), y < 400 ? y : y - 9])));
      P(c, ['#50545c', '#3a3d44', '#2d2f35'], M([[575, 100], [735, 60], [745, 235], [690, 330], [640, 420], [560, 200], [500, 210]])); P(c, ['#7d828c', '#666a74', '#4b4f58'], M([[815, 255], [780, 300], [752, 350], [752, 390], [715, 440], [680, 470], [572, 640], [545, 690], [520, 690], [630, 500], [720, 320], [755, 250]])); // 그늘진 목과 빛을 받는 앞면
      S('#9aa0ab', 800, 262, 760, 345); S('#9aa0ab', 690, 462, 580, 630); S('#8b9099', 848, 45, 848, 235); S('#17181c', 760, 250, 850, 250); S('#8b9099', 572, 20, 565, 70); // 모서리
      P(c, ['#6d727c', '#3b3e45'], M([[725, 385], [750, 375], [775, 430], [735, 430], [712, 445]])); S('#aab0ba', 750, 375, 776, 428); S('#17181c', 712, 452, 776, 440); // 손가락 턱
      for (const [i, a] of [[0, '#0d0e11'], [1, '#7d828c'], [2, '#0d0e11'], [3, '#6d727c'], [4, '#0d0e11']]) S(a, 524 + i * 11, 152 + i * 5, 210 + i * 11, 616 + i * 3); // 손등 쪽을 따라 내려가는 골
      const q = [[575, 195], [620, 205], [700, 255], [710, 290], [600, 500], [520, 660], [490, 685], [440, 680], [310, 640], [290, 610], [300, 580], [520, 230]], W = M(q), into = (x, y) => { let r = false; for (let i = 0, j = W.length - 1; i < W.length; j = i++) { const [a, b] = W[i], [d, e] = W[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) r = !r; } return r; };
      P(c, '#0f1013', W); for (let y = Y(195), r = 0; y < Y(690); y += .5, r++) for (let x = X(290); x < X(715); x += .5) { const u = Math.round((x - X(290)) * 2) + (r >> 1) * 2; if (into(x + .25, y + .25)) R(c, r % 2 ? (u % 4 === 1 ? '#3a3d44' : '#17181c') : u % 4 === 0 ? '#7d828c' : u % 4 === 1 ? '#4b4f58' : '#1e2024', x, y, .5, .5); } // 마름모로 깎은 옆면
      for (let i = 0; i < W.length; i++) { const [x, y] = W[i], [u, v] = W[(i + 1) % W.length]; L(c, i > 1 && i < 7 ? '#777b85' : '#121317', x, y, u, v, .5); }
      S('#7d828c', 200, 640, 300, 660); S('#7d828c', 300, 660, 440, 705); S('#7d828c', 440, 705, 560, 708); S('#0c0d10', 190, 685, 340, 735); S('#0c0d10', 340, 735, 520, 765); // 밖으로 퍼진 바닥
    },
    'grip.ergo'(c) { // Magpul MOE-K2: 총 뒤로 감아 올라간 비버테일, 앞뒤의 가로 골, 옆면의 오돌토돌한 무늬, 바닥의 검은 마개
      const D = '#6b5439', H = '#dcc5a0', back = y => 71.2 - (y - 39) * .245, front = y => 89.4 - (y - 44) * .31; P(c, ['#c4a880', '#a58963', '#7d6547'], [[74.5, 25], [72.5, 25.2], [70, 26.8], [69.2, 28.6], [71, 31], [72.8, 33.5], [73, 35.5], [71.8, 37.8], [71, 39.5], [66.2, 59], [65.7, 61.5], [74, 63.7], [81.5, 66.6], [84, 66.8], [85, 65.5], [83.8, 63], [83.8, 61.5], [89.2, 44.5], [90.2, 43], [92, 42.2], [91.8, 40.5], [87.5, 37.5], [88, 30], [78, 27]]);
      L(c, H, 70.5, 27, 73, 25.5, .5); L(c, H, 73.8, 33.5, 73.8, 36, .5); L(c, '#cfb48b', 75, 39.5, 70.3, 58.5, .5); // 빛을 받는 모서리
      for (let y = 39; y < 58.5; y += 1.5) { const x = back(y); R(c, D, x, y, 3, .5); R(c, '#d3b98f', x, y + .5, 3, .5); } for (let y = 46; y < 61.5; y += 1.5) { const x = front(y) - 3; R(c, '#54412b', x, y, 3, .5); R(c, '#a98e68', x, y + .5, 3, .5); } // 앞뒤의 골
      P(c, 'rgba(84,65,43,.5)', [[75.5, 38], [79, 40.2], [84, 41.2], [89.5, 42], [88.7, 44.5], [83, 42.8], [78, 41.6]]); L(c, '#cdb189', 76, 37.5, 80, 39.7, .5); L(c, '#cdb189', 80, 39.7, 87, 40.6, .5); // 방아쇠 뒤 두툼한 턱의 그늘
      for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) { const Y = 43.5 + y * 1.25, X = back(Y) + 4.4 + x * 1.35 + (y % 2) * .65; if (X > front(Y) - 4.3) break; R(c, D, X, Y, (x * 3 + y) % 4 ? .5 : 1, .5); R(c, '#c9ae86', X + .5, Y + .5, .5, .5); } // 오돌토돌한 무늬
      P(c, '#17181b', [[70, 61.4], [77.5, 63.6], [77.2, 65.6], [69.7, 63.4]]); L(c, '#4a4d54', 70, 61.6, 77.3, 63.8, .5); L(c, D, 78, 64.7, 83.8, 66.3, .5); L(c, H, 82.8, 63.4, 84.2, 65.2, .5); // 바닥 마개와 앞으로 내민 발끝
      for (const [x, m] of [[78, [5, 5, 6, 5, 5]], [80, [7, 1, 7, 4, 7]]]) m.forEach((b, i) => { for (let k = 0; k < 3; k++) if (b >> 2 - k & 1) R(c, D, x + k * .5, 34.7 + i * .5, .5, .5); }); R(c, D, 77, 33.9, 5.5, .5); R(c, D, 77, 37.8, 5.5, .5); R(c, D, 76.5, 34.4, .5, 3.4); R(c, D, 82.5, 34.4, .5, 3.4); // K2 각인
    },
    'grip.miad'(c) { P(c, TAN, [[70, 29], [76, 32], [90, 32], [92.5, 36], [90, 41], [83.5, 64], [65.5, 61], [72, 43], [71, 34]]); for (let y = 0; y < 12; y++) for (let x = 0; x < 8; x++) { const X = 74.5 + x * 1.7 - y * .5, Y = 39 + y * 1.6; if (X < 87.5 - y * .52) R(c, (x + y) % 2 ? '#e6d3a8' : '#6e5a36', X, Y, 1, .5); } P(c, ['#a78d5c', '#4f4026'], [[65, 60.5], [84, 63.5], [83.5, 65.5], [64.5, 62.5]]); L(c, '#f0dfb8', 72.5, 34, 67, 59, .5); },
    stock(c) { // 가로 구멍이 세 줄로 뚫린 M4 개머리판. 완충관(Art.rTube)이 앞쪽 통 속으로 들어간다
      P(c, ['#7e828a', '#585c64', '#43464d', '#34363c', '#26282d'], [[3, 11.5], [18, 11.5], [22, 12.2], [56, 12.2], [58, 13.5], [58, 25.5], [56, 27], [30, 28.5], [25, 32], [15, 49], [12, 52.5], [8.5, 50]]); hole(c, () => P(c, '#000', [[10.5, 27.5], [22, 27.5], [22.5, 28], [22, 29], [11, 29], [10.5, 28.5]])); L(c, '#c5cad3', 4, 11.5, 18, 11.5, .5); L(c, '#c5cad3', 18, 11.5, 22, 12.2, .5); R(c, '#c5cad3', 22, 12.2, 34, .5); R(c, '#17181b', 10.5, 27, 12, .5); R(c, '#9a9fa8', 11, 29, 11, .5);
      L(c, '#2a2c31', 8, 14.5, 45, 14.5, .5); L(c, '#777b84', 8, 15, 45, 15, .5); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const x = 9.5 + i * 6, y = 16 + j * 2.7; R(c, '#08090b', x, y + .5, 4.5, .5); R(c, '#08090b', x + .5, y, 3.5, 1.5); R(c, '#8f949d', x + .5, y + 1.5, 3.5, .5); } L(c, '#17181b', 7.5, 24.8, 46, 24.8, .5); L(c, '#777b84', 7.5, 25.3, 46, 25.3, .5); // 가로 구멍 세 줄
      P(c, ['#8b9099', '#5c6068', '#3f4249', '#2a2c31'], [[46.5, 13.5], [56, 13.5], [57.5, 14.5], [57.5, 25], [56, 26], [46.5, 26]]); R(c, '#17181b', 46, 13, .5, 13.5); R(c, '#b0b5be', 47, 13.5, 9, .5); R(c, '#17181b', 57.5, 14, .5, 11.5); R(c, '#777b84', 56.5, 14.5, .5, 10.5); // 완충관이 들어가는 앞쪽 통
      L(c, '#2a2c31', 23, 31.5, 12.5, 48.5, .5); L(c, '#777b84', 22.3, 31.3, 12, 48, .5); for (let i = 0; i < 5; i++) { const y = 32 + i * 3; L(c, '#1a1b1f', 10 + i * .5, y, 20.5 - i * 1.7, y - .5, .5); L(c, '#61656e', 10 + i * .5, y + .5, 20.5 - i * 1.7, y, .5); } // 아래 삼각형의 살
      P(c, '#0c0d10', [[49.5, 26], [49.5, 32.5], [48, 34], [39, 34], [37.5, 32.5], [31, 34], [25, 40], [23.5, 38], [27.5, 30], [30, 27]]); P(c, ['#7e828a', '#4d5058', '#2a2c31'], [[49, 26.5], [49, 32], [47.5, 33.5], [39, 33.5], [37.5, 32], [31, 33.5], [25, 39], [24, 37.5], [28, 30], [30, 27.5]]); L(c, '#b0b5be', 30, 28, 48.5, 26.8, .5); L(c, '#17181b', 31, 31.5, 38, 30.5, .5); pin(c, 45.5, 29.5, 1); V(c, ['#a5aab3', '#3a3c42'], 41, 33.5, 4, 3); R(c, '#0c0d10', 42.5, 33.5, .5, 3); // 길이 조절 손잡이
      P(c, '#0c0d10', [[12, 48], [16.5, 48], [19, 51.5], [18.5, 54.5], [14.5, 55.5], [11.5, 52.5]]); P(c, ['#7e828a', '#44474e'], [[12.5, 48.5], [16.2, 48.5], [18.4, 51.6], [18, 54], [14.7, 54.9], [12.2, 52.2]]); hole(c, () => P(c, '#000', [[14, 50.5], [16, 50.5], [17, 52], [16.5, 53], [15, 53.3]])); // 멜빵 고리
      P(c, '#0c0d10', [[1, 11], [6, 11], [13, 51.5], [9.5, 53.5]]); P(c, ['#4b4e56', '#33353b', '#1d1e22'], [[1.5, 11.5], [5.5, 11.5], [12.2, 51], [9.8, 52.8]]); for (let i = 0; i < 38; i++) { const x = 1.7 + i * .2; R(c, '#101115', x, 12.5 + i, 1.5, .5); R(c, '#6c7078', x + 2, 12.5 + i, 1.5, .5); } // 잔골이 난 어깨 받침
    },
    'stock.crane'(c) { // 배터리통이 달린 넓은 뺨받이
      P(c, ['#7b808a', '#565b65', '#3b3f47'], [[1, 12], [54, 11.5], [58, 14.5], [58, 25], [54, 28], [2, 28.5]]); L(c, '#aab0bc', 3, 12, 54, 12, .5); L(c, '#24262c', 3, 24, 57, 23.5, .5); L(c, '#777c87', 3, 24.5, 57, 24, .5); V(c, ['#646973', '#33363d'], 8, 15, 44, 6); R(c, '#17181c', 8, 21, 44, .5); R(c, '#8d939f', 8, 15, 44, .5); micro(c, 'SOPMOD', 22, 16.8, '#cfd5de');
      P(c, ['#4a4d55', '#30333a', '#222429'], [[2, 28], [53, 28], [47, 31], [38, 32.5], [27, 36], [10, 50.5], [2, 50.5]]); hole(c, () => { P(c, '#000', [[7, 32], [25, 32], [21, 36], [9, 45]]); }); L(c, '#777c87', 9, 45.5, 21, 36.5, .5); P(c, ['#666b76', '#33363d'], [[27, 29.5], [51, 28.5], [52, 31], [48, 33.5], [44, 32], [30, 34]]); R(c, '#15161a', 32, 30.5, 13, .5); pin(c, 13, 34, 2); V(c, ['#3a3835', '#1d1c1b'], -1, 11.5, 4, 39); for (let y = 13; y < 50; y += 1.5) R(c, '#575450', -.5, y, 3, .5);
    },
    'stock.prs'(c) { prsBig(c, 70.5); }
  },
  pistol: {
    'sight.night'(c) { P(c, DARK, [[5, 1], [5.5, -3.5], [7, -4.5], [12, -4.5], [13.5, 1]]); R(c, '#7cffa0', 6.5, -3, 1.5, 1.5); R(c, '#7cffa0', 10, -3, 1.5, 1.5); P(c, DARK, [[111, 1], [112.5, -4], [116, -4], [117, 1]]); R(c, '#ffb03a', 113, -3.5, 2.5, 2.5); R(c, '#eaffb0', 113.5, -3, 1.5, 1.5); },
    'sight.rmr'(c) { P(c, DARK, [[111, 1], [112.5, -5], [116, -5], [117, 1]]); R(c, '#ffb03a', 113.5, -4.5, 1.5, 1.5); sized(c, 18, 1.5, 1.26, () => { P(c, SLIDE, [[18, 1.5], [18, -3], [22, -5], [33, -6], [34, -13], [36, -14.5], [42, -14.5], [43, -13], [43, 1.5]]); P(c, ['#d9f4ff', '#5fa3c4', '#1c3f58'], [[40.5, -13], [42.5, -13], [42.5, -2], [40.5, -2]]); L(c, '#c5cad3', 22, -5, 33, -6, .5); V(c, ['#8f95a1', '#33363d'], 25, -4, 5, 4); R(c, '#17181c', 27, -3.5, .5, 3); R(c, '#ff5a4d', 35, -9, .5, 1); micro(c, 'RMR', 33.5, -3, '#e8ecf2'); }); },
    'muzzle.can'(c) { V(c, SLIDE, 121, 4.5, 6, 9.5); for (let i = 0; i < 4; i++) R(c, '#25272d', 122 + i * 1.3, 4.5, .5, 9.5); bigCan(c, 125, -3.5, 80, 24, 'OBSIDIAN 9', 9); },
    'laser.light'(c) { sized(c, 86, 24.5, 1.5, () => { V(c, SLIDE, 88, 24.5, 26, 12); R(c, '#c5cad3', 88, 24.5, 26, .5); for (let i = 0; i < 4; i++) R(c, '#1d1f24', 93 + i * 2, 25.5, .5, 11); V(c, SLIDE, 113, 24, 9, 16); R(c, '#17181c', 115, 24.5, .5, 15); R(c, '#17181c', 119, 24.5, .5, 15); P(c, ['#aab0bc', '#3f434c'], [[84, 27.5], [88, 26.5], [88, 35], [85, 34]]); lens(c, 122, 25.5, 13); micro(c, 'TLR-1', 101.5, 29.5, '#cfd5de'); tlrClaw(c, 92, 20); }); }, // 실물 86 x 46mm
    'laser.both'(c) { sized(c, 86, 24.5, 1.14, () => { V(c, SLIDE, 86, 24.5, 28, 11); R(c, '#c5cad3', 86, 24.5, 28, .5); V(c, SLIDE, 112, 24, 8, 13); R(c, '#17181c', 114, 24.5, .5, 12); lens(c, 120, 25, 11); micro(c, 'TLR-8', 95, 28, '#cfd5de'); V(c, SLIDE, 90, 35.5, 26, 8); R(c, '#25272d', 90, 35.5, 26, .5); pin(c, 97, 39, 1); V(c, ['#33363d', '#0d0e11'], 115, 36.5, 3, 6); R(c, '#ff5a4d', 117.5, 38.5, .5, 2); P(c, ['#aab0bc', '#3f434c'], [[82, 27], [86, 26], [86, 34], [83, 33]]); tlrClaw(c, 90, 20); }); },
    'grip.sleeve'(c) { P(c, ['#4a4c54', '#2f3138', '#1b1c20'], [[10.5, 44], [43, 43], [43.5, 50], [41, 53], [41, 57], [38, 60], [38, 64], [35, 67], [34.5, 74], [2, 73], [6, 57]]); for (let y = 0; y < 14; y++) for (let x = 0; x < 13; x++) { const Y = 46 + y * 2, X = 11 - y * .8 + x * 2.2; if (X < 39 - y * .6) R(c, (x + y) % 2 ? '#6d717c' : '#121316', X, Y, 1.5, 1); } },
    'grip.tail'(c) { P(c, ['#9aa0ac', '#666b76', '#3a3e47'], [[-7, 25], [2, 27.5], [9, 31], [13, 37], [12, 43], [6, 56], [0, 74], [-5, 74], [0, 55], [6, 41], [4, 35], [-3, 30]]); L(c, '#d3d8e0', -6, 25.5, 4, 29, .5); for (let i = 0; i < 9; i++) L(c, '#24262c', 7 - i * 1.1, 44 + i * 3, 10 - i * 1.1, 44.5 + i * 3, .5); }
  },
  shotgun: {
    'sight.ghost'(c) { P(c, PARK, [[82, 10], [84, 6], [98, 6], [100, 10]]); P(c, DARK, [[86, 6], [86, -1], [88, -3], [94, -3], [96, -1], [96, 6]]); hole(c, () => P(c, '#000', [[89, 3.5], [89, 0], [90, -1], [92, -1], [93, 0], [93, 3.5]])); R(c, '#aab0bc', 88, -3, 6, .5); pin(c, 98, 8, 1); P(c, DARK, [[227, 11.5], [230, 4], [234, 4], [236, 11.5]]); R(c, '#ffb03a', 231, 4.5, 2, 2.5); },
    'fore.syn'(c) { P(c, POLY, [[1, 1], [3, 0], [49, 0], [52, 1.5], [54, 5], [54, 13], [51, 16.5], [4, 17], [1, 14.5], [0, 8]]); for (let i = 0; i < 14; i++) { R(c, '#17181c', 6 + i * 3, 4, 1.5, 11); R(c, '#7c828e', 7.5 + i * 3, 4, .5, 11); } L(c, '#8d939f', 4, .5, 48, .5, .5); },
    'fore.vert'(c) { MODBIG.shotgun['fore.syn'](c); P(c, POLY, [[18, 16], [36, 16], [35, 22], [32, 44], [31, 46], [17, 46], [16, 44], [19, 26]]); ribs(c, 19, 24, 13, 8, 2.4); L(c, '#8d939f', 19.5, 18, 17, 44, .5); },
    'laser.light'(c) { tubeRing(c); V(c, PARK, 206, 28, 14, 4); pin(c, 213, 30, 1); lampAt(c, MOUNT.shotgun, 217, 36); },
    'laser.both'(c) { tubeRing(c); V(c, PARK, 200, 29.5, 24, 3); for (let i = 0; i < 8; i++) R(c, '#111216', 201.5 + i * 3, 31, 1.5, 1.5); c.save(); c.translate(61, 41); c.scale(1, -1); peqSide(c, false); c.restore(); lampAt(c, MOUNT.shotgun, 217, 24); }, // 고리의 옆에 조명, 아래 레일에 뒤집어 단 PEQ-15
    'muzzle.can'(c) { bigCan(c, 229, 6, 61, 17, 'SALVO 12', 6); },
    'mag.ext'(c) { V(c, SLIDE, 231, 20.5, 5, 8.5); V(c, BAR, 236, 21, 11, 7); V(c, SLIDE, 245, 20.5, 5, 8); for (let i = 0; i < 4; i++) R(c, '#25272d', 246 + i, 21, .5, 7); },
    'mag.spring'(c) { V(c, ['#ff8a7a', '#d0382c', '#7a1a14'], 231, 20.5, 5, 8); for (let i = 0; i < 4; i++) R(c, '#5a120e', 232 + i, 21, .5, 7); }
  },
  m1014: {
    fore(c) { // 위아래로 골이 파인 고정식 핸드가드
      P(c, POLY, [[127, 16], [130, 15], [176, 15.5], [181, 18], [184, 20], [184, 29], [180, 32], [174, 33.5], [130, 33.5], [127, 31]]); L(c, '#8d939f', 130, 15.5, 176, 16, .5); L(c, '#15161a', 128, 33, 175, 33, .5); P(c, ['#33363d', '#24262c'], [[136, 18.5], [173, 18.5], [175, 20.5], [173, 25], [136, 25]]);
      for (let i = 0; i < 16; i++) { R(c, '#101114', 137 + i * 2.3, 19, 1, 5.5); R(c, '#7c828e', 138 + i * 2.3, 19, .5, 5.5); R(c, '#15161a', 134 + i * 2.6, 30, 1, 3); R(c, '#6d727d', 135 + i * 2.6, 30, .5, 3); } R(c, '#17181c', 127, 17, .5, 14);
    },
    'fore.vert'(c) { MODBIG.m1014.fore(c); P(c, POLY, [[151, 33], [169, 33], [168, 39], [165, 60], [164, 62], [150, 62], [149, 60], [152, 43]]); ribs(c, 152, 41, 13, 8, 2.4); L(c, '#8d939f', 152.5, 35, 150, 60, .5); },
    grip(c) { // 손가락 받침이 굵은 피스톨 그립
      P(c, POLY, [[47, 31], [51, 28], [66, 27.5], [71, 30], [71, 34], [67, 38], [65, 46], [64, 56], [65, 62], [67, 64], [62, 67], [48, 65], [47, 63], [49, 58], [53, 47], [51, 40]]); L(c, '#8d939f', 50, 29, 66, 28, .5); L(c, '#8d939f', 52, 40, 54, 47, .5); L(c, '#8d939f', 53.5, 48, 49.5, 58, .5);
      for (let i = 0; i < 9; i++) { L(c, '#15161a', 54 - i * .5, 43 + i * 2, 64.5 - i * .1, 43.5 + i * 2, .5); L(c, '#747a86', 54 - i * .5, 43.5 + i * 2, 64.5 - i * .1, 44 + i * 2, .5); }
    },
    'grip.ergo'(c) { P(c, ['#4a4c54', '#2f3138', '#1b1c20'], [[47, 31], [51, 28], [66, 27.5], [71, 30], [71, 34], [68, 38], [66.5, 42], [67, 46], [65, 49], [65.5, 53], [64, 56], [65, 63], [62, 67], [48, 65], [47, 63], [49, 58], [53, 47], [51, 40]]); for (let y = 0; y < 11; y++) for (let x = 0; x < 6; x++) R(c, (x + y) % 2 ? '#6d717c' : '#121316', 54 - y * .4 + x * 1.8, 42 + y * 1.8, 1, 1); },
    stock(c) { // 빗장으로 길이를 맞추는 관과 뺨받이
      P(c, DARK, [[4, 43], [20, 38], [66, 20], [67, 27], [30, 42], [14, 47], [5, 57]]); L(c, '#8f95a1', 21, 38, 65, 21, .5); L(c, '#0d0e11', 30, 41.5, 66, 27, .5); L(c, '#17181c', 47, 28, 48.5, 34, .5);
      P(c, POLY, [[5, 29], [8, 25], [32, 22], [41, 19.5], [44, 21.5], [38, 28], [33, 31], [31, 35], [26, 36.5], [22, 40], [12, 41], [6, 39]]); L(c, '#9aa0ac', 9, 25, 32, 22.5, .5); L(c, '#9aa0ac', 32, 22.5, 41, 20, .5); L(c, '#17181c', 20, 37, 33, 32, .5); P(c, ['#33363d', '#17181c'], [[22, 31], [27, 30], [29, 33], [26, 36], [22, 35]]);
      P(c, POLY, [[-1, 28], [4, 28], [4, 60], [0, 64]]); hole(c, () => { R(c, '#000', 1, 31, 2, 9); R(c, '#000', 1, 43, 2, 4); }); pin(c, 3, 51, 1.5);
      P(c, ['#3f3c3b', '#1c1a19'], [[-8, 28], [0, 27], [1, 64], [-6, 66]]); for (let y = 30; y < 64; y += 1.5) R(c, '#56504d', -7 + (y - 28) * .05, y, 5, .5);
    },
    'stock.pad'(c) { MODBIG.m1014.stock(c); P(c, ['#8a4a40', '#5e2a24', '#33130f'], [[-10, 28], [0, 27], [1, 64], [-8, 66]]); for (let i = 0; i < 6; i++) P(c, '#1a0807', [[-7.5, 31 + i * 5.5], [-2, 30.5 + i * 5.5], [-2, 33 + i * 5.5], [-7.5, 33.5 + i * 5.5]]); },
    'stock.fix'(c) { P(c, POLY, [[-1, 24], [36, 17.5], [60, 16], [66, 18], [66, 28], [56, 30], [44, 32], [30, 41], [4, 62], [-1, 63]]); hole(c, () => P(c, '#000', [[8, 33], [30, 28], [34, 30], [28, 37], [10, 50]])); L(c, '#8d939f', 0, 24, 36, 18, .5); L(c, '#8d939f', 36, 18, 60, 16.5, .5); P(c, ['#3f3c3b', '#1c1a19'], [[-8, 24], [0, 23], [1, 63], [-6, 65]]); for (let y = 26; y < 62; y += 1.5) R(c, '#56504d', -7 + (y - 24) * .05, y, 5, .5); },
    'muzzle.can'(c) { bigCan(c, 233, 6, 61, 17, 'SALVO 12', 6); },
    'mag.ext'(c) { V(c, SLIDE, 239, 20, 5, 9.5); V(c, BAR, 244, 21, 8, 7.5); V(c, SLIDE, 249, 20.5, 5, 8.5); for (let i = 0; i < 4; i++) R(c, '#25272d', 250 + i, 21, .5, 7.5); },
    'mag.spring'(c) { V(c, ['#ff8a7a', '#d0382c', '#7a1a14'], 224, 20.5, 3, 8.5); }
  }
};
for (const k of ['laser.light', 'laser.both']) MODBIG.m1014[k] = MODBIG.shotgun[k]; // 두 산탄총에 함께 맞는 파츠
MODBIG.mcx = { ...MODBIG.rifle, fore: undefined,
  'stock.prs'(c) { mcxAdapter(c); prsBig(c, 57.5); }, // 어댑터의 관은 개머리판 속에 숨고 접는 경첩만 보인다
  'fore.vert'(c) { lowRail(c, 150.5, 29); c.save(); c.translate(0, 3); MODBIG.rifle['fore.vert'](c); c.restore(); },
  'muzzle.can'(c) { bigCan(c, 219, 12.5, 53, 13.5, 'SRD556', 4); },
  'fore.ang'(c) { // Magpul AFG M-LOK: 옆모습 사진에서 잰 점(길이 1560)을 39칸으로 줄여 그린다. AFG2와 달리 구멍이 없이 세모로 파였고, 레일을 무는 턱과 나사가 옆에서 보이지 않는다
    const X = x => hq(150 + (x - 60) / 40), Y = y => hq(29 + (y - 90) / 40), M = l => l.map(([x, y]) => [X(x), Y(y)]), S = (a, x, y, u, v) => L(c, a, X(x), Y(y), X(u), Y(v), .5);
    P(c, ['#555a64', '#41454e', '#33373f', '#272a31', '#212429'], M([[75, 90], [1615, 90], [1605, 200], [1580, 350], [1485, 350], [1450, 260], [1415, 210], [1180, 205], [1000, 230], [800, 290], [620, 370], [420, 470], [300, 520], [230, 575], [210, 640], [205, 745], [135, 770], [95, 735], [50, 510], [70, 350]]));
    R(c, '#121316', X(75), 29, 38.5, .5); S('#7f8590', 110, 115, 1590, 115); // 핸드가드와 맞닿은 그늘
    P(c, ['#1d2025', '#2b2e35', '#343840'], M([[215, 140], [680, 140], [700, 180], [660, 210], [220, 415], [185, 400]])); S('#101114', 215, 145, 680, 145); S('#101114', 205, 150, 185, 400); S('#8d939f', 215, 420, 690, 205); S('#5d626d', 235, 185, 225, 360); // 세모로 파인 옆면
    S('#7f8590', 75, 370, 60, 500); S('#7f8590', 60, 520, 105, 720); S('#6b717c', 175, 560, 170, 740); S('#6b717c', 1520, 190, 1500, 330); // 뒤 기둥과 앞쪽 턱의 모서리
    for (let i = 0; i < 28; i++) { const t = 300 + i * 40, e = [[300, 520], [420, 470], [620, 370], [800, 290], [1000, 230], [1180, 205], [1415, 210]], k = e.findIndex(q => q[0] > t), a = e[k - 1], b = e[k]; if (!b) break; const y = Y(a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0])); R(c, i % 2 ? '#6b717c' : '#0c0d10', X(t), y - 1.5, .5, 1.5); } // 손이 닿는 아랫면을 따라 촘촘한 홈
    for (const [x, y] of [[0, 0], [0, .5], [0, 1], [.5, .5], [1, 0], [1, .5], [1, 1]]) R(c, '#9aa0ab', X(1520) + x, Y(125) + y, .5, .5); // M-LOK 표식
  },
  sight(c) { // 앞뒤로 접어 눕힌 검은 가늠자
    P(c, PARK, [[73, 8.5], [74, 5.5], [88, 5.5], [89.5, 8.5]]); P(c, DARK, [[72.5, 5.5], [74, 2.5], [79, 1.5], [87, 2.5], [90, 4], [90, 6]]); L(c, '#9a9fa8', 74.5, 2.5, 79, 1.5, .5); L(c, '#9a9fa8', 79, 1.5, 87, 2.5, .5); V(c, ['#8b9099', '#25262a'], 75, 3, 4, 3.5); for (let i = 0; i < 3; i++) R(c, '#121316', 75.5 + i * 1.2, 3, .5, 3.5); pin(c, 84.5, 5, 1.5);
    P(c, PARK, [[199, 8.5], [200, 5.5], [213, 5.5], [214, 8.5]]); P(c, DARK, [[198.5, 6], [199, 4], [208, 2.5], [212, 2], [214, 4], [214, 6]]); L(c, '#9a9fa8', 199.5, 4, 208, 2.5, .5); pin(c, 211, 4.5, 1.5);
  },
  grip(c) { // 앞이 매끈하고 옆이 오톨도톨한 SIG 손잡이
    P(c, ['#5d616a', '#3c3f46', '#292b30', '#1c1d21'], [[70, 29], [74, 31.5], [90, 31.5], [92, 35], [89.5, 40], [88, 45], [83, 63], [81.5, 65], [65.5, 61], [65, 59], [71.5, 43], [72, 37]]); L(c, '#8d939f', 70.5, 30, 72.5, 37, .5); L(c, '#8d939f', 72, 43, 66, 59, .5); P(c, '#17181c', [[75, 38], [87.5, 38], [86.5, 45], [82, 60], [69, 57], [73.5, 45]]);
    for (let y = 0; y < 14; y++) for (let x = 0; x < 10; x++) { const X = 75.5 + x * 1.2 - y * .42, Y = 39 + y * 1.4; if (X < 86.5 - y * .36) R(c, (x + y) % 2 ? '#4d5058' : '#2a2c31', X, Y, .5, 1); } micro(c, 'SIG', 77, 33.8, '#8d939f'); L(c, '#0f1013', 66, 59.5, 82, 63.5, .5);
  },
  stock(c) { // 관을 따라 길이를 맞추는 뼈대형 개머리판. 발꿈치에 갈고리가 있다
    P(c, ['#5f636c', '#43464e', '#303238', '#232429', '#1a1b1f'], [[-4, 14], [-2, 13], [40, 13], [41.5, 14], [41.5, 22], [40, 23], [32, 23.3], [30, 27], [23.5, 31], [10, 43.8], [13, 47], [12.5, 49], [9.5, 51.5], [0, 51], [-1.5, 49], [-1, 31], [-4, 29]]); hole(c, () => P(c, '#000', [[18.5, 30], [22, 29.5], [8.5, 42], [6, 41]]));
    L(c, '#9a9fa8', -2, 13.5, 40, 13.5, .5); L(c, '#121316', 3, 23.5, 32, 23.5, .5); L(c, '#777c87', 3, 24, 31, 24, .5); L(c, '#777c87', 23, 31.5, 10, 43.5, .5); L(c, '#6d717a', 5, 28, 17, 28.5, .5); P(c, ['#33353b', '#1f2024'], [[7, 16], [33, 16], [30, 21], [9, 21]]); L(c, '#777c87', 7.5, 21, 30, 21, .5); P(c, '#121316', [[34, 15], [40, 15], [40, 16.5], [34, 16.5]]); L(c, '#777c87', 1, 34, 2.5, 48, .5);
    pin(c, 2.5, 24.5, 2.5); R(c, '#060709', 1.5, 23.5, 2, 2); P(c, ['#3d3b38', '#1d1c1b'], [[-5, 14.5], [-2.5, 14], [-2, 30], [0, 32], [0, 50], [-2, 50], [-3.5, 31]]); for (let y = 16; y < 49; y += 1.5) R(c, '#5b5854', y < 30 ? -4.5 : -2.5, y, 2, .5); // 홈 파인 어깨 받침
  },
  'stock.sl'(c) { mcxAdapter(c); c.save(); c.translate(-4, 0); slStock(c); c.restore(); }
};
function slStock(c) { // 안이 넓게 뚫린 SL 개머리판
    P(c, POLY, [[0, 12], [46, 12], [48, 14], [48, 22], [45, 24], [36, 25], [28, 29], [11, 48], [9, 51], [0, 51]]); hole(c, () => P(c, '#000', [[6, 29], [25, 27.5], [22, 31.5], [10, 44], [6, 44]])); L(c, '#9aa0ac', 1, 12.5, 46, 12.5, .5); L(c, '#17181c', 5, 24, 45, 23.5, .5); L(c, '#777c87', 5, 24.5, 44, 24, .5); L(c, '#777c87', 26, 30.5, 11, 47.5, .5); P(c, ['#33363d', '#24262c'], [[8, 15], [40, 15], [42, 17], [40, 21], [8, 21]]); L(c, '#777c87', 9, 21, 40, 21, .5);
    P(c, ['#6d727d', '#2d3037'], [[20, 25], [38, 24], [39, 26], [34, 28], [22, 29.5]]); for (let i = 0; i < 4; i++) R(c, '#17181c', 24 + i * 2.5, 25.5, .5, 3); R(c, '#060709', 2.5, 38, 1.5, 7); micro(c, 'SL', 12, 16.8, '#aab0bc'); V(c, ['#3a3835', '#1d1c1b'], -3, 11.5, 4, 40); for (let y = 13; y < 51; y += 1.5) R(c, '#575450', -2.5, y, 3, .5);
}
function shotStock(c, m) { // 산탄총의 뒤쪽: 손잡이와 개머리판의 조합
  const kick = m.stock === 'kick';
  if (m.grip === 'pg' || kick) {
    if (m.grip === 'pg') P(c, POLY, [[2, 25], [38, 18.5], [56, 16], [63, 12.5], [66, 16], [66, 31], [62, 33], [57, 37], [51, 57], [49, 60], [37, 57], [43, 41], [37, 36], [26, 41], [5, 58]]); else P(c, POLY, [[2, 26.5], [34, 19.5], [44, 20], [52, 18], [63, 13], [66, 16], [66, 30], [60, 32], [54, 37], [49, 47], [46, 48], [37, 42.5], [4, 60]]);
    L(c, '#8d939f', 4, 25.5, 38, 19, .5); if (m.grip === 'pg') { for (let i = 0; i < 9; i++) L(c, '#1d1f24', 45 - i * .6, 41 + i * 1.8, 53 - i * .5, 42.5 + i * 1.8, .5); hole(c, () => P(c, '#000', [[12, 32], [30, 28.5], [30, 33], [14, 44]])); }
  } else { P(c, WOOD, [[2, 27.5], [34, 19.5], [44, 20], [52, 18], [63, 13], [66, 16], [66, 30], [60, 32], [54, 37], [49, 47], [46, 48], [37, 42.5], [4, 61]]); grain(c, 0, 24, 76, 66, 34, .24); L(c, '#e8ae72', 4, 27.5, 34, 20, .5); for (let y = 0; y < 17; y++) for (let x = 0; x < 14; x++) { const X = 45 + x * .75 + y * .1, Y = 26 + y; if (X < 57 - Math.max(0, y - 8) * .7) R(c, (x + y) % 2 ? 'rgba(36,14,3,.7)' : 'rgba(232,170,110,.18)', X, Y, .5, .5); } }
  if (kick) { hole(c, () => R(c, '#000', 6, 20, 9, 45)); for (const y of [31, 47]) { V(c, CHROME, 4, y, 13, 4); for (let i = 0; i < 5; i++) R(c, '#33363d', 5 + i * 2.2, y, 1, 4); } } // 개머리판 안의 완충 용수철 두 개
  if (m.stock === 'pad') { P(c, ['#8a4a40', '#5e2a24', '#33130f'], [[-5, 26], [5, 25.5], [6.5, 61], [-3, 63]]); for (let i = 0; i < 6; i++) P(c, '#1a0807', [[-2.5, 30 + i * 5], [3, 29.5 + i * 5], [3, 32 + i * 5], [-2.5, 32.5 + i * 5]]); }
  else { P(c, ['#3a3634', '#1c1a19'], [[0, 27], [5, 26.5], [6.5, 60], [2, 62]]); R(c, '#e6e0d2', 5.5, 27, .5, 33); for (let y = 29; y < 60; y += 1.5) R(c, '#56504d', 1 + (y - 27) * .04, y, 3.5, .5); }
  R(c, '#17181c', 24, kick || m.grip ? 24 : 50, 2.5, 3); R(c, '#aab0bc', 24.5, kick || m.grip ? 26 : 52, 1.5, 1.5);
}
MODBIG.mp5 = {
  'muzzle.can'(c) { bigCan(c, 177.5, 10.5, 60, 11, '9MM 3-LUG', 6); },
  'fore.vert'(c) { sized(c, 151.5, 22.5, .9, () => { V(c, PARK, 145, 22.5, 13, 5.5); R(c, '#111216', 145, 25, 13, .5); pin(c, 151.5, 26.3, 1); P(c, ['#a37c48', '#7a5a31', '#553c1e', '#382711'], [[146, 28], [157, 28], [157.6, 31], [156.4, 40], [157, 47], [158, 51], [156.5, 53], [146.5, 53], [145, 51], [146, 47], [146.6, 40], [145.4, 31]]); ribs(c, 147, 33, 9, 7, 2.2, '#2a1c0c', '#b8915a'); L(c, '#c9a36a', 146.4, 29, 146.8, 50, .5); }); },
  'laser.light'(c) { lampAt(c, MOUNT.mp5, 167, 18); },
  'laser.beam'(c) { peqTop(c, 140, 6.5); }, // 총열덮개 옆 레일에 옆으로 단 PEQ-15. 이쪽에서는 넓은 윗면이 보인다
  'laser.both'(c) { V(c, PARK, 155, 23, 12, 5); R(c, '#8d939f', 155, 23, 12, .5); pin(c, 161, 25, 1); lampAt(c, MOUNT.mp5, 164, 32.5); MODBIG.mp5['laser.beam'](c); }, // 조명은 아래 레일로 내려간다
  grip(c) { // 총몸과 한 덩어리로 찍어 낸 매끈한 손잡이
    P(c, COY, [[78, 28], [95, 32], [95, 40], [92.5, 43.5], [89, 48], [86.8, 54], [85, 60.6], [82, 62], [70.6, 56.4], [69.8, 53.6], [79.6, 40], [81, 36.4]]); L(c, COYH, 80.4, 39.5, 70.6, 53.6, .5); L(c, COYL, 88.6, 48.5, 84.6, 60.4, .5); L(c, COYL, 71, 56, 82, 61.4, .5); P(c, [COY[1], COY[2], COY[3]], [[83, 42], [89, 43], [86, 49], [82.5, 58], [74.5, 54], [80, 46]]); for (let i = 0; i < 6; i++) L(c, 'rgba(70,48,14,.35)', 81.5 - i * 1.2, 44 + i * 2, 87.5 - i * 1, 46 + i * 2, .5);
  },
  'grip.ergo'(c) { MODBIG.mp5.grip(c); P(c, ['#4a4c54', '#2f3138', '#1b1c20'], [[81, 40], [92, 42], [89, 48], [87, 54], [85.6, 58.6], [72, 53], [79.6, 42.5]]); for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) R(c, (x + y) % 2 ? '#6d717c' : '#121316', 81.5 + x * 1.5 - y * 1.1, 42.5 + y * 1.6 + x * .3, 1, .8); L(c, '#8d939f', 81, 41, 73, 52.5, .5); },
  stock(c) { MODBIG.mp5.rails(c); MODBIG.mp5.butt(c); P(c, ['#45413d', '#2b2826', '#161413'], [[-2, 11.4], [-5.5, 11.6], [-7, 13], [-5.4, 40], [-3.4, 42.4], [-.4, 41.6]]); for (let i = 0; i < 18; i++) R(c, '#5b5854', -6 + i * .1, 13.5 + i * 1.5, 3, .5); },
  'stock.pad'(c) { MODBIG.mp5.rails(c); MODBIG.mp5.butt(c); P(c, ['#8a4a40', '#5e2a24', '#33130f'], [[-2, 10.6], [-7.5, 11], [-9.4, 13], [-7.6, 41], [-5, 43.6], [-.4, 42]]); for (let i = 0; i < 6; i++) P(c, '#1a0807', [[-7 + i * .3, 15 + i * 4.4], [-3 + i * .3, 14.6 + i * 4.4], [-3 + i * .3, 16.4 + i * 4.4], [-7 + i * .3, 16.8 + i * 4.4]]); },
  'stock.fix'(c) { P(c, COY, [[64, 8], [64, 24], [58, 27], [44, 28.4], [20, 40], [-2, 46], [-4, 14], [26, 10.4]]); L(c, COYH, -3, 14, 26, 10.8, .5); L(c, COYH, 26, 10.8, 63, 8.4, .5); L(c, COYL, 20, 39.6, 44, 28, .5); L(c, COYL, 44, 28, 58, 26.6, .5); P(c, [COY[1], COY[2], COY[3]], [[6, 19], [40, 15.4], [46, 18], [40, 23], [8, 34]]); V(c, ['#c5cad3', '#565b66'], 10, 35, 2, 6); P(c, ['#45413d', '#2b2826', '#161413'], [[-2, 13.4], [-7, 14], [-6, 45], [-1, 46.6]]); for (let i = 0; i < 19; i++) R(c, '#5b5854', -6, 16 + i * 1.5, 3.5, .5); },
  rails(c) { // 길게 뺀 검은 레일 두 줄
    V(c, ['#5b606b', '#33363d', '#1c1d21', '#101114'], 14, 13.4, 49, 6.8); R(c, '#8d939f', 14, 13.6, 48, .5); R(c, '#08090c', 16, 16, 46, 1.4); R(c, '#6a6f79', 16, 17.4, 46, .5); for (const x of [24, 40, 52]) R(c, '#050506', x, 14.6, 2, .8); // 걸쇠가 물리는 홈
  },
  butt(c) { // 아래로 휘어 내려온 어깨받침과 멜빵 고리
    P(c, COY, [[-3, 11.4], [16, 11.4], [18.4, 13], [18.4, 21.4], [15, 23], [10.6, 24.4], [7.4, 28], [5.6, 33], [6, 37.5], [5.2, 41.6], [2.8, 44], [0, 43.4], [-1.6, 40]]); hole(c, () => P(c, '#000', [[2, 39.4], [3.6, 39.2], [4, 40.8], [2.6, 41.8], [1.6, 40.8]])); L(c, COYH, -2, 11.8, 16, 11.8, .5); L(c, COYL, 17.8, 13.5, 17.8, 21, .5); L(c, COYL, 14.6, 22.6, 10.4, 24, .5); L(c, COYL, 7.6, 27.4, 5.6, 32.6, .5); L(c, COYH, 1.4, 14, 3, 36, .5); L(c, COYL, .9, 14, 2.5, 36, .5);
  }
};

// ---------- 총과 부착물 맞추기 ----------
// 사용자가 정했다: 새 총은 기존 부착물을 바로 쓰고, 새 부착물은 기존 총을 모두 고려한다.
MODBIG.mk14 = { sight(c) { ebrSight(c); }, grip(c) { ebrGrip(c); }, stock(c) { ebrStock(c); }, // ebr.js
  'muzzle.can'(c) { bigCan(c, 253, 9, 64, 15, '7.62', 5); }
};
for (const id of ['', 'b115', 'b103']) MODBIG.rifle['barrel' + (id && '.' + id)] = Object.assign((c, g) => m4Bare(c, id, g.mods.guard), { box: [108, -12, 278, 30] }); // box: 칸에 넣을 때의 넓이. 셋이 같아야 길이를 견줄 수 있다
MODBIG.rifle.guard = c => m4Ras(c); MODBIG.rifle['guard.mk16'] = (c, g) => mk16(c, g.mods.barrel); MODBIG.rifle['guard.ris2'] = (c, g) => ris2(c, g.mods.barrel); // 개조 화면의 칸에만 쓴다. 총에는 Art.rBodies가 함께 그려져 있다
MODBIG.m249 = { stock(c) { sawStock(c); }, 'stock.para'(c) { paraStock(c); }, barrel(c) { sawFront(c, sawBody); }, 'barrel.short'(c) { sawFront(c, paraBody); } }; // 그림은 m249.js
MODBIG.ak74 = { // 자리는 akX, akY(사진의 점)로 적는다
  stock(c) { // 옆으로 접는 통짜 폴리머 개머리판
    const Z = l => l.map(([x, y]) => [akX(x), akY(y)]), PZ = (a, l) => P(c, a, Z(l)), LZ = (a, x, y, u, v, w = .5) => L(c, a, akX(x), akY(y), akX(u), akY(v), w);
    PZ('#0c0d10', [[7, 56], [11, 53], [23, 53], [24, 55], [174, 54], [230, 57], [263, 54], [263, 99], [236, 102], [160, 120], [30, 159], [9, 156]]); PZ(['#6a6e78', '#50545d', '#3d4048', '#303238', '#25272c', '#1e2024'], [[20, 56], [174, 56], [230, 59], [262, 56], [262, 97], [235, 100], [160, 118], [30, 157], [20, 156]]); LZ('#a5aab3', 24, 57, 174, 57); LZ('#8f949d', 174, 57, 228, 60);
    PZ(['#454952', '#2b2d32', '#17181b'], [[9, 56], [12, 54], [20, 54], [20, 157], [11, 155]]); LZ('#0c0d10', 20, 55, 20, 156); for (let i = 0; i < 16; i++) LZ('#5d616b', 10, 60 + i * 6, 17, 60 + i * 6); LZ('#0c0d10', 9, 114, 14, 114, 1); // 어깨받침
    PZ('#101114', [[50, 100], [58, 95], [168, 79], [176, 83], [175, 91], [165, 95], [62, 112], [52, 109]]); PZ(['#1d1f23', '#33363c'], [[54, 101], [60, 97], [168, 82], [173, 84], [172, 90], [164, 93], [62, 109], [55, 107]]); LZ('#8f949d', 62, 112, 166, 95); // 옆면의 긴 홈
    for (let i = 0; i < 60; i++) { const x = 26 + hash(i) * 200, y = 62 + hash(i + 70) * (88 - x * .28); R(c, 'rgba(200,206,218,.16)', akX(x), akY(y), .5, .5); }
    PZ('#0c0d10', [[232, 58], [238, 56], [247, 60], [257, 72], [258, 92], [250, 97], [240, 94], [234, 84], [238, 78], [232, 72]]); PZ(['#6c7078', '#43464d'], [[235, 60], [239, 59], [246, 63], [254, 74], [255, 90], [249, 94], [242, 91], [238, 84], [242, 78], [235, 71]]); LZ('#a5aab3', 239, 60, 253, 74); // 접히는 경첩
  },
  grip(c) { // 옆면을 파낸 폴리머 손잡이
    const Z = l => l.map(([x, y]) => [akX(x), akY(y)]), PZ = (a, l) => P(c, a, Z(l)), LZ = (a, x, y, u, v) => L(c, a, akX(x), akY(y), akX(u), akY(v), .5);
    PZ('#0c0d10', [[277, 95], [340, 95], [341, 119], [327, 124], [318, 150], [308, 208], [292, 210], [262, 197], [283, 130], [277, 108]]); PZ(['#6a6e78', '#4d5059', '#3a3d44', '#2c2e34', '#222428'], [[279, 97], [338, 97], [338, 117], [325, 122], [316, 148], [306, 206], [292, 207], [265, 195], [286, 130], [280, 107]]); LZ('#a5aab3', 281, 106, 336, 104); LZ('#0c0d10', 281, 109, 336, 107); LZ('#9298a3', 287, 130, 267, 194); LZ('#121317', 324, 124, 306, 204);
    PZ('#08090b', [[292, 121], [315, 121], [299, 193], [277, 186]]); for (let i = 0; i < 9; i++) LZ('#2a2c31', 291 - i * 1.6, 126 + i * 7, 311 - i * 1.6, 127 + i * 7.2);
  },
  'grip.ergo'(c) { c.save(); c.translate(2.5, -2); MODBIG.rifle['grip.ergo'](c); c.restore(); }, // K2의 AK용. 모양은 같고 붙는 자리만 다르다
  'muzzle.can'(c) { bigCan(c, 268, 9, 70, 14, 'PBS-4', 5); }
};
const ksLend = (from, id, dx, dy) => c => { c.save(); c.translate(dx, dy); MODBIG[from][id](c); c.restore(); }; // 스톡튜브의 높이에 맞춰 AR의 개머리판을 옮겨 끼운다
MODBIG.m45 = { grip(c) { mfGrip(c, ''); }, 'grip.slim'(c) { mfGrip(c, 'slim'); }, 'grip.wrap'(c) { mfGrip(c, 'wrap'); }, 'sight.rmr'(c) { c.save(); c.translate(3, .5); MODBIG.pistol['sight.rmr'](c); c.restore(); },
  'muzzle.can'(c) { V(c, SLIDE, 127, 5.5, 7, 9.5); for (let i = 0; i < 4; i++) R(c, '#25272d', 128.5 + i * 1.3, 5.5, .5, 9.5); const O = [[133, 0], [136, -3], [266, -3], [268, -1], [268, 25.5], [266, 27.5], [143, 27.5], [133, 19.5]]; P(c, '#08090b', O.map(([x, y]) => [x + (x > 170 ? .5 : -.5), y + (y > 10 ? .5 : -.5)])); P(c, ['#7d828c', '#565a63', '#3f434b', '#33363d', '#2a2c32', '#1f2126'], O); // 오스프리: 총열 아래로 더 내려오는 네모난 소음기
    L(c, '#aab0bc', 136.5, -2.5, 265, -2.5, .5); L(c, '#60656f', 134, 3.5, 267, 3.5, .5); for (const x of [146, 257]) { R(c, '#0c0d10', x, -3, .5, 30.5); R(c, '#6d727c', x + .5, -3, .5, 30.5); } for (let i = 0; i < 18; i++) { R(c, '#16171b', 152 + i * 5.5, 20.5, 3.5, 4); R(c, '#60656f', 152 + i * 5.5, 24.5, 3.5, .5); } micro(c, 'OSPREY 45', 186, 9, '#cfd5de'); pin(c, 139, 13, 1.2); R(c, '#050506', 267.5, 7, 1, 7); } };
MODBIG.g28 = { stock: c => gqStock(c), 'stock.slim': c => gqSlim(c), guard: c => gqGuard(c), 'guard.mlok': c => gqMlok(c), muzzle: c => gqMuzzle(c), 'muzzle.can': c => gqCan(c) }; // 그림은 g28.js
MODBIG.m7 = { stock: c => m7Stock(c), grip: c => m7Grip(c), muzzle: c => m7Muzzle(c), 'muzzle.can': c => m7Can(c), 'stock.prs'(c) { c.save(); c.translate(0, 1); prsBig(c, 56); c.restore(); } }; // 그림은 m7.js
MODBIG.apc9 = { stock(c) { apStock(c); }, 'stock.skel'(c) { apSkel(c); }, 'muzzle.can'(c) { bigCan(c, 212, 14.5, 83, 14.5, 'B+T 9MM', 7); } }; // 그림은 apc9.js. 삼돌기 소음기는 총열을 32mm 덮고 끼운다
MODBIG.m17 = {}; MODBIG.k1 = {}; MODBIG.k2 = {}; MODBIG.g3 = {}; MODBIG.mk17 = {}; MODBIG.ump = { 'muzzle.can'(c) { realCan(c, 'bt45', 203, 8.5, 69, 15); } }; // 그림은 ump.js
MODBIG.mp9 = { stock(c) { mpStock(c); }, 'muzzle.can'(c) { mpCan(c); } }; // 그림은 mp9.js
MODBIG.ks12 = { stock(c) { ksStock(c); }, grip(c) { ksGrip(c); }, muzzle(c) { ksMuzzle(c); }, 'muzzle.brake'(c) { ksBrake(c); }, 'muzzle.can'(c) { bigCan(c, 290, 7, 49, 17, 'SALVO 12', 5); }, 'fore.vert'(c) { ksVert(c); }, 'grip.ergo': ksLend('rifle', 'grip.ergo', 1, -2), 'stock.m4': ksLend('rifle', 'stock', -8, 3.5), 'stock.crane': ksLend('rifle', 'stock.crane', -8, 3.5), 'stock.sl': (c => { c.save(); c.translate(-3, 3.5); slStock(c); c.restore(); }), 'stock.prs'(c) { c.save(); c.translate(-14, 3.5); prsBig(c, 68.5); c.restore(); } }; // 그림은 ks12.js
// 새 총: MOUNT에 자리를 적고 MODS에 base(기본 장착품의 이름)만 적으면, COMMON의 부착물이 목록과 그림까지 저절로 붙는다. 총마다 따로 그린 것이 있으면 그것이 먼저다. 달 수 없는 자리는 적지 않고 MODS의 none에 까닭을 적는다
// 새 부착물: 아래의 addPart를 한 번 부르면 그 자리가 있는 모든 총에 들어간다. 원점은 붙는 점(조준경은 뒤 끝과 레일 윗면)이다
// 확인: 검사 도구의 QA.mods()가 빠진 것을 찾고 모든 조합을 사진으로 찍는다
const MOUNT = { // [큰 그림의 x, y, 손에 든 그림의 x, y]. sight: 조준경의 뒤 끝과 레일 윗면, muzzle: 총구의 가운데, fore: 전방 손잡이가 붙는 아래 레일, side: 옆 레일의 조명, top: 위 레일의 레이저, grip, stock: 손잡이와 개머리판을 바꿔 끼우는 총만. kind: 권총 side, 장총 long / mm: 실물 1mm를 그린 칸 수(전체 길이와 총몸 길이에서 쟀다). 부착물을 실제 크기로 맞추는 기준 / ammo: 탄종을 빌리는 총 / under: 조준경 밑에 함께 그리는 것
  rifle: { kind: 'long', mm: .328, ammo: 'rifle', sight: [97, 8.5, 0, -4.5], muzzle: [253, 15.75, 29, -2.3], fore: [162, 26, 12.5, -.5], side: [183, 17, 12.5, -2.75], top: [159, 8.5, 11, -4.5], grip: [80, 31, 0, 0], stock: [57, 13, 0, 0], under() {} },
  mcx: { kind: 'long', mm: .328, ammo: 'rifle', sight: [97, 8.5, 0, -4.5], muzzle: [219, 19.5, 22, -1.8], fore: [162, 26, 12.5, -.5], side: [183, 17, 12.5, -2.75], top: [159, 8.5, 11, -4.5], grip: [80, 31, 0, 0], stock: [57, 13, 0, 0], under() {} },
  mp5: { kind: 'long', mm: .3, ammo: 'pistol', sight: [101, 2, 2, -4.5], muzzle: [185, 16, 17, -2.4], fore: [151.5, 23, 11.2, -.5], side: [167, 18, 11, -2], top: [142, 10.4, 9.5, -2.8],
    under(c) { V(c, ['#6a6158', '#443d36', '#2b2621', '#1c1916'], 77, 5.4, 14, 5.8); R(c, '#8a8074', 77, 5.4, 14, .5); for (let i = 0; i < 5; i++) { V(c, ['#7a7066', '#38322c'], 76 + i * 3, 2.2, 1.8, 3.4); R(c, '#a09486', 76 + i * 3, 2.2, 1.8, .5); } R(c, '#15120f', 77, 5.4, 14, .5); } }, // under: 원통 가늠자를 뗀 자리까지 잇는 레일
  shotgun: { kind: 'long', mm: .3, sight: [88, 7, 0, -4], muzzle: [229, 14.5, 23.2, -2.5], fore: [27, 16, 12, 2], side: [215, 34.5, 17.5, 2], under(c, small) { if (small) return R(c, '#24262c', -1, -4, 7, .5); V(c, PARK, 76, 7, 44, 3.5); for (let i = 0; i < 14; i++) R(c, '#1d1f24', 78 + i * 3, 7, 1.5, 1.5); } }, // 총몸 위에 까는 레일. 전방 손잡이의 자리는 움직이는 펌프의 왼쪽 위에서 잰다
  m1014: { kind: 'long', mm: .3, sight: [88, 7, 0, -4], muzzle: [233, 14.5, 23.2, -2.5], fore: [160, 33, 11.5, 1.5], side: [215, 34.5, 17.5, 2], under(c, small) { MOUNT.shotgun.under(c, small); } },
  mk14: { kind: 'long', mm: .335, sight: [97, 8.5, .5, -4.5], muzzle: [254, 17, 26.4, -2.4], fore: [196, 32.5, 12.5, 0], side: [208, 21, 15, -2.2], top: [168, 8.5, 12, -4.8], grip: [60, 36, 0, 0], stock: [43, 21, 0, .6], under(c) { P(c, M4C, [[79, 8.5], [139, 8.5], [139, 13.5], [130, 13.5], [127, 11.5], [106, 11.5], [103, 13.5], [90, 13.5], [79, 11]]); for (let i = 0; i < 17; i++) { R(c, '#17181c', 81 + i * 3.35, 8.5, 1.5, 2); R(c, '#9a9fa8', 82.5 + i * 3.35, 8.5, 1.9, .5); } pin(c, 98, 12, 1); pin(c, 134, 12, 1); } }, // 조준경을 달면 가늠자 앞에 레일을 얹는다
  ak74: { kind: 'long', mm: .3155, sight: [101, 3, 3, -4.7], muzzle: [268, 16, 30.6, -2.2], fore: [174, 23.5, 13.5, -.6], side: [196, 16.5, 15.6, -2.6], top: [170, 3, 13, -4.1], stock: [59, 14, 0, -.2],
    under(c) { P(c, M4C, [[78, 3], [146, 3], [146, 5.5], [143, 7], [82, 7], [78, 5.5]]); for (let i = 0; i < 21; i++) { R(c, '#17181c', 80 + i * 3.16, 3, 1.5, 1.5); R(c, '#9a9fa8', 81.5 + i * 3.16, 3, 1.7, .5); } P(c, PARK, [[138, 6.5], [146, 6.5], [146, 12], [142, 12]]); pin(c, 144, 9.5, 1); P(c, PARK, [[78, 6.5], [84, 6.5], [80, 12], [76, 12]]); } }, // 먼지 덮개 위에 얹는 레일. 앞은 가늠자 뭉치가, 뒤는 총몸이 받친다
  ks12: { kind: 'long', mm: .32, sight: [101, 3, 3, -4.7], muzzle: [290, 15.5, 34.4, -2.2], fore: [180, 25, 15.5, -.5], side: [206, 11, 17.5, -2.9], top: [200, 5, 17, -3.4], stock: [49, 16.5, -1, .6],
    rest(c, big) { if (!big) return R(c, '#33363d', 17, -3.5, 2.5, 1.5); P(c, '#0b0c0e', [[190.5, 4], [209.5, 4], [209.5, 15], [207.5, 17], [192.5, 17], [190.5, 15]]); P(c, M4C, [[191, 4], [209, 4], [209, 14.5], [207, 16.5], [193, 16.5], [191, 14.5]]); R(c, '#8d939f', 191.5, 9, 17, .5); pin(c, 195, 13, 1.5); pin(c, 205, 13, 1.5); }, // 위에는 레일이 없어 옆 레일에서 받침을 올린다
    under(c) { P(c, M4C, [[78, 3], [140, 3], [140, 5], [137, 6.5], [82, 6.5], [78, 5]]); for (let i = 0; i < 19; i++) { R(c, '#17181c', 80 + i * 3.2, 3, 1.5, 1.5); R(c, '#9a9fa8', 81.5 + i * 3.2, 3, 1.7, .5); } P(c, PARK, [[92, 6], [104, 6], [104, 13], [101, 15], [95, 15], [92, 13]]); pin(c, 98, 11, 1.3); } }, // 먼지 덮개 위에 얹고 총몸 옆에 나사로 무는 레일
  g28: { kind: 'long', mm: .29, sight: [98, 8.5, .6, -4.5], muzzle: [250, 20.7, 28.5, -2.4], fore: [172, 28.5, 13.6, -.7], side: [186, 20, 14.5, -2.6], top: [165, 8.5, 12, -4.6], stock: [53.5, 13, 0, 0] },
  m7: { kind: 'long', mm: .328, sight: [98, 8.5, -.6, -4.5], muzzle: [262.5, 24, 29.1, -1.8], fore: [180, 31.3, 14, -.5], side: [196, 21, 17, -2.3], top: [176, 8.5, 13.5, -4.5], grip: [84, 36, 0, 0], stock: [54.5, 12.5, 0, 0] },
  k2: { kind: 'long', ammo: 'rifle', mm: .3, sight: [103, 3.5, .6, -4.8], muzzle: [291, 16, 33.5, -2.4], fore: [180, 25, 14.1, -.7], side: [184, 13, 14.8, -2.9], top: [172, 3.5, 12.7, -4.8], stock: [56, 9.5, -7.6, -1.3] },
  k1: { kind: 'long', ammo: 'rifle', mm: .328, sight: [103, 2.3, .6, -5], muzzle: [261.5, 16, 28.5, -2.4], fore: [174, 26, 13.1, -.6], side: [180, 12.7, 14.5, -3], top: [168, 2.3, 12.3, -5], stock: [54, 11, -8.2, -1.1] },
  g3: { kind: 'long', ammo: 'mk14', mm: .28, sight: [104, 1, .6, -5], muzzle: [277, 16, 33.1, -2.4], fore: [190, 25, 16.8, -.7], side: [196, 15.5, 17.7, -2.5], top: [170, 3, 12.9, -4.8] },
  mk17: { kind: 'long', ammo: 'mk14', mm: .3, sight: [103, 1, .6, -4.9], muzzle: [283, 16, 32.1, -2.4], fore: [176, 23.5, 13.4, -.9], side: [185, 11.5, 15, -3.1], top: [168, 1, 12, -4.9], grip: [83.5, 29, -3.5, .6] },
  ump: { kind: 'long', ammo: 'm45', mm: .33, sight: [108, -1.6, .6, -5.2], muzzle: [207, 16, 17.8, -2.4], fore: [170, 25, 11.6, -.6], side: [170, 17.5, 11.6, -2.1], top: [132, -1.6, 4.9, -5.2] },
  apc9: { kind: 'long', ammo: 'pistol', mm: .411, sight: [108, 2, .7, -5.1], muzzle: [225, 21.5, 14.7, -2.8], fore: [187, 29.5, 11.2, -1.5], side: [187, 22, 10.5, -2.9], top: [182, 2, 8, -4.9] },
  mp9: { kind: 'long', ammo: 'pistol', mm: .42, sight: [126, 3, -2.2, -4.4], muzzle: [220, 16.5, 11.6, -2.5], side: [180, 9.5, 5.2, -3.4], top: [184, 3, 4.6, -4.2],
    under(c) { const { RZ } = mpPen(c); RZ(MPK, 818, 140, 870, 152); RZ(['#70747d', '#4b4e55'], 820, 141, 870, 150); RZ(MPK, 1264, 140, 1346, 152); RZ(['#70747d', '#4b4e55'], 1264, 141, 1344, 150); for (const x of [822, 847, 1272, 1297, 1322]) { RZ('#9298a3', x, 133, x + 15, 136); RZ('#54575f', x, 136, x + 15, 141); } } }, // under: 가늠자와 가늠쇠를 뗀 자리까지 잇는 레일
  m249: { kind: 'long', mm: .299, ammo: 'rifle', sight: [106, 4.5, 2, -4.6], muzzle: [287, 18, 33.8, -2.2], fore: [178, 39, 14.5, 1.7], side: [176, 21, 14.5, -1.6], top: [198, 5, 18, -3.4], stock: [66, 13, 1, 0],
    rest(c, big) { if (!big) return R(c, '#33363d', 17.5, -3.5, 5, .5); V(c, M4C, 181, 5, 33, 4); for (let i = 0; i < 11; i++) { R(c, '#121317', 181.5 + i * 3, 5, 1.5, 1.5); R(c, '#9a9fa8', 183 + i * 3, 5, 1.5, .5); } }, // 방열판 위에 까는 짧은 레일
    under(c, small) { if (small) return R(c, '#7d828c', 1.8, -4.4, 6.6, .5); lidRail(SAW, 251, 392, 61, 15)(c); } },
  m17: { kind: 'side', ammo: 'pistol', mm: .69, sight: [20, .5, -1.2, -2.8], muzzle: [127, 9, 9.1, -2], side: [86, 27.5, 5.2, .1] },
  m45: { kind: 'side', mm: .69, sight: [21, 2, 1.7, -3.4], muzzle: [127, 10, 9, -2], side: [85, 28, 5, 1] },
  pistol: { kind: 'side', mm: .69, ammo: 'pistol', sight: [18, 1.5, 1.5, -3.5], muzzle: [121, 9, 8, -2], side: [88, 24.5, 5.5, 1] }
}; // M10은 개조할 수 없어 적지 않는다
const COMMON = { long: [], side: [] }, SEAT = { sight: 'sight', muzzle: 'muzzle', fore: 'fore', laser: 'side', grip: 'grip', stock: 'stock' }; // COMMON: 새 총이 물려받는 부착물, SEAT: 자리마다 쓰는 붙는 점
const SIZE = { 'sight.dot': [120, 38.5], 'sight.acog': [147, 53], 'sight.elcan': [153, 57], 'sight.razor': [257, 95.6], 'sight.vudu': [271.5, 101.2], 'sight.exps': [97, 30], 'sight.t2': [57, 21], 'fore.ang': [119.4, 50], 'fore.vert': [91.5, 30], 'fore.rvg': [88.9, 29.2], 'stock.slk': [167.6, 55], 'stock.moe': [177.8, 58.3], 'laser.light': [137, 38], 'laser.beam': [117, 34], 'muzzle.can': [165, 53.5], 'sight.m68': [120, 38.5], 'stock.crane': [180, 59] }; // 함께 쓰는 부착물의 [실제 길이 mm, 그린 길이 칸]. T-2는 마운트의 폭, 수직 손잡이는 높이(M4A1에 그린 크기를 기준으로 삼은 값)
const sizeOf = (M, key) => { const s = SIZE[key], k = s && M.mm ? M.mm * s[0] / s[1] : 1; return Math.abs(k - 1) < .04 ? 1 : k; }; // 총의 비율에 맞춰 부착물을 키우거나 줄이는 배율
function grown(c, k, draw) { // 붙는 점을 중심으로 k배 키워 그린다. 네모의 네 변을 반 픽셀에 맞춰 옮겨서 픽셀이 흐려지지 않고 틈도 생기지 않는다
  const own = Object.hasOwn(c, 'fillRect'), old = c.fillRect, A = c.getTransform(), at = (o, v) => hq((o + v) * k) - o; c.fillRect = (x, y, w, h) => { const T = c.getTransform(), ox = (T.e - A.e) / A.a, oy = (T.f - A.f) / A.d, X = at(ox, x), Y = at(oy, y); old.call(c, X, Y, Math.max(.5, at(ox, x + w) - X), Math.max(.5, at(oy, y + h) - Y)); };
  const big = c.fillRect; c.grow = (x, y, write) => { const T = c.getTransform(), g = c.grow; c.grow = null; c.fillRect = old; write(at((T.e - A.e) / A.a, x), at((T.f - A.f) / A.d, y)); c.fillRect = big; c.grow = g; };
  c.tight = k < .95; /* 작게 그릴 때는 좁은 면의 글자를 뺀다 */ try { draw(); } finally { c.grow = null; c.tight = false; if (own) c.fillRect = old; else delete c.fillRect; }
}
const sized = (c, x, y, k, draw) => { if (k === 1) return draw(); c.save(); c.translate(x, y); grown(c, k, () => { c.translate(-x, -y); draw(); }); c.restore(); }; // (x, y)에 붙은 그림을 k배로
function mountPart(type, slot, q, big, small, mine) { // 총 하나에 부착물 하나를 더한다. mine: 그 총이 따로 그린 큰 그림(MODBIG)이 있으면 손에 든 그림(SMALLMOD)도 따로 그린 것으로 보고 그대로 둔다
  const M = MOUNT[type], at = M[SEAT[slot]], S = MODS[type], k = slot + '.' + q.id; if (!at) return false; S[slot] = S[slot] || []; if (!S[slot].some(p => p.id === q.id)) S[slot].push(q);
  const put = (c, x, y, fn) => { c.save(); c.translate(x, y); fn(c, M, type); c.restore(); }, z = slot === 'laser' ? 1 : sizeOf(M, k), B = MODBIG[type] = MODBIG[type] || {}, X = SMALLX[type] = SMALLX[type] || {};
  if (mine && B[k]) return true; B[k] = c => { if (slot === 'sight' && M.under) M.under(c); put(c, at[0], at[1], z !== 1 ? (...a) => grown(c, z, () => big(...a)) : big); }; if (big.box) B[k].box = big.box.map((v, i) => v * z + at[i % 2]); /* 개조 화면의 칸에 보일 넓이 */ X[k] = c => { if (slot === 'sight' && M.under && M.under.length > 1) M.under(c, true); put(c, at[2], at[3], small); }; return true;
}
let lent = false; /* 다른 총의 부착물 그림을 빌려 그리는 중 */ let smallIn = 0; const SMALLX = {}, OWNCAN = ['k1', 'k2', 'g3', 'mk17', 'ump']; /* 소음기의 작은 그림을 SMALLMOD에 따로 그린 총 */ // 손에 든 그림: 자리.이름마다 덧그리는 것
function wrapSmall(type) { // 총마다의 손에 든 파츠 그림 뒤에 공통 부착물을 이어 그린다
  const old = SMALLMOD[type]; if (old && old.wrapped) return; SMALLMOD[type] = Object.assign((c, m, x) => { const far = isCan(m.muzzle) && m.muzzle !== 'can'; smallIn++; if (old) old(c, far ? { ...m, muzzle: '' } : m, x); if (--smallIn) return; /* 다른 총의 그림을 빌려 그리는 중이면 그 총의 자리에는 그리지 않는다 */ const X = SMALLX[type] || {}; for (const s of MSLOT) if (m[s] && X[s + '.' + m[s]] && !(s === 'muzzle' && m[s] === 'can' && OWNCAN.includes(type))) X[s + '.' + m[s]](c, m); }, { wrapped: true });
}
function addPart(slot, q, big, small, { kind = 'long', skip = [] } = {}) { // 새 부착물을 그 자리가 있는 모든 총에 더한다. kind: long 주무기, side 권총, all 모두 / skip: 물리적으로 맞지 않는 총
  for (const k of kind === 'all' ? ['long', 'side'] : [kind]) COMMON[k].push({ slot, q, big, small, every: true, skip }); for (const t in MOUNT) if ((kind === 'all' || MOUNT[t].kind === kind) && !skip.includes(t)) mountPart(t, slot, q, big, small);
}
function fitGun(type) { // 새 총에 COMMON의 부착물을 모두 단다
  const M = MOUNT[type], S = MODS[type] = MODS[type] || {}; S.base = S.base || {}; S.none = S.none || {}; wrapSmall(type); for (const s of MSLOT) { S[s] = S[s] || []; S.base[s] = S.base[s] || '기본 장착품'; }
  if (M.ammo && !S.ammo.length) S.ammo = MODS[M.ammo].ammo; for (const p of COMMON[M.kind]) mountPart(type, p.slot, p.q, p.big, p.small, true); for (const s of MSLOT) if (!S[s].length && !S.none[s]) S.none[s] = '이 총에는 달 수 있는 것이 없다';
}
{ // 지금까지의 부착물 가운데 규격이 같은 것을 새 총에 물려준다. 그림은 M4A1과 글록의 것을 붙는 점에 맞춰 옮겨 쓴다
  const lend = (from, slot, id) => { const A = MOUNT[from], at = A[SEAT[slot]], S = SMALLMOD[from], blank = { sight: '-' }, one = (c, M, k, i, big) => { const a = A[k], b = M[k] || (k === 'top' ? [M.side[0] - 24, M.side[1] - 8.5, M.side[2] - 1.5, M.side[3] - 1.75] : M[SEAT[slot]]), h = M[SEAT[slot]], o = big ? 0 : 2; c.save(); c.translate(b[o] - h[o] - a[o], b[o + 1] - h[o + 1] - a[o + 1]); lent = true; big ? sized(c, a[0], a[1], slot === 'laser' && from === 'rifle' ? sizeOf(M, 'laser.' + i) : 1, () => MODBIG[from][slot + '.' + i](c)) : S(c, { ...blank, [slot]: i }, 0); lent = false; c.restore(); }; // M: 옮겨 다는 총의 자리. 위 레일이 없으면 레이저를 옆 레일의 조명 위에 둔다
    const draw = big => (c, M) => slot === 'laser' && from === 'rifle' ? (id !== 'light' && (M.rest && (c.save(), c.translate(-M.side[big ? 0 : 2], -M.side[big ? 1 : 3]), M.rest(c, big), c.restore()), one(c, M, 'top', 'beam', big)), id !== 'beam' && one(c, M, 'side', 'light', big)) : one(c, M, SEAT[slot], id, big); COMMON[A.kind].push({ slot, q: MODS[from][slot].find(p => p.id === id), big: draw(true), small: draw(false) }); };
  for (const [s, ids] of [['sight', ['dot', 'acog']], ['muzzle', ['can']], ['fore', ['ang', 'vert']], ['laser', ['light', 'beam', 'both']], ['grip', ['ergo', 'miad']], ['stock', ['crane', 'prs']]]) for (const id of ids) lend('rifle', s, id); for (const [s, ids] of [['sight', ['rmr']], ['muzzle', ['can']], ['laser', ['light', 'both']]]) for (const id of ids) lend('pistol', s, id);
}
for (const t in SMALLMOD) wrapSmall(t);
for (const id of ['dot', 'acog']) { const p = COMMON.long.find(p => p.slot === 'sight' && p.q.id === id); mountPart('mp5', 'sight', id === 'dot' ? { ...p.q, id: 'm68' } : p.q, p.big, p.small); } // MP5의 M68은 이름이 m68이다. dot은 없앤 홀로그램 조준경의 이름이라 newPart가 EXPS3로 바꾼다
for (const t of ['shotgun', 'm1014']) { const p = COMMON.long.find(p => p.slot === 'sight' && p.q.id === 'dot'); mountPart(t, 'sight', p.q, p.big, p.small); } // 산탄총의 도트도 같은 M68이다
for (const t in MOUNT) if (!MODS[t] || !MODS[t].sight) fitGun(t); // MODS에 base만 적은 새 총. addPart보다 앞에서 부른다(addPart가 sight를 먼저 만들면 새 총인 줄 모른다)
for (const t in MODS) if (!AR15.includes(t)) MODS[t].stock = (MODS[t].stock || []).filter(p => p.id !== 'prs'); // 물려받은 PRS GEN3는 AR-15 계열에만 남긴다
for (const [B, k, back] of [[MODBIG.g28, 'fore.ang', MODBIG.mcx['fore.ang']], [SMALLX.g28, 'fore.ang', afgMlok]]) { const old = B[k], big = B === MODBIG.g28; B[k] = (c, x) => { if ((big ? x && x.mods : x || {}).guard !== 'mlok') return old(c, x); c.save(); c.translate(big ? 9.5 : 1.5, big ? -.5 : -.6); big ? sized(c, 162, 29, MOUNT.g28.mm / MOUNT.mcx.mm, () => back(c)) : back(c); c.restore(); }; } // G28: 피카티니 핸드가드에는 AFG2, Geissele M-LOK에는 AFG M-LOK
MODBIG.m7['fore.ang'] = c => { c.save(); c.translate(18, 2.5); MODBIG.mcx['fore.ang'](c); c.restore(); }; SMALLX.m7['fore.ang'] = c => { c.save(); c.translate(1.5, -.5); afgMlok(c); c.restore(); }; // M7도 M-LOK이다
const OWNSIZE = [['sight.acog', 'sight'], ['fore.ang', 'fore'], ['laser.light', 'side'], ['laser.beam', 'top']]; for (const t of ['rifle', 'mcx']) for (const [k, seat] of OWNSIZE) { const old = MODBIG[t][k], M = MOUNT[t], z = sizeOf(M, k); if (t === 'mcx' && k === 'fore.ang') continue; MODBIG[t][k] = (c, x) => { if (lent) return old(c, x); if (seat === 'sight') M.under(c); lent = seat === 'sight'; sized(c, M[seat][0], M[seat][1], z, () => old(c, x)); lent = false; }; } // M4A1과 MCX가 따로 가진 그림. 다른 총이 빌려 갈 때(lent)는 그 총의 배율로 그린다
addPart('sight', EXPS, c => holoBig(c, 0, 0), c => holo(c, 0, .5));

for (const t in MODS) { const S = MODS[t]; S.barrel = S.barrel || []; S.base = S.base || {}; S.none = S.none || {}; S.base.barrel = S.base.barrel || '기본 총열'; if (!S.barrel.length) S.none.barrel = S.none.barrel || '이 총의 총열은 바꾸지 않는다'; } // 총열을 바꾸는 총은 M4A1과 M249이다
// 윗레일이 없는 총의 마운트. 그림은 MOUNT의 under이고, 조준경을 달지 않아도 보인다. 무게는 weight.js. 새 총에 윗레일이 없으면 TOPG와 여기에 적는다
const TOPMOUNT = { b33: ['Zenitco B-33 덮개 레일', 160], dog: ['TWS Dog Leg 덮개 레일', 150], kr: ['피카티니 레일 마운트', 90], bt: ['B&T 집게식 마운트', 150], pr: ['M870 피카티니 레일', 70] };
for (const t in MODS) { const S = MODS[t], id = TOPG[t], M = MOUNT[t]; S.mount = S.mount || []; S.base.mount = id ? '없음' : '레일 일체형'; S.none.mount = id ? undefined : '윗면에 이미 레일이 있다'; if (!id || S.mount.length) continue;
  S.mount.push({ id, name: TOPMOUNT[id][0], price: TOPMOUNT[id][1], rail: 'top', fx: {} }); MODBIG[t]['mount.' + id] = c => MOUNT[t].under(c); (SMALLX[t] = SMALLX[t] || {})['mount.' + id] = (c, m) => { if (opticOn(m)) return; if (M.under.length > 1) return M.under(c, true); R(c, '#24262c', M.sight[2] - 3, M.sight[3], 9, 1); R(c, '#8d939f', M.sight[2] - 3, M.sight[3], 9, .5); };
}
for (const t in MODS) { const S = MODS[t]; S.guard = S.guard || []; S.base.guard = S.base.guard || '기본 핸드가드'; if (!S.guard.length) S.none.guard = S.none.guard || '이 총의 핸드가드는 바꾸지 않는다'; } // 핸드가드를 바꾸는 총은 아직 M4A1뿐이다
const EBRTINT = 'rgba(8,9,13,.24)'; // Mk.14은 사진처럼 다른 소총보다 검다
const BIGCACHE = {}, bigDraw = (c, k, fn) => { const x0 = k.endsWith('stockprs') || /^(m45grip|mk14stock|apc9stockskel|m7stock|m17|k2stock|k1stock|mk17stock|g3stock|umpstock)/.test(k) ? 40 : 10; /* x0: 원점 왼쪽의 여백. PRS GEN3는 길어 더 넓게 잡는다 */ if (!BIGCACHE[k]) { const q = mk(342 + x0, 162, true); q.translate(x0, 48); /* 48: 원점 위의 여백. 높은 조준경이 잘리지 않게 한다 */ fn(q); BIGCACHE[k] = finish(q, 6, 15).canvas; if (k.startsWith('m1014')) BIGCACHE[k] = shade(BIGCACHE[k], M14TINT); if (/^mk14(stock|grip|sight)$/.test(k)) BIGCACHE[k] = shade(BIGCACHE[k], EBRTINT); } if (!c) return { img: BIGCACHE[k], x0 }; blit(c, BIGCACHE[k], -x0, -48); };
const bigMod = (c, g, slot) => { if (slot === 'sight' && g.mods.mount && !opticOn(g.mods)) bigDraw(c, g.type + 'mount', q => MOUNT[g.type].under(q)); /* 조준경 없이 단 마운트 */ const id = g.mods[slot], fn0 = MODBIG[g.type][slot + (id ? '.' + id : '')]; if (!fn0) return; const d = slideOf(g.type, g.mods, slot), M = MOUNT[g.type]; rasUp = g.type === 'rifle' && slot === 'laser' && !g.mods.guard; elLev = POWERS[id] ? leverOf(g) : 0; const al = isAk(g.type) && onAlpha(g.mods), gr = mitsOf(g.type, g.mods), pt = (id === 'pt1' || id === 'pt3') && ptUp(g.mods), lz = slot === 'laser' && lzGun(g.type), fn = al || gr || pt || lz ? q => fn0(q, g) : fn0, k = g.type + slot + id + (al ? 'alpha' : gr ? gr.id : '') + (pt ? 'up' : '') + (rasUp ? 'ras' : '') + (lz && flipOf(g.mods) ? 'flip' : '') + (elLev ? elLev.toFixed(2) : ''); if (!d && !(slot === 'stock' && (stockOf(g.type, g.mods) || {}).parts)) bigDraw(c, k, fn); else if (slot === 'stock') { const q = bigDraw(null, k, fn); cutStock(c, q.img, -q.x0, -48, d, stockOf(g.type, g.mods)); } else { /* 자리를 옮긴 부착물: 밑의 레일은 제자리에 먼저 그린다 */ if (slot === 'sight' && M.under && !gr) bigDraw(c, g.type + 'under', q => M.under(q)); if (slot === 'laser' && g.type === 'm249' && lzOn('m249', g.mods, 'top')) bigDraw(c, 'm249rest', q => M.rest(q, true)); c.save(); c.translate(d, 0); bare = true; bigDraw(c, k + 'bare', fn); bare = false; c.restore(); } elLev = 0; };
const foreDrop = g => g.mods.fore === 'vert' || g.mods.fore === 'rvg' ? 11 : g.mods.fore === 'ang' ? 5 : g.mods.fore === 'kag' ? 4 : 0; // 전방 손잡이를 쥐면 왼손이 이만큼 내려간다
