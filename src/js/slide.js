// 레일과 M-LOK 부착물의 자리 옮기기. 조준경, 전방 손잡이, 레이저와 조명을 레일의 홈 한 칸씩 앞뒤로 옮긴다. 명중률 같은 성능에는 영향이 없다
// 저장: 단 부착물(mods)의 at = { sight, fore, laser }. 기본 자리에서 앞(+)뒤(-)로 옮긴 피카티니 홈의 수다. 없으면 기본 자리다
// 한 칸: 피카티니는 홈의 간격 10.01mm(MIL-STD-1913), M-LOK은 20mm(피카티니 두 칸)
const SLOTMM = 10.01, MLOKED = { rifle: 'mk16', g28: 'mlok', ak74: 'alpha' }; // M-LOK 핸드가드의 이름. MCX와 M7은 언제나 M-LOK이다
const mlokOn = (t, m) => t === 'mcx' || t === 'm7' || !!MLOKED[t] && m.guard === MLOKED[t];
// 레일이 놓인 구간 [뒤, 앞]. 큰 그림의 x. sight, top: 윗레일, side: 옆, fore: 아래. 적지 않은 자리는 옮길 수 없다(산탄총의 조명은 탄창관에 무는 고리라 레일이 아니다). 새 총을 더하면 여기에도 적는다
const RAILS = {
  rifle: m => { const o = opticOn(m), b = o ? 77 : 92; if (!m.guard) return { sight: [b, 131], top: [139, 188], side: [138, 188], fore: [139, 187] }; const e = guardEnd(m.guard, m.barrel), k = m.guard === 'mk16' ? 152 : 139; return { sight: [b, o ? e - 1 : e - 18], top: [b, o ? e - 9 : e - 26], side: [k, e - 1], fore: [k, e - 2] }; }, // 접이식 가늠자와 가늠쇠가 있으면 그 앞에서 멈추고, 광학 조준경을 달아 떼었으면 레일 끝까지 간다
  mcx: m => ({ sight: opticOn(m) ? [73, 214] : [92, 198], top: opticOn(m) ? [73, 206] : [92, 190], side: [145, 216], fore: [150, 215] }), mp5: m => ({ sight: [opticOn(m) ? 77 : 91, 132], side: [147, 177], fore: [141, 168] }), mk14: () => ({ sight: [80, 222], top: [80, 222], side: [190, 222], fore: [185, 221] }),
  m7: () => ({ sight: [74, 236], top: [74, 236], side: [165, 242], fore: [164, 243] }),
  ak74: m => onAlpha(m) ? { sight: [79, 146], top: [170.5, 224.5], side: [165, 231], fore: [158, 231] } : onZen(m) ? m.guard === 'b30' ? { sight: [79, 146], top: [173, 231], side: [157, 236], fore: [174, 235] } : { sight: [79, 146], top: [173, 203], side: [157, 202], fore: [174, 202] } : ({ sight: [79, 146], top: [158, 206], side: [155, 206], fore: [155, 206] }), ks12: () => ({ sight: [79, 140], top: [190, 227], side: [190, 227], fore: [152, 224] }),
  g28: m => m.guard === 'mlok' ? { sight: [opticOn(m) ? 78 : 94, 235], top: [opticOn(m) ? 78 : 94, 235], side: [137, 236], fore: [163, 235] } : { sight: [opticOn(m) ? 78 : 94, 217], top: [opticOn(m) ? 78 : 94, 217], side: [134, 202], fore: [133, 199] },
  k2: m => ({ sight: k2Rail(m) ? [78, 198] : [78, 140], top: [144, 198], side: [146, 198], fore: [147, 197] }), k1: m => ({ sight: k2Rail(m) ? [76, 202] : [76, 144], top: [148, 202], side: [150, 202], fore: [151, 201] }),
  g3: () => ({ sight: [80, 134], top: [147, 227], side: [141, 228], fore: [141, 228] }), mk17: m => ({ sight: opticOn(m) ? [71, 204] : [89, 200], top: [71, 204], side: [171, 204], fore: [151, 204] }),
  ump: m => ({ sight: opticOn(m) ? [70, 149] : [87, 149], top: [87, 149], side: [154, 188], fore: [154, 188] }),
  apc9: m => ({ sight: opticOn(m) ? [76, 203] : [97, 180], top: [opticOn(m) ? 76 : 97, 204], side: [166, 207], fore: [162, 207] }), mp9: m => ({ sight: opticOn(m) ? [111, 200] : [120, 197], top: [opticOn(m) ? 111 : 120, 200], side: [160, 200] }), m249: m => ({ sight: [opticOn(m) ? 87 : 105, 143], top: [181, 214], side: [164, 190], fore: [157, 191] }), shotgun: () => ({ sight: [76, 120] }), m1014: () => ({ sight: [76, 127] })
};
let bare = false; // 켜면 조준경 밑의 레일과 접은 가늠자를 빼고 부착물만 그린다. 레일은 제자리에 있고 부착물만 움직인다
for (const t in MOUNT) { const M = MOUNT[t], u = M.under, r = M.rest; if (u) M.under = u.length > 1 ? (c, small) => { if (!bare) u(c, small); } : c => { if (!bare) u(c); }; if (r && t === 'm249') M.rest = (c, big) => { if (!bare) r(c, big); }; } // KS-12의 레이저 받침은 레일에 무는 부품이라 레이저와 함께 움직인다
const SPANS = {}; function spanOf(t, m, slot, id, flip) { // 부착물이 차지하는 구간: body 전체, foot 레일을 무는 곳. 그려서 잰다
  const mk16 = t === 'rifle' && m.guard === 'mk16' && slot === 'fore' && (id === 'ang' || id === 'rvg' || id === 'kag'), k = [t, slot, id, m.guard || '', flip ? 1 : ''].join(); if (SPANS[k] !== undefined) return SPANS[k]; const fn = MODBIG[mk16 ? 'mcx' : t][slot + '.' + id]; if (!fn) return SPANS[k] = null;
  const c = mk(352, 162, true), M = MOUNT[t], y0 = slot === 'sight' ? M.sight[1] : slot === 'fore' ? M.fore[1] : 0; c.translate(10, 48); const was = bare; bare = true; elLev = 0; fn(c, { mods: { ...m, [slot]: id, ...(slot === 'laser' ? { at: flip ? { flip: 1 } : undefined, flip: 0 } : {}) } }); bare = was; const W = 352 * HD, H = 162 * HD, d = new Uint32Array(c.getImageData(0, 0, W, H).data.buffer);
  const scan = (a, b) => { let l = W, r = -1; for (let y = Math.max(0, Math.round((a + 48) * HD)); y < Math.min(H, (b + 48) * HD); y++) for (let x = 0; x < W; x++) if (d[y * W + x] >>> 24 > 90) { if (x < l) l = x; if (x > r) r = x; } return r < 0 ? null : [l / HD - 10, (r + 1) / HD - 10]; };
  const body = scan(-48, 114); if (!body) return SPANS[k] = null; const w = body[1] - body[0], foot = slot === 'sight' ? scan(y0 - 1, y0 + 2) : slot === 'fore' ? scan(y0 - 2, y0 + 5) : id === 'light' ? [body[0] + w * .12, body[0] + w * .5] : [body[0] + w * .18, body[0] + w * .75]; return SPANS[k] = { body, foot: foot || body }; // 조명과 레이저는 가운데의 집게만 레일을 문다
}
const SLID = new Map(); function slideAll(t, m) { // 지금 단 부착물마다 { lo, hi, by, n }: 옮길 수 있는 범위와 지금 칸. u: 한 홈의 그린 칸 수
  const R0 = RAILS[t]; if (!R0) return null; const at = m.at || {}, k = [t, m.guard, m.barrel, m.sight, m.fore, m.laser, at.sight, at.fore, at.laser, at.flip, m.stock, at.stock].join(); let o = SLID.get(k); if (o) return o; const rails = R0(m), u = SLOTMM * MOUNT[t].mm, lok = mlokOn(t, m), fl = canFlip(t) && flipOf(m); o = { u }; const sk = stockRow(t, m); if (sk) o.stock = sk; /* stock.js */
  for (const s of ['sight', 'fore', 'laser']) { const id = m[s]; if (!id || id === 'ghost' /* 총몸에 박은 가늠자 */ || !modOf(t, s, id)) continue; const set = s !== 'laser' ? [[rails[s], id]] : !lzGun(t) ? [] : [...(LZDEV[id] ? [[fl || !rails.top ? rails.side : rails.top, LZDEV[id] === 'peq' ? 'beam' : LZDEV[id]]] : []), ...(LZLAMP[id] ? [[fl ? rails.top : rails.side, 'light']] : [])], by = lok && (s === 'fore' || s === 'laser' && lzOn(t, m, 'side')) ? 2 : 1; let lo = -99, hi = 99, ok = true;
    for (const [r, q] of set) { const p = r && spanOf(t, m, s, q, s === 'laser' && fl); if (!p) { ok = false; break; } lo = Math.max(lo, Math.min(0, Math.ceil((r[0] - p.foot[0]) / u / by) * by)); hi = Math.min(hi, Math.max(0, Math.floor((r[1] - p.foot[1]) / u / by) * by)); } if (ok && set.length) o[s] = { lo, hi, by, n: clamp(Math.round((+at[s] || 0) / by) * by, lo, hi) || 0 }; }
  const S = o.sight, L0 = o.laser; const up = lzOn(t, m, 'top'); if (S && L0 && up && rails.top) { // 조준경과 윗레일의 레이저는 서로 지나가지 못한다
    const gap = spanOf(t, m, 'laser', up === 'lamp' ? 'light' : up === 'peq' ? 'beam' : up, fl).body[0] - spanOf(t, m, 'sight', m.sight).body[1], room = gap - Math.min(0, gap); if (S.n || L0.n) { const need = () => Math.ceil((S.n - L0.n) - room / u - 1e-6); if (need() > 0) S.n = Math.max(S.lo, S.n - need()); if (need() > 0) L0.n = Math.min(L0.hi, L0.n + Math.ceil(need() / L0.by) * L0.by); }
    S.hi = Math.max(S.n, Math.min(S.hi, Math.floor(L0.n + room / u + 1e-6))); L0.lo = Math.min(L0.n, Math.max(L0.lo, Math.ceil((S.n - room / u - 1e-6) / L0.by) * L0.by));
  }
  if (SLID.size > 400) SLID.clear(); SLID.set(k, o); return o;
}
const slideOf = (t, m, slot) => { if (!m || !m.at) return 0; if (slot === 'stock') return stockD(t, m); const o = slideAll(t, m); return o && o[slot] ? hq(o[slot].n * o.u) : 0; }; // 큰 그림에서 옮긴 칸 수
const slideSmall = (t, m, slot) => { const M = MOUNT[t]; return slideOf(t, m, slot) * (M.muzzle[2] - M.sight[2]) / (M.muzzle[0] - M.sight[0]); }; // 손에 든 그림에서 옮긴 칸 수
const slipOf = (t, m) => m && m.at && m.fore ? clamp(slideSmall(t, m, 'fore'), -2.5, 6) : 0; // 전방 손잡이를 따라가는 왼손. 팔이 닿는 만큼만
function setSlide(m, slot, n) { const at = { ...m.at }; if (n) at[slot] = n; else delete at[slot]; if (Object.keys(at).length) m.at = at; else delete m.at; } // 늘 새로 만든다: 총과 저장이 같은 것을 나눠 쓰지 않게
const keepSlide = (o, m) => { if (m && m.at) for (const s of ['sight', 'fore', 'laser', 'flip', 'stock']) if (Number.isFinite(m.at[s]) && m.at[s]) setSlide(o, s, m.at[s]); return o; }; // 저장에서 옮겨 담는다
const slid = (c, t, m, slot, draw) => { const d = slideOf(t, m, slot); if (!d) return draw(); c.save(); c.translate(d, 0); draw(); c.restore(); };
for (const t in RAILS) { // 손에 든 그림: 옮긴 부착물만 따로 그린다
  const old = SMALLMOD[t]; SMALLMOD[t] = Object.assign((c, m, x) => { if (!m.at) return old(c, m, x); const all = m.all || m, mv = ['sight', 'fore', 'laser'].filter(s => m[s] && slideOf(t, all, s)), b = { ...m, guard: all.guard, flip: flipOf(all) }; delete b.at; delete b.all; if (!mv.length) return old(c, b, x); const rest = { ...b }; for (const s of mv) rest[s] = s === 'sight' ? 'rail' : ''; old(c, rest, x); // 'rail': 조준경 없이 밑의 레일만
    const X = SMALLX[t] || {}, M = MOUNT[t]; for (const s of mv) { const d = hq(slideSmall(t, all, s)), k = s + '.' + m[s]; if (s === 'sight' && M.under && M.under.length > 1) M.under(c, true); c.save(); c.translate(d, 0); bare = true; X[k] ? X[k](c, b) : old(c, { sight: '-', [s]: m[s], guard: b.guard, flip: b.flip }, x); bare = false; c.restore(); } }, { wrapped: true });
}
