// 달리기 동작. 주인이 준 영상 셋을 한 컷씩 재서 맞췄다
// 장총, 로우 레디: https://youtube.com/shorts/CkXV8UhT9gU (8.6~11.4초, 15.2~17.3초). 오른손만으로 개머리판을 뺨 옆에 세워 총구를 비스듬히 내리고, 왼손은 총에서 떼어 배 앞에서 흔든다
// 장총, 하이 레디: https://youtu.be/YRe_yQpkrqE (28.6~31.2초). 두 손으로 총을 가슴에 가로질러 안고 어깨와 함께 흔든다. 옆에서 보면 총이 짧아 보인다
// 권총: https://youtu.be/1Czc7Oxbfcw (3분 12~15초). 오른손은 권총을 가슴 앞에 세워 거의 움직이지 않고, 왼팔만 앞뒤로 크게 젓는다
// 다리: 영상의 한 걸음은 0.27초다. 게임은 더 빨리 달리므로 0.23초이고, 발이 땅에 닿는 동안에는 미끄러지지 않는다
const RUNW = .0874; // 달린 거리 1점에 나아가는 걸음의 각도(한 바퀴 6.28이 두 걸음)
const RUNDOWN = .26, RUNKEY = [ // RUNDOWN: 한 바퀴에서 발이 땅에 닿아 있는 몫. RUNKEY: 발이 떠 있는 동안 [때, 엉덩이에서 앞으로, 땅에서 위로, 발끝이 내려간 각도]
  [0, -9.4, 0, .9], [.16, -11.6, 4.4, 1.35], [.36, -8, 8.2, 1.25], [.56, -.5, 7.8, .6], [.76, 7.6, 5.4, -.05], [.91, 10.4, 2, -.35], [1, 9.3, 0, -.25]];
function runFoot(p) { // 걸음의 각도에서 [앞뒤, 높이, 발의 각도]
  const t = ((p / 6.2832 + .5 + RUNDOWN / 2) % 1 + 1) % 1; if (t < RUNDOWN) { const u = t / RUNDOWN; return [9.3 - 18.7 * u, 0, u < .2 ? -.25 * (1 - u / .2) : u > .55 ? (u - .55) * 2 : 0]; }
  const s = (t - RUNDOWN) / (1 - RUNDOWN); let i = 0; while (i < RUNKEY.length - 2 && RUNKEY[i + 1][0] <= s) i++; const a = RUNKEY[i], b = RUNKEY[i + 1], z = RUNKEY[i - 1] || a, n = RUNKEY[i + 2] || b, h = b[0] - a[0], u = (s - a[0]) / h;
  return [1, 2, 3].map(k => { const m0 = (b[k] - z[k]) / Math.max(.01, b[0] - z[0]) * h, m1 = (n[k] - a[k]) / Math.max(.01, n[0] - a[0]) * h, v = u * u, w = v * u, r = (2 * w - 3 * v + 1) * a[k] + (w - 2 * v + u) * m0 + (3 * v - 2 * w) * b[k] + (w - v) * m1; return k === 2 ? Math.max(0, r) : r; }); // 점 사이를 부드럽게 잇는다
}
const runHip = (p, r, amp) => r * Math.min(1, amp / 10) * (.9 + 1.3 * Math.cos(p * 2)); // 엉덩이가 내려간 정도: 발로 땅을 디딜 때 가장 낮고, 두 발이 모두 떴을 때 가장 높다
// 왼손. sx, sy: 어깨. 오른다리와 같은 때에 앞으로 나온다
const runHand = (long, p, sx, sy) => { const w = Math.sin(p + .25); return long ? [sx + 4.6 + w * 4, sy + 9.2 - w * 1.3] : [sx + 1.2 + w * 8, sy + 10.4 - Math.max(0, w) * .8 - Math.max(0, -w) * 2.4]; };
const RUNFLAT = [.14, .36]; // 총이 비스듬히 안쪽을 향해 짧아 보이는 정도 [로우 레디, 하이 레디]
