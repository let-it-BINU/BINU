// 배율 조준경: 정조준하면 화면 전체의 시야가 좁아져 플레이어와 목표 사이만 화면을 채운다
// 게임 화면(wc)은 그대로 그리고, 화면에 올릴 때 잘라 낼 네모(box)만 줄인다(draw의 deathCam과 같은 자리). 그래서 그리는 양은 늘지 않는다
// 커서가 맵에서 가리키는 곳은 당기기 전과 똑같다. 커서와 조준점을 그릴 때만 onView로 옮긴다. 그래서 당겨지는 동안 겨눈 곳이 달아나지 않는다. 커서는 당긴 만큼 둔하게 움직인다(steer)
const Scope = (() => {
  const MAG = { acog: 1.4, elcan: 1.4 }, BACK = 26, PAST = 28, OPEN = .28, SHUT = .18; // MAG: 조준경마다 화면을 가장 많이 당기는 배율. 새 배율 조준경은 여기에 더한다. 4배율이 1.4배인 것은 나중에 넣을 LPVO에 자리를 남기려고 주인이 정한 한도다. BACK: 플레이어 뒤, PAST: 목표 뒤로 남기는 거리(맵의 점), OPEN, SHUT: 당기고 되돌리는 데 걸리는 초
  const powOf = g => g && g.mods && MAG[g.mods.sight] && !(hasZoom(g) && !zoomed(g)) ? MAG[g.mods.sight] : 1; // 지금 당길 수 있는 한도. Specter DR은 1배로 젖히면 1이다
  let k = 0, t0 = 0, b = null, who = null; // k: 당긴 정도(0~1), b: 지금 맞춰 가는 네모(맵의 자리 x, y와 폭 w)
  const want = () => { const p = G.p, g = cur(); return game.mode === 'play' && aiming() && powOf(g) > 1 && !p.sprint && !g.alt && !(p.sw > 0) && !(G.swap > 0) && p.focus > .3 && p.load < .5 && p.ax !== undefined; }; // 액티브 에이밍과 장전 자세에서는 조준경에 눈을 대지 않는다
  function frame() { // 플레이어와 목표가 함께 들어가는 가장 작은 네모
    const p = G.p, s = p.ax >= p.x ? 1 : -1, l = Math.min(p.x - s * BACK, p.ax + s * PAST), r = Math.max(p.x - s * BACK, p.ax + s * PAST), foot = Math.max(p.y, p.tgt ? p.tgt.y : p.ay) + 8, top = Math.min(p.y - 42, p.ay - 16), w = clamp(Math.max(r - l, (foot - top) * VIEW / VH), VIEW / powOf(cur()), VIEW), h = w * VH / VIEW;
    return { x: (l + r) / 2 - w / 2, y: (foot + top) / 2 - h * .54, w };
  }
  function tick() { // 그릴 때마다 한 번
    const on = want(), dt = clamp(game.time - t0, 0, .1); t0 = game.time; if (who !== G) { who = G; k = 0; b = null; } if (game.mode !== 'play' && game.mode !== 'pause') k = 0; k = clamp(k + (on ? dt / OPEN : -dt / SHUT), 0, 1); if (!k) { b = null; return; }
    if (on) { const q = frame(); if (!b) b = q; else { const e = 1 - Math.exp(-dt * 8); for (const n of ['x', 'y', 'w']) b[n] += (q[n] - b[n]) * e; } }
  }
  function box() { // 그림판에서 잘라 낼 네모 [x, y, 폭, 높이]
    if (!k || !b) return [0, 0, VIEW, VH]; const e = ease(k), w = VIEW + (b.w - VIEW) * e, h = w * VH / VIEW; return [clamp((b.x - G.cam) * e, 0, VIEW - w), clamp((b.y - G.camY) * e, 0, VH - h), w, h];
  }
  const onView = (x, y) => { const q = box(), z = VIEW / q[2]; return [(x - q[0] * ZOOM) * z, (y - q[1] * ZOOM) * z]; }; // 당기기 전의 화면 자리를 지금 화면의 자리로
  const raw = { x: 400, y: 150 }, EDGE = 24; // raw: 손이 실제로 옮긴 마우스의 자리. 둔하게 움직이는 동안 mouse와 벌어진다
  function steer(X, Y) { // 마우스가 (X, Y)로 왔다. 당긴 배율로 나눈 만큼만 커서를 옮기고, 조준을 푼 뒤에는 움직이는 동안 벌어진 만큼을 조금씩 좁힌다
    const d = { x: X - raw.x, y: Y - raw.y }, to = { x: X, y: Y }, far = Math.hypot(d.x, d.y), z = G && !Sim.on && game.mode === 'play' && !Raid.cueing() ? VIEW / box()[2] : 0; raw.x = X; raw.y = Y; if (!z) { mouse.x = X; mouse.y = Y; return; } // 메뉴와 시뮬레이션에서는 손을 그대로 따른다
    for (const k of ['x', 'y']) { const max = k === 'x' ? VW : GH; let v = mouse[k] + d[k] / z, o = v - to[k]; if (z < 1.001) o -= Math.sign(o) * Math.min(Math.abs(o), far * .35); const rest = d[k] > 0 ? max - to[k] : d[k] < 0 ? to[k] : EDGE; if (rest < EDGE && o * d[k] < 0) o *= rest / EDGE; /* 화면 끝에서는 손이 더 갈 곳이 없으니 커서도 끝까지 간다 */ mouse[k] = clamp(to[k] + o, 0, max); }
  }
  return { steer, MAG, powOf, tick, box, onView, get z() { return VIEW / box()[2]; } };
})();
