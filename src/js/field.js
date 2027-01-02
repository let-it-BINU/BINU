// 방어 구조물 배치: 방어를 시작하기 전에 도로를 둘러보며 바리케이드, 철제 펜스, 지뢰를 미리 놓는다. 싸우는 동안에는 놓을 수 없다
// 캠페인은 방어 준비 화면(raid.js의 eve)에서, 단독 방어 모드는 상점(shop.js)의 '방어 구조물'에서 연다. 캠페인에서는 동료의 기관총과 탄띠도 여기서 산다
const BUILD = { // cost: 값, max: 맵에 놓을 수 있는 수, hp: 견디는 피해, half: 차지하는 폭의 절반
  bar: { name: '바리케이드', use: '길을 막는다. 튼튼하다', cost: 60, max: 6, hp: 380, half: 17 },
  fence: { name: '철제 펜스', use: '3마리 이상 밀면 무너진다', cost: 20, max: 8, hp: 240, half: 10 },
  mine: { name: '지뢰', use: '밟으면 둘레까지 터진다', cost: 45, max: 8, hp: 1, half: 8 }
}, BKEYS = Object.keys(BUILD);
const Field = (() => {
  const S = .75, TOP = 32, VIEWH = VH * S, WIDE = VW / S, MAP = [8, 228, 624, 14]; // S: 도로를 줄여 보이는 배율, MAP: 아래의 축소 지도 [x, y, 폭, 높이]
  const TINT = { dusk: '#c4b0bc', night: '#8088b0', dawn: '#c0bed0' }; // 방어할 때의 하늘빛을 옅게 입힌다
  let tool = 'bar', cam = 0, scene = null, plan = null, at0 = 0, note = '', noteT = -9;
  const day = () => Camp.on, mx = m => typeof m === 'number' ? m : m.x, W = () => plan.w * TS;
  const store1 = () => day() ? Camp.s : G.def, coins = () => day() ? Camp.s.coins : G.def.coins, cost = k => day() ? BUILD[k].cost : priceOf({ name: '', price: BUILD[k].cost }), keep = () => day() ? Camp.save() : defSave();
  function pay(n) { if (day()) return Camp.spend(n); if (G.def.coins < n) { Snd.slot(); return false; } G.def.coins -= n; Snd.coin(); return true; }
  const count = k => k === 'mine' ? store1().mines.length : store1().bars.filter(b => b.k === k).length;
  function open(k) { letGo(); if (BUILD[k]) tool = k; else if (tool === 'clear') tool = 'bar'; plan ??= STAGES.find(q => q.arena).build(); scene ??= Outer.paint(plan); cam = 0; note = ''; at0 = game.time; game.mode = 'field'; game.sel = 99; Snd.pick('crate'); }
  function close() { letGo(); game.mode = day() ? 'muster' : 'shop'; game.sel = 99; }
  function why(k, x) { // 놓을 수 없는 까닭. 놓을 수 있으면 빈 값
    const s = store1(), B = BUILD[k]; if (x < CAMPX + 30 || x > W() - 200 || k !== 'mine' && Math.abs(x - NESTX - 40) < 50) return '여기에는 놓을 수 없다';
    if (k === 'mine' ? s.mines.some(m => Math.abs(mx(m) - x) < 16) : s.bars.some(b => Math.abs(b.x - x) < 34)) return '자리가 좁다';
    if (count(k) >= B.max) return `${B.name}: ${B.max}개까지 놓을 수 있다`; if (!(s.stock[k] > 0) && coins() < cost(k)) return `코인이 ${cost(k) - coins()} 모자란다`; return '';
  }
  const nearest = x => { const s = store1(), l = [...s.bars.map(b => ({ b, k: b.k, x: b.x })), ...s.mines.map(m => ({ b: m, k: 'mine', x: mx(m) }))].map(q => ({ ...q, d: Math.abs(q.x - x) })).sort((a, b) => a.d - b.d)[0]; return l && l.d < BUILD[l.k].half + 3 ? l : null; }, whole = q => q.k === 'mine' || q.b.hp >= BUILD[q.k].hp;
  const tell = s => { note = s; noteT = game.time; };
  function act(x) { // 맵을 눌렀다
    const s = store1(); if (tool === 'clear') { const q = nearest(x); if (!q) return tell('치울 구조물을 누른다'); const l = q.k === 'mine' ? s.mines : s.bars; l.splice(l.indexOf(q.b), 1); if (whole(q)) s.stock[q.k] = (s.stock[q.k] || 0) + 1; tell(whole(q) ? `${BUILD[q.k].name}: 거두어 두었다. 다시 놓을 때는 값이 들지 않는다` : `부서진 ${BUILD[q.k].name}: 치웠다`); Snd.cloth(); return keep(); }
    const no = why(tool, x); if (no) { tell(no); return Snd.slot(); } if (s.stock[tool] > 0) s.stock[tool]--; else if (!pay(cost(tool))) return;
    if (tool === 'mine') s.mines.push(day() ? x : { x, t: 9 }); else s.bars.push(day() ? { k: tool, x, hp: BUILD[tool].hp } : defBar({ k: tool, x, hp: BUILD[tool].hp })); if (tool === 'fence') Snd.rattle(null); else Snd.place(tool === 'bar', null); note = ''; keep();
  }
  const wx = () => cam + mouse.x / S, inView = () => mouse.y >= TOP && mouse.y < TOP + VIEWH, look = x => { cam = clamp(x - WIDE / 2, 0, W() - WIDE); };
  function buttons() {
    const out = [{ kind: 'map', fn: () => act(Math.round(wx())), x: 0, y: TOP, w: VW, h: VIEWH }, { kind: 'mini', fn: () => look((mouse.x - MAP[0]) / MAP[2] * W()), x: MAP[0], y: MAP[1], w: MAP[2], h: MAP[3] }]; BKEYS.forEach((k, i) => out.push({ kind: 'tool', k, fn: () => { tool = k; note = ''; }, x: 8 + i * 138, y: 248, w: 134, h: 50 }));
    out.push({ kind: 'tool', k: 'clear', fn: () => { tool = 'clear'; note = ''; }, x: 422, y: 248, w: 66, h: 50 }); if (day()) Object.keys(Camp.MGW).forEach((k, i) => { out.push({ kind: 'gun', k, fn: () => { const no = Camp.takeMg(k); if (no) { tell(no); Snd.slot(); } else Snd.magIn('rifle', false); }, x: 8 + i * 313, y: 302, w: 178, h: 50 }, { kind: 'belt', k, fn: () => { const no = Camp.takeBelt(k); if (no) { tell(no); Snd.slot(); } else Snd.magIn('rifle', false); }, x: 189 + i * 313, y: 302, w: 129, h: 50 }); });
    out.push({ kind: 'done', fn: close, x: 492, y: 248, w: 140, h: 50 }); return out;
  }
  const over1 = () => buttons().findIndex(b => mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h);
  function key(code) { if (code === 'Escape' || code === 'Enter' || code === 'Tab') { Snd.ui(); return close(); } const i = ['Digit1', 'Digit2', 'Digit3', 'Digit4'].indexOf(code); if (i >= 0) { tool = [...BKEYS, 'clear'][i]; note = ''; Snd.ui(); } } // A와 D(화살표)는 draw에서 누르고 있는 동안 읽는다
  const wheel = dir => { cam = clamp(cam + dir * 90, 0, W() - WIDE); };
  function put(c, k, b, x) { // 구조물 하나
    if (k === 'mine') { blit(c, minePic(), x - 6.5, GROUND - 6); R(c, '#ff4a3e', x - .5, GROUND - 5, 1, 1); } else drawBar(c, { k, hp: b.hp, x, sh: 0 });
  }
  function icon(c, k, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; if (k === 'mine') { c.scale(2, 2); blit(c, minePic(), -6.5, -7); } else if (k === 'bar') blit(c, barPic(0), -22, -38); else blit(c, fencePic(0), -FENX, -FENY); c.restore(); }
  function draw() {
    const c = cx, s = store1(), dt = clamp(game.time - at0, 0, .1), dir = (keys.KeyD || keys.ArrowRight || inView() && mouse.x > VW - 16 ? 1 : 0) - (keys.KeyA || keys.ArrowLeft || inView() && mouse.x < 16 ? 1 : 0); at0 = game.time; cam = clamp(cam + dir * 620 * dt, 0, W() - WIDE);
    R(c, '#12141c', 0, 0, VW, GH); T(c, day() ? `${Camp.label(s.day)}: 방어 구조물` : '방어 구조물', 8, 21, '#fff'); T(c, 'A D나 화면 끝으로 둘러보고, 고른 것을 맵에 놓는다', 320, 21, '#a9b0c0', 9, 'center'); T(c, `${coins()} 코인`, 632, 21, '#ff9a3c', 11, 'right');
    const id = day() ? Camp.defTime() : Day.turnOf(G.def.wave + (G.def.phase === 'prep' ? 0 : 1)); c.save(); c.beginPath(); c.rect(0, TOP, VW, VIEWH); c.clip(); c.translate(0, TOP); c.scale(S, S); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; Outer.still(c, id, cam, day() ? Camp.rains(true) : Rain.on); c.drawImage(scene, cam * HD, 0, WIDE * HD, VH * HD, 0, 0, WIDE, VH); if (TINT[id]) { c.globalCompositeOperation = 'multiply'; c.fillStyle = TINT[id]; c.fillRect(0, 0, WIDE, VH); c.globalCompositeOperation = 'source-over'; }
    c.translate(-cam, 0); Outer.front(c, W()); const hp = day() ? s.camp : s.camp.hp; blit(c, Outer.wall(hp > CAMPHP * .66 ? 0 : hp > CAMPHP * .33 ? 1 : 2), CAMPX - 30, GROUND - 70); blit(c, nestPic(), NESTX + 25, GROUND - 25); for (const b of plan.barrels) { V(c, ['#c23d33', '#8e2420'], b.x - 7, b.y - 21, 14, 21); for (const k of [0, 6.5, 13.5, 20]) R(c, '#4e1210', b.x - 7, b.y - 21 + k, 14, 1); P(c, '#ffd25e', [[b.x, b.y - 14], [b.x + 3.5, b.y - 8], [b.x - 3.5, b.y - 8]]); }
    const gk = day() ? Camp.gunner() : s.mg && s.mg.kind, K = gk && MGS[gk]; if (K) { picSmall(c, gk === 'm2' ? tripodPic2() : tripodPic(), NESTX + K.piv[0] - (gk === 'm2' ? 27 : 22) * .72, GROUND + K.piv[1] - 2, .72, -K.piv[1] / 22); const [x, y] = mgAt(-.02, 0, 0, 0, K); c.save(); c.translate(NESTX + x, GROUND + y); mgSmall(c, K, { belt: 9 }); c.restore(); }
    for (const m of s.mines) put(c, 'mine', m, mx(m)); for (const b of s.bars) { put(c, b.k, b, b.x); if (b.hp < BUILD[b.k].hp) bar(c, b.x - 11, GROUND - 50, 22, 2, b.hp / BUILD[b.k].hp, '#e2b04a'); }
    let msg = game.time - noteT < 3 ? note : ''; if (inView()) { const x = Math.round(wx()); if (tool === 'clear') { const q = nearest(x); if (q) { const w = BUILD[q.k].half; R(c, '#ffcf6b', q.x - w, GROUND + 1, w * 2, 1.5); msg = msg || `${BUILD[q.k].name} 치우기${whole(q) ? '' : ': 부서져서 다시 쓸 수 없다'}`; } } else { const no = why(tool, x), col = no ? '#ff5a4d' : '#7cf0a0', w = BUILD[tool].half; c.save(); c.globalAlpha = no ? .3 : .65; put(c, tool, { hp: BUILD[tool].hp }, x); c.restore(); R(c, col, x - w, GROUND + 1, w * 2, 1.5); for (const v of [-w, w - 1]) R(c, col, x + v, GROUND - 2, 1, 3); if (no) msg = no; } } c.restore();
    if (msg) { c.font = '12px G11'; const w = c.measureText(msg).width + 18; R(c, 'rgba(12,14,20,.86)', 320 - w / 2, TOP + 8, w, 19); T(c, msg, 320, TOP + 22, '#ffe3a1', 11, 'center', null); }
    { const [x, y, w, h] = MAP, k = w / W(), X = v => x + v * k; R(c, '#1b1e27', x, y, w, h); R(c, '#3a4052', x, y + h - 4, w, 4); R(c, '#7cb8f0', x, y + 2, CAMPX * k, h - 2); R(c, '#17181f', X(W() - 78), y + 2, 78 * k, h - 2); for (const b of plan.barrels) R(c, '#c23d33', X(b.x) - 1, y + 7, 2, 4); for (const m of s.mines) R(c, '#ff6a5e', X(mx(m)) - 1, y + 8, 2, 2); for (const b of s.bars) R(c, b.k === 'bar' ? '#d8a45e' : '#c8d0da', X(b.x) - 1, y + 3, 2.5, 8); const v0 = X(cam), v1 = X(cam + WIDE); for (const q of [[v0, y, v1 - v0, 1], [v0, y + h - 1, v1 - v0, 1], [v0, y, 1, h], [v1 - 1, y, 1, h]]) R(c, '#ffcf6b', ...q); }
    const hov = over1(); buttons().forEach((b, i) => { if (b.kind === 'map' || b.kind === 'mini') return; const { x, y, w, h, k } = b, on = i === hov, own = b.kind === 'tool' && k === tool; if (b.kind === 'done') { R(c, on ? '#ffcf6b' : '#e9b23f', x, y, w, h); T(c, '배치 마침', x + w / 2, y + 29, '#1a1206', 11, 'center', null); return; }
      const g = b.kind !== 'tool' && Camp.mgInfo(k), hot = own || b.kind === 'gun' && g.on; R(c, on ? '#e9b23f' : hot ? '#7a8fb8' : '#3a4052', x, y, w, h); R(c, hot ? '#33415e' : '#232733', x + 1, y + 1, w - 2, h - 2);
      if (k === 'clear') { T(c, '치우기', x + w / 2, y + 22, '#fff', 11, 'center'); T(c, '4', x + w / 2, y + 38, '#8790a3', 9, 'center'); return; }
      if (b.kind === 'tool') { const B = BUILD[k], n = s.stock[k] || 0; icon(c, k, x + w - 18, y + 31, k === 'mine' ? 1 : k === 'fence' ? .52 : .58); T(c, `${i - 1} ${B.name}`, x + 8, y + 16, '#fff'); T(c, n ? `보유 ${n}개` : `${cost(k)}코인`, x + 8, y + 30, n ? '#8fe0a0' : coins() < cost(k) ? '#ff8b7a' : '#ff9a3c', 9); T(c, `${count(k)} / ${B.max}`, x + 70, y + 30, '#8790a3', 9); T(c, B.use, x + 8, y + 43, '#a9b0c0', 9); return; }
      const M = MGS[k], q = Camp.MGW[k]; if (b.kind === 'gun') { c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); c.globalAlpha = g.crew ? 1 : .4; c.translate(x + (k === 'm2' ? 104 : 118), y + 34); const z = k === 'm2' ? .92 : 1.4; c.scale(z, z); M.draw(c, { belt: 6 }); c.restore(); T(c, M.name, x + 8, y + 16, g.crew ? '#fff' : '#8790a3'); T(c, !g.crew ? `동료 ${q.crew}명 필요` : g.own ? g.on ? '동료가 맡음' : '누르면 바꿔 건다' : `${q.cost}코인`, x + 8, y + 30, !g.crew ? '#ff8b7a' : g.own ? '#8fe0a0' : s.coins < q.cost ? '#ff8b7a' : '#ff9a3c', 9); T(c, g.own ? `탄약 ${g.n}발` : `${q.first}발 포함`, x + 8, y + 43, '#a9b0c0', 9); return; }
      T(c, `${M.cal} 탄띠`, x + 8, y + 16, g.own ? '#fff' : '#8790a3'); T(c, !g.own ? `${M.name} 필요` : g.n >= q.max ? '가득 찼다' : `${q.n}발 ${q.belt}코인`, x + 8, y + 30, !g.own || g.n >= q.max ? '#8790a3' : s.coins < q.belt ? '#ff8b7a' : '#ff9a3c', 9); T(c, `${g.n} / ${q.max}발`, x + 8, y + 43, '#a9b0c0', 9); picSmall(c, k === 'm2' ? canPic2() : canPic(), x + w - 32, y + 24, 1.4); });
    if (!day()) { T(c, '기관총과 탄띠는 상점의 기관총 칸에서 산다. 싸우는 동안에는 구조물을 놓을 수 없다', 8, 322, '#a9b0c0', 9); if (G.def.phase === 'prep') T(c, `준비 시간 ${Math.ceil(G.def.t)}초`, 632, 322, G.def.t < 10 ? '#ff8b7a' : '#ffcf6b', 11, 'right'); }
  }
  return { open, close, buttons, key, wheel, draw, icon, why, act, look, count, get tool() { return tool; }, set tool(v) { tool = v; } };
})();
