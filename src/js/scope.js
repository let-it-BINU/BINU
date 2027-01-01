// 배율 조준경: 정조준하면 화면 전체의 시야가 좁아져 플레이어와 목표 사이만 화면을 채운다
// 게임 화면(wc)은 그대로 그리고, 화면에 올릴 때 잘라 낼 네모(box)만 줄인다(draw의 deathCam과 같은 자리). 그래서 그리는 양은 늘지 않는다
// 커서가 맵에서 가리키는 곳은 당기기 전과 똑같다. 커서와 조준점을 그릴 때만 onView로 옮긴다. 그래서 당겨지는 동안 겨눈 곳이 달아나지 않는다
const Scope = (() => {
  const MAG = { acog: 4, elcan: 4 }, MAX = 3, BACK = 26, PAST = 28, OPEN = .28, SHUT = .18; // MAG: 조준경마다의 배율. 새 배율 조준경은 여기에 더한다. MAX: 아무리 가까운 목표라도 이보다 더 당기지 않는다, BACK: 플레이어 뒤, PAST: 목표 뒤로 남기는 거리(맵의 점), OPEN, SHUT: 당기고 되돌리는 데 걸리는 초
  const powOf = g => g && g.mods && MAG[g.mods.sight] && !(hasZoom(g) && !zoomed(g)) ? MAG[g.mods.sight] : 1; // 지금의 배율. Specter DR은 1배로 젖히면 1이다
  let k = 0, t0 = 0, b = null, who = null; // k: 당긴 정도(0~1), b: 지금 맞춰 가는 네모(맵의 자리 x, y와 폭 w)
  const want = () => { const p = G.p, g = cur(); return game.mode === 'play' && aiming() && powOf(g) > 1 && !p.sprint && !g.alt && !(p.sw > 0) && !(G.swap > 0) && p.focus > .3 && p.load < .5 && p.ax !== undefined; }; // 액티브 에이밍과 장전 자세에서는 조준경에 눈을 대지 않는다
  function frame() { // 플레이어와 목표가 함께 들어가는 가장 작은 네모
    const p = G.p, s = p.ax >= p.x ? 1 : -1, l = Math.min(p.x - s * BACK, p.ax + s * PAST), r = Math.max(p.x - s * BACK, p.ax + s * PAST), foot = Math.max(p.y, p.tgt ? p.tgt.y : p.ay) + 8, top = Math.min(p.y - 42, p.ay - 16), w = clamp(Math.max(r - l, (foot - top) * VIEW / VH), VIEW / Math.min(MAX, powOf(cur())), VIEW), h = w * VH / VIEW;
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
  return { MAG, powOf, tick, box, onView, get z() { return VIEW / box()[2]; } };
})();
