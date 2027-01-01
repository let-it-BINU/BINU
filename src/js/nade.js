// M67 세열 수류탄: 무장 선택과 별개로 누구나 두 개씩 가지고 시작한다
// G 두 손으로 들기 > 좌클릭을 누르고 있으면 핀을 뽑고 던질 자세 > 놓으면 던진다. 핀을 뽑은 채 R이면 레버를 날려 미리 태운다(쿠킹)
// 피해는 둘로 나눈다. 폭압(BLAST)은 가까이서만 세고 방탄복을 무시하며, 파편(FRAG)은 멀리 가지만 벽, 문, 방탄복에 막힌다. 둘 다 벽 너머로는 닿지 않는다
const Nade = (() => {
  const MAX = 2, FUSE = 4.5; // FUSE: 레버가 떨어진 뒤 터지기까지의 초(M213 신관은 4~5초)
  // 시간은 영상에서 쟀다. youtu.be/OwLzYJLtsVU 의 5.72(고리를 당김) 6.05(팔을 벌림) 6.40(귀 옆에 멈춤), 8.24(던지기 시작) 8.52(손을 떠남) 8.80(팔이 내려옴)
  const PULL = .33, COCK = .68, LET = .28, END = .56, FLICK = .2, DRAW = .82, STOW = .6; // DRAW: 총을 앞 슬링에 걸고 허리 파우치에서 꺼내 두 손으로 쥐기까지, STOW: 그 반대
  const BLAST = { r: 88, d: 320, me: 95 }, FRAG = { r: 360, n: 130, d: 34, me: 11 }; // 22가 1m. 폭압은 4m, 파편은 15m까지. d: 좀비와 사람, me: 플레이어가 받는 피해(파편은 한 조각에)
  const G1 = 300, VMIN = 110, VMAX = 430, R0 = 2;
  const N = () => G && G.nade, out = () => !!(G && G.nade && G.nade.s), armed = () => out() && G.nade.pin, left = () => G && G.nade ? G.nade.n : 0;
  const give = () => { G.nade = { n: Sim.on || Intro.on ? 0 : MAX, s: '', t: 0, pin: false, cook: 0, down: false, up: false, live: [], dust: [] }; };
  const fill = () => { const q = N(); if (!q || Intro.on || Sim.on) return 0; const k = MAX - q.n - (q.s && q.s !== 'done' ? 1 : 0); q.n += Math.max(0, k); return Math.max(0, k); }; // 손에 든 것은 n에서 이미 뺐다
  const short = () => !!N() && !Intro.on && fillable() > 0, fillable = () => MAX - N().n - (N().s && N().s !== 'done' ? 1 : 0);
  // ---------- 조작 ----------
  function take() {
    const q = N(), p = G.p; if (!q.n) return say('수류탄이 없다. 보급 상자나 탄약 가방에서 채운다'); if (p.sprint) return say('달리는 중에는 손을 쓸 수 없다'); if (G.swap > 0 || p.shove > .2) return;
    if (Gear.out()) { if (Intro.bare()) return; G.gear.out = false; G.gear.t = 0; } cur().stow(); keys.KeyR = keys.KeyQ = false; G.qT = G.rT = 9; G.tube = false; p.point = p.hip = 0; G.hintT = 0; q.n--; q.s = 'draw'; q.u = 0; q.t = 0; q.f = aimed(); q.face = p.face; q.turn = 0; q.want = false; q.pin = false; q.cook = 0; q.down = q.up = false; mouse.l = mouse.lp = false; Snd.cloth(); say('수류탄: 좌클릭을 누르고 있으면 핀을 뽑는다');
  }
  function away(quiet) { const q = N(); if (!out() || q.pin || q.s === 'throw' || q.s === 'done') return false; q.s = ''; q.n++; G.swap = .3; if (!quiet) { Snd.cloth(); Snd.raise(cur().type); } return true; } // 곧바로 놓는다
  function back() { const q = N(); if (q.s !== 'draw') q.u = 1; q.s = 'stow'; q.t = 0; q.down = false; Snd.cloth(); } // 꺼낸 순서를 거꾸로 밟아 집어넣는다
  function key(code) { // 참이면 평소의 조작으로 넘기지 않는다
    const q = N(); if (!q) return false; if (code === 'KeyG') { if (Intro.on) return true; if (!out()) take(); else if (q.s === 'stow') { q.s = 'draw'; Snd.cloth(); } else if (q.s === 'draw' || q.s === 'hold' || q.s === 'pull' && !q.pin) back(); else if (q.pin) say('핀을 뽑은 수류탄은 집어넣을 수 없다. 던져라'); return true; }
    if (!out()) return false; if (code === 'KeyR') { if (q.s === 'pull' && q.pin) q.want = true; /* 팔을 벌리는 중에 누르면 자세를 잡자마자 */ else if (q.s === 'cock' && !q.cook) { q.cook = .0001; q.flick = .001; spoon(G.p.x - G.p.face * 4, G.p.y - 30, -G.p.face * 60, -120); Snd.nade('lever', G.p.x); say('레버를 날렸다. 4.5초 뒤에 터진다'); } else if (q.s === 'draw' || q.s === 'stow') return true; else if (!q.pin) say('핀을 먼저 뽑아야 한다. 좌클릭을 누르고 있는다'); return true; }
    if (/^Digit[123]$/.test(code) || code === 'KeyV') { if (q.pin) { say('핀을 뽑은 수류탄부터 던져라'); return true; } const same = code !== 'Digit3' && code !== 'KeyV' && inSlot(code[5] - 1) === cur(); if (same && q.s !== 'throw' && q.s !== 'done') { if (q.s !== 'stow') back(); } else away(); return same; }
    return /^Key[QFCEB]$|^Space$/.test(code) ? (say('G를 누르면 수류탄을 집어넣는다'), true) : false;
  }
  addEventListener('mouseup', e => { if (e.button === 0 && G && game.mode === 'play' && out()) letGo(); });
  const letGo = () => { const q = N(); q.down = false; q.up = true; };
  function spoon(x, y, vx, vy) { G.cases.push({ x, y, vx, vy, r: 0, t: 0, type: 'link', spoon: true }); } // 날아가는 레버. 고리도 같은 것을 쓴다
  function tick(dt) { // 손에 든 동안. 플레이어가 살아서 움직일 때만 흐른다
    const q = N(), p = G.p; if (!out()) return; if (mouse.l || mouse.lp) { q.down = true; q.up = false; mouse.l = mouse.lp = false; } // 총이 나가지 않게 가져간다
    if (Grab.on()) { if (q.pin) { say('수류탄을 떨어뜨렸다!'); drop(); } else away(true); return; }
    if (q.s !== 'throw' && q.s !== 'done') { const g = aimed(), e = 1 - Math.exp(-dt * 13); if (q.face !== p.face) { q.face = p.face; q.turn = TURN; q.f = g; } for (const k in g) q.f[k] += (g[k] - q.f[k]) * e; } q.turn = Math.max(0, q.turn - dt); // 던지기 시작하면 자세가 굳는다
    q.t += dt; if (q.cook && q.s !== 'done') { q.flick += dt; if ((q.cook += dt) >= FUSE) { const [x, y] = hand(); q.s = ''; q.pin = false; return burstAt(x, y, true); } }
    if (q.s === 'draw') { const u = q.u; q.u = Math.min(1, u + dt / DRAW); if (u < .46 && q.u >= .46) Snd.slot(); if (u < .8 && q.u >= .8) Snd.cloth(); if (q.u >= 1) { q.s = 'hold'; q.t = 0; } }
    else if (q.s === 'stow') { const u = q.u; q.u = u - dt / STOW; q.down = false; if (u >= .5 && q.u < .5) Snd.slot(); if (q.u <= 0) { q.s = ''; q.n++; G.swap = .15; Snd.raise(cur().type); } }
    else if (q.s === 'hold') { if (q.down && G.swap <= 0) { q.s = 'pull'; q.t = 0; Snd.cloth(); } }
    else if (q.s === 'pull') {
      if (!q.pin && !q.down) { q.s = 'hold'; q.t = 0; } else if (!q.pin && q.t >= PULL) { q.pin = true; Snd.nade('pin', p.x); spoon(p.x + p.face * 10, p.y - 24, p.face * 40, -60); }
      if (q.t >= COCK) { q.s = 'cock'; q.t = 0; if (q.want) { q.want = false; key('KeyR'); } }
    } else if (q.s === 'cock') { if (q.up && !q.down) { q.s = 'throw'; q.t = 0; q.v = speed(); Snd.nade('swing', p.x); } }
    else if (q.s === 'throw') { q.v = speed(); if (q.t >= LET) { const [x, y] = hand(); q.live.push({ x, y, vx: q.v[0], vy: q.v[1], r: 0, t: q.cook, n: 0, st: born() }); if (!q.cook) { spoon(x, y, q.v[0] * .55 - p.face * 30, q.v[1] * .6 - 40); Snd.nade('lever', x); } q.pin = false; q.cook = 0; q.s = 'done'; p.up = Math.max(0, p.up - 12); p.upWait = .6; G.naded = (G.naded || 0) + 1; } }
    else if (q.s === 'done' && q.t >= END) { q.s = ''; G.swap = .3; Snd.cloth(); Snd.raise(cur().type); }
  }
  function drop() { const q = N(), p = G.p; q.live.push({ x: p.x + p.face * 5, y: p.y - 18, vx: p.face * 20, vy: -20, r: 0, t: q.cook || .0001, n: 0, st: born() }); if (!q.cook) Snd.nade('lever', p.x); q.s = ''; q.pin = false; q.cook = 0; }
  // ---------- 궤적 ----------
  // 궤적에 맞춘 자세. f: { el: 던지는 각도(위가 +), w: 세기 0~1, u: 아래로 던지기 0~1 }. 가깝거나 내리막으로 살짝 던질 때는 팔을 아래로 휘둘러 굴리듯 놓는다
  const TURN = .2, ramp = (v, a, b) => ease(clamp((v - a) / (b - a), 0, 1));
  const aimed = () => { const [vx, vy] = speed(G.p.x + G.p.face * 10, G.p.y - 32 + G.p.crouch * 6), v = Math.hypot(vx, vy), el = Math.atan2(-vy, Math.abs(vx)), w = clamp((v - VMIN) / (VMAX - VMIN), 0, 1); return { el, w, u: Math.max(ramp(w, .28, .17), ramp(el, -.3, -.55) * ramp(w, .7, .5)) }; };
  const faceTo = mx => { const q = N(), p = G.p; return q.s === 'throw' || q.s === 'done' || Math.abs(mx - p.x) < 6 ? p.face : mx > p.x ? 1 : -1; }; // 든 동안에는 늘 던질 쪽을 본다. 계단을 오르내리거나 뒤로 걸을 때도 같다
  const offOf = f => { const a = clamp(.35 + f.el * .75, -.5, 1.35), b = clamp(f.el * .5 - .25, -.7, .6); return lerp2([13.8 * Math.cos(a), -13.8 * Math.sin(a)], [12.5 * Math.cos(b), -12.5 * Math.sin(b)], f.u); }; // 손을 떠나는 순간의 오른손(어깨에서)
  function hand() { const p = G.p, h = offOf(N().f || { el: .35, w: .5, u: 0 }), y = p.y - 23 + h[1] + p.crouch * 6, x = p.x + p.face * Math.max(4, h[0] - 1); for (let i = 0; i <= 10; i += 2) if (solid(p.x + p.face * (i + 2), y)) return [p.x, y]; return [x, y]; } // 손을 떠나는 자리. 벽에 붙어 있으면 몸 쪽으로 당긴다
  function speed(x, y) { // 방향은 커서 쪽, 세기는 커서까지의 거리
    if (x === undefined) [x, y] = hand(); const dx = mouse.x / ZOOM + G.cam - x, dy = mouse.y / ZOOM + G.camY - y, d = Math.hypot(dx, dy) || 1, v = clamp(VMIN + d * 1.35, VMIN, VMAX), face = G.p.face; let a = Math.atan2(dy, Math.max(4, dx * face)); a = clamp(a, -1.45, 1.1); return [Math.cos(a) * v * face, Math.sin(a) * v];
  }
  const DT = 1 / 120;
  // 계단. o.st: { s: 계단, n: 아래층의 번호, leg: 1 아래 절반, 2 위 절반 }. 층계의 모양은 그림과 같은 칸 수로 잰다
  const born = () => { const q = G.p.stair; return q ? { s: q.st, n: q.n, leg: q.leg } : null; }; // 계단 위에서 던지면 그 계단에서 시작한다
  const inWell = (x, y0, y1, vx) => { for (const s of G.b.stairs || []) { const d = Math.sign(s.x1 - s.x0), u = (x - s.x0) * d; if (u < 0 || u >= Math.abs(s.x2 - s.x0) || !s.ext && vx * d <= 0) continue; for (let n = (s.lo || 0) + 1; n <= (s.hi ?? s.f.length - 1); n++) if (y0 <= s.f[n] + 1 && y1 >= s.f[n]) return { s, n: n - 1, leg: u < Math.abs(s.x1 - s.x0) ? 2 : 1 }; } return null; }; // 내려가는 입구로 넘어왔는지. 입구 쪽에서 들어올 때만 떨어지고, 반대쪽에서 오면 난간에 막혀 그 층에 남는다
  const tread = ({ s, n, leg }, u) => { const L1 = Math.abs(s.x1 - s.x0), N = s.esc ? 16 : 12, F = s.f[n], T_ = s.f[n + 1], M = (F + T_) / 2; if (u < 0) return leg === 1 ? F : T_; if (u >= L1) return M; const i = Math.floor(u / L1 * N); return leg === 1 ? F + (M - F) * (i + 1) / N : T_ + (M - T_) * i / N; }; // 그 자리의 디딤판 높이
  function roll(o) { // 계단 위의 한 걸음. 디딤판마다 통통 튀며 내려가고, 층계참의 벽을 맞고 돌아 아래 절반으로 이어진다
    const q = o.st, s = q.s, d = Math.sign(s.x1 - s.x0), L1 = Math.abs(s.x1 - s.x0), L2 = Math.abs(s.x2 - s.x0), up = s.f[q.n + 1]; let hit = 0, nx = o.x + o.vx * DT; o.vy += G1 * DT; let ny = o.y + o.vy * DT, u = (nx - s.x0) * d;
    if (u > L2 - R0) { if (o.y + R0 <= up) { o.st = null; return fly(o); } hit = Math.abs(o.vx); o.vx = -d * Math.max(50, hit * .6); nx = o.x; u = (nx - s.x0) * d; } // 층계참의 벽. 위층보다 높이 뜬 것은 그대로 넘어간다
    if (u >= (L1 + L2) / 2) q.leg = 1; if (tread(q, u) < o.y + R0 - 1) { hit = Math.max(hit, Math.abs(o.vx)); o.vx *= -.4; nx = o.x; u = (nx - s.x0) * d; } // 위로 굴러가다 윗단의 앞면에 부딪힌다
    const top = tread(q, u); if (o.vy >= 0 && ny + R0 >= top) { ny = top - R0; if (o.vy > 30) { hit = Math.max(hit, o.vy); o.vy *= -.34; } else o.vy = 0; const dn = (q.leg === 1 ? -1 : 1) * d, v = o.vx * dn, w = s.esc ? 125 : 92; o.vx = dn * (v < w ? Math.min(w, v + 420 * DT) : Math.max(w, v - 90 * DT)); } // 디딤판 끝에서 늘 아래로 흐른다
    o.x = nx; o.y = ny; if (u < 0) o.st = null; return hit;
  }
  function fly(o) { // 한 걸음(DT). 미리 보는 궤적과 실제가 같은 셈을 쓴다. 튀면 부딪힌 빠르기를 돌려준다
    if (o.still) return 0; if (o.st) return roll(o); let hit = 0; const ox = o.x, oy = o.y; o.vy += G1 * DT; let nx = ox + o.vx * DT, ny = oy + o.vy * DT; const sx = Math.sign(o.vx);
    if (sx && solid(nx + sx * R0, oy - 1)) { hit = Math.abs(o.vx); o.vx *= -.38; nx = ox; }
    if (o.vy >= 0 && (o.st = inWell(nx, oy + R0, ny + R0, o.vx))) { o.x = nx; o.y = ny; return hit; }
    if (o.vy >= 0) { const v = tile(nx, ny + R0), top = Math.floor((ny + R0) / TS) * TS; if (v === 1 || v === 3 || v === 2 && oy + R0 <= top + 1) { ny = top - R0; if (o.vy > 45) { hit = Math.max(hit, o.vy); o.vy *= -.34; o.vx *= .6; } else { o.vy = 0; const s = Math.abs(o.vx) - 150 * DT; if (s <= 0) { o.vx = 0; o.still = true; } else o.vx = s * Math.sign(o.vx); } } }
    else if (solid(nx, ny - R0)) { hit = Math.max(hit, -o.vy); o.vy *= -.4; ny = oy; }
    o.x = nx; o.y = ny; return hit;
  }
  function path(v, t0) { const [x, y] = hand(), o = { x, y, vx: v[0], vy: v[1], st: born() }, pts = [[x, y]]; let first = null, t = t0; for (let i = 1; t < FUSE && !o.still; i++) { const h = fly(o); t += DT; if (h && !first && o.vy <= 0) first = [o.x, o.y]; if (i % 6 === 0) pts.push([o.x, o.y]); if (o.y > G.H + 40) break; } return { pts, first, end: [o.x, o.y], air: t >= FUSE && !o.still }; }
  function live(dt) { // 날아가고 구르는 수류탄과 먼지. 쓰러진 뒤에도 흐른다
    const q = N(); if (!q) return; if (out() && game.mode === 'dead') q.pin ? drop() : away(true);
    for (const o of [...q.live]) { o.acc = (o.acc || 0) + dt; while (o.acc >= DT) { o.acc -= DT; const h = fly(o); o.t += DT; o.r += o.vx * DT * (o.vy ? .06 : .3); if (h > (o.st ? 32 : 50)) { Snd.nade('bounce', o.x, clamp(h / 300, .15, 1)); if (!o.n++) noise(o.x, 1, o.y, 120); } } if (o.t >= FUSE || o.y > G.H + 60) { q.live.splice(q.live.indexOf(o), 1); if (o.y <= G.H + 60) burstAt(o.x, o.y); } }
    for (const d of q.dust) { d.t += dt; const k = Math.exp(-dt * 4.5); d.vx *= k; d.vy = d.vy * k - 5 * dt; const nx = d.x + d.vx * dt; if (!solid(nx, d.y)) d.x = nx; const ny = d.y + d.vy * dt; if (!solid(d.x, ny)) d.y = ny; } q.dust = q.dust.filter(d => d.t < d.life);
  }
  // ---------- 폭발 ----------
  const open = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4); for (let i = 1; i < n; i++) if (solid(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; }; // 사이에 벽이나 닫힌 문이 없는지
  function burstAt(x, y, inHand) {
    const p = G.p, Y = y - 3, play = game.mode === 'play', hitB = new Set(), hitF = new Set(); Snd.boom(x); G.shake = Math.max(G.shake, 11 * clamp(1.3 - Math.abs(p.x - x) / 500, .3, 1)); G.flashes.push({ x, y: Y, t: .07, boom: 1, nade: 1 }); noise(x, 3, y, 500);
    const low = z => z.crawl || z.lie ? 5 : 16, near = [...G.z].filter(z => !z.hid && Math.abs(z.x - x) < FRAG.r + 20), folk = [...G.folk], press = d => Math.pow(Math.max(0, 1 - d / BLAST.r), 1.5);
    // 막힌 곳을 먼저 재고 나서 문과 판자를 부순다
    const pushed = [...near, ...folk].map(z => [z, Math.hypot(z.x - x, z.y - low(z) - Y)]).filter(([z, d]) => d < BLAST.r && open(x, Y, z.x, z.y - low(z))), rays = [];
    // 1. 파편: 사방으로 퍼지는 조각 하나하나가 처음 닿는 몸이나 벽에 박힌다. 멀수록 성기다
    const sum = new Map(), bodies = [...near, ...folk]; let mine = 0;
    for (let i = 0; i < FRAG.n; i++) {
      const a = -Math.PI * (i + Math.random()) / FRAG.n + (Math.random() < .12 ? .12 : 0), ca = Math.cos(a), sa = Math.sin(a), far = Math.min(FRAG.r, 24 / Math.max(.02, Math.random())); let X = x, Yy = Y, k = 3, pass = 0; const seen = new Set(); // far: 화면 밖(앞뒤)으로 벗어나는 조각까지 쳐서 거리의 제곱에 반비례하게 줄인다
      for (; k < far; k += 2.5) {
        X = x + ca * k; Yy = Y + sa * k; if (Yy < -20) break; if (solid(X, Yy)) { if (i % 3 === 0) { part(X, Yy, -ca * rand(20, 70), rand(-50, 20), .35, '#c9c2b4', 1, 260); } if (i % 24 === 0) Snd.wall(X); break; }
        const br = G.b.barrels.find(q => Math.abs(X - q.x) < 8 && Yy < q.y && Yy > q.y - 22); if (br) { br.hp -= FRAG.d; if (br.hp <= 0) explode(br); break; }
        const tg = G.b.targets.find(q => !(q.down > 0) && Math.abs(X - q.x) < 7 && Yy < q.y && Yy > q.y - 36); if (tg) { tg.hit = .25; tg.n = (tg.n || 0) + 1; hitF.add(tg); break; }
        if (!inHand && Math.abs(X - p.x) < 5.5 && Yy < p.y && Yy > p.y - p.h) { mine++; break; }
        const z = bodies.find(q => !seen.has(q) && Math.abs(q.x - X) < 34 && zone(q, X, Yy)); if (!z) continue;
        seen.add(z); hitF.add(z); const zn = zone(z, X, Yy), pt = hitPart(z, zn, Yy), s = sum.get(z) || { d: 0, head: 0, parts: {}, ca }; let m = FRAG.d * clamp(1.15 - k / 460, .4, 1); sum.set(z, s);
        if (plated(z, pt)) { s.d += m * PLATE[pt]; clang(z, X, Yy, Math.sign(ca)); break; } // 방탄복과 헬멧은 파편을 막는다
        if (zn === 'head') { m *= 3; s.head += m; } else if (pt !== 'body') m *= .7; s.d += m; s.parts[pt] = (s.parts[pt] || 0) + m; if (!z.folk && s.n !== 6) { s.n = (s.n || 0) + 1; wound(z, pt, z.lie ? z.y - 8 : Yy, 'shotgun', Math.sign(ca) || 1); bleed(z, X, Yy, ca, 'pistol'); } if (pass++ || Math.random() > .3) break;
      }
      if (i % 3 === 0) rays.push([x + ca * 6, Y + sa * 6, X, Yy]);
    }
    for (const r of rays) G.tracers.push({ x0: r[0], y0: r[1], x1: r[2], y1: r[3], t: .045 });
    // 2. 폭압: 가까운 몸을 통째로 밀치고 찢는다. 방탄복이 소용없다
    for (const [z, d] of pushed) { const m = BLAST.d * press(d), dir = Math.sign(z.x - x) || 1; hitB.add(z); if (z.folk) { if (G.folk.includes(z)) Raid.hitMan(z, m, dir, false, { body: m }, 'boom'); continue; } if (!G.z.includes(z)) continue; damage(z, m, dir, d < 40, { body: m * .4, legF: rand(0, m * .6), legB: rand(0, m * .6), armF: rand(0, m * .5), armB: rand(0, m * .5) }, 'boom'); if (z.hp > 0) { z.vx = dir * (60 + 200 * press(d)); z.vy = -60 - 120 * press(d); z.stun = Math.max(z.stun, 1 + press(d)); z.pushed = .5; } }
    for (const [z, s] of sum) if (z.folk) { if (G.folk.includes(z)) Raid.hitMan(z, s.d, s.ca, s.head > s.d * .4, s.parts, 'frag'); } else if (G.z.includes(z) && z.hp > 0) damage(z, s.d, s.ca, s.head > s.d * .4, s.parts, 'frag');
    const me = Math.hypot(p.x - x, p.y - 16 - Y), mb = inHand ? 150 : me < BLAST.r && open(x, Y, p.x, p.y - 16) ? BLAST.me * press(me) : 0, mf = Math.min(80, mine * FRAG.me);
    G.nadeHit = { blast: hitB.size, frag: hitF.size, me: [Math.round(mb), Math.round(mf)] };
    for (const o of [...G.b.barrels]) if (Math.hypot(o.x - x, o.y - 10 - Y) < 60) { o.hp = 0; explode(o); } for (const o of [...G.b.boards]) if (Math.hypot(o.x * TS + 8 - x, (o.y + o.h / 2) * TS - Y) < 58) breakBoard(o);
    if (G.raid) for (const d of G.b.doors) if (!d.open && Math.abs(d.y - y) < 20 && Math.abs(d.x * TS + 8 - x) < 50) { d.n = 0; Raid.openDoor(d, Math.sign(d.x * TS + 8 - x) || 1); Snd.smash(d.x * TS); }
    // 영상의 폭발은 불길 없이 한순간 번쩍이고 잿빛 먼지가 0.3초 만에 퍼진다
    const q = N(); for (let i = 0; i < 30; i++) { const a = -Math.random() * Math.PI, v = rand(60, 520), up = i < 9; q.dust.push({ x: x + rand(-3, 3), y: Y, vx: up ? rand(-40, 40) : Math.cos(a) * v, vy: up ? -rand(120, 330) : Math.sin(a) * v * .55, t: -rand(0, .03), life: rand(1.1, 2.6), s: rand(14, 30), c: Math.random() * 3 | 0, k: Math.random() * 4 | 0 }); }
    for (let i = 0; i < 26; i++) part(x, Y, rand(-230, 230), rand(-300, -20), rand(.4, 1), pickOf(['#5d564c', '#3a3630', '#8a8172', '#ffe9a3']), rand(1, 3) | 0, 520); if (tile(x, y + 6)) { stain('rgba(18,16,16,.55)', x - 13, y + R0 - 1, 26, 1); stain('rgba(18,16,16,.5)', x - 7, y + R0 - .5, 14, 1.5); }
    if (play) { if (mb + mf >= 1) { if (inHand) p.inv = 0; hurt(mb + mf, Math.sign(p.x - x) || -p.face); } if (p.hp <= 0) return; say(mb + mf >= 1 ? `내가 맞았다: 폭압 ${Math.round(mb)}, 파편 ${Math.round(mf)}` : hitB.size + hitF.size ? `수류탄 명중: 폭압 ${hitB.size}, 파편 ${hitF.size}` : '수류탄이 빗나갔다'); }
  }
  // ---------- 그림. 사진(1080칸)에서 잰 자리를 그대로 쓴다. s: 사진 한 칸의 크기, (X, Y): 몸통 한가운데 ----------
  const OL = ['#6f7a4e', '#565f3c', '#3b422a'], GR = ['#5b7a62', '#3f5b49', '#25382d'], INK2 = '#0c0f0c';
  function pic(c, X, Y, s, o = {}) { // pin: 고리가 빠져나간 정도 0~1, lever: 레버가 떨어져 나간 정도 0~1
    const pin = o.pin || 0, lev = o.lever || 0, q = (x, y) => [X + (x - 543) * s, Y + (y - 670) * s], W = w => Math.max(.5, w * s), poly = (col, l) => P(c, col, l.map(([x, y]) => q(x, y))), ln = (col, a, b, w) => L(c, col, ...q(...a), ...q(...b), W(w)), ring = (col, x, y, r, w, n = 26) => { for (let i = 0; i < n; i++) { const a = i / n * TAUN, b = (i + 1) / n * TAUN; ln(col, [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(b) * r, y + Math.sin(b) * r], w); } }, disc = (rx, ry, x, y) => Array.from({ length: 36 }, (_, i) => [x + Math.cos(i / 36 * TAUN) * rx, y + Math.sin(i / 36 * TAUN) * ry]);
    poly(INK2, disc(325, 300, 543, 670)); poly(GR, disc(316, 291, 543, 670)); poly('rgba(160,196,168,.16)', disc(190, 120, 480, 520)); poly('rgba(190,220,196,.18)', disc(95, 50, 455, 480)); // 몸통
    if (s > .03) { for (let i = 0; i < 20; i++) { const a = -1 + i / 10, b = a + .1; ln('#1e2e25', [543 + 314 * a, 712 - 24 * a + 14 * Math.sqrt(1 - a * a)], [543 + 314 * b, 712 - 24 * b + 14 * Math.sqrt(Math.max(0, 1 - b * b))], 6); } micro(c, 'HAND FRAG', ...q(262, 610), '#d8c23c', .5); micro(c, 'DELAY M67', ...q(300, 760), '#d8c23c', .5); }
    poly(INK2, [[434, 290], [654, 290], [654, 400], [434, 400]]); poly(['#4d6a54', '#395241', '#223429'], [[443, 300], [645, 300], [645, 392], [443, 392]]); ln('#1d2a21', [443, 376], [645, 376], 10); // 목
    poly(INK2, [[428, 62], [480, 44], [700, 60], [700, 150], [756, 310], [740, 328], [428, 310]]); poly(['#aeb2a2', '#868b78', '#585d4c'], [[437, 72], [480, 56], [690, 72], [672, 150], [745, 306], [736, 318], [438, 300]]); poly('#d3d6c8', [[482, 298], [512, 250], [536, 232], [562, 246], [594, 300]]); poly(INK2, disc(12, 12, 560, 110)); ln('#5d6250', [462, 80], [462, 296], 7); // 신관 몸통과 구멍
    poly(INK2, disc(30, 30, 410, 98)); poly(['#a3a78e', '#767b60', '#4b5038'], disc(22, 22, 410, 98)); // 경첩 핀
    if (lev < 1) { const sw = lev * 1.5, c0 = Math.cos(-sw), s0 = Math.sin(-sw), f = l => l.map(([x, y]) => { const u = x - 430 + lev * 260, v = y - 80 - lev * 260; return [430 + u * c0 - v * s0, 80 + u * s0 + v * c0]; }); c.save(); c.globalAlpha *= 1 - lev * .5;
      poly(INK2, f([[380, 112], [440, 66], [470, 38], [660, 38], [722, 54], [742, 92], [892, 396], [924, 518], [922, 930], [890, 934], [864, 856], [864, 546], [834, 462], [638, 176], [644, 126], [662, 100], [486, 98], [440, 134], [392, 136]]));
      poly(OL, f([[390, 116], [444, 78], [474, 50], [656, 50], [712, 65], [728, 95], [880, 400], [912, 520], [910, 920], [898, 922], [890, 870], [875, 850], [875, 540], [845, 455], [650, 170], [655, 130], [680, 92], [478, 88], [436, 124], [394, 126]])); const e = f([[728, 100], [880, 404], [908, 524], [906, 900], [480, 54], [700, 66]]); ln('#98a374', e[0], e[1], 9); ln('#98a374', e[1], e[2], 9); ln('#8a9568', e[2], e[3], 8); ln('#a8b382', e[4], e[5], 9); c.restore(); }
    if (pin < 1) { const dx = pin * 420, dy = -pin * 90; c.save(); c.globalAlpha *= 1 - Math.max(0, pin - .6) * 2.5; const w = [[735, 325], [828, 288], [846, 252], [890, 238], [925, 290], [918, 322], [838, 358]].map(([x, y]) => [x + dx * .6, y + dy]); for (let i = 0; i + 1 < w.length; i++) ln(INK2, w[i], w[i + 1], 24); for (let i = 0; i + 1 < w.length; i++) ln('#9aa07c', w[i], w[i + 1], 11); // 안전 고리 철사
      ring(INK2, 685 + dx, 312 + dy, 139, 40); ring('#8f8a63', 685 + dx, 312 + dy, 139, 22); for (let i = 0; i < 9; i++) { const a = 3.5 + i * .16, b = a + .16; ln('#d6d1a4', [685 + dx + Math.cos(a) * 143, 312 + dy + Math.sin(a) * 143], [685 + dx + Math.cos(b) * 143, 312 + dy + Math.sin(b) * 143], 9); } poly(INK2, disc(20, 26, 688 + dx, 176 + dy)); poly(['#c8c392', '#8f8a63'], disc(12, 18, 688 + dx, 176 + dy)); if (pin > .05) ln('#b9b58a', [688 + dx, 180 + dy], [590 + dx, 200 + dy], 14); c.restore(); }
  }
  const TAUN = Math.PI * 2;
  function small(c, x, y, r, o = {}) { // 손에 들거나 날아가는 크기
    c.save(); c.translate(x, y); c.rotate(r || 0); c.scale(.85, .85); R(c, '#0d120e', -2, -2.5, 4, 5); R(c, '#0d120e', -2.5, -2, 5, 4); R(c, '#4a6a54', -2, -2, 4, 4); R(c, '#7d9c83', -1.5, -2, 2, 1); R(c, '#2b4033', -2, 1, 4, 1); R(c, '#d8c23c', -1, 0, 2, .5); R(c, '#0d120e', -1.5, -4.5, 3, 2); R(c, '#9ba083', -1, -4.5, 2, 1.5);
    if (!o.bare) { L(c, '#7b8556', 1, -4.5, 2.5, -2, 1); L(c, '#7b8556', 2.5, -2, 2.5, 1.5, 1); } if (!o.pulled) { R(c, '#d6d1a4', 1.5, -4, 1, .5); R(c, '#d6d1a4', 1, -3.5, .5, 1); R(c, '#d6d1a4', 2.5, -3.5, .5, 1); R(c, '#d6d1a4', 1.5, -2.5, 1, .5); } c.restore();
  }
  // ---------- 자세. 어깨에서 잰 두 손의 자리 [오른손, 왼손, 몸의 기울기, 내디딘 정도]. Gear.man이 부른다 ----------
  const HOLD_ = [[7, 7], [9, 6], .6, 0], PULLED = [[6, 5], [13, 1.5], 0, 0];
  // 꺼내기 [진행 0~1, 자세]: 총을 앞 슬링에 늘어뜨리고, 오른손이 허리 파우치로 내려가 덮개를 젖히고, 수류탄을 뽑아 올리면 왼손이 와서 받친다
  const PICK = [[0, [[7, 2], [12.5, 3.5], .6, 0]], [.14, [[5, 5], [10, 7], .8, 0]], [.28, [[3, 9], [7, 9], .6, 0]], [.44, [[.5, 9.5], [6, 8], 1.8, 0]], [.52, [[2, 7.5], [6.5, 8.5], 1.6, 0]], [.6, [[.5, 10], [7, 8.5], 2, 0]], [.78, [[7, 3.5], [8, 8.5], .6, 0]], [1, HOLD_]], GRIP = .6, SLING = .28;
  const pick = u => { for (let i = 1; i < PICK.length; i++) if (u <= PICK[i][0]) { const [a, A] = PICK[i - 1], [b, B] = PICK[i]; return mix(A, B, ease(clamp((u - a) / (b - a), 0, 1))); } return HOLD_; };
  // 각도와 세기로 만드는 자세. 높이 던질수록 몸을 젖히고 왼손이 하늘을 가리키며, 세게 던질수록 팔을 더 뒤로 빼고 발을 벌린다
  const cocked = f => { const up = Math.max(0, f.el), dn = Math.max(0, -f.el), a = clamp(f.el * .85 + .1, -.7, 1.3); return mix([[-5.5 - 3 * f.w, -5 + 5 * up - 4 * dn], [13 * Math.cos(a), -13 * Math.sin(a)], .4 - 2.6 * f.w - 2.6 * up + 2.4 * dn, .1 + .4 * f.w], [[-10, 7.5], [9.5, 3 - 3 * up + 2 * dn], 2.6 + dn - up * 1.5, .5], f.u); };
  const topOf = f => mix([[.5 - 2 * Math.max(0, f.el), -12.8], [10 - 2 * Math.max(0, f.el), 0], 1 - 1.5 * Math.max(0, f.el), .5], [[0, 12.8], [7, 5], 2.8, .55], f.u), offPose = f => mix([null, [6, 6], 2.4 + 2.2 * f.w - 2.2 * Math.max(0, f.el) + 1.4 * Math.max(0, -f.el), .5 + .5 * f.w], [null, [3, 8], 2.2, .6], f.u, offOf(f));
  const downOf = f => mix([[10 - 3 * Math.max(0, f.el), 6 - 5 * Math.max(0, f.el)], [3, 8], 2.8 + 2.4 * f.w - 1.6 * Math.max(0, f.el), .5 + .5 * f.w], [[11, -5], [2, 8], 1.6, .5], f.u);
  const mix = (a, b, u, h) => [0, 1, 2, 3].map(i => !i && h ? h : i < 2 ? lerp2(a[i], b[i], u) : a[i] + (b[i] - a[i]) * u);
  function pose() { const q = N(); return out() ? { k: 'nade', f: q.f, look: q.f.el * ({ pull: q.pin ? 1 : .5, cock: 1, throw: 1, hold: .5 }[q.s] || 0), turn: q.turn / TURN, s: q.s, t: q.t, pulled: q.pin, bare: q.cook > 0, n: q.n, u: q.u, moving: q.s === 'draw' || q.s === 'stow', gone: q.s === 'done' || (q.s === 'draw' || q.s === 'stow') && q.u < GRIP, lid: (q.s === 'draw' || q.s === 'stow') ? clamp(1 - Math.abs(q.u - .58) / .12, 0, 1) : 0, sling: q.s === 'draw' || q.s === 'stow' ? clamp(q.u / SLING, 0, 1) : 1, gun: cur().type } : null; }
  function stand(w) { const s = stand1(w); return w.turn > 0 && !w.moving ? mix(s, [[2, -3], [6, 1], .2, 0], Math.sin(Math.min(1, w.turn) * Math.PI / 2)) : s; } // 돌아설 때는 팔을 몸에 붙였다가 다시 편다
  function stand1(w) { const t = w.t, COCKED = cocked(w.f), TOP = topOf(w.f), OFF = offPose(w.f), DOWN = downOf(w.f); if (w.moving) return pick(w.u); if (w.s === 'pull') return t < PULL ? mix(HOLD_, PULLED, ease(t / PULL) ** 2) : mix(PULLED, COCKED, ease(clamp((t - PULL) / (COCK - PULL), 0, 1))); if (w.s === 'cock') return COCKED; if (w.s === 'throw') return t < LET * .55 ? mix(COCKED, TOP, ease(t / (LET * .55))) : mix(TOP, OFF, (t - LET * .55) / (LET * .45)); if (w.s === 'done') return t < LET + .24 ? mix(OFF, DOWN, ease(clamp((t - LET) / .24, 0, 1))) : DOWN; return HOLD_; }
  // ---------- 화면 ----------
  const PUFF = []; const puff = (k, s) => PUFF[k * 3 + s] || (PUFF[k * 3 + s] = (() => { const c = mk(24, 24), C = ['#8d8a84', '#6c6964', '#a8a49b'][s]; for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { const d = Math.hypot(x - 11.5, y - 11.5) + hash(k * 7 + Math.floor(Math.atan2(y - 11.5, x - 11.5) * 2.2)) * 3.4; if (d < 11) { c.globalAlpha = .75 * Math.min(1, (11.5 - d) / 5); c.fillStyle = y < 9 && d < 9 ? '#bdb9b0' : C; c.fillRect(x, y, 1, 1); } } return c.canvas; })());
  function world(c, vis) { const q = N(); if (!q) return; for (const o of q.live) if (vis(o.x)) small(c, hq(o.x), hq(o.y - .5), o.r, { bare: true, pulled: true }); for (const d of q.dust) if (vis(d.x) && d.t > 0) { const s = d.s * (.45 + 1.25 * (1 - Math.exp(-d.t * 7)) + d.t * .25); c.globalAlpha = clamp((d.life - d.t) / d.life, 0, 1) * .8; c.drawImage(puff(d.k, d.c), d.x - s / 2, d.y - s / 2, s, s); } c.globalAlpha = 1; }
  function arc(c) { // 던지기 전에 보는 궤적. 점은 0.05초 간격, 마름모는 처음 떨어지는 곳, 십자는 터지는 곳
    for (const f of G.flashes) if (f.nade) { const k = f.t / .07, r = 9 + 15 * (1 - k); c.globalAlpha = .5 + .5 * k; for (const [u, v] of [['#ffb45a', 1], ['#fff1c0', .66], ['#ffffff', .34]]) P(c, u, Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAUN, l = r * v * (i % 2 ? .62 : 1.15); return [f.x + Math.cos(a) * l, Math.min(f.y + 4, f.y + Math.sin(a) * l)]; })); c.globalAlpha = 1; } // 영상처럼 한순간만 보이는 섬광
    const q = N(), p = G.p; if (!out() || !['pull', 'cock', 'throw'].includes(q.s) || !q.pin || game.mode !== 'play' || q.s === 'throw' && q.t > LET) return; const w = path(speed(), q.cook), d = Math.hypot(w.end[0] - p.x, w.end[1] - p.y + 10), risk = d < 110 && open(w.end[0], w.end[1] - 3, p.x, p.y - 16), col = risk ? '#ff6a5a' : '#ffe9a8';
    w.pts.forEach(([x, y], i) => { c.globalAlpha = clamp(.95 - i * .006, .35, .95); R(c, '#0b0a10', x - 1, y - 1, 2.5, 2.5); R(c, col, x - .5, y - .5, 1.5, 1.5); }); c.globalAlpha = 1;
    if (w.first) { const [x, y] = w.first; for (const [k, r] of [['#0b0a10', 3.5], [col, 2.5]]) P(c, k, [[x - r, y], [x, y - r], [x + r, y], [x, y + r]]); } const [x, y] = w.end; for (const [k, l, h] of [['#0b0a10', 5, 2], [risk ? '#ff3b3b' : '#ff9a4a', 4.5, 1]]) { L(c, k, x - l, y - l, x + l, y + l, h); L(c, k, x - l, y + l, x + l, y - l, h); } T(c, `${Math.round(Math.abs(w.end[0] - p.x) / 22)}m${w.air ? ' 공중 폭발' : ''}${risk ? ' 위험!' : ''}`, x, y - 9, risk ? '#ff8b7a' : '#ffe9a8', 9, 'center');
  }
  function badge(c) { // 게임 화면 오른쪽 아래: 남은 개수
    const q = N(); if (!q || Intro.on || Sim.on || game.mode !== 'play' && game.mode !== 'pause') return; const n = q.n + (q.s && q.s !== 'done' ? 1 : 0); R(c, 'rgba(10,12,18,.62)', VW - 52, PY - 21, 48, 17); T(c, 'G', VW - 47, PY - 8, n ? '#ffcf6b' : '#6b7385'); for (let i = 0; i < MAX; i++) { c.globalAlpha = i < n ? 1 : .22; small(c, VW - 27 + i * 12, PY - 11, 0); } c.globalAlpha = 1;
  }
  function hud(c) { // 하단 가운데와 오른쪽
    const q = N(), pin = q.pin || q.s === 'done' ? 1 : q.s === 'pull' ? clamp((q.t - .1) / (PULL - .1), 0, 1) ** 2 * .75 : 0, lev = q.s === 'done' ? 1 : q.cook ? clamp(q.flick / FLICK, 0, 1) : 0; c.save(); c.beginPath(); c.rect(226, PY + 6, 198, 59); c.clip(); const mv = q.s === 'draw' || q.s === 'stow' ? (1 - ease(clamp((q.u - GRIP) / (1 - GRIP), 0, 1))) * 62 : 0; if (q.s !== 'done') pic(c, 318, PY + 45 + mv, .0605, { pin, lever: lev }); c.restore();
    R(c, '#1b1e27', 430, PY + 5, 204, 60); T(c, 'M67 세열 수류탄', 440, PY + 20, '#ffcf6b'); T(c, { draw: '파우치에서 꺼내는 중', stow: '파우치에 넣는 중', hold: '안전핀이 꽂혀 있다', pull: q.pin ? '핀을 뽑았다' : '핀을 뽑는 중', cock: q.cook ? '신관이 타고 있다!' : '핀을 뽑았다. 레버를 쥐고 있다', throw: '던진다', done: '던졌다' }[q.s], 440, PY + 35, q.cook ? '#ff8b7a' : '#e8edf2', 9);
    if (q.cook) { const k = clamp(1 - q.cook / FUSE, 0, 1); R(c, '#0b0d12', 440, PY + 40, 184, 7); R(c, k < .35 ? '#ff5a4d' : '#ffb26b', 441, PY + 41, 182 * k, 5); T(c, `${Math.max(0, FUSE - q.cook).toFixed(1)}초`, 624, PY + 35, '#ffcf6b', 9, 'right'); }
    T(c, q.s === 'hold' ? '좌클릭 누르기: 핀 뽑기   G 집어넣기' : q.cook ? '놓으면 던진다' : q.s === 'cock' || q.s === 'pull' ? '놓으면 던진다   R 레버 날리기(쿠킹)' : '', 440, PY + 58, '#8790a3', 9);
  }
  return { give, fill, short, out, armed, left, key, tick, live, pose, stand, small, pic, world, arc, badge, hud, away, faceTo, letGo, burstAt, path, speed, FUSE, get now() { return N(); } };
})();
