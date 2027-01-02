// MITS Precision의 윗레일 일체형 M-LOK 핸드가드 둘: K2용 Grunt와 K1A용 OPC. 마운트 없이 조준경을 단다
// Grunt 레일(GRUNT-K2): 413 x 69 x 59mm, 약 358g. 윗레일과 M-LOK 핸드가드가 한 몸이라 마운트 없이 조준경을 단다
// 점은 주인이 준 옆모습 사진(1360x902)에서 쟀다. M-LOK 구멍의 간격 113점이 실물 40mm이고 한 점이 .36mm다. 332가 윗총몸의 앞 끝, 155가 레일의 윗면, 270.7이 총열의 가운데
const GRS = { k: .108, x0: -36, y0: 270.7, mm: .3 };
// 달면 옮겨지는 부착물의 자리. sight: 조준경을 옮기는 [x, y], top: 윗레일의 레이저 [x, y], lamp: 옆의 조명 x, low: 핸드가드의 아랫면 y, ang: AFG M-LOK의 x, pin: 개조 화면에서 조준경을 가리키는 점, rails: slide.js의 구간
const MITS = { k2: { id: 'grunt', sight: [5, 0], top: [24, 0], lamp: 7, low: 22.5, ang: 10, pin: [116, 4], rails: { sight: [102.5, 222], top: [102.5, 222], side: [152, 213], fore: [153, 213] } },
  k1: { id: 'opc', sight: [-4, -1.8], top: [18, 1.2], lamp: 7, low: 23, ang: 6, pin: [112, 2], rails: { sight: [89, 141], top: [150.5, 209.5], side: [150, 216], fore: [149, 214] } },
  mk17: { id: 'mrex', sight: [0, 0], top: [0, 0], lamp: 8, sideY: 5, low: 22, ang: 35, dx: 21, pin: [103, 1], rails: { side: [167, 258], fore: [186, 255] } },
  hk416: { id: 'smr', sight: [0, 0], top: [0, 0], lamp: 0, sideY: 2, low: 24.2, ang: 18, pin: [98, 3] } }, mitsOf = (t, m) => MITS[t] && m && m.guard === MITS[t].id ? MITS[t] : null;
