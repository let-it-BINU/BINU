// 연기 점검: 게임을 브라우저에서 열어 모드마다 몇 초씩 돌리고, 오류가 없는지와 화면이 그려지는지 본다.
// 쓰는 법: node test/smoke.mjs [게임 파일(기본 src/index.html)] [화면을 저장할 폴더] [이름의 일부 ...]
//   이름을 주면 그 장면만 돈다. 예: node test/smoke.mjs src/index.html /tmp/shots raid sim
// playwright가 필요하다(README의 '점검'). game.test=true이면 게임이 스스로 흐르지 않아 step(초)과 draw()를 직접 부른다.
import { createServer } from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url))), page0 = resolve(process.argv[2] ?? join(root, 'src/index.html')), shots = process.argv[3];
const require = createRequire(import.meta.url), launch = async o => { let why = ''; for (const p of ['playwright', '/opt/node22/lib/node_modules/playwright']) try { return await require(p).chromium.launch(o); } catch (e) { why += `\n  ${p}: ${e.message.split('\n')[0]}`; } throw new Error('점검용 브라우저를 열지 못했다. npm install 다음 npx playwright install chromium' + why); }; // 이 폴더에 깐 것이 안 되면 클라우드에 미리 깔린 것을 쓴다
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2' }, base = dirname(page0);
const server = createServer(async (q, r) => { try { const f = join(base, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (!f.startsWith(base)) throw 0; r.writeHead(200, { 'content-type': `${TYPE[extname(f)] ?? 'text/plain'};charset=utf-8` }).end(await readFile(f)); } catch { r.writeHead(404).end(); } }).listen(0);
const url = `http://localhost:${server.address().port}/${page0.slice(base.length + 1)}`;

const raid = (map, more = '') => `game.test=true;store.set('raidopt',{map:'${map}',floors:3,horde:1,time:'dusk',drop:'ground'${more}});Raid.open();`;
// [이름, 여는 코드, 돌릴 초, 주소 끝]. 소탕은 준비 화면을 연 뒤 '출동' 단추를 누르는 것까지 한다
const enter = `{const b=buttons().find(b=>/출동|시작/.test(b.t)&&!b.off)||buttons().at(-1);b.fn();}for(let i=0;i<20&&game.mode==='ride';i++){for(let k=0;k<30;k++)step(1/60);}if(game.mode==='ride')Ride.skip();`;
const CASES = [
  ['title', `game.test=true;`, 3],
  ...['range', 'apart', 'hospital', 'roof', 'gate', 'defend'].map(id => [id === 'apart' ? 'old-apart' : id, `game.test=true;startStage(STAGES.findIndex(q=>q.id==='${id}'));`, id === 'defend' ? 45 : 10]),
  ...['apart', 'ward', 'school', 'office', 'town', 'outlet'].map(m => [`raid-${m}`, raid(m) + enter, 15]), ['raid-roof-drop', raid('apart', '').replace("'ground'", "'roof'") + enter, 15],
  ['camp', `game.test=true;store.set('intro',1);Camp.open();`, 2], ['intro', `game.test=true;Intro.start(true);`, 15], ['setup', `game.test=true;Setup.open();`, 1],
  ['sim', `game.test=true;Sim.open();{const b=buttons().find(b=>/시작/.test(b.t));if(b)b.fn();}`, 20], ['sim-wide', `game.test=true;Sim.open();Sim.put({map:'apart',dens:3,die:'d5',rise:'s3'});Sim.start(4242);for(let i=0;i<30;i++)step(1/60);{const l=G.folk.filter(f=>!f.cop),n=l.length>>1;for(const f of l.slice(n,n+4)){mouse.x=320;mouse.y=600;G.cam=Math.max(0,f.x-280);G.camY=f.y-150;step(1/60);mouse.x=(f.x-G.cam)*ZOOM;mouse.y=(f.y-15-G.camY)*ZOOM;step(1/60);Sim.click();}mouse.y=600;for(let i=0;i<40;i++)Sim.wheel(160);}`, 60], ['sim-city-wide', `game.test=true;Sim.open();Sim.put({map:'city',dens:3,die:'d5',rise:'s3'});Sim.start(4242);for(let i=0;i<30;i++)step(1/60);{const l=G.folk.filter(f=>!f.cop),n=l.length>>1;for(const f of l.slice(n,n+4)){mouse.x=320;mouse.y=600;G.cam=Math.max(0,f.x-280);G.camY=f.y-150;step(1/60);mouse.x=(f.x-G.cam)*ZOOM;mouse.y=(f.y-15-G.camY)*ZOOM;step(1/60);Sim.click();}mouse.y=600;for(let i=0;i<40;i++)Sim.wheel(160);}`, 30], ['see', `game.test=true;`, 5, '#see'],
  // 붙잡기: V로 떼어 내고, 누르지 않으면 물려 감염되고, 시간이 다 되면 숨진다
  ['grab', raid('apart') + enter + `{const go=n=>{for(let i=0;i<n;i++)step(1/60);},put=()=>{G.grab=null;G.z.length=0;G.raid.squad.length=0;const p=G.p;p.hp=100;p.inv=p.shove=p.shoveCd=0;let z;do{G.z.length=0;z=addZ('walker',p.x+20,p.y);}while(z.crawl||Object.keys(z.cut).length);if(!Grab.seize(z,true))throw new Error('붙잡지 못했다');return z;};go(30);const z=put();go(20);press('KeyV');const x=z.x;go(50);if(Grab.on()||G.p.hp<100||z.x-x<15||z.x-x>60)throw new Error('떼어 내기 '+(z.x-x));go(40);put();const r=Math.random;Math.random=()=>.3;go(100);Math.random=r;if(!Grab.sick()||G.p.hp>80)throw new Error('감염되지 않았다');G.z.length=0;G.p.inf=.1;go(20);if(game.mode!=='dead')throw new Error('숨지지 않았다');}`, 1],
  // 수류탄: 미리 본 궤적대로 떨어지고, 폭압과 파편이 따로 들어가고, 쿠킹을 오래 하면 손에서 터진다
  ['rangemod', `{const need=(v,s)=>{if(!v)throw new Error(s);},go=n=>{for(let i=0;i<n;i++)step(1/60);};game.test=true;store.set('range',['pistol','rifle']);store.set('rangemods',{});store.set('raidmods',{});const R0=()=>{startStage(STAGES.findIndex(q=>q.id==='range'));go(10);},g=()=>gunOf('rifle'),hit=(f,s)=>{const b=buttons().find(f);need(b,s);b.fn();draw();};
    R0();press('Digit2');go(40);press('KeyX');draw();need(game.mode==='loadout'&&buttons().some(b=>b.kind==='box'),'X로 열리지 않았다');const put=(s,id)=>{if(Modding.open!==s)hit(b=>b.kind==='box'&&b.s===s,s);hit(b=>b.kind==='tile'&&b.s===s&&(b.q?b.q.id:'')===id,s+'.'+id);};
    put('guard','ris2');const big=MODS.rifle.mag.find(q=>q.fx.cap===60);put('mag',big.id);put('laser','');need(g().d.cap===60&&g().inv.mags.every(n=>n===60),'60발 탄창');need(g().mods.laser==='','조명 떼기');press('Escape');draw();press('Escape');need(game.mode==='play','돌아가기');go(60);press('KeyF');go(60);press('KeyR');go(5);releaseR();go(120);need(g().mag&&g().mag.n===60,'새 탄창 끼우기');
    R0();need(g().mods.guard==='ris2'&&g().d.cap===60&&g().mods.laser==='','다시 들어와도 남아 있기');need(!Object.keys(store.get('raidmods',{})).length,'작전의 부착물은 그대로');press('Tab');press('KeyX');draw();press('Escape');need(game.mode==='loadout'&&buttons().some(b=>/돌아가기/.test(b.t)),'무기 구성으로');press('KeyX');hit(b=>b.kind==='gun'&&b.t===g().d.short,'총 바꾸기');hit(b=>b.kind==='reset','기본으로');need(!g().mods.guard&&g().mods.laser==='light'&&g().d.cap===30,'기본으로 되돌리기');press('Tab');need(game.mode==='play','Tab으로 닫기');for(const t of Object.keys(GUNS)){if(GUNS[t].fixed)continue;equip(gunOf(t),GUNS[t].slot==='side'?0:1);press('Tab');press('KeyX');draw();press('Tab');go(5);}}`],
  ['esc', raid('outlet') + enter + `{const need=(v,s)=>{if(!v)throw new Error(s);},go=n=>{for(let i=0;i<n;i++)step(1/60);};go(60);const p=G.p,s=G.b.stairs.find(s=>s.esc),d=Math.sign(s.x1-s.x0);need(s,'에스컬레이터가 없다');G.raid.squad.length=0;p.inv=99;for(let n=0;n<s.f.length;n++){G.z.length=0;p.x=s.x0;p.y=s.f[n];p.stair=null;p.vy=0;go(3);const a=!!(p.near&&p.near.st===s&&p.near.up),b=!!(p.near&&p.near.st===s&&p.near.dn);need(a===(n>=s.lo&&n<s.hi)&&b===(n>s.lo&&n<=s.hi),'에스컬레이터가 닿지 않는 층: '+n);}
    for(const s of G.b.stairs){const d=Math.sign(s.x1-s.x0),n=s.hi??s.f.length-1,o={x:s.x0-d*4,y:s.f[n]-3,vx:d*90,vy:0,r:0,t:0,n:0};Nade.now.live=[o];for(let i=0;i<268&&!o.still;i++)Nade.live(1/60);need(Math.abs(o.y-s.f[n-1]+2)<2,'수류탄이 계단을 내려가지 않았다 '+[o.x,o.y]);}Nade.now.live=[];}`],
  ['nade', raid('apart') + enter + `{const go=n=>{for(let i=0;i<n;i++)step(1/60);},need=(v,s)=>{if(!v)throw new Error(s);},up=()=>dispatchEvent(new MouseEvent('mouseup',{button:0})),hold=()=>{press('KeyG');go(25);mouse.l=mouse.lp=true;go(50);need(Nade.armed(),'핀이 뽑히지 않았다');};go(60);const p=G.p;G.raid.squad.length=0;G.z.length=0;p.inv=99;need(Nade.now.n===2,'처음 개수');press('KeyG');go(5);need(Nade.now.s==='draw','꺼내는 동작');press('KeyG');go(40);need(Nade.now.n===2&&!Nade.out(),'집어넣기');go(25);press('KeyG');go(60);need(Nade.now.s==='hold','꺼내기');press('KeyG');go(60);need(Nade.now.n===2&&!Nade.out(),'다시 집어넣기');hold();for(const d of [-1,1]){for(let i=0;i<25;i++){mouse.x=(p.x+d*90-G.cam)*ZOOM;go(1);}need(p.face===d,'던질 쪽을 보지 않는다');}{const s=G.b.stairs[0],x=p.x,y=p.y,d=Math.sign(s.x1-s.x0);p.x=s.x0+d*20;p.stair={st:s,n:0,leg:1};keys.KeyW=true;for(const e of [-1,1]){for(let i=0;i<9;i++){mouse.x=(p.x+e*90-G.cam)*ZOOM;go(1);}need(p.face===e,'계단에서 던질 쪽을 보지 않는다');}keys.KeyW=false;p.stair=null;p.x=x;p.y=y;p.vy=0;go(5);}mouse.x=420;mouse.y=150;go(30);draw();up();go(16);const w=Nade.path(Nade.now.v,0);let n=0,o;while(!(o=Nade.now.live[0])&&n++<30)go(1);need(o,'던지지 않았다');while(Nade.now.live.length&&n++<600)go(1);need(Math.abs(o.x-w.end[0])<3&&Math.abs(o.y-w.end[1])<3,'궤적이 다르다 '+[o.x,w.end[0]]);need(Nade.now.n===1,'남은 개수');Nade.fill();go(60);hold();press('KeyR');p.inv=0;p.hp=100;n=0;while(game.mode==='play'&&n++<330)go(1);need(game.mode==='dead'&&n>240,'쿠킹 '+n);}`, 2],
  // 수색 섬멸의 설계도를 장소마다 40개씩 만들어 본다. 만들다 멈추거나 좀비가 없는 설계가 있으면 실패
  ['plans', `game.test=true;startStage(0);for(const m of ['apart','ward','school','office','town','outlet'])for(let i=1;i<=40;i++){const q=Raid.makePlan(i*7919,{},{map:m,floors:3+i%3,horde:1,time:'dusk',drop:i%2&&m!=='town'?'roof':'ground'});if(!q.zs.length)throw new Error(m+' '+i);}`, 1]
];
const browser = await launch(process.env.GL ? { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] } : {}); /* GL=1: 그래픽카드 없이도 WebGL로 그리게 해서 gpu.js를 점검한다(느리다) */ let bad = 0; if (shots) await mkdir(shots, { recursive: true });
const only = process.argv.slice(4), todo = CASES.filter(c => !only.length || only.some(k => c[0].includes(k))), total = todo.length;
async function run([name, code, sec, hash = '']) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 772 } }), page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message)); page.on('console', m => m.type() === 'error' && errs.push(m.text()));
  try {
    await page.goto(url + hash); await page.waitForFunction('typeof last !== "undefined" && last > 0', null, { timeout: 15000 });
    const r = await page.evaluate(`(()=>{${process.env.GL ? 'if(!Gpu.on)Gpu.flip();' : ''}${code};const t=performance.now();let n=0;for(;n<${sec * 60}&&game.mode!=='dead';n++){step(1/60);if(n%6===0)draw();}draw();
      const d=cx.getImageData(0,0,cv.width,cv.height).data,s=new Set();for(let i=0;i<d.length;i+=4*997)s.add(d[i]<<16|d[i+1]<<8|d[i+2]);return{mode:game.mode,ms:(performance.now()-t)/n,colors:s.size}})()`);
    if (r.colors < 8) errs.push(`화면이 거의 비었다(색 ${r.colors}개)`); if (shots) await writeFile(join(shots, name + '.png'), await page.locator('#game').screenshot());
    console.log(`${errs.length ? 'FAIL' : 'ok  '} ${name.padEnd(15)} mode=${r.mode} ${r.ms.toFixed(2)}ms/step`);
  } catch (e) { errs.push(e.message.split('\n')[0]); console.log(`FAIL ${name}`); }
  if (errs.length) { bad++; console.log('     ' + [...new Set(errs)].slice(0, 3).join('\n     ')); } await ctx.close();
}
await Promise.all([1, 2, 3].map(async () => { while (todo.length) await run(todo.shift()); })); // 셋씩 나란히
await browser.close(); server.close(); console.log(bad ? `${bad}개 실패` : `모두 통과 (${total}개)`); process.exit(bad ? 1 : 0);
