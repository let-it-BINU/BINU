// 게임 본체: 입력, 물리, 좀비, 사격 판정, 화면
const PY = 290, GH = 360, GRAV = 900, ZOOM = PY / VH, VIEW = VW / ZOOM; // PY: 상태 UI가 시작되는 높이. 게임 화면은 그 위를 채우도록 ZOOM배로 키우고, 가로로는 VIEW만큼 보인다
const cv = document.getElementById('game'); if (matchMedia('(pointer:coarse) and (hover:none)').matches) { cv.width = 1920; cv.height = 1080; } /* 스마트폰은 그릴 점을 줄인다 */ const cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false; cx.scale(cv.width / VW, cv.width / VW);
let wc = mk(VW, VH), lc = mk(VW / 2, VH / 2); // 멀리 볼 때는 sim.js가 큰 것으로 잠시 바꿔 끼운다
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rand = (a, b) => a + Math.random() * (b - a), pickOf = a => a[Math.random() * a.length | 0];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('chamber.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('chamber.' + k, JSON.stringify(v)); } catch { /* 저장 불가 */ } } };
{ // 한동안 따로 있던 M249 Para(m249p)를 고른 저장을, 짧은 총열과 접이식 개머리판, 천 탄낭을 단 M249로 바꾼다
  const OLD = 'm249p', KIT = ['barrel.short', 'stock.para', 'mag.soft'], fit = m => { const { mag, ...o } = m || {}; return { stock: 'para', ...o, barrel: 'short', ...(mag === 'ext' ? {} : { mag: 'soft' }) }; }, uniq = l => l.filter((v, i) => typeof v !== 'string' || l.indexOf(v) === i);
  const turn = v => {
    if (v === OLD) return 'm249'; if (Array.isArray(v)) { let one = false; return uniq(v.map(turn)).filter(q => !(q && q.type === 'm249' && q.mags) || !one && (one = true)); } if (!v || typeof v !== 'object') return v;
    const o = {}, was = v.type === OLD || v.gun === OLD; for (const k in v) if (k !== OLD) o[k] = turn(v[k]); if (Array.isArray(v[OLD])) o.m249 = uniq([...(v.m249 || []), ...v[OLD].filter(k => k !== 'mag.ext'), ...KIT]); else if (OLD in v && !('m249' in v)) o.m249 = fit(v[OLD]); if (was && (v.mods || v.type === OLD)) { o.mods = fit(v.mods); if (Array.isArray(v.own)) o.own = uniq([...v.own.filter(k => k !== 'mag.ext'), ...KIT]); } return o;
  };
  try { const keys = Object.keys(localStorage).filter(k => k.startsWith('chamber.') && (localStorage.getItem(k) || '').includes(`"${OLD}"`)), had = keys.length > 0, pick = store.get('raid', []), parts = store.get('raidmods', {}) || {}; for (const k of keys) { const v = JSON.parse(localStorage.getItem(k)); if (Array.isArray(v.guns) && v.guns.includes(OLD) && v.parts && v.mods) { v.parts[OLD] = v.parts[OLD] || []; v.mods[OLD] = v.mods[OLD] || {}; } /* 캠페인 */ localStorage.setItem(k, JSON.stringify(turn(v))); } if (had && Array.isArray(pick) && pick.includes(OLD) && !parts[OLD] && !parts.m249) store.set('raidmods', { ...parts, m249: fit() }); } catch { /* 읽을 수 없는 저장은 그대로 둔다 */ }
}
const ZST = { walker: { hp: 110, sp: 24, dmg: 14, w: 10, h: 34 }, strider: { hp: 100, sp: 50, dmg: 13, w: 10, h: 34 }, runner: { hp: 70, sp: 104, dmg: 10, w: 10, h: 32 } }, BITE = 20; // 느리게 걷기, 조금 빠르게 걷기, 뛰기. dmg: 격리거점 방어의 거점, 바리케이드, 기관총 사수가 받는 피해 / BITE: 플레이어와 구조대 동료가 좀비에게 한 번 공격받을 때의 피해. 체력이 100이라 다섯 번이면 죽는다
const keys = {}, mouse = { x: 400, y: 150, l: false, r: false, lp: false };
const game = { mode: 'title', sel: 0, time: 0, hints: store.get('hints', true), ready: store.get('ready', 0), save: store.get('save', null), best: store.get('best', {}), mode2: '' };
const RAIN = Array.from({ length: 90 }, () => [rand(0, 700), rand(0, 230), rand(430, 620)]);
if (game.save) { const k = STAGES.findIndex(q => q.id === game.save.id); if (k >= 0) game.save.stage = k; else if (!game.save.id && game.save.stage > 0) game.save.stage++; } // 인트로가 끼어들기 전의 저장은 번호가 하나 밀린다
let G = null; // 진행 중인 스테이지

// ---------- 스테이지 시작 / 저장 ----------
const gunFrom = o => { const g = makeGun(o.type, { cyl: o.cyl, rot: o.rot, mags: [...(o.mags || [])], loose: o.loose, tube: o.tube || 0, mag: o.mag ? { ...o.mag } : null, mode: o.mode, chamber: o.chamber || null, alt: o.alt, mods: o.mods, own: o.own }); g.slot = o.slot; g.cocked = !!o.cocked; g.locked = !!o.locked; g.slide = g.locked ? 1 : 0; g.cycled = g.locked; if (g.d.belt) { g.ready(g.locked); if (g.locked && o.mode) g.mode = o.mode; } g.on = (e, d) => gunEvent(g, e, d); return g; };
const gunSave = g => ({ type: g.type, slot: g.slot, mags: [...(g.swapOld === null ? [] : [g.swapOld]), ...(g.inv.hand ? [g.inv.hand.n] : []), ...g.inv.mags], loose: g.inv.loose, tube: g.tube, ...(g.d.rev ? { cyl: [...g.cyl], rot: g.rot } : {}), mag: g.d.rev ? { n: g.mag.n, seated: true } : g.mag || (g.peek && { n: g.peek.n, seated: true }), mode: g.mode, chamber: g.jam ? null : g.chamber, cocked: g.cocked, locked: g.locked, alt: g.alt && !g.nvAlt, mods: { ...g.mods }, own: [...g.own] });

function startStage(i, save, ds) { // ds: 격리거점 방어의 저장
  Intro.stage(); Day.off(); const st = STAGES[i], b = st.build(), list = (save || ds ? (save || ds).guns : Intro.on ? Intro.guns() : st.guns()).map(q => Intro.on ? gunFrom(q) : lampUp(gunFrom(q), st)), { guns, stash } = dealGuns(list);
  Rain.begin(b.raid ? !b.raid.city && b.raid.opt.rain : st.arena && Camp.on && Camp.rains(true)); G = { i, st, b, guns, stash, gi: 0, W: b.w * TS, H: b.rows * TS, camY: 0, img: paintStage(st, b), sky: b.raid ? Day.skies(b.raid.opt.time, Rain.on) : st.look ? null : sky(st.theme, 1500).canvas, cam: 0, shake: 0, z: [], folk: [], vics: [], corpses: [], items: [], parts: [], cases: [], tracers: [], flashes: [], gibs: [], pools: [], drips: [], msgs: '', msgT: 0, hintT: 0, hint: '', t: 0, cp: -1, hold: null, lesson: 0, forceI: 0,
    stat: save || ds ? { ...(save || ds).stat } : { shots: 0, hits: 0, heads: 0, kills: 0, jams: 0, time: 0, deaths: 0 }, name: 3,
    p: { x: 48, y: b.floor || 13 * TS, stair: null, vx: 0, vy: 0, w: 10, h: 32, hp: 100, st: 100, up: 100, upWait: 0, one: 0, mem: {}, tired: false, tgt: null, part: 0, shove: 0, shoveCd: 0, burst: 0, burstT: 0, face: 1, aim: 0, rec: 0, phase: 0, amp: 0, crouch: 0, ground: true, inv: 0, sprint: false, safeX: 48, drop: 0, hurt: 0, focus: 0, hip: 0, point: 0, rdy: game.ready, alt: 0, load: 0, sw: 0, lean: 0, v: { x: 0, y: 0, r: 0, vx: 0, vy: 0, vr: 0, aim: 0 } } }; // v: 총의 용수철 움직임(뒤로 밀림, 위아래, 회전). 보이는 것만 바꾸고 명중률에는 영향이 없다 // alt: 자세가 바뀐 정도 / load: 산탄총을 뒤집어 어깨에 받친 정도 / sw: 자세를 바꾸는 동작의 남은 시간
  Nade.give(); Nvg.give(); let zs = b.z, its = b.items; if (!b.raid && !st.arena && st.id !== 'range') zs = zs.flatMap((z, i) => { const d = [26, -26, 40, -40, 14].find(d => !solid(z.x + d, z.y - 6) && !solid(z.x + d, z.y - 30) && tile(z.x + d, z.y + 4) && !solid(z.x + d / 2, z.y - 6)); return i / 2 % 1 < HORDE - 1 && d ? [z, { ...z, x: z.x + d }] : [z]; }); // 놓인 좀비 둘에 하나 꼴로 곁에 하나를 더 세운다
  if (save && b.cps[save.cp]) { // 체크포인트가 없어진 스테이지는 총만 이어받고 처음부터
    G.cp = save.cp; const X = b.cps[save.cp].x; b.cps.forEach((c, k) => c.on = k <= save.cp); G.p.x = G.p.safeX = X - 20; G.p.hp = Math.max(60, save.hp);
    zs = zs.filter(z => z.x > X + 40); its = its.filter(t => t.x > X - 10 && !GUNS[t.type]); b.barrels = b.barrels.filter(t => t.x > X);
    b.boards.filter(k => k.x * TS < X).forEach(k => breakBoard(k, true)); b.boards = b.boards.filter(k => k.x * TS > X); G.gi = Math.max(0, guns.indexOf(list[save.gi || 0]));
  }
  if (!save && st.id !== 'range') { G.gi = Math.max(0, guns.findIndex(g => g.d.slot === 'long')); G.p.alt = cur().alt ? 1 : 0; } // 장총이 있으면 장총을 들고 시작한다. 사격장은 권총 훈련부터라 권총을 든다
  zs.forEach(z => { const q = addZ(z.kind, z.x, z.y); if (!b.raid && !st.arena && st.id !== 'range' && Math.random() < LIES) layDown(q); }); its.forEach(t => G.items.push({ ...t, vy: 0 })); if (b.raid) Raid.begin(b);
  for (const g of list) g.noJam = st.id === 'range';
  G.cam = clamp(G.p.x - 230, 0, G.W - VIEW); G.camY = camYTo(); game.mode = 'play'; if (st.arena) defStart(ds); else if (st.id !== 'range') for (const g of [...G.stash]) dropGun(g); canvasFocus(); /* 장총을 두 자루 지닌 예전 저장은 한 자루를 발밑에 내려놓는다 */
}
const camYTo = () => { const y = clamp(G.p.y - 176, 0, G.H - VH), a = G.raid && G.raid.air; if (!a || Math.abs(G.p.y - a.y) > 2) return y; const k = 1 - ease(clamp((Math.abs(G.p.x - a.x) - 220) / 200, 0, 1)); return y + (Math.min(y, a.y - 190) - y) * k; }; // 옥상의 헬기 가까이에서는 헬기가 다 보이게 화면을 조금 올린다
// ---------- 계단 ----------
// 한 층을 두 번에 나누어 오른다. leg 1: 오른쪽 위 층계참까지, leg 2: 층계참에서 왼쪽 위 다음 층까지. n은 아래층의 번호(0부터)
function moveDir() { // 걷는 방향. 계단에서는 W와 S만으로도 오르내린다
  if (Grab.on()) return 0; const p = G.p, h = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0), up = keys.KeyW || keys.ArrowUp, dn = keys.KeyS || keys.ArrowDown; if (h || !up && !dn) return h;
  if (p.stair) return ((p.stair.leg === 1) === !!up ? 1 : -1) * Math.sign(p.stair.st.x1 - p.stair.st.x0); const q = p.near; return q && (up ? q.up : q.dn) && Math.abs(q.st.x0 - p.x) > 2 ? Math.sign(q.st.x0 - p.x) : 0;
}
function stairs() { // 계단 앞에 있는지 보고, W나 S를 누르고 있으면 계단에 올라선다
  const p = G.p; p.near = null; if (Grab.on() || !G.b.stairs || p.stair || !p.ground) return; const st = G.b.stairs.find(q => { if (Math.abs(q.x0 - p.x) >= 40) return false; const n = q.f.indexOf(p.y); return n >= (q.lo || 0) && n <= (q.hi ?? q.f.length - 1); }); if (!st) return; /* 그 층까지 오는 계단만. 에스컬레이터는 옥상과 지하 2층에 닿지 않는다 */ const n = st.f.indexOf(p.y); p.near = { st, n, up: n < (st.hi ?? st.f.length - 1), dn: n > (st.lo || 0) };
  if (Math.abs(st.x0 - p.x) > 3) return; const up = keys.KeyW || keys.ArrowUp, dn = keys.KeyS || keys.ArrowDown; if (up && p.near.up) p.stair = { st, n, leg: 1 }; else if (dn && p.near.dn) p.stair = { st, n: n - 1, leg: 2 }; if (p.stair) { p.near = null; p.x = st.x0 + .5 * Math.sign(st.x1 - st.x0); }
}
function climb(dt) {
  const p = G.p, q = p.stair, { x0, x1, x2, f } = q.st, d = Math.sign(x1 - x0), L1 = (x1 - x0) * d, L2 = (x2 - x0) * d, mid = (L1 + L2) / 2, ou = (p.x - x0) * d, u = Math.min(ou + p.vx * dt * d * (q.st.k || 1), L2 - 8); p.x = x0 + u * d; /* u: 계단 앞에서 오르는 쪽으로 간 거리. 왼쪽으로 오르는 계단도 같다 */ p.vy = 0; p.ground = true; p.hitWall = false;
  if (ou < mid && u >= mid) q.leg = 3 - q.leg; else if (u >= L1) { if (keys.KeyW || keys.ArrowUp) q.leg = 2; else if (keys.KeyS || keys.ArrowDown) q.leg = 1; } // 층계참을 돌면 다음 계단으로 이어진다
  const F = f[q.n], T2 = f[q.n + 1], M = (F + T2) / 2, k = clamp(u / L1, 0, 1); p.y = q.leg === 1 ? F + (M - F) * k : T2 + (M - T2) * k; if (u <= 0) { p.y = q.leg === 1 ? F : T2; p.stair = null; }
}
function checkpoint(k) {
  G.cp = k; G.b.cps[k].on = true; game.save = { stage: G.i, id: G.st.id, cp: k, gi: G.gi, hp: Math.round(G.p.hp), guns: owned().map(gunSave), stat: G.stat }; game.save = JSON.parse(JSON.stringify(game.save)); store.set('save', game.save); say('체크포인트 저장됨'); Snd.save();
}
function retry() { const d = G.stat.deaths + 1, s = game.save && game.save.stage === G.i ? game.save : null; if (s) { s.stat.deaths = d; store.set('save', s); } startStage(G.i, s); G.stat.deaths = d; }
const BAG = {}, draw1 = (key, list) => { const b = BAG[key] && BAG[key].length ? BAG[key] : BAG[key] = [...list].sort(() => Math.random() - .5); return b.pop(); }; // 섞어 둔 것을 하나씩 꺼내 같은 것이 몰리지 않게 한다
const MAIM = { arm: .16, crawl: .05 }, MAIMED = { arm: [['armF'], ['armB'], ['armF', 'armB']], crawl: [['legF', 'legB'], ['legF'], ['legB']] }; // 처음부터 팔이나 다리가 없는 좀비의 비율과 종류
function maim(z, cuts) { // 오래전에 잃은 팔다리. 다리가 없으면 기어온다
  for (const q of cuts) { z.cut[q] = Math.random() < .5 ? 'low' : true; if (q[0] === 'a') z.dmg *= .85; }
  if (z.cut.legF || z.cut.legB) { z.crawl = z.born = true; z.h = 14; z.hp = z.max = z.max * .8; if (Math.random() < .2) z.cut[pickOf(['armF', 'armB'])] = 'low'; } return z;
}
function addZ(kind, x, y) { const s = ZST[kind], z = { kind, x, y, vx: 0, vy: 0, ...s, max: s.hp, hurt: {}, cut: {}, wounds: [], headGone: 0, look: Math.random() * ZCOMMON | 0, seed: Math.random() * 9, face: -1, phase: Math.random() * 6, awake: false, stun: 0, pushed: 0, windup: 0, lunge: 0, cd: 0, flash: 0, groan: rand(1, 8), sp: s.sp * rand(.85, 1.15), mv: draw1(kind, MOVES[kind].map((_, i) => i)) }, r = G.st.id === 'range' ? 1 : Math.random(); if (G.st.id !== 'range' && Math.random() < UNIFORM) uniform(z); else if (kind !== 'runner' && Math.random() < FAT.p) fatten(z); if (r < MAIM.crawl) maim(z, draw1('crawl', MAIMED.crawl)); else if (r < MAIM.crawl + MAIM.arm) maim(z, draw1('arm', MAIMED.arm)); G.z.push(z); return z; }
function say(s) { G.msg = s; G.msgT = 2.2; }
const cur = () => G.guns[G.gi];
const tile = (px, py) => { const x = Math.floor(px / TS), y = Math.floor(py / TS); return x < 0 || x >= G.b.w ? 1 : y < 0 ? 0 : y >= G.b.rows ? 0 : G.b.t[y * G.b.w + x]; };
const solid = (x, y) => { const v = tile(x, y); return v === 1 || v === 3; };

// ---------- 물리 ----------
function move(e, dt) {
  const hw = e.w / 2; e.hitWall = false;
  let nx = e.x + e.vx * dt; const dir = Math.sign(e.vx);
  if (dir) { let hit = false; for (let h = 1; h < e.h; h += 7) if (solid(nx + dir * hw, e.y - h)) hit = true; if (solid(nx + dir * hw, e.y - e.h + 1)) hit = true; if (hit) { nx = e.x; e.hitWall = true; e.vx = 0; } }
  { const l = G.b.rims ? G.b.rims.find(v => nx > v && e.x <= v + 1) : G.b.rim; if (l && nx > l && e.x <= l + 1 && e.y < G.b.floor - 4) { nx = l; e.hitWall = true; e.vx = 0; } } // 외부 계단의 발코니 끝. 떨어지지 않는다
  e.x = nx; e.vy = Math.min(520, e.vy + GRAV * dt);
  let ny = e.y + e.vy * dt; const was = e.ground; e.ground = false;
  if (e.vy >= 0) {
    for (const ox of [-hw + 1, 0, hw - 1]) { const v = tile(e.x + ox, ny), top = Math.floor(ny / TS) * TS; if ((v === 1 || v === 3 || (v === 2 && !(e.drop > 0) && e.y <= top + 1)) && ny >= top) { if (e.y <= top + 8) { ny = top; e.ground = true; } } }
    if (e.ground) { if (!was && e.vy > 260) e.landed = true; e.vy = 0; }
  } else if (solid(e.x - hw + 1, ny - e.h) || solid(e.x + hw - 1, ny - e.h)) { e.vy = 0; ny = e.y; }
  e.y = ny; if (e.drop > 0) e.drop -= dt;
}