const mitsSlot = ({ line, P: p, cut }) => (x, u, y, v, s = 8) => { const o = [[x, y], [u - s, y], [u, y + s * .9], [u, v], [x + s, v], [x, v - s * .9]]; p('#131417', o.map(([a, e], i) => [a + (i === 0 || i === 5 || i === 4 ? -5 : 5), e + (i < 3 ? -4 : 4)])); cut(o); line('#6a6e77', [[x + 4, v + 7], [u - 2, v + 7]]); }; // M-LOK 구멍: 모서리를 깎은 긴 구멍을 뚫는다
function gruntGuard(c, alone) { // 총몸까지 그린 뒤에 부른다. alone: 개조 화면의 칸에 넣을 핸드가드만
  const q = kitPen(GRS, c), { B: b, line, shape } = q, A = ['#4d5057', '#3b3d43', '#2c2e33', '#212226'], W = ['#3a3c42', '#2a2c31', '#1c1d21'], HI = '#7b808a', LO = '#131417';
  shape(A, [[-30, 163], [1105, 163], [1105, 172], [1034, 188], [1021, 204], [1021, 284], [336, 284], [336, 216], [318, 200], [250, 190], [8, 183], [-14, 167]]); // 윗레일의 등판과 위쪽 몸통
  shape(W, [[336, 285], [1021, 285], [1021, 316], [1012, 330], [336, 330]]); line(LO, [[428, 284], [1020, 284]]); line('#5d6069', [[430, 291], [1018, 291]]);
  q.rail(-30, 1105, 155); line(HI, [[20, 180], [250, 187]]); line(LO, [[336, 196], [1030, 196]]);
  shape(['#565961', '#43464d', '#34363c', '#27292e'], [[462, 232], [486, 215], [1004, 215], [1018, 224], [1018, 279], [486, 279], [462, 270]], .3); line(HI, [[488, 218], [1002, 218]]); // 도드라진 옆판
  const slot = mitsSlot(q);
  for (let i = 0; i < 6; i++) slot(362 + i * 112.6, 447 + i * 112, 175, 188); for (let i = 0; i < 5; i++) slot(422 + i * 113, 516 + i * 113, 199, 209); // 위의 두 줄
  slot(507, 550, 238, 259); for (let i = 0; i < 4; i++) slot(579 + i * 113, 664 + i * 113, 238, 259); for (let i = 0; i < 5; i++) slot(441 + i * 113, 530 + i * 113, 304, 318); // 옆과 아래의 M-LOK 구멍
  for (const x of [569, 910]) q.pin(x, 268, .7, ['#8b9099', '#33353b']);
  shape(['#5d6069', '#474a52', '#33353b'], [[340, 226], [412, 222], [426, 228], [426, 284], [340, 284]], .4); shape(W, [[338, 285], [426, 285], [430, 318], [418, 332], [410, 345], [344, 345], [338, 334]], .4); shape(['#70757f', '#33353b'], [[427, 235], [438, 238], [438, 250], [427, 252]], .3); line(HI, [[344, 229], [410, 226]]); line('#5d6069', [[344, 290], [422, 290]]); line(LO, [[360, 232], [360, 340]]); // 총몸 앞의 고정대
  q.grain(190, -10, 166, 1018, 328, 'rgba(200,206,218,.13)', 'rgba(0,0,0,.25)'); if (alone) return;
  const op = c.globalCompositeOperation; c.globalCompositeOperation = 'destination-over'; for (const [y, v, k] of [[186, 219, ['#5d6067', '#33353a', '#1b1c20']], [252, 286, ['#4a4c52', '#2c2d31', '#151618']]]) b(k, 336, y, 1030, v); c.globalCompositeOperation = op; // 구멍 안으로 보이는 가스관과 총열
}
// OPC(Operator's Cut) 레일. 점은 주인이 준 오른쪽 면 사진(1360x902)에서 쟀고, 가늠자에서 가늠쇠까지를 K1A에 맞췄다. 총몸 위의 윗레일이 높고, 비탈을 지나 낮아진 앞 레일이 가늠쇠까지 간다. 몸통의 앞 끝은 가늠쇠의 밑동을 감싼다
const OPS = { k: .1272, x0: 271, y0: 311, mm: .328 };
function opcGuard(c, alone) {
  const q = kitPen(OPS, c), { B: b, line, shape } = q, slot = mitsSlot(q), A = ['#4d5057', '#3b3d43', '#2c2e33', '#212226'], W = ['#3a3c42', '#2a2c31', '#1c1d21'], HI = '#7b808a', LO = '#131417';
  shape(W, [[640, 313], [1186, 313], [1183, 344], [1162, 360], [1136, 366], [640, 366]]); // 아래 몸통
  shape(A, [[183, 198], [596, 198], [650, 219], [1133, 219], [1134, 229], [1214, 230], [1223, 234], [1228, 246], [1228, 290], [1190, 311], [640, 311], [640, 262], [576, 262], [566, 240], [480, 234], [250, 218], [196, 209]]); // 윗레일의 등판, 비탈, 위쪽 몸통
  q.rail(183, 594, 190); q.rail(668, 1133, 212); line(HI, [[200, 207], [590, 207]]); line(HI, [[600, 202], [648, 221], [664, 222]]); line(LO, [[620, 232], [1130, 232]]);
  for (let i = 0; i < 4; i++) b(LO, 731 + i * 110, 235, 819 + i * 110, 242); // 빗면의 얕은 구멍
  shape(['#565961', '#43464d', '#34363c', '#27292e'], [[668, 249], [1210, 249], [1224, 254], [1224, 288], [1188, 307], [668, 307]], .3); line(HI, [[670, 251], [1212, 251]]); line(LO, [[646, 312], [1186, 312]]); line('#5d6069', [[648, 319], [1182, 319]]);
  for (let i = 0; i < 4; i++) { slot(684 + i * 110.3, 772 + i * 110.8, 268, 290); slot(709 + i * 110, 798 + i * 110.3, 334, 350); } slot(1160, 1216, 267, 289); // M-LOK 구멍 여덟과 맨 앞의 구멍
  for (const x of [783, 1117]) q.pin(x, 298, .8, ['#8b9099', '#33353b']);
  shape(['#5d6069', '#474a52', '#33353b'], [[580, 270], [641, 270], [641, 290], [580, 290]], .4); for (const x of [592, 616]) { b(LO, x - 9, 260, x + 9, 272); b(['#8b9099', '#43464d'], x - 7, 262, x + 7, 270); } // 총몸 앞을 무는 고정대와 나사 둘
  shape(['#565961', '#3b3d43', '#2a2c31', '#1c1d21'], [[582, 293], [638, 293], [644, 306], [644, 362], [637, 380], [585, 378], [577, 365], [577, 308]], .4); line(HI, [[584, 296], [636, 296]]); line('#5d6069', [[580, 342], [590, 332], [634, 332], [641, 342]]);
  q.grain(190, 190, 200, 1220, 364, 'rgba(200,206,218,.13)', 'rgba(0,0,0,.25)'); if (alone) return;
  const op = c.globalCompositeOperation; c.globalCompositeOperation = 'destination-over'; b(['#55534f', '#434240'], 1156, 262, 1220, 294); for (const [y, v, k] of [[244, 280, ['#4d4b47', '#2b2a28', '#1b1a19']], [291, 338, ['#55534f', '#33322f', '#1b1a19']]]) b(k, 640, y, 1156, v); c.globalCompositeOperation = op; // 구멍 안으로 보이는 가늠쇠 밑동, 가스관, 총열
}
MODBIG.k2['guard.grunt'] = c => gruntGuard(c, true); MODBIG.k1['guard.opc'] = c => opcGuard(c, true);
for (const t in MITS) { // 자리가 바뀌는 부착물: 조준경은 일체형 레일 위로, 전방 손잡이는 M-LOK용으로. 레이저와 조명의 자리는 laser.js의 lzAt
  const S = MITS[t], B = MODBIG[t], X = SMALLX[t], M = MOUNT[t], G = kitMap(t), at = (c, x, y, fn) => { c.save(); c.translate(x, y); fn(); c.restore(); }, on = (T, k, fn) => { const old = T[k]; if (old) T[k] = Object.assign((c, g) => mitsOf(t, T === B ? g && g.mods : g) ? fn(c, g, old) : old(c, g), old.box ? { box: old.box } : {}); };
  for (const q of MODS[t].sight) { const k = 'sight.' + q.id, [x, y] = S.sight; on(B, k, (c, g, old) => { const was = bare; bare = true; at(c, x, y, () => old(c, g)); bare = was; }); on(X, k, (c, m, old) => at(c, hq(x * G.r), hq(y * G.r), () => old(c, m))); } // 밑의 레일은 핸드가드와 한 몸이라 따로 그리지 않는다
  const [x0, y0, u0] = M.fore, dx = S.dx || 0 /* 전방 손잡이를 옮기는 칸 */, x = x0 + dx, u = u0 + hq(dx * G.r), y = S.low, v = hq(G.y(y)); on(B, 'fore.ang', c => at(c, S.ang, y - 29, () => sized(c, 162, 29, M.mm / MOUNT.mcx.mm, () => MODBIG.mcx['fore.ang'](c)))); on(B, 'fore.rvg', c => at(c, x, y, () => grown(c, sizeOf(M, 'fore.rvg'), () => mvgBig(c)))); on(B, 'fore.kag', c => at(c, x, y, () => grown(c, sizeOf(M, 'fore.kag'), () => kagLok(c)))); on(B, 'fore.bvg', c => at(c, x, y, () => grown(c, sizeOf(M, 'fore.bvg'), () => bvgBody(c))));
  on(B, 'fore.vert', (c, g, old) => { railJaw(c, x - 10, y, 20, 3, [.25, .75]); at(c, dx, y + 2.5 - y0, () => old(c, g)); }); // KAC 손잡이는 짧은 M-LOK 레일을 대고 문다
  on(X, 'fore.ang', c => at(c, u - 13, v, () => afgMlok(c))); on(X, 'fore.rvg', c => at(c, u, v, () => mvgSmall(c))); for (const k of ['fore.vert', 'fore.kag', 'fore.bvg']) on(X, k, (c, m, old) => at(c, hq(dx * G.r), -1, () => old(c, m)));
}
