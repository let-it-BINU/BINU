// 사람의 죽음: 쓰러진 플레이어와 동료의 몸(관절은 gore.js의 것을 쓴다), 그리고 몰려들어 물어뜯는 좀비
// 좀비 한 마리의 식사: 걸어와서 무릎을 꿇고 → 문다(bite) → 고개를 젖혀 뜯어낸다(tear) → 씹는다(chew) → 다시 문다

// ---------- 쓰러진 사람 ----------
const FALLSHOW = 7, FALLWAIT = 2.6; // 결과 화면이 뜨기까지의 초. 달려들 좀비가 없으면 짧게 기다린다
const MEALS = [ // 물어뜯는 자리. a에서 b로 k만큼 간 곳을 문다. d 1: 발 쪽에서, -1: 머리 쪽에서 덤빈다. front: 몸보다 앞에 그린다
  { a: 0, b: 1, k: .3, d: 1, front: 1 }, { a: 0, b: 1, k: .95, d: -1 }, { a: 0, b: 7, k: .7, d: -1 }, { a: 1, b: 3, k: .8, d: -1, front: 1, arm: 1 }, { a: 0, b: 1, k: .65, d: 1 }, { a: 7, b: 8, k: .4, d: 1 }
];
const HUMAN = { // 그릴 때 쓰는 색 [밝음, 중간, 어두움]
  me: { sk: ['#f6cba8', '#dba07b', '#a36a4c'], pant: 1, leg: ['#9ba3ae', '#717985', '#474e58'], arm: ['#c0c8d1', '#8e97a3', '#575f6a'], glove: ['#4b4f58', '#141519'] },
  ally: { sk: ['#eec19c', '#cf9470', '#94593f'], pant: 1, leg: ['#7a7960', '#565543', '#33322a'], arm: ['#8a9a6a', '#5e6d45', '#38432a'], glove: ['#544a40', '#2c2621'] }
};
const stageOf = v => v.eat < 1 ? 0 : v.eat < 3 ? 1 : v.eat < 8 ? 2 : v.eat < 15 ? 3 : 4; // 먹힌 정도
const meVic = () => G.vics.find(v => v.who === 'me'), allyVic = () => G.vics.find(v => v.who === 'ally');
function fallen(who, x, y, face, dir, gun, stair = who === 'me' ? G.p.stair : null) { // 사람이 쓰러진다. dir: 밀려 넘어지는 쪽
  const v = { who, x, y, floor: y, face, vx: dir * 30, dt: 0, dieDir: dir, seed: 3.7, eat: 0, wounds: [{}], hurt: {}, cut: {}, headGone: 0, s: 0, stair };
  v.rag = makeRag(v, dir, false, 'bite', {}); v.rag.twitch = 2.8; if (gun) v.gun = { ...gun, x: x + face * 8, y: y - 18, vx: face * rand(25, 55), vy: -70, r: 0, vr: face * 7 };
  G.vics = G.vics.filter(q => q.who !== who); G.vics.push(v); burst(x, y - 22, dir, 16, .8); mist(x, y - 22, dir, 5); splash(x, y - 20, dir, .9); return v;
}
function vicStep(dt) {
  for (const v of G.vics) {
    v.dt += dt; if (v.tu !== undefined) turnStep(v, dt); else if (v.rag.still < 200 || v.eat && v.dt - v.last < 1) stepRag(v, dt); if (!v.s && v.dt > .9) { v.s = Math.sign(v.rag.q[JNECK].x - v.rag.q[JHIP].x) || 1; v.ax = v.rag.q[JHIP].x; } if (v.ax !== undefined) { const o = v.ax - v.rag.q[JHIP].x, k = Math.sign(o) * Math.max(0, Math.abs(o) - 2) * Math.min(1, dt * 7); for (const q of v.rag.q) { q.x += k; q.px += k; } } // 뜯길 때 들썩이지만 멀리 끌려가지는 않는다
    const g = v.gun; if (g && !g.rest) { g.vy += 700 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.r += g.vr * dt; if (g.vy > 0 && tile(g.x, g.y + 3)) { g.y = Math.floor((g.y + 3) / TS) * TS - 3; if (g.vy > 90) { Snd.drop('rifle', g.x); g.vy *= -.25; g.vx *= .5; g.vr *= .3; } else { g.rest = true; g.r = Math.round(g.r / 3.1416) * 3.1416; } } }
  }
}
function settled(v) { for (let i = 0; i < 150; i++) stepRag(v, (v.dt += 1 / 60, 1 / 60)); v.s = Math.sign(v.rag.q[JNECK].x - v.rag.q[JHIP].x) || 1; v.ax = v.rag.q[JHIP].x; v.eat = 12; openBelly(v); } // 이어하기로 불러온, 이미 쓰러져 있던 동료
function openBelly(v) { if (v.rag.gut) return; const o = v.rag.q[JHIP]; v.rag.gut = Array.from({ length: 8 }, (_, i) => { const x = o.x + (i % 2 ? 1 : -1), y = o.y - 1; return { x, y, px: x, py: y }; }); }

