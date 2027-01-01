// 메인 화면: 게임의 그림으로 꾸민 옥상 장면(블랙호크, 줄에 매달린 동료, 헬기장에서 구조를 기다리는 생존자, 겨누는 플레이어, 다가오는 좀비) 위 오른쪽 하늘에 흰색과 붉은색의 로고 "RESCUE HAS ARRIVED"와 메뉴를 놓는다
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

  // ---------- 옥상 장면: 움직이지 않는 그림 한 장이다. 처음에 한 번만 그려 두고 그대로 옮겨 찍는다 ----------
  const Z = 1.4, W = VW / Z, H = 360 / Z, FL = 236, DOORX = 86, MASTX = DOORX + 22, HIGH = 104, ME = 212, NEAR = 292; // Z: 장면을 키우는 배율, FL: 옥상 바닥, DOORX: 줄이 내려오는 자리, HIGH: 헬기 바퀴의 높이, ME: 플레이어의 자리, NEAR: 맨 앞 좀비의 자리 기준
  const SK = [['#f6cba8', '#dba07b', '#a36a4c'], ['#e8b48e', '#c08560', '#875038']], CREW = [{ hat: 'helmet', mask: true, bare: false, sk: SK[0], hair: '#2a201c', vest: ['#6a6a58', '#4c4c3e', '#2e2e25'], band: ['#e0584a', '#a82e28', '#651916'] }, { hat: 'cap', mask: false, bare: true, sk: SK[1], hair: '#1d1716', vest: ['#4c5668', '#353d4d', '#20252f'], band: ['#6fa8f0', '#3a6cb8', '#1f3f74'] }]; // 동료 둘: 레드팀과 블루팀
  const GUN = { laser: 'light', sight: 'dot', fore: 'vert' }, ROPEY = 46, WAIT = [[62, 3.4, 1, 'hug', 1], [128, 7.9, 1, 'hug', -1], [147, 5.6, 0, 'pray', -1], [165, 2.2, 0, 'hug', -1]]; // ROPEY: 줄에 매달린 동료의 발이 바닥에서 떨어진 높이, WAIT: 생존자마다의 [자리, 생김새의 씨앗, 섰으면 1, 앉은 자세, 보는 쪽]
  const HERD = [2, 14, 25, 0, 8, 37, 5]; // 다가오는 좀비의 옷차림(ZLOOK의 번호), 앞에서부터
  let stage = null, sign = null; if (document.fonts) document.fonts.load('12px G11', '1').then(() => stage = null); // 건물의 동 번호는 글꼴이 오기 전에 그렸으면 다시 그린다
  const SOLDIER = o => ({ crouch: 0, phase: 0, amp: 0, run: false, sprint: false, ready: 0, aim: 0, gun: 'rifle', model: 'rifle', back: [], swap: 0, semi: false, mods: GUN, low: 3, slide: 0, time: 0, focus: 0, hip: 0, one: 0, alt: 0, load: 0, sw: 0, rec: 0, shove: 0, rack: false, act: null, actK: 0, mag: false, magN: 30, oldN: 0, inGun: true, mem: {}, ...o });
  function rooftop() { // 하늘과 시내, 옥상
    let n = 7331; const r = () => (n = (n * 16807) % 2147483647) / 2147483647, sky = Apt.dusk(700, Day.LOOK.dusk);
    for (let i = 0; i < 30; i++) { const k = i / 30; blob(sky, `rgba(${40 + k * 30 | 0},${28 + k * 20 | 0},${52 + k * 22 | 0},${(.3 * (1 - k)).toFixed(3)})`, 402 + k * k * 46 + (r() - .5) * 8, 176 - k * 128, 4 + k * 20, 3 + k * 9, r); } // 멀리서 오르는 연기
    const c = mk(W + 4, H + 4), b = { lights: [], glow: [] }; c.translate(2, 0); Roof.paint(c, b, { X0: -8, XB: Math.ceil((W + 16) / TS), rooms: [], men: [], core: [] }, r, FL, true, null, 'ward');
    Roof.WARD.duct[1](c, -34, FL - 5, r); Roof.WARD.tower[1](c, 236, FL - 5, r); Roof.WARD.ac[1](c, 330, FL - 5, r); Roof.WARD.vents[1](c, 392, FL - 5, r); Roof.WARD.sock[1](c, 176, FL - 5, r); Roof.pad(c, b, -10, FL, 178);
    for (let i = 0; i < 26; i++) blob(c, i % 3 ? 'rgba(84,14,18,.75)' : 'rgba(52,8,12,.8)', 262 + r() * 190, FL - 1.5 - r() * 4.5, 1 + r() * 7, .5 + r() * .9, r); for (let i = 0; i < 9; i++) R(c, '#e0b050', ME - 12 + r() * 26, FL - 1.5 - r() * 3, 2, 1); // 핏자국과 탄피
    V(c, ['#b4b8bc', '#7b8086', '#4a4e54'], -4, FL, W + 10, 6); R(c, '#dfe3e6', -4, FL, W + 10, .8); R(c, 'rgba(8,8,14,.7)', -4, FL + 6, W + 10, 1.5); V(c, ['#5d6168', '#3a3d44', '#1c1e24'], -4, FL + 7.5, W + 10, 16); for (let x = 20; x < W; x += 46) { R(c, 'rgba(8,8,14,.45)', x, FL + 7.5, 1, 16); R(c, 'rgba(255,255,255,.1)', x + 1, FL + 7.5, .5, 16); } for (let i = 0; i < 60; i++) { const x = r() * W, h = 3 + r() * 10; R(c, `rgba(14,12,14,${(.1 + r() * .16).toFixed(3)})`, x, FL + 7.5, .5 + r() * 1.5, h); } // 옥상 끝의 갓돌과 외벽
    return { sky: sky.canvas, deck: c.canvas };
  }
  function compose() {
    const g = mk(W, H), c = g, { sky, deck } = rooftop(), hx = MASTX, hy = FL - HIGH, dx = hx - 22, top = hy - 49, A = Infil.art;
    blit(c, sky, -34, 0);
    for (const [x, col] of [[20, [255, 40, 40]], [332, [60, 110, 255]]]) { c.globalAlpha = .4; c.drawImage(glowOf(col), x, 164, 84, 66); c.globalAlpha = 1; } // 멀리 선 경찰차의 빛
    blit(c, deck, -2, 0);
    for (const [x, seed, up, pose, face] of WAIT) { const f = Raid.waiter(seed, up, pose, face); stamp(c, bake(null, q => Raid.drawMan(q, f)), x, FL - 3, face, 0); } // 헬기장에서 구조를 기다리는 생존자
    Hawk.draw(c, hx, hy, { face: 1, spin: 1, t: .2, door: 1 });
    c.save(); c.beginPath(); c.rect(hx - 40, hy - 51, 38, 30.5); c.clip(); A.put(c, dx + 15, hy - 21, -1, { hip: [0, -8.5], lean: .5, feet: [[6, 0], [-5, 0]], hands: [[7, -14], [5, -7]], crew: 1 }); c.restore(); // 문가의 승무원
    A.davit(c, dx, top + 4); A.rope(c, dx, top + 4, dx, FL - 1, 0); A.coil(c, dx, FL, 2); // 줄은 한 가닥
    A.put(c, dx - 5, FL - ROPEY, 1, A.HANG(CREW[0], { type: 'rifle', mods: GUN, at: [-4, -17], r: 1.32, back: 1 }, 0)); // 줄에 매달린 동료
    outlined(c, 34, FL, -1, 0, q => drawPlayer(q, SOLDIER({ kit: CREW[1], crouch: 1 }))); // 먼저 내려 왼쪽을 지키는 동료
    for (let i = 0; i < 26; i++) { const u = (.96 + i * .137) % 1, d = i % 2 ? 1 : -1; c.save(); c.globalAlpha = .2 * (1 - u) * Math.min(1, u * 6); c.fillStyle = '#d8c0b0'; c.beginPath(); c.arc(DOORX + d * (8 + u * (90 + hash(i) * 70)), FL - 2 - u * (5 + hash(i + 9) * 15), 3 + u * 11, 0, 7); c.fill(); c.restore(); } // 하강풍에 쓸리는 먼지
    for (let i = HERD.length - 1; i >= 0; i--) { const look = HERD[i], x = NEAR + 26 + i * 25, z = { kind: 'walker', look, seed: 1.7 + i * 1.31, x, face: -1, phase: i * 1.7, hurt: {}, cut: {}, wounds: [], headGone: 0, mv: i % MOVES.walker.length, gait: null, moving: true, dt: undefined, w: 10, h: 34, wa: Math.max(0, Math.min(5, (NEAR + 60 - x) / 9)), jolt: 0, vest: '', helm: ZLOOK[look].gear === 'police' ? 'cap' : '', kit: null }; stamp(c, bake(null, q => drawZombie(q, z, i * .7)), x, FL, -1, 0); } // 오른쪽에서 다가오는 좀비
    outlined(c, ME, FL, 1, 0, q => drawPlayer(q, SOLDIER({ aim: -.01, focus: 1 }))); // 좀비를 겨눈 플레이어
    // 빛: 반 해상도로 계산해 곱한다. 하늘은 거의 그대로 두고 옥상으로 내려갈수록 어둡다
    const l = document.createElement('canvas').getContext('2d'); l.canvas.width = Math.ceil(W / 2); l.canvas.height = Math.ceil(H / 2);
    const w = l.canvas.width, h = l.canvas.height, spot = (x, y, r, col, a) => { l.globalAlpha = a; l.drawImage(glowOf(col), (x - r) / 2, (y - r) / 2, r, r); l.globalAlpha = 1; }, q = l.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#c9bcd0'); q.addColorStop(.6, '#dccad2'); q.addColorStop(.86, '#a08c9c'); q.addColorStop(1, '#4a4252'); l.fillStyle = q; l.fillRect(0, 0, w, h); l.globalCompositeOperation = 'lighter'; spot(DOORX, FL - 20, 120, [200, 210, 236], .6); spot(ME + 6, FL - 22, 70, [150, 140, 150], .5); spot(300, FL - 26, 150, [255, 160, 110], .32); spot(ME + 110, FL - 24, 96, [220, 226, 240], .42);
    c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(l.canvas, 0, 0, W, H); c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over';
    // 스스로 빛나는 것: 헬기의 탐조등, 총의 조명
    P(c, 'rgba(226,234,255,.07)', [[hx + 44, hy - 12], [hx + 50, hy - 12], [DOORX + 78, FL], [DOORX - 66, FL]]); const halo = (x, y, r, col, a) => { c.globalAlpha = a; c.drawImage(glowOf(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; }; halo(hx + 96, hy - 24, 15, [255, 244, 214], .7); halo(hx - 24, hy - 30, 7, [255, 70, 60], .6);
    const mx = ME + 31, my = FL - 24, p = c.createLinearGradient(mx, 0, mx + 190, 0); p.addColorStop(0, 'rgba(240,244,255,.3)'); p.addColorStop(1, 'rgba(240,244,255,0)'); c.fillStyle = p; c.beginPath(); c.moveTo(mx - 2, my); c.lineTo(mx + 190, my - 34); c.lineTo(mx + 190, my + 23); c.closePath(); c.fill(); halo(mx - 2, my, 7, [240, 244, 255], .8);
    return g.canvas;
  }

  function draw(c) {
    stage ??= compose(); R(c, '#0b0908', 0, 0, VW, GH); c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(stage, 0, 0, VW, GH); c.restore();
    // 로고와 메뉴가 놓이는 오른쪽 하늘을 어둡게. 아래의 좀비는 가리지 않는다
    for (let i = 0; i < 3; i++) { const y = [0, 215, 285][i], b = [215, 285, 285][i]; if (b <= y) continue; const g = c.createLinearGradient(400, 0, VW, 0); g.addColorStop(0, 'rgba(8,6,14,0)'); g.addColorStop(.4, 'rgba(8,6,14,.5)'); g.addColorStop(1, 'rgba(8,6,14,.68)'); c.fillStyle = g; if (!i) c.fillRect(400, 0, VW - 400, b); else for (let k = 0; k < 14; k++) { c.globalAlpha = 1 - (k + .5) / 14; c.fillRect(400, y + k * 5, VW - 400, 5); } c.globalAlpha = 1; }
    if (!sign) { const k = cv.width / VW; sign = document.createElement('canvas'); sign.width = Math.round(VW * k); sign.height = Math.round(110 * k); const g = sign.getContext('2d'); g.scale(k, k); logo(g, 16); } c.drawImage(sign, 0, 0, VW, 110); T(c, "You can't save everyone", X0, 100, '#e4ded8', 9);
    const n = store.get('raids', { n: 0, saved: 0 }); if (n.n) T(c, `지금까지 작전 ${n.n}번, 구조 ${n.saved || 0}명`, 10, 353, '#e8e6f4', 11);
  }  const logoAt = (c, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); c.translate(-X0 - LW / 2, -36); logo(c, 0); c.restore(); }; // 로고만 그린다. x, y: 가운데, k: 배율(인트로의 끝)
  return { draw, logoAt, X0, Y0, STEP, ROWH };
})();
