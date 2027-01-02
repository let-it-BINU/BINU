// SureFire Warden(주인이 준 사진): 소음기가 아니라 소염기에 덮어 물리는 폭압 조절기. 화염을 크게 줄이지만 총소리는 그대로다
// 실물은 3.5 x 1.5인치(88 x 38mm), 7.8온스, 5.56mm와 7.62mm에 함께 쓴다. 뒤 끝의 자리는 소음기와 같다(canfit.js의 CANX)
const WARDMM = [88, 38], WARDPX = 1275, WARDENS = Object.keys(CANX).filter(t => ['5.56', '7.62'].includes(GUNS[t].ammo));
const WARDK = ['#7d828c', '#62666f', '#4a4d55', '#393c43', '#2a2c32', '#1e2025', '#2c2e34', '#54585f', '#3a3d44'], WARDB = ['#70757f', '#565a63', '#454951', '#35383f', '#2a2c32', '#202227'];
const WARDX = { k1: 236.5 }, wardX = t => WARDX[t] || CANX[t]; // K1A의 긴 소염기는 총열과 한 몸이라 앞 끝까지 덮는 자리에 문다
const wardEnd = t => wardX(t) + WARDMM[0] * MOUNT[t].mm; // 큰 그림에서 앞 끝
const wardBack = t => canBack(t) + (wardX(t) - CANX[t]) * kitMap(t).r; // 손에 든 그림에서 뒤 끝
const wardTip = t => wardBack(t) + WARDMM[0] * canHand(t) - MUZZLE[t][0]; // 손에 든 그림에서 총구보다 더 나온 길이
function wardBig(c, t) { // 사진의 점(0~1275, 373~908)에 맞춰 그린다
  const q = kitPen({ X: wardX(t), Y: MOUNT[t].muzzle[1], x0: 0, y0: 640, k: WARDMM[0] * MOUNT[t].mm / WARDPX, mm: MOUNT[t].mm }, c), K = '#08090b';
  q.shape(WARDK, [[307, 395], [335, 373], [1205, 373], [1222, 392], [1262, 392], [1275, 420], [1275, 860], [1262, 888], [1222, 888], [1205, 908], [335, 908], [307, 886]]); q.L('#a5aab3', 345, 385, 1200, 385); // 매끈한 통과 앞 테
  q.L(K, 1218, 388, 1218, 892); q.L('#8d939f', 1242, 400, 1242, 640); q.B('#050506', 1262, 560, 1285, 720);
  q.shape(WARDB, [[0, 440], [45, 373], [290, 373], [300, 395], [300, 890], [285, 898], [50, 898], [12, 860]]); q.L('#9aa0ab', 50, 385, 285, 385); // 결합부
  for (let y = 440; y < 860; y += 46) q.L(y % 92 ? '#8d939f' : K, 288, y, 288, y + 22); q.L(K, 307, 395, 307, 886); // 톱니 고리
  q.L(K, 205, 400, 205, 575); q.L('#1a1b1f', 75, 480, 75, 790); q.L('#1a1b1f', 75, 480, 190, 450); // 걸쇠의 틀
  q.B(K, 120, 575, 275, 700); q.B(['#a5aab3', '#70757f', '#4b4e55'], 145, 590, 262, 680); q.B('#9aa0ab', 20, 800, 205, 830); q.B('#1a1b1f', 20, 850, 235, 880); q.B(K, 158, 735, 200, 775); // PUSH 걸쇠, 아래의 턱, 둥근 홈
  const mark = (x, a, b, n) => { const Y = q.Y(a), s = (q.Y(b) - Y) / n; for (let i = 0; i < n; i++) if (hash(i + x) > .18) R(c, i % 2 ? '#a5aab3' : '#7d828c', q.X(x), hq(Y + i * s), .5, .5); }; // 세로로 새긴 글: SUREFIRE, WARDEN, CAL: MULTI
  mark(1075, 465, 860, 16); mark(1010, 445, 870, 14); mark(945, 515, 810, 9); mark(880, 530, 790, 8);
}
function wardSmall(c, t, m) { // 손에 든 그림
  const r = canHand(t), w = WARDMM[0] * r, h = WARDMM[1] * r, cut = t === 'rifle' || t === 'hk416' ? m4Cut(m)[1] : 0, x = wardBack(t) - cut, y = MOUNT[t].muzzle[3] - h / 2, a = w * .24;
  V(c, WARDB, x, y, a, h); V(c, ['#70757f', '#4a4d55', '#2a2c32', '#1e2025', '#3a3d44'], x + a, y, w - a, h); R(c, '#9aa0ab', x + a + .5, y, w - a - 1.5, .4); R(c, '#08090b', x + a, y, .4, h); R(c, '#9aa0ab', x + a * .45, y + h * .42, .8, .6); R(c, 'rgba(0,0,0,.5)', x + w * .94, y, .4, h); R(c, '#050506', x + w - .5, y + h / 2 - .5, .5, 1);
}
for (const t of WARDENS) { MODS[t].muzzle.push({ id: 'warden', name: 'SureFire Warden', price: 150, fx: { flash: .2 } }); MODBIG[t]['muzzle.warden'] = c => wardBig(c, t); (SMALLX[t] = SMALLX[t] || {})['muzzle.warden'] = (c, m) => wardSmall(c, t, m); }
