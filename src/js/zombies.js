// 좀비 그림: 죽은 지 얼마 안 된 보통 사람들. 핏기 없는 피부, 흙먼지에 색이 죽은 평상복, 입과 목에 말라붙은 피.
// 머리와 몸통은 점 단위로 칠해 좀비마다 한 번만 만들어 두고, 팔다리만 걸음에 맞춰 매번 그린다. 배경 시체(apart.js)도 같은 그림을 쓴다.
// 부위 이름: head, body, armF, armB, legF, legB (F는 화면 앞쪽, B는 뒤쪽)
const GORE = { dry: '#4a0b0f', blood: '#7d1318', wet: '#a81c24', flesh: '#8f2529', flesh2: '#c24a48', fat: '#d8b26a', bone: '#e9dfc2', bone2: '#a89b78', dark: '#1f0406', gut: '#b8686b', gut2: '#7c3238', brain: '#cf8d92', brain2: '#8c434c' };
const LIMB = { armF: 75, armB: 75, legF: 90, legB: 90 }, tough = z => z.hard || 1; // LIMB: 부위가 떨어져 나가기까지 쌓이는 피해, hard: 격리거점 방어의 체력 배율
const ruin = (z, part) => z.hurt ? Math.min(1, (z.hurt[part] || 0) / ((LIMB[part] || 100) * tough(z))) : 0; // 부위가 망가진 정도(0~1)
// 세 종류: walker 느리게 걷는다, strider 조금 빠르게 걷는다, runner 뛴다. lean: 앞으로 숙인 정도, amp: 보폭, rate: 1픽셀 갈 때 나아가는 걸음
const GAIT = { walker: { lean: 2, amp: 5, rate: .28 }, strider: { lean: 3.5, amp: 6.5, rate: .23 }, runner: { lean: 5, amp: 8.5, rate: .19 } };
// 같은 종류라도 걷는 버릇이 다르다. arm: 팔 자세(ZARMS), lean: 숙인 정도, amp: 보폭, drop: 몸을 낮춘 정도, head: 고개 기울기, lame: 한쪽 다리를 저는 정도
const MOVES = {
  walker: [{ arm: 'hang' }, { arm: 'reach', lean: 3, amp: 4.4 }, { arm: 'one', lean: 2.4 }, { arm: 'hunch', lean: 5.6, amp: 4.2, drop: 1.8, head: .3 }, { arm: 'twist', lean: .8, amp: 4.2, rate: .32, head: -.32, lame: .6 }],
  strider: [{ arm: 'half' }, { arm: 'reach', lean: 4 }, { arm: 'swing', lean: 2.6, amp: 7 }, { arm: 'hunch', lean: 6.4, amp: 5.8, drop: 1.8, head: .22 }, { arm: 'claw', lean: 3, amp: 6 }, { arm: 'one', lean: 3.4, lame: .45 }],
  runner: [{ arm: 'grab' }, { arm: 'pump', lean: 4, amp: 9 }, { arm: 'trail', lean: 7, amp: 8.5, drop: 1, head: -.3 }, { arm: 'flail', lean: 4.4, amp: 8 }, { arm: 'reach', lean: 5.4 }],
}, gaitOf = z => z.gait || (z.gait = { drop: 0, head: 0, lame: 0, ...(GAIT[z.kind] || GAIT.walker), ...(MOVES[z.kind] || MOVES.walker)[z.mv || 0] }), leanOf = z => gaitOf(z).lean;
// 팔 자세: [팔꿈치, 손]. x는 숙인 몸통에서, y는 어깨에서 잰다. o: 1 앞쪽 팔, 0 뒤쪽 팔, w: 걸음에 맞춘 흔들림, s: 느린 흔들림, h: 좀비마다 다른 값
const ZARMS = {
  tied: (o, w, s) => [[-3.4 - o * .4, 5.6 + s * .2], [-5.6 + o, 9.8 + s * .3]], // 손을 등 뒤로 묶였다
  hang: (o, w, s) => [[-1 + w * .8, 6.2], [0 + w * 1.6 + s * .7, 12]],
  reach: (o, w, s, h) => [[5.2, 1.4 + o * .8 + s * .5 + h], [11 + w * .7, 1.6 + o * 1.4 + s * .9 + h * 2]],
  one: (o, w, s, h, side) => ZARMS[o === side ? 'reach' : 'hang'](o, w, s, h),
  hunch: (o, w, s) => [[1.2 + w, 6], [2.4 + w * 2.6 + s * .9, 11.8]],
  twist: (o, w, s, h, side) => o === side ? [[-2.6, 5], [2.6 + s * .4, 3 + s * .3]] : [[-1.4 + w, 6], [-1.2 + w * 2.2 + s, 12]],
  half: (o, w, s, h) => [[2.2 + w * 1.2, 6], [7.4 + w * 2 + h, 8.5 - h * 4 - w]],
  swing: (o, w) => [[-.8 + w * 2.6, 5.8], [.6 + w * 5.4, 11.4 - Math.abs(w) * 1.2]],
  claw: (o, w, s, h) => [[4.6, 1.8 + o * .6], [8 + w + h, -3.6 - w * 1.4 + o * 1.6 + s * .5]],
  grab: (o, w) => [[4.5 + w * 1.5, 5 - w], [10 + w * 2.5, 3.5 - w * 3.5 + o * 1.5]],
  pump: (o, w) => [[-1.6 + w * 4, 5 - Math.abs(w)], [3 + w * 5.4, 4.6 - w * 4.6]],
  trail: (o, w, s) => [[-5 + w, 3.6 + o * .6], [-10.4 + w * 1.6, 5 - w * 1.4 + s + o]],
  flail: (o, w) => [[3.4 + w * 2.6, .8 - w * 3.6], [6.6 + w * 4.4, -1 - w * 7.5]],
}, ZOPEN = { reach: .5, one: .4, claw: 1, grab: 1, flail: 1 };

