// 시야와 총에 단 라이트. 커서가 있는 쪽의 부채꼴 안에서만 적과 아이템이 보이고, 그 밖은 맵만 옅은 그림자 속에 보인다
const SIGHT = { near: 42, half: .62, range: 250, lampHalf: .74, lampRange: 380, shade: [142, 138, 158] }; // near: 등 뒤라도 기척을 느끼는 거리, half: 부채꼴 반쪽의 각도, range: 맨눈으로 보이는 거리, lamp~: 라이트를 켰을 때, shade: 시야 밖에 곱하는 색(255면 그림자 없음)
const EYES = { a: 0, half: .62, range: 250, x: 0, y: 0, n: 72, d: [] }, vm = mk(VW / 4, VH / 4); // 지금 보이는 부채꼴. d: 광선마다 벽에 닿는 거리, vm: 그림자를 그리는 작은 화면
const irOn = () => Nvg.lit(), lampOn = () => !!cur().fx.lamp && !irOn(), hasLaser = g => !!g.mods.laser;

function lampUp(g, st) { if (!railed(g.type, g.mods)) g.mods.laser = ''; else if (!st.arena && g.mods.laser === undefined && !g.d.fixed) { g.mods.laser = 'light'; g.own.push('laser.light'); g.fit(); } return g; } // 스테이지에서는 총에 라이트가 달려 있다. 빈 글자('')면 일부러 뗀 것이라 그대로 둔다. 격리거점 방어에서는 상점에서 산다
const lampWord = g => { const id = g.mods.laser, two = LZDEV[id] && LZLAMP[id], ir = irOn() ? '적외선 ' : '', w = two ? { both: '조명+레이저', laser: '레이저만', lamp: '조명만' }[RAIL.mode] : lzWord(id); return ir + w; }; // 지금 켜지는 것의 이름
function railSet() { store.set('lamp', RAIL.on); store.set('lampmode', RAIL.mode); for (const q of owned()) q.fit(); G.lamped = true; Snd.slot(); }
function toggleLamp() { // L 짧게: 켜고 끈다. 끈 동안에는 효과도 없다
  const g = cur(); if (!hasLaser(g)) return say(g.d.fixed ? 'M10에는 조명을 달 수 없다' : '총에 조명이나 레이저가 없다'); RAIL.on = !RAIL.on; railSet(); say(`${lampWord(g)} ${RAIL.on ? '켬' : '끔'}`);
}
function pickLamp() { // L 길게: 둘을 함께 단 총에서 켤 것을 바꾼다. 둘 다, 레이저만, 조명만
  const g = cur(), id = g.mods.laser; if (!hasLaser(g)) return toggleLamp(); if (!LZDEV[id] || !LZLAMP[id]) return say(`이 총에는 ${lzWord(id)}만 달려 있다`); const l = ['both', 'laser', 'lamp']; RAIL.mode = l[(l.indexOf(RAIL.mode) + 1) % 3]; RAIL.on = true; railSet(); say(`${lampWord(g)} 켬`);
}

