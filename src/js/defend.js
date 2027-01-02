// 격리거점 방어: 왼쪽 끝의 격리 거점을 지킨다. 스테이지가 끝없이 이어지고, 사이마다 상점(shop.js)이 열린다
// 진행 상태는 전부 G.def에 있다. phase: prep(준비. 캠페인은 flare: 조명탄) → fight(전투) → won(정리) → 상점
const CAMPX = 9.5 * TS, NESTX = 14 * TS, GROUND = 13 * TS;
const ALLYHP = 100, CAMPHP = 700;
// 동료의 기관총. 좌표는 총 그림의 원점(손잡이) 기준이고 화면에는 size배로 줄여 그린다(실제 길이 1.26m와 1.65m를 소총과 같은 비율로). can: 총에 건 탄통의 자리, piv: 삼각대의 회전축, pin: 총이 걸리는 자리, tip: 총구, tl: 왼손의 장전 동작이 차지하는 비율, steps: [장전 중 때, 소리 번호](audio.js의 mgLoad)
const MGS = {
  m240: { name: 'M240B', cal: '7.62mm', belt: 100, first: 200, dmg: CALDMG['7.62'], pen: [4, .85], keep: .72, rpm: 650, burst: [7, 6], range: 480, spread: .024, reload: 5.2, heat: .013, flash: 1, shake: 1.2, piv: [20.5, -21], pin: [9, 1], tip: [38, -2.5], tl: 1, cases: [6, 2], links: [11, -3], size: .67, can: [14.6, -15.6], glow: [[18, 16, .3], [21, 10, .35], [23, 6, .35]], hot: [-3.5, 1.5], case: 'rifle',
    steps: [[.055, 0], [.165, 1], [.25, 2], [.33, 3], [.45, 4], [.57, 5], [.7, 6], [.78, 7]] },
  m2: { name: 'M2HB', cal: '12.7mm', belt: 100, first: 100, dmg: CALDMG['12.7'], pen: [6, .92], keep: .84, rpm: 500, burst: [5, 5], range: 960, spread: .012, reload: 6.6, heat: .011, flash: 1.5, shake: 2.2, piv: [22, -20.5], pin: [17, 3], tip: [74, -.5], tl: .8, cases: [15, 4], links: [21, -1], size: .64, can: [15.2, -14.5], glow: [[34, 32, .22], [40, 20, .3], [45, 10, .32]], hot: [-1.5, 2.5], case: 'm2',
    steps: [[.132, 1], [.2, 2], [.264, 3], [.36, 4], [.456, 5], [.56, 6], [.624, 7], [.83, 0], [.905, 0]] }
};
const ALLYGUN = { dmg: CALDMG['5.56'], head: headX('5.56'), pen: [2, .5], gap: .7, range: 340, spread: .045 }; // 기관총이 없을 때 쓰는 소총

STAGES.push({
  id: 'defend', arena: true, name: '격리거점 방어', sub: '끝없이 몰려오는 좀비로부터 거점을 지켜라', theme: 'gate', look: Outer, ambient: [116, 108, 126],
  guns: () => Camp.on ? Camp.nightGuns() : [LOAD.pistol([15, 15, 15, 15, 15])],
  build() {
    const b = new Builder(140), W3 = [255, 230, 180], FI = [255, 120, 50];
    b.lamp(3.6, 11.5, [255, 236, 200], 110).lamp(6.5, 6.4, [232, 240, 255], 130).lamp(11, 9, [255, 226, 176], 110); for (const k of Outer.POST) if (k % 3) b.lamp(k - .1, 3.4, W3, 130); for (const l of b.lights) l.street = true; // 거점의 조명과 가로등(몇은 꺼졌다)
    b.prop('car', 24).lamp(26, 11, FI, 90, 2).prop('sandbag', 40).prop('jersey', 46).prop('car', 53).lamp(56, 11, FI, 100, 2).prop('bus', 72).lamp(75, 11, FI, 80, 2).prop('jersey', 85).prop('car', 93).lamp(95, 11, FI, 90, 2).prop('sandbag', 103).prop('jersey', 109).prop('car', 117).lamp(120, 11, FI, 90, 2);
    b.barrel(33).barrel(51).barrel(70).barrel(91).barrel(107).barrel(123); b.exit = 1e9; return b;
  }
});
Object.assign(PROP, {
  jersey(c, x, y) { // 콘크리트 중앙분리대 두 개
    for (const X of [x, x + 34]) { P(c, ['#b9b4b2', '#8d8688', '#5d555b'], [[X + 3, y - 17], [X + 29, y - 17], [X + 30, y - 6], [X + 32, y - 2], [X + 32, y], [X, y], [X, y - 2], [X + 2, y - 6]]); R(c, '#dcd7d3', X + 3, y - 17, 26, .5); L(c, '#4a4348', X + 2, y - 5.5, X + 30, y - 5.5, .5); for (let i = 0; i < 4; i++) P(c, i % 2 ? '#c9a13a' : '#2b2628', [[X + 5 + i * 6, y - 14], [X + 11 + i * 6, y - 14], [X + 9 + i * 6, y - 10], [X + 3 + i * 6, y - 10]]); for (let i = 0; i < 12; i++) R(c, i % 2 ? 'rgba(40,32,36,.5)' : 'rgba(255,255,255,.18)', X + 2 + hash(i + X) * 27, y - 9 + hash(i + 5) * 8, 1 + hash(i) * 2, .5); }
  },
  bus(c, x, y) { // 불타고 버려진 시내버스
    const w = 132; P(c, ['#8a4b3c', '#6b352c', '#43211e', '#2a1514'], [[x + 3, y - 46], [x + w - 5, y - 46], [x + w, y - 40], [x + w, y - 6], [x, y - 6], [x, y - 42]]); R(c, '#b9705a', x + 4, y - 46, w - 9, .5); V(c, ['#d8cdb8', '#9c8f7c'], x + 1, y - 21, w - 2, 3); RUST(c, x + 2, y - 44, w - 6, 36, 40, 7);
    for (let i = 0; i < 7; i++) { const X = x + 6 + i * 15.5; P(c, ['#0b0a10', '#1c1a24'], [[X, y - 40], [X + 13, y - 40], [X + 13, y - 24], [X, y - 24]]); R(c, '#5a2c24', X - .5, y - 40.5, 14, .5); if (i % 3 !== 1) { P(c, 'rgba(160,190,210,.35)', [[X, y - 24], [X + 5, y - 29], [X + 3, y - 35], [X + 9, y - 30], [X + 13, y - 32], [X + 13, y - 24]]); } if (i % 2) L(c, 'rgba(10,6,8,.75)', X + 6, y - 41, X + 8, y - 46, 5); }
    P(c, ['#0a090e', '#17151c'], [[x + 115, y - 41], [x + 129, y - 41], [x + 129, y - 8], [x + 115, y - 8]]); R(c, '#6b352c', x + 121.5, y - 41, 1, 33); T(c, '702', x + 62, y - 8, '#e8dcc0', 11, 'left', null); for (const X of [x + 24, x + 94]) { P(c, '#120d10', [[X - 10, y - 6], [X - 8, y - 13], [X + 8, y - 13], [X + 10, y - 6]]); blob(c, '#1b1a20', X, y - 5, 7, 5.5, rng(3)); blob(c, '#4c4a55', X, y - 5, 3, 2.5, rng(5)); } R(c, '#ffd98a', x + w - 1, y - 14, 1.5, 3); P(c, ['#3b3338', '#1e191d'], [[x - 2, y - 8], [x + 4, y - 8], [x + 4, y - 4], [x - 2, y - 4]]);
  },
});

// ---------- 시작과 저장 ----------
function defStart(s) {
  const d = G.def = { wave: 0, phase: 'prep', t: 20, queue: [], sp: 0, coins: 0, earned: 0, total: 0, camp: { x: CAMPX, y: GROUND, hp: CAMPHP, max: CAMPHP, sh: 0, r: 4 }, ally: { x: NESTX + 46, y: GROUND, gx: NESTX, hp: ALLYHP, max: ALLYHP, down: false, aim: 0, cd: 0, kick: 0, hurt: 0, r: 2 }, mg: null, mgs: {}, bars: [], mines: [], wreck: [], flare: null, stock: { bar: 1, fence: 0, mine: 2 }, pops: [], lost: false }; // bars: 바리케이드와 펜스(k), wreck: 무너진 펜스, stock: 놓지 않고 지닌 구조물(field.js)
  G.p.x = G.p.safeX = NESTX + 82; G.cam = 0; G.name = 0;
  Day.wave(Camp.on ? Camp.turn() : s ? s.wave || 1 : 1, true); if (Camp.on) return Camp.dusk(d); // 캠페인은 소탕한 시간의 반대 시간에 막는다
  if (!s) { d.wave = 1; prep(PREP); return; }
  Object.assign(d, { wave: s.wave, coins: s.coins, earned: s.earned, nv: s.nv || '', stock: { fence: 0, ...s.stock }, bars: s.bars.map(defBar), mines: s.mines.map(x => ({ x, t: 9 })) }); if (s.mg) { const all = s.mg.all || { m240: s.mg }; for (const k in all) d.mgs[k] = { ...newMg(k), belt: all[k].belt, res: all[k].res }; d.mg = d.mgs[s.mg.kind || 'm240']; } d.camp.hp = s.camp; d.ally.hp = s.ally; d.ally.down = s.ally <= 0; if (d.ally.down) settled(fallen('ally', d.ally.gx, GROUND, 1, -1, null)); G.p.hp = s.hp; G.p.inf = s.inf || 0; d.phase = 'shop'; go('shop'); game.sel = 99;
}
const defBar = b => ({ k: b.k || 'bar', x: b.x, hp: b.hp, y: GROUND, sh: 0, r: b.k === 'fence' ? -5 : 8, ln: 0, push: 0 }); // 맵에 선 바리케이드나 펜스. r: 좀비가 때리는 거리에 더하는 값(펜스는 얇아서 바싹 붙는다), ln: 떠밀려 기운 정도, push: 여럿이 민 시간
const newMg = kind => ({ kind, belt: MGS[kind].belt, res: MGS[kind].first, cd: 0, burst: 0, rel: 0, step: 0, heat: 0, feed: 0, sway: 0, smoke: 0 }); // heat: 총열이 달아오른 정도, feed: 탄띠가 끌려 들어간 정도, sway: 탄띠의 출렁임
function mountMg(kind) { const d = G.def; d.mgs[kind] = d.mgs[kind] || newMg(kind); d.mg = d.mgs[kind]; d.mg.rel = 0; d.ally.armed = undefined; } // 산 기관총은 모두 갖고 있고, 하나만 삼각대에 건다
function defSave() { const d = G.def, all = {}; for (const k in d.mgs) all[k] = { belt: d.mgs[k].belt, res: d.mgs[k].res }; store.set('defend', { wave: doneWave(), coins: d.coins, earned: d.earned, nv: d.nv || '', mg: d.mg && { kind: d.mg.kind, all }, stock: d.stock, bars: d.bars.map(b => ({ k: b.k, x: b.x, hp: b.hp })), mines: d.mines.map(m => m.x), camp: d.camp.hp, ally: d.ally.down ? 0 : d.ally.hp, hp: Math.round(G.p.hp), inf: Math.ceil(G.p.inf || 0), guns: owned().map(gunSave), stat: G.stat }); }
function defOver() { if (Camp.on) return Camp.fell(); const d = G.def, b = +game.best.defend || 0; game.best.defend = Math.max(b, d.wave); store.set('best', game.best); store.set('defend', null); } // 쓰러지거나 거점이 무너지면 끝. 기록만 남는다

