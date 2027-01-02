// 무기 슬롯: 1번은 권총, 2번은 장총. G.guns는 몸에 지닌 총(슬롯 순서), G.stash는 보관함에 둔 총이다.
// 새 무기를 넣으려면 guns.js의 GUNS에 제원(slot, ammo, fam), mods.js의 MOUNT에 부착물이 붙는 자리와 MODS에 base(기존 부착물은 저절로 따라온다), art.js에 그림(gunPic, drawGunBig), 여기 ARMS에 상점 정보를 더한다. 그러면 슬롯, 사격장, 상점에 저절로 나온다
const SLOTS = [{ name: '권총', kind: 'side' }, { name: '장총', kind: 'long' }];
const ARMS = { // n: 처음 들어 있는 탄, loose: 함께 주는 낱탄(산탄총과 리볼버만)
  pistol: { desc: '처음부터 지닌 권총', price: 150, was: 4900, sold: '41만', star: 4.7, n: 17 },
  m17: { desc: '17발. 정확하지만 무겁다', price: 240, was: 8900, sold: '9.6만', star: 4.7, n: 17 },
  m45: { desc: '.45 구경. 강하고 반동이 크다', price: 380, was: 12900, sold: '5,118', star: 4.8, n: 7 },
  m10: { desc: '리볼버. 고장은 불발뿐', price: 120, was: 3900, sold: '7,302', star: 4.8, n: 6, loose: 12 },
  shotgun: { desc: '펌프. 산탄 12발 포함', price: 320, was: 9900, sold: '3.3만', star: 4.8, n: 6, loose: 6 },
  m1014: { desc: '반자동. 산탄 12발 포함', price: 560, was: 18900, sold: '8,140', star: 4.9, n: 6, loose: 6 },
  ks12: { desc: 'AK식 탄창 산탄총', price: 620, was: 19900, sold: '2,960', star: 4.6, n: 5 },
  mp5: { desc: '자동. 탄은 글록과 공용', price: 480, was: 14900, sold: '2.6만', star: 4.9, n: 30 },
  apc9: { desc: 'MP9과 MP5의 사이. 분당 1100발', price: 500, was: 15900, sold: '8,112', star: 4.8, n: 30 },
  ump: { desc: '.45 구경. 느리고 세다', price: 540, was: 16900, sold: '9,037', star: 4.8, n: 25 },
  mp9: { desc: '작고 빠르다. 분당 1100발', price: 520, was: 16900, sold: '6,204', star: 4.8, n: 30 },
  k1: { desc: '짧고 값싸다. 탄창은 M4A1과 공용', price: 380, was: 11900, sold: '2.9만', star: 4.5, n: 30 },
  k2: { desc: '값싼 소총. 탄창은 M4A1과 공용', price: 440, was: 12900, sold: '3.8만', star: 4.7, n: 30 },
  rifle: { desc: '자동. 30발 탄창 2개', price: 600, was: 15900, sold: '1.2만', star: 4.9, n: 30 },
  mcx: { desc: '정확하고 고장이 적다', price: 900, was: 32900, sold: '3,417', star: 5, n: 30 },
  hk416: { desc: '가스 피스톤. 정확하고 고장이 드물다', price: 980, was: 34900, sold: '2,416', star: 5, n: 30 },
  mk14: { desc: '강하고 반동이 크다', price: 1000, was: 36900, sold: '2,108', star: 4.9, n: 20 },
  m7: { desc: '6.8mm. 세지만 고장이 잦다', price: 1250, was: 46900, sold: '1,706', star: 4.5, n: 20 },
  g28: { desc: '반자동. 가장 정확하다', price: 1150, was: 42900, sold: '1,028', star: 5, n: 20 },
  ak74: { desc: '자동. 반동이 작다', price: 650, was: 17900, sold: '7,474', star: 4.9, n: 30 },
  ak103: { desc: '7.62x39. 한 발이 세다', price: 700, was: 18900, sold: '6,310', star: 4.9, n: 30 },
  g3: { desc: '7.62x51. 튼튼하고 거칠다', price: 820, was: 24900, sold: '4,380', star: 4.7, n: 20 },
  mk17: { desc: '7.62x51. 가볍고 정확하다', price: 1180, was: 44900, sold: '1,392', star: 5, n: 20 },
  m249: { desc: '경기관총. 탄띠 급탄', price: 1500, was: 54900, sold: '1,249', star: 4.8, n: 200 }
};
const AMMOS = { '9mm': '9mm', '.45': '.45', '.38': '.38', '12ga': '산탄', '5.56': '5.56mm', '7.62': '7.62mm', '7.62x39': '7.62x39', '6.8': '6.8mm', '5.45': '5.45mm' }; // 구경의 이름
const CLASSES = { ar: '소총', car: '카빈', smg: '기관단총', sg: '산탄총', dmr: '지정사수소총', lmg: '경기관총', hand: '권총', rev: '리볼버' }; // 총의 분류. 총마다 GUNS의 cls에 적는다. 이 차례대로 단추가 놓인다
let clsNow = ''; // 무기 목록에서 펼친 분류. 비어 있으면 지금 지닌 총의 분류
function clsPick(s, held) { // 슬롯 s에 넣을 수 있는 총을 분류로 묶는다. l: 분류들(권총 자리는 총이 적어 나누지 않는다), k: 펼친 분류, ts: 그 분류의 총
  const all = Object.keys(GUNS).filter(t => fits(t, s)); if (SLOTS[s].kind !== 'long') return { l: [], k: '', ts: all, all }; const l = Object.keys(CLASSES).filter(k => all.some(t => GUNS[t].cls === k)), k = l.includes(clsNow) ? clsNow : GUNS[held] && l.includes(GUNS[held].cls) ? GUNS[held].cls : l[0]; return { l, k, ts: all.filter(t => GUNS[t].cls === k), all };
}
function clsTabs(p, held, x, y, w, h, kind = 'cls') { const n = p.l.length, sum = p.l.reduce((a, k) => a + CLASSES[k].length + 3, 0); let at = x; return p.l.map(k => { const W = (w - (n - 1) * 3) * (CLASSES[k].length + 3) / sum, X = at; at += W + 3; return { kind, t: CLASSES[k], n: p.all.filter(t => GUNS[t].cls === k).length, on: k === p.k, held: !!GUNS[held] && GUNS[held].cls === k, fn: () => { clsNow = k; Snd.ui(); }, x: X, y, w: W, h }; }); }
function drawCls(c, b, on) { // 분류 단추. 아래의 노란 줄은 펼친 분류, 초록 점은 지금 지닌 총이 있는 분류
  const { x, y, w, h } = b; R(c, on ? '#e9b23f' : b.on ? '#ffcf6b' : '#3a4052', x, y, w, h); R(c, b.on ? '#3b3a30' : '#1b1e27', x + 1, y + 1, w - 2, h - 2); if (b.on) R(c, '#ffcf6b', x + 1, y + h - 2.5, w - 2, 1.5); T(c, `${b.t} ${b.n}`, x + w / 2, y + h / 2 + 3, b.on ? '#ffe3a1' : on ? '#fff' : '#a9b0c0', 9, 'center'); if (b.held) R(c, '#8fe0a0', x + 3, y + 3, 3, 3);
}
const fits = (t, s) => !!SLOTS[s] && GUNS[t].slot === SLOTS[s].kind, inSlot = s => G.guns.find(g => g.slot === s), owned = () => [...G.guns, ...G.stash];
const gunOf = t => owned().find(g => g.type === t), ammoFor = t => owned().find(g => g.kin === t) || (t === 'rifle' ? owned().find(g => g.fam === 'm249') : undefined); // ammoFor: 그 탄약을 쓰는 총. 보관함의 총도 찾는다
const magGun = t => [cur(), ...G.guns].find(g => g.kin === t) || ammoFor(t); // 같은 탄창을 쓰는 총이 여럿이면 들고 있거나 지닌 총이 먼저 받는다
function linkAmmo(guns) { // 산탄총끼리는 산탄을 함께 쓴다
  const box = {}; for (const g of guns) if (g.isTube) { const b = box[g.d.ammo] = box[g.d.ammo] || { n: g.inv.loose }; Object.defineProperty(g.inv, 'loose', { get: () => b.n, set: n => { b.n = n; }, enumerable: true, configurable: true }); }
}
function dealGuns(list) { // 시작할 때 총을 슬롯에 나눈다. 슬롯이 없거나 지금은 없는 슬롯을 가리키는 예전 저장은 앞에서부터 빈 자리에 넣고, 남으면 보관함으로 보낸다
  const used = {}; for (const g of list) if (g.slot >= 0) { if (used[g.slot] || !fits(g.type, g.slot)) g.slot = undefined; else used[g.slot] = 1; }
  for (const g of list) if (g.slot === undefined) { g.slot = SLOTS.findIndex((q, s) => !used[s] && fits(g.type, s)); if (g.slot >= 0) used[g.slot] = 1; }
  linkAmmo(list); return { guns: list.filter(g => g.slot >= 0).sort((a, b) => a.slot - b.slot), stash: list.filter(g => g.slot < 0) };
}
function sortGuns(all, held) { // 슬롯이 바뀐 뒤 목록을 다시 맞춘다. 들고 있던 총을 넣어 두었으면 다른 총을 든다
  const d = dealGuns(all), i = d.guns.indexOf(held); G.guns = d.guns; G.stash = d.stash; if (i >= 0) { G.gi = i; return; }
  G.gi = Math.max(0, G.guns.findIndex(g => g.slot === held.was)); const p = G.p; p.alt = cur().alt ? 1 : 0; p.load = p.hold = p.sw = p.burst = 0; G.swap = .3; G.hintT = 0;
}
function equip(g, s) { // 가진 총을 슬롯에 넣는다. 그 자리에 있던 총과 자리를 맞바꾼다
  const held = cur(), old = inSlot(s); if (old === g || !fits(g.type, s)) return; held.stow(); held.was = held.slot; if (old) old.slot = g.slot; g.slot = s; sortGuns(owned(), held);
}
function unequip(s) { const g = inSlot(s), held = cur(); if (!g || SLOTS[s].kind === 'side') return; held.stow(); held.was = held.slot; g.slot = -1; sortGuns(owned(), held); }
function freeSlot(t) { const all = SLOTS.map((q, i) => i).filter(i => fits(t, i)), e = all.find(i => !inSlot(i)); return e !== undefined ? e : all.includes(cur().slot) ? cur().slot : all[0]; } // 빈 자리, 없으면 지금 든 총의 자리
function addGun(t, n, loose = 6, s = freeSlot(t), from) { // from: 바닥에 내려놓았던 총. 그 자리에 있던 총은 보관함으로 가고, 그 총을 돌려준다
  const g = lampUp(gunFrom(from || (tubed(t) ? { type: t, tube: n, loose } : { type: t, mags: [GUNS[t].cap], ...(GUNS[t].rev ? { loose } : {}), mag: { n, seated: true } })), G.st), same = owned().find(q => q.d.ammo === g.d.ammo), old = inSlot(s), held = cur();
  if (same && g.isTube) same.inv.loose += g.inv.loose; g.noJam = G.st.id === 'range'; if (old) { if (old === held) held.stow(); held.was = held.slot; old.slot = -1; } g.slot = s; sortGuns([...owned(), g], held); return old;
}
function dropGun(g) { // 장총을 지닌 채로 다른 장총을 주우면 지니던 총을 내려놓는다
  G.stash.splice(G.stash.indexOf(g), 1); const o = gunSave(g); delete o.slot; if (owned().some(q => q.d.ammo === g.d.ammo)) o.loose = 0; G.items.push({ type: g.type, gun: o, x: G.p.x - G.p.face * 12, y: G.p.y - 16, vx: -G.p.face * 30, vy: -60, age: 0 });
}
const backGuns = () => G.guns.filter(g => g !== cur() && GUNS[g.type].slot === 'long'); // 슬링으로 멘 총

