// 시야와 총에 단 라이트. 커서가 있는 쪽의 부채꼴 안에서만 적과 아이템이 보이고, 그 밖은 맵만 옅은 그림자 속에 보인다
const SIGHT = { near: 42, half: .62, range: 250, lampHalf: .74, lampRange: 380, shade: [142, 138, 158] }; // near: 등 뒤라도 기척을 느끼는 거리, half: 부채꼴 반쪽의 각도, range: 맨눈으로 보이는 거리, lamp~: 라이트를 켰을 때, shade: 시야 밖에 곱하는 색(255면 그림자 없음)
const EYES = { a: 0, half: .62, range: 250, x: 0, y: 0, n: 72, d: [] }, vm = mk(VW / 4, VH / 4); // 지금 보이는 부채꼴. d: 광선마다 벽에 닿는 거리, vm: 그림자를 그리는 작은 화면
const lampOn = () => !!cur().fx.lamp, hasLaser = g => !!g.mods.laser;

function lampUp(g, st) { if (!st.arena && g.mods.laser === undefined && !g.d.fixed) { g.mods.laser = 'light'; g.own.push('laser.light'); g.fit(); } return g; } // 스테이지에서는 총에 라이트가 달려 있다. 빈 글자('')면 일부러 뗀 것이라 그대로 둔다. 격리거점 방어에서는 상점에서 산다
function toggleLamp() { // L: 총에 달린 조명과 레이저를 함께 켜고 끈다. 끈 동안에는 효과도 없다
  const g = cur(); if (!hasLaser(g)) return say(g.d.fixed ? 'M10에는 조명을 달 수 없다' : '총에 조명이나 레이저가 없다'); RAIL.on = !RAIL.on; store.set('lamp', RAIL.on); for (const q of owned()) q.fit(); G.lamped = true; Snd.slot(); const s = { light: '조명', beam: '레이저', both: '조명과 레이저' }[g.mods.laser]; say(`${s} ${RAIL.on ? '켬' : '끔'}`);
}

// ---------- 보이는 범위 ----------
function look(dt) { // 눈에서 커서 쪽으로 광선을 쏘아 벽까지의 거리를 잰다
  const p = G.p, lamp = lampOn(), mx = mouse.x / ZOOM + G.cam, my = mouse.y / ZOOM + G.camY, ex = p.x + p.face * 2, ey = p.y - 30 + p.crouch * 8, e = 1 - Math.exp(-dt * 14), aim = aiming() && p.tgt;
  const tx = aim ? p.ax : mx, ty = aim ? p.ay : my, ahead = (tx - p.x) * p.face > 0, up = p.sprint || !ahead ? p.sprint ? Math.sin(p.phase) * .05 : 0 : clamp(Math.atan2(ty - ey, Math.max(30, Math.abs(tx - ex))), -1.15, 1); // 달릴 때는 앞만 본다
  p.lk = (p.lk || 0) + (up - (p.lk || 0)) * e; const [far, wide] = Day.sight(lamp); EYES.half += (wide - EYES.half) * e; EYES.near = (EYES.near || far) + (far - (EYES.near || far)) * e; EYES.range = Nvg.far(EYES.near); // near: 맨눈이나 조명으로 보이는 거리. 야시경은 시선의 가운데만 더 멀리 본다
 
  EYES.x = ex; EYES.y = ey; EYES.a = p.face > 0 ? p.lk : Math.PI - p.lk; const w = EYES.half + .12, n = EYES.n, inside = solid(ex, ey);
  for (let i = 0; i <= n; i++) { const a = EYES.a - w + w * 2 * i / n, ca = Math.cos(a) * 5, sa = Math.sin(a) * 5, lim = Nvg.lim(a - EYES.a, EYES.near); let d = 0, x = ex, y = ey, free = !inside; for (; d < lim; d += 5) { x += ca; y += sa; const s = solid(x, y); if (!s) free = true; else if (free || d > 40) break; } EYES.d[i] = Math.min(d + 5, lim); }
}
function seenAt(x, y) { // 이 점이 보이는지
  const dx = x - EYES.x, dy = y - EYES.y, r = Math.hypot(dx, dy); if (r < SIGHT.near && Math.abs(dy) < 34) return true; if (r > EYES.range) return false;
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
  lc.globalCompositeOperation = 'multiply'; lc.imageSmoothingEnabled = true; lc.drawImage(vm.canvas, 0, 0, VW / 2, VH / 2);
}

// ---------- 라이트 ----------
function lampDir() { const p = G.p; return aiming() || hipping() ? p.aim - p.rec * p.face : p.face > 0 ? clamp(p.lk || 0, -.3, .3) : Math.PI - clamp(p.lk || 0, -.3, .3); } // 겨누지 않을 때는 바라보는 쪽을 비춘다
function lampLight(cam) { // 벽에 막히는 부채꼴 빛
  const p = G.p, ox = p.x + p.face * 6, oy = p.y - 22 + p.crouch * 6, a0 = lampDir(), R0 = EYES.range + 90, dim = (p.sprint ? .6 : 1) * (1 - .55 * Day.sun); lc.beginPath(); lc.moveTo((ox - cam) / 2, oy / 2);
  for (let i = -14; i <= 14; i++) { const a = a0 + i * .032; let d = 0; for (; d < R0; d += 8) if (solid(ox + Math.cos(a) * d, oy + Math.sin(a) * d)) { d += 10; break; } lc.lineTo((ox + Math.cos(a) * d - cam) / 2, (oy + Math.sin(a) * d) / 2); }
  const gr = lc.createRadialGradient((ox - cam) / 2, oy / 2, 4, (ox - cam) / 2, oy / 2, R0 / 2); gr.addColorStop(0, `rgba(240,248,255,${dim})`); gr.addColorStop(.55, `rgba(240,248,255,${.6 * dim})`); gr.addColorStop(1, 'rgba(255,240,200,0)'); lc.fillStyle = gr; lc.fill();
}
function lampHaze(c) { // 안개 낀 공기에 보이는 빛줄기
  const p = G.p, a = lampDir(), x = p.x + Math.cos(a) * 22, y = p.y - 23 + p.crouch * 6 + Math.sin(a) * 22, k = c.createRadialGradient(x, y, 4, x, y, 420), s = (p.sprint ? .3 : .45 + .55 * p.focus) * (1 - .8 * Day.sun); k.addColorStop(0, `rgba(225,240,255,${.34 * s})`); k.addColorStop(.4, `rgba(225,240,255,${.15 * s})`); k.addColorStop(1, 'rgba(225,240,255,0)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = k; c.beginPath(); c.moveTo(x, y); for (let i = -4; i <= 4; i++) { const b = a + i * .035; let d = 0; for (; d < 420; d += 10) if (solid(x + Math.cos(b) * d, y + Math.sin(b) * d)) break; c.lineTo(x + Math.cos(b) * d, y + Math.sin(b) * d); } c.fill(); c.globalCompositeOperation = 'source-over';
}
