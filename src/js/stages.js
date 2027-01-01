// 스테이지 배치와 배경. 한 칸은 16px, 바닥 줄은 13.
const HORDE = 1.5; // 모든 스테이지의 좀비 수에 곱하는 배율
const TS = 16, ROWS = 16, VW = 640, VH = 256;
let SW = VW, SH = VH, FINE = 1; // drawWorld가 한 번에 그리는 맵의 넓이. 시뮬레이션에서 멀리 볼 때만 커진다(sim.js의 world). FINE: 그 그림판의 촘촘함(ink.js의 Pace)
class Builder {
  constructor(w, rows = ROWS) { this.w = w; this.rows = rows; this.t = new Uint8Array(w * rows); this.z = []; this.items = []; this.props = []; this.lights = []; this.cps = []; this.boards = []; this.signs = []; this.barrels = []; this.targets = []; this.events = []; this.doors = []; this.stairs = []; this.exit = (w - 5) * TS; this.fill(0, rows - 3, w, 3, 1); this.fill(0, 0, 1, rows, 1); this.fill(w - 1, 0, 1, rows, 1); }
  fill(x, y, w, h, v) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < this.w && j >= 0 && j < this.rows) this.t[j * this.w + i] = v; return this; }
  zom(kind, x, o = {}) { this.z.push({ kind, x: x * TS, y: (o.row || 13) * TS, ...o }); return this; }
  item(type, x, row = 13, n) { this.items.push({ type, x: x * TS, y: row * TS - 6, n }); return this; }
  prop(type, x, row = 13, o) { this.props.push({ type, x: x * TS, y: row * TS, o }); return this; }
  lamp(x, y, col, r = 90, fl = 0) { this.lights.push({ x: x * TS, y: y * TS, col, r, fl }); return this; }
  cp(x) { this.cps.push({ x: x * TS, on: false }); this.item('crate', x); return this; }
  board(x, row = 10, h = 3) { this.boards.push({ x, y: row, h, hp: 60 }); this.fill(x, row, 1, h, 3); return this; }
  sign(x, y, s, col = '#ffcf6b') { this.signs.push({ x: x * TS, y: y * TS, s, col }); return this; }
  barrel(x, row = 13) { this.barrels.push({ x: x * TS, y: row * TS, hp: 30 }); return this; }
}
const LOAD = {
  pistol: (mags = [15, 15, 15], loose = 15) => ({ type: 'pistol', mags, loose, mag: null }),
  shotgun: (loose = 14, tube = 0) => ({ type: 'shotgun', loose, tube }),
  rifle: (mags = [30, 30], loose = 30) => ({ type: 'rifle', mags, loose, mag: null })
};
const STAGES = [
  { id: 'range', name: '사격장', sub: '총 다루는 법을 익히는 연습 공간', theme: 'range', ambient: [92, 96, 108],
    guns: () => rangeGuns(),
    build() { const b = new Builder(62); const at = [5, 10, 15, 20, 30]; b.targets = at.map((m, i) => ({ x: 136 + m * 22, y: 13 * TS, hit: 0, helm: i === 3 })); /* 모래주머니에서 잰 거리. 1m는 22칸(game.js의 METER) */ b.item('crate', 5); for (let x = 6; x < 60; x += 9) b.lamp(x, 3, [150, 160, 180], 120); b.prop('sandbag', 8); b.exit = 60 * TS; for (const m of at) b.sign(Math.round((136 + m * 22) / TS) - 1, 6, m + 'm', '#e8edf2'); return b; } },
  { id: 'hospital', name: '1. 폐병원', sub: '3층 회복실에서 눈을 떴다. 문을 밀어 열며 1층 응급실 출구로 내려가라', theme: 'hospital', ambient: [34, 40, 50],
    guns: () => [LOAD.pistol()],
    build: () => Ward.build() }, // 배치와 배경은 ward.js
  { id: 'roof', name: '2. 비 내리는 옥상', sub: '펌프 산탄총 확보. 좁은 곳에서 무리를 밀어내라', theme: 'roof', ambient: [104, 100, 146],
    guns: () => [LOAD.pistol([15, 15], 15)],
    build() {
      const b = new Builder(182);
      b.prop('ac', 5).lamp(4, 9, [255, 190, 110], 110).sign(9, 6, '옥상 관리실').item('shotgun', 11, 13, 4).item('shells', 14, 13, 8).prop('crate', 12.5).zom('walker', 22).zom('walker', 24).zom('walker', 25);
      b.prop('crate', 29).prop('crate', 30.5).prop('ac', 34).zom('runner', 41).zom('walker', 43).prop('tank', 40).sign(45, 5, '노래방', '#ff5fb0').lamp(46, 5, [255, 70, 170], 120, 1);
      b.prop('crate', 50).prop('ac', 52).prop('ant', 57).zom('walker', 58).zom('walker', 60).item('shells', 61, 13, 6).zom('walker', 59).zom('walker', 62).zom('runner', 64);
      b.prop('ac', 68).board(75).zom('walker', 78).zom('walker', 79).zom('walker', 80).zom('walker', 82).lamp(80, 7, [255, 160, 70], 100, 2).barrel(83);
      b.cp(90).lamp(90, 8, [255, 200, 120], 130).prop('ac', 93).sign(95, 5, '24시 찜질방', '#6be4ff').lamp(97, 5, [70, 200, 255], 130);
      b.zom('strider', 101).zom('walker', 103).prop('crate', 107).prop('crate', 108.5).zom('runner', 116).zom('runner', 119).prop('ant', 115);
      b.prop('ac', 121).zom('walker', 128).zom('walker', 129).zom('walker', 130).zom('strider', 132).prop('tank', 127).barrel(131);
      b.prop('tank', 137).board(144, 9, 4).fill(144, 0, 1, 9, 1).zom('walker', 147).zom('runner', 148).zom('walker', 149).item('shells', 151, 13, 8).item('mag9', 152).sign(150, 5, '비상계단', '#7cf0a0').lamp(150, 6, [255, 190, 110], 100);
      b.zom('strider', 163).zom('strider', 165).zom('walker', 166).zom('walker', 169).lamp(166, 5, [255, 80, 60], 130, 1).barrel(160).prop('ac', 172).lamp(177, 6, [110, 240, 150], 120);
      return b;
    } },
  { id: 'gate', name: '3. 무너진 검문소', sub: '자동소총을 챙기고 구조 헬기가 올 때까지 버텨라', theme: 'gate', ambient: [96, 72, 72],
    guns: () => [LOAD.pistol([15, 15], 15), LOAD.shotgun(12, 0)],
    build() {
      const b = new Builder(190);
      b.prop('car', 5).lamp(6, 11, [255, 120, 50], 100, 2).sign(12, 5, '검문소 500m', '#ffe08a').zom('walker', 20).zom('walker', 23).prop('sandbag', 14).item('rifle', 15, 13, 24).item('mag5', 17).item('mag5', 18).lamp(16, 8, [255, 200, 120], 100);
      b.zom('walker', 30).zom('walker', 32).zom('runner', 34).zom('walker', 35).prop('car', 31).prop('sandbag', 39).prop('crate', 43).item('ammo5', 43).zom('strider', 48).zom('strider', 50).zom('walker', 53).lamp(47, 6, [255, 230, 180], 120);
      b.prop('car', 57).prop('tent', 64).zom('runner', 66).zom('runner', 68).zom('runner', 71).barrel(73).zom('walker', 74).zom('walker', 75).lamp(70, 11, [255, 120, 50], 110, 2).item('shells', 77, 13, 6).board(80).zom('strider', 83).zom('walker', 85);
      b.cp(92).prop('tent', 88).lamp(92, 8, [255, 200, 120], 130).prop('sandbag', 96);
      b.prop('sandbag', 100).prop('crate', 105).prop('tent', 109).item('mag5', 113).zom('walker', 106).zom('walker', 108).zom('walker', 110).zom('runner', 113).zom('strider', 115).lamp(110, 5, [255, 230, 180], 110);
      b.prop('car', 119).zom('strider', 130).zom('strider', 132).zom('runner', 128).zom('walker', 134).barrel(129).prop('car', 136).lamp(137, 11, [255, 120, 50], 110, 2).item('ammo5', 139);
      b.board(145).cp(150).sign(155, 5, '헬기 착륙장', '#7cf0a0').lamp(150, 8, [255, 200, 120], 120).item('mag5', 153).item('shells', 154, 13, 8).prop('sandbag', 160).prop('sandbag', 176).barrel(158).barrel(181).lamp(162, 6, [255, 230, 180], 120).lamp(177, 6, [255, 230, 180], 120).prop('sandbag', 169);
      b.events.push({ type: 'hold', x: 164 * TS, l: 153 * TS, r: 188 * TS, time: 50 }); b.exit = 169.5 * TS; b.heli = true;
      return b;
    } }
];

