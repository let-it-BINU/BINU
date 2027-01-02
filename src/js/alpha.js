// AK-74M의 핸드가드 Midwest Industries AK Alpha(M-LOK, 10인치). 주인이 준 사진을 네 배로 늘려 잰 점으로 그린다: 길이 1875점이 실물 254mm(10인치)이고, AK-74M의 비율(1mm에 .3155칸)로 80칸이다
// 위의 레일은 두 토막이고 그 사이로 가스관이 보인다. 아래 덮개의 둥근 홈, 구멍 셋, 나사 셋, M-LOK 구멍의 자리도 사진에서 쟀다
const ALK = .0428, alX = x => hq(153 + (x - 30) * ALK), alY = y => hq(25.5 - (597 - y) * ALK), onAlpha = m => !!m && m.guard === 'alpha';
function alphaGuard(c) {
  const Z = l => l.map(([x, y]) => [alX(x), alY(y)]), PZ = (a, l) => P(c, a, Z(l)), LZ = (a, x, y, u, v) => L(c, a, alX(x), alY(y), alX(u), alY(v), .5), K = '#08090b';
  const slot = (x, y, u, v, deep = ['#08090b', '#1a1c20']) => { const X = alX(x), Y = alY(y), W = alX(u) - X, H = alY(v) - Y; R(c, K, X + .5, Y, W - 1, H); R(c, K, X, Y + .5, W, H - 1); V(c, deep, X + .5, Y + .5, W - 1, H - 1); R(c, '#7d818a', X + .5, Y + H, W - 1, .5); }; // 아래 가장자리에 빛이 걸린다
  const bolt = (x, y) => { const X = alX(x), Y = alY(y); R(c, K, X - 1.5, Y - 1, 3, 2.5); R(c, K, X - 1, Y - 1.5, 2, 3.5); R(c, '#7d818a', X - 1, Y - 1, 2, 2.5); R(c, '#4b4e55', X - 1, Y + .5, 2, 1); R(c, '#0b0c0e', X - .5, Y, 1, .5); };
  // 가스관: 뒤쪽 고리와 두 레일의 사이로 보인다
  V(c, ['#70747d', '#a5aab3', '#4b4e55', '#1d1f23'], alX(345), 5, alX(1500) - alX(345), 8); for (const x of [352, 400]) { R(c, K, alX(x) - .5, 4.5, 1.5, 8.5); R(c, '#9298a3', alX(x) + 1, 5, .5, 7.5); } V(c, ['#a5aab3', '#33353b'], alX(1175), 4, 1.5, 4); R(c, K, alX(1215), 4, .5, 4);
  // 위 덮개
  PZ(K, [[436, 99], [1105, 99], [1105, 170], [1232, 170], [1232, 99], [1700, 99], [1752, 150], [1850, 180], [1900, 205], [1912, 235], [1912, 306], [436, 306]]); PZ(['#4e5158', '#43464d', '#3a3d43'], [[446, 112], [1095, 112], [1095, 178], [1242, 178], [1242, 112], [1690, 112], [1745, 162], [1840, 188], [1885, 210], [1900, 240], [1900, 300], [446, 300]]);
  PZ(['#666a72', '#585b63', '#4a4d54', '#3c3f45'], [[446, 184], [1840, 188], [1885, 210], [1900, 240], [1900, 300], [446, 300]]); LZ('#9298a3', 450, 184, 1835, 186); LZ('#8b9099', 446, 108, 612, 108); LZ('#8b9099', 1242, 108, 1350, 108); LZ('#8b9099', 950, 108, 1095, 108); LZ('#8b9099', 1610, 108, 1690, 108); LZ('#70747d', 1695, 115, 1745, 158);
  for (const [a, n] of [[615, 5], [1352, 4]]) for (let i = 0; i < n; i++) { const X = alX(a + i * 74); R(c, K, X, alY(99), 1.5, 1.5); R(c, '#a5aab3', X + 1.5, alY(99), 1.5, .5); } // 레일의 홈. 사진에서 74점(10mm)마다 하나
  slot(525, 124, 1055, 158); slot(1300, 124, 1692, 158); for (const [a, b] of [[556, 800], [854, 1097], [1250, 1495], [1548, 1793]]) slot(a, 212, b, 269); // 위의 긴 홈과 M-LOK 구멍 넷
  // 아래 덮개
  PZ(K, [[22, 300], [1912, 300], [1912, 470], [1898, 611], [22, 611]]); PZ(['#43464d', '#3a3d43', '#2b2d32'], [[34, 306], [120, 306], [150, 330], [150, 450], [108, 500], [108, 590], [34, 590]]); LZ('#70747d', 36, 308, 118, 308);
  PZ(['#4b4e55', '#70747d', '#62666e', '#565961', '#4b4e55'], [[150, 312], [1902, 312], [1902, 458], [1350, 458], [1310, 490], [1090, 490], [1050, 458], [150, 458]]); LZ('#9298a3', 152, 330, 1900, 330); LZ('#1c1d21', 130, 304, 1900, 304);
  PZ(['#33353b', '#2b2d32', '#3a3d43', '#54575f'], [[150, 460], [1900, 460], [1886, 592], [110, 592], [110, 505]]); PZ(['#62666e', '#43464d', '#33353b'], [[1095, 492], [1325, 492], [1308, 575], [1290, 588], [1125, 588], [1108, 575]]); LZ('#8b9099', 1100, 496, 1320, 496); LZ('#70747d', 115, 590, 1085, 590); LZ('#70747d', 1330, 590, 1884, 590); // 아래로 꺾인 면과 가운데의 덧댄 자리
  for (let i = 0; i < 11; i++) { const X = alX(265 + i * 149); R(c, '#8b9099', X - 1, alY(338), 2, .5); R(c, '#33353b', X - .5, alY(338) + .5, 1, .5); if (i < 6 || i > 7) R(c, '#70747d', X - 1, alY(452), 2, .5); } for (let i = 0; i < 9; i++) R(c, '#8b9099', alX(565 + i * 149) - 1, alY(190), 2, .5); // 면과 면 사이의 둥글게 파인 자리
  for (const x of [212, 302, 384]) { const X = alX(x), Y = alY(397), r = x === 212 ? 1.5 : 1; R(c, K, X - r, Y - 1, r * 2, 2.5); if (r > 1) { R(c, '#3a3d43', X - 1, Y - .5, 2, 1.5); R(c, K, X - r + .5, Y - 1.5, 2, 3.5); R(c, '#43464d', X - 1, Y - 1, 2, 2); } else R(c, '#43464d', X, Y + .5, .5, .5); } for (const x of [476, 1054, 1858]) bolt(x, 397); // 구멍 셋과 나사 셋
  const pale = ['#565961', '#8b9099']; slot(556, 369, 683, 427, pale); slot(733, 369, 980, 427, pale); slot(1130, 369, 1218, 427, ['#3a3d43', '#43464d']); slot(1252, 369, 1497, 427, ['#17181b', '#565961']); slot(1550, 369, 1796, 427, ['#17181b', '#565961']); // 옆의 M-LOK 구멍. 안의 열 차단판이 밝게 비친다
  for (const [a, b] of [[180, 418], [470, 715], [770, 1010], [1408, 1530], [1588, 1830]]) slot(a, 482, b, 520);
}
function alphaLow(c) { railJaw(c, 168, 25.5, 19, 3, [.25, .75]); } // KAC 수직 손잡이는 피카티니용이라 아랫면에 짧은 M-LOK 레일을 대고 문다
MODS.ak74.guard = [{ id: 'ras', name: 'AK 레일 총열덮개', price: 90, rail: 'pic', fx: {} }, { id: 'alpha', name: 'Midwest AK Alpha', price: 260, rail: 'lok', fx: {} }]; // ras의 그림은 art.js의 akRail
MODS.ak74.base.guard = '폴리머 총열덮개'; MODS.ak74.base.fore = '없음'; delete MODS.ak74.none.guard;
MODBIG.ak74.guard = Object.assign(c => { c.save(); c.beginPath(); c.rect(153.5, 2, 54, 28); c.clip(); blit(c, Art.aBody.canvas, -10, -18); c.restore(); }, { box: [153, 2, 206, 29] }); MODBIG.ak74['guard.alpha'] = alphaGuard; // 개조 화면의 칸에만 쓴다
{ // Alpha를 달면 부착물의 자리가 바뀐다: 손잡이는 M-LOK용으로, 레이저는 앞으로 옮겨 낮아진 윗레일에
  const B = MODBIG.ak74, X = SMALLX.ak74, big = (k, fn) => { const old = B[k]; B[k] = Object.assign((c, g) => onAlpha(g && g.mods) ? fn(c, g, old) : old(c, g), old.box ? { box: old.box } : {}); }, small = (k, fn) => { const old = X[k]; X[k] = (c, m) => onAlpha(m) ? fn(c, m, old) : old(c, m); }, at = (c, x, y, fn) => { c.save(); c.translate(x, y); fn(); c.restore(); };
  big('fore.ang', c => at(c, 12, -3.5, () => MODBIG.mcx['fore.ang'](c))); big('fore.rvg', c => at(c, 178, 25.5, () => grown(c, sizeOf(MOUNT.ak74, 'fore.rvg'), () => mvgBig(c)))); big('fore.kag', c => at(c, 178, 25.5, () => grown(c, sizeOf(MOUNT.ak74, 'fore.kag'), () => kagLok(c)))); big('fore.bvg', c => at(c, 178, 25.5, () => grown(c, sizeOf(MOUNT.ak74, 'fore.bvg'), () => bvgBody(c)))); big('fore.vert', (c, g, old) => { alphaLow(c); at(c, 3.5, 5, () => old(c, g)); });
  const PEQX = 16, PEQY = 1.5, light = B['laser.light']; big('laser.beam', (c, g, old) => at(c, PEQX, PEQY, () => old(c, g))); { const beam = B['laser.beam']; big('laser.both', (c, g) => { beam(c, g); light(c, g); }); }
  const lamp = X['laser.light']; small('fore.ang', c => at(c, 2, 0, () => afgMlok(c))); small('fore.rvg', c => at(c, 14, 0, () => mvgSmall(c))); small('laser.beam', (c, m, old) => at(c, 2.5, .5, () => old(c, m))); { const beam = X['laser.beam']; small('laser.both', (c, m) => { beam(c, m); lamp(c, m); }); }
}
