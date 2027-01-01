// 야시경. 지금은 AN/PVS-14 하나다. 작전 준비의 장비 칸에서 고르고(캠페인은 코인으로 산다), N으로 눈앞에 내리거나 헬멧 위로 올린다
// 야시경으로 보이는 것은 플레이어 둘레 5m의 동그라미 안뿐이고, 그 밖은 야시경이 없을 때와 똑같이 맨눈이나 조명으로 보인다. 조명과 달리 좀비에게 들키지 않는다
const Nvg = (() => {
  const KIND = { pvs14: { name: 'AN/PVS-14', price: 300, r: 5, flip: .5 } }; // r: 야시경으로 보이는 반경(m), flip: 내리거나 올리는 데 걸리는 초
  const KEYS = ['pvs14'], STOW = -2.2; // STOW: 헬멧 위로 올렸을 때 돌아간 각도(사진)
  const N = () => G && G.nv, kind = () => { const q = N(); if (!q) return ''; return G.def && !Camp.on ? G.def.nv || '' : q.k; }, has = () => !Sim.on && !!KIND[kind()];
  function give() { const id = G.st.id; G.nv = { k: Intro.on ? '' : id === 'range' ? 'pvs14' : id === 'raid' || Camp.on ? Gear.kit().nv : '', on: false, t: 0, lit: 0 }; } // 사격장에서는 늘 써 볼 수 있다. 격리거점 방어는 상점에서 사고 G.def.nv에 남는다
  function toggle() {
    const q = N(), p = G.p, g = cur(); if (!has()) return say(G.def && !Camp.on ? '야시경이 없다. 상점의 탄약, 장비에서 판다' : '야시경을 가져오지 않았다. 작전 준비의 장비 칸에서 고른다'); if (p.sprint) return say('달리는 중에는 손을 쓸 수 없다'); if (Grab.on() || g.busy || p.sw > 0) return say('손이 바쁘다');
    q.on = !q.on; Snd.cloth(); if (!q.on) Snd.slot(); say(q.on ? `${KIND[kind()].name} 내림${leans(g) ? ' / 액티브 에이밍만 가능' : ''}` : `${KIND[kind()].name} 올림`);
  }
  const leans = g => STANCE[g.kin][1].name === '액티브 에이밍', locks = g => !!(G.nv && G.nv.on) && has() && leans(g); // 눈앞의 야시경이 조준경을 가려서, 소총처럼 어깨에 대는 총은 액티브 에이밍만 할 수 있다
  function hold() { const g0 = cur(); for (const g of owned()) { if (locks(g)) { if (!g.alt) { g.alt = g.nvAlt = true; if (g === g0) G.p.sw = Math.max(G.p.sw, SWITCH); } } else if (g.nvAlt) { g.alt = g.nvAlt = false; if (g === g0) G.p.sw = Math.max(G.p.sw, SWITCH); } } } // nvAlt: 야시경 때문에 바꾼 자세. 올리면 원래 자세로 돌아간다
  function tick(dt) { hold(); const q = N(); if (!q || !has()) return; const K = KIND[kind()], old = q.t; q.t = clamp(q.t + (q.on ? dt : -dt) / K.flip, 0, 1); if (old < 1 && q.t === 1) Snd.slot(); q.lit = clamp(q.lit + (q.on && q.t === 1 ? dt / .35 : -dt / .08), 0, 1); }
  const fx = () => { const q = N(); return q && has() && game.mode !== 'dead' && game.mode !== 'ride' ? ease(q.lit) : 0; }; // 화면과 시야에 드는 효과(0~1)
  const pose = () => has() ? N().t : undefined, reach = () => { const q = N(); return has() && (q.on ? q.t < 1 : q.t > 0) ? q.t : undefined; }; // reach: 왼손이 야시경을 잡고 있는 동안
  const TAUN = Math.PI * 2, RAYS = 90, ring = []; // 둘레로 쏜 광선이 벽에 닿는 거리. 벽 너머는 동그라미 안이라도 밝히지 않는다
  const rad = () => KIND[kind()].r * METER, mid = () => [G.p.x, G.p.y - 24 + G.p.crouch * 8]; // 동그라미의 반지름과 한가운데
  function look() { ring.length = 0; if (!fx()) return; const [x0, y0] = mid(), R0 = rad(), inside = solid(x0, y0); for (let i = 0; i < RAYS; i++) { const a = i / RAYS * TAUN, ca = Math.cos(a) * 5, sa = Math.sin(a) * 5; let d = 0, x = x0, y = y0, free = !inside; for (; d < R0; d += 5) { x += ca; y += sa; if (!solid(x, y)) free = true; else if (free || d > 40) break; } ring.push(Math.min(d + 5, R0)); } }
  function sees(x, y) { if (!ring.length || fx() < .5) return false; const [x0, y0] = mid(), dx = x - x0, dy = y - y0, r = Math.hypot(dx, dy); return r < rad() && r < ring[(Math.round(Math.atan2(dy, dx) / TAUN * RAYS) + RAYS) % RAYS] + 7; } // 이 점이 야시경으로 보이는지
  function clear(vm, cam, cy, q, col) { if (!ring.length) return; const [x0, y0] = mid(), x = (x0 - cam) / q, y = (y0 - cy) / q; vm.fillStyle = col(fx()); vm.beginPath(); ring.forEach((d, i) => { const a = i / RAYS * TAUN; vm.lineTo(x + Math.cos(a) * (d + 9) / q, y + Math.sin(a) * (d + 9) / q); }); vm.fill(); } // 시야 밖의 그림자(sight.js)를 동그라미 안에서 걷는다

  // ---------- 그림 ----------
  // 옆모습 사진의 점(왼쪽을 본 사진을 뒤집는다). (x, y): 눈 대는 쪽의 한가운데, k: 사진의 한 점이 몇 칸인가, mount: 헬멧에 거는 팔까지
  function pic(c, x, y, k, mount = true) {
    const X = u => hq(x + (1108 - u) * k), Y = v => hq(y + (v - 1030) * k), p = (a, l) => P(c, a, l.map(([u, v]) => [X(u), Y(v)])), l = (a, u, v, s, e, w = .5) => L(c, a, X(u), Y(v), X(s), Y(e), w), b = (a, u, v, s, e) => { const x0 = X(s), y0 = Y(v), w = Math.max(.5, X(u) - x0), h = Math.max(.5, Y(e) - y0); (Array.isArray(a) ? V : R)(c, a, x0, y0, w, h); }, O = '#08090b', M = ['#666b75', '#4a4e57', '#343840', '#24272d', '#191b20'], D = ['#50555e', '#363a42', '#24272d', '#17191d'], fine = k > .06;
    if (mount) {
      p(O, [[1055, 105], [1145, 185], [965, 480], [860, 450], [850, 500], [745, 492], [738, 385], [712, 320], [740, 255], [800, 232], [925, 195], [985, 240]]); p(D, [[1062, 130], [1128, 188], [958, 462], [880, 432]]); p(M, [[795, 245], [928, 208], [985, 255], [905, 400], [848, 410], [840, 482], [755, 478], [750, 385]]); if (fine) { l('#8b919c', 1060, 142, 1118, 188); l(O, 1000, 250, 900, 430); p(O, [[1055, 140], [1100, 175], [1045, 245], [1012, 190]]); for (let i = 0; i < 3; i++) l('#8b919c', 885 + i * 18, 420 + i * 10, 905 + i * 18, 385 + i * 10); }
      const r = 68; p(O, Array.from({ length: 12 }, (_, i) => [790 + Math.cos(i * .524) * (r + 10), 318 + Math.sin(i * .524) * (r + 10)])); p(M, Array.from({ length: 12 }, (_, i) => [790 + Math.cos(i * .524) * r, 318 + Math.sin(i * .524) * r])); p(O, Array.from({ length: 10 }, (_, i) => [790 + Math.cos(i * .628) * 34, 312 + Math.sin(i * .628) * 34])); // 헬멧 받침과 접는 축
      p(O, [[590, 530], [775, 530], [730, 675], [545, 675]]); p(D, [[600, 535], [752, 540], [712, 665], [570, 665]]); if (fine) l('#8b919c', 665, 580, 645, 650, .5); // 슬롯이 난 팔
      p(O, [[272, 415], [500, 412], [535, 365], [720, 365], [752, 395], [752, 540], [475, 540], [475, 470], [272, 470]]); p(M, [[282, 424], [508, 422], [542, 375], [712, 375], [742, 402], [742, 530], [485, 530], [485, 460], [282, 460]]); l('#a5aab3', 486, 478, 740, 478); if (fine) { b('#202328', 590, 385, 695, 462); for (let i = 0; i < 4; i++) b('#8b919c', 592, 390 + i * 18, 692, 396 + i * 18); } // 앞뒤로 미는 받침
      p(O, [[800, 800], [870, 810], [855, 650], [885, 640], [830, 620], [795, 660]]);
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
  function small(c, hx, y, t) {
    const th = STOW * (1 - ease(t)), px = hx + 6.5, py = y - .2; L(c, '#0c0d10', hx + 5, y - 1.2, px, py, 1.5); L(c, '#4b4f58', hx + 5, y - 1.4, px, py - .4, .5); c.save(); c.translate(px, py); c.rotate(th); c.translate(-1.5, 3); // 원점: 눈받침의 한가운데, 오른쪽이 앞
    R(c, '#0c0d10', 1.5, -3, 1, 2); R(c, '#4b4f58', 2, -3, .5, 1.5); R(c, '#08090b', 0, -1, 4.5, 2); R(c, '#08090b', 1, -1.5, 2.5, 3.5); R(c, '#3a3e46', .5, -.5, .5, 1); V(c, ['#6a6f79', '#363a42'], 1, -1, .5, 2); V(c, ['#7a7f8a', '#4b4f58', '#2a2d33'], 1.5, -1, 1.5, 2.5); R(c, '#9aa0ac', 1.5, -1, 1.5, .5); R(c, '#17191d', 1.5, .5, 1.5, .5); V(c, ['#5a5f69', '#1d1f24'], 3.5, -1, .5, 2); R(c, '#8fe0c0', 4, -.5, .5, 1); c.restore(); // 눈받침, 디옵터 고리, 몸통, 대물렌즈
  }
  const card = (c, x, y, w, h) => { const k = Math.min((w - 4) / 1060, (h - 6) / 520); pic(c, x + (w - 1060 * k) / 2, y + h / 2 - 78 * k, k, false); };
  function page(c) { // 작전 준비에서 야시경을 고를 때의 큰 그림과 설명
    R(c, '#1b1e27', 322, 146, 298, 166); V(c, ['#465064', '#333b4b', '#252b38'], 323, 147, 138, 164); pic(c, 332, 259, .118); const l = [['보이는 반경', `${KIND.pvs14.r}m`], ['배율', '1배, 한쪽 눈'], ['길이', '114mm'], ['들킴', '늘지 않음']]; T(c, 'AN/PVS-14', 612, 164, '#ffcf6b', 11, 'right'); l.forEach((q, i) => { T(c, q[0], 480, 186 + i * 15, '#a9b0c0', 9); T(c, q[1], 612, 186 + i * 15, '#e8edf2', 9, 'right'); }); ['N으로 내리고 올린다', '둥근 시야 밖은 맨눈 그대로', '밝은 곳에서는 하얗게 뜬다', '소총은 액티브 에이밍만'].forEach((s, i) => T(c, s, 612, 260 + i * 14, '#a9b0c0', 9, 'right'));
  }

  // ---------- 화면 ----------
  let grain = null; function noise() { if (!grain) { grain = document.createElement('canvas'); grain.width = grain.height = 256; const q = grain.getContext('2d'), d = q.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = Math.random(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v > .5 ? 255 : 0; d.data[i + 3] = Math.abs(v - .5) * 130; } q.putImageData(d, 0, 0); } return grain; }
  function gain(cam) { const k = fx(); if (!k) return; const [x, y] = mid(), v = Math.round(150 * k); lc.globalCompositeOperation = 'lighter'; lc.fillStyle = `rgb(${v},${v},${v})`; lc.beginPath(); lc.arc((x - cam) / 2, y / 2, rad() / 2 + 1, 0, TAUN); lc.fill(); } // 동그라미 안의 어두운 빛을 키운다. 아직 못 본 방을 가리는 Raid.fog보다 먼저 부른다
  function screen(c, cam, cy) { // 영상 증폭관의 초록 화면: 빛 번짐, 형광의 초록, 어두울수록 심한 잡티, 둥글고 두꺼운 검은 테두리(사진). 동그라미 밖은 건드리지 않는다
    const q = N(), k = fx(); if (!has() || !q.on || q.t <= .8 || game.mode === 'dead') return; const [x, y] = mid(), r = rad(), lit = Day.on ? Day.here : .5, box = () => c.fillRect(x - r, y - r, r * 2, r * 2); c.save(); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAUN); c.clip();
    if (q.lit < 1) { c.fillStyle = `rgba(0,4,1,${.75 * (1 - q.lit)})`; box(); }
    if (k) {
      c.globalCompositeOperation = 'lighter'; for (const l of G.b.lights) if (!l.sun && !l.sky && l.fl < 2 && l.r > 55 && Math.hypot(l.x - x, l.y - y) < r + 24) { c.globalAlpha = .42 * k; c.drawImage(glowOf([150, 200, 160]), l.x - 24, l.y - 24, 48, 48); } for (const f of G.flashes) { c.globalAlpha = .9 * k; c.drawImage(glowOf([200, 230, 200]), f.x - 60, f.y - 60, 120, 120); } c.globalAlpha = k; c.fillStyle = `rgba(150,170,150,${.05 + .26 * lit * (Day.on ? 1 : .3)})`; box();
      c.globalCompositeOperation = 'color'; c.fillStyle = '#62f284'; box(); c.globalCompositeOperation = 'source-over'; c.imageSmoothingEnabled = false; c.globalAlpha = k * (.2 - .1 * lit); c.drawImage(noise(), x - r - (Math.random() * 30 | 0), y - r - (Math.random() * 30 | 0), 256, 256); c.globalCompositeOperation = 'color'; c.globalAlpha = k; box();
    }
    c.restore(); const u = ease(clamp((q.t - .8) / .2, 0, 1)), R1 = r + 26, g = c.createRadialGradient(x, y, r * .72, x, y, R1), at = v => (v - r * .72) / (R1 - r * .72); for (const [v, o] of [[r * .72, 0], [r * .9, .22], [r - 3, .7], [r, 1], [r + 9, 1], [r + 17, .5], [R1, 0]]) g.addColorStop(at(v), `rgba(3,4,5,${o * u})`); c.fillStyle = g; c.beginPath(); c.arc(x, y, R1, 0, TAUN); c.fill(); c.restore();
  }
  function badge(c) { // 수류탄 표시의 왼쪽: 켜짐과 꺼짐
    if (!has() || Intro.on || game.mode !== 'play' && game.mode !== 'pause') return; const on = N().on, x = VW - 122; R(c, 'rgba(10,12,18,.62)', x, PY - 21, 66, 17); T(c, 'N', x + 5, PY - 8, '#ffcf6b'); card(c, x + 14, PY - 21, 28, 17); T(c, on ? '켬' : '끔', x + 61, PY - 9, on ? '#8fe0a0' : '#8790a3', 9, 'right');
  }
  return { KIND, KEYS, give, toggle, tick, locks, fx, pose, reach, look, sees, clear, pic, small, card, page, gain, screen, badge, get has() { return has(); } };
})();
