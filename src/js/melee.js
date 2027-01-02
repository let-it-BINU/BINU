// 일상의 근접무기: 시뮬레이션의 사람들이 집에서, 교실에서, 사무실에서 집어 드는 것들. 모습, 피해, 어디에서 드는지를 여기서 정한다
// 피해(dmg)의 기준: 일상의 물건으로 실제로 휘둘러 잰 충격 에너지(J, 남녀의 평균). Impact energy of everyday items used for assault(베른 대학교, 2017): 렌치 42, 알루미늄 관 58, 골프채 75, 삽 122. 좀비의 체력은 70~110이고, 서 있는 좀비에게는 절반만 들어간다(sim.js의 strike)
// 논문에 없는 것은 무게, 길이, 무게 중심, 닿는 넓이를 보고 그 사이에 놓은 값이다. 칼은 에너지가 아니라 찌른 깊이로 다치게 하므로 따로 정했다
// wind: 휘두르기까지, cd: 다음까지의 초, push: 밀어내는 힘, stun: 비틀거리는 초, r: 손에서 더 닿는 거리(px), two: 두 번째 손이 잡는 자리(없으면 한 손), cm: 실제 길이, kg: 실제 무게
const Melee = (() => {
  const PX = .235; // 1cm가 몇 px인지. 사람의 키 40px이 170cm
  const KIND = {
    shovel: { name: '삽', dmg: 122, wind: .42, cd: [.8, 1.15], push: 200, stun: .9, r: 9, two: 9, cm: 100, kg: 2 },
    ext: { name: '소화기', dmg: 105, wind: .52, cd: [1, 1.4], push: 230, stun: 1, r: -2, two: 5, cm: 50, kg: 5 },
    bat: { name: '야구방망이', dmg: 78, wind: .26, cd: [.36, .55], push: 210, stun: .8, r: 0, two: -3, cm: 84, kg: .9 }, // 약탈자도 쓰는 값(raid.js의 ARMS)
    golf: { name: '골프채', dmg: 75, wind: .34, cd: [.6, .85], push: 120, stun: .6, r: 9, two: -3, cm: 95, kg: .45 },
    chair: { name: '의자', dmg: 62, wind: .48, cd: [.95, 1.3], push: 260, stun: .9, r: 6, two: 5, cm: 80, kg: 4, wood: 1 }, // 무겁지만 넓게 닿아 힘이 나뉜다. 대신 크게 밀어낸다
    hammer: { name: '망치', dmg: 55, wind: .22, cd: [.4, .6], push: 70, stun: .6, r: -4, cm: 33, kg: .7 },
    knife: { name: '식칼', dmg: 50, wind: .16, cd: [.26, .42], push: 40, stun: .25, r: -4, cm: 32, kg: .2 },
    pan: { name: '프라이팬', dmg: 46, wind: .24, cd: [.45, .65], push: 110, stun: .6, r: -3, cm: 46, kg: 1.1 },
    wrench: { name: '렌치', dmg: 42, wind: .2, cd: [.38, .56], push: 60, stun: .5, r: -4, cm: 30, kg: .6 },
    mop: { name: '대걸레', dmg: 38, wind: .36, cd: [.65, .95], push: 130, stun: .45, r: 13, two: 9, cm: 130, kg: 1.1, wood: 1 },
    crutch: { name: '목발', dmg: 34, wind: .3, cd: [.55, .8], push: 110, stun: .45, r: 10, two: 8, cm: 120, kg: .8 },
    broom: { name: '빗자루', dmg: 20, wind: .28, cd: [.5, .75], push: 90, stun: .3, r: 12, two: 9, cm: 120, kg: .5, wood: 1 },
    umbrella: { name: '장우산', dmg: 18, wind: .2, cd: [.4, .6], push: 60, stun: .25, r: 5, cm: 90, kg: .5 },
    baton: { name: '삼단봉', dmg: 44, wind: .18, cd: [.34, .5], push: 90, stun: .7, r: 0, cm: 53, kg: .55 } // 총이 없는 경찰만 든다(AT에는 적지 않는다)
  };
  // 어디에서 무엇을 드는지: 흔한 것일수록 여러 번 적는다
  const HOME = 'knife knife pan pan broom broom umbrella umbrella chair chair hammer bat golf mop wrench'.split(' ');
  const AT = { apart: HOME, town: [...HOME, 'shovel', 'shovel', 'shovel', 'wrench'], ward: 'crutch crutch crutch chair chair mop mop broom ext ext umbrella'.split(' '), school: 'chair chair chair broom broom broom mop mop bat umbrella umbrella ext'.split(' '), office: 'chair chair chair umbrella umbrella umbrella broom mop ext ext golf wrench hammer'.split(' '), outlet: 'umbrella umbrella chair chair broom mop golf golf bat pan pan knife ext hammer'.split(' '), jail: 'chair chair broom broom mop mop ext wrench hammer'.split(' '), hotel: 'chair chair umbrella umbrella broom mop mop ext pan'.split(' '), city: 'umbrella umbrella umbrella wrench bat shovel golf broom hammer'.split(' ') };
  const give = map => pickOf(AT[map] || AT.city), nerve = k => KIND[k] ? .4 + .6 * Math.min(1, KIND[k].dmg / 78) : 1; // nerve: 약한 것을 든 사람은 덜 덤빈다
  const ang = (f, hot) => hot ? f.lg > 0 ? .25 : f.wu > 0 ? -2.1 : -.95 : f.fear > .4 ? -1.7 : .9; // 팔의 각도. raid.js의 wield와 같다
  const WOOD = ['#d9ae74', '#a97a45', '#6d4a26'], STEEL = ['#eef2f5', '#a9b3ba', '#5f6a72'], DK = '#15161a';
  const rod = (c, q, a, b, w, k) => { const h = w / 2; P(c, DK, [q(a - .5, -h - .5), q(b + .5, -h - .5), q(b + .5, h + .5), q(a - .5, h + .5)]); P(c, k, [q(a, -h), q(b, -h), q(b, h), q(a, h)]); }; // 막대 하나. a부터 b까지, 굵기 w
  const slab = (c, q, k, l, o = .6) => { const mx = l.reduce((s, p) => s + p[0], 0) / l.length, my = l.reduce((s, p) => s + p[1], 0) / l.length; P(c, DK, l.map(([u, v]) => q(u + Math.sign(u - mx) * o, v + Math.sign(v - my) * o))); P(c, k, l.map(p => q(...p))); }; // 테두리가 있는 판
  const disc = (u, v, r, rv = r) => Array.from({ length: 12 }, (_, i) => [u + Math.cos(i * .5236) * r, v + Math.sin(i * .5236) * rv]);
  const DRAW = { // 손이 잡는 곳이 0이고, 끝 쪽이 +u다
    shovel(c, q) { rod(c, q, -5, 11.5, 1.5, WOOD); rod(c, q, -6.4, -5.2, 4.4, ['#3b3e46', '#2b2d34', '#191a1f']); slab(c, q, STEEL, [[11, -1.4], [12.4, -2.7], [16.4, -2.7], [18.2, 0], [16.4, 2.7], [12.4, 2.7], [11, 1.4]]); L(c, '#6d7880', ...q(12, 0), ...q(16.4, 0), .7); },
    ext(c, q) { slab(c, q, ['#ef5a4a', '#c62f26', '#7c1a16'], [[1.4, -1.8], [2.2, -2.3], [11, -2.3], [11.6, -1.9], [11.6, 1.9], [11, 2.3], [2.2, 2.3], [1.4, 1.8]]); P(c, '#f0ead8', [q(4.6, -1.9), q(7.8, -1.9), q(7.8, 1), q(4.6, 1)]); P(c, '#17181c', [q(-1, -.8), q(1.6, -1.1), q(1.6, 1.1), q(-1, .8)]); L(c, '#17181c', ...q(0, 1), ...q(1, 2.9), .8); L(c, '#17181c', ...q(1, 2.9), ...q(7.4, 3), .8); R(c, '#e8c34a', ...q(.6, -1.7), .9, .9); },
    golf(c, q) { rod(c, q, -4, 3, 1.3, ['#4a4e58', '#2d3038', '#1a1b20']); L(c, '#8d979f', ...q(3, 0), ...q(18, 0), .9); L(c, '#e9eef1', ...q(3, -.3), ...q(18, -.3), .4); slab(c, q, STEEL, [[17.4, -.7], [18.8, -.7], [19.2, 2], [17.9, 3.6], [17, 2.4]], .4); },
    chair(c, q) { const M = ['#c3cad0', '#7f8a92', '#4b545b']; rod(c, q, -1, 18, .9, M); L(c, '#7f8a92', ...q(8.6, 8.2), ...q(18, 9), 1.1); L(c, '#4b545b', ...q(14, .3), ...q(14.4, 8.6), .7); slab(c, q, WOOD, [[-1.4, -1.3], [4.6, -1.1], [4.6, .5], [-1.4, .5]]); slab(c, q, WOOD, [[8, -.4], [9.5, -.4], [9.5, 9.2], [8, 9.2]]); R(c, '#25282d', ...q(17.8, -.4), 1, 1); R(c, '#25282d', ...q(17.8, 8.6), 1, 1); }, // 등받이를 잡아 다리가 앞으로 간다. 학교 의자: 나무판과 쇠다리
    hammer(c, q) { rod(c, q, -2.2, 5, 1.3, WOOD); rod(c, q, -2.2, 1, 1.5, ['#c04a36', '#8d2f22', '#551b14']); slab(c, q, STEEL, [[4.4, -1.8], [6.1, -1.8], [6.1, 1.5], [5.6, 3.1], [5, 1.6], [4.4, 1.5]], .5); },
    knife(c, q) { P(c, '#14161a', [q(.9, -1.2), q(6, -1.3), q(7.6, .3), q(.9, 1)]); P(c, ['#f2f6f8', '#b4bfc6', '#7d8a92'], [q(1.3, -.8), q(5.8, -.9), q(7, .2), q(1.3, .6)]); L(c, '#1d1e22', ...q(-2.2, 0), ...q(1, 0), 1.7); R(c, '#9aa4ab', ...q(-1.4, -.2), .5, .5); R(c, '#9aa4ab', ...q(.1, -.2), .5, .5); },
    pan(c, q) { rod(c, q, -1.6, 3.2, 1.2, ['#3b3e46', '#25272d', '#141519']); P(c, '#101115', disc(6.3, 0, 3.7, 3.5).map(p => q(...p))); P(c, ['#5c6069', '#3a3d45', '#22242a'], disc(6.3, 0, 3.1, 2.9).map(p => q(...p))); P(c, ['#2b2d33', '#212329', '#18191e'], disc(6.3, 0, 2.3, 2.1).map(p => q(...p))); L(c, '#8a909a', ...q(4.4, -1.9), ...q(7.4, -2.6), .5); },
    wrench(c, q) { rod(c, q, -2, 4, 1.1, STEEL); slab(c, q, STEEL, [[3.8, -1.3], [5.6, -1.6], [5.4, -.5], [4.8, 0], [5.4, .6], [5.6, 1.6], [3.8, 1.3]], .4); slab(c, q, STEEL, [[-2.9, -1], [-1.6, -1], [-1.6, 1], [-2.9, 1]], .4); },
    mop(c, q) { rod(c, q, -11, 15.4, 1.1, WOOD); rod(c, q, 15, 16.2, 3.2, ['#4e86c4', '#33619a', '#1f3d64']); slab(c, q, ['#f1ede0', '#cdc7b4', '#938d7b'], [[16.2, -2.2], [19, -3], [20, -1], [19.4, 1], [20, 3], [16.2, 2.2]], .5); for (const v of [-1.6, -.2, 1.3]) L(c, '#9a937f', ...q(16.6, v), ...q(19.3, v * 1.3), .4); },
    crutch(c, q) { const M = ['#dfe5e9', '#9aa5ad', '#5c666e']; L(c, '#4d565d', ...q(-9.5, -1.3), ...q(7, -.2), 1.3); L(c, '#4d565d', ...q(-9.5, 1.5), ...q(7, .3), 1.3); L(c, '#c5ced4', ...q(-9.5, -1.4), ...q(7, -.3), .6); L(c, '#c5ced4', ...q(-9.5, 1.3), ...q(7, .1), .6); rod(c, q, 7, 17.4, 1.1, M); rod(c, q, -10.6, -9, 4.6, ['#5b606b', '#3a3d46', '#212329']); rod(c, q, 17.2, 18.4, 1.8, ['#4a4c52', '#2c2d32', '#17181b']); L(c, '#2c2d32', ...q(0, -1.2), ...q(0, 1.2), 1.2); },
    broom(c, q) { rod(c, q, -11, 12.4, 1, ['#6fb5d8', '#4489b0', '#295a78']); slab(c, q, ['#4a9a62', '#2f7546', '#1b482b'], [[12.2, -1.8], [13.6, -3], [13.6, 3], [12.2, 1.8]], .5); slab(c, q, ['#e9d48c', '#c2a655', '#85702f'], [[13.6, -2.9], [17.2, -3.8], [17.2, 3.8], [13.6, 2.9]], .5); for (const v of [-2, -.6, .8, 2.2]) L(c, '#8d7733', ...q(14, v), ...q(17, v * 1.25), .4); },
    umbrella(c, q) { slab(c, q, ['#3f5a86', '#28406a', '#172642'], [[2, -1], [5, -1.5], [15.4, -.5], [15.4, .5], [5, 1.5], [2, 1]], .5); L(c, '#8aa0c4', ...q(3, -.5), ...q(14, -.2), .4); L(c, '#aab3ba', ...q(15.4, 0), ...q(17.8, 0), .8); L(c, '#6a4526', ...q(-2.4, 0), ...q(2, 0), 1.5); L(c, '#6a4526', ...q(-2.4, 0), ...q(-3.4, 1.4), 1.4); L(c, '#6a4526', ...q(-3.4, 1.4), ...q(-2.4, 2.7), 1.4); }
  };
  DRAW.baton = (c, q) => { rod(c, q, -2.4, 2, 1.5, ['#4a4c52', '#26282e', '#131418']); rod(c, q, 2, 5.6, 1.1, ['#8a909a', '#50555e', '#2a2d33']); rod(c, q, 5.6, 9.2, .7, ['#b4bac2', '#747b85', '#3d424a']); R(c, '#d5dae0', ...q(9, -.5), 1, 1); };
  const TIP = { baton: [6.5, 9], shovel: [13, 17], ext: [8, 11.4], golf: [17.4, 18.8], chair: [14, 17.6], hammer: [4.6, 6], knife: [3, 6.6], pan: [4.6, 8.4], wrench: [3.9, 5.2], mop: [16.6, 19], crutch: [14, 17.6], broom: [14, 17], umbrella: [11, 15] }; // 때린 뒤에 피가 묻는 자리
  function draw(c, f, q) { const k = f.loot; if (!DRAW[k]) return false; DRAW[k](c, q); if (f.gore) { const [a, b] = TIP[k], h = k === 'pan' || k === 'shovel' || k === 'ext' ? 1.6 : .7; P(c, 'rgba(112,16,22,.85)', [q(a, -h), q(b, -h * .6), q(b - .4, h * .8), q(a + .8, h)]); } return true; }
  return { KIND, AT, PX, TIP, give, nerve, ang, draw };
})();
