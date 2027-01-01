// 소탕을 시작할 때의 컷신: 장갑차가 건물 앞에 서고, 뒷문으로 플레이어와 동료가 내려 제자리로 간다
// game.mode가 'ride'인 동안만 흐르고 Esc로 건너뛴다. 끝난 뒤에도 차는 그 자리에 서 있고(지나다닐 수 있는 배경이다), 구조한 사람은 뒷문(BACK)으로 와서 탄다(raid.js의 board)
// 차의 좌표: 원점은 뒤 범퍼 아래의 땅, 오른쪽이 앞. 길이 136에 지붕 높이 57(주인공의 키는 38쯤)
const Ride = (() => {
  const PARK = 62, FROM = 262, STOP = 3.4, OPEN = 3.95, OUT = 4.45, GAP = .8, STEP = 13, RUN = 138, WR = 12.5, WHEEL = [29.5, 117.5]; // 서는 자리, 달려오는 거리, 멈추는 때, 문이 열리는 때, 내리기 시작하는 때와 사람 사이의 간격, 뒤 발판의 높이, 뛰는 속도, 바퀴
  let art = null, tire = null, leaf = null, on = null; // on: 진행 중인 컷신
  const air = () => G && G.raid && G.raid.air; // 옥상 침투면 장갑차 대신 헬기(infil.js)가 맡는다
  const clamp1 = v => Math.max(0, Math.min(1, v)), smooth = k => (k = clamp1(k)) * k * (3 - 2 * k);
  // ---------- 그림 ----------
  const BD = ['#626974', '#444a55', '#31363f'], LO = ['#4b515c', '#30353e'], INK = '#0c0d12', RIM = '#98a1ae';
  function plateOf(c, col, pts) { // 테두리를 두른 철판
    const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; P(c, INK, pts.map(([x, y]) => [x + Math.sign(x - cx) * .7, y + Math.sign(y - cy) * .7])); P(c, col, pts);
  }
  function glass(c, pts, mesh) { // 방탄유리: 두꺼운 틀, 어두운 유리, 비스듬한 반사, 철망
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, big = k => pts.map(([x, y]) => [x + Math.sign(x - mx) * k, y + Math.sign(y - my) * k]);
    P(c, INK, big(2)); P(c, LO, big(1.5)); P(c, ['#1c2833', '#40586a'], pts); c.save(); c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.clip(); P(c, 'rgba(190,220,235,.22)', [[x0 + 3, y0], [x0 + 7, y0], [x0 + 1, y1], [x0 - 3, y1]]);
    if (mesh) { for (let x = x0 + 1; x < x1; x += 2) R(c, 'rgba(10,12,16,.6)', x, y0, .5, y1 - y0); for (let y = y0 + 1; y < y1; y += 2) R(c, 'rgba(10,12,16,.6)', x0, y, x1 - x0, .5); } c.restore(); for (const [x, y] of big(1)) R(c, RIM, x - .25, y - .25, .5, .5);
  }
  const port = (c, x, y) => { P(c, INK, [[x - 2, y - 3.5], [x + 2, y - 3.5], [x + 2.5, y], [x + 2, y + 3.5], [x - 2, y + 3.5], [x - 2.5, y]]); P(c, ['#6c7480', '#474d58'], [[x - 1.5, y - 3], [x + 1.5, y - 3], [x + 2, y], [x + 1.5, y + 3], [x - 1.5, y + 3], [x - 2, y]]); R(c, RIM, x - .5, y - 2.5, 1, .5); }; // 총안 덮개
  function body() {
    const c = mk(176, 90); c.translate(20, 80);
    // 차 밑: 틀, 차축, 바퀴집 안쪽의 어둠
    P(c, '#0b0c10', [[3, -17], [130, -17], [130, -11], [3, -11]]); for (const x of WHEEL) { c.fillStyle = '#07080b'; c.beginPath(); c.arc(x, -13, 15.5, 3.14, 0); c.fill(); R(c, '#1c1f26', x - 9, -14, 18, 3); } R(c, '#2a2e36', 52, -12, 40, 2); V(c, LO, 6, -13, 8, 3);
    // 지붕 위: 짐받이, 해치 고리, 젖힌 방탄 뚜껑, 탐조등
    for (const x of [10, 26, 42, 58, 74]) R(c, '#2a2e36', x, -60, 1, 3.5); L(c, '#5a626e', 8, -60.5, 78, -60.5, 1); plateOf(c, ['#666e7b', '#3c424c'], [[42, -57], [42, -62], [44, -63.5], [66, -63.5], [68, -62], [68, -57]]); R(c, '#8f98a5', 44, -63.5, 22, .5); for (let i = 0; i < 6; i++) R(c, '#262a32', 45 + i * 4, -61, 1, 1);
    plateOf(c, ['#59616d', '#3b414b'], [[64, -63], [67.5, -72], [70, -72], [67.5, -63]]); R(c, '#20242b', 66.5, -69, 1.5, 3); for (const x of [6, 84]) { R(c, '#2a2e36', x + 2, -60, 2, 3); plateOf(c, ['#525a66', '#2e333c'], [[x, -64.5], [x + 5.5, -64.5], [x + 5.5, -60], [x, -60]]); R(c, '#e8eef4', x + 5, -64, 1, 3.5); } L(c, '#23262d', 20, -58, 17, -76, .5); // 안테나
    // 차체: 뒤에서 앞으로 이어지는 철판
    plateOf(c, BD, [[0, -14], [0, -55.5], [2, -56.5], [73, -57.5], [92, -55.5], [104.5, -38.5], [131, -35], [134, -31], [134.5, -15], [126, -13], [48, -13], [12, -14]]);
    P(c, 'rgba(190,200,214,.30)', [[2, -56.5], [73, -57.5], [92, -55.5], [92, -54.5], [73, -56.3], [2, -55.2]]); P(c, ['#6b7380', '#525965'], [[104.5, -38.5], [131, -35], [134, -31], [105, -33.5]]); R(c, 'rgba(12,13,18,.55)', 105, -33.5, 28, .5); P(c, ['#59616d', '#3f454f'], [[112, -39], [124, -37.5], [125, -35.6], [110, -37.6]]); // 지붕 모서리, 보닛, 흡기구
    // 앞유리: 옆에서 보면 비스듬한 좁은 면
    P(c, INK, [[93, -56], [95, -55.5], [107, -38.5], [104.5, -38]]); P(c, ['#41586a', '#1f2c38'], [[94, -54], [95, -54], [105.5, -39.2], [104.6, -39]]); L(c, 'rgba(200,225,240,.55)', 95, -53, 101, -44.5, .5);
    // 옆문 둘
    for (const [x, w] of [[47.5, 23.5], [76, 23.5]]) { const o = [[x, -52.8], [x + w - 7, -52.8], [x + w, -39], [x + w, -17.5], [x + 9, -17.5], [x, -30]]; for (let i = 0; i < o.length; i++) { const a = o[i], b = o[(i + 1) % o.length]; L(c, '#1b1e25', ...a, ...b, .5); L(c, 'rgba(170,180,194,.28)', a[0] + .5, a[1] + .5, b[0] + .5, b[1] + .5, .5); } glass(c, [[x + 2.5, -49.8], [x + w - 8, -49.8], [x + w - 3, -40], [x + w - 5, -38], [x + 10, -38], [x + 2.5, -40.5]], false); R(c, INK, x + 3, -35.5, 1.5, 4.5); R(c, RIM, x + 3, -35.5, .5, 4); L(c, '#1b1e25', x + 6, -36, x + 6, -28.5, .5); for (const y of [-34, -21]) V(c, ['#6c7480', '#2a2e36'], x + w - 1, y, 2.5, 3.5); port(c, x + 16, -31.5); }
    // 뒤쪽 짐칸: 작은 창 둘, 총안, 글자, 옆에 매단 봉
    for (const x of [5.5, 32]) glass(c, [[x, -50.5], [x + 9.5, -50.5], [x + 9.5, -45.5], [x, -45.5]], true); port(c, 23.5, -48); 
    for (let i = 0; i < 9; i++) R(c, 'rgba(170,180,194,.6)', 3 + i * 5, -54, .5, .5); for (let y = -50; y < -16; y += 5) R(c, 'rgba(170,180,194,.6)', 1.5, y, .5, .5); V(c, ['#8f98a5', '#3a404a'], -1.5, -52, 1.5, 3); V(c, ['#8f98a5', '#3a404a'], -1.5, -24, 1.5, 3); // 나사못과 뒷문 경첩
    // 바퀴 덮개
    for (const [a, b, d, e, f, g] of [[11.5, 18.5, 40.5, 47.5, -15, -14], [99.5, 107, 128.5, 134, -15, -22]]) { P(c, INK, [[a - .7, f + .5], [b - .5, -31], [d + .5, -31], [e + .7, g + .5], [e - 4.5, g + .5], [d - 2, -26.5], [b + 2, -26.5], [a + 4.5, f + .5]]); P(c, ['#747c88', '#4b525d', '#2e333b'], [[a, f], [b, -30.3], [d, -30.3], [e, g], [e - 4, g], [d - 2, -27.2], [b + 2, -27.2], [a + 4, f]]); for (const [x, y] of [[b, -29.3], [d - 1, -29.3], [(a + b) / 2, -22]]) R(c, '#a8b1bd', x + .5, y, .5, .5); }
    // 발판, 뒤 발판, 흙받이
    V(c, ['#a7afba', '#4b515c'], 49, -14.5, 50, 2); for (let i = 0; i < 12; i++) R(c, '#2a2e36', 50 + i * 4.1, -14, 2, .5); plateOf(c, ['#8a93a0', '#3c424c'], [[-14, -14], [2, -14], [2, -12], [-14, -12]]); for (let i = 0; i < 6; i++) R(c, '#23262d', -13 + i * 2.4, -13.5, 1.2, .5); R(c, '#14161b', 11.5, -14, 2, 9);
    // 앞: 창살 속의 전조등, 밀대와 범퍼, 견인 고리, 거울
    plateOf(c, LO, [[126.5, -27.5], [133.5, -27.5], [133.5, -20.5], [129, -20.5]]); R(c, '#f4f0dc', 130, -26.5, 3.5, 4.5); R(c, '#ff9b3a', 130, -21.5, 3, 1); for (const y of [-25, -23]) R(c, '#20242b', 129.5, y, 4.5, .5); plateOf(c, ['#5a626e', '#2a2e36'], [[126, -17.5], [137.5, -19], [139, -16], [136, -9.5], [129, -9.5]]); plateOf(c, ['#6c7480', '#363c46'], [[134.5, -30], [137, -30], [138, -18], [135, -18]]); L(c, '#14161b', 138.5, -14, 141, -14, 1); R(c, '#14161b', 140.5, -15.5, 1, 3); L(c, '#14161b', 98, -40, 101.5, -43, 1); plateOf(c, ['#4b515c', '#23262d'], [[99, -47], [103, -47], [103, -39.5], [99, -39.5]]);
    // 지붕 앞의 경광등 틀
    plateOf(c, ['#3b414b', '#23262d'], [[80, -60], [92, -59], [92, -56], [80, -57.5]]); return finish(c, 7, 16).canvas;
  }
  function wheel() { // 큰 트레드의 군용 타이어와 볼트가 박힌 휠
    const c = mk(30, 30); c.translate(15, 15); const arc = (col, r) => { c.fillStyle = col; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }; arc('#060709', WR + .4); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; c.save(); c.rotate(a); R(c, i % 2 ? '#2c2f36' : '#1d1f25', WR - 3, -1, 3, 2); c.restore(); } arc('#22252b', WR - 2.4); arc('#30343c', WR - 3.4); arc('#191b20', 7.6); arc('#4b515c', 7); arc('#363b44', 5.6); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; R(c, '#101216', Math.cos(a) * 4.6 - .75, Math.sin(a) * 4.6 - .75, 1.5, 1.5); } arc('#5d6572', 2.4); arc('#8a93a0', 1.3); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .3; R(c, '#c3cad4', Math.cos(a) * 3.2 - .25, Math.sin(a) * 3.2 - .25, .5, .5); } return c.canvas;
  }
  function rearDoor() { // 활짝 열려 뒤로 젖혀진 뒷문
    const c = mk(18, 46); c.translate(2, 44); plateOf(c, ['#5a616c', '#3f4550', '#2d323a'], [[1, -1], [1, -39], [13, -39], [13, -1]]); glass(c, [[4, -35.5], [11.5, -35.5], [11.5, -30.5], [4, -30.5]], true); port(c, 7.5, -23); R(c, INK, 3, -19, 1.5, 6); R(c, RIM, 3, -19, .5, 5.5); for (const y of [-37, -4]) R(c, '#a8b1bd', 2, y, .5, .5); return finish(c, 7, 16).canvas;
  }
  // ---------- 상태 ----------
  const flash = () => { const k = game.time * 2.2 % 1; return [k < .12 || k > .2 && k < .32, k > .5 && k < .62 || k > .7 && k < .82]; }; // 붉은 등, 푸른 등
  function pose() { // 차의 자리, 바퀴가 돈 각도, 앞으로 쏠린 정도, 문이 열린 정도
    if (!on) return { x: PARK, roll: 0, tilt: 0, drop: 0, door: 1, v: 0 }; const t = on.t, u = clamp1(t / STOP), x = PARK - FROM * (1 - u) ** 2, v = 2 * FROM / STOP * (1 - u), s = t - STOP;
    return { x, roll: (x - PARK) / WR, tilt: s < 0 ? .016 * smooth(t / .8) : .016 * Math.exp(-s * 4.5) * Math.cos(s * 11), drop: Math.sin(x * .21) * .5 * Math.min(1, v / 60), door: smooth((t - OPEN) / .4), v };
  }
  const y0 = () => G.b.floor - 1.5;
  function draw(c, q = pose()) { // 배경 바로 앞, 사람과 시체의 뒤
    if (!G.b.raid) return; if (q.x > G.cam + VIEW + 30 || q.x + 145 < G.cam) return; art = art || body(); tire = tire || wheel(); leaf = leaf || rearDoor(); const y = y0(), w = q.door;
    c.save(); c.globalAlpha = .5; P(c, '#050609', [[q.x + 2, y - 2], [q.x + 134, y - 2], [q.x + 139, y + 2.5], [q.x - 4, y + 2.5]]); c.restore();
    c.save(); c.translate(q.x + 68, y - 13); c.rotate(q.tilt); c.translate(-68, 13 + q.drop); if (w > .02) { c.save(); c.translate(1, -14); c.scale(w, 1); blit(c, leaf, -15, -44); c.restore(); } c.drawImage(art, -20, -80, art.width / HD, art.height / HD); c.restore();
    for (const x of WHEEL) { c.save(); c.translate(hq(q.x + x), hq(y - WR)); c.rotate(q.roll); c.drawImage(tire, -15, -15, 30, 30); c.restore(); }
    if (on) for (let i = 0; i < 7; i++) { const t = on.t - STOP + .7 - i * .09, k = t / 1.1; if (k < 0 || k > 1) continue; c.save(); c.globalAlpha = .22 * (1 - k); c.fillStyle = '#b9b4ae'; c.beginPath(); c.arc(PARK + WHEEL[i % 2] - 8 - k * 16 - i * 2, y - 2 - k * 7, 2 + k * 7, 0, 7); c.fill(); c.restore(); } // 멈추는 바퀴에서 이는 먼지
  }
  function lights(cam, q = pose()) { // 조명 그림에 더하는 빛
    if (!G.b.raid || q.x > cam + VIEW + 260) return; const x = q.x - cam, y = y0(), [r, b] = flash(); light(x + 66, y - 36, 118, [150, 156, 172], .62); for (const [d, a, k] of [[150, .8, 44], [186, .55, 60], [236, .34, 80]]) light(x + d, y - 16, k, [255, 240, 205], a); if (r) light(x + 82, y - 62, 120, [255, 50, 40], .75); if (b) light(x + 90, y - 62, 120, [50, 100, 255], .85);
  }
  function glow(c, q = pose()) { // 스스로 빛나는 것
    if (!G.b.raid) return; const x = q.x, y = y0() + q.drop, [r, b] = flash(), halo = (X, Y, k, col, a) => { const g = c.createRadialGradient(X, Y, 0, X, Y, k); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(X - k, Y - k, k * 2, k * 2); }; if (x > G.cam + VIEW + 60 || x + 190 < G.cam) return;
    R(c, '#fff8e0', x + 130, y - 26, 3.5, 4); halo(x + 133, y - 24, 17, '255,244,214', .6); P(c, 'rgba(255,244,214,.05)', [[x + 134, y - 26], [x + 230, y - 44], [x + 230, y - 1], [x + 134, y - 22]]); P(c, 'rgba(255,244,214,.06)', [[x + 134, y - 25], [x + 190, y - 32], [x + 190, y - 6], [x + 134, y - 23]]);
    R(c, r ? '#ff6a58' : '#5c1a18', x + 81, y - 62, 5, 2.5); R(c, b ? '#7db0ff' : '#182c5c', x + 87, y - 61.5, 5, 2.5); if (r) halo(x + 83.5, y - 61, 20, '255,60,48', .65); if (b) halo(x + 89.5, y - 60.5, 22, '70,120,255', .7); const br = on && on.t < STOP + .5; R(c, br ? '#ff5a48' : '#7c221c', x - .5, y - 30, 1.5, 3.5); if (br) halo(x, y - 28, 13, '255,50,40', .5);
  }
  // ---------- 진행 ----------
  function start() { // 준비 화면에서 작전을 시작하면 불린다
    const p = G.p, all = [p, ...G.raid.squad]; on = { t: 0, cam: G.cam, all: all.map((q, i) => ({ q, at: OUT + i * GAP, x: q.x, y: q.y, kneel: q.kneel, sn: 0 })), did: {} }; for (const m of G.raid.squad) m.kneel = false; game.mode = 'ride'; place(0);
  }
  function place(dt) { // 사람마다 지금 있어야 할 자리
    const t = on.t, X = PARK; let busy = false; for (const a of on.all) {
      const q = a.q, s = t - a.at; q.vx = 0; if (s < 0) { a.st = 'in'; busy = true; q.x = pose().x + 40; q.y = a.y; q.face = 1; continue; }
      if (s < .72) busy = true; if (s < .45) { a.st = 'door'; q.x = X + 12 - 19 * s / .45; q.y = a.y - STEP - 1.5; q.face = -1; q.amp = 5; q.phase += dt * 9; q.crouch = 0; }
      else if (s < .72) { const k = (s - .45) / .27; a.st = 'hop'; q.x = X - 7 - 9 * k; q.y = a.y - (STEP + 1.5) * (1 - k * k) - Math.sin(k * 3.14) * 2.5; q.amp = 0; q.phase = 0; q.crouch = .3 * k; q.face = -1; }
      else { if (a.st === 'hop' || a.st === 'door') { a.st = 'land'; if (dt) Snd.land(); } const u = s - .72, h = Math.max(0, u - .26), d = a.x - (X - 16), run = Math.min(d, RUN * (h < .3 ? h * h / .6 : h - .15)); q.y = a.y; q.x = X - 16 + run; q.face = u > .12 ? 1 : -1; q.crouch = .85 * Math.max(0, 1 - u / .34); const go = h > 0 && run < d; q.amp += ((go ? 7.5 : 0) - q.amp) * Math.min(1, dt * 14); if (go) { const o = q.phase; q.phase += dt * RUN * .15 * Math.min(1, h / .3); if (Math.floor(o / 3.14) !== Math.floor(q.phase / 3.14)) Snd.step(false, q !== G.p); } else if (run >= d) q.phase = 0; if (run < d || q.amp > .3) busy = true; }
    } return busy;
  }
  function tick(dt) {
    on.t += dt; G.t += dt; const t = on.t, once = (k, at, fn) => { if (t >= at && !on.did[k]) { on.did[k] = 1; fn(); } }; once('brake', STOP - .55, () => Snd.brake(PARK + 60)); once('door', OPEN - .42, () => Snd.hatch(PARK)); /* 손잡이를 당기고 0.42초 뒤 걸쇠가 풀릴 때 문이 열린다 */ const busy = place(dt); G.cam = on.cam * smooth((t - OUT - 1) / 2.2); if (!busy) finishUp();
  }
  function finishUp() { // 컷신이 끝난 자리는 컷신이 없을 때 시작하는 자리와 똑같다
    for (const a of on.all) { Object.assign(a.q, { x: a.x, y: a.y, vx: 0, face: 1, phase: 0, amp: 0, crouch: 0 }); if (a.q !== G.p) a.q.kneel = a.kneel; } G.cam = on.cam; on = null; game.mode = !game.test && !document.hasFocus() ? 'pause' : 'play'; game.sel = 0;
  }
  const who = q => on && on.all.find(a => a.q === q), hid = q => { const a = who(q); return !!a && a.st === 'in'; }; // 아직 차 안에 있어 그리지 않는다
  function clip(c, q) { const a = who(q); if (!a || a.st !== 'door') return false; c.save(); c.beginPath(); c.rect(PARK - 80, 0, 80, G.H); c.clip(); return true; } // 문턱을 넘는 동안은 차체 밖으로 나온 만큼만 보인다
  function overlay(c) { // 위아래의 검은 띠와 글
    const t = on.t, [a, b] = Raid.title(); R(c, '#07080c', 0, PY, VW, GH - PY); R(c, '#07080c', 0, 0, VW, 22 * smooth(t / .6)); if (t < .8) { c.fillStyle = `rgba(7,8,12,${1 - t / .8})`; c.fillRect(0, 0, VW, PY); } c.globalAlpha = smooth((t - .4) / .6); T(c, a, 24, PY + 34, '#fff', 24); T(c, b, 24, PY + 54, '#a9b0c0'); c.globalAlpha = 1; T(c, 'Esc 건너뛰기', 616, PY + 54, '#ffcf6b', 11, 'right');
  }
  const engine = () => { if (!on) return null; const q = pose(), s = on.t - STOP; return { x: q.x + 110, k: Math.min(1, q.v / 150), g: s < 1.6 ? 1 : Math.max(0, 1 - (s - 1.6) / .8) }; }; // 다 내릴 무렵 시동을 끈다
  const by = k => (...a) => air() ? Infil[k](...a) : { start, tick, draw, lights, glow, hid, overlay }[k](...a);
  return { start: by('start'), tick: by('tick'), draw: by('draw'), lights: by('lights'), glow: by('glow'), hid: by('hid'), overlay: by('overlay'), van: { draw, lights, glow, WR }, clip, engine, BACK: PARK - 16, skip: () => { if (on) finishUp(); else Infil.skip(); }, reset: () => { on = null; Infil.reset(); }, get on() { return on || Infil.on; } };
})();