// ---------- 사람들 ----------
const SK = { pale: ['#d6c8b4', '#a3917f', '#5d4d46'], ash: ['#c9c2b2', '#96907f', '#535049'], sallow: ['#d2bd98', '#9f8767', '#5a4735'], dark: ['#a08470', '#6f5546', '#37271f'], brown: ['#b99a7e', '#856751', '#473228'] };
// top.k: 옷 모양, c: 색 [밝음, 중간, 어두움], p: 무늬, in: 안에 받쳐 입은 옷, sl: 소매 길이(0~2), w: 얼굴의 상처, bl: 앞섶의 피
const ZLOOK = [
  { sk: SK.pale, hair: '#4a3626', hs: 'short', top: { k: 'shirt', c: ['#7f7f7d', '#55565a', '#2c2d33'], p: 'plaid' }, pant: ['#4b4d55', '#30323a', '#191a20'], sl: 1.85, w: 'gash', bl: .2 }, // 회색 체크 셔츠
  { sk: SK.sallow, hair: '#8a5a34', hs: 'wavy', fem: 1, top: { k: 'sweat', c: ['#8c8a4e', '#606032', '#34351c'], p: 'knit' }, pant: ['#5b5346', '#3d372e', '#211d18'], sl: 1.5, w: 'cheek', bl: .3 }, // 올리브색 스웨터
  { sk: SK.pale, hair: '#a27a48', hs: 'mop', top: { k: 'shirt', c: ['#8d7768', '#635146', '#352a25'] }, pant: ['#5a5040', '#3d362b', '#201c16'], sl: 1.1, w: 'jaw', bl: .55 }, // 흙빛 셔츠, 뜯긴 턱
  { sk: SK.pale, hair: '#c0a068', hs: 'long', fem: 1, top: { k: 'dress', c: ['#d8cba8', '#a8977a', '#64563f'], p: 'knit' }, pant: null, sl: 0, w: 'bite', bl: .42 }, // 크림색 원피스, 맨발
  { sk: SK.sallow, hair: '#1b1512', hs: 'curly', top: { k: 'open', c: ['#a4483a', '#6d2822', '#351412'], p: 'plaid', in: ['#3b3a3e', '#232226', '#111014'] }, pant: ['#465068', '#2e364a', '#181d2a'], sl: 1.9, w: 'maul', bl: .35 }, // 붉은 체크 셔츠, 뭉개진 얼굴
  { sk: SK.ash, hair: '#1a1415', hs: 'long', top: { k: 'suit', c: ['#565963', '#363841', '#1b1c23'], in: ['#8d5a78', '#5f3850', '#331c2b'], p: 'worn' }, pant: ['#474a54', '#2d2f38', '#17181f'], sl: 1.9, w: 'cheek', bl: .3 }, // 해진 정장, 보랏빛 셔츠, 풀린 넥타이
  { sk: SK.dark, hair: '#120e0e', hs: 'crew', top: { k: 'zip', c: ['#8c3a30', '#5f2420', '#301110'] }, pant: ['#a08c68', '#75654a', '#42382a'], sl: 1.8, w: 'gash', bl: .2 }, // 적갈색 집업
  { sk: SK.ash, hair: '#4e3a2a', hs: 'long', top: { k: 'shirt', c: ['#99a070', '#6c7350', '#3a3f2c'] }, pant: ['#54524e', '#383633', '#1d1c1b'], sl: 1.9, w: 'bite', bl: .25 }, // 연둣빛 셔츠
  { sk: SK.sallow, hair: '#b89a62', hs: 'messy', fem: 1, top: { k: 'vneck', c: ['#77405f', '#4e2540', '#281221'] }, pant: ['#6d553c', '#4b3928', '#281e15'], sl: 1.85, w: 'cheek', bl: .3 }, // 자줏빛 브이넥
  { sk: SK.dark, hair: '#0f0c0d', hs: 'crew', top: { k: 'sweat', c: ['#8088a0', '#596076', '#30343f'] }, pant: ['#7b7c5c', '#56573e', '#2f3022'], sl: 1.85, w: 'jaw', bl: .4 }, // 청회색 긴팔
  { sk: SK.pale, hair: '#33231b', hs: 'messy', fem: 1, top: { k: 'open', c: ['#6d5d49', '#483c2e', '#251e17'], in: ['#8b8c8a', '#626362', '#363737'], p: 'worn' }, pant: ['#474849', '#2e2f31', '#18191a'], sl: 1.8, w: 'bite', bl: .4 }, // 갈색 재킷
  { sk: SK.brown, hair: '#151011', hs: 'curly', fem: 1, top: { k: 'dress', c: ['#c5cdd0', '#8f999d', '#525b60'], p: 'lace' }, pant: null, sl: 0, w: 'gash', bl: .25 }, // 레이스 잠옷
  { sk: SK.sallow, hair: '#8b8782', hs: 'crew', top: { k: 'hood', c: ['#5d6350', '#3e4335', '#20231b'] }, pant: ['#54483a', '#393026', '#1e1914'], sl: 1.9, w: 'cheek', bl: .3 }, // 짙은 초록 점퍼, 센 머리
  { sk: SK.ash, hair: '#6d655c', hs: 'bald', top: { k: 'gown', c: ['#b9cbcc', '#85999c', '#4b5b60'], p: 'dots' }, pant: null, sl: .75, w: 'jaw', bl: .5 }, // 환자복
  { sk: SK.ash, hair: '#2b1f1a', hs: 'wavy', fem: 1, top: { k: 'vneck', c: ['#6f9ea0', '#4b7376', '#273f42'] }, pant: ['#668f92', '#45696c', '#24393c'], sl: .8, w: 'bite', bl: .6, badge: 1 }, // 수술복
  { sk: SK.brown, hair: '#1a1413', hs: 'short', top: { k: 'shirt', c: ['#7f93ad', '#566a85', '#2d394a'], p: 'guard' }, pant: ['#3c414e', '#262a34', '#13161c'], sl: 1.9, w: 'maul', bl: .3 }, // 경비 제복. 여기까지(ZCOMMON) 어디에나 나온다
  { sk: SK.pale, hair: '#1d1716', hs: 'short', top: { k: 'coat', c: ['#e9e9e2', '#b6b8b4', '#6b6e70'], in: ['#8fa9c4', '#5f7893', '#33424f'] }, pant: ['#474a54', '#2d2f38', '#17181f'], sl: 1.9, w: 'cheek', bl: .4, tie: '#6a2a34' }, // 의사: 흰 가운, 푸른 셔츠와 넥타이
  { sk: SK.ash, hair: '#2a1c18', hs: 'long', fem: 1, top: { k: 'coat', c: ['#ecebe6', '#babab6', '#707272'], in: ['#5f9a96', '#3f6f6d', '#213d3d'] }, pant: ['#4f8481', '#365e5c', '#1c3433'], sl: 1.9, w: 'bite', bl: .5 }, // 의사: 흰 가운, 청록 수술복
  { sk: SK.sallow, hair: '#8b8782', hs: 'bald', top: { k: 'coat', c: ['#e2e0d4', '#adaca2', '#66655f'], in: ['#d8d2c2', '#a39c8c', '#5d584e'] }, pant: ['#5a5040', '#3d362b', '#201c16'], sl: 1.9, w: 'gash', bl: .35, tie: '#2f3f5e' }, // 나이 든 의사
  { sk: SK.pale, hair: '#2c1d18', hs: 'wavy', fem: 1, top: { k: 'vneck', c: ['#d79aa4', '#a56a76', '#5c3841'] }, pant: ['#e0dcd6', '#aba6a2', '#625e5c'], sl: .8, w: 'cheek', bl: .5, badge: 1 }, // 간호사: 분홍 근무복, 흰 바지
  { sk: SK.brown, hair: '#171112', hs: 'long', fem: 1, top: { k: 'open', c: ['#3e5478', '#293a56', '#141d2d'], in: ['#e4e6e4', '#abb0b0', '#62686a'] }, pant: ['#dfe2e0', '#a7acac', '#5f6466'], sl: 1.8, w: 'bite', bl: .5 }, // 간호사: 흰 근무복에 남색 카디건
  { sk: SK.ash, hair: '#19120f', hs: 'crew', top: { k: 'vneck', c: ['#5b86b8', '#3b5f8a', '#1f344e'] }, pant: ['#557eae', '#385982', '#1d3049'], sl: .8, w: 'jaw', bl: .5, badge: 1 }, // 남자 간호사: 파란 근무복
  { sk: SK.ash, hair: '#3a2b24', hs: 'messy', bare: 1, top: { k: 'shirt', c: ['#c3d3df', '#8fa3b3', '#4f5f6c'], p: 'stripe' }, pant: ['#b8c9d6', '#8799a9', '#4a5966'], sl: 1.6, w: 'maul', bl: .5 }, // 환자: 푸른 줄무늬 환자복, 맨발
  { sk: SK.pale, hair: '#4a3328', hs: 'long', fem: 1, bare: 1, top: { k: 'shirt', c: ['#d8c8d0', '#a5929d', '#5e515a'], p: 'stripe' }, pant: ['#cdbdc6', '#9c8a95', '#594d55'], sl: 1.6, w: 'bite', bl: .45 }, // 환자: 연분홍 줄무늬 환자복
  { sk: SK.sallow, hair: '#a7a29b', hs: 'mop', top: { k: 'gown', c: ['#c6d6bd', '#92a58b', '#526050'], p: 'dots' }, pant: null, sl: .75, w: 'gash', bl: .55 }, // 나이 든 환자: 연둣빛 가운
  { sk: SK.pale, hair: '#1d1716', hs: 'crew', gear: 'police', top: { k: 'shirt', c: ['#a9c4de', '#7693b2', '#3d5169'] }, pant: ['#38425c', '#232b40', '#121724'], sl: 1.1, w: 'cheek', bl: .35, tie: '#1c2233' }, // 경찰: 하늘색 근무복
  { sk: SK.ash, hair: '#231916', hs: 'long', fem: 1, gear: 'police', top: { k: 'zip', c: ['#41506e', '#2a3650', '#151c2c'] }, pant: ['#38425c', '#232b40', '#121724'], sl: 1.9, w: 'bite', bl: .4 }, // 경찰: 남색 점퍼
  { sk: SK.sallow, hair: '#1b1512', hs: 'crew', gear: 'army', top: { k: 'sweat', c: ['#8d9068', '#62674a', '#33382a'], p: 'camo' }, pant: ['#858862', '#5b6045', '#2f3427'], sl: 1.9, w: 'jaw', bl: .4 }, // 군인: 얼룩무늬 전투복
  { sk: SK.dark, hair: '#0f0c0d', hs: 'crew', gear: 'army', top: { k: 'sweat', c: ['#9a9372', '#6e694f', '#3a382b'], p: 'camo' }, pant: ['#918b6c', '#66624a', '#353328'], sl: 1.9, w: 'gash', bl: .35 }, // 군인
  { sk: SK.pale, hair: '#2a1e1a', hs: 'short', gear: 'rescue', top: { k: 'sweat', c: ['#c0c8d1', '#8e97a3', '#575f6a'] }, pant: ['#9ba3ae', '#717985', '#474e58'], sl: 1.9, w: 'cheek', bl: .4 }, // 구조대원: 주인공, 동료와 같은 회색 전투복
  { sk: SK.brown, hair: '#171112', hs: 'short', fem: 1, gear: 'rescue', top: { k: 'sweat', c: ['#c0c8d1', '#8e97a3', '#575f6a'] }, pant: ['#9ba3ae', '#717985', '#474e58'], sl: 1.9, w: 'bite', bl: .45 }, // 구조대원
  { sk: SK.pale, hair: '#1b1615', hs: 'mop', top: { k: 'open', c: ['#4b5a80', '#303c5a', '#182034'], in: ['#e8e8e4', '#b4b6b8', '#6a6d72'] }, pant: ['#7e828c', '#565a64', '#2c2e35'], sl: 1.9, w: 'gash', bl: .35, tie: '#8c2f36', crest: 1 }, // 만학도의 교복: 남색 재킷, 붉은 넥타이. 모두 어른이다
  { sk: SK.ash, hair: '#241a16', hs: 'long', fem: 1, top: { k: 'open', c: ['#4b5a80', '#303c5a', '#182034'], in: ['#e8e8e4', '#b4b6b8', '#6a6d72'] }, pant: ['#7e828c', '#565a64', '#2c2e35'], sl: 1.9, w: 'bite', bl: .4, tie: '#8c2f36', crest: 1 }, // 교복 재킷
  { sk: SK.sallow, hair: '#33231b', hs: 'short', top: { k: 'vneck', c: ['#a59a86', '#766c5b', '#3f392f'], p: 'knit' }, pant: ['#7e828c', '#565a64', '#2c2e35'], sl: 1.85, w: 'jaw', bl: .4, tie: '#8c2f36', crest: 1 }, // 교복 조끼와 니트
  { sk: SK.brown, hair: '#151011', hs: 'wavy', fem: 1, top: { k: 'shirt', c: ['#eceae4', '#b8b6b0', '#6e6c69'] }, pant: ['#4b5a80', '#303c5a', '#182034'], sl: 1.1, w: 'cheek', bl: .5, tie: '#8c2f36' }, // 하복 셔츠
  { sk: SK.pale, hair: '#2b1f1a', hs: 'crew', top: { k: 'zip', c: ['#4f8a86', '#32615e', '#183432'] }, pant: ['#4f8a86', '#32615e', '#183432'], sl: 1.9, w: 'maul', bl: .35 }, // 체육복
  { sk: SK.sallow, hair: '#1d1716', hs: 'short', top: { k: 'shirt', c: ['#e6e8ea', '#b0b4b9', '#666b72'] }, pant: ['#474a54', '#2d2f38', '#17181f'], sl: 1.9, w: 'gash', bl: .45, tie: '#2f4a7e', badge: 1 }, // 회사원: 흰 셔츠와 넥타이
  { sk: SK.pale, hair: '#2c1d18', hs: 'long', fem: 1, top: { k: 'suit', c: ['#6d6470', '#483f4b', '#251f28'], in: ['#e6e0dc', '#b0a8a4', '#66605d'] }, pant: ['#6d6470', '#483f4b', '#251f28'], sl: 1.9, w: 'cheek', bl: .4 }, // 회사원: 정장
  { sk: SK.brown, hair: '#171112', hs: 'crew', top: { k: 'vneck', c: ['#5c4a3a', '#3d3026', '#201812'] }, pant: ['#3c3c40', '#262629', '#121214'], sl: .9, w: 'bite', bl: .5, badge: 1 }, // 상가 점원: 갈색 앞치마 빛 근무복
  { sk: SK.pale, hair: '#2a1c18', hs: 'long', fem: 1, top: { k: 'open', c: ['#b8453c', '#80302a', '#451814'], in: ['#eceae4', '#b8b6b0', '#6e6c69'] }, pant: ['#3a3d47', '#25272f', '#121318'], sl: 1.1, w: 'bite', bl: .45, badge: 1 }, // 아울렛 직원: 붉은 조끼, 흰 셔츠
  { sk: SK.sallow, hair: '#1b1512', hs: 'short', top: { k: 'shirt', c: ['#4f8f6c', '#33644a', '#193526'] }, pant: ['#5a5148', '#3c352e', '#1e1a16'], sl: 1, w: 'jaw', bl: .45, badge: 1 }, // 마트 직원: 초록 근무복
  { sk: SK.pale, hair: '#1d1716', hs: 'crew', top: { k: 'shirt', c: ['#8f9a86', '#67725f', '#3a4235'] }, pant: ['#87927e', '#616b59', '#363d31'], sl: 1.85, w: 'jaw', bl: .45, badge: 1 }, // 수용자: 풀빛 수용복
  { sk: SK.brown, hair: '#171112', hs: 'bald', top: { k: 'sweat', c: ['#a89a74', '#7c7052', '#48402c'] }, pant: ['#87927e', '#616b59', '#363d31'], sl: 1.1, w: 'gash', bl: .5, badge: 1 }, // 수용자: 누런 수용복
  { sk: SK.ash, hair: '#241a16', hs: 'mop', top: { k: 'shirt', c: ['#8f9a86', '#67725f', '#3a4235'] }, pant: ['#87927e', '#616b59', '#363d31'], sl: .8, w: 'maul', bl: .55, badge: 1 }, // 수용자
  { sk: SK.sallow, hair: '#1b1512', hs: 'crew', top: { k: 'shirt', c: ['#4a5878', '#323d58', '#1a2134'], p: 'guard' }, pant: ['#2c3448', '#1d2332', '#0e121c'], sl: 1.9, w: 'cheek', bl: .4, tie: '#141a28' }, // 교도관: 짙은 남색 제복
  { sk: SK.pale, hair: '#2a1c18', hs: 'long', fem: 1, top: { k: 'shirt', c: ['#a9b8cc', '#7c8ca4', '#445066'], p: 'guard' }, pant: ['#2c3448', '#1d2332', '#0e121c'], sl: 1.1, w: 'bite', bl: .45 }, // 교도관: 하늘색 근무복
  { sk: SK.pale, hair: '#1b1615', hs: 'short', top: { k: 'suit', c: ['#8c3038', '#5e1d26', '#320e14'], in: ['#eceae4', '#b8b6b0', '#6e6c69'] }, pant: ['#33343c', '#212228', '#101114'], sl: 1.9, w: 'gash', bl: .4, tie: '#c8a04a' }, // 호텔 직원: 포도줏빛 재킷
  { sk: SK.sallow, hair: '#2c1d18', hs: 'long', fem: 1, top: { k: 'vneck', c: ['#8c3038', '#5e1d26', '#320e14'] }, pant: ['#33343c', '#212228', '#101114'], sl: 1.4, w: 'bite', bl: .45, badge: 1 }, // 호텔 직원: 조끼
  { sk: SK.brown, hair: '#171112', hs: 'crew', top: { k: 'shirt', c: ['#f0eee8', '#c0beb8', '#74726e'] }, pant: ['#56585e', '#3a3c42', '#1e2024'], sl: 1.6, w: 'maul', bl: .6 } // 요리사: 흰 조리복
], ZCOMMON = 16, ROLE = { doctor: [16, 17, 18], nurse: [14, 19, 20, 21], patient: [13, 22, 23, 24], police: [25, 26], army: [27, 28], rescue: [29, 30], student: [31, 32, 33, 34, 35], office: [5, 36, 37, 38], seller: [38, 39, 40], inmate: [41, 42, 43], warder: [44, 45], bell: [46, 47], chef: [48] }; // ROLE: 병원 소탕(raid.js)에서 다수를 이루는 옷차림
{ const dust = a => a && a.map(v => '#' + hex(v).map((n, i) => Math.round((n + ([98, 86, 70][i] - n) * .2) * .95).toString(16).padStart(2, '0')).join('')); for (const k of ZLOOK) { k.top.c = dust(k.top.c); k.top.in = dust(k.top.in); k.pant = dust(k.pant); } } // 며칠을 헤맨 옷: 모든 색에 흙먼지를 섞는다
// ---------- 제복과 방탄 장비 ----------
const UNIFORM = .12, HELMET = .55; // 어느 곳에나 섞여 나오는 제복 좀비(경찰, 군인, 구조대)의 비율 / 방탄복을 입은 좀비가 방탄 헬멧까지 쓴 비율
function gearUp(z, look = z.look) { // 옷차림에 맞는 장비를 입힌다. 군인과 구조대는 늘 방탄복을 입고, 경찰은 모자만 쓴다
  z.look = look; const g = ZLOOK[look].gear; z.vest = g === 'army' || g === 'rescue' ? g : ''; z.helm = z.vest && Math.random() < HELMET ? z.vest : g === 'police' && Math.random() < .6 ? 'cap' : ''; z.kit = g === 'rescue' ? rescueKit(z, ZLOOK[look]) : null; z.hp0 = z.bp0 = z.fp = null; if (z.fat && (z.vest || z.kit)) fatten(z, false); return z;
}
const RVEST = [['#626872', '#474c55', '#2c2f36'], ['#4c5668', '#353d4d', '#20252f'], ['#6a6a58', '#4c4c3e', '#2e2e25'], ['#54565c', '#35373c', '#1e1f23']]; // 구조대의 방탄 조끼 색. 동료(raid.js)와 함께 쓴다
function rescueKit(z, k) { const mask = Math.random() < .5; return { hat: z.helm ? 'helmet' : pickOf(['cap', 'cap', '']), mask, bare: Math.random() < .35, vest: pickOf(RVEST), tail: !!k.fem && !z.helm && !mask }; } // 구조대원 좀비의 복장. 동료의 kit과 같은 이름을 쓴다. z.kit이 있으면 주인공, 동료와 같은 헬멧, 복면, 헤드셋, 조끼, 장갑, 무릎 보호대를 그린다
const bootOf = (z, far) => z.kit ? far ? ['#26282d', '#131417'] : ['#41444c', '#1b1c20'] : far ? ['#2c2521', '#120e0d'] : BOOT;
const uniform = z => gearUp(z, pickOf(ROLE[pickOf(['police', 'police', 'army', 'rescue'])]));
const plated = (z, part) => part === 'head' ? !!z.helm && z.helm !== 'cap' && !z.headGone : part === 'body' && !!z.vest, PLATE = { head: .2, body: .28 }; // plated: 방탄에 막히는 자리, PLATE: 막힌 탄이 주는 피해의 비율. AP탄은 그대로 뚫는다
function clang(z, x, y, dir) { Snd.ping(x); for (let i = 0; i < 5; i++) part(x, y, -dir * rand(20, 120), rand(-90, 30), rand(.1, .3), i % 2 ? '#fff2b8' : '#ffc45e', .5, 200); part(x, y, -dir * 20, -30, .4, '#6d7078', 1, 60); }
const lookOf = z => z.man || ZLOOK[(z.look || 0) % ZLOOK.length], BOOT = ['#443a32', '#1c1714']; // z.man: 살아 있는 사람과, 그 사람이 변한 좀비의 옷차림(raid.js). 옷차림이나 색에 ok가 붙어 있으면 피와 얼룩을 그리지 않는다

// ---------- 점 단위 칠하기 ----------
const mixc = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const tone = (cols, k) => { const f = clampK(1 - k) * 2, i = f < 1 ? 0 : 1; return mixc(hex(cols[i]), hex(cols[i + 1]), Math.min(1, f - i)); }, clampK = k => Math.max(0, Math.min(1, k)); // k 1: 가장 밝다
const vn = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, h = (p, q) => hash(p * 1.7 + q * 57.3 + s * 3.1), u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }; // 부드러운 얼룩
const clampB = v => v < 0 ? 0 : v > 255 ? 255 : v | 0;
function tex(c, pts, f) { // 다각형 안의 점마다 f(x, y, u)로 색을 정한다. u: 왼쪽 0, 오른쪽 1
  const s = 1 / HD; let a = 1e9, b = -1e9; for (const p of pts) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
  for (let y = Math.floor(a * HD) / HD; y < b; y += s) {
    const xs = [], m = y + s / 2; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if ((p[1] <= m) !== (q[1] <= m)) xs.push(p[0] + (m - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); } xs.sort((p, q) => p - q);
    for (let i = 0; i + 1 < xs.length; i += 2) { const l = hq(xs[i]), r = hq(xs[i + 1]); for (let x = l; x < r; x += s) { const k = f(x, y, (x - l) / Math.max(s, r - l)); if (k) { c.fillStyle = typeof k === 'string' ? k : c.ink ? clampB(k[0]) << 16 | clampB(k[1]) << 8 | clampB(k[2]) : `rgb(${k[0] | 0},${k[1] | 0},${k[2] | 0})`; c.fillRect(x, y, s, s); } } }
  }
}
const skinT = (sk, seed, base = .62) => (x, y, u) => { if (sk.ok) return tone(sk, base + .12 + (u - .45) * .5 + (vn(x * .5, y * .5, seed) - .5) * .1); const n = vn(x * .7, y * .7, seed), k = base + (u - .45) * .5 + (n - .5) * .3 + (hash(x * 9 + y * 31) - .5) * .07; let col = tone(sk, k); if (n > .64) col = mixc(col, [98, 74, 88], .3); else if (n < .3) col = mixc(col, [116, 118, 98], .25); return col; }; // 멍들고 얼룩진 살빛
function clothT(g, seed, o = {}) { // 옷감: 주름, 무늬, 흙먼지, 핏자국. o.h: 옷의 길이, o.bl: 앞섶을 적신 피
  const h = o.h || 14; return (x, y, u) => {
    const X = Math.round(x * 2) + 60, Y = Math.round(y * 2) + 60, v = y / h; let k = .3 + .62 * Math.sin(Math.min(1, u * .8 + .12) * 2.6) - v * .16 + Math.sin(x * 1.1 + y * .8 + vn(x * .4, y * .4, seed) * 7) * .13 + (hash(X * 3.3 + Y * 7.7) - .5) * .09, col;
    if (g.p === 'plaid') { const a = X % 7 < 2, b = Y % 7 < 2; k -= (a ? .16 : 0) + (b ? .16 : 0); col = tone(g.c, k); if (X % 7 === 4 || Y % 7 === 4) col = mixc(col, [212, 196, 172], .16); }
    else { if (g.p === 'knit') k += Y % 2 ? .05 : -.03; else if (g.p === 'stripe') k += X % 3 ? 0 : .22; col = tone(g.c, k); if (g.p === 'lace' && (X + Y) % 4 === 0 && Y % 3) col = mixc(col, hex(g.c[2]), .45); if (g.p === 'dots' && X % 5 === 1 && (Y + (X % 10 > 5 ? 2 : 0)) % 5 === 0) col = mixc(col, [58, 92, 118], .7); if (g.p === 'camo') { const n = vn(x * .75, y * .75, 5), m = vn(x * .9 + 9, y * .7, 8); col = n > .62 ? mixc(col, [58, 50, 36], .6) : m > .6 ? mixc(col, [44, 58, 40], .62) : n < .3 ? mixc(col, [172, 166, 128], .34) : col; } if (g.p === 'worn' && vn(x * 1.4, y * 1.4, seed + 21) > .74) col = mixc(col, [128, 92, 62], .4); }
    const d = vn(x * .45, y * .45, seed + 9) + v * .2; if (d > .6 && !g.ok) col = mixc(col, [78, 64, 50], Math.min(.55, (d - .55) * 1.8)); // 흙먼지
    if (o.bl) { const n = vn(x * .9, y * .32, seed + 4), e = o.bl * (.75 + (u - .5) * 1.1) + (n - .5) * .62 - v * .75 - .06; if (e > 0) col = mixc(col, n > .66 ? [104, 20, 23] : [64, 14, 16], Math.min(.88, .5 + e * 2)); }
    return col;
  };
}