// ---------- 보이는 움직임 ----------
// 총이 충격을 받으면 용수철처럼 밀렸다가 살짝 지나쳐 제자리로 온다
const bump = (x, y = 0, r = 0) => { const v = G.p.v; v.vx += x; v.vy += y; v.vr += r; };
function motion(dt, dir) {
  const p = G.p, v = p.v, da = clamp(p.aim - v.aim, -.08, .08); v.aim = p.aim; v.vy += da * p.face * 60; // 조준을 옮기면 총이 조금 늦게 따라온다
  for (const [a, b, k, c] of [['x', 'vx', 520, 27], ['y', 'vy', 460, 24], ['r', 'vr', 430, 23]]) { v[b] += (-k * v[a] - c * v[b]) * dt; v[a] += v[b] * dt; if (Math.abs(v[a]) < .01 && Math.abs(v[b]) < .2) v[a] = v[b] = 0; } // 다 가라앉으면 멎는다
  const run = Math.abs(p.vx) > 8 ? Math.sign(p.vx) * p.face : 0, want = (p.sprint ? formOf(cur()) === 'pistol' ? 4.5 : 3.5 : p.crouch > .5 ? 2 : run * (p.focus > .5 ? .5 : 1.2)) + (p.sprint ? 0 : p.hip * 1.2) - p.hurt * 3.5; p.lean += (want - p.lean) * Math.min(1, dt * 11); // 달리면 앞으로, 뒷걸음이면 뒤로 기운다
}
const BUMP = { magIn: [0, -95, -.5], magOut: [0, 45, .25], tap: [0, -110, -.7], back: [70, 0, -.3], fwd: [-75, 0, .5], lock: [40, 0, -.3], slap: [-35, 130, .8], shellIn: [0, -60, -.4], dual: [0, -50, 0] };
// ---------- 총에서 일어난 일 ----------
function gunEvent(g, e, d) {
  const p = G.p, live = g === cur(); if (!live) return; const t = g.type; if (BUMP[e]) bump(...BUMP[e]);
  if (e === 'fire') fire(g);
  else if (e === 'eject') ejectCase(g, d);
  else if (e === 'dry') { if (d !== 'spent' && d !== 'empty' && d !== 'live' && d !== 'dud') Snd.trig(t); G.hint = g.hint(); G.hintT = 3.2; if (d === 'safe' && !game.hints) say('안전장치가 걸려 있다'); }
  else if (e === 'cylOpen') { Snd.rev(e); bump(20, 40, .3); } else if (e === 'cylShut') { Snd.rev(e); bump(-40, -60, -.5); if (g.left && G.loaded) G.revved = true; } else if (e === 'squeeze') Snd.rev(e); else if (e === 'cocked' || e === 'dump' || e === 'decock') { Snd.rev(e); if (e === 'cocked') bump(0, 12, -.12); else if (e !== 'decock') bump(0, e === 'dump' ? 60 : -70, .3); }
  else if (e === 'fill' && g.d.rev) { Snd.rev('one'); G.loaded = true; bump(0, 14, .1); }
  else if (e === 'jam') { G.stat.jams++; G.hint = g.hint(); G.hintT = 4; if (d !== 'dud') Snd.stuck(t); }
  else if (e === 'sear') { if (d === undefined && G.p.burst < .5) bump(-22, 0, .22); } // 첫 발은 무거운 노리쇠가 전진하며 총이 앞으로 쏠린다
  else if (e === 'slam') { Snd.slam(t); bump(-45, 0, .35); } else if (e === 'caught') Snd.caught(t); else if (e === 'lidUp') { Snd.lidUp(t); bump(0, 25, .3); } else if (e === 'lidDown') { Snd.lidDown(t); bump(0, 110, .6); G.loadedBelt = true; } else if (e === 'boxOn') { Snd.boxOn(t); bump(0, -70, -.4); }
  else if (e === 'barred') { say(g.d.thumb ? '안전장치가 슬라이드를 잠그고 있다. B로 풀어라' : '안전 레버가 노리쇠를 막고 있다. B로 풀어라'); G.hint = g.hint(); G.hintT = 3; Snd.trig(t); }
  else if (e === 'stuck') { say('탄이 엉켜 꿈쩍도 않는다'); G.hint = g.hint(); G.hintT = 3; Snd.stuck(t); }
  else if (e === 'skip') { G.stat.jams++; say(g.semi ? '산탄이 올라오지 않았다. Q로 노리쇠를 당겨라' : '산탄이 올라오지 않았다. 다시 펌프질해라'); Snd.stuck(t); }
  else if (e === 'cleared') { G.cleared = (G.cleared || 0) + 1; say('고장 해결'); }
  else if (e === 'msg') say(d);
  else if (e === 'sealHit') { Snd.seal(t, d); G.shake = Math.max(G.shake, 1.2); } else if (e === 'sealed') { G.sealed = true; say('약실 완전 폐쇄'); }
  else if (e === 'magIn') { Snd.magIn(t, d); if (d) { say('딸깍 소리가 이상하다'); } }
  else if (e === 'dropMag') { drop(MAGITEM[g.kin] || 'dmag9', p.x + p.face * 5, p.y - 16, d, rand(-20, 20), -40); }
  else if (e === 'bump') { Snd.bump(t); drop(MAGITEM[g.kin], p.x + p.face * 11, p.y - 20, d, p.face * rand(75, 110), -70); G.items[G.items.length - 1].spin = 1; bump(70, -30, -1.1); G.shake = Math.max(G.shake, 1.4); } else if (e === 'bumped') { G.tacked = G.bumped = true; bump(-20, -45, .5); }
  else if (e === 'shellIn') Snd.shell(); else if (e === 'back') Snd.back(t); else if (e === 'fwd') { /* 소리는 앞으로 나가기 시작할 때 낸다: gunSound */ } else if (e === 'pull') Snd.pull(t); else if (e === 'stow') Snd.draw(t); else if (e === 'tac') { G.tacked = true; say('전술 재장전'); } else if (e === 'swap') { G.swapped = true; Snd.draw(t); } else if (e === 'peek') { G.peeked = true; Snd.cloth(); } else if (e === 'ported') G.ported = true; else if (e === 'dual') G.dualed = true; else if (e === 'slap') { G.slapped = true; Snd.slap(t); G.shake = Math.max(G.shake, 1.6); } else if (Snd[e]) Snd[e](t);
}
function gunSound(g) { // 이벤트가 없는 작동음: 손동작의 시작, 노리쇠의 전진, 약실 확인, 방아쇠가 돌아오는 소리
  const t = g.type, s = G.snd = G.snd && G.snd.g === g ? G.snd : { g, act: g.act, mot: g.mot, chk: g.checking, ads: false, trig: 0 };
  if (g.act !== s.act) { if (s.slide) s.slide.stop(.03); s.act = g.act; s.slide = g.act ? Snd.act(g.act.name, g.act.dur, t) : null; }
  if (g.mot !== s.mot) { s.mot = g.mot; if (g.mot === 'fwd' && !g.gas) Snd.fwd(t, g.d.fwd); }
  if (g.checking !== s.chk) { s.chk = g.checking; Snd.check(t); }
  const a = aiming(); if (a !== s.ads) { s.ads = a; Snd.ads(t); } if (s.trig && !mouse.l) Snd.trig(t); s.trig = mouse.l;
}
function drop(type, x, y, n, vx = 0, vy = 0) { G.items.push({ type, x, y, n, vx, vy, age: 0 }); }
function ejectCase(g, kind) {
  const p = G.p, a = p.aim, x = p.x + Math.cos(a) * 12, y = p.y - 24 + p.crouch * 6 + p.hip * 8; if (g.d.rev) { G.cases.push({ x: x + rand(-2, 2), y: y + rand(2, 6), vx: rand(-25, 25), vy: rand(-20, 40), r: Math.random() * 6, t: 0, type: 'pistol', cal: GUNS[g.type].ammo, dud: kind === 'dud' }); if (G.cases.length > 90) G.cases.shift(); return; } // 리볼버는 탄피를 발밑으로 한꺼번에 쏟는다
  if (kind === 'live') return drop({ pistol: 'r9', mp5: 'r9', rifle: 'r5', mk14: 'r7', ak74: 'r4', m249: 'r5', shotgun: 'rs' }[g.fam], x, y, 1, -p.face * rand(20, 60), -120);
  G.cases.push({ x, y, vx: -p.face * rand(30, 90), vy: rand(-190, -120), r: Math.random() * 6, t: 0, type: g.fam === 'mp5' ? 'pistol' : g.fam === 'm249' ? 'rifle' : g.fam, cal: GUNS[g.type].ammo, dud: kind === 'dud' }); if (g.d.belt) G.cases.push({ x: x + 1, y: y + 3, vx: -p.face * rand(10, 50), vy: rand(-70, -20), r: Math.random() * 6, t: 0, type: 'link', cal: 'link' }); // 탄띠의 링크도 따로 떨어진다
  if (G.cases.length > 90) G.cases.shift();
}
// ---------- 명중률 ----------
// 탄은 조준선에서 위아래로 spreadOf 라디안까지 벗어난다. 가운데가 가장 잘 나온다
// mp5는 SMG 공통의 값이다(새 SMG도 fam을 'mp5'로 둔다). 반동과 퍼짐은 모두 소총의 0.7배쯤으로, 늘 소총보다 적어야 한다
const formOf = g => g.d.clip && g.fam !== 'pistol' ? 'rifle' : ({ revolver: 'pistol', mk14: 'rifle', ak74: 'rifle', m249: 'rifle' })[g.fam] || g.fam; // 드는 자세의 갈래. 리볼버는 글록과 똑같이 든다
const HIP = { m249: .185, ak74: .165, mk14: .18, mp5: .11, pistol: .17, rifle: .16, shotgun: .025 };                                 // 총을 다 들어 올리기 전에 더 퍼지는 각도
const BURST = { m249: [.2, .62, .26], ak74: [.34, 1.2, .24], mk14: [.7, 2.6, .3], mp5: [.25, .9, .24], pistol: [.6, 1.8, .3], rifle: [.35, 1.3, .24], shotgun: [.6, .6, .7] }; // [기본, 정조준에서 연속 한 발마다 퍼짐이 늘어나는 비율, 쏘고 나서 회복이 시작될 때까지의 초]
const WEAK = .5; // 상체 스태미나가 바닥난 뒤(30까지 회복할 때까지)의 명중률 배율. 조준은 그대로 할 수 있다
for (const q of [HIP, BURST]) q.revolver = q.pistol;
const RECOVER = 3; // 회복이 시작된 뒤 1초에 몇 발분의 퍼짐이 사라지는지. 작을수록 천천히 회복한다
const CLIMB = .3; // 반동으로 들린 총구가 탄도에 반영되는 비율. 나머지는 눈에 보이는 움직임이다
const spreadOf = g => { // 명중률은 퍼짐에 반비례하고, 퍼짐은 연속으로 쏜 발수에 비례해 커진다
  const p = G.p, q = g.fx, f = clamp(p.focus, 0, 1), base = g.d.spread + HIP[g.fam] * (1 - f) + Math.min(1, Math.abs(p.vx) / 90) * .06 + (p.ground ? 0 : .1), far = p.ax === undefined ? 0 : clamp((Math.hypot(p.ax - p.x, p.ay - p.y + 23) - 50) / 230, 0, 1);
  return (g.d.aim || 1) * ((base * (1 - f * .5) * (p.crouch > .5 ? .75 : 1) * (1 + (BURST[g.fam][0] * (1 - f) + BURST[g.fam][1] * f) * p.burst * g.stance.burst * q.burst) + g.stance.spread + ONEHAND[g.fam] * p.one) * q.spread * (1 - (1 - q.fall) * far * (.4 + .6 * f)) + (p.tgt && !p.tgt.barrel ? PARTS[g.fam][partOf()] * (1 - (1 - q.fall) * far) : 0)) * (g.alt ? 1 - (1 - q.active) * f : 1);
}; // far: 멀수록 1에 가깝다. 조준경은 먼 적을 조준할 때 가장 크게 돕는다. 머리는 작고 잘 움직여서 가슴보다 더 퍼지고, 멀수록 차이가 벌어진다
// 지향사격: 가늠자를 보지 않고 허리에서 커서 쪽으로 쏜다. 5m 안의 적은 거의 맞지만, 그 밖에서는 탄이 어디로 갈지 알 수 없다
const METER = 22, SURE = 5 * METER, POINT = { m249: .11, ak74: .1, mk14: .12, mp5: .07, pistol: .11, rifle: .1, shotgun: .07 }, WILD = .42; // 1m의 길이(사람 키 38칸), 믿을 수 있는 거리, 그 안에서의 퍼짐, 밖에서 더해지는 퍼짐
const hipping = () => !aiming() && G.p.hip > .5, hipY = () => G.p.y - 15.8 + G.p.crouch * 5.3;
function hipDist() { // 총구가 향한 선 위에 있는 가장 가까운 표적까지의 거리. 없으면 커서까지의 거리
  const p = G.p, oy = hipY(), sl = Math.tan(p.aim), near = [...G.z, ...G.folk, ...G.b.targets.filter(t => !(t.down > 0)), ...G.b.barrels].filter(t => { const dx = t.x - p.x, y = oy + sl * dx; return dx * p.face > 0 && y < t.y + 10 && y > t.y - (t.crawl || t.lie ? 24 : 46); }).map(t => Math.abs(t.x - p.x));
  return near.length ? Math.min(...near) : Math.max(SURE, Math.abs(p.ax - p.x));
}
const hipSpread = (g, d) => { const p = G.p; return (g.d.aim || 1) * g.fx.spread * ((POINT[g.fam] + Math.min(1, Math.abs(p.vx) / 90) * .03 + ONEHAND[g.fam] * p.one * .6) * (p.crouch > .5 ? .85 : 1) * (1 + p.burst * .12 * g.stance.burst * g.fx.burst) * (p.tired ? 1 / WEAK : 1) + clamp((d - SURE) / 70, 0, 1) * WILD); };
const PARTS = { m249: [.066, .038, .042], ak74: [.061, .036, .04], mk14: [.058, .034, .038], mp5: [.042, .025, .028], pistol: [.085, .055, .06], rifle: [.06, .036, .04], shotgun: [.04, .015, .02] }; // [머리, 가슴, 다리]를 겨눌 때 늘 더해지는 퍼짐
const REACH = { m249: 360, ak74: 360, mk14: 360, mp5: 360, pistol: 360, rifle: 360, shotgun: 360 }, FADE = 300, SHOTLEN = 310; // 자동 조준이 닿는 거리(화면 안에서만), 산탄의 힘이 빠지는 거리, 산탄이 날아가는 거리(예전의 절반)
const ONEHAND = { m249: .12, ak74: .092, mk14: .11, mp5: .063, pistol: .07, rifle: .09, shotgun: .08 }; // 왼손이 총에서 떨어져 있을 때 더 퍼지는 각도
for (const q of [POINT, PARTS, REACH, ONEHAND]) q.revolver = q.pistol; // 리볼버의 몸놀림은 권총과 같다
const aimLine = p => Math.max(1, Math.hypot(p.ax - p.x, p.ay - (p.y - 23 + p.crouch * 6)));
function aimBox(p, t) { // 조준점에서 겨눈 부위의 위끝과 아래끝까지의 길이
  const k = partOf(), h = t.y - p.ay; return !Setup.auto && !t.folk && !t.crawl && !resting(t) ? [Math.max(0, 37 - h), k ? h : Math.max(0, h - 27)] : resting(t) ? [5, 5] : t.crawl ? [16 - (t.y - p.ay), t.y - p.ay] : k === 0 ? [5, 5] : t.folk && t.up < .5 ? k === 1 ? [6, 9] : [4, 6] : k === 1 ? [13, 23] : [6, 7];
}
function hitChance(g) { // 지금 쏘면 겨눈 부위에 맞을 확률 (산탄은 맞는 알갱이의 비율)
  const p = G.p, t = p.tgt; if (!t || t.barrel) return null;
  const d = aimLine(p), [up, dn] = aimBox(p, t);
  const cdf = v => v <= -1 ? 0 : v >= 1 ? 1 : v < 0 ? (1 + v) ** 2 / 2 : 1 - (1 - v) ** 2 / 2, sp = spreadOf(g), c = p.rec * CLIMB; return (cdf((up / d - c) / sp) - cdf((-dn / d - c) / sp)) * (p.tired ? WEAK : 1);
}
const IRONKEEP = .8; // 철제 문(현관문, 비상문, 병원의 부서 문)을 뚫은 탄에 남는 위력. 나무 문은 그대로 뚫는다
const DOORMAX = { '': [2, 1], hp: [1, 0], ap: [3, 2] }; // 탄종마다 한 발이 뚫을 수 있는 [나무 문, 철제 문]의 수. 섞이면 몫을 더해 1까지(보통탄은 나무 한 장을 뚫으면 철문은 못 뚫는다)
function pierceDoor(x, y, seen, dir, fam, kind = '') { // 닫힌 문을 맞았다. 뚫으면 남는 위력의 비율, 막히면 -1, 문이 아니면 0. seen: 이 탄이 이미 뚫은 것
  const tx = Math.floor(x / TS), d = G.b.doors.find(d => !d.open && d.x === tx && y < d.y && y > d.y - 80); if (!d) return 0; if (seen.has(d)) return 1; seen.add(d); d.sh = .1; const max = DOORMAX[kind][d.front ? 1 : 0], cost = max ? 1 / max : 9, pass = (seen.cost || 0) + cost < 1.001; seen.cost = (seen.cost || 0) + cost;
  (d.front ? Snd.ping : Snd.wood)(x); for (let i = 0; i < 7; i++) { const far = pass && i > 2; part(x + (far ? dir * 8 : -dir * 2), y + rand(-2, 2), dir * (far ? rand(40, 190) : -rand(10, 60)), rand(-90, 20), rand(.25, .55), d.front ? pickOf(['#ffd98c', '#dfe3e6']) : pickOf(['#a8763e', '#7b5128', '#c99a58']), pickOf([1, 2]), 420); } // 들어간 쪽에 조금, 뚫고 나간 쪽에 많이 튄다
  if (G.raid && d.bars && d.bars.length) Raid.hitBar(x, y, { shotgun: 3, rifle: 14, ak74: 14, m249: 14 }[fam] || 10); return !pass ? -1 : d.front ? IRONKEEP : 1;
}
const tire = () => { if (!G.p.tired) say('팔에 힘이 빠졌다. 명중률이 절반으로 떨어진다'); G.p.tired = true; };
function fire(g) {
  const p = G.p, d = g.d, hip = hipping(), oy = hip ? hipY() : p.y - 23 + p.crouch * 6, ox = p.x + p.face * 2; G.stat.shots++; let anyHit = false;
  if (hip) { G.hipped = true; p.up = Math.max(0, p.up - UPCOST[g.fam] * (g.d.up || 1) * g.fx.up * .5); p.upWait = Math.max(p.upWait, .4); if (p.up <= 0) tire(); } // 팔을 들지 않아 힘이 절반만 든다
  if (p.focus > .5) { p.up = Math.max(0, p.up - UPCOST[g.fam] * (g.d.up || 1) * g.stance.cost * g.fx.up); p.upWait = .6; if (p.up <= 0) tire(); }
  Snd.shot(g.type, g.fx.quiet); G.shake = Math.max(G.shake, { m249: 1.7, ak74: 1.8, mk14: 4, mp5: 1.3, pistol: 2, revolver: 2.4, rifle: 2, shotgun: 6 }[g.fam] * (g.d.push || 1));
  const base = p.aim - p.rec * p.face, pose = hip ? { far: 1, up: 0 } : gunPose(formOf(g), p.alt, aimPose(formOf(g), p.focus, p.one), Math.sin(base), Math.abs(Math.cos(base))), [mz, mu] = muzzleOf(g.type, g.mods), len = pose.far + mz - (g.fam === 'shotgun' ? 5 : 3), up = pose.up + (hip ? 0 : mu), mx = ox + (hip ? p.face * (HIPPOS[formOf(g) === 'pistol' ? 'pistol' : 'long'][0] + p.lean) : 0) + Math.cos(base) * len + Math.sin(base) * up * p.face, my = oy + Math.sin(base) * len - Math.abs(Math.cos(base)) * up; // 불꽃은 자세에 맞춘 총구에서 나온다
  if (!g.fx.quiet) /* 소음기를 끼면 화염도 불빛도 없고 연기만 난다 */ G.flashes.push({ x: mx, y: my, a: base, t: .06, big: (g.fam === 'shotgun' ? 1.25 : g.fam === 'mk14' ? 1.1 : small(g.fam) ? .8 : .7) * g.fx.flash, dim: g.fx.flash }); for (let i = 0; i < 4; i++) part(mx, my, Math.cos(base) * 40 + rand(-15, 15), Math.sin(base) * 40 + rand(-20, 5), .5, '#8b8b98', 2, -30);
  const sum = new Map(), weak = !hip && p.tired, box = weak ? (p.tgt && !p.tgt.barrel ? aimBox(p, p.tgt) : [13, 23]).map((v, i) => { const t = p.tgt, L = aimLine(p); let a = Math.atan(v / L); if (t && (t.folk || ZST[t.kind])) for (; a < 1.4; a += .03) { const b = p.aim + p.face * (i ? a : -a); let on = false; for (let j = 0; j < L + 24 && !on; j += 2) on = !!zone(t, ox + Math.cos(b) * j, oy + Math.sin(b) * j); if (!on) break; } return a; }) : null, sp = hip ? d.pellets > 1 ? d.spread : 0 : spreadOf(g), stray = hip ? (Math.random() + Math.random() - 1) * hipSpread(g, hipDist()) : 0; // box: 힘이 빠졌을 때 빗나가는 탄이 몸에 닿지 않고 비켜 가는 각도 [위, 아래], stray: 지향사격은 총구 자체가 빗나가서 산탄도 통째로 빗나간다
  for (let k = 0; k < d.pellets; k++) {
    const slip = box && Math.random() >= WEAK ? rand(.01, .06) : 0, a = slip ? p.aim + p.face * (Math.random() < .65 ? -box[0] - slip : box[1] + slip) : p.aim - p.rec * (hip ? .12 : CLIMB) * p.face + stray + (Math.random() + Math.random() - 1) * sp, ca = Math.cos(a), sa = Math.sin(a); let through = 0, dmg = d.dmg, x = ox, y = oy, i = 0; const seen = new Set();
    for (const far = d.pellets > 1 ? SHOTLEN : 620; i < far; i += 2) {
      x = ox + ca * i; y = oy + sa * i; if (y < -20 || y > G.H) break; const v = tile(x, y);
      if (v === 1) { for (let n = 0; n < 3; n++) part(x, y, rand(-60, 60) - ca * 40, rand(-90, 10), .3, '#ffd98c', 1, 300); Snd.wall(x); break; }
      if (v === 3) { const keep = pierceDoor(x, y, seen, Math.sign(ca), g.fam, g.fx.ap ? 'ap' : g.fx.hp ? 'hp' : ''); if (keep > 0) dmg *= keep; else { if (!keep) hitBoard(x, y, g.fam === 'shotgun' ? 12 : g.fam === 'mk14' ? 28 : small(g.fam) ? 14 : 10); break; } }
      const br = G.b.barrels.find(q => Math.abs(x - q.x) < 8 && y < q.y && y > q.y - 22); if (br) { br.hp -= dmg; anyHit = true; Snd.drum(x); if (br.hp <= 0) explode(br); break; }
      const tg = G.b.targets.find(q => !(q.down > 0) && Math.abs(x - q.x) < 7 && y < q.y && y > q.y - 36); if (tg) { const hd = y < tg.y - 27; tg.hit = .25; tg.n = (tg.n || 0) + 1; G.stat.hits += k ? 0 : 1; G.tHits = (G.tHits || 0) + (k || hip ? 0 : 1); if (hd) { G.stat.heads += k ? 0 : 1; if (p.focus > .5) G.focusHead = true; } Snd.ping(x); part(x, y, -ca * 60, -60, .3, '#fff2b8', 2, 200); break; }
      const z = G.z.find(q => !seen.has(q) && zone(q, x, y)) || G.folk.find(q => !seen.has(q) && zone(q, x, y));
      if (z) {
        seen.add(z); anyHit = true; if (z.lie && !hip && p.tgt === z && partOf() === 0) for (let j = i; j < i + 44; j += 2) if (lieZone(z, ox + ca * j, oy + sa * j) === 'head') { i = j; x = ox + ca * i; y = oy + sa * i; break; } // 누운 몸 너머로 머리를 겨눈 탄은 몸통에 걸리지 않는다
        const zn = zone(z, x, y), fall = d.pellets > 1 ? clamp(1.35 - i / FADE, .25, 1.2) : 1, s = sum.get(z) || { d: 0, head: 0, parts: {}, ca, x, y };
        let m = dmg * fall; const part1 = hitPart(z, zn, y), stop = !g.fx.ap && plated(z, part1); if (stop) { m *= PLATE[part1] * (part1 === 'head' ? 4 : 1); s.d += m; s.plate = 1; sum.set(z, s); clang(z, x, y, Math.sign(ca)); G.plated = (G.plated || 0) + 1; break; } // 방탄복과 방탄 헬멧은 AP탄만 뚫는다
        if (zn === 'head') { m *= headX(g.d.ammo); s.head += m; } else if (part1 !== 'body') m *= part1[0] === 'l' ? (d.pellets > 1 ? .28 : .55) : armX(g.d.ammo);
        s.d += m; sum.set(z, s);
        s.parts[part1] = (s.parts[part1] || 0) + dmg * fall * (d.pellets > 1 && part1 !== 'body' && part1 !== 'head' ? 1.3 : 1); wound(z, part1, z.lie ? z.y - { h: 31, b: 19, a: 19, l: 8 }[part1[0]] : y, g.fam, Math.sign(ca), g.fx); if (g.fx.hp) burst(x, y, Math.sign(ca), 6, .6);
        bleed(z, x, y, ca, g.fam, g.fx);
        // 관통: 살을 뚫은 탄은 힘을 잃은 채 뒤에 있는 적에게 날아간다
        if (++through >= d.pen[0] || Math.random() > d.pen[1] * (zn === 'head' && !g.fx.ap ? .75 : 1)) { splash(x + ca * 10, y, Math.sign(ca), .5); break; }
        splash(x + ca * 14, y + sa * 14, Math.sign(ca), g.fam === 'mk14' ? 1.3 : small(g.fam) ? .7 : 1, rifled(g.fam) ? 'streak' : ''); for (let n = 0; n < 6; n++) part(x + ca * 12, y + sa * 12, ca * rand(80, 260), rand(-70, 30), rand(.2, .5), pickOf(['#b3222a', '#7d1318']), pickOf([.5, 1]), 420, true); dmg *= d.keep || .65; G.pierced = (G.pierced || 0) + 1;
      }
    }
    G.tracers.push({ x0: mx, y0: my, x1: x, y1: y, t: .05 });
  }
  for (const [z, s] of sum) z.folk ? Raid.hitMan(z, s.d, s.ca, s.head > s.d * .4, s.parts, g.fam) : damage(z, s.d, s.ca, s.head > s.d * .4, s.parts, g.fam);
  if (anyHit) G.stat.hits++;
  if (p.focus > .5 && p.burst < .5) G.calm = (G.calm || 0) + 1; p.burst = Math.min(8, p.burst + 1); p.burstT = BURST[g.fam][2];
  p.load = p.hold = 0; p.rec = Math.min(.5, p.rec + d.kick * (p.focus > .5 ? .75 : 1)); { const [x, r] = { m249: [3.6, .013], ak74: [3.9, .022], mk14: [9, .056], mp5: [2.8, .018], pistol: [7, .1], revolver: [7.6, .115], rifle: [4.5, .028], shotgun: [13, .1] }[g.fam].map(v => v * (d.push || 1)), q = 1 - p.alt * (g.isTube ? 0 : .45); p.v.x += x * (hip ? 1 : .7); p.v.r -= r * .5 * q; bump(x * 14, -x * 4, -r * 16 * q); } { const hush = g.fx.quiet && g.fx.sub; noise(p.x, hush ? 1 : g.fx.quiet ? 2 : 3, p.y, d.noise * (hush ? .25 : g.fx.quiet ? .5 : 1)); } // 두 번째 자세는 총구가 덜 들린다
}
const bodyPts = f => { // 사람의 머리, 가슴, 엉덩이, 무릎이 지금 있는 자리. 앉거나 엎드린 자세마다 달라서 그린 몸에서 바로 읽는다
  const q = f.pose, at = a => ({ x: f.x + a[0] * f.face, y: f.y + a[1] }); if (!q) { const u = f.up > .5; return [u ? [1, -32] : [2, -20], u ? [0, -22] : [-1, -12], u ? [0, -14] : [-4, -4], u ? [1, -7] : [4, -8]].map(at); } return [q[2], [(q[0][0] + q[1][0] * 2) / 3, (q[0][1] + q[1][1] * 2) / 3], q[0], q[7]].map(at);
}, gapTo = (x, y, a, b) => { const X = b.x - a.x, Y = b.y - a.y, t = clamp(((x - a.x) * X + (y - a.y) * Y) / (X * X + Y * Y || 1), 0, 1); return Math.hypot(x - a.x - X * t, y - a.y - Y * t); };
function folkZone(f, x, y) { const [h, c, p, k] = bodyPts(f); return Math.hypot(x - h.x, y - h.y) < 5.4 ? 'head' : gapTo(x, y, c, p) < 6 ? 'body' : gapTo(x, y, p, k) < 4 || gapTo(x, y, k, { x: k.x, y: f.y - 2 }) < 3.4 ? 'leg' : null; }
function zone(z, x, y) { // 맞은 부위
  const dx = (x - z.x) * z.face, dy = z.y - y; if (z.folk) return folkZone(z, x, y); if (z.lie) return lieZone(z, x, y);
  if (z.crawl) { const t = stairTilt(z), q = t ? tilted(z, t, x, y, true) : { x, y }, dx = (q.x - z.x) * z.face, dy = z.y - q.y; return dy > 0 && dy < 19 && dx > -18 && dx < 13 ? (dx > 1 && dy > 6 ? 'head' : 'body') : null; }
  if (z.fd && z.fd.k > .5) return dy > 0 && dy < 21 && dx > -9 && dx < 14 ? (dx > 5 && dy > 4 ? 'head' : 'body') : null; const lean = leanOf(z); if (dy < 0 || dy > 36) return null;
  if (dy > 26) return Math.abs(dx - lean * 1.5) < 5.5 ? 'head' : null; const u = dx - lean * dy / 40; return u > (z.fat && dy > 12 ? -8 : -6.5) && u < (z.fat && dy > 12 ? 10.5 : 6.5) /* 뚱뚱한 좀비는 배가 앞으로 나와 있다 */ ? (dy < 13 ? 'leg' : 'body') : null;
}
// ---------- 신체 훼손 ----------
const has = (z, part) => !z.cut[part];
function hitPart(z, zn, y) { // 맞은 높이로 부위를 정한다. 이미 다친 쪽 팔다리를 더 자주 맞힌다
  if (zn === 'head') return 'head'; const side = k => { const l = ['F', 'B'].map(s => k + s).filter(q => has(z, q)); if (l.length < 2) return l[0]; const w = (z.hurt[l[0]] || 0) >= (z.hurt[l[1]] || 0) ? 0 : 1; return l[Math.random() < .72 ? w : 1 - w]; };
  if (zn === 'leg') return side('leg') || 'body'; const dy = (z.y - y), r = Math.random();
  if (z.crawl) return r < .25 && side('arm') || r > .85 && side('leg') || 'body'; return dy > 14 && dy < 26 && r < .3 && side('arm') || 'body';
}
const speedOf = z => { // 다친 다리는 끌고, 기어갈 때는 남은 팔로만 움직인다
  if (z.crawl && z.born) return Math.min(46, z.sp * [.6, .8, .72][crawlOf(z)]) * (G.def && z.x > 1300 ? 2.6 : 1) * (has(z, 'armF') || has(z, 'armB') ? 1 : .4); if (z.crawl) return G.def ? z.sp * .4 : z.sp * (has(z, 'armF') && has(z, 'armB') ? .5 : has(z, 'armF') || has(z, 'armB') ? .32 : .16); return z.sp * (G.def && z.x > 1300 ? { walker: 2.1, strider: 1.4, runner: 1.2 }[z.kind] : 1) * Math.max(.25, 1 - .85 * (ruin(z, 'legF') + ruin(z, 'legB'))); // 넓은 방어 맵에서는 먼 구간을 서둘러 와서 기다리는 시간을 줄인다
};
const FALL = .35; // 다리를 잃고 쓰러지는 데 걸리는 초
function damage(z, d, dir, head, parts, by) {
  if (z.hp <= 0) return; if (z.fat && parts.body) { d = Math.max(d * FAT.body, d - parts.body * (1 - FAT.body)); parts = { ...parts, body: parts.body * FAT.body }; } /* 지방이 몸통의 탄을 받아 낸다 */ z.hp -= d; z.flash = .05; z.awake = true; z.hunt = 8; z.lock = Math.max(z.lock || 0, 5); const sg = Math.sign(dir) || 1;
  z.jolt = clamp((z.jolt || 0) + dir * z.face * Math.min(6, 2 + d * .05), -7, 7); z.stun = Math.max(z.stun, d > 60 ? .5 : parts.legF || parts.legB ? .3 : .16); z.vx = dir * Math.min(150, d * 1.6); if (G.def) { const k = (by === 'rifle' ? .55 : 1) / z.hard; z.stun *= k; z.vx *= k; } z.windup = 0; (head ? Snd.head : Snd.flesh)(z.x); if (z.hp > 0 && !dormant(z)) Snd.voice(z, 'hurt');
  for (const k in parts) { z.hurt[k] = (z.hurt[k] || 0) + parts[k]; if (LIMB[k] && z.hurt[k] >= LIMB[k] * tough(z)) sever(z, k, sg, by); }
  if (z.hp <= 0) die(z, sg, head, parts, by); else if (head) headshot(z, sg, by);
}
const POSEFPS = { walker: 12, strider: 16, runner: 20 }; // 좀비의 자세를 1초에 몇 번 새로 그리는지. 위치는 매 프레임 움직인다
// 계단을 기어오르는 좀비는 비탈을 따라 몸을 기울인다. a: 기울기, dy: 계단에 닿게 옮기는 높이. 몸의 앞뒤 끝이 디디는 곳을 잰다(층계참에 걸치면 그만큼 눕는다)
const stairTilt = z => { if (!z.crawl || !z.stair) return null; const q = z.stair, st = q.st, F0 = st.f[q.n], d = Math.sign(st.x1 - st.x0), L = Math.abs(st.x1 - st.x0), at = x => { const u = clamp((x - st.x0) * d, 0, L) / L; return q.s > 1 ? F0 - 96 + 48 * u : F0 - 48 * u; }, a = at(z.x - 14), b = at(z.x + 14); return { a: Math.atan2(b - a, 28), dy: (a + b) / 2 - z.y - 1 }; };
const tilted = (z, t, x, y, back) => { const a = back ? -t.a : t.a, c = Math.cos(a), s = Math.sin(a), oy = z.y + (back ? t.dy : 0), X = x - z.x, Y = y - oy; return { x: z.x + X * c - Y * s, y: z.y + (back ? 0 : t.dy) + X * s + Y * c }; }; // 누운 자리의 점과 기울인 자리의 점을 서로 옮긴다. back: 화면의 점을 몸의 점으로
function inkZ(z) { // 자세가 바뀌었으면 새로 찍는다
  const fd = !z.crawl && feeding(z), f = Math.floor((game.time + z.seed) * (fd || z.windup > 0 || z.lunge > 0 || z.stun > 0 ? 20 : POSEFPS[z.kind])), k = f + '/' + z.wounds.length + '/' + Object.keys(z.cut).length + z.crawl + z.hv + !!fd; if (z.sprK !== k && Pace.may(z)) { z.sprK = k; Pace.mark(z); z.spr = Pace.spend(() => bake(z.spr, t => fd ? drawFeeder(t, z, ...fd) : (drawZombie(t, z, game.time), z.bound ? Raid.cords(t, z) : z.tie && z.pose && Raid.strap(t, z.pose[4], z.pose[3])))); }
}
function inkAhead() { // 곧 화면에 들어올 좀비를 한 프레임에 하나씩 미리 찍어 둔다. 여럿이 한꺼번에 나타날 때 멈칫하지 않는다
  const x = G.cam + SW / 2, y = G.camY + VH / 2, z = Pace.left > 2.5 && G.z.find(z => !z.spr && !z.hid && !z.lie && Math.abs(z.x - x) < SW * 1.5 && Math.abs(z.y - y) < VH * 1.5); if (z) inkZ(z);
}
function drawLiving(c, z) {
  if (z.hid) return Hide.draw(c, z); if (z.lie) return drawLie(c, z);
  inkZ(z); if (z.bound) Raid.leash(c, z);
  const q = z.fall > 0 ? z.fall / FALL : 0, t = stairTilt(z); stamp(c, z.spr, z.x, z.y + (t ? t.dy : 0) - q * (z.tie ? 15 : 7), z.face, (t ? t.a : 0) - z.face * q * .9, z.flash > 0);
}
// ---------- 조준 ----------
const UPCOST = { m249: 1.3, ak74: 2.45, mk14: 5.2, mp5: 2.2, pistol: 6, revolver: 6.5, shotgun: 11, rifle: 2.6 }; // 사격 한 발에 드는 상체 스태미나
const READY = [{ name: '로우', full: '로우 레디: 스태미나가 빨리 회복된다', raise: 8, rest: 42 }, { name: '하이', full: '하이 레디: 조준이 빠르다', raise: 15, rest: 26 }], AIMREST = 14, RAISED = .8; // 조준하지 않을 때의 대기 자세. raise: 조준하는 빠르기, rest: 1초에 회복하는 상체 스태미나 / AIMREST: 조준 중의 회복 / RAISED: 이만큼 들어 올려야 쏠 수 있다
const SHOVE = 25, PUSH = 165; // 밀어내기 한 번에 드는 상체 스태미나 / 밀려나는 빠르기. 밀려나는 거리는 이 값에 비례한다
const folkPart = f => { const [h, c, p, k] = bodyPts(f), my = mouse.y / ZOOM + G.camY; return my < (h.y + c.y) / 2 ? 0 : my > (p.y + Math.max(p.y, k.y)) / 2 + 2 ? 2 : 1; }; // 사람은 커서를 올린 곳을 그대로 겨눈다
const partOf = () => G.p.tgt && G.p.tgt.folk ? folkPart(G.p.tgt) : G.p.tgt && resting(G.p.tgt) ? liePart(G.p.tgt, mouse.x / ZOOM + G.cam, mouse.y / ZOOM + G.camY) : G.p.tgt && !Setup.auto ? handPart(G.p.tgt) : G.p.part < -10 ? 0 : G.p.part > 10 ? 2 : 1; // 처음에는 가슴, 마우스를 올리면 머리, 내리면 다리
const handPart = t => { const h = t.y - mouse.y / ZOOM - G.camY; return t.barrel ? 1 : t.crawl ? Math.abs(mouse.x / ZOOM + G.cam - t.x - t.face * 6) < 5 ? 0 : 1 : h > 27 ? 0 : h < 13 ? 2 : 1; }; // 자동 조준을 껐을 때: 커서가 있는 높이가 곧 부위다
const offCursor = (t, mx, my) => { const top = t.y - (resting(t) ? 14 : t.crawl ? 16 : t.barrel ? 22 : 40); return Math.hypot(t.x - mx, my < top ? top - my : my > t.y + 4 ? my - t.y - 4 : 0); }; // 커서에서 몸까지의 거리. 위아래로도 잰다
const underCursor = (t, mx, my) => resting(t) ? lieOver(t, mx, my) : Math.abs(t.x - mx) < (t.crawl ? 15 : 10) && offCursor(t, mx, my) < 16 && my < t.y + 6;
function aimPoint(t, k) { // 부위별 조준점
  if (t.barrel) return { x: t.x, y: t.y - 11 }; if (!t.kind) return { x: t.x, y: t.y - [32, 20, 6][k] }; if (t.folk) return bodyPts(t)[k > 1 ? 3 : k];
  if (t.lie) return lieAim(t, k); if (t.crawl) { const x = t.x + t.face * (k === 0 ? 6 : -6), y = t.y - (k === 0 ? 10 : 4), s = stairTilt(t); return s ? tilted(t, s, x, y) : { x, y }; }
  if (t.fd && t.fd.k > .5) return k === 0 ? { x: t.x + t.face * 9, y: t.y - 10 } : { x: t.x + t.face * (k === 1 ? 1 : -4), y: t.y - (k === 1 ? 10 : 4) }; const lean = leanOf(t); return { x: t.x + t.face * lean * [1.5, .5, .1][k], y: t.y - [31, 23, 7][k] };
}
function clearTo(x, y) { const p = G.p, oy = p.y - 23 + p.crouch * 6, n = Math.ceil(Math.hypot(x - p.x, y - oy) / 6); for (let i = 1; i < n; i++) if (solid(p.x + (x - p.x) * i / n, oy + (y - oy) * i / n)) return false; return true; }
function autoAim(dt) { // 우클릭을 누르고 있을 때만 적을 조준한다. 설정에서 자동 조준을 끄면(Setup.auto) 커서가 있는 곳을 그대로 겨눈다. 놓으면 커서가 있는 쪽을 보고 대기 자세를 취한다
  const p = G.p, mx = mouse.x / ZOOM + G.cam, my = mouse.y / ZOOM + G.camY, sy = p.y - 23 + p.crouch * 6, ok = t => { const a = aimPoint(t, 1), d = Math.abs(t.x - p.x); return spotted(t) && facing(t, mx) && d < REACH[cur().fam] + Day.reach() + cur().fx.long && t.x > G.cam - 6 && t.x < G.cam + VIEW + 6 && (clearTo(a.x, a.y) || (t.kind && !t.crawl && clearTo(aimPoint(t, 0).x, aimPoint(t, 0).y))); };
  const on = aiming(), alive = t => t.folk ? G.folk.includes(t) : t.kind ? G.z.includes(t) : t.barrel ? G.b.barrels.includes(t.barrel) : true;
  const foe = z => !z.bound && !resting(z) && offCursor(z, mx, my) < 60 && ok(z), first = on && !!G.folk.length && G.z.some(foe), hand = !Setup.auto; // first: 커서 가까이에 겨눌 수 있는 좀비가 있으면 사람보다 좀비가 먼저다(묶인 좀비와 누운 좀비는 빼고)
  if (!on) p.tgt = null; else if (hand) { const br = G.b.barrels.find(b => underCursor({ x: b.x, y: b.y, barrel: b }, mx, my)); p.tgt = br ? { barrel: br, x: br.x, y: br.y } : [...G.z, ...G.b.targets, ...G.folk].filter(t => underCursor(t, mx, my) && ok(t)).sort((a, b) => Math.abs(a.x - mx) - Math.abs(b.x - mx))[0] || null; } // 커서 밑에 있는 것. 겨누는 곳은 바꾸지 않고 명중률과 감염 표시에만 쓴다
  else if (!p.tgt || first && p.tgt.folk && p.tgt.state !== 'stab' || !alive(p.tgt) || !ok(p.tgt) || resting(p.tgt) && !lieOver(p.tgt, mx, my) || Math.abs(mouse.x - p.lockX) > 6 || Math.abs(mouse.y - p.lockY) > 10 && offCursor(p.tgt, p.tgt.x, my) > 16) { // 정조준 중에는 커서를 옆으로 움직였을 때만 다시 고른다. 화면이 밀리거나 머리, 다리를 고르다 대상이 바뀌지 않게 한다
    p.lockX = mouse.x; p.lockY = mouse.y;
    const score = t => offCursor(t, mx, my) + Math.abs(t.x - p.x) * .02 - (t === p.tgt ? 5 : 0); // 커서에 가장 가까운 적. 겹쳐 있으면 나에게 가까운 쪽
    const br = G.b.barrels.find(b => Math.abs(mx - b.x) < 13 && Math.abs(my - b.y + 11) < 15); let best = null, bs = 1e9;
    if (br && facing(br, mx) && clearTo(br.x - Math.sign(br.x - p.x) * 8, br.y - 11)) best = { barrel: br, x: br.x, y: br.y }; else { for (const t of [...(G.z.length ? G.z : G.b.targets), ...G.folk.filter(f => f.state === 'stab')]) if (ok(t) && (!resting(t) || lieOver(t, mx, my))) { const s = score(t); if (s < bs) { bs = s; best = t; } } for (const f of G.folk) if ((!first || f.state === 'stab') && Math.abs(mx - f.x) < (f === p.tgt ? 15 : 10) && my > f.y - (f === p.tgt ? 80 : 48) && my < f.y + 6 && ok(f) && Math.abs(f.x - mx) < (best ? Math.abs(best.x - mx) : 99)) best = f; } // 사람은 커서를 몸 위에 올렸을 때만 겨눈다
    p.tgt = best;
  }
  const nade = Nade.out(), a = p.tgt && !hand && !nade ? aimPoint(p.tgt, partOf()) : { x: mx, y: my }; p.ax = a.x; p.ay = a.y;
  const dir = moveDir(), face = nade && !p.sprint ? Nade.faceTo(mx) : (p.sprint || p.stair && !aiming() && !(p.point > 0)) && dir ? dir : Math.abs(a.x - p.x) < 4 ? p.face : a.x >= p.x ? 1 : -1;
  if (face !== p.face) { p.face = face; p.aim = Math.PI - p.aim; }
  let want = Math.atan2(a.y - sy, a.x - p.x); if (p.point > 0 && !on && !p.sprint) { const w = clamp(Math.atan2(Math.min(a.y, G.camY + VH) - hipY(), Math.max(24, Math.abs(a.x - p.x))), -.8, .6); want = face > 0 ? w : Math.PI - w; } else if (p.sprint || !on) want = face > 0 ? 0 : Math.PI; const d = Math.atan2(Math.sin(want - p.aim), Math.cos(want - p.aim)); p.aim += d * Math.min(1, dt * (p.focus > .5 ? 22 : 16));
}
const heard = q => G && G.raid && Math.abs(q.y - G.p.y) > 60 ? q.x + (q.x < G.p.x ? -420 : 420) : q.x; // 아파트에서 다른 층의 소리는 멀고 먹먹하게 들린다
const KEEN = 2, LOUD = [0, 70, 210, 380]; // KEEN: 좀비가 플레이어를 눈으로 알아보는 거리에 곱하는 배율
const GLARE = 1.5, keen = () => KEEN * (lampOn() ? GLARE : 1) * Day.eye(); // GLARE: 총의 조명을 켜고 있으면 그만큼 더 멀리서 들킨다
 // 소리의 크기 1: 걷는 소리와 말소리, 2: 뛰는 소리와 소음기를 단 총, 3: 총소리와 폭발. 방이 없는 스테이지에서 들리는 거리
