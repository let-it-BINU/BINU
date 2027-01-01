// 옥상 침투: 블랙호크 한 대가 옥상 위로 날아와 멈추고, 승무원이 굵은 줄을 던지면 동료와 플레이어가 한 명씩 타고 내린다
// 컷신은 바깥에서만 본다: 문을 닫은 채 날아와 멈추고, 옆문이 열리고, 줄이 떨어지고, 한 명씩 타고 내려 옥상에 선다. ride.js가 game.mode 'ride'에서 대신 부르고 Esc로 건너뛴다
// 헬기는 떠나지 않고 작전이 끝날 때까지 옥상 위에 머문다. 구조한 사람은 헬기 바로 아래(air.x)까지 와야 대피한 것으로 친다(raid.js의 evac). G.raid.air가 { x, y }이면 옥상 침투다(x: 줄이 내려오는 자리, y: 옥상 바닥)
const Infil = (() => {
  const DOOR = 2.75, ROLL = 1.45, T1 = 4.25, T2 = 4.8, GAP = 1.2, SLIDE = 1, COME = 2.7, HIGH = 104, SKY = -82, MAST = 22, LET = .3, FALL = 330; // 문이 열리기 시작하는 때와 다 열리는 데 걸리는 시간, 줄을 던지는 때, 내리기 시작하는 때, 사람 사이의 간격, 내려오는 시간, 헬기가 멈추는 데 걸리는 시간, 바퀴의 높이, 컷신의 화면 높이, 문에서 로터 축까지, 모두 내린 뒤 줄을 놓기까지, 줄이 떨어지는 빠르기
  let on = null, H = null; // on: 진행 중인 컷신, H: 하늘에 있는 헬기 { st: 'come' | 'stay', t, up: 모두 내린 뒤의 시간 }
  const c1 = v => Math.max(0, Math.min(1, v)), sm = k => (k = c1(k)) * k * (3 - 2 * k), mx = (a, b, k) => a + (b - a) * k, air = () => G && G.raid && G.raid.air;
  function site(q, y) { // 줄이 내려올 자리: 가장 넓게 트인 옥상의 가운데. 피해 있는 사람들의 자리는 비킨다
    const runs = []; for (const m of q.rooms) if (m.k === 'roof' && m.y === y) { const l = runs[runs.length - 1]; l && l[1] === m.x0 ? l[1] = m.x1 : runs.push([m.x0, m.x1]); } const [a, e] = runs.sort((p, r) => r[1] - r[0] - p[1] + p[0])[0], men = q.men.filter(f => f.room.k === 'roof').map(f => f.x), far = x => men.length ? Math.min(...men.map(m => Math.abs(m - x))) : 999, mid = (a + e) / 2;
    let best = mid, pt = -1e9; for (let x = a + 60; x <= e - 60; x += 12) { const v = Math.min(far(x), 90) * 4 - Math.abs(x - mid); if (v > pt) { pt = v; best = x; } } return { x: Math.round(best), y };
  }
  // ---------- 사람 ----------
  const US = { jk: ['#c0c8d1', '#8e97a3', '#575f6a'], ar: ['#7f8793', '#5f6772', '#3a4049'], lf: ['#9ba3ae', '#717985', '#474e58'], lb: ['#5b626d', '#454b55', '#2a2e36'], pc: ['#626872', '#474c55', '#2c2f36'] }, CREW = { jk: ['#99a17c', '#6c7458', '#444a38'], ar: ['#838b69', '#5b634a', '#3a402f'], lf: ['#8f9773', '#666e52', '#434936'], lb: ['#59604a', '#434937', '#2a2e23'], pc: ['#5d6249', '#414635', '#272b20'] };
  const joint = (a, b, l, m, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy) || .1, l + m - .1), u = (l * l - m * m + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l * l - u * u)), n = Math.hypot(dx, dy) || .1, x = dx / n, y = dy / n; return [[a[0] + x * u - y * h * s, a[1] + y * u + x * h * s], [a[0] + x * d, a[1] + y * d]]; }; // 두 마디의 꺾인 곳과 끝
  function crewHead(c, hx, y) { // 헬기 승무원: 귀까지 덮는 비행 헬멧과 검은 바람막이, 마이크
    P(c, ['#f0c19c', '#c98f6c', '#8f5d42'], [[hx - 1, y + 2], [hx + 4, y + 2], [hx + 4.4, y + 5], [hx + 3, y + 8], [hx - 2, y + 7]]); P(c, ['#8a8e92', '#5a5e63', '#34373b'], [[hx - 5.5, y + 5], [hx - 6, y], [hx - 4, y - 3.6], [hx, y - 5], [hx + 3.4, y - 3.8], [hx + 5.2, y - .6], [hx + 5, y + 1], [hx + 1, y + 1.4], [hx + .6, y + 6.6], [hx - 3, y + 7.4]]); P(c, ['#3d4650', '#14181d'], [[hx + 1, y - .6], [hx + 5.4, y - .6], [hx + 5.6, y + 3], [hx + 1.6, y + 3.4]]); L(c, '#b7c4cf', hx + 2, y + .4, hx + 4.6, y + .3, .5); V(c, ['#4b4f55', '#22252a'], hx - 3.4, y + 1.6, 3.6, 4); L(c, '#14161a', hx - .6, y + 5.4, hx + 3.4, y + 6.6, .7); L(c, '#c9ced4', hx - 3, y - 3, hx + 1, y - 4, .5);
  }
  function fig(c, o) { // 관절을 정해 그리는 사람. 원점은 발밑, 오른쪽을 본다. o: { hip, lean, feet, hands, kit, crew, gun, see }
    const K = o.crew ? CREW : US, kit = o.kit || {}, BK = ['#4b4f58', '#26282e', '#141519'], GL = kit.bare ? kit.sk : BK, [hx, hy] = o.hip, cs = Math.cos(o.lean), sn = Math.sin(o.lean), at = (x, y) => [hx + cs * x - sn * y, hy + sn * x + cs * y], sh = at(1, -9.5), vest = kit.vest || K.pc;
    const limb = (f, cols, back) => { const h = [hx + (back ? -1 : 1), hy], [k, e] = joint(h, f, 7.4, 7.6, -1); tube(c, cols, ...h, ...k, 4.5); tube(c, cols, ...k, e[0], e[1] - 1, 3.5); if (!back) P(c, o.crew ? K.lb : ['#4a4e57', '#23252b'], [[k[0] - 1, k[1] - 2], [k[0] + 1.6, k[1] - 1.6], [k[0] + 1.6, k[1] + 1], [k[0] - .4, k[1] + 1.5]]); const [x, y] = e; P(c, back ? ['#26282d', '#131417'] : o.crew ? ['#8d7150', '#54402b'] : ['#41444c', '#1b1c20'], [[x - 2, y - 2.4], [x + 1.5, y - 2.4], [x + 2, y - 1], [x + 4.4, y - .4], [x + 4.6, y + .6], [x - 2, y + .6]]); };
    const arm = (h, back) => { const [e, w] = joint(sh, h, 7.2, 7.4, 1); tube(c, K.ar, ...sh, ...e, 3.5); if (!back && kit.band) tube(c, kit.band, mx(sh[0], e[0], .45), mx(sh[1], e[1], .45), mx(sh[0], e[0], .85), mx(sh[1], e[1], .85), 4); tube(c, back ? K.ar : K.jk, ...e, ...w, 3); R(c, GL[1], w[0] - 1.6, w[1] - 1.6, 3.4, 3.2); R(c, GL[0], w[0] - 1.1, w[1] - 1.6, 2.4, .6); };
    limb(o.feet[1], K.lb, true); arm(o.hands[1], true); const gun = () => { if (!o.gun) return; c.save(); c.translate(o.gun.at[0], o.gun.at[1]); c.rotate(o.gun.r); bodyGun(c, o.gun.type, 0, true, 0, o.gun.mods); c.restore(); }; if (o.gun && o.gun.back) gun();
    c.save(); c.translate(hx, hy); c.rotate(o.lean); P(c, vest, [[-7, -9.5], [-6, -10.5], [-3.5, -10.5], [-3.5, -1.5], [-6.5, -2]]); P(c, K.jk, [[-4, -12], [5, -12.5], [5.5, -6], [5, 1.5], [-4, 1.5]]); P(c, vest, [[-4.5, -10], [-3, -12], [-1, -12], [0, -10], [2.5, -10], [3, -12], [4.5, -12.5], [6, -10], [6, -6], [5.5, -1], [-4.5, -1]]); for (let i = 0; i < 4; i++) R(c, vest[2], -4, -8 + i * 1.8, 9.5, .5);
    if (o.crew) { V(c, ['#d8a23c', '#8c611c'], 2.4, -9, 2.6, 5); L(c, '#20231a', -3, -11, 4, -2, 1.2); } else { R(c, '#101114', 1.5, -9.5, 4.5, 2.5); for (let i = 0; i < 4; i++) R(c, '#dfe3e8', 2 + i, -8.5, .5, 1); for (let i = 0; i < 2; i++) V(c, ['#6b717c', '#3a3e46'], 2 + i * 2.2, -5, 2, 3); } V(c, BK, -4, -.5, 9, 2); o.crew ? crewHead(c, 1.4, -20) : copHead(c, 1, -20, o.see || 0, kit); c.restore();
    limb(o.feet[0], K.lf, false); if (o.gun && !o.gun.back) gun(); arm(o.hands[0], false);
  }
  const put = (c, x, y, face, o, wide) => outlined(c, x, y, face, 0, t => fig(t, o), false, '#08070b', wide);
  const kitOf = q => q === G.p ? {} : q.kit, gunOf = q => { if (q !== G.p) return { type: q.gun, mods: q.mods }; const g = G.guns.find(g => g.d.slot !== 'side'); return g ? { type: g.type, mods: g.mods } : null; };
  const slung = q => { const g = gunOf(q); return g && { ...g, at: [-4, -17], r: 1.32, back: 1 }; }, HANG = (kit, gun, w = 0) => ({ hip: [-2.4, -14.5], lean: -.14, feet: [[4.4, -1.6 + w], [3.6, -4 + w]], hands: [[5, -30], [5, -23.5]], kit, gun, see: 1 }), ROPER = (q, w = 0) => HANG(kitOf(q), slung(q), w); // 줄을 두 손과 두 발로 잡고 미끄러진다. 줄은 +5에 있다
  function rope(c, x0, y0, x1, y1, bend = 0, w = 2.6) { // 꼬아 만든 굵은 줄
    const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 3)), at = k => [mx(x0, x1, k) + Math.sin(k * 3.14) * bend, mx(y0, y1, k)]; let a = at(0); for (const [col, W] of [['#0c0d0a', w + 1], ['#4a4d3c', w]]) { a = at(0); for (let i = 1; i <= n; i++) { const b = at(i / n); L(c, col, ...a, ...b, W); a = b; } } for (let i = 0; i < n; i++) { const [x, y] = at((i + .5) / n); L(c, '#8c9074', x - w * .35, y + .8, x + w * .35, y - .8, .7); }
  }
  function davit(c, x, y) { // 옆문 위에서 내민 줄 거치대. 줄은 사람이 아니라 여기에 건다. (x, y): 줄이 걸리는 자리
    for (const [col, W] of [['#08090b', 3.4], ['#6f7680', 1.8]]) { L(c, col, x + 12, y - 5.5, x, y - 3, W); L(c, col, x + 12, y + 2, x + 4, y - 3.6, W * .7); } R(c, '#08090b', x - 2, y - 4, 4, 5); R(c, '#aab1ba', x - 1, y - 3, 2, 3);
  }
  // ---------- 헬기 ----------
  function pose() { // 로터 축의 x, 바퀴의 y, 기울기
    const A = air(), X = A.x + MAST, Y = A.y - HIGH, t = H.t, bx = Math.sin(G.t * 1.1) * 1.6, by = Math.sin(G.t * 1.7) * 1.4; if (H.st === 'come') { const u = c1(t / COME), v = 1 - u; return { x: X - 660 * v * v + bx * u, y: Y - 40 * v ** 1.5 + by * u, tilt: .08 * (1 - sm(u * 2)) - .15 * Math.sin(3.14 * c1((u - .2) / .8)) }; } // 기수를 들어 속도를 죽인다
    return { x: X + bx, y: Y + by, tilt: Math.sin(G.t * .9) * .008 };
  }
  const low = () => !H ? 0 : H.st === 'come' ? sm((H.t - 1.5) / 1.2) : 1; // 하강풍이 옥상에 닿는 정도
  const steady = () => { if (H.st === 'come' && H.t >= COME) { H.st = 'stay'; H.t = 0; } };
  const near = () => { const A = air(); return A.x > G.cam - 330 && A.x < G.cam + VW + 330 && A.y > G.camY - 20; }; // 화면에 드는 자리인지. 작전 내내 떠 있으니 보일 때만 그린다
  function crew(c, q, dx, open) { // 승무원: 문 끝을 두 손으로 잡고 뒤로 밀어 연 뒤, 자리로 돌아와 앉아 내려다본다
    const edge = q.x - 2 - 37 * open, back = on ? c1((on.t - DOOR - .1 - ROLL) / .45) : 1, step = Math.sin(open * 12); // edge: 문짝의 앞 끝, back: 자리로 돌아온 정도
    c.save(); c.beginPath(); c.rect(back > 0 ? q.x - 40 : edge - 3, q.y - 51, back > 0 ? 38 : q.x + 1 - edge, 30.5); c.clip(); // 문틀 안만 보인다. 미는 손은 문 끝에 걸친다
    if (back <= 0) put(c, edge + 13, q.y - 21, -1, { hip: [-1, -8.5], lean: .42, feet: [[5 + step * 2, 0], [-6 - step * 2, 0]], hands: [[13.5, -17], [13.5, -12]], crew: 1 });
    else if (back < 1) put(c, mx(q.x - 26, dx + 15, sm(back)), q.y - 21, 1, { hip: [0, -9], lean: .4, feet: [[Math.sin(back * 9) * 4, 0], [-Math.sin(back * 9) * 4, 0]], hands: [[5, -11], [-3, -11]], crew: 1 });
    else put(c, dx + 15, q.y - 21, -1, { hip: [0, -8.5], lean: .5, feet: [[6, 0], [-5, 0]], hands: [[7, -14], [5, -7]], crew: 1 }); // 줄에서는 떨어져 있다
    c.restore();
  }
  function draw(c) { // 배경 앞, 사람 뒤
    const A = air(); if (!H || !A || !near()) return; const q = pose(), X = A.x, top = q.y - 49, k = low(), dx = q.x - MAST; if (k > 0) for (let i = 0; i < 22; i++) { const u = (G.t * .85 + i * .137) % 1, d = i % 2 ? 1 : -1; c.save(); c.globalAlpha = .17 * (1 - u) * k * Math.min(1, u * 6); c.fillStyle = '#cfcac0'; c.beginPath(); c.arc(X + d * (10 + u * (110 + hash(i) * 90)), A.y - 2 - u * (5 + hash(i + 9) * 16), 3 + u * 11, 0, 7); c.fill(); c.restore(); } // 로터의 바람에 쓸려 가는 먼지
    const open = on ? sm((on.t - DOOR - .1) / ROLL) : 1; Hawk.draw(c, q.x, q.y, { face: 1, spin: 1, t: G.t, tilt: q.tilt, door: open });
    if (H.st === 'stay' && (!on || on.t > DOOR - .25)) crew(c, q, dx, open); // 승무원이 직접 문을 민다
    if (open > .98) davit(c, dx, top + 4); /* 문을 다 연 뒤에 내민다 */
    if (!on || on.t >= T1) { // 줄. 모두 내리면 거두지 않고 헬기에서 놓아 옥상에 떨어뜨린다
      const s = (H.up || 0) - LET, ot = on ? on.t : 99;
      if (s <= 0) { const fall = c1((ot - T1) / .5) ** 2; rope(c, dx, top + 4, X, mx(top + 4, A.y - 1, fall), Math.sin(G.t * 3) * (on && on.all.some(a => a.st === 'rope') ? .6 : 2.5 + 7 * (1 - c1((ot - T1) / 1)))); if (fall >= 1) coil(c, X, A.y, 2); }
      else { const from = top + 4, ty = Math.min(A.y - 2, from + FALL * s * s), k = c1((ty - from) / (A.y - 2 - from)); coil(c, X, A.y, 2 + Math.floor(k * 3)); if (k < 1) rope(c, mx(dx, X + 30, k), ty, X + 4, A.y - 2, Math.sin(k * 9) * 9 * (1 - k)); else for (const [col, W] of [['#0c0d0a', 3.4], ['#4a4d3c', 2.4]]) { c.strokeStyle = col; c.lineWidth = W; c.beginPath(); c.moveTo(X + 12, A.y - 3); c.bezierCurveTo(X + 22, A.y + 1.5, X + 24, A.y - 6, X + 34, A.y - 1.5); c.stroke(); } /* 끝자락 */ } // 위 끝이 떨어지며 아래에 사려 쌓인다
      if (on) for (const a of on.all) if (a.st === 'rope') { const k = a.k, y = mx(q.y - 21, A.y, k); put(c, mx(dx, X, k) - 5, y, 1, ROPER(a.q, Math.sin(G.t * 14) * .4)); } }
  }
  function coil(c, x, y, n) { // 바닥에 사려진 줄
    for (const [u, w, v] of [[0, 9, 0], [3, 7, 1.2], [-6, 8, 0], [7, 6, .4], [-1, 6, 2.4]].slice(0, n)) { c.strokeStyle = '#0c0d0a'; c.lineWidth = 3; c.beginPath(); c.ellipse(x + 6 + u, y - 2 - v, w, 1.8, 0, 0, 7); c.stroke(); c.strokeStyle = '#6a6e56'; c.lineWidth = 1.6; c.stroke(); }
  }
  function drop(dt) { const o = H.up || 0; H.up = o + dt; const hit = LET + Math.sqrt((HIGH + 35) / FALL); if (o < hit && H.up >= hit) Snd.land(); } // up: 모두 내린 뒤 흐른 시간
  function lights(cam) { // 어두울 때는 바닥을 비추는 탐조등이 켜진다
    const A = air(); if (!H || !A || !near()) return; const q = pose(), x = q.x - cam, d = 1 - c1(Day.sun * 1.4); light(x, q.y - 40, 200, [150, 156, 172], .4 + .3 * d); if (d > 0) { light(x + 60, q.y - 26, 90, [255, 240, 210], .4 * d); if (low() > .2) { lightIn(A.x - cam, A.y - 14, 150, [226, 234, 255], .95 * d * low(), A.y - 170, A.y + 9); light(A.x - cam, A.y - 62, 90, [226, 234, 255], .55 * d * low()); } }
  }
  function glow(c) {
    const A = air(); if (!H || !A || !near()) return; const q = pose(), d = 1 - c1(Day.sun * 1.4), halo = (x, y, r, col, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }; if (game.time * 1.1 % 1 < .14) halo(q.x + 20, q.y - 78, 24, '255,60,48', .35 + .4 * d); if (d < .05) return;
    halo(q.x + 96, q.y - 24, 15, '255,244,214', .7 * d); halo(q.x - 24, q.y - 30, 7, '255,70,60', .6 * d); P(c, `rgba(226,234,255,${.07 * d * low()})`, [[q.x + 44, q.y - 12], [q.x + 50, q.y - 12], [A.x + 74, A.y], [A.x - 62, A.y]]);
  }
  // ---------- 컷신의 진행 ----------
  function start() { // 준비 화면에서 작전을 시작하면 Ride.start가 부른다. 동료가 먼저, 플레이어가 마지막으로 내린다
    const A = air(), all = [...G.raid.squad, G.p]; H = { st: 'come', t: 0 }; on = { t: 0, cam: G.cam, all: all.map((q, i) => ({ q, at: T2 + .15 + i * GAP, x: q.x, y: A.y, kneel: q.kneel, face: q.look || 1, st: 'in', k: 0 })), did: {} }; for (const m of G.raid.squad) m.kneel = false; game.mode = 'ride'; place(0); view();
  }
  function view() { const A = air(), last = on.all[on.all.length - 1], k = sm((on.t - last.at - .1) / 1.1); G.cam = mx(clamp(A.x - VIEW / 2, 0, G.W - VIEW), on.cam, k); G.camY = SKY * (1 - k); }
  function place(dt) {
    const A = air(); let busy = false; for (const a of on.all) { const q = a.q, s = on.t - a.at; q.vx = 0; if (s < SLIDE) busy = true; if (s < 0) { a.st = 'in'; q.x = A.x; q.y = A.y; continue; } if (s < SLIDE) { if (a.st === 'in' && dt) Snd.cloth(); a.st = 'rope'; const u = s / SLIDE; a.k = u * u * (2.3 - 1.3 * u); q.x = A.x - 5; q.y = A.y; continue; } if (a.st === 'rope' || a.st === 'in') { a.st = 'land'; q.phase = q.amp = 0; if (dt) Snd.land(); }
      const h = Math.max(0, s - SLIDE - .3), x0 = A.x - 5, d = Math.abs(a.x - x0), dir = Math.sign(a.x - x0) || 1, go0 = Math.min(d, 104 * h), go = h > 0 && go0 < d; q.x = x0 + dir * go0; q.y = A.y; q.face = go ? dir : go0 >= d ? a.face : 1; q.crouch = .9 * Math.max(0, 1 - (s - SLIDE) / .42); q.amp += ((go ? 6.5 : 0) - q.amp) * Math.min(1, dt * 14); if (go) { const o = q.phase; q.phase += dt * 104 * .15; if (Math.floor(o / 3.14) !== Math.floor(q.phase / 3.14)) Snd.step(false, q !== G.p); } else if (go0 >= d) { q.phase = 0; if (q !== G.p) q.kneel = a.kneel; } if (go0 < d || q.amp > .3 || q.crouch > .02) busy = true; } return busy;
  }
  function tick(dt) {
    on.t += dt; G.t += dt; H.t += dt; steady(); const once = (k, at, fn) => { if (on.t >= at && !on.did[k]) { on.did[k] = 1; fn(); } }; once('door', DOOR, () => Snd.heliDoor(air().x)); once('throw', T1, () => { Snd.cloth(); Snd.swing(); }); const busy = place(dt), last = on.all[on.all.length - 1]; if (last.st === 'land') drop(dt); view(); if (!busy) finishUp();
  }
  function finishUp(cut) { // 건너뛰면 헬기가 이미 와서 멈춘 것으로 친다
    for (const a of on.all) { Object.assign(a.q, { x: a.x, y: a.y, vx: 0, face: a.face, phase: 0, amp: 0, crouch: 0 }); if (a.q !== G.p) a.q.kneel = a.kneel; } G.cam = on.cam; G.camY = 0; on = null; if (cut) H = { st: 'stay', t: 9, up: 9 }; game.mode = !game.test && !document.hasFocus() ? 'pause' : 'play'; game.sel = 0;
  }
  function overlay(c) {
    const t = on.t, [a] = Raid.title(); R(c, '#07080c', 0, PY, VW, GH - PY); R(c, '#07080c', 0, 0, VW, 22 * sm(t / .6)); if (t < .8) { c.fillStyle = `rgba(7,8,12,${1 - t / .8})`; c.fillRect(0, 0, VW, PY); }
    c.globalAlpha = sm((t - .4) / .6); R(c, '#6fb4ff', 24, PY + 11, 2, 45); T(c, a, 34, PY + 32, '#fff', 24); T(c, `${Day.on ? `${Day.name()} ${Day.clock()}, ` : ''}블랙호크로 옥상에 침투한다`, 34, PY + 52, '#a9b0c0'); c.globalAlpha = 1; T(c, 'Esc 건너뛰기', 616, PY + 52, '#ffcf6b', 11, 'right');
  }
  function play(dt) { if (!H) H = { st: 'stay', t: 9, up: 9 }; H.t += dt; drop(dt); } // 작전 내내 그 자리에 떠 있다
  function loud() { // 로터 소리의 크기. 없으면 undefined
    if (!H || !air()) return undefined; if (on) return H.st === 'come' ? .15 + .75 * sm(H.t / COME) : .9; const A = air(), g = .36 / (1 + ((G.p.y - A.y) / 70) ** 2) / (1 + ((G.p.x - A.x) / 600) ** 2); return (g - .12) / .75; // 오래 들리니 컷신보다 작게. 아래층이나 멀리서는 희미하다(audio.js는 .12 + .75배로 튼다)
  }
  const hid = q => { const a = on && on.all.find(a => a.q === q); return !!a && a.st !== 'land'; };
  return { art: { put, rope, coil, davit, HANG }, site, start, tick, draw, lights, glow, overlay, hid, play, loud, skip: () => { if (on) finishUp(true); }, reset: () => { on = H = null; }, get on() { return on; }, get heli() { return H; } };
})();
