// 좀비의 붙잡고 물기, 그리고 플레이어의 감염
// 공격이 닿는 순간 드물게 할퀴는 대신 붙잡는다(seize) → 정해진 시간 안에 V로 밀쳐 내지 않으면 물린다 → 물리면 절반은 감염된다 → 치료하지 않으면 숨지고 좀비로 일어난다
const Grab = (() => {
  const ODDS = .1, REST = 12, HOLDT = { walker: 1.5, strider: 1.25, runner: 1 }, GAP = 18; // ODDS: 공격이 붙잡기가 될 확률, REST: 한 번 붙잡힌 뒤 다시 붙잡히지 않는 초, HOLDT: 물리기까지의 초, GAP: 붙잡은 좀비와의 거리
  const BITTEN = 20, INFECT = .5, SICK = 180; // BITTEN: 물렸을 때의 피해, INFECT: 물렸을 때 감염될 확률, SICK: 감염된 뒤 숨지기까지의 초
  const on = () => !!(G && G.grab), sick = () => !!(G && G.p.inf > 0), worse = () => sick() ? clamp(1 - G.p.inf / SICK, 0, 1) : 0, regen = () => sick() ? .8 - .4 * worse() : 1; // regen: 감염되면 스태미나가 느리게 찬다
  const able = z => !z.crawl && !z.bound && !z.tie && !(z.cut.armF && z.cut.armB) && !(z.cut.legF || z.cut.legB);
  function seize(z, sure) { // 공격이 닿았다. 붙잡았으면 참을 돌려주고, 이번 공격의 피해는 없다
    const p = G.p; if (Sim.on || Intro.on || G.st.id === 'range' || G.grab || p.inv > 0 || p.stair || z.stair || !p.ground || p.shove > 0 || !able(z) || !sure && (G.t < (G.grabOk || 0) || Math.random() > ODDS)) return false;
    const s = Math.sign(z.x - p.x) || p.face, T = HOLDT[z.kind]; G.grab = { z, s, t: 0, T }; z.windup = 0; cur().stow(); keys.KeyR = keys.KeyQ = false; G.qT = G.rT = 9; G.tube = false; p.point = p.hip = 0; if (G.raid) G.raid.tie = G.raid.use = null; if (G.gear) G.gear.t = 0;
    G.shake = 5; Snd.cloth(); Snd.voice(z, 'attack'); return true;
  }
  function let_() { G.grabOk = G.t + REST; G.grab = null; }
  const how = () => G.raid ? '의료 가방으로 치료하거나 작전을 마쳐야 한다' : G.def ? Camp.on ? '방어를 끝내야 치료받을 수 있다' : '단계를 넘겨 종합 치료 세트를 사야 한다' : '보급 상자를 찾아야 한다';
  function tick(dt) { // 플레이어의 움직임보다 먼저 흐른다
    const p = G.p; if (sick()) { const o = p.inf; p.inf -= dt; if (p.inf <= 0) { p.inf = 0; return downed(-p.face, true); } for (const k of [60, 30, 10]) if (o > k && p.inf <= k) { say(`감염이 퍼진다. ${k}초 안에 치료하지 않으면 죽는다`); p.hurt = Math.max(p.hurt, .5); } }
    const q = G.grab; if (!q) return; const z = q.z; if (!G.z.includes(z) || z.hp <= 0 || !able(z) || p.stair) return let_(); // 동료가 쏘아 죽이거나 팔을 끊으면 풀려난다
    q.t += dt; mouse.l = mouse.lp = false; p.face = q.s; p.aim = q.s > 0 ? 0 : Math.PI; p.vx = 0; p.vy = Math.max(0, p.vy); p.sprint = false; if (q.t < q.T) return;
    let_(); z.lunge = .18; z.cd = 1.1; p.inv = 0; Snd.bite(z.x); burst(p.x + q.s * 7, p.y - 21, -q.s, 14, .7); mist(p.x + q.s * 7, p.y - 21, -q.s, 4); const was = sick(), ill = was || Math.random() < INFECT; if (ill && !was) p.inf = SICK; if (G.raid) Raid.log(ill && !was ? '좀비에게 물려 감염되었다' : '좀비에게 물렸다', '#ff8b7a');
    hurt(BITTEN, -q.s); if (game.mode !== 'play') return; say(was ? '또 물렸다!' : ill ? `물렸다! 감염되었다. ${SICK / 60}분 안에 ${how()}` : '물렸다! 다행히 감염되지는 않았다'); G.msgT = 4;
  }
  function pull(z, dt) { // 붙잡은 좀비의 한 프레임. zombie()가 대신 부른다
    const q = G.grab; if (!q || q.z !== z) return false; const p = G.p; z.x += (p.x + q.s * GAP - z.x) * Math.min(1, dt * 18); z.y = p.y; z.vx = z.vy = 0; z.face = -q.s; z.awake = true; z.hunt = z.lock = 8; z.cd = 1; z.stun = 0; z.windup = 0; z.lunge = .1; z.moving = false; z.flash -= dt; z.pushed = 0;
    z.jolt = Math.sin(q.t * 22) * 3; z.wa = (z.wa || 0) + (5 - (z.wa || 0)) * Math.min(1, dt * 20); z.lv = (z.lv ?? 2) + (2 + 4 * q.t / q.T - (z.lv ?? 2)) * Math.min(1, dt * 12); if (q.t % .45 < dt) { Snd.cloth(); G.shake = Math.max(G.shake, 2); } if (q.t % .8 < dt) Snd.voice(z, 'snarl'); return true;
  }
  function key(code) { // 붙잡힌 동안의 입력. 참이면 평소의 조작으로 넘기지 않는다
    if (!on() || ['Escape', 'KeyP', 'KeyH'].includes(code)) return false; if (code !== 'KeyV') return true; const p = G.p, { z, s } = G.grab; let_(); p.face = s; z.lunge = 0; z.cd = .6; z.stun = .25;
    if (Gear.out()) { p.up = Math.max(0, p.up - SHOVE); p.upWait = .6; G.shoved = true; z.vx = s * PUSH * (z.fat ? FAT.push : 1); z.vy = -60; z.stun = .75; z.pushed = .45; z.wa = 7; Snd.bash(p.x + s * 12); G.shake = 3; return true; } // 특수 장비를 들고 있으면 그대로 떠민다
    p.up = Math.max(p.up, SHOVE); p.shove = p.shoveCd = 0; shove(); return true; // 팔에 힘이 빠졌어도 떼어 낼 수는 있다
  }
  function cure() { if (!sick()) return false; G.p.inf = 0; return true; }
  function mark(c) { // 머리 위의 안내와 남은 시간
    const q = G.grab, p = G.p; if (!q) return; const k = clamp(1 - q.t / q.T, 0, 1); T(c, 'V  밀쳐 낸다!', p.x, p.y - 54 + Math.sin(game.time * 16), '#ff8b7a', 11, 'center'); R(c, 'rgba(14,16,24,.9)', p.x - 23, p.y - 50, 46, 4); R(c, k < .4 ? '#ff6b5a' : '#ffcf6b', p.x - 22, p.y - 49, 44 * k, 2);
  }
  const clock = () => { const s = Math.ceil(G.p.inf); return `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}`; };
  return { on, seize, tick, pull, key, cure, mark, sick, worse, regen, clock, pose: () => on() ? .84 + Math.sin(G.grab.t * 30) * .02 : 0, SICK };
})();