// ---------- 쓰러진 사람의 그림 ----------
const VPIC = {}, vicPic = (n, w, h, x, y, f) => VPIC[n] || (VPIC[n] = (() => { const g = mk(w, h); g.translate(x, y); f(g); return g.canvas; })());
const soaked = (c, pts, seed, k) => tex(c, pts, (x, y) => { const n = vn(x * .8, y * .8, seed); return n > k ? n > k + .22 ? [122, 20, 26] : [84, 13, 18] : null; }); // 피에 젖은 얼룩
function vicTorso(c, who, st) { // 똑바로 선 몸통. 어깨가 y 0, 엉덩이가 y 13이고 오른쪽이 앞이다
  if (who === 'me' || HUMAN[who].cop) {
    const PC = HUMAN[who].cop ? HUMAN[who].kit.vest : ['#626872', '#474c55', '#2c2f36'], JK = HUMAN.me.arm, BK = ['#4b4f58', '#26282e', '#141519'];
    P(c, PC, [[-7, 2.5], [-6, 1.5], [-3.5, 1.5], [-3.5, 10.5], [-6.5, 10]]); P(c, JK, [[-4, 0], [5, -.5], [5.5, 6], [5, 14], [-4, 14]]); P(c, PC, [[-4.5, 2], [-3, 0], [-1, 0], [0, 2], [2.5, 2], [3, 0], [4.5, -.5], [6, 2], [6, 6], [5.5, 11], [-4.5, 11]]);
    for (let i = 0; i < 4; i++) { const y = 3.5 + i * 1.8; R(c, PC[2], -4, y + .5, 9.5, .5); for (let j = 0; j < 4; j++) R(c, '#767d89', -3.5 + j * 2.4, y, 1.5, .5); } R(c, '#101114', 1.5, 2.5, 4.5, 2.5); for (let i = 0; i < 4; i++) R(c, '#dfe3e8', 2 + i, 3.5, .5, 1);
    for (let i = 0; i < 2; i++) { V(c, ['#6b717c', '#3a3e46'], 2 + i * 2.2, 7, 2, 3); R(c, '#b9a36a', 3 + i * 2.2, 6, .5, .5); } V(c, BK, -3, 6, 2.5, 4); V(c, BK, -4, 11.5, 9, 2); R(c, '#777d88', 2, 11.5, 1.5, 1.5);
  } else {
    P(c, HUMAN.ally.arm, [[-4, 0], [5, 0], [5.5, 6], [5, 13.5], [-4, 13.5]]); P(c, ['#b39b6c', '#7f6a43', '#554528'], [[-3.5, 1], [5, 1], [5.5, 8], [-3.5, 8.5]]); for (let i = 0; i < 3; i++) { const x = -2.5 + i * 2.6; V(c, ['#c9b283', '#8a744a'], x, 4, 2, 3.5); R(c, '#554528', x, 5, 2, .5); } R(c, '#2b2419', -4, 11.5, 9, 2);
    for (let i = 0; i < 6; i++) R(c, '#f0c765', -3 + i * 1.4, 1 + i * 1.3, 2, .5);
  }
  if (st > 0) soaked(c, [[-3, 1], [5, 0], [6, 6], [5, 13], [-2, 13]], 4, .68 - st * .08); if (st === 1) { P(c, GORE.dark, [[1, 7], [4.5, 6.5], [4.8, 10], [2, 10.6]]); P(c, [GORE.flesh2, GORE.flesh], [[1.6, 7.6], [4, 7.2], [4.2, 9.4], [2.4, 9.8]]); L(c, GORE.wet, 2, 8.4, 4, 8, .5); }
  if (st > 1) wreckT(c, 'belly', 5); if (st > 2) { soaked(c, [[-4, 0], [1, -.5], [1, 6], [-3, 9]], 9, .42); cavity(c, -1.4, 3.4, 2.3, 1, 7); } if (st > 3) { for (let i = 0; i < 5; i++) L(c, i % 2 ? GORE.bone : GORE.bone2, -2.6, 2.4 + i * 1.7, 4.6 - (i % 2), 1.6 + i * 1.8, .5); L(c, GORE.bone, -2.8, 2, -2.4, 11, 1); }
}
function vicHead(c, who, st) { // 원점은 목 밑동. 오른쪽을 본다
  const y = -9, k = HUMAN[who].sk; if (HUMAN[who].cop) { copNeck(c, 0, y, HUMAN[who].kit); copHead(c, 0, y, 1, HUMAN[who].kit); } else if (who === 'me') {
    P(c, ['#69707b', '#474c55', '#2e3239'], [[-4, y + 6.5], [2.5, y + 7.5], [3.5, y + 9.5], [-4, y + 9.5]]); P(c, ['#7d848f', '#575d67', '#3a3f47'], [[-3.5, y + 2], [3.5, y + 2], [4.5, y + 4.5], [4, y + 7], [2, y + 8.5], [-3, y + 7.5]]); P(c, k, [[.5, y + 2], [4, y + 2], [4.5, y + 4], [.5, y + 4]]); R(c, '#2a1a1a', 2, y + 3, 1.5, .5);
    P(c, ['#666b76', '#3b3f48', '#202329'], [[-5.5, y + 3.5], [-5.5, y - .5], [-4, y - 3], [-1, y - 4.5], [2, y - 4.2], [4.3, y - 2.5], [5.2, y], [5.2, y + 1.8], [.5, y + 1.8], [-.5, y + 3], [-3, y + 4.5]]); L(c, '#8b919d', -3, y - 3.2, 1.5, y - 4, .5); R(c, '#17181c', .5, y + 1.5, 4.7, .5); R(c, '#17181c', -4, y - .5, 6, 1); P(c, ['#5a5f6a', '#2b2e35', '#17181c'], [[-3.5, y + 2], [-1, y + 1.5], [0, y + 3], [-.5, y + 5.5], [-2.5, y + 6], [-4, y + 4.5]]); if (Nvg.has) Nvg.small(c, 0, y, Nvg.pose());
  } else {
    P(c, k, [[-2.5, y + 6], [2, y + 7], [2.5, y + 9.5], [-3, y + 9.5]]); P(c, k, [[-3, y], [3, y], [4.5, y + 4.5], [3.5, y + 7.5], [0, y + 8], [-3, y + 6]]); P(c, '#a8714f', [[0, y + 5.5], [4, y + 5.5], [3.5, y + 7.5], [0, y + 8]]); R(c, '#241a16', 1.5, y + 3.5, 2, .5); R(c, '#4a1a18', 2.5, y + 6, 1.5, 1);
    P(c, ['#a4a97e', '#6d7250', '#434730'], [[-5, y + 4], [-5, y - 1], [-2, y - 3.5], [2, y - 3.5], [4.5, y - 1], [4.5, y + 1.5], [-.5, y + 1.5], [-1.5, y + 5.5], [-4, y + 6]]); R(c, '#2a2d1f', -5, y, 9, .5); V(c, ['#4b4f58', '#17181b'], -2.5, y + 2.5, 2.5, 3);
  }
  if (st > 0) { P(c, [GORE.wet, GORE.blood], [[-1.5, y + 6.6], [2.6, y + 7], [2.8, y + 9.4], [-2, y + 9.6]]); R(c, GORE.dark, 0, y + 7.6, 1.5, 1); } if (st > 1) { L(c, GORE.blood, 1, y + 3.4, 1.4, y + 7, .5); L(c, GORE.blood, 3.4, y + 4.6, 3, y + 7.4, 1); }
}
function gutRope(c, p, seed) { // 구불구불한 창자. p: 이어진 점
  const s = [], n = p.length - 1; for (let u = 0; u < n; u += .12) { const i = u | 0, a = p[i], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = Math.sin(u * 2.9 + seed) * 1.5, m = lerp2(a, b, u - i); s.push([m[0] - (b[1] - a[1]) / d * w, m[1] - Math.abs((b[0] - a[0]) / d) * (w + 1), u]); }
  for (const [x, y] of s) R(c, GORE.dark, x - .8, y - .5, 2, 2); for (const [x, y, u] of s) { R(c, Math.sin(u * 9) > .6 ? GORE.gut2 : '#a45a5c', x - .5, y - .5, 1.5, 1.5); if (Math.sin(u * 9) < .2) R(c, '#d9a49e', x - .5, y - .5, .5, .5); }
}
function drawBody(c, v) { // drawRag의 사람판
  const g = v.rag, o = g.q[JHIP], f = v.face, K = HUMAN[v.who], st = stageOf(v), at = v.pose ? i => v.pose[i] : i => [(g.q[i].x - o.x) * f, g.q[i].y - o.y - RAGY], dim = a => a && [a[1], a[2], a[2]], H = at(JHIP), N = at(JNECK), S = lerp2(N, H, .13), rot = Math.atan2(N[0] - H[0], H[1] - N[1]), flat = Math.abs(Math.sin(rot));
  const lg = (kn, ft, part, far) => { const b = at(kn), e = at(ft), q = far ? dim(K.leg) : K.leg; tube(c, q, ...H, ...b, far ? 4 : 4.5); tube(c, q, ...b, ...e, far ? 3 : 3.5); if (!far) { const m = lerp2(H, b, .25), n = lerp2(H, b, .9); if (st > 1) { L(c, GORE.blood, ...m, ...n, 3); L(c, GORE.flesh2, ...m, ...n, 1.5); } if (st > 2) { L(c, GORE.dark, ...m, ...n, 2); L(c, GORE.bone, ...m, ...n, 1); R(c, GORE.wet, n[0] - 1, n[1], 2, 1); } if (v.who === 'me' || K.cop) { R(c, '#3a3d45', b[0] - 1.5, b[1] - 1.5, 3, 3); R(c, '#807e72', b[0] - .5, b[1] - 1, 1, .5); } } lieFoot(c, v, K, b, e, part, far); };
  const ar = (el, hd, part, far) => { const b = at(el), e = at(hd), q = far ? dim(K.arm) : K.arm; tube(c, q, ...S, ...b, far ? 3 : 3.5); if (K.cop && K.kit.band) tube(c, K.kit.band, ...lerp2(S, b, .45), ...lerp2(S, b, .85), 4); if (v.cut[part]) return stump(c, b[0], b[1], Math.atan2(b[1] - S[1], b[0] - S[0]), 3.4, K.sk, 4); tube(c, q, ...b, ...e, 3); R(c, K.glove[1], e[0] - 1.5, e[1] - 1.5, 3.5, 3); R(c, K.glove[0], e[0] - 1, e[1] - 1.5, 2.5, .5); if (st > 0 && !far) { L(c, GORE.blood, ...lerp2(b, e, .2), ...lerp2(b, e, .7), 1.5); L(c, GORE.flesh2, ...lerp2(b, e, .3), ...lerp2(b, e, .6), .5); } };
  const put = (im, x, y, r, ox, oy, sq) => { c.save(); c.translate(hq(x), hq(y)); c.rotate(r); c.scale(sq, 1); c.drawImage(im, -ox, -oy, im.width / HD, im.height / HD); c.restore(); };
  lg(JKB, JFB, 'legB', 1); ar(JEB, JHB, 'armB', 1); lg(JKF, JFF, 'legF', 0);
  put(vicPic(v.who + 'T' + st, 30, 30, 14, 8, q => vicTorso(q, v.who, st)), H[0], H[1], rot, 14, 21, 1 - flat * .15); if (g.gut) { const b = lerp2(H, N, .25); gutRope(c, [b, ...g.gut.map((q, i) => v.pose ? [b[0] + 2 + Math.sin(v.tu * 2.6 - i * .5) * i * .35, Math.min(-1, b[1] + 1 + i * 1.5)] : [(q.x - o.x) * f, q.y - o.y - RAGY])], v.seed); }
  const h = at(JCROWN); put(vicPic(v.who + 'H' + Math.min(2, st) + !!v.pose, 26, 24, 12, 18, q => { vicHead(q, v.who, st); if (v.pose) { R(q, '#3a1418', 1.5, -7, 3, 2); R(q, '#e9dfb0', 2.5, -6.5, 1.5, 1); R(q, '#b04a2a', 3.5, -6.5, .5, .5); } }), N[0], N[1] + .4, Math.atan2(h[0] - N[0], N[1] - h[1]), 12, 18, 1); ar(JEF, JHF, 'armF', 0);
}
function drawVic(c, v) {
  if (v.man) return Raid.drawEaten(c, v);
  if (v.gun) { const g = v.gun; c.save(); c.translate(hq(g.x), hq(g.y)); c.rotate(g.r); c.scale(v.face, 1); bodyGun(c, g.type, 0, true, 0, g.mods || {}); c.restore(); }
  const u = v.pose, k = Math.floor(v.dt * (u && v.tu > RISE ? 14 : 30)) + '/' + stageOf(v) + !!u; if (v.ragK !== k && Pace.may(v)) { v.ragK = k; Pace.mark(v); v.spr = Pace.spend(() => bake(v.spr, t => drawBody(t, v))); } if (u) stamp(c, v.spr, v.x, v.y, v.face, 0); else stamp(c, v.spr, v.rag.q[JHIP].x, v.rag.q[JHIP].y + RAGY - 1.5, v.face, 0);
}

