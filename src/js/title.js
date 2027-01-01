// 메인 화면: 게임의 그림으로 꾸민 옥상 장면(떠 있는 블랙호크, 줄을 타고 내려오다 멈춰 겨누는 플레이어, 헬기장에서 구조를 기다리는 생존자와 그 가운데 물린 사람, 몰려오는 좀비) 위 오른쪽 하늘에 흰색과 붉은색의 로고 "RESCUE HAS ARRIVED"와 메뉴를 놓는다
const Title = (() => {
  const X0 = 478, LW = 152; // X0: 로고와 메뉴의 왼쪽 끝, LW: 로고의 너비
  const Y0 = 106, STEP = 25, ROWH = 23; // 메뉴 첫 줄의 y, 줄 간격, 줄의 높이. 아래로 좀비가 보이도록 낮게 쌓는다

  // ---------- 로고: 모서리를 깎은 곧은 획. 글꼴에 기대지 않고 선으로 긋는다 ----------
  const GLYPH = { // 0에서 1 사이의 좌표. 한 글자는 이어 긋는 선의 묶음이다
    R: [[[0, 1], [0, 0], [1, 0], [1, .5], [0, .5]], [[.45, .5], [1, 1]]], E: [[[1, 0], [0, 0], [0, 1], [1, 1]], [[0, .5], [.82, .5]]], S: [[[1, 0], [0, 0], [0, .5], [1, .5], [1, 1], [0, 1]]], C: [[[1, 0], [0, 0], [0, 1], [1, 1]]], U: [[[0, 0], [0, 1], [1, 1], [1, 0]]],
    H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, .5], [1, .5]]], A: [[[0, 1], [0, 0], [1, 0], [1, 1]], [[0, .56], [1, .56]]], I: [[[.5, 0], [.5, 1]]], V: [[[0, 0], [.5, 1], [1, 0]]], D: [[[0, 0], [.68, 0], [1, .28], [1, .72], [.68, 1], [0, 1], [0, 0], [0, .12]]]
  };
  function glyph(c, ch, x, y, w, h, s) { // w h: 글자의 크기, s: 획의 굵기
    const k = s * .75, at = ([u, v]) => [x + s / 2 + u * (w - s), y + s / 2 + v * (h - s)];
    for (const line of GLYPH[ch]) {
      const p = line.map(at); c.beginPath(); c.moveTo(...p[0]);
      for (let i = 1; i < p.length - 1; i++) { const [a, b, n] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), ln = Math.hypot(n[0] - b[0], n[1] - b[1]), turn = Math.abs((a[0] - b[0]) * (n[1] - b[1]) - (a[1] - b[1]) * (n[0] - b[0])) / (la * ln || 1); if (turn > .8) { const ka = Math.min(k, la / 2), kn = Math.min(k, ln / 2); c.lineTo(b[0] + (a[0] - b[0]) / la * ka, b[1] + (a[1] - b[1]) / la * ka); c.lineTo(b[0] + (n[0] - b[0]) / ln * kn, b[1] + (n[1] - b[1]) / ln * kn); } else c.lineTo(...b); } // 직각으로 꺾이는 모서리만 깎는다
      c.lineTo(...p[p.length - 1]); c.stroke();
    }
  }
  function word(c, str, y, h, s, gap, space) { // 로고의 너비에 꼭 맞춰 늘어놓는다. I는 좁고 빈칸은 넓다
    const chars = [...str], n = chars.filter(q => q !== ' ' && q !== 'I').length, narrow = chars.filter(q => q === 'I').length, sp = chars.length - n - narrow, w = (LW - narrow * s - sp * space - (chars.length - sp - 1 - sp) * gap) / n; let x = X0;
    chars.forEach((ch, i) => { if (ch === ' ') { x += space; return; } const cw = ch === 'I' ? s : w; glyph(c, ch, x, y, cw, h, s); x += cw + (i + 1 < chars.length && chars[i + 1] !== ' ' ? gap : 0); });
  }
  const RED = '#d92b22', DEEP = '#7c0d10'; // 로고의 붉은색: 밝은 붉은색과 그늘
  function logo(c, y) { // RESCUE는 붉은 두께를 준 흰 글자, HAS ARRIVED는 붉은 띠 위의 흰 글자
    c.save(); c.lineCap = 'square'; c.lineJoin = 'miter'; const big = (col, dx, dy) => { c.strokeStyle = col; c.lineWidth = 6.4; c.save(); c.translate(dx, dy); word(c, 'RESCUE', y, 40, 6.4, 4.2, 0); c.restore(); };
    const band = (dx, dy) => { c.beginPath(); c.moveTo(X0 - 3 + dx, y + 44 + dy); c.lineTo(X0 + LW + 6 + dx, y + 44 + dy); c.lineTo(X0 + LW + 3 + dx, y + 68 + dy); c.lineTo(X0 - 6 + dx, y + 68 + dy); c.closePath(); c.fill(); }; // 끝을 비스듬히 자른 띠
    c.shadowColor = 'rgba(0,0,0,.85)'; c.shadowBlur = 14; c.shadowOffsetY = 6; big(DEEP, 2.6, 3); c.fillStyle = DEEP; band(2.6, 3); c.shadowColor = 'transparent'; c.shadowBlur = c.shadowOffsetY = 0; // 그림자는 맨 밑의 붉은 두께에만 건다
    big('#a51614', 1.9, 2.2); big(RED, 1, 1.2); big('#fff', 0, 0);
    c.fillStyle = RED; band(0, 0); c.fillStyle = 'rgba(255,255,255,.22)'; c.fillRect(X0 - 3, y + 44, LW + 9, .8);
    c.strokeStyle = DEEP; c.lineWidth = 2.7; c.save(); c.translate(.8, 1); word(c, 'HAS ARRIVED', y + 47.5, 17, 2.7, 2.6, 6.5); c.restore(); c.strokeStyle = '#fff'; word(c, 'HAS ARRIVED', y + 47.5, 17, 2.7, 2.6, 6.5); c.restore();
  }

  // ---------- 옥상 장면: 움직이지 않는 바탕(하늘과 옥상)은 한 번만 그려 두고, 사람과 좀비는 몇 장을 미리 그려 돌려 보여 주며, 헬기와 줄과 플레이어만 매번 그린다 ----------
  const Z = 1.4, W = VW / Z, H = 360 / Z, FL = 236, DOORX = 86, MASTX = DOORX + 22, HIGH = 104; // Z: 장면을 키우는 배율, FL: 옥상 바닥, DOORX: 줄이 내려오는 자리, HIGH: 헬기 바퀴의 높이
  const GUN = { laser: 'light', sight: 'dot', fore: 'vert' }, HOLD = 52; // HOLD: 플레이어가 줄에서 멈춰 겨누는 높이(발과 바닥 사이)
  const WAIT = [[16, 5.6, 0, 'pray', 1], [36, 9.3, 1, 'hug', 1, 'arm'], [58, 8.6, 1, 'hug', -1], [112, 2.2, 0, 'hurt', 1, 'leg'], [130, 7.9, 1, 'hug', -1], [150, 6.7, 0, 'hug', -1], [170, 5.2, 1, 'hug', -1, 'neck']]; // 구조를 기다리는 생존자마다의 [자리, 생김새의 씨앗, 섰으면 1, 앉은 자세, 보는 쪽, 물린 곳]
  const HERD = [[4, [40, 9, 33, 17, 1, 28, 12], 227, 32], [2, [26, 10, 4, 39, 22, 15, 31], 237, 32], [0, [2, 14, 25, 0, 8, 37, 5, 24], 214, 32]]; // 몰려오는 좀비의 줄, 뒤에서부터 [뒤로 물러난 정도, 옷차림(ZLOOK의 번호), 맨 앞의 x, 간격]
  const SHOTS = 10, TOP = FL - 62, TALL = 70; // SHOTS: 사람과 좀비를 그려 두는 장수(앞뒤로 오가며 보여 준다), TOP과 TALL: 그 그림이 차지하는 높이
  let stage = null, sign = null, crowd = [], sky0 = null, me = null, t0 = 0, last = -9; if (document.fonts) document.fonts.load('12px G11', '1').then(() => stage = null); // 건물의 동 번호는 글꼴이 오기 전에 그렸으면 다시 그린다
  function rooftop() { // 하늘과 시내, 옥상
    let n = 7331; const r = () => (n = (n * 16807) % 2147483647) / 2147483647, sky = Apt.dusk(700, Day.LOOK.dusk);
    for (let i = 0; i < 30; i++) { const k = i / 30; blob(sky, `rgba(${40 + k * 30 | 0},${28 + k * 20 | 0},${52 + k * 22 | 0},${(.3 * (1 - k)).toFixed(3)})`, 402 + k * k * 46 + (r() - .5) * 8, 176 - k * 128, 4 + k * 20, 3 + k * 9, r); } // 멀리서 오르는 연기
    const c = mk(W + 4, H + 4), b = { lights: [], glow: [] }; c.translate(2, 0); Roof.paint(c, b, { X0: -8, XB: Math.ceil((W + 16) / TS), rooms: [], men: [], core: [] }, r, FL, true, null, 'ward');
    Roof.WARD.duct[1](c, -34, FL - 5, r); Roof.WARD.tower[1](c, 236, FL - 5, r); Roof.WARD.ac[1](c, 330, FL - 5, r); Roof.WARD.vents[1](c, 392, FL - 5, r); Roof.WARD.sock[1](c, 176, FL - 5, r); Roof.pad(c, b, -10, FL, 178);
    for (let i = 0; i < 26; i++) blob(c, i % 3 ? 'rgba(84,14,18,.75)' : 'rgba(52,8,12,.8)', 200 + r() * 250, FL - 1.5 - r() * 4.5, 1 + r() * 7, .5 + r() * .9, r); for (const [x, , , , , bit] of WAIT) if (bit) for (let i = 0; i < 9; i++) blob(c, i % 3 ? 'rgba(104,14,20,.8)' : 'rgba(62,8,14,.85)', x + (r() - .5) * 17, FL - 1.5 - r() * 3, 1 + r() * 4.5, .5 + r() * .8, r); // 핏자국. 물린 사람의 발밑에도 고인다
    V(c, ['#b4b8bc', '#7b8086', '#4a4e54'], -4, FL, W + 10, 6); R(c, '#dfe3e6', -4, FL, W + 10, .8); R(c, 'rgba(8,8,14,.7)', -4, FL + 6, W + 10, 1.5); V(c, ['#5d6168', '#3a3d44', '#1c1e24'], -4, FL + 7.5, W + 10, 16); for (let x = 20; x < W; x += 46) { R(c, 'rgba(8,8,14,.45)', x, FL + 7.5, 1, 16); R(c, 'rgba(255,255,255,.1)', x + 1, FL + 7.5, .5, 16); } for (let i = 0; i < 60; i++) { const x = r() * W, h = 3 + r() * 10; R(c, `rgba(14,12,14,${(.1 + r() * .16).toFixed(3)})`, x, FL + 7.5, .5 + r() * 1.5, h); } // 옥상 끝의 갓돌과 외벽
    return { sky: sky.canvas, deck: c.canvas };
  }
  let lamp = null; // 빛: 반 해상도로 계산해 곱한다. 하늘은 거의 그대로 두고 옥상으로 내려갈수록 어둡다
  function light() {
    const l = document.createElement('canvas').getContext('2d'); l.canvas.width = Math.ceil(W / 2); l.canvas.height = Math.ceil(H / 2);
    const w = l.canvas.width, h = l.canvas.height, spot = (x, y, r, col, a) => { l.globalAlpha = a; l.drawImage(glowOf(col), (x - r) / 2, (y - r) / 2, r, r); l.globalAlpha = 1; }, q = l.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#c9bcd0'); q.addColorStop(.6, '#dccad2'); q.addColorStop(.86, '#a08c9c'); q.addColorStop(1, '#4a4252'); l.fillStyle = q; l.fillRect(0, 0, w, h); l.globalCompositeOperation = 'lighter'; spot(DOORX, FL - 20, 120, [200, 210, 236], .6); spot(300, FL - 26, 150, [255, 160, 110], .32); spot(250, FL - 24, 110, [220, 226, 240], .5);
    return l.canvas;
  }
  const dim = c => { c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(lamp, 0, 0, W, H); c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over'; };
  function compose() { // 바탕: 하늘, 시내, 옥상
    const c = mk(W, H), { sky, deck } = rooftop(); lamp ??= light(); blit(c, sky, -34, 0);
    for (const [x, col] of [[20, [255, 40, 40]], [332, [60, 110, 255]]]) { c.globalAlpha = .4; c.drawImage(glowOf(col), x, 164, 84, 66); c.globalAlpha = 1; } // 멀리 선 경찰차의 빛
    blit(c, deck, -2, 0); Infil.art.coil(c, DOORX, FL, 2); dim(c); const k = cv.width / VW, o = document.createElement('canvas'), g = o.getContext('2d'); o.width = cv.width; o.height = Math.round(GH * k); g.scale(k * Z, k * Z); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c.canvas, 0, 0, W, H); return o; // 화면의 크기로 미리 키워 둔다
  }
  function people(k) { // 사람과 좀비의 k번째 장. 투명한 바탕에 그린 뒤 빛을 곱한다
    const c = mk(W, TALL), keep = game.time, t = k * .17; c.translate(0, -TOP); game.time = 40 + t;
    try {
      for (const [x, seed, up, pose, face, bit] of WAIT) { const f = Raid.waiter(seed, up, pose, face); if (bit) Object.assign(f, { bit: true, known: true, mark: bit, act: up && bit === 'arm' ? 'clutch' : '' }); stamp(c, bake(null, q => Raid.drawMan(q, f)), x, FL - 3, face, 0); }
      for (const [back, looks, x0, gap] of HERD) {
        for (let i = looks.length - 1; i >= 0; i--) { const look = looks[i], id = i * 1.31 + back * 3.7, x = x0 + i * gap + (hash(id) - .5) * 9, z = { kind: 'walker', look, seed: 1.7 + id, x, face: -1, phase: id * 1.3 + Math.sin(t * 1.85 + id) * .22, hurt: {}, cut: {}, wounds: [], headGone: 0, mv: (i + back) % MOVES.walker.length, gait: null, moving: true, dt: undefined, w: 10, h: 34, wa: Math.max(0, Math.min(5, (x0 + 62 - x) / 11)) + Math.sin(t * 1.85 + id * 2) * .5, jolt: 0, vest: '', helm: ZLOOK[look].gear === 'police' ? 'cap' : '', kit: null }; stamp(c, bake(null, q => drawZombie(q, z, t + id)), x, FL - back, -1, 0); }
        if (back) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = `rgba(20,12,28,${.11 * back})`; c.fillRect(x0 - 16, TOP, W, TALL); c.globalCompositeOperation = 'source-over'; } // 뒷줄은 어둡게
      }
    } finally { game.time = keep; }
    const m = mk(W, TALL); blit(m, c.canvas, 0, 0); c.save(); dim(c); c.restore(); c.globalCompositeOperation = 'destination-in'; c.translate(0, TOP); blit(c, m.canvas, 0, 0); return c.canvas;
  }
  // ---------- 헬기와 줄, 레펠하는 플레이어 ----------
  const mixT = (a, b, k) => a + (b - a) * k, ez = k => (k = Math.max(0, Math.min(1, k))) * k * (3 - 2 * k), SLIDE = [.5, 1.5]; // SLIDE: 메인 화면을 열고 나서 내려오기 시작하는 때와 멈추는 때
  const POSE = { // 미끄러질 때는 두 손으로 줄을 잡고, 멈추면 한 손과 두 발로 버티며 소총을 겨눈다
    slide: () => Infil.art.HANG({}, { type: 'rifle', mods: GUN, at: [-4, -17], r: 1.32, back: 1 }, 0),
    aim: () => ({ hip: [-2.4, -14.5], lean: -.06, feet: [[4.4, -1.6], [3.6, -5]], hands: [[6.5, -19.5], [5, -31]], kit: {}, gun: { type: 'rifle', mods: GUN, at: [6.5, -20], r: TILT }, see: .42 })
  }, TILT = .34, HW = 296; // HW: 헬기를 그리는 너비(로터의 오른쪽 끝까지)
  const shade1 = c => { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(44,26,52,.2)'; c.fillRect(-12, 0, W + 24, H); c.globalCompositeOperation = 'source-over'; }; // 해 질 녘의 빛
  const figure = k => { const c = mk(112, 88); Infil.art.put(c, 56, 64, 1, POSE[k]()); c.save(); shade1(c); c.restore(); return c.canvas; };
  const halo = (c, x, y, r, col, a) => { c.globalAlpha = a; c.drawImage(glowOf(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
  function crew(g, hx, hy, dx, t) { // 헬기 승무원 둘: 문가에 앉아 줄을 내려다보는 사람과, 사수 창에서 기관총으로 좀비를 겨누는 도어 거너
    const A = Infil.art, nod = Math.sin(t * .8) * .05, box = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
    box(hx - 40, hy - 51, 38, 30.5, () => A.put(g, dx + 15, hy - 21, -1, { hip: [0, -8.5], lean: .5 + nod, feet: [[6, 0], [-5, 0]], hands: [[7, -14], [5, -7]], crew: 1 }));
    const aim = .3 + Math.sin(t * .6) * .09, px = hx + 24, py = hy - 39, cs = Math.cos(aim), sn = Math.sin(aim), at = (u, v) => [px + cs * u - sn * v, py + sn * u + cs * v], fx = hx + 8.5, fy = hy - 25, w = [hx + 6, hy - 55.5, 17.7, 15.1]; // aim: 총구를 내린 각도. 탐조등과 함께 좌우로 훑는다. (px, py): 창턱의 총 받침
    const grip = at(-7, 1), hold = at(-1, 2), hand = ([x, y]) => { R(g, '#08090b', x - 2, y - 2, 4.5, 4); R(g, '#8d7150', x - 1.5, y - 1.5, 3.5, 3); R(g, '#b3946c', x - 1.5, y - 1.5, 3.5, .5); };
    box(...w, () => A.put(g, fx, fy, 1, { hip: [-4, -9], lean: .22, feet: [[3, 0], [-5, 0]], hands: [[grip[0] - fx, grip[1] - fy], [hold[0] - fx, hold[1] - fy]], crew: 1 }));
    R(g, '#08090b', hx + 5.5, hy - 41, 18.5, 2); R(g, '#6b7078', hx + 6, hy - 40.5, 17.5, .5); R(g, '#08090b', px - 2, py, 5, 5); V(g, ['#6b7078', '#33373d'], px - 1.5, py, 4, 4.5); // 창턱과 총 받침
    { const [x, y] = at(1, 2.5); R(g, '#08090b', x - .5, y - .5, 7, 7); V(g, ['#7b8160', '#4f553d', '#33382a'], x, y, 6, 6); R(g, '#a2a885', x, y, 6, .5); R(g, '#2a2e22', x + 2, y + 2, 2, 1); } // 탄통
    g.save(); g.translate(px, py); g.rotate(aim); const bar = (col, x, y, a, b) => { R(g, '#08090b', x - .5, y - .5, a + 1, b + 1); V(g, col, x, y, a, b); }, M = ['#8a9097', '#4d5259', '#25282d'];
    bar(M, 8, -1.5, 15, 1.5); bar(M, 21.5, -2, 3, 2.5); bar(M, 9, .8, 8, 1); bar(M, -6, -3, 14.5, 4.5); R(g, '#aab0b6', -5, -3, 9, .5); R(g, '#c9a24a', 0, -.5, 4, 1.5); bar(M, 17, -4, 1, 2.5); bar(M, -3, -4.2, 2, 1); bar(['#4b4f55', '#1d2024'], -9, -2.5, 3, 1); bar(['#4b4f55', '#1d2024'], -9, .5, 3, 1); bar(['#4b4f55', '#1d2024'], -9.5, -2.5, 1, 4); g.restore(); // 기관총: 총몸, 총열, 가스관, 탄띠, 뒤의 두 손잡이
    L(g, '#08090b', hx + 9, hy - 42.5, ...at(-9, .5), 4.5); L(g, '#99a17c', hx + 9, hy - 42.5, ...at(-9, .5), 3.5); L(g, '#6c7458', hx + 9, hy - 41.6, ...at(-9, 1.4), 1.2); hand(at(-9, .5)); // 손잡이를 쥔 팔
  }
  function fly(c, t, s) { // c는 장면의 좌표. t: 시각, s: 메인 화면을 연 뒤의 시간
    const A = Infil.art, ox = Math.sin(t * 1.1) * 1.8 + Math.sin(t * .47) * 1.4, oy = Math.sin(t * 1.7) * 1.7, roll = Math.sin(t * .9) * .011, hx = MASTX, hy = FL - HIGH, dx = hx - 22, top = hy - 45, sway = Math.sin(t * 1.25) * 2.6 + Math.sin(t * 2.9) * .7;
    const g = sky0 ??= mk(HW + 12, 152); g.setTransform(HD, 0, 0, HD, 0, 0); g.clearRect(0, 0, HW + 12, 152); g.translate(12, 0); Hawk.draw(g, hx, hy, { face: 1, spin: 1, t, door: 1, gun: false }); crew(g, hx, hy, dx, t); A.davit(g, dx, top); shade1(g);
    c.save(); c.translate(hx + ox, hy - 40 + oy); c.rotate(roll); c.translate(-hx, 40 - hy); // 기체는 제자리에서 천천히 흔들린다
    const sw = Math.sin(t * .6) * 26; c.fillStyle = 'rgba(226,234,255,.07)'; c.beginPath(); c.moveTo(hx + 44, hy - 12); c.lineTo(hx + 50, hy - 12); c.lineTo(DOORX + 86 + sw, FL - oy); c.lineTo(DOORX - 62 + sw, FL - oy); c.closePath(); c.fill(); // 옥상을 훑는 탐조등
    c.drawImage(g.canvas, -12, 0, HW + 12, 152); halo(c, hx + 96, hy - 24, 15 + Math.sin(t * 3) * .8, [255, 244, 214], .7); if (t * 1.1 % 1 < .14) halo(c, hx - 24 - 46, hy - 24, 13, [255, 70, 60], .5); c.restore();
    const X0r = dx + ox, Y0r = top + oy, Y1 = FL - 1, span = Y1 - Y0r, rope = (y, b) => { const k = (y - Y0r) / span; return mixT(X0r, DOORX, k) + Math.sin(k * 3.14) * b; }; // 줄의 위는 헬기를 따라 움직이고 아래는 옥상에 놓여 있다
    const down = (s - SLIDE[0]) / (SLIDE[1] - SLIDE[0]), y = s < SLIDE[0] ? hy - 21 + oy : mixT(hy - 21 + oy, FL - HOLD + Math.sin(t * 1.9) * .9, 1 - (1 - Math.max(0, Math.min(1, down))) ** 2.2), b = sway * ez(down) + 1;
    A.rope(c, X0r, Y0r, DOORX, Y1, b); const aim = down > 1.15, kit = me ??= { slide: figure('slide'), aim: figure('aim') }, px = rope(y - 20, b) - 5;
    c.save(); c.beginPath(); c.rect(-9, -9, W + 18, FL + 11); c.clip(); c.translate(px, y); c.rotate((rope(y - 34, b) - rope(y - 6, b)) / 28 * .8 + (aim ? Math.sin(t * 1.25 + .8) * .02 : 0)); c.drawImage(aim ? kit.aim : kit.slide, -56, -64, 112, 88);
    if (aim) { c.translate(6.5, -20); c.rotate(TILT); const n = 22, e = 190, a = Math.min(1, (down - 1.15) * 4), p = c.createLinearGradient(n, 0, e, 0); p.addColorStop(0, `rgba(240,244,255,${.3 * a})`); p.addColorStop(1, 'rgba(240,244,255,0)'); c.fillStyle = p; c.beginPath(); c.moveTo(n, -1); c.lineTo(e, -30); c.lineTo(e, 30); c.lineTo(n, 1); c.closePath(); c.fill(); halo(c, n, 0, 7, [240, 244, 255], .8 * a); } c.restore(); // 총에 단 조명
  }
  function dust(c, t) { c.fillStyle = '#d8c0b0'; for (let i = 0; i < 26; i++) { const u = (t * .85 + i * .137) % 1, d = i % 2 ? 1 : -1; c.globalAlpha = .19 * (1 - u) * Math.min(1, u * 6); c.beginPath(); c.arc(DOORX + d * (8 + u * (100 + hash(i) * 80)), FL - 2 - u * (5 + hash(i + 9) * 15), 3 + u * 11, 0, 7); c.fill(); } c.globalAlpha = 1; } // 하강풍에 쓸리는 먼지

  function draw(c) {
    const t = game.time; if (t - last > .5 || t < last) t0 = t; last = t; stage ??= compose(); if (crowd.length < SHOTS) crowd.push(people(crowd.length)); const n0 = Math.floor(t / .1) % (SHOTS * 2 - 2), k0 = Math.min(crowd.length - 1, n0 < SHOTS ? n0 : SHOTS * 2 - 2 - n0);
    R(c, '#0b0908', 0, 0, VW, GH); c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'low'; c.drawImage(stage, 0, 0, VW, GH); c.scale(Z, Z); fly(c, t, t - t0); c.drawImage(crowd[k0], 0, TOP, W, TALL); dust(c, t); c.restore();
    // 로고와 메뉴가 놓이는 오른쪽 하늘을 어둡게. 아래의 좀비는 가리지 않는다
    for (let i = 0; i < 3; i++) { const y = [0, 215, 285][i], b = [215, 285, 285][i]; if (b <= y) continue; const g = c.createLinearGradient(400, 0, VW, 0); g.addColorStop(0, 'rgba(8,6,14,0)'); g.addColorStop(.4, 'rgba(8,6,14,.5)'); g.addColorStop(1, 'rgba(8,6,14,.68)'); c.fillStyle = g; if (!i) c.fillRect(400, 0, VW - 400, b); else for (let k = 0; k < 14; k++) { c.globalAlpha = 1 - (k + .5) / 14; c.fillRect(400, y + k * 5, VW - 400, 5); } c.globalAlpha = 1; }
    if (!sign) { const k = cv.width / VW; sign = document.createElement('canvas'); sign.width = Math.round(VW * k); sign.height = Math.round(110 * k); const g = sign.getContext('2d'); g.scale(k, k); logo(g, 16); } c.drawImage(sign, 0, 0, VW, 110); T(c, "You can't save everyone", X0, 100, '#e4ded8', 9);
    const n = store.get('raids', { n: 0, saved: 0 }); if (n.n) T(c, `지금까지 작전 ${n.n}번, 구조 ${n.saved || 0}명`, 10, 353, '#e8e6f4', 11);
  }  const logoAt = (c, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); c.translate(-X0 - LW / 2, -36); logo(c, 0); c.restore(); }; // 로고만 그린다. x, y: 가운데, k: 배율(인트로의 끝)
  return { draw, logoAt, X0, Y0, STEP, ROWH };
})();