function noise(x, lv, y = G.p.y, r = LOUD[lv]) { if (G.raid) return Raid.sound(x, lv, y); for (const z of G.z) if (!z.awake && !z.lie && Math.abs(z.x - x) < r) { z.awake = true; z.hunt = 8; Snd.voice(z, 'hear'); } } // 아파트 소탕에서는 방과 층으로 따진다(raid.js의 sound)
function part(x, y, vx, vy, life, col, s = 1, g = 300, stick) { G.parts.push({ x, y, vx, vy, t: life, col, s, g, stick }); if (G.parts.length > 700) G.parts.shift(); }
function hitBoard(x, y, d) { const tx = Math.floor(x / TS), b = G.b.boards.find(k => k.x === tx && (!G.raid || y < (k.y + k.h) * TS + 2 && y > k.y * TS - 2)); Snd.wood(x); for (let i = 0; i < 3; i++) part(x, y, rand(-80, 80), rand(-120, 0), .6, pickOf(['#a8763e', '#7b5128', '#c99a58']), 2, 420); if (G.raid) Raid.hitBar(x, y, d); if (b) { b.hp -= d; b.sh = .1; if (b.hp <= 0) breakBoard(b); } }
function breakBoard(b, quiet) { for (let j = 0; j < b.h; j++) G.b.t[(b.y + j) * G.b.w + b.x] = 0; if (quiet) return; Snd.smash(b.x * TS); G.b.boards.splice(G.b.boards.indexOf(b), 1); for (let i = 0; i < 22; i++) part(b.x * TS + 8, (b.y + rand(0, b.h)) * TS, rand(-60, 170), rand(-190, 10), 1, pickOf(['#a8763e', '#7b5128', '#c99a58']), rand(2, 5) | 0, 480); noise(b.x * TS, 2, (b.y + b.h) * TS); }
function explode(b) {
  const i = G.b.barrels.indexOf(b); if (i < 0) return; G.b.barrels.splice(i, 1); blast(b.x, b.y, 72);
}
function blast(X, Y, self) { // self: 내가 다치는 거리
  const b = { x: X, y: Y }; Snd.boom(b.x); G.shake = 11; const y = b.y - 12; G.flashes.push({ x: b.x, y, t: .3, boom: 1 }); noise(b.x, 3, b.y, 500);
  for (let k = 0; k < 44; k++) part(b.x, y, rand(-190, 190), rand(-260, 40), rand(.4, 1.1), pickOf(['#ffe9a3', '#ffae42', '#f0622d', '#5a4a4a', '#3a3036']), rand(2, 5) | 0, 160);
  for (const z of [...G.z]) { const d = Math.hypot(z.x - b.x, z.y - 16 - y); if (d < 88) damage(z, 340 * (1.15 - d / 88), Math.sign(z.x - b.x), d < 50, { body: 60, legF: rand(0, 130), legB: rand(0, 130), armF: rand(0, 110), armB: rand(0, 110) }, 'boom'); }
  const p = G.p, d = Math.hypot(p.x - b.x, p.y - 16 - y); if (d < self) hurt(60 * (1.1 - d / self), Math.sign(p.x - b.x)); for (const o of [...G.b.barrels]) if (Math.abs(o.x - b.x) < 70) { o.hp = 0; explode(o); } for (const o of [...G.b.boards]) if (Math.abs(o.x * TS - b.x) < 60) breakBoard(o);
}
function hurt(d, dir) { if (Sim.on) return; const p = G.p; if (p.inv > 0 || G.st.id === 'range') return; if (Intro.on) d = Math.max(0, Math.min(d, p.hp - 30)); p.hp -= d; p.inv = .55; p.hurt = 1; p.vx = dir * 120; p.vy = -90; G.shake = 6; Snd.hurt(); if (p.hp <= 0) downed(dir || -p.face); }
function downed(dir, ill) { // 쓰러졌다. ill: 감염으로 숨졌다. 감염된 채 쓰러지면 반드시 좀비로 일어난다
  const p = G.p, g = cur(), inf = ill || Grab.sick(); p.hp = 0; G.grab = null; game.mode = 'dead'; game.sel = 0; game.dt = 0; Snd.lose(); const v = fallen('me', p.x, p.y, p.face, dir, { type: g.type, mods: g.mods }); if (inf) { v.will = true; v.ill = !!ill; } if (G.def) defOver(); else if (Camp.on) Camp.fell();
}

