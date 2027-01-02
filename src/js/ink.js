// 먹(Ink): 사람과 좀비를 메모리에서 직접 찍는 붓. 시뮬레이션에서는 백 명 가까이가 한 화면에 나오고 저마다 1초에 스무 번 새로 그려진다.
// 한 사람이 작은 네모 수백 개라서 캔버스에 시키면 그래픽카드로 보내는 명령만 수만 개가 된다. 여기서 다 찍은 뒤 완성된 그림 한 장만 보낸다.
// 캔버스의 붓과 같은 이름의 함수를 갖춰서 그리는 코드는 그대로 쓴다. 모르는 일을 시키면 INKNO를 던지고, 부른 쪽(bake)이 예전처럼 캔버스에 그린다.
const INKNO = { ink: 'no' }, INKPIX = new WeakMap(); // INKPIX: 캔버스마다 읽어 둔 점들. 한 번 만들면 바뀌지 않는 그림에만 쓴다
const Ink = (() => {
  const S = { mat: 0, sk: null, cv: null }, MAT = S; // mat: 지금 그리는 것의 재질(0 옷과 살, 1 총처럼 차가운 것, 2 헬멧과 가방처럼 두꺼운 것, 3 살빛이어도 옷), sk: 그 사람의 살빛, cv: 재질까지 적어 둔 마지막 그림
  const COL = new Map(); let r = 0, g = 0, b = 0, al = 1; // 지금 칠할 색
  function parse(s) {
    if (typeof s === 'number') { r = s >> 16; g = s >> 8 & 255; b = s & 255; al = 1; return; } // 0xRRGGBB. P와 tex는 글자로 바꾸지 않고 바로 준다
    let v = COL.get(s); if (!v) {
      if (typeof s !== 'string') throw INKNO; if (s[0] === '#') { const h = s.length === 4 ? s[1] + s[1] + s[2] + s[2] + s[3] + s[3] : s.slice(1); if (h.length !== 6) throw INKNO; const n = parseInt(h, 16); v = [n >> 16, n >> 8 & 255, n & 255, 1]; }
      else { const m = /^rgba?\(([^)]+)\)$/.exec(s); if (!m) throw INKNO; const q = m[1].split(',').map(Number); if (q.length < 3 || q.some(k => k !== k)) throw INKNO; v = [q[0] | 0, q[1] | 0, q[2] | 0, q.length > 3 ? Math.max(0, Math.min(1, q[3])) : 1]; }
      if (COL.size > 6000) COL.clear(); COL.set(s, v);
    } r = v[0]; g = v[1]; b = v[2]; al = v[3];
  }
  const pixels = cv => { // 그림의 점들. 처음 쓸 때 한 번만 읽는다
    let q = cv.px || INKPIX.get(cv); if (!q) { const t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(cv, 0, 0); INKPIX.set(cv, q = { w: cv.width, h: cv.height, d: x.getImageData(0, 0, cv.width, cv.height).data }); } return q;
  };
  const half = q => { // 절반으로 줄인 그림. 총처럼 큰 그림을 작게 찍을 때 점이 튀지 않게 한다
    if (q.half) return q.half; const w = Math.max(1, q.w >> 1), h = Math.max(1, q.h >> 1), o = new Uint8ClampedArray(w * h * 4), d = q.d; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let R = 0, G = 0, B = 0, A = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const k = (Math.min(q.h - 1, y * 2 + j) * q.w + Math.min(q.w - 1, x * 2 + i)) * 4, a = d[k + 3]; R += d[k] * a; G += d[k + 1] * a; B += d[k + 2] * a; A += a; } if (A) { const k = (y * w + x) * 4; o[k] = R / A; o[k + 1] = G / A; o[k + 2] = B / A; o[k + 3] = A / 4; } } return q.half = { w, h, d: o };
  };
  class Brush {
    constructor(w, h) { this.w = w * HD; this.h = h * HD; this.img = new ImageData(this.w, this.h); this.d = this.img.data; this.u = new Uint32Array(this.d.buffer); this.st = []; this.m = null; this.reset(); this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1; } // m: 점마다의 재질(S.mat). 열화상일 때만 적는다
    reset() { this.a = this.dd = HD; this.b = this.c = this.e = this.f = 0; this.fillStyle = '#000000'; this.globalAlpha = 1; this.globalCompositeOperation = 'source-over'; this.imageSmoothingEnabled = false; this.imageSmoothingQuality = 'low'; this.cl = null; this.st.length = 0; this.last = null; }
    wipe() { if (this.m) this.m.fill(0); if (this.x1 >= this.x0) for (let y = this.y0; y < this.y1; y++) this.u.fill(0, y * this.w + this.x0, y * this.w + this.x1); this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1; this.reset(); } // 칠했던 자리만 지운다
    grow(l, t, r, b) { if (l < this.x0) this.x0 = l; if (t < this.y0) this.y0 = t; if (r > this.x1) this.x1 = r; if (b > this.y1) this.y1 = b; }
    save() { this.st.push([this.a, this.b, this.c, this.dd, this.e, this.f, this.fillStyle, this.globalAlpha, this.globalCompositeOperation, this.imageSmoothingEnabled, this.cl]); }
    restore() { const s = this.st.pop(); if (s) [this.a, this.b, this.c, this.dd, this.e, this.f, this.fillStyle, this.globalAlpha, this.globalCompositeOperation, this.imageSmoothingEnabled, this.cl] = s; }
    translate(x, y) { this.e += this.a * x + this.c * y; this.f += this.b * x + this.dd * y; }
    scale(x, y) { this.a *= x; this.b *= x; this.c *= y; this.dd *= y; }
    rotate(t) { const s = Math.sin(t), k = Math.cos(t), { a, b, c, dd } = this; this.a = a * k + c * s; this.b = b * k + dd * s; this.c = c * k - a * s; this.dd = dd * k - b * s; }
    beginPath() { this.path = null; } rect(x, y, w, h) { this.path = [x, y, w, h]; }
    clip() { const p = this.path; if (!p || Math.abs(this.b) + Math.abs(this.c) > 1e-9) throw INKNO; const X = this.a * p[0] + this.e, Y = this.dd * p[1] + this.f, U = X + this.a * p[2], V = Y + this.dd * p[3], q = this.cl || [0, 0, this.w, this.h]; this.cl = [Math.max(q[0], Math.round(Math.min(X, U))), Math.max(q[1], Math.round(Math.min(Y, V))), Math.min(q[2], Math.round(Math.max(X, U))), Math.min(q[3], Math.round(Math.max(Y, V)))]; }
    fillRect(x, y, w, h) {
      if (Math.abs(this.b) + Math.abs(this.c) > 1e-9) return this.slant(x, y, w, h); const p = this.a * x + this.e, q = this.dd * y + this.f, s = p + this.a * w, t = q + this.dd * h; let l = p < s ? p : s, T = q < t ? q : t, R = p < s ? s : p, B = q < t ? t : q; if (this.fillStyle !== this.last) { parse(this.last = this.fillStyle); this.cr = r; this.cg = g; this.cb = b; this.ca = al; }
      const k = this.cl; if (k) { l = Math.max(l, k[0]); T = Math.max(T, k[1]); R = Math.min(R, k[2]); B = Math.min(B, k[3]); } else { if (l < 0) l = 0; if (T < 0) T = 0; if (R > this.w) R = this.w; if (B > this.h) B = this.h; } if (!(R > l && B > T)) return;
      const i0 = Math.floor(l + 1e-4), j0 = Math.floor(T + 1e-4), i1 = Math.ceil(R - 1e-4), j1 = Math.ceil(B - 1e-4), A = this.ca * this.globalAlpha, top = this.globalCompositeOperation; if (top !== 'source-over' && top !== 'source-atop') throw INKNO; this.grow(i0, j0, i1, j1);
      const whole = l - i0 < 2e-4 && i1 - R < 2e-4 && T - j0 < 2e-4 && j1 - B < 2e-4; if (whole && A >= 1 && top === 'source-over') { const v = (255 << 24 | this.cb << 16 | this.cg << 8 | this.cr) >>> 0, u = this.u, W = this.w, M = this.m; for (let j = j0; j < j1; j++) for (let i = j * W + i0, e = j * W + i1; i < e; i++) u[i] = v; if (M) for (let j = j0; j < j1; j++) M.fill(S.mat, j * W + i0, j * W + i1); return; }
      for (let j = j0; j < j1; j++) { const v = whole ? 1 : Math.min(B, j + 1) - Math.max(T, j); for (let i = i0; i < i1; i++) this.mix(j * this.w + i << 2, this.cr, this.cg, this.cb, A * (whole ? 1 : v * (Math.min(R, i + 1) - Math.max(l, i))), top); }
    }
    mix(o, r, g, b, a, top) { // 점 하나를 겹쳐 칠한다
      const d = this.d, k = d[o + 3] / 255; if (top === 'source-atop') { if (!k) return; d[o] = r * a + d[o] * (1 - a); d[o + 1] = g * a + d[o + 1] * (1 - a); d[o + 2] = b * a + d[o + 2] * (1 - a); return; }
      if (a <= 0) return; if (this.m && a > .3) this.m[o >> 2] = S.mat; const n = a + k * (1 - a), m = k * (1 - a); d[o] = (r * a + d[o] * m) / n; d[o + 1] = (g * a + d[o + 1] * m) / n; d[o + 2] = (b * a + d[o + 2] * m) / n; d[o + 3] = n * 255;
    }
    slant(x, y, w, h) { // b는 칠할 색의 파랑이라 행렬의 b는 kb로 부른다. 기울어진 네모: 점마다 네 곳을 살펴 가장자리를 부드럽게 한다
      const { a, b: kb, c, dd, e, f } = this, D = a * dd - kb * c, X = [x, x + w, x, x + w].map((u, i) => a * u + c * (i > 1 ? y + h : y) + e), Y = [x, x + w, x, x + w].map((u, i) => kb * u + dd * (i > 1 ? y + h : y) + f), q = this.cl || [0, 0, this.w, this.h], l = Math.max(q[0], Math.floor(Math.min(...X))), t = Math.max(q[1], Math.floor(Math.min(...Y))), R = Math.min(q[2], Math.ceil(Math.max(...X))), B = Math.min(q[3], Math.ceil(Math.max(...Y))); if (!(R > l && B > t) || !D) return;
      if (this.fillStyle !== this.last) { parse(this.last = this.fillStyle); this.cr = r; this.cg = g; this.cb = b; this.ca = al; } const top = this.globalCompositeOperation, A = this.ca * this.globalAlpha / 16; if (top !== 'source-over' && top !== 'source-atop') throw INKNO; this.grow(l, t, R, B);
      for (let j = t; j < B; j++) for (let i = l; i < R; i++) { let n = 0; for (let s = 0; s < 16; s++) { const px = i + (s % 4 + .5) / 4 - e, py = j + ((s >> 2) + .5) / 4 - f, u = (dd * px - c * py) / D, v = (a * py - kb * px) / D; if (u >= x && u < x + w && v >= y && v < y + h) n++; } if (n) this.mix(j * this.w + i << 2, this.cr, this.cg, this.cb, A * n, top); }
    }
    drawImage(cv, ...n) {
      let sx = 0, sy = 0, sw = cv.width, sh = cv.height, x, y, w, h; if (n.length > 4) [sx, sy, sw, sh, x, y, w, h] = n; else { [x, y] = n; w = n.length > 2 ? n[2] : sw; h = n.length > 2 ? n[3] : sh; } let q = pixels(cv); const { a, b, c, dd, e, f } = this, D = a * dd - b * c, top = this.globalCompositeOperation; if (!D || !w || !h) return; if (top !== 'source-over') throw INKNO;
      const xs = [x, x + w, x, x + w].map((u, i) => a * u + c * (i > 1 ? y + h : y) + e), ys = [x, x + w, x, x + w].map((u, i) => b * u + dd * (i > 1 ? y + h : y) + f), k = this.cl || [0, 0, this.w, this.h], l = Math.max(k[0], Math.floor(Math.min(...xs) + 1e-6)), t = Math.max(k[1], Math.floor(Math.min(...ys) + 1e-6)), R = Math.min(k[2], Math.ceil(Math.max(...xs) - 1e-6)), B = Math.min(k[3], Math.ceil(Math.max(...ys) - 1e-6)); if (!(R > l && B > t)) return;
      let kx = sw / w, ky = sh / h, ox = sx - x * kx, oy = sy - y * ky, lim = [sx, sy, sx + sw, sy + sh]; const soft = this.imageSmoothingEnabled; if (soft) { let s = Math.hypot(dd * kx, b * ky) / Math.abs(D); while (s > (Sim.on ? 1.42 : 2.01) && q.w > 1 && q.h > 1) { q = half(q); kx /= 2; ky /= 2; ox /= 2; oy /= 2; lim = lim.map(v => v / 2); s /= 2; } } // 많이 줄여 찍으면 줄여 둔 그림에서 고른다
      const ux = dd / D * kx, uy = -c / D * kx, vx = -b / D * ky, vy = a / D * ky, W = q.w, H = q.h, S = q.d, M = this.m, SM = q.m, mt = MAT.mat, GA = this.globalAlpha, d = this.d; this.grow(l, t, R, B);
      for (let j = t; j < B; j++) { let u = ux * (l + .5 - e) + uy * (j + .5 - f) + ox, v = vx * (l + .5 - e) + vy * (j + .5 - f) + oy; for (let i = l; i < R; i++, u += ux, v += vx) {
        if (u < lim[0] - 1e-6 || v < lim[1] - 1e-6 || u >= lim[2] - 1e-6 || v >= lim[3] - 1e-6) continue; const o = j * this.w + i << 2;
        if (!soft) { const p = (Math.min(H - 1, v + 1e-6 | 0) * W + Math.min(W - 1, u + 1e-6 | 0)) * 4, A = S[p + 3]; if (!A) continue; if (A === 255 && GA >= 1) { d[o] = S[p]; d[o + 1] = S[p + 1]; d[o + 2] = S[p + 2]; d[o + 3] = 255; if (M) M[o >> 2] = SM && !mt ? SM[p >> 2] : mt; } else this.mix(o, S[p], S[p + 1], S[p + 2], A / 255 * GA, top); continue; }
        const X = u - .5, Y = v - .5, i0 = Math.floor(X), j0 = Math.floor(Y), fx = X - i0, fy = Y - j0; let r = 0, g = 0, b = 0, A = 0; for (let s = 0; s < 4; s++) { const m = (s & 1 ? fx : 1 - fx) * (s & 2 ? fy : 1 - fy), p = (Math.max(0, Math.min(H - 1, j0 + (s >> 1))) * W + Math.max(0, Math.min(W - 1, i0 + (s & 1)))) * 4, z = S[p + 3] * m; r += S[p] * z; g += S[p + 1] * z; b += S[p + 2] * z; A += z; } if (A > .5) this.mix(o, r / A, g / A, b / A, A / 255 * GA, top);
      } }
    }
  }
  Brush.prototype.ink = true; for (const k of ['fill', 'stroke', 'moveTo', 'lineTo', 'arc', 'ellipse', 'fillText', 'strokeText', 'createLinearGradient', 'createRadialGradient', 'setTransform', 'getImageData', 'putImageData', 'clearRect', 'strokeRect', 'measureText', 'quadraticCurveTo', 'bezierCurveTo', 'closePath']) Brush.prototype[k] = () => { throw INKNO; };
  const man = new Brush(112, 88), out = new Brush(112, 88), LINE = [8, 7, 11], MM = new Uint8Array(man.w * man.h);
  function rim() { // man에 그린 그림에 한 점 두께의 검은 테두리를 둘러 out에 옮긴다
    out.wipe(); const W = man.w, H = man.h, s = man.d, su = man.u, d = out.d, du = out.u, l = Math.max(0, man.x0 - 1), t = Math.max(0, man.y0 - 1), R = Math.min(W, man.x1 + 1), B = Math.min(H, man.y1 + 1); if (!(R > l && B > t)) return; out.grow(l, t, R, B); const dark = (255 << 24 | LINE[2] << 16 | LINE[1] << 8 | LINE[0]) >>> 0;
    for (let y = t; y < B; y++) for (let x = l; x < R; x++) { const i = y * W + x, o = i << 2, a = s[o + 3]; if (a === 255) { du[i] = su[i]; continue; } const p = x ? s[o - 1] : 0, q = x < W - 1 ? s[o + 7] : 0, m = y ? s[o - W * 4 + 3] : 0, n = y < H - 1 ? s[o + W * 4 + 3] : 0; if (p === 255 || q === 255 || m === 255 || n === 255) du[i] = dark; else if (p || q || m || n) { du[i] = dark; d[o + 3] = 255 * (1 - (1 - p / 255) * (1 - q / 255) * (1 - m / 255) * (1 - n / 255)); } if (a) out.mix(o, s[o], s[o + 1], s[o + 2], a / 255, 'source-over'); }
  }
  let no = 0, yes = 0;
  function bake(spr, draw) { // 한 사람을 찍어 그 사람의 작은 캔버스에 올린다. 못 그리는 그림이면 null
    S.cv = null; S.mat = 0; S.sk = null; man.m = !Sim.on && Nvg.thermal() ? MM : null; man.wipe(); man.translate(56, 64); try { draw(man); } catch (e) { if (e !== INKNO) throw e; no++; return null; } rim(); yes++; if (spr instanceof Sprite) return spr.put(out); if (Sim.on && Gpu.on) return new Sprite().put(out); spr = spr || mk(112, 88); const o = spr.box, l = Math.min(out.x0, o ? o[0] : 1e9), t = Math.min(out.y0, o ? o[1] : 1e9), r = Math.max(out.x1, o ? o[2] : -1), b = Math.max(out.y1, o ? o[3] : -1); if (r > l && b > t) spr.putImageData(out.img, 0, 0, l, t, r - l, b - t); spr.box = out.x1 > out.x0 ? [out.x0, out.y0, out.x1, out.y1] : null; if (man.m) { S.cv = spr.canvas; S.br = man; } return spr;
  }
  let wideB = null; function scan(cv, draw) { // 캔버스에 그린 넓은 그림(거치 기관총)의 재질만 따로 적는다
    S.cv = null; S.mat = 0; S.sk = null; if (!wideB) { wideB = new Brush(180, 88); wideB.m = new Uint8Array(wideB.w * wideB.h); } wideB.wipe(); wideB.translate(56, 64); try { draw(wideB); } catch (e) { if (e !== INKNO) throw e; return; } S.cv = cv; S.br = wideB;
  }
  const as = (m, f) => { const q = S.mat; S.mat = m; f(); S.mat = q; }; // f가 그리는 것의 재질을 정한다
  // 열화상: 재질을 적어 둔 그림(S.br)을 열의 그림으로 바꿔 c에 올린다. 살은 밝게, 옷과 장갑은 어둡게, 총은 비운다. lut: 열(0~255)마다의 색
  const near = (v, sk) => { const R0 = v & 255, G0 = v >> 8 & 255, B0 = v >> 16 & 255; for (let i = 0; i < 2; i++) { const p = sk[i], q = sk[i + 1], a = q[0] - p[0], b = q[1] - p[1], e = q[2] - p[2], t = Math.max(0, Math.min(1, ((R0 - p[0]) * a + (G0 - p[1]) * b + (B0 - p[2]) * e) / (a * a + b * b + e * e || 1))), x = R0 - p[0] - a * t, y = G0 - p[1] - b * t, z = B0 - p[2] - e * t; if (x * x + y * y + z * z < 150) return 1 - (i + t) / 2; } return -1; }; // 살빛 셋을 잇는 선에서 가까우면 밝은 정도, 아니면 -1
  const HEATS = new Map(), heatOf = (v, sk, M) => { let h = M.get(v); if (h === undefined) { const t = near(v, sk); h = Math.round(t >= 0 ? (.8 + .2 * t) * 255 : cloth(v)); if (M.size > 6000) M.clear(); M.set(v, h); } return h; };
  const cloth = v => (.28 + .42 * Math.sqrt(((v & 255) * .3 + (v >> 8 & 255) * .59 + (v >> 16 & 255) * .11) / 255)) * 255 | 0; // 살빛과 비슷한 색의 옷
  let hi = null; function hot(c, lut) {
    const B = S.br, W = B.w, k = (S.sk || ['#f6cba8', '#dba07b', '#a36a4c']).join(); let M = HEATS.get(k); if (!M) { if (HEATS.size > 60) HEATS.clear(); HEATS.set(k, M = new Map()); M.sk = k.split(',').map(hex); } if (!hi || hi.width !== W) hi = new ImageData(W, B.h); const o = new Uint32Array(hi.data.buffer), u = B.u, m = B.m, w = B.x1 - B.x0, n = B.y1 - B.y0; c.clearRect(0, 0, W / HD, B.h / HD); if (!(w > 0 && n > 0)) return;
    let last = -1, lh = 0; for (let y = B.y0; y < B.y1; y++) for (let i = y * W + B.x0, e = i + w; i < e; i++) { const v = u[i], a = v >>> 24; if (a < 90 || m[i] === 1) { o[i] = 0; continue; } const q = v & 0xffffff; if (q !== last) { last = q; lh = heatOf(q, M.sk, M); } o[i] = (lut[m[i] === 2 ? lh * .7 | 0 : m[i] === 3 && lh > 200 ? cloth(q) : lh] | a << 24) >>> 0; }
    c.putImageData(hi, 0, 0, B.x0, B.y0, w, n);
  }
  function pic(w, h, draw) { // 머리, 몸통처럼 한 번 만들어 두고 쓰는 그림. 점들도 함께 남겨 그래픽카드에서 되읽지 않는다
    const q = new Brush(w, h), c = mk(w, h); try { draw(q); c.putImageData(q.img, 0, 0); INKPIX.set(c.canvas, { w: q.w, h: q.h, d: q.d }); } catch (e) { if (e !== INKNO) throw e; no++; draw(c); } return c.canvas;
  }
  return { S, as, scan, hot, bake, pic, Brush, color(s) { parse(s); return [r, g, b, al]; }, get stat() { return { yes, no }; } };
})();
// 숨 고르기(Pace): 시뮬레이션이 60프레임을 지키도록 그리는 양을 맞춘다. 게임의 진행과 사람의 위치는 건드리지 않는다
//  1. 사람을 새로 찍는 데 쓰는 시간이 넘치면 같은 사람을 다시 찍는 간격(gap)을 늘린다. 팔다리의 움직임만 조금 성겨진다
//  2. 그래도 밀리면 멀리 볼 때의 그림판을 덜 촘촘하게(fine) 한다. 한참 여유로우면 되돌려 본다
const Pace = (() => {
  const MAX = 4.5, FINE = [1, .75, .5, .5]; let n = 0, t0 = 0, used = 0, avg = 0, gap = 1, late = 0, lv = 0, hold = 0, wait = 300, ok = 0, FULL = 0; // MAX: 한 프레임에 새로 찍는 데 쓸 시간(ms), late: 요즘 프레임을 놓친 비율
  let f0 = 0, fn = 0, fps = 0, show = false; function tick(steps) { const t = performance.now(); fn++; if (t - f0 > 500) { fps = Math.round(fn * 1000 / (t - f0)); f0 = t; fn = 0; } late += ((steps > 1 ? 1 : 0) - late) * .02; } // 화면을 한 번 그리는 사이에 진행이 두 번 있었으면 한 프레임을 놓친 것이다
  function begin(far) {
    avg += (used - avg) * .1; used = 0; if (!(++n % 12)) { if (avg > MAX || late > .15 && avg > 1.5) gap = Math.min(8, gap + 1); else if (avg < MAX * .55 && late < .05) gap = Math.max(1, gap - 1); }
    if (hold > 0) hold--; if (!far) return; if (late > .2 && !hold && lv < 3) { if (ok) wait = Math.min(14400, wait * 2); lv++; size(); hold = 120; late = .1; ok = 0; } else if (lv && late < .02 && !hold) { if (++ok > wait) { lv--; size(); hold = 120; } } // 되돌렸다가 또 밀리면 다음에는 두 배 기다린다
  }
  function size() { const w = lv > 2 ? 1280 : FULL; if (cv.width === w) return; cv.width = w; cv.height = w * 9 / 16; cx.imageSmoothingEnabled = false; cx.scale(w / VW, w / VW); } // 마지막 단계에서는 화면의 점도 줄인다
  const may = q => !q.spr || n - (q.inkN || 0) >= (Sim.on ? gap : used > 3 ? 4 : 1); // 지금 다시 찍어도 되는가. 시뮬레이션이 아닐 때는 한 프레임에 찍는 시간이 3ms를 넘으면 나머지는 다음 프레임으로 미룬다(늦어도 네 프레임 안에는 찍는다)
  const turn = () => { n++; used = 0; }; // 시뮬레이션이 아닌 모드에서 프레임마다 부른다
  const spend = fn => { t0 = performance.now(); const v = fn(); used += performance.now() - t0; return v; };
  let cs = 0, cd = 0; const cost = (s, d) => { cs += (s - cs) * .05; cd += (d - cd) * .05; };
  const meter = c => { if (!show) return; if (!Sim.on) { R(c, 'rgba(12,14,20,.84)', 6, PY - 20, 152, 16); T(c, `${fps} FPS   계산 ${cs.toFixed(1)}   그리기 ${cd.toFixed(1)}`, 12, PY - 8, fps >= 58 ? '#8fe0a0' : fps >= 45 ? '#ffcf6b' : '#ff8b7a', 9, 'left', null); return; } const s = `${fps} FPS   화질 ${Math.round((lv > 2 ? .4 : FINE[lv]) * 100)}%   계산 ${cs.toFixed(1)}   그리기 ${cd.toFixed(1)}   ${Gpu.on ? 'WebGL' : '캔버스'}${Gpu.isSoft ? '(그래픽카드 꺼짐)' : ''}`; R(c, 'rgba(12,14,20,.84)', 6, 36, Gpu.isSoft ? 372 : 272, 16); T(c, s, 12, 48, fps >= 58 ? '#8fe0a0' : fps >= 45 ? '#ffcf6b' : '#ff8b7a', 9, 'left', null); }; // 시뮬레이션에서는 F, 다른 모드에서는 F4로 켜고 끈다
  return { meter, cost, turn, get shown() { return show; }, toggle() { show = !show; }, tick, begin, may, spend, mark: q => { q.inkN = n; }, reset() { FULL = FULL || cv.width; gap = 1; lv = 0; size(); late = hold = ok = 0; wait = 300; }, get left() { return MAX - used; }, get gap() { return gap; }, get late() { return late; }, get fine() { return FINE[lv]; } };
})();
