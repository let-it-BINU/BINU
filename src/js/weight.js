// 총과 부착물의 실제 무게. 단위는 모두 g이다. 총이 무거울수록 겨누는 데 오래 걸린다(mods.js의 modFit이 heftOf를 조준 시간에 곱한다)
// 출처(2027-01-02에 찾음): 제조사와 판매처의 제원. ~ 표시는 찾지 못해 재료와 비슷한 제품에서 어림한 값이다. 새 총에는 GUNG를, 새 부착물에는 PARTG나 STOCKG를 적는다(검사 heft)
// ---------- 총: 기본 부품을 달고 기본 탄창을 가득 채운 무게 ----------
const GUNG = {
  rifle: 3520, // 위키백과 M4: 빈 총 2.92kg, 30발을 채우고 3.52kg
  mcx: 3210, // 11.5인치 2.72kg + 채운 30발 탄창
  m7: 4430, // 3.80kg + 20발 탄창 629g(140발 일곱 탄창이 4.4kg)
  ak74: 3950, // 3.4kg + 채운 30발 탄창 551g
  m249: 10000, // 빈 총 7.5kg, 200발을 달면 10kg
  mk14: 6400, // 5.1kg, 20발을 채우면 14파운드
  g28: 5490, // ~ 정찰형 5.9kg(망원조준경과 빈 탄창)에서 조준경을 빼고 탄 20발을 더함
  mp5: 3070, mp9: 1860, // 2.54kg, 1.4kg + ~채운 30발 탄창
  k2: 3880, k1: 3350, // 3.4kg, 2.87kg + 채운 STANAG 탄창 480g
  g3: 5120, // 4.38kg + 강철 20발 탄창 260g과 탄 480g
  mk17: 4310, // 3.58kg + ~채운 20발 탄창 730g
  hk416: 3980, // 14.5인치 3.5kg + 채운 STANAG 탄창 480g
  ump: 3060, // 2.47kg(빈 총) + ~채운 25발 탄창
  apc9: 2730, // ~ 2.5kg(빈 탄창과 도트 조준경)에서 조준경을 빼고 탄 30발을 더함
  shotgun: 3820, m1014: 4090, // ~ 3.4kg에 레일과 죔쇠 150g(MCS의 공개된 무게가 없어 어림), 3.82kg + 산탄 6발(한 발 ~45g)
  ks12: 4250, // 8.86파운드 + 산탄 5발
  m17: 1040, // 834g(빈 탄창까지) + 9mm 17발 ~206g
  pistol: 890, m45: 1280, m10: 1050 // ~ 탄을 채운 무게
};
// ---------- 부착물: 기본 부품과 바꿔 달 때 늘어나는 무게. 총마다 다르면 PARTG[총] ----------
const PARTG = {
  all: {
    mount: { b33: 75, dog: 60, kr: 90, bt: 208 }, // Zenitco B-33 215g에서 순정 덮개 ~140g을 뺌, TWS 7온스에서 산탄총 덮개 ~140g을 뺌, B&T 208g. ~kr
    sight: { dot: 335, m68: 335, acog: 428, exps: 318, elcan: 660, razor: 710 + 204, vudu: 570 + 204, t2: 94 + 85, night: 0, rmr: 34, ghost: 30 }, // 마운트까지. razor는 Geissele 마운트 7.2온스, t2는 UNITY FAST 마운트 3온스를 더한다. ~ghost
    fore: { ang: 72, vert: 140, rvg: 74, kag: 45, bvg: 54 }, // AFG2 2.53온스, RVG 2.6온스, BCM 수직 손잡이 1.9온스(두 규격 모두), ~피카티니 KAG(강철 집게). ~KAC 수직 손잡이
    laser: { light: 136, beam: 213, both: 349, perst: 218, perstl: 354, ngal: 142, ngall: 278 }, // 조명 4.8온스, PEQ-15 7.5온스, Perst-4 7.7온스, NGAL 5온스
    grip: { ergo: 42, miad: 62, gfg: 28 }, // K2 2.9온스, MIAD 3.6온스, BCM Gunfighter 2.4온스에서 기본 손잡이 ~40g을 뺌
    muzzle: { warden: 221 }, // SureFire Warden 7.8온스
    mag: { spring: 0, pmag: 22 }, ammo: { ap: 0, hp: 0 }
  },
  rifle: { barrel: { b115: -155, b103: -217 }, guard: { mk16: 170, ris2: 250 }, muzzle: { can: 544 }, mag: { ext: 790 } }, // 총열은 지름 19mm 강철 1인치에 52g으로 셈. KAC RAS 8.9온스, Mk16 14.9온스, RIS II 17.7온스, QDC 19.2온스, 채운 D-60 44.4온스
  mcx: { muzzle: { can: 442 }, mag: { ext: 790 }, ammo: { blk: 40, sub: 200 } }, // SRD556 15.6온스
  m7: { muzzle: { can: 662 }, mag: { ext: 150 } }, // 소음기를 끼우면 8.38에서 9.84파운드. ~25발
  ak74: { guard: { ras: 150, alpha: 173, b10: 83, b30: 350 }, grip: { rk3: 20 }, fore: { rk1: 170 }, muzzle: { can: 480, dtk2: 30 }, mag: { ext: 440 } }, // Alpha 10인치 11.4온스에서 폴리머 덮개 ~150g을 뺌. Zenitco: B-10M 5.0온스와 B-19 3.2온스, B-30 9.45온스와 ~B-31, RK-1 6온스, ~RK-3, ~DTK-2. ~PBS-4, ~6L31
  m249: { guard: { ras: 200 }, barrel: { short: -250 }, stock: { para: -150 }, muzzle: { can: 544 }, mag: { soft: -1600 } }, // Para는 모두 0.4kg 가볍다(7.5 > 7.1kg). 탄띠 100발 ~1.5kg
  mk14: { muzzle: { can: 550 }, mag: { ext: 1320 } }, // SIG SLX762 19.4온스를 빌림, 채운 D-50 4.5파운드
  g28: { guard: { mlok: -180 }, stock: { slim: -120 }, muzzle: { can: 550 }, mag: { short: -270 } }, // ~핸드가드, ~개머리판
  mp5: { muzzle: { can: 370 }, stock: { pad: 80, fix: -60 }, grip: { ergo: 25 }, mag: { ext: 700 } }, // B&T 기관단총용 370g. 나머지는 ~
  k2: { guard: { c1: 180, grunt: 160 }, muzzle: { can: 499 }, stock: { c1: 60 }, grip: { advk: 15 }, mag: { ext: 790 } }, k1: { grip: { advk: 15 }, guard: { ris: 190, opc: 140 }, muzzle: { can: 499 }, mag: { ext: 790 } }, // NT4 1파운드 1.6온스. K2C1은 3.6kg. Grunt 358g에서 폴리머 덮개 ~200g을 뺌. ~OPC. ~나머지
  g3: { guard: { ras: 250 }, muzzle: { can: 451 }, stock: { a4: 320 }, mag: { ext: 1320 } }, // 로텍스 15.9온스. G3A4는 4.7kg. 드럼은 Mk.14의 것을 빌림
  hk416: { barrel: { h103: -350 }, guard: { smr: 50 }, muzzle: { can: 544 }, mag: { ext: 790 } }, // 11인치가 3.2kg이니 10.3인치는 ~-350. SMR은 14.2온스와 10.3온스(403g, 292g), HK 쿼드레일은 ~350g
  mk17: { guard: { mrex: 220 }, muzzle: { can: 550 }, stock: { ssr: 560, f5: -225 }, mag: { ext: 150 } }, // F5 10.72온스(304g)에서 순정 개머리판 ~530g을 뺌. ~ MREX는 나사까지 11온스, 떼어 내는 옆과 아래 레일을 ~90g으로 보고 뺌
  ump: { muzzle: { can: 480 }, mag: { short: -330 } }, // ~
  mp9: { muzzle: { can: 435 }, mag: { short: -140 } }, apc9: { muzzle: { can: 370 }, stock: { skel: -120 }, mag: { short: -140 } }, // B&T 자료 435g, 370g
  shotgun: { muzzle: { can: 975 }, fore: { syn: 0, vert: 90 }, laser: { light: 150, both: 220 }, grip: { pg: 30 }, stock: { pad: 90, kick: 180 }, mag: { ext: 205 } }, // 살보 12 34.4온스. 나머지는 ~
  m1014: { muzzle: { can: 975 }, fore: { vert: 90 }, laser: { light: 150, both: 220 }, grip: { ergo: 20 }, stock: { pad: 90, fix: -60 }, mag: { ext: 205 } },
  ks12: { muzzle: { can: 975, brake: 120 }, fore: { vert: 90, rk1: 170 }, mag: { ext: 325 } },
  pistol: { muzzle: { can: 360 }, laser: { light: 68, both: 79 }, grip: { sleeve: 25, tail: 5 }, mag: { plus: 45, ext: 260 } }, // 오브시디언 9 12.7온스, TLR-7A 2.4온스, TLR-8 2.8온스
  m17: { barrel: { m18: -97 }, muzzle: { can: 357 }, laser: { light: 68, both: 79 }, grip: { xs: 15 }, mag: { ext: 75 } }, // SRD9 12.6온스. M18은 737g. ~나머지
  m45: { muzzle: { can: 261 }, laser: { light: 68, both: 79 }, grip: { slim: -10, wrap: 20 }, mag: { ext: 90 } } // 오스프리 45 9.2온스
};
// ---------- 개머리판: 개머리판의 무게와, 총마다의 [기본 개머리판, AR 개머리판을 달 때 더하는 관과 어댑터] ----------
const STOCKG = { m4: 215, crane: 346, prs: 788, slk: 221, moe: 238, pt1: 522, pt3: 550, sl: 479 }, ARTUBE = ['m4', 'crane', 'prs', 'slk', 'moe']; // SOPMOD 12.2온스, PRS 27.8온스, SL-K 7.8온스, MOE 8.4온스, PT-1 18.4온스, SL 16.9온스. ~M4
const STOCKBASE = { k1: [330, 180], k2: [450, 210], hk416: [330, 0], rifle: [215, 0], mcx: [454, 230], m7: [454, 230], mk14: [346, 0], g28: [450, 0], m249: [600, 110], ak74: [380, 200], ks12: [420, 0] }; // ~
function partG(t, s, id, m = {}) { // 이 부착물을 달면 늘어나는 무게. 적지 않은 것은 undefined
  if (!id) return 0; if (s === 'guard' && t === 'rifle' && m.barrel) return { mk16: 81, ris2: 138 }[id]; // 짧은 총열에는 짧은 핸드가드: Mk16 9.3인치 11.74온스, ~RIS II 9.5인치
  if (s === 'guard' && t === 'hk416' && m.barrel) return -60; // 10.5인치용 SMR
  if (s === 'fore' && (t === 'mcx' || t === 'm7' || MLOKED[t] && m.guard === MLOKED[t])) { const g = { ang: 34, rvg: 40, kag: 27 }[id]; if (g) return g; } // AFG M-LOK 1.2온스, MVG 1.4온스, KAG M-LOK 0.95온스
  const own = (PARTG[t] || {})[s] || {}; if (id in own) return own[id]; if (s === 'stock') { const b = STOCKBASE[t]; return b && STOCKG[id] && STOCKG[id] - b[0] + (ARTUBE.includes(id) ? b[1] : 0); } return (PARTG.all[s] || {})[id];
}
const gunG = (t, m = {}) => MSLOT.reduce((n, s) => n + (partG(t, s, m[s], m) || 0), GUNG[t]); // 지금 단 것까지 모두 더한 무게
const heftOf = (t, g) => Math.sqrt(g / (MOUNT[t] && MOUNT[t].kind === 'long' ? GUNG.rifle : GUNG.pistol)); // 조준 시간의 배율. 장총은 기본 M4A1, 권총은 기본 글록 19X가 1배이고, 두 배 무거우면 1.41배 걸린다
const gText = (t, s, id, m) => { const g = partG(t, s, id, m); return g ? `${g > 0 ? '+' : '-'}${Math.abs(g)}g` : ''; }; // 개조 화면에 적는 글
const partText = (t, s, q, m) => [gText(t, s, q.id, m), modText(q)].filter(Boolean).join(', '); // 무게와 효과