// ---------- 보이는 범위 ----------
function look(dt) { // 눈에서 커서 쪽으로 광선을 쏘아 벽까지의 거리를 잰다
  const p = G.p, lamp = lampOn(), mx = mouse.x / ZOOM + G.cam, my = mouse.y / ZOOM + G.camY, ex = p.x + p.face * 2, ey = p.y - 30 + p.crouch * 8, e = 1 - Math.exp(-dt * 14), aim = aiming() && p.tgt;
  const tx = aim ? p.ax : mx, ty = aim ? p.ay : my, ahead = (tx - p.x) * p.face > 0, up = p.sprint || !ahead ? p.sprint ? Math.sin(p.phase) * .05 : 0 : clamp(Math.atan2(ty - ey, Math.max(30, Math.abs(tx - ex))), -1.15, 1); // 달릴 때는 앞만 본다
  p.lk = (p.lk || 0) + (up - (p.lk || 0)) * e; const [far, wide] = Day.sight(lamp); EYES.half += (wide - EYES.half) * e; EYES.range += (far - EYES.range) * e; Nvg.look();
  EYES.x = ex; EYES.y = ey; EYES.a = p.face > 0 ? p.lk : Math.PI - p.lk; const w = EYES.half + .12, n = EYES.n, inside = solid(ex, ey);
  for (let i = 0; i <= n; i++) { const a = EYES.a - w + w * 2 * i / n, ca = Math.cos(a) * 5, sa = Math.sin(a) * 5; let d = 0, x = ex, y = ey, free = !inside; for (; d < EYES.range; d += 5) { x += ca; y += sa; const s = solid(x, y); if (!s) free = true; else if (free || d > 40) break; } EYES.d[i] = Math.min(d + 5, EYES.range); }
}
function seenAt(x, y) { // 이 점이 보이는지
  const dx = x - EYES.x, dy = y - EYES.y, r = Math.hypot(dx, dy); if (r < SIGHT.near && Math.abs(dy) < 34) return true; if (Nvg.sees(x, y)) return true; if (r > EYES.range) return false;
  const a = Math.atan2(dy, dx) - EYES.a, k = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(k) > EYES.half + .03) return false; const w = EYES.half + .12, i = Math.round((k + w) / (w * 2) * EYES.n); return r < EYES.d[i] + 7;
}
function fadeSeen(dt) { // 시야에 들고 나는 것은 잠깐 사이에 나타나고 사라진다
  const f = (q, on) => { q.vis = clamp((q.vis || 0) + (on ? dt * 9 : -dt * 5), 0, 1); };
  for (const z of G.z) f(z, resting(z) || (z.crawl ? seenAt(z.x, z.y - 7) || seenAt(z.x + z.face * 9, z.y - 9) : seenAt(z.x, z.y - 30) || seenAt(z.x, z.y - 18) || seenAt(z.x, z.y - 5))); // 누워 있는 좀비는 배경의 시체처럼 늘 보인다
  for (const m of G.folk) f(m, seenAt(m.x, m.y - 28) || seenAt(m.x, m.y - 16) || seenAt(m.x, m.y - 5)); for (const z of G.corpses) f(z, seenAt(z.x, z.y - 6)); for (const t of G.items) f(t, seenAt(t.x, t.y) || seenAt(t.x, t.y - 6)); for (const q of G.gibs) f(q, seenAt(q.x, q.y - 2));
}
const spotted = t => !t.kind || t.vis > .4; // 조준할 수 있는지. 표적과 드럼통은 맵의 일부라 늘 보인다
const facing = (t, mx) => { const p = G.p; return Math.abs(mx - p.x) < 12 || Math.abs(t.x - p.x) < 8 || (t.x > p.x) === (mx > p.x); }; // 커서가 있는 쪽의 적만 조준한다. 커서를 반대쪽으로 옮기면 돌아선다
const veil = (c, q, fn) => { const v = q.vis || 0; if (v < .02) return; if (v >= 1) return fn(); c.save(); c.globalAlpha = v; fn(); c.restore(); }; // 보이는 만큼만 그린다

function shadeOut(cam, cy) { // 시야 밖의 옅은 그림자. 조명 그림(lc)에 곱한다
  const q = 4, x = (EYES.x - cam) / q, y = (EYES.y - cy) / q, w = EYES.half + .12, n = EYES.n, [r, g, b] = Day.shade.map(v => Math.round(v + (255 - v) * deadK())), add = k => `rgba(${255 - r},${255 - g},${255 - b},${k})`;
  vm.globalCompositeOperation = 'source-over'; vm.fillStyle = `rgb(${r},${g},${b})`; vm.fillRect(0, 0, VW / q, VH / q); vm.globalCompositeOperation = 'lighter';
  for (const [cut, k] of [[0, .22], [3, .26], [6, .26], [9, .26]]) { // 가장자리로 갈수록 어두워지게 폭을 줄여 가며 겹친다
    const gr = vm.createRadialGradient(x, y, 0, x, y, EYES.range / q); gr.addColorStop(0, add(k)); gr.addColorStop(.72, add(k)); gr.addColorStop(1, add(0)); vm.fillStyle = gr; vm.beginPath(); vm.moveTo(x, y); for (let i = cut; i <= n - cut; i++) { const a = EYES.a - w + w * 2 * i / n, d = (EYES.d[i] + 9) / q; vm.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d); } vm.fill();
  }
  const s = (SIGHT.near + 14) / q, gr = vm.createRadialGradient(x, y + 3, 0, x, y + 3, s); gr.addColorStop(0, add(1)); gr.addColorStop(.5, add(.8)); gr.addColorStop(1, add(0)); vm.fillStyle = gr; vm.fillRect(x - s, y + 3 - s, s * 2, s * 2);
  Nvg.clear(vm, cam, cy, q, add); lc.globalCompositeOperation = 'multiply'; lc.imageSmoothingEnabled = true; lc.drawImage(vm.canvas, 0, 0, VW / 2, VH / 2);
}

