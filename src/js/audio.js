// 소리 재생: 언제, 어디서, 얼마나 크게 낼지 정한다. 소리 자체는 synth.js가 만든다
// 흐름: 총, 작동음, 주변 소리, 좀비, 배경 → 장소별 잔향 → 리미터 → 스피커
const Snd = (() => {
  const VOL = .8, BANK = {}, IMP = {}, last = {}, lastAt = {}, S = {}; let strides = 0;
  let ac, muted = false, bus = null, ear = 0, theme = 'range', amb = null, active = 0, tick = 0, oneAt = 6, breathAt = 0, heartAt = 0, breathN = 0;
  const VOLS = { all: 1, gun: 1, mech: 1, world: 1, zom: 1, amb: 1, ui: 1, inside: 1 }, lev = k => VOLS[k] ** 1.5; // 설정 화면에서 고른 크기. 귀에 고르게 들리도록 굽힌다
  const FLOOR = { range: 'hard', hospital: 'tile', roof: 'wet', gate: 'grit', apt: 'hard' }, floor = () => Rain.ear > .5 ? 'wet' : FLOOR[theme];
  const clampN = (v, a, b) => Math.max(a, Math.min(b, v)), rr = (a, b) => a + Math.random() * (b - a);

  // ---------- 소리 만들기 (백그라운드) ----------
  const buf = (chs, sr) => { const b = new AudioBuffer({ length: chs[0].length, sampleRate: sr, numberOfChannels: chs.length }); chs.forEach((c, i) => b.copyToChannel(c, i)); return b; };
  function jobs() { // 자주 쓰는 소리의 첫 번째 변주부터 만든다
    const a = []; for (const id in Synth.SPACE) a.push([-1, 'imp', id]); for (const n in Synth.LIST) for (let i = 0; i < Synth.LIST[n].n; i++) a.push([i + (Synth.LIST[n].late ? 1.5 : 0) + (n.startsWith('bed.') ? -1 : 0), n, i]); return a.sort((p, q) => p[0] - q[0]).map(j => [j[1], j[2]]);
  }
  function got(n, i, d) { if (n === 'imp') { IMP[i] = buf(d, Synth.SR); if (bus && i === theme) bus.verb.buffer = IMP[i]; } else (BANK[n] = BANK[n] || []).push(buf([d], Synth.SR)); S.ready = ++S.made >= S.total; }
  function prepare() {
    if (typeof AudioBuffer === 'undefined') return; const list = jobs(); S.made = 0; S.total = list.length;
    const slow = from => { let k = from; const go = () => { const t = performance.now(); while (k < list.length && performance.now() - t < 6) { const [n, i] = list[k++]; got(n, i, n === 'imp' ? Synth.impulse(i) : Synth.render(n, i)); } if (k < list.length) setTimeout(go, 12); }; go(); }; // 일꾼을 쓸 수 없으면 틈틈이 만든다
    try {
      const url = URL.createObjectURL(new Blob([synthMake.toString(), ';const Y=synthMake();onmessage=e=>{for(const [n,i] of e.data){const d=n==="imp"?Y.impulse(i):Y.render(n,i);postMessage([n,i,d],n==="imp"?d.map(c=>c.buffer):[d.buffer])}close()}'], { type: 'text/javascript;charset=utf-8' })), w = new Worker(url);
      w.onmessage = e => got(...e.data); w.onerror = () => { w.terminate(); slow(S.made); }; w.postMessage(list);
    } catch { slow(0); }
  }

  // ---------- 믹서 ----------
  function start() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC({ sampleRate: Synth.SR, latencyHint: 'interactive' }); bus = mixer(ac); bus.out.gain.value = muted ? 0 : VOL * VOLS.all ** 1.5; if (IMP[theme]) bus.verb.buffer = IMP[theme];
  }
  function mixer(c) {
    const G = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
    const clip = c.createWaveShaper(), n = 4097, cu = new Float32Array(n); for (let i = 0; i < n; i++) { const x = (i / (n - 1) * 2 - 1) * 4, a = Math.abs(x); cu[i] = Math.sign(x) * (a < .7 ? a : .7 + .28 * Math.tanh((a - .7) / .28)); } clip.curve = cu; clip.connect(c.destination); // 아무리 겹쳐도 깨지지 않게 마지막에 부드럽게 눌러 준다
    const pre = G(.25, clip), out = G(VOL, pre), comp = c.createDynamicsCompressor(); comp.threshold.value = -9; comp.knee.value = 6; comp.ratio.value = 8; comp.attack.value = .002; comp.release.value = .14; comp.connect(out);
    const deaf = c.createBiquadFilter(); deaf.type = 'lowpass'; deaf.frequency.value = 20000; deaf.Q.value = .5; deaf.connect(comp); // 폭발에 귀가 먹먹해질 때 쓰는 필터
    const verb = c.createConvolver(); verb.normalize = false; const back = G(1, deaf); verb.connect(back); const send = G(1, verb);
    const b = { out, deaf, send, verb, vol: {} }; const lane = (k, v, to) => { b.vol[k] = G(lev(k), to); b[k] = G(v, b.vol[k]); }; lane('inside', 1, comp); for (const [k, v] of [['gun', 1], ['mech', 1], ['world', 1], ['zom', 1], ['amb', 1], ['ui', 1]]) lane(k, v, k === 'ui' ? comp : deaf); return b; // 갈래마다 크기를 정하는 마디(vol)가 따로 있어, 총성에 배경이 묻히는 것과 겹치지 않는다
  }
  // ---------- 한 번 나는 소리 ----------
  // g: 크기, rate: 빠르기(음높이), rev: 잔향으로 보내는 양, x: 나는 곳, to: 갈래, wait: 늦게 낼 시간, gap: 같은 소리가 다시 나기까지의 최소 간격
  function play(name, { g = 1, rate = 1, vary = .04, rev = .15, x = null, to = 'world', wait = 0, gap = 0, lp = 0, far = 300, must = false } = {}) { rev *= lev(to); if (!VOLS[to]) return null; if (S.gate < 1 && to !== 'ui' && to !== 'amb') { if (S.gate <= 0) return null; g *= S.gate; }
    const b = BANK[name]; if (!ac || ac.state !== 'running' || !b || muted) return null; const now = ac.currentTime; if (gap && now - (lastAt[name] ?? -9) < gap) return null; if (active > 44 && !must) return null;
    let pan = 0, cut = lp || 20000; if (x !== null) { const dx = x - ear, d = Math.abs(dx); g *= 1 / (1 + (d / far * 1.6) ** 1.7); pan = clampN(dx / 380, -.85, .85); cut = Math.min(cut, 1100 + 18000 * Math.exp(-d / 190)); rev *= 1 + d / 220; } if (g < .004) return null; // 멀수록 작고, 먹먹하고, 울림이 많다
    lastAt[name] = now; let i = Math.random() * b.length | 0; if (b.length > 1 && i === last[name]) i = (i + 1) % b.length; last[name] = i; // 같은 소리가 두 번 이어지지 않게 한다
    const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = b[i]; s.playbackRate.value = rate * (1 + rr(-vary, vary)); v.gain.value = g * rr(.92, 1.06); let n = s; if (cut < 15000) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = .4; n.connect(f); n = f; } n.connect(v); n = v;
    if (pan) { const p = ac.createStereoPanner(); p.pan.value = pan; n.connect(p); n = p; } n.connect(bus[to]); if (rev > 0) { const r = ac.createGain(); r.gain.value = rev; n.connect(r); r.connect(bus.send); }
    active++; s.onended = () => { active--; n.disconnect(); }; s.start(now + wait); return { stop(f = .05) { try { const t = ac.currentTime; v.gain.cancelScheduledValues(t); v.gain.setValueAtTime(v.gain.value, t); v.gain.linearRampToValueAtTime(0, t + f); s.stop(t + f + .01); } catch { /* 이미 끝났다 */ } } };
  }
  const mech = (n0, g, o) => { const to = GUNS[n0.slice(n0.indexOf('.') + 1)]?.like, name = to ? n0.slice(0, n0.indexOf('.') + 1) + to[0] : n0, rt = to ? to[2] || 1 : 1; return play(/^(slap|lock)\.mp5$/.test(name) ? name : /\.m10$/.test(name) && !Synth.LIST[name] ? name.replace('.m10', '.pistol') : /\.m45$/.test(name) && !Synth.LIST[name] ? name.replace('.m45', '.pistol') : Synth.LIST[name] ? name : name.replace(/\.(mcx|m7|mp5|mp9|apc9|g28|mk14|ak74|ks12|m249)$/, '.rifle'), { g, to: 'mech', rev: .1, vary: .03, must: true, rate: /^(pull|back|fwd|lock|check)\.m1014$/.test(name) ? .84 : /\.mp5$/.test(name) && !/^(slap|lock)/.test(name) ? 1.13 : /\.mp9$/.test(name) ? 1.2 : /\.apc9$/.test(name) ? 1.16 : /\.mk14$/.test(name) ? .88 : /\.(g28|m7)$/.test(name) ? .92 : /\.m45$/.test(name) ? .87 : /\.(ak74|ks12)$/.test(name) && !/^bump/.test(name) ? /ks12/.test(name) ? .86 : .93 : /\.m249$/.test(name) && !Synth.LIST[name] ? .86 : 1, ...(rt === 1 ? {} : { rate: rt }), ...o }); }, ramp = (p, v, k, at = 0) => p.setTargetAtTime(v, ac.currentTime + at, k);
  function duck(k, hold) { if (!ac) return; const p = bus.amb.gain, t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(k, t, .008); p.setTargetAtTime(1, t + hold, .5); } // 총성 직후에는 배경 소음이 묻혔다가 돌아온다
  function deafen(k, sec) { if (!ac) return; const p = bus.deaf.frequency, t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(k, t, .01); p.setTargetAtTime(20000, t + sec * .4, sec * .3); }

  const clinks = [], CASES = { '9mm': ['c9', 1], '.45': ['c9', .84], '.38': ['c9', .92], '5.56': ['c5', 1], '5.45': ['c5', 1.06], '7.62': ['c7', 1], '7.62x39': ['c5', .92], '6.8': ['c7', 1.05], '12.7': ['c50', 1], '12ga': ['hull', 1], link: ['link', 1] }; // 구경마다 [synth.js의 CASE, 빠르기]. .45는 9mm보다 굵고 .38은 길어 조금 낮다
  // ---------- 총 ----------
  const SHOTREV = { m7: .66, m249: .56, ak74: .56, mk14: .68, g28: .66, m10: .55, m45: .54, pistol: .5, mp5: .5, mp9: .5, apc9: .5, rifle: .55, mcx: .55, shotgun: .8, m1014: .8, ks12: .8 };
  Object.assign(S, {
    shot(t0, quiet) { const lk = GUNS[t0].like, t = lk ? lk[0] : t0, rate = lk ? lk[1] : 1; if (quiet) { play('quiet.' + t, { g: { m7: .57, m249: .5, ak74: .5, mk14: .57, g28: .56, pistol: .44, m45: .47, mp5: .44, mp9: .44, apc9: .44, rifle: .5, mcx: .5, shotgun: .62, m1014: .62, ks12: .62 }[t], to: 'gun', vary: .03, rev: SHOTREV[t] * .4, rate, must: true }); return duck(.75, .08); } const near = ac ? ac.currentTime - (lastAt['shot.' + t] ?? -9) : 9; play('shot.' + t, { g: { m7: .96, m249: .87, ak74: .88, mk14: .97, g28: .96, m10: .84, m45: .87, pistol: .8, mp5: .8, mp9: .8, apc9: .8, rifle: .86, mcx: .88, shotgun: 1, m1014: 1, ks12: 1 }[t], to: 'gun', vary: .025, rev: SHOTREV[t] * (near < .16 ? .6 : 1), rate, must: true }); duck(t === 'shotgun' || t === 'm1014' || t === 'ks12' ? .25 : t === 'mk14' ? .3 : .4, .18); }, // 연사 중에는 울림이 뭉치지 않게 줄인다
    pull(t) { mech('pull.' + t, .5); }, back(t) { mech('back.' + t, .55); }, fwd(t, dur = 0) { mech('fwd.' + t, .62, { wait: Math.max(0, dur - (t === 'shotgun' ? .048 : .015)) }); }, lock(t) { mech('lock.' + t, .55); }, stuck(t) { mech('stuck.' + t, .55); }, check(t) { mech('check.' + t, .5); },
    rev(e) { mech(e + '.m10', { cocked: .5, decock: .4, squeeze: .42, cylOpen: .6, cylShut: .68, dump: .62, one: .5 }[e], e === 'squeeze' ? { gap: .1 } : {}); }, // 리볼버만의 소리
    click(t) { mech('click.' + t, .6); }, trig(t) { mech('trig.' + t, .5, { gap: .05 }); }, mode(t) { mech('mode.' + t, .6); }, magOut(t) { mech('magOut.' + t, .6, { gap: .2 }); }, magIn(t, bad) { mech((bad ? 'magBad.' : 'magIn.') + t, .62); }, tap(t) { mech('tap.' + t, .6); }, slap(t) { mech('slap.' + t, .68); }, bump(t) { mech('bump.' + t, .72); }, hook(t) { mech('insert.' + t, .5); }, seal(t, n = 1) { mech('seal.' + t, n > 1 ? .7 : .6); },
    draw(t) { mech('draw.' + t, .5, { gap: .1 }); }, raise(t) { mech('raise.' + t, .6); }, ads(t) { mech('ads.' + t, .55, { gap: .12 }); }, shell() { mech('shell.shotgun', .62); }, cloth() { mech('ui.cloth', .5); }, rattle(x) { play('ui.rattle', { g: .55, x, rev: .2, gap: .12 }); }, fenceDown(x) { play('ui.fence', { g: .9, x, rev: .35, must: true }); play('thud', { g: .6, x, wait: .3 }); }, flare(x) { play('ui.flare', { g: .95, x, rev: .4, vary: .02, must: true }); }, shutter() { play('ui.shutter', { g: .4, rev: .3, vary: .08 }); }, zip(x) { play('ui.tie', { g: .7, x, rev: .12 }); }, snip(x) { play('ui.snip', { g: .7, x, rev: .12 }); },
    lidUp(t) { mech('lidUp.' + t, .6); }, lidDown(t) { mech('lidDown.' + t, .78); }, boxOff(t) { mech('boxOff.' + t, .6); }, boxOn(t) { mech('boxOn.' + t, .66); }, beltLay(t) { mech('beltLay.' + t, .6); }, slam(t) { mech('slam.' + t, .68); }, caught(t) { mech('caught.' + t, .4); }, // 경기관총만의 소리
    act(name, dur, t) { if (/^m249/.test(t)) return name === 'push' ? mech('push.m249', .45) : null; const at = name === 'in' ? dur : name === 'tac' ? dur : name === 'dual' ? (dur > .4 ? dur * .78 : dur) : 0; if (!at) return null; return t === 'shotgun' || t === 'm1014' ? mech('shellSlide.shotgun', .55, { wait: Math.max(0, at - .19) }) : mech('insert.' + t, .55, { wait: Math.max(0, at - .19) }); }, // 탄창이나 산탄이 미끄러져 들어가는 소리. 다 들어갈 때 끝난다
    // ---------- 물건과 몸 ----------
    tink(cal, x, v = 100, end = false) { // 탄피 하나가 바닥에 닿는다. cal: 구경(CASES), v: 부딪힌 빠르기, end: 멈추기 직전의 잔떨림
      const [k, rate] = CASES[cal] || CASES['5.56'], now = ac ? ac.currentTime : 0; while (clinks.length && clinks[0] < now) clinks.shift(); if (clinks.length > (v > 150 ? 15 : 8)) return; // 연사 중에는 작게 튀는 것부터 줄여, 다른 소리가 밀려나지 않게 한다
      if (play(k + (end && k !== 'link' ? 'end.' : '.') + floor(), { g: end ? .1 : clampN(v / 290, .08, .75), x, rev: .25, vary: .012, rate, gap: .012 })) clinks.push(now + (k === 'c50' ? .9 : .35)); },
    round(cal, x) { play('round.' + floor(), { g: .34, x, rev: .2, rate: { '9mm': 1.15, '7.62': .8, '6.8': .82 }[cal] || 1 }); }, // 쏘지 않은 탄이 떨어진다
    drop(t, x) { play((t === 'rifle' ? 'mag5.' : 'mag9.') + floor(), { g: .5, x, rev: .2 }); },
    nade(k, x, v = 1) { k === 'swing' ? play('shove', { g: .5, x }) : play('nade.' + k, { g: { pin: .6, lever: .6, bounce: .55 }[k] * v, x, rev: .2, vary: .05 }); },
    thud(x = null) { play('thud', { g: .5, x }); }, bash(x) { play('bash', { g: .7, x, rev: .2 }); }, land() { play('run.' + floor(), { g: .6 }); play('thud', { g: .5 }); play('gear', { g: .8 }); }, door(x) { play('door', { g: .8, x, rev: .4 }); }, kick(x) { play('kick', { g: .95, x, rev: .2 }); }, shut(x) { play('shut', { g: .85, x, rev: .2 }); }, hatch(x) { play('hatch', { g: .95, x, rev: .25 }); }, heliDoor(x) { play('heliDoor', { g: 1.1, x, rev: .15, vary: .02 }); }, brake(x) { play('brake', { g: .7, x, rev: .3 }); }, cart(x) { play('cart', { g: .7, x, rev: .3 }); }, swing() { play('shove', { g: .55 }); play('gear', { g: 1 }); },
    step(sprint, crouch) { // 뛸 때는 두 발의 높이가 다르고, 네 걸음마다 숨을 내뱉는다
      if (sprint) { const n = strides++; play('dash.' + floor(), { g: n % 2 ? .5 : .56, rate: n % 2 ? 1.05 : .96, rev: .24, vary: .04 }); play('gear', { g: .7, rev: .04 }); if (n % 4 === 3 && !puff) play('breath', { g: .55, to: 'inside', rev: 0, rate: 1.7 }); return; }
      play('step.' + floor(), { g: crouch ? .1 : .24, rev: .18, vary: .07 }); if (Math.random() < .3) play('gear', { g: .35, rev: .04 });
    }, manStep(f, run) { // 생존자의 걸음은 그 사람이 있는 곳에서 들린다
      const n = f.sn = (f.sn || 0) + 1; play((run ? 'flee.' : 'step.') + floor(), { g: run ? .46 : .2, x: f.x, rate: (f.man.fem ? 1.12 : 1) * (n % 2 ? 1.04 : .97), rev: .24, vary: .05, far: run ? 240 : 140 }); if (run && n % 3 === 0) play('gasp', { g: .34, x: f.x, rate: f.man.fem ? 1.3 : 1, rev: .15, far: 170 });
    }, murmur(f) { play('talk', { g: .3, x: heard(f), rate: (f.man && f.man.fem ? 1.42 : .96) + f.seed % 1 * .12, rev: .2, far: 150, gap: .5 }); },
    flesh(x) { play('flesh', { g: .7, x, gap: .03, wait: .012 }); }, head(x) { play('head', { g: .85, x, gap: .03, wait: .012 }); }, gore(x) { play('gore', { g: .8, x, gap: .05, wait: .02 }); }, chunk(x) { play('chunk', { g: .45, x, gap: .06 }); }, body(x, big) { play('body', { g: big ? 1 : .6, x, rate: big ? .7 : 1, rev: .2 }); },
    ping(x) { play('steel', { g: .5, x, rev: .4, gap: .03, wait: .02 }); }, drum(x) { play('drum', { g: .6, x, rev: .3, gap: .03 }); }, wood(x) { play('wood', { g: .65, x, rev: .2, gap: .04 }); }, smash(x) { play('smash', { g: .85, x, rev: .3 }); },
    wall(x) { play('wall.' + floor(), { g: .5, x, rev: .3, gap: .025, wait: .015 }); if (Math.random() < .1) play('ricochet', { g: .5, x, rev: .4, gap: .4, wait: .02 }); },
    boom(x = ear) { play('boom', { g: 1.25, x, far: 900, rev: .9, must: true, to: 'gun' }); const d = Math.abs(x - ear); duck(.1, .8); if (d < 170) { deafen(420 + d * 5, 3.4 * (1 - d / 220)); play('ringing', { g: 1.2 * (1 - d / 190), to: 'inside', rev: 0 }); } }, // 가까우면 귀가 울린다
    hurt() { play('pain', { g: .7, to: 'inside', rev: .1, gap: .25 }); play('thud', { g: .7, to: 'inside', rev: 0 }); deafen(2200, 1); }, bite(x) { play('z.bite', { g: .85, x }); },
    // ---------- 좀비 ----------
    // kind에 따라 몸집이 다르다: 느린 것은 낮고 늘어지게, 뛰는 것은 가늘고 빠르게
    voice(z, what) {
      const rate = { walker: .94, strider: 1.03, runner: 1.14 }[z.kind] * (.93 + (z.seed % 1) * .16), pri = { idle: 0, moan: 0, growl: 0, hear: 1, snarl: 1, alert: 1, attack: 2, hurt: 2, death: 3 }[what], now = ac ? ac.currentTime : 0; if (z.vox && now < z.voxT) { if (pri <= z.voxP) return; z.vox.stop(.04); } // 한 좀비의 목은 하나뿐이다. 급한 소리가 앞의 소리를 끊는다
      const n = what === 'idle' && Math.random() < .4 ? 'moan' : what; z.vox = play('z.' + n, { g: { idle: .42, moan: .46, growl: .68, snarl: .82, hear: .6, alert: .78, attack: .85, hurt: .5, death: .6 }[n], x: heard(z), to: 'zom', rate, vary: .05, rev: .3, far: what === 'idle' ? 260 : 330 }); z.voxP = pri; z.voxT = now + { idle: 1.4, moan: 2, growl: 1.2, snarl: .6, hear: .6, alert: 1.2, attack: .7, hurt: .35, death: 1.2 }[n];
    },
    hush(z) { if (z.vox) z.vox.stop(.02); z.vox = null; }, // 머리가 부서지면 소리도 끊긴다
    zstep(z) { // 걸음걸이로 종류를, 크기로 거리를 알 수 있게 한다. 먹이를 쫓는 발은 더 크고 멀리서도 들린다
      const n = z.sn = (z.sn || 0) + 1, on = z.awake, far = on ? 240 : 150, up = on ? 1.35 : 1, x = heard(z), o = { x, far, vary: .07, gap: .04, rev: .24, to: 'zom' }; if (z.crawl) return play('crawl.' + floor(), { ...o, g: .36 * up });
      if (z.kind === 'runner') { play('bare.' + floor(), { ...o, g: .4 * up, rate: n % 2 ? 1.06 : .94 }); if (on && n % 3 === 0) play('z.pant', { g: .42, x, far: 230, rate: 1.08 + z.seed % 1 * .15, rev: .2, to: 'zom', gap: .12 }); return; }
      if (z.kind === 'strider') { play('plod.' + floor(), { ...o, g: (n % 2 ? .4 : .3) * up, rate: n % 2 ? 1.1 : 1.24 }); if (n % 2 === 0) play('drag.' + floor(), { ...o, g: .15 * up, rate: 1.5 }); return; } // 한쪽 발이 짧게 스친다
      n % 2 ? play('plod.' + floor(), { ...o, g: .44 * up, rate: .94 }) : play('drag.' + floor(), { ...o, g: .4 * up }); // 쿵 디디고, 다른 발을 끌어온다
    },
    // ---------- 화면 조작과 알림. 음악 대신 물건 소리를 쓴다 ----------
    mg(x, kind) { const big = kind === 'm2'; play(big ? 'shot.m2' : 'shot.mg', { g: big ? 1 : .85, x, far: big ? 1100 : 700, to: 'gun', vary: .02, rev: big ? .45 : .3, must: true }); duck(big ? .32 : .45, .15); }, allyShot(x, t = 'rifle', k = 1, quiet) { play((quiet ? 'quiet.' : 'shot.') + t, { g: (quiet ? .3 : .5) * k, x, far: quiet ? 320 : 500, to: 'gun', vary: .03, rev: .4 }); }, mgLoad(i, x, kind) { const [n, g, rate] = [['back.rifle', .7, .84], ['mode.rifle', .8, .7], ['chunk', .3, 1.3], ['thud', .5, 1.1], ['ui.crate', .5, .9], ['insert.rifle', .7, .8], ['fwd.shotgun', .8, .8], ['mode.rifle', .6, .85]][i]; play(n, { g, x, rate: rate * (kind === 'm2' ? .78 : 1), rev: .2 }); }, manDie(x, fem, head) { if (!head) play('mandie', { g: .75, x, rate: (fem ? 1.4 : 1) * rand(.95, 1.05), rev: .25, must: true }); play('gear', { g: .7, x }); play('thud', { g: .35, x }); }, allyHurt(x) { play('pain', { g: .6, x, rate: .92, rev: .2, gap: .4 }); },
    place(bar, x) { if (bar) { play('wood', { g: .7, x, rev: .2 }); play('thud', { g: .7, x, wait: .05 }); play('ui.crate', { g: .4, x, wait: .04 }); } else { play('mode.rifle', { g: .8, x, wait: .12 }); play('ui.slot', { g: .7, x }); play('chunk', { g: .3, x }); } }, sms() { play('ui.sms', { g: .6, to: 'ui', rev: .1, must: true }); }, coin() { play('ui.coin', { g: .75, to: 'ui', rev: .05 }); },
    pick(kind) { play(kind === 'crate' ? 'ui.crate' : kind === 'med' ? 'ui.zip' : 'ui.pick', { g: .7, to: 'ui', rev: .08 }); }, ui() { play('ui.move', { g: .7, to: 'ui', rev: 0 }); }, slot() { play('ui.slot', { g: .7, to: 'ui', rev: 0 }); }, save() { play('ui.zip', { g: .65, to: 'ui', rev: .05 }); },
    win() { play('ui.crate', { g: .6, to: 'ui' }); play('far.sting', { g: .5, to: 'ui', wait: .15 }); }, lose() { play('fallen', { g: .9, to: 'ui', rev: .2 }); play('body', { g: .9, to: 'ui', wait: .55 }); play('far.sting', { g: .7, to: 'ui', wait: .7 }); }, thunder(k) { play('far.thunder', { g: (.45 + k * .55) * (.45 + .55 * Rain.ear), x: ear + rand(-200, 200), far: 900, rev: .7, to: 'amb', lp: Rain.ear > .5 ? 0 : 900, must: true }); }, siren() { play('far.siren', { g: .7, x: ear + 90, rev: .6, to: 'world', must: true }); }
  });

  // ---------- 배경 소음 ----------
  // bed: 계속 깔리는 소리 [이름, 크기], point: 자리가 있는 소리, one: 가끔 들리는 소리 [이름, 크기, 확률]
  const PLACE = {
    range: { bed: [['vent', .5], ['room', .5]], one: [['far.bang', .1, 1], ['far.creak', .06, 1]], every: [16, 34] },
    apt: { bed: [['room', .5], ['air', .35], ['wind', .22], ['horde', .05]], one: [['far.bang', .34, 5], ['z.moan', .13, 3], ['far.creak', .16, 2], ['far.gunfire', .07, 1], ['far.rumble', .22, 1]], every: [3, 8] },
    hospital: { bed: [['vent', .26], ['air', .6], ['room', .55], ['horde', .07]], one: [['far.drip', .3, 6], ['far.creak', .2, 2], ['far.bang', .28, 2], ['z.moan', .12, 3], ['far.gunfire', .08, 1]], every: [2.5, 7] },
    roof: { bed: [['rain', .62], ['wind', .45], ['horde', .09]], one: [['far.thunder', .6, 3], ['far.gunfire', .16, 2], ['far.chain', .16, 2], ['far.creak', .1, 1], ['z.moan', .1, 2]], every: [6, 14] },
    gate: { bed: [['wind', .7], ['horde', .15]], one: [['far.gunfire', .22, 3], ['far.rumble', .5, 2], ['far.chain', .2, 2], ['far.creak', .15, 2], ['z.moan', .12, 2]], every: [4, 11] }
  };
  const POINT = { buzz: { g: .16, r: 95 }, fridge: { g: .3, r: 85 }, fire: { g: .85, r: 150 } };
  function loop(name, g, wide, soft) { // soft: 비. 좌우를 끝까지 벌리고 함께 돌리며, 벽 너머처럼 거를 수 있다 // 두 변주를 양쪽에 벌려 깔면 넓게 들린다
    const b = BANK['bed.' + name]; if (!b) return null; const v = ac.createGain(); v.gain.value = 0; let lp = null; if (soft) { lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2000; v.connect(lp); lp.connect(bus.amb); } else v.connect(bus.amb); const list = wide && b.length > 1 ? [[b[0], soft ? -1 : -.75], [b[1], soft ? 1 : .75]] : [[b[0], 0]], pans = [], at = Math.random(), src = list.map(([d, p]) => { const s = ac.createBufferSource(), q = ac.createStereoPanner(); s.buffer = d; s.loop = true; q.pan.value = p; s.connect(q); q.connect(v); s.start(0, (soft ? at : Math.random()) * d.duration); pans.push(q); return s; }); return { v, g, src, lp, pan: pans[0], stop() { ramp(v.gain, 0, .25); src.forEach(s => s.stop(ac.currentTime + 1.5)); } };
  }
  const nearest = (a, x) => a.reduce((m, q) => !m || Math.abs(q.x - x) < Math.abs(m.x - x) ? q : m, null);
  function quiet() { if (amb) { for (const k in amb.on) amb.on[k].stop(); amb = null; } }
  // 매 프레임 불린다. w: { mode, time, st, p, b, z, heli, hold }
  S.gate = 1; // 시뮬레이션에서 다른 층의 소리를 줄인다(0이면 들리지 않는다)
  S.update = (dt, w) => {
    if (w.p) ear = w.p.x; const id = w.st ? w.st.theme : 'hospital'; if (id !== theme) { theme = id; if (bus && IMP[id]) bus.verb.buffer = IMP[id]; }
    if (!ac || ac.state !== 'running') return; if (w.hush || w.mode !== 'play' && w.mode !== 'ride') { quiet(); return; } /* 메뉴 화면은 모두 조용하다. 배경 소음은 게임과 도착 컷신에서만 난다 */ tick -= dt; if (tick > 0) return; const el = .07 - tick; tick = .07;
    if (!amb || amb.id !== id || amb.key !== w.b) { quiet(); amb = { id, key: w.b, on: {} }; oneAt = rr(3, 6); if (w.b) { amb.pts = { buzz: w.b.lights.filter(l => l.fl !== 2 && (id !== 'gate')), fire: w.b.lights.filter(l => l.fl === 2), fridge: w.b.props.filter(p => p.type === 'vend' || p.type === 'ac') }; } }
    const P = PLACE[id], play_ = w.mode === 'play', lvl = play_ ? 1 : w.mode === 'dead' ? .5 : .4, on = amb.on;
    for (const [n, g] of P.bed) { const q = on[n] = on[n] || loop(n, g, true); if (!q) { delete on[n]; continue; } let v = g * lvl; if (n === 'horde' && w.hold) v *= 3; if (n === 'horde' && w.calm !== undefined) v *= 1 - w.calm; if (w.heli > 0) v *= 1 - .4 * w.heli; ramp(q.v.gain, v, .4); }
    if (w.b && amb.pts) for (const n in POINT) { const t = nearest(amb.pts[n], ear); if (!t) continue; const q = on['p.' + n] = on['p.' + n] || loop(n, 1, false); if (!q) { delete on['p.' + n]; continue; } const c = POINT[n], dx = t.x - ear; let v = c.g * lvl / (1 + (dx / c.r) ** 2); if (n === 'buzz' && t.fl === 1 && Math.sin(w.time * 13 + t.x) + Math.sin(w.time * 31 + t.x) > 1.2) v *= .15; ramp(q.v.gain, v, n === 'buzz' ? .015 : .12); ramp(q.pan.pan, clampN(dx / 300, -.8, .8), .12); } // 형광등이 깜빡이면 윙 소리도 함께 끊긴다
    for (const [k, n, g, f] of [['wet', 'rain', Rain.beds[0], 1800 + 14000 * Rain.ear ** 2], ['wetin', 'rainin', Rain.beds[1], Rain.beds[2]]]) if (Rain.on && w.b) { const q = on[k] = on[k] || loop(n, 1, true, true); if (q) { ramp(q.v.gain, g * lvl, .18); ramp(q.lp.frequency, f, .18); } else delete on[k]; } else if (on[k]) { on[k].stop(); delete on[k]; } // 비: 실외와 실내의 소리가 따로 있고 문을 드나들면 서로 넘어간다
    if (w.heli > -.5 && w.b) { const q = on.rotor = on.rotor || loop('rotor', 1, false); if (q) { ramp(q.v.gain, (.12 + .75 * w.heli) * lvl, .3); ramp(q.src[0].playbackRate, .94 + .06 * w.heli, .3); } else delete on.rotor; } else if (on.rotor && w.heli === undefined) { on.rotor.stop(); delete on.rotor; }
    if (w.car && w.car.g > 0) { const q = on.engine = on.engine || loop('engine', 1, false); if (q) { ramp(q.v.gain, (.34 + .3 * w.car.k) * w.car.g / (1 + (Math.abs(w.car.x - ear) / 230) ** 2), .1); ramp(q.src[0].playbackRate, .82 + .55 * w.car.k, .15); ramp(q.pan.pan, clampN((w.car.x - ear) / 340, -.8, .8), .1); } else delete on.engine; } else if (on.engine) { on.engine.stop(); delete on.engine; } // 장갑차의 디젤 엔진
    if (!play_) return;
    if ((oneAt -= el) < 0) { oneAt = rr(...P.every); let r = Math.random() * P.one.reduce((s, q) => s + q[2], 0); const q = P.one.find(k => (r -= k[2]) < 0) || P.one[0]; if (w.calm !== undefined && (w.calm > .5 || q[0] === 'z.moan')) return; /* 시뮬레이션의 평화로운 때: 비명도 총소리도 없다 */ const o = play(q[0], { g: q[1], x: ear + (Math.random() < .5 ? -1 : 1) * rr(60, 340), far: 900, rev: .7, to: 'amb', lp: q[0] === 'z.moan' ? 800 : 0 }); if (!o) oneAt = 1; }
    const p = w.p; if (p.hp < 40) { if ((heartAt -= el) < 0) { heartAt = .55 + p.hp / 75; play('heart', { g: .9 - p.hp / 70, to: 'inside', rev: 0, vary: .01 }); } } const q = huffAt(p, el); if (q) play(q[0], { g: q[1], to: 'inside', rev: .03, vary: .05 }); // 지치면 숨을 고르고, 많이 다치면 심장 소리가 들린다
  };
  let puff = 0; function huffAt(p, el) { // 숨 고르기: 하체 스태미나가 절반 이하이면 들숨과 날숨을 번갈아 쉰다. 적을수록 크고 가쁘다(가장 지쳤을 때 한 번 오가는 데 1.1초, 영상과 같다). 상체가 지쳤을 때도 작게 쉰다. 돌려주는 값: [소리, 크기]
    const k = Math.max(p.st <= 50 ? .25 + .75 * (1 - Math.max(0, p.st - 5) / 45) : 0, p.tired || p.up < 25 ? .35 : 0); if (!k) { puff = 0; breathAt = 0; return null; } if ((breathAt -= el) > 0) return null;
    const out = puff === 1, T = 1.65 - .55 * k; puff = out ? 2 : 1; breathAt = T * (out ? .53 : .47) * rr(.95, 1.05); return [out ? 'huff.out' : 'huff.in', (out ? .16 + .36 * k : .09 + .15 * k) * rr(.88, 1.1)];
  }
  S.start = start; S.mute = () => { muted = !muted; if (bus) bus.out.gain.setTargetAtTime(muted ? 0 : VOL * VOLS.all ** 1.5, ac.currentTime, .02); return muted; }; S.muted = () => muted;
  S.setVol = (k, v) => { VOLS[k] = v; if (!bus) return; const p = k === 'all' ? bus.out.gain : bus.vol[k].gain; p.setTargetAtTime(k === 'all' ? muted ? 0 : VOL * v ** 1.5 : lev(k), ac.currentTime, .02); };
  S.sample = k => { const [n, g] = { all: ['door', .8], gun: ['shot.pistol', .7], mech: ['magIn.pistol', .7], zom: ['z.moan', .6], world: ['door', .8], amb: ['far.thunder', .6], inside: ['heart', .9], ui: ['ui.slot', .8] }[k]; play(n, { g, to: k === 'all' ? 'world' : k, rev: .15, gap: .1, must: true }); }; // 크기를 바꿀 때 들려주는 본보기
  S.debug = { huffAt, BANK, IMP, mixer, get ac() { return ac; }, get bus() { return bus; }, get active() { return active; }, get amb() { return amb; } }; // 시험용
  prepare(); return S;
})();
