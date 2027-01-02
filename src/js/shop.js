// AMUE: 격리거점 방어의 스테이지 사이에 열리는 상점. 어디서 많이 본 주황색 초저가 쇼핑몰
const OR = '#fb7701', SHOP = { tab: 0, toast: '', at: -9, arm: 1, gun: 'pistol' }; // arm: 총기 탭에서 보고 있는 슬롯 / gun: 개조 화면에서 보고 있는 총
const TABS = ['치료', '총기', '개조', '탄약, 장비', '기관총', '방어 구조물'], ARMTAB = 1, MODTAB = 2;
const packOf = (g, n) => Math.max(1, Math.min(n, g.room)), longPack = () => longMag().d.belt ? 1 : 2; // packOf: 한 번에 파는 탄창 n개. 파우치에 들어갈 만큼만 팔고 그만큼만 받는다
// price: 값, was: 믿기 힘든 원래 값, no(): 살 수 없는 까닭(없으면 빈 값), buy(): 효과, pic: 그림
const sideMag = () => { const g = inSlot(0); return g && !g.d.rev ? g : gunOf('pistol'); }, sideRev = () => { const g = inSlot(0); return g && g.d.rev ? g : null; }; // 1번에 리볼버를 넣었으면 9mm 탄약 칸이 .38로 바뀐다
const WARES = [
  [ { name: '응급 붕대 키트', desc: '내 체력 +50', price: 50, was: 1290, sold: '9.8만', star: 4.8, no: () => G.p.hp >= 100 && '체력 가득', buy() { G.p.hp = Math.min(100, G.p.hp + 50); }, pic: c => medPic(c, '#d23a3a') },
    { name: '종합 치료 세트', desc: '체력 전부 회복, 감염 치료', price: 85, was: 3990, sold: '2.1만', star: 4.9, no: () => G.p.hp >= 100 && !Grab.sick() && '체력 가득', buy() { G.p.hp = 100; Grab.cure(); }, pic: c => medPic(c, '#2f9e5b') },
    { name: '동료 치료', desc: () => G.def.ally.down ? '새 동료가 자리를 이어받는다' : '동료 체력 전부 회복', price: () => G.def.ally.down ? 140 : 70, was: 8800, sold: '4,021', star: 5, no: () => G.def.ally.hp >= G.def.ally.max && '동료 건강함', buy() { const a = G.def.ally; a.hp = a.max; a.down = false; a.armed = undefined; G.vics = G.vics.filter(v => v.who !== 'ally'); }, pic: c => outlined(c, -4, 21, 1, 0, t => drawAlly(t, { aim: 0, kick: 0, time: 0, mg: false, load: 0 })) } ],
  null,
  null,
  [ { get name() { return sideRev() ? '.38 스페셜 탄약' : `${sideMag().d.short} 탄창`; }, desc: () => sideRev() ? '낱탄 30발' : `${sideMag().d.cap}발 탄창 ${packOf(sideMag(), 3)}개`, price: () => sideRev() ? 25 : Math.round(25 / 3 * sideMag().d.cap / 15 * (sideMag().type === 'm45' ? 1.8 : 1) * packOf(sideMag(), 3)), was: 890, sold: '51만', star: 4.6, no: () => !sideRev() && !sideMag().room && '파우치 가득', buy() { const g = sideRev(); if (g) g.inv.loose += 30; else sideMag().supply(3); }, pic: c => sideRev() ? ammoPic(c, ['#7a4a2a', '#c98a52'], '.38') : magShow(c, sideMag().type) },
    { name: '12게이지 산탄', desc: '벅샷 12발', price: 40, was: 1290, sold: '18만', star: 4.8, no: () => !ammoFor('shotgun') && '산탄총 필요', buy() { ammoFor('shotgun').inv.loose += 12; }, pic: c => ammoPic(c, ['#9c2424', '#e8665a'], '12GA') },
    { name: '장총 탄창', desc: () => longMag() ? `${longMag().d.short} ${longMag().d.cap}발 ${packOf(longMag(), longPack())}개` : '30발 탄창 2개', price: () => longMag() ? Math.round(25 * longMag().d.cap / 30 * ({ mk14: 1.5, g28: 1.5, m7: 1.6, mp5: .7, mp9: .7, apc9: .7, ks12: 4 }[longMag().type] || 1)) * packOf(longMag(), longPack()) : 50, was: 1890, sold: '27만', star: 4.7, no: () => !longMag() ? '맞는 총 필요' : !longMag().room && '파우치 가득', buy() { longMag().supply(longPack()); }, pic: c => magShow(c, longMag() ? longMag().type : 'rifle') },
    { name: 'AN/PVS-14', desc: 'N 야시경, 5m', price: () => Nvg.KIND.pvs14.price, was: 49900, sold: '1,414', star: 4.9, no: () => G.def.nv && '장비 완료', buy() { G.def.nv = 'pvs14'; }, pic: c => Nvg.pic(c, -36, 4, .075, false) },
    { name: 'AN/PVS-31', desc: '앞이 넓은 야시경', price: () => Nvg.KIND.pvs31.price, was: 89900, sold: '311', star: 5, no: () => G.def.nv === 'pvs31' && '장비 완료', buy() { G.def.nv = 'pvs31'; }, pic: c => Nvg.pic(c, -36, 10, .066, false, 'pvs31') },
    { name: 'GPNVG-18', desc: '앞이 가장 넓다', price: () => Nvg.KIND.gpnvg.price, was: 99900, sold: '42', star: 5, no: () => G.def.nv === 'gpnvg' && '장비 완료', buy() { G.def.nv = 'gpnvg'; }, pic: c => Nvg.pic(c, -36, 10, .055, false, 'gpnvg') },
    { name: 'AN/PSQ-20', desc: '체온이 보인다', price: () => Nvg.KIND.envg.price, was: 94900, sold: '108', star: 5, no: () => G.def.nv === 'envg' && '장비 완료', buy() { G.def.nv = 'envg'; }, pic: c => Nvg.pic(c, -36, 8, .07, false, 'envg') } ],
  [ mgWare('m240', { name: 'M240B 기관총', desc: '동료가 쏜다. 300발 포함', price: 900, was: 99900, sold: '127', star: 5, hot: true, pic: c => { c.scale(1.9, 1.9); c.translate(-10, 3); drawM240(c); } }),
    { name: '7.62mm 탄띠', desc: 'M240B용 200발', price: 130, was: 4990, sold: '8,870', star: 5, no: () => !G.def.mgs.m240 && 'M240B 필요', buy() { G.def.mgs.m240.res += 200; }, pic: c => { ammoPic(c, ['#454f30', '#7d8a5a'], '7.62'); for (let i = 0; i < 12; i++) { R(c, '#f0c765', -32 + i * 4, 15 + Math.sin(i) * 1.5, 2.5, 6); R(c, '#c5743c', -31.5 + i * 4, 12.5 + Math.sin(i) * 1.5, 1.5, 2.5); } } },
    mgWare('m2', { name: 'M2HB 중기관총', desc: '사거리 2배, 피해 1.5배. 200발 포함', price: 2200, was: 499900, sold: '9', star: 5, hot: true, pic: c => { c.scale(1.6, 1.6); c.translate(-36, 3); drawM2(c); } }),
    { name: '12.7mm 탄띠', desc: 'M2HB용 100발', price: 190, was: 12900, sold: '311', star: 5, no: () => !G.def.mgs.m2 && 'M2HB 필요', buy() { G.def.mgs.m2.res += 100; }, pic: c => { ammoPic(c, ['#3b4428', '#69754a'], '.50 CAL'); for (let i = 0; i < 9; i++) { V(c, ['#f7d983', '#a87428'], -33 + i * 7.5, 13 + Math.sin(i) * 1.5, 4, 11); P(c, ['#e8a266', '#8a4a22'], [[-33 + i * 7.5, 13 + Math.sin(i) * 1.5], [-31 + i * 7.5, 6 + Math.sin(i) * 1.5], [-29 + i * 7.5, 13 + Math.sin(i) * 1.5]]); } } } ],
  [ { name: '조립식 바리케이드', open: 'bar', desc: () => builtText('bar'), price: BUILD_COST('bar'), was: 2990, sold: '6.4만', star: 4.5, no: () => '', act: '맵에 놓기', pic: c => blit(c, barPic(0), -22, -18) },
    { name: '철제 펜스', open: 'fence', desc: () => builtText('fence'), price: BUILD_COST('fence'), was: 990, sold: '11만', star: 3.9, no: () => '', act: '맵에 놓기', pic: c => blit(c, fencePic(0), -FENX, 21 - FENY) },
    { name: '대인 지뢰', open: 'mine', desc: () => builtText('mine'), price: BUILD_COST('mine'), was: 1990, sold: '7.7만', star: 4.4, no: () => '', act: '맵에 놓기', pic: c => { c.scale(3.4, 3.4); blit(c, minePic(), -6.5, -4); } },
    { name: '거점 수리 자재', desc: '거점 내구도 +200', price: 80, was: 5500, sold: '1.7만', star: 4.6, no: () => G.def.camp.hp >= G.def.camp.max && '멀쩡함', buy() { const k = G.def.camp; k.hp = Math.min(k.max, k.hp + 200); }, pic: c => { c.scale(.72, .72); blit(c, Outer.wall(0), -20, -36); } },
    { name: '구조물 수리', desc: () => `세워 둔 ${G.def.bars.length}개 전부`, price: 45, was: 1590, sold: '3.9만', star: 4.6, no: () => !G.def.bars.some(b => b.hp < BUILD[b.k].hp) && '고칠 것 없음', buy() { for (const b of G.def.bars) b.hp = BUILD[b.k].hp; }, pic: c => { blit(c, barPic(2), -22, -18); c.save(); c.translate(12, -4); c.rotate(.7); V(c, ['#c08a4c', '#7b5128'], -1.5, -2, 3, 20); V(c, ['#c3c9d3', '#6a6f79'], -7, -7, 14, 6); c.restore(); } } ]
];
function BUILD_COST(k) { return () => BUILD[k].cost; }
function builtText(k) { const n = G.def.stock[k] || 0; return `설치 ${Field.count(k)}${n ? `, 보유 ${n}` : ''}`; } // 구조물은 사는 대신 배치 화면(field.js)을 연다
const val = v => typeof v === 'function' ? v() : v, priceOf = w => Math.round(val(w.price) * (w.fixed || /기관총/.test(w.name) ? 1 : 1 + .06 * Math.max(0, doneWave() - 1)) / 5) * 5; // 총을 뺀 물건은 스테이지마다 조금씩 비싸진다
function mgWare(kind, w) { const own = () => G.def.mgs[kind], cost = w.price; return { ...w, desc: () => own() ? '이미 산 총. 삼각대에 바꿔 건다' : w.desc, price: () => own() ? 0 : cost, no: () => G.def.mg && G.def.mg.kind === kind && '배치 완료', buy() { mountMg(kind); } }; } // 기관총은 둘 다 살 수 있고, 산 뒤에는 공짜로 바꿔 건다
function medPic(c, col) { V(c, ['#fdfdf9', '#d0d2ca'], -21, -12, 42, 28); R(c, '#9da097', -21, 15, 42, 1); R(c, '#8a8d86', -7, -16, 14, 2); R(c, '#8a8d86', -7, -16, 2, 4); R(c, '#8a8d86', 5, -16, 2, 4); R(c, col, -3.5, -8, 7, 20); R(c, col, -10, -1.5, 20, 7); }
function ammoPic(c, k, s) { V(c, [k[1], k[0]], -24, -13, 48, 26); R(c, 'rgba(255,255,255,.35)', -24, -13, 48, 1); R(c, '#fff8e6', -20, -7, 40, 13); T(c, s, 0, 4, '#2a1a10', 11, 'center', null); }
function gunShow(c, t) { const tip = muzzleOf(t)[0] / GUNS[t].size, k = Math.min(2.4, 104 / (15 + tip)); c.scale(k, k); c.translate(tip > 24 ? (15 - tip) / 2 : -5, 1); handGun(c, t, 0); }
function magShow(c, t) { const g = gunOf(t), n = g ? g.d.cap : GUNS[t].cap; c.save(); if (g && g.mods.mag === 'pmag') { c.translate(-8, -5); c.scale(.56, .56); } else if (magNeck(t, g && g.mods.mag)) { c.translate(-8, -19); c.scale(.64, .64); c.translate(0, magNeck(t, g && g.mods.mag)); } else { c.translate(-8, -20); c.scale(.8, .8); } drawMag(c, t, n, n, true, g && g.mods.mag, g && g.mods.ammo); c.restore(); }