// ---------- 줍기 ----------
const ITEM = { magbox: ['탄창 상자', '#ffcf6b'], mag9: ['권총 탄창', '#aeb7c8'], shells: ['산탄', '#e0544a'], mag5: ['소총 탄창', '#aeb7c8'], shotgun: ['M870 MCS', '#aeb7c8'], rifle: ['M4A1 소총', '#9fb36a'], crate: ['보급 상자', '#ffcf6b'], dmag9: ['떨군 탄창', '#aeb7c8'], dmag5: ['떨군 탄창', '#aeb7c8'], dmagk: ['떨군 탄창', '#aeb7c8'], dmag7: ['떨군 탄창', '#aeb7c8'], dmag4: ['떨군 탄창', '#aeb7c8'], dmags: ['떨군 탄창', '#aeb7c8'], dmagp: ['떨군 탄창', '#aeb7c8'], dmagt: ['떨군 탄창', '#aeb7c8'], dmaga: ['떨군 탄창', '#aeb7c8'], dmagh: ['떨군 탄창', '#aeb7c8'], dmagb: ['떨군 탄통', '#aeb7c8'] };
for (const t in GUNS) ITEM[t] = ITEM[t] || [GUNS[t].name, '#9fb36a'];
function giveMag(t, n) { const g = magFor(t); if (!g) { say('맞는 총이 없다'); return false; } if (!g.put(Math.min(n, g.d.cap))) { say('파우치가 가득 찼다'); return false; } return true; }

// 탄약과 탄창은 맞는 총이 있으면 밟고 지나가기만 해도 줍는다. 내가 버린 탄창은 저절로 줍지 않는다. 곁에서 F를 눌러야 줍는다
const RNDS = { r9: 'pistol', r5: 'rifle', r7: 'mk14', r4: 'ak74', rs: 'shotgun' }; // 바닥에 떨어진 낱탄 한 발과 그 탄을 쓰는 총
const AUTO = { mag9: 'pistol', dmag9: 'pistol', mag5: 'rifle', dmag5: 'rifle', dmagk: 'mp5', dmag7: 'mk14', dmag4: 'ak74', dmags: 'ks12', dmagp: 'm45', dmagt: 'mp9', dmaga: 'apc9', dmagh: 'g28', dmag6: 'm7', dmagb: 'm249', shells: 'shotgun' }; for (const t in MAGITEM) if (!AUTO[MAGITEM[t]]) { AUTO[MAGITEM[t]] = t; ITEM[MAGITEM[t]] = ['떨군 탄창', '#aeb7c8']; }
const magFor = f => { const g = magGun(f); return g && (!g.d.belt || f === 'm249') ? g : null; }, useful = t => t.type === 'magbox' ? owned().some(g => g.boxed && g.room && t.stock[g.type]) : t.n !== 0 && (!AUTO[t.type] || !!(AUTO[t.type] === 'shotgun' ? ammoFor('shotgun') : magFor(AUTO[t.type]))); // useful: 맞는 총이 있고, 빈 탄창이 아니다
const autoTake = t => !t.junk && AUTO[t.type] && t.type[0] !== 'd' && useful(t) && (t.type === 'shells' || magFor(AUTO[t.type]).room > 0);
function take(it) {
  const p = G.p, t = it.type, need = (g, n) => { const q = ammoFor(g); if (!q) { say('맞는 총이 없다'); return false; } q.inv.loose += n; return true; }; let ok = true, m = '';
  if (t === 'shells') { ok = need('shotgun', it.n || 6); m = `산탄 +${it.n || 6}`; }
  else if (t === 'mag9' || t === 'dmag9') { ok = giveMag('pistol', t === 'mag9' ? GUNS.pistol.cap : it.n); m = '권총 탄창 확보'; } else if (t === 'mag5' || t === 'dmag5') { ok = giveMag('rifle', t === 'mag5' ? 30 : it.n); m = '소총 탄창 확보'; } else if (t === 'dmagk') { ok = giveMag('mp5', it.n); m = 'MP5 탄창 확보'; } else if (t === 'dmag7') { ok = giveMag('mk14', it.n); m = 'Mk.14 탄창 확보'; } else if (t === 'dmag4') { ok = giveMag('ak74', it.n); m = 'AK-74M 탄창 확보'; } else if (t === 'dmags') { ok = giveMag('ks12', it.n); m = 'KS-12 탄창 확보'; } else if (t === 'dmag6') { ok = giveMag('m7', it.n); m = 'M7 탄창 확보'; } else if (t === 'dmagh') { ok = giveMag('g28', it.n); m = 'G28 탄창 확보'; } else if (t === 'dmaga') { ok = giveMag('apc9', it.n); m = 'APC9 탄창 확보'; } else if (t === 'dmagt') { ok = giveMag('mp9', it.n); m = 'MP9 탄창 확보'; } else if (t === 'dmagp') { ok = giveMag('m45', it.n); m = '.45 탄창 확보'; } else if (t === 'dmagb') { ok = giveMag('m249', it.n); m = 'M249 탄통 확보'; }
  else if (t.startsWith('dmag:')) { ok = giveMag(AUTO[t], it.n); m = `${GUNS[AUTO[t]].short} 탄창 확보`; }
  else if (GUNS[t]) { const old = gunOf(t) ? null : addGun(t, it.n, 6, undefined, it.gun), g = gunOf(t); if (old) dropGun(old); switchGun(G.guns.indexOf(g)); m = `${ITEM[t][0]} 획득 (${g.slot + 1}번)${it.gun ? '' : '. 안전장치가 걸려 있고 약실은 비었다'}`; }
  else if (t === 'magbox') { // 캠페인의 방어: 거점 앞의 탄창 상자. 파우치의 빈 자리만큼 가져간다
    let n = 0; for (const k in it.stock) { const g = gunOf(k), u = g ? g.supply(it.stock[k]) : 0; it.stock[k] -= u; n += u; } const left = Object.values(it.stock).reduce((a, b) => a + b, 0);
    if (!n) return say('파우치가 이미 가득 찼다'); if (!left) it.open = true; say(`탄창 ${n}개를 챙겼다. 상자에 ${left ? `${left}개 남았다` : '남은 탄창이 없다'}`); Snd.pick('mag5'); return;
  } else if (t === 'crate') {
    if (G.st.id === 'range') { Nade.fill(); owned().forEach(g => { if (!g.boxed) g.inv.loose = 120; else g.inv.mags = Array(g.d.maxMags).fill(g.d.cap); }); say('탄약을 가득 채웠다'); Snd.pick('crate'); return; }
    Nade.fill(); for (const g of owned()) { const v = g.inv; if (g.isTube || g.d.rev) { v.loose += g.d.rev ? 24 : 8; continue; } v.mags = v.mags.map(() => g.d.cap); while (v.mags.length < (g.d.slot === 'side' ? 3 : 2)) v.mags.push(g.d.cap); } p.hp = Math.min(100, p.hp + 30); m = Grab.cure() ? '재보급 완료. 상자의 약으로 감염을 치료했다' : '재보급 완료. 파우치의 탄창이 모두 찼다'; it.open = true; Snd.pick('crate'); say(m); return;
  }
  if (ok) { G.items.splice(G.items.indexOf(it), 1); say(m); Snd.pick(t); }
}
function switchGun(i) { if (i < 0 || i >= G.guns.length || i === G.gi) return; const g = cur(); g.stow(); G.gi = i; G.slung = g; G.p.alt = cur().alt ? 1 : 0; G.p.load = G.p.hold = G.p.sw = 0; G.qT = G.rT = 9; keys.KeyR = false; G.swap = .3; G.p.burst = 0; G.hintT = 0; Snd.raise(cur().type); }

// ---------- 입력 ----------
const HAND = { KeyR: 'mag', KeyF: 'pouch', KeyC: 'tap', KeyE: 'seal', KeyB: 'mode' }, HOLD = .2; // HOLD초 넘게 누르면 길게 누른 것
function press(code) {
  if (DEMO.on && demoKey(code) || Outage.on && Outage.key(code) || Peek.on && G && game.mode === 'play' && Peek.key(code)) return; if (Intro.on && game.mode === 'play' && Intro.key(code)) return;
  if (code === 'KeyM') { const m = Snd.mute(); if (G) say(m ? '소리 끔' : '소리 켬'); return; }
  if (game.mode === 'shop') return shopKey(code); if (game.mode === 'loadout') return loadoutKey(code); if (game.mode === 'muster') return Raid.key(code); if (game.mode === 'setup') return Setup.key(code); if (game.mode === 'field') return Field.key(code);
  if (game.mode === 'ride') { if (code === 'Escape') Ride.skip(); return; } if (!menuUp()) { if (game.dt > .8 && (code === 'Enter' || code === 'Escape')) game.dt = fallShow() + .01; return; } // 연출을 건너뛴다
  if (game.mode !== 'play') {
    if (game.mode === 'simset') return Sim.key(code); const n = buttons().length; if (code === 'ArrowUp' || code === 'KeyW') { game.sel = (game.sel + n - 1) % n; Snd.ui(); } else if (code === 'ArrowDown' || code === 'KeyS') { game.sel = (game.sel + 1) % n; Snd.ui(); }
    else if (code === 'Enter' || (code === 'Space' && game.mode !== 'dead' && game.mode !== 'clear')) { // 밀어내기를 연타하다 결과 화면을 넘기지 않게 한다
 const b = buttons()[game.sel]; if (b && !b.off) { Snd.ui(); b.fn(); } } else if (code === 'Escape' && game.mode === 'pause') resume(); else if (code === 'Escape' && (game.mode === 'select' || game.mode === 'camp')) go('title'); return;
  }
  if (Sim.on) return Sim.key(code); if (Grab.key(code)) return; const p = G.p, g = cur();
  if (code === 'Escape' && Raid.cueing()) return Raid.shut1(); // 명령 창만 닫는다
  if (code === 'F4') { Pace.toggle(); Snd.ui(); return; } // FPS 표시
  if (code === 'Escape' || code === 'KeyP') { game.mode = 'pause'; game.sel = 0; return; }
  if (code === 'KeyH') { game.hints = !game.hints; store.set('hints', game.hints); say(game.hints ? '조작 도움말 켬' : '조작 도움말 끔'); return; }
  if (Nade.key(code)) return; if (code === 'Digit3' && G.gear) return Gear.toggle(); if (/^Digit[12]$/.test(code)) { const g = inSlot(code[5] - 1); if (g && Gear.out()) { Gear.away(); if (g === cur()) return; } if (!g) return say(`${code[5]}번 슬롯이 비어 있다`); return switchGun(G.guns.indexOf(g)); }
  if (code === 'Tab' && G.st.id === 'range') return openLoadout(); if (code === 'KeyX' && G.st.id === 'range') return openRangeBench();
  if (G.def) { if (code === 'Enter' && G.def.phase === 'prep') { G.def.t = 0; return; } if (code === 'Tab') return backShop(); }
  if (G.raid) { if (code === 'KeyT') return Raid.talk(); if (code === 'KeyZ') return Raid.cuff(); if (/^F[123]$/.test(code)) return Raid.pickTeam(code[1] - 2); if (code === 'Enter') return Raid.enter(); }
  if (code === 'KeyV') { if (!G.raid || !Raid.tapV()) Gear.out() ? Gear.swing() : shove(); return; }
  if (Gear.out() && (HAND[code] || code === 'KeyQ' || code === 'Space')) { if (code === 'KeyF' && target()) return take(target()); return say('3을 눌러 총을 다시 든다'); }
  if (code === 'Space') { stance(); return; }
  if (code === 'KeyN') return Nvg.toggle(); if (code === 'KeyL') { G.lT = 0; return; } if (/^Zoom/.test(code)) { if (!Gear.out()) zoomLever(g, code === 'ZoomIn' ? 1 : -1); return; }
  if (code === 'CapsLock') { game.ready = 1 - game.ready; store.set('ready', game.ready); G.readied = true; Snd.cloth(); say(READY[game.ready].full); return; }
  if (code === 'KeyF') { if (G.raid && Raid.useSack()) return; const it = target(); if (it) return take(it); if (G.raid && Raid.beg()) return; }
  if (code === 'KeyR') { G.rT = 0; if (g.isTube) return; }
  if (code === 'KeyQ') { G.qT = 0; if (g.holdable) { G.qT = 9; g.do('hold'); } else if (g.locked && !p.sprint) { G.qT = 9; g.do('rack'); } return; } // H&K 총은 연달아 두 번이면 노리쇠를 뒤에 건다
  if (code === 'KeyJ' && G.st.id === 'range') { const fs = g.isTube || g.d.rev ? ['dud'] : g.d.belt ? ['feed', 'stove', 'dud'] : ['feed', 'stove', 'double', 'dud'], f = fs[G.forceI++ % fs.length]; g.force = f; say(`다음 발에 고장 예약: ${{ feed: '급탄 불량', stove: '탄피 걸림', double: '이중 급탄', dud: '불발' }[f]}`); return; }
  if (p.sprint && HAND[code]) return say('달리는 중에는 손을 쓸 수 없다');
  if (code === 'KeyE' && g.d.rev && (g.mode === 'single' || g.locked || g.cocked)) return say(g.locked ? '실린더가 열려 있다. Q로 닫아라' : g.mode === 'single' ? '싱글액션에서는 저절로 코킹한다' : '이미 코킹되어 있다');
  if (HAND[code]) g.do(HAND[code], { moving: Math.abs(p.vx) > 20 });
}
const nearItem = () => G.items.filter(t => ITEM[t.type] && !t.open && !t.junk && !autoTake(t) && useful(t) && Math.abs(t.x - G.p.x) < 24 && Math.abs(t.y - G.p.y) < 40).sort((a, b) => (a.type[0] === 'd') - (b.type[0] === 'd') || Math.abs(a.x - G.p.x) - Math.abs(b.x - G.p.x))[0]; // 버린 탄창은 맨 나중이다
// F로 주울 물건. 총에 탄창이 없으면 줍기보다 꺼내기, 바꾸기가 먼저다
function target() { const g = cur(), it = nearItem(); return it && !(!g.isTube && !g.mag && g.inv.mags.some(n => n)) ? it : null; }
function releaseL() { if (game.mode === 'play' && keys.KeyL && G && G.lT >= 0) { G.lT = -1; toggleLamp(); } } // L: 짧게 켜고 끄기, 길게 켤 것 고르기(sight.js)
function releaseQ() { if (game.mode === 'play' && keys.KeyQ && G.qT < HOLD) { if (G.p.sprint) say('달리는 중에는 손을 쓸 수 없다'); else cur().do('rack'); } }
function releaseR() { const g = G && cur(); if (game.mode === 'play' && keys.KeyR && g.isTube && G.rT < HOLD) { if (G.p.sprint) say('달리는 중에는 손을 쓸 수 없다'); else if (g.alt && aiming()) say('컴피티션 자세는 조준을 풀어야 장전할 수 있다'); else g.do('mag'); } }
const aiming = () => mouse.r && !handsFull() && !Grab.on();
function stance() { // Space: 총을 쥐는 자세 바꾸기
  const g = cur(), p = G.p; if (p.sprint) return say('달리는 중에는 손을 쓸 수 없다'); if (g.busy || p.sw > 0) return say('손이 바쁘다');
  if (Nvg.locks(g)) return say('야시경을 쓴 동안에는 액티브 에이밍만 할 수 있다');
  g.alt = !g.alt; p.sw = SWITCH; G.stanced = true; Snd.ads(g.type); Snd.cloth(); say(g.stance.full);
}
const SWITCH = .3; // 자세를 바꾸는 데 걸리는 초
function wheel(dir) { const g = cur(); if (handsFull() || g.isTube || !g.slots) return; g.pick(dir); G.wheeled = true; Snd.slot(); }
function shove() { // 밀어내기: 총열로 적을 떠민다. 상체 스태미나를 쓰고, 피해는 없다
  const p = G.p, reach = cur().d.slot === 'side' ? 32 : 40; if (p.shoveCd > 0) return; if (p.up < SHOVE) return say('팔에 힘이 빠졌다');
  p.up -= SHOVE; p.upWait = .6; if (p.up <= 0) p.tired = true; p.shove = 1; p.shoveCd = .55; p.jab = true; G.shoved = true; Snd.swing(); if (G.raid) Raid.brace(reach);
  const near = shoveNear(reach + 6); p.jabLow = !!near.length && near.every(z => z.crawl); // 엎드린 적은 내려찍는다
  for (const z of near) { z.awake = true; z.lock = 5; z.windup = z.lunge = 0; z.stun = Math.max(z.stun, .2); } // 총구가 닿을 때까지 덮치지 못하게 붙든다
}
const shoveNear = reach => { const p = G.p; return G.z.filter(z => { const dx = (z.x - p.x) * p.face; return dx > -8 && dx < reach + z.w / 2 && Math.abs(z.y - p.y) < 30; }).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x)).slice(0, 3); };
function jab() { // 총구가 닿는 순간
  const p = G.p; let n = G.raid ? Raid.tackle(cur().d.slot === 'side' ? 32 : 40) : 0; p.jab = false;
  for (const z of shoveNear(cur().d.slot === 'side' ? 32 : 40)) {
    n++; z.awake = true; z.vx = p.face * PUSH * (z.fat ? FAT.push : 1); if (!z.crawl) z.vy = -60; z.windup = z.lunge = 0; z.stun = Math.max(z.stun, .75); z.pushed = .45; z.cd = Math.max(z.cd, .3); z.jolt = clamp((z.jolt || 0) + p.face * z.face * 6, -7, 7); z.wa = 7;
    for (let i = 0; i < 4; i++) part(z.x - p.face * 6, z.y - (z.crawl ? 8 : 20), p.face * rand(20, 90), rand(-70, 10), .25, '#cfd6e2', 1, 200);
  }
  for (const b of [...G.b.boards]) if (Math.abs(b.x * TS + 8 - (p.x + p.face * 16)) < 18 && (!G.raid || Math.abs((b.y + b.h) * TS - p.y) < 8)) { hitBoard(b.x * TS + 8, p.y - 18, 20); n++; }
  const d = G.b.doors.find(d => !d.open && d.y === p.y && Math.abs(d.x * TS + 8 - (p.x + p.face * 16)) < 18); let kicked = false; if (d) { pushDoor(d); kicked = d.open && !n; n++; } if (!n && G.raid) { const o = Raid.shuttable(); if (o) Raid.shutDoor(o); } if (n) { if (!kicked) Snd.bash(p.x + p.face * 16); /* 문만 걷어차 열었으면 발차기 소리만 낸다 */ G.shake = 3; p.stop = shoveAt(p.shove).pu > .8 ? .035 : 0; bump(150, -25, -.9); } // 닿으면 총이 되밀리고 몸이 아주 잠깐 멎는다
}
function shoveStep(dt) { // 밀어내기가 진행되는 동안의 발과 총구
  const p = G.p; p.shoveCd -= dt; if (p.shove <= 0) return; if (p.stop > 0) { p.stop -= dt; return; } const o = (1 - p.shove) * SHOVET; p.shove = Math.max(0, p.shove - dt / SHOVET); const t = (1 - p.shove) * SHOVET;
  if (t > .045 && t < SHOVEHIT && !(G.raid && Raid.shuttable()) && p.ground && !p.stair && moveDir() !== -p.face && tile(p.x + p.face * 16, p.y + 4)) p.vx = p.face * Math.max(75, p.vx * p.face); // 앞발을 내디디며 몸을 싣는다
  if (o < .14 && t >= .14 && p.ground) { Snd.step(false, false); for (let i = 0; i < 3; i++) part(p.x + p.face * rand(4, 11), p.y - 1, p.face * rand(-10, 30), rand(-25, -5), .35, '#8b8794', 1, 60); } if (p.jab) { const z = t > .115 && shoveNear(60)[0], tip = (cur().fam === 'pistol' ? 10 : 23) + 16 * shoveAt(p.shove).pu; if (t >= SHOVEHIT || z && (z.x - p.x) * p.face - z.w / 2 < tip) jab(); } // 바짝 붙은 적은 총을 다 뻗기 전에 닿는다
}
function pushDoor(d) { // 문을 총열로 밀어 연다. 무언가 걸린 문은 여러 번 밀어야 한다
  if (d.bars && d.bars.length) return Raid.shoveBar(d); const X = d.x * TS + 8; d.dir = G.p.face; d.known = true; d.sh = .25; d.v += 2; if (--d.n > 0) { d.to = Math.min(.4, d.to + .16); if (d.prop) Snd.cart(X); else Snd.wood(X); say(!G.raid ? '무언가 걸려 있다. 더 밀어야 한다' : d.prop ? '가구가 막고 있다. 더 밀어야 한다' : '문이 잠겨 있다. 더 밀어 부순다'); } else { d.to = 1; d.open = true; for (let j = 1; j < 5; j++) G.b.t[(d.y / TS - j) * G.b.w + d.x] = 0; Snd.kick(X); if (d.prop) Snd.cart(X); }
  for (let i = 0; i < 8; i++) part(X + rand(-3, 3), d.y - rand(4, 48), d.dir * rand(0, 40), rand(-20, 20), .8, '#aab4b8', 1, 60);
}

