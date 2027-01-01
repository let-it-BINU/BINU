// 피격과 죽음: 탄종과 부위마다 다른 상처, 핏자국, 떨어져 나간 조각, 관절이 따로 꺾이며 쓰러지는 몸.

const bigCal = by => by === 'mk14', small = by => by === 'rifle' || by === 'ak74' || by === 'm249', rifled = by => small(by) || bigCal(by); // small: 5.56mm와 5.45mm / bigCal: 7.62mm 대구경. 상처와 나간 자리가 크고 팔다리가 한 발에 끊어지지만, 소총탄이라 머리는 없어지지 않는다

// ---------- 상처 ----------
// k: 상처의 모양. hole 총구멍, pin 작고 깨끗한 구멍(AP), bloom 벌어진 살(HP), exit 뒤로 터져 나간 자리, pellet 산탄 한 알, tear 찢긴 살, graze 스친 자국
function wound(z, part, y, by, dir = 1, fx = {}) { // 위치는 몸 기준의 비율로 기억해 자세가 바뀌어도 따라간다
  const dy = z.y - y, front = dir * z.face < 0, at = game.time, add = w => { z.wounds.push({ part, at, h: Math.random() * 99, s: 1, run: rand(1, 4.5), o: rand(-1, 1), ...w }); if (z.wounds.length > 30) z.wounds.shift(); };
  const big = bigCal(by), k = by === 'shotgun' ? Math.random() < .28 ? 'tear' : 'pellet' : fx.ap ? 'pin' : fx.hp ? 'bloom' : Math.random() < (big ? .04 : .14) && part !== 'head' ? 'graze' : 'hole', s = by === 'shotgun' ? .5 : big ? 1.45 : small(by) ? 1 : .8, out = by !== 'shotgun' && !fx.hp && Math.random() < (big ? .97 : small(by) || fx.ap ? .8 : .35);
  if (part === 'head') { const v = z.crawl ? rand(.1, .8) : clamp((35 - dy) / 9, .05, .9); add({ k, s, u: front ? rand(.45, .9) : rand(.05, .4), v }); if (out) add({ k: 'exit', s: big ? 1.3 : .8, u: front ? .02 : .85, v: clamp(v + rand(-.1, .1), .05, .8) }); }
  else if (part === 'body') { const v = z.crawl ? rand(.1, .9) : clamp((26 - dy) / 13, .08, .92); add({ k, s, u: front ? rand(.5, .95) : rand(.05, .5), v }); if (out && k !== 'graze') add({ k: 'exit', s: fx.ap ? big ? 1.2 : .75 : big ? 2.1 : small(by) ? 1.3 : 1, u: front ? rand(.02, .22) : rand(.8, .97), v: clamp(v + rand(-.08, .12), .08, .92), run: big ? rand(5, 10) : rand(3, 7) }); if (big && !fx.ap) for (let i = 0; i < 2; i++) add({ k: 'tear', s: 1, u: front ? rand(.02, .3) : rand(.7, .97), v: clamp(v + rand(-.2, .2), .08, .92) }); }
  else add({ k, s, t: part[0] === 'l' && !z.crawl ? clamp((14 - dy) / 6, .15, 1.8) : rand(.2, 1.6) });
}
const soakOf = w => w.at === undefined ? 0 : Math.min(3, Math.floor((game.time - w.at) / .4)); // 옷에 피가 번진 정도(0~3)
const HEADHIT = ['eye', 'jaw', 'scalp']; // 죽지 않을 만큼 맞은 머리에 남는 상처

