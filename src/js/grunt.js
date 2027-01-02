// K2용 MITS Precision Grunt 레일(GRUNT-K2): 413 x 69 x 59mm, 약 358g. 윗레일과 M-LOK 핸드가드가 한 몸이라 마운트 없이 조준경을 단다
// 점은 주인이 준 옆모습 사진(1360x902)에서 쟀다. M-LOK 구멍의 간격 113점이 실물 40mm이고 한 점이 .36mm다. 332가 윗총몸의 앞 끝, 155가 레일의 윗면, 270.7이 총열의 가운데
const GRS = { k: .108, x0: -36, y0: 270.7, mm: .3 }, GRY = 22.5, GRSIGHT = 5, onGrunt = (t, m) => t === 'k2' && !!m && m.guard === 'grunt'; // GRY: 핸드가드의 아랫면. GRSIGHT: 가늠자 언덕을 비켜 조준경을 앞으로 미는 칸
function gruntGuard(c, alone) { // 총몸까지 그린 뒤에 부른다. alone: 개조 화면의 칸에 넣을 핸드가드만
  const q = kitPen(GRS, c), { B: b, line, shape, P: p, cut } = q, A = ['#4d5057', '#3b3d43', '#2c2e33', '#212226'], W = ['#3a3c42', '#2a2c31', '#1c1d21'], HI = '#7b808a', LO = '#131417';
  shape(A, [[-30, 163], [1105, 163], [1105, 172], [1034, 188], [1021, 204], [1021, 284], [336, 284], [336, 216], [318, 200], [250, 190], [8, 183], [-14, 167]]); // 윗레일의 등판과 위쪽 몸통
  shape(W, [[336, 285], [1021, 285], [1021, 316], [1012, 330], [336, 330]]); line(LO, [[428, 284], [1020, 284]]); line('#5d6069', [[430, 291], [1018, 291]]);
  q.rail(-30, 1105, 155); line(HI, [[20, 180], [250, 187]]); line(LO, [[336, 196], [1030, 196]]);
  shape(['#565961', '#43464d', '#34363c', '#27292e'], [[462, 232], [486, 215], [1004, 215], [1018, 224], [1018, 279], [486, 279], [462, 270]], .3); line(HI, [[488, 218], [1002, 218]]); // 도드라진 옆판
  const slot = (x, u, y, v, s = 8) => { const o = [[x, y], [u - s, y], [u, y + s * .9], [u, v], [x + s, v], [x, v - s * .9]]; p(LO, o.map(([a, e], i) => [a + (i === 0 || i === 5 || i === 4 ? -5 : 5), e + (i < 3 ? -4 : 4)])); cut(o); line('#6a6e77', [[x + 4, v + 7], [u - 2, v + 7]]); };
  for (let i = 0; i < 6; i++) slot(362 + i * 112.6, 447 + i * 112, 175, 188); for (let i = 0; i < 5; i++) slot(422 + i * 113, 516 + i * 113, 199, 209); // 위의 두 줄
  slot(507, 550, 238, 259); for (let i = 0; i < 4; i++) slot(579 + i * 113, 664 + i * 113, 238, 259); for (let i = 0; i < 5; i++) slot(441 + i * 113, 530 + i * 113, 304, 318); // 옆과 아래의 M-LOK 구멍
  for (const x of [569, 910]) q.pin(x, 268, .7, ['#8b9099', '#33353b']);
  shape(['#5d6069', '#474a52', '#33353b'], [[340, 226], [412, 222], [426, 228], [426, 284], [340, 284]], .4); shape(W, [[338, 285], [426, 285], [430, 318], [418, 332], [410, 345], [344, 345], [338, 334]], .4); shape(['#70757f', '#33353b'], [[427, 235], [438, 238], [438, 250], [427, 252]], .3); line(HI, [[344, 229], [410, 226]]); line('#5d6069', [[344, 290], [422, 290]]); line(LO, [[360, 232], [360, 340]]); // 총몸 앞의 고정대
  q.grain(190, -10, 166, 1018, 328, 'rgba(200,206,218,.13)', 'rgba(0,0,0,.25)'); if (alone) return;
  const op = c.globalCompositeOperation; c.globalCompositeOperation = 'destination-over'; for (const [y, v, k] of [[186, 219, ['#5d6067', '#33353a', '#1b1c20']], [252, 286, ['#4a4c52', '#2c2d31', '#151618']]]) b(k, 336, y, 1030, v); c.globalCompositeOperation = op; // 구멍 안으로 보이는 가스관과 총열
}
MODBIG.k2['guard.grunt'] = c => gruntGuard(c, true);
{ // 자리가 바뀌는 부착물: 조준경은 가늠자 언덕의 앞으로, 전방 손잡이는 M-LOK용으로. 레이저와 조명의 자리는 laser.js의 lzAt
  const B = MODBIG.k2, X = SMALLX.k2, M = MOUNT.k2, r = kitMap('k2').r, at = (c, x, y, fn) => { c.save(); c.translate(x, y); fn(); c.restore(); }, on = (T, k, fn) => { const old = T[k]; if (old) T[k] = Object.assign((c, g) => onGrunt('k2', T === B ? g && g.mods : g) ? fn(c, g, old) : old(c, g), old.box ? { box: old.box } : {}); };
  for (const q of MODS.k2.sight) { const k = 'sight.' + q.id; on(B, k, (c, g, old) => { const was = bare; bare = true; at(c, GRSIGHT, 0, () => old(c, g)); bare = was; }); on(X, k, (c, m, old) => at(c, hq(GRSIGHT * r), 0, () => old(c, m))); } // 밑의 레일은 핸드가드와 한 몸이라 따로 그리지 않는다
  const [x, , u] = M.fore, v = kitMap('k2').y(GRY); on(B, 'fore.ang', c => at(c, 10, 0, () => grown(c, 1, () => at(c, 0, GRY - 29, () => MODBIG.mcx['fore.ang'](c))))); on(B, 'fore.rvg', c => at(c, x, GRY, () => grown(c, sizeOf(M, 'fore.rvg'), () => mvgBig(c)))); on(B, 'fore.kag', c => at(c, x, GRY, () => grown(c, sizeOf(M, 'fore.kag'), () => kagLok(c))));
  on(B, 'fore.vert', (c, g, old) => { railJaw(c, x - 10, GRY, 20, 3, [.25, .75]); at(c, 0, GRY + 2.5 - M.fore[1], () => old(c, g)); }); // KAC 손잡이는 짧은 M-LOK 레일을 대고 문다
  on(X, 'fore.ang', c => at(c, u - 13, hq(v), () => afgMlok(c))); on(X, 'fore.rvg', c => at(c, u, hq(v), () => mvgSmall(c))); for (const k of ['fore.vert', 'fore.kag']) on(X, k, (c, m, old) => at(c, 0, -1, () => old(c, m)));
}