// ---------- 스테이지 ----------
const PREP = 60, doneWave = () => G.def.wave - (G.def.phase === 'prep' ? 1 : 0); // 준비 시간(초). doneWave: 끝낸 스테이지. 준비 중에는 번호가 이미 올라가 있다
function prep(t) { const d = G.def; d.phase = 'prep'; d.t = t; d.ban = 3; game.mode = 'play'; }
const LATE = 14, late = w => Math.max(0, w - LATE), early = w => Math.min(w, LATE); // 15스테이지부터는 어려워지는 폭을 줄인다
const hardOf = w => 1 + .15 * (early(w) - 1) + .006 * (early(w) - 1) ** 2 + .15 * late(w) + .006 * late(w) ** 2, countOf = w => Math.round(Math.min(62, 6 + 2.7 * (early(w) - 1) + 1.4 * late(w)) * HORDE); // 체력 배율과 좀비 수
const runOf = w => Math.max(.32, Math.min(.46, .04 + .047 * (w - 1)) - .025 * late(w)), paceOf = (k, w) => k === 'runner' ? (late(w) ? 1.02 : Math.min(1.1, 1 + .012 * (w - 1))) : (k === 'strider' ? 1.1 : 1.3) * (1 + .012 * (early(w) - 1)); // 러너의 비율과 걸음 배율
function waveOf(w) { // 뛰는 좀비의 비율은 10스테이지쯤 가장 크고 15스테이지부터 줄어든다. 빠르게 걷는 좀비는 스테이지마다 조금씩 늘고, 5의 배수와 7스테이지 이후에는 한 무리가 더 온다
  const run = runOf(w), mid = Math.min(.24, .1 + .02 * (w - 1)), q = [];
  for (let i = countOf(w); i--;) { const r = Math.random(); q.push(r < run ? 'runner' : r < run + mid ? 'strider' : 'walker'); }
  for (let i = (w % 5 ? 0 : 1) + Math.floor(w / 7); i--;) q.splice(Math.floor(q.length * rand(.35, .9)), 0, 'strider', 'strider', 'strider'); return q;
}
function beginWave() { const d = G.def; d.phase = 'fight'; d.queue = d.day ? Camp.horde(d) : waveOf(d.wave); d.total = d.queue.length; d.sp = 0; d.ban = 2.6; Snd.siren(); }
function spawnZ() {
  const d = G.def, k = d.queue.shift(), z = addZ(k, G.W - 34, GROUND); z.hard = d.day ? d.hard : hardOf(d.wave) * .9; z.hp = z.max = z.max * z.hard; z.dmg *= 1 + .022 * (early(d.wave) - 1); z.awake = true; z.sp *= paceOf(k, d.wave); z.groan = rand(.5, 4);
}
const PAY = { walker: 10, strider: 13, runner: 15 };
function defKill(z, head) { if (G.def.day) return; /* 캠페인의 코인은 구조한 생존자로만 번다 */ const d = G.def, n = PAY[z.kind] + (head ? 4 : 0); d.coins += n; d.earned += n; d.pops.push({ x: z.x, y: z.y - 40, t: 1.1, s: '+' + n }); }
function refill() { // 쉬는 동안 동료가 산탄총의 튜브를 채워 둔다
  Nade.fill(); cur().stow(); for (const g of owned()) if (g.isTube) { const v = g.inv, k = Math.min(g.d.cap - g.tube, v.loose); v.loose -= k; g.tube += k; }
}
const letGo = () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = mouse.lp = false; };
function openShop() { const d = G.def; letGo(); { const g = inSlot(0) || gunOf('pistol'); if (g.d.rev) g.inv.loose += 18; else g.supply(2); } /* 단계마다 권총 탄창 두 개(리볼버는 18발)를 거저 준다 */ refill(); d.phase = 'shop'; go('shop'); game.sel = 99; defSave(); Snd.pick('crate'); }
function nextWave() { const d = G.def; refill(); d.wave++; Day.wave(d.wave); prep(PREP); }
function backShop() { if (G.def.day) return say('물건은 방어 준비 화면에서 산다'); if (G.def.phase !== 'prep') return say('상점은 준비 시간에만 열 수 있다'); letGo(); refill(); go('shop'); game.sel = 99; defSave(); Snd.pick('crate'); } // 준비 시간에 Tab으로 다시 연 상점
function leaveShop() { letGo(); refill(); game.mode = 'play'; }
function shopTick(dt) { const d = G.def; if (d.phase === 'prep') { Day.roll(dt); if ((d.t -= dt) <= 0) leaveShop(); } } // 다시 연 상점에서는 준비 시간이 계속 흐르고, 다 되면 문을 닫고 전투로 넘어간다

function defStep(dt) {
  const d = G.def, p = G.p; Day.roll(dt); d.ban = (d.ban || 0) - dt; d.camp.sh = Math.max(0, d.camp.sh - dt); for (const b of d.bars) b.sh = Math.max(0, b.sh - dt); for (const q of d.pops) { q.t -= dt; q.y -= dt * 16; } d.pops = d.pops.filter(q => q.t > 0);
  if (d.flare) flareFly(dt); for (const w of d.wreck) w.t += dt; for (const b of [...d.bars]) if (b.k === 'fence') fenceStep(b, dt);
  if (d.phase === 'prep') { if ((d.t -= dt) <= 0) beginWave(); } else if (d.phase === 'flare') flareStep(dt);
  else if (d.phase === 'fight') {
    d.sp -= dt; if (d.queue.length && d.sp <= 0 && G.z.length < 26 * HORDE) { d.sp = Math.max(.42, 1.8 - .1 * d.wave) * rand(.6, 1.4) / HORDE; spawnZ(); }
    if (!d.queue.length && !G.z.length) { d.phase = 'won'; d.t = 2.8; const n = d.day ? 0 : 90 + 10 * d.wave; d.bonus = n; d.coins += n; d.earned += n; Snd.coin(); }
  } else if (d.phase === 'won' && (d.t -= dt) <= 0) return d.day ? Camp.dawn() : openShop();
  for (const z of [...G.z]) if (z.crawl && !z.born && (z.bleed = (z.bleed || 0) + dt) > 14) damage(z, z.hp + 1, z.face * -1, false, { body: 1 }, 'pistol'); // 기는 좀비는 오래 끌지 않고 피를 흘려 멈춘다
  for (const m of [...d.mines]) { m.t += dt; if (m.t > .7 && G.z.some(z => Math.abs(z.x - m.x) < 8 + z.w / 2 && z.y > GROUND - 20)) { d.mines.splice(d.mines.indexOf(m), 1); blast(m.x, GROUND + 6, 45); } }
  ally(dt); p.x = Math.min(p.x, G.W - 250);
}

// ---------- 좀비가 노리는 것 ----------
// 가까운 사람(110px 안)이 먼저고, 없으면 거점으로 간다. 가는 길을 막은 바리케이드는 부순다
function defTarget(z) {
  const d = G.def, p = G.p, a = d.ally; let t = d.camp, m = Math.min(110, Math.abs(z.x - d.camp.x)); for (const q of [p, a]) if (!(q === a && a.down)) { const k = Math.abs(q.x - z.x); if (k < m) { m = k; t = q; } }
  let w = null; for (const b of d.bars) if ((b.x - z.x) * (b.x - t.x) < 0 && (!w || Math.abs(b.x - z.x) < Math.abs(w.x - z.x))) w = b; return w || t;
}
function defHit(t, z) {
  const d = G.def, n = z.dmg;
  if (t === d.camp) { t.hp -= n; t.sh = .15; Snd.drum(z.x); for (let i = 0; i < 4; i++) part(t.x + 6, t.y - rand(8, 34), rand(10, 70), rand(-90, 0), .5, pickOf(['#c08a4c', '#8b9096']), 1.5, 420); if (t.hp <= 0) { t.hp = 0; d.lost = true; game.mode = 'dead'; game.sel = 0; game.dt = 0; Snd.smash(t.x); Snd.lose(); fallen('me', G.p.x, G.p.y, G.p.face, -G.p.face, { type: cur().type, mods: cur().mods }); defOver(); } }
  else if (t === d.ally) { t.hp -= n * .6; t.hurt = .3; Snd.allyHurt(t.gx); if (t.hp <= 0) { t.hp = 0; t.down = true; fallen('ally', t.gx, t.y, 1, -1, d.mg ? null : { type: 'rifle' }); say(d.day ? '사수가 쓰러졌다!' : '동료가 쓰러졌다! 상점에서 새 동료를 부를 수 있다'); } } // 모래주머니가 피해를 줄여 준다
  else if (t.k === 'fence') { t.hp -= n; t.sh = .15; Snd.rattle(t.x); if (t.hp <= 0) fenceFall(t, z.x > t.x ? 1 : -1); }
  else { t.hp -= n; hitBoardFx(t.x, t.y - 14); t.sh = .12; if (t.hp <= 0) { d.bars.splice(d.bars.indexOf(t), 1); Snd.smash(t.x); for (let i = 0; i < 20; i++) part(t.x, t.y - rand(2, 22), rand(-110, 80), rand(-170, 0), 1, pickOf(['#a8763e', '#7b5128', '#8b9096']), rand(1.5, 4), 480); } }
}
function hitBoardFx(x, y) { Snd.wood(x); for (let i = 0; i < 3; i++) part(x, y, rand(-80, 80), rand(-120, 0), .6, pickOf(['#a8763e', '#7b5128', '#c99a58']), 2, 420); }
function defBlock(z) { const d = G.def; for (const b of d.bars) { const r = (b.k === 'fence' ? 4 : 9) + z.w / 2, m = b.k === 'fence' ? 0 : 3; if (z.x > b.x - m && z.x < b.x + r) z.x = b.x + r; else if (z.x <= b.x - m && z.x > b.x - r) z.x = b.x - r; } z.x = Math.max(z.x, d.camp.x + 9); }

