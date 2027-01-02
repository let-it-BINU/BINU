// 겹(Lay): 상태 칸과 작은 지도처럼 좀처럼 바뀌지 않는 그림을 작은 캔버스에 남겨 두고, 바뀐 프레임에만 다시 그린다.
// 그리는 코드는 그대로 매 프레임 부른다. 진짜 캔버스 대신 받아 적는 붓(Tape)을 건네서, 적힌 명령이 지난번과 같으면 남겨 둔 그림을 그대로 쓴다. 그래서 무엇이 바뀌면 다시 그려야 하는지 따로 적을 필요가 없다.
// 내용이 바뀌는 캔버스를 drawImage로 옮기거나 그라데이션을 쓰는 그림에는 쓰지 않는다(바뀐 것을 알 수 없거나 매번 다시 그린다)
const Lay = (() => {
  const SET = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'globalAlpha', 'globalCompositeOperation', 'imageSmoothingEnabled', 'imageSmoothingQuality', 'font', 'textAlign', 'textBaseline'], RUN = ['save', 'restore', 'translate', 'scale', 'rotate', 'beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'clip', 'fill', 'stroke', 'fillRect', 'drawImage', 'fillText'];
  const START = ['#000000', '#000000', 1, 'butt', 'miter', 1, 'source-over', false, 'low', '10px sans-serif', 'start', 'alphabetic'], stat = { made: 0, kept: 0 }, ruler = mk(1, 1);
  class Tape {
    constructor() { this.l = []; this.n = 0; this.same = false; this.v = START.slice(); this.st = []; this.m = [1, 0, 0, 1, 0, 0]; }
    open() { this.n = 0; this.same = true; this.v = START.slice(); this.st.length = 0; this.m = [1, 0, 0, 1, 0, 0]; } // 지난번에 적은 것 위에 견주어 가며 덮어 적는다
    put(q) { const i = this.n++; if (this.l[i] !== q) { this.l[i] = q; this.same = false; } }
    shut() { if (this.l.length !== this.n) { this.l.length = this.n; this.same = false; } return this.same; }
    getTransform() { const [a, b, c, d, e, f] = this.m; return { a, b, c, d, e, f }; } // 부착물과 탄창을 키워 그릴 때(mods.js의 grown) 지금 자리를 묻는다
    turn(s, [x, y]) { const [a, b, c, d, e, f] = this.m; if (s === 'translate') this.m = [a, b, c, d, a * x + c * y + e, b * x + d * y + f]; else if (s === 'scale') this.m = [a * x, b * x, c * y, d * y, e, f]; else { const S = Math.sin(x), C = Math.cos(x); this.m = [a * C + c * S, b * C + d * S, c * C - a * S, d * C - b * S, e, f]; } }
    measureText(s) { ruler.font = this.font; return ruler.measureText(s); }
    play(c) { const l = this.l; for (let i = 0; i < l.length;) { const k = l[i++]; if (k < SET.length) c[SET[k]] = l[i++]; else { const n = l[i++], a = l.slice(i, i + n); i += n; c[RUN[k - SET.length]](...a); } } }
  }
  SET.forEach((s, k) => Object.defineProperty(Tape.prototype, s, { get() { return this.v[k]; }, set(q) { if (this.v[k] === q) return; this.v[k] = q; this.put(k); this.put(q); } }));
  RUN.forEach((s, j) => { const k = j + SET.length; Tape.prototype[s] = function (...a) { if (s === 'save') this.st.push([this.v.slice(), this.m]); else if (s === 'restore') { if (this.st.length) [this.v, this.m] = this.st.pop(); } else if (s === 'translate' || s === 'scale' || s === 'rotate') this.turn(s, a); this.put(k); this.put(a.length); for (let i = 0; i < a.length; i++) this.put(a[i]); }; });
  const all = {};
  function draw(c, key, x, y, w, h, fn) { // c의 (x, y)에 w × h칸을 fn으로 그린다. 좌표는 화면의 것 그대로다
    const k = c.canvas.width / VW, W = Math.round(w * k), H = Math.round(h * k); let q = all[key]; if (!q || q.W !== W || q.H !== H) { const v = document.createElement('canvas'); v.width = W; v.height = H; q = all[key] = { W, H, v, c: v.getContext('2d'), t: new Tape() }; }
    q.t.open(); fn(q.t); if (q.t.shut()) stat.kept++; else { stat.made++; const g = q.c; g.setTransform(1, 0, 0, 1, 0, 0); SET.forEach((s, i) => { g[s] = START[i]; }); g.clearRect(0, 0, W, H); g.save(); g.setTransform(k, 0, 0, k, -x * k, -y * k); q.t.play(g); g.restore(); } c.drawImage(q.v, x, y, w, h);
  }
  const wipe = () => { for (const k in all) delete all[k]; }; if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', wipe); // 글꼴을 늦게 읽으면 그 전에 그린 것을 모두 버린다
  return { draw, stat, wipe };
})();
