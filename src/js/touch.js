// 스마트폰의 터치 조작(Tap). 시뮬레이션 모드와 그리로 가는 메뉴, 설정에서만 쓴다. 다른 모드는 키보드와 마우스가 있어야 한다
// 한 손가락: 누르기와 카메라 끌기, 두 손가락: 확대와 축소. 폰을 세워 들면 화면을 옆으로 돌려 보여 준다(index.html의 CSS, game.js의 at)
const Tap = (() => {
  let on = matchMedia('(pointer:coarse) and (hover:none)').matches, st = null; // on: 터치로 하는 중. 마우스를 움직이면 꺼진다
  const SLOP = 9, spot = t => { at(t); return [mouse.x, mouse.y]; }, sim = () => Sim.on && game.mode === 'play', mid = l => [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2, Math.max(20, Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]))]; // SLOP: 이만큼 움직이기 전까지는 누른 것으로 본다
  function down(e) {
    e.preventDefault(); on = true; const l = [...e.targetTouches].map(spot); if (l.length > 1) { st = { n: 2, m: mid(l) }; if (sim()) Sim.touch.grab(); return; }
    const [x, y] = l[0]; st = { n: 1, x0: x, y0: y, x, y, t: e.timeStamp, v: [0, 0], moved: false }; if (sim()) { Sim.touch.grab(); st.map = Sim.touch.onMap(); } else if (game.mode === 'setup') st.slide = Setup.down(); else if (game.mode === 'simset' && Sim.grab()) st.slide = 2; else { const i = over(); if (i >= 0) game.sel = i; }
  }
  function drag(e) {
    e.preventDefault(); if (!st) return; const l = [...e.targetTouches].map(spot); if (st.n === 2) { if (l.length < 2) return; const m = mid(l), o = st.m; st.m = m; if (sim()) Sim.touch.pinch(m[2] / o[2], m[0], m[1], o[0], o[1]); return; }
    const [x, y] = l[0]; if (st.slide) return st.slide === 2 ? Sim.slide() : Setup.move(); if (!st.moved) { if (Math.hypot(x - st.x0, y - st.y0) < SLOP) return; st.moved = true; st.x = x; st.y = y; st.t = e.timeStamp; return; } if (sim()) { if (st.map) Sim.touch.map(); else { const dt = Math.max(4, e.timeStamp - st.t) / 1000, dx = x - st.x, dy = y - st.y; Sim.touch.pan(dx, dy); st.v = [st.v[0] * .6 + dx / dt * .4, st.v[1] * .6 + dy / dt * .4]; } } st.x = x; st.y = y; st.t = e.timeStamp;
  }
  function up(e) {
    e.preventDefault(); Snd.start(); const q = st, l = [...e.targetTouches]; if (l.length) { const [x, y] = spot(l[0]); st = l.length > 1 ? { n: 2, m: mid(l.map(spot)) } : { n: 1, x, y, t: e.timeStamp, v: [0, 0], moved: true }; return; } st = null; Setup.up(); Sim.drop(); if (!q || q.n !== 1 || q.slide || e.type === 'touchcancel') return;
    if (q.moved) { if (sim() && !q.map && e.timeStamp - q.t < 70) Sim.touch.fling(...q.v); return; } if (sim()) return Sim.touch.tap(); if (game.mode === 'play') return; const i = over(), b = buttons()[i]; if (!b) return; game.sel = i; if (b.off) return; Snd.ui(); if (game.mode === 'title' && i === SIMROW) wide(); b.fn();
  }
  const SIMROW = 3; // 메인 화면에서 시뮬레이션의 차례
  function wide() { const h = document.getElementById('stage'); if (document.fullscreenElement || !document.fullscreenEnabled) return; h.requestFullscreen().then(lock).catch(() => {}); } // 시뮬레이션을 열면 화면을 가득 채운다. 아이폰처럼 막힌 곳에서는 그대로 둔다
  const lock = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch {} };
  const cv = document.getElementById('game'); cv.addEventListener('touchstart', down, { passive: false }); cv.addEventListener('touchmove', drag, { passive: false }); cv.addEventListener('touchend', up, { passive: false }); cv.addEventListener('touchcancel', up, { passive: false });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') on = false; });
  const title = l => on ? l.map((b, i) => i === SIMROW || i === l.length - 1 ? b : { ...b, off: true, sub: '컴퓨터에서만 할 수 있다', fn: () => {} }) : l; // 메인 화면의 메뉴
  requestAnimationFrame(() => { if (on && game.mode === 'title') game.sel = SIMROW; });
  return { title, lock, SIMROW, get on() { return on; }, set on(v) { on = v; } };
})();
