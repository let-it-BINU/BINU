// 청주 시내를 동 16곳으로 나눈 지도. 동의 자리는 실제 방향을 따르고 경계는 지어낸 것이다. 무심천이 서쪽 9곳과 동쪽 7곳을 가른다
// 캠페인의 동 고르기(camp.js)와 따로 여는 지도(청주 구역 지도.html)가 함께 쓴다. 다른 파일에 기대지 않는다
const City = (() => {
  const W = 640, H = 360, ZONES = [ // [이름, 가로, 세로, 색, 무심천의 어느 쪽]
    ['봉명동', 154, 112, '#5f7f8c', 0], ['신봉동', 202, 62, '#7c6288', 0], ['운천동', 228, 112, '#a0703f', 0], ['복대동', 108, 160, '#8a6f52', 0], ['가경동', 92, 232, '#6d8258', 0], ['사직동', 236, 162, '#8c5f5a', 0], ['모충동', 196, 226, '#6a6a94', 0], ['수곡동', 160, 292, '#8b8150', 0], ['분평동', 252, 292, '#547f74', 0],
    ['율량동', 312, 64, '#6a6a94', 1], ['내덕동', 300, 116, '#8b8150', 1], ['우암동', 322, 166, '#547f74', 1], ['용담동', 404, 130, '#7c6288', 1], ['성안동', 318, 216, '#a0703f', 1], ['금천동', 398, 212, '#5f7f8c', 1], ['용암동', 372, 288, '#8c5f5a', 1],
    ['격리 거점', 170, 28, '#77795a', 0] // 신봉동 북쪽에 맞닿은 작은 전진기지. 동은 아니지만 같은 땅으로 그린다
  ], BASE = 16, NAMES = ZONES.slice(0, BASE).map(z => z[0]);
  const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = t => t * t * (3 - 2 * t), a = s(u), b = s(v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b - .5; };
  const RIVER = [[0, 196], [40, 226], [80, 246], [120, 262], [165, 282], [215, 272], [260, 294], [300, 318], [360, 330]]; // 무심천 [세로, 가로]
  const riverX = y => { let i = 0; while (i < RIVER.length - 2 && y > RIVER[i + 1][0]) i++; const [a, p] = RIVER[i], [b, q] = RIVER[i + 1], k = Math.max(0, Math.min(1, (y - a) / (b - a))), s = k * k * (3 - 2 * k); return p + (q - p) * s + noise(y * .05, 9) * 9; };
  let own = null, mids = null, near = null; const at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -1 : own[y * W + x]; // own: 칸마다 어느 동인지(-1 밖, -2 무심천)
  function make() { // 처음 쓸 때 한 번만 나눈다
    if (own) return; own = new Int8Array(W * H).fill(-1);
    for (let y = 0; y < H; y++) { const r = riverX(y); for (let x = 0; x < W; x++) {
      const e = Math.hypot((x - 246) / 212, (y - 182) / 160) + noise(x * .022, y * .022) * .26 + noise(x * .08, y * .08) * .05; if (e > 1) continue; if (Math.abs(x - r) < 3.5) { own[y * W + x] = -2; continue; }
      const X = x + noise(x * .045, y * .045 + 40) * 34 + noise(x * .16, y * .16) * 7, Y = y + noise(x * .045 + 70, y * .045) * 34 + noise(x * .16, y * .16 + 30) * 7, side = x > r ? 1 : 0; let best = 1e9, k = 0; for (let i = 0; i < BASE; i++) { const z = ZONES[i]; if (z[4] !== side) continue; const d = Math.hypot(X - z[1], Y - z[2]); if (d < best) { best = d; k = i; } } own[y * W + x] = k;
    } }
    { // 떨어져 나온 작은 조각은 둘러싼 동에 붙인다
      const seen = new Uint8Array(W * H), big = {}, parts = []; for (let s = 0; s < W * H; s++) { if (own[s] < 0 || seen[s]) continue; const o = own[s], q = [s], round = {}; seen[s] = 1; for (let i = 0; i < q.length; i++) for (const d of [1, -1, W, -W]) { const n = q[i] + d, v = own[n]; if (v === o) { if (!seen[n]) { seen[n] = 1; q.push(n); } } else if (v >= 0) round[v] = (round[v] || 0) + 1; } parts.push([o, q, round]); if (!big[o] || q.length > big[o].length) big[o] = q; }
      for (const [o, q, round] of parts) if (q !== big[o]) { const to = Object.entries(round).sort((a, b) => b[1] - a[1])[0]; for (const i of q) own[i] = to ? +to[0] : -1; }
    }
    for (let y = 3; y < 70; y++) for (let x = 110; x < 212; x++) if (at(x, y) === -1 && Math.hypot((x - 170) / 37, (y - 30) / 23) + noise(x * .07, y * .07 + 5) * .34 + noise(x * .2, y * .2) * .08 < 1) own[y * W + x] = BASE;
    const sum = ZONES.map(() => [0, 0, 0]), link = {}, tie = (a, b) => { if (a >= 0 && b >= 0 && a !== b && a < BASE && b < BASE) { const k = Math.min(a, b) * 20 + Math.max(a, b); link[k] = (link[k] || 0) + 1; } }; // 맞닿은 길이. 무심천은 다리로 건너니 마주 보는 두 동도 맞닿은 것으로 친다
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const o = at(x, y); if (o < 0) continue; sum[o][0] += x; sum[o][1] += y; sum[o][2]++; tie(o, at(x + 1, y)); tie(o, at(x, y + 1)); if (at(x + 1, y) === -2) { let u = x + 1; while (at(u, y) === -2 && u - x < 14) u++; tie(o, at(u, y)); } }
    mids = sum.map(m => [Math.round(m[0] / m[2]), Math.round(m[1] / m[2])]); near = NAMES.map(() => []); for (const k in link) if (link[k] >= 20) { const a = Math.floor(k / 20), b = k % 20; near[a].push(b); near[b].push(a); } // 모서리만 스친 곳은 뺀다
  }
  const fence = (x, y) => { const out = d => { for (let a = 0; a < 16; a++) if (at(Math.round(x + Math.cos(a * .3927) * d), Math.round(y + Math.sin(a * .3927) * d)) !== BASE) return true; return false; }; return !out(3) && out(4); }; // 가장자리 안쪽을 두른 울타리
  function picture(DX, tone) { // 640x360 그림. DX: 옆으로 옮긴 만큼, tone(동 번호, 색): 동마다 색을 바꾼다
    make(); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), im = c.createImageData(W, H), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), COL = ZONES.map(z => rgb(z[3]));
    const color = (x, y) => {
      const o = at(x, y); if (o === -1) { const n = noise(x * .03, y * .03) * 10 + (hash(x, y) - .5) * 3; return [19 + n, 25 + n, 26 + n]; } if (o === -2) { const n = noise(x * .3, y * .08) * 26; return [44 + n, 88 + n, 122 + n]; }
      const l = [at(x + 1, y), at(x, y + 1), at(x - 1, y), at(x, y - 1)]; if (l.includes(-1)) return [222, 214, 190]; if (l[0] !== o && l[0] >= 0 || l[1] !== o && l[1] >= 0) return [12, 14, 18]; if (o === BASE && fence(x, y)) return (x + y) % 4 < 2 ? [206, 200, 172] : [52, 54, 42];
      const u = Math.floor(x + y * .22), v = Math.floor(y - x * .22), bx = Math.floor(u / 9), by = Math.floor(v / 7), road = u % 27 < 2 && u >= 0 || ((v % 28) + 28) % 28 < 2, lane = u % 9 === 0 || ((v % 7) + 7) % 7 === 0, hill = Math.max(0, 1 - Math.hypot((x - 364) / 30, (y - 150) / 40) + noise(x * .1, y * .1) * .3), k = road ? -30 : lane ? -14 : (hash(bx, by) - .5) * 22; // 비스듬한 길과 집, 우암산
      let a; if (hill > .12) { const q = noise(x * .25, y * .25) * 34 + hill * 14; a = [44 + q, 74 + q, 48 + q]; } else a = COL[o].map(v => v * .86 + k); return tone ? tone(o, a) : a;
    };
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const a = color(x - DX, y); im.data[i] = a[0]; im.data[i + 1] = a[1]; im.data[i + 2] = a[2]; im.data[i + 3] = 255; } c.putImageData(im, 0, 0); return cv; // 범위를 넘는 값은 저절로 잘린다
  }
  const rims = {}, rim = o => { make(); if (rims[o]) return rims[o]; const l = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (at(x, y) === o && [at(x + 1, y), at(x, y + 1), at(x - 1, y), at(x, y - 1)].some(v => v !== o)) l.push([x, y]); return rims[o] = l; }; // 동의 테두리
  return { W, H, NAMES, BASE, picture, rim, zone: (x, y) => { make(); return at(Math.floor(x), Math.floor(y)); }, mid: o => { make(); return mids[o]; }, near: name => { make(); return near[NAMES.indexOf(name)].map(i => NAMES[i]); } };
})();
