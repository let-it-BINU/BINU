// 숨어 있다가 튀어나오는 좀비: 아파트 같은 집의 옷장, 병원의 침대 밑. 드물게 나온다
// 방을 그릴 때 옷장과 침대가 자기 자리를 b.hides에 남긴다. 숨어 있는 동안은 G.z가 아니라 G.hid에 있어 아무도 겨누거나 알아보지 못한다
const Hide = (() => {
  const ODDS = { closet: .05, bed: .035 }, MOST = 2, TIME = { closet: .72, bed: 1 }; // 한 자리에 숨어 있을 확률, 한 판에 나오는 최대 수, 튀어나오는 데 걸리는 초
  let force = 0; // 확인용 장면에서 반드시 숨기는 수
  function begin(dress) {
    G.hid = []; G.shutters = []; const l = (G.b.hides || []).filter(h => h.x > 520).sort(() => Math.random() - .5); let n = 0;
    for (const h of l) { if (n >= (force || MOST)) break; if (!force && Math.random() > ODDS[h.k]) continue; put(h, dress); n++; } force = 0;
  }
  function put(h, dress) {
    const z = addZ(pickOf(['walker', 'strider', 'runner']), h.x, h.y); if (dress) dress(z); Object.assign(z, { cut: {}, crawl: false, born: false, fall: 0, h: 34, hp: ZST[z.kind].hp, max: ZST[z.kind].hp, ground: true, spot: h }); G.z.splice(G.z.indexOf(z), 1); G.hid.push(z); h.z = z; h.near = 0; h.knock = rand(1, 4); return z;
  }
  function spring(z, to) { // 튀어나온다. to: 덮칠 쪽
    const h = z.spot, i = G.hid.indexOf(z); if (i < 0) return; G.hid.splice(i, 1); z.hid = { k: h.k, t: 0 }; z.x = h.x; z.y = h.y; z.face = Math.sign(to - h.x) || 1; z.awake = true; z.hunt = 10; z.lock = 8; z.vis = 1; z.sprK = ''; G.z.push(z);
    if (h.k === 'closet') { G.shutters.push({ h, t: 0 }); Snd.smash(h.x); Snd.wood(h.x); for (let n = 0; n < 12; n++) part(h.x + rand(-16, 16), h.y - rand(10, 60), rand(-70, 70), rand(-60, 20), rand(.3, .8), pickOf(['#cabba2', '#8b7c66', '#6c604e']), 1, 260); G.shake = Math.max(G.shake, 3); }
    else { z.crawl = true; z.h = 14; Snd.cloth(); Snd.thud(h.x); } Snd.voice(z, 'attack'); G.sprung = (G.sprung || 0) + 1;
  }
  function tick(dt) {
    if (!G.hid) return; const p = G.p; for (const s of G.shutters) s.t += dt;
    for (const z of [...G.hid]) { const h = z.spot, near = q => !q.stair && Math.abs(q.y - h.y) < 12 ? Math.abs(q.x - h.x) : 1e9, d = near(p), who = d < 58 ? p : (G.raid ? G.raid.squad : []).find(m => near(m) < 24);
      if (G.raid && G.raid.all || h.wake !== undefined && (h.wake -= dt) <= 0) { spring(z, p.x); continue; } // 모든 방을 수색하고 나면 스스로 나온다
      if (who) { h.near += dt; if (near(who) < 26 || h.near > 1.1) { spring(z, who.x); continue; } } else h.near = 0;
      if (d < 170 && (h.knock -= dt) < 0) { h.knock = rand(2.5, 6); h.jig = .3; h.k === 'closet' ? Snd.wood(h.x) : Snd.cloth(); } h.jig = Math.max(0, (h.jig || 0) - dt); } // 가까이 가면 가끔 덜컹거린다
  }
  function rouse(x, y, lv) { if (lv > 2 && G.hid) for (const z of G.hid) { const h = z.spot; if (Math.abs(h.y - y) < 12 && Math.abs(h.x - x) < 120 && h.wake === undefined && Math.random() < .5) h.wake = rand(.3, 1.6); } } // 가까운 총소리에 뛰쳐나오기도 한다
  function step(z, dt) {
    const s = z.hid, T = TIME[s.k], o = s.t; for (const k of ['flash', 'cd', 'stun']) z[k] = (z[k] || 0) - dt; s.t += dt * (z.stun > 0 ? .4 : 1); z.moving = true; z.phase += dt * 9; const k = s.t / T, h = z.spot;
    if (s.k === 'closet') { if (k > .25) { const nx = z.x + z.face * 62 * dt; if (!solid(nx + z.face * 6, z.y - 20)) z.x = nx; } z.lv = 7; z.wa = -4; if (k >= 1) { z.hid = null; z.lift = 0; z.sprK = ''; z.cd = 0; z.lunge = 0; } return; }
    const nx = z.x + z.face * 58 * dt; if (!solid(nx + z.face * 6, z.y - 8)) z.x = nx; if (Math.floor(o * 5) !== Math.floor(s.t * 5)) Snd.cloth(); if (k < 1) return; z.hid = null; z.sprK = ''; if (z.cut.legF || z.cut.legB) return; // 다리를 잃었으면 그대로 기어온다
    z.crawl = false; z.h = 34; z.lv = 2; z.wa = 0; z.jolt = 0; z.moving = false; z.spr = bake(z.spr, t => drawZombie(t, z, game.time)); const to = bonesOf(z.pose); z.pose = boneDown(PUSHUP); z.lie = { near: 0, sly: false, tw: 9, t: 0, dur: GETUP[z.kind] * .55, from: PUSHUP, mid: PUSHUP, to, cry: true }; h.out = true;
  }
  function draw(c, z) { // 옷장 안에서는 문틀에, 침대 밑에서는 침대에 가려진다
    const s = z.hid, k = s.t / TIME[s.k], h = z.spot, f = Math.floor(game.time * 20) + '/' + z.wounds.length; if (z.sprK !== f) { z.sprK = f; z.spr = bake(z.spr, t => drawZombie(t, z, game.time)); }
    c.save(); c.beginPath(); if (s.k === 'closet') { if (k < .4) c.rect(h.x - 21, h.y - 66, 42, 60); else c.rect(z.x - 60, h.y - 80, 120, 90); } else { c.rect(h.x - 300, h.y - 50, 300 - 38, 60); c.rect(h.x + 38, h.y - 50, 300, 60); c.rect(h.x - 38, h.y - 9, 76, 12); } c.clip(); stamp(c, z.spr, z.x, z.y - (s.k === 'closet' ? 7 * (1 - clamp((k - .3) / .5, 0, 1)) : 0), z.face, 0, z.flash > 0); c.restore();
  }
  function props(c) { // 숨은 자리의 낌새와 열린 옷장
    if (!G.hid) return; for (const z of G.hid) { const h = z.spot, j = h.jig > 0 ? rand(-1, 1) : 0; if (h.k === 'closet') { R(c, '#0a0807', h.x + 6.4 + j * .5, h.y - 63, 1.5, 55); if (Math.sin(game.time * 1.7 + h.x) > -.6) R(c, 'rgba(255,226,120,.75)', h.x + 6.6, h.y - 37, .7, .7); } else { for (let i = 0; i < 4; i++) R(c, i % 2 ? '#a3917f' : '#c9b8a2', h.x + 20 + i * 1.3 + j, h.y - 1.6, 1, 1.6); R(c, '#96836f', h.x + 19.5 + j, h.y - 3.2, 5.6, 1.8); R(c, '#5c1216', h.x + 21, h.y - 2.6, 2, .8); } } // 문틈의 어둠과 눈빛, 침대 밑으로 삐져나온 손
    for (const s of G.shutters) { const { x, y } = s.h, k = ease(clamp(s.t / .13, 0, 1)), X = x - 22, Y = y - 6, w = 13 * (1 - k) + 3; R(c, '#0b0908', X + 1, Y - 58, 42, 55); V(c, ['#17120f', '#2c241e'], X + 2, Y - 57, 40, 53); R(c, '#8a8478', X + 2, Y - 53, 40, .7); ['#8c4a4a', '#46587c', '#c8b890', '#3c5a48', '#6a5a7a'].forEach((q, i) => { const u = X + 3.5 + (i > 2 ? i * 7.4 + 3 : i * 3.4); P(c, [q, '#241c1a'], [[u, Y - 52], [u + 3, Y - 52], [u + 4, Y - 26 - i % 3 * 5], [u - .6, Y - 26 - i % 2 * 6]]); }); for (let i = 0; i < 6; i++) L(c, '#5c1216', X + 12 + i * 2.6, Y - 34 + i % 3 * 5, X + 13 + i * 2.7, Y - 20 + i % 4 * 4, .7); // 안쪽에 긁은 핏자국
      for (const [a, d] of [[X + 1, -1], [X + 43, 1]]) { const e = a + d * 9 * k; P(c, '#1a1512', [[a - .6, Y - 59], [e + d, Y - 57 + 3 * k], [e + d, Y - 1 + 3 * k], [a - .6, Y - 2]]); P(c, ['#cabba2', '#a19178', '#7d6f5a'], [[a, Y - 58], [e, Y - 56 + 3 * k], [e, Y - 2 + 3 * k], [a, Y - 3]]); R(c, '#6a5a44', e - d * 2, Y - 31, 1, 5); } }
  }
  return { begin, tick, step, draw, props, rouse, spring, demand: n => { force = n; } };
})();
