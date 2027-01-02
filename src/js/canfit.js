// 소음기의 호환(주인): 같은 구경의 총끼리는 소음기를 함께 쓰고, 한 번 산 소음기는 같은 구경의 모든 총에 단다
// 총이 처음부터 가진 소음기의 이름(id)은 can, 다른 총에서 빌려 다는 것은 can-제품. 소음기인지는 isCan(mods.js)으로 묻는다
// CANS: 제품마다 [가진 총들(첫 총의 이름, 값, 무게를 쓴다)], mm: 실물 [길이, 지름], draw(c, x, y, k): x는 뒤 끝, y는 총열의 가운데, k는 그 총의 1mm를 그린 칸 수
// 새 총의 소음기가 새 제품이면 CANS에 한 줄을, 이미 있는 제품이면 guns에 총을 적고, CANX에 뒤 끝의 자리를 적는다(검사 canfit)
const canMade = (draw, x0, y0, k0) => (c, x, y, k) => { c.save(); c.translate(x - x0, y - y0); sized(c, x0, y0, Math.abs(k / k0 - 1) < .04 ? 1 : k / k0, () => draw(c)); c.restore(); }; // 한 총의 자리에 맞춰 그려 둔 그림을 옮겨 쓴다
const canTube = (mm, fn) => (c, x, y, k) => { const w = hq(mm[0] * k), h = hq(mm[1] * k); fn(c, x, hq(y - h / 2), w, h); }, canReal = (kind, mm) => canTube(mm, (c, ...b) => realCan(c, kind, ...b));
const CANS = {
  qdc: { guns: ['rifle', 'm249', 'hk416'], mm: [165, 38], draw: canTube([165, 38], (c, x, y, w, h) => bigCan(c, x, y, w - 1, h, 'KAC 5.56')) },
  srd556: { guns: ['mcx'], mm: [165, 41], draw: canTube([165, 41], (c, x, y, w, h) => bigCan(c, x, y, w - 1, h, 'SRD556', 4)) },
  nt4: { guns: ['k2', 'k1'], mm: [165, 38], draw: canReal('nt4', [165, 38]) }, // 6.5 x 1.5인치
  slx: { guns: ['mk14'], mm: [194, 45], draw: canTube([194, 45], (c, x, y, w, h) => bigCan(c, x, y, w - 1, h, '7.62', 5)) },
  qd762: { guns: ['g28'], mm: [203, 52], draw: canMade(c => gqCan(c), 242, gqY(440), MOUNT.g28.mm) },
  rotex: { guns: ['g3'], mm: [228, 39], draw: canReal('bt762', [228, 39]) }, // 8.97 x 1.53인치
  fnqd: { guns: ['mk17'], mm: [203, 41], draw: canReal('fn', [203, 41]) }, // 8 x 1.62인치
  obs9: { guns: ['pistol'], mm: [123, 35], draw: canTube([119, 35], (c, x, y, w, h) => bigCan(c, x, y, w - 1, h, w < 60 ? 'OBS 9' : 'OBSIDIAN 9', w < 60 ? 3 : 9)) },
  srd9: { guns: ['m17'], mm: [183, 35], draw: canReal('srd9', [183, 35]) }, // 7.2 x 1.38인치
  lug3: { guns: ['mp5', 'apc9'], mm: [209, 35], draw: canTube([209, 35], (c, x, y, w, h) => bigCan(c, x, y, w - 1, h, 'B+T 9MM', 7)) },
  rbs9: { guns: ['mp9'], mm: [212, 50], draw: canMade(c => mpCan(c), mpX(1391), MOUNT.mp9.muzzle[1], MOUNT.mp9.mm) },
  osprey: { guns: ['m45'], mm: [205, 44.5], draw: canMade(c => MODBIG.m45['muzzle.can'](c), 127, 10, MOUNT.m45.mm) },
  bt45: { guns: ['ump'], mm: [209, 45], draw: canReal('bt45', [209, 45]) }
};
const CANX = { rifle: 259.5, m249: 287, mcx: 219, k2: 271, k1: 229, mk14: 256, g28: 242, g3: 262, mk17: 268, hk416: 253, pistol: 125, m17: 127, mp5: 177.5, apc9: 212, mp9: mpX(1391), m45: 133, ump: 203 }; // 소음기의 뒤 끝. 소염기를 덮어 문다
const canOf = (t, id) => id === 'can' ? Object.keys(CANS).find(k => CANS[k].guns.includes(t)) || GUNS[t].ammo : id.slice(4); // 부착물 이름에서 제품으로. 표에 없는 것(산탄총, AK)은 구경마다 하나뿐이다
const canSame = (t, id) => { const p = canOf(t, id); return Object.keys(MODS).filter(u => GUNS[u] && GUNS[u].ammo === GUNS[t].ammo).map(u => [u, MODS[u].muzzle.find(q => isCan(q.id) && canOf(u, q.id) === p)]).filter(q => q[1]).map(([u, q]) => [u, 'muzzle.' + q.id]); }; // 같은 소음기를 다는 모든 [총, 부착물]
const canOwned = (t, slot, id, has) => slot === 'muzzle' && id === 'warden' ? WARDENS.some(u => has(u, 'muzzle.warden')) /* 구경이 달라도 한 제품이다 */ : slot === 'muzzle' && isCan(id) && canSame(t, id).some(([u, k]) => has(u, k)); // has(총, 부착물): 그 총의 것으로 샀는가
const canScrew = (c, t) => { if (t !== 'pistol' && t !== 'm45') return; const [x, y] = MOUNT[t].muzzle, Y = t === 'pistol' ? 3 : 5.5; V(c, SLIDE, x, Y, 7, 9.5); for (let i = 0; i < 4; i++) R(c, '#25272d', x + 1 + i * 1.3, Y, .5, 9.5); }; // 권총의 나사 총열
const canEnd = (t, id) => (id === 'can' && (t === 'pistol' || t === 'm45') ? MOUNT[t].muzzle[0] /* 나사 총열까지 잰 길이 */ : CANX[t]) + CANS[canOf(t, id)].mm[0] * MOUNT[t].mm; // 큰 그림에서 소음기의 앞 끝
const canHand = t => MOUNT[t].kind === 'side' ? .062 : MOUNT[t].mm * kitMap(t).r; // 손에 든 그림에서 1mm의 칸 수. 권총은 작은 그림의 배율이 따로라 장총의 것을 쓴다
const canBack = t => t === 'rifle' ? 29 /* 손으로 그린 소염기의 뒤 끝 */ : MOUNT[t].muzzle[2] + (CANX[t] - MOUNT[t].muzzle[0]) * kitMap(t).r; // 손에 든 그림에서 뒤 끝
function canSmall(c, t, id, m) { // 손에 든 그림
  const M = MOUNT[t], r = canHand(t), p = canOf(t, id), [L, D] = CANS[p].mm, cut = t === 'rifle' || t === 'hk416' ? m4Cut(m)[1] : t === 'm17' && m.barrel === 'm18' ? .9 : 0, h = Math.max(2.4, D * r), x = canBack(t) - cut, tan = p === 'fnqd' ? [.12, CANT, '#e6d3ab'] : p === 'qd762' ? [.15, ['#c9c0b2', '#8d8578', '#4a443b'], '#e6dfd2'] : [.14];
  can2(c, x, M.muzzle[3] - h / 2 + (p === 'osprey' ? .5 : 0), L * r, h, ...tan);
}
for (const t in CANX) MODS[t].muzzle = MODS[t].muzzle.slice(); // K1A와 K2처럼 목록을 함께 쓰던 총을 나눈다
for (const p in CANS) { const S = CANS[p], from = S.guns[0], q = MODS[from].muzzle.find(q => q.id === 'can');
  for (const t in CANX) if (GUNS[t].ammo === GUNS[from].ammo && !S.guns.includes(t)) { const id = 'can-' + p, B = MODBIG[t], k = 'muzzle.' + id, y = t === 'm17' ? 9 : MOUNT[t].muzzle[1];
    MODS[t].muzzle.push({ ...q, id }); B[k] = c => { canScrew(c, t); S.draw(c, CANX[t], y, MOUNT[t].mm); }; (SMALLX[t] = SMALLX[t] || {})[k] = (c, m) => canSmall(c, t, id, m); PARTG[t].muzzle[id] = PARTG[from].muzzle.can; }
  if (['qdc', 'nt4', 'rotex', 'fnqd', 'srd9'].includes(p)) for (const t of S.guns) { MODBIG[t]['muzzle.can'] = c => S.draw(c, CANX[t], MOUNT[t].muzzle[1], MOUNT[t].mm); CANLEN[t] = canTip(t, 'can'); if (FITCAN.includes(t)) (SMALLX[t] = SMALLX[t] || {})['muzzle.can'] = (c, m) => canSmall(c, t, 'can', m); } // 실물의 치수로 다시 그린다
}
function canTip(t, id) { return canBack(t) + CANS[canOf(t, id)].mm[0] * canHand(t) - MUZZLE[t][0]; } // 총구에서 소음기 끝까지(손에 든 그림)
const canLen = (t, id) => id === 'can' ? CANLEN[t] : id === 'warden' ? wardTip(t) : canTip(t, id);
