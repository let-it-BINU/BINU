// 배율 조준경의 렌즈: 정조준하면 총이 겨눈 곳의 둘레를 실제 배율(4배)로 키운 둥근 렌즈를 그 자리에 띄운다
// 그림은 그 순간의 게임 화면(wc)을 그대로 떠서 키운 것이라 어둠, 안개, 야시경, 총구 화염도 그대로 보인다. 글자 표시를 그리기 전에 뜬다(take)
// 한가운데는 커서가 아니라 총열이 향한 곳이다. 그래서 겨누는 동안 따라오고, 쏘면 렌즈 속의 그림이 반동만큼 튄다(KICK까지). 렌즈의 자리는 흔들리지 않는다
const Scope = (() => {
  const MAG = { acog: 4, elcan: 4 }, RAD = 66, GAP = 20, KICK = 5; // MAG: 조준경마다의 배율. 새 배율 조준경은 여기에 더한다. RAD: 렌즈의 반지름(화면의 점, 폭 640), GAP: 플레이어의 몸에서 떼어 놓는 거리, KICK: 반동으로 튀는 폭의 위쪽 끝(맵의 점)
  const powOf = g => g && g.mods && MAG[g.mods.sight] && !(hasZoom(g) && !zoomed(g)) ? MAG[g.mods.sight] : 1; // 지금의 배율. Specter DR은 1배로 젖히면 1이다
  let k = 0, t0 = 0, pow = 4, sg = '', pic = null, at = null, rim = null; // k: 렌즈가 열린 정도(0~1)
  const want = () => { const p = G.p, g = cur(); return game.mode === 'play' && !Sim.on && aiming() && powOf(g) > 1 && !p.sprint && !g.alt && !(p.sw > 0) && !(G.swap > 0) && p.focus > .55 && p.load < .5 && p.shove <= 0; }; // 액티브 에이밍과 장전 자세에서는 조준경에 눈을 대지 않는다
  function take(c, cam, cy) { // 게임 화면에서 겨눈 곳의 둘레를 떠 둔다. cam, cy: 그림판 왼쪽 위의 맵 자리
    const on = want(), dt = clamp(game.time - t0, 0, .1), g = cur(); t0 = game.time; k = clamp(k + (on ? dt / .12 : -dt / .08), 0, 1); if (on) { pow = powOf(g); sg = g.mods.sight; } if (!k || game.mode !== 'play') { k = 0; at = null; return; }
    const p = G.p, oy = p.y - 23 + p.crouch * 6, d = Math.max(20, Math.hypot(p.ax - p.x, p.ay - oy)), a = p.aim - p.rec * p.face, x = clamp(p.x + Math.cos(a) * d, p.ax - KICK * 3, p.ax + KICK * 3), y = clamp(oy + Math.sin(a) * d, p.ay - KICK, p.ay + KICK);
    const r = Math.ceil(RAD / ZOOM / pow) + 2, n = r * 2; if (!pic) pic = mk(64, 64); const sx = Math.floor((x - cam - r) * HD), sy = Math.floor((y - cy - r) * HD); pic.save(); pic.setTransform(1, 0, 0, 1, 0, 0); pic.globalCompositeOperation = 'copy'; pic.fillStyle = '#05060a'; pic.fillRect(0, 0, n * HD + 2, n * HD + 2); pic.globalCompositeOperation = 'source-over'; pic.drawImage(c.canvas, sx, sy, n * HD + 2, n * HD + 2, 0, 0, n * HD + 2, n * HD + 2); pic.restore();
    at = { x, y, n: n * HD + 2, u: (x - cam) * HD - sx, v: (y - cy) * HD - sy, X: (p.ax - cam) * ZOOM, Y: (p.ay - cy) * ZOOM, face: p.face, px: (p.x - cam) * ZOOM };
  }
  function ring() { // 경통의 안쪽: 두꺼운 검은 테와, 가장자리로 갈수록 짙은 그늘
    const q = RAD + 6, o = mk(q * 2, q * 2), g = o.createRadialGradient(q, q, RAD * .74, q, q, RAD); g.addColorStop(0, 'rgba(2,3,5,0)'); g.addColorStop(.7, 'rgba(2,3,5,.28)'); g.addColorStop(1, 'rgba(2,3,5,.95)'); o.fillStyle = g; o.beginPath(); o.arc(q, q, RAD, 0, 7); o.fill();
    for (const [col, r, w] of [['#050608', RAD + 1.5, 6], ['#2b2e35', RAD + 2.5, 1.5], ['#565b66', RAD + 3.5, .5]]) { o.strokeStyle = col; o.lineWidth = w; o.beginPath(); o.arc(q, q, r, 0, 7); o.stroke(); } return o.canvas;
  }
  const RETICLE = { // (x, y): 렌즈의 한가운데. 한가운데의 끝이 맞는 자리다
    acog(c, x, y) { for (const [a, w, h] of [['#2a0505', 7, 7], ['#ff3a2e', 6, 6]]) P(c, a, [[x, y - (w - 6) * 1.5], [x + w, y + h], [x + w - 3, y + h], [x, y + 3.5 - (w - 6)], [x - w + 3, y + h], [x - w, y + h]]); R(c, 'rgba(8,8,10,.9)', x - .25, y + 7, 1, 34); [5, 4, 3, 2.5].forEach((w, i) => R(c, 'rgba(8,8,10,.9)', x - w, y + 14 + i * 7, w * 2 + .5, 1)); }, // TA31: 붉은 꺾쇠와 아래의 거리 눈금
    elcan(c, x, y) { const K = 'rgba(8,8,10,.9)'; for (const s of [-1, 1]) { R(c, K, s < 0 ? x - RAD + 2 : x + 26, y - 1, RAD - 28, 2.5); R(c, K, s < 0 ? x - 26 : x + 5, y, 21, .75); } R(c, K, x, y + 5, .75, 32); R(c, K, x - 1, y + 37, 2.5, RAD - 40); [6, 5, 4, 3].forEach((w, i) => R(c, K, x - w, y + 11 + i * 7, w * 2 + .5, .75)); R(c, '#3a0606', x - 1.5, y - 1.5, 3.5, 3.5); R(c, '#ff3a2e', x - 1, y - 1, 2.5, 2.5); } // Specter DR: 굵은 가로줄과 가는 십자, 거리 눈금, 붉은 점
  };
  function draw(c) { // 화면에 올린다. 탄이 퍼지는 폭(spreadR)은 렌즈 안에서 배율만큼 벌어져 보인다. 렌즈의 자리를 돌려준다
    if (!at || !k) return null; const e = ease(k), far = RAD + GAP, x = Math.round(clamp(at.face > 0 ? Math.max(at.X, at.px + far) : Math.min(at.X, at.px - far), RAD + 8, VW - RAD - 8)), y = Math.round(clamp(at.Y, RAD + 8, PY - RAD - 8)), z = ZOOM * pow / HD;
    c.save(); c.globalAlpha = e; c.save(); c.beginPath(); c.arc(x, y, RAD, 0, 7); c.clip(); c.imageSmoothingEnabled = false; c.drawImage(pic.canvas, 0, 0, at.n, at.n, x - at.u * z, y - at.v * z, at.n * z, at.n * z);
    (RETICLE[sg] || RETICLE.acog)(c, x, y); const q = spreadR() * pow; if (q < RAD - 4) for (let i = 0; i < 4; i++) { const a = Math.PI * (.25 + i * .5), u = Math.cos(a), v = Math.sin(a); L(c, '#000', x + u * (q - 1), y + v * (q - 1), x + u * (q + 5), y + v * (q + 5), 2); L(c, '#ff5a4a', x + u * q, y + v * q, x + u * (q + 4), y + v * (q + 4), 1); } // 탄이 퍼지는 폭
    c.restore(); const o = rim ??= ring(), w = (RAD + 6) * 2; c.imageSmoothingEnabled = true; c.drawImage(o, x - w / 2, y - w / 2, w, w); T(c, `${pow}x`, x + RAD * .78 + 6, y + RAD * .78 + 6, '#cfd6e2', 11); c.restore(); return { x, y, r: RAD };
  }
  return { take, draw, powOf, MAG, get on() { return k > 0 && !!at; }, get k() { return k; }, get at() { return at; } };
})();
