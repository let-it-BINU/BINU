// 메인 화면: 게임의 그림으로 꾸민 옥상 장면(떠 있는 블랙호크, 줄을 타고 내려오는 플레이어, 사격하는 도어 거너, 헬기장에서 구조를 기다리는 생존자와 그 가운데 물린 사람, 오른쪽에서 걸어오다 쓰러지는 좀비) 위 오른쪽 하늘에 흰색과 붉은색의 로고 "RESCUE HAS ARRIVED"와 메뉴를 놓는다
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

  // ---------- 옥상 장면: 움직이지 않는 바탕(하늘과 옥상)은 한 번만 그려 두고, 생존자와 좀비의 걸음은 몇 장을 미리 그려 돌려 보여 주며, 헬기와 줄과 플레이어만 매번 그린다 ----------
  const Z = 1.4, W = VW / Z, H = 360 / Z, FL = 236, DOORX = 86, MASTX = DOORX + 22, HIGH = 104; // Z: 장면을 키우는 배율, FL: 옥상 바닥, DOORX: 줄이 내려오는 자리, HIGH: 헬기 바퀴의 높이
  const GUN = { laser: 'light', sight: 'dot', fore: 'vert' }, HOLD = 52; // HOLD: 플레이어가 줄에서 멈추는 높이(발과 바닥 사이)
  const WAIT = [[16, 5.6, 0, 'pray', 1], [36, 9.3, 1, 'hug', 1, 'arm'], [58, 8.6, 1, 'hug', -1], [112, 2.2, 0, 'hurt', 1, 'leg'], [130, 7.9, 1, 'hug', -1], [150, 6.7, 0, 'hug', -1], [170, 5.2, 1, 'hug', -1, 'neck']]; // 구조를 기다리는 생존자마다의 [자리, 생김새의 씨앗, 섰으면 1, 앉은 자세, 보는 쪽, 물린 곳]
  const HERD = { most: 8, gap: [1, 1.7], line: [255, 350], safe: 215 }; // 몰려오는 좀비: most 한꺼번에 서 있는 수, gap 새로 나타나는 간격(초), line 도어 거너가 쏘기 시작하는 자리(좀비마다 이 사이에서 다르다), safe 여기에 가까워지면 쉬지 않고 겨눈 대로 쏜다
  const SHOTS = 10, TOP = FL - 62, TALL = 70; // SHOTS: 생존자를 그려 두는 장수(앞뒤로 오가며 보여 준다), TOP과 TALL: 그 그림이 차지하는 높이
  let stage = null, clean = null, sign = null, crowd = [], sky0 = null, me = null, t0 = 0, last = -9; if (document.fonts) document.fonts.load('12px G11', '1').then(() => stage = null); // 건물의 동 번호는 글꼴이 오기 전에 그렸으면 다시 그린다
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
  const UP = 4, GROUND = FL + UP, CUT = 130; // CUT: 이 위는 하늘뿐이라 빛을 미리 곱해 두고, 아래만 매번 곱한다
  // UP: 좀비의 세계는 바닥이 타일의 줄(16의 배수)에 오도록 장면보다 4 내려가 있다
  function compose() { // 바탕: 하늘과 시내는 화면의 크기로 미리 키워 두고, 옥상은 피가 묻을 수 있게 게임의 배경처럼 따로 둔다
    const c = mk(W, H), { sky, deck } = rooftop(); lamp ??= light(); blit(c, sky, -34, 0);
    for (const [x, col] of [[20, [255, 40, 40]], [332, [60, 110, 255]]]) { c.globalAlpha = .4; c.drawImage(glowOf(col), x, 164, 84, 66); c.globalAlpha = 1; } // 멀리 선 경찰차의 빛
    clean = mk(W + 8, H + 8); blit(clean, deck, -2, UP); Infil.art.coil(clean, DOORX, GROUND, 2); S = null;
    const k = cv.width / VW, o = document.createElement('canvas'), g = o.getContext('2d'); o.width = cv.width; o.height = Math.round(GH * k); g.scale(k * Z, k * Z); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c.canvas, 0, 0, W, H); g.beginPath(); g.rect(0, 0, W, CUT); g.clip(); g.globalCompositeOperation = 'multiply'; g.drawImage(lamp, 0, 0, W, H); return o;
  }
  function people(k) { // 생존자의 k번째 장. 투명한 바탕에 그린다
    const c = mk(W, TALL), keep = game.time, t = k * .17; c.translate(0, -TOP); game.time = 40 + t;
    try {
      for (const [x, seed, up, pose, face, bit] of WAIT) { const f = Raid.waiter(seed, up, pose, face); if (bit) Object.assign(f, { bit: true, known: true, mark: bit, act: up && bit === 'arm' ? 'clutch' : '' }); stamp(c, bake(null, q => Raid.drawMan(q, f)), x, FL - 3, face, 0); }
    } finally { game.time = keep; }
return c.canvas;
  }
  // ---------- 헬기와 줄, 레펠하는 플레이어 ----------
  const mixT = (a, b, k) => a + (b - a) * k, ez = k => (k = Math.max(0, Math.min(1, k))) * k * (3 - 2 * k), SLIDE = [.5, 1.5]; // SLIDE: 메인 화면을 열고 나서 내려오기 시작하는 때와 멈추는 때
  const HW = 296; // HW: 헬기를 그리는 너비(로터의 오른쪽 끝까지)
  const shade1 = c => { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(44,26,52,.2)'; c.fillRect(-12, 0, W + 24, H); c.globalCompositeOperation = 'source-over'; }; // 해 질 녘의 빛
  const figure = () => { const c = mk(112, 88); Infil.art.put(c, 56, 64, 1, Infil.art.HANG({}, { type: 'rifle', mods: GUN, at: [-4, -17], r: 1.32, back: 1 }, 0)); c.save(); shade1(c); c.restore(); return c.canvas; }; // 플레이어: 총은 등에 메고 두 손과 두 발로 줄을 잡는다
  const halo = (c, x, y, r, col, a) => { c.globalAlpha = a; c.drawImage(glowOf(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
  // ---------- 몰려오는 좀비와 도어 거너의 사격 ----------
  // 메인 화면만의 작은 세계(S.G)를 두고, 움직이고 그리는 동안 게임의 G와 바꿔 끼운다. 그래서 걷기, 상처, 떨어져 나가는 살점, 쓰러지는 몸, 핏자국이 모두 게임의 함수(zombie, damage, effects, drawLiving, drawCorpse) 그대로다
  const GUNX = 24, GUNY = -39, BARREL = 25, MG = { dmg: CALDMG['7.62'], pen: [4, .85], keep: .72, rpm: 650, spread: .02 }, WASH = [1, .1]; // GUNX, GUNY: 로터 축과 바퀴에서 잰 총 받침의 자리, BARREL: 받침에서 총구까지, MG: 격리거점 방어의 M240B와 같은 값, WASH: 몇 초마다 얼마씩 핏자국과 시체를 지우는지. 켜 둔 채로 오래 두어도 쌓이지 않는다
  let S = null; const any = (a, b) => a + Math.random() * (b - a), drift = t => [Math.sin(t * 1.1) * 1.8 + Math.sin(t * .47) * 1.4, Math.sin(t * 1.7) * 1.7]; // drift: 떠 있는 헬기의 흔들림
  function within(fn) { const g = G, v = Snd.gate; G = S.G; Snd.gate = 0; try { return fn(); } finally { G = g; Snd.gate = v; } } // 소리는 내지 않는다
  const comer = x => { const z = addZ('walker', x, GROUND); z.awake = true; z.ground = true; z.line = any(...HERD.line); };
  function reset() {
    const w = 32, rows = 16, t = new Array(w * rows).fill(0), img = mk(W + 8, H + 8); t.fill(1, 15 * w); blit(img, clean.canvas, 0, 0);
    S = { aim: .7, tgt: null, left: 0, wait: 1.2, next: 0, kick: 0, spawn: 1, wash: WASH[0], spot: [320, FL - 18], G: { st: { id: 'title', theme: 'apt' }, b: { w, rows, t, floor: GROUND, boards: [], barrels: [], targets: [], lights: [], doors: [], cps: [], signs: [], props: [], events: [] }, W: w * TS, H: rows * TS, cam: 0, camY: 0, shake: 0, img: img.canvas, z: [], folk: [], vics: [], corpses: [], items: [], parts: [], cases: [], tracers: [], flashes: [], gibs: [], pools: [], drips: [], guns: [], stash: [], t: 0, stat: { shots: 0, hits: 0, heads: 0, kills: 0 }, p: { x: 120, y: GROUND, face: 1, crouch: 0, w: 10, h: 32, hp: 100, vx: 0, vy: 0, ground: true } } };
    within(() => { for (let i = 0; i < HERD.most - 1; i++) comer(300 + i * 24 + any(-5, 5)); });
  }
  function shot(x0, y0, a) { // 한 발. 살을 뚫고 뒤의 좀비까지 간다(defend.js의 shootRay와 같은 셈). 7.62mm라 상처는 Mk.14와 같다
    const ca = Math.cos(a), sa = Math.sin(a), seen = new Set(); let x = x0, y = y0, dmg = MG.dmg, n = 0;
    for (let i = 0; i < 520; i += 2) {
      x = x0 + ca * i; y = y0 + sa * i; if (x > G.W - 20) break; if (tile(x, y) === 1) { for (let k = 0; k < 3; k++) part(x, GROUND - 1, rand(-60, 60), rand(-90, 10), .3, '#ffd98c', 1, 300); for (let k = 0; k < 4; k++) part(x + rand(-2, 2), GROUND - 1, rand(-14, 14), rand(-34, -8), rand(.3, .8), 'rgba(196,188,192,.35)', rand(1, 2.5), 10); stain('rgba(14,12,16,.7)', x - .5, GROUND, 1.5, 1); break; }
      const z = G.z.find(q => !seen.has(q) && zone(q, x, y)); if (!z) continue; seen.add(z); const zn = zone(z, x, y), pt = hitPart(z, zn, y), head = zn === 'head';
      wound(z, pt, y, 'mk14', 1); bleed(z, x, y, ca, 'mk14'); splash(x + ca * 12, y, 1, .9, Math.random() < .5 ? 'streak' : ''); damage(z, dmg * (head ? 3 : 1), ca, head, { [pt]: dmg }, 'mk14'); if (++n >= MG.pen[0] || Math.random() > MG.pen[1]) break; dmg *= MG.keep;
    }
    return [x, y];
  }
  const tick = (dt, t) => S && within(() => {
    const [ox, oy] = drift(t), gx = MASTX + GUNX + ox, gy = FL - HIGH + GUNY + oy + UP; G.t += dt;
    if ((S.spawn -= dt) <= 0) { S.spawn = any(...HERD.gap); if (G.z.length < HERD.most) comer(W + 18); }
    for (const z of [...G.z]) zombie(z, dt);
    const first = [...G.z].sort((a, b) => a.x - b.x)[0]; if (S.tgt && S.tgt.hp <= 0) { S.tgt = null; S.left = Math.min(S.left, 2); } if (first && (!S.tgt || first.x < HERD.safe + 30)) { if (S.tgt !== first) S.high = Math.random() < .25 ? 30 : any(15, 24); S.tgt = first; } // 가장 앞선 좀비를 노린다. 머리를 노린 총알은 몸이 기울면 계속 빗나갈 수 있어, 가까워지면(near) 몸통을 쏜다
    const g = S.tgt, near = g && g.x < HERD.safe + 30; if (g) S.spot = [g.x - 1, GROUND - (g.crawl ? 7 : near ? 18 : S.high)]; const want = Math.atan2(S.spot[1] - gy, S.spot[0] - gx); S.aim += (want - S.aim) * Math.min(1, dt * 9); S.kick -= dt; S.wait -= dt; S.next -= dt;
    if (g && S.left <= 0 && (near || S.wait <= 0 && g.x < g.line && Math.abs(want - S.aim) < .05)) S.left = 4 + (Math.random() * 5 | 0);
    if (S.left > 0 && S.next <= 0) {
      S.next = 60 / MG.rpm; S.left--; S.kick = .045; if (S.left <= 0) S.wait = any(.3, .8); const a = S.aim, mx = gx + Math.cos(a) * BARREL, my = gy + Math.sin(a) * BARREL, [x1, y1] = shot(mx, my, a + (Math.random() + Math.random() - 1) * MG.spread * (near ? .3 : 1));
      G.flashes.push({ x: mx, y: my, a, t: .05, big: any(.9, 1.25), mg: any(.6, 1.2) }); G.tracers.push({ x0: mx, y0: my, x1, y1, t: .05 }); G.cases.push({ x: gx + 2, y: gy + 2, vx: rand(-45, 5), vy: rand(10, 60), r: rand(0, 3), t: 5, type: 'rifle', cal: '7.62' }); part(gx + 4, gy, rand(15, 70), rand(-70, -10), .7, pickOf(['#7c828d', '#c9ced8']), 1, 420);
    }
    effects(dt); if (G.cases.length > 60) G.cases.shift();
    if ((S.wash -= dt) <= 0) { S.wash = WASH[0]; const c = G.img.getContext('2d'); c.globalAlpha = WASH[1]; blit(c, clean.canvas, 0, 0); c.globalAlpha = 1; }
  });
  function horde(c) { // 좀비, 시체, 살점, 탄피, 피. 게임의 drawWorld와 같은 차례
    drySoon(); Pace.turn(); for (const z of G.corpses) drawCorpse(c, z); for (const z of G.z) drawLiving(c, z);
    for (const q of G.gibs) { c.save(); c.translate(hq(q.x), hq(q.y)); c.rotate(q.r); blit(c, q.img, -20, -20); c.restore(); }
    for (const q of G.cases) { c.save(); c.translate(q.x, q.y); if (!q.rest) c.rotate(q.r); R(c, '#f0c765', -1, -.5, 2.5, 1); c.restore(); } for (const q of G.parts) R(c, q.col, q.x, q.y, q.s, q.s);
  }
  function fire(c) { // 스스로 빛나는 것: 예광탄, 총구 화염, 좀비의 눈
    for (const q of G.tracers) { c.globalAlpha = .7; L(c, '#ffe9a8', q.x0, q.y0, q.x1, q.y1, 1); c.globalAlpha = 1; }
    for (const f of G.flashes) { halo(c, f.x, f.y, 26, [255, 190, 90], .6); c.save(); c.translate(f.x, f.y); c.rotate(f.a); const s = f.big * .8, k = f.mg * s; P(c, '#ffb03a', [[0, -4 * s], [16 * s, -1], [16 * s, 1], [0, 4 * s]]); P(c, '#fff6cf', [[0, -2 * s], [10 * s, 0], [0, 2 * s]]); for (const v of [-1, 1]) { P(c, '#ff9a2e', [[-2, 0], [2, 0], [5 * k, v * 6 * k]]); P(c, '#fff0b8', [[-1, 0], [1, 0], [3 * k, v * 3.5 * k]]); } P(c, '#ffd36b', [[4, -1.5], [22 * k, 0], [4, 1.5]]); c.restore(); }
    for (const z of G.z) if (z.eye && !(z.fall > 0)) R(c, 'rgba(255,226,120,.85)', z.x + z.face * z.eye[0] - .5, z.y + z.eye[1], 1, .5);
  }
  function crew(g, hx, hy, dx, t) { // 헬기 승무원 둘: 문가에 앉아 줄을 내려다보는 사람과, 사수 창에서 기관총으로 좀비를 쏘는 도어 거너
    const A = Infil.art, nod = Math.sin(t * .8) * .05, box = (x, y, w, h, fn) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); fn(); g.restore(); };
    box(hx - 40, hy - 51, 38, 30.5, () => A.put(g, dx + 15, hy - 21, -1, { hip: [0, -8.5], lean: .5 + nod, feet: [[6, 0], [-5, 0]], hands: [[7, -14], [5, -7]], crew: 1 }));
    const aim = S.aim, px = hx + GUNX, py = hy + GUNY, cs = Math.cos(aim), sn = Math.sin(aim), at = (u, v) => [px + cs * u - sn * v, py + sn * u + cs * v], fx = hx + 8.5, fy = hy - 25, w = [hx + 6, hy - 55.5, 17.7, 15.1]; // aim: 총구를 내린 각도(tick이 정한다). (px, py): 창턱의 총 받침
    const grip = at(-7, 1), hold = at(-1, 2), hand = ([x, y]) => { R(g, '#08090b', x - 2, y - 2, 4.5, 4); R(g, '#8d7150', x - 1.5, y - 1.5, 3.5, 3); R(g, '#b3946c', x - 1.5, y - 1.5, 3.5, .5); };
    box(...w, () => A.put(g, fx, fy, 1, { hip: [-4, -9], lean: .22, feet: [[3, 0], [-5, 0]], hands: [[grip[0] - fx, grip[1] - fy], [hold[0] - fx, hold[1] - fy]], crew: 1 }));
    R(g, '#08090b', hx + 5.5, hy - 41, 18.5, 2); R(g, '#6b7078', hx + 6, hy - 40.5, 17.5, .5); R(g, '#08090b', px - 2, py, 5, 5); V(g, ['#6b7078', '#33373d'], px - 1.5, py, 4, 4.5); // 창턱과 총 받침
    { const [x, y] = at(1, 2.5); R(g, '#08090b', x - .5, y - .5, 7, 7); V(g, ['#7b8160', '#4f553d', '#33382a'], x, y, 6, 6); R(g, '#a2a885', x, y, 6, .5); R(g, '#2a2e22', x + 2, y + 2, 2, 1); } // 탄통
    g.save(); g.translate(px, py); g.rotate(aim); if (S.kick > 0) g.translate(-1, 0); const bar = (col, x, y, a, b) => { R(g, '#08090b', x - .5, y - .5, a + 1, b + 1); V(g, col, x, y, a, b); }, M = ['#8a9097', '#4d5259', '#25282d'];
    bar(M, 8, -1.5, 15, 1.5); bar(M, 21.5, -2, 3, 2.5); bar(M, 9, .8, 8, 1); bar(M, -6, -3, 14.5, 4.5); R(g, '#aab0b6', -5, -3, 9, .5); R(g, '#c9a24a', 0, -.5, 4, 1.5); bar(M, 17, -4, 1, 2.5); bar(M, -3, -4.2, 2, 1); bar(['#4b4f55', '#1d2024'], -9, -2.5, 3, 1); bar(['#4b4f55', '#1d2024'], -9, .5, 3, 1); bar(['#4b4f55', '#1d2024'], -9.5, -2.5, 1, 4); g.restore(); // 기관총: 총몸, 총열, 가스관, 탄띠, 뒤의 두 손잡이
    L(g, '#08090b', hx + 9, hy - 42.5, ...at(-9, .5), 4.5); L(g, '#99a17c', hx + 9, hy - 42.5, ...at(-9, .5), 3.5); L(g, '#6c7458', hx + 9, hy - 41.6, ...at(-9, 1.4), 1.2); hand(at(-9, .5)); // 손잡이를 쥔 팔
  }
  function fly(c, t, s) { // c는 장면의 좌표. t: 시각, s: 메인 화면을 연 뒤의 시간
    const A = Infil.art, [ox, oy] = drift(t), roll = Math.sin(t * .9) * .011, hx = MASTX, hy = FL - HIGH, dx = hx - 22, top = hy - 45, sway = Math.sin(t * 1.25) * 2.6 + Math.sin(t * 2.9) * .7;
    const g = sky0 ??= mk(HW + 12, 152); g.setTransform(HD, 0, 0, HD, 0, 0); g.clearRect(0, 0, HW + 12, 152); g.translate(12, 0); Hawk.draw(g, hx, hy, { face: 1, spin: 1, t, door: 1, gun: false }); crew(g, hx, hy, dx, t); A.davit(g, dx, top); shade1(g);
    c.save(); c.translate(hx + ox, hy - 40 + oy); c.rotate(roll); c.translate(-hx, 40 - hy); // 기체는 제자리에서 천천히 흔들린다
    const sw = Math.sin(t * .6) * 26; c.fillStyle = 'rgba(226,234,255,.07)'; c.beginPath(); c.moveTo(hx + 44, hy - 12); c.lineTo(hx + 50, hy - 12); c.lineTo(DOORX + 86 + sw, FL - oy); c.lineTo(DOORX - 62 + sw, FL - oy); c.closePath(); c.fill(); // 옥상을 훑는 탐조등
    c.drawImage(g.canvas, -12, 0, HW + 12, 152); halo(c, hx + 96, hy - 24, 15 + Math.sin(t * 3) * .8, [255, 244, 214], .7); c.restore();
    const X0r = dx + ox, Y0r = top + oy, Y1 = FL - 1, span = Y1 - Y0r, rope = (y, b) => { const k = (y - Y0r) / span; return mixT(X0r, DOORX, k) + Math.sin(k * 3.14) * b; }; // 줄의 위는 헬기를 따라 움직이고 아래는 옥상에 놓여 있다
    const down = (s - SLIDE[0]) / (SLIDE[1] - SLIDE[0]), y = s < SLIDE[0] ? hy - 21 + oy : mixT(hy - 21 + oy, FL - HOLD + Math.sin(t * 1.9) * .9, 1 - (1 - Math.max(0, Math.min(1, down))) ** 2.2), b = sway * ez(down) + 1;
    A.rope(c, X0r, Y0r, DOORX, Y1, b); const px = rope(y - 20, b) - 5; me ??= figure();
    c.save(); c.translate(px, y); c.rotate((rope(y - 34, b) - rope(y - 6, b)) / 28 * .8 + Math.sin(t * 1.25 + .8) * .02 * ez(down)); c.drawImage(me, -56, -64, 112, 88); c.restore();
  }
  function dust(c, t) { c.fillStyle = '#d8c0b0'; for (let i = 0; i < 26; i++) { const u = (t * .85 + i * .137) % 1, d = i % 2 ? 1 : -1; c.globalAlpha = .19 * (1 - u) * Math.min(1, u * 6); c.beginPath(); c.arc(DOORX + d * (8 + u * (100 + hash(i) * 80)), FL - 2 - u * (5 + hash(i + 9) * 15), 3 + u * 11, 0, 7); c.fill(); } c.globalAlpha = 1; } // 하강풍에 쓸리는 먼지

  function draw(c) {
    const t = game.time; stage ??= compose(); if (!S || t - last > .5 || t < last) { t0 = last = t; reset(); } tick(Math.min(.05, t - last), t); last = t; if (crowd.length < SHOTS) crowd.push(people(crowd.length)); const n0 = Math.floor(t / .1) % (SHOTS * 2 - 2), k0 = Math.min(crowd.length - 1, n0 < SHOTS ? n0 : SHOTS * 2 - 2 - n0);
    R(c, '#0b0908', 0, 0, VW, GH); c.save(); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'low'; c.drawImage(stage, 0, 0, VW, GH); c.scale(Z, Z); c.save(); c.beginPath(); c.rect(0, CUT, W, H - CUT); c.clip(); { const y = (CUT + UP) * HD, h = S.G.img.height - y; c.drawImage(S.G.img, 0, y, S.G.img.width, h, 0, CUT, W + 8, h / HD); }
    c.save(); c.translate(0, -UP); within(() => horde(c)); c.restore(); c.imageSmoothingEnabled = true; c.drawImage(crowd[k0], 0, TOP, W, TALL); c.globalCompositeOperation = 'multiply'; c.drawImage(lamp, 0, 0, W, H); c.globalCompositeOperation = 'source-over'; c.restore(); // 빛은 한꺼번에 곱한다
    fly(c, t, t - t0); c.save(); c.translate(0, -UP); within(() => fire(c)); c.restore(); dust(c, t); c.restore();
    // 로고와 메뉴가 놓이는 오른쪽 하늘을 어둡게. 아래의 좀비는 가리지 않는다
    for (let i = 0; i < 3; i++) { const y = [0, 215, 285][i], b = [215, 285, 285][i]; if (b <= y) continue; const g = c.createLinearGradient(400, 0, VW, 0); g.addColorStop(0, 'rgba(8,6,14,0)'); g.addColorStop(.4, 'rgba(8,6,14,.5)'); g.addColorStop(1, 'rgba(8,6,14,.68)'); c.fillStyle = g; if (!i) c.fillRect(400, 0, VW - 400, b); else for (let k = 0; k < 14; k++) { c.globalAlpha = 1 - (k + .5) / 14; c.fillRect(400, y + k * 5, VW - 400, 5); } c.globalAlpha = 1; }
    if (!sign) { const k = cv.width / VW; sign = document.createElement('canvas'); sign.width = Math.round(VW * k); sign.height = Math.round(110 * k); const g = sign.getContext('2d'); g.scale(k, k); logo(g, 16); } c.drawImage(sign, 0, 0, VW, 110); T(c, "You can't save everyone", X0, 100, '#e4ded8', 9);
    const n = store.get('raids', { n: 0, saved: 0 }); if (n.n) T(c, `지금까지 작전 ${n.n}번, 구조 ${n.saved || 0}명`, 10, 353, '#e8e6f4', 11);
  }  const logoAt = (c, x, y, k) => { c.save(); c.translate(x, y); c.scale(k, k); c.translate(-X0 - LW / 2, -36); logo(c, 0); c.restore(); }; // 로고만 그린다. x, y: 가운데, k: 배율(인트로의 끝)
  return { draw, logoAt, tick, get horde() { return S && S.G; }, X0, Y0, STEP, ROWH };
})();
