// 캠페인: 11월 14일부터 12월 3일까지 20일. 하루에 동 하나를 소탕하고(raid.js) 거점 방어 한 웨이브를 막는다(defend.js)
// 첫날은 신봉동뿐이고, 되찾은 동과 맞닿은 동으로만 넓혀 간다(city.js의 지도). 방어는 소탕한 시간의 반대 시간이다. 구조한 생존자의 수만큼 코인을 받고, 소탕과 방어 전의 준비 화면에서 산다
// 진행은 한 저장(chamber.camp)에만 담는다. 소탕과 격리거점 방어의 저장은 건드리지 않는다. 난이도와 값은 모두 맨 위의 표에 있다
const Camp = (() => {
  const LAST = 20, START = 350, PAY1 = 100, PAYUP = 9, REPAIR = 150, SICK = 100; // 마지막 날, 처음 코인, 생존자 한 명의 값(첫날, 하루마다), 아침마다 고치는 거점, 데려온 물린 사람이 변했을 때 한 명마다 잃는 코인
  const MATE = [500, 900], MGW = { m240: { cost: 300, first: 50, n: 50, belt: 60, max: 300, crew: 1 }, m2: { cost: 700, first: 30, n: 30, belt: 90, max: 150, crew: 2 } }; // 첫째와 둘째 동료의 값 / 동료의 기관총: 값, 딸려 오는 탄, 탄띠 한 줄의 발수와 값, 지닐 수 있는 탄, 필요한 동료의 수. 구조물의 값은 field.js의 BUILD
  const md = d => d > 17 ? [12, d - 17] : [11, 13 + d], label = d => `${md(d)[0]}월 ${md(d)[1]}일`; // 날짜: 첫날이 11월 14일. 안에서는 1부터 센다
  const k01 = d => (Math.min(d, LAST) - 1) / (LAST - 1), roll = () => Math.random() * 2147483647 | 0;
  const FIRST = '신봉동', ZONE = { // 동마다 [감염자 배수, 층수(주택가는 집의 수)]. 신봉동과 맞닿은 세 동은 초반이라 0.5배이고 그 밖은 멀어질수록 는다. 복대동의 아울렛은 장소 자체에 감염자가 1.5배 많아(raid.js의 OUTLET) 2배여도 3배인 곳과 같다
    신봉동: [.5, 2], 봉명동: [.5, 3], 운천동: [.5, 3], 율량동: [.5, 4], 사직동: [1.25, 3], 용담동: [1.5, 4], 내덕동: [1.5, 3], 우암동: [1.75, 5], 모충동: [2, 3], 가경동: [2, 4], 복대동: [2, 2], 금천동: [2.25, 3], 성안동: [2.25, 4], 분평동: [2.5, 5], 수곡동: [2.75, 4], 용암동: [3, 5]
  }, ALL = Object.keys(ZONE), TURNED = { day: 'night', night: 'day', dusk: 'dawn', dawn: 'dusk' }; // TURNED: 소탕한 시간의 반대. 방어는 늘 이때 벌어진다
  const nightOf = d => ({ count: Math.round(30 + 150 * k01(d)), hard: 1 + 1.4 * k01(d), wave: 1 + Math.round(17 * k01(d)) }); // 방어: 한 번에 모두 몰려오는 수, 체력 배율. wave: 걸음과 간격을 정하는 방어 모드의 스테이지
  let on = false, s = null, sure = false;
  const fresh = () => ({ days: LAST, day: 1, phase: 'plan', coins: START, seed: roll(), done: [], to: FIRST, pick: ['pistol', ''], guns: ['pistol'], parts: {}, mods: {}, mates: 0, camp: CAMPHP, stock: { bar: 1, fence: 0, mine: 2 }, bars: [], mines: [], mgs: {}, mg: '', sum: { saved: 0, kills: 0, earned: 0, falls: 0 }, note: [] });
  function mend(v) { // 예전 저장을 지금의 방식으로 옮긴다
    if (v) { v.stock = { bar: 0, fence: 0, mine: 0, ...v.stock }; v.mgs = v.mgs || {}; for (const b of v.bars = v.bars || []) b.k = b.k || 'bar'; }
    if (v && v.days !== LAST) { if (v.days === 14) { if (v.phase === 'won') { v.day = 15; v.phase = 'plan'; } } else v.day = 1 + Math.round((v.day - 1) * (LAST - 1) / 29); v.days = LAST; } // 14일이던 때의 저장은 날짜 그대로(이미 끝냈으면 다음 날부터), 30일이던 때의 저장은 같은 난이도의 날로
    if (v && !v.done) { v.done = v.phase === 'won' ? ALL.slice() : ALL.slice(0, Math.min(15, v.day - 1 + (v.phase === 'night' ? 1 : 0))); v.to = null; } return v; // 동을 고르기 전의 저장은 지나온 날만큼 가까운 동부터 되찾은 것으로 친다
  }
  const save = () => store.set('camp', s), peek = () => mend(store.get('camp', null));
  const openOf = () => s.done.length ? ALL.filter(d => !s.done.includes(d) && City.near(d).some(q => s.done.includes(q))) : [FIRST]; // 갈 수 있는 동: 되찾은 동과 맞닿은 곳
  function open() { letGo(); if (!store.get('intro', 0)) return Intro.start(true); /* 인트로는 처음 한 번만 */ on = true; sure = false; s = peek() || fresh(); aimAt(); save(); go('camp'); } // 캠프 화면
  const leave = () => { on = false; }, price = () => PAY1 + PAYUP * (s.day - 1);
  function aimAt() { const l = openOf(); if (s.phase !== 'plan') return; if (!l.includes(s.to)) s.to = l.length === 1 ? l[0] : null; } // 고를 곳이 하나뿐이면 저절로 고른다
  const siteOf = dong => { const map = Place.DONG[dong][0], [horde, floors] = ZONE[dong]; return { map, dong, horde, floors }; }, timeOf = () => Day.TIMES[s.time] ? s.time : 'dusk';
  const WET = .35, STAY = .6, TURN1 = .15; // 그날 소탕 때 비가 올 확률, 오던 비가 방어까지 이어질 확률, 맑다가 방어 때 비가 올 확률
  function rains(night) { if (!s.sky || s.sky.d !== s.day) { const a = Math.random() < WET; s.sky = { d: s.day, a, b: Math.random() < (a ? STAY : TURN1) }; save(); } return night ? s.sky.b : s.sky.a; } // 날씨는 날마다 무작위로 정해지고, 쓰러져 다시 해도 그날의 날씨는 그대로다
  const mission = () => { const q = siteOf(s.to || FIRST); return { ...q, run: .12 * k01(s.day), time: timeOf(), drop: s.drop === 'roof' && q.map !== 'town' ? 'roof' : 'ground', rain: rains() }; }, seedOf = d => (s.seed + ALL.indexOf(d) * 7919) % 2147483647, seed = () => seedOf(s.to), setTime = k => { s.time = k; save(); }, setDrop = k => { s.drop = k; save(); };
  let told = {}; const crowd = d => told[seedOf(d) + d] ||= Math.max(5, Math.round(Raid.makePlan(seedOf(d), {}, { ...siteOf(d), run: .12 * k01(s.day), time: timeOf(), drop: 'ground' }).zs.length / 5) * 5); // 그 동의 예상 감염자 수. 준비 화면의 상황 보고와 같은 설계로 센다
  function spend(n) { if (s.coins < n) { Snd.empty ? Snd.empty() : Snd.ui(); return false; } s.coins -= n; Snd.coin(); return true; }
  // ---------- 장비 화면에서 사는 것(raid.js의 준비 화면이 부른다) ----------
  const has = t => !t || s.guns.includes(t), gunPrice = t => ARMS[t].price;
  function take(slot, t) { if (!has(t)) { if (!spend(gunPrice(t))) return; s.guns.push(t); } s.pick[slot] = t; save(); }
  const hasPart = (t, slot, id) => !id || slot === 'laser' && id === 'light' || (s.parts[t] || []).includes(slot + '.' + id) || canOwned(t, slot, id, (u, k) => (s.parts[u] || []).includes(k)) || t === 'mp5' && id === 'exps' && (s.parts[t] || []).includes('sight.dot'); // 없앤 홀로그램 조준경을 산 사람은 EXPS3를 가진 것으로 친다
  function setPart(t, slot, id, m) { if (!hasPart(t, slot, id)) { if (!spend(modOf(t, slot, id).price)) return; (s.parts[t] = s.parts[t] || []).push(slot + '.' + id); } if (id || slot === 'laser') m[slot] = id; else delete m[slot]; s.mods[t] = railFit(t, m); save(); }
  const buyPart = (t, slot, id) => { if (!spend(modOf(t, slot, id).price)) return false; (s.parts[t] = s.parts[t] || []).push(slot + '.' + id); save(); return true; }; // 동료의 총에 달 것(crew.js)
  const setMods = (t, m) => { s.mods[t] = m; save(); }; // 부착물의 자리만 바꾼다
  const clearParts = t => { delete s.mods[t]; save(); };
  const hire = (y, w = 290) => { const n = s.mates, p = MATE[n]; return { kind: 'tab', t: p ? `동료 ${n}명  고용: ${p}코인` : '동료 2명 (모두 고용)', off: !p || s.coins < p, on: n > 0, fn: () => { if (p && spend(p)) { s.mates++; s.crew = s.mates; save(); } }, x: 20, y, w, h: 24 }; }; // 준비 화면 왼쪽의 고용 단추
  // 동료의 기관총. s.mgs: 산 총마다 남은 탄, s.mg: 삼각대에 걸 총. 배치 화면(field.js)에서 산다
  const canMg = k => s.mgs[k] !== undefined && s.mates >= MGW[k].crew, gunner = () => canMg(s.mg) ? s.mg : Object.keys(MGW).find(canMg) || null, mgInfo = k => ({ own: s.mgs[k] !== undefined, n: s.mgs[k] || 0, crew: s.mates >= MGW[k].crew, on: gunner() === k }); // gunner: 이번 방어에서 동료가 맡을 총
  function takeMg(k) { const q = MGW[k]; if (s.mates < q.crew) return `${MGS[k].name}: 동료 ${q.crew}명이 있어야 한다`; if (s.mgs[k] === undefined) { if (s.coins < q.cost) return `코인이 ${q.cost - s.coins} 모자란다`; spend(q.cost); s.mgs[k] = q.first; } s.mg = k; save(); return ''; } // 사지 못했으면 그 까닭을 돌려준다
  function takeBelt(k) { const q = MGW[k]; if (s.mgs[k] === undefined) return `${MGS[k].name}부터 사야 한다`; if (s.mgs[k] >= q.max) return '탄약이 가득 찼다'; if (s.coins < q.belt) return `코인이 ${q.belt - s.coins} 모자란다`; spend(q.belt); s.mgs[k] = Math.min(q.max, s.mgs[k] + q.n); save(); return ''; }
  const built = () => { const l = BKEYS.map(k => [k === 'fence' ? '펜스' : BUILD[k].name, k === 'mine' ? s.mines.length : s.bars.filter(b => b.k === k).length]).filter(q => q[1]); return l.length ? l.map(q => q.join(' ')).join(', ') : ''; }; // 맵에 놓은 것
  function report() { // 방어 준비 화면의 상황 보고: [글, 색]
    const n = nightOf(s.day), g = gunner(), any = Object.keys(s.mgs).length; return [[`한꺼번에 몰려올 좀비 약 ${Math.round(n.count / 5) * 5}마리`, '#ff9a88'], [`거점 ${s.camp} / ${CAMPHP}`, s.camp < CAMPHP * .4 ? '#ff9a88' : '#e8edf2'], [g ? `동료가 ${MGS[g].name}를 맡는다. 남은 탄 ${s.mgs[g]}발` : any ? '기관총을 맡을 동료가 모자란다. 거점의 사수가 소총으로 돕는다' : '기관총이 없다. 거점의 사수가 소총으로 돕는다', g ? s.mgs[g] ? '#8fe0a0' : '#ff9a88' : '#e8edf2'], [built() ? `구조물: ${built()}` : '놓아 둔 방어 구조물이 없다', '#e8edf2'], ['방어 구조물은 시작하기 전에만 놓을 수 있다', '#e8edf2'], ...(rains(true) ? [['비가 온다', '#8fc7ff']] : []), ['동료가 조명탄을 쏘고 5초 뒤에 몰려온다', '#e8edf2']];
  }
  // ---------- 낮: 구조 활동 ----------
  function reward(d) { // 소탕을 마쳤다. 살려 보낸 생존자만큼 코인을 받는다
    const n = d.saved.length, pay = n * price(); s.coins += pay; s.sum.earned += pay; s.sum.saved += n; s.sum.kills += G.stat.kills; const lost = d.hired - d.squad.length; s.mates = Math.max(0, s.mates - lost); /* 거점에 남겨 둔 동료는 그대로다 */ const free = !d.retreat; if (free && !s.done.includes(s.to)) s.done.push(s.to); s.def = TURNED[d.q.opt.time]; s.note = [free ? `${s.to}을 되찾았다` : `${s.to}에서 물러났다. 다시 가야 한다`, `생존자 ${n}명 구조, ${pay}코인`]; if (lost > 0) s.note.push(`동료 ${lost}명을 잃었다`);
    d.fine = Math.min(s.coins, SICK * d.outbreak); if (d.outbreak) { s.coins -= d.fine; s.note[1] = `구조 ${n}명 +${pay}, 변한 ${d.outbreak}명 -${d.fine}코인`; } s.phase = 'night'; save(); return pay;
  }
  // ---------- 거점 방어: 준비 화면(raid.js의 eve)에서 장비를 다시 고르고 한 웨이브를 막는다 ----------
  const defTime = () => s.def || TURNED[timeOf()], turn = () => ['day', 'dusk', 'night', 'dawn'].indexOf(defTime()) + 1; // turn: day.js의 wave에 넘기는 때
  const night = () => startStage(STAGES.findIndex(q => q.arena));
  const nightGuns = () => Raid.guns().map(g => ({ ...g, ...(tubed(g.type) || GUNS[g.type].rev ? { loose: (g.loose || 0) + GUNS[g.type].cap * 6 } : {}) })), boxOf = t => tubed(t) || GUNS[t].rev ? 0 : GUNS[t].belt ? 1 : 6; // 탄약은 거점에서 다시 채워 준다. 탄창을 쓰는 총은 거점 앞의 탄창 상자에서 가져간다(boxOf: 총마다 들어 있는 탄창 수)
  function dusk(d) { // defStart가 부른다
    const q = nightOf(s.day); Object.assign(d, { day: s.day, wave: q.wave, hard: q.hard, left: q.count, stock: { ...s.stock }, bars: s.bars.map(defBar), mines: s.mines.map(x => ({ x, t: 9 })) }); d.camp.hp = s.camp; G.items.push({ type: 'magbox', x: CAMPX + 36, y: GROUND - 6, stock: Object.fromEntries(owned().filter(g => boxOf(g.type)).map(g => [g.type, boxOf(g.type)])) });
    const k = gunner(); if (k) { mountMg(k); d.mg.belt = Math.min(MGS[k].belt, s.mgs[k]); d.mg.res = s.mgs[k] - d.mg.belt; } flareUp(); // 기관총은 산 것만, 탄도 산 만큼만 쓴다. 조명탄을 쏘고 5초 뒤에 몰려온다
  }
  function horde(d) { // 몰려올 좀비
    const run = runOf(d.wave), mid = Math.min(.24, .1 + .02 * d.wave), q = []; for (let i = 0; i < d.left; i++) { const r = Math.random(); q.push(r < run ? 'runner' : r < run + mid ? 'strider' : 'walker'); } d.left = 0; return q;
  }
  function dawn() { // 거점을 지켰다. 하루가 끝난다
    const d = G.def; letGo(); s.sum.kills += G.stat.kills; s.camp = Math.min(CAMPHP, Math.round(d.camp.hp) + REPAIR); s.stock = { ...d.stock }; s.bars = d.bars.map(b => ({ k: b.k, x: b.x, hp: b.hp })); if (d.mg) s.mgs[d.mg.kind] = d.mg.belt + d.mg.res; s.mines = d.mines.map(m => m.x); s.note = [`${label(s.day)} 방어 성공`, `좀비 ${G.stat.kills}마리를 막았다`];
    s.seed = roll(); s.def = null; if (s.day >= LAST || s.done.length >= ALL.length) s.phase = 'won'; else { s.day++; s.phase = 'plan'; aimAt(); } save(); Snd.win(); go('camp');
  }
  function fell() { s.sum.falls++; if (s.phase === 'plan') s.seed = roll(); save(); } // 쓰러졌다. 그 소탕이나 방어의 처음부터 다시 한다
  const resume1 = () => s.phase === 'plan' && s.to ? Raid.open(true) : s.phase === 'night' ? Raid.openEve() : open();
  // ---------- 화면: 왼쪽은 청주 지도, 오른쪽은 고른 동과 거점의 형편 ----------
  const DX = -16, PX = 464, PW = 168; let pic = null, picKey = ''; const zoneAt = (x, y) => { const o = x < PX - 6 ? City.zone(x - DX, y) : -1; return o >= 0 && o < City.BASE ? City.NAMES[o] : null; };
  function choose(d) { if (s.phase !== 'plan') return; if (s.to === d) return resume1(); s.to = d; save(); } // 한 번 누르면 고르고, 고른 동을 또 누르면 준비 화면으로 간다
  function buttons() {
    const plan = s.phase === 'plan', main = s.phase === 'won' ? [] : [{ t: plan ? s.to ? `${s.to} 수색 섬멸 준비` : '지도에서 동을 고른다' : `거점 방어 준비: ${Day.TIMES[defTime()].name}`, off: plan && !s.to, fn: () => { if (!plan || s.to) resume1(); }, x: PX, y: 292, w: PW, h: 26 }];
    const spots = plan ? openOf().map(d => { const [x, y] = City.mid(City.NAMES.indexOf(d)); return { dong: d, hid: true, hit: (a, b) => zoneAt(a, b) === d, fn: () => choose(d), x: x + DX - 24, y: y - 12, w: 48, h: 28 }; }) : [];
    return [...main, ...spots, { t: '인트로', fn: () => { on = false; Intro.start(true); }, x: PX, y: 324, w: 48, h: 24, px: 7 }, { t: sure ? '정말 지움' : '새 캠페인', fn: () => { if (!sure) { sure = true; return; } s = fresh(); sure = false; save(); }, x: PX + 51, y: 324, w: 63, h: 24, px: 6 }, { t: '메인', fn: () => go('title'), x: PX + 117, y: 324, w: 51, h: 24, px: 14 }];
  }
  const map1 = () => { const l = s.phase === 'plan' ? openOf() : [], key = s.done.join() + '/' + l.join(); if (key !== picKey) { picKey = key; pic = City.picture(DX, (o, a) => { const n = City.NAMES[o]; if (!n || l.includes(n)) return a; const g = (a[0] + a[1] + a[2]) / 3; return s.done.includes(n) ? [g * .35 + 34, g * .55 + 62, g * .4 + 48] : a.map(v => (v * .35 + g * .65) * .42); }); } return pic; }; // 되찾은 동은 초록, 갈 수 있는 동은 제 색, 나머지는 어둡다
  const ink = (c, t, x, y, col, size) => { c.font = size === 9 ? '10px G9' : '12px G11'; x = Math.round(x - c.measureText(t).width / 2); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) T(c, t, x + a, y + b, '#0a0b10', size, 'left', null); T(c, t, x, y, col, size, 'left', null); };
  function draw(c) {
    const won = s.phase === 'won', plan = s.phase === 'plan', n = nightOf(s.day), l = plan ? openOf() : [], b = buttons()[game.sel], over = zoneAt(mouse.x, mouse.y), look = over || b && b.dong || s.to, box = (y, h, col) => { R(c, '#1b1e27', PX, y, PW, h); R(c, col, PX, y, 2, h); }, row = (k, v, y, col = '#fff') => { T(c, k, PX + 9, y, '#a9b0c0', 9); T(c, String(v), PX + PW - 8, y, col, 9, 'right'); };
    c.save(); c.imageSmoothingEnabled = false; c.drawImage(map1(), 0, 0, VW, GH); c.restore(); R(c, '#12141c', PX - 8, 0, VW - PX + 8, GH); R(c, '#2c303c', PX - 8, 0, 1, GH);
    const edge = (d, col) => { for (const [x, y] of City.rim(d === City.BASE ? d : City.NAMES.indexOf(d))) R(c, col, x + DX, y, 1, 1); }; for (const d of l) if (d !== s.to) edge(d, '#e8d9b0'); if (over && l.includes(over) && over !== s.to) edge(over, '#fff'); if (plan && s.to) edge(s.to, Math.sin(game.time * 5) > 0 ? '#ffcf6b' : '#fff');
    City.NAMES.forEach((d, i) => { const [x, y] = City.mid(i), can = l.includes(d), got = s.done.includes(d); ink(c, d, x + DX, y, can ? '#fff' : got ? '#c8f0d4' : '#7d8492'); ink(c, got ? '되찾음' : Place.INFO[Place.DONG[d][0]].name, x + DX, y + 12, d === s.to && plan ? '#ffcf6b' : can ? '#ffe3a1' : got ? '#8fe0a0' : '#666d7a', 9); }); { const [x, y] = City.mid(City.BASE); ink(c, '격리 거점', x + DX, y + 4, plan || won ? '#fff' : '#ff8b7a'); if (!plan && !won && game.time % 1 < .6) edge(City.BASE, '#ff5a4d'); }
    T(c, label(s.day), PX, 30, '#fff', 24); T(c, `${s.coins} 코인`, PX + PW, 46, '#ff9a3c', 11, 'right'); if (!won) { const w = rains(!plan); T(c, `날씨: ${w ? '비' : '맑음'}`, PX + PW, 28, w ? '#8fc7ff' : '#a9b0c0', 9, 'right'); } T(c, `되찾은 동 ${s.done.length} / ${ALL.length}`, PX, 46, '#8fe0a0'); for (let i = 1; i <= LAST; i++) R(c, i < s.day || won && i <= s.day ? '#5f8a72' : i === s.day ? '#ffcf6b' : '#2c303c', PX + (i - 1) * 8.45, 52, 7, 4);
    box(62, 112, plan ? '#ffcf6b' : '#5a6070'); if (won) { T(c, s.done.length >= ALL.length ? '청주를 되찾았다' : `${LAST}일을 버텼다`, PX + 9, 80, '#ffcf6b'); T(c, s.done.length >= ALL.length ? '16개 동의 수색 섬멸을 마쳤다' : `16개 동 가운데 ${s.done.length}곳을 되찾았다`, PX + 9, 98, '#e8edf2', 9); T(c, '거점의 모두가 살아남았다', PX + 9, 112, '#e8edf2', 9); }
    else if (!look) { T(c, '수색 섬멸할 동을 고른다', PX + 9, 80, '#ffcf6b'); T(c, '밝은 동을 누르면 고를 수 있다', PX + 9, 98, '#a9b0c0', 9); }
    else { const q = siteOf(look), got = s.done.includes(look), next = City.near(look).filter(d => !s.done.includes(d) && !openOf().includes(d)); T(c, look, PX + 9, 78, plan ? '#ffcf6b' : '#a9b0c0'); T(c, got ? '되찾음' : !plan && look === s.to ? '물러남' : l.includes(look) ? '수색 섬멸 가능' : '갈 수 없음', PX + PW - 8, 78, got ? '#8fe0a0' : l.includes(look) ? '#fff' : '#ff8b7a', 9, 'right'); T(c, Place.DONG[look][1], PX + 9, 93, '#fff'); row('장소', q.map === 'ward' || q.map === 'outlet' ? `${Place.INFO[q.map].name}, 지상 ${q.floors}층과 지하` : `${Place.INFO[q.map].name}, ${Place.INFO[q.map].floors(q.floors)}`, 109); row('감염자', got ? '수색 섬멸 완료' : q.map === 'outlet' ? `약 ${crowd(look)}마리, 매우 많다` : `약 ${crowd(look)}마리`, 123, q.horde > 1.9 ? '#ff8b7a' : q.horde > 1 ? '#ffcf6b' : '#8fe0a0'); row('생존자 한 명', `${price()}코인`, 137, '#ff9a3c'); if (!got && next.length) { T(c, '수색 섬멸하면 갈 수 있는 동', PX + 9, 153, '#a9b0c0', 9); T(c, next.join(', '), PX + 9, 166, '#cfd6e2', 9); } }
    box(180, 74, plan || won ? '#5a6070' : '#ff8b7a'); T(c, '격리 거점', PX + 9, 195, plan || won ? '#a9b0c0' : '#ff8b7a'); T(c, `${s.camp} / ${CAMPHP}`, PX + PW - 8, 195, s.camp < CAMPHP * .4 ? '#ff8b7a' : '#fff', 9, 'right'); row('오늘 몰려올 좀비', won ? '없음' : `약 ${Math.round(n.count / 5) * 5}마리`, 210); row('방어 구조물', `설치 ${s.bars.length + s.mines.length}, 보유 ${BKEYS.reduce((v, k) => v + (s.stock[k] || 0), 0)}`, 223); { const g = gunner(); row('기관총', g ? `${MGS[g].name}, ${s.mgs[g]}발` : Object.keys(s.mgs).length ? '동료 부족' : '없음', 236, g ? '#fff' : '#8790a3'); } row('구조 / 처치', `${s.sum.saved}명 / ${s.sum.kills}마리`, 249);
    let y = 266; for (const v of s.note.length ? s.note : ['격리 거점에 혼자 도착했다', '권총 한 자루가 전부다']) { let t = v; c.font = '10px G9'; while (c.measureText(t).width > PW && t.length > 4) t = t.slice(0, -2) + '…'; if (y < 292) T(c, t, PX, y, '#cfd6e2', 9); y += 12; }
  }
  const line = () => { const v = peek(); return v ? v.phase === 'won' ? `되찾은 동 ${v.done.length}곳, 끝까지 버텼다` : `${label(v.day)}, 되찾은 동 ${v.done.length} / ${ALL.length}` : '동을 하나씩 되찾고 거점을 지킨다'; };
  const keepKit = o => { s.kit = o; save(); }, buyTool = (k, p) => { if (!spend(p)) return false; (s.tools = s.tools || []).push(k); save(); return true; }; // 특수 장비(gear.js)
  const bagCount = k => { if (!s) return 0; s.bags = s.bags || {}; const i = (s.tools || []).indexOf(k); if (i >= 0) { s.tools.splice(i, 1); s.bags[k] = (s.bags[k] || 0) + 1; save(); } return s.bags[k] || 0; }; // 가방은 소모품이라 개수로 센다. 예전 저장에서 산 것은 한 개로 옮긴다
  const buyBag = (k, p) => { bagCount(k); if (!spend(p)) return false; s.bags[k] = (s.bags[k] || 0) + 1; save(); return true; }, useBags = l => { for (const k of l) if (bagCount(k) > 0) s.bags[k]--; if (l.length) save(); }; // useBags: 소탕에서 내려놓은 가방은 없어진다
  return { rains, boxOf, LAST, keepKit, buyTool, bagCount, buyBag, useBags, open, label, leave, mission, setTime, setDrop, has, gunPrice, take, hasPart, setPart, buyPart, setMods, clearParts, hire, MGW, gunner, mgInfo, takeMg, takeBelt, built, spend, save, report, reward, night, nightGuns, turn, seed, defTime, TURNED, ZONE, openOf, dusk, horde, dawn, fell, resume: resume1, buttons, draw, line, nightOf, get on() { return on; }, get s() { return s; }, set s(v) { s = v; save(); } };
})();