// ---------- 철제 펜스와 조명탄 ----------
// 설치는 배치 화면(field.js)에서만 한다
const CROWD3 = 3, PUSHT = .4; // 펜스를 이만큼의 좀비가 이 시간(초) 동안 함께 밀면 무너진다
function fenceStep(b, dt) {
  const n = [0, 0]; for (const z of G.z) if (!z.crawl && z.hp > 0 && !(z.stun > 0) && !(z.fall > 0) && Math.abs(z.x - b.x) < 34 + z.w / 2 && defTarget(z) === b) n[z.x > b.x ? 1 : 0]++; const m = Math.max(...n), side = n[1] >= n[0] ? 1 : -1; // 바로 앞에 선 좀비와 그 뒤에서 미는 좀비
  b.load = m; b.ln += ((m ? side * (.04 + .06 * Math.min(4, m)) : 0) - b.ln) * Math.min(1, dt * 5); if (m && Math.random() < dt * m * 1.3) { Snd.rattle(b.x); b.sh = .1; }
  b.push = m >= CROWD3 ? b.push + dt : Math.max(0, b.push - dt * 2); if (b.push >= PUSHT) fenceFall(b, side);
}
function fenceFall(b, side) { // side: 민 쪽(1 오른쪽). 반대로 넘어진다
  const d = G.def; d.bars.splice(d.bars.indexOf(b), 1); d.wreck.push({ x: b.x, dir: -side, ln: b.ln, t: 0 }); Snd.fenceDown(b.x); G.shake = Math.max(G.shake, 3); for (let i = 0; i < 16; i++) part(b.x - side * rand(0, 30), GROUND - rand(0, 6), rand(-60, 60), rand(-90, -10), rand(.4, .9), pickOf(['#c2c8d0', '#8a8078', '#6f6a66']), rand(.5, 1.5), 380);
}
const FLARECALL = [[.5, '둘,'], [1.3, '둘, 삼,'], [2.1, '둘, 삼, 쐇!']], FLAREAT = 2.1, COMING = 5, FLARELIFE = 30; // 동료의 구호 [때, 말], 쏘는 때, 쏜 뒤 좀비가 나오기까지의 초, 조명탄이 타는 시간
function flareUp() { const d = G.def; d.phase = 'flare'; d.t = 0; d.flare = null; game.mode = 'play'; } // 캠페인의 방어는 준비 시간 없이 조명탄으로 시작한다
function flareStep(dt) {
  const d = G.def, a = d.ally; d.t += dt; a.arm = clamp(d.t < FLAREAT + .8 ? (d.t - .2) / .5 : 1 - (d.t - FLAREAT - .8) / .5, 0, 1); if (!d.flare && d.t >= FLAREAT) { const x = a.gx + 13, y = GROUND - 44; d.flare = { x0: x, y0: y, x, y, t: 0, k: 0, tr: [] }; a.kick = 1; Snd.flare(x); G.shake = Math.max(G.shake, 1.5); G.flashes.push({ x, y, a: -1.35, t: .08, big: .9 }); for (let i = 0; i < 8; i++) wisp(x, y, .8); }
  if (d.t >= FLAREAT + COMING) { a.arm = 0; beginWave(); }
}
function flareFly(dt) { // 솟았다가 낙하산에 매달려 흔들리며 천천히 내려온다
  const f = G.def.flare; f.t += dt; const u = Math.min(1, f.t / 1.4), e = 1 - (1 - u) ** 3, s = Math.max(0, f.t - 1.4); f.x = f.x0 + 78 * e + s * 5 + Math.sin(s * 1.1) * Math.min(4, s * 2); f.y = f.y0 + (34 - f.y0) * e + s * 1.6; f.k = (u < 1 ? .45 : .86 + .14 * Math.sin(f.t * 31) * Math.sin(f.t * 13)) * clamp((FLARELIFE - f.t) / 4, 0, 1);
  if (f.t - (f.tl ?? -1) > (u < 1 ? .025 : .12)) { f.tl = f.t; f.tr.push({ x: f.x, y: f.y, t: 0 }); } for (const q of f.tr) { q.t += dt; q.x += dt * 6; q.y -= dt * (u < 1 ? 0 : 3); } f.tr = f.tr.filter(q => q.t < 3); if (f.t > FLARELIFE) G.def.flare = null;
}
function defLight(cam) { const f = G.def.flare; if (f) { light(f.x - cam, f.y + 30, 900, [255, 96, 70], .75 * f.k); light(f.x - cam, GROUND, 520, [255, 120, 90], .45 * f.k); } } // 조명 그림(lc)에 더하는 조명탄의 빛
function drawFlare(c) {
  const f = G.def.flare; if (!f) return; for (const q of f.tr) { c.globalAlpha = .3 * (1 - q.t / 3); const s = 1 + q.t * 1.6; R(c, '#d8c0bc', q.x - s / 2, q.y - s / 2, s, s); } c.globalAlpha = 1; c.save(); c.globalCompositeOperation = 'lighter'; for (const [r, a] of [[120, .5], [44, .8]]) { c.globalAlpha = a * f.k; c.drawImage(glowOf([255, 86, 60]), f.x - r / 2, f.y - r / 2, r, r); } c.restore();
  if (f.t > 1.5 && f.k > .05) { P(c, '#c9c2bc', [[f.x - 5, f.y - 13], [f.x - 3, f.y - 16], [f.x + 3, f.y - 16], [f.x + 5, f.y - 13]]); L(c, '#8d8784', f.x - 5, f.y - 13, f.x, f.y - 2, .5); L(c, '#8d8784', f.x + 5, f.y - 13, f.x, f.y - 2, .5); } if (f.k > .03) { R(c, '#ff8a6a', f.x - 2, f.y - 1.5, 4, 3); R(c, '#fff4e6', f.x - 1, f.y - 1.5, 2, 3); }
}
function flareGun(c, x, y) { // 하늘로 든 조명탄 총. (x, y)는 손
  V(c, ['#ff9a4a', '#e0662a', '#9a3c14'], x - 1, y - 9, 3.5, 8); R(c, '#ffc890', x - 1, y - 9, .5, 8); R(c, '#2a1a14', x - 1, y - 9.5, 3.5, 1); P(c, ['#3a3d44', '#1a1b1f'], [[x - 1, y - 2], [x + 2, y - 2], [x + 4.5, y + 3], [x + 2, y + 3.5]]);
}// ---------- 동료 ----------
// 총은 삼각대의 회전축(piv)을 중심으로 돈다. 좌표는 총 그림의 원점(손잡이) 기준
const mgAt = (a, x, y, k = 0, W = MGS.m240) => { const ca = Math.cos(a), sa = Math.sin(a), u = (x - W.pin[0] - k * 1.5) * W.size, v = (y - W.pin[1]) * W.size; return [W.piv[0] + ca * u - sa * v, W.piv[1] + sa * u + ca * v]; };
const wisp = (x, y, k) => part(x + rand(-1, 1), y, rand(-6, 10), rand(-22, -8), rand(.5, 1.2), `rgba(205,205,212,${(.1 + .2 * k).toFixed(2)})`, pickOf([1, 1.5, 2]), -14); // 김과 연기