// ---------- 물어뜯는 좀비 ----------
const mealAt = (v, m) => { const q = v.rag.q, s = v.s || Math.sign(q[JNECK].x - q[JHIP].x) || 1, w = lerpP(q[m.a], q[m.b], m.k); return { x: w.x, y: w.y, face: m.d * s }; };
function claim(z, v, crowd, max = MEALS.length) { // 가장 가까운 빈자리를 맡는다. crowd: 자리가 없으면 둘레에 서서 기다린다
  const used = G.z.filter(q => q !== z && q.fd && q.fd.v === v), free = MEALS.filter(m => !used.some(q => q.fd.m === m)); if (used.filter(q => q.fd.m).length < max && free.length) { let best = null, bs = 1e9; for (const m of free) { const w = mealAt(v, m), s = Math.abs(w.x - w.face * 12 - z.x) * .35 + MEALS.indexOf(m) * 9 + (z.crawl && m.front ? 30 : 0); if (s < bs) { bs = s; best = m; } } z.fd = { v, m: best }; }
  else if (crowd) { const side = Math.sign(z.x - v.x) || 1; z.fd = { v, side, n: used.filter(q => q.fd.side === side).length }; } else return false;
  Object.assign(z.fd, { t: 0, on: false, k: 0, rot: .15, tilt: .1, hx: 8, hy: -14, jaw: .6, ph: 'chew', pt: rand(.1, .5), dist: z.crawl ? 8 : 12, squat: z.seed % 1 > .55, full: rand(7, 11) }); z.windup = z.lunge = 0; return true;
}
function lure(z, dt) { // 싸우는 중: 쓰러진 동료 가까이 있는 좀비 몇이 먹는 데 정신이 팔린다
  if (z.up > 0) z.up -= dt; const v = G.def ? allyVic() : G.raid ? Raid.meat(z) : null; if (!v || v.dt < .5 || v.eat > 26 || z.fedOf === v || Sim.on && Sim.busy(z) || z.stun > 0 || z.pushed > 0 || Math.abs(z.x - v.x) > 120 || !Sim.on && Math.abs(G.p.x - z.x) < 55 && Math.abs(G.p.y - z.y) < 60) return false; return claim(z, v, false, 4);
}
function quit(z, done) { if (z.fd.on && z.fd.k > .3) { z.fo = z.fd; z.up = .3; } if (done) z.fedOf = z.fd.v; z.fd = null; z.cd = Math.max(z.cd, .4); return false; }
function feedStep(z, dt) { // 거짓을 돌려주면 평소의 좀비로 돌아간다
  const f = z.fd, v = f.v, live = game.mode === 'play', e = (a, b, r) => a + (b - a) * Math.min(1, dt * r); z.flash -= dt; z.cd -= dt; z.stun -= dt; z.pushed -= dt; z.groan -= dt; f.t += dt; z.jolt = (z.jolt || 0) * Math.pow(.0008, dt); z.wa = e(z.wa || 0, 0, 8); if (z.fall > 0) z.fall -= dt;
  if (!G.vics.includes(v) || z.stun > 0 || z.pushed > 0) return quit(z); if (live && (!Sim.on && Math.abs(G.p.x - z.x) < 38 && Math.abs(G.p.y - z.y) < 30 || f.on && f.t > f.full || !f.on && f.t > 7)) return quit(z, true); // 건드리거나 다가오면 일어나 덤빈다
  if (z.groan < 0) { z.groan = rand(1.6, 4); Snd.voice(z, 'idle'); }
  const w = f.m ? mealAt(v, f.m) : null, tx = f.m ? w.x - w.face * f.dist : v.x + f.side * (36 + f.n * 13 + z.seed), dx = tx - z.x;
  if (!f.on) { // 다가간다
    const near = Math.abs(dx) < 3; if (near) { z.vx = 0; z.face = f.m ? w.face : -f.side; if (f.m && v.dt > .45) { f.on = true; f.t = 0; Snd.voice(z, 'attack'); } } else { z.face = Math.sign(dx); z.vx = z.face * Math.min(Math.abs(dx) * 8, Math.max(live ? 0 : z.crawl ? 24 : 40, speedOf(z) * (live ? 1 : 1.15))); } z.lv = e(z.lv ?? 2, z.moving ? leanOf(z) : 3, 12);
  } else {
    z.vx = 0; z.face = w.face; z.x += clamp(dx, -1, 1) * Math.min(1, dt * 14); f.k = Math.min(1, f.k + dt * 2.6); f.pt -= dt; const T0 = f.t * 1 + z.seed; z.up = 0;
    if (f.pt <= 0 && f.k >= 1) {
      if (f.ph === 'chew') { f.ph = 'bite'; f.pt = rand(.5, 1); f.arm = false; Snd.bite(heard(z)); }
      else if (f.ph === 'bite') { f.ph = 'tear'; f.pt = rand(.45, .85); }
      else { f.ph = 'chew'; f.pt = f.pl = rand(1, 2.1); ripped(z, f, v, w); }
    }
    const P0 = { bite: [1.44 + Math.sin(T0 * 19) * .06, 1.5 + Math.sin(T0 * 23) * .14, 9.6, -4.6, 1.4], tear: [.98 + Math.sin(T0 * 26) * .05, .3, 9.4, -7.4, 1.6], chew: [.74 + Math.sin(T0 * 2.4) * .05, .5 + Math.sin(T0 * 5.5) * .07, 9.4, -15.4, Math.sin(T0 * 12) > 0 ? 1.2 : .2] }[f.ph], r = { bite: 13, tear: 9, chew: 6 }[f.ph];
    f.rot = e(f.rot, P0[0], r); f.tilt = e(f.tilt, P0[1], r); f.hx = e(f.hx, P0[2], r); f.hy = e(f.hy, P0[3], r); f.jaw = P0[4]; if (z.crawl) { z.lunge = f.ph === 'chew' ? 0 : .1; z.phase += dt * (f.ph === 'tear' ? 9 : 1.4); }
    if (f.ph !== 'chew') { // 물고 흔드는 동안 몸이 딸려 온다
      const i = f.m.k > .5 ? f.m.b : f.m.a, q = v.rag.q[i]; if (f.ph === 'tear') { q.px += w.face * 13 * dt; q.py += 20 * dt; v.rag.still = 0; } else if (Math.random() < dt * 8) { q.px += rand(-.5, .5); q.py += rand(0, .5); v.rag.still = 0; }
      if (Math.random() < dt * 16) part(w.x + rand(-2, 2), w.y - 2, -w.face * rand(0, 50), rand(-70, -10), rand(.3, .7), pickOf(['#b3222a', '#7d1318']), pickOf([.5, 1]), 420, true);
      const gut = v.rag.gut; if (gut && f.m === MEALS[0] && f.ph === 'tear') { const a = gut[gut.length - 1]; a.x = a.px = z.x + z.face * (f.mx || 10); a.y = a.py = z.y + (f.my || -9); }
    } else if (Math.random() < dt * 5) part(z.x + z.face * (f.mx || 9), z.y + (f.my || -15) + 1, rand(-8, 8), 0, .7, pickOf(['#b3222a', '#7d1318']), .5, 420, true); // 턱에서 떨어지는 피
  }
  z.moving = Math.abs(z.vx) > 2; const zp = z.phase; if (!f.on) z.phase += Math.abs(z.vx) * dt * gaitOf(z).rate * (z.crawl ? 1.15 : 1); if (z.moving && z.ground && Math.floor(zp / 3.14) !== Math.floor(z.phase / 3.14)) Snd.zstep(z); move(z, dt); if (G.def) defBlock(z); return true;
}
function ripped(z, f, v, w) { // 살점이 떨어지는 순간
  v.eat++; v.last = v.dt; const d = -w.face, st = stageOf(v); burst(w.x, w.y - 2, d, st > 1 ? 9 : 6, .55); mist(w.x, w.y - 3, d, 3); if (Math.random() < .4) splash(w.x, w.y - 3, d, .4); (Math.random() < .35 ? Snd.gore : Snd.flesh)(heard(z));
  if (Math.random() < .22) gib(pickOf(st > 1 ? ['meat', 'gut', 'meat'] : ['meat']), w.x, w.y - 3, z, d, .4); if (st > 1) openBelly(v); if (v.eat % 5 === 0) poolAt(w.x + rand(-6, 6), w.y, .9);
  if (st > 1 && f.m.arm && !v.cut.armF && !z.crawl && !(z.cut.armF && z.cut.armB)) { v.cut.armF = 'low'; f.arm = true; f.pt = f.pl = 3.2; burst(w.x, w.y - 2, d, 16, .8); Snd.gore(heard(z)); } // 팔을 뜯어내 들고 먹는다
}
function feast(dt) { // 플레이어가 쓰러진 뒤의 세상. 살아 있는 동료는 계속 싸운다
  if (G.raid) Raid.squad(dt);
  const v = meVic(), p = G.p; p.hurt = Math.max(0, p.hurt - dt * .9); G.msgT -= dt; G.hintT = 0; if (!v) return;
  for (const l of [G.z, G.corpses, G.items, G.gibs]) for (const q of l) q.vis = Math.min(1, (q.vis || 0) + dt * 2);
  if (DEMO.fast && v.dt > 2.4) { DEMO.fast = false; v.dt = TURN - 1.5; v.eat = Math.max(v.eat, 9); v.cut.armF = 'low'; openBelly(v); } if (v.tu === undefined && v.dt >= (v.ill ? 3.5 : TURN) && (v.eat > 2 || v.ill) && (v.will ??= !!DEMO.rise || Math.random() < TURNP)) turned(v);
  for (const z of [...G.z]) {
    if (v.tu !== undefined) { z.stun -= dt; z.pushed -= dt; z.flash -= dt; z.wa = (z.wa || 0) * .9; z.jolt = (z.jolt || 0) * .9; if (z.up > 0) { z.up -= dt; z.vx = 0; z.moving = false; move(z, dt); continue; } if (z.away && z.wt <= dt) { z.away = 0; z.wd = Math.sign(z.x - v.x) || 1; z.wt = rand(2, 5); } wander(z, dt, z.crawl ? 9 : z.kind === 'runner' ? 26 : 17, gaitOf(z).rate * (z.crawl ? 1.15 : 1)); z.lv = (z.lv ?? 2) + (leanOf(z) - (z.lv ?? 2)) * Math.min(1, dt * 6); if ((z.groan -= dt) < 0) { z.groan = rand(3, 8); Snd.voice(z, 'idle'); } if (G.def) defBlock(z); continue; } // 다 먹고 흩어진다
    if (!z.fd && Math.abs(z.y - v.floor) < 24 && Math.abs(z.x - v.x) < 520) claim(z, v, true); if (z.fd && z.fd.v === v && z.fd.m) v.feast = true;
    if (z.fd && !z.fd.m && z.fd.v === v && G.z.filter(q => q.fd && q.fd.v === v && q.fd.m).length < MEALS.length) z.fd = null; // 자리가 나면 끼어든다
    if (!z.fd || !feedStep(z, dt)) { z.windup = z.lunge = 0; z.stun -= dt; z.pushed -= dt; z.flash -= dt; z.up = 0; z.vx *= Math.pow(.02, dt); z.moving = false; z.lv = (z.lv ?? 2) + (2 - (z.lv ?? 2)) * Math.min(1, dt * 6); z.wa = (z.wa || 0) * .9; move(z, dt); }
  }
  G.cam += (clamp(v.x - VIEW / 2, 0, G.W - VIEW) - G.cam) * Math.min(1, dt * 3);
}
const fallShow = () => { const v = meVic(); return v && (v.feast || v.ill) ? FALLSHOW : FALLWAIT; }, menuUp = () => game.mode !== 'dead' || game.dt > fallShow(); // menuUp: 결과 화면을 띄울 때가 되었는지
const deadK = () => G && game.mode === 'dead' ? clamp(game.dt / 1.2, 0, 1) : 0; // 시야의 그림자를 걷어 내는 정도
function deathCam() { const v = game.mode === 'dead' && meVic(); if (!v) return [0, 0, VIEW, VH]; const s = 1 + (.65 - .35 * ease(turnK())) * ease(clamp((game.dt - .5) / 2, 0, 1)), w = VIEW / s, h = VH / s; return [clamp(v.x - G.cam - w / 2, 0, VIEW - w), clamp(v.floor - G.camY - h * .84, 0, VH - h), w, h]; } // 쓰러진 몸으로 천천히 다가간다