// ---------- 매 프레임 ----------
function step(dt) {
  const ride = game.mode === 'ride'; if (ride || game.mode === 'play' || game.mode === 'dead') Rain.tick(dt); Snd.update(dt, { hush: Intro.hush(), mode: ride ? 'play' : game.mode, car: Ride.engine(), time: game.time, st: G && !['title', 'select', 'muster', 'camp', 'field', 'simset'].includes(game.mode) ? G.st : null, p: ride ? { ...G.p, x: G.cam + 260 } : G && G.p, b: G && !['title', 'select', 'camp', 'setup', 'simset'].includes(game.mode) ? G.b : null, calm: Sim.on ? Sim.calm() : undefined, heli: G ? G.raid ? Infil.loud() : G.heli : -1, hold: G && G.hold });
  game.time += dt; if (ride) return Ride.tick(dt); if (game.mode !== 'play') { if (G && game.mode === 'dead') { game.dt += dt; feast(dt); effects(dt); } else if (game.mode === 'shop' || game.mode === 'field' && !Camp.on) shopTick(dt); return; }
  if (Sim.on) return Sim.step(dt); Intro.pre(); if (game.mode !== 'play') return; const p = G.p, g = cur(); G.t += dt; G.stat.time += dt; G.msgT -= dt; G.hintT -= dt; G.name -= dt; G.swap = Math.max(0, (G.swap || 0) - dt);
  // 플레이어
  autoAim(dt); Grab.tick(dt); if (game.mode !== 'play') return; look(dt); fadeSeen(dt);
  stairs(); const dir = moveDir(), down = (keys.KeyS || keys.ArrowDown) && !p.stair && !(p.near && p.near.dn);
  if (p.tired && p.up >= 30) p.tired = false; if ((p.upWait -= dt * (aiming() ? 1 : 1.6)) < 0) p.up = Math.min(100, p.up + dt * (aiming() ? AIMREST : READY[game.ready].rest) * Grab.regen()); shoveStep(dt);
  p.focus += ((aiming() ? 1 : 0) - p.focus) * Math.min(1, dt * (aiming() ? READY[game.ready].raise / g.fx.hip : 9)); p.rdy += (game.ready - p.rdy) * Math.min(1, dt * 11); p.crouch += (((down || G.raid && (G.raid.tie || G.raid.use) || Gear.placing()) && p.ground ? 1 : 0) - p.crouch) * Math.min(1, dt * 14); p.h = p.crouch > .5 ? 25 : 32;
  Gear.tick(dt); Nade.tick(dt); Nvg.tick(dt); if (game.mode !== 'play') return; if (!aiming() && (mouse.l || mouse.lp)) { if (p.point <= 0 && !p.sprint) Snd.cloth(); p.point = .6; } else p.point = aiming() ? 0 : Math.max(0, p.point - dt); // 쏘고 나서도 잠깐 허리에 겨눈 채로 있는다
  const shift = !!(keys.ShiftLeft || keys.ShiftRight); if (p.st <= 1 && p.sprint) { p.winded = true; say('숨이 차다. Shift를 놓고 숨을 고른다'); } else if (p.winded && !shift && p.st >= 12) p.winded = false; // 하체 스태미나가 바닥나면 Shift를 놓고 숨을 고를 때까지 걷는다. 그러지 않으면 프레임마다 달리기와 걷기를 오가며, 뒤를 볼 때 몸이 매번 뒤집힌다
  p.sprint = !(p.point > 0) && !Nade.armed() && shift && !p.winded && dir !== 0 && p.st > 1 && !down && !mouse.r && !g.act && !g.peek && !G.tube && g.mot !== 'hand'; if (p.sprint) p.st -= dt * 17; else p.st = Math.min(100, p.st + dt * 16 * Grab.regen());
  const sp = p.sprint ? 158 : p.crouch > .5 ? 38 : p.focus > .5 ? g.stance.walk * g.fx.walk * 1 : (dir === p.face ? 92 : 74) * (1 - shoveAt(p.shove).on * .75); p.vx += (dir * sp - p.vx) * Math.min(1, dt * (p.ground ? 14 : 5)); if (Math.abs(p.vx) < 3) p.vx = 0;
  if (p.stair) climb(dt); else move(p, dt); if (p.landed) { p.landed = false; Snd.land(); }
  if (G.hold) p.x = clamp(p.x, G.hold.l, G.hold.r); p.x = clamp(p.x, 24, G.W - 24);
  if (p.ground && solid(p.x - 14, p.y + 4) && solid(p.x + 14, p.y + 4)) { p.safeX = p.x; p.safeY = p.y; }
  if (p.y > G.H + 50) { p.x = p.safeX; p.y = p.safeY || 13 * TS; p.vy = 0; p.inv = 0; hurt(25, 0); p.vx = 0; if (game.mode === 'dead') return; }
  const run = Math.abs(p.vx) > 8 && p.ground, op = p.phase; p.phase = run ? p.phase + Math.abs(p.vx) * dt * (p.sprint ? RUNW : p.crouch > .5 || p.focus > .5 ? .19 : .15) * (Math.sign(p.vx) === p.face ? 1 : -1) : 0; p.amp += ((run ? (p.sprint ? 10 : p.crouch > .5 || p.focus > .5 ? 5 : 7.5) : 0) - p.amp) * Math.min(1, dt * 18); motion(dt); if (run && Math.floor(op / 3.14) !== Math.floor(p.phase / 3.14)) { Snd.step(p.sprint, p.crouch > .5); if (p.sprint || p.crouch < .5) noise(p.x, p.sprint ? 2 : 1); } // 앉아서 걸으면 들리지 않는다
  p.inv -= dt; p.hurt = Math.max(0, p.hurt - dt * 1.4); p.rec = Math.max(0, p.rec - dt * (.25 + p.rec * 5)); if ((p.burstT -= dt) < 0) p.burst = Math.max(0, p.burst - dt * RECOVER);
  // 총
  if (keys.KeyL && G.lT >= 0 && (G.lT += dt) >= HOLD) { G.lT = -1; pickLamp(); } if (keys.KeyQ && G.qT < 9) G.qT = Math.min(8, G.qT + dt); if (keys.KeyR) G.rT = (G.rT || 0) + dt; G.tube = g.isTube && !!keys.KeyR && G.rT >= HOLD && !g.act; const can = !handsFull() && !p.sprint && p.shove < .2 && p.sw <= 0 && !(G.swap > 0); p.hip += ((p.point > 0 && can ? 1 : 0) - p.hip) * Math.min(1, dt * (p.point > 0 ? 22 : aiming() ? 16 : 8)); if (p.hip < .005) p.hip = 0;
  const up = can && (aiming() ? p.focus > RAISED : p.hip > .8 && p.focus < .6 && p.load < .3); g.update(dt, { check: !!keys.KeyQ && G.qT >= HOLD && G.qT < 9 && can, mag: !!keys.KeyR, cock: !!keys.KeyE && can, free: can, moving: Math.abs(p.vx) > 20, trig: (mouse.l || mouse.lp) && up }, mouse.lp && up); if (up || (!can && !aiming())) mouse.lp = false; /* 총을 들어 올리는 동안 누른 방아쇠는 다 들었을 때 당긴다 */ gunSound(g);
  if (g.jam && G.hintT < .1) G.hintT = .2; if (G.hintT > 0) G.hint = g.hint();
  // 왼손이 총에서 떨어져 있으면 한 손 자세로 넘어간다
  if (g.act && g.act.name === 'dual' && (aiming() || p.point > 0)) g.cancel(); // 컴피티션 자세는 조준하면 장전을 멈춘다
  p.sw = Math.max(0, p.sw - dt); p.alt += ((g.alt ? 1 : 0) - p.alt) * Math.min(1, dt * 12); const dual = g.act && g.act.name === 'dual'; if (dual && g.act.again === undefined) g.act.again = p.load > .7; p.hold = dual ? .2 : aiming() || p.point > 0 ? 0 : Math.max(0, (p.hold || 0) - dt); p.load += ((p.hold > 0 ? 1 : 0) - p.load) * Math.min(1, dt * 14); // 이어서 넣을 수 있게 잠깐 총을 내려 둔다
  const pumping = !g.semi && g.act && g.act.name === 'port' && (g.act.t < .13 || g.act.t > .54); // 약실 삽탄에서 펌프를 당기고 미는 동안은 두 손이다
  const off = (g.act && !pumping && g.act.name !== 'push' && g.act.name !== 'cock' && g.act.name !== 'decock' && !(g.act.name === 'seal' && (small(g.fam) || g.fam === 'mp5' || g.fam === 'mk14' || g.d.clip || g.semi))) || g.peek || g.inv.hand || G.tube || g.d.rev && g.locked || ((!g.isTube && !g.d.belt || g.semi) && (g.mot === 'hand' || g.checking)); p.one = clamp(p.one + (off ? dt * 9 : -dt * 6), 0, 1);
  for (const z of [...G.z]) { zombie(z, dt); if (game.mode === 'dead') return; } items(dt); effects(dt); if (G.raid) { (Intro.on ? Intro : Raid).tick(dt); if (game.mode !== 'play') return; } if (G.def) { defStep(dt); if (game.mode !== 'play') return; }
  G.b.targets.forEach(t => t.hit = Math.max(0, t.hit - dt)); G.b.boards.forEach(b => b.sh = Math.max(0, (b.sh || 0) - dt)); for (const d of G.b.doors) { d.sh = Math.max(0, d.sh - dt); d.v += ((d.to - d.a) * 60 - d.v * 7) * dt; d.a = Math.max(0, d.a + d.v * dt); }
  G.b.cps.forEach((c, i) => { if (!c.on && p.x > c.x - 12) checkpoint(i); });
  if (G.st.id === 'range') lessons(); hold(dt);
  if (G.st.id !== 'range' && !G.def && (G.b.heli ? G.heli >= 1 && Math.abs(p.x - G.b.exit) < 26 && p.y > 200 : p.x > G.b.exit && (!G.b.goal || p.y === G.b.goal))) clearStage();
  const tx = clamp(p.x - VIEW / 2 + (mouse.x / ZOOM - VIEW / 2) * (.46 + (Nade.armed() ? .3 : p.focus * (.25 + .025 * Math.max(0, powerOf(cur()) - 1)))), 0, G.W - VIEW); G.cam += (tx - G.cam) * Math.min(1, dt * 6); G.camY += (camYTo() - G.camY) * Math.min(1, dt * 5);
}
function zombie(z, dt) {
  if (Grab.pull(z, dt)) return move(z, dt);
  if (z.hid) return Hide.step(z, dt); if (z.lie) return lieStep(z, dt); if (G.raid && Raid.chase(z, dt)) return; if ((z.fd || lure(z, dt)) && feedStep(z, dt)) return;
  const p = G.p, aim = G.def ? defTarget(z) : G.raid ? Raid.prey(z) : p, here = !G.raid || Math.abs(p.y - z.y) < 60, dx = aim.x - z.x, ad = Math.abs(dx), dy = aim.y - z.y, pd = Math.abs(p.x - z.x), reach = 17 + z.w / 2 + (aim === p ? 0 : aim.r + z.seed % 1 * 9); z.flash -= dt; z.cd -= dt; z.groan -= dt; z.stun -= dt; z.pushed -= dt; z.lunge = Math.max(0, z.lunge - dt);
  if (z.groan < 0) { const on = z.awake && !(G.raid && Raid.lost(z)), near = clamp(pd / 420, 0, 1); z.groan = on ? rand(1, 1.9) + near * 1.6 + Math.min(3, G.z.length * .06) : z.awake ? rand(1.6, 3) : rand(3.5, 10); if (pd < 460 && here && z.stun <= 0) Snd.voice(z, on ? pd < 95 ? 'snarl' : 'growl' : z.awake ? 'hear' : 'idle'); } // 쫓아올 때는 그르렁거리고, 가까울수록 잦아진다
  if (!G.raid && !z.awake && ad < (Math.sign(dx) !== z.face && ad > 12 ? p.crouch > .5 ? 18 : 44 : p.crouch > .5 ? 80 : 170) * (aim === p ? keen() : 1) && Math.abs(dy) < 60 && see(z)) { z.awake = true; Snd.voice(z, 'alert'); z.groan = rand(2, 4); }
  if (aim.folk && !z.awake) { z.awake = true; z.hunt = 8; } if (z.stun > 0) z.vx *= Math.pow(.02, dt); else if (z.windup > 0) {
    z.vx = 0; z.windup -= dt; if (z.windup <= 0) { z.lunge = .18; z.cd = .75; if (aim !== p) { if (ad < reach + 10) { if (aim.folk) Sim.seize(z, aim) || Raid.bite(aim, z); else if (aim.mate) Raid.harm(aim, z); else if (G.def) defHit(aim, z); } } else if (ad < 26 + z.w / 2 && Math.abs(dy) < 34 && !(z.crawl && !p.ground)) { if (!Grab.seize(z)) { hurt(BITE, Math.sign(dx)); Snd.bite(z.x); } } }
  } else if (z.awake && !(G.raid && Raid.lost(z))) {
    if (ad > 6) z.face = Math.sign(dx); if (ad < reach && Math.abs(dy) < 30 && z.cd <= 0) { z.windup = { walker: .45, strider: .36, runner: .28 }[z.kind]; Snd.voice(z, 'attack'); }
    else { let v = ad > (aim === p ? 12 : reach - 3) ? z.face * speedOf(z) : 0; if (z.ground) { const ahead = z.x + z.face * 12, gap = !tile(ahead, z.y + 4) && !tile(ahead, z.y + 20) && !tile(ahead, z.y + 40); if (gap && dy < 40) { let deep = true; for (let k = z.y; k < G.H; k += 16) if (tile(ahead, k + 4)) deep = false; if (deep) { if (z.kind === 'runner') z.vy = -270; else v = 0; } } if (z.hitWall && !z.crawl && !G.raid && Math.random() < .1) z.vy = -285; if (dy > 40 && !G.raid && ad < 60 && tile(z.x, z.y + 1) === 2) z.drop = .25; } z.vx += (v - z.vx) * Math.min(1, dt * 8);
      if (z.hitWall && z.ground) { if (G.raid) Raid.pound(z); const b = G.b.boards.find(k => Math.abs(k.x * TS + 8 - z.x) < 22 && (!G.raid || Math.abs((k.y + k.h) * TS - z.y) < 8)); if (b && z.cd < 0) { z.cd = .9; hitBoard(b.x * TS + 8, z.y - 18, 6); } } }
  } else { z.turn = (z.turn || rand(1, 4)) - dt; if (z.turn < 0) { z.turn = rand(1.5, 5); z.wd = pickOf([-1, 0, 0, 1]); } const a = z.x + (z.wd || 0) * 12; z.vx = z.wd && tile(a, z.y + 4) ? z.wd * 10 : 0; if (z.wd) z.face = z.wd; }
  if (z.fall > 0) z.fall -= dt;
  { const e = (a, b, r) => a + (b - a) * Math.min(1, dt * r); z.jolt = (z.jolt || 0) * Math.pow(.0008, dt); z.wa = e(z.wa || 0, z.windup > 0 ? -5 : z.lunge > 0 ? 5 : 0, z.lunge > 0 ? 40 : 13); z.lv = e(z.lv ?? 2, z.pushed > 0 ? -4 : z.windup > 0 ? -1 : z.lunge > 0 ? z.cut.armF && z.cut.armB ? 9 : 6 : z.moving ? leanOf(z) : 2, 15); } // 맞으면 휘청이고, 팔을 치켜들었다 덮친다
  if ((z.wounds.length || z.crawl) && z.ground) { // 다친 만큼 피를 흘리고, 기어가면 바닥에 끌린 자국이 남는다
    const open = z.wounds.length ? Object.keys(z.cut).length : 0; if (Math.random() < dt * (z.wounds.length * .25 + open * 5)) part(z.x + rand(-4, 4), z.y - (z.crawl ? 3 : rand(8, 24)), 0, 0, .8, pickOf(['#7d1318', '#b3222a']), pickOf([.5, 1]), 420, true);
    if (z.crawl && (z.drag = (z.drag || 0) + Math.abs(z.vx) * dt) > 1.5) { z.drag = 0; stain(pickOf(['rgba(104,14,20,.8)', 'rgba(74,10,15,.8)']), z.x - z.face * rand(8, 16), z.y + rand(0, 1), rand(2, 5), .5); }
  }
  z.moving = Math.abs(z.vx) > 2; const zp = z.phase; z.phase += Math.abs(z.vx) * dt * gaitOf(z).rate * (z.crawl ? 1.15 : 1) * (z.pushed > 0 ? -.45 : 1); if (z.moving && z.ground && z.stun <= 0 && pd < (z.awake ? 400 : 260) && here && Math.floor(zp / 3.14) !== Math.floor(z.phase / 3.14)) Snd.zstep(z); move(z, dt); if (G.def) defBlock(z); if (z.y > G.H + 60) { G.z.splice(G.z.indexOf(z), 1); G.stat.kills++; }
}
function see(z) { const p = G.p, n = Math.ceil(Math.abs(p.x - z.x) / 10); for (let i = 1; i < n; i++) if (solid(z.x + (p.x - z.x) * i / n, z.y - 26 + (p.y - z.y) * i / n)) return false; return true; }
function items(dt) {
  for (const t of [...G.items]) {
    t.age = (t.age ?? 9) + dt; t.vy = Math.min(300, (t.vy || 0) + 600 * dt); t.x += (t.vx || 0) * dt; const ny = t.y + t.vy * dt; if (tile(t.x, ny + 6) && t.vy > 0) { if (t.vy > 60 && t.age < 5) { if (/^dmag/.test(t.type)) Snd.drop(t.type === 'dmag5' || t.type === 'dmag7' || t.type === 'dmag4' || t.type === 'dmags' || t.type === 'dmagb' ? 'rifle' : 'pistol', t.x); else if (RNDS[t.type]) Snd.round(GUNS[RNDS[t.type]].ammo, t.x); } t.y = Math.floor((ny + 6) / TS) * TS - 6; t.vy = 0; t.vx = 0; } else t.y = ny;
    if (t.y > G.H + 40) { G.items.splice(G.items.indexOf(t), 1); continue; }
    if (t.age > 14 && RNDS[t.type] && t.type !== 'rs') { G.items.splice(G.items.indexOf(t), 1); continue; } // 약실에서 뽑은 탄은 줍지 않고, 탄피처럼 잠시 뒤 사라진다
    if (t.age > .8 && t.type === 'rs' && Math.abs(t.x - G.p.x) < 14 && Math.abs(t.y - G.p.y) < 20 && ammoFor(RNDS[t.type])) { ammoFor(RNDS[t.type]).inv.loose++; G.items.splice(G.items.indexOf(t), 1); Snd.slot(); }
    if (t.age > .35 && autoTake(t) && Math.abs(t.x - G.p.x) < 15 && Math.abs(t.y - G.p.y) < 24) take(t);
  }
}
function bounce(q) { // 탄피가 바닥에 닿는다. 튈 때마다 간격이 줄다가(영상에서는 0.35, 0.2, 0.15초 …) 잘게 떨며 멈춘다
  const v = Math.min(q.vy, q.up || 999); q.n = (q.n || 0) + 1; if (v < 26 || q.n > 7) { q.rest = true; if (!q.dud) Snd.tink(q.cal, q.x, v, true); return; }
  if (q.dud) Snd.round(q.cal, q.x); else Snd.tink(q.cal, q.x, v); q.vy = -v * (q.dud ? .3 : q.n === 1 ? rand(.44, .56) : rand(.54, .7)); q.up = -q.vy; q.vx *= rand(.55, .9);
}
function effects(dt) {
  for (const q of G.parts) { q.t -= dt; q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.stick && q.vy > 0 && solid(q.x, q.y)) { R(decal(q.x, q.y, 24), q.col, q.x - q.s, Math.floor(q.y / TS) * TS + rand(0, 1.5), q.s * rand(1.5, 4), .5); q.t = 0; } } G.parts = G.parts.filter(q => q.t > 0);
  for (const q of G.cases) { q.t += dt; if (q.rest) continue; q.vy += 700 * dt; if (tile(q.x + q.vx * dt, q.y) && !tile(q.x, q.y)) q.vx *= -.4; /* 벽에 맞으면 튕겨 나온다 */ q.x += q.vx * dt; q.y += q.vy * dt; q.r += dt * 14; if (q.vy > 0 && tile(q.x, q.y)) { q.y = Math.floor(q.y / TS) * TS - 1; bounce(q); } } G.cases = G.cases.filter(q => q.t < 14 && q.y < G.H + 20);
  Nade.live(dt); for (const a of [G.tracers, G.flashes]) for (let i = a.length; i--;) if ((a[i].t -= dt) <= 0) a.splice(i, 1); gore(dt); vicStep(dt); G.shake = Math.max(0, G.shake - dt * 26);
}
function hold(dt) {
  const e = G.b.events[0]; if (!G.hold && e && G.p.x > e.x && !(G.heli >= 0)) { G.hold = { ...e, t: e.time, sp: .5, n: 0 }; say('구조 신호 발신! 헬기가 올 때까지 버텨라'); Snd.siren(); }
  if (G.hold) { const h = G.hold; h.t -= dt; h.sp -= dt; if (h.sp <= 0 && G.z.length < 11 * HORDE && h.t > 3) { const el = h.time - h.t; h.sp = (rand(1.5, 2.6) - el * .012) / HORDE; h.n++; const right = h.n % 3 === 0, k = Math.random() < .22 ? 'runner' : Math.random() < .4 ? 'strider' : 'walker'; const z = addZ(k, right ? h.r - 20 : 149.5 * TS, right ? 30 : 13 * TS); z.awake = true; } if (h.t <= 0) { G.hold = null; G.heli = 0; say('헬기 도착! 착륙 지점으로'); } }
  if (G.heli >= 0) { G.heli = Math.min(1, G.heli + dt / 3); }
}
function clearStage() { Snd.win(); game.mode = 'clear'; game.sel = 0; const s = G.stat, acc = s.shots ? s.hits / s.shots : 1, sc = acc * 45 + (s.heads / Math.max(1, s.kills)) * 30 + Math.max(0, 25 - s.deaths * 9); s.rank = sc > 72 ? 'S' : sc > 56 ? 'A' : sc > 40 ? 'B' : 'C'; const o = 'SABC', id = G.st.id; if (!game.best[id] || o.indexOf(s.rank) < o.indexOf(game.best[id])) game.best[id] = s.rank; store.set('best', game.best); game.save = null; store.set('save', null); }
const LESSON = [
  ['F로 파우치에서 탄창을 꺼내고, R로 총에 끼운다', () => gunOf('pistol').mag], ['C로 탄창 밑을 쳐서 단단히 고정한다. 급탄 고장이 줄어든다', () => gunOf('pistol').mag?.tapped], ['Q를 짧게 눌러 약실에 한 발을 올린다', () => gunOf('pistol').chamber === 'live'], ['E로 슬라이드 뒤를 쳐서 약실을 완전히 닫는다. 불발, 탄피 걸림, 이중 급탄이 줄어든다', () => G.sealed], ['Q를 길게 누르면 노리쇠를 살짝 당겨 약실을 확인한다', () => cur().checking], ['R을 길게 누르면 탄창을 빼서 잔탄을 본다. 놓으면 다시 끼운다', () => G.peeked && !gunOf('pistol').busy],
  ['커서를 표적에 대고 우클릭을 누르고 있으면 조준한다. 표적을 3번 맞힌다', () => (G.tHits || 0) >= 3], ['조준한 채 마우스를 올리면 머리, 내리면 다리를 겨눈다. 머리를 맞힌다', () => G.focusHead], ['Caps Lock으로 대기 자세를 바꾼다. 로우 레디는 회복, 하이 레디는 조준이 빠르다', () => G.readied], ['적과 아이템은 커서 쪽 시야 안에서만 보인다. L로 총의 조명을 끄고 켜 본다', () => G.lamped || !rangeLamp()], ['우클릭 없이 좌클릭하면 허리에서 커서 쪽으로 지향사격한다. 5m 안에서만 믿을 수 있다', () => G.hipped], ['연달아 쏘면 명중률이 떨어진다. 사이를 두어 3발 쏜다', () => (G.calm || 0) >= 3], ['V로 밀어내기. 가까운 적을 총열로 떠밀어 거리를 벌린다', () => G.shoved], ['스페이스바로 자세를 바꾼다. 중심축은 덜 정확하지만 연사와 스태미나에 유리하다', () => G.stanced], ['슬라이드가 뒤로 고정될 때까지 탄창을 비운다', () => gunOf('pistol').locked], ['긴급 재장전: R을 빠르게 두 번, F, R, 그리고 Q를 짧게', () => gunOf('pistol').chamber === 'live' && !gunOf('pistol').locked], ['마우스 휠로 파우치에서 다음에 꺼낼 탄창을 고른다', () => G.wheeled], ['맞바꾸기: F로 탄창을 들고, 휠로 다른 탄창을 골라 F를 누른다', () => G.swapped], ['전술 재장전: 탄창이 꽂힌 채 왼손에 새 탄창을 들고 R. 조준 중에도 된다', () => G.tacked],
  ['J를 누르고 쏘면 고장이 난다. 안내를 보고 해결한다', () => (G.cleared || 0) > 0 || G.dudOk], ['산탄총을 든다(Tab으로 장총 변경). 약실이 비었을 때 R이면 바로 넣는다', () => G.ported], ['R로 튜브를 채우고 B로 해제, 두 발 쏜다. M870 MCS는 쏜 뒤 Q로 펌프', () => (G.sg || 0) >= 2], ['스페이스바로 컴피티션 자세로 바꾸고, 조준을 푼 채 R로 두 발씩 넣는다', () => G.dualed], ['Tab으로 자동소총을 고른다. F, R, Q, B 두 번이면 연발. 10발 쏜다', () => (G.rf || 0) >= 10], ['Tab으로 MP5를 고른다. Q를 빠르게 두 번 눌러 노리쇠를 뒤에 걸고, 다시 Q로 내려친다', () => G.slapped], ['Tab으로 M10을 고른다. R로 실린더를 열고, 다시 R을 눌러 낱탄을 채우고, Q로 닫는다', () => G.revved], ['더블액션은 좌클릭을 조금 길게 누른다. E를 길게 눌러 미리 코킹하거나 B로 싱글액션으로 바꿔 본다', () => cur().d.rev && cur().cocked], ['훈련 끝! Esc를 눌러 스테이지로 나가자. 여기 남아 연습해도 된다', () => false]
];
function lessons() { const g = cur(); if (G.stat.shots !== G.ls) { if (g.fam === 'shotgun') G.sg = (G.sg || 0) + 1; if (small(g.fam)) G.rf = (G.rf || 0) + 1; G.ls = G.stat.shots; } if (g.chamber === 'dud') G.dud = true; else if (G.dud) G.dudOk = true; if (LESSON[G.lesson][1]()) { G.lesson++; Snd.save(); } }