// ---------- 상처 ----------
function bullet(c, x, y, s, run, w = {}) { // 총상 하나
  const h = w.h || 0, j = i => hash(h + i), k = w.k; if (k === 'pin') { R(c, GORE.dark, x, y, .5, .5); R(c, GORE.blood, x, y + .5, .5, run * .6); return; } // 작고 깨끗한 구멍
  if (k === 'graze') { const a = j(1) * 1.2 - .6; for (let i = 0; i < 7; i++) { const u = (i - 3) * .5; R(c, i % 3 ? GORE.flesh2 : GORE.flesh, x + u, y + u * a, .5, 1); R(c, GORE.dark, x + u, y + u * a + .5, .5, .5); } R(c, GORE.blood, x + 1, y + 1, .5, run * .7); return; } // 스치며 길게 팬 자국
  if (k === 'bloom' || k === 'exit' || k === 'tear') { const r0 = k === 'tear' ? 1.6 : k === 'exit' ? 1.5 * s : 2.1; for (let v = -3; v <= 3; v += .5) for (let u = -3; u <= 3; u += .5) { const d = Math.hypot(u, v * 1.1) / r0, e = d + (hash(h + u * 7 + v * 13) - .5) * .7; if (e < 1.05) R(c, e < .38 ? GORE.dark : e < .62 ? hash(h + u + v * 3) > .5 ? GORE.flesh : GORE.wet : e < .85 ? GORE.flesh2 : GORE.dry, x + u, y + v, .5, .5); } if (k !== 'tear') for (let i = 0; i < 3; i++) R(c, i % 2 ? GORE.bone : GORE.bone2, x + (j(i) - .5) * r0 * 1.4, y + (j(i + 5) - .5) * r0 * 1.4, i ? .5 : 1, .5); for (let i = 0; i < 3; i++) R(c, i % 2 ? GORE.dry : GORE.blood, x + (i - 1) * .8, y + r0 * .7, .5, run * (.5 + j(i + 9))); if (k === 'tear') L(c, GORE.fat, x - 1, y - .8, x + 1, y - .6, .5); return; } // 벌어진 살과 뼛조각
  R(c, GORE.flesh, x - s, y - s, s * 2, s * 2); R(c, GORE.flesh2, x - s, y - s, s, .5); R(c, GORE.dark, x - s + .5, y - s + .5, Math.max(.5, s * 2 - 1), Math.max(.5, s * 2 - 1)); R(c, GORE.blood, x - .25, y + s, .5, run); if (s > .8) R(c, GORE.blood, x + .5, y + s, .5, run * .5); } // 총상 하나: 찢긴 살, 검붉은 구멍, 흘러내린 피
// 절단면: 너덜너덜한 피부, 근육 다발, 부러진 뼈와 골수, 늘어진 힘줄. a는 잘린 방향
function stump(c, x, y, a, w, sk, seed) {
  const ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v];
  for (let v = -w / 2; v <= w / 2; v += .5) { // 피부는 바깥쪽, 안쪽은 근육
    const e = Math.abs(v) / (w / 2), j = hash(seed + v * 7) * 1.6, col = e > .75 ? sk[1] : hash(seed + v * 3) > .5 ? GORE.flesh : GORE.wet; L(c, col, ...at(-1, v), ...at(j, v), .5); if (e > .45 && e <= .75) L(c, GORE.fat, ...at(-.5, v), ...at(0, v), .5);
  }
  const b = 1.6 + hash(seed) * 1.8; L(c, GORE.bone2, ...at(-.5, .4), ...at(b - .3, .4), 1.5); L(c, GORE.bone, ...at(-.5, 0), ...at(b, 0), 1); R(c, GORE.wet, ...at(b, 0), .5, .5);
  for (let i = 0; i < 3; i++) { const [p, q] = at(.5, (i - 1) * w * .32), l = 1.5 + hash(seed + i * 5) * 3; L(c, i % 2 ? GORE.blood : GORE.flesh2, p, q, p + (hash(seed + i) - .5) * 1.5, q + l, .5); }
}
// ---------- 팔다리 ----------
function seg(c, cols, a, b, w0, w1, p) { // 굵기가 변하는 마디. 빛은 앞쪽 위에서 온다. p: 무늬
  const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.max(.1, Math.hypot(dx, dy)); let nx = -dy / d, ny = dx / d; if (nx * .6 - ny < 0) { nx = -nx; ny = -ny; }
  const at = (t, k) => { const w = w0 + (w1 - w0) * t; return [a[0] + dx * t + nx * w * k, a[1] + dy * t + ny * w * k]; }, quad = (k, l) => [at(0, k), at(1, k), at(1, l), at(0, l)], j = Math.max(1, w1 - .5);
  R(c, cols[2], b[0] - j / 2, b[1] - j / 2, j, j); P(c, cols[2], quad(-.5, .5)); P(c, cols[1], quad(-.24, .5)); P(c, cols[0], quad(.1, .34));
  if (p === 'plaid') { L(c, cols[2], ...at(0, .05), ...at(1, .05), .5); for (let t = .5; t < d; t += 3) L(c, cols[2], ...at(t / d, -.4), ...at(t / d, .45), .5); }
}
// 팔다리 하나: 어깨(엉덩이) a, 팔꿈치(무릎) b, 손(발) e. 잘렸으면 b 앞에서 끝난다
function zlimb(c, z, part, a, b, e, w0, w1, sk, cloth, reach, shoe, p) { // reach: 옷이 덮는 길이(0~2), p: 옷 무늬
  if (z.fat) { w0 *= FAT.limb + .12; w1 *= FAT.limb - .1; }
  const cut = z.cut && z.cut[part], hurt = ruin(z, part), seed = (z.seed || 0) * 10 + part.length + part.charCodeAt(3), low = cut === 'low', b1 = cut && !low ? lerp2(a, b, .72) : b, leg = part[0] === 'l', line = t => t < 1 ? lerp2(a, b, t) : lerp2(b, e, t - 1), wm = (w0 + w1) / 2, we = w1 * .72;
  seg(c, sk, a, b1, w0, wm); if (!cut) { seg(c, sk, b, e, wm * .95, we); if (!sk.ok) for (let i = 0; i < 5; i++) { const q = line(.3 + i * .36); R(c, hash(seed + i) > .5 ? GORE.dry : sk[2], q[0] + (hash(seed + i * 3) - .5) * w1 * .7, q[1], .5 + hash(seed + i) * 1, .5); } }
  const end = low ? lerp2(b, e, .38) : b1; if (low) seg(c, sk, b, end, wm * .95, wm * .85);
  if (cloth) Ink.as(Ink.S.mat || 3, () => {
    const m = low ? Math.min(reach, 1.25) : cut ? .72 : reach, x = leg ? .7 : .6; seg(c, cloth, a, line(Math.min(1, m)), w0 + x, wm + x, p); if (m > 1) seg(c, cloth, b, line(m), wm + x, we + x + (leg ? .6 : .3), p);
    const h = line(m), f = (t, d, l) => { const q = line(t); L(c, cloth[2], q[0] - l, q[1], q[0] + l * .4, q[1] + d, .5); }; f(.3, 1, 1.2); if (m > 1) { f(.92, .5, 1.2); f(1.08, 1, 1); f(m - .2, .5, 1); } // 주름
    if (Math.abs(e[1] - a[1]) > 4) for (let i = 0; i < 4; i++) R(c, cloth[i % 2 ? 1 : 2], h[0] - we / 2 + i * .8, h[1], .5, .5 + hash(seed + i) * 1.6); // 해진 끝단
    if (cloth.ok); else if (leg && !cut) { const q = line(1); R(c, '#4b3f33', q[0] - .5, q[1] - .5, 1.5, .5); R(c, cloth[2], q[0], q[1] + .5, 1, .5); } else if (!cut && hash(seed) > .4) for (let i = 0; i < 5; i++) { const q = line(Math.max(.2, m - .1 - i * .07)); R(c, i % 2 ? GORE.dry : GORE.blood, q[0] - .5 + (hash(seed + i) - .5), q[1], 1, .5); } // 무릎의 흙, 소매의 피
  });
  if (z.kit && part === 'armF' && (!cut || low)) { const q = line(.62), x = q[0] - 1.2, y = q[1] - 1.2; R(c, '#101114', x, y, 2.5, 2.5); R(c, '#dfe3e8', x + .5, y + .5, 1.5, .5); R(c, '#dfe3e8', x + .5, y + 1.5, .5, .5); R(c, '#c8443a', x + 1.5, y + 1.5, .5, .5); } // 소매의 부대 표지
  if (z.kit && part === 'legF' && !cut) { // 구조대: 무릎 보호대와 허벅지의 빈 권총집
    P(c, ['#4a4e57', '#23252b'], [[b[0] - .5, b[1] - 2], [b[0] + 2, b[1] - 1.5], [b[0] + 2, b[1] + 1], [b[0], b[1] + 1.5]]); R(c, '#807e72', b[0] + .5, b[1] - 1.5, 1, .5);
    c.save(); c.translate(hq(a[0] - .5), hq(a[1] + .5)); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]) - 1.57); R(c, '#15161a', -2, 3.5, 4.5, 1); R(c, '#4b4f58', 1, 3.5, 1, 1); P(c, ['#4b4f58', '#26282e', '#141519'], [[-3.5, .5], [0, .5], [0, 3], [-.5, 6.5], [-2.5, 6.5], [-3, 3]]); R(c, '#6a6f79', -3, 1, .5, 4); c.restore();
  }
  if (hurt > .3 && !cut) { // 살이 패여 근육이, 더 심하면 뼈가 드러난다
    const t0 = .72 - hurt * .12, t1 = 1.15 + hurt * .35, n = 14;
    for (let i = 0; i <= n; i++) { const k = i / n, [x, y] = line(t0 + (t1 - t0) * k), h = w1 * Math.sin(k * 3.14) * (.55 + hash(seed + i) * .5), o = (hash(seed + i + 20) - .5) * .8; if (h < .5) continue; R(c, GORE.dry, x - .5, y + o - h / 2 - .25, 1.5, h + .5); R(c, i % 3 ? GORE.flesh : GORE.wet, x - .25, y + o - h / 2, 1, h); if (i % 2) R(c, GORE.flesh2, x, y + o - h / 4, .5, .5); if (hash(seed + i + 40) > .65) R(c, GORE.blood, x, y + h / 2, .5, 1 + hash(seed + i) * 2.5); }
    if (hurt > .55) { const a = line(.88), m = line(1), e = line(1.2); L(c, GORE.dark, ...a, ...m, 1.5); L(c, GORE.dark, ...m, ...e, 1.5); L(c, GORE.bone, ...a, ...m, .5); L(c, GORE.bone2, a[0], a[1] + .5, m[0], m[1] + .5, .5); L(c, GORE.bone, m[0] + .5, m[1] - .5, ...e, .5); R(c, GORE.bone, a[0] - .5, a[1] - .5, 1, 1); } // 부러진 뼈
  }
  if (leg && !cut && shoe !== null) drawFoot(c, e, shoe, sk);
  if (z.wounds) for (const w of z.wounds) if (w.part === part && !(cut && w.t > .6)) { const q = line(w.t); bullet(c, q[0] + w.o * w0 * .3, q[1], w.s, w.run, w); }
  if (cut) stump(c, ...end, low ? Math.atan2(e[1] - b[1], e[0] - b[0]) : Math.atan2(b[1] - a[1], b[0] - a[0]), low ? w1 : w0, sk, seed);
}
function drawFoot(c, [x, y], shoe, sk) { // 끈 풀린 신발, 없으면 때 묻은 맨발
  if (shoe) { P(c, shoe, [[x - 1.8, y - 1.8], [x + 1.3, y - 1.8], [x + 2.2, y - .4], [x + 4.4, y + .4], [x + 4.7, y + 1.6], [x - 2, y + 1.6]]); R(c, '#0b090a', x - 2, y + 1.5, 6.5, .5); R(c, '#8b8172', x + 1, y - .5, 1, .5); R(c, '#6d6456', x - 1.5, y + 1, 5, .5); }
  else { P(c, [sk[0], sk[1], sk[2]], [[x - 1.4, y - 1.6], [x + 1, y - 1.6], [x + 2, y], [x + 4, y + .8], [x + 4.2, y + 2], [x - 1.8, y + 2]]); for (let i = 0; i < 3; i++) R(c, sk[2], x + 2.4 + i * .7, y + 1.2, .5, .5); R(c, '#3f3128', x - 1.5, y + 1.5, 5, .5); R(c, GORE.dry, x, y + .5, 1.5, .5); }
}
function zhand(c, z, part, e, sk, from, open = 0) { // 힘없이 굽은 손가락. from: 팔꿈치, open 1: 움켜쥐려고 벌린 손
  if (z.cut && z.cut[part]) return; if (z.kit && !z.kit.bare) sk = part === 'armF' ? ['#5b606a', '#30333a', '#16171b'] : ['#30333a', '#1d1f24', '#101114']; /* 검은 전술 장갑 */ const a = Math.atan2(e[1] - from[1], e[0] - from[0]), ca = Math.cos(a), sa = Math.sin(a), at = (u, v) => [e[0] + ca * u - sa * v, e[1] + sa * u + ca * v], seed = z.seed || 0;
  L(c, sk[2], ...at(0, .4), ...at(1.2, .4), 2.5); L(c, sk[1], ...at(0, 0), ...at(1, 0), 2);
  for (let i = 0; i < 4; i++) { const v = -1.1 + i * .75, l = 1.9 + open * .5 + hash(i + seed) * .5, f = v * (1 + open * .5), k = at(1.2 + l * .5, f), t = at(1.2 + l * (open ? 1 : .8), f + (open ? .5 : .9) * (i < 2 ? .6 : 1)); L(c, i % 2 ? sk[1] : sk[0], ...at(1, v), ...k, .5); L(c, i > 1 ? sk[2] : sk[1], ...k, ...t, .5); }
  L(c, sk[0], ...at(.4, -1), ...at(1.8, -1.9 - open * .5), .5); if (!sk.ok && hash(seed * 3 + part.charCodeAt(3)) > .35) { R(c, '#66131a', ...at(.8, -.4), 1.5, .5); R(c, GORE.dry, ...at(2, .4), 1, .5); }
}