// ---------- 핏자국 ----------
const decal = (x, y, r = 80) => { if (!G.img.parts) { if (Sim.on) Gpu.wet(G.img, x * HD, (y ?? G.H / 2) * HD, (y === undefined ? G.H : r) * HD); return G.img.getContext('2d'); } Metro.wet(G.img, x, y ?? G.H / 2, y === undefined ? G.H : r); return G.img.at(x); }; // 배경 그림에 덧그리는 붓. 도심은 배경이 건물마다 나뉘어 있어 x가 있는 조각의 것을 준다
const wetQ = []; function drySoon() { if (wetQ.g !== G) { wetQ.length = 0; wetQ.g = G; } if (!wetQ.length || G.t < wetQ.at && wetQ.length < 4000) return; let now = null; for (const q of wetQ) { const c = decal(q[1], q[2], 2 + Math.max(q[3], q[4])); if (c !== now) { if (now) now.globalCompositeOperation = 'source-over'; now = c; c.globalCompositeOperation = 'source-atop'; } R(c, ...q); } now.globalCompositeOperation = 'source-over'; wetQ.length = 0; } // 큰 배경에 조금씩 덧그리면 그때마다 그래픽카드가 배경을 통째로 복사한다. 시뮬레이션에서는 0.15초어치를 모아 한 번에 칠한다
function stain(col, x, y, w, h) { if (Sim.on) { if (wetQ.g !== G) { wetQ.length = 0; wetQ.g = G; } if (!wetQ.length) wetQ.at = G.t + .15; wetQ.push([col, x, y, w, h]); return; } const c = decal(x, y, 2 + Math.max(w, h)); c.globalCompositeOperation = 'source-atop'; R(c, col, x, y, w, h); c.globalCompositeOperation = 'source-over'; } // 벽과 바닥이 있는 곳에만 묻는다
const redA = (a, k = 0) => `rgba(${70 + rand(0, 50) + k | 0},12,18,${a.toFixed(2)})`, drip = (x, y, l, o) => { if (G.drips.length < 60) G.drips.push({ x, y, l, v: rand(5, 16), ...o }); };
function splash(x, y, dir, k, kind = '') { // 총알이 나간 쪽 벽에 튄 피. streak: 빠른 탄이 그은 줄무늬, wash: 산탄이 뒤집어씌운 큰 얼룩, 그 밖에는 원뿔 모양의 방울
  if (kind === 'streak') { for (let i = 0; i < 5 * k + 2; i++) { const a = rand(-.38, .3), l = rand(10, 40) * k, x0 = rand(2, 14), al = rand(.4, .8); for (let d = x0; d < x0 + l; d += .5) if (Math.random() < 1.15 - (d - x0) / l) stain(redA(al), x + dir * d, y + a * d + d * d * .002, 1, d - x0 < l * .3 ? 1 : .5); stain(redA(.85), x + dir * (x0 + l), y + a * (x0 + l), 1.5, 1); } for (let i = 0; i < 26 * k; i++) stain(redA(rand(.25, .6)), x + dir * rand(4, 34) * k, y + rand(-13, 13) * k, .5, .5); }
  else if (kind === 'wash') { const cx = x + dir * 13 * k; for (let i = 0; i < 46 * k; i++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()), s = rand(1, 3.4) * (1.2 - d * .6); stain(redA(rand(.4, .8)), cx + Math.cos(a) * d * 13 * k, y + Math.sin(a) * d * 9 * k, s * 1.3, s); } for (let i = 0; i < 30 * k; i++) { const a = rand(-1, 1), d = rand(16, 48) * k; stain(redA(rand(.4, .8)), x + dir * d, y + a * d * .55, rand(.5, 2), .5); } for (let i = 0; i < 4 * k; i++) drip(cx + rand(-10, 10) * k, y + rand(0, 6), rand(8, 40)); }
  else for (let i = 0; i < 16 * k; i++) { const d = Math.random() ** 1.6 * 46 * k, s = rand(.5, 2.6) * (1 - d / 90); stain(redA(rand(.45, .85)), x + dir * d, y + rand(-1, 1) * (3 + d * .3), s * rand(1, 2.4), s); }
  if (Math.random() < k * .6) drip(x + dir * rand(0, 14) * k, y + rand(-3, 5), rand(6, 38));
}
function smear(x, y, dir, n) { for (let i = 0; i < n; i++) drip(x + dir * rand(6, 40), y + rand(-12, 6), rand(6, 26), { v: rand(3, 9), m: pickOf(['#8f2529', '#cf8d92', '#6b1015', '#b8686b']) }); } // 벽에 붙어 천천히 미끄러지는 살점
const mist = (x, y, dir, n, s = 4) => { for (let i = 0; i < n; i++) part(x + rand(-2, 2), y + rand(-3, 3), dir * rand(5, 70), rand(-26, 12), rand(.18, .5), `rgba(150,22,30,${rand(.18, .42).toFixed(2)})`, rand(1.5, s), 20); }; // 붉은 안개
const GIBS = {}, gibOf = (kind, z) => { if (kind === 'head') return gibPic(kind, z); const k = kind + (lookOf(z).id || ZLOOK.indexOf(lookOf(z))) + (z.seed * 7 & 1); return GIBS[k] || (GIBS[k] = gibPic(kind, z)); }; // 조각 그림은 옷차림마다 두 가지씩 그려 두고 돌려쓴다
function gib(kind, x, y, z, dir, k = 1) { if (G.gibs.length < 90) G.gibs.push({ kind, x, y, vx: dir * rand(30, 150) * k + rand(-40, 40), vy: -rand(90, 230) * k, r: Math.random() * 6, vr: rand(-14, 14), img: gibOf(kind, z), t: 0, on: stairOn(z) }); }
function burst(x, y, dir, n, k = 1) { for (let i = 0; i < n; i++) part(x, y, dir * rand(-20, 170) * k + rand(-50, 50), rand(-230, 10) * k, rand(.4, 1), pickOf(['#b3222a', '#7d1318', '#7d1318', '#4a0b0f', '#cf5350']), pickOf([.5, 1, 1, 1.5, 2]), 520, true); }
function bleed(z, x, y, ca, by, fx = {}) { // 총알이 들어간 순간: 탄마다 다르게 튄다
  const d = Math.sign(ca), red = ['#b3222a', '#7d1318', '#4a0b0f'], big = bigCal(by), n = by === 'shotgun' ? 3 : big ? fx.hp ? 24 : 18 : fx.hp ? 14 : small(by) ? 9 : 6, v = big ? 330 : small(by) ? 240 : 150; if (big && !fx.ap && Math.random() < .55) gib('meat', x, y, z, d, .8); for (let i = 0; i < n; i++) part(x, y, ca * rand(20, v) + rand(-30, 30), rand(-100, 20), rand(.3, .8), pickOf(red), pickOf([.5, 1, 1, 1.5]), 460, true);
  for (let i = 0; i < 3; i++) part(x, y, -ca * rand(20, 80), rand(-70, 10), rand(.2, .45), pickOf(red), .5, 420, true); mist(x, y, d, by === 'shotgun' ? 1 : big ? 9 : small(by) ? 4 : 2, big ? 7 : small(by) ? 5 : 4); // 쏜 쪽으로도 조금 튀어 돌아온다
  if (Math.random() < .3) part(x, y, ca * rand(10, 60), rand(-60, -10), rand(.5, 1), lookOf(z).top.c[Math.random() * 3 | 0], 1, 160); // 옷 조각
}
// ---------- 신체 훼손 ----------
function sever(z, part, dir, by) { // 팔다리가 떨어져 나간다. 'low'는 팔꿈치나 무릎 아래만 끊긴 것
  if (z.cut[part]) return; const low = Math.random() < (by === 'shotgun' || by === 'boom' ? .25 : bigCal(by) ? .3 : .65), arm = part[0] === 'a'; z.cut[part] = low ? 'low' : true; const y = z.y - (z.crawl || z.lie ? 5 : arm ? low ? 17 : 20 : low ? 5 : 8);
  gib(low ? arm ? 'hand' : 'foot' : part, z.x + (arm ? z.face * 7 : 0), y, z, dir, by === 'boom' ? 1.6 : bigCal(by) ? 1.3 : 1); gib('meat', z.x, y, z, dir); if (bigCal(by)) { gib('meat', z.x, y, z, dir, 1.3); gib('bone', z.x, y, z, dir, 1.2); mist(z.x, y, dir, 6, 7); } if (Math.random() < .6) gib('bone', z.x, y, z, dir); if (Math.random() < .5) gib('cloth', z.x, y, z, dir, .6);
  burst(z.x, y, dir, 18); mist(z.x, y, dir, 5); splash(z.x, y, dir, 1.2, by === 'shotgun' || bigCal(by) ? 'wash' : ''); Snd.gore(z.x); G.severed = (G.severed || 0) + 1; (z.jets = z.jets || []).push({ part, t: rand(1.4, 2.4), a: rand(0, 6) });
  if (arm) { z.dmg *= .75; z.stun = Math.max(z.stun, .35); } else if (!z.crawl) { z.crawl = true; z.fall = FALL; z.h = 14; z.windup = z.lunge = 0; z.stun = Math.max(z.stun, .7); }
}
function headshot(z, dir, by) { // 머리에 맞고도 버틴 좀비: 눈이 터지거나 턱이 떨어져 나가거나 두피가 벗겨진다
  if (z.hv || z.headGone || Math.random() > .75) return; z.hv = pickOf(HEADHIT); const y = z.y - (z.crawl || z.lie ? 9 : 30); gib({ eye: 'eye', jaw: 'jaw', scalp: 'scalp' }[z.hv], z.x, y, z, dir, .7); if (z.hv === 'jaw') gib('teeth', z.x, y, z, dir, .6); burst(z.x, y, dir, 8, .7);
}
function spurt(z, dt, at) { // 잘린 동맥에서 맥박에 맞춰 뿜는 피. at(part): 뿜는 자리와 방향
  if (!z.jets) return; for (const j of z.jets) { j.t -= dt; const k = Math.max(0, Math.sin(j.a += dt * 15)) * Math.min(1, j.t); if (k < .25) continue; const [x, y, a] = at(j.part); for (let i = 0; i < 2; i++) { const v = rand(60, 135) * k, b = a + rand(-.22, .22); part(x, y, Math.cos(b) * v, Math.sin(b) * v - 25, rand(.5, 1), pickOf(['#b3222a', '#9a1a22', '#7d1318']), pickOf([.5, 1, 1]), 420, true); } } z.jets = z.jets.filter(j => j.t > 0);
}
function die(z, dir, head, parts, by) {
  const low = z.crawl || z.lie, hx = z.lie ? lieAim(z, 0).x : z.x, hy = z.lie ? lieAim(z, 0).y : z.y - (z.crawl ? 9 : 31), my = z.y - (low ? 5 : 18), k = tough(z), boom = by === 'boom', shell = by === 'shotgun', big = bigCal(by); G.stat.kills++; if (head) G.stat.heads++; G.z.splice(G.z.indexOf(z), 1);
  if (boom) for (const q in LIMB) if (Math.random() < .6) sever(z, q, dir, by);
  if (head || boom) z.headGone = boom || shell ? 2 : rifled(by) ? 1 : (z.hurt.head || 0) > 60 * k || Math.random() < .35 ? 1 : 0; // 2: 머리가 통째로 사라진다. 산탄과 폭발만 그렇다. 권총탄과 소총탄은 1(뒤통수나 얼굴에 큰 상처)까지다
  if (z.headGone > 1 && !boom && Math.random() < .3 || boom && Math.random() < .4) { gib('head', hx, hy, z, dir, .8); gib('meat', hx, hy, z, dir); burst(hx, hy, dir, 26, 1.2); splash(hx, hy, dir, 1.4); Snd.gore(z.x); G.severed = (G.severed || 0) + 1; } // 목이 통째로 끊어진다
  else if (z.headGone > 1) { for (const q of ['skull', 'skull', 'skull', 'brain', 'brain', 'brain', 'jaw', 'eye', 'teeth', 'scalp']) if (Math.random() < .8) gib(q, hx, hy, z, dir, rand(.6, 1.5)); burst(hx, hy, dir, 34, 1.3); mist(hx, hy, dir, 14, 7); splash(hx, hy, dir, 1.5, 'wash'); smear(hx, hy, dir, 5); Snd.gore(z.x); } // 머리가 터져 사라진다
  else if (z.headGone) { z.hv = pickOf(['back', 'back', 'face']); for (const q of { back: ['skull', 'scalp', 'brain'], face: ['teeth', 'skull', 'meat'] }[z.hv]) gib(q, hx, hy, z, dir); if (big) { for (const q of ['skull', 'brain', 'brain', 'scalp', 'meat']) if (Math.random() < .8) gib(q, hx, hy, z, dir, rand(.8, 1.5)); splash(hx, hy, dir, 1.2, 'wash'); } burst(hx, hy, dir, big ? 34 : 22, big ? 1.3 : 1); mist(hx, hy, dir, big ? 15 : 9, big ? 7 : 6); splash(hx, hy, dir, big ? 1.8 : 1.3, rifled(by) ? 'streak' : ''); smear(hx, hy, dir, big ? 5 : 2); Snd.gore(z.x); }
  else if (head) { z.hv = z.hv || (Math.random() < .5 ? pickOf(HEADHIT) : ''); splash(hx, hy, dir, .8); mist(hx, hy, dir, 5); }
  if (z.headGone > 1) (z.jets = z.jets || []).push({ part: 'neck', t: rand(1.6, 2.8), a: 0 }); if (z.headGone || dormant(z)) Snd.hush(z); else Snd.voice(z, 'death');
  if (G.def) defKill(z, head); if (G.raid) Raid.killed(z, by, head); z.dieDir = dir; z.dt = 0; z.stun = 0; z.spr = null; z.lie = null; const list = [z], cutHalf = !z.crawl && (boom ? Math.random() < .7 : shell && (parts.body || 0) > 95 * k);
  if (cutHalf) { // 허리가 끊어진다
    z.half = 'lower'; list.push({ ...z, half: 'upper' }); z.jets = null; for (const q of ['gut', 'gut', 'meat', 'meat', 'rib', 'bone', 'cloth']) gib(q, z.x, my, z, dir); burst(z.x, my, dir, 30, 1.2); mist(z.x, my, dir, 12, 7); splash(z.x, my, dir, 1.6, 'wash'); smear(z.x, my, dir, 4); Snd.gore(z.x);
  } else if (shell && !head && (parts.body || 0) > 45 * k) { z.hurt.body = Math.max(z.hurt.body || 0, 90 * k); for (const q of ['rib', 'meat', 'gut', 'cloth']) if (Math.random() < .7) gib(q, z.x, my, z, dir); splash(z.x, my, dir, 1.2, 'wash'); smear(z.x, my, dir, 2); } // 가까운 산탄에 배가 터진다
  else if (big && !head && (parts.body || 0) > 45 * k) { z.hurt.body = Math.max(z.hurt.body || 0, 90 * k); for (const q of ['rib', 'meat', 'meat', 'gut', 'cloth']) if (Math.random() < .75) gib(q, z.x + dir * 4, my, z, dir, rand(.9, 1.4)); burst(z.x, my, dir, 18, 1.2); mist(z.x, my, dir, 10, 7); splash(z.x, my, dir, 1.1, 'wash'); smear(z.x, my, dir, 3); Snd.gore(z.x); } // 대구경 탄이 몸통을 지나가며 등 쪽을 크게 터뜨린다. 허리가 끊어지지는 않는다
  for (const q of list) q.rag = makeRag(q, dir, head, by, parts); G.corpses.push(...list); splash(z.x, my, dir, big ? 1.6 : 1.1, rifled(by) ? 'streak' : ''); burst(z.x, my, dir, 10);
}

