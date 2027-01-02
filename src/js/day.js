// 소탕의 시간: 새벽, 낮, 저녁, 밤. 새벽은 낮으로, 저녁은 밤으로 SPAN초에 걸쳐 바뀐다
// 해의 밝기(sun, 0~1) 하나로 하늘, 빛, 플레이어의 시야, 좀비의 눈을 모두 정한다. 방어 모드에서는 웨이브마다 저절로 흐르고(wave, roll), 캠페인의 방어는 소탕한 시간의 반대이다. 다른 스테이지에서는 꺼져 있고 모든 값이 예전 그대로다
const Day = (() => {
  const SPAN = 300, FARSUN = 1.3, FARDARK = .5; // FARSUN, FARDARK: 해가 높을 때와 없을 때 좀비가 알아보는 거리의 배율
  const NAKED = [170, .5], NIGHTLAMP = [280, .64], SUNNY = [SIGHT.lampRange + 60, SIGHT.lampHalf]; // 보이는 [거리, 부채꼴 반쪽]: 해 없이 맨눈, 해 없이 조명, 햇빛 아래(조명을 켠 만큼)
  const TIMES = { // sun: [처음, 끝], at: 시작하는 시각(분), sky: [처음 하늘, 나중 하늘]
    dawn: { name: '새벽', sun: [.3, 1], at: 390, sky: ['dawn', 'day'], text: '동이 튼다. 점점 밝아져 낮이 된다' },
    day: { name: '낮', sun: [1, 1], at: 780, sky: ['day'], text: '멀리까지 보이지만 좀비도 멀리서 알아본다' },
    dusk: { name: '저녁', sun: [.58, 0], at: 1035, sky: ['dusk', 'night'], text: '해가 진다. 점점 어두워져 밤이 된다' },
    night: { name: '밤', sun: [0, 0], at: 1320, sky: ['night'], text: '불 꺼진 곳에서는 서로 멀리 보지 못한다' }
  }, KEYS4 = Object.keys(TIMES);
  const LOOK = { // 하늘과 단지. cols: 하늘, star: 별의 짙기, orb: 해나 달 [x, y, 색, 짙기], cloud: 구름 [아래 어두운, 아래 밝은, 위 어두운, 위 밝은], hill, far, near: 산과 건물, rim: 건물에 비친 빛, lit: 이보다 큰 창에 불이 켜져 있다
    dawn: { cols: ['#2a3563', '#4a5688', '#7d7ba6', '#b793ab', '#e6ab9f', '#f8ca9c', '#fbe0b4', '#d9b8a6'], star: .35, orb: [330, 186, '255,236,190', .1], cloud: ['255,186,160,.15', '120,118,164,.15', '255,232,196,.2', '226,170,180,.15'], hill: ['#8a7a9c', '#b496a8'], far: ['#8f86a8', '#75708f'], near: ['#6f6a88', '#474660'], rim: '255,214,180', lit: .8, dim: '40,40,70,.45' },
    day: { cols: ['#4a86c4', '#669dd2', '#86b4de', '#a6c8e6', '#c2d9ea', '#d6e4ec', '#e2eaec', '#d4dcdc'], star: 0, orb: [330, 40, '255,252,232', .07], cloud: ['236,242,248,.17', '226,236,246,.15', '255,255,255,.24', '255,255,255,.2'], hill: ['#7f98a4', '#a0b6be'], far: ['#b4bfc8', '#98a5b0'], near: ['#a8b0b6', '#7f8890'], rim: '255,255,255', lit: 2, dim: '52,70,92,.6' },
    dusk: { cols: ['#161a3a', '#292a56', '#4b3a6e', '#854a74', '#bd6060', '#dc8656', '#e8a066', '#c87c62'], star: 1, orb: [330, 178, '255,232,180', .09], cloud: ['255,150,112,.13', '96,72,132,.16', '255,214,150,.16', '196,110,140,.13'], hill: ['#7d4a6c', '#a8607a'], far: ['#7a4a72', '#5c3a64'], near: ['#584068', '#33294e'], rim: '255,190,140', lit: .62, dim: '24,20,48,.55' },
    night: { cols: ['#05070f', '#080b18', '#0c1122', '#10172b', '#151d33', '#1a2238', '#1e263a', '#181e2e'], star: 1.3, orb: [330, 60, '190,205,240', .035], cloud: ['40,50,76,.14', '26,32,54,.16', '58,70,100,.1', '46,56,84,.1'], hill: ['#0d1220', '#1a2236'], far: ['#141a2c', '#0e1322'], near: ['#111626', '#090c17'], rim: '120,140,190', lit: .74, dim: '6,8,18,.6' }
  };
  const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), rgb = a => a.map(Math.round);
  // 해의 밝기에 따른 빛: [밝기, 색]들 사이를 잇는다. amb: 건물 안, out: 바깥에 더하는 빛, win: 창으로 드는 빛, fill: 외부 계단과 마당
  const NIGHT = { amb: [40, 43, 68], out: [14, 18, 34], win: [70, 84, 140], fill: [44, 50, 84] }, NOON = { amb: [158, 162, 168], out: [104, 104, 100], win: [255, 246, 222], fill: [150, 154, 160] };
  const HALF = { dawn: { amb: [92, 92, 118], out: [56, 50, 58], win: [255, 186, 150], fill: [118, 108, 132] }, dusk: { amb: [84, 74, 94], out: [58, 42, 48], win: [255, 142, 92], fill: [120, 98, 128] } };
  let id = null, sun = 0, t = 0, seen = -1, tone = null, second = null, road = null; // road: 방어 모드의 시간 { ph: 흐른 시간(0 낮, 1 저녁, 2 밤, 3 새벽, 4 다시 낮), goal: 이번 웨이브의 시간 }
  // ---------- 방어 모드: 웨이브마다 낮, 저녁, 밤, 새벽으로 흐른다 ----------
  const TURN = ['day', 'dusk', 'night', 'dawn'], ROLL = 30, CREEP = 400, REST = .25; // ROLL: 다음 때로 넘어가는 데 걸리는 초, CREEP, REST: 웨이브 동안에도 이 느린 걸음으로 여기까지는 흐른다
  const ROADSUN = [1, .42, 0, .4], ROADAMB = [[224, 226, 224], [140, 122, 136], [64, 70, 106], [134, 132, 156]], ROADAT = [780, 1080, 1350, 1770, 2220]; // 때마다의 해의 밝기, 빛, 시각(분)
  const turnOf = w => TURN[(w - 1) % 4], legs = () => { const i = Math.floor(road.ph), k = road.ph - i; return [i % 4, (i + 1) % 4, k * k * (3 - 2 * k)]; };
  function roadLook() { // 해, 빛, 가로등을 지금 때에 맞춘다
    const [a, b, k] = legs(); id = TURN[Math.round(road.ph) % 4]; sun = ROADSUN[a] + (ROADSUN[b] - ROADSUN[a]) * k; tone = Rain.tone({ amb: rgb(mix(ROADAMB[a], ROADAMB[b], k)) }); const n = Math.round(sun * 20); if (n === seen) return; seen = n; for (const l of G.b.lights) { const q = l.street ? clamp(1.25 - n / 20 * 1.35, 0, 1) : 1 - n / 20 * .55; l.k = q; l.col = (l.c0 ??= l.col).map(v => Math.round(v * q)); }
  }
  function wave(w, jump) { if (jump || !road) road = { ph: w - 1, goal: w - 1 }; road.goal = w - 1; seen = -1; roadLook(); if (jump) here = at(G.p.x, G.p.y); Outer.skies((w - 1) % 4, w % 4); } // 웨이브 w의 때로 흘러간다. jump: 처음부터 그때
  function roll(dt) { if (!road) return; road.ph = road.ph < road.goal ? Math.min(road.goal, road.ph + dt / ROLL) : Math.min(road.goal + REST, road.ph + dt / CREEP); roadLook(); here += (at(G.p.x, G.p.y) - here) * (1 - Math.exp(-dt * 6)); }
  const T0 = () => TIMES[id], prog = () => clamp(t / SPAN, 0, 1), changes = () => T0().sun[0] !== T0().sun[1];
  function blend() { const h = HALF[id] || HALF.dusk, o = {}; for (const k in NIGHT) o[k] = rgb(sun < .5 ? mix(NIGHT[k], h[k], sun * 2) : mix(h[k], NOON[k], sun * 2 - 1)); return o; }
  function shine() { // 창으로 드는 빛의 색을 해에 맞춘다. 색이 자주 바뀌면 빛 그림이 쌓이니 40단계로만 바꾼다
    const n = Math.round(sun * 40); if (n === seen) return; seen = n; tone = Rain.tone(blend()); const win = tone.win.slice(), k = clamp(.75 + sun * .5, .75, 1.15); for (const l of G.b.lights) if (l.sun) { l.col = win; l.r = (l.r0 ??= l.r) * k; } else if (l.sky) l.col = tone.fill;
  }
  const sunAt = () => { const [a, b] = T0().sun, k = prog(); return a + (b - a) * (k * k * (3 - 2 * k)); };
  function skies(time, wet) { const l = TIMES[time].sky, of = k => Apt.dusk(1500, wet ? Rain.look(LOOK[k]) : LOOK[k]).canvas; second = l[1] ? of(l[1]) : null; return of(l[0]); }
  function begin(time) { road = null; id = TIMES[time] ? time : 'dusk'; t = 0; seen = -1; sun = sunAt(); shine(); here = at(G.p.x, G.p.y); if (sun >= .5 && lampOn()) { say('밝은 동안은 조명 없이도 멀리 보인다. 조명은 좀비의 눈에 띈다 (L)'); G.msgT = 5; } }
  function tick(dt) { if (!id) return; const old = sun; t += dt; sun = sunAt(); shine(); here += (at(G.p.x, G.p.y) - here) * (1 - Math.exp(-dt * 6)); if (id === 'dusk' && old > .06 && sun <= .06) { say('해가 완전히 졌다'); G.msgT = 3.5; } if (id === 'dawn' && old < .94 && sun >= .94) { say('날이 밝았다'); G.msgT = 3.5; } }
  const under = y => !!(G.raid && y > G.b.floor + 8), day0 = y => under(y) ? 0 : Math.min(1, sun * 1.8); // 지하에는 햇빛이 들지 않는다
  const bulb = l => l.rm && l.fl < 2 && l.r > 55 && !l.sun && !l.sky; // 켜져 있는 실내등과 비상계단의 등. 촛불, 텔레비전, 비상구 표시, 경광등은 넣지 않는다
  let bulbs = null, from = null, many = 0; const bulbsOf = m => { if (from !== G.b.lights || many !== from.length) { from = G.b.lights; many = from.length; bulbs = new Map(); for (const l of from) if (l.rm && !l.sun && !l.sky) { if (!bulbs.has(l.rm)) bulbs.set(l.rm, []); bulbs.get(l.rm).push(l); } } return bulbs.get(m) || []; }; // 방마다의 실내등. 사람마다 자주 물으니 한 번 모아 둔다
  function lit(x, y) { // 실내등이 비추는 정도(0~1). 같은 방에 켜진 등이 있어야 한다. 120px까지는 온전히 밝고 220px에서 끝난다
    if (road) { let k = 0; for (const l of G.b.lights) if (l.street) k = Math.max(k, l.k * clamp((190 - Math.abs(l.x - x)) / 100, 0, 1)); return k; } if (!G.raid) return 0; const row = G.raid.rows.find(l => l.length && y > l[0].y - 92 && y <= l[0].y + 4), m = row && row.find(q => x >= q.x0 - 8 && x <= q.x1 + 8); if (!m) return 0; let k = 0; for (const l of bulbsOf(m)) if (bulb(l)) k = Math.max(k, clamp((220 - Math.abs(l.x - x)) / 100, 0, 1)); return k;
  }
  const at = (x, y) => { const d = day0(y); return d >= 1 ? d : Math.max(d, lit(x, y)); }; // 그 자리의 밝기: 햇빛이나 실내등
  let here = 1; // 플레이어가 선 자리의 밝기. 방을 옮기면 부드럽게 바뀐다
  const eye = o => id ? (FARDARK + (FARSUN - FARDARK) * (!o || o === G.p ? here : at(o.x, o.y))) * Rain.spot((o || G.p).x, (o || G.p).y) : 1; // 좀비가 o(없으면 플레이어)를 알아보는 거리의 배율. 들키는 쪽이 선 자리의 밝기로 정한다
  function sight(lamp) { // 플레이어에게 보이는 [거리, 부채꼴 반쪽]
    const extra = lamp ? cur().fx.see * .8 : 0; if (!id) return lamp ? [SIGHT.lampRange + extra, SIGHT.lampHalf] : [SIGHT.range, SIGHT.half]; const s = here, d = lamp ? [NIGHTLAMP[0] + extra, NIGHTLAMP[1]] : NAKED, n = [Math.max(SUNNY[0], lamp ? SIGHT.lampRange + extra : 0), SUNNY[1]]; const v = mix(d, n, s); v[0] *= Rain.see(G.p.x, G.p.y); return v;
  }
  const reach = () => Math.max(cur().fx.see, id ? 80 * here : 0); // 조준 거리에 더하는 값. 햇빛 아래서는 조명을 단 만큼 멀리 겨눈다
  function outdoors(cam, cy) { // 건물 밖(앞마당, 옥상 위, 외부 계단)은 하늘빛을 더 받는다
    if (!id || road) return; if (G.b.raid.cond.includes('dark')) { lc.globalCompositeOperation = 'multiply'; lc.fillStyle = '#ccc'; lc.fillRect(0, 0, SW / 2, SH / 2 + 17); } const base = (G.b.floor + 16 - cy) / 2; if (base < SH / 2 + 17 && G.H > G.b.floor + 60) { lc.globalCompositeOperation = 'source-over'; lc.fillStyle = `rgb(${NIGHT.amb})`; lc.fillRect(0, base, SW / 2, SH / 2 + 17 - base); } if (G.b.raid.city) { for (const p of G.b.raid.parts) if (p.X < cam + SW && p.X + p.w > cam) open(p.q, cam - p.X, cy - p.Y, p.q.F[p.q.GF], p.q.F, p.w, -2000); return; } open(G.b.raid, cam, cy, G.b.floor, G.b.fs, G.W, -200);
  }
  function open(q, cam, cy, floor, fs, W, T0) { // 건물 하나의 바깥에 하늘빛을 더한다. T0: 하늘의 위쪽 끝
    const F0 = floor + 16, box = (x0, y0, x1, y1) => lc.fillRect((x0 - cam) / 2, (y0 - cy) / 2, (x1 - x0) / 2, (y1 - y0) / 2), E = q ? (q.XB + (q.lots && T0 < -200 ? 0 : 1)) * TS : W; lc.globalCompositeOperation = 'lighter'; lc.fillStyle = `rgb(${Rain.lift(tone.out)})`; box(0, T0, 480, F0); { const last = fs[fs.length - 1]; if (q && q.lots) { box(480, T0, 496, F0); for (const m of q.rooms) if (m.k === 'yard') box(m.x0, T0, m.x1, F0); for (const l of q.lots) { const Y = fs[l.hi]; box(l.x0 - 16, T0, l.x1 + 16, Y - (l.small ? -6 : 96)); for (const m of q.rooms) if (m.k === 'roof' && m.y === Y && m.x0 >= l.x0 - 1 && m.x1 <= l.x1 + 1) box(m.x0, Y - 96, m.x1, Y + 2); } } else if (q) { box(480, T0, E, last - 96); for (const m of q.rooms) if (m.k === 'roof') box(m.x0, last - 96, m.x1, last + 2); } else box(480, T0, E, 32); } if (E < W) box(E, T0, W, F0);
  }
  const clock = () => { const i = road ? Math.floor(road.ph) : 0, m = Math.floor(road ? ROADAT[i % 4] + (ROADAT[i % 4 + 1] - ROADAT[i % 4]) * (road.ph - i) : T0().at + t * .3) % 1440; return `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
  const name = () => road ? T0().name : id === 'dusk' && sun <= .06 ? '밤' : id === 'dawn' && sun >= .94 ? '낮' : T0().name;
  return { TIMES, KEYS: KEYS4, LOOK, SPAN, skies, begin, tick, eye, sight, reach, outdoors, clock, name, wave, roll, legs, turnOf, get road() { return road; }, off() { id = null; second = null; road = null; }, get on() { return !!id; }, get sun() { return id ? sun : 0; }, get id() { return id; }, get here() { return id ? here : 1; }, lit, get amb() { return road ? Rain.lift(tone.amb) : tone.amb; }, get shade() { return id ? mix(SIGHT.shade, [206, 209, 214], Math.max(day0(G.p.y), here * .6)) : SIGHT.shade; }, get second() { return id ? second : null; }, get fade() { return id && changes() ? prog() : 0; }, get glass() { return id ? Math.min(1, (.14 + .86 * Math.min(1, sun * 1.5)) * (Rain.on ? .7 : 1) + Rain.flash() * .8) : 1; }, skip(s) { t += s; tick(0); } }; // glass: 불투명하게 그린 창이 스스로 밝은 정도, skip: 검사용
})();
// ---------- 확인용 장면 ----------
// 주소 끝에 #blackout을 붙여 열면(정전 보기.html) 정전된 건물을 돌아다니며 볼 수 있다. 저장된 진행은 읽거나 건드리지 않는다
const Outage = (() => {
  const on = /^#blackout/.test(location.hash); let map = 'apart', time = 'day', n = 0, off = true, seed = 0, kept = null;
  function find() { let k = 0; do seed = 977 * ++n; while (Raid.makePlan(seed, {}, { map, floors: 4, horde: 1, time }).cond.includes('dark') && ++k < 99); } // 처음부터 정전인 건물은 켜진 모습과 견줄 수 없어 건너뛴다
  function power() { if (!kept) kept = [G.b.lights, G.b.glow]; [G.b.lights, G.b.glow] = kept; if (off) Raid.cutPower(); }
  function build(stay) { // stay: 서 있던 자리를 지킨다
    const old = stay && G && !G.p.stair ? [G.p.x, G.p.y, G.p.face] : null; store.set = () => {}; const get = store.get; store.get = (k, d) => k === 'raidopt' ? { map, floors: 4, horde: 1, time } : k === 'raid' ? ['pistol', 'rifle'] : get(k, d);
    Raid.scout(seed); startStage(STAGES.findIndex(q => q.id === 'raid')); store.get = get; kept = null; G.name = 0; G.raid.events = []; for (const m of G.raid.rooms) { m.look = 1; m.peek = true; }
    const p = G.p, l = G.raid.rooms.filter(m => m.y === G.b.fs[G.b.fs.length - 4]), m = l.find(m => ['corridor', 'hall', 'ward'].includes(m.k)) || l[1]; if (old) [p.x, p.y, p.face] = old; else { p.x = (m.x0 + m.x1) / 2; p.y = m.y; } G.cam = clamp(p.x - VIEW / 2, 0, G.W - VIEW); power(); Day.begin(time);
  }
  function key(code) {
    if (code === 'KeyK') { off = !off; power(); Snd.cart(G.p.x); say(off ? '건물의 전기가 끊겼다' : '건물의 전기가 들어왔다'); } else if (code === 'KeyU') { time = Day.KEYS[(Day.KEYS.indexOf(time) + 1) % 4]; build(true); } else if (code === 'KeyJ') { map = map === 'apart' ? 'ward' : 'apart'; find(); build(); } else if (code === 'KeyO') { find(); build(); } else return false; return true;
  }
  function hud(c) {
    G.p.hp = 100; R(c, 'rgba(10,12,18,.86)', 0, PY - 25, VW, 25); T(c, `${map === 'ward' ? '병원' : '아파트'}  ${Day.name()}  ${off ? '정전' : '전기 켜짐'}`, 10, PY - 15, off ? '#ff9b7a' : '#ffcf6b'); T(c, `보이는 거리 ${Math.round(EYES.range)}   좀비가 알아보는 거리 ${Math.round(170 * keen())}`, 630, PY - 15, '#a9b0c0', 9, 'right');
    T(c, 'K 전기 끄고 켜기    U 시간 바꾸기    J 아파트와 병원    O 다른 건물    L 총의 조명', 10, PY - 4, '#fff', 9);
  }
  return { on, key, hud, start() { find(); build(); } };
})();