// ---------- 머리 ----------
function zhead(c, z, k, x, y, jaw) { // x: 머리 가운데, y: 정수리. 옆얼굴이고 오른쪽을 본다
  const { sk, hair, hs, w, ok } = k, seed = z.seed || 0, hv = z.hv || '', gone = z.headGone === 1 && (hv === 'back' || hv === 'face') ? 0 : z.headGone || 0, noJaw = hv === 'jaw' && gone < 2, at = a => a.map(([p, q]) => [x + p, y + q]), H = [mixc(hex(hair), [255, 236, 206], .24), hex(hair), mixc(hex(hair), [6, 4, 8], .55)].map(v => '#' + v.map(n => (n | 0).toString(16).padStart(2, '0')).join(''));
  if (gone > 1) { // 목만 남았다: 척추, 기도, 아래턱 조각
    P(c, sk, at([[-2.5, 6], [1.5, 5.5], [2, 9], [-3, 9]])); stump(c, x - .5, y + 6.5, -1.4, 4.5, sk, seed + 3); R(c, GORE.dark, x + .5, y + 6, 1, 1); P(c, [sk[1], sk[2]], at([[1, 6], [4, 5.5], [3.5, 7.5], [1, 8]])); for (let i = 0; i < 4; i++) R(c, GORE.bone, x + 1.5 + i * .7, y + 5, .5, 1); R(c, GORE.blood, x - 2, y + 8, 5, 1.5); return;
  }
  const back = hs === 'long' || hs === 'wavy', hairT = (s = 1) => (p, q, u) => { const n = hash(Math.round((p - x) * 2 + (q - y) * .5) * 3.7 + s); return tone(H, .3 + n * .55 - (q - y) * .035 + (u - .5) * .2); };
  if (back) tex(c, at(hs === 'wavy' ? [[-4.6, 1], [-2, 0], [-.6, 6], [-1.4, 9], [-2.2, 12], [-5.4, 11.4], [-6.2, 8], [-5, 5]] : [[-4.4, 1], [-1.6, 0], [-.6, 7], [-1.2, 13], [-2.6, 11.6], [-3.4, 14], [-5, 12.4], [-5, 6]]), hairT(5)); // 목 뒤로 늘어진 머리
  if (!z.neckOn) { tex(c, at([[-2.9, 4.5], [1.2, 6], [1.4, 8.4], [2.4, 11], [-3.6, 11], [-3.2, 8]]), skinT(sk, seed + 1, .34)); L(c, sk[2], x + .2, y + 7.5, x - .6, y + 10, .5); L(c, sk[1], x + 1, y + 8, x + .8, y + 10, .5); } // 목과 힘줄. 온몸을 그릴 때는 putNeck이 몸통보다 먼저 그린다
  const top = gone ? 2.6 : -9, sh = skinT(sk, seed + 2, .62), skull = [[-3.8, 3], [-3.6, 1.4], [-2.2, -.2], [0, -.8], [2, -.5], [3.3, .6], [3.8, 2], [3.4, 2.9], [3.9, 3.9], [4.8, 4.9], [4.1, 5.3], [4, 6], [2.6, 6.7], [-.6, 6.8], [-2.4, 6], [-3.6, 4.6]];
  // 아래턱: 벌어진 입과 이
  const j = noJaw ? 0 : jaw, f = k.fem ? .4 : 0; if (!noJaw) tex(c, at([[-1.8, 5.4], [1, 6], [3.6, 6.4 + j], [3.8 - f, 7.6 + j], [2.8 - f, 8.7 - f + j], [.8, 8.5 - f + j * .8], [-1.6, 7 + j * .3]]), skinT(sk, seed + 3, .42)); P(c, '#23060a', at([[.8, 5.6], [4, 5.6], [3.6, 6.5 + j], [1.2, 6.4 + j]]));
  tex(c, at(skull), (p, q, u) => q - y < top + (hash(p * 5 + seed) - .5) * 1.6 ? null : sh(p, q, u)); P(c, '#23060a', at([[1.4, 5.8], [4, 5.7], [3.7, 6.3 + j], [1.8, 6.2 + j]]));
  if (ok) { tex(c, at([[.6, 5], [4.1, 5.1], [3.9, 6.4], [.8, 6.4]]), sh); if (j > .5) { P(c, '#4a1a1c', at([[2.2, 5.9], [4, 5.8], [3.6, 6.3 + j], [2.4, 6.2 + j]])); R(c, '#ece4d4', x + 2.5, y + 5.9, 1.3, .5); } else { R(c, '#8a4a44', x + 2.2, y + 6, 1.8, .5); R(c, sk[2], x + 2.6, y + 6.8, 1, .5); } } else for (let i = 0; i < 5; i++) { if (hash(seed + i) > .12) R(c, i % 2 ? '#d4c8a4' : '#a99a72', x + 1.7 + i * .45, y + 5.8, .5, .5); if (j > .4 && hash(seed + i + 9) > .3) R(c, '#b3a57c', x + 1.6 + i * .42, y + 6 + j, .5, .5); }
  // 꺼진 눈두덩, 뿌연 눈, 광대, 콧방울, 귀
  if (ok && k.dead) { R(c, sk[1], x + 1.8, y + 2.2, 1.9, 1.2); R(c, '#2a1a16', x + 1.8, y + 3.2, 1.9, .5); R(c, H[2], x + 1.6, y + 1.1, 2.1, .5); R(c, sk[1], x + 2, y + 3.8, 1.4, .5); } /* 숨진 사람은 눈을 감았다 */ else if (ok) { R(c, '#f4f0e8', x + 2, y + 2.4, 1.5, 1.2); R(c, '#241812', x + 2.8, y + 2.4, .7, 1.2); R(c, '#2a1a16', x + 1.8, y + 2, 1.9, .5); R(c, H[2], x + 1.6, y + 1.1, 2.1, .5); R(c, sk[1], x + 2, y + 3.8, 1.4, .5); } else { P(c, 'rgba(58,26,34,.62)', at([[1, 2.2], [3.5, 1.9], [3.7, 3.4], [2.4, 4.2], [.8, 3.6]])); R(c, '#170a0c', x + 1.7, y + 2.5, 2, 1); R(c, '#b9b194', x + 2.5, y + 2.5, 1, 1); R(c, '#7d6f62', x + 2.5, y + 3, 1, .5); R(c, hash(seed) > .5 ? '#c08a3c' : '#93a49c', x + 3, y + 2.5, .5, .5); R(c, sk[2], x + 1.3, y + 1.8, 2.4, .5); R(c, H[1], x + 1.6, y + 1.3, 2, .5); }
  R(c, sk[0], x + 1.2, y + 4.1, 2, .5); R(c, sk[2], x + .4, y + 5, 1.4, 1); R(c, '#2a1416', x + 4, y + 5, .5, .5); R(c, sk[0], x + 3.7, y + 4, .5, .5); R(c, sk[1], x - 1.2, y + 2.8, 1.4, 2); R(c, sk[0], x - 1.2, y + 2.8, .5, 1.5); R(c, sk[2], x - .5, y + 3.3, .5, 1); if (!ok) L(c, 'rgba(92,70,104,.55)', x + .2, y + .8, x + 1, y + 2.4, .5); // 관자놀이의 핏줄
  if (z.fat && !noJaw) { tex(c, at([[-2.6, 4.6], [-.4, 4.4], [1, 5.8], [2.6, 7.4 + j], [3.6, 8.2 + j], [3, 9.9 + j * .7], [.8, 10.6 + j * .4], [-2, 10], [-3.6, 7.6]]), skinT(sk, seed + 2, .6)); L(c, sk[2], x - 1.6, y + 8.4 + j * .3, x + 2.8, y + 8.9 + j, .5); L(c, sk[2], x + .9, y + 5.2, x + 1.2, y + 7, .5); R(c, sk[0], x - .6, y + 5.6, 1.5, .5); L(c, sk[2], x - 1.4, y + 10, x + 1.6, y + 10.3 + j * .4, .5); } // 늘어진 볼과 두 겹의 턱
  // 입에서 턱, 목으로 흐른 피. 갓 문 것처럼 젖은 곳과 말라붙은 곳이 섞여 있다
  const wet = (p, q) => vn(p * 1.3, q * 1.3, seed + 6), full = w === 'jaw' || w === 'maul' ? .34 : w === 'gash' ? .72 : .54; if (!ok) tex(c, at([[1.2, 5.4], [4.2, 5.2], [3.9, 7.8 + j], [2.6, 9 + j], [1, 8.4 + j], [.4, 6.6]]), (p, q) => { const n = wet(p, q), m = q - y; return m > 5.6 && m < 6.2 + j && p - x > 1.6 ? null : n > full ? (n > .7 ? [122, 24, 27] : [78, 15, 18]) : null; }); for (let i = 0; i < (ok ? 0 : full < .5 ? 3 : 1); i++) R(c, i % 2 ? GORE.dry : '#66131a', x + .8 + i * .9, y + 8 + j * .7, .5, 1 + hash(seed + i) * 2);
  const meat = (pts, d = .5) => tex(c, at(pts), (p, q) => { const n = vn(p * 1.9, q * 1.9, seed + 11); return n > .7 ? [168, 62, 58] : n > d ? [112, 25, 28] : n > .28 ? [70, 14, 17] : [30, 6, 9]; });
  if (noJaw) { meat([[-1.8, 5.8], [3, 6], [2.2, 7.2], [1.6, 9], [-1.6, 9]], .4); L(c, '#8a3a44', x + 1.4, y + 6.8, x + 2.2, y + 10.4, 1.5); L(c, '#b05a60', x + 1.2, y + 6.8, x + 2, y + 10, .5); for (let i = 0; i < 5; i++) R(c, i % 2 ? '#d4c8a4' : '#a99a72', x + 1.4 + i * .5, y + 5.8, .5, 1); for (let i = 0; i < 4; i++) R(c, i % 2 ? GORE.blood : GORE.dry, x - .8 + i, y + 8.8, .5, 2 + hash(seed + i) * 3); } // 아래턱이 날아가 혀가 늘어졌다
  else if (w === 'jaw') { meat([[-.2, 5.2], [2, 5], [2.4, 7.2], [3.4, 8.4 + j], [1, 9.2 + j], [-1.2, 8.4], [-1, 6.4]]); for (let i = 0; i < 4; i++) R(c, i % 2 ? '#d4c8a4' : '#b3a57c', x + .2 + i * .5, y + 6.1, .5, .8); } // 턱살이 뜯겨 어금니가 보인다
  else if (w === 'cheek') { meat([[.2, 3.8], [1.8, 4.2], [2, 5.8], [.8, 6.6], [-.4, 5.4]]); R(c, '#d4c8a4', x + 1, y + 5.5, 1, .5); R(c, GORE.blood, x + .4, y + 6.4, .5, 2); }
  else if (w === 'maul') { meat([[.2, .4], [2.4, .2], [3.6, 1.8], [3.4, 3], [4.4, 4.8], [3.6, 5.6], [.6, 6.2], [-.8, 4.4], [.6, 2.8]], .44); R(c, '#170a0c', x + 1.8, y + 2.4, 1.8, 1.2); R(c, '#eae4cc', x + 2.4, y + 2.6, 1, 1); R(c, '#8a2b22', x + 2.9, y + 2.9, .5, .5); R(c, GORE.bone2, x + .8, y + 4, 1.2, .5); for (let i = 0; i < 4; i++) R(c, '#d4c8a4', x + 1.6 + i * .5, y + 5.6, .5, .6); } // 반쯤 뭉개진 얼굴
  else if (w === 'gash') { meat([[.8, -.1], [2.6, .2], [2.8, 1.4], [1.4, 1.5]]); L(c, GORE.blood, x + 2, y + 1.4, x + 1.4, y + 3.6, .5); L(c, GORE.dry, x + 1.4, y + 3.6, x + 1.2, y + 5.6, .5); }
  else if (w === 'bite') { meat([[-1.6, 6.8], [.6, 7], [1.2, 9], [-.2, 10.2], [-2.4, 9.4]]); for (let i = 0; i < 3; i++) R(c, GORE.blood, x - 1.6 + i, y + 9.6, .5, 1.4); } // 물린 목
  if (gone) { // 깨진 두개골과 흘러나온 뇌
    for (let i = 0; i < 9; i++) { const u = x - 3.7 + i * .85; R(c, i % 2 ? GORE.bone : GORE.bone2, u, y + 3 - hash(seed + i) * 2, 1, 1 + hash(seed + i) * 1.4); } P(c, [GORE.brain, GORE.brain2], at([[-2.6, 3], [-2, 1.2], [0, .6], [1.5, 1.6], [2, 3.2]])); for (let i = 0; i < 4; i++) L(c, GORE.brain2, x - 2 + i, y + 1.5 + (i % 2), x - 1.5 + i, y + 2.5, .5);
    P(c, [GORE.wet, GORE.blood], at([[-3.7, 3], [-2, 3], [-2.5, 7], [-3.5, 6]])); R(c, GORE.gut, x - 4, y + 4, 1, 1.5); R(c, GORE.blood, x + 1, y + 3, .5, 4); if (back) tex(c, at([[-4, 4], [-2, 4], [-1.6, 9], [-4, 9]]), hairT(2));
  } else {
    const T0 = hairT(1), cap = { short: [[-4, 3.4], [-4.2, 1], [-2.6, -1.2], [.4, -1.9], [2.6, -1.4], [3.6, .2], [2.4, .6], [.4, .5], [-.6, 1.8], [-1.2, 3.2], [-2, 4.8], [-3.4, 4.8]], crew: [[-3.9, 3.2], [-3.9, 1.2], [-2.4, -.7], [.2, -1.3], [2.4, -.9], [3.3, .4], [1, .5], [-.4, 1.4], [-1.2, 3], [-2.6, 4.6], [-3.5, 4.4]], mop: [[-4.2, 4.2], [-4.6, 1], [-3, -1.6], [.4, -2.3], [3, -1.5], [4.2, .6], [3.6, 2], [2.6, .9], [1, 1.9], [-.4, 2.2], [-1, 4], [-2, 5.6], [-3.6, 5.6]], messy: [[-4.6, 5.6], [-5.2, 2.6], [-4.4, -.6], [-2.8, -1.8], [-1.8, -2.6], [.4, -2.1], [2, -2.6], [3.2, -1.2], [4.4, .2], [3, 1.4], [1.6, .8], [.2, 2.4], [-.6, 5], [-1.6, 8], [-3, 7], [-4, 9], [-5.2, 7.4]], curly: [[-4.6, 5], [-5.4, 3], [-5, .4], [-3.6, -1.6], [-1.6, -2.8], [.8, -2.9], [3, -2.2], [4.2, -.4], [3.6, .9], [2, .6], [.4, 1.2], [-.4, 2.6], [-1.2, 4.6], [-2.6, 6]], long: [[-4.3, 6], [-4.6, 2], [-3.2, -.9], [0, -1.7], [2.4, -1.3], [3.7, .3], [2.6, .5], [1.2, 1.2], [.2, 3], [-.6, 6.4], [-.8, 9.4], [-2.2, 10.6], [-4, 9]], wavy: [[-4.8, 6], [-5, 2], [-3.4, -1.2], [0, -2], [2.6, -1.5], [3.8, .4], [2.2, .8], [1, 2], [-.2, 4], [.2, 6], [-1, 8.6], [-2.6, 9.4], [-4.6, 8.6]], bald: [[-3.9, 4.4], [-3.9, 2.4], [-3, 2.6], [-2, 3.4], [-1.4, 3.2], [-2, 5], [-3.2, 5.4]] }[hs];
    if (cap) tex(c, at(cap), (p, q, u) => { const m = hash(Math.round(p * 2) * 1.3 + Math.round(q * 2) * 9.1 + seed); if (hs === 'crew' && m > .82 || hs === 'bald' && m > .6) return null; if (hs === 'curly') { const n = vn(p * 1.6, q * 1.6, seed + 30); return tone(H, .15 + n * .8); } return T0(p, q, u); });
    if (hs === 'long' || hs === 'messy') { for (const [a, b, d, e] of [[2.4, 0, 3.4, 3.4], [1.2, .6, 1.4, 5], [3, .2, 4.2, 2.2]]) L(c, H[1], x + a, y + b, x + d, y + e, .5); L(c, H[0], x - 2.6, y, x - 3.2, y + 6, .5); } // 얼굴에 들러붙은 젖은 가닥
    if (hs === 'mop') L(c, H[1], x + 2.8, y + .6, x + 3.6, y + 2, .5); if (!ok && seed % 1 > .6) { R(c, GORE.dry, x - 2.6, y + .4, 1.5, 1); R(c, GORE.blood, x - 2.4, y + 1, .5, 2); }
  }
  if (hv === 'eye') { P(c, GORE.dark, at([[1.3, 1.8], [3.6, 1.7], [3.8, 3.4], [2.2, 4], [1, 3.2]])); R(c, GORE.wet, x + 1.6, y + 2.2, 1, .5); R(c, GORE.flesh2, x + 2.6, y + 3, 1, .5); for (let i = 0; i < 3; i++) R(c, i % 2 ? GORE.wet : GORE.blood, x + 1.8 + i * .6, y + 3.6, .5, 2.5 + hash(seed + i) * 4); } // 터진 눈
  else if (hv === 'scalp' && !gone) { P(c, GORE.flesh, at([[-2.6, 1.6], [-1.8, -1.6], [1.6, -1.8], [2.8, .4], [1, 1.4]])); P(c, [GORE.bone, GORE.bone2], at([[-1.8, .8], [-1.2, -1.2], [1.2, -1.3], [2, .1], [.6, .8]])); L(c, GORE.dry, x - .6, y - 1, x + .6, y + .6, .5); P(c, [H[1], H[2]], at([[-2.6, 1], [-4.8, 1.6], [-5.6, 4.4], [-3.8, 4]])); } // 두피가 벗겨져 뒤로 젖혀졌다
  else if (hv === 'back') { meat([[-4.8, -.6], [-1.2, -2], [-.2, .6], [-1, 3.6], [-3, 5.4], [-5, 4]], .42); P(c, GORE.dark, at([[-4, .4], [-1.8, -.6], [-1.2, 1.4], [-2.4, 3.6], [-4.2, 3]])); P(c, [GORE.brain, GORE.brain2], at([[-3.8, 1.2], [-2, .4], [-1.8, 2], [-3.4, 3.2]])); for (let i = 0; i < 6; i++) { const a = -2.4 - i * .55; R(c, i % 2 ? GORE.bone : GORE.bone2, x - 2.6 + Math.cos(a) * 2.6, y + 1.6 + Math.sin(a) * 2.8, 1, 1); } for (let i = 0; i < 3; i++) R(c, i % 2 ? GORE.wet : GORE.blood, x - 4 + i, y + 4, .5, 3 + hash(seed + i) * 4); R(c, GORE.gut, x - 4.6, y + 4, 1, 2); } // 뒤통수가 터져 나갔다
  else if (hv === 'face') { meat([[.4, .2], [3.4, .2], [4.4, 2], [5, 5], [3.8, 6.8], [.6, 6.6], [-.4, 3.6]], .4); P(c, GORE.dark, at([[1.6, 1.8], [3.8, 1.6], [4, 4.6], [2.4, 5.4], [1.2, 3.6]])); L(c, GORE.bone, x + 1, y + 1.4, x + 3.6, y + 1.2, .5); L(c, GORE.bone2, x + 1, y + 4.8, x + 2, y + 5.6, .5); L(c, GORE.flesh2, x + 2.4, y + 2.6, x + 3.4, y + 7, .5); R(c, '#d9d4bc', x + 2.8, y + 6.8, 1.5, 1.5); R(c, '#5c6f6a', x + 3.8, y + 7.3, .5, .5); for (let i = 0; i < 4; i++) R(c, '#d4c8a4', x + 1.4 + i * .6, y + 5.8, .5, .5 + (i % 2) * .5); } // 얼굴이 무너지고 눈알이 매달렸다
  if (z.kit) rescueHead(c, z, x, y, j, gone || hv === 'scalp' || hv === 'back' || hv === 'face', noJaw, k.hair, H[0], seed); else if (z.helm && !gone) headwear(c, z.helm, x, y);
  if (z.wounds) for (const q of z.wounds) if (q.part === 'head' && !(gone && q.v < .4)) bullet(c, x - 2.5 + q.u * 6, y + .5 + q.v * 6.5, q.s, q.run, q);
}
function rescueHead(c, z, x, y, j, torn, noJaw, hair, hl, seed) { // 구조대원의 머리: 주인공, 동료와 같은 헬멧, 모자, 복면, 헤드셋. 복면은 입가가 물어뜯겨 이가 드러난다. torn: 머리가 부서져 쓴 것이 날아갔다
  const K = z.kit, hat = z.helm ? 'helmet' : K.hat === 'helmet' ? '' : K.hat, M = ['#7d848f', '#575d67', '#3a3f47'], at = a => a.map(([p, q]) => [x + p, y + q]);
  if (K.mask && !noJaw) {
    const f = (p, q, u) => { const d = Math.hypot((p - x - 3.4) / 2.5, (q - y - 6.1 - j * .5) / (1.3 + j * .6)) + (vn(p * 1.5, q * 1.5, seed + 4) - .5) * .7; if (d < 1) return null; return mixc(tone(M, .72 - (q - y) * .045 + (u - .5) * .3), d < 1.35 ? [52, 10, 14] : [92, 16, 21], d < 1.35 ? .8 : vn(p * .8, q * .5, seed + 7) > .62 && p > x - 1 ? .7 : 0); };
    if (!z.neckOn) tex(c, at([[-3.6, 7], [2, 7.8], [2.8, 11], [-3.9, 11]]), f); tex(c, at([[-3.7, 2], [.4, 2], [.6, 4.1], [4.8, 4.2], [4.6, 5.4], [4.2, 7 + j], [2.2, 8.8 + j], [-3.1, 8]]), f);
  }
  if (torn) return; copHat(c, x, y, K, K.mask, hat, hair, hl); copEar(c, x, y, hat);
  for (let i = 0; i < 4; i++) { const u = -3.6 + hash(seed + i * 5) * 6.6, v = (hat || K.mask ? -2.8 : -1.6) + hash(seed + i * 9) * 3; R(c, i % 2 ? '#4a0b0f' : '#6a1217', x + u, y + v, .5 + hash(seed + i) * 1, .5); if (!i) R(c, '#6a1217', x + u, y + v, .5, 2); } // 튄 피
}
function rescueOn(c, K, seed) { // 구조대의 방탄 조끼: 주인공(art.js의 drawPlayer)과 같은 모양. 어깨가 y 0
  const PC = K.vest, BK = ['#4b4f58', '#26282e', '#141519'], V0 = [[-4.6, 2], [-3.2, -.2], [-1, -.4], [0, 2], [2.5, 2], [2.9, -.2], [4.5, -.3], [6, 2], [6, 6], [5.5, 11.6], [-4.7, 11.6]];
  P(c, PC, [[-7, 2.5], [-6, 1.5], [-3.5, 1.5], [-3.6, 10.5], [-6.6, 10]]); R(c, '#aeb2b8', -7, 3, .5, 2.5); R(c, PC[2], -6.6, 6, 3, .5); P(c, PC, V0); // 등의 장비 주머니와 앞판
  for (let i = 0; i < 4; i++) { const y = 3.5 + i * 1.8; R(c, PC[2], -4, y + .5, 9.5, .5); for (let q = 0; q < 4; q++) if (hash(seed + i * 7 + q) > .15) R(c, '#767d89', -3.5 + q * 2.4, y, 1.5, .5); } R(c, '#7c838f', -2.5, 0, 1.5, .5); R(c, '#7c838f', 3, 0, 1.5, .5);
  R(c, '#101114', 1.5, 2.5, 4.5, 2.5); for (let i = 0; i < 4; i++) R(c, i === 2 ? '#8d8f92' : '#dfe3e8', 2 + i, 3.5, .5, 1); // 가슴의 표찰
  for (let i = 0; i < 2; i++) { const x = 2 + i * 2.2; R(c, BK[1], x + .5, 6, 1.5, 1.5); if (!i) R(c, '#b9a36a', x + 1, 6, .5, .5); V(c, ['#6b717c', '#3a3e46'], x, 7, 2, 3); R(c, '#23252b', x, 8, 2, .5); } V(c, BK, -3, 6, 2.5, 4); L(c, '#17181c', -2, 6, -2.5, 1, .5); // 탄입대와 꺼진 무전기
  V(c, BK, -4.4, 11.6, 9.4, 2); R(c, '#777d88', 2, 11.6, 1.5, 1.5); V(c, BK, -3.5, 12.6, 2, 2.4);
  tex(c, [[-7, 1.5], [-3, -.4], [4.5, -.4], [6, 2], [6, 6], [5.4, 13], [-4.4, 13], [-6.6, 10]], (x, y) => { const n = vn(x * .7, y * .42, seed + 2) + (x > 0 ? .05 : -.06) - y * .008; return n > .78 ? [84, 14, 19] : n > .7 && hash(x * 9 + y * 31) > .35 ? [62, 12, 16] : hash(x * 13 + y * 7 + seed) > .95 ? [96, 84, 68] : null; }); // 말라붙은 피와 흙
}
function headwear(c, kind, x, y) { // 군인의 방탄 헬멧과 경찰 모자
  const at = a => a.map(([p, q]) => [x + p, y + q]); if (kind === 'cap') { P(c, '#0f131d', at([[-4.8, 1.6], [-5, -1], [-3.2, -3.2], [1.4, -3.6], [4, -2.2], [4.4, .2], [7.2, 1.4], [6.8, 2.2], [3.4, 1.6]])); P(c, ['#4a5b82', '#2b3854', '#161e31'], at([[-4.3, .8], [-4.5, -1], [-2.8, -2.8], [1.4, -3.1], [3.6, -1.9], [3.9, .2]])); R(c, '#11151f', x - 4.3, y + .4, 8.4, 1); R(c, '#e0b84a', x + 2, y - 1.8, 1.4, 1.6); P(c, ['#39404f', '#10131b'], at([[3.6, .6], [6.8, 1.5], [6.4, 1.9], [3.4, 1.4]])); return; }
  const M = kind === 'army' ? ['#8d9068', '#5f6448', '#2f3426'] : ['#5b6270', '#383e4a', '#1b1f27'], camo = kind === 'army' ? clothT({ c: M, p: 'camo', ok: 1 }, 3) : null, sh = [[-5, 4.4], [-5.4, .6], [-3.8, -2.6], [-.4, -3.6], [2.8, -2.9], [4.6, -.8], [5, 1], [2.6, 1], [-.2, 1.2], [-1, 3.4], [-2.2, 4.8]]; P(c, '#0d0f12', at(sh.map(([p, q]) => [p * 1.09, (q + .2) * 1.1 - .2]))); tex(c, at(sh), (p, q, u) => { const col = camo ? camo(p - x, (q - y) * 1.6 + 3, u) : tone(M, .8 - (q - y) * .09 - Math.abs(u - .45) * .4); return camo ? mixc(col, [10, 12, 10], clampK((q - y) * .07 + .05)) : col; });
  L(c, M[0], x - 3, y - 2.2, x + 2, y - 2.8, .5); L(c, M[2], x - .4, y + 1, x + 4.8, y + .8, .5); R(c, '#14161a', x + 2.2, y - 2, 1.8, 1.5); R(c, M[2], x - 3.6, y + .6, 3, .5); if (kind === 'rescue') R(c, '#ff8a3c', x - 3.4, y - .6, 2.4, 1); L(c, '#191b1f', x - 1.2, y + 4, x + 1.8, y + 8.2, .7); // 야투경 받침, 옆 레일, 턱끈
}
function plateOn(c, kind, seed) { // 방탄복: 앞판, 탄창 주머니, 어깨끈
  const M = kind === 'army' ? ['#8a8660', '#5d5b41', '#2d2d21'] : ['#4c5668', '#2f3745', '#171c25'], sh = [[-4.4, 0], [-2.8, -1.5], [-1, -.9], [.6, -.7], [2.4, -.6], [3.9, .6], [5.4, 2.8], [5.6, 10.2], [4.9, 11.6], [-4.8, 11.6], [-5.5, 9.8], [-5.4, 2.4]]; P(c, '#0e1012', sh.map(([x, y]) => [x * 1.07, (y - 5) * 1.05 + 5])); tex(c, sh, (x, y, u) => { const k = .78 - Math.abs(u - .55) * .55 - y * .022 + (hash(x * 9 + y * 31) - .5) * .1; return mixc(tone(M, k), [70, 14, 17], vn(x * .7, y * .4, seed + 2) > .7 ? .5 : 0); });
  for (const y of [2.4, 4, 5.6]) L(c, M[2], -4.8, y, 5.2, y, .5); for (const x of [-3.8, -.8, 2.2]) { R(c, M[2], x, 6.4, 2.6, 4.2); R(c, M[1], x + .3, 6.6, 2, 3.6); R(c, M[0], x + .3, 6.6, 2, .5); R(c, '#0e1012', x + .9, 6, .9, 1); } R(c, M[2], -5.2, 11, 10, .7); L(c, M[0], -3, -.9, -3.6, 2.2, 1); if (kind === 'rescue') { R(c, '#ff8a3c', .4, 2.6, 4, 1.3); R(c, '#ffd9a8', .8, 3, 3, .5); } else { R(c, '#3a4030', 1, 2.7, 2.6, 1.1); } R(c, '#121418', -4.4, 2, 1.6, 3); L(c, '#121418', -4, 2, -3.8, -1.8, .5); // 무전기
}
const HX = 12, HY = 9, headKey = (z, k, j) => [z.neckOn ? 1 : 0, ZLOOK.indexOf(k), z.helm || '', j, z.headGone || 0, z.hv, (z.wounds || []).length].join();
function headPic(z, k, jaw) { // 입 모양과 상처가 같으면 만들어 둔 머리를 다시 쓴다
  const m = z.hp0 = z.hp0 || {}, j = jaw > 1 ? 2 : jaw > .45 ? 1 : 0, n = headKey(z, k, j); { const v = (z.wounds || []).length + '/' + (z.headGone || 0) + z.hv; if (m.w !== v) { m.w = v; m.p = {}; } }
  return m.p[n] || (m.p[n] = (() => { return Ink.pic(26, 30, g => zhead(g, z, k, HX, HY, [.2, .8, 1.9][j])); })());
}
function putNeck(c, z, k, x, y, rot = 0, b = null, flip = 1) { // 목. 몸통보다 먼저 그려 옷깃 안에서 올라온다. x, y, rot, flip은 putHead와 같고, b는 어깨 가운데(머리가 앞으로 나와 있으면 목이 비스듬히 이어진다)
  z.neckOn = 1; if ((z.headGone || 0) > 1) return; const M = z.kit && z.kit.mask ? ['#575d67', '#3a3f47', '#24272d'] : k.sk, w = z.fat ? -1.1 : k.fem ? .4 : 0, cs = Math.cos(rot), sn = Math.sin(rot), h = (u, v) => [x + .5 + flip * u * cs - v * sn, y + flip * u * sn + v * cs], lo = (u, v) => b ? [b[0] + u, b[1] + v] : h(u, v), A = h(-2.4 + w, -5), B = h(1.5 - w, -4), C = lo(2.1, 3.2), D = lo(-2.7, 3.2), m = (p, q, i) => lerp2(p, q, i);
  P(c, [M[1], M[1]], [A, B, m(B, C, .5), C, D, m(A, D, .5)]); P(c, M[2], [h(-1.8, -3), h(1.8 - w, -2.6), m(B, C, .62), m(m(A, D, .55), m(B, C, .6), .6), m(m(A, D, .4), m(B, C, .4), .3)]); L(c, M[2], ...m(A, B, .45), ...m(D, C, .62), .5); L(c, M[0], ...m(m(A, D, .5), m(B, C, .5), .18), ...m(D, C, .3), .5); // 턱 밑의 그늘, 목의 힘줄
  if (!k.ok && !z.kit) for (let i = 0; i < 4; i++) { const q = m(m(A, D, .45 + i * .06), m(B, C, .45 + i * .06), .45 + hash((z.seed || 0) + i) * .5); R(c, i % 2 ? GORE.dry : '#66131a', q[0], q[1], .5, 1 + hash((z.seed || 0) + i * 3) * 2); } // 턱에서 흘러내린 피
}
function putHead(c, z, k, x, y, jaw, rot = 0, flip = 1, sq = 1) { const im = headPic(z, k, jaw); c.save(); c.translate(hq(x), hq(y)); if (rot) c.rotate(rot); c.scale(flip * sq, 1); c.drawImage(im, -HX + .5, -HY - 9, im.width / HD, im.height / HD); c.restore(); } // x, y: 목 밑동