// ---------- 쓰러지는 몸 ----------
// 관절 11개를 길이가 정해진 끈으로 잇고 중력과 바닥에 맡긴다. 무릎은 앞으로만, 팔꿈치는 뒤로만 굽는다
const [JHIP, JNECK, JCROWN, JEF, JHF, JEB, JHB, JKF, JFF, JKB, JFB] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const JBONES = [[JHIP, JNECK, 13.2], [JNECK, JCROWN, 5], [JNECK, JEF, 6.6], [JEF, JHF, 6], [JNECK, JEB, 6.6], [JEB, JHB, 6], [JHIP, JKF, 6.3], [JKF, JFF, 6.3], [JHIP, JKB, 6.3], [JKB, JFB, 6.3]], JJOINTS = [[JHIP, JKF, JFF, 1], [JHIP, JKB, JFB, 1], [JNECK, JEF, JHF, -1], [JNECK, JEB, JHB, -1]];
const JRAD = [3.6, 3.4, 3.8, 1.6, 1.2, 1.6, 1.2, 2.2, 1.8, 2.2, 1.8], JWGT = [.45, .5, .8, 1.3, 1.6, 1.3, 1.6, 1.1, 1.5, 1.1, 1.5]; // JRAD: 바닥에 닿는 두께, JWGT: 클수록 가벼워 쉽게 끌려간다
const JSTAND = [[0, -14], [3, -26], [4, -31], [1, -18], [4, -13], [2, -18], [5, -14], [2, -8], [1, -2], [0, -8], [-2, -2]], JMINE = { upper: [JHIP, JNECK, JCROWN, JEF, JHF, JEB, JHB], lower: [JHIP, JKF, JFF, JKB, JFB] }; // JMINE: 허리가 끊어졌을 때 각 조각에 남는 관절
function makeRag(z, dir, head, by, parts) {
  const f = z.face, src = z.pose || JSTAND, boom = by === 'boom', hard = by === 'shotgun' || boom, leg = !head && (parts.legF || 0) + (parts.legB || 0) > (parts.body || 0), h = 1 / 60, q = [];
  const push = hard ? boom ? 190 : 125 : bigCal(by) ? 88 : small(by) ? 48 : 26, base = dir * push * rand(.7, 1.2) + z.vx * (head ? .1 : .25), lift = boom ? -rand(120, 230) : z.half === 'upper' ? -rand(60, 130) : hard ? -rand(20, 70) : 0, T = z.stair ? stairTilt(z) : null;
  for (let i = 0; i < 11; i++) { let vx = base * (hard ? i === JNECK || i === JCROWN ? 1.3 : i > 6 ? .6 : 1 : i === JNECK || i === JCROWN ? 1 : i === JHIP ? .7 : .35) + rand(-16, 16), vy = lift + rand(-14, 14); if (head && i === JCROWN) { vx += dir * (bigCal(by) ? 300 : small(by) ? 210 : 130); vy -= rand(10, 60); } if (!head && !hard && i === JNECK) vx += dir * 45; if (leg && (i === JFF || i === JFB)) vx += dir * 120; if (i === JHF || i === JHB) { vx += rand(-50, 50); vy -= hard ? rand(0, 90) : rand(0, 30); } if (z.half === 'lower') vx *= .35; let x = z.x + src[i][0] * f, y = z.y + src[i][1]; if (T) ({ x, y } = tilted(z, T, x, y)); /* 계단에 기대어 있던 몸은 그 기울기에서 쓰러진다 */ q.push({ x, y, px: x - vx * h, py: y - vy * h }); }
  const gut = z.half === 'upper' || z.half === 'lower' && Math.random() < .5 || ruin(z, 'body') > .8 ? Array.from({ length: 7 }, (_, i) => { const x = q[0].x + f * 2 + (i % 2 ? 1.2 : -1.2), y = q[0].y + i * .7; return { x, y, px: x - base * h * rand(.3, .8), py: y - lift * h }; }) : null; // 흘러나온 창자도 끈으로 잇는다
  return { q, gut, on: stairOn(z), only: JMINE[z.half], hold: z.crawl || hard || leg ? 0 : head ? Math.random() < .2 ? .22 : 0 : rand(.12, .4), twitch: z.headGone || z.half ? 0 : rand(.4, 1.8), reach: [rand(18, 25), rand(18, 25)], still: 0, hit: 0 }; // hold: 맞고도 버티고 비틀거리는 시간, twitch: 쓰러진 뒤 경련하는 시간
}
function stairOn(z) { // 계단에서 죽었으면 몸과 조각이 그 계단 위에 떨어진다
  const s = z.stair, st = s && s.st; return st ? { x0: st.x0, d: Math.sign(st.x1 - st.x0), L: Math.abs(st.x1 - st.x0), R: Math.abs(st.x2 - st.x0) - 2, y0: st.f[s.n], h: (st.f[s.n] - st.f[s.n + 1]) / 2, up: (s.leg || (s.s <= 1 ? 1 : 2)) > 1 } : null;
}
function stairY(s, x) { // 계단에 쓰러진 몸이 닿는 높이. 발판 모서리를 잇는 비탈로 본다
  const u = (x - s.x0) * s.d, k = clamp(u / s.L, 0, 1), y = s.up ? s.y0 - s.h * (2 - k) : s.y0 - s.h * k; return u > 0 && u < s.L ? y - 2 : y;
}
function stepRag(z, dt) {
  const g = z.rag, q = g.q, f = z.face, all = !g.only, lost = { [JFF]: z.cut.legF, [JFB]: z.cut.legB }, has2 = i => (all || g.only.includes(i)) && !lost[i], pts = g.gut ? [...q, ...g.gut] : q; g.hold -= dt;
  if (g.twitch > 0 && z.dt > .7) { g.twitch -= dt; if (Math.random() < dt * 7) { const i = pickOf([JHF, JHB, JFF, JFB, JCROWN]); q[i].px += rand(-1, 1) * 1.1; q[i].py += rand(.2, 1.1); } }
  if (z.dt > .45 && all && q[JNECK].y < q[JHIP].y - 7 && Math.abs(q[JNECK].x - q[JHIP].x) < 9) q[JNECK].x += (z.dieDir || 1) * .42; // 앉은 채로 멈추지 않고 마저 넘어진다
  for (let i = 0; i < pts.length; i++) { const p = pts[i], vx = (p.x - p.px) * .988, vy = (p.y - p.py) * .992; p.px = p.x; p.py = p.y; p.x += clamp(vx, -7, 7) * (z.dt > 2.2 ? .9 : 1); p.y += clamp(vy, -8, 8) + 760 * dt * dt * (g.hold > 0 && (i === JHIP || i === JNECK) ? .12 : 1); p.on = false; }
  const link = (a, b, len, wa, wb) => { const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || .01, k = (d - len) / d / (wa + wb); a.x += dx * k * wa; a.y += dy * k * wa; b.x -= dx * k * wb; b.y -= dy * k * wb; };
  for (let n = 0; n < 7; n++) {
    for (const [a, b, l] of JBONES) if (has2(a) && has2(b)) link(q[a], q[b], l, JWGT[a], JWGT[b]);
    if (has2(JCROWN) && Math.hypot(q[JCROWN].x - q[JHIP].x, q[JCROWN].y - q[JHIP].y) < 15.6) link(q[JCROWN], q[JHIP], 15.6, .9, .1); // 목은 어깨 뒤로 접히지 않는다
    for (const [a, b, e, s] of JJOINTS) { if (!has2(b) || lost[e]) continue; const A = q[a], B = q[b], E = q[e], dx = E.x - A.x, dy = E.y - A.y, d = Math.hypot(dx, dy) || .01, nx = dy / d * f * s, ny = -dx / d * f * s, o = (B.x - A.x) * nx + (B.y - A.y) * ny; if (o < .2) { const k = (.2 - o) * .5; B.x += nx * k; B.y += ny * k; E.x -= nx * k * .5; E.y -= ny * k * .5; } if (d < 4.5) link(A, E, 4.5, .3, .7); }
    if (all) for (const k of [JKF, JKB]) if (Math.hypot(q[k].x - q[JNECK].x, q[k].y - q[JNECK].y) < 9) link(q[k], q[JNECK], 9, .8, .2);
    if (z.dt > .3) for (const [k, l] of [[JFF, g.reach[0]], [JFB, g.reach[1]]]) if (has2(k) && !z.cut[k === JFF ? 'legF' : 'legB']) { const o = q[all ? JNECK : JHIP], m = all ? l : l - 13, d = Math.hypot(q[k].x - o.x, q[k].y - o.y); if (d < m) link(q[k], o, d + (m - d) * .12, .85, .15); } // 몸 밑에 깔린 다리는 풀리며 뻗는다
    if (g.gut) for (let i = 0; i < 7; i++) link(i ? g.gut[i - 1] : q[JHIP], g.gut[i], 2.3, i ? .5 : 0, i ? .5 : 1);
    if (n > 2) for (let i = 0; i < pts.length; i++) { // 벽과 바닥
      if (i < 11 && !has2(i)) continue; const p = pts[i], r = i < 11 ? JRAD[i] : 1, sx = Math.sign(p.x - p.px); if (sx && solid(p.x + sx * r, p.py) && !solid(p.px, p.py)) p.x = sx > 0 ? Math.floor((p.x + r) / TS) * TS - r - .01 : Math.ceil((p.x - r) / TS) * TS + r + .01;
      if (g.on) { const s = g.on, u = (p.x - s.x0) * s.d; if (u > s.R - r) p.x = s.x0 + (s.R - r) * s.d; const Y = stairY(s, p.x); if (p.y + r > Y) { p.y = Y - r; p.on = true; } continue; }
      const v = tile(p.x, p.y + r), top = Math.floor((p.y + r) / TS) * TS; if (v && p.y + r > top && (v !== 2 || p.py + r <= top + 2) && !solid(p.x, top - 2)) { p.y = top - r; p.on = true; }
    }
  }
  if (all || low2(g)) for (const [k, f1] of [[JKF, JFF], [JKB, JFB]]) if (lost[f1]) { const a = q[JHIP], b = q[k], e = q[f1], d = Math.hypot(b.x - a.x, b.y - a.y) || 1; e.x = e.px = b.x + (b.x - a.x) / d * 6.3; e.y = e.py = Math.min(b.y + (b.y - a.y) / d * 6.3, b.y + 1); } // 잘려 나간 정강이는 무게가 없다. 허벅지를 따라갈 뿐이다
  const an = z.eat ? null : q[JHIP].on ? q[JHIP] : all && q[JNECK].on ? q[JNECK] : null; if (an && z.dt > .6) { const k = (an.x - an.px) * Math.min(1, (z.dt - .6) / .4); for (const p of pts) p.x -= k; } // 쓰러진 뒤에는 바닥에 닿은 엉덩이(또는 어깨)가 닻이 된다. 관절이 서로 미는 힘이 몸 전체를 끌고 다니지 않게 한다
  let mv = 0; const grip = z.eat ? 0 : z.dt > .35 ? .32 : .1; for (let i = 0; i < pts.length; i++) { const p = pts[i]; if (i < 11 && !has2(i)) continue; if (p.on) { const mx = p.x - p.px; p.x = Math.abs(mx) <= grip ? p.px : p.x - Math.sign(mx) * grip; /* 바닥에 닿은 곳은 버틴다. 살짝 밀리는 힘으로는 미끄러지지 않는다 */ const vy = p.py - p.y; if (i < 3 && vy < -1 && !g.hit) { g.hit = 1; Snd.body(p.x); } p.px = p.x - (p.x - p.px) * (i > 10 ? .3 : .62); if (vy < 0) p.py = p.y + (i < 11 ? vy * -.12 : 0); else if (g.on) p.py = p.y; if (i < 3 && z.dt > .2 && Math.abs(p.x - p.px) > .25 && (z.wounds.length || z.half) && Math.random() < .6) stain(redA(.6), p.x - 1, p.y + JRAD[i] + rand(0, 1), rand(1, 3), .5); } mv = Math.max(mv, Math.hypot(p.x - p.px, p.y - p.py)); }
  g.still = mv < .1 ? g.still + 1 : 0; z.x = q[JHIP].x; z.y = q[JHIP].y; if (all) { const a = q[JNECK]; if (!g.pool && z.dt > .55 && (a.on || q[JHIP].on)) { g.pool = 1; const p = z.headGone ? q[JCROWN] : lerpP(q[JNECK], q[JHIP], Math.random()); poolAt(p.x, p.y, z.headGone ? 1.2 : 1, g.on); } } else if (!g.pool && z.dt > .4 && q[JHIP].on) { g.pool = 1; poolAt(q[JHIP].x, q[JHIP].y, 1.3, g.on); }
}
const lerpP = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }), low2 = g => g.only === JMINE.lower, poolAt = (x, y, k, s) => { if (s) { const u = (x - s.x0) * s.d; if (u > 0 && u < s.L) { for (let i = -2; i < 4; i++) { const X = s.x0 + (Math.floor(u / 10) + (s.up ? i : -i)) * 10 * s.d, a = Math.min(X, X + 10 * s.d); if ((X - s.x0) * s.d >= 0 && (X - s.x0) * s.d < s.L) stain(redA(.8), a + rand(0, 2), stairY(s, a + 5), rand(4, 8) * k, 1.5); } return; } const Y = stairY(s, x); G.pools.push({ x, y: Y, r: 2, max: rand(8, 13) * k }); return; } let t = y; for (let i = 0; i < 12 && !tile(x, t); i++) t += 2; if (tile(x, t)) G.pools.push({ x, y: Math.floor(t / TS) * TS, r: 2, max: rand(12, 24) * k }); };
function footPic(z, k, far) { const n = far ? 'fb' : 'ff', m = z.fp = z.fp || {}; return m[n] || (m[n] = (() => { const g = mk(12, 8); drawFoot(g, [4, 4], k.pant && !k.bare ? bootOf(z, far) : undefined, far ? [k.sk[1], k.sk[2], k.sk[2]] : k.sk); return g.canvas; })()); }
function lieFoot(c, z, k, b, e, part, far) { if (z.cut[part]) return; c.save(); c.translate(hq(e[0]), hq(e[1])); let r = Math.atan2(e[1] - b[1], e[0] - b[0]) - 1.5708; if (Math.sin(r) > .15) r += Math.min(1, (Math.sin(r) - .15) * 2) * 1.5708; c.rotate(r); const im = footPic(z, k, far); c.drawImage(im, -4, -4, im.width / HD, im.height / HD); c.restore(); } // 정강이를 따라 도는 발. 바닥을 뚫지 않게 발끝을 편다
const RAGY = 18;
function drawRag(c, z) { // 원점은 엉덩이에서 RAGY만큼 아래. 오른쪽을 보는 것으로 그리고 찍을 때 뒤집는다
  const k = lookOf(z), g = z.rag, o = g.q[JHIP], f = z.face, at = i => [(g.q[i].x - o.x) * f, g.q[i].y - o.y - RAGY], { sk, top, pant, sl } = k, dim = a => a && [a[1], a[2], a[2]], up = z.half !== 'lower', low = z.half !== 'upper', H = at(JHIP), N = at(JNECK), cloth = sl ? top.c : null, rot = Math.atan2(N[0] - H[0], H[1] - N[1]), flat = Math.abs(Math.sin(rot));
  const leg = (kn, ft, part, far) => { const b = at(kn), e = at(ft); zlimb(c, z, part, [H[0], H[1] + .5], b, e, far ? 4 : 4.4, far ? 3 : 3.3, far ? dim(sk) : sk, far ? dim(pant) : pant, 1.84, null); lieFoot(c, z, k, b, e, part, far); };
  const arm = (el, hd, part, far) => { const b = at(el), e = at(hd), s = lerp2(N, H, .13), q = far ? dim(sk) : sk; zlimb(c, z, part, s, b, e, far ? 2.8 : 3.4, far ? 2.2 : 2.6, q, far ? dim(cloth) : cloth, sl, null, top.p); zhand(c, z, part, e, q, b); };
  const gutLine = () => { if (!g.gut) return; const p = [H, ...g.gut.map(q => [(q.x - o.x) * f, q.y - o.y - RAGY])], s = []; for (let u = 0; u < 7; u += .12) { const i = u | 0, a = p[i], b = p[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = Math.sin(u * 2.9 + z.seed) * 1.7, m = lerp2(a, b, u - i); s.push([m[0] - (b[1] - a[1]) / d * w, m[1] - Math.abs((b[0] - a[0]) / d) * (w + 1.2), u]); } for (const [x, y] of s) R(c, GORE.dark, x - .8, y - .5, 2, 2); for (const [x, y, u] of s) { R(c, Math.sin(u * 9) > .6 ? GORE.gut2 : '#9a5254', x - .5, y - .5, 1.5, 1.5); if (Math.sin(u * 9) < .2) R(c, '#cf9a94', x - .5, y - .5, .5, .5); } }; // 구불구불한 창자
  if (low) leg(JKB, JFB, 'legB', 1); if (up) arm(JEB, JHB, 'armB', 1); if (low) leg(JKF, JFF, 'legF', 0);
  if (!up) { const a = lerp2(at(JKF), at(JKB), .5), d = Math.hypot(a[0] - H[0], a[1] - H[1]) || 1, ux = (a[0] - H[0]) / d, uy = (a[1] - H[1]) / d; seg(c, pant || top.c, [H[0] - ux * 2, H[1] - uy * 2], [H[0] + ux * 2.4, H[1] + uy * 2.4], 7.6, 7); stump(c, H[0] - ux * 2, H[1] - uy * 2, Math.atan2(-uy, -ux), 7.6, sk, z.seed + 6); for (let i = 0; i < 3; i++) R(c, GORE.bone, H[0] - ux * (3 + i * 1.5) - .5, H[1] - uy * (3 + i * 1.5) - .5, 1.5, 1); gutLine(); return; }
  if (!low) { gutLine(); const d = Math.atan2(H[1] - N[1], H[0] - N[0]); stump(c, H[0], H[1], d, 8, sk, z.seed + 6); }
  const hd = at(JCROWN), hr = Math.atan2(hd[0] - N[0], N[1] - hd[1]); putNeck(c, z, k, N[0], N[1] + .4, hr, null); putBody(c, z, k, H[0], H[1], rot, 1, 1 - flat * .2, low ? 28 : 13); if (low) gutLine();
  putHead(c, z, k, N[0], N[1] + .4, z.headGone ? .8 : .7, hr); arm(JEF, JHF, 'armF', 0);
}
function drawCorpse(c, z, last) { const n = Math.floor(z.dt * 30) + '/' + z.wounds.length; if (last || z.ragK !== n && !(z.rag.still > 3 && z.spr)) { z.ragK = n; z.spr = bake(z.spr, t => drawRag(t, z)); } stamp(c, z.spr, z.rag.q[JHIP].x, z.rag.q[JHIP].y + RAGY, z.face, 0); }

function gore(dt) { // 시체, 조각, 피 웅덩이. 멈춘 것은 배경에 그려 넣어 끝까지 남긴다
  for (const z of [...G.corpses]) {
    z.dt += dt; stepRag(z, dt); const g = z.rag; spurt(z, dt, p => { const [i, j] = { neck: [JCROWN, JNECK], armF: [JEF, JNECK], armB: [JEB, JNECK], legF: [JKF, JHIP], legB: [JKB, JHIP] }[p], a = g.q[i], b = g.q[j]; return [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.atan2(a.y - b.y, a.x - b.x)]; });
    if (z.y > G.H + 60) G.corpses.splice(G.corpses.indexOf(z), 1); else if (z.dt > 1.2 && (g.still > 14 && !(g.twitch > 0) || z.dt > 4)) { drawCorpse(decal(z.x, z.y), z, true); G.corpses.splice(G.corpses.indexOf(z), 1); }
  }
  for (const z of G.z) spurt(z, dt, p => { const arm = p[0] === 'a'; return [z.x + z.face * (arm ? 4 : z.crawl ? -10 : 0), z.y - (z.crawl ? 4 : arm ? 20 : 7), arm ? z.face > 0 ? -.4 : 3.54 : z.crawl ? z.face > 0 ? 3.4 : -.3 : 1.2]; });
  for (const q of [...G.gibs]) {
    const soft = q.kind === 'cloth'; q.t += dt; q.vy += (soft ? 210 : 760) * dt; if (soft) { q.vx *= .97; q.vy = Math.min(46, q.vy); q.x += Math.sin(q.t * 9) * .4; } q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.vr * dt; if (!soft && q.t < 1 && Math.random() < .35) part(q.x, q.y, q.vx * .2, 0, .5, '#7d1318', pickOf([.5, 1]), 400, true);
    const sy = q.on && (q.x - q.on.x0) * q.on.d < q.on.R ? stairY(q.on, q.x) : 0; if (q.vy > 0 && (sy ? q.y + 2 > sy : tile(q.x, q.y + 2))) { q.y = (sy || Math.floor((q.y + 2) / TS) * TS) - 2; if (!soft) stain('#5a0d12', q.x - 3, q.y + 2, rand(3, 8), 1); if (q.vy > 90) { Snd.chunk(q.x); if (q.kind !== 'bone' && q.kind !== 'teeth') splash(q.x, q.y, Math.sign(q.vx) || 1, .12); q.vy *= -.32; q.vx *= .55; q.vr *= .5; } else { const top = q.kind === 'head', img = decal(q.x, q.y); img.save(); img.translate(q.x, q.y - (top ? 2.5 : 0)); img.rotate((top ? Math.sign(q.vr) * 1.45 : Math.round(q.r / 3.1416) * 3.1416) + rand(-.15, .15)); blit(img, q.img, -20, -20); img.restore(); G.gibs.splice(G.gibs.indexOf(q), 1); } }
    else if (q.y > G.H + 40 || solid(q.x, q.y) && q.t > 3) G.gibs.splice(G.gibs.indexOf(q), 1);
  }
  for (const q of G.pools) { const o = q.r; q.r = Math.min(q.max, q.r + dt * 9); if (q.r > o) { const s = q.r / q.max; stain('#3d080c', q.x - q.r, q.y, q.r * 2, 1.5); stain('#6b1015', q.x - q.r * .85, q.y, q.r * 1.7, 1); stain('#b3323a', q.x - q.r * .4, q.y, q.r * .5, .5); if (Math.random() < .08) stain('#5a0d12', q.x + rand(-1, 1) * q.r, q.y + 1.5, .5, rand(1, 7) * s); } } G.pools = G.pools.filter(q => q.r < q.max);
  for (const q of G.drips) { const h = Math.min(q.l, q.v * dt); stain(q.m ? 'rgba(98,14,20,.6)' : 'rgba(98,14,20,.85)', q.x, q.y, q.m ? 1.5 : .5, h + .5); q.y += h; q.l -= h; if (q.l <= 0) { if (q.m) { stain('#3d080c', q.x - .5, q.y, 2.5, 2); stain(q.m, q.x, q.y, 1.5, 1.5); } else stain('rgba(98,14,20,.9)', q.x - .5, q.y, 1.5, 1.5); } } G.drips = G.drips.filter(q => q.l > 0);
}