const elbow = (s, e, a, b) => { const dx = e[0] - s[0], dy = e[1] - s[1], d = Math.max(.5, Math.min(a + b - .1, Math.hypot(dx, dy))), u = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - u * u)) * .75, n = Math.hypot(dx, dy) || 1, p = [s[0] + dx / n * u - Math.abs(dy) / n * h, s[1] + dy / n * u + Math.abs(dx) / n * h * .6]; return [p[0], Math.min(-1.6, p[1])]; };
function drawFeeder(c, z, f, k0) { // 무릎을 꿇거나 쪼그려 앉아 먹는 모습. k0: 앉은 정도(0~1)
  const k = lookOf(z), { sk, top, pant, sl } = k, q = ease(clamp(k0, 0, 1)), dim = a => a && [a[1], a[2], a[2]], cloth = sl ? top.c : null, rot = .15 + (f.rot - .15) * q + (z.jolt || 0) * .02, tilt = .1 + (f.tilt - .1) * q, H = lerp2([0, -14], f.squat ? [-3.6, -7.8] : [-4, -7.2], q), N = [H[0] + 13 * Math.sin(rot), H[1] - 13 * Math.cos(rot)], S = lerp2(N, H, .14), ct = Math.cos(tilt), sn = Math.sin(tilt), M = [N[0] + 3.4 * ct + 3 * sn, N[1] - 3 * ct + 3.4 * sn];
  const LB = [lerp2([1, -8], [.6, -2.3], q), lerp2([-2, -2], [-5.8, -1.8], q)], LF = f.squat ? [lerp2([1.5, -8], [2.2, -8], q), lerp2([2, -2], [2.4, -2], q)] : [lerp2([1.5, -8], [-.2, -2.3], q), lerp2([2, -2], [-6.6, -1.7], q)], chew = f.ph === 'chew', near = chew ? [M[0] + .6, M[1] + 2.2] : [f.hx, f.hy], hd = o => [lerp2([N[0] + 5, N[1] + 9], [near[0] + (o ? .6 : -.8), near[1] + (o ? .4 : -.4)], q)][0], HF = hd(1), HB = hd(0), EF = elbow(S, HF, 6.6, 6), EB = elbow(S, HB, 6.6, 6);
  f.mx = M[0]; f.my = M[1]; z.eye = eyeAt(N[0], N[1] + .4, tilt); z.pose = [H, N, [N[0] + 5 * sn, N[1] - 5 * ct], EF, HF, EB, HB, LF[0], LF[1], LB[0], LB[1]];
  zlimb(c, z, 'legB', H, ...LB, 4, 3, dim(sk), dim(pant), 1.84, null); lieFoot(c, z, k, ...LB, 'legB', 1); zlimb(c, z, 'armB', S, EB, HB, 2.8, 2.2, dim(sk), dim(cloth), sl, null, top.p); zhand(c, z, 'armB', HB, dim(sk), EB, 1);
  putNeck(c, z, k, N[0], N[1] + .4, tilt, tilt > .8 ? [N[0] - 1, N[1] - .6] : null); putBody(c, z, k, H[0], H[1], rot, 1, 1 - q * .1, pant ? 14 : 18); zlimb(c, z, 'legF', H, ...LF, 4.8, 3.3, sk, pant, 1.84, null); lieFoot(c, z, k, ...LF, 'legF', 0); putHead(c, z, k, N[0], N[1] + .4, z.headGone ? .8 : f.jaw, tilt);
  if (q > .9) {
    const at = (u, v) => [M[0] + u * ct - v * sn, M[1] + u * sn + v * ct]; for (const [u, v, w, h, col] of [[-1.8, -.4, 3, 1, GORE.blood], [-1.4, .4, 2.5, 1.5, GORE.wet], [-2.2, 1.4, 1.5, 1, GORE.blood], [-3, 2.4, .5, 2, GORE.blood]]) { const p = at(u, v); R(c, col, p[0], p[1], w, h); } // 피범벅이 된 입
    if (f.ph === 'tear') { const W = [f.dist, -5], n = 14; for (let j = 0; j < 2; j++) for (let i = 0; i <= n; i++) { const u = i / n, p = lerp2(M, W, u), s = Math.sin(u * 3.14); R(c, j ? i % 4 ? GORE.flesh2 : '#e0a08e' : GORE.dark, p[0] - (j ? .5 : 1) + Math.sin(u * 7 + z.seed) * .5, p[1] + s * 1.4 - (j ? .5 : 1), j ? 1.5 : 2.5 - s, j ? 1 : 2); } } // 이에 물려 늘어나는 살점
    else if (chew && f.arm) { const a = [M[0] - .5, M[1] + .8], b = [M[0] + 6.4, M[1] + 5], A = HUMAN[f.v.who] || { arm: f.v.man.top.c, glove: f.v.man.sk }; tube(c, A.arm, ...a, ...b, 3); L(c, GORE.blood, ...a, ...lerp2(a, b, .35), 3); L(c, GORE.bone, ...a, ...lerp2(a, b, .2), 1); R(c, A.glove[1], b[0] - 1, b[1] - 1.5, 3.5, 3); R(c, A.glove[0], b[0] - .5, b[1] - 1.5, 2.5, .5); }
    else if (chew) { const s = clamp(f.pt / (f.pl || 1), 0, 1) * 2.4 + .4; P(c, [GORE.flesh2, GORE.flesh, GORE.blood], [[M[0] - .6, M[1] - .6], [M[0] + s, M[1] - .2], [M[0] + s + .4, M[1] + s], [M[0] + .4, M[1] + s + .8], [M[0] - .8, M[1] + 1]]); R(c, GORE.fat, M[0] + s * .4, M[1] + .4, .5, .5); }
  }
  zlimb(c, z, 'armF', S, EF, HF, 3.4, 2.6, sk, cloth, sl, null, top.p); zhand(c, z, 'armF', HF, sk, EF, 1); if (q > .9) { R(c, GORE.blood, HF[0] - .5, HF[1] - .5, 2, 1); R(c, GORE.wet, HF[0] + .5, HF[1] - .5, .5, .5); }
}
const feeding = z => z.fd && z.fd.on ? [z.fd, z.fd.k] : z.up > 0 && z.fo ? [z.fo, z.up / .3] : null, inFront = z => !!(z.fd && z.fd.on && z.fd.m.front && !z.crawl);