// ---------- 몸통 ----------
// 갈라진 배에서 흘러내린 창자
function guts(c, x, y, len, sw) { for (let i = 0; i < 3; i++) { const l = len * (1 - i * .25), a = x + i * 1.2, m = a + sw * .6 + (i - 1), e = a + sw; L(c, GORE.gut2, a, y, m, y + l * .5, 1.5); L(c, GORE.gut2, m, y + l * .5, e, y + l, 1.5); L(c, GORE.gut, a - .3, y, m - .3, y + l * .5, 1); L(c, GORE.gut, m - .3, y + l * .5, e - .3, y + l, 1); R(c, '#e3a7a5', a - .5, y + l * .2, .5, .5); } R(c, GORE.wet, x, y - .5, 3, 1); }
function cavity(c, x, y, r, h, seed) { // 패인 가슴: 근육, 갈비뼈, 어두운 속
  const pts = [], n = 10; for (let i = 0; i < n; i++) { const a = i / n * 6.283, k = r * (.75 + hash(seed + i) * .45); pts.push([x + Math.cos(a) * k, y + Math.sin(a) * k * 1.15]); } P(c, GORE.blood, pts.map(([a, b]) => [x + (a - x) * 1.25, y + (b - y) * 1.25])); P(c, [GORE.flesh2, GORE.flesh], pts); P(c, GORE.dark, pts.map(([a, b]) => [x + (a - x) * .68, y + (b - y) * .68]));
  for (let i = -1; i <= 1; i++) { L(c, GORE.bone2, x - r * .8, y + i * r * .55 + .5, x + r * .7, y + i * r * .55 - .5, .5); L(c, GORE.bone, x - r * .8, y + i * r * .55, x + r * .5, y + i * r * .55 - 1, .5); } if (h > .8) { R(c, '#8d3b4a', x - 1, y, 2, 1.5); R(c, '#c4687a', x - 1, y, 1, .5); }
}
function wreckT(c, kind, seed) { // 뜯어먹힌 몸통(배경 시체). belly: 앞이 열렸다, back: 등이 파먹혔다. 몸은 서 있고 앞은 오른쪽이다
  const s = kind === 'back' ? -1 : 1, q = (x, y) => [x * s, y], hole = [q(-.6, 2.6), q(2, 1.6), q(5.2, 2.6), q(5.6, 7), q(5.2, 11.6), q(1.6, 12.4), q(-.8, 10.4), q(-1.6, 6)], big = hole.map(([x, y]) => [x + (x > 1.6 * s ? .7 : -.7), y + (y > 7 ? .7 : -.7)]);
  tex(c, big, (x, y) => vn(x * 1.8, y * 1.8, seed) > .45 ? [128, 28, 32] : [74, 12, 17]); tex(c, hole, (x, y) => { const n = vn(x * 1.5, y * 1.5, seed + 3); return n > .7 ? [112, 30, 38] : n > .5 ? [58, 12, 18] : [22, 5, 8]; });
  if (s > 0) { for (let i = 0; i < 4; i++) { const y = 3 + i * 1.5, e = [4.8, 5.2, 3.2, 4.6][(i + (seed | 0)) % 4]; L(c, GORE.bone2, -.6, y + .5, e, y + 1.2, .5); L(c, GORE.bone, -.6, y, e, y + .7, .5); } R(c, '#6d2a3a', 1, 9, 3, 1.5); for (let i = 0; i < 6; i++) { const x = .4 + hash(seed + i) * 4, y = 9.4 + hash(seed + i * 3) * 2.4; L(c, GORE.gut2, x - 1, y + .5, x + 1, y + .4, 1.5); L(c, GORE.gut, x - 1, y, x + 1, y - .1, 1); R(c, '#e3a7a5', x - .5, y - .5, .5, .5); } }
  else for (let i = 0; i < 7; i++) { const y = 2.4 + i * 1.4; L(c, GORE.bone, -2.4, y, -.2, y + 1, .5); L(c, GORE.bone2, -2.4, y + .5, -.4, y + 1.5, .5); R(c, GORE.bone2, -4.2, y + .4, 1.8, 1); R(c, GORE.bone, -4.2, y, 1.6, .8); } // 드러난 등뼈
}
const BX = 13, BY = 6, BH = 13; // 몸통 그림의 원점은 어깨 가운데, 엉덩이까지 BH
const NECKS = ['shirt', 'sweat', 'vneck', 'zip', 'hood'];
function neckline(c, g, top, sk, k) { // 옷깃: 목을 감싸고 앞이 조금 낮다. 어깨가 y 0
  const [a, b, d] = top.c, edge = (...q) => { for (let i = 2; i < q.length; i += 2) L(c, d, q[i - 2], q[i - 1], q[i], q[i + 1], .5); };
  if (g === 'shirt') { P(c, [sk[1], sk[2]], [[2, -1], [3.7, .3], [3.4, 2]]); P(c, [b, d], [[-3, -2.2], [-.6, -2.7], [1.8, -2], [2.4, -.8], [-3, -.8]]); P(c, [a, a, b], [[-3.1, -1.6], [-.4, -1.8], [2.2, -.9], [2.9, 1.9], [.9, .9], [-3, .2]]); edge(-3, .2, .9, .9, 2.9, 1.9); L(c, d, 3.4, 2, 3.4, 14, .5); for (let i = 0; i < 5; i++) R(c, '#cfc8b6', 3.7, 3.2 + i * 2.2, .5, .5); R(c, d, .2, 4, 2.4, .5); R(c, b, .2, 4.5, 2.4, 1.5); }
  else if (g === 'zip') { P(c, [a, b, b], [[-3.2, -2.9], [-.6, -3.4], [1.9, -2.7], [3.1, -1.2], [3.5, .6], [.4, .4], [-3.2, -.3]]); edge(-3.2, -.3, .4, .4, 3.5, .6); L(c, d, -3, -2.3, 1.9, -2.2, .5); L(c, '#b8b2a4', 3, -1, 3.5, 13, .5); R(c, '#d8d2c4', 2.9, 1, 1, 1.5); L(c, d, -4.8, 12.8, 4.8, 12.8, .5); }
  else if (g === 'hood') { P(c, [a, b, d], [[-5.3, .2], [-4.4, -2.2], [-2.6, -2.9], [-.4, -2.2], [-.8, .4], [-3.6, 1.8]]); L(c, d, -3.6, -1.8, -1.6, .4, .5); P(c, [a, b], [[-2, -2.3], [.6, -2.2], [2.6, -1.2], [3.8, .6], [3.4, 2], [1.4, 1], [-1.6, .4]]); edge(-1.6, .4, 1.4, 1, 3.4, 2); L(c, '#e4e0d4', 2.8, 1.6, 2.6, 4.8, .5); L(c, '#8d8d80', 3.6, 2, 3.6, 13, .5); L(c, d, -2, 9.4, 1.4, 8.6, .5); }
  else if (g === 'vneck') { P(c, [sk[0], sk[1]], [[.4, -1.4], [2.8, -.6], [3.5, 2.6], [1.9, 1.2]]); P(c, [a, b], [[-3, -1.8], [-.6, -2.1], [.8, -1.5], [2.2, 1], [3.6, 2.6], [3.5, 3.6], [1.4, 1.9], [-.2, -.6], [-3, -.7]]); edge(-3, -.7, -.2, -.6, 1.4, 1.9, 3.5, 3.6); if (k.badge) { R(c, d, .2, 4.6, 2.6, .5); R(c, '#eceae0', .6, 5, 1.6, 2); R(c, '#7088a8', .8, 5.4, 1, .5); } }
  else { P(c, [a, b], [[-3.1, -1.9], [-.8, -2.3], [1.5, -1.7], [3, -.5], [3.2, .8], [1.2, .1], [-1, -.6], [-3.1, -.6]]); edge(-3.1, -.6, -1, -.6, 1.2, .1, 3.2, .8); for (let i = 0; i < 5; i++) R(c, d, -2.4 + i * 1.1, -1.7 + Math.max(0, i - 1) * .35, .5, .8); L(c, d, -4.8, 13, 4.8, 13, .5); } // 골이 진 둥근 목둘레
}
function zbody(c, z, k) { // 똑바로 선 몸통. 어깨가 y 0
  const { sk, top, pant, fem } = k, g = top.k, seed = (z.seed || 0) + 1, hurt = ruin(z, 'body'), bl = k.bl + (z.kind === 'runner' ? .2 : 0), waist = fem ? 3.4 : 4.3, long = g === 'dress' || g === 'gown';
  const body = [[-3.4, -.5], [-1, -1.4], [1.6, -1], [3.6, .4], [4.7, 2.6], [4.7, 5.4], [waist + .2, 8.6], [4.5, 12.6], [4.4, 14.6], [-4.4, 14.6], [-4.5, 12.4], [-waist, 8.6], [-4.8, 5.2], [-4.7, 1.8]], hem = (y, a, b, n = 9) => Array.from({ length: n }, (_, i) => [b + (a - b) * i / (n - 1), y + (hash(seed + i * 3) - .5) * 1.8]);
  tex(c, body, skinT(sk, seed, .5)); if (pant) tex(c, [[-4.4, 11.4], [4.5, 11.4], [4.7, 15], [-4.5, 15]], clothT({ c: pant, ok: pant.ok }, seed, { h: 24 })); if (pant) { R(c, '#1d1512', -4.4, 12, 9, 1); R(c, '#a08c5c', 3, 12, 1, 1); }
  const T1 = clothT(top, seed, { bl }), whole = [[-3.7, -.8], [-1.4, -1.5], [1, -1.1], [3.8, .2], [5, 2.6], [5, 5.6], [waist + .7, 8.8], [4.9, 12.4], ...hem(g === 'shirt' ? 14.6 : 13.6, -4.9, 5), [-4.9, 12], [-waist - .5, 8.8], [-5.1, 5.2], [-5, 1.6]];
  if (long) {
    const L0 = clothT(top, seed, { bl, h: 20 }), low = g === 'dress'; tex(c, [...(low ? [[-3.6, 1.4], [-2.2, -1.2], [-1.2, -1.2], [-.6, 1.6], [1.8, 2.4], [2.4, -.4], [3.2, 0], [4.9, 2.8]] : [[-3.8, -.8], [-1, -1.5], [2, -1], [3.8, .4], [5, 2.6]]), [5, 5.6], [waist + .7, 8.8], [5.4, 13], ...hem(low ? 18.5 : 20, -5.6, 6.2, 11), [-5.4, 13], [-waist - .4, 8.8], [-5, 5.2], [-4.8, 2]], L0);
    for (const [a, b, d, e] of [[-2, 10, -3, 17], [.6, 9.4, .8, 18], [3, 10, 4, 17]]) L(c, top.c[2], a, b, d, e, .5); if (!low) { L(c, top.c[2], -4.4, 4, -2.8, 4.6, .5); R(c, '#dfe5e2', 2, 3, 2, 1); } else { L(c, top.c[0], -.6, 1.6, 2, 2.4, .5); R(c, GORE.dark, 1.6, 6.4, 2, 1.2); for (let i = 0; i < 4; i++) R(c, i % 2 ? GORE.dry : '#66131a', 1.6 + i * .6, 7.4, .5, 1.5 + hash(seed + i) * 3.5); }
  } else if (g === 'coat') { // 의사 가운: 앞이 트여 무릎까지 내려온다
    tex(c, whole.map(([x, y]) => [x * .96, y]), clothT({ c: top.in, ok: top.ok }, seed + 3, { bl: bl + .1 })); P(c, sk[1], [[1, -1.2], [3.4, 0], [3.4, 2.4]]); if (k.tie) { L(c, k.tie, 2.9, 1.4, 3.2, 8.6, 1.5); R(c, 'rgba(255,255,255,.3)', 2.8, 2, .5, 5); }
    const T2 = clothT(top, seed, { bl, h: 21 }); tex(c, [[-4, -1], [-1.2, -1.7], [1.2, -1.3], [2, 1], [1.4, 5], [1.7, 9], [1.4, 15], ...hem(21, -5.8, 1.2, 7), [-5.4, 13], [-5, 9], [-5.4, 5], [-5.3, 1.4]], T2); tex(c, [[4, .8], [5.2, 2.6], [5.3, 6], [5, 9], [5.8, 20], [4.6, 20.6], [4.2, 14], [4.3, 5]], T2);
    P(c, [top.c[0], top.c[1]], [[.6, -1.4], [2.4, .6], [2, 4.4], [1, 5.8], [.2, 2.4]]); L(c, top.c[2], .2, 2.4, 1, 5.8, .5); L(c, top.c[2], 1.4, 6, 1.3, 20, .5); R(c, top.c[2], -3.4, 11, 3.2, .5); R(c, top.c[2], -2.6, 4.4, 2.4, .5); R(c, '#3a6ea8', -2, 3.2, .5, 1.5); R(c, '#a83a34', -1.2, 3.4, .5, 1.2); // 옷깃, 주머니, 꽂아 둔 펜
    L(c, '#23272c', -1, -1.4, .8, 3, 1); L(c, '#23272c', 3, .2, 3.6, 5.6, 1); L(c, '#23272c', .8, 3, 1.4, 7.4, .5); R(c, '#cfd6da', .8, 7.2, 1.5, 1.5); // 청진기
  } else if (g === 'open' || g === 'suit') {
    tex(c, whole.map(([x, y]) => [x * .96, y]), clothT({ c: top.in, p: g === 'suit' ? 'stripe' : '' }, seed + 3, { bl: bl + .1 })); P(c, sk[1], [[1, -1.2], [3.4, 0], [3.4, 2.2]]);
    tex(c, [[-4, -1], [-1.2, -1.7], [1.2, -1.3], [2, 1], [1.4, 5], [1.8, 9], [1.2, 14.8], ...hem(g === 'suit' ? 16 : 15, -5.2, 1, 6), [-5, 9], [-5.4, 5], [-5.3, 1.4]], T1); tex(c, [[4, .8], [5.2, 2.6], [5.3, 6], [5, 14.6], [4.2, 14.4], [4.3, 5]], T1);
    if (g === 'suit') { P(c, [top.c[0], top.c[1]], [[.8, -1.3], [2.4, .6], [2.2, 4.6], [1.2, 6.4], [.4, 2.4]]); L(c, top.c[2], .4, 2.4, 1.2, 6.4, .5); L(c, '#5d5138', 2.9, 1, 2.9, 5, 1.5); L(c, '#94855c', 2.8, 1, 3.2, 8.4, 1); L(c, '#3f3522', 3.3, 3, 3.4, 8.8, .5); R(c, top.c[2], -3, 9.6, 3, .5); R(c, top.c[2], -1, 4.4, 1.8, .5); for (let i = 0; i < 6; i++) R(c, i % 2 ? '#8f897c' : top.c[0], -4.6 + i * .7, -1.2 - hash(seed + i) * .8, .5, .5 + hash(i) * .5); } // 옷깃, 늘어진 넥타이, 터진 어깨 솔기
    else { L(c, top.c[0], 1.6, .4, 1.6, 14, .5); L(c, top.c[2], 1, 1, 1, 14, .5); P(c, [top.c[0], top.c[1]], [[-1.6, -1.8], [1.4, -1.4], [2, .8], [-.4, .4]]); R(c, top.c[2], -2.6, 4, 2.6, .5); R(c, top.c[2], -2.6, 4, .5, 2); R(c, top.c[2], -.5, 4, .5, 2); }
  } else if (NECKS.includes(g)) { tex(c, whole, T1); neckline(c, g, top, sk, k); if (!k.ok) { c.save(); c.globalCompositeOperation = 'source-atop'; tex(c, [[-4.4, -3.4], [3.8, -3], [4.4, 3.8], [-1, 2], [-4.4, 1.6]], (x, y) => { const n = vn(x * .9, y * .7, seed + 8) + (x > 0 ? .06 : -.04); return n > .76 - bl * .28 ? vn(x * 2, y * 2, seed) > .5 ? [96, 18, 22] : [66, 13, 17] : n < .24 ? mixc(hex(top.c[2]), [40, 30, 26], .4) : null; }); c.restore(); } if (top.p === 'guard') { R(c, '#d8b45a', .8, 3, 1.4, 1.2); R(c, '#e8e8e0', -4.6, 1.6, 1.4, 1.6); L(c, '#161a22', 3, .4, 3.4, 7, 1); } } // 좀비의 옷깃에는 피와 때가 배어 있다
  else tex(c, whole, T1);
  if (k.tie && g !== 'coat') { L(c, 'rgba(0,0,0,.35)', 3.5, 1.2, 3.8, 8.6, 1.6); L(c, k.tie, 3.2, .8, 3.4, 8.2, 1.4); R(c, 'rgba(255,255,255,.28)', 3, 1.4, .5, 5); } if (k.crest) { R(c, '#d8b45a', .2, 3.6, 1.6, 1.8); R(c, '#8c2f36', .5, 4, 1, .8); }
  if (k.gear === 'police') { R(c, '#0d0f14', -4.8, 11.4, 9.7, 1.8); R(c, '#b9bec8', 3, 11.7, 1.4, 1); R(c, '#17191f', -4.6, 12.6, 2.2, 3.4); R(c, '#17191f', -.6, 12.6, 1.6, 2.2); R(c, '#e0b84a', .8, 3, 1.5, 1.6); R(c, '#e8e8e0', -4.6, 1.8, 1.6, 1.8); R(c, '#3c5a9a', -4.3, 2.2, 1, 1); R(c, '#121418', -2.4, 2.4, 1.3, 2.6); L(c, '#121418', -2, 2.4, -2, .4, .5); } // 허리띠의 총집과 수갑, 흉장, 무전기
  if (k.gear === 'medic') { for (const y of [5.4, 9.2]) { R(c, '#d8e25a', -4.9, y, 9.8, 1.7); R(c, '#f4f6ea', -4.9, y + .5, 9.8, .7); } R(c, '#1a1d26', 1.4, 2.4, 1.4, 2.4); } // 구급대원의 반사 띠와 무전기
  if (z.kit) rescueOn(c, z.kit, seed); else if (z.vest) plateOn(c, z.vest, seed);
  if (!k.ok && !z.vest) for (let i = 0; i < 3; i++) { const x = -4 + hash(seed + i * 5) * 6, y = 4 + hash(seed + i * 7) * 7; R(c, top.c[2], x, y, 2, 1.5); R(c, sk[1], x + .5, y + .5, 1, .5); R(c, sk[0], x + .5, y, .5, .5); } // 찢어진 구멍 사이로 보이는 살
  if (z.wreck) wreckT(c, z.wreck, seed); if (hurt > .4) cavity(c, .7, 6.5, 1.8 + hurt * 2, hurt, seed + 1);
  if (z.wounds) { const B = z.wounds.filter(w => w.part === 'body'); for (const w of B) { const s = soakOf(w), x = -4.5 + w.u * 9.5, y = w.v * BH, r0 = (.8 + s * .4) * (w.k === 'pellet' || w.k === 'pin' ? .7 : 1); if (!s) continue; tex(c, [[Math.max(-5, x - r0), y - r0], [Math.min(5.2, x + r0), y - r0], [Math.min(5.2, x + r0), y + r0 + s * 1.3], [Math.max(-5, x - r0), y + r0 + s * 1.8]], (p, q) => { const d = Math.hypot((p - x) / r0, (q > y ? (q - y) / (r0 + s) : (y - q) / r0)) + (vn(p * 1.6, q * .8, w.h) - .5) * .7; return d < .9 ? d < .5 ? [92, 14, 19] : [66, 12, 16] : null; }); } for (const w of B) bullet(c, -4.5 + w.u * 9.5, w.v * BH, w.s, w.run, w); } // 총구멍 둘레로 옷이 피에 젖어 간다
}
// ---------- 뚱뚱한 좀비 ----------
// 비만한 체형(z.fat): 배와 허리, 팔다리, 목과 볼이 굵다. 두꺼운 지방이 탄을 받아 내 몸통의 피해가 FAT.body배로 준다. 머리와 팔다리는 보통 좀비와 같다. 대신 느리고 뛰지 못한다
const FAT = { p: .12, body: .45, sp: .82, w: 14, push: .6, limb: 1.34 }, fatten = (z, on = true) => { if (on && (z.vest || z.kit)) on = false; if (!!z.fat === !!on) return z; z.fat = on ? 1 : 0; z.w = on ? FAT.w : 10; z.sp = z.sp * (on ? FAT.sp : 1 / FAT.sp); z.hp0 = z.bp0 = z.fp = null; z.sprK = ''; return z; }; // p: 걷는 좀비 가운데 뚱뚱한 좀비의 비율, push: 밀려나는 거리의 배율
const GIRTH = [[-6, 1, 1], [-1, 1.06, 1.04], [2, 1.24, 1.2], [5, 1.32, 1.46], [8, 1.5, 2], [10.4, 1.44, 2.16], [12.6, 1.36, 1.94], [14.4, 1.28, 1.5], [17, 1.2, 1.3], [28, 1.14, 1.24]], girth = y => { let i = 0; while (i < GIRTH.length - 2 && GIRTH[i + 1][0] < y) i++; const a = GIRTH[i], b = GIRTH[i + 1], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))), s = k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; }; // 높이마다 등과 배가 불어난 배율
function plump(im, k) { // 만들어 둔 몸통을 한 줄씩 등 쪽과 배 쪽으로 늘린 뒤, 둥근 배의 빛과 배 밑의 그늘, 팽팽하게 당겨진 주름을 얹는다
  return Ink.pic(34, 34, g => {
    for (let i = 0; i < im.height; i++) { const y = i / HD, [a, b] = girth(y - BY), m = BX * HD; g.drawImage(im, 0, i, m, 1, hq(BX - BX * a), y, hq(BX * a), 1 / HD); g.drawImage(im, m, i, im.width - m, 1, BX, y, hq((im.width / HD - BX) * b), 1 / HD); }
    g.translate(BX, BY); g.globalCompositeOperation = 'source-atop'; const s = 1 / HD; for (let y = -1; y < 16; y += s) for (let x = -7.5; x < 11; x += s) { const u = (x - 2.6) / 7.4, v = (y - 8.6) / 5.2, d = Math.hypot(u, v), q = (y - 2.6) / 2.6, e = Math.hypot((x - 2.6) / 3.8, q); let w = 0; if (d < 1) w = (.62 - Math.hypot(u - .22, v + .42)) * .34; if (v > 0 && d > .8 && d < 1.24) w -= .3 * (1 - Math.abs(d - 1) / .24); if (e < 1 && q > 0) w -= .2 * Math.max(0, 1 - Math.abs(e - .85) / .15); if (Math.abs(w) > .02) { g.fillStyle = w > 0 ? `rgba(255,236,206,${Math.min(.3, w).toFixed(2)})` : `rgba(14,8,14,${Math.min(.42, -w * 1.25).toFixed(2)})`; g.fillRect(x, y, s, s); } }
    for (const [a, b, c, d] of [[7.6, 7, 3.4, 6], [8.4, 9.4, 3, 9.2], [-5.6, 9.6, -2.4, 10.6], [-5.8, 11.6, -2.8, 12]]) L(g, k.top.c[2], a, b, c, d, .5); g.globalCompositeOperation = 'source-over';
  });
}
function bodyPic(z, k) { const n = (z.wounds || []).length + '/' + Math.floor(ruin(z, 'body') * 5) + '/' + (z.wounds || []).reduce((a, w) => a + (w.part === 'body' ? soakOf(w) : 0), 0); if (!z.bp0 || z.bp0.n !== n) { const im = Ink.pic(28, 34, g => { g.translate(BX, BY); zbody(g, z, k); }); z.bp0 = { n, im: z.fat ? plump(im, k) : im }; } return z.bp0.im; }
function ztorso(c, z, k, lean, ty, hy, sw) { // 만들어 둔 몸통을 한 줄씩 밀어 찍어 앞으로 숙인 자세를 만든다
  const im = bodyPic(z, k), q = (hy + 1 - ty) / BH, n = Math.ceil(27 * q * HD), end = z.half === 'upper' ? (hy + 1) * HD : 1e9; for (let i = -12; i < n; i++) { const y = i / HD / q, v = y / BH, sy = Math.round((y + BY) * HD); if (sy < 0 || sy >= im.height || ty * HD + i > end) continue; c.drawImage(im, 0, sy, im.width, 1, hq(-BX + lean * (v < 1 ? 1 - v : 0) + (v > 1 ? sw * (v - 1) * 2.5 : 0)), hq(ty) + i / HD, im.width / HD, 1 / HD); }
  const hurt = ruin(z, 'body'); if (hurt > .8) guts(c, .8 + lean * .2, hy - 1, 7, sw * 1.2);
}
function putBody(c, z, k, x, y, rot, flip = 1, sq = 1, len = 28) { const im = bodyPic(z, k), h = Math.round((len + BY) * HD); c.save(); c.translate(hq(x), hq(y)); c.rotate(rot); c.scale(flip * sq, 1); c.drawImage(im, 0, 0, im.width, h, -BX, -BY - BH, im.width / HD, h / HD); c.restore(); } // 누운 몸통. x, y: 엉덩이, sq: 납작하게 눌린 정도, len: 어깨부터 그릴 길이