// ---------- 화면 ----------
const glow = {}; function glowOf(col) { const k = col.join(); if (!glow[k]) { const c = mk(64, 64), g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, `rgba(${k},1)`); g.addColorStop(.35, `rgba(${k},.5)`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(0, 0, 64, 64); glow[k] = c.canvas; } return glow[k]; }
function lightIn(x, y, r, col, a, top, bot) { // 한 층 안에만 비치는 빛: 층 밖으로 나가는 위아래를 잘라 낸다
  const y0 = Math.max(y - r, top), y1 = Math.min(y + r, bot); if (y1 <= y0) return; lc.globalAlpha = a; const k = 128 / (r * 2); lc.drawImage(glowOf(col), 0, (y0 - y + r) * k, 128, (y1 - y0) * k, (x - r) / 2, y0 / 2, r, (y1 - y0) / 2); lc.globalAlpha = 1;
}
function light(x, y, r, col, a = 1) { lc.globalAlpha = a; lc.drawImage(glowOf(col), (x - r) / 2, (y - r) / 2, r, r); lc.globalAlpha = 1; }
function drawItem(c, t, x, y) {
  const bx = (a, b, w, h) => { R(c, '#08070b', x - w / 2 - .5, y + 5.5 - h, w + 1, h + 1); R(c, a, x - w / 2, y + 6 - h, w, h); R(c, b, x - w / 2, y + 6 - h, w, 1.5); R(c, 'rgba(255,255,255,.35)', x - w / 2, y + 6 - h, w, .5); R(c, 'rgba(0,0,0,.35)', x - w / 2, y + 5, w, 1); R(c, 'rgba(0,0,0,.3)', x + w / 2 - .5, y + 6 - h, .5, h); if (w > 8 && w < 13) { R(c, 'rgba(255,245,215,.75)', x - w / 2 + 1.5, y + 8.5 - h, w - 3, 2); R(c, 'rgba(40,24,10,.7)', x - w / 2 + 2, y + 9 - h, w - 6, .5); } };
  if (GUNS[t.type]) { c.save(); c.translate(Math.round(x), Math.round(y + 3)); bodyGun(c, t.type, 0, true, 0, t.gun ? t.gun.mods : G.st.arena || !railed(t.type) ? {} : { laser: 'light' }); c.restore(); return; }
  switch (t.type.startsWith('dmag:') ? 'dmag:' : t.type) {
    case 'shells': bx('#9c2424', '#e8665a', 11, 7); break; case 'magbox': bx(t.open ? '#3c4230' : '#56633f', t.open ? '#4d5540' : '#8a9a66', 24, 13); R(c, '#0d0b10', x - 8, y - 4, 16, 5); if (!t.open) for (let i = 0; i < 4; i++) { R(c, '#2c2f36', x - 7.5 + i * 4, y - 6, 3, 7); R(c, '#8d939f', x - 7.5 + i * 4, y - 6, 3, .5); } break;
    case 'mag9': case 'dmag9': case 'mag5': case 'dmag5': case 'dmag7': case 'dmag4': case 'dmags': case 'dmagp': case 'dmagt': case 'dmaga': case 'dmagh': case 'dmag6': case 'dmagb': case 'dmagk': case 'dmag:': { const f = t.type.startsWith('dmag:') ? AUTO[t.type] : t.type === 'dmagb' ? 'm249' : t.type === 'dmag7' ? 'mk14' : t.type === 'dmag4' ? 'ak74' : t.type === 'dmags' ? 'ks12' : t.type === 'dmagp' ? 'm45' : t.type === 'dmagt' ? 'mp9' : t.type === 'dmaga' ? 'apc9' : t.type === 'dmagh' ? 'g28' : t.type === 'dmag6' ? 'm7' : t.type === 'dmagk' ? 'mp5' : t.type.endsWith('9') ? 'pistol' : 'rifle', q = magGun(f), ty = q ? q.type : f, kd = q && q.mods.mag; c.save(); c.translate(hq(x), hq(y + (GUNS[f].fam !== 'pistol' && f !== 'pistol' && kd === 'ext' ? 2 : 4.3))); c.rotate((f === 'm249' ? 0 : f === 'pistol' || GUNS[f].fam === 'pistol' ? 1.1 : 1.72) + (t.spin && t.vy ? t.age * 11 - 3 : 0)); /* spin: 쳐낸 탄창은 돌며 날아간다 */ c.scale(.9, .9); if (f === 'pistol' || GUNS[f].fam === 'pistol') c.translate(kd === 'ext' ? 2 : .8, kd === 'ext' ? -5 : -3); else if (f === 'm249') c.translate(-7.5, -8.5); else c.translate(f === 'mp5' ? -6 : f === 'mp9' ? -4.5 : f === 'apc9' ? -7 : f === 'g28' ? -5.5 : f === 'm7' ? -5 : isAk(f) ? -8 : -4.2, -3); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; blit(c, magSprite(ty, kd, t.type[0] === 'd' ? t.n : 30, q && q.mods.ammo), -10, -6); c.restore(); break; } // 바닥에 누운 탄창
    case 'crate': bx(t.open ? '#4a4232' : '#7a6538', t.open ? '#5d533e' : '#c2a35c', 26, 15); R(c, t.open ? '#0d0b10' : '#f0dc9a', x - 5, y - 3, 10, 5); break; 
    default: R(c, t.type === 'rs' ? '#d9433a' : '#f0c765', x - 2, y + 4, 4, 2);
  }
}
function drawWorld() {
  if (!Sim.on) { drySoon(); Pace.turn(); figI = 0; } const c = wc, sh = G.shake, cam = hq(G.cam + (sh ? rand(-sh, sh) * .5 : 0)), p = G.p, g = cur(), th = G.st.theme;
  c.setTransform(HD * FINE, 0, 0, HD * FINE, 0, 0); c.imageSmoothingEnabled = FINE < 1; const cy = hq(G.camY); if (th === 'apt') { const far = Sim.on && Sim.far, sx = (far ? far.x : cam) * (G.img.parts ? Math.min(1, 3300 / G.W) : 1), /* 도심은 하늘 그림보다 훨씬 길어 하늘을 더 느리게 옮긴다 */ oy = hq(-40 - (far ? Math.max(0, far.y) : cy) / (G.H - VH) * 24); if (far) { c.save(); c.translate(-far.dx, -far.dy); c.scale(far.k, far.k); } blit(c, G.sky, -sx * .25, oy); if (Day.second && Day.fade > 0) { c.globalAlpha = Day.fade; blit(c, Day.second, -sx * .25, oy); c.globalAlpha = 1; } Apt.back(c, game.time, cam, oy); if (far) c.restore(); } else if (G.def) Outer.back(c, cam); else blit(c, G.sky, -cam * .25, 0); Rain.back(c, cam, cy); c.save(); c.translate(-cam, hq(sh ? rand(-sh, sh) * .4 : 0) - cy); { const x0 = Math.max(0, cam - 8), w0 = Math.min(G.W - x0, SW + 16); if (G.img.parts) Metro.draw(c, G.img, x0, cy, w0, SH); else c.drawImage(G.img, x0 * HD, cy * HD, w0 * HD, SH * HD, x0, cy, w0, SH); } Rain.ground(c, cam, cy); const vis = x => x > cam - 60 && x < cam + SW + 60; if (th === 'apt') for (const f of G.b.fx) if (vis(f.x) && f.y > cy - 40 && f.y < cy + SH + 60) Apt.mid(c, game.time, f); if (G.raid) Raid.doors(c, cam, cy); if (th === 'hospital') Ward.mid(c, game.time, cam, cy);
  for (const b of G.b.boards) { const X = b.x * TS + 8 + (b.sh > 0 ? rand(-1, 1) : 0), y = (b.y + b.h) * TS, sd = b.x * 1.37; Raid.edgeDoor(c, X, y, Raid.STEEL[hash(sd) * 3 | 0], b.h * TS - 2); for (const k of (b.pl ??= Raid.barsOf(sd, 3)).slice(0, Math.ceil(b.hp / 20))) Raid.nailEdge(c, X, y, k, -1, false, 3.4); } // 판자로 막은 문. 맞을수록 판자가 떨어진다
  for (const b of G.b.barrels) { const x = b.x - 7, y = b.y - 21; R(c, '#08070b', x - .5, y - .5, 15, 21.5); ['#8e2420', '#c23d33', '#e8695a', '#d9493d', '#b8352c', '#97261f', '#6f1a17'].forEach((k, i) => R(c, k, x + i * 2, y, 2, 21)); for (const k of [0, 6.5, 13.5, 20]) { R(c, '#4e1210', x, y + k, 14, 1); R(c, '#f0897a', x, y + k - .5, 14, .5); } P(c, '#ffd25e', [[x + 7, y + 7.5], [x + 10.5, y + 13], [x + 3.5, y + 13]]); R(c, '#1a1008', x + 6.5, y + 9.5, 1, 2); R(c, '#1a1008', x + 6.5, y + 12, 1, .5); R(c, '#3a3f4a', x + 9, y - 1, 3, 1); for (let i = 0; i < 6; i++) R(c, 'rgba(70,24,14,.7)', x + 1 + hash(i + b.x) * 12, y + 15 + hash(i) * 4, 1, 1 + hash(i + 4) * 2); }
  for (const t of G.b.targets) { R(c, '#22252c', t.x - 1, t.y - 12, 3, 12); const k = t.hit > 0 ? '#fff' : '#d8d2c0'; R(c, '#0b0a10', t.x - 8, t.y - 28, 16, 20); R(c, k, t.x - 7, t.y - 27, 14, 18); R(c, '#0b0a10', t.x - 5, t.y - 37, 10, 10); R(c, k, t.x - 4, t.y - 36, 8, 8); R(c, '#d6493c', t.x - 3, t.y - 22, 6, 6); R(c, '#fff', t.x - 1, t.y - 20, 2, 2); }
  if (G.b.heli && G.heli >= 0) heli(c, 169.5 * TS, 208 - (1 - G.heli) ** 2 * 210);
  for (const z of G.corpses) if (vis(z.x)) veil(c, z, () => drawCorpse(c, z));
  for (const t of G.items) if (vis(t.x)) veil(c, t, () => drawItem(c, t, t.x, t.y));
  if (G.def) drawDef(c); const herd = on => { for (const z of G.z) if (vis(z.x) && inFront(z) === on) veil(c, z, () => drawLiving(c, z)); }; if (G.raid) Raid.drawFolk(c, vis); if (Intro.on) Intro.world(c); herd(false); for (const v of G.vics) if (vis(v.x)) drawVic(c, v); herd(true); if (!Sim.on) inkAhead();
  for (const q of G.gibs) if (vis(q.x) && q.vis > .02) { c.save(); c.globalAlpha = q.vis; c.translate(hq(q.x), hq(q.y)); c.rotate(q.r); blit(c, q.img, -20, -20); c.restore(); }
  const cut = Ride.clip(c, p); if (!Sim.on && !(game.mode === 'clear' && G.b.heli) && !meVic() && !Ride.hid(p)) { const a = p.aim - p.rec * p.face, dead = game.mode === 'dead'; gunAt = null; Nvg.warm(outlined(c, p.x, p.y - (dead ? 4 : 0), p.face, dead ? -Math.min(1, game.dt * 3) * 1.5 * p.face : 0, t => (Intro.on ? Intro.figure : drawPlayer)(t, { mark: gunMark, kit: Nvg.has ? { nv: Nvg.pose() } : undefined, nvr: Nvg.reach(), crouch: p.crouch, phase: p.phase, amp: p.amp, run: p.amp > 2, sprint: p.sprint, ready: p.rdy, aim: p.face > 0 ? a : Math.PI - a, gun: g.d.clip && g.fam !== 'pistol' ? g.type : g.fam, model: g.type, wield: Gear.pose() || Nade.pose(), tool: Gear.slung(), back: (handsFull() ? G.guns.filter(q => q.d.slot === 'long') : backGuns()).map(q => ({ type: q.type, mag: q.mag, mods: q.mods, fresh: q === G.slung && !handsFull() })), semi: g.semi, mods: g.mods, slip: slipOf(g.type, g.mods), low: g.mods.fore === 'vert' || g.mods.fore === 'rvg' ? 3 : g.mods.fore === 'bvg' ? 2.5 : g.mods.fore === 'ang' || g.mods.fore === 'kag' ? 2 : 0, slide: g.d.rev ? g.pose : g.d.belt ? g.handle : g.slide, lid: g.lidK || 0, lay: g.layK || 0, wide: !!g.d.rev && g.locked, cock: !g.gas && !g.jam, time: G.t, shove: Grab.pose() || p.shove, jabLow: p.jabLow, focus: p.focus, hip: ease(p.hip) * (1 - p.load), one: p.one, alt: p.alt, load: p.load, sw: p.sw / SWITCH, rec: p.rec, lean: p.lean, kb: clamp(p.v.x * .3, -1.5, 4), swap: (G.swap || 0) / .3, mem: p.mem, act: g.act && g.act.name, actK: g.act ? Math.min(1, g.act.t / g.act.dur) : 0, rack: g.mot === 'hand' || g.checking, reach: g.reach, mag: !!(g.peek && !g.d.belt || g.inv.hand), peek: !!g.peek && !g.d.belt, look: G.tube || !!g.peek && !!g.d.belt, check: !!g.peek && !g.d.belt || G.tube || !!(g.magHeld && g.act && !g.isTube && !g.d.belt && g.mag && (g.act.name === 'out' || (g.act.name === 'tac' && g.act.t < .2))), oldN: g.swapOld === null ? (g.mag ? g.mag.n : 0) : g.swapOld, magN: g.act && g.act.n ? g.act.n : g.peek ? g.peek.n : g.inv.hand ? g.inv.hand.n : 1, inGun: g.d.belt ? !!g.mag : g.isTube || (!!g.mag && !(g.act && g.act.name === 'out')) || (!!g.act && g.act.name === 'tac' && g.act.t / g.act.dur > .74) }), !dead && p.inv > 0 && Math.floor(p.inv * 14) % 2 === 1), p.x, p.y, p.face, Grab.sick()); }
  if (cut) c.restore(); if (G.raid) Raid.rails(c); for (const q of G.cases) { c.save(); c.translate(Math.round(q.x), Math.round(q.y)); if (!q.rest) c.rotate(q.r); const sg = q.type === 'shotgun', bg = sg || q.type === 'm2'; R(c, sg ? '#d9433a' : q.type === 'link' ? '#5d6069' : '#f0c765', -1, -.5, bg ? 3 : q.type === 'pistol' ? 1.5 : q.type === 'mk14' ? 3 : 2.5, bg ? 1.5 : 1); if (sg) R(c, '#e3b75a', -1, -.5, 1, 1.5); c.restore(); }
  for (const q of G.parts) if (Sim.on || seenAt(q.x, q.y) || game.mode === 'dead') R(c, q.col, q.x, q.y, q.s, q.s); Nade.world(c, vis); if (G.def && cam > G.W - VW - 100) Outer.front(c, G.W); c.restore();
  if (th === 'roof') { c.fillStyle = 'rgba(170,190,240,.35)'; for (let i = 0; i < 90; i++) { const x = ((RAIN[i][0] - game.time * 130 - cam * .8) % 700 + 700) % 700 - 30, y = (RAIN[i][1] + game.time * RAIN[i][2]) % 230; c.fillRect(x | 0, y | 0, 1, 9); } } else if (th === 'gate') for (let i = 0; i < (G.def ? 9 : 34); i++) R(c, i % 3 ? '#ff9a4a' : '#ffd98a', ((i * 97 + Math.sin(game.time + i) * 20 + game.time * 24 - cam * .7) % 660 + 660) % 660, 256 - (i * 53 + game.time * (18 + i % 5 * 8)) % 256, 1, 1);
  Rain.front(c, cam, cy);
  // 조명: 반 해상도로 계산해 곱한다
  lc.globalCompositeOperation = 'source-over'; lc.fillStyle = `rgb(${Day.on ? Day.amb : G.st.ambient})`; lc.fillRect(0, 0, SW / 2, SH / 2 + 17); Day.outdoors(cam, cy); lc.globalCompositeOperation = 'lighter'; if (G.b.wins) for (const [x, y, w, h, a] of G.b.wins) if (x + w > cam && x < cam + SW && y + h > cy && y < cy + SH) { lc.fillStyle = `rgba(255,226,212,${a < 1 ? a * Day.glass : a})`; lc.fillRect((x - cam) / 2, (y - cy) / 2, w / 2, h / 2); } lc.save(); lc.translate(0, -cy / 2);
  for (const l of G.b.lights) if (l.x > cam - 160 && l.x < cam + SW + 160) { const f = l.fl === 1 ? (Math.sin(game.time * 13 + l.x) + Math.sin(game.time * 31 + l.x) > 1.2 ? .25 : 1) : l.fl === 2 ? .8 + Math.sin(game.time * 9 + l.x) * .12 : l.fl ? Apt.level(l, game.time) : 1; if (l.fy) { if (f > .02 && l.fy > cy - 20 && l.fy - 96 < cy + SH) { const k = f * (l.dr ? Ward.seen(l.dr) : 1), h = l.fh || 88; lightIn(l.x - cam, l.y, l.r * 1.7, l.col, .8 * k, l.fy - h, l.fy + 9); if (l.fh) lightIn(l.x - cam, l.fy - 8, l.r * 1.1, l.col, .32 * k, l.fy - h, l.fy + 9); } continue; } light(l.x - cam, l.y, l.r * 1.7, l.col, .8 * f); if (!G.b.goal) light(l.x - cam, 200, l.r * 1.1, l.col, .32 * f); }
  Nvg.gain(cam); if (G.raid) Raid.fog(cam); if (!Sim.on) light(p.x - cam, p.y - 20, 75, [110, 110, 130], .7); if (deadK()) light(meVic() ? meVic().x - cam : p.x - cam, p.y - 16, 150, [170, 140, 140], .8 * deadK());
  const ride = game.mode === 'ride'; if (!Sim.on && lampOn() && game.mode !== 'dead' && !ride) lampLight(cam);
  for (const f of G.flashes) light(f.x - cam, f.y, f.boom ? 260 : f.dim < 1 ? 60 : 170 * Math.max(1, f.big * 1.25), f.boom ? [255, 170, 80] : [255, 215, 140], f.dim < 1 ? .5 : 1); if (G.def) defLight(cam); lc.restore(); if (G.hold) light(320, 40, 420, [255, 40, 30], .18 + .16 * Math.sin(game.time * 5));
  if (!ride && !Sim.on) shadeOut(cam, cy); c.globalCompositeOperation = 'multiply'; c.imageSmoothingEnabled = true; c.drawImage(lc.canvas, 0, 0, SW / 2 * HD, SH / 2 * HD, 0, 0, SW, SH); c.imageSmoothingEnabled = FINE < 1; c.globalCompositeOperation = 'source-over';
  Rain.glow(c, cam, cy); // 스스로 빛나는 것
  c.save(); c.translate(-cam, -cy); if (th === 'apt') Apt.front(c, game.time); else if (th === 'hospital') Ward.front(c, game.time); for (const t of G.tracers) { c.globalAlpha = .7; L(c, '#ffe9a8', t.x0, t.y0, t.x1, t.y1, 1); c.globalAlpha = 1; }
  if (!Sim.on && lampOn() && game.mode !== 'dead' && !ride) lampHaze(c);
  { const q = !irOn() && laserRay(); if (q) drawLaser(c, q, ...lzTint(g.mods.laser)); } // 레이저: 표적지시기에서 처음 닿는 곳까지
  if (!Sim.on) Nade.arc(c); for (const f of G.flashes) if (!f.boom) { c.save(); c.translate(Math.round(f.x), Math.round(f.y)); c.rotate(f.a); const s = f.big; P(c, '#ffb03a', [[0, -4 * s], [16 * s, -1], [16 * s, 1], [0, 4 * s]]); P(c, '#fff6cf', [[0, -2 * s], [10 * s, 0], [0, 2 * s]]); if (f.mg) { const k = f.mg * s; for (const v of [-1, 1]) { P(c, '#ff9a2e', [[-2, 0], [2, 0], [5 * k, v * 6 * k]]); P(c, '#fff0b8', [[-1, 0], [1, 0], [3 * k, v * 3.5 * k]]); } P(c, '#ffd36b', [[4, -1.5], [22 * k, 0], [4, 1.5]]); } c.restore(); }
  for (const z of G.z) if (z.awake && !resting(z) && !(z.fall > 0) && vis(z.x)) if (z.eye && z.vis > .3) { const t = stairTilt(z), x = z.x + z.face * z.eye[0], y = z.y + z.eye[1], e = t ? tilted(z, t, x, y) : { x, y }; R(c, `rgba(255,226,120,${.85 * z.vis})`, e.x - .5, e.y, 1, .5); }
  { const v = meVic(); if (v && v.eye) R(c, 'rgba(255,226,120,.85)', v.x + v.face * v.eye[0] - .5, v.y + v.eye[1], 1, .5); }
  for (const s of G.b.signs) if (vis(s.x) && s.w) { c.globalAlpha = .55; T(c, s.s, s.x + 6, s.y, s.col, 11, 'left', null); c.globalAlpha = 1; }
  if (!Sim.on) { if (G.raid) { Ride.glow(c); if (!Intro.on && !ride) Raid.drawChem(c, cam); } Nvg.screen(c, cam, cy); } // 야시경은 빛나는 것까지 모두 한 색으로 만든다
  if (Sim.on) { c.restore(); return; } if (G.def) drawDefWorldUi(c); else if (G.st.id !== 'range' && !G.b.heli && !G.raid) { const x = G.b.exit, y = (G.b.goal || 208) - 58; R(c, '#7cf0a0', x, y, 2, 58); if (th === 'apt') T(c, '목표 ▶', x - 5, y + 14, '#7cf0a0', 9, 'right'); else T(c, '출구 ▶', x + 4, y - 4, '#7cf0a0'); } if (game.mode === 'play' && p.near) { const n = p.near; T(c, [n.up && 'W 위층', n.dn && 'S 아래층'].filter(Boolean).join('   '), p.x, p.y - 48, '#fff3c4', 9, 'center'); } const od = G.raid && game.mode === 'play' && !p.near && Raid.shuttable(); if (od && !Raid.jammed(od)) T(c, 'V 문 닫기', p.x, p.y - 48, '#fff3c4', 9, 'center'); const nd = game.mode === 'play' && !p.near && !od && G.b.doors.find(d => !d.open && d.y === p.y && Math.abs(d.x * TS + 8 - p.x) < 34); if (nd) T(c, G.raid ? Raid.doorTip(nd) : 'V 문 밀기', p.x, p.y - 48, '#fff3c4', 9, 'center');
  const it = game.mode === 'play' && !Grab.on() && target(); if (it) { const s = it.type === 'crate' ? 'F 재보급' : it.type === 'magbox' ? `F 탄창 챙기기 (${Object.values(it.stock).reduce((a, b) => a + b, 0)})` : `F ${ITEM[it.type][0]} 줍기`; T(c, s, it.x, Math.min(it.y - 16, G.p.y - 46), '#fff3c4', 11, 'center'); } if (game.mode === 'play') Grab.mark(c); if (G.raid) { if (Intro.on) Intro.marks(c); else if (!ride) Raid.marks(c); } c.restore();
}
function heli(c, x, y) {
  const X = Math.round(x), Y = Math.round(y); P(c, '#0d1014', [[X - 40, Y - 34], [X - 16, Y - 48], [X + 26, Y - 48], [X + 40, Y - 36], [X + 104, Y - 40], [X + 104, Y - 33], [X + 40, Y - 22], [X + 26, Y - 10], [X - 28, Y - 10], [X - 44, Y - 22]]); P(c, '#4d6350', [[X - 38, Y - 33], [X - 15, Y - 46], [X + 25, Y - 46], [X + 39, Y - 35], [X + 102, Y - 38], [X + 102, Y - 35], [X + 39, Y - 24], [X + 25, Y - 12], [X - 27, Y - 12], [X - 41, Y - 22]]); P(c, '#a9dbe6', [[X - 37, Y - 31], [X - 15, Y - 44], [X - 8, Y - 44], [X - 8, Y - 27], [X - 38, Y - 24]]); R(c, '#1a221c', X + 2, Y - 40, 18, 27); R(c, '#e8f0d8', X + 26, Y - 34, 8, 2); R(c, '#e8f0d8', X + 29, Y - 37, 2, 8);
  R(c, '#0d1014', X - 34, Y - 2, 62, 2); L(c, '#0d1014', X - 20, Y - 10, X - 24, Y - 2, 2); L(c, '#0d1014', X + 16, Y - 10, X + 20, Y - 2, 2); R(c, '#0d1014', X + 3, Y - 56, 3, 9); const w = 78 * Math.abs(Math.sin(game.time * 26)) + 12; R(c, '#c9d2cc', X + 4 - w, Y - 57, w * 2, 2); R(c, '#4d6350', X + 100, Y - 54, 6, 20); const t = 11 * Math.abs(Math.sin(game.time * 31)) + 2; R(c, '#c9d2cc', X + 103, Y - 45 - t, 1, t * 2);
}
function drawHud() {
  const c = cx, p = G.p, g = cur(); R(c, '#14161d', 0, PY, VW, GH - PY); R(c, '#2c303c', 0, PY, VW, 1); // 움직이는 심박은 바로 그리고, 나머지 칸은 바뀐 프레임에만 다시 그린다(lay.js)
  const pane = (key, x, w, fn) => Lay.draw(c, key, x, PY, w, GH - PY, c => { R(c, '#14161d', x, PY, w, GH - PY); R(c, '#2c303c', x, PY, w, 1); fn(c); }), act = Nade.out() ? Nade : Gear.out() ? Gear : null; pane('hud.list', 114, 108, hudList);
  if (act) pane('hud.act', 222, VW - 222, c => { hudBack(c); act.hud(c); }); else { pane('hud.gun', 222, 206, c => { hudBack(c); hudGun(c); }); pane('hud.hand', 428, 72, hudHand); pane('hud.pouch', 500, VW - 500, hudPouch); }
  Lay.draw(c, 'hud.badge', VW - 124, PY - 22, 124, 20, c => { Nade.badge(c); Nvg.badge(c); });
  // 왼쪽: 상태
  const hc = Grab.sick() ? '#b9d84a' : p.hp > 65 ? '#6fd08c' : p.hp > 30 ? '#ffb347' : '#ff5a4d'; R(c, '#0b0d12', 6, PY + 5, 104, 24); let py = PY + 18; const sp = p.hp > 65 ? 40 : p.hp > 30 ? 60 : 90;
  for (let x = 0; x < 72; x++) { const u = ((x + Math.floor(game.time * sp)) % 44), y = PY + 18 + (p.hp <= 0 ? 0 : u === 20 ? -4 : u === 22 ? -10 : u === 23 ? 7 : u === 25 ? 2 : u > 30 && u < 35 ? -2 : 0); R(c, hc, 10 + x, Math.min(y, py), 1, Math.abs(y - py) + 1); py = y; }
  T(c, Grab.sick() ? '감염' : p.hp > 65 ? '양호' : p.hp > 30 ? '부상' : '위험', 84, PY + (Grab.sick() ? 16 : 21), hc); if (Grab.sick()) T(c, Grab.clock(), 84, PY + 27, p.inf < 60 && game.time % 1 < .5 ? '#ff8b7a' : '#e8edf2', 9);
  [['상체', p.up, p.tired ? '#ff5a4d' : '#ffb26b'], ['하체', p.st, p.st < 25 ? '#ff5a4d' : '#7fa8d8']].forEach((b, i) => { T(c, b[0], 7, PY + 44 + i * 16, '#a9b0c0', 9); R(c, '#0b0d12', 30, PY + 37 + i * 16, 80, 7); R(c, b[2], 30, PY + 37 + i * 16, 80 * b[1] / 100, 7); });
}
const hudBack = c => { V(c, ['#465064', '#333b4b', '#252b38'], 226, PY + 5, 198, 60); R(c, '#5b667c', 226, PY + 5, 198, .5); for (let x = 236; x < 424; x += 14) R(c, 'rgba(255,255,255,.025)', x, PY + 6, .5, 59); }; // 검은 총이 묻히지 않게 바탕을 밝힌다
function hudList(c) { // 무기 목록
  const g = cur();
  const fit = (q, y, k) => { const tip = muzzleOf(q.type, q.mods)[0] / GUNS[q.type].size, s = Math.min(k, 43 / (15 + tip)); c.translate(Math.min(146, 173 - tip * s), y); c.scale(s, s); }; // 총열이 긴 총도 번호와 이름을 가리지 않게 칸에 맞춘다
  if (G.gear) [0, 1, 2].forEach(i => { const q = i < 2 ? inSlot(i) : null, y = PY + 5 + i * 20.5, on = i === 2 ? Gear.out() : q === g && !handsFull(), k = G.gear.k; R(c, on ? '#3b4256' : '#1b1e27', 116, y, 104, 19); if (on) R(c, '#ffcf6b', 116, y, 2, 19); T(c, i + 1 + '', 121, y + 14, q || i === 2 && k ? '#e8edf2' : '#444a58'); c.save(); c.beginPath(); c.rect(118, y, 100, 19); c.clip(); if (q) { fit(q, y + 10, .86); handGun(c, q.type, 0, !!q.mag, 0, q.mods); } else if (i === 2 && k) Gear.draw(c, k, 134, y + 10.5, 0, 1.35); c.restore(); T(c, q ? q.d.short : i === 2 && k ? Gear.KIND[k].name : '비어 있음', i === 2 || !q ? 168 : q.d.short.length > 5 ? 170 : 175, y + 14, on ? '#fff' : q || i === 2 && k ? '#8790a3' : '#4d5464', i === 2 ? 9 : 11); });
  else SLOTS.forEach((s, i) => { const q = inSlot(i), y = PY + 5 + i * 31, on = q === g && !Nade.out(); R(c, on ? '#3b4256' : '#1b1e27', 116, y, 104, 29); if (on) R(c, '#ffcf6b', 116, y, 2, 29); T(c, i + 1 + '', 121, y + 19, q ? '#e8edf2' : '#444a58'); if (q) { c.save(); fit(q, y + 15, 1); handGun(c, q.type, 0, !!q.mag, 0, q.mods); c.restore(); } T(c, q ? q.d.short : '비어 있음', q ? 175 : 168, y + 19, on ? '#fff' : q ? '#8790a3' : '#4d5464'); });
}
function hudGun(c) {
  const p = G.p, g = cur(), v = g.inv;
  // 가운데: 총 확대. 자세가 바뀌어도 돌거나 움직이지 않는 옆모습이고, 조작과 반동만 따라간다
  c.save(); c.beginPath(); c.rect(226, PY + 6, 198, 59); c.clip(); const w0 = ease((G.swap || 0) / .3), ext = g.mods.mag === 'ext', [gx, gy, gk] = { m249: [(g.mods.barrel ? 150 : 131) - (g.mods.muzzle ? 19 : 0), 22, .55], m10: [212, 35, .46], m45: g.mods.muzzle ? [156, 32, .44] : [224, g.mods.sight === 'rmr' ? 18 : 13, .49], pistol: g.mods.muzzle ? [186, 34, .46] : [219, g.mods.sight === 'rmr' ? 17 : 11, .52], rifle: [(g.mods.muzzle ? 136 : 150) + m4Cut(g.mods)[0] / 2, ext ? 19 : 25, .56], ak74: g.mods.muzzle === 'can' ? [116, ext ? 20 : 26, .53] : [143, ext ? 19 : 25, .56], ks12: g.mods.muzzle === 'can' ? [114, ext ? 16 : 24, ext ? .46 : .54] : [126, ext ? 16 : 24, ext ? .46 : .55], mcx: [160, ext ? 19 : 25, .56], mp5: [g.mods.muzzle ? 160 : 182, ext ? 19 : 25, .56], apc9: g.mods.sight ? [g.mods.muzzle ? 160 : 196, 37, .37] : g.mods.muzzle ? [160, 22.5, .37] : [190, 18, .41], mp9: g.mods.sight ? [g.mods.muzzle ? 149 : 186, 37, .41] : g.mods.muzzle ? [166, 21, .42] : [190, 18.5, .44], m7: [g.mods.muzzle ? 128 : 148, ext ? 22 : 24, ext ? .43 : .48], g28: g.mods.sight ? (g.mods.muzzle ? [173, 27, .45] : [184, 26, .5]) : g.mods.muzzle ? [122, 21, .5] : [142, 21, .5], mk14: g.mods.muzzle ? [128, ext ? 20 : 26, .53] : [145, ext ? 19 : 25, .56], shotgun: g.mods.muzzle ? [127, 30, .5] : g.mods.mag === 'ext' ? [156, 28, .56] : [168, 28, .56], m1014: g.mods.muzzle ? [150, 29, .56] : [160, 25, .66] }[isAk(g.type) ? 'ak74' : g.type] || KIT[g.type].hud(g); const cut = (isCan(g.mods.muzzle) || g.mods.muzzle === 'warden') && CANX[g.type] ? Math.max(0, (g.mods.muzzle === 'warden' ? wardEnd(g.type) : canEnd(g.type, g.mods.muzzle)) - m4Cut(g.mods)[0] - (g.mods.barrel === 'short' ? 37 : g.mods.barrel === 'm18' ? 20 : 0) + gx - 277 - 95 / gk) : 0; /* cut: 긴 소음기의 끝이 칸을 넘으면 그만큼 왼쪽으로 */ /* gk: 탄창이 오르내리는 것까지 칸 안에 보이는 배율 */ const tall = g.mods.sight === 't2', hk = tall ? gk * .875 : gk, hy = tall ? 1.5 / hk + 4 + 39 * sizeOf(MOUNT[g.type], 'sight.t2') - MOUNT[g.type].sight[1] : gy; /* T-2는 열린 덮개까지 높이가 39칸이라 총을 조금 줄이고 내려 그린다 */ c.translate(325, PY + 5); c.scale(hk, hk); c.translate(-277, -4); drawGunBig(c, g, gx - cut, hy + w0 * 70, p.v.x - thrust(p.shove) * 26); c.restore();
  if (g.d.rev && g.slide > .5) T(c, `실린더 ${g.left} / ${g.d.cap}`, 419, PY + 61, g.left ? '#ffe3a1' : '#ff8b7a', 11, 'right');
  if (g.checking) { const s = { live: [`약실: ${AMMONAME[g.mods.ammo] || '실탄'}`, '#ffd98a'], spent: ['약실: 빈 탄피', '#ff8b7a'], dud: ['약실: 불발탄', '#ff8b7a'] }[g.chamber] || ['약실: 비었음', '#ff8b7a']; T(c, s[0], 419, PY + 61, s[1], 11, 'right'); if (g.isTube) { const r = g.tube / g.d.cap; T(c, `튜브: ${r === 0 ? '비었음' : r < .4 ? '한두 발' : r < .8 ? '절반쯤' : '묵직함'}`, 231, PY + 61, '#cfd6e2'); } }
  if ((g.peek || G.tube || v.hand) && !g.d.rev && !(g.act && (g.act.name === 'tac' || g.act.name === 'bump' || g.d.belt && g.act.name === 'in'))) { // 잔탄 표시: 빼서 보는 탄창, 튜브, 왼손에 든 탄창
    const n = g.peek ? g.peek.n : G.tube ? g.tube : v.hand.n, s = `${g.peek || G.tube ? '' : '왼손 '}잔탄 ${n} / ${g.d.cap}`; c.font = '12px G11'; const w = Math.ceil(c.measureText(s).width) + 16, x = g.fam === 'pistol' ? 422 - w : g.d.belt ? 274 : 228, y = PY + (g.checking ? 28 : 45); // 권총은 손잡이 밑판을 가리지 않게 오른쪽에
    R(c, '#0b0d12', x, y, w, 18); R(c, n ? '#ffcf6b' : '#ff5a4d', x, y, 2, 18); T(c, s, x + 8, y + 13, n ? '#ffe3a1' : '#ff8b7a');
  }
  if (g.d.belt && !g.act && !g.peek) T(c, g.jam ? '노리쇠 걸림' : g.locked ? '노리쇠 후퇴' : g.gas ? '' : '노리쇠 전진', 419, PY + 42, g.jam ? '#ff8b7a' : g.locked ? '#8fe0a0' : '#ffb26b', 9, 'right'); // 오픈볼트: 뒤에 걸려 있어야 쏠 수 있다
  if (g.d.modes.length > 1) T(c, `B ${MODE_NAME[g.mode]}`, 420, PY + 17, g.mode === 'safe' ? '#6fd08c' : g.mode === 'auto' ? '#ff6a5a' : '#ffb26b', 11, 'right');
  if (hasZoom(g) && !g.checking) T(c, `Alt+휠 ${powerOf(g)}배`, 419, PY + 52, '#bfe6ff', 9, 'right');
  T(c, `Space ${g.stance.name}`, 231, PY + 16, g.alt ? '#ffcf6b' : '#cfd6e2', 9);
  if (g.seal > 0 && !g.checking && !(g.fam === 'pistol' && (g.peek || v.hand))) T(c, `E 완전 폐쇄 ${g.seal}발`, 419, PY + 62, '#8fe0a0', 9, 'right'); // 폐쇄를 확인한 효과가 남은 발수
  if (hasLaser(g) && !g.checking) T(c, `L ${lampWord(g)} ${RAIL.on ? '켬' : '끔'}`, 231, PY + 62, RAIL.on ? '#bfe6ff' : '#6b7385', 9);
  c.font = '10px G9'; { const s = `Caps ${READY[game.ready].name}`, auto = g.d.modes.length > 1, ax = auto ? 241 + Math.ceil(c.measureText(`Space ${g.stance.name}`).width) : 420, low = g.d.rev || g.type === 'mp9' || g.type === 'apc9' || g.mods.sight && g.d.slot !== 'side' || auto && ax + c.measureText(s).width > 374; // 조준경을 단 장총, 자세 이름이 길어 발사 방식 글자와 겹치는 총은 둘째 줄에 적는다
    T(c, s, low ? 231 : ax, PY + (low ? 28 : 16), p.focus > .5 ? '#6b7385' : game.ready ? '#ffb26b' : '#8fc7ff', 9, low || auto ? 'left' : 'right'); }
}
function hudHand(c) { // 오른쪽: 왼손
  const g = cur(), v = g.inv;
  R(c, '#1b1e27', 430, PY + 5, 68, 60); T(c, g.d.belt && g.peek ? '탄통' : '왼손', 434, PY + 17, '#8790a3'); const hm = g.peek || v.hand; if (hm) { c.save(); c.beginPath(); c.rect(430, PY + 19, 68, 46); c.clip(); if (g.mods.mag === 'pmag') { c.translate(456, PY + 34.5); c.scale(.58, .58); } else { c.translate(458, PY + (g.fam === 'pistol' ? 26 : 23)); c.scale(.62, .62); } /* PMAG는 총 속에 드는 목까지 그려 길다 */ c.translate(0, magNeck(g.type, g.mods.mag)); drawMag(c, g.type, hm.n, g.d.cap, true, g.mods.mag, g.mods.ammo); c.restore(); } else if (g.mot === 'hand') T(c, g.isTube && !g.semi ? '펌프질' : '당기는 중', 434, PY + 42, '#cfd6e2'); else if (g.act) T(c, g.act.label, 433, PY + 42, '#cfd6e2', 9); else T(c, '비어 있음', 434, PY + 42, '#4d5464');
  if (g.act) { R(c, '#0b0d12', 433, PY + 59, 62, 4); R(c, '#ffcf6b', 433, PY + 59, 62 * g.act.t / g.act.dur, 4); }
}
function hudPouch(c) { // 주머니
  const g = cur(), v = g.inv;
  R(c, '#1b1e27', 504, PY + 5, 130, 60); c.save(); c.translate(10, PY + 21); c.scale(1, .76); c.translate(0, -PY - 23); // 탄창과 산탄은 높이만 줄여 그린다
  const gap = v.mags.length > 6 ? 15 : v.mags.length > 5 ? 16 : 18; // 맨 왼쪽은 늘 빈 칸, 탄창은 그 오른쪽부터
  if (!g.isTube && !g.d.rev) { const x = 500, on = v.hand && v.sel === v.mags.length; if (on) R(c, '#ffcf6b', x + 4, PY + 63, 5, 2); for (let k = 0; k < 34; k += 4) { R(c, on ? '#ffcf6b' : '#4d5464', x, PY + 25 + k, 1, 2); R(c, on ? '#ffcf6b' : '#4d5464', x + 12, PY + 25 + k, 1, 2); } for (let k = 0; k < 13; k += 4) { R(c, on ? '#ffcf6b' : '#4d5464', x + k, PY + 25, 2, 1); R(c, on ? '#ffcf6b' : '#4d5464', x + k, PY + 58, 2, 1); } }
  if (g.d.rev) for (let i = 0; i < Math.min(36, v.loose); i++) { const x = 500 + i % 12 * 10, y = PY + 24 + (i / 12 | 0) * 13; R(c, '#b98a4a', x + .5, y, 4, 4); R(c, '#f0c765', x, y + 4, 5, 6); R(c, '#fff0b0', x + 1, y + 4, 1, 6); } // 리볼버의 낱탄
  else if (!g.isTube) v.mags.slice(0, 7).forEach((n, i) => { const x = 500 + (i + 1) * gap, f = n / g.d.cap, on = i === v.sel; if (on) { R(c, '#ffcf6b', x - 2, PY + 23, 17, 38); R(c, '#ffcf6b', x + 4, PY + 63, 5, 2); } R(c, '#0b0d12', x, PY + 25, 13, 34); R(c, '#4a5162', x + 1, PY + 26, 11, 32); R(c, '#0b0d12', x + 3, PY + 28, 7, 27); if (n) R(c, f === 1 ? '#f0c765' : '#a8762f', x + 3, PY + 55 - Math.max(4, Math.round(f * 3) * 9), 7, Math.max(4, Math.round(f * 3) * 9)); if (n && g.mods.ammo) R(c, g.mods.ammo === 'ap' ? '#15161a' : '#ffe0c8', x + 3, PY + 55 - Math.max(4, Math.round(f * 3) * 9), 7, 2); R(c, '#2a2e3a', x - 1, PY + 57, 15, 3); });
  else for (let i = 0; i < Math.min(24, v.loose); i++) { const x = 500 + i % 12 * 10, y = PY + 25 + (i / 12 | 0) * 18; R(c, '#c23a34', x, y, 6, 10); R(c, '#e8665a', x + 1, y, 1, 10); R(c, '#e2b04a', x, y + 10, 6, 4); } c.restore();
  T(c, g.boxed ? `${AMMONAME[g.mods.ammo] ? AMMONAME[g.mods.ammo] + ' ' : ''}${g.d.belt ? '탄통' : '탄창'} ${v.mags.length}개` : `${g.isTube ? '산탄' : '낱탄'} ${v.loose}발`, 510, PY + 17, '#e8edf2'); T(c, g.d.rev ? g.view ? 'R 놓으면 닫기' : g.locked ? 'R 한 발 넣기  Q 닫기' : 'R 실린더 열기' : g.peek ? g.d.belt ? '남은 탄띠 확인' : 'R 놓으면 끼우기' : g.isTube ? (g.alt ? 'R 두 발씩 넣기' : g.canPort ? 'R 약실에 넣기' : 'R 한 발 넣기') : v.hand ? `${g.mag ? 'R 교환' : 'R 끼우기'}  F ${v.sel < v.mags.length ? '바꾸기' : '넣기'}` : v.mags.length ? '휠 고르기  F 꺼내기' : g.d.belt ? '탄통 없음' : '탄창 없음', 510, PY + 64, '#8790a3');
}
function drawOverlay() {
  const c = cx, p = G.p, cam = G.cam;
  if (p.hp < 35 || p.hurt > 0) { const a = (clamp((35 - p.hp) / 70, 0, .45) + p.hurt * .35) * (1 - deadK() * .65), g = c.createRadialGradient(320, PY / 2, 130, 320, PY / 2, 370); g.addColorStop(0, 'rgba(140,10,16,0)'); g.addColorStop(1, `rgba(140,10,16,${a})`); c.fillStyle = g; c.fillRect(0, 0, VW, PY); }

  if (Grab.sick() && game.mode === 'play') { const a = .1 + .22 * Grab.worse() + .05 * Math.sin(game.time * 2.4), g = c.createRadialGradient(320, PY / 2, 150, 320, PY / 2, 370); g.addColorStop(0, 'rgba(96,120,20,0)'); g.addColorStop(1, `rgba(96,120,20,${a})`); c.fillStyle = g; c.fillRect(0, 0, VW, PY); } // 감염이 퍼질수록 가장자리가 탁해진다
  if (G.name > 0 && game.mode === 'play' && G.st.id !== 'range') { c.globalAlpha = Math.min(1, G.name); const nm = G.raid ? Raid.title() : [G.st.name, G.st.sub]; T(c, nm[0], 320, 58, '#fff', 24, 'center'); T(c, nm[1], 320, 80, '#ffcf6b', 11, 'center'); c.globalAlpha = 1; }
  if (G.def) drawDefHud(c); else if (Intro.on) { /* 안내는 Intro.hud가 맨 위에 그린다 */ } else if (G.raid) Raid.hud(c); else if (G.st.id === 'range') { R(c, 'rgba(10,12,18,.82)', 0, 0, VW, 24); T(c, `훈련 ${Math.min(G.lesson + 1, LESSON.length)}/${LESSON.length}`, 10, 16, '#ffcf6b'); T(c, G.lesson < 20 && !G.guns.some(g => g.type === 'pistol') ? 'Tab으로 글록 19X를 고르면 처음부터 배울 수 있다. 다른 총으로 그냥 연습해도 된다' : LESSON[G.lesson][0], 84, 16, '#fff'); T(c, 'Tab 무기 구성   X 총기 개조   N 야시경', 630, 40, '#ffcf6b', 11, 'right'); }
  else if (G.b.fs) { const f = G.b.fs, n = clamp(Math.round((f[0] - p.y) / (f[0] - f[1])) + 1, 1, f.length); R(c, 'rgba(10,12,18,.72)', 296, 5, 48, 17); T(c, `${n}층`, 320, 18, '#fff', 11, 'center'); }
  else { const w = 150; R(c, 'rgba(10,12,18,.6)', 245, 6, w, 5); R(c, '#e8edf2', 245, 6, w * clamp(p.x / G.b.exit, 0, 1), 5); for (const q of G.b.cps) R(c, q.on ? '#7cf0a0' : '#ffcf6b', 245 + w * q.x / G.b.exit, 4, 2, 9); }
  if (G.hold) T(c, `헬기 도착까지 ${Math.ceil(G.hold.t)}초`, 320, 30, '#ff8b7a', 11, 'center');
  if (G.msgT > 0) { c.globalAlpha = Math.min(1, G.msgT * 2); T(c, G.msg, 320, PY - 28, '#fff', 11, 'center'); c.globalAlpha = 1; }
  if (game.hints && G.hintT > 0 && G.hint) { c.font = '12px G11'; const w = Math.ceil(c.measureText(G.hint).width) + 16; R(c, 'rgba(20,14,8,.88)', 320 - w / 2, PY - 21, w, 18); R(c, '#ffcf6b', 320 - w / 2, PY - 21, 2, 18); T(c, G.hint, 320, PY - 8, '#ffe3a1', 11, 'center'); }
  if (game.mode === 'play' && !aiming()) { if (mouse.y < PY) { const [x, y] = Scope.onView(mouse.x, mouse.y).map(Math.round);
    if (p.hip > .3 && !p.sprint) { // 지향사격: 탄이 퍼지는 폭을 괄호로 보여 준다. 5m 밖이면 붉어진다
      const d = hipDist(), far = d > SURE, r = Math.round(clamp(hipSpread(cur(), d) * d * .55 * ZOOM, 5, 60)); for (const [k, o] of [['#000', 1], [far ? '#ff6a5a' : '#ffcf6b', 0]]) for (const q of [-1, 1]) { R(c, k, x + 1 - 5 - o, y + 1 + q * r - o, 11 + o * 2, 1 + o * 2); for (const t of [-5, 5]) R(c, k, x + 1 + t - o, y + 1 + q * r - (q > 0 ? 3 : 0) - o, 1 + o * 2, 4 + o * 2); } T(c, far ? '5m 밖' : '지향', x + 12, y + 5, far ? '#ff8b7a' : '#ffcf6b');
    } R(c, '#000', x - 1, y - 1, 5, 5); R(c, p.tired ? '#ff8b7a' : '#cfd6e2', x, y, 3, 3); } } // 조준하지 않을 때는 커서만 보인다
  else if (game.mode === 'play') { // 조준점은 겨눈 곳에, 작은 점은 마우스 위치에. 팔에 힘이 빠지면 두 배로 벌어진다
    const lock = p.tgt && !p.sprint, [x, y] = Scope.onView((p.ax - cam) * ZOOM, (p.ay - G.camY) * ZOOM).map(Math.round), [mx, my] = Scope.onView(mouse.x, mouse.y), d = Math.hypot(p.ax - p.x, p.ay - p.y + 23), r = Math.round(clamp(3 + spreadOf(cur()) * (p.tired ? 1 / WEAK : 1) * d * .55 * ZOOM, 3, 52) * Scope.z), col = p.sprint ? '#777' : '#ff3b3b';
    if (y < PY && (lock || mouse.y < PY)) for (const [k, o] of [['#000', 1], [col, 0]]) { const w = 2 + o * 2, l = 6 + o * 2; R(c, k, x - r - 6 - o, y - o, l, w); R(c, k, x + r + 2 - o, y - o, l, w); R(c, k, x - o, y - r - 6 - o, w, l); R(c, k, x - o, y + r + 2 - o, w, l); } // 검은 테두리를 둘러 어떤 배경에서도 보이게 한다
    const hc = lock && y < PY ? hitChance(cur()) : null; if (hc !== null) T(c, `${Math.round(hc * 100)}%`, x - r - 8, y + 5, hc >= .8 ? '#8fe0a0' : hc >= .5 ? '#ffcf6b' : '#ff8b7a', 11, 'right');
    R(c, col, x, y, 2, 2); if (lock && my < PY - 3) { R(c, '#000', mx, my, 3, 3); R(c, '#cfd6e2', mx, my, 2, 2); }  }
}
// ---------- 메뉴 ----------
const go = m => { game.mode = m; game.sel = m === 'title' && Tap.on ? Tap.SIMROW : 0; if (m === 'title') Sim.off(); }, resume = () => { game.mode = 'play'; };
function buttons() { if (game.mode === 'ride') return [];
  if (game.mode === 'shop') return shopButtons(); if (game.mode === 'loadout') return loadoutButtons(); if (game.mode === 'muster') return Raid.buttons(); if (game.mode === 'camp') return Camp.buttons(); if (game.mode === 'setup') return Setup.buttons(); if (game.mode === 'field') return Field.buttons(); if (game.mode === 'simset') return Sim.buttons();
  const s = game.save, ds = store.get('defend', null), DEFI = STAGES.findIndex(q => q.arena), col = (l, x, y, w = 190) => l.filter(Boolean).map((b, i) => ({ ...b, x, y: y + i * 27, w, h: 23 }));
  if (game.mode === 'title') return Tap.title([{ t: `캠페인: ${Camp.LAST}일`, sub: Camp.line(), fn: Camp.open }, { t: '수색 섬멸', sub: '장소 여섯 곳 중에 골라 간다', fn: Raid.open }, { t: '격리거점 방어', sub: ds ? `스테이지 ${ds.wave + 1}부터 이어 한다` : '격리 거점을 끝까지 지킨다', fn: () => { Camp.leave(); startStage(DEFI, null, ds); } }, { t: '시뮬레이션', sub: '감염자 한 명을 만들고 지켜본다', fn: Sim.open }, { t: '훈련: 사격장', sub: '처음이라면 총부터 익힌다', fn: () => { Camp.leave(); startStage(0); } }, { t: '설정', sub: '음량과 자동 조준', fn: Setup.open }].map((b, i) => ({ ...b, x: Title.X0, y: Title.Y0 + i * Title.STEP, w: 152, h: Title.ROWH }))); // 인트로와 스테이지(1~4번)는 메뉴에서 뺐다. 코드는 남아 있다
  if (game.mode === 'select') return [...STAGES.map((q, i) => ({ t: q.name, sub: q.sub, best: game.best[q.id], fn: () => q.id === 'raid' ? Raid.open() : startStage(i), x: 90, y: 58 + i * 37, w: 460, h: 35 })), { t: '돌아가기', fn: () => go('title'), x: 90, y: 322, w: 130, h: 23 }];
  const day = Camp.on && (G.raid || G.def); if (day && game.mode === 'clear') return [{ t: `이어서 방어 준비: ${Day.TIMES[Camp.defTime()].name}`, fn: Camp.resume, x: 24, y: 318, w: 190, h: 26 }, { t: '메인 화면으로', fn: () => go('title'), x: 222, y: 318, w: 150, h: 26 }]; const redo = { t: G && G.def ? '방어를 다시 준비' : '오늘 출동을 다시 준비', fn: Camp.resume }; if (game.mode === 'pause' && Sim.on) return col(Sim.menu(), 40, 110); if (game.mode === 'pause' && Intro.on) return col(Intro.menu(), 40, 110); if (game.mode === 'pause') return col([{ t: '계속하기', fn: resume }, G.st.id === 'range' && { t: '무기 구성', fn: openLoadout }, G.st.id === 'range' && { t: '총기 개조', fn: openRangeBench }, day ? redo : G.raid ? { t: '새 건물로 다시', fn: Raid.open } : G.st.id !== 'range' && { t: s && s.stage === G.i ? '체크포인트부터 다시' : G.def ? '1스테이지부터 다시' : '스테이지 처음부터', fn: retry }, { t: `조작 도움말: ${game.hints ? '켬' : '끔'}`, fn: () => { game.hints = !game.hints; store.set('hints', game.hints); } }, { t: '설정', fn: Setup.open }, { t: '메인 화면으로', fn: () => go('title') }], 40, 110);
  if (!menuUp()) return []; if (game.mode === 'dead') return col([day ? redo : G.raid ? { t: '새 건물로 다시', fn: Raid.open } : { t: s && s.stage === G.i ? '체크포인트부터 다시' : G.def ? '1스테이지부터 다시' : '스테이지 처음부터', fn: retry }, { t: '메인 화면으로', fn: () => go('title') }], 225, 122);
  if (game.mode === 'clear' && G.raid) return [{ t: '새 건물로 출동', fn: Raid.open, x: 24, y: 318, w: 190, h: 26 }, { t: '메인 화면으로', fn: () => go('title'), x: 222, y: 318, w: 150, h: 26 }];
  if (game.mode === 'clear') return col([G.i > 0 && STAGES[G.i + 1] && !STAGES[G.i + 1].arena && { t: '다음 스테이지', fn: () => startStage(G.i + 1) }, { t: '메인 화면으로', fn: () => go('title') }], 225, 268);
  return [];
}
const handsFull = () => Gear.out() || Nade.out(); // 총이 아닌 것을 손에 들고 있는지
const KEYS = [['A D / S / W', '이동 / 앉기 / 계단: W 위로, S 아래로'], ['Shift', '달리기'], ['우클릭 누르기', '조준: 가슴, 올리면 머리, 내리면 다리'], ['좌클릭', '조준 중 발사. 연달아 쏘면 명중률 하락'], ['Caps Lock', '대기 자세: 로우 레디 / 하이 레디'], ['R', '탄창 빼기, 끼우기 / 산탄 / M10 실린더 열기'], ['F 다음 R', '전술 재장전: 총과 왼손의 탄창 교환'], ['R 길게', '잔탄 확인, 놓으면 자동으로 끼우기'], ['R 빠르게 두 번', '긴급: 탄창을 바로 버리기'], ['Q 짧게', '장전, 펌프질, M10 닫기 / H&K 두 번: 고정'], ['Q 길게', '약실 확인'], ['휠', '파우치에서 탄창 고르기'], ['F1 / F2 / F3', '명령할 동료: 전체 / 레드팀 / 블루팀'], ['휠 클릭', '동료에게 명령: 휠이나 커서로 고르고 클릭'], ['F', '탄창 꺼내기 / 줍기 / 동료에게서 탄창 받기'], ['C', '탄창 쳐서 고장 해결, 예방'], ['E', '노리쇠 전진: 고장 예방 / M10 길게: 코킹'], ['G', 'M67 수류탄: 좌클릭 누르면 핀, 놓으면 투척, R 쿠킹'], ['B', '안전 / 단발 / 연발, M10 더블 / 싱글액션'], ['Space', '자세 바꾸기: 조준 자세 / 장전 자세'], ['L / N / Alt+휠', '조명, 레이저(길게: 고르기) / 야시경 / 배율'], ['V', '밀어내기, 붙잡은 좀비 떼어 내기, 문, 제압'], ['T / Z / V 두 번', '살피기, 대피 / 포박, 풀기 / 멈추라고 명령'], ['1 2 / 3', '권총, 장총 / 특수 장비(수색 섬멸)'], ['H / M / F11 / Esc', '도움말 / 소리 / 전체 화면 / 멈춤, 설정']];
const deadTitle = c => T(c, G.def && G.def.lost ? '격리 거점이 무너졌다' : meVic() && meVic().ill ? '감염으로 사망' : '사망', 320, G.def ? 56 : 66, '#ff8b7a', 24, 'center'); // 쓰러지는 순간부터 뜨고, 단추는 연출 뒤에 나온다
function drawMenu() {
  const c = cx, m = game.mode;
  if (m === 'title') Title.draw(c); else if (m === 'camp') Camp.draw(c); else if (m === 'setup') Setup.draw(c); else if (m === 'select') { R(c, '#120e22', 0, 0, VW, GH); T(c, '스테이지 선택', 90, 48, '#fff', 24); }
  else if (!menuUp()) { deadTitle(c); if (game.dt > 2) T(c, 'Enter 건너뛰기', 630, PY - 8, '#8790a3', 9, 'right'); return; } else { if (m === 'dead') { const f = clamp((game.dt - fallShow()) * 2, 0, 1) * (1 - turnK() * .4), k = c.createLinearGradient(0, 0, 0, PY); k.addColorStop(0, `rgba(30,3,7,${.86 * f})`); k.addColorStop(.6, `rgba(30,3,7,${.6 * f})`); k.addColorStop(1, `rgba(30,3,7,${.12 * f})`); c.fillStyle = k; } else c.fillStyle = 'rgba(9,10,16,.93)'; c.fillRect(0, 0, VW, m === 'dead' ? PY : GH);
    if (m === 'pause') { T(c, '잠시 멈춤', 40, 84, '#fff', 24); if (Sim.on) Sim.keys(c); else KEYS.forEach((k, i) => { T(c, k[0], 268, 15 + i * 14.2, '#ffcf6b'); T(c, k[1], 384, 15 + i * 14.2, '#e8edf2'); }); }
    if (m === 'dead' && G.def) { deadTitle(c); T(c, G.def.day ? `${Camp.label(G.def.day)} 거점 방어   처치 ${G.stat.kills}` : `스테이지 ${G.def.wave}까지 버텼다   처치 ${G.stat.kills}   번 코인 ${G.def.earned}`, 320, 84, '#fff', 11, 'center'); if (!G.def.day) T(c, `최고 기록: 스테이지 ${game.best.defend}`, 320, 104, '#ffcf6b', 11, 'center'); }
    else if (m === 'dead') deadTitle(c);
    if (m === 'clear' && G.raid) Raid.result(c); else if (m === 'clear') { const s = G.stat; T(c, `${G.st.name} 돌파`, 320, 70, '#fff', 24, 'center'); T(c, G.b.heli ? '헬기가 떠오른다. 살아남았다' : '다음 구역으로', 320, 94, '#ffcf6b', 11, 'center'); [['걸린 시간', `${s.time / 60 | 0}분 ${Math.floor(s.time % 60)}초`], ['처치', `${s.kills}`], ['명중률', `${s.shots ? Math.round(s.hits / s.shots * 100) : 0}%`], ['머리 명중', `${s.heads}`], ['겪은 고장', `${s.jams}`], ['쓰러진 횟수', `${s.deaths}`]].forEach((r, i) => { T(c, r[0], 210, 126 + i * 21, '#a9b0c0'); T(c, r[1], 310, 126 + i * 21, '#fff'); }); T(c, s.rank, 400, 208, '#ffcf6b', 72); } }
  buttons().forEach((b, i) => { if (b.hid) return; const on = i === game.sel, ttl = m === 'title', px = b.px || (ttl ? 9 : 12); R(c, on ? ttl ? '#f4f2ec' : '#e9b23f' : ttl ? 'rgba(10,9,10,.72)' : 'rgba(30,32,46,.92)', b.x, b.y, b.w, b.h); if (!on) R(c, ttl ? 'rgba(255,255,255,.35)' : '#4d5268', b.x, b.y + b.h - 1, b.w, 1); T(c, b.t, b.x + px, b.y + (ttl ? 15.5 : 16), on ? '#1a1206' : b.off && ttl ? '#8b8790' : '#fff', 11, 'left', on ? null : '#000'); if (b.sub && ttl) { if (on) T(c, b.sub, b.x, Title.Y0 + Title.STEP * 6 + 10, '#f4f2ec', 9); } else if (b.sub) T(c, b.sub, b.x + px, b.y + 30, on ? '#4a3610' : '#a9b0c0', 11, 'left', null); if (b.best) T(c, b.best, b.x + b.w - 34, b.y + 32, on ? '#1a1206' : '#ffcf6b', 24, 'left', null); });
}
function draw() { if (game.mode === 'simset') { Sim.draw(); cv.style.cursor = 'default'; return; } if (game.mode === 'field') { Field.draw(); cv.style.cursor = 'default'; return; } if (game.mode === 'muster') { Raid.draw(); cv.style.cursor = 'default'; return; } if (game.mode === 'loadout') { drawLoadout(cx); if (!rangeBench) buttons().forEach((b, i) => drawLoadoutButton(cx, b, i === game.sel)); cv.style.cursor = 'default'; return; } if (game.mode === 'shop') { drawShop(); cv.style.cursor = 'default'; return; } if (G && !['title', 'select', 'camp', 'setup'].includes(game.mode)) { if (Sim.on) Sim.world(cx); else { Scope.tick(); drawWorld(); figI = -1; cx.drawImage(wc.canvas, ...(game.mode === 'dead' ? deathCam() : Scope.box()).map(v => v * HD), 0, 0, VW, PY); } if (game.mode === 'ride') { Ride.overlay(cx); cv.style.cursor = 'none'; return; } if (Sim.on) Sim.hud(cx); else { drawHud(); drawOverlay(); Pace.meter(cx); } if (Intro.on) Intro.hud(cx); } if (game.mode !== 'play') drawMenu(); if (DEMO.on) demoHud(cx); if (Outage.on) Outage.hud(cx); if (Peek.on && game.mode === 'play') Peek.hud(cx); cv.style.cursor = game.mode === 'play' && !Sim.on ? 'none' : 'default'; }