function ally(dt) {
  const d = G.def, a = d.ally, m = d.mg, K = m && MGS[m.kind]; if (m) { // 총열은 쏠수록 달아오르고 쉬면 식는다
    m.heat = Math.max(0, m.heat - dt * .11); m.sway = Math.max(0, m.sway - dt * 2.2); m.feed = Math.max(0, m.feed - dt * 13); m.smoke -= dt; if (m.heat > .3 && m.smoke < 0) { m.smoke = .16 - m.heat * .1; const [x, y] = mgAt(a.down ? .1 : a.aim, rand(K.glow[0][0], K.tip[0]), K.hot[0], 0, K); wisp(a.gx + x, GROUND + y, m.heat); }
  }
  a.brace = (a.brace || 0) + ((a.hot > 0 ? 1 : 0) - (a.brace || 0)) * Math.min(1, dt * 9); a.hot = (a.hot || 0) - dt; a.kick = Math.max(0, a.kick - dt * 14); a.hurt -= dt; a.cd -= dt; if (a.down) return; const armed = m && (m.belt > 0 || m.res > 0); if (armed !== a.armed) { if (m && !armed) say(d.day ? '기관총 탄약이 바닥났다' : '기관총 탄약이 바닥났다. 상점에서 벨트를 사라'); a.armed = armed; a.cd = .6; }
  const W = armed ? K : ALLYGUN, ox = a.gx + 17, oy = GROUND - 23; let t = null; for (const z of G.z) if (z.x > ox + 6 && z.x < ox + W.range && z.x < G.W - 62 && (!t || z.x < t.x)) t = z; // 가장 가까운 적부터
  if (armed && m.belt <= 0) { // 급탄 덮개를 열고, 벨트를 얹고, 닫고, 장전 손잡이를 당긴다
    if (!m.rel) { m.rel = K.reload; m.step = 0; } m.rel -= dt; const k = 1 - m.rel / K.reload; K.steps.forEach(([v, i], n) => { if (m.step === n && k > v) { m.step++; Snd.mgLoad(i, a.gx, m.kind); if (i === 2) for (let j = 0; j < 9; j++) part(a.gx + K.piv[0] + rand(-2, 2), GROUND - 24, rand(10, 80), rand(-90, -20), .8, j % 3 ? '#7c828d' : '#c9ced8', 1, 420); if (i === 6) m.sway = .8; } }); if (m.rel <= 0) { m.rel = 0; const n = Math.min(K.belt, m.res); m.belt = n; m.res -= n; } a.aim += (-.12 - a.aim) * Math.min(1, dt * 5); return;
  }
  if (!t) { a.aim += (Math.sin(G.t * .55) * .035 - a.aim) * Math.min(1, dt * 4); if (m) m.burst = 0; return; }
  const want = armed ? Math.atan2(t.y - (t.crawl ? 6 : 21) - GROUND - K.piv[1] + 3, t.x - a.gx - K.piv[0]) : Math.atan2(t.y - (t.crawl ? 6 : 21) - oy, t.x - ox); a.aim += (want - a.aim) * Math.min(1, dt * 12); if (Math.abs(want - a.aim) > .05 || a.cd > 0) return;
  if (armed) { if (m.burst <= 0) m.burst = K.burst[0] + Math.random() * K.burst[1] | 0; m.belt--; a.cd = 60 / K.rpm; if (--m.burst <= 0) a.cd = rand(.3, .6); a.kick = 1; a.hot = .3; m.feed = 1; m.sway = Math.min(1, m.sway + .35); m.heat = Math.min(1, m.heat + K.heat); Snd.mg(a.gx, m.kind); G.shake = Math.max(G.shake, K.shake); }
  else { a.cd = ALLYGUN.gap * rand(.8, 1.3); a.kick = .7; Snd.allyShot(a.gx); }
  const ang = a.aim, tip = armed ? mgAt(ang, ...K.tip, 0, K) : [12.5 + Math.cos(ang) * 17, -22 + Math.sin(ang) * 17], mx = a.gx + tip[0], my = GROUND + tip[1]; G.flashes.push({ x: mx, y: my, a: ang, t: .05, big: armed ? rand(.9, 1.25) * K.flash : .7, mg: armed && rand(.6, 1.2) });
  if (armed) { // 탄피는 총 밑으로, 탄띠 고리는 옆으로 빠진다
    const [x, y] = mgAt(ang, ...K.cases, 0, K), [u, v] = mgAt(ang, ...K.links, 0, K); G.cases.push({ x: a.gx + x, y: GROUND + y, vx: rand(-45, 5), vy: rand(10, 60), r: rand(0, 3), t: 5, type: K.case, cal: K.cal.replace('mm', '') }); part(a.gx + u, GROUND + v, rand(15, 70), rand(-70, -10), .7, pickOf(['#7c828d', '#c9ced8']), 1, 420); if (m.burst <= 0) for (let i = 0; i < 4; i++) wisp(mx, my, .6);
  } else G.cases.push({ x: ox + 4, y: oy, vx: rand(-40, 20), vy: rand(-90, -30), r: 0, t: 8, type: 'rifle', cal: '5.56' });
  if (G.cases.length > 110) G.cases.shift();
  shootRay(mx - Math.cos(ang) * 20, my - Math.sin(ang) * 20, ang + (Math.random() + Math.random() - 1) * W.spread, W, mx, my);
}
function shootRay(x0, y0, a, W, mx, my) { // 동료가 쏜 한 발. 살을 뚫고 뒤의 적까지 간다
  const ca = Math.cos(a), sa = Math.sin(a), seen = new Set(); let x = x0, y = y0, dmg = W.dmg, n = 0;
  for (let i = 0; i < W.range + 220; i += 2) {
    x = x0 + ca * i; y = y0 + sa * i; if (y < -20 || y > VH || x > G.W) break; if (tile(x, y) === 1) { Snd.wall(x); for (let k = 0; k < 3; k++) part(x, y, rand(-60, 60), rand(-90, 10), .3, '#ffd98c', 1, 300); break; }
    const z = G.z.find(q => !seen.has(q) && zone(q, x, y)); if (!z) continue; seen.add(z); const zn = zone(z, x, y), pt = hitPart(z, zn, y), head = zn === 'head';
    wound(z, pt, y, 'rifle', 1); bleed(z, x, y, ca, 'rifle'); splash(x + ca * 12, y, 1, .5, Math.random() < .5 ? 'streak' : '');
    damage(z, dmg * (head ? W.head || 3 : 1), ca, head, { [pt]: dmg }, 'rifle'); if (++n >= W.pen[0] || Math.random() > W.pen[1]) break; dmg *= W.keep || .72;
  }
  G.tracers.push({ x0: mx, y0: my, x1: x, y1: y, t: .05 });
}

