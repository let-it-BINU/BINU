// AR-15의 스톡튜브(완충관)와 캐슬넛. 주인이 준 사진에서 쟀다: 둥근 관(29.2mm)의 아래로 길이 맞춤 홈대가 8.2mm 나와 있고, 홈대는 캐슬넛 앞에서 비스듬히 올라가 얇은 턱만 남는다
// 실물의 mm로 적고 총마다의 배율(MOUNT의 mm)로 그린다. 자리는 MOUNT의 stock에서 나온다: 개머리판의 앞 끝은 한 칸 앞, 관의 가운데는 4.75칸 아래이고, 끝까지 줄인 개머리판의 앞 끝이 캐슬넛의 뒤 끝이다. 그래서 어느 개머리판을 달아도 관과 어긋나지 않는다
// 관은 개머리판 밑에 통째로 먼저 그리므로 늘린 만큼만 드러난다. 총마다 다른 것은 stock.js의 buf에 그리는 함수를 적는다(HK416의 관, MCX의 접는 어댑터). 검사 buftube
const BUFLOW = [[5.5, 1.1], [29, 1.1], [41, 8.2], [152, 8.2]], BUFC = ['#565a63', '#8d929d', '#6b6f79', '#4f525b', '#393b42', '#26282d'], BUFK = '#0c0d10'; // BUFLOW: 홈대의 아랫선 [캐슬넛에서 뒤로, 관 밑으로]
const bufAt = t => { const M = MOUNT[t], z = sizeOf(M, 'stock.slk'), q = STOCKS[t].slk; return { x: hq(M.stock[0] + z) + hq(q.hi * (q.mm || 16.5) * M.mm), y: M.stock[1] + 4.75 * z, k: M.mm }; }; // 캐슬넛의 뒤 끝, 관의 가운데, 1mm의 칸 수
function bufTube(c, x, y, k) {
  const r = 14.6 * k, X = v => hq(x - v * k), t = hq(y - r), B = hq(y + r), low = BUFLOW.map(([v, d]) => [X(v), B + Math.max(.5, hq(d * k))]), e = low[low.length - 1];
  P(c, BUFK, [[X(154) - .5, t - .5], [x, t - .5], [x, B + .5], [low[0][0] + .5, B + .5], ...low.map(([a, b]) => [a + (b > B + 1 ? 0 : .5), b + .5]), [X(154) - .5, e[1] + .5]]);
  P(c, ['#565a63', '#474a52', '#2d2f35'], [[X(152), B], [low[0][0], B], ...low]); V(c, BUFC, X(154), t, x - X(154), B - t); // 홈대와 둥근 관
  R(c, BUFK, X(152), B - .5, low[2][0] - X(152) + 1, .5); L(c, '#787d88', low[1][0], low[1][1] - .5, low[2][0], low[2][1] - .5, .5); // 관과 홈대가 만나는 그늘, 비스듬한 모서리의 빛
}
function bufNut(c, x, y, k) { // 뒤쪽에 홈이 파인 캐슬넛. x: 뒤 끝. 앞으로 11.6mm이고 바깥지름이 35mm다
  const s = k / .328, t = hq(y - 5.75 * s), h = hq(11.5 * s), w = hq(3.5 * s); R(c, BUFK, x, t - .5, w + .5, h + 1); V(c, PARK, x, t, w, h); R(c, '#c5cad3', x, t, w, .5); R(c, BUFK, x + w - 1, t, .5, h); for (const v of [-4, -.75, 2.5]) R(c, BUFK, x, y + v * s, 1.5, 1.5);
}
const bufShow = (c, g) => { const t = g.type, q = stockOf(t, g.mods), B = q && q.buf && bufAt(t); if (B) bigDraw(c, t + 'buftube', q.buf === true ? p => bufTube(p, B.x, B.y, B.k) : q.buf); }; // 개머리판 밑의 관. bigMod가 개머리판보다 먼저 부른다. 개머리판의 구멍으로도 비친다
// ---------- 손에 든 그림 ----------
// AR 개머리판과 관을 한곳에서 그린다. 길이를 맞춘 만큼 개머리판을 옮기고, 드러난 자리에 관과 홈대를 그린다(그림을 잘라 늘리는 stockPic은 다른 개머리판만 쓴다)
// BUFAT: 손으로 그린 총에서 [캐슬넛의 뒤 끝 x, 개머리판의 윗면 y, 그릴 캐슬넛의 폭, 개머리판 길이의 배율, 관의 색]. 적지 않은 총은 큰 그림의 자리에서 옮긴다
const BUFAT = { rifle: [-5, -3.5, 1], mcx: [-5, -3.5, 0], mk14: [-6.5, -3, 1], ak74: [-3, -3, 1.5, 1.25], ks12: [-4.5, -2.5, 0, 1.1], m249: [-6.5, -3, 1], g28: () => [gqx(356), gqy(403), 0], m7: () => [m7x(246), m7y(29), 0, 1, ['#c0a070', '#86693f', '#3d2d18', '#5a4426']] }; // 함수: 뒤에 읽는 파일의 자리를 쓴다
function bufHand(t, m) { // nut: 캐슬넛의 뒤 끝, x: 개머리판의 앞 끝, d: 기본 자리에서 옮긴 칸, y: 윗면
  const G = kitMap(t), A = bufAt(t), q = stockOf(t, m), b = BUFAT[isAk(t) ? 'ak74' : t] || [G.x(A.x), G.y(A.y - 6.25 * A.k / .328), 0], B = typeof b === 'function' ? b() : b, nut = hq(B[0]), by = 16.5 * A.k * G.r, n = q ? stockN(t, m) : 0;
  return { nut, y: hq(B[1]), x: q ? hq(nut + (n - q.hi) * by) : nut, d: q ? hq((n - q.hi) * by) - hq(-q.hi * by) : 0, w: B[2], k: B[3] || 1, col: B[4] || ['#7d828d', '#4b4e57', '#2a2c31', '#3a3d44'], low: hq(nut - 34 * A.k * G.r) };
}
function bufSmall(c, t, m) { const H = bufHand(t, m), x = H.x - 1; V(c, H.col.slice(0, 3), x, H.y + .5, H.nut - x, 1.5); if (x < H.low) R(c, H.col[3], x, H.y + 2, H.low - x, .5); if (H.w) V(c, ['#a5aab3', '#565a63', '#26282d'], H.nut, H.y, H.w, 2.5); return H; } // 관, 홈대, 캐슬넛
function arSmall(c, t, m) {
  const H = bufSmall(c, t, m), id = m.stock, k = H.k, y = H.y, x = id === 'prs' ? H.nut + 1 : H.x, Z = l => l.map(([a, b]) => [x - a * k, y + b]), K = '#0c0d10';
  if (id === 'prs') { P(c, ['#5b606b', '#3b3f47', '#24262c'], Z([[12, 0], [0, 0], [0, 2.5], [5, 3], [6, 6], [12, 7.5]])); V(c, ['#8d939f', '#33363d'], x - 9.5 * k, y - .8, 5 * k, 2); R(c, K, x - 12 * k, y, 1, 7.5); return; } // 목이 캐슬넛을 덮는다
  if (MOES[id]) return moeSmall(c, x, y, id, k);
  if (id && id !== 'm4') { P(c, ['#6a6f79', '#33363d', '#1f2126'], Z([[7.5, 0], [0, 0], [0, 2.3], [2.5, 3.5], [6, 7], [7.5, 7]])); R(c, '#8d939f', x - 7 * k, y, 6.5 * k, .5); R(c, K, x - 8 * k, y, .8, 7); if (id === 'sl') P(c, '#0b0c0f', Z([[6.5, 3], [3.5, 2.7], [6, 5.5]])); return; }
  P(c, ['#5f636b', '#33353b', '#1c1d21'], Z([[8, 0], [0, 0], [0, 3], [3, 4], [5, 7], [6.5, 7.5]])); for (let i = 0; i < 4; i++) for (const v of [1, 2]) R(c, '#0f1013', x - (6.5 - i * 1.6) * k, y + v, 1, .5); P(c, '#3a3c42', Z([[1, 3], [1, 4.5], [3, 4.3], [4, 5.5]])); R(c, K, x - 8 * k, y, .5, 3); // M4A1의 기본 개머리판
}
