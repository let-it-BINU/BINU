// 야시경: AN/PVS-14(단안, 초록 형광)와 AN/PVS-31(쌍안, 백린). 작전 준비의 장비 칸에서 고르고(캠페인은 코인으로 산다), N으로 눈앞에 내리거나 헬멧 위로 올린다
// 야시경으로 보이는 것은 플레이어 둘레 5m의 동그라미 안뿐이고(PVS-31은 바라보는 쪽에 조금 겹친 동그라미가 하나 더 있다), 그 밖은 야시경이 없을 때와 똑같이 맨눈이나 조명으로 보인다. 조명과 달리 좀비에게 들키지 않는다
const Nvg = (() => {
  const KIND = {
    pvs14: { name: 'AN/PVS-14', price: 300, r: 5, side: 0, flip: .5, tint: '#62f284', haze: [150, 170, 150], glow: [200, 230, 200], info: [['보이는 반경', '5m'], ['배율', '1배, 한쪽 눈'], ['길이', '114mm'], ['화면', '초록 형광']] },
    pvs31: { name: 'AN/PVS-31', price: 700, r: 5, side: 1.7, flip: .5, tint: '#b6cedc', haze: [150, 164, 172], glow: [214, 232, 244], info: [['보이는 곳', '둘레 5m, 앞 13.5m'], ['배율', '1배, 두 눈'], ['길이', '119mm'], ['화면', '백린']] }
  }; // r: 동그라미의 반경(m), side: 바라보는 쪽 두 번째 동그라미가 떨어진 거리(반경의 배, 2보다 작아야 겹친다. 0이면 없다), flip: 내리거나 올리는 데 걸리는 초, tint: 화면의 색
  const KEYS = Object.keys(KIND), STOW = -2.2; // STOW: 헬멧 위로 올렸을 때 돌아간 각도(사진)
  const N = () => G && G.nv, kind = () => { const q = N(); if (!q) return ''; return G.def && !Camp.on ? G.def.nv || '' : q.k; }, has = () => !Sim.on && !!KIND[kind()];
  const rangeNv = () => { const k = store.get('rangenv', ''); return KIND[k] ? k : KEYS[0]; }, rangeNext = () => { store.set('rangenv', KEYS[(KEYS.indexOf(rangeNv()) + 1) % KEYS.length]); give(); }; // 사격장에서 써 볼 야시경. 무기 구성에서 바꾼다
  function give() { const id = G.st.id; G.nv = { k: Intro.on ? '' : id === 'range' ? rangeNv() : id === 'raid' || Camp.on ? Gear.kit().nv : '', on: false, t: 0, lit: 0, dir: G.p ? G.p.face : 1 }; } // 사격장에서는 늘 써 볼 수 있다. 격리거점 방어는 상점에서 사고 G.def.nv에 남는다
  function toggle() {
    const q = N(), p = G.p, g = cur(); if (!has()) return say(G.def && !Camp.on ? '야시경이 없다. 상점의 탄약, 장비에서 판다' : '야시경을 가져오지 않았다. 작전 준비의 장비 칸에서 고른다'); if (p.sprint) return say('달리는 중에는 손을 쓸 수 없다'); if (Grab.on() || g.busy || p.sw > 0) return say('손이 바쁘다');
    q.on = !q.on; Snd.cloth(); if (!q.on) Snd.slot(); say(q.on ? `${KIND[kind()].name} 내림${leans(g) ? ' / 액티브 에이밍만 가능' : ''}` : `${KIND[kind()].name} 올림`);
  }
  const leans = g => STANCE[g.kin][1].name === '액티브 에이밍', locks = g => !!(G.nv && G.nv.on) && has() && leans(g); // 눈앞의 야시경이 조준경을 가려서, 소총처럼 어깨에 대는 총은 액티브 에이밍만 할 수 있다
  function hold() { const g0 = cur(); for (const g of owned()) { if (locks(g)) { if (!g.alt) { g.alt = g.nvAlt = true; if (g === g0) G.p.sw = Math.max(G.p.sw, SWITCH); } } else if (g.nvAlt) { g.alt = g.nvAlt = false; if (g === g0) G.p.sw = Math.max(G.p.sw, SWITCH); } } } // nvAlt: 야시경 때문에 바꾼 자세. 올리면 원래 자세로 돌아간다
  function tick(dt) { hold(); const q = N(); if (!q || !has()) return; const K = KIND[kind()], old = q.t; q.t = clamp(q.t + (q.on ? dt : -dt) / K.flip, 0, 1); if (old < 1 && q.t === 1) Snd.slot(); q.lit = clamp(q.lit + (q.on && q.t === 1 ? dt / .35 : -dt / .08), 0, 1); q.dir += clamp(G.p.face - q.dir, -dt * 9, dt * 9); } // dir: 두 번째 동그라미가 있는 쪽. 돌아서면 빠르게 넘어간다
  const fx = () => { const q = N(); return q && has() && game.mode !== 'dead' && game.mode !== 'ride' ? ease(q.lit) : 0; }; // 화면과 시야에 드는 효과(0~1)
  const pose = () => has() ? N().t : undefined, reach = () => { const q = N(); return has() && (q.on ? q.t < 1 : q.t > 0) ? q.t : undefined; }; // reach: 왼손이 야시경을 잡고 있는 동안
  const TAUN = Math.PI * 2, RAYS = 180, ring = []; // ring: 둘레로 쏜 광선이 벽에 닿는 거리. 벽 너머는 동그라미 안이라도 밝히지 않는다
  const rad = () => KIND[kind()].r * METER, mid = () => [G.p.x, G.p.y - 24 + G.p.crouch * 8], off = () => KIND[kind()].side * rad() * N().dir; // 동그라미의 반지름과 한가운데, 두 번째 동그라미가 옆으로 떨어진 거리
  const hit2 = (dx, dy) => { const r = rad(); return Math.hypot(dx, dy) < r || Math.hypot(dx - off(), dy) < r; }; // 한가운데에서 (dx, dy)만큼 떨어진 점이 동그라미 안인지
  function rings(c, x, y, r, d) { c.beginPath(); c.arc(x, y, r, 0, TAUN); if (d) { c.moveTo(x + d + r, y); c.arc(x + d, y, r, 0, TAUN); } } // 동그라미 하나나 둘을 합친 길
  function look() {
    ring.length = 0; if (!fx()) return; const [x0, y0] = mid(), R0 = rad(), D = off(), inside = solid(x0, y0);
    for (let i = 0; i < RAYS; i++) { const a = i / RAYS * TAUN, ca = Math.cos(a), sa = Math.sin(a), b = R0 * R0 - D * D * sa * sa, max = b > 0 ? Math.max(R0, D * ca + Math.sqrt(b)) : R0; let d = 0, x = x0, y = y0, free = !inside; for (; d < max; d += 5) { x += ca * 5; y += sa * 5; if (!solid(x, y)) free = true; else if (free || d > 40) break; } ring.push(Math.min(d + 5, max)); }
  }
  function sees(x, y) { if (!ring.length || fx() < .5) return false; const [x0, y0] = mid(), dx = x - x0, dy = y - y0; return hit2(dx, dy) && Math.hypot(dx, dy) < ring[(Math.round(Math.atan2(dy, dx) / TAUN * RAYS) + RAYS) % RAYS] + 7; } // 이 점이 야시경으로 보이는지
  function clear(vm, cam, cy, q, col) { if (!ring.length) return; const [x0, y0] = mid(), x = (x0 - cam) / q, y = (y0 - cy) / q; vm.save(); rings(vm, x, y, rad() / q + 2, off() / q); vm.clip(); vm.fillStyle = col(fx()); vm.beginPath(); ring.forEach((d, i) => { const a = i / RAYS * TAUN; vm.lineTo(x + Math.cos(a) * (d + 9) / q, y + Math.sin(a) * (d + 9) / q); }); vm.fill(); vm.restore(); } // 시야 밖의 그림자(sight.js)를 동그라미 안에서 걷는다

  // ---------- 그림 ----------
  // 옆모습 사진의 점(왼쪽을 본 사진을 뒤집는다). (x, y): 눈 대는 쪽의 한가운데, k: 사진의 한 점이 몇 칸인가, mount: 헬멧에 거는 팔까지
  const LONG = { pvs14: [1060, 520, 78], pvs31: [1091, 790, -195] }; // 거치대를 뺀 그림의 폭, 높이, 눈 대는 쪽 한가운데에서 그림 가운데까지의 높이
  function pic(c, x, y, k, mount = true, kd = 'pvs14') { (kd === 'pvs31' ? pic31 : pic14)(c, x, y, k, mount); }
  function arm(c, p, l, b, O, M, D, fine, hook = true) { // 헬멧 받침과 접는 팔, 앞뒤로 미는 받침(Wilcox L4)
    p(O, [[1055, 105], [1145, 185], [965, 480], [860, 450], [850, 500], [745, 492], [738, 385], [712, 320], [740, 255], [800, 232], [925, 195], [985, 240]]); p(D, [[1062, 130], [1128, 188], [958, 462], [880, 432]]); p(M, [[795, 245], [928, 208], [985, 255], [905, 400], [848, 410], [840, 482], [755, 478], [750, 385]]); if (fine) { l('#8b919c', 1060, 142, 1118, 188); l(O, 1000, 250, 900, 430); p(O, [[1055, 140], [1100, 175], [1045, 245], [1012, 190]]); for (let i = 0; i < 3; i++) l('#8b919c', 885 + i * 18, 420 + i * 10, 905 + i * 18, 385 + i * 10); }
    const r = 68; p(O, Array.from({ length: 12 }, (_, i) => [790 + Math.cos(i * .524) * (r + 10), 318 + Math.sin(i * .524) * (r + 10)])); p(M, Array.from({ length: 12 }, (_, i) => [790 + Math.cos(i * .524) * r, 318 + Math.sin(i * .524) * r])); p(O, Array.from({ length: 10 }, (_, i) => [790 + Math.cos(i * .628) * 34, 312 + Math.sin(i * .628) * 34])); // 헬멧 받침과 접는 축
    p(O, [[590, 530], [775, 530], [730, 675], [545, 675]]); p(D, [[600, 535], [752, 540], [712, 665], [570, 665]]); if (fine) l('#8b919c', 665, 580, 645, 650, .5); // 슬롯이 난 팔
    p(O, [[272, 415], [500, 412], [535, 365], [720, 365], [752, 395], [752, 540], [475, 540], [475, 470], [272, 470]]); p(M, [[282, 424], [508, 422], [542, 375], [712, 375], [742, 402], [742, 530], [485, 530], [485, 460], [282, 460]]); l('#a5aab3', 486, 478, 740, 478); if (fine) { b('#202328', 590, 385, 695, 462); for (let i = 0; i < 4; i++) b('#8b919c', 592, 390 + i * 18, 692, 396 + i * 18); } // 앞뒤로 미는 받침
    if (hook) p(O, [[800, 800], [870, 810], [855, 650], [885, 640], [830, 620], [795, 660]]);
  }
  function pic31(c, x, y, k, mount) { // 옆모습 사진(대물렌즈가 오른쪽)의 점. 길이 666점이 119mm라 1.638을 곱하면 PVS-14와 같은 비율이다
    const K = k * 1.638, X = u => hq(x + (u - 284) * K), Y = v => hq(y + (v - 395) * K), p = (a, q) => P(c, a, q.map(([u, v]) => [X(u), Y(v)])), l = (a, u, v, s, e, w = .5) => L(c, a, X(u), Y(v), X(s), Y(e), w), b = (a, u, v, s, e) => { const x0 = X(u), y0 = Y(v), w = Math.max(.5, X(s) - x0), h = Math.max(.5, Y(e) - y0); (Array.isArray(a) ? V : R)(c, a, x0, y0, w, h); }, O = '#08090b', M = ['#6a6f79', '#50545e', '#3a3e46', '#282b32', '#1b1d22'], D = ['#555a64', '#383c44', '#25282e', '#16181c'], fine = k > .06, disc = (a, u, v, r) => p(a, Array.from({ length: 12 }, (_, i) => [u + Math.cos(i * .524) * r, v + Math.sin(i * .524) * r]));
    if (mount) { const X14 = u => hq(x + (640 - 284) * K + (637 - u) * k), Y14 = v => hq(y + (48 - 395) * K + (v - 660) * k), p14 = (a, q) => P(c, a, q.map(([u, v]) => [X14(u), Y14(v)])), l14 = (a, u, v, s, e, w = .5) => L(c, a, X14(u), Y14(v), X14(s), Y14(e), w), b14 = (a, u, v, s, e) => { const x0 = X14(s), y0 = Y14(v); (Array.isArray(a) ? V : R)(c, a, x0, y0, Math.max(.5, X14(u) - x0), Math.max(.5, Y14(e) - y0)); }; arm(c, p14, l14, b14, O, ['#666b75', '#4a4e57', '#343840', '#24272d', '#191b20'], D, fine, false); }
    b(O, 740, 205, 925, 325); b(D, 745, 212, 918, 318); p(O, [[912, 208], [950, 222], [950, 308], [918, 322], [912, 318]]); p(D, [[920, 216], [943, 228], [943, 302], [920, 312]]); l('#8b919c', 750, 215, 905, 215); // 뒤에 있는 건전지 통과 뚜껑
    p(O, [[600, 58], [748, 58], [775, 88], [838, 88], [845, 212], [845, 240], [600, 240]]); p(M, [[609, 66], [744, 66], [771, 96], [830, 96], [836, 212], [836, 232], [609, 232]]); // 두 관을 잇는 가운데 집
    b(O, 838, 104, 896, 188); b(D, 843, 110, 889, 182); for (let i = 0; i < (fine ? 4 : 2); i++) b('#737883', 846, 116 + i * (fine ? 17 : 34), 888, 120 + i * (fine ? 17 : 34)); // 밝기 손잡이
    p(O, [[564, 38], [574, 32], [717, 32], [717, 64], [600, 66], [564, 60]]); p(['#4a4e57', '#1b1d22'], [[574, 44], [580, 39], [710, 39], [710, 56], [574, 56]]); // 거치대에 끼우는 쐐기
    disc(O, 735, 105, 39); disc(['#50545e', '#1b1d22'], 735, 105, 31); disc(O, 733, 106, 19); if (fine) for (const [u, v] of [[727, 99], [739, 99], [727, 111], [739, 111]]) b('#d8a84a', u, v, u + 4, v + 4); // 바깥 전원 단자
    b(O, 570, 142, 790, 220); b(D, 578, 149, 783, 212); disc(O, 560, 184, 21); disc('#3a3e46', 560, 184, 13); if (fine) { b('#b98a35', 597, 147, 602, 213); b('#b98a35', 702, 147, 707, 213); disc('#737883', 757, 180, 12); disc('#24272d', 757, 180, 8); } // 관을 접는 축
    p(O, [[596, 145], [708, 145], [708, 250], [588, 250]]); p(M, [[605, 152], [700, 152], [700, 245], [598, 245]]); disc(O, 634, 195, 34); disc(['#70757f', '#2c3037'], 634, 195, 26);
    b(O, 330, 280, 425, 506); b(D, 338, 288, 420, 498); b(O, 416, 285, 530, 502); b(M, 420, 293, 524, 494); if (fine) { b('#23262c', 428, 302, 512, 372); b('#23262c', 428, 398, 512, 482); l('#8b919c', 428, 298, 512, 298); l('#737883', 428, 396, 512, 396); } // 눈 쪽의 관
    for (let i = 0; i < (fine ? 3 : 2); i++) { const n = fine ? 3 : 2, u = 284 + i * 50 / n; b(O, u, 272 + (i % 2) * 8, u + 60 / n, 515 - (i % 2) * 8); b(['#5d626c', '#24272d', '#121317'], u + 5, 281 + (i % 2) * 8, u + 44 / n, 506 - (i % 2) * 8); } // 주름진 눈받침
    p(O, [[518, 295], [535, 245], [725, 245], [725, 272], [785, 272], [785, 516], [690, 516], [690, 508], [518, 508]]); p(['#7a7f8a', '#5f646e', '#4d515b', '#40444d', '#33363d', '#26292f'], [[527, 300], [543, 254], [717, 254], [717, 280], [777, 280], [777, 508], [698, 508], [698, 500], [527, 500]]); l('#a5aab3', 545, 256, 714, 256); l(O, 692, 300, 692, 505); l('#8b919c', 530, 380, 690, 380); if (fine) { l('#8b919c', 700, 284, 774, 284); l('#1b1d22', 530, 386, 690, 386); } // 대물 쪽의 관
    b(O, 778, 285, 812, 500); b(D, 785, 293, 808, 492); p(O, [[802, 292], [905, 292], [922, 305], [922, 480], [905, 494], [802, 494]]); p(D, [[810, 300], [902, 300], [914, 310], [914, 475], [902, 486], [810, 486]]); for (let i = 0; i < (fine ? 7 : 3); i++) { const v = 306 + i * (fine ? 26 : 60); b('#666b75', 812, v, 850, v + (fine ? 11 : 20)); b('#666b75', 862, v, 896, v + (fine ? 11 : 20)); } l(O, 856, 295, 856, 492); b(['#bfe3f4', '#3b6a86'], 916, 318, 924, 468); // 초점 고리와 대물렌즈
  }
  function pic14(c, x, y, k, mount) {
    const X = u => hq(x + (1108 - u) * k), Y = v => hq(y + (v - 1030) * k), p = (a, l) => P(c, a, l.map(([u, v]) => [X(u), Y(v)])), l = (a, u, v, s, e, w = .5) => L(c, a, X(u), Y(v), X(s), Y(e), w), b = (a, u, v, s, e) => { const x0 = X(s), y0 = Y(v), w = Math.max(.5, X(u) - x0), h = Math.max(.5, Y(e) - y0); (Array.isArray(a) ? V : R)(c, a, x0, y0, w, h); }, O = '#08090b', M = ['#666b75', '#4a4e57', '#343840', '#24272d', '#191b20'], D = ['#50555e', '#363a42', '#24272d', '#17191d'], fine = k > .06;
    if (mount) {
      arm(c, p, l, b, O, M, D, fine);
    }
    b(O, 232, 870, 740, 1030); b(M, 240, 880, 735, 1030); // 관의 몸통
    p(O, [[52, 905], [105, 878], [255, 878], [255, 1190], [105, 1180], [52, 1160]]); p(D, [[62, 912], [110, 888], [248, 888], [248, 1180], [110, 1170], [62, 1150]]); for (let i = 0; i < (fine ? 7 : 3); i++) { const v = 905 + i * (fine ? 40 : 90); b('#5d626c', 118, v, 165, v + (fine ? 14 : 20)); b('#5d626c', 180, v, 235, v + (fine ? 14 : 20)); } l('#8b919c', 110, 892, 245, 892); l(O, 172, 890, 172, 1178); b(['#9fe0c4', '#2f6b58'], 50, 935, 66, 1120); // 대물렌즈와 초점 고리
    b(O, 715, 835, 880, 1225); b(D, 725, 845, 870, 1215); b(O, 865, 855, 985, 1205); b(['#474b54', '#2c3037', '#1a1c21', '#121317'], 872, 865, 975, 1195); for (let i = 0; i < (fine ? 7 : 3); i++) { const v = 885 + i * (fine ? 42 : 100); b('#666b75', 905, v, 965, v + (fine ? 12 : 20)); } l('#8b919c', 728, 850, 866, 850); if (fine) { R(c, '#e8edf2', X(890), Y(1135), 1, .5); R(c, '#e8edf2', X(886), Y(1128), .5, 1); } // 디옵터 고리
    p(O, [[972, 870], [1040, 880], [1115, 905], [1115, 1140], [1040, 1180], [972, 1195]]); for (let i = 0; i < (fine ? 4 : 2); i++) { const n = fine ? 4 : 2, u = 980 + i * 130 / n; b(['#5d626c', '#24272d', '#121317'], u, 885 + i * 40 / n, u + 80 / n, 1180 - i * 55 / n); } // 주름진 눈받침
    p(O, [[238, 930], [330, 925], [660, 930], [735, 930], [735, 1035], [715, 1065], [712, 1205], [790, 1232], [805, 1360], [290, 1360], [265, 1205], [250, 1045]]); p(['#777c86', '#5a5f69', '#4b4f58', '#3f434b', '#34373e', '#2a2d33'], [[250, 942], [322, 938], [665, 942], [724, 942], [724, 1030], [702, 1060], [702, 1212], [778, 1242], [792, 1350], [300, 1350], [276, 1202], [262, 1040]]); // 몸통과 전지통
    l(O, 262, 1040, 700, 1040); l('#8b919c', 320, 950, 662, 950); for (const v of fine ? [1078, 1130, 1216, 1250, 1292] : [1100, 1230]) { l('#8b919c', 312, v, 668, v); if (fine) l('#1b1d22', 312, v + 10, 668, v + 10); } for (const u of [252, 665]) { b(O, u, 935, u + 66, 1034); b(['#70757f', '#2c3037'], u + 8, 943, u + 58, 1026); if (fine) R(c, O, X(u + 33), Y(1000), .5, .5); }
    b(O, 140, 1178, 298, 1352); b(['#3f434b', '#24272d', '#141519'], 150, 1188, 290, 1344); if (fine) for (let i = 0; i < 9; i++) for (let j = 0; j < 9; j++) if ((i + j) % 2) R(c, '#5d626c', X(160 + i * 14), Y(1196 + j * 16), .5, .5); // 널링한 전지 뚜껑
    for (const [u, v, s, e] of [[700, 1082, 750, 1198], [800, 1078, 852, 1204], [875, 1232, 926, 1350]]) { b(O, u, v, s, e); b(['#5d626c', '#1a1c20'], u + 8, v + 8, s - 8, e - 8); } b(['#50555e', '#1a1c20'], 750, 1115, 800, 1165); b(['#50555e', '#1a1c20'], 795, 1262, 876, 1318); R(c, O, X(742), Y(1305), .5, .5); // 밝기와 전원 손잡이
    if (mount) { p(O, [[460, 650], [810, 660], [815, 822], [710, 822], [695, 930], [668, 955], [425, 955], [430, 885], [405, 860], [405, 752], [460, 752]]); p(M, [[470, 662], [800, 672], [802, 812], [470, 812]]); p(['#50555e', '#33373e', '#24272d'], [[463, 818], [700, 818], [686, 920], [665, 944], [436, 944], [442, 888]]); b('#2c3037', 415, 762, 462, 856); b(O, 535, 740, 640, 766); l('#8b919c', 474, 668, 796, 678); l(O, 522, 866, 612, 866, fine ? 1 : .5); l('#70757f', 462, 824, 696, 824); p(O, Array.from({ length: 8 }, (_, i) => [760 + Math.cos(i * .785) * 28, 775 + Math.sin(i * .785) * 28])); } // 거치대에 무는 집게와 나사
  }
  // 헬멧에 단 작은 그림. (hx, y)는 copHead의 것, t: 0 헬멧 위로 올림, 1 눈앞에 내림. 헬멧 길이 280mm를 10.7칸으로 본 비율이다
  function small(c, hx, y, t, kd = kind()) {
    const th = STOW * (1 - ease(t)), px = hx + 6.5, py = y - .2, two = kd === 'pvs31'; L(c, '#0c0d10', hx + 5, y - 1.2, px, py, 1.5); L(c, '#4b4f58', hx + 5, y - 1.4, px, py - .4, .5); c.save(); c.translate(px, py); c.rotate(th); c.translate(-1.5, 3); // 원점: 눈받침의 한가운데, 오른쪽이 앞
    if (two) { // 가운데 집과 건전지 통, 뒤쪽 관, 앞쪽 관
      R(c, '#08090b', 1, -3.5, 3, 2.5); V(c, ['#6a6f79', '#2c3037'], 1.5, -3, 1.5, 1.5); R(c, '#4b4f58', 3, -2.5, 1, .5); R(c, '#08090b', .5, -2, 4.5, 2); R(c, '#3a3e46', 1, -1.5, 3, .5); R(c, '#8fbfd8', 4.5, -1.5, .5, .5);
      R(c, '#08090b', -.5, -.5, 5, 2.5); R(c, '#3a3e46', 0, 0, .5, 1.5); V(c, ['#5a5f69', '#24272d'], .5, 0, 1, 1.5); V(c, ['#8b909b', '#4b4f58', '#24272d'], 1.5, 0, 1.5, 1.5); V(c, ['#5a5f69', '#1d1f24'], 3, 0, 1, 1.5); R(c, '#c4e6f6', 4, 0, .5, 1); c.restore(); return;
    }
    R(c, '#0c0d10', 1.5, -3, 1, 2); R(c, '#4b4f58', 2, -3, .5, 1.5); R(c, '#08090b', 0, -1, 4.5, 2); R(c, '#08090b', 1, -1.5, 2.5, 3.5); R(c, '#3a3e46', .5, -.5, .5, 1); V(c, ['#6a6f79', '#363a42'], 1, -1, .5, 2); V(c, ['#7a7f8a', '#4b4f58', '#2a2d33'], 1.5, -1, 1.5, 2.5); R(c, '#9aa0ac', 1.5, -1, 1.5, .5); R(c, '#17191d', 1.5, .5, 1.5, .5); V(c, ['#5a5f69', '#1d1f24'], 3.5, -1, .5, 2); R(c, '#8fe0c0', 4, -.5, .5, 1); c.restore(); // 눈받침, 디옵터 고리, 몸통, 대물렌즈
  }
  const card = (c, x, y, w, h, kd = kind() || 'pvs14') => { const [W, H, m] = LONG[kd], k = Math.min((w - 4) / W, (h - 4) / H); pic(c, x + (w - W * k) / 2, y + h / 2 - m * k, k, false, kd); };
  function page(c, kd) { // 작전 준비에서 야시경을 고를 때의 큰 그림과 설명. kd: 지금 가리키는 야시경
    const K = KIND[kd] || KIND.pvs14, two = kd === 'pvs31'; R(c, '#1b1e27', 322, 148, 298, 164); V(c, ['#465064', '#333b4b', '#252b38'], 323, 149, 138, 162); pic(c, 332, two ? 283 : 260, two ? .115 : .117, true, kd); T(c, K.name, 612, 166, '#ffcf6b', 11, 'right'); K.info.forEach((q, i) => { T(c, q[0], 468, 187 + i * 15, '#a9b0c0', 9); T(c, q[1], 612, 187 + i * 15, '#e8edf2', 9, 'right'); });
    ['N으로 내리고 올린다', two ? '바라보는 쪽이 더 넓게 보인다' : '둥근 시야 밖은 맨눈 그대로', '밝은 곳에서는 하얗게 뜬다', '소총은 액티브 에이밍만'].forEach((s, i) => T(c, s, 612, 259 + i * 14, '#a9b0c0', 9, 'right'));
  }

  // ---------- 화면 ----------
  let grain = null; function noise() { if (!grain) { grain = document.createElement('canvas'); grain.width = grain.height = 256; const q = grain.getContext('2d'), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0; d.data[i + 3] = Math.abs(v - .5) * 130; } q.putImageData(d, 0, 0); } return grain; }
  function gain(cam) { const k = fx(); if (!k) return; const [x, y] = mid(), v = Math.round(150 * k); lc.save(); lc.globalCompositeOperation = 'lighter'; lc.fillStyle = `rgb(${v},${v},${v})`; rings(lc, (x - cam) / 2, y / 2, rad() / 2 + 1, off() / 2); lc.fill(); lc.restore(); } // 동그라미 안의 어두운 빛을 키운다. 아직 못 본 방을 가리는 Raid.fog보다 먼저 부른다
  let rim = null, rimKey = ''; function rimOf(r, d) { // 번진 검은 테두리. 바깥은 두 동그라미를 합친 모양이고, 겹친 곳에는 테두리가 없다
    const key = r + '/' + d; if (rim && key === rimKey) return rim; rimKey = key; const m = r + 28, W = Math.ceil(m * 2 + Math.abs(d)), H = Math.ceil(m * 2); if (!rim || rim.width !== W || rim.height !== H) { rim = document.createElement('canvas'); rim.width = W; rim.height = H; } const c = rim.getContext('2d'), xs = (d ? [0, d] : [0]).map(v => v + m + Math.max(0, -d)), y = m; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
    const fill = (x, R1, l) => { const g = c.createRadialGradient(x, y, 0, x, y, R1); for (const [v, o] of l) g.addColorStop(v / R1, `rgba(3,4,5,${o})`); c.fillStyle = g; c.fillRect(x - R1, y - R1, R1 * 2, R1 * 2); }; for (const x of xs) fill(x, r + 26, [[0, 1], [r + 9, 1], [r + 17, .5], [r + 26, 0]]); c.globalCompositeOperation = 'destination-out'; for (const x of xs) fill(x, r, [[0, 1], [r * .72, 1], [r * .9, .78], [r - 3, .3], [r, 0]]); return rim;
  }
  function screen(c, cam, cy) { // 영상 증폭관의 화면: 빛 번짐, 형광의 색, 어두울수록 심한 잡티, 둥글고 두꺼운 검은 테두리(사진). 동그라미 밖은 건드리지 않는다
    const q = N(), k = fx(); if (!has() || !q.on || q.t <= .8 || game.mode === 'dead') return; const K = KIND[kind()], [x, y] = mid(), r = rad(), d = Math.round(off()), x0 = x - r + Math.min(0, d), W = r * 2 + Math.abs(d), lit = Day.on ? Day.here : .5, box = () => c.fillRect(x0, y - r, W, r * 2); c.save(); c.save(); rings(c, x, y, r, d); c.clip();
    if (q.lit < 1) { c.fillStyle = `rgba(0,4,1,${.75 * (1 - q.lit)})`; box(); }
    if (k) {
      c.globalCompositeOperation = 'lighter'; for (const l of G.b.lights) if (!l.sun && !l.sky && l.fl < 2 && l.r > 55 && l.x > x0 - 24 && l.x < x0 + W + 24 && Math.abs(l.y - y) < r + 24) { c.globalAlpha = .42 * k; c.drawImage(glowOf(K.haze), l.x - 24, l.y - 24, 48, 48); } for (const f of G.flashes) { c.globalAlpha = .9 * k; c.drawImage(glowOf(K.glow), f.x - 60, f.y - 60, 120, 120); } c.globalAlpha = k; c.fillStyle = `rgba(${K.haze},${.05 + .26 * lit * (Day.on ? 1 : .3)})`; box();
      c.globalCompositeOperation = 'color'; c.fillStyle = K.tint; box(); c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false; c.globalAlpha = k * (.2 - .1 * lit); const n = noise(), ox = Math.random() * 30 | 0, oy = Math.random() * 30 | 0; for (let u = -ox; u < W; u += 256) c.drawImage(n, x0 + u, y - r - oy, 256, 256); c.globalCompositeOperation = 'color'; c.globalAlpha = k; box();
    }
    c.restore(); c.globalAlpha = ease(clamp((q.t - .8) / .2, 0, 1)); c.imageSmoothingEnabled = true; c.drawImage(rimOf(r, d), x - r - 28 + Math.min(0, d), y - r - 28); c.restore();
  }
  function badge(c) { // 수류탄 표시의 왼쪽: 켜짐과 꺼짐
    if (!has() || Intro.on || game.mode !== 'play' && game.mode !== 'pause') return; const on = N().on, x = VW - 122; R(c, 'rgba(10,12,18,.62)', x, PY - 21, 66, 17); T(c, 'N', x + 5, PY - 8, '#ffcf6b'); card(c, x + 14, PY - 21, 28, 17); T(c, on ? '켬' : '끔', x + 61, PY - 9, on ? '#8fe0a0' : '#8790a3', 9, 'right');
  }
  return { KIND, KEYS, rangeNv, rangeNext, give, toggle, tick, locks, fx, pose, reach, look, sees, clear, pic, small, card, page, gain, screen, badge, get has() { return has(); } };
})();