// ---------- 라이트 ----------
let gunAt = null; // 이번 프레임에 그린 플레이어의 총이 놓인 자리와 기울기. 사람 그림의 원점(발밑) 기준
function gunMark(c) { const q = c.ink ? { a: c.a, b: c.b, c: c.c, d: c.dd, e: c.e, f: c.f } : c.getTransform(), S = Math.hypot(q.a, q.b); gunAt = { a: q.a / S, b: q.b / S, c: q.c / S, d: q.d / S, x: q.e / S - 56, y: q.f / S - 64 }; }
const LAMPTIP = { pistol: { lamp: [8.6, .7], laser: [8.5, 1.3] }, m17: { lamp: [9.5, 2], laser: [9, 3.2] }, m45: { lamp: [9, 2], laser: [8.5, 3.2] }, shotgun: { lamp: [30.5, -1.8], laser: [29, -1.5] }, m1014: { lamp: [22.5, 2], laser: [21.5, 3.2] } }; // 레일에 무는 총이 아닌 것: 손에 든 그림에서 빛이 나오는 점
function lampTip(t, m, kind) { // 손에 든 그림에서 조명(lamp)이나 레이저(laser)가 나오는 점. 원점은 손잡이
  if (!lzGun(t)) return (LAMPTIP[t] || LAMPTIP.pistol)[kind]; const id = m.laser, what = kind === 'lamp' ? 'lamp' : LZDEV[id], M = MOUNT[t], s = (M.muzzle[2] - M.sight[2]) / (M.muzzle[0] - M.sight[0]), S = t === 'm249' && m.barrel === 'short' ? SHORTAT.laser : [0, 0, 0, 0];
  if (t === 'mp5' && kind === 'lamp' && LZDEV[id]) return [14.5 + slideSmall(t, m, 'laser'), .25]; const rail = lzOn(t, m, 'top') === what ? 'top' : 'side', x = M.sight[2] + (lzAt(t, what, rail, m)[0] - M.sight[0]) * s + slideSmall(t, m, 'laser') + S[2], y = (rail === 'top' ? M.top[3] : M.side[3]) + S[3];
  return what === 'lamp' ? [x + 3, y + (rail === 'top' ? -1.75 : 0)] : [x + (what === 'peq' ? 3 : 2.5), y + (rail === 'top' ? -1.25 : .75)];
}
function beamAt(kind) { // 화면의 총에 단 조명이나 레이저의 앞 끝 [x, y]. 총이 벽에 파묻히면 벽 앞까지 당긴다
  const p = G.p, g = cur(), x0 = p.x + p.face * 4, y0 = p.y - 22 + p.crouch * 6; if (!gunAt || handsFull()) return [p.x + p.face * 8, y0]; const k = GUNS[g.type].size, [u, v] = lampTip(g.type, g.mods, kind).map(q => q * k), x = p.x + p.face * (gunAt.a * u + gunAt.c * v + gunAt.x), y = p.y + gunAt.b * u + gunAt.d * v + gunAt.y;
  for (let i = 1; i <= 6; i++) if (solid(x0 + (x - x0) * i / 6, y0 + (y - y0) * i / 6)) return [x0 + (x - x0) * (i - 1) / 6, y0 + (y - y0) * (i - 1) / 6]; return [x, y];
}
function laserRay() { // 레이저가 지나는 길 [x0, y0, x1, y1]. 조준선이 처음 닿는 곳을 향해 표적지시기에서 나간다. 쓰지 않을 때는 null
  const p = G.p, g = cur(); if (Sim.on || !g.fx.beam || !(p.focus > .5 || hipping()) || game.mode !== 'play' || p.sprint || p.one >= .5 || p.shove > 0 || G.swap > 0 || handsFull()) return null;
  const a = p.aim - p.rec * p.face, ca = Math.cos(a), sa = Math.sin(a), oy = hipping() ? hipY() : p.y - 23 + p.crouch * 6, hit = (x, y) => solid(x, y) || y > G.H || G.z.some(z => zone(z, x, y)) || G.folk.some(z => zone(z, x, y)), [x0, y0] = beamAt('laser'); let i = 10; for (; i < 620; i += 3) if (hit(p.x + ca * i, oy + sa * i)) break;
  const X = p.x + ca * i, Y = oy + sa * i; if ((X - x0) * ca + (Y - y0) * sa < 2) return [X, Y, X, Y]; const n = Math.ceil(Math.hypot(X - x0, Y - y0) / 3); for (let j = 1; j < n; j++) { const x = x0 + (X - x0) * j / n, y = y0 + (Y - y0) * j / n; if (solid(x, y)) return [x0, y0, x, y]; } return [x0, y0, X, Y];
}
function drawLaser(c, [x0, y0, x1, y1], hot, pale, k = 1) { c.globalAlpha = .6 * k; L(c, hot, x0, y0, x1, y1, .5); c.globalAlpha = .35 * k; R(c, hot, x1 - 1.5, y1 - 1.5, 3.5, 3.5); R(c, hot, x0 - .5, y0 - .5, 1, 1); c.globalAlpha = k; R(c, pale, x1 - .5, y1 - .5, 1, 1); c.globalAlpha = 1; }
function irShow(c, k) { // 야시경을 쓰면 적외선으로 바뀐다. 야시경의 동그라미 안에서만 보이고(nvg.js의 paint), 맨눈과 좀비에게는 보이지 않는다
  if (Sim.on || game.mode === 'dead' || game.mode === 'ride') return; if (cur().fx.lamp) { const [x, y] = beamAt('lamp'), a = lampDir(), gr = c.createRadialGradient(x, y, 2, x, y, 380); gr.addColorStop(0, `rgba(235,240,235,${.4 * k})`); gr.addColorStop(.5, `rgba(225,235,225,${.2 * k})`); gr.addColorStop(1, 'rgba(225,235,225,0)'); c.fillStyle = gr; c.globalAlpha = 1; beamFan(c, x, y, a, .32, 380, 1, 0); c.fill(); R(c, '#fff', x - 1, y - 1, 2, 2); }
  const q = laserRay(); if (q) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = .35 * k; L(c, '#fff', ...q, 1); drawLaser(c, q, '#fff', '#fff', k); c.globalCompositeOperation = 'lighter'; }
}
function beamFan(c, x, y, a0, half, R0, s, cam) { c.beginPath(); c.moveTo((x - cam) * s, y * s); for (let i = -14; i <= 14; i++) { const a = a0 + i / 14 * half, ca = Math.cos(a), sa = Math.sin(a); let d = 0; for (; d < R0; d += 8) if (solid(x + ca * d, y + sa * d)) { d += s < 1 ? 10 : 0; break; } c.lineTo((x + ca * d - cam) * s, (y + sa * d) * s); } } // 벽에 막히는 부채꼴의 길
function lampDir() { const p = G.p; if (aiming() || hipping()) return p.aim - p.rec * p.face; let a = clamp(p.lk || 0, -.3, .3); if (gunAt && !handsFull()) a += clamp(Math.atan2(gunAt.b, gunAt.a) - a, -.25, .25); return p.face > 0 ? a : Math.PI - a; } // 겨누지 않을 때는 바라보는 쪽을 비추되, 총을 내리거나 든 만큼 기운다
function lampLight(cam) { // 벽에 막히는 부채꼴 빛
  const p = G.p, [ox, oy] = beamAt('lamp'), a0 = lampDir(), R0 = EYES.range + 90, dim = (p.sprint ? .6 : 1) * (1 - .55 * Day.sun); beamFan(lc, ox, oy, a0, .448, R0, .5, cam);
  const gr = lc.createRadialGradient((ox - cam) / 2, oy / 2, 4, (ox - cam) / 2, oy / 2, R0 / 2); gr.addColorStop(0, `rgba(240,248,255,${dim})`); gr.addColorStop(.55, `rgba(240,248,255,${.6 * dim})`); gr.addColorStop(1, 'rgba(255,240,200,0)'); lc.fillStyle = gr; lc.fill();
}
function lampHaze(c) { // 안개 낀 공기에 보이는 빛줄기
  const p = G.p, a = lampDir(), [x, y] = beamAt('lamp'), k = c.createRadialGradient(x, y, 4, x, y, 420), s = (p.sprint ? .3 : .45 + .55 * p.focus) * (1 - .8 * Day.sun); k.addColorStop(0, `rgba(225,240,255,${.34 * s})`); k.addColorStop(.4, `rgba(225,240,255,${.15 * s})`); k.addColorStop(1, 'rgba(225,240,255,0)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = k; c.beginPath(); c.moveTo(x, y); for (let i = -4; i <= 4; i++) { const b = a + i * .035; let d = 0; for (; d < 420; d += 10) if (solid(x + Math.cos(b) * d, y + Math.sin(b) * d)) break; c.lineTo(x + Math.cos(b) * d, y + Math.sin(b) * d); } c.fill(); c.globalCompositeOperation = 'source-over';
}
