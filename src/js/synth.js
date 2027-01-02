// 소리 만들기. 모든 소리를 계산으로 합성해 Float32Array로 돌려준다. 녹음 파일은 쓰지 않는다.
// 총성은 Insurgency: Sandstorm과 Modern Warfare(2019)의 구성(파열음, 폭풍, 저음, 고역 잔향, 작동음의 층)을, 작동음의 울림 주파수는 실제 글록과 M870을 측정한 값을 따랐다.
function synthMake() { // 함수 전체를 글자로 옮겨 백그라운드 일꾼에게 넘긴다. 바깥 변수를 쓰면 안 된다
  const SR = 44100, TAU = Math.PI * 2; let rnd = Math.random;
  const seeded = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const A = sec => new Float32Array(Math.ceil(sec * SR)), rr = (a, b) => a + rnd() * (b - a), wh = () => rnd() * 2 - 1, any = a => a[rnd() * a.length | 0], ex = (t, k) => Math.exp(-t / k);

  // ---------- 기본 도구 ----------
  function bq(a, type, f, q = .707, db = 0) { // 고정 필터
    const w = TAU * Math.min(f, SR * .46) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), g = Math.pow(10, db / 40); let b0, b1, b2, a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
    if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === 'hp') { b0 = (1 + c) / 2; b1 = -1 - c; b2 = b0; } else if (type === 'bp') { b0 = al; b1 = 0; b2 = -al; }
    else { b0 = 1 + al * g; b1 = -2 * c; b2 = 1 - al * g; a0 = 1 + al / g; a2 = 1 - al / g; }
    b0 /= a0; b1 /= a0; b2 /= a0; a1 /= a0; a2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < a.length; i++) { const x = a[i], y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; a[i] = y; } return a;
  }
  function sweep(a, type, fn, q = .8) { // 주파수가 시간에 따라 변하는 필터 (상태변수형)
    let lo = 0, bd = 0, g = 0, k = 1 / q; for (let i = 0; i < a.length; i++) { if (i % 16 === 0) g = Math.tan(Math.PI * Math.min(.45, Math.max(20, fn(i / SR)) / SR)); const h = (a[i] - (k + g) * bd - lo) / (1 + g * (g + k)), b = g * h + bd, l = g * b + lo; bd = g * h + b; lo = g * b + l; a[i] = type === 'lp' ? l : type === 'bp' ? b * k : h; } return a;
  }
  const env = (a, fn) => { for (let i = 0; i < a.length; i++) a[i] *= fn(i / SR); return a; };
  const nz = (sec, fn) => { const a = A(sec); for (let i = 0; i < a.length; i++) a[i] = wh() * (fn ? fn(i / SR) : 1); return a; };
  const mix = (o, a, g = 1, at = 0) => { const s = Math.round(at * SR), n = Math.min(a.length, o.length - s); for (let i = Math.max(0, -s); i < n; i++) o[i + s] += a[i] * g; return o; };
  const sat = (a, d) => { const m = 1 / Math.tanh(d); for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * d) * m; return a; };
  function norm(a, p = .9) { let m = 1e-9; for (const v of a) m = Math.max(m, Math.abs(v)); const n = a.length, f = Math.min(400, n >> 3); for (let i = 0; i < n; i++) a[i] *= p / m * (i > n - f ? (n - i) / f : 1); return a; } // 끝은 부드럽게 줄여 딱 끊기지 않게 한다

  // ---------- 쇠와 플라스틱 ----------
  // 울림 [주파수, 세기, 남는 시간(초)]
  const MODE = {
    slide: [[1313, .7, .016], [1383, .5, .014], [2063, .5, .012], [2344, 1, .014], [2508, .9, .012], [2602, .6, .012], [3281, .7, .01], [5531, .4, .007], [9492, .5, .006], [10641, .45, .005]],
    frame: [[211, .8, .02], [305, .7, .018], [422, 1, .016], [797, .5, .01], [1340, .3, .007]],
    pumpBack: [[258, .8, .022], [984, .55, .02], [1055, .5, .02], [1125, 1, .022], [1195, .85, .02], [1313, .7, .018], [1359, .6, .018], [2063, .45, .014], [2344, .35, .012], [5789, .25, .006]],
    pumpFwd: [[164, .5, .02], [586, .6, .016], [1453, .45, .014], [2133, 1, .015], [2227, .9, .014], [2484, .95, .014], [2719, .9, .013], [2906, .85, .012], [3656, .7, .01], [6023, .55, .007]],
    ar: [[640, .4, .018], [1180, .55, .016], [1760, .9, .016], [2650, 1, .014], [3420, .85, .012], [4810, .6, .009], [6900, .5, .007], [9200, .35, .005]],
    poly: [[320, .9, .014], [540, 1, .012], [905, .7, .009], [1500, .5, .006], [2700, .25, .004]],
    tin: [[1450, .6, .02], [2380, .9, .018], [3900, .8, .014], [5600, .6, .01]],
    wood: [[180, 1, .03], [395, .9, .024], [720, .7, .018], [1240, .4, .01]]
  };
  function ring(o, at, amp, modes, stretch = 1, det = .02) { // 울림: 줄어드는 사인파의 합
    const s = Math.round(at * SR), dt = 1 + rr(-det, det); for (const [f0, a, tau] of modes) { const f = f0 * dt * rr(.992, 1.008), T = tau * stretch, w = TAU * f / SR, g = amp * a * rr(.7, 1.25), k = Math.exp(-1 / (T * SR)), n = Math.min(o.length - s, T * 7 * SR | 0), ph = rnd() * TAU; let e = g; for (let i = 0; i < n; i++) { o[s + i] += Math.sin(w * i + ph) * e * Math.min(1, i / 12); e *= k; } }
  }
  function tick(o, at, amp, f = 3500, q = .7, tau = .004) { const a = nz(tau * 9, t => ex(t, tau) * Math.min(1, t / .0002)); bq(a, 'bp', f, q); mix(o, a, amp * 2.2, at); } // 짧은 접촉음
  // 부딪침: 접촉음 + 재질의 울림 + 낮고 길게 남는 떨림. 실제 녹음처럼 0.03초에 급히 줄고 0.1초쯤 희미하게 남는다
  function clank(o, at, amp, mat, { hard = 3600, body = 1, tail = .1, stretch = 1 } = {}) { tick(o, at, amp * .8, hard * rr(.9, 1.1), .6, .0035); ring(o, at, amp * .16 * body, MODE[mat], stretch); ring(o, at + .002, amp * .16 * tail, MODE[mat], stretch * 4.5); }
  function scrape(o, at, dur, amp, f0, f1, grit = .5) { // 미끄러짐: 거친 면이 긁히는 소리
    let g = 1; const a = nz(dur, t => { if (rnd() < .012) g = rr(1 - grit, 1 + grit * 1.6); return Math.sin(Math.min(1, t / dur) * Math.PI) ** .7 * g; }); sweep(a, 'bp', t => f0 + (f1 - f0) * t / dur, 1.1); mix(o, a, amp, at);
  }
  function cloth(o, at, dur, amp, f = 1300) { const n = 2 + (rnd() * 3 | 0), b = Array.from({ length: n }, (_, i) => [dur * (i + rr(.2, .8)) / n, dur * rr(.08, .2), rr(.5, 1)]), a = nz(dur, t => b.reduce((s, [c, w, g]) => s + g * Math.exp(-(((t - c) / w) ** 2)), 0)); bq(a, 'bp', f * rr(.85, 1.2), .5); bq(a, 'lp', 5200); mix(o, a, amp, at); }
  function thud(o, at, amp, f0, f1, tau) { const s = Math.round(at * SR), n = Math.min(o.length - s, tau * 7 * SR | 0); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += TAU * (f1 + (f0 - f1) * ex(t, tau * .35)) / SR; o[s + i] += Math.sin(p) * amp * ex(t, tau) * Math.min(1, t / .002); } }
  function wet(o, at, dur, amp, f = 1100) { let g = 0, to = 0; const a = nz(dur, t => { if (rnd() < .006) to = rr(0, 1); g += (to - g) * .01; return g * ex(t, dur * .4); }); sweep(a, 'bp', t => f * (1.4 - .8 * t / dur) * (1 + .25 * Math.sin(t * 210)), 2.2); mix(o, a, amp * 2, at); } // 질척임
  function drops(o, at, dur, n, amp) { for (let i = 0; i < n; i++) { const t = at + dur * rnd() ** 1.4, f = rr(700, 2600); ring(o, t, amp * rr(.2, 1), [[f, .5, .004], [f * 1.7, .3, .003]], 1, 0); tick(o, t, amp * rr(.05, .3), 1900, .8, .003); } }
  function spat(o, at, dur, n, amp) { for (let i = 0; i < n; i++) tick(o, at + dur * rnd() ** 1.4, amp * rr(.1, .5), rr(1100, 2600), .7, .004); } // 살점과 피가 튄다: 음이 없는 짧은 잡음만 쓴다. 사인파(drops)를 쓰면 비눗방울처럼 들린다

  // ---------- 총성 ----------
  // snap: 파열음의 세기, body: 폭풍이 남는 시간, f: 폭풍의 음역 [처음, 끝, 내려가는 시간], boom: 저음 [처음, 끝, 남는 시간, 세기], siz: 고역 잔향 [중심, 세기, 남는 시간], drive: 눌리는 정도
  const SHOT = {
    pistol: { len: .62, T: .0009, snap: 1.5, body: .032, f: [9500, 700, .038], boom: [270, 118, .034, .7], siz: [5200, .34, .055], bark: [980, .95, .03], drive: 5 },
    rifle: { len: .75, T: .0007, snap: 2, body: .038, f: [12500, 850, .046], boom: [250, 100, .042, .72], siz: [6400, .42, .07], bark: [1350, 1, .03], drive: 6.5, crack: true },
    mcx: { len: .78, T: .0008, snap: 2, body: .041, f: [12000, 780, .049], boom: [236, 92, .046, .8], siz: [6000, .42, .076], bark: [1230, 1.06, .032], drive: 6.7, crack: true }, // 총열이 짧아 M4A1보다 조금 굵고 크다
    mp5: { len: .64, T: .0009, snap: 1.45, body: .031, f: [8900, 680, .037], boom: [255, 112, .034, .72], siz: [4900, .32, .055], bark: [900, .95, .031], drive: 5 }, // 글록과 같은 9mm. 총열이 길어 조금 둥글다
    mp9: { len: .58, T: .0008, snap: 1.55, body: .027, f: [9200, 760, .033], boom: [268, 120, .03, .68], siz: [5300, .36, .05], bark: [980, 1, .028], drive: 5.2 }, // MP5보다 총열이 짧아 조금 더 날카롭고 짧다
    apc9: { len: .61, T: .0009, snap: 1.5, body: .029, f: [9050, 720, .035], boom: [262, 116, .032, .7], siz: [5100, .34, .052], bark: [940, .98, .03], drive: 5.1 }, // MP9과 MP5의 사이
    m10: { len: .72, T: .001, snap: 1.45, body: .037, f: [8800, 600, .042], boom: [246, 102, .041, .82], siz: [4700, .36, .064], bark: [840, 1.02, .034], drive: 5.4 }, // .38 스페셜: 글록보다 둥글고 묵직하다. 노리쇠가 없어 폭음만 남는다
    m45: { len: .76, T: .0012, snap: 1.4, body: .042, f: [8200, 520, .047], boom: [226, 88, .048, .95], siz: [4300, .36, .07], bark: [740, 1.1, .039], drive: 5.6 }, // .45 ACP: 음속보다 느린 굵은 탄이라 글록보다 낮고 묵직하게 민다
    shotgun: { len: 1.05, T: .0017, snap: 1.4, body: .06, f: [7800, 420, .065], boom: [200, 68, .07, .95], siz: [3900, .36, .1], bark: [620, 1.1, .055], drive: 6.5 },
    m1014: { len: 1.05, T: .0016, snap: 1.4, body: .057, f: [8000, 430, .062], boom: [204, 70, .068, .93], siz: [4000, .36, .1], bark: [650, 1.1, .053], drive: 6.5 },
    ks12: { len: 1.04, T: .0016, snap: 1.5, body: .056, f: [8300, 440, .06], boom: [208, 70, .066, .94], siz: [4200, .38, .1], bark: [680, 1.1, .052], drive: 6.6 }, // 12게이지. 가스를 뿜는 짧은 마개라 고역이 조금 거칠다
    mk14: { len: .98, T: .0011, snap: 2, body: .05, f: [11400, 620, .056], boom: [212, 72, .062, 1.12], siz: [5400, .45, .1], bark: [920, 1.22, .042], drive: 7.4, crack: true }, // 7.62x51mm: 5.56mm보다 굵고 길게 때린다
    g28: { len: .96, T: .00112, snap: 2, body: .047, f: [11100, 640, .054], boom: [204, 74, .06, 1.1], siz: [5300, .42, .095], bark: [980, 1.18, .04], drive: 7.2, crack: true }, // 같은 7.62mm. 총열이 짧아(420mm) 조금 더 날카롭다
    m7: { len: .97, T: .001, snap: 2.05, body: .047, f: [11800, 660, .054], boom: [214, 76, .058, 1.1], siz: [5900, .45, .092], bark: [1060, 1.2, .038], drive: 7.5, crack: true }, // 6.8x51mm: 압력이 높고 총열이 13인치라 7.62mm보다 날카롭게 찢는다
    ak74: { len: .76, T: .0008, snap: 2, body: .039, f: [12100, 800, .047], boom: [242, 94, .044, .78], siz: [6900, .47, .074], bark: [1180, 1.08, .032], drive: 6.8, crack: true }, // 5.45x39mm: 제퇴기가 옆으로 뿜어 고역이 거칠다
    m249: { len: .74, T: .0008, snap: 2, body: .038, f: [12000, 800, .046], boom: [240, 92, .045, .82], siz: [6100, .4, .07], bark: [1220, 1.06, .031], drive: 6.7, crack: true }, // 5.56mm 경기관총. 무거운 노리쇠의 소리가 크게 섞인다
    mg: { len: .8, T: .0011, snap: 1.9, body: .046, f: [11000, 680, .05], boom: [215, 78, .055, 1], siz: [5600, .4, .08], bark: [980, 1.15, .036], drive: 7, crack: true }, // M240B: 5.56mm보다 묵직하다
    m2: { len: 1.1, T: .0019, snap: 1.8, body: .066, f: [9200, 460, .072], boom: [172, 56, .085, 1.25], siz: [4300, .42, .12], bark: [690, 1.25, .052], drive: 8, crack: true } // M2HB: 낮고 길게 울리는 12.7mm
  };
  function shot(type) {
    const s = SHOT[type], o = A(s.len), v = rr(.94, 1.06); let n = Math.min(o.length, SR * s.T * 9 | 0); for (let i = 0; i < n; i++) { const t = i / SR / s.T; o[i] += (1 - t) * Math.exp(-t) * 2.4 * Math.min(1, i / 3); } // 폭풍파: 압력이 치솟았다가 음압으로 꺼진다
    const c = nz(.03, t => ex(t, .0022)); bq(c, 'hp', 1600); mix(o, c, s.snap * 1.3);
    if (s.crack) for (const at of [0, .00025]) mix(o, bq(nz(.004, t => ex(t, .0004)), 'hp', 3500), 2.2, at); // 초음속 탄의 충격파
    const b = nz(s.len, t => ex(t, s.body) + .05 * ex(t, s.body * 4)); sweep(b, 'lp', t => s.f[1] + (s.f[0] * v - s.f[1]) * ex(t, s.f[2]), .75); mix(o, b, 1.15);
    const k = nz(s.len * .5, t => ex(t, s.bark[2]) * Math.min(1, t / .001)); bq(k, 'bp', s.bark[0] * v, 1.1); mix(o, k, s.bark[1] * 2.4);
    thud(o, .0005, s.boom[3], s.boom[0] * v, s.boom[1], s.boom[2]); sat(o, s.drive); for (let i = 0; i < o.length; i++) o[i] *= 1 / (1 + i / SR * 2);
    const z = nz(s.len, t => Math.min(1, t / .025) * ex(Math.max(0, t - .02), s.siz[2])); bq(z, 'bp', s.siz[0], .7); mix(o, z, s.siz[1] * 1.5, .012); // 빈 공간으로 퍼지는 가스와 고역 잔향
    bq(o, 'pk', 480, .8, -2.5); bq(o, 'hp', type === 'shotgun' || type === 'm1014' || type === 'ks12' ? 42 : 62); // 가운데를 조금 비워 저음과 파열음이 또렷하게 들린다. 들리지 않는 초저음은 버린다
    if (type === 'pistol') { clank(o, .034, .34, 'slide', { hard: 4200 }); clank(o, .076, .3, 'slide', { hard: 5200 }); tick(o, .082, .1, 7800, 1); } // 슬라이드 후퇴와 전진
    else if (type === 'm45') { clank(o, .038, .4, 'slide', { hard: 3400, stretch: 1.2 }); clank(o, .086, .36, 'slide', { hard: 4200, stretch: 1.2 }); tick(o, .093, .11, 6600, 1); } // 통쇠로 깎은 무거운 슬라이드
    else if (type === 'mp9') { clank(o, .021, .3, 'ar', { hard: 5000 }); clank(o, .05, .36, 'ar', { hard: 6300 }); tick(o, .055, .12, 8000, 1); } // 가볍고 빠른 노리쇠
    else if (type === 'apc9') { clank(o, .026, .3, 'ar', { hard: 4600 }); clank(o, .06, .36, 'ar', { hard: 5900 }); tick(o, .066, .12, 7800, 1); }
    else if (type === 'mp5') { clank(o, .031, .3, 'ar', { hard: 4300 }); clank(o, .071, .36, 'ar', { hard: 5600 }); tick(o, .077, .11, 7600, 1); } // 롤러가 풀리고 가벼운 노리쇠가 오간다
    else if (type === 'm2') { clank(o, .05, .42, 'ar', { hard: 3400 }); clank(o, .1, .46, 'ar', { hard: 4000 }); tick(o, .106, .14, 6200, 1); } // 무거운 노리쇠
    else if (type === 'rifle' || type === 'mg') { clank(o, .036, .3, 'ar', { hard: 4600 }); zing(o, .03, .13, .05); clank(o, .078, .34, 'ar', { hard: 5400 }); tick(o, .084, .12, 8200, 1); } // 노리쇠와 완충 스프링
    else if (type === 'mk14') { clank(o, .042, .32, 'ar', { hard: 3400 }); clank(o, .092, .4, 'ar', { hard: 4200 }); tick(o, .098, .13, 6300, 1); } // 총열 아래의 긴 작동봉과 묵직한 노리쇠
    else if (type === 'm7') { clank(o, .04, .33, 'ar', { hard: 3800 }); clank(o, .086, .4, 'ar', { hard: 4600 }); tick(o, .092, .13, 6800, 1); } // MCX와 같은 짧은 행정의 피스톤에 더 무거운 노리쇠 뭉치
    else if (type === 'g28') { clank(o, .038, .32, 'ar', { hard: 3700 }); clank(o, .084, .4, 'ar', { hard: 4500 }); tick(o, .09, .13, 6600, 1); } // 짧은 행정의 피스톤과 무거운 노리쇠 뭉치
    else if (type === 'm249') { clank(o, .03, .42, 'ar', { hard: 3200 }); ring(o, .03, .06, MODE.frame, 2); clank(o, .073, .4, 'ar', { hard: 3900 }); tick(o, .05, .12, 7400, 1.2); ring(o, .055, .035, MODE.tin, 1.4); } // 무거운 노리쇠 뭉치가 오가고 링크가 튄다
    else if (type === 'ak74') { clank(o, .036, .36, 'ar', { hard: 3500 }); ring(o, .036, .05, MODE.frame, 2); clank(o, .08, .42, 'ar', { hard: 4300 }); tick(o, .086, .13, 6600, 1); } // 무거운 노리쇠 뭉치와 얇은 강판 총몸의 울림
    else if (type === 'mcx') { clank(o, .034, .32, 'ar', { hard: 3900 }); clank(o, .072, .36, 'ar', { hard: 4700 }); tick(o, .078, .12, 7200, 1); } // 짧은 행정의 피스톤. 완충관이 없어 스프링이 떨지 않는다
    else if (type === 'm1014') { clank(o, .052, .34, 'ar', { hard: 3500 }); clank(o, .122, .38, 'ar', { hard: 4300 }); tick(o, .128, .12, 6400, 1); } // 가스로 오가는 노리쇠
    else if (type === 'ks12') { clank(o, .05, .42, 'ar', { hard: 3100 }); ring(o, .05, .06, MODE.frame, 2); clank(o, .12, .46, 'ar', { hard: 3900 }); tick(o, .126, .13, 6200, 1); } // 크고 무거운 노리쇠 뭉치
    else if (type === 'm10') ring(o, .02, .035, MODE.frame, 4); // 움직이는 노리쇠가 없다
    else ring(o, .02, .05, MODE.pumpBack, 5);
    return norm(o, .97);
  }
  // 소음기를 단 총성. Modern Warfare(2019)의 소음기 비교 영상에서 글록, M4A1, MCX, M870의 파형을 재어 맞췄다: 파열음이 사라지고, 짧은 '퍽'이 0.03초 만에 20dB 줄고, 묻혀 있던 노리쇠 소리가 0.06~0.08초에 도드라진다
  // thump: 저음 [처음, 끝, 남는 시간, 세기], puff: 가스 [남는 시간, 처음 음역, 끝 음역], hiss: 통에서 새는 가스 [중심, 세기, 남는 시간], tube: 통의 울림, crack: 초음속 탄의 딱 소리, act: 작동부 [시각, 세기, 재질, 단단함]
  const QUIET = {
    m45: { len: .46, thump: [186, 72, .026, 1.12], puff: [.011, 4600, 520], hiss: [2900, .12, .036], tube: 1.1, crack: 0, act: [[.056, .7, 'slide', 3500], [.08, 1.15, 'slide', 4500]] },
    pistol: { len: .42, thump: [210, 82, .021, 1.05], puff: [.0085, 5200, 620], hiss: [3300, .1, .03], tube: 1, crack: 0, act: [[.052, .6, 'slide', 4300], [.069, 1.15, 'slide', 5600]] },
    rifle: { len: .46, thump: [235, 92, .018, .85], puff: [.0095, 7200, 760], hiss: [4100, .16, .034], tube: .9, crack: .8, act: [[.05, .4, 'ar', 3600], [.081, .95, 'ar', 5200]] },
    mcx: { len: .46, thump: [222, 86, .019, .92], puff: [.0098, 6600, 700], hiss: [3800, .16, .036], tube: 1.1, crack: .7, act: [[.046, .42, 'ar', 3300], [.076, .98, 'ar', 4600]] },
    mk14: { len: .56, thump: [206, 72, .027, 1.12], puff: [.0135, 6700, 600], hiss: [3600, .21, .048], tube: 1.15, crack: 1, act: [[.05, .44, 'ar', 3200], [.094, .95, 'ar', 4100]] },
    m7: { len: .54, thump: [212, 76, .026, 1.06], puff: [.0125, 6800, 620], hiss: [3700, .2, .045], tube: 1.12, crack: 1.05, act: [[.042, .46, 'ar', 3700], [.086, .96, 'ar', 4500]] },
    g28: { len: .54, thump: [204, 72, .027, 1.1], puff: [.013, 6500, 600], hiss: [3500, .2, .046], tube: 1.14, crack: 1, act: [[.04, .46, 'ar', 3600], [.084, .95, 'ar', 4400]] },
    m249: { len: .46, thump: [226, 86, .019, .92], puff: [.0098, 6700, 700], hiss: [3800, .16, .036], tube: 1.05, crack: .75, act: [[.03, .7, 'ar', 3200], [.073, .95, 'ar', 3900]] },
    ak74: { len: .46, thump: [226, 88, .019, .9], puff: [.0098, 6900, 720], hiss: [3900, .17, .036], tube: 1, crack: .75, act: [[.05, .5, 'ar', 3300], [.083, 1, 'ar', 4400]] },
    mp5: { len: .42, thump: [204, 80, .02, .98], puff: [.0085, 5000, 600], hiss: [3200, .1, .03], tube: 1.1, crack: 0, act: [[.036, .5, 'ar', 3800], [.072, 1.1, 'ar', 5200]] },
    mp9: { len: .4, thump: [212, 84, .019, .96], puff: [.0085, 5200, 620], hiss: [3300, .1, .03], tube: 1.05, crack: 0, act: [[.024, .5, 'ar', 4600], [.05, 1.1, 'ar', 6000]] },
    apc9: { len: .41, thump: [208, 82, .02, .97], puff: [.0085, 5100, 610], hiss: [3250, .1, .03], tube: 1.08, crack: 0, act: [[.03, .5, 'ar', 4200], [.06, 1.1, 'ar', 5600]] },
    shotgun: { len: .7, thump: [168, 58, .042, 1.25], puff: [.024, 4300, 380], hiss: [2700, .24, .07], tube: 1.3, crack: 0, act: [] },
    m1014: { len: .7, thump: [172, 60, .04, 1.2], puff: [.023, 4500, 390], hiss: [2800, .23, .066], tube: 1.3, crack: 0, act: [[.06, .4, 'ar', 3300], [.124, .75, 'ar', 4300]] },
    ks12: { len: .7, thump: [172, 60, .04, 1.2], puff: [.023, 4500, 390], hiss: [2800, .23, .066], tube: 1.3, crack: 0, act: [[.055, .5, 'ar', 3000], [.122, .9, 'ar', 3900]] }
  };
  function hushed(type) {
    const s = QUIET[type], o = A(s.len), v = rr(.95, 1.05), b = nz(s.len, t => Math.min(1, t / .0012) * (ex(t, s.puff[0]) + .045 * ex(t, s.puff[0] * 6))); sweep(b, 'lp', t => s.puff[2] + (s.puff[1] * v - s.puff[2]) * ex(t, .012), .8); mix(o, b, 2.3); const c = nz(.05, t => Math.min(1, t / .0008) * ex(t, s.puff[0] * .8)); bq(c, 'bp', 900 * v, .5); mix(o, c, 1.5);
    if (s.crack) { mix(o, bq(nz(.006, t => ex(t, .0007)), 'hp', 2800), s.crack); mix(o, bq(nz(.02, t => ex(t, .004)), 'bp', 5200, .9), s.crack * .5, .0006); }
    thud(o, 0, s.thump[3] * .55, s.thump[0] * v, s.thump[1], s.thump[2]); sat(o, 2.2); ring(o, .001, .085 * s.tube, [[640 * v, 1, .016], [1290 * v, .8, .013], [2240 * v, .5, .01], [3650 * v, .3, .007]]); // 빈 통이 '통' 하고 운다
    const h = nz(s.len, t => Math.min(1, t / .006) * ex(Math.max(0, t - .006), s.hiss[2])); bq(h, 'bp', s.hiss[0] * v, .6); mix(o, h, s.hiss[1] * 1.4, .003); for (const [t, g, m, hard] of s.act) { clank(o, t, g, m, { hard, body: 1.5, tail: .14 }); tick(o, t + .005, g * .3, 7600, 1); } if (type === 'rifle') zing(o, .05, .13, .05);
    bq(o, 'hp', 48); return norm(o, .92);
  }
  function zing(o, at, dur, amp) { const s = Math.round(at * SR), n = Math.min(o.length - s, dur * SR | 0); let p = 0; for (let i = 0; i < n; i++) { const t = i / SR; p += TAU * (1250 + 420 * Math.sin(t * 95) * ex(t, .05)) / SR; o[s + i] += (Math.sin(p) + .5 * Math.sin(p * 2.76) + .3 * Math.sin(p * 5.4)) * amp * Math.sin(Math.PI * i / n) * ex(t, dur * .5); } } // 스프링이 떠는 소리

  // ---------- 총기 작동음 ----------
  const make = (sec, p, fn) => { const o = A(sec); fn(o); return norm(o, p); };
  const GUN = {
    pull: { pistol: () => make(.16, .3, o => { cloth(o, 0, .09, .3); tick(o, .012, .5, 5200, 1); scrape(o, .02, .1, 1, 2300, 4300, .7); zing(o, .03, .1, .05); }), // 슬라이드를 잡고 당긴다
      rifle: () => make(.24, .36, o => { tick(o, .004, .7, 4400, 1.2); ring(o, .004, .1, MODE.ar); scrape(o, .02, .16, 1, 1500, 3300, .6); zing(o, .03, .19, .16); }), // 장전 손잡이 걸쇠가 풀리고 스프링이 눌린다
      shotgun: () => make(.2, .42, o => { clank(o, .002, .5, 'pumpFwd', { hard: 2600 }); scrape(o, .012, .13, 1, 850, 2100, .8); scrape(o, .03, .1, .4, 3200, 4600, .9); }) },
    back: { pistol: () => make(.2, .6, o => { clank(o, 0, 1, 'slide'); clank(o, .017, .55, 'slide', { hard: 5200 }); ring(o, 0, .07, MODE.frame); }),
      rifle: () => make(.24, .62, o => { clank(o, 0, 1, 'ar', { hard: 3000 }); clank(o, .021, .5, 'ar', { hard: 5200 }); ring(o, 0, .12, MODE.frame); zing(o, .01, .16, .06); }),
      shotgun: () => make(.32, .82, o => { clank(o, 0, 1, 'pumpBack', { hard: 2300, body: 1.5, tail: .16 }); clank(o, .02, .8, 'pumpBack', { hard: 5400, body: 1.2 }); thud(o, 0, .35, 210, 110, .02); tick(o, .055, .2, 6200, 1); }) }, // 철컥
    fwd: { pistol: () => make(.24, .7, o => { scrape(o, 0, .02, .5, 3500, 5200); clank(o, .014, 1, 'slide', { hard: 5000, body: 1.25 }); clank(o, .034, .6, 'slide', { hard: 8800 }); ring(o, .014, .1, MODE.frame); zing(o, .03, .09, .03); }),
      rifle: () => make(.3, .74, o => { scrape(o, 0, .025, .5, 2600, 4400); clank(o, .016, 1, 'ar', { hard: 3400, body: 1.4 }); clank(o, .03, .75, 'ar', { hard: 6800 }); thud(o, .016, .3, 240, 130, .016); zing(o, .02, .2, .07); }),
      shotgun: () => make(.3, .86, o => { clank(o, 0, .55, 'pumpFwd', { hard: 2400 }); scrape(o, .004, .045, .6, 1500, 2600, .8); clank(o, .048, 1, 'pumpFwd', { hard: 5600, body: 1.5, tail: .12 }); clank(o, .062, .6, 'pumpFwd', { hard: 3000 }); thud(o, .048, .3, 190, 100, .02); }) },
    lock: { pistol: () => make(.24, .66, o => { clank(o, 0, 1, 'slide', { tail: .25, stretch: 1.3 }); clank(o, .011, .7, 'slide', { hard: 6800, tail: .2 }); }), mp5: () => make(.26, .6, o => { scrape(o, 0, .05, .5, 1700, 2600, .7); clank(o, .05, .9, 'ar', { hard: 3700 }); tick(o, .064, .5, 5400, 1.2); ring(o, .05, .1, MODE.ar, 1.4); }), rifle: () => make(.28, .68, o => { clank(o, 0, 1, 'ar', { tail: .28, stretch: 1.3 }); clank(o, .013, .6, 'ar', { hard: 3000 }); zing(o, .01, .2, .08); }), shotgun: () => GUN.back.shotgun() }, // 마지막 발: 뒤에 걸려 멈추고 길게 울린다
    check: { pistol: () => make(.22, .22, o => { scrape(o, 0, .13, 1, 1800, 3000, .8); tick(o, .13, .5, 4200, 1.2); }), rifle: () => make(.26, .26, o => { tick(o, 0, .6, 4400, 1.2); scrape(o, .01, .15, 1, 1400, 2500, .8); tick(o, .16, .5, 3200, 1.2); }), shotgun: () => make(.22, .28, o => { scrape(o, 0, .14, 1, 800, 1700, .9); tick(o, .14, .6, 2600, 1.2); }) },
    magOut: { pistol: () => make(.24, .4, o => { tick(o, 0, 1, 4600, 1.2); ring(o, 0, .1, MODE.slide); scrape(o, .018, .11, .9, 1700, 1100, .5); ring(o, .035, .12, MODE.poly); clank(o, .125, .28, 'poly', { hard: 1500 }); }), // 멈치, 빠져나오는 탄창
      rifle: () => make(.28, .46, o => { clank(o, 0, .7, 'ar', { hard: 4000 }); scrape(o, .02, .13, .9, 1300, 800, .5); ring(o, .04, .2, MODE.poly, 1.3); clank(o, .15, .35, 'poly', { hard: 1100 }); }) },
    insert: { pistol: () => make(.2, .26, o => { tick(o, 0, .6, 1900, 1); ring(o, 0, .16, MODE.poly); scrape(o, .03, .14, .9, 900, 1900, .6); }), rifle: () => make(.24, .3, o => { clank(o, 0, .5, 'poly', { hard: 1500 }); scrape(o, .04, .16, .9, 700, 1500, .6); tick(o, .09, .3, 2700, 1); }) },
    magIn: { pistol: () => make(.24, .68, o => { ring(o, 0, .3, MODE.poly, 1.4); thud(o, 0, .5, 260, 140, .014); clank(o, .003, .55, 'frame', { hard: 1800 }); clank(o, .016, .75, 'slide', { hard: 4800 }); }), // 밑판이 닿고 멈치가 걸린다
      rifle: () => make(.28, .74, o => { ring(o, 0, .32, MODE.poly, 1.7); thud(o, 0, .6, 220, 110, .018); clank(o, .004, .5, 'ar', { hard: 1700 }); clank(o, .021, .8, 'ar', { hard: 5000 }); ring(o, .021, .05, MODE.ar, 4); }) },
    magBad: { pistol: () => make(.18, .4, o => { ring(o, 0, .3, MODE.poly); thud(o, 0, .3, 240, 150, .01); tick(o, .02, .15, 2600, 1); tick(o, .06, .12, 1900, 1); }), rifle: () => make(.2, .44, o => { ring(o, 0, .3, MODE.poly, 1.3); thud(o, 0, .35, 200, 120, .012); tick(o, .03, .16, 2200, 1); tick(o, .075, .12, 1700, 1); }) }, // 덜 꽂혔을 때: 멈치 걸리는 소리가 없다
    tap: { pistol: () => make(.2, .7, o => { thud(o, 0, 1, 230, 120, .016); mix(o, bq(nz(.05, t => ex(t, .007)), 'lp', 1700), 1); ring(o, .001, .3, MODE.poly); clank(o, .012, .5, 'slide', { hard: 4600 }); }), rifle: () => make(.24, .74, o => { thud(o, 0, 1, 190, 95, .02); mix(o, bq(nz(.06, t => ex(t, .009)), 'lp', 1400), 1); ring(o, .001, .32, MODE.poly, 1.5); clank(o, .014, .5, 'ar', { hard: 4300 }); }) }, // 손바닥으로 밑판을 친다
    seal: { pistol: () => make(.18, .62, o => { thud(o, 0, .9, 260, 150, .013); mix(o, bq(nz(.04, t => ex(t, .006)), 'lp', 2100), .9); clank(o, .003, .9, 'slide', { hard: 5200 }); tick(o, .012, .35, 7600, 1); }), // 손바닥이 슬라이드 뒤를 치고, 약실이 맞물린다
      rifle: () => make(.2, .56, o => { thud(o, 0, .5, 230, 130, .012); tick(o, 0, .7, 2900, 1.2); clank(o, .008, .9, 'ar', { hard: 4600 }); tick(o, .02, .4, 6400, 1.2); ring(o, .008, .05, MODE.ar, 2); }), // 전진기의 멈춤쇠가 노리쇠 홈을 민다
      shotgun: () => make(.24, .64, o => { thud(o, 0, 1, 200, 100, .02); ring(o, .002, .16, MODE.poly); clank(o, .006, .8, 'pumpFwd', { hard: 4200 }); clank(o, .02, .4, 'pumpFwd', { hard: 2600 }); }) }, // 튜브나 장전 손잡이를 치는 소리
    click: { m10: () => make(.12, .52, o => { tick(o, 0, 1, 4700, 1.3); clank(o, 0, .9, 'slide', { hard: 5000 }); ring(o, .001, .07, MODE.frame, 1.4); }), pistol: () => make(.1, .4, o => { tick(o, 0, 1, 5600, 1.3); ring(o, 0, .22, MODE.slide, .6); tick(o, .006, .4, 2600, 1); }), rifle: () => make(.14, .46, o => { clank(o, 0, 1, 'ar', { hard: 4200 }); ring(o, 0, .06, MODE.ar, 4); }), shotgun: () => make(.14, .46, o => { clank(o, 0, 1, 'pumpFwd', { hard: 3400 }); ring(o, .001, .05, MODE.pumpBack, 3); }) }, // 공이만 때린 소리
    trig: { pistol: () => make(.07, .16, o => { tick(o, 0, .8, 2400, 1.4); tick(o, .018, .4, 3600, 1.4); }), rifle: () => make(.07, .16, o => { tick(o, 0, .8, 2900, 1.4); }), shotgun: () => make(.07, .16, o => { tick(o, 0, .8, 2100, 1.4); }) },
    mode: { rifle: () => make(.1, .34, o => { scrape(o, 0, .016, .3, 2600, 3600); tick(o, .016, 1, 4700, 1.5); ring(o, .016, .24, MODE.ar, .7); }), shotgun: () => make(.1, .32, o => { tick(o, 0, .5, 1800, 1.2); tick(o, .02, 1, 3900, 1.4); ring(o, .02, .18, MODE.pumpFwd, .6); }), pistol: () => GUN.trig.pistol() },
    draw: { pistol: () => make(.3, .3, o => { cloth(o, 0, .24, 1, 1200); ring(o, .12, .1, MODE.poly); tick(o, .2, .25, 2600, 1); }), rifle: () => make(.34, .34, o => { cloth(o, 0, .28, 1, 1000); ring(o, .13, .14, MODE.poly, 1.3); tick(o, .21, .25, 2100, 1); tick(o, .25, .15, 3000, 1); }), shotgun: () => make(.24, .3, o => { cloth(o, 0, .18, 1, 1300); for (let i = 0; i < 4; i++) { const t = rr(.03, .17); ring(o, t, .09, MODE.poly); tick(o, t, .22, 3000, 1.2); } }) },
    raise: { pistol: () => make(.34, .3, o => { cloth(o, 0, .26, 1, 1500); tick(o, .13, .3, 3300, 1); ring(o, .2, .06, MODE.slide); }), rifle: () => make(.42, .38, o => { cloth(o, 0, .3, .9, 1000); for (const t of [.08, .17, .25]) { tick(o, t + rr(0, .02), rr(.2, .45), rr(2500, 4500), 1.2); ring(o, t, .05, MODE.ar); } thud(o, .24, .3, 190, 110, .02); }), shotgun: () => make(.42, .4, o => { cloth(o, 0, .3, .9, 900); for (const t of [.09, .19]) { tick(o, t, .35, 2600, 1.2); ring(o, t, .06, MODE.pumpFwd); } ring(o, .24, .12, MODE.wood); }) },
    ads: { pistol: () => make(.16, .13, o => { cloth(o, 0, .14, 1, 1500); tick(o, .07, .2, 3800, 1.2); }), rifle: () => make(.2, .18, o => { cloth(o, 0, .17, 1, 1100); tick(o, .06, .3, 3200, 1.2); tick(o, .11, .2, 2400, 1.2); }), shotgun: () => make(.2, .18, o => { cloth(o, 0, .17, 1, 1000); tick(o, .08, .3, 2300, 1.2); }) },
    shell: { shotgun: () => make(.24, .56, o => { ring(o, 0, .2, MODE.poly); scrape(o, 0, .05, .7, 1100, 2100, .7); zing(o, .02, .09, .05); clank(o, .05, .9, 'pumpFwd', { hard: 3300 }); clank(o, .072, .45, 'pumpBack', { hard: 4600 }); }) }, // 산탄이 튜브로 밀려 들어가고 멈치가 걸린다
    shellSlide: { shotgun: () => make(.2, .24, o => { tick(o, 0, .6, 2300, 1); ring(o, 0, .14, MODE.poly); scrape(o, .02, .14, .8, 800, 1500, .8); zing(o, .05, .12, .04); }) },
    bump: { ak74: () => make(.34, .84, o => { thud(o, 0, .6, 230, 120, .014); clank(o, 0, 1, 'poly', { hard: 2300, body: 1.5 }); clank(o, .009, .9, 'ar', { hard: 4300 }); tick(o, .013, .6, 5600, 1.2); scrape(o, .03, .07, .6, 1500, 900, .7); clank(o, .11, .3, 'poly', { hard: 1500 }); }) }, // 새 탄창이 멈치와 꽂힌 탄창을 치고, 헌 탄창이 앞턱에서 비틀려 빠진다
    lidUp: { m249: () => make(.36, .6, o => { clank(o, 0, .7, 'ar', { hard: 4200 }); tick(o, .012, .5, 5200, 1.2); scrape(o, .03, .2, .5, 1100, 2100, .6); ring(o, .06, .1, MODE.tin, 2); clank(o, .25, .6, 'frame', { hard: 2500 }); ring(o, .25, .12, MODE.tin, 2.4); }) }, // 걸쇠를 누르고 덮개를 젖힌다
    lidDown: { m249: () => make(.4, .92, o => { thud(o, 0, .8, 210, 95, .02); clank(o, 0, 1, 'ar', { hard: 2700, body: 1.6 }); clank(o, .013, .9, 'frame', { hard: 3800, body: 1.4 }); tick(o, .02, .7, 5600, 1.2); ring(o, .004, .16, MODE.tin, 2.6); }) }, // 덮개를 내려쳐 걸쇠가 문다
    boxOff: { m249: () => make(.36, .55, o => { clank(o, 0, .8, 'poly', { hard: 2600 }); scrape(o, .02, .12, .7, 1200, 700, .6); ring(o, .05, .3, MODE.poly, 1.8); for (let i = 0; i < 6; i++) { const t = .05 + rr(0, .18); tick(o, t, .25, 5200, 1.4); ring(o, t, .05, MODE.tin, .6); } }) }, // 탄통이 걸쇠에서 빠지고 탄띠가 달그락거린다
    boxOn: { m249: () => make(.34, .74, o => { thud(o, 0, .7, 190, 95, .02); ring(o, 0, .4, MODE.poly, 2); scrape(o, .01, .06, .5, 900, 1700, .6); clank(o, .07, .9, 'ar', { hard: 3600 }); for (let i = 0; i < 4; i++) tick(o, .02 + rr(0, .12), .2, 5000, 1.4); }) },
    beltLay: { m249: () => make(.8, .5, o => { for (let i = 0; i < 16; i++) { const t = .02 + i * .034 + rr(0, .02); tick(o, t, rr(.2, .6), rr(4200, 6800), 1.4); ring(o, t, .07, MODE.tin, .7); } clank(o, .6, .8, 'ar', { hard: 4300 }); tick(o, .66, .5, 3300, 1.2); }) }, // 탄띠를 끌어 올려 받침 홈에 누른다
    push: { m249: () => make(.26, .42, o => { scrape(o, 0, .17, 1, 2300, 1500, .6); clank(o, .19, .8, 'ar', { hard: 4300 }); }) },
    slam: { m249: () => make(.3, .8, o => { scrape(o, 0, .02, .4, 2400, 3900); clank(o, .012, 1, 'ar', { hard: 2900, body: 1.6 }); thud(o, .012, .5, 210, 110, .02); clank(o, .03, .5, 'frame', { hard: 5200 }); zing(o, .02, .16, .06); }) }, // 노리쇠가 빈 약실로 전진해 닫힌다
    caught: { m249: () => make(.14, .4, o => { clank(o, 0, 1, 'ar', { hard: 3600 }); ring(o, .004, .08, MODE.frame, 2); }) }, // 시어가 노리쇠를 뒤에 잡는다
    slap: { mp5: () => make(.3, .8, o => { thud(o, 0, .9, 220, 110, .016); mix(o, bq(nz(.05, t => ex(t, .008)), 'lp', 2100), .95); tick(o, .002, .8, 3300, 1.2); clank(o, .012, .6, 'ar', { hard: 4200 }); ring(o, .012, .08, MODE.ar, 2); }) }, // 손바닥이 장전 손잡이를 홈에서 쳐 내린다
    cocked: { m10: () => make(.16, .5, o => { tick(o, 0, .45, 3600, 1.4); tick(o, .034, .6, 4300, 1.4); ring(o, .034, .1, MODE.slide, .7); clank(o, .072, 1, 'slide', { hard: 5200 }); ring(o, .072, .05, MODE.frame, 2); }) }, // 공이치기를 젖히는 두세 번의 딸깍
    decock: { m10: () => make(.12, .26, o => { tick(o, 0, .5, 3300, 1.3); tick(o, .05, .8, 2600, 1.3); ring(o, .05, .08, MODE.slide, .6); }) },
    squeeze: { m10: () => make(.24, .2, o => { scrape(o, 0, .17, .6, 1300, 2300, .8); tick(o, .06, .5, 3100, 1.4); tick(o, .15, .9, 4100, 1.4); ring(o, .15, .09, MODE.slide, .6); }) }, // 더블액션: 실린더가 돌아 멈춤쇠에 걸린다
    cylOpen: { m10: () => make(.28, .5, o => { tick(o, 0, .8, 3900, 1.3); ring(o, 0, .1, MODE.slide, .6); scrape(o, .02, .12, .5, 1500, 2600, .6); clank(o, .16, .9, 'frame', { hard: 2700 }); ring(o, .16, .07, MODE.slide, 1.6); }) },
    cylShut: { m10: () => make(.24, .72, o => { thud(o, 0, .4, 240, 140, .012); clank(o, 0, 1, 'slide', { hard: 4200, body: 1.3 }); clank(o, .016, .7, 'frame', { hard: 2600 }); tick(o, .03, .4, 6400, 1.2); }) },
    dump: { m10: () => make(.3, .5, o => { scrape(o, 0, .05, .7, 1700, 2700, .6); clank(o, .045, .8, 'frame', { hard: 3000 }); for (let i = 0; i < 5; i++) { const t = .05 + rr(0, .06); tick(o, t, .35, 5400, 1.4); ring(o, t, .06, MODE.tin, .5); } zing(o, .06, .1, .04); clank(o, .15, .45, 'slide', { hard: 4300 }); }) }, // 로드를 눌러 탄피를 밀어낸다
    one: { m10: () => make(.16, .42, o => { tick(o, 0, .4, 3400, 1.2); scrape(o, .008, .05, .5, 1500, 2600, .5); clank(o, .062, .8, 'slide', { hard: 3700 }); ring(o, .062, .08, MODE.tin, .5); }) }, // 낱탄이 약실에 미끄러져 들어가 테가 걸린다
    stuck: { pistol: () => make(.2, .55, o => { scrape(o, 0, .04, .8, 1900, 1300, 1); clank(o, .03, .9, 'frame', { hard: 1500 }); clank(o, .045, .5, 'slide', { hard: 2500 }); }), rifle: () => make(.22, .58, o => { scrape(o, 0, .04, .8, 1500, 1000, 1); clank(o, .03, .9, 'ar', { hard: 1500 }); ring(o, .03, .2, MODE.poly); }), shotgun: () => make(.2, .5, o => { clank(o, 0, 1, 'pumpBack', { hard: 1600 }); }) } // 탄이 걸려 턱 막힌다
  };

  // ---------- 떨어지는 것, 맞는 소리 ----------
  // 바닥: tile 병원 타일, hard 콘크리트, wet 젖은 옥상, grit 자갈 섞인 아스팔트
  const FLOOR = { tile: { f: 1, dirt: 0, hold: 1 }, hard: { f: .92, dirt: 0, hold: .85 }, wet: { f: .85, dirt: .4, hold: .5 }, grit: { f: .7, dirt: 1, hold: .32 } }; // hold: 탄피의 울림이 남는 정도. 음은 탄피가 정하고 바닥은 울림을 얼마나 죽이는지만 정한다
  // 탄피마다의 울림. 주인이 준 영상(https://youtu.be/bD_teL6YREY)의 구경별 소리 셋씩을 재서 얻은 주파수, 세기, 남는 시간이다
  const CASE = {
    c9: { len: .42, p: .6, r: .7, hit: [5200, .0016], m: [[6960, 1, .07], [3760, .36, .05], [1700, .3, .016], [9300, .16, .03]] },
    c5: { len: .46, p: .6, r: .42, hit: [6800, .0014], m: [[5970, .8, .04], [4100, .45, .045], [11230, .7, .07], [15270, 1, .085], [1750, .4, .03]] },
    c7: { len: .55, p: .62, hit: [6000, .0018], m: [[10640, 1, .09], [13480, .6, .09], [14890, .4, .1], [4600, .3, .04], [3500, .25, .03]] },
    c50: { len: 1, p: .46, hit: [4200, .002], m: [[6598, 3, .32], [6230, 1.1, .16], [4970, .3, .05], [1900, .5, .02]] },
    hull: { len: .22, p: .55, r: .7, hit: [4300, .0022], m: [[1336, 1, .038], [4560, .8, .03], [4720, .5, .035], [5980, .4, .03], [7400, .25, .03], [720, .6, .012]] } // 플라스틱 몸통에 놋쇠 밑동
  };
  function sing(o, at, amp, f, tau) { // 줄어드는 사인파 하나. 탄피 소리는 수가 많아 사인을 매번 구하지 않고 앞의 두 값으로 이어 간다(ring의 몇 배로 빠르다)
    const s = Math.round(at * SR), w = TAU * f / SR, r = Math.exp(-1 / (tau * SR)), a1 = 2 * r * Math.cos(w), a2 = -r * r, n = Math.min(o.length - s, tau * 5.5 * SR | 0); let y1 = -Math.sin(w) * amp / r, y2 = -Math.sin(2 * w) * amp / (r * r); for (let i = 0; i < n; i++) { const y = a1 * y1 + a2 * y2; y2 = y1; y1 = y; o[s + i] += y; }
  }
  function chink(o, at, amp, q, F, hold = 1) { // 바닥에 부딪힌 탄피: 날카로운 접촉음 뒤에 가늘게 울린다. 닿는 자리에 따라 어느 음이 크게 나는지가 달라진다
    const k = rr(.985, 1.015); tick(o, at, amp * .55, q.hit[0] * rr(.85, 1.2), .5, q.hit[1]); tick(o, at + .0015, amp * .1, q.hit[0] * .8, .5, q.hit[1] * 6); q.m.forEach(([f, a, t], i) => sing(o, at, amp * .11 * (q.r || 1) * (F.dirt > .9 ? .5 : 1) * a * (i ? rr(.3, 1.6) : rr(.7, 1.25)), f * k, t * F.hold * hold));
  }
  const HIT = {
    brass: (k, fl) => { const q = CASE[k], F = FLOOR[fl]; return make(q.len * F.hold + .06, q.p, o => { chink(o, 0, 1, q, F); if (F.dirt) mix(o, bq(nz(.07, t => ex(t, .012)), 'bp', 2400, .6), .5 * F.dirt); let n = o.length, m = n * .3 | 0; for (let i = 0; i < m; i++) o[n - 1 - i] *= i / m; }); }, // 한 번 튀는 소리
    settle: (k, fl) => { const q = CASE[k], F = FLOOR[fl]; return make(.3 + q.len * F.hold * .6, q.p, o => { let t = 0, d = rr(.042, .056), a = 1; for (let i = 0; i < 7; i++) { chink(o, t, a * rr(.55, 1.1), q, F, .5); t += d * rr(.8, 1.15); d *= .84; a *= .74; } }); }, // 멈추기 직전에 잘게 떨며 구르는 소리
    round: fl => make(.16, .5, o => { tick(o, 0, 1, 3800, .6, .0016); ring(o, 0, .16, [[2350, 1, .011], [4700, .7, .008], [1180, .6, .009]], FLOOR[fl].hold); thud(o, 0, .25, 420, 260, .006); }), // 화약과 탄두가 든 실탄은 울리지 않고 둔하다
    link: fl => make(.2, .42, o => { tick(o, 0, 1, 6500, .6, .001); ring(o, 0, .2, [[5200, 1, .018], [8300, .8, .014], [3100, .5, .012]], FLOOR[fl].hold); tick(o, rr(.02, .035), .5, 5600, .8, .001); }), // 탄띠의 얇은 강철 고리
    mag9: fl => make(.4, .56, o => { for (const [t, a] of [[0, 1], [.09, .45], [.15, .22]]) { clank(o, t, a, 'poly', { hard: 2000 }); ring(o, t, .08 * a, MODE.slide, 1.5); } if (FLOOR[fl].dirt) mix(o, bq(nz(.12, t => ex(t, .03)), 'bp', 2600, .6), .5 * FLOOR[fl].dirt); }),
    mag5: fl => make(.45, .62, o => { for (const [t, a] of [[0, 1], [.11, .5], [.19, .22]]) { clank(o, t, a, 'poly', { hard: 1400, body: 1.6 }); thud(o, t, .4 * a, 180, 110, .014); } if (FLOOR[fl].dirt) mix(o, bq(nz(.12, t => ex(t, .03)), 'bp', 2300, .6), .5 * FLOOR[fl].dirt); }),
    flesh: () => make(.3, .72, o => { thud(o, 0, .9, 170, 62, .03); mix(o, bq(nz(.08, t => ex(t, .012)), 'bp', 850, .7), 1.6); tick(o, 0, .5, 2600, .7, .005); wet(o, .012, .2, .6, 1000); }),
    head: () => make(.42, .8, o => { tick(o, 0, 1, 2300, .7, .006); ring(o, 0, .3, MODE.wood, .6); for (let i = 0; i < 5; i++) tick(o, rr(.002, .05), rr(.3, .8), rr(1300, 3800), 1.2, .003); thud(o, 0, .7, 210, 70, .025); wet(o, .01, .3, .8, 900); spat(o, .06, .3, 9, .2); }), // 뼈가 깨지고 젖은 것이 튄다
    gore: () => make(.8, .82, o => { thud(o, 0, .9, 130, 48, .045); wet(o, 0, .4, 1, 700); mix(o, sweep(nz(.2, t => ex(t, .06) * (rnd() < .3 ? 1.8 : .5)), 'bp', t => 2200 - 6000 * t, 1.2), .8, .01); for (let i = 0; i < 6; i++) tick(o, rr(0, .1), rr(.3, .8), rr(900, 2800), 1.2, .004); spat(o, .15, .6, 26, .22); }),
    steel: () => make(.9, .6, o => { const k = rr(.96, 1.05); tick(o, 0, 1, 4200, .8); ring(o, 0, .28, [[1240 * k, 1, .16], [1980 * k, .7, .13], [3120 * k, .55, .09], [4870 * k, .35, .05], [610 * k, .4, .1]]); }), // 사격장 철판
    drum: () => make(.7, .7, o => { tick(o, 0, 1, 2700, .7); ring(o, 0, .3, [[142, 1, .12], [286, .8, .1], [463, .6, .08], [870, .4, .05], [1710, .3, .03]]); }),
    wood: () => make(.4, .78, o => { tick(o, 0, 1, 1900, .6, .007); ring(o, 0, .35, MODE.wood); for (let i = 0; i < 7; i++) tick(o, rr(.004, .14) , rr(.15, .6), rr(1200, 3600), 1.4, .003); scrape(o, .02, .16, .3, 1700, 900, 1); }),
    smash: () => make(.9, .85, o => { for (let k = 0; k < 4; k++) { const t = k * .05 + rr(0, .03); ring(o, t, .4, MODE.wood, rr(.8, 1.3), .2); tick(o, t, .9, rr(1100, 2400), .6, .008); } thud(o, 0, .7, 140, 60, .04); for (let i = 0; i < 16; i++) { const t = .1 + rnd() ** 1.3 * .7; ring(o, t, rr(.04, .16), MODE.wood, .5, .4); tick(o, t, rr(.1, .35), rr(1200, 3200), 1.2); } }),
    wall: fl => make(.35, .42, o => { tick(o, 0, 1, fl === 'tile' ? 3400 : 2100, .6, .006); thud(o, 0, .4, 240, 110, .012); for (let i = 0; i < 9; i++) tick(o, .03 + rnd() * .26, rr(.05, .3), rr(1800, 5200), 1.4, .002); }), // 벽에 박히고 부스러기가 떨어진다
    ricochet: () => make(.6, .34, o => { let p = 0; const f0 = rr(3000, 4400); for (let i = 0; i < o.length; i++) { const t = i / SR; p += TAU * (f0 * Math.exp(-t * 2.3) * (1 + .03 * Math.sin(t * 190))) / SR; o[i] = (Math.sin(p) * .7 + Math.sin(p * 1.51) * .3) * ex(t, .14) * Math.min(1, t / .004); } mix(o, bq(nz(.3, t => ex(t, .06)), 'bp', 3400, 1.5), .3); }),
    kick: () => make(.5, .85, o => { // 문을 걷어차 연다. 음역마다의 세기와 흐름은 사용자가 준 영상(kicking door)의 발차기 다섯 번을 재어 맞췄다: 0.12초 크게 울리고 0.2초에 4분의 1, 0.42초에 사라진다
      const B = [30, 80, 160, 320, 640, 1250, 2500, 5000, 10000, 18000], G = [1.7, 2.46, 8.77, .4, 2.5, .57, 2.31, .06, .43], E = t => t < .003 ? t / .003 : t < .11 ? 1 - t * 1.4 : t < .2 ? .846 - (t - .11) * 6.4 : .27 * ex(t - .2, .075);
      G.forEach((g, i) => mix(o, bq(bq(nz(.48, E), 'hp', B[i]), 'lp', B[i + 1]), g)); thud(o, 0, .5, 250, 170, .05); ring(o, .002, .25, MODE.wood, 1, .2); tick(o, 0, .6, 3200, .6, .006); bq(o, 'peak', 7200, 1.2, -6); }),
    shut: () => make(.75, .8, o => { // 나무 문을 닫는다. 사용자가 준 영상(Opening & Closing a Wooden Door)의 닫는 대목을 재어 맞췄다: 걸쇠가 '딸깍' 닿고 0.1초 뒤 낮게 '쿵', 0.4초 안에 잦아든다
      const B = [30, 80, 160, 320, 640, 1250, 2500, 5000, 10000, 18000], CG = [4.63, 16.44, .06, .11, 2.97, 6.46, 1.41, .02, .32], SG = [13.97, .79, .07, 1.84, .76, 1.05, .11, .17, .08], E = [.04, .07, .18, .4, .16, .09, .7, .72, 1, .84, .62, .39, .47, .35, .3, .18, .15, .17, .12, .12, .06, .06, .06, .06, .05, .03, .04, .02, .03, .03, .03, .03, .02, .01, .01, .01]; // E: 0.02초마다의 세기
      const part = (G, from, to) => { const a = A(.75), e = t => { const i = t / .02, k = i | 0; return k < from || k >= to ? 0 : E[k] + ((E[k + 1] || 0) - E[k]) * (i - k); }; G.forEach((g, i) => mix(a, bq(bq(nz(.75, e), 'hp', B[i]), 'lp', B[i + 1]), g)); return norm(a, 1); };
      mix(o, part(CG, 0, 6), .4); mix(o, part(SG, 6, 36), 1); ring(o, .12, .45, [[174, 1, .09], [70, .55, .12], [135, .4, .09], [85, .3, .1], [97, .2, .08]]); }),
    hatch: () => make(1.1, .85, o => { // 장갑차의 뒷문을 연다. 사용자가 준 영상(Car Door Open & Slam)의 여는 대목을 재어 맞췄다: 손잡이를 당기는 낮은 '툭', 0.42초 뒤 걸쇠가 풀리는 쇠의 '철컥', 그리고 문이 밀려 나가는 낮은 바람
      const B = [30, 80, 160, 320, 640, 1250, 2500, 5000, 10000, 18000], HG = [38.91, 35.47, .01, 1.37, 2.1, 4.21, .01, .01, .16], LG = [.01, .01, .01, 37.2, 6.84, 21.52, 17.68, .05, 1.76], E = [.35, .37, .18, .24, .13, .09, .16, .06, .14, .13, .09, .08, .05, .06, .07, .06, .03, .04, .09, .09, .07, 1, .95, .36, .14, .07, .02, .03, .02, .02, .03, .02, .03, .01]; // E: 0.02초마다의 세기
      const part = (G, from, to) => { const a = A(1.1), e = t => { const i = t / .02, k = i | 0; return k < from || k >= to ? 0 : E[k] + ((E[k + 1] || 0) - E[k]) * (i - k); }; G.forEach((g, i) => mix(a, bq(bq(nz(1.1, e), 'hp', B[i]), 'lp', B[i + 1]), g)); return norm(a, 1); };
      mix(o, part(HG, 0, 21), 1.15); mix(o, part(LG, 21, 34), 1); ring(o, .42, .3, [[186, .3, .035], [971, .8, .02], [1109, .75, .018], [1291, .55, .016], [3293, .4, .01]]); mix(o, bq(bq(nz(.45, t => Math.sin(Math.PI * Math.min(1, t / .45)) ** 2), 'lp', 90), 'hp', 40), 1.2, .68); }),
    door: () => make(1.5, .8, o => { clank(o, 0, .8, 'tin', { hard: 2200 }); thud(o, .01, .8, 130, 60, .05); let t = .1; while (t < 1.1) { ring(o, t, .3 * (1 - t / 1.2), [[520, .8, .02], [1130, 1, .014], [2240, .5, .009]], 1, .01); t += rr(.012, .03) * (1 + t); } thud(o, .55, .5, 105, 50, .06); clank(o, .55, .25, 'tin', { hard: 1700 }); }), // 걸쇠가 튀고 경첩이 울며 벽에 부딪는다
    heliDoor: () => make(2.35, .85, o => { // 헬기의 미닫이문: 무거운 문이 레일 위를 구른다. 음역마다의 세기와 커졌다 잦아드는 흐름은 사용자가 준 녹음을 재어 맞췄다
      const line = (l, t) => { let i = 0; while (i < l.length - 2 && t > l[i + 1][0]) i++; const [a, x] = l[i], [b, y] = l[i + 1]; return x + (y - x) * Math.max(0, Math.min(1, (t - a) / (b - a))); }, LOUD = [[0, -48], [.08, -38], [.2, -30], [.32, -24], [.45, -18.5], [.6, -16], [.8, -13.5], [1, -14], [1.15, -18], [1.35, -21], [1.6, -23], [1.8, -27], [2, -35], [2.2, -47], [2.35, -64]];
      const n = o.length, E = A(n / SR), gr = A(n / SR), late = A(n / SR); let g = 0, to = 0; for (let i = 0; i < n; i++) { const t = i / SR; if (rnd() < 1 / 420) to = rr(-4.5, 3.5); g += (to - g) * .006; gr[i] = g; E[i] = 10 ** ((line(LOUD, t) + g) / 20); late[i] = Math.max(0, Math.min(1, (t - .85) / .4)); } // gr: 바퀴가 레일의 홈을 넘으며 덜컹거리는 결
      for (const [f, a, b] of [[80, -13, -18], [125, -6, -13], [200, -9, -10], [315, -11, -7], [500, -12, -7], [800, -10.5, -8], [1250, -16.5, -13], [2000, -16, -16], [3150, -14.5, -16], [5000, -26, -26], [8000, -37, -37], [12500, -49, -48]]) { const v = bq(bq(nz(n / SR), 'bp', f, 1.9), 'bp', f, 1.9); let p = 0; for (const x of v) p += x * x; p = Math.sqrt(p / n); for (let i = 0; i < n; i++) o[i] += v[i] / p * E[i] * 10 ** ((a + (b - a) * late[i]) / 20); } // [음역, 구를 때, 잦아들 때]
      for (let t = .1; t < 1.9; t += rr(.018, .06)) { const k = E[t * SR | 0]; ring(o, t, k * rr(.1, .5), [[108, 1, .03], [242, .6, .018], [598, .5, .014], [955, .4, .01], [3350, .3, .005]], 1, .04); tick(o, t, k * rr(.05, .22), 3300, 1, .003); }
    }),
    brake: () => make(1.5, .5, o => { const a = nz(1.2, t => t < .55 ? .22 * Math.min(1, t / .1) : ex(t - .55, .16)); bq(a, 'hp', 2400); mix(o, a, 1); const w = A(.7); for (let i = 0; i < w.length; i++) { const t = i / SR; w[i] = Math.sin(TAU * (940 - 260 * t) * t + Math.sin(TAU * 31 * t) * 1.4) * Math.sin(Math.min(1, t / .7) * Math.PI) * .16; } mix(o, w, 1); thud(o, .56, .7, 90, 42, .07); clank(o, .6, .3, 'tin', { hard: 1500 }); }), // 무거운 차가 서며 끼익하고 공기가 빠진다
    cart: () => make(.9, .7, o => { clank(o, 0, .8, 'tin', { hard: 2600 }); scrape(o, .03, .5, .6, 900, 420, 1); for (let i = 0; i < 7; i++) clank(o, .06 + i * .07 + rr(0, .03), rr(.1, .3), 'tin', { hard: 3200 }); thud(o, 0, .6, 120, 60, .04); }), // 이동 침대가 밀리며 덜컹거린다
    shove: () => make(.32, .4, o => { const a = nz(.26, t => Math.sin(Math.min(1, t / .26) * Math.PI) ** 2); sweep(a, 'bp', t => 500 + 3800 * Math.sin(Math.min(1, t / .26) * 2.4), .9); mix(o, a, 1); cloth(o, 0, .2, .5, 1200); }),
    bash: () => make(.32, .74, o => { thud(o, 0, 1, 150, 55, .04); mix(o, bq(nz(.08, t => ex(t, .013)), 'lp', 1300), 1.3); clank(o, .004, .3, 'pumpBack', { hard: 2300 }); cloth(o, .03, .2, .4, 900); }),
    thud: () => make(.3, .5, o => { thud(o, 0, 1, 120, 48, .04); mix(o, bq(nz(.08, t => ex(t, .014)), 'lp', 700), 1); }),
    body: () => make(.55, .6, o => { thud(o, 0, 1, 105, 42, .05); mix(o, bq(nz(.12, t => ex(t, .02)), 'lp', 850), 1.2); thud(o, .11, .5, 120, 55, .035); cloth(o, .02, .3, .5, 800); wet(o, .02, .2, .3, 700); }), // 쓰러진 몸
    chunk: () => make(.26, .4, o => { thud(o, 0, .6, 150, 70, .02); wet(o, 0, .2, 1, 800); spat(o, .03, .15, 5, .2); }),
    nadePin: () => make(.3, .5, o => { scrape(o, 0, .07, .5, 2600, 4200, 1); tick(o, .06, .6, 3800, 1.2); ring(o, .065, .22, MODE.tin, .6, .2); tick(o, .12, .2, 5200, 1.4); cloth(o, .05, .15, .3, 1500); }), // 철사 핀이 구멍에서 긁혀 나오고 고리가 짤랑인다
    nadeLever: () => make(.5, .6, o => { tick(o, 0, .9, 2400, 1, .003); ring(o, .002, .5, MODE.tin, 1.3, .1); tick(o, .012, .5, 4600, 1.3); thud(o, 0, .3, 320, 160, .008); mix(o, bq(nz(.3, t => ex(t, .08)), 'hp', 3600), .16, .02); }), // 용수철이 레버를 튕겨 내고 뇌관이 탁 터진다
    nadeBounce: () => make(.24, .5, o => { thud(o, 0, 1, 260, 110, .016); tick(o, 0, .5, 1900, 1, .004); ring(o, .001, .12, MODE.tin, .5, .2); }), // 쇠공이 바닥을 친다
    boom: () => { const o = A(3.2); mix(o, nz(.02, t => ex(t, .003)), 2.5); const b = nz(3.2, t => ex(t, .16) + .16 * ex(t, .7)); sweep(b, 'lp', t => 110 + 5200 * ex(t, .09) + 420 * ex(t, .6), .8); mix(o, b, 2.4); thud(o, 0, 2, 95, 24, .3); sat(o, 4.5); for (let i = 0; i < o.length; i++) o[i] *= ex(i / SR, 1.1); for (let i = 0; i < 46; i++) { const t = .35 + rnd() ** 1.5 * 2.4; if (rnd() < .5) ring(o, t, rr(.008, .05), any([MODE.tin, MODE.wood, MODE.poly]), 1, .5); tick(o, t, rr(.02, .16), rr(1200, 4800), 1.2, .003); } return norm(o, .98); } // 폭발, 이어서 떨어지는 파편
  };
  // ---------- 발소리 ----------
  function stepBuf(fl, hard) { return make(.3, hard ? .62 : .42, o => {
    const d = FLOOR[fl]; thud(o, 0, hard ? 1 : .7, hard ? 125 : 105, 58, .018); mix(o, bq(nz(.05, t => ex(t, .008)), 'lp', fl === 'tile' ? 2600 : 1500), hard ? .9 : .6); // 뒤꿈치
    mix(o, bq(nz(.06, t => ex(t, .012)), 'bp', fl === 'tile' ? 1900 : 1200, .7), .45, hard ? .045 : .07); // 앞꿈치
    if (fl === 'tile') { tick(o, .004, .2, 3300, 1.2); for (let i = 0; i < 3; i++) if (rnd() < .5) tick(o, rr(.01, .1), rr(.05, .18), rr(3000, 6500), 1.6, .002); } // 유리 조각과 타일 부스러기
    if (fl === 'wet') { const a = nz(.16, t => ex(t, .035) * Math.min(1, t / .004)); sweep(a, 'bp', t => 3600 - 9000 * t, .8); mix(o, a, .8, .004); drops(o, .03, .16, 6, .18); }
    if (fl === 'grit') for (let i = 0; i < 26; i++) tick(o, rnd() ** 1.3 * .15, rr(.06, .34), rr(1600, 4800), 1.3, .0025);
    if (fl === 'hard') scrape(o, .01, .06, .2, 2200, 1400, .8); }); }
  const ground = (o, fl, k) => { // 바닥이 덧붙이는 소리. k: 디딘 힘
    if (fl === 'tile') for (let i = 0; i < 4; i++) if (rnd() < .6) tick(o, rr(.008, .11), rr(.05, .2) * k, rr(3000, 6500), 1.6, .002);
    if (fl === 'wet') { const a = nz(.14, t => ex(t, .03) * Math.min(1, t / .004)); sweep(a, 'bp', t => 3800 - 11000 * t, .8); mix(o, a, .8 * k, .004); drops(o, .03, .15, 6, .18 * k); }
    if (fl === 'grit') for (let i = 0; i < 24; i++) tick(o, rnd() ** 1.3 * .13, rr(.06, .34) * k, rr(1600, 4800), 1.3, .0025); if (fl === 'hard') scrape(o, .012, .05, .22 * k, 2400, 1300, .8);
  };
  const dash = fl => make(.3, .74, o => { // 주인공의 전력질주: 군화 뒤축이 찍히고 앞꿈치로 차고 나간다. 탄창과 고리가 함께 덜그럭거린다
    thud(o, 0, 1.15, rr(135, 160), 50, .02); mix(o, bq(nz(.05, t => ex(t, .006)), 'lp', fl === 'tile' ? 3400 : 2300), 1.1); tick(o, .001, .35, 1700, .7, .005); thud(o, .038, .45, 180, 85, .011); mix(o, bq(nz(.05, t => ex(t, .009)), 'bp', 1500, .7), .6, .038); scrape(o, .046, .045, .4, 1500, 2900, .9); ground(o, fl, 1.2);
    for (let i = 0; i < 4; i++) { const t = rr(.02, .16); ring(o, t, rr(.03, .09), rnd() < .6 ? MODE.poly : MODE.tin, .6, .15); tick(o, t, rr(.06, .2), rr(2400, 5200), 1.3); } cloth(o, .02, .16, .3, 1500); });
  const flee = fl => make(.24, .56, o => { // 겁에 질려 뛰는 사람: 가벼운 운동화가 바닥을 짧게 친다
    thud(o, 0, .55, rr(165, 200), 90, .012); mix(o, bq(nz(.05, t => ex(t, .0065)), 'bp', fl === 'tile' ? 2300 : 1700, .6), 1.2); mix(o, bq(nz(.03, t => ex(t, .005)), 'bp', 2600, .8), .4, .03); ground(o, fl, .7); cloth(o, .01, .14, .35, 1900);
    if ((fl === 'tile' || fl === 'hard') && rnd() < .3) { let p = 0; const f = rr(1700, 2300), n = SR * .045 | 0, s = SR * .02 | 0; for (let i = 0; i < n; i++) { p += TAU * f * (1 + .25 * i / n) / SR; o[s + i] += Math.sin(p) * Math.sin(Math.PI * i / n) * .16; } } }); // 고무창이 끽 미끄러진다
  const bare = fl => make(.27, .66, o => { // 뛰는 좀비: 발바닥이 통째로 철썩 떨어지고, 박자가 고르지 않게 한 번 더 끌린다
    const g = rr(.03, .06); thud(o, 0, 1, rr(110, 130), 46, .024); mix(o, bq(nz(.06, t => ex(t, .0085)), 'bp', 1150, .6), 1.7); tick(o, .001, .3, 2500, .7, .004); wet(o, .004, .1, .5, 1000); thud(o, g, .4, 140, 70, .012); scrape(o, g, .07, .5, 1100, 600, 1); ground(o, fl, 1); if (rnd() < .4) tick(o, rr(.01, .05), .5, rr(900, 1500), 2.4, .003); }); // 관절이 꺾이는 소리
  const plod = fl => make(.36, .56, o => { // 걷는 좀비: 힘없이 떨어지는 무거운 발
    thud(o, 0, 1.1, rr(92, 108), 40, .036); mix(o, bq(nz(.07, t => ex(t, .012)), 'lp', 950), 1.1); mix(o, bq(nz(.05, t => ex(t, .008)), 'bp', 1500, .7), .3, .012); thud(o, .055, .35, 120, 60, .016); ground(o, fl, .55); cloth(o, .01, .22, .35, 800); if (rnd() < .45) for (let i = 0; i < 2; i++) tick(o, rr(.02, .1), rr(.2, .45), rr(800, 1500), 2.6, .0025); });
  const drag = fl => make(.62, .46, o => { // 죽은 발을 끈다: 걸렸다 미끄러지기를 되풀이하다 툭 멈춘다
    scrape(o, 0, .2, .9, fl === 'tile' ? 1700 : 1150, 800, 1); scrape(o, .16, .28, 1.1, fl === 'tile' ? 1450 : 950, 620, 1); let t = .02; while (t < .42) { tick(o, t, rr(.08, .3), rr(700, 1700), 1.6, .003); t += rr(.012, .04); } cloth(o, .02, .4, .45, 700); if (fl === 'wet') wet(o, .05, .4, .6, 1300);
    if (fl === 'grit') for (let i = 0; i < 34; i++) tick(o, rnd() * .44, rr(.06, .28), rr(1500, 4200), 1.3, .0025); if (fl === 'tile') for (let i = 0; i < 5; i++) tick(o, rnd() * .4, rr(.08, .22), rr(3200, 6200), 1.6, .002); thud(o, .43, .7, 100, 50, .022); });
  const crawl = fl => make(.7, .34, o => { thud(o, 0, .5, 130, 70, .02); cloth(o, .06, .5, .8, 700); scrape(o, .1, .42, .6, 900, 600, .9); wet(o, .12, .45, .7, 800); });
  const gear = () => make(.18, .16, o => { cloth(o, 0, .15, 1, 1700); for (let i = 0; i < 2; i++) tick(o, rr(.01, .12), rr(.15, .4), rr(2600, 5200), 1.3); });

  // ---------- 목소리 ----------
  // 성대가 불규칙하게 떨리는 쉰 소리를 만든 뒤 입과 목의 울림(forms)을 거친다. 워킹데드의 워커처럼 음정은 거의 없고 300~2000Hz의 거친 숨소리가 중심이다
  // f: 떨림 [처음, 끝], jit: 불규칙한 정도, breath: 숨소리의 양, form: [[처음, 끝, Q, 세기]...], rat: 가래 끓는 떨림 [초당 횟수, 깊이], dist: 거칠기, shape: 크기 변화
  // 음이 위로 휘는 사인파(거품)는 비눗방울처럼 들려 모두 뺐다. 다시 넣지 않는다
  function voice({ dur, f, jit = .3, breath = .6, form, rat = [26, .5], dist = 2, shape, tone = .5, p = .8, hi = 2500 }) {
    const n = Math.ceil(dur * SR), e = new Float32Array(n), o = new Float32Array(n + SR * .06 | 0); let left = 0, tp = 1, amp = 1, rp = 0, rf = rat[0], bn = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, u = i / n; if (left-- <= 0) { const hz = (f[0] + (f[1] - f[0]) * u) * (1 + wh() * jit); left = SR / Math.max(18, hz); tp = 0; amp = rnd() < .14 ? .15 : rr(.55, 1.2); } tp += 1 / SR; // 떨림마다 간격과 세기가 달라진다
      const pulse = amp * Math.exp(-tp / .0032); rp += TAU * rf / SR; if (rp > TAU) { rp -= TAU; rf = rat[0] * rr(.65, 1.4); } const w = wh(); bn += (w - bn) * .35;
      e[i] = (pulse * (tone + (1 - tone) * w * 2) + breath * w * (.2 + .8 * pulse)) * (1 - rat[1] * (.5 + .5 * Math.cos(rp))) * shape(u);
    }
    for (const [a, b, q, g] of form) { const x = e.slice(), d = rr(.95, 1.06), wob = rr(4, 7), ph = rnd() * 6; sweep(x, 'bp', t => { const u = t / dur; return (a + (b - a) * u) * d * (1 + .035 * Math.sin(t * wob + ph)); }, q); mix(o, x, g); }
    let m = 1e-9; for (const v of o) m = Math.max(m, Math.abs(v)); for (let i = 0; i < o.length; i++) o[i] /= m; sat(o, dist); bq(o, 'hp', 170); bq(o, 'lp', hi); return norm(o, p); // 실제 워커 소리는 2kHz 위가 어둡다
  }
  const swell = (a, r, c = 1) => u => Math.min(1, u / a) ** c * Math.min(1, (1 - u) / r) ** 1.3;
  const THROAT = [[430, 380, 3.5, .8], [1080, 960, 4.5, 1], [1750, 1600, 6, .45], [2650, 2500, 6, .2]];
  const VOX = {
    idle: i => i % 3 === 0 ? voice({ dur: rr(1.5, 2.2), f: [52, 38], jit: .4, breath: .95, tone: .35, form: THROAT, rat: [19, .75], dist: 1.6, shape: swell(.35, .5), p: .62 }) // 가래 끓는 날숨
      : i % 3 === 1 ? voice({ dur: rr(1.1, 1.7), f: [74, 58], jit: .3, breath: .7, form: [[400, 520, 4, 1], [1120, 900, 5, .85], [2450, 2300, 6, .2]], rat: [27, .55], dist: 2, shape: swell(.25, .55), p: .66 }) // 낮은 신음
      : voice({ dur: rr(.9, 1.3), f: [40, 62], jit: .5, breath: 1.3, tone: .2, form: [[620, 700, 3, .5], [1380, 1200, 3.5, 1], [2900, 2600, 4, .5]], rat: [15, .8], dist: 1.5, shape: swell(.6, .3), p: .5 }), // 쇳소리 섞인 들숨
    moan: () => voice({ dur: rr(1.8, 2.6), f: [rr(78, 96), rr(56, 66)], jit: .2, breath: .55, tone: .6, form: [[340, 470, 5, 1], [820, 1050, 5, .7], [2350, 2250, 6, .18]], rat: [23, .45], dist: 2.2, shape: swell(.3, .55), p: .7 }),
    hear: () => voice({ dur: rr(.55, .85), f: [44, 92], jit: .4, breath: 1.1, tone: .35, form: [[380, 640, 4, 1], [1050, 1500, 4.5, .9], [2500, 2800, 5, .3]], rat: [16, .7], dist: 2, shape: u => Math.min(1, u / .3) * Math.min(1, (1 - u) / .15), p: .7 }), // 소리를 듣고 고개를 드는 짧은 들숨
    growl: i => { // 먹이를 쫓아 다가오며 그르렁거린다: 목구멍 깊은 떨림 위에 가래 끓는 숨이 겹치고, 끝에 짧게 들이쉰다
      const d = rr(1.05, 1.6), o = A(d + .42), k = i % 3; mix(o, voice({ dur: d, f: k === 1 ? [40, 52] : [50, 40], jit: .22, breath: .45, tone: .6, form: [[250, 300, 3.5, 1], [620, 540, 4, .9], [1150, 1000, 5, .45]], rat: [k === 2 ? 17 : 23, .85], dist: 3.4, shape: swell(.22, .3), p: 1, hi: 1900 }), .85);
      mix(o, voice({ dur: d * .9, f: [70, 58], jit: .35, breath: 1, tone: .25, form: THROAT, rat: [31, .7], dist: 2.2, shape: swell(.4, .3), p: 1, hi: 3000 }), .42, .05); mix(o, voice({ dur: .36, f: [38, 60], jit: .5, breath: 1.4, tone: .1, form: [[700, 900, 3, .6], [1500, 1800, 3.5, 1]], rat: [13, .7], dist: 1.4, shape: swell(.6, .2), p: 1, hi: 3600 }), .26, d + .03); return norm(o, .95); },
    snarl: () => { // 코앞에서 이를 드러낸다: 거칠고 높아진 떨림, 부딪는 이, 튀는 침
      const d = rr(.6, .95), o = A(d + .12); mix(o, voice({ dur: d, f: [68, 104], jit: .3, breath: .8, tone: .5, form: [[420, 640, 3.5, 1], [1050, 1380, 4, 1], [2350, 2700, 4, .5]], rat: [35, .75], dist: 4, hi: 3400, shape: u => Math.min(1, u / .1) * (.6 + .4 * u) * Math.min(1, (1 - u) / .2), p: 1 }), .9); for (const t of [d * .86, d * .86 + rr(.06, .1)]) { tick(o, t, .55, 2300, .9, .004); ring(o, t, .16, MODE.wood, .35); } wet(o, d * .3, d * .5, .3, 1200); return norm(o, .88); },
    pant: () => voice({ dur: rr(.2, .28), f: [84, 118], jit: .35, breath: 1.3, tone: .3, form: [[560, 700, 3, 1], [1250, 1500, 3.5, 1], [2600, 2700, 4, .5]], rat: [29, .5], dist: 2.6, hi: 3300, shape: swell(.25, .5), p: .7 }), // 뛰는 좀비가 걸음마다 토하는 숨
    alert: () => voice({ dur: rr(1, 1.5), f: [58, 112], jit: .28, breath: .75, form: [[420, 690, 4, 1], [960, 1330, 4.5, 1], [2400, 2700, 5, .4]], rat: [30, .6], dist: 3.2, shape: u => Math.min(1, u / .12) * (.45 + .55 * Math.min(1, u / .55)) * Math.min(1, (1 - u) / .22), p: .85 }), // 먹이를 알아차리고 점점 커지는 으르렁
    attack: () => voice({ dur: rr(.55, .8), f: [92, 128], jit: .25, breath: .8, form: [[600, 780, 3.5, 1], [1250, 1450, 4, 1], [2600, 2850, 4, .55]], rat: [37, .5], dist: 4.5, hi: 3100, shape: u => Math.min(1, u / .08) * Math.min(1, (1 - u) / .35), p: .92 }), // 물어뜯기 직전의 고함
    hurt: () => voice({ dur: rr(.28, .45), f: [105, 60], jit: .3, breath: .8, form: [[560, 420, 3.5, 1], [1250, 1000, 4, .9], [2500, 2300, 5, .3]], rat: [32, .4], dist: 3, shape: u => Math.min(1, u / .05) * (1 - u) ** 1.2, p: .7 }),
    death: () => voice({ dur: rr(1.2, 1.7), f: [84, 48], jit: .45, breath: 1.1, tone: .35, form: [[520, 330, 3.5, 1], [1150, 820, 4, .9], [2400, 2000, 5, .25]], rat: [21, .5], dist: 2, shape: u => Math.min(1, u / .04) * (1 - u) ** 1.5, p: .92 }), // 목이 쉰 마지막 숨
    bite: () => { const o = A(.42); for (const t of [0, .035]) { tick(o, t, 1, 2100, .8, .005); ring(o, t, .3, MODE.wood, .4); } wet(o, .01, .36, 1.1, 900); mix(o, sweep(nz(.2, t => ex(t, .06) * (rnd() < .3 ? 1.6 : .4)), 'bp', t => 1900 - 5000 * t, 1.2), .7, .05); return norm(o, .72); }
  };
  const human = (dur, f, forms, shape, p, dist = 1.8, breath = .35) => voice({ dur, f, jit: .05, breath, tone: .8, form: forms, rat: [40, .1], dist, shape, p, hi: 5200 });
  const PAIN = () => human(rr(.26, .4), [rr(150, 175), rr(95, 115)], [[640, 480, 4, 1], [1150, 1000, 5, .7], [2500, 2400, 6, .35]], u => Math.min(1, u / .06) * (1 - u) ** .9, .6, 2.6, .45);
  const GASP = i => make(.3, .5, o => { const out = i % 2, a = nz(.26, t => Math.sin(Math.min(1, t / .26) * Math.PI) ** 1.3); sweep(a, 'bp', t => out ? 1500 - 2200 * t : 1300 + 3000 * t, 1.2); mix(o, a, 1); if (out) mix(o, human(.2, [rr(185, 215), 150], [[620, 520, 4, 1], [1250, 1100, 5, .6], [2600, 2500, 6, .3]], swell(.25, .6), .8, 1.5, 1.1), .4, .01); }); // 뛰며 헐떡이는 숨
  const HUMDIE = i => { const o = A(1.7), f = rr(150, 172); mix(o, human(rr(.16, .24), [f * 1.25, f * .95], [[700, 560, 4, 1], [1250, 1080, 5, .7], [2600, 2450, 6, .4]], u => Math.min(1, u / .05) * (1 - u) ** .6, .75, 1.5, .5), .9); const g = nz(.5, t => Math.sin(Math.min(1, t / .5) * Math.PI) ** 1.4); sweep(g, 'bp', t => 1500 - 1500 * t, 1.1); mix(o, g, .5, .24); mix(o, human(rr(.75, 1), [f * .82, f * .5], [[560, 400, 4, 1], [1050, 880, 5, .55], [2450, 2250, 6, .2]], u => Math.min(1, u / .12) * (1 - u) ** 1.5, .7, 1.2, .95), .6, .42 + (i % 2) * .08); bq(o, 'lp', 4200); return norm(o, .72); }; // 사람이 숨을 거두는 소리: 짧은 비명, 빠져나가는 숨, 잦아드는 신음. 좀비의 가래 끓는 소리가 섞이지 않는다
  const TALK = () => { const n = 3 + (rnd() * 3 | 0), o = A(n * .17 + .2); let t = 0; for (let k = 0; k < n; k++) { const d = rr(.1, .19), f = rr(120, 150), q = any([[520, 1500], [380, 1900], [650, 1150], [430, 850]]); mix(o, human(d, [f, f * rr(.85, 1.08)], [[q[0], q[0] * rr(.85, 1.15), 4, 1], [q[1], q[1] * rr(.85, 1.15), 5, .6], [2600, 2500, 6, .25]], swell(.2, .35), 1, 1.4, .55), rr(.6, 1), t); t += d * rr(.85, 1.15); } bq(o, 'lp', 2600); return norm(o, .5); }; // 소곤거리는 말소리. 알아들을 수는 없다
  const FALL_ = () => human(1.3, [150, 72], [[600, 380, 4, 1], [1100, 900, 5, .6], [2400, 2200, 6, .25]], u => Math.min(1, u / .05) * (1 - u) ** 1.2, .7, 2.2, .7);
  const breathBuf = i => make(.8, .24, o => { const a = nz(.75, t => Math.sin(Math.min(1, t / .75) * Math.PI) ** 1.4); sweep(a, 'bp', t => i % 2 ? 1500 - 700 * t : 1000 + 900 * t, 1.1); mix(o, a, 1); const b = nz(.75, t => Math.sin(Math.min(1, t / .75) * Math.PI) ** 2); bq(b, 'bp', 2700, 1.6); mix(o, b, .3); });
  // 숨 고르기: 주인이 준 영상(youtu.be/MIxY154tBcg)의 날숨 일곱과 들숨 다섯을 재었다. 100Hz부터 1/3 옥타브마다의 크기(dB)와 시간에 따른 크기([초, dB])
  const HUFF = { out: [[-4, -3, 1, 8, 15, 14.9, 21.4, 26.9, 25, 21.6, 14.6, 20.1, 25.9, 17.5, 13.8, 9.9, 13, 12, 7.4, 3.8, -.8, -4.3], [[0, -30], [.06, -14], [.1, -4], [.13, 0], [.18, -1], [.24, -5], [.3, -8], [.36, -12], [.44, -20], [.52, -28], [.6, -45]], .9],
    in: [[-4, -3, 0, 5, 7, 7.4, 12.2, 10.7, 9.1, 7.7, 6.3, 9.8, 16.9, 9.3, 6.5, 7, 3.5, 2.8, 2.2, -3, -6.6, -10.8], [[0, -20], [.06, -8], [.12, -3], [.16, 0], [.2, -1], [.26, -4], [.32, -8], [.4, -11], [.48, -20], [.56, -40]], .8] }; // 날숨은 450Hz와 1600Hz, 들숨은 1600Hz의 울림이 가장 크다
  const huff = k => () => { const [curve, shape, p] = HUFF[k], n = 1 << 15, re = new Float64Array(n), im = new Float64Array(n), last = curve.length - 1, o = A(.62); for (let i = 1; i < n / 2; i++) { const f = i * SR / n, u = Math.log2(f / 100) * 3; if (u < -1) continue; const c = Math.max(0, Math.min(last, u)), j = Math.min(last - 1, c | 0), g = 10 ** ((curve[j] + (curve[j + 1] - curve[j]) * (c - j) - Math.max(0, u - last) * 5) / 20), w = rnd() * TAU; re[i] = g * Math.cos(w); im[i] = g * Math.sin(w); } fft(re, im);
    let j = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; while (j < shape.length - 2 && t > shape[j + 1][0]) j++; const [a, b] = [shape[j], shape[j + 1]], q = Math.min(1, (t - a[0]) / (b[0] - a[0])); o[i] = re[i] * 10 ** ((a[1] + (b[1] - a[1]) * q) / 20) * Math.min(1, t / .015); } return norm(o, p); };
  const heart = () => make(.5, .7, o => { thud(o, 0, 1, 74, 42, .05); thud(o, .17, .7, 66, 38, .055); bq(o, 'lp', 160); });
  const ringing = () => { const o = A(3); let p = 0, q = 0; for (let i = 0; i < o.length; i++) { const t = i / SR; p += TAU * 3860 / SR; q += TAU * 5210 / SR; o[i] = (Math.sin(p) + .4 * Math.sin(q)) * Math.min(1, t / .1) * ex(t, .9); } return norm(o, .16); }; // 귀울림

  // ---------- 배경 ----------
  function loop(sec, p, fn) { const x = 1.2, raw = fn(sec + x), n = Math.round(sec * SR), m = Math.round(x * SR), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = raw[i]; for (let i = 0; i < m; i++) { const k = i / m; o[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k); } let e = 0; for (const v of o) e += v * v; const g = p / Math.sqrt(e / n + 1e-12); for (let i = 0; i < n; i++) o[i] = Math.max(-1, Math.min(1, o[i] * g)); return o; } // 처음과 끝을 겹쳐 이음매를 없앤다. p는 평균 크기
  const slow = (n, sec) => { const w = Array.from({ length: n }, (_, i) => [(i + 1) * rr(.6, 1.3) / sec * TAU, rnd() * 6, 1 / (i + 1) ** .5]); return t => w.reduce((s, [a, b, g]) => s + g * Math.sin(t * a + b), 0) / w.reduce((s, q) => s + q[2], 0); };
  const hum = (a, f, g, h) => { for (let i = 0; i < a.length; i++) { let v = 0; for (const [k, m] of h) v += m * Math.sin(TAU * f * k * i / SR + k); a[i] += v * g; } return a; };
  // 비: 주인이 준 영상 둘의 소리를 1/3 옥타브마다 재어(전체에 견준 dB) 그 모양 그대로의 잡음을 만든다. 위상만 무작위라 이음매 없이 돈다
  // 실외 youtu.be/q76bMs-NwRk (600초와 4000초), 실내 youtu.be/iqoxXV1hGCo (300초와 16200초). 방울의 빠르기, 높이, 남는 시간도 실외 영상에서 잰 것이다
  const OCT0 = 31.5, OUTSIDE = [-26, -28, -25, -21, -22.5, -20.6, -19.5, -18.7, -16.8, -15.2, -14.1, -13.5, -13.2, -11.8, -11.5, -10.2, -10.5, -11.8, -13.7, -13.2, -12.6, -13, -12.7, -13.3, -15.8, -17.4, -19, -25], INSIDE = [-36.3, -35.4, -27.5, -21, -18.3, -17.4, -16.8, -12.5, -7.7, -8.4, -9.1, -11, -11, -12.2, -11.7, -12.8, -13.8, -15.5, -20.6, -21.5, -21.9, -26, -31, -38, -43.5, -46.7, -51, -57];
  function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } const C = new Float64Array(n / 2), S = new Float64Array(n / 2); for (let i = 0; i < n / 2; i++) { C[i] = Math.cos(TAU * i / n); S[i] = Math.sin(TAU * i / n); } for (let l = 2; l <= n; l <<= 1) { const h = l >> 1, d = n / l; for (let i = 0; i < n; i += l) for (let k = 0, w = 0; k < h; k++, w += d) { const a = i + k, b = a + h, x = re[b] * C[w] - im[b] * S[w], y = re[b] * S[w] + im[b] * C[w]; re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y; } } }
  function rainBed(curve, share, rms, drops) { // share: 그 높이에서 두 변주(왼쪽과 오른쪽)가 함께 가지는 몫. 실외의 높은 소리는 양쪽이 서로 다르다
    const n = 1 << 19, re = new Float64Array(n), im = new Float64Array(n), both = seeded(4177), last = curve.length - 1; for (let i = 1; i < n / 2; i++) {
      const f = i * SR / n, p1 = both() * TAU, p2 = rnd() * TAU; if (f < 24) continue; const u = Math.max(0, Math.min(last, Math.log2(f / OCT0) * 3)), k = Math.min(last - 1, u | 0), db = curve[k] + (curve[k + 1] - curve[k]) * (u - k), g = 10 ** (db / 20) / Math.sqrt(f) * (f > 17000 ? Math.max(0, 1 - (f - 17000) / 3500) : 1), c = share(f), a = Math.sqrt(c), b = Math.sqrt(1 - c); re[i] = g * (a * Math.cos(p1) + b * Math.cos(p2)); im[i] = g * (a * Math.sin(p1) + b * Math.sin(p2));
    }
    fft(re, im); let e = 0; for (const v of re) e += v * v; e = rms / Math.sqrt(e / n); const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = re[i] * e; drops(o, n / SR); return o;
  }
  function drip(o, f, amp, tau, dull) { const n = o.length, s = rnd() * n | 0, m = tau * 7 * SR | 0, w = TAU * f / SR, bend = rr(-.12, .2), ph = rnd() * TAU, k = Math.exp(-1 / (tau * SR)); let e = amp * (rnd() < .5 ? -1 : 1) * .5; for (let i = 0; i < m; i++) { o[(s + i) % n] += (dull ? Math.sin(w * i * (1 + bend * i / m)) * Math.min(1, i / 40) : (Math.sin(w * i * (1 + bend * i / m) + ph) * .7 + wh() * .3) * Math.min(1, i / 6)) * e; e *= k; } } // 방울 하나. dull: 벽 너머의 둔한 방울. 끝을 넘으면 처음으로 이어져 반복의 이음매가 없다
  const BED = {
    vent: () => loop(9, .05, s => { const a = bq(bq(nz(s), 'lp', 190), 'lp', 420), g = slow(4, s); for (let i = 0; i < a.length; i++) a[i] *= 5 * (1 + .25 * g(i / SR)); mix(a, bq(nz(s), 'bp', 620, .7), .16); return hum(a, 60, .05, [[1, 1], [2, .7], [3, .2], [4, .25]]); }), // 멈추지 않은 환풍기
    air: () => loop(10, .04, s => { const a = nz(s), g = slow(7, s), h = slow(5, s); sweep(a, 'bp', t => 330 + 190 * g(t), 1.4); for (let i = 0; i < a.length; i++) a[i] *= .5 + .5 * Math.max(-.6, h(i / SR)); return a; }), // 복도로 새는 바람
    wind: () => loop(12, .06, s => { const a = nz(s), b = nz(s), g = slow(9, s), h = slow(6, s); sweep(a, 'bp', t => 300 + 210 * g(t), .9); sweep(b, 'bp', t => 900 + 500 * h(t), 3.5); for (let i = 0; i < a.length; i++) { const q = .55 + .75 * h(i / SR); a[i] = a[i] * Math.max(.12, q) + b[i] * .22 * Math.max(0, q) ** 2; } return a; }),
    rain: () => rainBed(OUTSIDE, f => .62 * Math.max(0, Math.min(1, 2.4 - f / 1000)), .07, (o, n) => { // 실외: 고른 물소리 위로 가까운 바닥에 떨어지는 짧고 높은 방울
      for (let i = 0; i < n * 70; i++) drip(o, rr(3200, 9000), .07 + rnd() ** 3 * .28, rr(.0005, .0016)); for (let i = 0; i < n * 4.5; i++) drip(o, rr(4300, 8800), .5 + rnd() ** 3 * 1.3, rr(.0008, .0021)); for (let i = 0; i < n * 3; i++) drip(o, rr(900, 2100), rr(.1, .28), rr(.003, .007));
    }),
    rainin: () => rainBed(INSIDE, () => .32, .07, (o, n) => { // 실내: 벽과 지붕이 높은 소리를 먹은 낮은 울림, 창턱과 유리를 두드리는 둔한 방울
      for (let i = 0; i < n * 26; i++) drip(o, rr(700, 2000), .05 + rnd() ** 2 * .24, rr(.003, .008), 1); for (let i = 0; i < n * 7; i++) drip(o, rr(2200, 4200), .03 + rnd() ** 3 * .12, rr(.0015, .004), 1); for (let i = 0; i < n * 1.5; i++) drip(o, rr(4800, 7500), .012 + rnd() ** 3 * .04, rr(.0012, .0025), 1);
    }),
    buzz: () => loop(3, .05, s => { const a = A(s); hum(a, 120, 1, [[1, .5], [2, 1], [3, .5], [4, .7], [6, .5], [8, .4], [10, .3], [14, .25], [20, .18]]); mix(a, bq(nz(s), 'bp', 5200, 1), .25); return a; }), // 형광등과 네온의 안정기
    fridge: () => loop(4, .05, s => { const a = bq(nz(s), 'lp', 260); hum(a, 50, .16, [[1, .6], [2, 1], [3, .35], [4, .5], [6, .3], [9, .12]]); return a; }), // 자판기 압축기
    fire: () => loop(8, .06, s => { const a = bq(nz(s), 'lp', 380), g = slow(12, s); for (let i = 0; i < a.length; i++) a[i] *= 1.6 * (.7 + .5 * g(i / SR)); mix(a, bq(nz(s), 'bp', 1800, .5), .07); for (let i = 0; i < s * 17; i++) { const t = rnd() * (s - .1), k = rnd() ** 3; tick(a, t, .15 + k * 2.6, rr(1100, 4600), .9, .0015 + k * .003); } return a; }),
    room: () => loop(8, .03, s => { const a = bq(nz(s), 'lp', 240); mix(a, bq(nz(s), 'bp', 900, .5), .05); return hum(a, 60, .03, [[1, 1], [2, .6], [4, .2]]); }),
    horde: () => loop(12, .06, s => { const a = A(s); for (let i = 0; i < 26; i++) mix(a, any([VOX.idle, VOX.moan, VOX.moan, VOX.alert])(i), rr(.25, 1), rnd() * (s - 2.8)); bq(a, 'lp', 900); bq(a, 'hp', 140); const d = a.slice(); for (const [t, g] of [[.11, .5], [.23, .4], [.37, .3]]) mix(a, d, g, t); return a; }), // 멀리서 겹쳐 들리는 무리
    engine: () => loop(4, .17, s => { const a = nz(s), P = 1 / 31; bq(a, 'lp', 1100); for (let i = 0; i < a.length; i++) { const t = i / SR % P, n = Math.floor(i / SR / P) % 4; a[i] = a[i] * (.12 + (1.1 + .3 * (n === 0)) * ex(t, .006)) + Math.sin(TAU * 58 * t) * ex(t, .012) * (1.2 + .35 * (n === 2)); } const w = A(s); hum(w, 31, .16, [[1, 1], [2, .8], [3, .4], [4, .3]]); hum(w, 640, .012, [[1, 1], [1.51, .6]]); mix(a, w, 1); return a; }), // 장갑차의 디젤 엔진
    rotor: () => loop(4.8, .16, s => { const a = nz(s), P = 1 / 10.8; bq(a, 'lp', 1500); for (let i = 0; i < a.length; i++) { const t = i / SR % P; a[i] = a[i] * (.16 + 1.7 * ex(t, .02)) + Math.sin(TAU * 62 * t) * ex(t, .03) * 1.6; } const w = A(s); hum(w, 412, .1, [[1, 1], [2.02, .5], [5.3, .5], [9.1, .22]]); mix(a, w, 1); return a; }) // 날개가 공기를 때리는 소리와 터빈
  };
  const FAR = { // 가끔 한 번씩 들리는 소리
    drip: () => make(.3, .5, o => { let p = 0; const f = rr(900, 1700); for (let i = 0; i < SR * .09; i++) { const t = i / SR; p += TAU * f * (1 + 2.2 * t / .09 * (t > .02 ? 1 : 0)) / SR; o[i] += Math.sin(p) * ex(t, .018); } tick(o, 0, .3, 3500, 1); }),
    creak: () => make(rr(1.2, 2), .5, o => { const d = o.length / SR; let t = .02, g = rr(26, 48), sc = rr(.7, 1.4); while (t < d - .15) { const u = t / d; ring(o, t, Math.sin(u * 3.14) * .5, [[410 * sc, .9, .02], [930 * sc, 1, .016], [1720 * sc, .6, .01], [2650 * sc, .3, .007]], 1, .01); g = Math.max(14, Math.min(120, g * rr(.88, 1.14))); t += 1 / g; } }), // 녹슨 문이 저절로 움직인다
    bang: () => make(1.1, .7, o => { thud(o, 0, 1, 90, 45, .09); ring(o, 0, .3, [[134, 1, .15], [287, .8, .12], [512, .5, .08], [1130, .2, .04]]); mix(o, bq(nz(.2, t => ex(t, .03)), 'lp', 900), .8); if (rnd() < .6) { thud(o, .34, .5, 85, 45, .07); ring(o, .34, .14, [[134, 1, .13], [287, .8, .1]]); } bq(o, 'lp', 1600); }), // 먼 곳에서 무언가 넘어진다
    chain: () => make(1.4, .4, o => { for (let i = 0; i < 26; i++) { const t = rnd() * 1.1; ring(o, t, rr(.05, .3) * Math.sin(t / 1.1 * 3.14), MODE.tin, rr(.8, 2), .2); tick(o, t, rr(.03, .15), 4200, 1.3); } }), // 철조망이 바람에 흔들린다
    gunfire: () => { const o = A(4), n = 3 + (rnd() * 7 | 0), g = rnd() < .5 ? .095 : rr(.24, .4); for (let i = 0; i < n; i++) { const t = i * g * rr(.95, 1.1); thud(o, t, 1, 130, 60, .05); mix(o, bq(nz(.5, t => ex(t, .07) + .2 * ex(t, .25)), 'lp', 950), 1.4, t); for (const d of [.31, .62]) mix(o, bq(nz(.5, t => ex(t, .14) * Math.min(1, t / .03)), 'lp', 420), .5, t + d); } return norm(o, .5); }, // 먼 교전
    rumble: () => { const o = A(5); mix(o, bq(nz(5, t => Math.min(1, t / .05) * ex(t, .9)), 'lp', 170), 3); thud(o, 0, 1, 48, 26, .5); return norm(o, .6); }, // 먼 폭발
    thunder: () => { const o = A(7), g = slow(14, 7); const a = nz(7, t => Math.min(1, t / .25) * ex(t, 1.7) * (.45 + .8 * Math.max(0, g(t)))); sweep(a, 'lp', t => 90 + 480 * ex(t, 1.1), .7); mix(o, a, 5); mix(o, bq(nz(1, t => ex(t, .16)), 'bp', 900, .5), .35, .06); return norm(o, .72); },
    siren: () => { const o = A(5.4); let p = 0; for (let i = 0; i < o.length; i++) { const t = i / SR, f = 210 + 330 * Math.min(1, t / 1.8) * (t > 3.2 ? Math.max(.25, 1 - (t - 3.2) / 2.6) : 1); p += TAU * f / SR; o[i] = (Math.sin(p) + .6 * Math.sin(p * 2) + .45 * Math.sin(p * 3) + .2 * Math.sin(p * 5)) * Math.min(1, t / .3) * Math.min(1, (5.4 - t) / 1.4); } bq(o, 'bp', 780, .6); return norm(o, .42); }, // 구조 신호 경보
    sting: () => make(1.6, .5, o => { ring(o, 0, .3, [[92, 1, .4], [139, .6, .3], [233, .3, .2]]); })
  };
  const UI = {
    coin: () => make(.5, .45, o => { for (const [t, f] of [[0, 2350], [.07, 3140], [.16, 2780]]) { ring(o, t, .4, [[f, 1, .05], [f * 1.52, .6, .04], [f * 2.31, .35, .025]], 1, .01); tick(o, t, .3, 5200, 1.2); } clank(o, .2, .25, 'tin', { hard: 3200 }); }), // 동전과 금전등록기
    move: () => make(.05, .2, o => { tick(o, 0, 1, 2700, 1.4, .002); }), cloth: () => make(.24, .24, o => cloth(o, 0, .22, 1, 1200)), tie: () => make(.46, .5, o => { for (let i = 0; i < 17; i++) tick(o, .02 + i * .021 - i * i * .00035, .45 + i * .03, 3000 + i * 110, 1.2, .002); tick(o, .33, 1, 2100, 1, .004); }), snip: () => make(.3, .45, o => { tick(o, 0, .5, 3600, 1.2); tick(o, .06, 1, 2300, 1, .004); cloth(o, .08, .16, .5, 1400); }), slot: () => make(.07, .22, o => { tick(o, 0, .8, 1900, 1.3); ring(o, 0, .14, MODE.poly, .6); }),
    sms: () => make(2.3, .5, o => { for (const at of [0, .28, .56, 1.15, 1.43, 1.71]) for (const [d, f] of [[0, 853], [.11, 960]]) { const a = A(.115); for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] = Math.tanh(1.6 * (Math.sin(TAU * f * t) + .35 * Math.sin(TAU * f * 3 * t))) * Math.min(1, t / .004, (.115 - t) / .006); } bq(a, 'lp', 5200); mix(o, a, .7, at + d); } }), // 재난 문자의 경보음: 두 음이 번갈아 울린다
    shutter: () => make(.2, .4, o => { tick(o, 0, 1, 3300, 1.1, .003); scrape(o, .008, .05, .5, 2600, 4200, .8); tick(o, .075, .8, 2500, 1.1, .004); tick(o, .09, .35, 5200, 1.2, .002); }), // 카메라 셔터: 거울이 올라갔다 내려온다
    rattle: () => make(.5, .45, o => { for (let i = 0; i < 6; i++) { const t = i * .055 + rr(0, .03), k = rr(.9, 1.15); ring(o, t, rr(.12, .3), [[830 * k, 1, .05], [1490 * k, .7, .04], [2740 * k, .5, .025], [4300 * k, .3, .015]]); tick(o, t, rr(.1, .3), 3800, 1); } }), // 철망이 흔들린다
    fence: () => make(1.3, .85, o => { scrape(o, 0, .3, .5, 900, 500, 1); for (const [t, a] of [[0, .4], [.1, .4], [.4, 1], [.5, .6], [.62, .35], [.76, .2]]) { clank(o, t, a, 'tin', { hard: 2800 }); ring(o, t, .3 * a, [[410, 1, .12], [830, .9, .1], [1490, .7, .07], [2740, .4, .04]]); } thud(o, .4, .8, 120, 52, .05); }), // 펜스가 바닥에 넘어진다
    flare: () => make(2.8, .85, o => { tick(o, 0, 1, 1500, .6, .01); thud(o, 0, 1.1, 170, 62, .05); mix(o, sweep(nz(1.3, t => Math.min(1, t / .03) * ex(t, .42)), 'bp', t => 700 + 2400 * Math.min(1, t / .9), 1.6), .8, .02); tick(o, 1.4, .7, 2400, .7, .012); mix(o, bq(nz(1.3, t => Math.min(1, t / .04) * ex(t, .5) * (rnd() < .15 ? 1.7 : .6)), 'bp', 4300, .7), .35, 1.4); }), // 조명탄: 퍽, 솟는 소리, 타오르는 소리
    pick: () => make(.42, .5, o => { cloth(o, 0, .2, .7, 1100); clank(o, .1, .5, 'poly', { hard: 2200 }); for (let i = 0; i < 6; i++) { const t = rr(.1, .3); ring(o, t, rr(.04, .12), MODE.tin, .5, .2); } }), // 탄약과 장비를 챙긴다
    zip: () => make(.6, .4, o => { scrape(o, 0, .22, 1, 1500, 4200, 1); cloth(o, .2, .3, .6, 1200); clank(o, .42, .5, 'poly', { hard: 1900 }); }), crate: () => make(.8, .62, o => { clank(o, 0, .9, 'tin', { hard: 2600 }); scrape(o, .05, .2, .4, 700, 1100, .9); ring(o, .24, .3, MODE.wood, 1.5); thud(o, .24, .5, 120, 60, .04); for (let i = 0; i < 9; i++) { const t = rr(.3, .7); ring(o, t, rr(.05, .14), MODE.tin, .6, .2); tick(o, t, .15, 3800, 1.3); } })
  };

  // ---------- 울림 ----------
  // 장소마다 다른 잔향. early: 벽에서 처음 돌아오는 소리의 간격, rt: [낮은 음, 높은 음]이 사라지는 시간, echo: 멀리서 되돌아오는 메아리 [초, 세기, 퍼짐, 음역]
  const SPACE = {
    range: { len: 1.9, early: .007, n: 26, rt: [1.7, .8], dens: 1, wet: .9, echo: [[.14, .5, .03, 2600]] }, hospital: { len: 1.5, early: .0045, n: 34, rt: [1.15, .8], dens: 1, wet: .9, echo: [[.09, .6, .02, 3600], [.19, .4, .03, 2600], [.3, .22, .04, 1800]] }, // 타일 복도: 밝고 촘촘하다
    apt: { len: 1.2, early: .004, n: 30, rt: [.8, .7], dens: 1, wet: .7, echo: [[.07, .5, .02, 3000], [.16, .28, .03, 2000]] }, // 콘크리트 복도
    roof: { len: 2.8, early: .02, n: 7, rt: [1.5, .4], dens: .22, wet: .2, echo: [[.17, .55, .05, 1900], [.36, .6, .09, 1300], [.68, .4, .16, 850], [1.15, .24, .25, 560]] }, gate: { len: 3.2, early: .03, n: 5, rt: [1.9, .35], dens: .16, wet: .19, echo: [[.24, .4, .07, 1500], [.55, .55, .14, 950], [1.05, .42, .25, 620], [1.7, .25, .35, 400]] } // 트인 곳: 건물에 부딪힌 메아리가 굴러온다
  };
  function impulse(id) {
    const s = SPACE[id]; return [0, 1].map(ch => { rnd = seeded(900 + ch * 7 + id.length * 31); const lo = nz(s.len, t => ex(t, s.rt[0] / 6.9) * Math.min(1, t / .02)), hi = nz(s.len, t => ex(t, s.rt[1] / 6.9) * Math.min(1, t / .012)); bq(lo, 'lp', 900); bq(hi, 'bp', 2600, .5); const o = A(s.len); mix(o, lo, s.dens * 1.6); mix(o, hi, s.dens);
      for (let i = 0; i < s.n; i++) { const t = s.early * (i + 1) * rr(.7, 1.3), a = nz(.006, u => ex(u, .0012)); bq(a, 'lp', 7500 * ex(t, .12) + 900); mix(o, a, 2.6 * ex(t, .06) * (rnd() < .5 ? -1 : 1), t); }
      for (const [t, g, w, f] of s.echo) { const a = nz(Math.min(s.len - t - .05, w * 6), u => (u < w * .3 ? u / (w * .3) : ex(u - w * .3, w))); bq(a, 'lp', f); bq(a, 'lp', f * 1.3); mix(o, a, g * 1.5, t * rr(.97, 1.03)); } bq(o, 'hp', 130); let e = 1e-9; for (const v of o) e += v * v; const k = s.wet * 1.1 / Math.sqrt(e); for (let i = 0; i < o.length; i++) o[i] *= k; return o; }); // 울림의 전체 크기를 장소마다 맞춘다
  }

  // ---------- 목록 ----------
  for (const e in GUN) if (GUN[e].shotgun) GUN[e].m1014 = /^(pull|back|fwd|lock|check|click|stuck)$/.test(e) ? GUN[e].rifle : GUN[e].shotgun; GUN.bump.ks12 = GUN.bump.ak74; // M1014: 노리쇠는 소총처럼, 나머지는 산탄총처럼
  const LIST = {}, put = (name, n, fn, late) => LIST[name] = { n, fn, late };
  for (const t in SHOT) put('shot.' + t, 5, () => shot(t)); for (const t in QUIET) put('quiet.' + t, 5, () => hushed(t)); for (const e in GUN) for (const t in GUN[e]) put(e + '.' + t, /^(pull|back|fwd|draw|shell|fill|ads)$/.test(e) ? 4 : 3, GUN[e][t]);
  for (const f in FLOOR) { for (const k in CASE) { put(k + '.' + f, 5, () => HIT.brass(k, f), true); put(k + 'end.' + f, 3, () => HIT.settle(k, f), true); } for (const k of ['round', 'link']) put(k + '.' + f, 3, () => HIT[k](f), true); for (const k of ['mag9', 'mag5']) put(k + '.' + f, 2, () => HIT[k](f), true); put('step.' + f, 6, () => stepBuf(f, false)); put('run.' + f, 6, () => stepBuf(f, true)); put('dash.' + f, 6, () => dash(f), true); put('flee.' + f, 5, () => flee(f), true); put('bare.' + f, 6, () => bare(f), true); put('plod.' + f, 5, () => plod(f), true); put('drag.' + f, 5, () => drag(f), true); put('crawl.' + f, 3, () => crawl(f), true); put('wall.' + f, 4, () => HIT.wall(f), true); }
  for (const k of ['flesh', 'head', 'gore', 'steel', 'drum', 'wood', 'smash', 'ricochet', 'shove', 'bash', 'thud', 'body', 'chunk', 'boom', 'door', 'kick', 'shut', 'hatch', 'heliDoor', 'cart', 'brake']) put(k, { flesh: 5, head: 4, gore: 4, boom: 2, smash: 2, heliDoor: 2 }[k] || 3, HIT[k]);
  put('nade.pin', 3, HIT.nadePin); put('nade.lever', 3, HIT.nadeLever); put('nade.bounce', 4, HIT.nadeBounce);
  for (const k in VOX) put('z.' + k, { idle: 9, moan: 5, alert: 5, attack: 5, hurt: 5, death: 5, hear: 4, growl: 9, snarl: 6, pant: 5 }[k] || 3, VOX[k]); put('gasp', 6, GASP); put('talk', 6, TALK); put('pain', 4, PAIN); put('mandie', 4, HUMDIE); put('fallen', 1, FALL_); put('breath', 4, breathBuf); put('huff.out', 6, huff('out')); put('huff.in', 6, huff('in')); put('heart', 1, heart); put('ringing', 1, ringing); put('gear', 4, gear);
  for (const k in BED) put('bed.' + k, k === 'horde' || k === 'wind' || k === 'rain' || k === 'rainin' || k === 'air' || k === 'vent' ? 2 : 1, BED[k], true); for (const k in FAR) put('far.' + k, { drip: 5, creak: 3, bang: 3, gunfire: 3 }[k] || 2, FAR[k], true); for (const k in UI) put('ui.' + k, 3, UI[k]);
  let seedOf = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h; };
  return { SR, LIST, SPACE, impulse, render(name, i = 0) { rnd = seeded(seedOf(name) + i * 7919); return LIST[name].fn(i); } }; // 같은 이름과 번호는 언제나 같은 소리가 된다
}
const Synth = synthMake();