// ---------- 그림 ----------
const DEFPIC = {}, defPic = (k, w, h, fn) => DEFPIC[k] || (DEFPIC[k] = (() => { const c = mk(w, h, true); fn(c); return finish(c, 7, 16).canvas; })());
// M240B의 몸통. 원점은 권총 손잡이, 오른쪽이 총구. 오른쪽 옆면이라 장전 손잡이와 고리 배출구가 보이고, 탄띠는 반대편에서 들어온다
const mgBody = () => defPic('mgBody', 62, 30, c => {
  c.translate(20, 14);
  // 개머리판: 합성수지, 어깨받침, 멜빵 고리
  P(c, ['#5a5e66', '#3a3d44', '#212328'], [[-17, -4.5], [-15.5, -5.5], [-9, -5], [-6, -4.5], [-6, -.5], [-8.5, 0], [-10.5, 1], [-12.5, 3], [-17, 3.5]]); V(c, ['#26282d', '#0e0f11'], -18, -5, 1.5, 9); for (let i = 0; i < 8; i++) R(c, '#3d4047', -18, -4.5 + i, 1, .5); L(c, '#7d828c', -15, -5, -9.5, -4.5, .5); P(c, '#1a1c20', [[-14.5, -1.5], [-9.5, -2], [-9.5, -1], [-12, .5], [-14.5, 1]]); L(c, '#4c5058', -14, 1.5, -9.5, -.5, .5); R(c, '#8d929c', -15, 3.5, 2, .5); R(c, '#8d929c', -15, 3.5, .5, 1.5); R(c, '#8d929c', -13.5, 3.5, .5, 1.5); R(c, '#8d929c', -15, 5, 2, .5);
  V(c, ['#a4a9b4', '#5b606a', '#2c2f36'], -7, -4.5, 1.5, 4.5); R(c, '#1a1c20', -6, -4.5, .5, 4.5); // 완충기 고리
  // 권총 손잡이, 방아쇠울, 안전 단추
  P(c, ['#4d5159', '#2d3036', '#17181b'], [[-3.5, .5], [.5, .5], [0, 3], [-1, 6.5], [-5, 6], [-4, 3]]); for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) if ((x + y) % 2) R(c, '#666b75', -3 + x * .5 - y * .2, 2 + y * .5, .5, .5); R(c, '#0c0d0f', -5, 6, 4, .5);
  L(c, '#3d4149', .5, 3.5, 4, 3.5, .5); L(c, '#3d4149', 4.5, 3, 4.5, 1, .5); R(c, '#c3c9d3', 1.5, 1, .5, 1); R(c, '#9aa0ac', 2, 1.5, .5, 1.5); V(c, ['#5b606a', '#2a2d33'], -4, .5, 9, 1); R(c, '#c33a30', -1, 1, .5, .5);
  // 총몸: 대갈못으로 이은 강판
  V(c, ['#9298a3', '#6c717c', '#4f545e', '#383b43'], -5.5, -5, 20, 5.5); R(c, '#b9bfca', -5.5, -5, 20, .5); R(c, '#23252a', -5.5, .5, 20, .5); R(c, '#7d838e', -5.5, -1.5, 20, .5); R(c, '#3b3f47', -5.5, -1, 20, .5);
  for (const x of [-4.5, -2, .5, 5, 9, 12.5]) { R(c, '#c3c9d3', x, -.5, .5, .5); R(c, '#25272c', x + .5, 0, .5, .5); } for (const x of [-4.5, 3, 13]) { R(c, '#c3c9d3', x, -4, .5, .5); R(c, '#25272c', x + .5, -3.5, .5, .5); }
  R(c, '#0e0f11', -2.5, -3, 11.5, 1); R(c, '#a4a9b4', -2.5, -2, 11.5, .5); for (let i = 0; i < 6; i++) if (i !== 3) R(c, '#a9afba', 5.5 + i * .5, -1, .5, .5); // 장전 손잡이 홈과 각인
  R(c, '#0b0c0e', 9.5, -4.5, 3.5, 1.5); R(c, '#a4a9b4', 9.5, -3, 3.5, .5); R(c, '#0b0c0e', 4.5, .5, 4, 1.5); R(c, '#6c717c', 4.5, 2, 4, .5); // 고리 배출구, 탄피 배출구
  V(c, ['#6c717c', '#25272c'], 7.5, .5, 3.5, 2); R(c, '#c3c9d3', 9, 1, .5, .5); // 삼각대 물림쇠
  // 총열 뭉치
  V(c, ['#b4bac5', '#6c717c', '#33363d'], 14, -5, 2, 5.5); R(c, '#25272c', 15.5, -5, .5, 5.5); V(c, ['#c3c9d3', '#8d939f', '#565b66', '#2e3138'], 16, -3.5, 18.5, 2); R(c, '#dfe4ec', 26, -3.5, 2, .5);
  V(c, ['#565b66', '#2d3037'], 16, -5.5, 10.5, 2); for (let i = 0; i < 5; i++) { R(c, '#0b0c0e', 17 + i * 2, -5, 1, 1); R(c, '#7d838e', 17 + i * 2, -4, 1, .5); } // 열 차단판
  V(c, ['#8d939f', '#454a54'], 25.5, -1.5, 4, 1.5); V(c, ['#4b4f58', '#2d3036', '#17181b'], 16, -1.5, 10, 3.5); R(c, '#666b75', 16, -1.5, 10, .5); for (let i = 0; i < 10; i++) { R(c, i % 2 ? '#0c0d0f' : '#5b606a', 16 + i, 1.5, .5, 1); R(c, i % 2 ? '#0c0d0f' : '#4c5058', 16.5 + i, 0, .5, .5); } // 가스관과 레일 손잡이
  L(c, '#2a2d33', 17, 3, 28, 2, .5); L(c, '#6c717c', 17, 2.5, 28, 1.5, .5); R(c, '#4b4f58', 15.5, 2, 2, 1.5); V(c, ['#a4a9b4', '#3b3f47'], 28, -1, 1.5, 3); // 접어 둔 양각대
  V(c, ['#b4bac5', '#6c717c', '#33363d'], 29, -4, 2, 4); V(c, ['#c3c9d3', '#454a54'], 31, -1.5, 1.5, 2); R(c, '#17181b', 31.5, -1.5, .5, 2); // 가스 조절기
  P(c, ['#7d838e', '#2d3036'], [[28.5, -4], [29, -8.5], [30.5, -8.5], [31.5, -4]]); R(c, '#0b0c0e', 29.5, -6.5, .5, 1.5); R(c, '#c3c9d3', 29, -8.5, .5, 4); R(c, '#f3f0dc', 29.5, -9, .5, .5); // 가늠쇠
  L(c, '#3b3f47', 17.5, -5.5, 18.5, -9, 1); L(c, '#8d939f', 17, -6, 18, -9, .5); V(c, ['#5b606a', '#2d3036', '#141518'], 18, -10.5, 7, 2); for (let i = 0; i < 6; i++) R(c, '#0c0d0f', 18.5 + i, -10, .5, 1); // 운반 손잡이
  V(c, ['#8d939f', '#4b4f58', '#1e2024'], 34, -4, 3, 2.5); V(c, ['#a4a9b4', '#25272c'], 37, -4.5, 1, 3.5); for (const x of [34.5, 35.5, 36.5]) R(c, '#050506', x, -3.5, .5, 1.5); R(c, '#050506', 37.5, -3.5, .5, 1.5); // 소염기
});
const mgCover = () => defPic('mgCover', 18, 8, c => { // 급탄 덮개. 앞쪽 경첩(15, 6)을 축으로 열린다
  V(c, ['#a4a9b4', '#6c717c', '#454a54'], 1, 3.5, 14.5, 2.5); for (let i = 0; i < 11; i++) R(c, i % 2 ? '#1e2024' : '#c3c9d3', 4 + i, 3, .5, 1); R(c, '#25272c', 1, 5.5, 14.5, .5); V(c, ['#c3c9d3', '#454a54'], 1, 4, 1, 2); R(c, '#c3c9d3', 14, 4.5, .5, .5); // 덮개, 레일, 걸쇠
  R(c, '#2d3036', 1.5, 1, 1.5, 2.5); R(c, '#a4a9b4', 1.5, 1, .5, 2.5); R(c, '#2d3036', 1, .5, 2.5, .5); // 가늠자
});
const canPic = open => defPic('can' + !!open, 16, 11, c => { // 7.62mm 탄통
  V(c, ['#8b9866', '#69754a', '#454f30', '#333b23'], 1, 2, 13, 8.5); R(c, '#a7b57e', 1, 2, 13, .5); R(c, '#2a311d', 1, 4, 13, .5); for (const x of [2.5, 12]) R(c, '#3b4428', x, 4.5, .5, 5.5); R(c, '#e0cd62', 4, 5.5, 7, .5); R(c, '#e0cd62', 4, 7, 4.5, .5); R(c, '#e0cd62', 9.5, 7, 1.5, .5); if (open) { R(c, '#14170d', 2, 1.5, 11, 1); R(c, '#69754a', 13.5, .5, 1, 3); } else { V(c, ['#a7b57e', '#5a6540'], .5, 1, 14, 1.5); R(c, '#c3c9d3', 5, .5, 5, .5); }
});
// M2HB의 몸통. 원점은 두 삽자루 손잡이 사이, 오른쪽이 총구
const m2Body = () => defPic('m2Body', 96, 34, c => {
  c.translate(12, 16);
  // 삽자루 손잡이와 나비 방아쇠, 뒤판
  V(c, ['#8d939f', '#4b4f58', '#25272c'], -2.5, -5, 5, 1.5); V(c, ['#6c717c', '#33363d', '#17181b'], -2.5, 4, 5, 1.5); P(c, ['#a06a3c', '#6d4322', '#3a2110'], [[-3, -3.5], [-.5, -3.5], [0, -1], [0, 2], [-.5, 4], [-3, 4], [-3.5, 2], [-3.5, -1]]); for (let i = 0; i < 5; i++) R(c, '#2c180a', -3, -2.5 + i * 1.3, 2.5, .5); R(c, '#c98f56', -3, -3, .5, 6.5); P(c, ['#d3d8e0', '#7d838e'], [[.5, -1.5], [2, -2], [2, 2], [.5, 1.5]]); V(c, ['#a4a9b4', '#5b606a', '#2c2f36'], 2, -5.5, 2, 11); R(c, '#dfe4ec', 2, -5.5, .5, 11);
  // 네모난 총몸: 두꺼운 옆판과 대갈못
  V(c, ['#8f95a0', '#646974', '#474b55', '#2f3239'], 4, -5, 28, 9.5); R(c, '#b9bfca', 4, -5, 28, .5); R(c, '#1b1d21', 4, 4, 28, .5); R(c, '#7d838e', 4, 2, 28, .5); R(c, '#33363d', 4, 2.5, 28, .5); for (let i = 0; i < 10; i++) { R(c, '#c3c9d3', 5.5 + i * 2.7, 3, .5, .5); R(c, '#25272c', 6 + i * 2.7, 3.5, .5, .5); } for (const x of [5.5, 14, 24, 30]) { R(c, '#c3c9d3', x, -4, .5, .5); R(c, '#25272c', x + .5, -3.5, .5, .5); }
  R(c, '#0b0c0e', 6.5, -1.5, 13, 1.5); R(c, '#a4a9b4', 6.5, 0, 13, .5); R(c, '#0b0c0e', 20, -4, 5, 2); R(c, '#a4a9b4', 20, -2, 5, .5); R(c, '#0b0c0e', 13, 4, 5, 1); micro(c, 'M2 CAL .50', 7, -4.2, '#b4bac5'); V(c, ['#8d939f', '#33363d'], 14.5, 4, 5, 2.5); R(c, '#c3c9d3', 16.5, 5, 1, .5); // 장전 손잡이 홈, 탄띠 출구, 삼각대 물림
  // 구멍 뚫린 총열 받침과 가늠쇠
  V(c, ['#a4a9b4', '#5b606a', '#2c2f36'], 32, -4, 11, 7); R(c, '#d3d8e0', 32, -4, 11, .5); for (let i = 0; i < 3; i++) { R(c, '#0b0c0e', 34 + i * 3, -2.5, 1.5, 1.5); R(c, '#0b0c0e', 34 + i * 3, .5, 1.5, 1.5); R(c, '#a4a9b4', 34 + i * 3, -1, 1.5, .5); } V(c, ['#c3c9d3', '#454a54'], 42.5, -4.5, 1.5, 8); P(c, ['#7d838e', '#2d3036'], [[33, -4], [33.5, -8], [35.5, -8], [36, -4]]); R(c, '#0b0c0e', 34, -7.5, 1, 2.5); R(c, '#f3f0dc', 34.3, -7, .5, 2);
  // 굵은 중총열과 운반 손잡이
  V(c, ['#c9cfd9', '#959ba7', '#5b606b', '#33363d', '#202227'], 44, -2.5, 28, 4); R(c, '#e8ecf2', 47, -2.5, 22, .5); V(c, ['#b4bac5', '#454a54', '#1e2024'], 71, -3, 3, 5); R(c, '#050506', 73.5, -1.5, .5, 2); L(c, '#3b3f47', 47, -2.5, 47.5, -6, 1); L(c, '#3b3f47', 55, -2.5, 55.5, -6, 1); V(c, ['#a06a3c', '#4a2b14'], 46.5, -7.5, 10, 2); for (let i = 0; i < 6; i++) R(c, '#2c180a', 47.5 + i * 1.5, -7.5, .5, 2);
});
const m2Cover = () => defPic('m2Cover', 24, 10, c => { // 급탄 덮개. 앞쪽 경첩(20, 8)을 축으로 열린다
  P(c, ['#a4a9b4', '#646974', '#3f434c'], [[2, 5.5], [4, 4.5], [20, 4.5], [21, 6], [21, 8], [2, 8]]); R(c, '#d3d8e0', 4, 4.5, 16, .5); R(c, '#25272c', 2, 7.5, 19, .5); for (const x of [7, 12, 17]) R(c, '#25272c', x, 5, .5, 2.5); V(c, ['#c3c9d3', '#454a54'], 2, 5, 1.5, 2.5); L(c, '#25272c', 8, 4.5, 8, .5, 1); R(c, '#a4a9b4', 7.5, .5, 1, 4); R(c, '#7d838e', 6.5, .5, 3, .5); R(c, '#7d838e', 6, 4, 5, .5); // 접었다 세우는 가늠자
});
const canPic2 = open => defPic('can2' + !!open, 20, 14, c => { // 12.7mm 탄통. 7.62mm보다 크다
  V(c, ['#8b9866', '#69754a', '#454f30', '#333b23'], 1, 2.5, 17, 11); R(c, '#a7b57e', 1, 2.5, 17, .5); R(c, '#2a311d', 1, 5, 17, .5); for (const x of [3, 15.5]) R(c, '#3b4428', x, 5.5, .5, 7.5); micro(c, '.50 CAL', 4.5, 7, '#e0cd62'); R(c, '#e0cd62', 5, 11, 8, .5); if (open) { R(c, '#14170d', 2, 2, 15, 1); R(c, '#69754a', 17.5, 0, 1, 4); } else { V(c, ['#a7b57e', '#5a6540'], .5, 1, 18, 2); R(c, '#c3c9d3', 6, .5, 7, .5); }
});
const tripodPic2 = () => defPic('tripod2', 56, 26, c => { // M3 삼각대. 회전축은 (27, 2)
  const G1 = ['#8f959f', '#565b65', '#2b2e34']; L(c, '#08070b', 26, 6, 15, 24, 3); tube(c, ['#6c717c', '#41454d', '#212328'], 26, 6, 15, 24, 2); for (const [x, y] of [[4, 24], [51, 24]]) { L(c, '#08070b', 27, 6, x, y, 3.5); tube(c, G1, 27, 6, x, y, 2.5); L(c, '#c3c9d3', 27 + (x - 27) * .5, 6 + (y - 6) * .5, 27 + (x - 27) * .56, 6 + (y - 6) * .56, 2.5); P(c, ['#7d838e', '#25272c'], [[x - 3, 23], [x + 3, 23], [x + 4, 25], [x - 4, 25]]); }
  L(c, '#08070b', 10, 19.5, 21, 15.5, 2.5); tube(c, G1, 10, 19.5, 21, 15.5, 1.5); tube(c, ['#c3c9d3', '#7d838e', '#33363d'], 15, 17, 15, 4, 1.5); V(c, ['#b4bac5', '#33363d'], 12.5, 9.5, 5.5, 2.5); for (let i = 0; i < 5; i++) R(c, '#17181b', 13 + i, 9.5, .5, 2.5); V(c, G1, 23, 4, 8, 4.5); V(c, ['#c3c9d3', '#454a54'], 25, 0, 4.5, 5); R(c, '#17181b', 26.5, 1, 1.5, 1.5); // 높낮이 조절기와 회전 받침
});
function drawM2(c, o = {}) { // 값은 drawM240과 같다
  const n = Math.min(9, o.belt === undefined ? 9 : o.belt), open = o.open || 0, tray = o.tray === undefined ? 1 : o.tray, f = o.feed || 0, w = o.sway || 0;
  if (tray > 0) for (let i = n - 1; i >= 0; i--) { const q = i + f, x = 17.5 + Math.sin(q * .45) * 1.8 + Math.sin(q * .9 + (o.time || 0) * 22) * w * 1.2, y = -3 + q * 1.7 + (1 - tray) * 8; R(c, '#17181b', x + 1, y - .5, 1.5, 2); V(c, ['#f7d983', '#b9862f', '#8a5a1c'], x, y, 5, 1.5); R(c, '#6e4614', x - .5, y, .5, 1.5); V(c, ['#e8a266', '#9c5a2c'], x + 5, y, 2, 1); R(c, '#2b2e34', x + 6.5, y, .5, 1); R(c, '#aab0bc', x + 2, y, .5, 1.5); }
  blit(c, m2Body(), -12, -16); const h = 17.5 - (o.cock || 0) * 10; V(c, ['#dfe4ec', '#7d838e'], h - 1.5, -1.5, 3.5, 1.5); V(c, ['#a4a9b4', '#4b4f58', '#1e2024'], h, -1, 2, 3.5); // 장전 손잡이
  if (open > .05) { R(c, '#0b0c0e', 6, -5.5, 18, 1); R(c, '#8d939f', 6, -4.5, 18, .5); if (tray > .9 && n) for (let i = 0; i < 2; i++) { V(c, ['#f7d983', '#a87428'], 12 + i, -6.5 - i, 6, 1); R(c, '#e39257', 18 + i, -6.5 - i, 2, .5); } }
  c.save(); c.translate(24, -5); c.rotate(open * 1.3 + (open ? 0 : f * .03)); blit(c, m2Cover(), -20, -8); c.restore();
}
const tripodPic = () => defPic('tripod', 46, 26, c => { // M192 삼각대와 조준 고정 장치. 회전축은 (22, 2)
  const G1 = ['#98a571', '#5e6a41', '#333b23']; c.translate(0, 0); L(c, '#08070b', 21, 5, 13, 24, 2.5); tube(c, ['#6f7b50', '#465030', '#262c19'], 21, 5, 13, 24, 1.5); // 먼 쪽 다리
  for (const [x, y] of [[4, 24], [41, 24]]) { L(c, '#08070b', 22, 5, x, y, 3); tube(c, G1, 22, 5, x, y, 2); L(c, '#c3c9d3', 22 + (x - 22) * .55, 5 + (y - 5) * .55, 22 + (x - 22) * .62, 5 + (y - 5) * .62, 2); V(c, ['#7d838e', '#25272c'], x - 2.5, 23, 5, 2); }
  L(c, '#08070b', 9, 18.5, 17, 15.5, 2); tube(c, G1, 9, 18.5, 17, 15.5, 1); tube(c, ['#c3c9d3', '#7d838e', '#33363d'], 13, 16, 13, 3, 1); V(c, ['#a4a9b4', '#33363d'], 11, 9.5, 4.5, 2); for (let i = 0; i < 4; i++) R(c, '#17181b', 11.5 + i, 9.5, .5, 2); // 높낮이 손잡이
  V(c, ['#98a571', '#454f30'], 19, 3.5, 6, 4); V(c, ['#c3c9d3', '#454a54'], 20.5, 0, 3, 4); R(c, '#17181b', 21.5, 1, 1, 1);
});
function drawM240(c, o = {}) { // open: 덮개, cock: 당긴 장전 손잡이, belt: 남은 발, feed: 탄띠의 이동, sway: 출렁임, tray: 얹은 정도
  const n = Math.min(10, o.belt === undefined ? 10 : o.belt), open = o.open || 0, tray = o.tray === undefined ? 1 : o.tray, f = o.feed || 0, w = o.sway || 0;
  if (tray > 0) for (let i = n - 1; i >= 0; i--) { // 탄통에서 올라오는 탄띠. 한 발마다 한 칸씩 끌려 올라간다
    const q = i + f, x = 5 + Math.sin(q * .42) * 1.6 + Math.sin(q * .9 + (o.time || 0) * 26) * w * 1.1, y = -3 + q * 1.25 + (1 - tray) * 7; R(c, '#17181b', x + .5, y - .5, 1, 1.5); R(c, '#f7d983', x, y, 4, .5); R(c, '#b9862f', x, y + .5, 4, .5); R(c, '#8a5a1c', x - .5, y, .5, 1); R(c, '#e39257', x + 4, y, 1.5, .5); R(c, '#9c5a2c', x + 4, y + .5, 1, .5); R(c, '#9aa0ac', x + 1.5, y, .5, 1);
  }
  blit(c, mgBody(), -20, -14); const h = 7.5 - (o.cock || 0) * 8.5; V(c, ['#dfe4ec', '#7d838e'], h, -3.5, 1.5, 1.5); V(c, ['#8d939f', '#25272c'], h - .5, -2, 2, 1.5); // 장전 손잡이
  if (open > .05) { R(c, '#0b0c0e', 1, -5.5, 12.5, 1); R(c, '#8d939f', 1, -4.5, 12.5, .5); if (tray > .9 && n) for (let i = 0; i < 3; i++) { R(c, '#f7d983', 4 + i * .5, -6 - i * .5, 4.5, .5); R(c, '#e39257', 8.5 + i * .5, -6 - i * .5, 1.5, .5); } }
  c.save(); c.translate(13.5, -5); c.rotate(open * 1.3 + (open ? 0 : f * .035)); blit(c, mgCover(), -15, -6); c.restore();
}
// 정해 둔 때마다 손이 있을 곳: [때, x, y]를 부드럽게 잇는다
function keyed(ks, k) { let a = ks[0]; for (const b of ks) { if (k <= b[0]) { const q = b[0] > a[0] ? ease(clamp((k - a[0]) / (b[0] - a[0]), 0, 1)) : 1; return [a[1] + (b[1] - a[1]) * q, a[2] + (b[2] - a[2]) * q]; } a = b; } return [a[1], a[2]]; }
const upTo = (k, a, b) => ease(clamp((k - a) / (b - a), 0, 1));
const MGR = [[0, -1.5, 2.5], [.035, 8, -2], [.05, 8, -2], [.085, -.5, -2], [.12, 8, -2], [.17, -1.5, 2.5]]; // 오른손: 장전 손잡이를 당겼다 민다
const MGL = [[0, -11, -5], [.13, 0, -7], [.16, 0, -8], [.2, 6, -14], [.23, 4, -7], [.27, 12, -6], [.31, 7, 9], [.34, -8, 18], [.38, -8, 18], [.45, 7, 9], [.49, 8, 5], [.57, 8, -6], [.62, 9, -6], [.66, 6, -14], [.7, 2, -8], [.74, 2, -12], [.78, 2, -7.5], [.83, 1, -9], [.92, -11, -5]]; // 왼손: 덮개, 급탄판, 탄통, 탄띠, 다시 덮개
// M2HB: 왼손은 같은 순서를 조금 앞쪽에서 하고, 끝에 오른손이 장전 손잡이를 두 번 당긴다
const M2L = [[0, -1, -1], ...MGL.slice(1, -1).map(([t, x, y]) => [t, x + (x < -5 ? 2 : 6), y]), [.9, -1, -1]], M2R = [[0, -1, 1.5], [.74, -1, 1.5], [.79, 18, 1], [.81, 18, 1], [.845, 8, 1], [.87, 18, 1], [.885, 18, 1], [.92, 8, 1], [.95, 18, 1], [1, -1, 1.5]];
MGS.m240.draw = drawM240; MGS.m2.draw = drawM2;
function mgSmall(c, W, o) { c.save(); c.scale(W.size, W.size); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; Ink.as(1, () => W.draw(c, o)); c.restore(); } // 큰 그림을 실제 비율로 줄인다
function picSmall(c, pic, x, y, kx, ky = kx) { c.save(); c.translate(hq(x), hq(y)); c.scale(kx, ky); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; blit(c, pic, 0, 0); c.restore(); }
function drawAlly(c, o) { // 모래주머니 뒤의 사수. 원점은 발밑
  const SK = ['#eec19c', '#cf9470', '#94593f'], J = (Ink.S.sk = SK, ['#8a9a6a', '#5e6d45', '#38432a']), J2 = ['#66754c', '#455232', '#28301c'], m = o.m || {}, W = MGS[m.kind || 'm240'], heavy = m.kind === 'm2', ld = o.load || 0, k = Math.min(1, ld / W.tl), work = o.mg && ld > 0, lean = work ? 1.5 * upTo(k, 0, .12) * (1 - upTo(k, .84, 1)) : 0, br = o.brace || 0, jolt = o.kick * (o.mg ? .9 : 1), low = work ? Math.max(0, upTo(k, .27, .34) - upTo(k, .4, .5)) * 3 : 0; // low: 탄통을 집으려 숙인 정도
  const hy = -12 + br * .5 + low * .6, ty = hy - 11 - Math.sin(o.time * 2) * .4 * (1 - br) + low * .5, ln = 2 - jolt + lean + br * 1.5, sx = ln, sy = ty + 3, a = o.aim, ca = Math.cos(a), sa = Math.sin(a), at0 = o.mg ? mgAt(a, 0, 0, o.kick, W) : [ln + 10 - o.kick * 1.5, ty + 2.5], gx = at0[0], gy = at0[1], gs = o.mg ? W.size : 1, at = (x, y) => [gx + (ca * x - sa * y) * gs, gy + (sa * x + ca * y) * gs];
  leg(c, -1, hy, 3.14, 0, ['#5b5a48', '#3f3e31', '#26251d'], true, o.down ? -1 : -5 - br); const lh0 = o.down ? [6, -14] : o.mg ? at(...(work ? keyed(heavy ? M2L : MGL, k) : heavy ? [-1, -1] : [-11, -5])) : at(7.5, .5), rh = o.down ? [4, -17] : o.mg && work ? at(...keyed(heavy ? M2R : MGR, heavy ? ld : k)) : heavy && o.mg ? at(-1, 1.5) : at(-.7, 1);
  const fl = ease(o.flare || 0), lh = fl ? [lh0[0] + (ln + 11 - lh0[0]) * fl, lh0[1] + (ty - 9 - lh0[1]) * fl] : lh0; // 왼손으로 조명탄 총을 하늘로 든다
  const arm = (cols, x0, y0, p, d, w) => { const mx = (x0 + p[0]) / 2, my = (y0 + p[1]) / 2, r = Math.hypot(p[0] - x0, p[1] - y0), b = Math.max(1, 9 - r * .4) * d; tube(c, cols, x0, y0, mx - 1, my + b, w); tube(c, cols, mx - 1, my + b, p[0], p[1], w - .5); };
  const h = (x, y) => { V(c, ['#544a40', '#2c2621'], x - 1.5, y - 1, 2.5, 3); R(c, SK[1], x + .5, y - 1, 1.5, 2.5); R(c, SK[2], x + .5, y, 1.5, .5); };
  leg(c, 1, hy, 0, 0, ['#7a7960', '#565543', '#33322a'], false, o.down ? 2 : 5 + br); P(c, ['#5f6e47', '#3b4730', '#262e1a'], [[-8.5 + ln, ty + 1], [-3 + ln, ty], [-3, hy], [-8, hy]]); R(c, '#7c8b5e', -7.5 + ln, ty + 3, 3, .5); R(c, '#262e1a', -7.5 + ln * .8, ty + 6, 3.5, .5); R(c, '#17181b', -7 + ln, ty - 5, .5, 6); // 배낭과 무전기 안테나
  P(c, J, [[-4 + ln, ty], [5 + ln, ty], [5.5 + ln * .3, ty + 6], [5, hy + 1.5], [-4, hy + 1.5]]); P(c, ['#b39b6c', '#7f6a43', '#554528'], [[-3.5 + ln, ty + 1], [5 + ln, ty + 1], [5.5 + ln * .3, ty + 8], [-3.5 + ln * .3, ty + 8.5]]); for (let i = 0; i < 3; i++) { const x = -2.5 + i * 2.6 + ln * .5; V(c, ['#c9b283', '#8a744a'], x, ty + 4, 2, 3.5); R(c, '#554528', x, ty + 5, 2, .5); R(c, '#e6d3a8', x + .5, ty + 4.5, 1, .5); } R(c, '#2b2419', -4, hy - .5, 9, 2); R(c, '#b9a36a', 2, hy - .5, 1.5, 1.5);
  for (let i = 0; i < 6; i++) { const x = -3 + ln + i * 1.4, y = ty + 1 + i * 1.3; R(c, '#f0c765', x, y, 2, .5); R(c, '#8a5a1c', x, y + .5, 2, .5); } // 어깨에 걸친 탄띠
  const look = work ? .35 * upTo(k, 0, .1) * (1 - upTo(k, .85, .97)) : br * .1, hx = 2.5 + ln * 1.1 + br, y = ty - 7.5 + br * 1.2 - jolt * .4; c.save(); c.translate(hx, y + 7); c.rotate(look + a * .5); c.translate(-hx, -y - 7);
  P(c, SK, [[hx - 3, y], [hx + 3, y], [hx + 4.5, y + 4.5], [hx + 3.5, y + 7.5], [hx, y + 8], [hx - 3, y + 6]]); P(c, '#a8714f', [[hx, y + 5.5], [hx + 4, y + 5.5], [hx + 3.5, y + 7.5], [hx, y + 8]]); if (br > .5 || o.down) R(c, '#241a16', hx + 1.5, y + 3.5, 2, .5); else { R(c, '#fff', hx + 2, y + 3, 1.5, 1); R(c, '#241a16', hx + 3, y + 3, .5, 1); } R(c, '#6d4a34', hx + 1.5, y + 2, 2.5, .5); R(c, br > .5 ? '#f4ece0' : SK[2], hx + 2.5, y + 6, 1.5, .5); // 쏘는 동안 눈을 가늘게 뜨고 이를 악문다
  P(c, ['#a4a97e', '#6d7250', '#434730'], [[hx - 5, y + 4], [hx - 5, y - 1], [hx - 2, y - 3.5], [hx + 2, y - 3.5], [hx + 4.5, y - 1], [hx + 4.5, y + 1.5], [hx - .5, y + 1.5], [hx - 1.5, y + 5.5], [hx - 4, y + 6]]); R(c, '#2a2d1f', hx + 3, y - 1.5, 2, 2); R(c, '#2a2d1f', hx - 5, y, 9, .5); L(c, '#2a2d1f', hx - 1.5, y + 5, hx + 1.5, y + 7.5, .5); V(c, ['#4b4f58', '#17181b'], hx - 2.5, y + 2.5, 2.5, 3); L(c, '#17181b', hx - .5, y + 5, hx + 3, y + 6.5, .5); c.restore(); // 방탄모, 헤드셋, 마이크
  if (o.mg && !work) arm(J2, sx + 2, sy, lh, .5, 3.5);
  c.save(); c.translate(gx, gy); c.rotate(a); if (o.mg) mgSmall(c, W, { open: work ? upTo(k, .16, .21) - upTo(k, .655, .7) : 0, cock: !work ? 0 : heavy ? upTo(ld, .81, .845) - upTo(ld, .85, .87) + upTo(ld, .885, .92) - upTo(ld, .925, .945) : upTo(k, .05, .085) - upTo(k, .09, .12), tray: work ? upTo(k, .49, .57) : 1, belt: work ? Math.min(W.belt, m.res) : m.belt, feed: m.feed, sway: m.sway, time: o.time }); else if (!o.down) bodyGun(c, 'rifle', o.kick, true); c.restore();
  arm(J, sx - 1, sy, rh, 1, 4); h(...rh); if (work || !o.mg) arm(J2, sx + 3, sy + 1, lh, .8, 3.5); if (fl > .1) Ink.as(1, () => flareGun(c, ...lh)); h(...lh);
}
function barPic(st) { return defPic('bar' + st, 44, 40, c => { // 각목과 철판, 철조망. st: 부서진 정도 0~2
  const x = 22, y = 38; for (const [a, b] of [[-14, 6], [-4, 16]]) { tube(c, ['#c08a4c', '#8a5c30', '#4e3216'], x + a, y - 1, x + b, y - 26, 3.5); tube(c, ['#b57f42', '#7b5128', '#432b14'], x + b, y - 1, x + a, y - 26, 3.5); }
  for (let i = 0; i < 3 - (st > 1 ? 1 : 0); i++) { const t = (i % 2 ? 1 : -1) * (st ? 2.5 : 1); P(c, ['#c99a58', '#8a5c30'], [[x - 17, y - 9 - i * 7 + t], [x + 17, y - 9 - i * 7 - t], [x + 17, y - 4 - i * 7 - t], [x - 17, y - 4 - i * 7 + t]]); for (const a of [-14, 13]) R(c, '#d6d9de', x + a, y - 7 - i * 7, 1, 1); } if (st < 2) { V(c, ['#9aa0a8', '#5b6068'], x - 7, y - 21, 15, 10); RUST(c, x - 7, y - 21, 15, 10, 9, 5); for (const [a, b] of [[-6, -20], [6, -20], [-6, -13], [6, -13]]) R(c, '#2b2e34', x + a, y + b, 1, 1); }
  c.strokeStyle = '#a9b0ba'; c.lineWidth = .5; for (let i = 0; i < 7 - st * 2; i++) { c.beginPath(); c.arc(x - 14 + i * 4.6, y - 28, 3.5, 0, 7); c.stroke(); R(c, '#e8edf2', x - 15 + i * 4.6, y - 32, .5, 1.5); } if (st) { P(c, '#0b0a0d', [[x - 9, y - 16], [x - 3, y - 12], [x - 7, y - 6]]); L(c, '#e0b478', x + 5, y - 18, x + 10, y - 8, .5); } }); }