// ---------- 사격장의 무기 구성 ----------
const rangeLamp = () => store.get('rangelamp', true) !== false; // 사격장의 총에 조명을 다는가
function setRangeLamp(on) { store.set('rangelamp', on); for (const g of owned()) if (!g.d.fixed && (g.mods.laser || 'light') === 'light') { g.mods.laser = on && railed(g.type, g.mods) ? 'light' : ''; g.fit(); rangeKeep(g); } } // 레이저를 골라 단 총은 그대로 둔다
const rangeMods = t => { const m = newPart(t, (store.get('rangemods', {}) || {})[t]), o = {}; if (!m || GUNS[t].fixed) return rangeLamp() ? {} : { laser: '' }; for (const s of MSLOT) if (m[s] && modOf(t, s, m[s])) o[s] = m[s]; if (!o.laser) o.laser = ''; return keepSlide(o, m); }; // 사격장에서 고른 부착물. 작전(raidmods)이나 상점의 것과 따로 둔다
function rangeKeep(g) { const all = store.get('rangemods', {}) || {}; all[g.type] = { ...g.mods }; store.set('rangemods', all); }
function rangeGuns() { // 모든 무기를 갖고 시작한다. 지난번에 고른 구성을 기억한다
  const pick = store.get('range', ['pistol', 'shotgun']); if (!pick[1] && pick[2]) pick[1] = pick[2]; return Object.keys(GUNS).map(t => { const s = pick.indexOf(t), slot = s >= 0 && s < SLOTS.length && fits(t, s) ? s : GUNS[t].slot === 'side' && !pick.some((q, i) => GUNS[q] && fits(q, i) && SLOTS[i].kind === 'side') ? undefined : -1; return { type: t, slot, ...(tubed(t) || GUNS[t].rev ? { loose: 90 } : {}), mods: rangeMods(t), ...(tubed(t) ? {} : (d => ({ mags: Array(Math.max(1, d.maxMags - 1)).fill(d.cap), mag: null }))(modFit(t, rangeMods(t)).d)) }; });
}
function openLoadout() { letGo(); clsNow = ''; cur().stow(); go('loadout'); game.sel = 99; Snd.pick('crate'); }
// 사격장의 총기 개조: 지닌 총에 모든 부착물을 값 없이 단다. 화면은 작전 준비와 같은 Modding이다
let rangeBench = '', benchBack = false; // rangeBench: 손보는 총의 이름(빈 글자면 닫힘), benchBack: 닫으면 무기 구성으로 돌아가는가
const benchGuns = () => SLOTS.map((q, s) => inSlot(s)).filter(g => g && !g.d.fixed);
function openRangeBench() { // X 또는 무기 구성의 단추. 들고 있는 총부터 펼친다
  const l = benchGuns(), g = l.find(g => g === cur()) || l[0]; if (!g) return game.mode === 'play' ? say('지닌 총은 개조할 수 없다. Tab으로 다른 총을 고른다') : Snd.slot(); benchBack = game.mode === 'loadout'; if (!benchBack) openLoadout(); rangeBench = g.type; Modding.close(); game.sel = 99; Snd.pick('crate');
}
function shutRangeBench() { rangeBench = ''; if (benchBack) { game.sel = 99; Snd.magIn('pistol', false); } else closeLoadout(); }
const rangeHost = () => { const g = gunOf(rangeBench), clack = () => Snd.magIn(tubed(g.type) ? 'pistol' : g.type, false), full = () => { if (g.isTube) return; if (g.mag) g.mag.n = g.d.cap; g.inv.mags = g.inv.mags.map(() => g.d.cap); }; // 탄창을 바꾸면 새 탄창은 가득 차 있다
  return { type: g.type, m: g.mods, guns: benchGuns().map(q => ({ type: q.type, t: q.d.short })), set: t => { rangeBench = t; clack(); }, std: { laser: rangeLamp() && railed(g.type) ? 'light' : '' }, need: [], own: () => true, spec: modFit, foot: g.isTube ? `산탄 ${g.d.cap}발` : `${g.d.cap}발 ${g.d.belt ? '탄통' : '탄창'}`, clock: '사격장에서는 모든 부착물을 그냥 쓴다', done: benchBack ? '무기 구성으로' : '사격장으로',
    put: (s, id) => { if ((g.mods[s] || '') === id) return Snd.ui(); modSet(g, s, id); if (s === 'laser' && !id) g.mods.laser = ''; if (s === 'mag') full(); rangeKeep(g); clack(); }, move: (s, n) => { setSlide(g.mods, s, n); rangeKeep(g); }, back: shutRangeBench,
    reset: () => { for (const s of MSLOT) modSet(g, s, ''); delete g.mods.at; g.mods.laser = rangeLamp() && railed(g.type) ? 'light' : ''; g.fit(); full(); const all = store.get('rangemods', {}) || {}; delete all[g.type]; store.set('rangemods', all); clack(); } };
};
function closeLoadout() { rangeBench = ''; store.set('range', SLOTS.map((q, s) => inSlot(s) ? inSlot(s).type : '')); resume(); Snd.raise(cur().type); }
function loadoutButtons() {
  if (rangeBench) return Modding.buttons(rangeHost()); const list = []; SLOTS.forEach((q, s) => { const held = inSlot(s) && inSlot(s).type, p = clsPick(s, held), ts = p.ts, long = p.l.length > 0, y0 = long ? 94 : 72, h = Math.min(52, Math.floor((long ? 184 : 232) / ts.length) - 4), x = 20 + s * 306; list.push(...clsTabs(p, held, x, 70, 294, 20));
    ts.forEach((t, i) => { const g = gunOf(t); list.push({ t: GUNS[t].short, gun: g, mark: g.slot === s ? '장착 중' : g.slot >= 0 ? `${g.slot + 1}번에 있음` : '', on: g.slot === s, fn: () => { equip(g, s); }, x, y: y0 + i * (h + 4), w: 294, h }); });
    if (q.kind === 'long') list.push({ t: '비워 두기', mark: inSlot(s) ? '' : '비어 있음', on: !inSlot(s), fn: () => { unequip(s); }, x, y: 280, w: 294, h: 26 }); });
  list.push({ t: rangeLamp() ? '조명: 장착' : '조명: 장착 안 함', on: rangeLamp(), fn: () => setRangeLamp(!rangeLamp()), x: 20, y: 318, w: 130, h: 26 }); list.push({ t: `야시경: ${Nvg.KIND[Nvg.rangeNv()].name.replace('AN/', '')}`, fn: () => Nvg.rangeNext(), x: 154, y: 318, w: 130, h: 26 }); list.push({ t: '사격장으로 돌아가기 (Tab)', fn: closeLoadout, x: 288, y: 318, w: 184, h: 26 }); list.push({ t: '총기 개조 (X)', fn: openRangeBench, off: !benchGuns().length, x: 476, y: 318, w: 144, h: 26 }); return list;
}
function drawLoadout(c) {
  if (rangeBench) return Modding.draw(c, rangeHost());   R(c, '#12141c', 0, 0, VW, GH); T(c, '무기 구성', 20, 34, '#fff', 24); T(c, '권총 한 자루와 장총 한 자루를 지닌다', 132, 32, '#a9b0c0');
  SLOTS.forEach((q, s) => { R(c, '#1b1e27', 14 + s * 306, 48, 306, 262); R(c, '#2c303c', 14 + s * 306, 48, 1, 262); T(c, `${s + 1}번  ${q.name}`, 20 + s * 306, 64, '#ffcf6b'); });
}
function drawLoadoutButton(c, b, on) {
  if (b.kind === 'cls') return drawCls(c, b, on);
  const { x, y, w, h } = b; R(c, on ? '#e9b23f' : b.on ? '#7a8fb8' : '#3a4052', x, y, w, h); R(c, b.on ? '#33415e' : '#232733', x + 1, y + 1, w - 2, h - 2);
  if (b.gun) { c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); c.translate(x + w * .66, y + h / 2 + 2); const k = h > 46 ? 2.2 : h > 34 ? 1.8 : 1.2; c.scale(k, k); handGun(c, b.gun.type, 0, true, 0, b.gun.mods); c.restore(); }
  T(c, b.t, x + 8, y + (h > 30 ? 17 : h / 2 + 4), b.on ? '#fff' : '#cfd6e2'); if (b.mark) T(c, b.mark, h > 30 ? x + 8 : x + w - 8, y + (h > 30 ? 33 : h / 2 + 4), b.on ? '#8fe0a0' : '#8790a3', 9, h > 30 ? 'left' : 'right');
}
function loadoutKey(code) {
  if (code === 'Tab' || code === 'Escape') return rangeBench && code === 'Escape' ? Modding.key(code) : closeLoadout(); if (rangeBench) return Modding.key(code); if (code === 'KeyX') return openRangeBench(); const b = buttons(); if (code === 'Enter' || code === 'Space') { const q = b[game.sel]; if (q) { Snd.magIn('pistol', false); q.fn(); } return; }
  const way = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[code]; if (!way) return; if (!b[game.sel]) { game.sel = 0; return Snd.ui(); }
  const i = nextButton(b, game.sel, way); if (i !== game.sel) { game.sel = i; Snd.ui(); }
}
function nextButton(b, s, way) { // 누른 쪽에서 가장 가까운 단추
  let best = s, low = 1e9; b.forEach((q, i) => { const dx = q.x + q.w / 2 - b[s].x - b[s].w / 2, dy = q.y + q.h / 2 - b[s].y - b[s].h / 2, go1 = dx * way[0] + dy * way[1], off = Math.abs(dx * way[1]) + Math.abs(dy * way[0]), k = go1 + off * (way[0] ? 3 : .6); if (i !== s && go1 > 5 && k < low) { low = k; best = i; } }); return best;
}

