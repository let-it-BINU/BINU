// 쌍둥이 총: 몸통이 같은 총은 표(자리, 부착물, 레일, 무게)를 통째로 물려받고 다른 것만 덮는다. 모든 부착물 파일이 표를 채운 다음, 이 파일이 맨 뒤에서 옮긴다
// isAk(mods.js): AK-74M과 몸통이 같은 총. 그림과 소리는 AK-74M의 것을 쓰고, 탄창과 각인만 바꾼다
function twinGun(t, from, o = {}) {
  for (const T of [MODBIG, SMALLX, MOUNT, RAILS, IRON, STOCKS, MUZZLE, CANLEN, STRIKE, ROLLS, POSE, PT1, MLOKED, SEAL, STANCE, STOCKBASE, LAMPTIP, TWINAT]) if (T[from] !== undefined && T[t] === undefined) T[t] = T[from];
  MODBIG[t] = { ...MODBIG[t] }; SMALLMOD[t] = SMALLMOD[from]; for (const k of ['', 'ext']) if (MAGHOLD[from + k]) MAGHOLD[t + k] = MAGHOLD[from + k]; if (MAGLIP[from] !== undefined) MAGLIP[t] = MAGLIP[from]; PARTG[t] = { ...PARTG[from], ...o.partG }; GUNG[t] = o.g;
  const A = MODS[from], M = MODS[t] = { ...A, base: { ...A.base, ...o.base } }; for (const s of MSLOT) if (A[s]) M[s] = (o.mods || {})[s] || A[s].slice(); return M;
}
// ---------- AK-103 (7.62x39mm) ----------
// AK-74M과 몸통, 개머리판, 총열덮개가 같은 백 시리즈. 다른 것: 더 넓게 휜 7.62mm 탄창, 구경 각인. 사진(870x260)의 점이고 총의 전체 길이 943mm가 835점이다
const AK3K = .3155 * 943 / 835, ak3P = (x, y) => [hq((x - 365) * AK3K), hq((y - 86) * AK3K)];
const AK3F = [[422, 86], [425, 102], [431, 122], [443, 148], [460, 170], [478, 184], [494, 193]], AK3B = [[365, 86], [367, 110], [373, 140], [385, 170], [405, 199], [432, 226], [462, 244]]; // 앞면과 뒷면. 같은 차례끼리 이으면 탄창의 가로 줄이 된다
function ak3Mag(c, n, cap, open, kind, am) {
  const e = kind === 'ext', F = e ? [...AK3F, [514, 201], [536, 206]] : AK3F, B = e ? [...AK3B, [492, 258], [524, 267]] : AK3B, at = (u, v) => { const f = clamp(u, 0, F.length - 1.001), i = f | 0, k = f - i, a = F[i], b = F[i + 1], p = B[i], q = B[i + 1]; return ak3P(p[0] + (q[0] - p[0]) * k + (a[0] + (b[0] - a[0]) * k - p[0] - (q[0] - p[0]) * k) * v, p[1] + (q[1] - p[1]) * k + (a[1] + (b[1] - a[1]) * k - p[1] - (q[1] - p[1]) * k) * v); };
  const N = F.length - 1, run = (v, col, w = .5, u0 = .1, u1 = N) => { for (let u = u0; u < u1; u += .25) L(c, col, ...at(u, v), ...at(Math.min(u1, u + .25), v), w); }, band = (v0, v1, col) => { const l = []; for (let u = 0; u <= N; u += .25) l.push(at(u, v0)); for (let u = N; u >= 0; u -= .25) l.push(at(u, v1)); P(c, col, l); };
  band(-.03, 1.03, '#0b0c0e'); band(.01, .99, '#383a40'); band(.02, .2, '#4d5057'); band(.2, .3, '#2a2c31'); band(.72, .98, '#2b2d32'); run(.05, '#9298a3'); run(.24, '#1d1f23'); run(.3, '#5f636c'); run(.7, '#1a1b1f'); run(.95, '#1a1b1f'); // 검은 폴리머. 뒤쪽 세로 골과 앞쪽 띠
  band(.3, .68, '#3d3f46'); band(.34, .46, '#484b52'); for (let u = .55; u < N - .15; u += .42) { const a = at(u, .74), b = at(u + .03, .97); L(c, '#131416', ...a, ...b, 1); L(c, '#70757f', a[0], a[1] + 1, b[0], b[1] + 1, .5); } run(.985, '#8b9099', .5, .3); // 옆면은 매끈하고, 앞쪽 띠에만 마디가 촘촘하다
  for (let i = 0; i < 46; i++) R(c, 'rgba(200,206,218,.16)', ...at(hash(i) * N, .1 + hash(i + 50) * .8), .5, .5);
  { const a = ak3P(365, 86), b = ak3P(422, 86); V(c, ['#8d939f', '#4b4f59'], a[0], a[1], b[0] - a[0], 2); R(c, '#0c0d10', a[0], a[1] + 2, b[0] - a[0], .5); P(c, ['#8b9099', '#2a2c31'], [ak3P(358, 90), ak3P(366, 90), ak3P(368, 100), ak3P(361, 98)]); } // 입술과 뒤턱
  { const a = at(N, -.02), b = at(N, 1.02), sp = kind === 'spring', q = [a, b, [b[0] + .8, b[1] + 1.8], [a[0] + .8, a[1] + 1.8]]; P(c, '#0b0c0e', [[a[0] - .5, a[1] - .5], [b[0] + .5, b[1] - .5], [b[0] + 1.3, b[1] + 2.3], [a[0] + .5, a[1] + 2.3]]); P(c, sp ? ['#ffb066', '#a04c18'] : ['#6d727d', '#2a2c31'], q); L(c, sp ? '#ffe0b8' : '#a5aab3', ...a, ...b, .5); } // 밑판
  if (n > 0) { c.save(); c.scale(1, 1.15); round(c, .5, -4, 20, am); c.restore(); } else V(c, ['#7d838f', '#2f323a'], 2, -1.5, 15, 1.5);
  if (open) { const m = e ? 12 : 9; for (let i = 0; i < m; i++) { const u = .45 + i * (N - .8) / (m - 1), [x, y] = at(u, .28), [x1, y1] = at(u, .62), on = i * cap / m < n, a = Math.atan2(y1 - y, x1 - x); c.save(); c.translate(hq(x), hq(y)); c.rotate(a); R(c, '#08090b', -.5, -.5, 8, 3); if (on) { V(c, ['#fbe09a', '#a8752c'], 0, 0, 7, 2); R(c, TIPC[am], 5.5, 0, 1.5, 2); } c.restore(); } } // 잔탄 확인창
}
function ak3MagSmall(c, kind, n, am) { // 손에 든 그림. 큰 그림의 점을 그대로 줄인다
  const e = kind === 'ext', tip = TIPS[am] || TIPS.r, Z = l => l.map(([x, y]) => [5.85 + (x - 365) * .0594, -.86 + (y - 86) * .0594]), F = e ? [...AK3F, [514, 201], [536, 206]] : AK3F, B = e ? [...AK3B, [492, 258], [524, 267]] : AK3B; if (n > 0) { R(c, '#8a5a1f', 6, -1.9, .5, 1.2); V(c, ['#ffe39a', '#c08a34'], 6.5, -1.9, 1.9, 1.2); V(c, tip, 8.4, -1.9, 1, 1.2); } else V(c, ['#7d838f', '#2f323a'], 6.3, -1.2, 2.6, .5);
  P(c, ['#5b606a', '#3a3d45', '#26282d', '#1c1d21'], [...Z(F), ...Z(B).reverse()]); const f = Z(F), b = Z(B); for (let i = 1; i < b.length; i++) { L(c, '#8d939f', b[i - 1][0] + .4, b[i - 1][1], b[i][0] + .4, b[i][1], .5); const m = (k, v) => b[k][v] + (f[k][v] - b[k][v]) * .4; L(c, '#101114', m(i, 0), m(i, 1), f[i][0] - .4, f[i][1], .5); }
  const u = b[b.length - 1], w = f[f.length - 1]; L(c, kind === 'spring' ? '#e07a2e' : '#0f1013', ...u, ...w, 1); L(c, kind === 'spring' ? '#ffc890' : '#8a909c', u[0], u[1] - .5, w[0], w[1] - .5, .5);
}
const akMark = (c, t) => { micro(c, t === 'ak103' ? '7.62' : '5.45', akX(484), akY(66), '#a5aab3'); micro(c, GUNS[t].name, akX(300), akY(84), '#9a9fa8'); }; // 총몸의 구경과 이름
KIT.ak103 = { mag: ak3Mag, magSmall: ak3MagSmall, ext: 40 };
twinGun('ak103', 'ak74', { g: 4170, partG: { mag: { ext: 420 } }, // 빈 총 3.4kg + 채운 30발 탄창 ~770g. ~RPK 40발
  base: { muzzle: 'AK-103 제퇴기', mag: '폴리머 30발', ammo: '57-N-231 보통탄' }, mods: {
    muzzle: [{ id: 'can', name: 'PBS-1 소음기', price: 260, fx: { quiet: 1, jam: 1.2 } }, modOf('ak74', 'muzzle', 'dtk2')], mag: [{ id: 'spring', name: '강화 스프링 탄창', price: 130, fx: { jam: .42 } }, { id: 'ext', name: 'RPK 40발 탄창', price: 190, fx: { cap: 40, maxMags: 5, jam: 1.25, seat: 1.1 } }],
    ammo: [{ id: 'ap', name: '7.62x39 BZ AP탄 (검은 탄두)', price: 330, fx: { ap: 1, dmg: .9, pen: [7, .97], keep: .88 } }, { id: 'hp', name: '7.62x39 HP탄 (할로 포인트)', price: 270, fx: { hp: 1, dmg: 1.4, pen: [1, 0] } }] } });
MODBIG.ak103['muzzle.can'] = c => realCan(c, 'pbs1', 268, 9, 70, 14);
