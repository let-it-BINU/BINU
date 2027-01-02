// 개머리판의 길이 맞추기(주인). 늘어나는 개머리판만 관의 눈금 한 칸씩 늘리고 줄인다. PRS GEN3나 통짜, 덧댄 고무 받침처럼 고정된 것은 표에 적지 않는다. 명중률 같은 성능에는 영향이 없다
// 저장: 단 부착물(mods)의 at.stock. 그림이 놓인 기본 자리에서 뒤(-)로 늘리거나 앞(+)으로 줄인 칸 수. 없으면 기본 자리다
// 표: lo, hi 움직이는 범위(칸), mm 한 칸의 길이. 적지 않으면 AR 완충관의 16.5mm(M4A1의 전체 길이 756mm와 838mm의 차이를 여섯 눈금으로 나눈 값)
//   seam: 이 x보다 앞은 움직이지 않는다(관과 경첩). y0: seam은 이 높이보다 아래에서만 친다(위의 뺨받이는 함께 움직인다). under: 움직이는 쪽이 앞쪽 통 속으로 들어간다
//   parts: [움직이는 쪽, 그대로인 쪽]을 따로 그리는 함수 둘. 그대로인 쪽이 위에 덮인다(Mk.17)
//   parts가 함수 하나이면 (c, 칸)을 받아 그 자리의 모습을 통째로 그린다. 손에 든 그림도 그것을 줄여 쓴다(f5.js)
//   front: 이음매(seam) 없이 통째로 움직이는 개머리판의 앞 끝 x
//   art: 총에 고정된 튜브를 통째로 그리는 함수. 개머리판이 물러난 만큼만 드러난다(개머리판 그림에는 튜브를 넣지 않는다). hand: 손에 든 그림에서 그 튜브의 [윗변 y, 높이, 색]
//   tube: [앞 끝 x, 윗변 y, 높이, 색] 늘렸을 때 드러나는 관. slope: 관이 기운 만큼 오르내린다. small: 손에 든 그림에서 자르는 곳(큰 그림의 x)
const PT1ROD = { lo: -3, hi: 0, tube: [7, 17, 9, ['#2d3037', '#747a86', '#3b3e46', '#17181c', '#4a4e57', '#25272d']] };
const TUBEC = ['#747a86', '#a1a7b2', '#565b65', '#3b3e46', '#25272d'], TAR = { lo: -5, hi: 0 }, tubeS = (l, q) => Object.fromEntries(l.split(' ').map(k => [k, q]));
const STOCKS = {
  rifle: { '': { ...TAR, small: 57 }, ...tubeS('crane slk moe', { ...TAR, small: 57 }) },
  mcx: { '': { lo: -2, hi: 2, front: 42, art: c => { V(c, ['#6a6f79', '#3b3e46', '#24262b', '#17181b'], 26, 14.5, 17, 7.5); R(c, '#8d939f', 26, 15, 17, .5); }, small: 41 }, ...tubeS('sl slk moe', { ...TAR, seam: 50, tube: [51, 13.5, 7.5, TUBEC], small: 50 }) },
  m7: { ...tubeS(' crane slk moe', { ...TAR, front: 55.5, art: c => m7Tube(c), hand: [14.8, 9.5, ['#c0a070', '#86693f', '#3d2d18']], small: 56.5 }) }, g28: { ...tubeS(' slim slk moe', { ...TAR, tube: [56, 14.5, 8, TUBEC], small: 54 }) },
  mk14: { '': { lo: -2, hi: 1, seam: 36, y0: 18, small: 41 }, ...tubeS('crane slk moe', { ...TAR, tube: [44, 24, 7.5, TUBEC], small: 43 }) },
  k2: { c1: { ...TAR, seam: 57, art: c => k2C1Tube(c), hand: [15.5, 8.5, ['#6d6b55', '#4f4d3c', '#29281f']], small: 57 }, ...tubeS('crane slk moe', { ...TAR, tube: [56, 13, 8, TUBEC], small: 56 }) }, k1: { '': { lo: -1, hi: 3, mm: 37, small: 55 }, ...tubeS('crane slk moe', { ...TAR, tube: [54, 14.5, 8, TUBEC], small: 54 }) },
  g3: { a4: { lo: 0, hi: 2, mm: 75, seam: 55, small: 55 } }, mk17: { '': { lo: -2, hi: 3, mm: 12.7, parts: [c => scRear(c), c => scCase(c)], hand: [12.5, 15.5, ['#c9a473', '#a68157', '#765a3b']], small: 29 }, f5: { lo: -2, hi: 2, mm: 14, parts: (c, n) => f5Draw(c, n) } },
  hk416: { '': { ...TAR, front: 66, art: c => hkTube(c), hand: [11.5, 8.8, ['#8a8d90', '#3e4043', '#26272a']], small: 66 }, ...tubeS('crane slk moe', { ...TAR, tube: [66, 12, 8, TUBEC], small: 66 }) },
  mp5: { ...tubeS(' pad', { lo: 0, hi: 2, mm: 70, seam: 40, small: 30 }) }, m1014: { ...tubeS(' pad', { lo: 0, hi: 2, slope: -.6, small: 52 }) },
  m249: { para: { lo: 0, hi: 1, mm: 100, seam: 36, under: true, small: 36 }, ...tubeS('crane slk moe', { ...TAR, tube: [68, 16, 7.5, TUBEC], small: 60 }) },
  ak74: { ...tubeS('crane slk moe', { ...TAR, small: 58 }), pt1: { ...PT1ROD, seam: 6.5, small: 6 }, pt3: { lo: -3, hi: 2, seam: 53, small: 47 } },
  ks12: { ...tubeS(' m4 sl crane slk moe', { ...TAR, small: 50 }), pt1: { ...PT1ROD, tube: [3, 17.5, ...PT1ROD.tube.slice(2)], seam: 2.5, small: 2 }, pt3: { lo: -3, hi: 2, seam: 48, small: 43 } }
};
const stockOf = (t, m) => STOCKS[t] && STOCKS[t][m && m.stock || ''], stockN = (t, m) => { const q = m && m.at && m.at.stock && stockOf(t, m); return q ? clamp(Math.round(+m.at.stock) || 0, q.lo, q.hi) : 0; }; // 지금 칸
const stockRow = (t, m) => { const q = stockOf(t, m); return q && { lo: q.lo, hi: q.hi, by: 1, n: stockN(t, m), mm: q.mm || 16.5 }; };
const stockD = (t, m) => { const q = stockOf(t, m); return q ? hq(stockN(t, m) * (q.mm || 16.5) * MOUNT[t].mm) : 0; }; // 큰 그림에서 옮긴 칸 수
function cutStock(c, img, ox, oy, d, q) { // img: 기본 자리의 그림, ox oy: 그림의 왼쪽 위. 움직이는 쪽과 그대로인 쪽을 나눠 그리고 사이를 관으로 잇는다
  const W = img.width / HD, H = img.height / HD, dy = hq(d * (q.slope || 0)), at = (x, y, w, h, dx, e) => { if (w > 0 && h > 0) c.drawImage(img, x * HD, y * HD, w * HD, h * HD, ox + x + dx, oy + y + (e || 0), w, h); };
  if (typeof q.parts === 'function') return q.parts(c, Math.round(d / q.mm / .3)); // 자리마다 통째로 그린다(f5.js)
  if (q.parts) { c.save(); c.translate(d, 0); bigDraw(c, 'mk17stockrear', q.parts[0]); c.restore(); bigDraw(c, 'mk17stockcase', q.parts[1]); return; }
  if (q.art && d < 0) { c.save(); c.beginPath(); c.rect(q.front ? q.front + d - .5 : q.seam + d - 2, -48, 2.5 - d, 162); c.clip(); q.art(c); c.restore(); }
  if (q.tube) { const [x, y, h, col] = q.tube; if (d < 0) { V(c, col, x + d - 2, y, 2 - d, h); R(c, '#101115', x + d - 2, y, 2 - d, .5); R(c, '#101115', x + d - 2, y + h - .5, 2 - d, .5); } }
  if (q.seam === undefined) return at(0, 0, W, H, d, dy); const s = q.seam - ox, y0 = q.y0 === undefined ? 0 : q.y0 - oy, still = () => at(s, y0, W - s, H - y0, 0), go = () => { at(0, y0, s, H - y0, d); at(0, 0, W, y0, d); };
  if (q.under) { go(); still(); return; } still(); if (d < 0 && !q.tube && !q.art) for (let x = d; x < 0; x += .5) at(s, y0, .5, H - y0, x); go();
}
function stockPic(type, slide, mag, m) { // 손에 든 그림(art.js의 gunPic이 부른다): 다 그린 그림을 이음매에서 나눠 옮긴다. 1px 아래의 차이는 그리지 않는다
  const q = stockOf(type, m), key = 'stock' + type + Math.round(slide * 4) + !!mag + modKey(m); if (GUNPIC[key]) return GUNPIC[key]; const { stock: _, ...at } = m.at, M = MOUNT[type], r = (M.muzzle[2] - M.sight[2]) / (M.muzzle[0] - M.sight[0]), s = gunPic(type, slide, mag, { ...m, at });
  const X = Math.round((24 + M.sight[2] + (q.small - M.sight[0]) * r) * HD), d = Math.round(stockD(type, m) * r * HD), o = mk(s.width / HD, s.height / HD), k = o.canvas.width / s.width; o.setTransform(1, 0, 0, 1, 0, 0); o.imageSmoothingEnabled = false; o.drawImage(s, X, 0, s.width - X, s.height, X, 0, s.width - X, s.height); if (d < 0 && q.hand) { const [y, h, a] = q.hand, G = kitMap(type), Y = Math.round((12 + G.y(y)) * HD), n = Math.max(a.length, Math.round(h * r * HD)); for (let i = 0; i < n; i++) { o.fillStyle = a[Math.floor(i * a.length / n)]; o.fillRect(X + d, Y + i, -d, 1); } } else if (d < 0) o.drawImage(s, X, 0, 1, s.height, X + d, 0, -d, s.height); o.drawImage(s, 0, 0, q.parts ? X - Math.max(0, d) : X, s.height, d, 0, q.parts ? X - Math.max(0, d) : X, s.height);
  const e = o.canvas; e.px = { w: e.width, h: e.height, d: o.getImageData(0, 0, e.width, e.height).data }; return GUNPIC[key] = e;
}