// ---------- 상점의 총기 탭 ----------
function armWare(t) { // 처음 살 때만 돈을 내고, 산 총은 보관함에 남아 언제든 슬롯에 넣는다
  const a = ARMS[t], g = () => gunOf(t); return { ...a, name: GUNS[t].name.replace(/ (Gen5|폴리스 매그넘|카빈)$/, ''), fixed: true, own: () => !!g(), price: () => g() ? 0 : a.price, no: () => g() && g().slot === SHOP.arm && '장착 중', act: () => !g() ? `${SHOP.arm + 1}번에 구매` : g().slot >= 0 ? `${g().slot + 1}번에서 옮기기` : `${SHOP.arm + 1}번에 장착`,
    buy() { if (g()) equip(g(), SHOP.arm); else addGun(t, a.n, a.loose, SHOP.arm); }, pic: c => gunShow(c, t) };
}
function armButtons(list) {
  SLOTS.forEach((q, s) => { const g = inSlot(s); list.push({ kind: 'slot', t: `${s + 1} ${q.name}: ${g ? g.d.short : '비어 있음'}`, on: SHOP.arm === s, fn: () => { SHOP.arm = s; clsNow = ''; }, x: 8 + s * 158, y: 80, w: 150, h: 18 }); });
  const held = inSlot(SHOP.arm) && inSlot(SHOP.arm).type, p = clsPick(SHOP.arm, held), W = Math.min(126, 624 / p.ts.length); list.push(...clsTabs(p, held, 330, 80, 302, 18, 'slot')); // 분류를 고르면 그 분류의 총만 펼친다
  p.ts.forEach((t, i) => { const w = armWare(t); list.push({ kind: 'ware', ware: w, fn: () => buy(w), x: 8 + i * W, y: 104, w: W - 6, h: 134 }); });
}