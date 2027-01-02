// 수색 섬멸의 동료: 몇 명을 데려갈지(없음, 1명, 2명)와 동료마다 총에 단 부착물. 화면은 작전 준비(raid.js)와 총기 개조(modding.js)가 그린다
// 부착물은 동료마다, 총마다 따로 저장한다: 수색 섬멸은 저장 이름 matemods, 캠페인은 Camp.s.mateMods. 데려갈 수는 raidcrew와 Camp.s.crew. 한 칸은 { m: 단 부착물, got: 처음에 달고 온 것(캠페인에서 값을 받지 않는다) }
const Crew = (() => {
  const NAMES = ['레드', '블루'], BRING = ['sight', 'fore', 'stock']; // BRING: 동료가 스스로 골라 달고 오는 자리
  const max = () => Camp.on ? Camp.s.mates : 2, want = () => { const n = Camp.on ? Camp.s.crew : store.get('raidcrew', 2); return [0, 1, 2].includes(n) ? n : 2; }, count = () => Math.min(max(), want()), set = n => { if (Camp.on) { Camp.s.crew = n; Camp.save(); } else store.set('raidcrew', n); }; // count: 이번 작전에 나오는 동료의 수. 캠페인에서는 고용한 만큼까지다
  const all = () => (Camp.on ? Camp.s.mateMods : store.get('matemods', null)) || [{}, {}], keep = a => { if (Camp.on) { Camp.s.mateMods = a; Camp.save(); } else store.set('matemods', a); };
  const tidy = (t, m) => { m = newPart(t, { ...m }) || {}; const o = {}; for (const s of MSLOT) if (m[s] && modOf(t, s, m[s])) o[s] = m[s]; return keepSlide(railFit(t, o), m); };
  function roll(t) { const S = MODS[t], m = {}; for (const s of BRING) if (S[s].length && Math.random() < .6) m[s] = pickOf(S[s]).id; return railAdd(t, m); } // 처음 드는 총에는 동료가 고른 부착물이 달려 있다
  function slot(i, t) { const a = all(); if (!a[i][t]) { const m = tidy(t, roll(t)); a[i][t] = { m, got: MSLOT.filter(s => m[s]).map(s => s + '.' + m[s]) }; keep(a); } return a[i][t]; }
  const mods = (i, t) => tidy(t, slot(i, t).m), own = (i, t, s, id) => !Camp.on || Camp.hasPart(t, s, id) || slot(i, t).got.includes(s + '.' + id);
  function save(i, t, m) { slot(i, t); const a = all(); a[i][t].m = m; keep(a); }
  function put(i, t, s, id) { // 부착물을 달거나 뗀다. 캠페인에서 가진 적이 없으면 산다(산 것은 내 총에도 달 수 있다)
    const m = mods(i, t); if (id && !own(i, t, s, id) && !Camp.buyPart(t, s, id)) return false; if (id) m[s] = id; else delete m[s]; save(i, t, railFit(t, m)); return true;
  }
  const worn = (i, t) => { const m = mods(i, t); return MSLOT.filter(s => m[s]).length; };
  function issue(i, t, quiet) { const m = mods(i, t); if (quiet && !m.muzzle && modOf(t, 'muzzle', 'can') && !clashOf(t, m, 'muzzle', 'can')) m.muzzle = 'can'; return m; } // 작전에 들고 나가는 총. 플레이어의 총에 소음기가 있으면 총구가 빈 동료의 총에도 단다
  return { NAMES, max, count, set, mods, own, save, put, worn, issue };
})();
