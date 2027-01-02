// 비가 오는 날씨. 수색 섬멸에서는 준비 화면에서 고르고(raid.js의 cycles), 캠페인에서는 날마다 무작위다(camp.js의 sky1). 다른 모드에서는 오지 않는다
// 하늘이 트인 곳에만 내린다: TOP[x]는 그 세로줄에서 비가 떨어져 닿는 높이(땅이나 지붕). 빗줄기, 튀는 물, 사람이 비를 맞는지, 소리를 모두 이것 하나로 정한다
// 빗줄기는 그림 없이 자리와 시각에서 바로 셈해 한 번에 긋는다(층마다 stroke 한 번). 조명을 곱하기 전에 그려 밤에는 불빛 아래의 비만 밝게 보인다
const Rain = (() => {
  const CELL = 4, WIND = .2, EAR = { out: .62, home: .24, pane: .46, leak: .09, deep: .07 }; // CELL: TOP 한 칸의 폭, WIND: 떨어지는 1에 옆으로 밀리는 양, EAR: 빗소리의 크기(실외, 실내, 창가나 지붕 바로 밑, 창으로 새어 드는 실외의 소리, 지하)
  const SEE = .85, SPOT = .8, GAP = [16, 42]; // 비를 맞는 곳에서 내가 보는 거리와 좀비가 알아보는 거리의 배율, 번개 사이의 초
  let on = false, TOP = null, pools = [], ear = 0, bolt = null, next = 20, t = 0; // ear: 바깥에 있는 정도(0~1), bolt: 번개 { t, far }
  const D = Array.from({ length: 420 }, (_, i) => [hash(i * 1.7 + .3), hash(i * 2.9 + 7.1), hash(i * 4.3 + 2.2)]), frac = v => v - Math.floor(v);
  // ---------- 비가 닿는 높이 ----------
  function begin(wet) { on = !!wet; TOP = null; pools = []; ear = 1; bolt = null; next = rand(6, 20); t = 0; }
  function roofs() { // 판을 다 지은 뒤 처음 그릴 때 한 번
    const q = G.b.raid, n = Math.ceil(G.W / CELL) + 1; TOP = new Int16Array(n); const put = (x0, x1, y) => TOP.fill(y, Math.max(0, Math.floor(x0 / CELL)), Math.min(n, Math.ceil(x1 / CELL)));
    if (!q) { put(0, G.W, G.b.goal || 208); put(G.W - 84, G.W + 8, 100); } // 거점 방어: 오른쪽 끝은 철길 밑이라 비가 들지 않는다
    else {
      const F = q.F, g = F[q.GF], last = F[F.length - 1], high = (Y, a, b) => { put(a, b, Y - 96); for (const m of q.rooms) if (m.k === 'roof' && m.y === Y && m.x0 >= a - 1 && m.x1 <= b + 17) put(m.x0, m.x1, Y); }; put(0, G.W, g);
      if (q.lots) for (const l of q.lots) l.small ? put(l.x0 - 16, l.x1 + 16, F[l.hi] - 4) : high(F[l.hi], l.x0 - 16, l.x1 + 16); else high(last, 480, (q.XB + 1) * TS);
    }
    for (let x = 30, i = 0; x < G.W - 60; i++) { const w = 14 + hash(i * 3.1 + 1) * 34, y = top(x); if (top(x + w) === y && top(x + w / 2) === y && !(q && q.lots && q.lots.some(l => l.small && x + w > l.x0 - 16 && x < l.x1 + 16))) pools.push([x, w, y]); x += w + 30 + hash(i * 5.7 + 3) * 90; } // 물웅덩이
  }
  const top = x => TOP[clamp(x / CELL | 0, 0, TOP.length - 1)], out = (x, y) => on && !!G && !!(TOP || (roofs(), TOP)) && y <= top(x) + 6;
  // ---------- 번개와 소리 ----------
  const flash = () => bolt ? bolt.k * (bolt.t < .07 ? 1 : bolt.t < .13 ? .25 : Math.max(0, 1 - (bolt.t - .13) / .5)) : 0; // 번쩍, 잠깐 어두웠다가 다시 밝고 서서히 사라진다
  function tick(dt) {
    if (!on || !G || !G.p) return; t += dt; ear += ((out(G.p.x, G.p.y) ? 1 : 0) - ear) * (1 - Math.exp(-dt * 5)); hear(dt); if (bolt && (bolt.t += dt) > bolt.late && !bolt.said) { bolt.said = true; Snd.thunder(bolt.k); } if (bolt && bolt.said && bolt.t > .7) bolt = null;
    if (!bolt && (next -= dt) <= 0) { next = rand(...GAP); const k = rand(.35, 1); bolt = { t: 0, k, late: 2.6 - k * 2.1, said: false }; } // 밝게 칠수록 가까워 천둥이 금방 온다
  }
  let beds = [0, 0, 9000], pane = 0; // beds: [실외 소리의 크기, 실내 소리의 크기, 실내 소리에서 남기는 높이(Hz)], pane: 창이나 지붕에 가까운 정도
  function hear(dt) { // 창에서 멀어질수록 작고 둔해진다
    const p = G.p, low = deep(); let d = 999; if (!low && G.b.wins) for (const [x, y, w, h] of G.b.wins) if (y < p.y && y + h > p.y - 92) d = Math.min(d, Math.max(0, x - p.x, p.x - x - w)); const near = low ? 0 : Math.max(clamp(1 - (d - 20) / 200, 0, 1), p.y - top(p.x) < 110 ? .7 : 0); pane += (near - pane) * (1 - Math.exp(-dt * 4));
    beds = [Math.max(EAR.out * Math.sqrt(ear), EAR.leak * pane), (low ? EAR.deep : EAR.home + (EAR.pane - EAR.home) * pane) * Math.sqrt(1 - ear), low ? 420 : 2600 + 9000 * pane];
  }
  const deep = () => !!(G && G.raid && G.p.y > G.b.floor + 8);
  // ---------- 색 ----------
  const gray = (a, k, m) => { const l = (a[0] + a[1] + a[2]) / 3; return [.94, 1, 1.07].map((v, i) => Math.max(0, Math.min(255, Math.round((a[i] + (l * v - a[i]) * k) * m)))); };
  const tone = o => { if (!on) return o; const q = {}; for (const k in o) q[k] = gray(o[k], .85, k === 'out' ? .6 : k === 'win' ? .66 : .8); return q; }, css = a => '#' + a.map(v => v.toString(16).padStart(2, '0')).join('');
  const SOAK = new Map(); function look(K) { // 그 시간의 하늘을 비구름이 덮은 하늘로 바꾼다(day.js와 outer.js의 LOOK)
    if (SOAK.has(K)) return SOAK.get(K); const mean = [0, 1, 2].map(i => K.cols.reduce((s, h) => s + hex(h)[i], 0) / K.cols.length), c1 = (h, m = .72, b = .55) => css(gray(hex(h).map((v, i) => v + (mean[i] - v) * b), .9, m)), str = (s, f) => { const a = s.split(',').map(Number), g = gray(a, .9, .74); return [...g, ...(a.length > 3 ? [Math.min(.5, a[3] * f).toFixed(3)] : [])].join(','); };
    const q = { ...K, cols: K.cols.map(h => c1(h)), star: 0, orb: [K.orb[0], -900, ...K.orb.slice(2)], cloud: K.cloud.map(s => str(s, 1.9)), far: K.far.map(h => c1(h, .74, .35)), near: K.near.map(h => c1(h, .72, .1)), rim: str(K.rim, .6), hill: Array.isArray(K.hill[0]) ? K.hill.map(l => l.map(h => c1(h, .74, .3))) : K.hill.map(h => c1(h, .78, .4)), lit: Math.min(K.lit, .84) }; SOAK.set(K, q); return q;
  }
  // ---------- 그리기 ----------
  function streaks(c, cam, cy, n, o, sp, len, col, w, test) { // o: 배열에서 쓸 첫 번째, sp: 1초에 떨어지는 거리. test: 지붕 밑은 그리지 않는다
    const H = SH + 60, W = SW + 60; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i < n; i++) { const [a, b, k] = D[o + i], v = sp * (.85 + k * .3), fall = b * H + game.time * v, y = fall % H - 30, lap = Math.floor(fall / H), x = (((a + lap * .37) * W - y * WIND - cam) % W + W) % W - 30, l = len * (.7 + k * .6); if (test) { const X = x + cam, d = top(X) + 2 + k * 5 - cy; if (y > d) continue; if (y + l > d) { c.moveTo(x, y); c.lineTo(x - (d - y) * WIND, d); continue; } } c.moveTo(x, y); c.lineTo(x - l * WIND, y + l); } c.stroke();
  }
  function back(c, cam, cy) { // 하늘과 건물 사이: 번쩍이는 하늘과 먼 비. 뚫린 창으로도 보인다
    if (!on) return; if (!TOP) roofs(); const f = flash(); if (f > .01) { c.fillStyle = `rgba(206,218,255,${(.5 * f).toFixed(3)})`; c.fillRect(0, 0, SW, SH); } c.save(); streaks(c, cam * .4, cy, 150, 0, 380, 10, 'rgba(206,218,236,.42)', .5); c.restore();
  }
  function ground(c, cam, cy) { // 건물 그림 위, 사람 뒤: 젖은 바닥과 물웅덩이, 창을 타고 흐르는 물 (맵 좌표)
    if (!on) return; const x1 = cam + SW, T = game.time; for (const [x, w, y] of pools) if (x < x1 && x + w > cam && y > cy - 8 && y < cy + SH + 8) {
      R(c, 'rgba(12,18,30,.4)', x - 3, y + .5, w + 6, 3.5); R(c, 'rgba(150,178,210,.5)', x, y + 1, w, 2.5); R(c, 'rgba(150,178,210,.5)', x + 3, y + 3.5, w - 8, .5); R(c, 'rgba(230,240,250,.7)', x + w * .12, y + 1, w * .5, .5); for (let i = 0; i < 2; i++) { const u = frac(T * 1.5 + hash(x + i * 7)), v = hash(x + i * 3 + Math.floor(T * 1.5 + hash(x + i * 7))), r = 1 + u * 4; c.globalAlpha = (1 - u) * .7; R(c, '#e6f0fa', x + 3 + v * (w - 6) - r, y + 1.5, r * 2, .5); c.globalAlpha = 1; } }
    if (G.b.wins) { const Y0 = G.b.floor + 4; for (const [x, y, w, h] of G.b.wins) if (x < x1 && x + w > cam && y + h > cy && y < cy + SH && y < Y0) for (let i = 0, n = Math.min(14, w / 4 | 0); i < n; i++) { const s = hash(x * .7 + i * 3.3 + y), u = frac(T * (.12 + s * .35) + s * 9), X = x + 1 + hash(i * 1.9 + x) * (w - 2), l = 2 + s * 6, Y = y + u * (h + l) - l, a = Math.max(y, Y), b = Math.min(y + h, Y + l); if (b > a) { R(c, 'rgba(214,230,246,.34)', X, a, .5, b - a); if (Y + l < y + h) R(c, 'rgba(240,248,255,.7)', X, b - 1, 1, 1); } } }
  }
  function front(c, cam, cy) { // 사람 앞: 가까운 비, 바닥과 사람의 몸에 튀는 물 (화면 좌표)
    if (!on) return; if (!TOP) roofs(); c.save(); streaks(c, cam, cy, 190, 150, 560, 17, 'rgba(216,228,244,.55)', .5, true); streaks(c, cam, cy, 64, 340, 720, 26, 'rgba(226,236,250,.5)', 1, true); c.restore();
    const T = game.time, spat = (x, y, u) => { const r = 1 + u * 3.5, h = Math.sin(u * 3.14) * 3; R(c, 'rgba(226,238,250,.7)', x - r, y - h, .5, 1); R(c, 'rgba(226,238,250,.7)', x + r, y - h * .8, .5, 1); if (u < .4) R(c, 'rgba(240,248,255,.75)', x - .5, y - h - 1.5, 1, 1.5); };
    for (let i = 0; i < 64; i++) { const v = T * 4.5 + D[i][0] * 9, n = Math.floor(v), x = frac(hash(i * 3.7 + n * 1.3) * 7.1 + i * .137) * SW, y = top(x + cam) + D[i][2] * 4 - cy; if (y > -4 && y < SH + 4) spat(x, y, v - n); }
    const body = (q, i) => { if (Math.abs(q.x - cam - SW / 2) > SW / 2 + 20 || q.y - 40 > cy + SH || q.y < cy || q.stair || q.hid || !out(q.x, q.y)) return; const lie = q.crawl || q.lie || q.fd; for (let k = 0; k < 2; k++) { const v = T * 6 + k * .5 + i * .31, n = Math.floor(v), s = hash(n * 2.3 + i * 5.1 + k); spat(q.x - cam + (s - .5) * (lie ? 26 : 10), q.y - cy - (lie ? 7 : s > .3 && s < .7 ? 38 : 31) + (q.crouch || 0) * 8, v - n); } }; // 머리와 어깨에 튀는 물
    if (game.mode !== 'ride') body(G.p, 1); let i = 2; for (const l of [G.raid && G.raid.squad, G.folk, G.z]) if (l) for (const q of l) { if (i > 26) break; if (q.vis === undefined || q.vis > .5) body(q, i++); }
  }
  const glow = (c, cam, cy) => { if (on) streaks(c, cam, cy, 190, 150, 560, 17, 'rgba(190,206,232,.13)', .5, true); }; // 조명 뒤에 덧그리는 옅은 비. 캄캄한 밤에도 비가 오는 줄은 보인다 (화면 좌표)
  const lift = a => { const f = flash(); return f > .01 ? a.map((v, i) => Math.min(255, Math.round(v + f * [110, 122, 150][i]))) : a; }; // 번개가 바깥을 밝힌다
  return { begin, tick, back, ground, front, glow, out, tone, look, lift, flash, strike(k = 1) { bolt = { t: 0, k, late: .5, said: false }; }, see: (x, y) => out(x, y) ? SEE : 1, spot: (x, y) => out(x, y) ? SPOT : 1, hush: (x, y, lv) => lv < 3 && out(x, y) ? lv - 1 : lv, get on() { return on; }, get beds() { return beds; }, get ear() { return on ? ear : 0; }, top: x => (TOP || roofs(), top(x)) }; // hush: 바깥의 발소리와 말소리는 빗소리에 한 단계 묻힌다
})();