const FENX = 52, FENY = 49, FENA = .0785; // 펜스 그림 안에서 바닥에 닿는 자리와, 그림 한 장마다의 기울기(라디안)
const fencePic = (st, a = 0) => defPic(`fence${st}/${a}`, 104, 54, c => { // 길을 가로막고 선 철망 펜스의 옆모습. 문처럼 얇은 끝이 보이고 면은 뒤로 물러난다. st: 1이면 우그러졌다, a: 기운 정도(+ 오른쪽)
  const Z = ['#e2e7ec', '#a4acb6', '#5f6772'], sn = Math.sin(a * FENA), cs = Math.cos(a * FENA), at = (u, v, b = 0) => [FENX + 3 - u * 6 + sn * v + b * cs, FENY + 2 - u * 6 - cs * v + b * sn], bend = (u, v) => st ? -Math.sin(u * 3.14) * Math.sin(v / 41 * 3.14) * 4 : 0, wire = (col, u0, v0, u1, v1, w) => L(c, col, ...at(u0, v0, bend(u0, v0)), ...at(u1, v1, bend(u1, v1)), w); // u: 앞 기둥 0에서 뒤 기둥 1, v: 높이
  const foot = (u, h) => { const [x, y] = at(u, 0); P(c, ['#b8b4b2', '#8a8688', '#57535a'], [[x - 8, y - h], [x + 8, y - h], [x + 9, y + 1], [x - 9, y + 1]]); R(c, '#dcd8d4', x - 8, y - h, 16, .5); }, post = (u, w) => { L(c, '#101216', ...at(u, 1), ...at(u, 42), w + 1); tube(c, Z, ...at(u, 1), ...at(u, 42), w); };
  foot(1, 3); post(1, 1.5); for (const u of [.25, .5, .75]) for (let v = 3; v < 39; v += 6) wire('#7b838d', u, v, u, v + 6, .5); for (let v = 5; v < 39; v += 3) { wire('#9aa2ac', 0, v, .5, v, .5); wire('#9aa2ac', .5, v, 1, v, .5); }
  for (const v of [3, 39]) { L(c, '#101216', ...at(0, v), ...at(1, v), 2); L(c, Z[1], ...at(0, v), ...at(1, v), 1); } P(c, '#c23a34', [at(.15, 31, .5), at(.85, 31, .5), at(.85, 23, .5), at(.15, 23, .5)]); L(c, '#f2efe8', ...at(.3, 27, .5), ...at(.7, 27, .5), 1.5); // 가로 틀과 비스듬히 보이는 출입 금지 표지
  post(0, 2.5); for (const v of [11, 32]) { const [x, y] = at(0, v); R(c, '#3a3f48', x - 2, y - 1, 4, 2); R(c, '#dfe4ea', x - 1.5, y - 1, 1.5, .5); } foot(0, 4); for (const [u, v] of [[0, 8], [0, 21], [1, 17], [0, 36], [1, 34]]) { const [x, y] = at(u, v); R(c, '#7a4a32', x - .5, y, 1, 1.5); } // 녹, 앞 기둥, 죔쇠, 콘크리트 받침
});
function drawFence(c, x, st, a) { blit(c, fencePic(st, Math.round(a / FENA)), hq(x) - FENX, GROUND - FENY); } // a: 기운 각도(+ 오른쪽)
function drawBar(c, b) { const j = b.sh > 0 ? rand(-1, 1) : 0, k = b.hp / BUILD[b.k].hp; if (b.k === 'fence') drawFence(c, b.x + j * .5, k > .5 ? 0 : 1, -Math.atan(b.ln || 0)); else blit(c, barPic(k > .66 ? 0 : k > .33 ? 1 : 2), b.x - 22 + j, GROUND - 38); }
const nestPic = () => defPic('nest', 70, 26, c => PROP.sandbag(c, 4, 25)), minePic = () => defPic('mine', 14, 8, c => { V(c, ['#7d8a5a', '#454f30'], 1, 3, 11, 4); R(c, '#a7b57e', 1, 3, 11, .5); V(c, ['#5b6068', '#2b2e34'], 5, 1.5, 3, 1.5); });
function drawDef(c) { // 좀비보다 뒤에 그리는 것
  const d = G.def, a = d.ally, j = q => q.sh > 0 ? rand(-1, 1) : 0, st = d.camp.hp > d.camp.max * .66 ? 0 : d.camp.hp > d.camp.max * .33 ? 1 : 2; blit(c, Outer.wall(st), d.camp.x - 30 + j(d.camp), GROUND - 70);
  for (const m of d.mines) { blit(c, minePic(), m.x - 6.5, GROUND - 6); R(c, m.t < .7 || Math.sin(game.time * 6 + m.x) > .2 ? '#ff4a3e' : '#5a1a16', m.x - .5, GROUND - 5, 1, 1); }
  for (const w of d.wreck) { const k = Math.min(1, (w.t / .42) ** 2); const a = Math.atan(Math.abs(w.ln)); drawFence(c, w.x, 1, w.dir * (a + (1.53 - a) * k)); } for (const b of d.bars) drawBar(c, b);
  const m = d.mg, K = m && MGS[m.kind], big = m && m.kind === 'm2', load = m && m.rel ? 1 - m.rel / K.reload : 0, lk = m ? load / K.tl : 0; blit(c, nestPic(), NESTX + 25, GROUND - 25);
  if (m) { for (let i = 0, n = Math.min(4, Math.ceil(m.res / 100)); i < n; i++) if (big) picSmall(c, canPic2(), a.gx - 23 + (i % 2) * 11 - (i >> 1), GROUND - 7 - (i >> 1) * 5.5, .55); else picSmall(c, canPic(), a.gx - 21 + (i % 2) * 8.5 - (i >> 1) * .5, GROUND - 5.5 - (i >> 1) * 4.5, .55); const kx = big ? .7 : .75, ky = -K.piv[1] / 22; picSmall(c, big ? tripodPic2() : tripodPic(), a.gx + K.piv[0] - (big ? 27 : 22) * kx, GROUND + K.piv[1] - 2 * ky, kx, ky); } // 남은 탄약만큼 쌓인 탄통과 삼각대
  if (!a.down) Nvg.warm(outlined(c, a.gx, GROUND, 1, 0, t => drawAlly(t, { aim: a.aim, kick: a.kick, time: G.t, mg: !!a.armed, load, m, brace: a.brace || 0, flare: a.arm }), a.hurt > .22, undefined, big), a.gx, GROUND, 1, false);
  if (m && (a.down || !a.armed)) { const [x, y] = mgAt(.1, 0, 0, 0, K); outlined(c, a.gx + x, GROUND + y, 1, .1, t => mgSmall(t, K, { belt: m.belt }), false, undefined, big); }
  if (m && !(lk > .32 && lk < .37)) { const q = lk >= .37 && lk < .45 ? 1 - ease((lk - .37) / .08) : lk > .28 && lk <= .32 ? ease((lk - .28) / .04) : 0; picSmall(c, big ? canPic2(true) : canPic(true), a.gx + K.can[0] - q * 7, GROUND + K.can[1] + q * 7, .55); } // 총에 건 탄통. 비면 빼고 새 것을 건다
}
function bar(c, x, y, w, h, k, col) { R(c, '#08070b', x - 1, y - 1, w + 2, h + 2); R(c, '#2a2e3a', x, y, w, h); R(c, col, x, y, w * clamp(k, 0, 1), h); }
function drawDefWorldUi(c) { // 어둠에 묻히지 않는 표시
  const d = G.def, a = d.ally; for (const b of d.bars) if (b.hp < BUILD[b.k].hp) bar(c, b.x - 11, GROUND - (b.k === 'fence' ? 50 : 42), 22, 2, b.hp / BUILD[b.k].hp, '#e2b04a'); if (d.camp.hp < d.camp.max) bar(c, d.camp.x - 26, GROUND - 78, 34, 3, d.camp.hp / d.camp.max, '#7cf0a0'); if (!a.down) bar(c, a.gx - 10, GROUND - 48, 22, 2, a.hp / a.max, '#6fb8ff'); else T(c, '사망', a.gx, GROUND - 30, '#ff8b7a', 9, 'center');
  if (d.mg && d.mg.heat > .4) { const K = MGS[d.mg.kind], k = (d.mg.heat - .4) / .6, t = a.down || !a.armed ? .1 : a.aim, [x, y] = mgAt(t, 0, 0, a.kick, K); c.save(); c.translate(a.gx + x, GROUND + y); c.rotate(t); c.scale(K.size, K.size); for (const [u, w, s] of K.glow) R(c, `rgba(255,${90 + 70 * k | 0},40,${(k * s).toFixed(2)})`, u, K.hot[0], w, K.hot[1]); c.restore(); } // 달아오른 총열
  drawFlare(c); if (d.phase === 'flare' && d.t < FLAREAT + 1.5) { const s = FLARECALL.filter(q => d.t >= q[0]).pop(); if (s) { c.font = '10px G9'; const w = c.measureText(s[1]).width + 8, x = Math.round(a.gx + 4 - w / 2), y = GROUND - 74; R(c, 'rgba(14,16,24,.86)', x, y, w, 13); R(c, '#8fc7ff', x, y + 12, w, 1); T(c, s[1], x + 4, y + 10, '#fff', 9, 'left', null); } } // 동료의 구호(말풍선)
  for (const q of d.pops) { c.globalAlpha = Math.min(1, q.t * 2); T(c, q.s, q.x, q.y, '#ffd25e', 11, 'center'); c.globalAlpha = 1; }
}
function drawDefHud(c) {
  const d = G.def, a = d.ally, m = d.mg, left = d.queue.length + G.z.length; R(c, 'rgba(10,12,18,.72)', 0, 0, VW, 22);
  const name = d.day ? `${Camp.label(d.day)} 방어` : `스테이지 ${d.wave}`; T(c, name, 8, 15, '#ffcf6b'); T(c, d.phase === 'fight' ? `남은 좀비 ${left}` : d.phase === 'prep' ? `준비 ${Math.ceil(d.t)}초` : d.phase === 'flare' ? '방어 시작' : '방어 성공', d.day ? 100 : 84, 15, '#fff'); T(c, '거점', 178, 15, '#a9b0c0'); bar(c, 206, 7, 90, 7, d.camp.hp / d.camp.max, d.camp.hp > d.camp.max * .33 ? '#5fd08c' : '#ff5a4d');
  T(c, '동료', 308, 15, '#a9b0c0'); bar(c, 336, 7, 50, 7, a.hp / a.max, '#6fb8ff'); if (m) T(c, m.rel ? `${MGS[m.kind].name} 장전 ${Math.ceil(m.rel)}` : `${MGS[m.kind].name} ${m.belt}/${m.res}`, 394, 15, a.armed ? '#ffcf6b' : '#ff8b7a'); T(c, d.day ? '' : `${d.coins} 코인`, VW - 8, 15, '#ff9a3c', 11, 'right');
  T(c, `${Day.name()} ${Day.clock()}${Rain.on ? ', 비' : ''}`, 8, 36, '#e8d9b0'); T(c, `구조물 ${d.bars.length}   지뢰 ${d.mines.length}`, VW - 8, 36, d.bars.length + d.mines.length ? '#fff' : '#6d7486', 11, 'right');
  if (game.mode !== 'play') return; if (d.phase === 'prep') { T(c, `${name}, ${Day.TIMES[Day.turnOf(d.wave)].name}`, 320, 78, '#fff', 24, 'center'); T(c, 'Tab 상점과 방어 구조물   Enter 바로 시작', 320, 98, '#ffcf6b', 11, 'center'); } else if (d.phase === 'flare') { if (!d.flare) T(c, `${name}, ${Day.name()}`, 320, 78, '#fff', 24, 'center'); else T(c, `${Math.max(1, Math.ceil(FLAREAT + COMING - d.t))}초 뒤 몰려온다`, 320, 98, '#ffcf6b', 11, 'center'); } else if (d.phase === 'won') { T(c, d.day ? '방어 성공' : `${name} 방어 성공`, 320, 78, '#7cf0a0', 24, 'center'); T(c, d.day ? '하루를 버텼다' : `보너스 ${d.bonus} 코인`, 320, 98, '#ffcf6b', 11, 'center'); } else if (d.ban > 0) { c.globalAlpha = Math.min(1, d.ban); T(c, '몰려온다!', 320, 82, '#ff8b7a', 24, 'center'); c.globalAlpha = 1; }
}