// ---------- 좀비가 된 플레이어 ----------
const TURN = 15, RISE = 3.4, TURNP = .8; // 쓰러지고 나서 되살아나기까지의 초, 일어나는 데 걸리는 초, 되살아날 확률
const bonesOf = p => JBONES.map(([a, b]) => Math.atan2(p[b][1] - p[a][1], p[b][0] - p[a][0])); // 자세를 뼈마다의 각도로 바꾼다. 각도끼리 섞으면 팔다리의 길이가 변하지 않는다
const SITUP = bonesOf([[0, -4], [2, -17], [5, -21], [-1, -11], [-3, -5], [0, -11], [-2, -5], [5, -8], [8, -2], [6, -6], [12, -3]]), CROUCH = bonesOf([[-2, -8], [7, -18], [11, -20.5], [7, -12], [9, -6], [6, -12], [6.5, -6], [3.5, -10.5], [2.5, -3], [.5, -2.5], [-5.5, -1.8]]);
const mixBones = (a, b, k) => a.map((v, i) => v + Math.atan2(Math.sin(b[i] - v), Math.cos(b[i] - v)) * ease(clamp(k, 0, 1)));
function boneDown(ang) { const p = [[0, 0]]; JBONES.forEach(([a, b, l], i) => { p[b] = [p[a][0] + Math.cos(ang[i]) * l, p[a][1] + Math.sin(ang[i]) * l]; }); const low = Math.max(...p.map((q, i) => q[1] + JRAD[i])); return p.map(([x, y]) => [x, y - low]); } // 각도에서 자세를 되살리고 가장 낮은 곳을 바닥에 붙인다
function undeadPose(v) { // 비틀거리며 걷는 자세. 앞다리를 절고, 남은 팔 하나를 앞으로 뻗는다
  const p = v.phase, t = v.tu, sw = Math.sin(t * 1.7), step = v.moving ? Math.sin(p) : 0, l = 3 + sw * .9 + step * .9, ty = -26 - (v.moving ? Math.abs(Math.cos(p)) : 0), LB = legPts(-1, -14, p + 3.14, v.moving ? 5 : 1), LF = legPts(1, -14, p, v.moving ? 2.8 : 1), hang = o => [[l - .5 + step * o, ty + 8.4], [l + .5 + step * o * 2.4 + sw * .4, ty + 14.2]], reach = [[l + 3.6, ty + 7.2], [l + 9, ty + 7.6 + sw * 1.2]], cut = v.cut.armF, F = cut ? hang(1) : reach, B = cut ? reach : hang(-1);
  const low = Math.max(0, LF[2][1] + JRAD[JFF], LB[2][1] + JRAD[JFB]); return [[0, -14], [l, ty + .8], [l * 1.1 + 1 + sw * .6, ty - 3.8], F[0], F[1], B[0], B[1], LF[1], LF[2], LB[1], LB[2]].map(([x, y]) => [x, y - low]);
}
function wander(e, dt, sp, rate) { // 내키는 대로 걷다가 멈추고, 벽이나 낭떠러지를 만나면 돌아선다
  const a = e.x + (e.wd || 0) * 14, edge = e.wd && (a < 30 || a > G.W - 30 || e.ground && ![4, 20, 36].some(k => tile(a, e.y + k))); if (e.wd && (e.hitWall || edge)) { e.wd = -e.wd; e.wt = rand(2.5, 6); } else if ((e.wt = (e.wt || 0) - dt) <= 0) { const go = Math.random() < .74; e.wt = go ? rand(2.5, 7) : rand(.8, 2.6); e.wd = go ? pickOf([-1, 1]) : 0; }
  if (e.wd) e.face = e.wd; e.vx += ((e.wd || 0) * sp - e.vx) * Math.min(1, dt * 5); e.moving = Math.abs(e.vx) > 2; const o = e.phase; e.phase += Math.abs(e.vx) * dt * rate; if (e.moving && e.ground && Math.floor(o / 3.14) !== Math.floor(e.phase / 3.14)) Snd.zstep(e); move(e, dt);
}
function turned(v) { // 되살아나기 시작한다. 좀비들은 먹기를 멈추고 흩어진다
  Object.assign(v, { tu: 0, kind: 'strider', w: 10, h: 32, vx: 0, vy: 0, phase: 0, wd: 0, wt: 1.2, ground: true, groan: 4, moving: false }); v.eat = Math.max(v.eat, 1);
  for (const z of G.z) { if (z.fd && z.fd.v === v) { const on = z.fd.on && z.fd.k > .3; quit(z); z.up = on ? rand(.4, 1.6) : 0; } z.windup = z.lunge = 0; z.wd = 0; z.wt = rand(.6, 2.4); z.away = 1; }
}
function turnStep(v, dt) {
  const o = v.tu; v.tu += dt; const at = k => o < k && v.tu >= k, q = v.rag.q;
  if (v.tu < .8) { if (Math.random() < dt * 22) { const i = pickOf([JHF, JHB, JFF, JFB, JCROWN, JNECK]); q[i].px += rand(-1, 1) * 1.4; q[i].py += rand(.3, 1.6); } stepRag(v, dt); return; } // 온몸이 떨린다
  if (!v.from) { const h = q[JHIP]; v.from = bonesOf(q.map(p => [(p.x - h.x) * v.face, p.y - h.y])); v.x = h.x; v.y = v.floor; Snd.voice(v, 'alert'); Snd.crack && Snd.crack(v.x); } if (at(1.9)) Snd.voice(v, 'moan'); if (at(2.1) || at(1)) Snd.flesh(v.x);
  if (v.tu < RISE) { v.pose = boneDown(v.tu < 2.1 ? mixBones(v.from, SITUP, (v.tu - .8) / 1) : v.tu < 2.7 ? mixBones(SITUP, CROUCH, (v.tu - 2.1) / .6) : mixBones(CROUCH, bonesOf(undeadPose(v)), (v.tu - 2.7) / .7)); if (Math.random() < dt * 9) part(v.x + rand(-4, 4), v.y - 14, 0, 0, .7, pickOf(['#7d1318', '#b3222a']), 1, 420, true); }
  else { wander(v, dt, 21, .27); v.floor = v.y; v.pose = undeadPose(v); if ((v.groan -= dt) < 0) { v.groan = rand(2.5, 6); Snd.voice(v, pickOf(['idle', 'moan'])); } if (Math.random() < dt * 1.6) part(v.x, v.y - 13, 0, 0, .7, '#7d1318', pickOf([.5, 1]), 420, true); }
  const [H, N, C] = v.pose; v.eye = eyeAt(N[0], N[1] + .4, Math.atan2(C[0] - N[0], N[1] - C[1]));
}
const turnK = () => { const v = G && game.mode === 'dead' && meVic(); return v && v.tu !== undefined ? clamp((v.tu - 1) / 2, 0, 1) : 0; }; // 되살아난 정도. 카메라가 물러나고 화면이 밝아진다