// ---------- 전신 ----------
const eyeAt = (x, y, r) => [x + 3.5 * Math.cos(r) + 6.5 * Math.sin(r), y - 6.5 * Math.cos(r) + 3.5 * Math.sin(r)]; // 고개를 기울인 만큼 옮겨진 눈
function drawZombie(c, z, time) { // 원점은 발밑, 오른쪽을 본다
  const k = lookOf(z), { sk, top, pant, sl } = k, dead = z.dt !== undefined, p = z.phase, kind = z.kind, G0 = gaitOf(z), slow = kind === 'walker', run = kind === 'runner', sw = dead ? 0 : Math.sin(time * (slow ? 1.7 : 3) + z.seed), cloth = sl ? top.c : null, pat = top.p, shoe = pant && !k.bare ? bootOf(z) : undefined, dim = a => a && [a[1], a[2], a[2]];
  if (z.crawl) return drawCrawler(c, z, k, sw, cloth, pat, dim);
  const lame = Math.max(ruin(z, 'legF'), ruin(z, 'legB'), G0.lame), mv = z.moving && !dead, step = mv ? Math.sin(p) : 0, lean = (z.lv ?? G0.lean) + sw * (slow ? .9 : .5) + (slow ? step * .8 : 0) + (dead ? 0 : z.jolt || 0), hy = -14, ty = -26 - (mv ? Math.abs(Math.cos(p)) * (run ? 1.6 : 1) - lame * Math.max(0, step) * 2.5 : 0) + (slow ? .5 : 0) + G0.drop, amp = z.moving ? G0.amp : 1, ay = ty + 2.5, wa = dead ? 0 : z.wa || 0, rz = Math.min(1, Math.abs(wa) / 5);
  const limp = part => (1 - ruin(z, part) * .8) * ((slow || G0.lame) && part === (z.seed % 1 > .5 ? 'legF' : 'legB') ? .55 - G0.lame * .4 : 1), up = z.half !== 'lower', low = z.half !== 'upper'; if (!low) c.translate(0, 12); // 느린 좀비는 한쪽 다리를 끈다
  // 팔: 저마다의 자세(ZARMS)에서 덮치는 자세로 이어진다
  const grab = [[6 + lean, ay + 4 - wa], [12.5 + lean + wa, ay + 2.5 - wa]], arm = (side, s) => { const o = side ? 1 : -1, w = step * o, h = hash(z.seed * 7 + side); const [e, d] = (ZARMS[G0.arm] || ZARMS.hang)(side, w, sw, h, z.seed * 3 % 1 > .5 ? 1 : 0).map(([x, y]) => [x + lean, ay + y]); if (ruin(z, side ? 'armF' : 'armB') > .6) { const t = Math.sin(time * 5 + side * 2) * 1.6; return [s, [s[0] + .6 + w * .6, s[1] + 6], [s[0] + .8 + t + w, s[1] + 11.6]]; } return [s, lerp2(e, [grab[0][0], grab[0][1] + side], rz), lerp2(d, [grab[1][0], grab[1][1] + side * 1.5], rz)]; }, open = rz > .4 ? 1 : ZOPEN[G0.arm] || 0;
  const LB = legPts(-1, hy, p + 3.14, amp * limp('legB')), LF = legPts(1, hy, p, amp * limp('legF')), AB = arm(0, [1 + lean, ay]), AF = arm(1, [lean - 1, ay + .8]), hx = lean * 1.5, tilt = (slow ? (hash(z.seed * 3) - .35) * .5 : run ? -.12 : .06) + G0.head; z.nk = [hx + .5, ty + .2, tilt]; z.eye = eyeAt(hx + .5, ty + .2, tilt); z.pose = [[0, hy], [lean + .5, ty + 1], [hx + 1, ty - 4], AF[1], AF[2], AB[1], AB[2], LF[1], LF[2], LB[1], LB[2]];
  if (low) zlimb(c, z, 'legB', ...LB, 4, 3, dim(sk), dim(pant), 1.82, shoe && bootOf(z, 1));
  if (up) { const a = AB; zlimb(c, z, 'armB', ...a, 2.8, 2.2, dim(sk), dim(cloth), sl, null, pat); zhand(c, z, 'armB', a[2], dim(sk), a[1], open); }
  if (low) zlimb(c, z, 'legF', ...LF, 4.4, 3.3, sk, pant, 1.85, shoe);
  if (z.half === 'lower') { P(c, pant || top.c, [[-4, hy - 2], [5, hy - 2.5], [5, hy + 1.5], [-4, hy + 1.5]]); stump(c, .5, hy - 2, -1.57, 9, sk, z.seed + 6); L(c, GORE.bone2, -.5, hy - 2, 0, hy - 6, 2); for (let i = 0; i < 3; i++) R(c, GORE.bone, -1, hy - 3 - i * 1.5, 2, 1); guts(c, 2, hy - 2, 9, 2); return; }
  if (z.half === 'upper') { guts(c, -2, hy, 8, -3); stump(c, .5, hy, 1.57, 9, sk, z.seed + 6); }
  const nd = [lean * 1.5 + .5, ty + .2 + (sw > .6 ? .5 : 0)]; putNeck(c, z, k, ...nd, tilt, [lean, ty]); ztorso(c, z, k, lean, ty, hy, sw);
  putHead(c, z, k, ...nd, z.windup > 0 || z.lunge > 0 ? 1.5 : run || dead ? .8 : hash(z.seed) > .4 ? .6 : .2, tilt);
  const f = AF; zlimb(c, z, 'armF', ...f, 3.4, 2.6, sk, cloth, sl, null, pat); zhand(c, z, 'armF', f[2], sk, f[1], open);
}
// 기어오는 자세는 남은 다리에 따라 셋이다. 0 두 다리가 없으면 두 팔로 한꺼번에 몸을 끌고, 1 앞쪽 다리가 없으면 뒤쪽 다리로 밀고, 2 뒤쪽 다리가 없으면 팔꿈치로 상체를 세우고 앞쪽 다리를 옆으로 차며 온다
const crawlOf = z => z.cut.legF && z.cut.legB ? 0 : z.cut.legF ? 1 : 2;
function drawTrussed(c, z, k, sw, cloth, pat, dim) { // 두 손이 등 뒤로 묶인 채 엎어졌다. 상체를 쳐들고 다리를 버둥거리지만 나아가지 못한다
  const { sk, pant, sl } = k, dead = z.dt !== undefined, t = game.time * 3.1 + z.seed, rear = dead ? 0 : Math.max(0, Math.sin(t * .7)) ** 2, kick = o => dead ? 0 : Math.max(0, Math.sin(t * 1.9 + o * 2.4)), H = [-8 + (dead ? 0 : Math.sin(t) * .5), -4], rot = 1.5 - rear * .3, N = [H[0] + 13 * Math.sin(rot), H[1] - 13 * Math.cos(rot)], tilt = .5 - rear * .6 + sw * .06;
  const leg = o => { const q = kick(o); return [[H[0] - 4.8, -2.8 - q * 1.2], [H[0] - 10.4 + q * 3.2, -1.8 - q * 6]]; }, tug = dead ? 0 : Math.sin(t * 2.6) * .7, arm = o => [[N[0] - 2, N[1] - .6], [H[0] + 7.4 + o * .6, H[1] - 6.4 - rear - o * .4], [H[0] + 2 + tug + o * .5, H[1] - 4.6 - o * .6]], LB = leg(0), LF = leg(1), AB = arm(0), AF = arm(1), h0 = [H[0] + 1, H[1] + .2];
  z.eye = eyeAt(N[0] + .5, N[1] + .4, tilt); z.pose = [H, N, [N[0] + 2, N[1] - 4], AF[1], AF[2], AB[1], AB[2], LF[0], LF[1], LB[0], LB[1]];
  zlimb(c, z, 'legB', h0, ...LB, 4, 3, dim(sk), dim(pant), 1.8, null); lieFoot(c, z, k, ...LB, 'legB', 1); zlimb(c, z, 'armB', ...AB, 2.8, 2.3, dim(sk), dim(cloth), sl, null, pat); zhand(c, z, 'armB', AB[2], dim(sk), AB[1], .4);
  putNeck(c, z, k, N[0] + .5, N[1] + .4, tilt, [N[0] - 2, N[1] - 1.4]); zlimb(c, z, 'legF', h0, ...LF, 4.4, 3.3, sk, pant, 1.8, null); putBody(c, z, k, ...H, rot, 1, .78); lieFoot(c, z, k, ...LF, 'legF', 0); if (ruin(z, 'body') > .8) guts(c, H[0] + 5, -3, 2, -5);
  putHead(c, z, k, N[0] + .5, N[1] + .4, dead ? .6 : .5 + Math.max(0, Math.sin(t * 2.2)) * 1.1, tilt); zlimb(c, z, 'armF', ...AF, 3.4, 2.6, sk, cloth, sl, null, pat); zhand(c, z, 'armF', AF[2], sk, AF[1], .4);
}
function drawCrawler(c, z, k, sw, cloth, pat, dim) {
  if (z.tie) return drawTrussed(c, z, k, sw, cloth, pat, dim);
  const { sk, pant, sl } = k, t = crawlOf(z), p = z.phase, bite = z.windup > 0 ? -1 : z.lunge > 0 ? 1 : 0, q = (Math.sin(p) + 1) / 2, up = Math.max(0, Math.cos(p)), heave = t ? 0 : up;
  const H = [-9 - (t ? 0 : q * 1.2), [-3.4, -4.4, -4][t] - (t === 1 ? (1 - q) * 1 : 0)], rot = [1.36 - heave * .12, 1.24 + sw * .03, 1.02 + sw * .04][t] - (bite < 0 ? .16 : 0), N = [H[0] + 13 * Math.sin(rot) + bite * 1.5, H[1] - 13 * Math.cos(rot)], tilt = [.2, .12, .02][t] + (hash(z.seed * 3) - .5) * .3 - heave * .12;
  const arm = o => { // 손은 앞을 짚을 때 들리고, 당길 때 바닥에 붙는다
    const a = p + (t ? o * 3.14 : o * .5), r = Math.sin(a), l = Math.max(0, Math.cos(a)), s = [N[0] - 1.6, N[1] + 1.4 + o * .8];
    if (t === 2) { const e = [s[0] + 2.4 + r * 2.4, -1.4 - l * 1.4]; return [s, e, [e[0] + 6 - l * .6, -1.8 - l * 2.2]]; }
    const h = [N[0] + (t ? 7.6 : 6.8) + r * (t ? 4 : 4.6), -1.8 - l * 2.4]; return [s, [(s[0] + h[0]) / 2 - .6, Math.min(-1.6, (s[1] + h[1]) / 2 - 1.8 - (1 - r) * 1)], h];
  }, palm = h => [h[0] - 5, h[1] + (h[1] < -2 ? -.8 : 0)], h0 = [H[0] + 1, H[1] + .2], tail = o => [[H[0] - 4.4, -2.4 - o], [H[0] - 9.6, -1.6 - o * .8]];
  const LF = z.cut.legF ? tail(0) : [lerp2([H[0] - 4.6, -3.2], [H[0] + 1.6, -8.6], q), lerp2([H[0] - 10, -1.8], [H[0] - 4.2, -2.2], q)], LB = z.cut.legB ? tail(1) : [lerp2([H[0] - 5, -2.8], [H[0] + 3.6, -1.8], q), lerp2([H[0] - 11, -1.8], [H[0] - 2.6, -1.6], q)], AF = arm(1), AB = arm(0);
  z.eye = eyeAt(N[0] + .5, N[1] + .4, tilt); z.pose = [H, N, [N[0] + 2, N[1] - 4], AF[1], AF[2], AB[1], AB[2], LF[0], LF[1], LB[0], LB[1]];
  zlimb(c, z, 'legB', h0, ...LB, 4, 3, dim(sk), dim(pant), 1.8, null); lieFoot(c, z, k, ...LB, 'legB', 1);
  zlimb(c, z, 'armB', ...AB, 2.8, 2.3, dim(sk), dim(cloth), sl, null, pat); zhand(c, z, 'armB', AB[2], dim(sk), palm(AB[2]), 1);
  if (!t) for (let i = 0; i < 30; i++) { const x = H[0] - 4 - i * .36, y = -1.4 - Math.max(0, 1 - i / 8) * 1.4 + Math.sin(i * .75 + z.seed + q * 1.2) * .7; R(c, GORE.dark, x - .5, y - .5, 1.5, 2); R(c, i % 5 ? '#9a5254' : GORE.gut2, x - .5, y - .5, 1, 1.5); if (i % 5 === 2) R(c, '#cf9a94', x, y - .5, .5, .5); } putNeck(c, z, k, N[0] + .5, N[1] + .4, tilt, [N[0] - 2, N[1] - 1.4]); if (t === 2) { putBody(c, z, k, ...H, rot, 1, .8); zlimb(c, z, 'legF', h0, ...LF, 4.4, 3.3, sk, pant, 1.8, null); } else { zlimb(c, z, 'legF', h0, ...LF, 4.4, 3.3, sk, pant, 1.8, null); putBody(c, z, k, ...H, rot, 1, .74); } lieFoot(c, z, k, ...LF, 'legF', 0);
  if (ruin(z, 'body') > .8) guts(c, H[0] + 5, -3, 2, -5);
  putHead(c, z, k, N[0] + .5, N[1] + .4, bite ? 1.5 : .6, tilt); zlimb(c, z, 'armF', ...AF, 3.4, 2.6, sk, cloth, sl, null, pat); zhand(c, z, 'armF', AF[2], sk, palm(AF[2]), 1);
}
// ---------- 떨어져 나간 조각 ----------
function gibPic(kind, z) { // 원점은 가운데. 만들어질 때 한 번만 그린다
  const k = lookOf(z), seed = Math.random() * 90, a = mk(40, 40), { sk, top, pant, sl } = k; a.translate(20, 20); const pc = { seed, kit: z.kit, wounds: (z.wounds || []).filter(w => w.part === kind && w.t > .6).map(w => ({ ...w, t: Math.min(1.8, (w.t - .6) * 1.5) })) };
  if (kind === 'armF' || kind === 'armB') { zlimb(a, pc, kind, [-5, 0], [0, -1], [5, 0], 3, 2.5, sk, sl ? top.c : null, Math.max(.4, sl - .7), null, top.p); zhand(a, pc, kind, [5, 0], sk, [0, -1]); stump(a, -5, 0, 3.14, 3.5, sk, seed); }
  else if (kind === 'legF' || kind === 'legB') { zlimb(a, pc, kind, [-6, -1], [0, 0], [5, 0], 4, 3.5, sk, pant, 1.5, null); P(a, pant ? bootOf(z) : [sk[0], sk[2]], [[4, -2], [7, -5], [8.5, -4.5], [7.5, 2], [4, 2]]); stump(a, -6, -1, 3.1, 4.5, sk, seed); }
  else if (kind === 'hand') { seg(a, sk, [-4, 0], [2, 0], 2.6, 2); if (sl > 1.3) seg(a, top.c, [-4, 0], [-1, 0], 3, 2.8, top.p); zhand(a, pc, 'armF', [2, 0], sk, [-4, 0]); stump(a, -4, 0, 3.14, 2.6, sk, seed); } // 팔꿈치 아래
  else if (kind === 'foot') { seg(a, sk, [-4, 0], [2, 0], 3, 2.6); if (pant) seg(a, pant, [-4, 0], [1, 0], 3.6, 3.4); P(a, pant ? bootOf(z) : [sk[0], sk[2]], [[1, -2], [4, -5], [5.5, -4.5], [4.5, 2], [1, 2]]); stump(a, -4, 0, 3.14, 3.2, sk, seed); } // 무릎 아래
  else if (kind === 'eye') { R(a, '#d9d4bc', -1, -1, 2, 2); R(a, '#5c6f6a', .5, -.5, .5, 1); L(a, GORE.flesh2, -1, 0, -3.5, .8, .5); R(a, GORE.wet, -1, .5, 1, .5); }
  else if (kind === 'jaw') { P(a, [sk[1], sk[2]], [[-3, -1], [-2, 1.5], [2, 2], [3.4, .4], [2.6, -.4], [-1, .2]]); P(a, GORE.flesh, [[-3, -1.4], [-1.4, -1], [2.4, -.6], [-1, .4]]); for (let i = 0; i < 6; i++) R(a, i % 2 ? '#d4c8a4' : '#a99a72', -1 + i * .6, -1.2, .5, 1); }
  else if (kind === 'teeth') { for (let i = 0; i < 5; i++) R(a, i % 2 ? '#e2d8b8' : '#b3a57c', (hash(seed + i) - .5) * 7, (hash(seed + i * 3) - .5) * 4, .5, 1); }
  else if (kind === 'scalp') { P(a, [k.hair, '#140e0d'], [[-3, .5], [-2, -1.6], [1, -2], [3.2, -.4], [2, 1], [-1, .6]]); L(a, GORE.flesh2, -2.6, .8, 2, 1.2, .5); for (let i = 0; i < 4; i++) L(a, k.hair, -2 + i * 1.3, .5, -3 + i * 1.3, 2.5 + hash(seed + i) * 2, .5); }
  else if (kind === 'rib') { for (let i = 0; i < 7; i++) R(a, i % 3 ? GORE.bone : GORE.bone2, -3.5 + i, -Math.sin(i / 6 * 3.14) * 2.2, 1.5, .8); R(a, GORE.flesh, -3.5, -.5, 2, 1.5); R(a, GORE.wet, 1.6, -1.6, 1.5, 1); }
  else if (kind === 'cloth') { P(a, [top.c[1], top.c[2]], [[-2.5, -1], [.5, -1.8], [2.6, -.4], [1.6, 1.6], [-.4, .8], [-2, 1.8]]); R(a, GORE.dry, -1, -.5, 2, 1); }
  else if (kind === 'head') { zhead(a, { ...z, headGone: 0, neckOn: 0 }, k, 0, -4, 1.2); stump(a, -.5, 6, 1.6, 4, sk, seed); }
  else if (kind === 'skull') { P(a, [k.hair, sk[1]], [[-2.5, 0], [-1, -2], [1.5, -1.5], [2.5, .5], [0, 0]]); L(a, GORE.bone, -2.5, .5, 2, .5, 1); R(a, GORE.wet, -1.5, 1, 2.5, .5); }
  else if (kind === 'brain') { P(a, [GORE.brain, GORE.brain2], [[-2, 1], [-1.5, -1], [.5, -1.5], [2, 0], [1, 1.5]]); L(a, GORE.brain2, -1, 0, 1, -.5, .5); }
  else if (kind === 'gut') { for (let i = 0; i < 9; i++) { const x = -5 + i * 1.2, y = Math.sin(i * 1.3 + seed) * 1.5; R(a, GORE.gut2, x - .5, y, 2, 2); R(a, GORE.gut, x, y, 1.5, 1); } }
  else if (kind === 'bone') { L(a, GORE.bone2, -3, .5, 3, .5, 1); L(a, GORE.bone, -3, 0, 3, 0, 1); R(a, GORE.bone, -3.5, -.5, 1.5, 2); R(a, GORE.wet, 2, -.5, 1.5, 1.5); }
  else { P(a, [GORE.flesh2, GORE.flesh, GORE.blood], [[-2, .5], [-1, -1.5], [1, -1], [2, .5], [.5, 1.5]]); R(a, GORE.fat, -1, -1, 1, .5); if (seed > 45) R(a, sk[1], .5, -1, 1.5, 1); }
  const o = mk(40, 40), sil = mk(40, 40); sil.globalCompositeOperation = 'copy'; blit(sil, a.canvas, 0, 0); sil.globalCompositeOperation = 'source-in'; sil.fillStyle = '#08070b'; sil.fillRect(0, 0, 40, 40); for (const [x, y] of [[.5, 0], [-.5, 0], [0, .5], [0, -.5]]) blit(o, sil.canvas, x, y); blit(o, a.canvas, 0, 0); return o.canvas;
}
