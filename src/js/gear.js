// 특수 장비: 쇠지렛대, 슬레지해머, 탄약 가방, 의료 가방. 평소에는 등에 메고, 3번으로 손에 든다. 소탕에서만 쓴다
// 쇠지렛대는 문을 막은 판자를 한 번에 모두 뜯고, 슬레지해머는 가구로 막히거나 잠긴 문을 한 번에 연다. 둘 다 좀비를 때릴 수 있다. 가방은 좌클릭을 꾹 눌러 내려놓고 F로 쓴다(raid.js의 dropSack, useSack)
const Gear = (() => {
  const KIND = { // T: 휘두르는 데 걸리는 초, hit: 닿는 순간, cost: 상체 스태미나, max: 한 번에 맞는 수, price: 캠페인에서 사는 값
    bar: { name: '쇠지렛대', use: '막은 판자를 한 번에 모두 뜯는다', T: .56, hit: .24, cost: 11, dmg: 66, reach: 38, stun: .75, push: 170, max: 2, price: 120, len: 20 },
    sledge: { name: '슬레지해머', use: '가구로 막히거나 잠긴 문을 한 번에 연다', T: .98, hit: .46, cost: 21, dmg: 175, reach: 41, stun: 1.2, push: 270, max: 3, price: 160, len: 21 },
    ammo: { name: '탄약 가방', use: '내려놓으면 모든 탄약을 다시 채운다', bag: 1, uses: 4, price: 20, len: 20 }, // uses: 가방 하나로 채워 줄 수 있는 사람 수
    med: { name: '의료 가방', use: '체력을 모두 회복하고 감염을 치료한다', bag: 1, uses: 4, price: 20, len: 20 }
  };
  const KEYS = ['bar', 'sledge', 'ammo', 'med'], PLACE = 1.1; // PLACE: 가방을 내려놓느라 좌클릭을 누르고 있는 초
  const isBag = k => !!(KIND[k] && KIND[k].bag);
  // ---------- 고른 것: 플레이어의 특수 장비, 동료 둘의 총과 특수 장비 ----------
  const FIRST = { me: 'bar', mates: [{ gun: 'rifle', gear: 'sledge' }, { gun: 'mcx', gear: 'bar' }] }, owned1 = k => !k || !Camp.on || (isBag(k) ? Camp.bagCount(k) > 0 : (Camp.s.tools || []).includes(k));
  function kit() { const o = raw(), n = {}; if (Camp.on) [-1, 0, 1].slice(0, Camp.s.mates + 1).forEach(i => { const k = i < 0 ? o.me : o.mates[i].gear; if (isBag(k) && (n[k] = (n[k] || 0) + 1) > Camp.bagCount(k)) { if (i < 0) o.me = ''; else o.mates[i].gear = ''; } }); return o; } /* 캠페인의 가방은 가진 개수만큼만 멜 수 있다. 플레이어부터 차례로 나눈다 */
  function raw() { const o = (Camp.on ? Camp.s.kit : store.get('raidkit', null)) || {}, ok = k => k === '' || KIND[k] && owned1(k), f = (k, d) => ok(k) && k !== undefined ? k : owned1(d) ? d : ''; return { me: f(o.me, FIRST.me), mates: FIRST.mates.map((d, i) => { const m = (o.mates || [])[i] || {}; return { gun: GUNS[m.gun] && GUNS[m.gun].slot === 'long' ? m.gun : d.gun, gear: f(m.gear, d.gear) }; }), nv: Nvg.KIND[o.nv] && owned1(o.nv) ? o.nv : '' }; }
  function keep(o) { if (Camp.on) Camp.keepKit(o); else store.set('raidkit', o); }
  function choose(who, k) { // who: -1 플레이어, 0과 1 동료. 캠페인에서 처음 고르면 산다
    if (Camp.on && isBag(k)) { if (!owned(k, who) && !Camp.buyBag(k, KIND[k].price)) return false; } else if (!owned1(k) && !Camp.buyTool(k, KIND[k].price)) return false; const o = kit(); if (who < 0) o.me = k; else o.mates[who].gear = k; keep(o); return true;
  }
  const wear = k => { if (k && !owned1(k) && !Camp.buyTool(k, Nvg.KIND[k].price)) return false; const o = kit(); o.nv = k; keep(o); return true; }; // 야시경(nvg.js). 캠페인에서 처음 고르면 산다
  const arm = (i, gun) => { const o = kit(); o.mates[i].gun = gun; keep(o); };
  const owned = (k, who = -1) => { if (!Camp.on || !isBag(k)) return owned1(k); const o = kit(), used = [o.me, ...o.mates.slice(0, Camp.s.mates).map(q => q.gear)].filter((v, i) => v === k && i !== who + 1).length; return Camp.bagCount(k) > used; }; // who가 이 장비를 값 없이 고를 수 있는지
  // ---------- 가방 그림. (x, y): 한가운데 ----------
  function pic(c, k, x, y, s = 1) {
    const Q = (u, v, w, h, col) => R(c, col, x + u * s, y + v * s, w * s, h * s), O = '#0d0e10';
    if (k === 'ammo') { // 탄창 네 개를 고무띠로 물린 국방색 가방
      Q(-4.5, -9, 9, 1.4, O); Q(-4.5, -8, 1.4, 3, O); Q(3.1, -8, 1.4, 3, O); Q(-11, -6, 22, 14.5, O); Q(-10.2, -5.2, 20.4, 13, '#6c6a4c'); Q(-10.2, -5.2, 20.4, 1, '#8a8864'); Q(-3, -5.4, 6, 2, '#1c1d20'); Q(-2.2, -4.8, 4.4, .6, '#c9ccd0');
      for (let i = 0; i < 4; i++) { const u = -9.7 + i * 5.1; Q(u, -3, 4.2, 8, O); Q(u + .5, -2.5, 3.2, 7, '#55585c'); Q(u + .5, -2.5, 3.2, .7, '#85898e'); Q(u + 1.4, -1.2, .5, 2.4, '#3c3f43'); }
      Q(-10.2, .2, 20.4, 2.2, '#222326'); Q(-10.2, 3.2, 20.4, 4.6, '#77744f'); Q(-10.2, 3.2, 20.4, .8, '#96926a'); for (let i = 1; i < 4; i++) Q(-10.2 + i * 5.1, 3.2, .6, 4.6, '#454430'); Q(-10.2, 7, 20.4, .8, '#4a4834'); return;
    }
    Q(-5, -8.5, 10, 1.4, O); Q(-5, -7.5, 1.4, 3, O); Q(3.6, -7.5, 1.4, 3, O); Q(-12, -4.5, 24, 12, O); Q(-11.2, -3.8, 22.4, 10.6, '#d93a2b'); Q(-11.2, -3.8, 22.4, 1.2, '#f26552'); Q(-11.2, 5.4, 22.4, 1.4, '#9c241a'); Q(-7.6, -3.8, .7, 10.6, '#8e1f17'); Q(6.9, -3.8, .7, 10.6, '#8e1f17'); Q(-5.6, -4.4, 1.6, 4, O); Q(4, -4.4, 1.6, 4, O); // 붉은 구급 가방과 양옆 주머니, 검은 손잡이 띠
    Q(-11.2, 3, 22.4, 1.5, '#f4d93c'); Q(-1, -3, 2, 5.6, '#2a4fb0'); Q(-2.8, -1.2, 5.6, 2, '#2a4fb0'); Q(-2.2, -2.4, 1.4, 1.4, '#2a4fb0'); Q(.8, -2.4, 1.4, 1.4, '#2a4fb0'); Q(-2.2, 1, 1.4, 1.4, '#2a4fb0'); Q(.8, 1, 1.4, 1.4, '#2a4fb0'); Q(-.3, -2.4, .6, 4.4, '#f2f4f8'); // 노란 반사띠와 파란 생명의 별
  }
  // ---------- 그림: u는 자루를 따라, v는 휘두르는 쪽(앞) ----------
  function draw(c, k, x, y, a, s = 1, f = 1) { // (x, y): 자루 끝, a: 자루가 뻗은 각도, s: 크기, f: -1이면 앞뒤를 뒤집는다
    const C = Math.cos(a), S = Math.sin(a), q = (u, v) => [x + (C * u - S * v * f) * s, y + (S * u + C * v * f) * s], ln = (col, u0, v0, u1, v1, w) => L(c, col, ...q(u0, v0), ...q(u1, v1), Math.max(.5, w * s));
    if (isBag(k)) { const L2 = KIND[k].len / 2; return pic(c, k, x + Math.cos(a) * L2 * s, y + Math.sin(a) * L2 * s, s * (s < 2 ? .75 : .8)); }
    if (k === 'bar') {
      const O = '#17181b', A = ['#f1efea', '#bdb9b3', '#7b7772'], B = ['#d6d2cc', '#97938d', '#5d5955'];
      P(c, O, [q(-.4, -2.4), q(2.6, -2.2), q(5.8, -1.5), q(17, -1.4), q(17, 1.4), q(5.8, 1.5), q(2.6, 2.2), q(-.4, 2.4)]); P(c, O, [q(16.4, .6), q(19.8, .6), q(19.6, 3.4), q(18, 6.4), q(15, 8.6), q(16.4, 5.4), q(16.6, 3)]); P(c, O, [q(16.4, -.6), q(19.8, -.6), q(20, -3), q(21.3, -5.8), q(18.2, -5.2), q(16.4, -3)]);
      P(c, B, [q(5, -.9), q(17, -.8), q(17, .8), q(5, .9)]); ln('#efece7', 5.4, -.35, 16.6, -.3, .5); ln('#4c4945', 5.4, .6, 16.6, .55, .5); // 육각 봉
      P(c, A, [q(.1, -1.9), q(2.6, -1.8), q(5.6, -1.1), q(5.6, 1.1), q(2.6, 1.8), q(.1, 1.9), q(.1, .75), q(3.5, .1), q(3.5, -.1), q(.1, -.75)]); ln(O, .1, 0, 3.4, 0, .7); // 두 갈래로 갈라진 발톱
      P(c, A, [q(16.9, .8), q(19.3, .8), q(19, 3.3), q(17.6, 5.8), q(15.8, 7.7), q(16.9, 5), q(17.1, 2.8)]); ln('#fdfcf8', 18.8, 1.4, 18.4, 3.6, .5); // 휘어진 뾰족한 뿔
      P(c, A, [q(16.9, -.8), q(19.3, -.8), q(19.5, -3), q(20.7, -5.3), q(18.4, -4.7), q(16.9, -2.7)]); P(c, ['#c9c5bf', '#8a8680', '#5a5652'], [q(16.6, -1.2), q(19.5, -1.2), q(19.5, 1.2), q(16.6, 1.2)]); ln('#f7f5f0', 17, -.8, 19, -.8, .5); return; // 넓적한 날과 머리의 이음매
    }
    const O = '#0b0c0f', H = ['#69748a', '#3b4354', '#1d212b'], RB = ['#565e6c', '#30353f', '#191c22'];
    P(c, O, [q(-.5, -1.5), q(8, -1.4), q(17, -1.1), q(17, 1.1), q(8, 1.4), q(-.5, 1.5)]); P(c, ['#8d8890', '#645f67', '#3f3b42'], [q(7.4, -.7), q(16, -.6), q(16, .6), q(7.4, .7)]); ln('#aaa5ad', 8, -.35, 15.6, -.3, .5); // 자루
    P(c, RB, [q(0, -1.1), q(7.2, -1), q(8, -.8), q(8, .8), q(7.2, 1), q(0, 1.1)]); for (let i = 0; i < 6; i++) { ln('#0f1115', .8 + i * .95, -1, .8 + i * .95, -.35, .4); ln('#0f1115', .8 + i * .95, .4, .8 + i * .95, 1, .4); } // 홈이 파인 고무 손잡이
    P(c, RB, [q(15, -.8), q(17, -1.1), q(17, 1.1), q(15, .8)]);
    P(c, O, [q(16.4, -2.2), q(16, -3), q(16, -5.6), q(16.8, -6.2), q(20.6, -6.2), q(21.4, -5.6), q(21.4, -3), q(21.9, -2.2), q(21.9, 2.2), q(21.4, 3), q(21.4, 5.6), q(20.6, 6.2), q(16.8, 6.2), q(16, 5.6), q(16, 3), q(16.4, 2.2)]);
    P(c, H, [q(16.9, -2), q(16.5, -2.9), q(16.5, -5.2), q(17, -5.6), q(20.4, -5.6), q(20.9, -5.2), q(20.9, -2.9), q(21.4, -2), q(21.4, 2), q(20.9, 2.9), q(20.9, 5.2), q(20.4, 5.6), q(17, 5.6), q(16.5, 5.2), q(16.5, 2.9), q(16.9, 2)]); // 팔각 머리
    for (const v of [-1, 1]) { ln('#c78a5a', 16.9, 5.4 * v, 20.5, 5.4 * v, .6); ln('#8a5a38', 20.8, 5 * v, 20.8, 3.4 * v, .5); ln('#7f8ba1', 17.4, 4.6 * v, 20, 4.6 * v, .5); ln('#12151b', 17, 2.6 * v, 20.8, 2.6 * v, .5); } ln('#8f9bb2', 20.6, -1.4, 20.6, 1.4, .5); // 닳아 구리빛이 도는 모서리
  }
  // ---------- 등에 멘 가방: 배낭처럼 메는 큰 더플백. 어깨 위에서 엉덩이까지 세로로 내려온다 ----------
  const PACK = { // 겉감(위에서 아래로), 그늘, 끈, 끈의 밝은 모서리, 버클
    ammo: { body: ['#77764f', '#5d5c40', '#41402d'], dim: '#37362a', web: '#8d8b63', hi: '#aaa87c', clip: '#33331f' },
    med: { body: ['#e8503c', '#c93224', '#8c1f16'], dim: '#7d1a13', web: '#232428', hi: '#4a4d55', clip: '#0f1012' }
  };
  function pack(c, k, lean, ty, hy) {
    const C = PACK[k], O = '#0d0e10', x = lean * .7, b = hy + 1.5, H = b - ty;
    P(c, O, [[-11.8 + x, ty - 5.3], [-6.6 + x, ty - 5.6], [-4 + x, ty - 3.4], [-3.4 + x, ty + 3], [-4 + x * .5, b - 2], [-5.8 + x * .4, b + .7], [-12.4 + x * .4, b + .7], [-14.6 + x * .4, b - 1.8], [-15 + x * .6, ty + 2], [-14.2 + x, ty - 3.2]]);
    P(c, C.body, [[-11.6 + x, ty - 4.7], [-6.8 + x, ty - 5], [-4.6 + x, ty - 3.1], [-4 + x, ty + 3], [-4.6 + x * .5, b - 2.2], [-6 + x * .4, b], [-12.2 + x * .4, b], [-14 + x * .4, b - 2], [-14.4 + x * .6, ty + 2], [-13.6 + x, ty - 2.9]]);
    L(c, C.dim, -11.8 + x, ty - 2.4, -12 + x * .5, b - 1.4, .5); L(c, C.hi, -13.6 + x, ty - 1.5, -13.8 + x * .6, ty + H * .7, .5); L(c, C.dim, -12.6 + x, ty - 2.6, -6 + x, ty - 2.9, .5); // 옆판의 재봉선과 위 덮개
    R(c, O, -11.4 + x, ty - 7, 4.6, 1); R(c, O, -11.4 + x, ty - 6.4, 1, 1.4); R(c, O, -7.8 + x, ty - 6.4, 1, 1.4); // 위 손잡이
    for (let i = 0; i < 3; i++) { const v = ty + .2 + i * H * .31, u = x * (1 - i * .2); R(c, C.web, -14.4 + u, v, 10.2, 1.3); R(c, C.hi, -14.4 + u, v, 10.2, .5); R(c, C.clip, -11.2 + u, v - .5, 2.6, 2.3); R(c, C.hi, -10.6 + u, v + .2, 1.4, .5); } // 조임끈 세 줄과 버클
    L(c, C.web, -9 + x, ty + 1.5, -7.4 + x * .7, ty + H * .42, 1); L(c, C.web, -7.4 + x * .7, ty + H * .42, -9.2 + x * .5, ty + H * .72, 1); R(c, C.clip, -8.2 + x * .7, ty + H * .42 - 1, 1.6, 2.4); // 옆 손잡이 끈
    if (k === 'med') { const v = ty + H * .83; R(c, '#f4d93c', -13.6 + x * .4, v, 8.8, 1.3); R(c, '#eef1f6', -7.6 + x * .7, ty + H * .17, 1.2, 3.2); R(c, '#eef1f6', -8.6 + x * .7, ty + H * .17 + 1, 3.2, 1.2); } // 반사띠와 흰 십자
    else { const v = ty + H * .83; for (let i = 0; i < 3; i++) { R(c, O, -12.6 + x * .4 + i * 2.8, v - .3, 2.2, 2.4); R(c, '#6b6f74', -12.2 + x * .4 + i * 2.8, v, 1.4, 1.6); } } // 아래 주머니에 꽂은 탄창
  }
  function straps(c, k, lean, ty, hy) { // 어깨에 납작한 패드를 얹고 가슴을 지나 겨드랑이 뒤로 들어가는 멜빵. 사진처럼 어깨 위를 넘으니 앞팔 뒤에 덧그린다
    const C = PACK[k], way = [[-5 + lean, ty + .8], [-2.4 + lean, ty], [-.4 + lean, ty + .4], [.6 + lean, ty + 2.4], [.2 + lean * .7, ty + 5], [-2 + lean * .5, ty + 7.4], [-4.6 + lean * .4, ty + 9]];
    for (let i = 0; i + 1 < way.length; i++) L(c, '#14151a', ...way[i], ...way[i + 1], i < 3 ? 2 : 1.5); for (let i = 0; i + 1 < way.length; i++) L(c, C.web, ...way[i], ...way[i + 1], i < 3 ? 1.2 : .6); L(c, C.hi, way[0][0], way[0][1] - .5, way[1][0], way[1][1] - .5, .5); R(c, C.clip, way[4][0] - .8, way[4][1] - .8, 1.6, 1.4); // 패드와 길이 조절 고리
  }
  const onBack = (c, k, lean, ty, hy) => isBag(k) ? pack(c, k, lean, ty, hy) : draw(c, k, -4.6 + lean * .4, hy + 3.6, -1.57 - .24 + lean * .03, k === 'bar' ? .98 : 1, -1); // 등에 비스듬히 멘 모습. 머리가 어깨 뒤로 솟는다
  // 휘두르는 자세. t: 지난 초. [자루의 각도, 손의 가로, 세로, 몸의 기울기, 내디딘 정도]
  function swingAt(k, t) {
    if (isBag(k)) { const u = ease(clamp((t || 0) / .35, 0, 1)); return [0, 3.6, 7.6 + u * 4, u * 2, 0]; } // 가방은 두 손으로 들고, 내려놓을 때는 몸을 숙인다
    const K = KIND[k], heavy = k === 'sledge', A = [heavy ? -1.02 : -1.12, 4, 8, 0, 0], W = [heavy ? -2.75 : -2.45, 1, heavy ? -1.5 : .5, -2, -.4], H = [heavy ? .62 : .5, 9, 7, 4.2, 1], mix = (a, b, u) => a.map((v, i) => v + (b[i] - v) * u); if (!(t > 0)) return A;
    const a = K.hit * .7, b = K.hit, e = b + (heavy ? .14 : .06); return t < a ? mix(A, W, ease(t / a)) : t < b ? mix(W, H, ((t - a) / (b - a)) ** 1.8) : t < e ? H : mix(H, A, ease(Math.min(1, (t - e) / (K.T - e))));
  }
  function man(c, o) { // 특수 장비를 두 손으로 든 구조대원. drawPlayer가 o.wield가 있으면 대신 부른다
    const { k, t = 0 } = o.wield, nd = k === 'nade' ? Nade.stand(o.wield) : null, [a, gx0, gy0, bend, st] = nd ? [0, 0, 0, nd[2], nd[3]] : swingAt(k, t), KT = o.kit || {}, cr = (o.crouch || 0) * 7, amp = o.amp || 0, R1 = o.sprint ? 1 : 0, hy = -14 + runHip(o.phase, R1, amp) + cr * .75 + Math.max(0, st) * 2, gait = Math.min(1.5, amp / 6), bob = o.run ? Math.abs(Math.cos(o.phase)) * 1.5 * gait * (1 - R1) - .5 : Math.sin(o.time * 2) * .4, ty = hy - 12 - bob, lean = hq((o.sprint ? 3 : o.crouch > .5 ? 2 : .4) + bend);
    const JK = ['#c0c8d1', '#8e97a3', '#575f6a'], JK2 = ['#7f8793', '#5f6772', '#3a4049'], PC = KT.vest || ['#626872', '#474c55', '#2c2f36'], BK = ['#4b4f58', '#26282e', '#141519'], GL = KT.bare ? KT.sk : BK, sx = 1 + lean, sy = ty + 3, sway = o.run ? Math.sin(o.phase + .5) * .7 * gait : 0, gx = sx + gx0 + sway, gy = Math.min(isBag(k) ? -11.5 : 99, sy + gy0 + (o.run ? Math.sin(o.phase * 2) * .6 * gait : Math.sin(o.time * 2) * .2)), ca = Math.cos(a), sa = Math.sin(a), at = u => [gx + ca * u, gy + sa * u], slide = t > 0 ? 6.4 - clamp(st, 0, 1) * 2.4 : 7.6, h1 = nd ? [sx + nd[0][0] + sway, sy + nd[0][1]] : at(0), h2 = nd ? [sx + nd[1][0] + sway, sy + nd[1][1]] : at(slide), pt = (p, w = 4) => { V(c, GL, p[0] - 1.8, p[1] - 1.3, w, 3); R(c, KT.bare ? GL[0] : '#7f8591', p[0] - 1, p[1] - 1.3, w - 1.4, .5); R(c, GL[2], p[0] - 1, p[1] + 1, w - 1, .5); };
    leg(c, -1, hy, o.phase + 3.14, amp, ['#5b626d', '#454b55', '#2a2e36'], true, -3 - Math.max(0, st) * 4, true, 0, R1);
    const e2 = elbow([sx + 1, sy], h2, 7, 6.6); tube(c, JK2, sx + 1, sy, e2[0], e2[1], 3.5); if (KT.band) { const m = lerp2([sx + 1, sy], e2, .45), n = lerp2([sx + 1, sy], e2, .85); tube(c, KT.band, ...m, ...n, 4); } tube(c, JK2, e2[0], e2[1], h2[0], h2[1], 3);
    const sl = nd ? ease(o.wield.sling ?? 1) : 1, slung = (o.back || []).slice(0, 2), hang = (g, far) => { // 수류탄: 권총을 들 때와 똑같이(art.js의 hang) 장총이 앞 슬링에 걸린다. 들고 있던 총은 손에서 몸 앞으로 떨어진다
      const t = g.type === o.wield.gun ? 1 - sl : 0, k = GUNS[g.type].size, x0 = (far ? 3.5 : 1.5) + lean * .8, y0 = ty + 10 + (o.run ? Math.abs(Math.sin(o.phase)) * .8 : 0) - R1 * 4.5, r0 = (far ? 1.02 : 1.24) - R1 * .34 - cr * .09 + (o.run ? Math.sin(o.phase - .6) * .1 * gait : Math.sin(o.time * 2) * .015) - Math.sin(t * 3.14) * .3, x = x0 + (sx + 7 - x0) * t, y = y0 + (sy + 1 - y0) * t, r = r0 + (.25 - r0) * t, q = (u, v) => [x + (Math.cos(r) * u - Math.sin(r) * v) * k, y + (Math.sin(r) * u + Math.cos(r) * v) * k];
      strap(c, q(9, 0), [5.5 + lean * .5, ty + 6], [4 + lean, ty + 1]); c.save(); c.translate(hq(x), hq(y)); c.rotate(r); bodyGun(c, g.type, 0, !!g.mag, 0, g.mods); c.restore(); strap(c, q(-13, -1), [-1.5 + lean, ty - .5], [-3.5 + lean, ty + 1.5]);
    }; if (nd) { if (slung[1]) hang(slung[1], true); } else for (const g of slung) { c.save(); c.translate(hq(-3 + lean * .6), hq(ty + 6)); c.rotate(1.86); bodyGun(c, g.type, 0, !!g.mag, 0, g.mods); c.restore(); } // 특수 장비: 총은 등 쪽으로 돌려 멘다
    leg(c, 1, hy, o.phase, amp, ['#9ba3ae', '#717985', '#474e58'], false, 3 + Math.max(0, st) * 5, true, 0, R1);
    if (nd && o.tool) Ink.as(isBag(o.tool) ? 2 : 1, () => onBack(c, o.tool, lean, ty, hy)); if (!(nd && o.tool && isBag(o.tool))) P(c, PC, [[-7 + lean, ty + 2.5], [-6 + lean, ty + 1.5], [-3.5 + lean, ty + 1.5], [-3.5 + lean * .3, hy - 1.5], [-6.5 + lean * .3, hy - 2]]); R(c, '#d5d9df', -7 + lean, ty + 3, .5, 2.5); P(c, JK, [[-4 + lean, ty], [5 + lean, ty - .5], [5.5 + lean * .5, ty + 6], [5, hy + 1.5], [-4, hy + 1.5]]);
    P(c, PC, [[-4.5 + lean, ty + 2], [-3 + lean, ty], [-1 + lean, ty], [lean, ty + 2], [2.5 + lean, ty + 2], [3 + lean, ty], [4.5 + lean, ty - .5], [6 + lean, ty + 2], [6 + lean * .5, ty + 6], [5.5, hy - 1], [-4.5, hy - 1]]); for (let i = 0; i < 4; i++) { const y = ty + 3.5 + i * 1.8, x = lean * (.9 - i * .2); R(c, PC[2], -4 + x, y + .5, 9.5, .5); for (let j = 0; j < 4; j++) R(c, '#767d89', -3.5 + x + j * 2.4, y, 1.5, .5); }
    R(c, '#101114', 1.5 + lean * .8, ty + 2.5, 4.5, 2.5); for (let i = 0; i < 4; i++) R(c, '#dfe3e8', 2 + lean * .8 + i, ty + 3.5, .5, 1); for (let i = 0; i < 2; i++) { const x = 2 + i * 2.2 + lean * .4; V(c, ['#6b717c', '#3a3e46'], x, ty + 7, 2, 3); R(c, '#23252b', x, ty + 8, 2, .5); } V(c, BK, -3 + lean * .5, ty + 6, 2.5, 4); R(c, '#7be08a', -2.5 + lean * .5, ty + 6.5, .5, .5); V(c, BK, -4, hy - .5, 9, 2); R(c, '#777d88', 2, hy - .5, 1.5, 1.5);
    if (nd) { const X = 3 + lean * .2, Y = hy - 1.5, q = o.wield.lid || 0; for (let i = 0; i < 2; i++) { const x = X - i * 3.5, l = i ? q : 0; R(c, '#17180f', x - .5, Y - .5, 4, 5); V(c, ['#6d6f4f', '#4c4e36', '#303222'], x, Y, 3, 4); if (l < .5) { R(c, '#83855f', x, Y, 3, 1.5); R(c, '#23251a', x + 1, Y + 1, 1, .5); } else { R(c, '#0c0d09', x, Y, 3, 1); R(c, '#83855f', x + 3, Y - 1.5, 1, 2); } } if (slung[0]) hang(slung[0], false); } // 허리의 수류탄 파우치 둘. 꺼내는 쪽의 덮개가 젖혀진다
    const hx = 1 + lean * 1.4, y = ty - 8 + Math.max(0, st) * .8; if (nd && o.wield.look) { c.save(); c.translate(hx, y + 5); c.rotate(-clamp(o.wield.look, -.9, 1.1) * .38); c.translate(-hx, -y - 5); copHead(c, hx, y, 0, KT); c.restore(); } else copHead(c, hx, y, 0, KT); /* 던질 곳을 올려다보거나 내려다본다 */ copNeck(c, hx, y, KT); if (nd) { if (!o.wield.gone) { const u = (o.wield.f ? o.wield.f.u : 0) * clamp((sx - h1[0]) / 7, 0, 1) * (o.wield.s === 'hold' || o.wield.moving ? 0 : 1); /* 아래로 던질 때 뒤로 뺀 손: 팔에 가리지 않게 손끝 쪽에 쥔다 */ Ink.as(1, () => Nade.small(c, h1[0] + .5 - 3 * u, h1[1] - 2 + 2.5 * u, (o.wield.s === 'cock' ? -.3 : 0) - 1.2 * u, o.wield)); } } else Ink.as(1, () => { if (isBag(k)) pic(c, k, gx + 4.5, gy + 5.5, .8); else draw(c, k, ...at(-3.4), a); }); pt(h2, 3.6);
    const e1 = elbow([sx - 1, sy], h1, 7.2, 6.8); tube(c, JK, sx - 1, sy, e1[0], e1[1], 4.5); if (KT.band) { const m = lerp2([sx - 1, sy], e1, .6), n = lerp2([sx - 1, sy], e1, .95); tube(c, KT.band, ...m, ...n, 5); } tube(c, JK, e1[0], e1[1], h1[0], h1[1], 3.5); { const [x, v] = lerp2([sx - 1, sy], e1, .4); R(c, '#121317', x - 1.5, v - 1.5, 3, 3); R(c, '#e4e7ec', x - 1, v - 1, 2, .5); R(c, '#d8433a', x + .5, v + .5, 1, 1); } if (nd && isBag(o.tool)) straps(c, o.tool, lean, ty, hy); pt(h1);
  }
  // ---------- 쓰기 ----------
  const give = k => { G.gear = { k, out: false, t: 0, did: false, uses: isBag(k) ? KIND[k].uses : 0 }; }, placing = () => !!(G && G.gear && G.gear.out && isBag(G.gear.k) && G.gear.t > 0), out = () => !!(G && G.gear && G.gear.out) || Intro.bare(), has = () => !!(G && G.gear && G.gear.k), pose = () => out() ? { k: G.gear.k, t: G.gear.t } : null, slung = () => has() && !G.gear.out ? G.gear.k : null;
  function toggle() { // 3번
    if (!has()) return say(G.gear && G.gear.left ? '가방은 내려놓은 자리에 둔다. 다시 들 수 없다' : '특수 장비를 가져오지 않았다'); if (G.gear.out) return away(); const g = cur(); if (G.p.sprint) return say('달리는 중에는 손을 쓸 수 없다'); g.stow(); keys.KeyR = false; G.qT = G.rT = 9; G.gear.out = true; G.gear.t = 0; G.swap = .3; G.p.point = 0; G.hintT = 0; Snd.cloth(); Snd.pick('crate'); say(isBag(G.gear.k) ? `${KIND[G.gear.k].name}: 좌클릭을 꾹 눌러 내려놓는다. 내려놓은 가방 곁에서 F` : `${KIND[G.gear.k].name}: 좌클릭이나 V로 휘두른다. ${KIND[G.gear.k].use}`);
  }
  function away() { if (!out()) return; G.gear.out = false; G.gear.t = 0; G.swap = .3; Snd.cloth(); Snd.raise(cur().type); }
  function swing() {
    const q = G.gear, K = KIND[q.k], p = G.p; if (K.bag) { away(); return shove(); } if (q.t > 0 || G.swap > 0) return; if (p.up < K.cost) return say('팔에 힘이 빠졌다'); p.up -= K.cost; p.upWait = .7; if (p.up <= 0) p.tired = true; q.t = .001; q.did = false; Snd.swing(); Raid.brace(K.reach); for (const z of shoveNear(K.reach + 6)) { z.awake = true; z.lock = 5; }
  }
  function tick(dt) { // 손에 들고 있는 동안
    if (G.raid) Raid.sackTick(dt); const q = G.gear; if (!q || !q.out) return; if (isBag(q.k)) return place(q, dt); if (mouse.lp || mouse.l) { mouse.l = mouse.lp = false; swing(); } if (q.t <= 0) return; q.t += dt; const K = KIND[q.k]; if (!q.did && q.t >= K.hit) { q.did = true; strike(K); } if (q.t >= K.T) q.t = 0;
  }
  function place(q, dt) { // 가방: 좌클릭을 꾹 누르고 있으면 발앞에 내려놓는다. 떼거나 움직이면 처음부터 다시 센다
    const p = G.p; mouse.lp = false; if (!(mouse.l && G.raid && p.ground && !p.stair && G.swap <= 0 && Math.abs(p.vx) < 20)) { q.t = 0; return; } if (!q.t) Snd.cloth(); q.t += dt; if (q.t < PLACE) return;
    Raid.dropSack(q.k, p.x + p.face * 14, p.y, q.uses); say(`${KIND[q.k].name}을 내려놓았다. 곁에서 F로 쓴다`); q.k = null; q.left = true; q.out = false; q.t = 0; mouse.l = false; G.swap = .3; Snd.thud(p.x); Snd.raise(cur().type);
  }
  function strike(K) {
    const p = G.p, k = G.gear.k; let n = Raid.tackle(K.reach); shoveNear(K.reach).slice(0, K.max).forEach((z, i) => { n++; const head = !z.crawl && Math.random() < (k === 'sledge' ? .3 : .4), d = K.dmg * (1 - i * .28) * (head ? 1.5 : 1); z.awake = true; z.vx = p.face * K.push; z.windup = z.lunge = 0; z.pushed = .3; burst(z.x, z.y - (z.crawl ? 6 : head ? 30 : 20), p.face, k === 'sledge' ? 14 : 9, .8); wound(z, head ? 'head' : 'body', z.y - (z.crawl ? 6 : head ? 30 : 20), 'pistol', p.face); damage(z, d, p.face, head, { [head ? 'head' : 'body']: d * .4 }, 'melee'); if (z.hp > 0) z.stun = Math.max(z.stun, K.stun); });
    for (const b of [...G.b.boards]) if (Math.abs(b.x * TS + 8 - (p.x + p.face * 18)) < 20 && Math.abs((b.y + b.h) * TS - p.y) < 8) { breakBoard(b); n++; }
    const d = G.b.doors.find(d => !d.open && d.y === p.y && Math.abs(d.x * TS + 8 - (p.x + p.face * 18)) < 21); if (d) { breach(d, p.face, k, true); n++; } if (n) { Snd.bash(p.x + p.face * 18); if (k === 'sledge') Snd.thud(p.x); G.shake = Math.max(G.shake, k === 'sledge' ? 6 : 3.5); bump(k === 'sledge' ? 260 : 150, 30, .8); noise(p.x, 2); }
  }
  const fitsDoor = (d, k) => d.bars && d.bars.length ? k === 'bar' : k === 'sledge' && (d.n > 1 || !!d.prop); // 이 장비로 한 번에 열리는 문인지
  function breach(d, dir, k, mine) { // 문에 휘둘렀다
    const X = d.x * TS + 8; d.known = true; if (d.bars && d.bars.length) { if (k !== 'bar') return Raid.shoveBar(d); const n = d.bars.length; while (d.bars.length) Raid.pry(d, dir); if (mine) say(`쇠지렛대로 판자 ${n}장을 한 번에 뜯어냈다${d.prop ? '. 안쪽을 가구가 막고 있다' : ''}`); return; }
    if (k !== 'sledge') return pushDoor(d); const hard = d.prop ? '가구째 문을 부숴 열었다' : d.n > 1 ? '잠긴 문을 부숴 열었다' : ''; d.n = 0; Raid.openDoor(d, dir); if (hard) { Snd.smash(X); if (d.prop) Snd.cart(X); for (let i = 0; i < 22; i++) part(X + rand(-3, 3), d.y - rand(4, 48), dir * rand(20, 150), rand(-90, 30), rand(.4, 1), pickOf(['#b08a5c', '#74563a', '#d8dce0', '#4a3423']), rand(1, 2.5), 380); if (mine) say(hard); } noise(X, 2, d.y);
  }
  // ---------- 화면 ----------
  function card(c, k, x, y, w, h, s = 1.5) { if (k) { const K = KIND[k], a = -.12, l = K.len * s; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); draw(c, k, x + (w - l) / 2, y + h / 2 + 1 * s, a, s); c.restore(); } }
  function hud(c) { // 하단 가운데와 오른쪽: 들고 있는 장비
    const q = G.gear, K = KIND[q.k]; if (!K) return; const b = q.t > 0 ? (swingAt(q.k, q.t)[0] - swingAt(q.k, 0)[0]) * .12 : 0; c.save(); c.beginPath(); c.rect(226, PY + 6, 198, 59); c.clip(); draw(c, q.k, 258 - b * 20, PY + 38 + b * 10, -.06 + b, q.k === 'bar' ? 6.4 : 4.7); c.restore(); R(c, '#1b1e27', 430, PY + 5, 204, 60); T(c, K.name, 440, PY + 22, '#ffcf6b'); T(c, K.use, 440, PY + 38, '#e8edf2', 9); T(c, K.bag ? '좌클릭 꾹 내려놓기 (다시 못 든다)' : '좌클릭이나 V 휘두르기, 3 다시 메기', 440, PY + 55, '#8790a3', 9);
  }
  return { wear, KIND, KEYS, isBag, pic, placing, kit, choose, arm, owned, draw, onBack, straps, swingAt, man, give, out, has, pose, slung, toggle, away, swing, tick, breach, fitsDoor, card, hud };
})();