// ---------- 시체인 척하는 좀비 ----------
// z.lie: { near: 알아채는 거리, sly: 지나쳐 등을 보일 때까지 기다린다, t: 일어나기 시작한 뒤의 초(없으면 아직 누워 있다), dur, from, to }. 누운 자세 z.pose는 관절 11개의 자리(발밑 기준)다
const LIENEAR = 5 * 22; // 플레이어를 알아채고 일어나는 거리(5m). 앉아서 다가가면 절반 아래다
const LIES = .073, GETUP = { walker: 2.1, strider: 1.7, runner: 1.2 }; // 누워 있는 좀비의 비율, 일어나는 데 걸리는 초
const PUSHUP = bonesOf([[-2, -8], [10, -13.5], [14.5, -15.5], [8.5, -7.5], [10.5, -1.5], [7, -7.5], [7.5, -1.5], [0, -2.5], [-6, -2], [-3, -2.5], [-9, -2]]); // 엎드린 몸은 두 손으로 바닥을 밀고 일어난다
const resting = z => !!z.lie && z.lie.t === undefined;
const dormant = z => !!z.lie && z.lie.dead > 0; // 물려서 숨졌고 아직 일어나지 않은 몸(raid.js의 perish). dead: 일어나기까지 남은 초
function corpseStep(z, dt) { // 쓰러지는 동안은 관절이 움직이고, 다 쓰러지면 그 자세로 누워 있다. 무엇에도 깨지 않고 때가 되어야 일어난다
  const l = z.lie; Object.assign(z, { vx: 0, vy: 0, awake: false, moving: false, stun: 0, pushed: 0, fall: 0, windup: 0, lunge: 0 }); z.flash = (z.flash || 0) - dt;
  if (l.rag) { const y = z.y; z.rag = l.rag; z.dt = l.fell += dt; stepRag(z, dt); const h = z.rag.q[JHIP]; z.pose = z.rag.q.map(p => [(p.x - h.x) * z.face, p.y - y]); z.x = h.x; z.y = y; if (l.fell > 5 || l.fell > 2.4 && l.rag.still > 20) l.rag = null; z.rag = null; z.dt = undefined; return true; }
  if ((l.tw -= dt) < -.16) l.tw = l.dead < 6 ? rand(.3, 1.1) : 99; // 일어나기 직전에 손끝이 움찔거린다
  if ((l.dead -= dt) > 0) return true; l.dead = 0; z.awake = true; l.rise(z); return false;
}
function layDown(z) { // 진짜 시체와 같은 방법으로 쓰러뜨려 두고 그 자세로 눕힌다
  if (z.crawl) return false; let y = z.y; for (let i = 0; i < 60 && !tile(z.x, y + 1); i++) y++; if (!tile(z.x, y + 1)) return false; z.y = y; z.face = pickOf([-1, 1]); const x = z.x, dir = pickOf([-1, 1]);
  z.dt = 0; z.dieDir = dir; z.rag = makeRag(z, dir, false, 'pistol', {}); Object.assign(z.rag, { twitch: 0, hold: 0, hit: 1 }); for (let i = 0; i < 200; i++) { z.dt += 1 / 60; stepRag(z, 1 / 60); }
  const q = z.rag.q, h = q[JHIP]; z.pose = q.map(p => [(p.x - h.x) * z.face, p.y - y]); z.x = h.x; z.y = y; z.dt = undefined; z.rag = null; const flat = Math.max(...z.pose.map(p => Math.abs(p[1]))) < 15; if (!flat || Math.abs(z.x - x) > 40) { z.x = x; z.pose = null; return false; } // 벽에 걸려 똑바로 눕지 못했다
  for (let i = 0; i < 2; i++) wound(z, 'body', z.y - rand(15, 24), 'pistol', pickOf([-1, 1])); z.lie = { near: LIENEAR, sly: Math.random() < .35, tw: rand(3, 9) }; z.vx = z.vy = 0; z.ground = true; return true;
}
function lieStep(z, dt) { // 플레이어를 눈으로 보거나 건드려야 일어난다. 소리에는 꿈쩍하지 않는다
  if (dormant(z) && corpseStep(z, dt)) return; const p = G.p, l = z.lie, d = Math.abs(p.x - z.x); if (l.wake) z.awake = true; z.vx = z.vy = 0; z.moving = false; for (const k of ['flash', 'cd', 'stun']) z[k] = (z[k] || 0) - dt; if (z.crawl) { z.lie = null; z.fall = 0; z.awake = true; z.sprK = ''; return; } // 다리가 끊기면 그대로 기어온다
  if (l.t === undefined) {
    if ((l.tw -= dt) < -.16) l.tw = rand(4, 10); // 가끔 손끝이 움찔한다. 눈여겨보면 시체가 아닌 것을 안다
    const near = l.near * (p.crouch > .5 ? .45 : 1), past = (p.x - z.x) * p.face > 0; if (!z.awake && Math.abs(p.y - z.y) < 40 && !p.stair && d < near && (!l.sly || past && d > 14 || d < 9) && see(z)) z.awake = true; if (!z.awake) return;
    const flip = z.pose[JNECK][0] > z.pose[JHIP][0], lying = z.pose; z.spr = bake(z.spr, t => drawZombie(t, z, game.time)); Object.assign(l, { t: 0, dur: l.slow || GETUP[z.kind], from: bonesOf(lying), to: bonesOf(z.pose), mid: flip ? PUSHUP : SITUP }); z.pose = lying; Snd.voice(z, 'hear'); if (d < 300) Snd.cloth();
  }
  if (z.pushed > 0) { z.pushed -= dt; l.t = Math.max(.12 * l.dur, l.t - dt * 3.2); } else if (z.stun <= 0) l.t += dt; // 밀치면 도로 주저앉고, 맞으면 멈칫한다
  const k = l.t / l.dur; if (k > .55 && !l.cry) { l.cry = true; Snd.voice(z, 'alert'); }
  z.pose = boneDown(k < .12 ? l.from.map((a, i) => a + Math.sin(l.t * 60 + i * 2) * .05) : k < .52 ? mixBones(l.from, l.mid, (k - .12) / .4) : k < .77 ? mixBones(l.mid, CROUCH, (k - .52) / .25) : mixBones(CROUCH, l.to, (k - .77) / .23)); const [, N, C] = z.pose; z.eye = eyeAt(N[0], N[1] + .4, Math.atan2(C[0] - N[0], N[1] - C[1]));
  if (k >= 1) { z.lie = null; z.sprK = ''; z.awake = true; z.hunt = 8; z.lock = 6; z.cd = .3; z.groan = rand(.8, 1.6); }
}
function lieZone(z, x, y) { const at = i => ({ x: z.x + z.pose[i][0] * z.face, y: z.y + z.pose[i][1] }), n = at(JNECK), h = at(JHIP), c = at(JCROWN); return Math.hypot(x - c.x, y - c.y) < 5 ? 'head' : gapTo(x, y, n, h) < 5.5 ? 'body' : [[JKF, JFF], [JKB, JFB]].some(([a, b]) => gapTo(x, y, h, at(a)) < 3.4 || gapTo(x, y, at(a), at(b)) < 3) ? 'leg' : null; }
function lieAim(z, k) { const [x, y] = k === 0 ? z.pose[JCROWN] : k === 1 ? lerp2(z.pose[JNECK], z.pose[JHIP], .4) : z.pose[JKF]; return { x: z.x + x * z.face, y: z.y + y }; }
const lieOver = (z, x, y) => Math.abs(x - z.x) < 24 && y > z.y - 24 && y < z.y + 8, liePart = (z, x, y) => { let b = 1, m = 1e9; for (const k of [1, 0, 2]) { const a = lieAim(z, k), d = Math.hypot(a.x - x, a.y - y); if (d < m) { m = d; b = k; } } return b; }; // 누운 좀비는 커서를 몸에 올렸을 때만, 커서에서 가까운 부위를 겨눈다
function drawLie(c, z) {
  const l = z.lie, o = z.pose[JHIP], up = l.t !== undefined, tw = !up && l.tw < 0, k = 'lie' + (l.rag ? 'f' + Math.floor(l.fell * 30) : up ? Math.floor(l.t * 30) : tw) + '/' + z.wounds.length + z.hv + Object.keys(z.cut).length; if (z.sprK !== k && Pace.may(z)) { z.sprK = k; Pace.mark(z); const old = z.rag; z.rag = { q: z.pose.map(([x, y], i) => ({ x: z.x + x * z.face, y: z.y + y - (tw && i === JHF ? 1 : 0) })) }; z.spr = Pace.spend(() => bake(z.spr, t => { drawRag(t, z); const at = i => [z.pose[i][0] - o[0], z.pose[i][1] - o[1] - RAGY]; if (l.dead > 0) Raid.sore(t, z, at); if (l.cuff) Raid.strap(t, at(JHF), at(JEF)); })); z.rag = old; }
  stamp(c, z.spr, z.x + o[0] * z.face, z.y + o[1] + RAGY, z.face, 0, z.flash > 0);
}
// ---------- 확인용 장면 ----------// 주소 끝에 #death를 붙여 열면 죽음 장면만 되풀이해 볼 수 있다. 저장된 진행은 건드리지 않는다
const DEMO = { on: /^#death/.test(location.hash), who: 'me' };
function demoStart(who) {
  DEMO.who = who; store.set = () => {}; const ally = who === 'ally'; startStage(STAGES.findIndex(s => s.id === (ally ? 'defend' : 'gate'))); G.name = 0; G.z.length = 0; const p = G.p, y = p.y; mouse.y = 170; mouse.x = 420;
  if (ally) { const d = G.def, a = d.ally; d.t = 1e6; a.hp = 1; a.cd = 1e6; p.x = 455; mouse.x = 90; ['walker', 'runner', 'strider', 'walker'].forEach((k, i) => { const z = addZ(k, a.x + 34 + i * 12, y); z.hard = 1; z.awake = true; }); }
  else { p.x = 700; p.hp = 1; G.cam = p.x - VIEW / 2; [-150, -70, 48, 80, 120, 165, 230, -230].forEach((o, i) => { addZ(['walker', 'strider', 'runner', 'walker', 'walker', 'strider', 'walker', 'walker'][i], p.x + o, y).awake = true; }); }
}
function demoKey(code) { const w = { Digit1: 'me', Digit2: 'ally', Digit3: 'me', KeyT: DEMO.who }[code]; if (w) { if (code !== 'KeyT') DEMO.rise = code === 'Digit3'; demoStart(w); DEMO.fast = !!DEMO.rise; } return !!w; }
function demoHud(c) { R(c, 'rgba(10,12,18,.85)', 0, 0, VW, 22); T(c, '죽음 장면 보기', 10, 15, '#ffcf6b'); T(c, '1 플레이어의 죽음   2 동료의 죽음   3 좀비가 되는 장면   T 다시', 630, 15, '#fff', 11, 'right'); }
