// 도심(Metro): 지금까지의 장소 여섯 곳(아파트, 병원, 학교, 상업빌딩, 주택가, 아울렛)을 한 거리에 이어 붙인 매우 큰 맵. 시뮬레이션 모드에서만 쓴다
// 건물은 raid.js가 따로따로 설계하고 그린다. 여기서는 1층 바닥의 높이를 맞춰 옆으로 늘어놓고, 방, 문, 계단, 빛의 자리를 옮겨 하나로 합친다
// 건물마다(주택가는 집마다) 위층과 지하가 따로라 lots를 쓴다. 옆 건물로 가려면 1층으로 내려와 거리를 지나야 한다. 1층은 처음부터 끝까지 이어진다
const Metro = (() => {
  const KINDS = ['apart', 'ward', 'school', 'office', 'town', 'outlet'], HOUSES = [2, 5], CURB = 496; // HOUSES: 주택가의 집의 수, CURB: 건물마다 왼쪽에 딸린 거리의 너비
  function plan(seed, { fl, base, time, clean }) { // fl, base: 장소마다의 층수와 지하 층수의 범위. 차례와 층수는 모두 씨앗으로 정한다
    const r = rng(seed), ri = (a, b) => a + Math.floor(r() * (b - a + 1)); for (let i = 0; i < 6; i++) r(); const l = [...KINDS]; for (let i = l.length; i > 1;) { const j = r() * i-- | 0; [l[i], l[j]] = [l[j], l[i]]; }
    const parts = l.map((m, i) => { const q = Raid.makePlan((seed + (i + 1) * 7919) % 2147483647, {}, { map: m, floors: ri(...(m === 'town' ? HOUSES : fl[m])), base: m === 'town' ? undefined : ri(...base[m]), horde: 1, time, drop: 'ground', ext: true }); clean(q); return { map: m, q }; });
    const GF = Math.max(...parts.map(p => p.q.GF)), n = GF + Math.max(...parts.map(p => p.q.F.length - p.q.GF)), F = Array.from({ length: n }, (_, i) => 144 + (n - 1 - i) * 96), rooms = [], walls = [], homes = [], lots = []; let at = 0;
    parts.forEach((p, i) => {
      const q = p.q, df = GF - q.GF, X = at * TS, was = new Map(), hs = new Map(); Object.assign(p, { at, X, df, Y: F[GF] - q.F[q.GF], w: q.w * TS, lot: lots.length, rm: was }); at += q.w;
      for (const h of q.homes) { const o = { ...h, id: homes.length, floor: h.floor + df, rooms: [], bld: i }; hs.set(h, o); homes.push(o); } rooms.push({ k: 'road', x0: i ? parts[i - 1].X + parts[i - 1].q.XR + TS : X, x1: X + CURB, y: F[GF], floor: GF, home: null, seen: false, look: 1, map: '', bld: i });
      for (const m of q.rooms) { const o = { ...m, x0: m.x0 + X, x1: m.x1 + X, rim: m.rim ? m.rim + X : 0, y: F[m.floor + df], floor: m.floor + df, home: m.home ? hs.get(m.home) : null, map: p.map, bld: i }; was.set(m, o); rooms.push(o); if (o.home) o.home.rooms.push(o); }
      for (const w of q.walls) walls.push({ ...w, x: w.x + p.at, y: w.y + p.Y, home: null }); if (q.lots) for (const o of q.lots) lots.push({ ...o, x0: o.x0 + X, x1: o.x1 + X, lo: GF, hi: o.hi + df, bld: i }); else lots.push({ x0: X + CURB, x1: X + q.XR, lo: df, hi: q.F.length - 1 + df, small: false, bld: i });
    });
    { const p = parts[5]; rooms.push({ k: 'road', x0: p.X + p.q.XR + TS, x1: at * TS - TS, y: F[GF], floor: GF, home: null, seen: false, look: 1, map: '', bld: 5 }); }
    return { city: true, map: 'city', seed, opt: { map: 'city', horde: 1, time, drop: 'ground' }, dong: '', sign: '', parts, F, GF, cond: [], core: [], stairs: [], ext: false, lots, XB: at - 1, XR: at * TS, w: at, floors: [], rooms, walls, homes, zs: [], men: [], events: [], key: '' };
  }
  function stage(q) { // 건물마다 만든 충돌 칸, 문, 계단을 한 맵으로 옮긴다
    const F = q.F, rows = F[0] / TS + 3, gr = F[q.GF] / TS, b = new Builder(q.w, rows); Object.assign(b, { raid: q, floor: F[q.GF], goal: F[F.length - 1], fs: F, exit: 1e9, rims: [] }); b.fill(0, gr, q.w, rows - gr, 1);
    for (const p of q.parts) {
      const o = p.q, { Y, X, at, df } = p, oy = Y / TS, g0 = o.F[o.GF] / TS; Raid.use(o); const s = p.b = Raid.toStage(), end = o.lots ? o.XB : o.XR / TS; // end: 건물의 오른쪽 바깥. 뒷마당의 담장과 맵의 끝 벽을 터서 다음 거리로 잇는다
      for (let y = 0; y < s.rows; y++) for (let x = 0; x < s.w; x++) { const v = y < g0 && (!x || x === s.w - 1 || x >= end) ? 0 : s.t[y * s.w + x]; if (y + oy < rows) b.t[(y + oy) * b.w + x + at] = v; }
      for (const d of s.doors) b.doors.push({ ...d, x: d.x + at, y: d.y + Y, map: p.map }); for (const t of s.stairs) b.stairs.push({ ...t, x0: t.x0 + X, x1: t.x1 + X, x2: t.x2 + X, lo: (t.lo || 0) + df, hi: (t.hi ?? o.F.length - 1) + df, lot: p.lot + (t.lot || 0), f: F }); if (s.rim) b.rims.push(s.rim + X);
    }
    return b.fill(0, 0, 1, rows, 1).fill(q.w - 1, 0, 1, rows, 1).fill(0, rows - 3, q.w, 3, 1);
  }
  const sheet = (w, h, k) => { const v = document.createElement('canvas'); v.width = Math.round(w * k); v.height = Math.round(h * k); const c = v.getContext('2d', { willReadFrequently: true }); c.imageSmoothingEnabled = k < HD; c.scale(k, k); return c; };
  function gate(c, x, y, k) { // 뒷마당의 담장(높이 78)에 낸 문. 담장 너머의 풍경을 옮겨 와 뚫린 것처럼 보인다
    c.drawImage(c.canvas, (x + 19) * k, (y - 50) * k, 18 * k, 50 * k, x - 1, y - 50, 18, 50); V(c, ['#6d6a68', '#4a484a'], x - 1.5, y - 53, 19, 4); R(c, 'rgba(255,255,255,.3)', x - 1.5, y - 53, 19, .8); R(c, 'rgba(10,8,14,.35)', x, y - 49, 16, 2); for (const u of [-1.5, 15.5]) V(c, ['#7a7674', '#55524f', '#3b3937'], x + u, y - 50, 2, 50);
    for (let u = 0; u < 5; u++) R(c, '#2f3a38', x + 17.5 + u * 3.4, y - 40, 1, 38); for (const v of [-41, -24, -4]) R(c, '#3f4d4a', x + 17, y + v, 16, 1.4); // 열어 젖힌 철문
  }
  function paint(b) {
    pool = [];
    const q = b.raid, H = b.rows * TS, k = Tap.on ? 1 : HD, img = { k, parts: [], /* k: 그림의 세밀함. 스마트폰은 메모리가 적어 배경을 절반으로 줄여 둔다 */ at(x) { return (this.parts.find(p => x < p.X + p.w) || this.parts[this.parts.length - 1]).c; } }; Object.assign(b, { wins: [], glow: [], fx: [], lights: [], rails: [] });
    for (const p of q.parts) {
      const { X, Y } = p, s = p.b, pic = Raid.paint(s), g = p.q.F[p.q.GF], c = sheet(p.w, H - Y, k); Raid.soil(c, rng(p.q.seed ^ 0x2f1), p.w, g, H - Y); c.drawImage(pic, 0, 0, pic.width / HD, pic.height / HD); pic.width = pic.height = 0; if (!p.q.lots) gate(c, p.q.XR, g, k);
      const move = o => ({ ...o, x: o.x + X, y: o.y + Y }); for (const l of s.lights) b.lights.push({ ...move(l), ...(l.fy ? { fy: l.fy + Y } : {}), rm: l.rm && p.rm.get(l.rm) }); for (const l of s.glow) b.glow.push(move(l)); for (const l of s.fx) b.fx.push(move(l)); for (const [x, y, w, h, a] of s.wins) b.wins.push([x + X, y + Y, w, h, a]);
      if (s.rails) b.rails.push({ ...s.rails, E: s.rails.E + X, x0: s.rails.x0 + X, x1: s.rails.x1 + X, ys: s.rails.ys.map(y => y + Y), Y }); c.setTransform(k, 0, 0, k, -X * k, -Y * k); Gpu.soft(c.canvas, c); img.parts.push({ c, cv: c.canvas, X, Y, w: p.w, h: H - Y }); p.b = null; // 그림에 맵 전체의 자리로 그릴 수 있게 옮겨 둔다(핏자국, 시체)
    }
    Raid.home(q); return img;
  }
  // 건물 그림은 여섯 장을 합쳐 200MB에 가깝다. 큰 그림은 메모리에 두고, 화면에 드는 곳만 TILE 크기의 조각으로 잘라 그래픽카드에 올린다.
  // 핏자국이 묻으면(wet) 그 조각만 다시 올린다. 큰 그림을 통째로 복사하거나 올리는 일이 없다
  const TILE = 512, EDGE = 2, KEEP = 48; let pool = [], turn = 0; // EDGE: 조각의 둘레에 덧붙인 점. 줄여 그릴 때 조각 사이에 금이 가지 않게 한다. KEEP: 올려 두는 조각의 수
  function tileOf(p, i, j) {
    const l = p.tiles = p.tiles || new Map(), n = i + j * 1000; let q = l.get(n); if (!q) { if (pool.length >= KEEP) { let o = 0; for (let k = 1; k < pool.length; k++) if (pool[k].at < pool[o].at) o = k; if (pool[o].at < turn) { q = pool[o]; q.of.delete(q.n); } } if (!q) { const v = document.createElement('canvas'); v.width = v.height = TILE + EDGE * 2; q = { v, c: v.getContext('2d') }; pool.push(q); } q.of = l; q.n = n; q.wet = true; l.set(n, q); }
    q.at = turn; if (q.wet) { q.wet = false; q.c.putImageData(p.c.getImageData(i * TILE - EDGE, j * TILE - EDGE, TILE + EDGE * 2, TILE + EDGE * 2), 0, 0); } return q.v;
  }
  function wet(img, x, y, r) { const k = img.k; for (const p of img.parts) if (x + r > p.X && x - r < p.X + p.w) Gpu.wet(p.cv, (x - p.X) * k, (y - p.Y) * k, r * k); for (const p of img.parts) if (p.tiles && x + r > p.X && x - r < p.X + p.w) for (let i = Math.floor(((x - r - p.X) * k - EDGE) / TILE), e = Math.floor(((x + r - p.X) * k + EDGE) / TILE); i <= e; i++) for (let j = Math.floor(((y - r - p.Y) * k - EDGE) / TILE), f = Math.floor(((y + r - p.Y) * k + EDGE) / TILE); j <= f; j++) { const q = p.tiles.get(i + j * 1000); if (q) q.wet = true; } } // (x, y) 둘레 r 안에 무엇을 그렸다
  function draw(c, img, x, y, w, h) { // 화면에 드는 조각만 옮긴다
    turn++; const k = img.k, u = TILE / k, m = FINE < 1 ? EDGE : 0; for (const p of img.parts) { const a = Math.max(x, p.X), e = Math.min(x + w, p.X + p.w), t = Math.max(y, p.Y), z = Math.min(y + h, p.Y + p.h); if (!(e > a && z > t)) continue; if (c.glass) { c.drawImage(p.cv, (a - p.X) * k, (t - p.Y) * k, (e - a) * k, (z - t) * k, a, t, e - a, z - t); continue; } for (let j = Math.floor((t - p.Y) / u); j * u + p.Y < z; j++) for (let i = Math.floor((a - p.X) / u); i * u + p.X < e; i++) c.drawImage(tileOf(p, i, j), EDGE - m, EDGE - m, TILE + m * 2, TILE + m * 2, p.X + i * u - m / k, p.Y + j * u - m / k, u + m * 2 / k, u + m * 2 / k); }
  }
  const partAt = (q, x) => q.parts.find(p => x < p.X + p.w) || q.parts[q.parts.length - 1], label = q => `건물 ${q.parts.length - 1}채와 주택 ${q.parts.find(p => p.map === 'town').q.lots.length}채`, tall = q => Math.max(...q.parts.filter(p => p.map !== 'town').map(p => p.q.opt.floors));
  return { KINDS, CURB, plan, stage, paint, draw, wet, partAt, label, tall };
})();