// ---------- 배경 ----------
const blob = (c, col, x, y, r, r2, rn) => { const n = 12, pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = .7 + rn() * .5; pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r2 * k]); } P(c, col, pts); return pts; };
const crack = (c, col, x, y, n, rn, dx = 0, dy = 1) => { for (let i = 0; i < n; i++) { const a = x + (rn() - .5) * 5 + dx * 3, b = y + (rn() - .3) * 4 * dy; L(c, col, x, y, a, b, .5); if (rn() > .75) L(c, col, a, b, a + (rn() - .5) * 9, b + rn() * 5, .5); x = a; y = b; } };
function sky(theme, w) {
  if (theme === 'apt') return Apt.dusk(w); if (theme === 'hospital') return mk(w, VH); // 병원은 바깥이 보이지 않는다
  const c = mk(w, VH), r = rng(7), G = cols => { for (let y = 0; y < VH; y += .5) R(c, ramp(cols, (y + (y * 2 % 2) * 1.5) / VH), 0, y, w, .5); };
  if (theme === 'range') { G(['#0d131f', '#1a2438', '#2a3448']); for (let i = 0; i < w / 6; i++) R(c, `rgba(210,220,255,${.15 + r() * .5})`, r() * w, r() * 130, .5, .5); for (let x = 0; x < w; x += 9 + r() * 14) { const h = 60 + r() * 50; P(c, ['#111823', '#0a0e16'], [[x - 8, VH], [x - 2, VH - h], [x + 1, VH - h - 9], [x + 5, VH - h], [x + 12, VH]]); } return c; }
  const roof = theme === 'roof';
  if (roof) {
    G(['#100e2c', '#231d4c', '#4a2f66', '#8d4a76', '#b8687a']); for (let i = 0; i < w / 5; i++) R(c, `rgba(230,225,255,${.1 + r() * .5})`, r() * w, r() * 110, .5, .5);
    for (let i = 26; i > 0; i -= 1) { c.globalAlpha = .012; c.fillStyle = '#f3e9d0'; c.beginPath(); c.arc(457, 51, 18 + i * 2.4, 0, 7); c.fill(); } c.globalAlpha = 1; for (let y = -21; y <= 21; y += .5) { const h = Math.sqrt(441 - y * y); R(c, ramp(['#fff8e4', '#efe2c4', '#cdbb9a'], (y + 21) / 42), 457 - h, 51 + y, h * 2, .5); } for (const [x, y, a] of [[-8, -7, 5], [6, 5, 6], [-4, 10, 3.5], [9, -9, 3], [-13, 3, 3], [1, -14, 2.5]]) { blob(c, 'rgba(150,128,104,.4)', 457 + x, 51 + y, a, a * .9, r); blob(c, 'rgba(255,250,232,.35)', 456.5 + x, 50.5 + y, a * .7, a * .6, r); }
  } else {
    G(['#1c0d1e', '#3e1a2c', '#7c3030', '#c2562f', '#ec9048']); for (let i = 0; i < 9; i++) { const x = 60 + i * w / 9 + r() * 60; for (let k = 0; k < 26; k++) blob(c, `rgba(26,14,22,${.10 + k * .004})`, x + Math.sin(k * .5 + i) * 7 + k * 1.6, 190 - k * 7, 6 + k * 1.2, 5 + k * .7, r); }
  }
  for (let i = 0; i < w / 40; i++) { const x = r() * w, y = 14 + r() * 105, l = 40 + r() * 110; for (let k = 0; k < 6; k++) blob(c, roof ? 'rgba(96,74,130,.13)' : 'rgba(52,20,32,.2)', x + r() * l, y + r() * 5, 12 + r() * 20, 2 + r() * 3, r); }
  for (let layer = 0; layer < 3; layer++) for (let x = -20; x < w;) {
    const bw = 30 + r() * 58, h = [128, 92, 54][layer] + r() * 78, y0 = VH - h, col = (roof ? [['#51396f', '#6b4478'], ['#322759', '#43305f'], ['#191535', '#221a3e']] : [['#873c38', '#a84f3c'], ['#5a2a33', '#6d3334'], ['#2c1622', '#3a1b26']])[layer]; V(c, col, x, y0, bw, h); R(c, 'rgba(255,220,200,.10)', x, y0, bw, .5); R(c, 'rgba(255,220,200,.06)', x, y0, 1, h); R(c, 'rgba(0,0,0,.2)', x + bw - 3, y0, 3, h);
    if (!roof && r() > .5) P(c, layer ? '#3e1a2c' : '#7c3030', [[x + bw * .3, y0 - 1], [x + bw * .5, y0 + 9 + r() * 14], [x + bw * .7, y0 + 5], [x + bw + 1, y0 + 16 + r() * 12], [x + bw + 1, y0 - 1]]); // 무너진 건물
    else if (r() > .5) { const a = x + bw * (.2 + r() * .5); R(c, col[0], a, y0 - 16, 1, 16); R(c, col[0], a - 3, y0 - 12, 7, .5); R(c, col[0], a - 2, y0 - 9, 5, .5); if (roof) R(c, '#ff5a5a', a, y0 - 17, 1, 1); } else { R(c, col[0], x + bw * .55, y0 - 7, 11, 7); R(c, 'rgba(255,220,200,.12)', x + bw * .55, y0 - 7, 11, .5); }
    const lit = roof ? [.8, .72, .8][layer] : .95; for (let y = y0 + 7; y < VH; y += 8) for (let i = x + 4; i < x + bw - 6; i += 7) { if (r() > lit) { const k = roof ? ['#ffd27e', '#8fdcff', '#ff9bc8', '#ffe9b8'][r() * 4 | 0] : '#ffb25c'; R(c, k, i, y, 3.5, 4.5); R(c, 'rgba(0,0,0,.35)', i + 1.5, y, .5, 4.5); R(c, 'rgba(0,0,0,.3)', i, y + (r() * 3), 3.5, .5); } else R(c, 'rgba(8,6,20,.28)', i, y, 3.5, 4.5); }
    x += bw + (layer ? 2 : 6);
  }
  return finish(c, 4, 0);
}
const RUST = (c, x, y, w, h, n, s) => { for (let i = 0; i < n; i++) { const a = x + hash(s + i) * (w - 1), b = y + hash(s + i + 30) * (h - 2), l = 1 + hash(s + i + 60) * 5; R(c, 'rgba(122,62,28,.55)', a, b, 1 + hash(i) * 1.5, .5); R(c, 'rgba(96,44,20,.4)', a + .5, b, .5, Math.min(l, y + h - b)); } };
const PROP = {
  ac(c, x, y) { V(c, ['#b3bbce', '#858da3', '#5b6278'], x, y - 24, 40, 24); R(c, '#dfe5f0', x, y - 24, 40, .5); R(c, '#dfe5f0', x, y - 24, .5, 24); R(c, '#3f4559', x + 39, y - 24, 1, 24); R(c, '#2a2f3f', x + 3, y - 21, 17, 17); for (let i = 7.5; i > 0; i -= 1.5) { c.fillStyle = i % 3 ? '#161925' : '#4a5167'; c.beginPath(); c.arc(x + 11.5, y - 12.5, i, 0, 7); c.fill(); } for (let i = 0; i < 4; i++) { const a = i * 1.57 + .5; P(c, '#8d95ab', [[x + 11.5, y - 12.5], [x + 11.5 + Math.cos(a) * 6.5, y - 12.5 + Math.sin(a) * 6.5], [x + 11.5 + Math.cos(a + .6) * 6, y - 12.5 + Math.sin(a + .6) * 6]]); } for (let i = 0; i < 6; i++) { R(c, '#8d95ab', x + 3, y - 20 + i * 3, 17, .5); } for (let i = 0; i < 9; i++) { R(c, '#3f4559', x + 23, y - 20 + i * 1.8, 14, 1); R(c, '#aab2c6', x + 23, y - 19 + i * 1.8, 14, .5); } R(c, '#e0c45a', x + 24, y - 3, 4, 2); R(c, '#2a2f3f', x + 1, y - 1, 5, 1); R(c, '#2a2f3f', x + 34, y - 1, 5, 1); RUST(c, x + 1, y - 22, 38, 21, 18, x); },
  tank(c, x, y) { for (const i of [3, 20, 36]) tube(c, ['#7f8398', '#50546a', '#2f3244'], x + i, y - 22, x + i, y, 2); L(c, '#50546a', x + 3, y - 2, x + 36, y - 20, 1); L(c, '#50546a', x + 36, y - 2, x + 3, y - 20, 1); for (let i = 0; i < 40; i++) V(c, [ramp2(i / 40, .15), ramp2(i / 40, 0), ramp2(i / 40, -.2)], x + i, y - 58, 1, 36.5); P(c, ['#9cc4e6', '#4e80ae'], [[x, y - 58], [x + 10, y - 63], [x + 30, y - 63], [x + 40, y - 58]]); for (const k of [-50, -40, -29]) { R(c, '#2a4d6e', x, y + k, 40, .5); R(c, '#8ab6da', x, y + k + .5, 40, .5); } R(c, '#c9d6e2', x + 16, y - 48, 12, 6); R(c, '#2d5377', x + 17, y - 46, 10, .5); R(c, '#2d5377', x + 17, y - 44.5, 7, .5); RUST(c, x + 1, y - 56, 38, 33, 26, x); for (let i = 0; i < 9; i++) R(c, '#50546a', x + 33, y - 56 + i * 6, 5, .5); },
  ant(c, x, y) { tube(c, ['#9a9fb6', '#656a80', '#3f4356'], x + 9, y - 92, x + 9, y, 1.5); for (let i = 0; i < 12; i++) { L(c, '#565b71', x + 6 - i * .2, y - 8 - i * 7, x + 12 + i * .1, y - 11 - i * 7, .5); } for (let i = 0; i < 4; i++) { R(c, '#8a8fa6', x + 2 - i, y - 86 + i * 8, 14 + i * 2, .5); for (let k = 0; k < 4; k++) R(c, '#8a8fa6', x + 2 - i + k * (4.5 + i * .6), y - 87.5 + i * 8, .5, 3.5); } L(c, '#4a4e62', x + 9, y - 70, x - 10, y, .5); L(c, '#4a4e62', x + 9, y - 70, x + 28, y, .5); R(c, '#ff4a4a', x + 7.5, y - 95, 3, 3); R(c, '#ffd0c8', x + 8, y - 94.5, 1, 1); },
  crate(c, x, y) { V(c, ['#a88c56', '#7d6538', '#51401f'], x, y - 16, 22, 16); for (let i = 0; i < 4; i++) { R(c, '#3a2d15', x, y - 12.5 + i * 4, 22, .5); L(c, 'rgba(60,40,14,.6)', x + 2, y - 14.5 + i * 4, x + 9 + i * 3, y - 14 + i * 4, .5); } P(c, ['#b99c63', '#8a7040'], [[x + 1, y - 2], [x + 3, y - 1], [x + 21, y - 14], [x + 19, y - 15]]); for (const X of [0, 19.5]) V(c, ['#c4a86e', '#77602f'], x + X, y - 16, 2.5, 16); R(c, '#d8bf86', x, y - 16, 22, .5); for (const [a, b] of [[1, -14.5], [20.5, -14.5], [1, -2], [20.5, -2]]) R(c, '#2b2210', x + a, y + b, .5, .5); R(c, '#4a3515', x + 7, y - 9, 8, .5); },
  car(c, x, y) {
    P(c, ['#a65a4c', '#74392f', '#43201d'], [[x, y - 16], [x + 14, y - 19], [x + 24, y - 30], [x + 27, y - 31.5], [x + 49, y - 31.5], [x + 53, y - 30], [x + 64, y - 19], [x + 79, y - 16.5], [x + 82, y - 12], [x + 82, y - 5], [x, y - 5]]); L(c, '#d18673', x + 14, y - 19, x + 25, y - 30.5, .5); R(c, '#d18673', x + 27, y - 31.5, 22, .5); L(c, '#d18673', x + 64, y - 18.5, x + 79, y - 16, .5); R(c, '#c27463', x + 2, y - 14.5, 77, .5);
    P(c, ['#2c3440', '#0e1016'], [[x + 18, y - 19], [x + 26.5, y - 29], [x + 37, y - 29], [x + 37, y - 19]]); P(c, ['#2c3440', '#0e1016'], [[x + 40, y - 19], [x + 40, y - 29], [x + 50.5, y - 29], [x + 60, y - 19]]); L(c, 'rgba(210,225,240,.6)', x + 45, y - 28, x + 49, y - 22, .5); L(c, 'rgba(210,225,240,.6)', x + 49, y - 22, x + 55, y - 24, .5); L(c, 'rgba(210,225,240,.6)', x + 49, y - 22, x + 46, y - 19, .5); L(c, 'rgba(210,225,240,.4)', x + 22, y - 21, x + 28, y - 28, .5);
    L(c, '#43201d', x + 38.5, y - 29, x + 38, y - 6, .5); L(c, '#43201d', x + 18, y - 18, x + 20, y - 7, .5); L(c, '#43201d', x + 60, y - 18, x + 59, y - 9, .5); R(c, '#d8d8de', x + 33, y - 15.5, 3.5, .5); R(c, '#d8d8de', x + 54, y - 15.5, 3.5, .5); R(c, '#f4e7b0', x + 78, y - 14, 3, 2.5); R(c, '#c23a34', x, y - 14, 2, 3); R(c, '#2a2a32', x - 1, y - 8, 84, 2); R(c, '#6b6b78', x - 1, y - 8, 84, .5);
    for (const i of [16.5, 64.5]) { c.fillStyle = '#0b0b10'; c.beginPath(); c.arc(x + i, y - 6, 7.5, 0, 7); c.fill(); c.fillStyle = '#1f1f26'; c.beginPath(); c.arc(x + i, y - 5.5, 5.5, 0, 7); c.fill(); c.fillStyle = '#7d7d8a'; c.beginPath(); c.arc(x + i, y - 5.5, 3, 0, 7); c.fill(); for (let k = 0; k < 5; k++) L(c, '#2c2c36', x + i, y - 5.5, x + i + Math.cos(k * 1.257) * 3, y - 5.5 + Math.sin(k * 1.257) * 3, .5); } RUST(c, x + 3, y - 15, 74, 9, 34, x); P(c, 'rgba(18,12,14,.55)', [[x + 62, y - 18], [x + 80, y - 16], [x + 80, y - 8], [x + 70, y - 11]]); L(c, 'rgba(120,18,24,.85)', x + 28, y - 19, x + 30, y - 10, 1); L(c, 'rgba(120,18,24,.85)', x + 31, y - 19, x + 31, y - 13, .5); for (const [a, b] of [[24, -13], [29, -11.5], [47, -13], [50, -11]]) { R(c, '#0e0a0a', x + a, y + b, 1, 1); R(c, '#c9a08f', x + a - .5, y + b - .5, 1, .5); }
  },
  sandbag(c, x, y) { for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { const X = x + i * 13 + j * 6, Y = y - 7 - j * 6; P(c, ['#cbb583', '#a08a5c', '#665535'], [[X + 1, Y], [X + 11, Y - .5], [X + 12.5, Y + 2], [X + 12.5, Y + 5], [X + 11, Y + 7], [X + 1, Y + 7], [X - .5, Y + 4.5], [X - .5, Y + 1.5]]); for (let k = 0; k < 10; k++) R(c, k % 2 ? 'rgba(80,64,36,.5)' : 'rgba(230,212,164,.45)', X + 1 + hash(k + i * 3 + j) * 10, Y + 1 + hash(k + 9 + i) * 4.5, 1, .5); R(c, '#584827', X + 11, Y + 1, .5, 5); L(c, '#e0cc9c', X + 2, Y + .5, X + 9, Y, .5); if (hash(i + j * 5 + x) > .7) { R(c, '#2b2212', X + 5, Y + 3, 1, 1); L(c, '#d6c08c', X + 5.5, Y + 4, X + 5, Y + 7, .5); } } },
  tent(c, x, y) { P(c, ['#7d8c60', '#56643f', '#333d27'], [[x, y], [x + 12, y - 44], [x + 62, y - 44], [x + 76, y]]); P(c, ['#94a274', '#6a7a52'], [[x + 12, y - 45], [x + 62, y - 45], [x + 63.5, y - 40], [x + 60, y - 38.5], [x + 50, y - 40], [x + 38, y - 38], [x + 26, y - 40], [x + 11, y - 39.5]]); for (const [a, b] of [[18, 9], [24, 19], [52, 56], [57, 66]]) L(c, 'rgba(30,38,22,.6)', x + a, y - 40, x + b, y, .5); for (const [a, b] of [[20, 13], [54, 60]]) L(c, 'rgba(180,196,140,.35)', x + a, y - 39, x + b, y, .5); P(c, ['#0b0e0a', '#1f261b'], [[x + 28, y], [x + 37, y - 33], [x + 48, y]]); P(c, ['#8b9a6c', '#4c5a38'], [[x + 37, y - 33], [x + 48, y], [x + 53, y], [x + 41, y - 30]]); R(c, '#e6e4d6', x + 53, y - 35, 11, 11); R(c, '#c23a3a', x + 57.5, y - 34, 2.5, 9); R(c, '#c23a3a', x + 54, y - 31, 9, 2.5); L(c, '#b9b08c', x + 12, y - 43, x - 8, y, .5); L(c, '#b9b08c', x + 62, y - 43, x + 84, y, .5); P(c, 'rgba(112,16,22,.8)', [[x + 40, y - 14], [x + 45, y - 12], [x + 44, y - 4], [x + 42, y], [x + 41, y - 6]]); for (let i = 0; i < 3; i++) R(c, 'rgba(112,16,22,.8)', x + 21 + i * 1.5, y - 20 - i % 2, 1, 4); }
};
const ramp2 = (k, d) => { const v = Math.max(.15, Math.sin(k * 3.14) * .75 + .3 - k * .25 + d), m = (a, b) => Math.max(0, Math.min(255, Math.round(a + (b - a) * v))).toString(16).padStart(2, '0'); return '#' + m(24, 122) + m(50, 172) + m(78, 214); }; // 둥근 물탱크의 가로 음영
function paintStage(st, b) {
  if (st.look) return st.look.paint(b); if (b.raid) return Raid.paint(b); if (st.theme === 'apt') return Apt.paint(st, b); if (st.theme === 'hospital') return Ward.paint(st, b);
  const W = b.w * TS, c = mk(W, VH), r = rng(b.w * 31 + 5), th = st.theme, at = (x, y) => x < 0 || x >= b.w ? 1 : y < 0 ? 1 : y >= ROWS ? b.t[(ROWS - 1) * b.w + x] : b.t[y * b.w + x];
  const bloodWall = (x, y, s) => { for (let k = 0; k < 9 * s; k++) blob(c, `rgba(${84 + r() * 34 | 0},14,20,${.45 + r() * .35})`, x + (r() - .5) * 26 * s, y + (r() - .5) * 18 * s, .6 + r() * 3 * s, .6 + r() * 2.2 * s, r); for (let k = 0; k < 5 * s; k++) { const a = x + (r() - .5) * 16 * s, l = 5 + r() * 26 * s; R(c, 'rgba(98,15,20,.75)', a, y, .5 + (r() > .6 ? .5 : 0), l); R(c, 'rgba(98,15,20,.85)', a - .5, y + l, 1.5, 1.5); } };
  const print = (x, y) => { const k = 'rgba(112,18,24,.8)'; P(c, k, [[x, y], [x + 4, y - .5], [x + 4.5, y + 4], [x + .5, y + 4.5]]); for (let i = 0; i < 4; i++) L(c, k, x + .5 + i * 1.2, y, x + i * 1.6 - .5, y - 4 - (i % 3), 1); L(c, k, x + 4, y + 2, x + 7, y, 1); for (let i = 0; i < 3; i++) R(c, k, x + 1 + i * 1.3, y + 4, .5, 4 + r() * 12); };
  if (th === 'range') {
    V(c, ['#363c46', '#555c68', '#4a505b'], 0, 0, W, 143);
    V(c, ['#434954', '#2c3038'], 0, 145, W, 63); for (let y = 145; y < 208; y += 10.5) for (let x = (y | 0) % 2 ? 0 : -13; x < W; x += 26) { R(c, 'rgba(0,0,0,.28)', x, y, 26, .5); R(c, 'rgba(0,0,0,.28)', x, y, .5, 10.5); R(c, 'rgba(255,255,255,.05)', x + .5, y + .5, 25, .5); }
    V(c, ['#b8924e', '#7d6030'], 0, 142, W, 3.5); for (let x = 0; x < W; x += 32) { R(c, 'rgba(0,0,0,.2)', x, 20, .5, 122); R(c, 'rgba(255,255,255,.09)', x + .5, 20, .5, 122); }
    for (let i = 0; i < W / 34; i++) { const x = r() * W, y = 26 + r() * 100; crack(c, 'rgba(24,32,32,.6)', x, y, 6 + r() * 9, r); }
    for (let i = 0; i < W / 40; i++) { const x = r() * W, h = 20 + r() * 80; for (let k = 0; k < 5; k++) R(c, 'rgba(52,48,30,.10)', x + k * 1.5 - r() * 3, 20, 2 + r() * 3, h * (.4 + r() * .6)); }
    V(c, ['#12161d', '#29313c'], 0, 0, W, 20); for (let x = 0; x < W; x += 24) { V(c, r() > .12 ? ['#4a5564', '#38414d'] : ['#0a0c10', '#10141a'], x + .5, .5, 23, 17); R(c, 'rgba(255,255,255,.1)', x + .5, .5, 23, .5); for (let k = 0; k < 6; k++) R(c, 'rgba(0,0,0,.25)', x + 2 + r() * 19, 2 + r() * 13, .5, .5); if (r() > .9) { let a = x + 10, y = 18; for (let k = 0; k < 6; k++) { L(c, '#0d1014', a, y, a + (r() - .5) * 5, y + 4, .5); a += (r() - .5) * 4; y += 4; } } } R(c, '#6d7a8a', 0, 18, W, .5); R(c, '#0b0e13', 0, 19, W, 1); V(c, ['#a4b0b8', '#5c6870', '#333c44'], 0, 23, W, 3.5); for (let x = 30; x < W; x += 90) { V(c, ['#c4ced4', '#4b565e'], x, 22, 3, 5.5); }
    for (const l of b.lights) if (l.y < 64) { V(c, ['#5a646e', '#2b323a'], l.x - 17, 19, 34, 3); V(c, ['#fffdf0', '#dfe9ea'], l.x - 15, 22, 30, 1.5); }
    for (let x = 20; x < W; x += 48) { V(c, ['#2a2f38', '#1a1d23'], x, 40, 40, 64); for (let y = 42; y < 102; y += 5) for (let i = x + 2; i < x + 38; i += 5) R(c, '#39404c', i, y, 3.5, 3.5); }
    V(c, ['#2a2e36', '#17191e'], 0, 203, W, 5);
  } else if (th === 'roof') {
    for (let x = 0; x < W; x += 32) { V(c, ['#8d95b5', '#4a5070'], x, 187, 2, 21); R(c, '#aab3d2', x, 187, .5, 21); } V(c, ['#b9c2de', '#767e9e', '#4a5070'], 0, 185, W, 3); V(c, ['#7f88a8', '#41475f'], 0, 196, W, 1.5); for (let x = 0; x < W; x += 4) R(c, 'rgba(96,104,134,.55)', x, 188, .5, 16); V(c, ['#565c7a', '#33374f'], 0, 203, W, 5); R(c, '#8d95b5', 0, 203, W, .5); RUST(c, 0, 186, W, 18, W / 9, 5);
    const X = 8.6 * 16; V(c, ['#4b4270', '#352e54', '#231e3b'], X, 72, 92, 136); for (let y = 78; y < 208; y += 6) for (let x = X + ((y / 6 | 0) % 2 ? 0 : 5); x < X + 90; x += 10) { R(c, 'rgba(10,6,24,.35)', x, y, .5, 6); R(c, r() > .8 ? 'rgba(120,108,160,.2)' : 'rgba(10,6,24,.12)', x + .5, y + .5, 9, 5); } for (let y = 78; y < 208; y += 6) R(c, 'rgba(10,6,24,.35)', X, y, 92, .5); V(c, ['#7d73a4', '#463d69'], X - 3, 69, 98, 6); V(c, ['#ffe9b0', '#ffc566'], 9.4 * 16, 118, 21, 20); R(c, '#2a2442', 9.4 * 16 + 10, 118, 1, 20); R(c, '#2a2442', 9.4 * 16, 127, 21, 1); print(11.6 * 16 + 8, 176);
    V(c, ['#332b52', '#1f1a35'], 145 * 16, 0, 16 * 9, 208); for (let y = 0; y < 208; y += 6) for (let x = 145 * 16 + ((y / 6 | 0) % 2 ? 0 : 6); x < 154 * 16; x += 12) { V(c, r() > .8 ? ['#40366a', '#312952'] : ['#383058', '#2a2446'], x, y, 11.5, 5.5); R(c, 'rgba(160,146,214,.15)', x, y, 11.5, .5); } bloodWall(149 * 16, 140, 1.3);
  } else {
    for (let x = 60; x < W; x += 180) { tube(c, ['#6d4a58', '#33202c', '#170c14'], x + 2, 40, x + 2, 208, 5); V(c, ['#6d4a58', '#2a1a26'], x, 38, 42, 3.5); V(c, ['#4a3540', '#1a1018'], x + 30, 41, 14, 5); R(c, '#8a5a3a', x + 32, 46, 10, 1); L(c, '#33202c', x + 3, 56, x + 18, 41, 1); } for (let x = 0; x < W; x += 5) { L(c, 'rgba(42,24,38,.75)', x, 153, x + 27, 208, .5); L(c, 'rgba(42,24,38,.75)', x + 27, 153, x, 208, .5); } for (let x = 0; x < W; x += 48) tube(c, ['#6d4a58', '#33202c', '#170c14'], x, 146, x, 208, 2); V(c, ['#7d5866', '#33202c'], 0, 151, W, 2);
    for (let x = 0; x < W; x += 7) { c.strokeStyle = '#4c3340'; c.lineWidth = .5; c.beginPath(); c.arc(x, 146, 5.5, 0, 7); c.stroke(); R(c, '#8a6472', x + 3, 141.5, 1.5, .5); } for (let i = 0; i < W / 210; i++) { const x = 40 + r() * (W - 80); P(c, ['#d8b83e', '#9a7a20'], [[x, 166], [x + 20, 166], [x + 20, 180], [x, 180]]); P(c, '#1a1410', [[x + 10, 168], [x + 15, 177], [x + 5, 177]]); R(c, '#d8b83e', x + 9.5, 171, 1, 3); R(c, '#d8b83e', x + 9.5, 175, 1, 1); }
    for (let i = 0; i < W / 170; i++) { const x = r() * W; P(c, ['#9d8f8a', '#6d5f5e', '#43373a'], [[x, 208], [x + 4, 198], [x + 8, 190], [x + 14, 190], [x + 18, 198], [x + 22, 208]]); R(c, '#c4b5ad', x + 8, 190, 6, .5); crack(c, '#33282b', x + 10, 192, 5, r); P(c, '#c98f34', [[x + 6, 196], [x + 9, 196], [x + 6, 201], [x + 3, 201]]); P(c, '#c98f34', [[x + 13, 196], [x + 16, 196], [x + 14, 201], [x + 11, 201]]); }
  }
  for (const s of b.signs) { c.font = '12px G11'; const w = Math.ceil(c.measureText(s.s).width) + 12; R(c, '#05060a', s.x - 1, s.y - 15, w + 2, 22); V(c, ['#1c202b', '#0b0d14'], s.x, s.y - 14, w, 20); R(c, s.col, s.x + 1, s.y - 13, w - 2, .5); R(c, s.col, s.x + 1, s.y + 4.5, w - 2, .5); R(c, s.col, s.x + 1, s.y - 13, .5, 18); R(c, s.col, s.x + w - 1.5, s.y - 13, .5, 18); for (const a of [4, w - 5]) L(c, '#05060a', s.x + a, s.y - 15, s.x + a, s.y - 24, .5); T(c, s.s, s.x + 6, s.y, s.col, 11, 'left', null); s.w = w; }
  for (const p of b.props) { R(c, 'rgba(0,0,0,.28)', p.x - 2, p.y - 1, ({ car: 86, tent: 80, sandbag: 54, desk: 58, bed: 50, chair: 46, ac: 44, tank: 44, bus: 136, jersey: 68 })[p.type] || 30, 1); PROP[p.type](c, Math.round(p.x), p.y); }
  const pal = { range: ['#3f444d', '#50565f', '#8b929c', '#2a2d35'], roof: ['#3a3a56', '#4a4a69', '#8488aa', '#24233a'], gate: ['#4a3d41', '#5c4b4d', '#9c8177', '#2c2229'] }[th];
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < b.w; x++) {
    const v = at(x, y), X = x * TS, Y = y * TS; if (!v || v === 3) continue;
    if (y >= 14) { V(c, y === 14 ? [pal[0], pal[3]] : [pal[3], '#12101a'], X, Y, 16, 16); for (let k = 0; k < 7; k++) blob(c, r() > .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.2)', X + r() * 16, Y + r() * 16, .8 + r() * 2.5, .6 + r() * 1.6, r); if (r() > .88) L(c, '#7a4a30', X, Y + 6 + r() * 5, X + 16, Y + 5 + r() * 6, 1); continue; } // 흙과 자갈, 녹슨 철근
    V(c, [pal[1], pal[0], pal[3]], X, Y, 16, 16); if (y < 13 || th === 'roof') for (let j = 0; j < 3; j++) { R(c, pal[3], X, Y + 5 + j * 5, 16, .5); R(c, 'rgba(255,255,255,.08)', X, Y + 5.5 + j * 5, 16, .5); R(c, pal[3], X + (j % 2 ? 4 : 11), Y + j * 5, .5, 5); }
    if (at(x, y - 1) !== 1) {
      V(c, [pal[2], pal[1]], X, Y, 16, 3.5); R(c, 'rgba(255,255,255,.25)', X, Y, 16, .5); R(c, pal[3], X, Y + 3.5, 16, 1); if (th === 'gate' && y < 13 && x % 2) R(c, '#d7a43a', X, Y, 8, 3); if (th === 'roof' && r() > .7) { P(c, ['#a9b4e0', '#5b6396'], [[X, Y + .5], [X + 15, Y + .5], [X + 12, Y + 2.5], [X + 3, Y + 2.5]]); R(c, '#e4eaff', X + 4, Y + .5, 5, .5); }
      for (let k = 0; k < 3; k++) if (r() > .55) { const a = X + r() * 14; P(c, [pal[2], pal[0]], [[a, Y], [a + .5, Y - 1 - r()], [a + 2, Y - 1.5 * r()], [a + 2.5 + r(), Y]]); } if (r() > .9) blob(c, 'rgba(92,14,20,.75)', X + 8, Y + 1, 9 + r() * 9, 1.2, r); if (th !== 'range' && r() > .9) { const a = X + r() * 10; P(c, ['#d8d2be', '#9c9682'], [[a, Y], [a + 1, Y - 1], [a + 5, Y - .5], [a + 4, Y + .5]]); } if (th !== 'range') Place.litter(c, r, X, Y, th === 'roof' ? 'roof' : 'road');
    }
    if (at(x - 1, y) === 0) R(c, pal[2], X, Y, .5, 16); if (at(x + 1, y) === 0) R(c, pal[3], X + 14.5, Y, 1.5, 16); if (r() > .75) crack(c, pal[3], X + r() * 12, Y + 6, 4, r);
  }
  return finish(c, 7, 0).canvas;
}
