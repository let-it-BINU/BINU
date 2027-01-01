// 캠페인의 인트로이자 튜토리얼: 봉쇄 첫날 밤의 단독주택 두 채(늘 같은 집). 주인공은 총을 처음 드는 평범한 남자다
// 잠에서 깬다 → 옆집의 소리를 확인하러 간다 → 두 집 사이 마당에서 숨진 경찰을 보고 그 리볼버(M10)를 주워 장전한다 → 옆집의 남편 좀비를 쏜다 → 되살아난 아내에게 팔을 물리고 밀쳐 낸다 → 밖에서 만난 경찰특공대에게 총을 버리고, 물렸다고 답하자 사살된다. 총을 겨누거나 5초(WAIT) 동안 대답하지 않아도 사살된다 → 암전 → '5일 후'와 뉴스(news.js) → 제목
// 집은 place.js의 작은 집(cottage)이고, 소탕의 진행(Raid.tick, hud, marks)은 여기의 tick, hud, marks가 대신한다
// 캠페인을 처음 고를 때 한 번 나오고(저장 intro), 끝나면 지도로 간다. 캠프 화면의 '인트로 보기'나 인트로 보기.html(#intro)로 언제든 다시 본다
const Intro = (() => {
  const SK = ['#eec6a2', '#cf9a74', '#965f44'], TEE = ['#8fa3b4', '#5f7588', '#3a4a5a'], JEAN = ['#6a7484', '#454e5e', '#2a303c'], HAIR = '#2a1f1a', ok = a => Object.assign([...a], { ok: 1 });
  const CIV = { arm: TEE, arm2: ['#647a8c', '#43566a', '#28343f'], leg: JEAN, leg2: ['#454e5e', '#343b48', '#20252e'] }, KIT = { hat: '', mask: false, sk: SK, hair: HAIR, bare: true, plain: true };
  const LOOK = { ok: 1, id: 'introme', fem: 0, sk: ok(SK), hair: HAIR, hs: 'short', top: { ok: 1, k: 'sweat', c: ok(TEE), p: '' }, pant: ok(JEAN), sl: 1.85, w: '', bl: 0 }, WIFE = { ok: 1, id: 'introwife', fem: 1, sk: ok(['#f4cfb0', '#d8a482', '#a06a4e']), hair: '#4a2e20', hs: 'long', top: { ok: 1, k: 'vneck', c: ok(['#e6c2c0', '#c08e90', '#83595e']), p: '' }, pant: ok(['#8a8494', '#615c6c', '#3d3946']), sl: 1.85, w: '', bl: 0 };
  let on = false, I = null, starting = false, camp = false; const demo = /^#intro/.test(location.hash);
  // ---------- 준비 ----------
  function plan() { // 늘 같은 집이 나온다: 왼쪽이 주인공의 2층집, 오른쪽이 단층인 옆집
    for (let s = 10; s < 4000; s++) { /* 10: 텔레비전이 깨지지 않고 계단에 핏자국이 없는 집 */ const q = Raid.makePlan(s * 131, {}, { map: 'town', floors: 2, horde: .5, time: 'night', drop: 'ground', his: [2, 1], small: true }); if (q.cond.includes('dark')) continue; q.men = []; q.zs = []; q.events = []; q.cond = []; q.intro = true; for (const h of q.homes) h.kind = 'calm'; for (const w of q.walls) { w.n = 1; w.shut = w.prop = w.ajar = undefined; w.bars = 0; } return q; }
  }
  const guns = () => [{ type: 'm10', mags: [], loose: 18, mag: null, chamber: null }];
  function start(fromCamp) {
    camp = !!fromCamp; on = starting = true; I = { s: -1, t: 0, armed: false, lock: true, dark: 1, say: [], noise: 1.2, up: 0, cop: null, bit: false, fear: 0 }; Raid.use(plan()); Raid.demand({ gear: '' }); startStage(STAGES.findIndex(s => s.id === 'raid')); starting = false; G.name = 0; cur().noJam = true; G.raid.squad = []; G.raid.fallen = []; G.hid = []; G.z = []; G.folk = [];
    const d = G.raid, p = G.p, [a, b] = d.q.lots; I.a = a; I.b = b; I.bed = d.rooms.find(m => m.floor === 1 && m.k === 'bedroom' && m.x1 < a.core + 5); I.living = d.rooms.find(m => m.k === 'living' && m.floor === 0 && m.x1 < a.core + 5); I.den = d.rooms.find(m => m.k === 'living' && m.x0 > b.x0); I.yard = d.rooms.find(m => m.k === 'yard' && m.x0 > a.x1 - 20); I.body = I.yard.x0 + 138; I.gun = I.body + 25;
    I.me = Raid.newMan({ x: 0, y: 0, face: 1, seed: 4.21, bit: false, hide: false, pose: 'sit', room: null }); Object.assign(I.me, { man: LOOK, pose0: 'hurt', tool: false, loot: '', up: 0 }); p.x = I.bed.x0 + 44; p.y = G.b.fs[1]; p.face = 1; p.tired = false; d.room = I.bed; for (const m of d.rooms) if (m.x1 < a.x1 + 5 && m.k !== 'yard') m.look = m.peek = 1; G.cam = clamp(p.x - 230, 0, G.W - VIEW); G.camY = clamp(p.y - 176, 0, G.H - VH);
    { // 옆집: 남편이 아내를 뜯어먹고 있다
      const x = I.den.x0 + (I.den.x1 - I.den.x0) * .62, y = I.den.y, w = Raid.newMan({ x, y, face: 1, seed: 6.37, bit: true, hide: false, turn: 999, pose: 'stand', room: I.den }); w.man = WIFE; w.rag = makeRag(w, 1, false, 'bite', {}); w.rag.twitch = 0; Object.assign(w, { who: 'man', dt: 0, floor: y, eat: 0, s: 0, pose: null, vx: 0, tu: undefined }); for (let i = 0; i < 150; i++) { w.dt += 1 / 60; stepRag(w, 1 / 60); } w.eat = 4; G.vics.push(w); I.wife = w; for (const k of [-14, 0, 12]) poolAt(x + k, y, 1.2);
      let z; for (let i = 0; i < 60; i++) { z = addZ('walker', x - 30, y); if (!z.crawl && !Object.keys(z.cut).length && !z.vest && !z.helm) break; G.z.pop(); } z.look = 0; z.room = I.den; z.sp = 38; z.face = 1; claim(z, w, false); if (z.fd) z.fd.full = 1e9; I.man = z;
    } next();
  }
  // ---------- 이야기의 차례 ----------
  // t: 위에 뜨는 안내, ok: 다음으로 넘어가는 조건, go: 시작할 때 할 일, at: 가리킬 자리
  const Y0 = () => G.b.fs[0], near = (x, d) => Math.abs(G.p.x - x) < d, speak = (who, s, t = 2.4) => { I.say = I.say.filter(q => q.who !== who); I.say.push({ who, s, t }); };
  const STEPS = [
    { id: 'wake', go() { I.lock = true; }, ok: () => I.t > 5.2 },
    { t: 'A와 D로 걷는다. Shift를 함께 누르면 뛴다', go() { I.lock = false; I.x0 = G.p.x; speak('me', '이 밤중에 옆집은 왜 저래…'); }, ok: () => !near(I.x0, 46) },
    { t: '문 앞에서 V를 누르면 문이 열린다. 계단으로 나간다', at: () => [I.a.core - 8, G.b.fs[1]], ok: () => G.p.x > I.a.core + 12 || G.p.y > G.b.fs[1] + 4 },
    { t: '계단 앞에 서서 S를 누르고 있으면 내려간다. W는 올라간다', at: () => [G.b.stairs[0].x0, G.b.fs[1]], ok: () => !G.p.stair && G.p.y === Y0() },
    { t: '오른쪽 부엌의 뒷문을 V로 열고 마당으로 나간다', go() { speak('me', '비명이잖아. 무슨 일인지 가 봐야겠다', 3); }, at: () => [I.a.x1 + 8, Y0()], ok: () => G.p.x > I.yard.x0 + 14 },
    { t: '담장 앞에 누가 쓰러져 있다. 다가가 살핀다', go() { speak('me', '저기 누가 있는데…?'); }, at: () => [I.body, Y0()], ok: () => near(I.body, 34) },
    { id: 'gun', t: '경찰의 발치에 권총이 떨어져 있다. 그 앞에서 F', go() { speak('me', '경찰이잖아… 주, 죽었어', 3); }, at: () => [I.gun, Y0()], ok: () => I.armed },
    { t: '장전 1: R로 실린더를 연다', go() { speak('me', '빌려 갈게요. 군대에서 쏴 본 게 전부인데…', 3.2); }, ok: () => cur().locked || cur().left },
    { t: '장전 2: R을 누를 때마다 한 발씩 들어간다. 누르고 있으면 이어서 넣는다', ok: () => cur().left >= cur().d.cap || cur().left && !cur().locked },
    { t: '장전 3: Q를 짧게 눌러 실린더를 닫는다', ok: () => cur().left > 0 && !cur().locked },
    { t: '오른쪽 옆집의 문을 V로 열고 들어간다', go() { speak('me', '…가 보자'); }, at: () => [I.b.x0 - 12, Y0()], ok: () => G.p.x > I.b.x0 + 8 },
    { t: '안쪽에서 무언가를 씹는 소리가 난다. 다가가 살핀다', go() { speak('me', '저기요, 괜찮으세요?'); }, at: () => I.man.hp > 0 ? [I.man.x, Y0()] : null, ok: () => I.man.hp <= 0 || near(I.man.x, 128) && G.p.x > I.den.x0 - 2 || I.man.awake },
    { t: '우클릭을 누르고 있으면 조준한다. 좌클릭을 조금 길게 누르면 쏜다. 마우스를 올리면 머리를 겨눈다', go() { const z = I.man; I.hunt = true; if (z.hp > 0) { if (z.fd) quit(z, true); z.awake = true; z.up = .5; Snd.voice(z, 'alert'); speak('me', '아저씨…? 오, 오지 마세요!'); } }, ok: () => I.man.hp <= 0 },
    { go() { I.lock = true; speak('me', '내가… 사람을 쐈어…', 2); }, ok: () => I.t > 1.7 },
    { go() { const w = I.wife; turned(w); w.wt = 99; I.after = null; }, tick(dt) { // 아내가 일어나 덮친다
      const p = G.p, w = I.wife; if (w.tu !== undefined && !I.she) { look1(w.x); if (I.t > 1.5 && !I.gasp) { I.gasp = true; speak('me', '아주머니? 살아 계셨…', 1.8); } const n = G.z.length; Raid.rise(); G.msgT = 0; if (G.z.length > n) { const z = I.she = G.z[G.z.length - 1]; Object.assign(z, { vest: '', helm: '', sp: 190, hp: 80, room: I.den, crawl: false }); Snd.voice(z, 'attack'); } return; }
      const z = I.she; if (!z) return; z.awake = true; z.hunt = z.lock = 99; z.cd = 1; z.stun = 0; look1(z.x); const s = Math.sign(z.x - p.x) || 1; if (Math.abs(z.x - p.x) < 24) { I.grab = s; I.bit = true; p.hp = Math.min(p.hp, 58); p.hurt = 1; p.vx = 0; G.shake = 7; Snd.hurt(); Snd.bite(z.x); burst(p.x + s * 7, p.y - 21, -s, 14, .7); mist(p.x + s * 7, p.y - 21, -s, 4); speak('me', '으악! 팔이…!', 1.6); } }, ok: () => !!I.grab },
    { t: 'V를 눌러 총으로 밀쳐 낸다!', big: 1, tick() { const p = G.p, z = I.she; look1(z.x); p.vx = 0; z.x += (p.x + I.grab * 13 - z.x) * .3; z.vx = 0; z.face = -I.grab; z.cd = 1; z.lunge = .1; z.stun = 0; z.jolt = Math.sin(I.t * 22) * 3; p.hurt = Math.max(p.hurt, .35); if (Math.random() < .2) part(p.x + I.grab * 8, p.y - 20, rand(-30, 30), rand(-50, 0), .6, '#b3222a', 1, 420, true); if (I.t % .9 < 1 / 60) Snd.flesh(p.x); }, ok: () => !I.grab },
    { t: '다시 덤벼든다. 우클릭으로 조준하고 좌클릭을 조금 길게 눌러 쏜다', go() { I.lock = false; const z = I.she; z.sp = 46; }, ok: () => I.she.hp <= 0 },
    { t: '집 밖으로 나가 도움을 구한다', go() { speak('me', '물렸어… 병원에 가야 해', 3); I.sirens = true; for (const [x, col] of [[I.yard.x0 + 50, [255, 40, 36]], [I.yard.x1 - 60, [60, 96, 255]]]) { const l = { x, y: Y0() - 46, col, r: 1, fl: 0, fy: Y0() + 2, beat: x }; G.b.lights.push(l); (I.lamps = I.lamps || []).push(l); } }, at: () => [I.b.x0 - 20, Y0()], ok: () => G.p.x < I.b.x0 - 44 && !G.p.stair },
    { go() { I.lock = true; I.cop = { x: I.a.x1 - 50, y: Y0(), face: 1, phase: 0, amp: 0, focus: 0, rec: 0, aim: 0, mem: {}, sn: 0, man: { fem: 0 } }; for (const d of G.b.doors) if (!d.open && d.y === Y0() && d.x * TS > I.a.core && d.x * TS < I.yard.x0 + 4) Raid.openDoor(d, 1); speak('cop', '경찰이다! 움직이지 마!', 2.6); }, tick() { look1(I.cop.x); }, ok: () => I.t > 2.8 && I.cop.x >= I.yard.x0 + 33 },
    { go() { speak('me', '쏘지 마세요! 저 옆집 사람이에요!', 2.4); }, tick() { look1(I.cop.x); }, ok: () => I.t > 2.3 },
    { go() { speak('cop', '총 버리고 투항해! 지금 당장!', 99); ask('KeyF', 'F  총을 버린다'); }, tick() { look1(I.cop.x); }, ok: () => !I.ask },
    { go() { I.armed = false; drop('m10', G.p.x - 8, G.p.y - 20, 0, -34, -50); G.items[G.items.length - 1].junk = true; Snd.cloth(); I.say = []; }, tick(dt) { look1(I.cop.x); I.fear = Math.min(1, I.fear + dt * 2.6); if (I.t > .45 && !I.clunk) { I.clunk = true; Snd.drop('rifle', G.p.x); } }, ok: () => I.t > 1.5 },
    { go() { speak('cop', '…팔에 그 피. 물렸나?', 99); }, tick() { look1(I.cop.x); if (I.t > 1.1 && !I.ask && !I.told) ask('KeyT', 'T  사실대로 대답한다'); }, ok: () => I.told && !I.ask },
    { go() { I.say = []; speak('me', '…네. 물렸어요. 도와주세요, 제발', 3); }, tick() { look1(I.cop.x); }, ok: () => I.t > 2.9 },
    { to: 'shot', go() { I.say = []; }, tick() { look1(I.cop.x); }, ok: () => I.t > 1.2 }, // 경찰은 아무 말도 하지 않는다. 짧은 침묵 뒤에 쏜다
    { id: 'raise', go() { I.ask = null; I.say = []; I.raise = true; G.p.tired = false; }, tick() { look1(I.cop.x); }, ok: () => I.t > .3 }, // 총을 겨누었다. 총구가 올라가자마자 사살된다
    { id: 'shot', go() { const q = I.cop; I.ask = null; I.say = []; Snd.shot('rifle'); q.rec = .12; G.flashes.push({ x: q.x + 27, y: q.y - 23, a: 0, t: .08, big: 1.2 }); burst(G.p.x, G.p.y - 24, 1, 20, 1); I.shotAt = I.t; }, tick() { if (I.t > .07) I.dark = 1; if (I.t > .16 && !I.two) { I.two = true; Snd.shot('rifle'); } if (I.t > .75 && !I.fell) { I.fell = true; Snd.body(G.p.x); } }, ok: () => I.t > 2.6 },
    { id: 'news', go() { I.film = News.open(); }, tick(dt) { I.dark = 1; I.film.tick(dt); }, ok: () => I.film.done }, // 암전 뒤의 '5일 후', 뉴스, 기자회견
    { go() { I.film = null; I.card = 1; }, tick() { I.dark = 1; if (I.t > 7 && (camp || !demo)) finish(); }, ok: () => false } // 제목은 아무 키나 누르거나 7초가 지나면 넘어간다
  ];
  const look1 = x => { mouse.x = clamp((x - G.cam) * ZOOM, 8, VW - 8); mouse.y = 176; }; // 연출 동안 바라보는 곳
  const WAIT = 5, ask = (k, label) => { I.ask = [k, label]; I.askT = 0; }, stepOf = id => STEPS.findIndex(s => s.id === id); // WAIT: 경찰이 대답을 기다리는 시간(초)
  function next(id = STEPS[I.s] && STEPS[I.s].to) { I.s = id ? stepOf(id) : I.s + 1; I.t = 0; const s = STEPS[I.s]; if (s.go) s.go(); if (I.s > 1 && s.t) Snd.save(); }
  // ---------- 매 프레임 ----------
  function pre() { if (!on || !I.lock) return; for (const k in keys) keys[k] = false; if (I.card && I.t > 1 && mouse.lp) return finish(); if (I.film && mouse.lp) News.skip(); if (I.cop && I.armed && !I.raise) { if (!mouse.r) I.free = true; if (mouse.r && I.free || I.ask && mouse.lp) next('raise'); } /* free: 앞의 싸움에서 누르고 있던 우클릭은 치지 않는다 */ mouse.l = mouse.lp = false; mouse.r = !!I.raise && STEPS[I.s].id === 'raise'; } // 연출 동안에는 손을 묶는다
  function tick(dt) { // Raid.tick 대신 흐른다
    Day.tick(dt); const d = G.raid, p = G.p; I.t += dt; for (const m of d.rooms) { if (Math.abs(m.y - p.y) < 60 && (seenAt(m.x0 + 14, m.y - 22) || seenAt((m.x0 + m.x1) / 2, m.y - 22) || seenAt(m.x1 - 14, m.y - 22))) m.peek = true; m.look = clamp(m.look + (m.peek ? dt * 3 : 0), 0, 1); if (!p.stair && p.y === m.y && p.x > m.x0 && p.x < m.x1) d.room = m; }
    if (STEPS[I.s].id === 'wake') { I.dark = clamp(1.6 - I.t * .55, 0, 1); I.up = clamp((I.t - 3.9) * 1.6, 0, 1); p.x = I.bed.x0 + 44 + I.up * 12; look1(p.x + 100); } else I.up = 1;
    p.x = clamp(p.x, I.a.x0 + 14, I.armed || I.cop ? I.b.x1 - 14 : I.body + 40); I.say = I.say.filter(q => (q.t -= dt) > 0); if (!I.hunt && (I.noise -= dt) < 0) { const far = Math.min(p.x + 250, I.b.x0 + 60), k = I.n = (I.n || 0) + 1; I.noise = I.s === 0 ? .9 : rand(3.4, 6); { if (k === 3) Snd.manDie(far, true); else [Snd.smash, Snd.cart, Snd.bash, Snd.wood][k % 4](far); } } // 옆집에서 나는 소리
    if (!I.hunt && I.man.hp > 0) { I.man.awake = false; I.man.ear = null; I.man.hunt = 0; } if (I.hunt) for (const z of [I.man, I.she]) if (z && z.hp > 0) { z.awake = true; z.hunt = z.lock = 99; }
    if (I.armed && !I.cop && STEPS[I.s].id !== 'gun') { const g = cur(), n = g.inv.mags.reduce((a, v) => a + v, 0) + g.left + g.inv.loose + (g.inv.hand ? g.inv.hand.n : 0); if (!n) { g.inv.loose += 6; say('주머니에 여섯 발이 더 있었다'); } } p.hp = Math.max(p.hp, 24);
    for (const l of I.lamps || []) l.r = Math.sin(game.time * 7 + (l.beat === I.lamps[0].beat ? 0 : 3.14)) > .1 ? 150 : 1; const q = I.cop; if (q) copStep(q, dt); const s = STEPS[I.s]; if (s.tick) s.tick(dt); if (I.ask && (I.askT += dt) >= WAIT) return next('shot'); if (on && s.ok()) next();
  }
  function copStep(q, dt) { // 총을 겨눈 채 주인공의 집을 지나 마당으로 나온다
    const to = I.yard.x0 + 34, go = q.x < to - 1, e = (a, b, r) => a + (b - a) * Math.min(1, dt * r), o = q.phase; if (go) { q.x = Math.min(to, q.x + 74 * dt); q.phase += 74 * dt * .17; if (Math.floor(o / 3.14) !== Math.floor(q.phase / 3.14)) Snd.manStep(q, false); } else q.phase = 0; q.amp = e(q.amp, go ? 6 : 0, 12); q.focus = e(q.focus, 1, 6); q.rec = e(q.rec, 0, 9);
  }
  const atGun = () => !I.armed && !I.cop && STEPS[I.s].id === 'gun' && near(I.gun, 26) && G.p.y === Y0();
  function key(code) { // 참이면 평소의 조작으로 넘기지 않는다
    if (['KeyM', 'KeyH', 'KeyP', 'Escape'].includes(code) && !I.card) return false; if (I.card) { if (I.t > .8) finish(); return true; } if (I.film) { if (code === 'Enter' || code === 'Space') News.skip(); return true; } if (I.ask) { if (code === I.ask[0]) { if (code === 'KeyT') I.told = true; I.ask = null; } return true; }
    if (I.grab) { if (code === 'KeyV') { const p = G.p, z = I.she; p.face = I.grab; I.grab = 0; p.up = 100; p.shoveCd = p.shove = 0; I.lock = false; z.cd = .6; z.x = p.x + p.face * 18; shove(); } return true; } if (I.lock) return true;
    if (!I.armed) { if (code === 'KeyV') { shove(); return true; } if (code === 'KeyF' && atGun()) { I.armed = true; Snd.cloth(); Snd.draw('m10'); say('리볼버 한 자루와 탄 열여덟 발을 챙겼다'); return true; } return !!HAND[code] || /^(KeyQ|KeyL|KeyT|Space|Digit|CapsLock|Tab|F\d)/.test(code); }
    return /^(Digit|KeyT|KeyN|KeyL|Tab|F\d)/.test(code);
  }
  function finish() { on = false; mouse.lp = false; if (demo && !camp) return demoStart1(); store.set('intro', 1); if (camp) Camp.open(); else go('title'); }
  // ---------- 화면 ----------
  function figure(c, o) { // 주인공: 총이 없으면 맨몸(생존자의 그림), 있으면 총을 든 자세에 평상복을 입힌다
    if (I.armed) return drawPlayer(c, { ...o, civ: { ...CIV, bit: I.bit }, kit: KIT, tool: null, back: [], wield: null }); const p = G.p, f = I.me, v = Math.abs(p.vx) > 8; Object.assign(f, { x: p.x, y: p.y, face: p.face, vx: p.vx, phase: p.phase, state: v ? 'leave' : 'hide', up: I.up, fear: I.fear, bit: I.bit, hide: false, known: I.bit, mark: 'arm', say: 0 }); c.save(); if (I.up < 1) c.translate(0, -9 * (1 - I.up)); Raid.drawMan(c, f); c.restore();
  }
  function world(c) { // 경찰특공대원. 뒷날의 구조대원이다
    if (!I.armed && !I.cop) { c.save(); c.translate(I.gun, Y0() - 5.2); c.rotate(.42); blit(c, gunPic('m10', 0, 0, {}), -18, -12); c.restore(); } const q = I.cop; if (q) outlined(c, q.x, q.y, q.face, 0, t => drawPlayer(t, { crouch: 0, phase: q.phase, amp: q.amp, run: q.amp > 2, sprint: false, ready: 0, aim: -q.rec, gun: 'rifle', model: 'rifle', mods: {}, back: [], semi: false, low: 0, slide: 0, time: G.t, shove: 0, focus: q.focus, hip: 0, one: 0, alt: 0, load: 0, sw: 0, swap: 0, rec: q.rec, mem: q.mem, act: null, actK: 0, inGun: true, magN: 30, oldN: 0 }), false);
  }
  function marks(c) {
    const p = G.p, s = STEPS[I.s], at = s.at && !I.lock && s.at(); if (at && Math.abs(at[1] - p.y) < 60) { const y = at[1] - 58 + Math.sin(game.time * 5) * 2.5; P(c, '#1a1206', [[at[0] - 6, y - 1], [at[0] + 6, y - 1], [at[0], y + 8]]); P(c, '#ffcf6b', [[at[0] - 4.5, y], [at[0] + 4.5, y], [at[0], y + 6.5]]); }
    if (atGun()) T(c, 'F 총을 줍는다', p.x, p.y - 48, '#fff3c4', 11, 'center'); if (I.ask || I.grab) T(c, I.ask ? I.ask[1] : 'V  밀쳐 낸다!', p.x, p.y - (I.ask ? 66 : 54) + (I.grab ? Math.sin(game.time * 16) : 0), I.grab ? '#ff8b7a' : '#fff3c4', 11, 'center');
    if (I.ask) { const k = clamp(1 - I.askT / WAIT, 0, 1), x = p.x - 30, y = p.y - 62; R(c, 'rgba(14,16,24,.9)', x - 1, y - 1, 62, 4); R(c, k < .4 ? '#ff6b5a' : '#ffcf6b', x, y, 60 * k, 2); } // 대답할 시간이 줄어든다
    for (const b of I.say) { const o = b.who === 'cop' ? I.cop : p; if (!o) continue; c.globalAlpha = Math.min(1, b.t * 3); c.font = '12px G11'; const w = Math.ceil(c.measureText(b.s).width) + 10, x = clamp(o.x - w / 2, G.cam + 4, G.cam + VIEW - w - 4), y = o.y - (b.who === 'cop' ? 66 : 60) - (b.who === 'me' && (I.ask || I.grab) ? 26 : 0); R(c, 'rgba(14,16,24,.9)', x, y, w, 15); R(c, b.who === 'cop' ? '#8fc7ff' : '#ffcf6b', x, y + 14, w, 1); T(c, b.s, x + 5, y + 11.5, '#fff', 11, 'left', null); c.globalAlpha = 1; }
  }
  function hud(c) {
    const s = STEPS[I.s], cut = I.lock && !I.grab; I.bar = (I.bar || 0) + ((cut ? 1 : 0) - (I.bar || 0)) * .12; const h = 22 * I.bar; if (!I.armed || cut) R(c, '#07080c', 0, PY, VW, GH - PY); R(c, '#07080c', 0, 0, VW, h);
    if (s.t && !I.card) { R(c, 'rgba(10,12,18,.86)', 0, 0, VW, 25); T(c, s.t, 320, 17, s.big ? '#ff8b7a' : '#ffe3a1', 11, 'center'); } if (!I.armed || cut) T(c, 'Esc: 멈춤, 건너뛰기', 616, PY + 54, '#5d6478', 9, 'right');
    if (I.dark > 0) { c.fillStyle = `rgba(4,4,8,${I.dark})`; c.fillRect(0, 0, VW, GH); } if (STEPS[I.s].id === 'wake') { c.globalAlpha = clamp(Math.min(I.t * 2, (3.4 - I.t) * 1.5), 0, 1); T(c, '11월 9일', 320, 172, '#fff', 24, 'center'); T(c, '느티나무길의 어느 집', 320, 194, '#a9b0c0', 11, 'center'); c.globalAlpha = 1; }
    if (I.film) News.draw(c);
    if (I.card) { c.globalAlpha = clamp((I.t - .8) * .7, 0, 1); Title.logoAt(c, 320, 172, 2); c.globalAlpha = 1; } // 암전 뒤에는 게임 제목만 나타난다. 다른 글은 적지 않는다
  }
  const menu = () => [{ t: '계속하기', fn: resume }, { t: '인트로 건너뛰기', fn: () => { if (demo && !camp) { on = false; return go('title'); } finish(); } }, { t: '인트로 처음부터', fn: () => start(camp) }, { t: '메인 화면으로', fn: () => { on = false; go('title'); } }];
  const demoStart1 = () => { store.set = () => {}; start(false); if (/news/.test(location.hash)) next('news'); }; // 뉴스 보기.html(#intro-news)은 뉴스부터 튼다
  return { start, pre, tick, key, figure, world, marks, hud, menu, guns, demo, boot: demoStart1, bare: () => on && !I.armed, stage: () => { if (!starting) on = false; }, step: () => I && I.s, get on() { return on; }, get I() { return I; }, hush: () => on && !!(I && (I.film || I.card)), jump: next, STEPS };
})();