function shopButtons() {
  if (SHOP.tab === MODTAB) return Modding.buttons(modHost());
  const list = TABS.map((t, i) => ({ t, kind: 'tab', on: SHOP.tab === i, fn: () => { SHOP.tab = i; if (i === MODTAB) { Modding.close(); game.sel = 99; } }, x: 8 + i * 84, y: 55, w: 80, h: 20 }));
  if (SHOP.tab === ARMTAB) armButtons(list); else WARES[SHOP.tab].forEach((w, i, a) => list.push({ kind: 'ware', ware: w, fn: () => w.open ? Field.open(w.open) : buy(w), x: 8 + i * (a.length > 6 ? 89.5 : a.length > 5 ? 104.5 : a.length > 4 ? 126 : 158), y: 82, w: a.length > 6 ? 87 : a.length > 5 ? 101 : a.length > 4 ? 120 : 150, h: 156 }));
  list.push({ t: '저장하고 나가기', kind: 'out', fn: () => { defSave(); go('title'); }, x: 8, y: 326, w: 116, h: 26 }, G.def.phase === 'prep' ? { t: `돌아가기 (${Math.ceil(G.def.t)}초)`, kind: 'next', fn: leaveShop, x: 462, y: 322, w: 170, h: 32 } : { t: `스테이지 ${G.def.wave + 1} 시작`, kind: 'next', fn: nextWave, x: 462, y: 322, w: 170, h: 32 }); return list;
}
const PRAISE = ['구매 완료! 총알배송으로 이미 도착했습니다', '구매 완료! 방금 생존자 1,204명도 샀습니다', '구매 완료! 리뷰를 쓰면 0.1코인을 드립니다', '구매 완료! 친구 99명을 부르면 무료였습니다'];
function toast(s) { SHOP.toast = s; SHOP.at = game.time; }
function buy(w) {
  const d = G.def, p = priceOf(w), no = val(w.no), had = val(w.own); if (no) { toast(no); return Snd.slot(); } if (d.coins < p) { toast(`코인이 ${p - d.coins} 모자랍니다`); return Snd.slot(); }
  d.coins -= p; w.buy(); defSave(); if (had) { toast(`${w.name}: ${SHOP.arm + 1}번 슬롯에 장착했습니다`); Snd.magIn('pistol', false); return; } toast(pickOf(PRAISE)); Snd.coin();
}
function shopKey(code) { // 화살표로 고르고 Enter로 산다. 누른 쪽에서 가장 가까운 단추로 옮겨 간다
  if (SHOP.tab === MODTAB && !/^Digit/.test(code) && !(code === 'Tab' && G.def.phase === 'prep')) return Modding.key(code);
  if ((code === 'Tab' || code === 'Escape') && G.def.phase === 'prep') { Snd.ui(); return leaveShop(); } const b = shopButtons(), s = clamp(game.sel, 0, b.length - 1); if (/^Digit[1-6]$/.test(code)) { SHOP.tab = code[5] - 1; Modding.close(); game.sel = SHOP.tab === MODTAB ? 99 : SHOP.tab; return Snd.ui(); }
  if (code === 'Enter') { if (!['ware', 'part'].includes(b[s].kind)) Snd.ui(); return b[s].fn(); }
  const way = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] }[code]; if (!way) return; game.sel = nextButton(b, s, way); Snd.ui();
}
// ---------- 개조 ----------
const longMag = () => G.guns.find(g => g.d.slot === 'long' && !g.isTube) || owned().find(g => g.d.slot === 'long' && !g.isTube); // 탄창을 살 장총. 지닌 총이 먼저다
const modGun = () => gunOf(SHOP.gun) || gunOf('pistol') || owned()[0];
const modHost = () => { const all = owned().filter(g => !g.d.fixed), g = all.find(q => q === modGun()) || all[0], d = G.def; if (g) SHOP.gun = g.type; const out = () => { SHOP.tab = ARMTAB; game.sel = ARMTAB; }; // 개조 화면(modding.js)에 넘기는 것
  return { type: g && g.type, m: g ? g.mods : {}, guns: all.map(q => ({ type: q.type, t: q.d.short })), set: t => { SHOP.gun = t; Snd.ui(); }, need: [], own: (s, q) => hasPart(g, s, q.id), coins: d.coins, put: (s, id) => buyPart(g, s, id ? modOf(g.type, s, id) : null), move: (s, n) => { setSlide(g.mods, s, n); defSave(); }, spec: modFit, foot: g && (g.isTube ? `산탄 ${g.d.cap}발` : `${g.d.cap}발 ${g.d.belt ? '탄통' : '탄창'} ${g.d.maxMags}개까지`), clock: d.phase === 'prep' ? `다음 스테이지까지 ${Math.ceil(d.t)}초` : `스테이지 ${d.wave} 완료`, done: '상점으로', back: out, msg: game.time - SHOP.at < 2.4 ? SHOP.toast : '' };
};
const hasPart = (g, slot, id) => g.own.includes(slot + '.' + id) || canOwned(g.type, slot, id, (t, k) => owned().some(q => q.type === t && q.own.includes(k))); // 소음기는 같은 구경의 총끼리 함께 쓴다
function buyPart(g, slot, q) { // 산 파츠는 그 총에 남아 언제든 다시 달 수 있다
  const d = G.def, id = q ? q.id : '', key = slot + '.' + id; if ((g.mods[slot] || '') === id) { toast('이미 장착했습니다'); return Snd.slot(); }
  const paid = q && !hasPart(g, slot, id); if (paid) { if (d.coins < q.price) { toast(`코인이 ${q.price - d.coins} 모자랍니다`); return Snd.slot(); } d.coins -= q.price; g.own.push(key); }
  modSet(g, slot, id); defSave(); if (paid) { toast(`${q.name} 구매, 장착 완료`); Snd.coin(); } else { toast(q ? `${q.name} 장착` : '기본 부품으로 되돌렸습니다'); Snd.magIn(g.isTube ? 'pistol' : g.type, false); }
}
const NEWS = ['PMAG 후기: "좀비보다 튼튼해요" 별점 5', '60발 드럼 후기: "걸리는 것도 두 배" 별점 3', '축하합니다! 100% 할인 쿠폰 당첨 (사용 불가)', '리뷰: "지뢰 배송 상자가 지뢰였어요" 별점 1', '리뷰: "M240B 샀더니 이웃이 조용해졌어요" 별점 5', '리뷰: "M1014는 팔이 안 아파요. 지갑이 아파요" 별점 5', '리뷰: "MCX는 안 걸려요. 카드 한도가 걸렸어요" 별점 5', '룰렛을 돌리면 룰렛을 한 번 더 돌릴 수 있습니다', '주문 폭주로 할인 폭이 매일 조금씩 줄어듭니다', '90일 이내 무료 반품. 단, 살아 있는 고객에 한함'];
function drawShop() {
  if (SHOP.tab === MODTAB) return Modding.draw(cx, modHost());
  const c = cx, d = G.def, W = VW, tm = 9999 - Math.floor(game.time * 1.7) % 9000, two = v => String(v).padStart(2, '0'), list = shopButtons(); if (game.sel >= list.length) game.sel = list.length - 1;
  R(c, '#f4f4f4', 0, 0, W, GH); R(c, OR, 0, 0, W, 36);
  // 로고: 주황 타일에 흰 그림 네 개와 글자
  R(c, '#fff', 8, 3, 46, 30); R(c, OR, 9, 4, 44, 28); { const y = 7; R(c, '#fff', 14, y + 2, 2, 7); R(c, '#fff', 14.5, y, 1, 2); R(c, '#fff', 21, y + 1, 7, 6); R(c, '#fff', 22.5, y + 7, 4, 2); R(c, OR, 22, y + 3, 1.5, 2); R(c, OR, 25.5, y + 3, 1.5, 2); R(c, '#fff', 34, y, 2.5, 9); R(c, '#fff', 31, y + 3.5, 8.5, 2.5); R(c, '#fff', 43, y + 3, 6, 6); R(c, '#fff', 44.5, y, 3, 3); } T(c, 'AMUE', 31, 29, '#fff', 11, 'center', null);
  T(c, '억만장자처럼 쏘세요', 62, 23, '#fff', 11, 'left', null); R(c, '#fff', 196, 7, 236, 22); T(c, '좀비 퇴치 용품', 206, 22, '#9a9a9a', 11, 'left', null); R(c, '#222', 396, 9, 34, 18); T(c, '검색', 413, 22, '#fff', 11, 'center', null); R(c, '#fff', 478, 7, 154, 22); R(c, '#ffd25e', 486, 12, 12, 12); R(c, OR, 490, 15, 4, 6); T(c, `${d.coins} 코인`, 622, 22, OR, 11, 'right', null);
  R(c, '#ffe7d1', 0, 36, W, 17); T(c, '번개특가', 8, 49, '#d92c1c', 11, 'left', null); [two(tm / 3600 | 0), two((tm / 60 | 0) % 60), two(tm % 60)].forEach((s, i) => { R(c, '#222', 62 + i * 22, 38, 18, 13); T(c, s, 71 + i * 22, 49, '#fff', 11, 'center', null); }); T(c, NEWS[Math.floor(game.time / 5) % NEWS.length], 632, 49, '#a04a00', 11, 'right', null);
  list.forEach((b, i) => {
    const on = i === game.sel, { x, y, w, h } = b;
    if (b.kind === 'tab') { T(c, b.t, x + w / 2, y + 14, b.on ? OR : on ? '#222' : '#666', 11, 'center', null); if (b.on || on) R(c, b.on ? OR : '#bbb', x + 8, y + h - 2, w - 16, 2); return; }
    if (b.kind === 'ware') {
      const k = b.ware, p = priceOf(k), no = val(k.no), poor = d.coins < p, ph = h - 82; R(c, on ? OR : '#dcdcdc', x - 1, y - 1, w + 2, h + 2); R(c, '#fff', x, y, w, h); V(c, k.hot ? ['#ffe2c2', '#ffc48a'] : ['#f3efe9', '#e4ddd3'], x, y, w, ph); c.save(); c.beginPath(); c.rect(x, y, w, ph); c.clip(); c.translate(x + w / 2, y + ph / 2 + 3); k.pic(c); c.restore(); const mine = val(k.own);
      const off = mine ? '보유' : `-${Math.floor((1 - p / k.was) * 100)}%`; R(c, mine ? '#1f8f4c' : '#e02a1a', x, y, 36, 15); T(c, off, x + 18, y + 12, '#fff', 11, 'center', null); if (k.hot) { R(c, OR, x + w - 46, y, 46, 15); T(c, '베스트', x + w - 23, y + 12, '#fff', 11, 'center', null); }
      T(c, k.name, x + 6, y + h - 67, '#222', 11, 'left', null); T(c, val(k.desc), x + 6, y + h - 54, '#777', 9, 'left', null); T(c, `${p}`, x + 6, y + h - 35, OR, 11, 'left', null); c.font = '12px G11'; const pw = c.measureText(`${p}`).width, slim = w < 90, ux = x + pw + (slim ? 14 : 38); if (!slim) T(c, '코인', x + 9 + pw, y + h - 35, OR, 9, 'left', null); T(c, `${k.was}`, ux, y + h - 35, '#aaa', 9, 'left', null); c.font = '10px G9'; R(c, '#aaa', ux - 1, y + h - 39, c.measureText(`${k.was}`).width + 2, .5);
      for (let j = 0; j < 5; j++) { const X = x + 6 + j * 7; P(c, j < Math.round(k.star) ? '#ffb400' : '#ddd', [[X + 3, y + h - 30], [X + 4, y + h - 28], [X + 6, y + h - 27.5], [X + 4.5, y + h - 26], [X + 5, y + h - 23.5], [X + 3, y + h - 25], [X + 1, y + h - 23.5], [X + 1.5, y + h - 26], [X, y + h - 27.5], [X + 2, y + h - 28]]); } T(c, slim ? `${k.sold}개` : `${k.sold} 판매`, x + 44, y + h - 23, '#777', 9, 'left', null);
      R(c, no ? '#cfcfcf' : poor ? '#f3b98a' : OR, x + 6, y + h - 19, w - 12, 15); T(c, no || (poor && !k.open ? '코인 부족' : val(k.act) || '바로 구매'), x + w / 2, y + h - 7, no ? '#666' : '#fff', 11, 'center', null); return;
    }
    if (b.kind === 'next') { R(c, on ? '#e06500' : OR, x, y, w, h); T(c, b.t, x + w / 2, y + 21, '#fff', 11, 'center', null); } else { R(c, b.on ? OR : on ? '#888' : '#c8c8c8', x, y, w, h); R(c, b.on ? '#fff3e8' : '#fff', x + 1, y + 1, w - 2, h - 2); T(c, b.n ? `${b.t} ${b.n}` : b.t, x + w / 2, y + h / 2 + 4, b.on ? OR : '#444', b.n ? 9 : 11, 'center', null); if (b.held) R(c, '#1f8f4c', x + 3, y + 3, 2.5, 2.5); }
  });
  // 아래: 내 상태
  R(c, '#fff', 8, 246, 624, 66); R(c, '#e4e4e4', 8, 246, 624, .5); const st = (x, s, k, m, col) => { T(c, s, x, 263, '#444', 11, 'left', null); R(c, '#e4e4e4', x + 30, 256, 100, 7); R(c, col, x + 30, 256, 100 * clamp(k / m, 0, 1), 7); T(c, `${Math.ceil(k)}`, x + 136, 263, '#222', 11, 'left', null); };
  st(18, '나', G.p.hp, 100, '#e0483a'); st(196, '동료', d.ally.hp, d.ally.max, '#3c8ee0'); st(374, '거점', d.camp.hp, d.camp.max, '#2f9e5b'); T(c, `최고 기록 ${game.best.defend || 0}`, 622, 263, '#777', 11, 'right', null);
  const am = {}; for (const g of owned()) { const k = g.d.ammo; if (am[k] === undefined) am[k] = g.inv.loose || 0; am[k] += g.isTube ? g.tube : g.inv.mags.reduce((n, q) => n + q, 0) + (g.mag ? g.mag.n : 0); } T(c, `${Object.keys(am).map(k => `${AMMOS[k]} ${am[k]}발`).join('   ')}${Object.keys(d.mgs).map(k => `   ${MGS[k].cal} ${d.mgs[k].belt + d.mgs[k].res}발`).join('')}`, 18, 284, '#222', 11, 'left', null);
  const nw = doneWave() + 1, wait = d.phase === 'prep'; T(c, `${wait ? `스테이지 ${nw} 준비 중, ${Math.ceil(d.t)}초 뒤 시작` : `스테이지 ${d.wave} 완료`}. 다음 스테이지: 좀비 ${countOf(nw)}마리 이상, 체력 ${Math.round(hardOf(nw) * 100)}%`, 18, 303, wait && d.t < 10 ? '#d4321f' : '#777', 11, 'left', null);
  if (game.time - SHOP.at < 2.4) { c.font = '12px G11'; const w = c.measureText(SHOP.toast).width + 24; R(c, 'rgba(20,20,20,.88)', 293 - w / 2, 326, w, 24); T(c, SHOP.toast, 293, 342, '#fff', 11, 'center', null); }
}