// ---------- 연결 ----------
const canvasFocus = () => cv.focus({ preventScroll: true });
const at = e => { const r = cv.getBoundingClientRect(); if (r.height > r.width) return Scope.steer(clamp((e.clientY - r.top) / r.height * VW, 0, VW), clamp((r.right - e.clientX) / r.width * GH, 0, GH)); /* 세워 든 폰에서는 화면이 옆으로 돌아가 있다 */ Scope.steer(clamp((e.clientX - r.left) / r.width * VW, 0, VW), clamp((e.clientY - r.top) / r.height * GH, 0, GH)); };
const over = () => buttons().findIndex(b => b.hit ? b.hit(mouse.x, mouse.y) : mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h);
addEventListener('keydown', e => { const on = game.mode === 'play'; if (/^Alt/.test(e.code) && on && !e.ctrlKey && !e.metaKey) { e.preventDefault(); if (!e.repeat) keys[e.code] = true; return; } /* Alt는 휠과 함께만 쓴다(배율) */ if (e.ctrlKey || e.metaKey || e.altKey && !on) return; if (e.code === 'Tab' && !(G && (G.def || G.st.id === 'range') && ['play', 'shop', 'loadout', 'field'].includes(game.mode))) return; if (/^F[123]$/.test(e.code) && !(G && G.raid && game.mode === 'play')) return; if (/^(Key[A-Z]|F[1-4]$|Digit[1-6]|Space|Arrow|Shift|Escape|Enter|Tab|CapsLock)/.test(e.code)) { if (document.activeElement && document.activeElement.tagName === 'BUTTON' && (e.code === 'Enter' || e.code === 'Space')) return; e.preventDefault(); Snd.start(); if (!e.repeat) { keys[e.code] = true; press(e.code); } } });
addEventListener('keyup', e => { if (/^Alt/.test(e.code) && keys[e.code]) { e.preventDefault(); /* 브라우저 메뉴로 넘어가지 않게 */ } if (e.code === 'KeyQ') releaseQ(); if (e.code === 'KeyL') releaseL(); if (e.code === 'KeyR') releaseR(); keys[e.code] = false; });
let wheelAt = 0; cv.addEventListener('wheel', e => { if (game.mode === 'field') { e.preventDefault(); return Field.wheel(Math.sign(e.deltaY)); } if (game.mode === 'simset') { if (Sim.roll(Math.sign(e.deltaY))) e.preventDefault(); return; } if (e.deltaY && Modding.movable && game.mode !== 'play' && buttons().some(b => b.kind === 'track')) { e.preventDefault(); if (e.timeStamp - wheelAt < 50) return; wheelAt = e.timeStamp; return Modding.step(-Math.sign(e.deltaY)); } if (game.mode !== 'play') return; e.preventDefault(); if (Sim.on) return Sim.wheel(e.deltaY * (e.deltaMode ? 33 : 1)); if (!e.deltaY || e.timeStamp - wheelAt < 70) return; wheelAt = e.timeStamp; if (Raid.cueing()) Raid.turn(Math.sign(e.deltaY)); else if (e.altKey && hasZoom(cur())) press(e.deltaY < 0 ? 'ZoomIn' : 'ZoomOut'); /* 배율 */ else wheel(Math.sign(e.deltaY)); }, { passive: false });
addEventListener('mousemove', e => { at(e); if (G && mouse.r) G.p.part = clamp(G.p.part + e.movementY * GH / cv.getBoundingClientRect().height / Scope.z, -24, 24); if (game.mode !== 'play') { if (Modding.drag(e.buttons & 1)) return; const i = over(); if (i >= 0) game.sel = i; if (game.mode === 'setup') Setup.move(); if (game.mode === 'simset') Sim.slide(); } else if (Raid.cueing()) Raid.hover(); });
cv.addEventListener('mousedown', e => { e.preventDefault(); canvasFocus(); Snd.start(); at(e); if (Sim.on && game.mode === 'play') { if (e.button === 0) Sim.click(); return; } if (e.button === 1 && game.mode === 'play' && G.raid) Raid.cue(); /* 휠 클릭: 동료에게 명령 */ if (e.button === 2) { mouse.r = true; if (G) G.p.part = 0; } if (e.button === 0) { if (game.mode === 'play') { if (!(Raid.cueing() && Raid.click())) mouse.l = mouse.lp = true; } else if (!(game.mode === 'setup' && Setup.down()) && !(game.mode === 'simset' && Sim.grab())) { const i = over(), b = buttons()[i]; if (b) { Snd.ui(); b.fn(); } } } });
addEventListener('mouseup', e => { if (e.button === 0) { mouse.l = false; Setup.up(); Sim.drop(); } if (e.button === 2) mouse.r = false; }); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; if (G && G.raid) G.raid.ui = null; if (game.mode === 'play' && !game.test) { game.mode = 'pause'; game.sel = 0; } });
addEventListener('visibilitychange', () => { if (document.hidden && game.mode === 'play' && !game.test) { game.mode = 'pause'; game.sel = 0; } }); // 폰에서 다른 앱으로 넘어가면 멈춘다
function toggleFull() { const h = document.getElementById('stage'); (document.fullscreenElement ? document.exitFullscreen() : h.requestFullscreen().then(() => { if (Tap.on) Tap.lock(); })).catch(() => {}); canvasFocus(); }
document.getElementById('full').addEventListener('click', toggleFull);
addEventListener('keydown', e => { if (e.code !== 'F11' || !document.fullscreenEnabled) return; /* 전체 화면을 쓸 수 없는 곳에서는 브라우저의 F11에 맡긴다 */ if (!document.fullscreenElement && navigator.userActivation && !navigator.userActivation.isActive) return; /* F11을 누른 것만으로 전체 화면을 열 수 없는 브라우저도 마찬가지 */ e.preventDefault(); if (!e.repeat) toggleFull(); });
let last = 0, acc = 0;
function loop(t) { requestAnimationFrame(loop); /* 먼저 걸어 둔다: 한 번 오류가 나도 화면이 영영 멈추지 않는다 */ { const d = (t - last) / 1000; acc += Math.abs(d - 1 / 60) < .0012 ? 1 / 60 : Math.min(.1, d); } /* 60Hz 모니터의 작은 흔들림은 무시한다: 진행이 없는 프레임과 두 번 진행하는 프레임이 번갈아 나오지 않는다 */ last = t; if (!game.test) { let n = 0; const a = performance.now(); while (acc >= 1 / 60 - 1e-4) { acc -= 1 / 60; step(1 / 60); n++; } if (n) { const b = performance.now(); Pace.tick(n); draw(); Pace.cost(b - a, performance.now() - b); } } } // 진행이 없었으면 화면도 그대로이니 다시 그리지 않는다(주사율이 높은 모니터)
const boot = () => { Setup.load(); if (DEMO.on) demoStart('me'); if (Outage.on) Outage.start(); if (Peek.on) Peek.start(); if (Intro.demo) Intro.boot(); last = performance.now(); requestAnimationFrame(loop); };
Promise.race([Promise.all([document.fonts.load('12px G11', '가A'), document.fonts.load('10px G9', '가A')]), new Promise(r => setTimeout(r, 6000))]).then(boot, boot);
