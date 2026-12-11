// Run with Node. Optionally pass an older index.html to check for changes to match results.
// The scene tests exercise game logic without canvas drawing, audio or real-time callbacks.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {runInNewContext} = require('node:vm');

function game(file) {
  const noop = () => {};
  const handlers = {}, elements = new Map(), values = new Map();
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key)
  };
  function element(id) {
    if (['#callup', '#splash', '#retire', '#tut'].includes(id)) return null;
    if (!elements.has(id)) elements.set(id, {
      hidden: true, style: {setProperty: noop}, dataset: {},
      classList: {add: noop, remove: noop, toggle: noop, contains: () => false},
      setAttribute: noop, querySelectorAll: () => [], getContext: () => ({setTransform: noop}),
      getBoundingClientRect: () => ({left: 0, top: 0, width: 360, height: 560}),
      addEventListener: (name, fn) => { if (id === '#cv') handlers[name] = fn; }
    });
    return elements.get(id);
  }
  let now = 0, state = 1979;
  const math = Object.create(Math);
  math.random = () => (state = state * 16807 % 2147483647) / 2147483647;
  const document = {
    querySelector: element, querySelectorAll: () => [], createElement: element,
    getElementById: id => element('#' + id), addEventListener: noop, documentElement: element('html')
  };
  const host = {
    document, navigator: {webdriver: true}, localStorage: storage, sessionStorage: storage,
    Math: math, performance: {now: () => now}, addEventListener: noop,
    matchMedia: () => ({matches: false}), window: {addEventListener: noop},
    setTimeout: noop, clearTimeout: noop, setInterval: noop, clearInterval: noop,
    requestAnimationFrame: noop, cancelAnimationFrame: noop
  };
  const js = readFileSync(file, 'utf8').split('<script>')[1].split('</script>')[0];
  const api = runInNewContext(js + `
    ({
      Scene, ACT, NEW, GY, get play() { return G?.sc || M?.scene },
      get career() { return JSON.stringify(S) },
      get list() { return PRACTICE },
      get paused() { return !!M?.hold },
      createPlayer() { newGame('Test Player','Striker',NEW.look,NEW.club); S.mute=true; S.seen.stn=1 },
      fixture() { startMatch(); M.hold=false; M.intro=null; M.scene=Scene('pen',sceneOpts(2,{}),()=>{}) }
    })`, host, {filename: file});
  api.seed = n => { state = n; };
  api.tick = (sc, dt) => { now += dt * 1000; sc.update(dt); };
  api.events = handlers;
  return api;
}

const current = game(join(__dirname, '..', 'index.html'));
const baseline = process.argv[2] && game(process.argv[2]);
const weather = ['clear', 'clear', 'rain', 'snow', 'wind'];

// Exercise the same aim, release and tap gestures across all tiers.
function attempt(engine, index, tier, sky) {
  engine.seed(235678 + 12869 * tier + 1001 * sky + 137 * index);
  const [, name, type, options] = current.list[index];
  const o = {
    tier, sk: {power: 55, pace: 55, ctrl: 55, vision: 55, tech: 55}, energy: 100,
    look: engine.NEW.look, myCol: '#2362eb', homeCol: '#2362eb', oppCol: '#ed3b38',
    gkCol: '#ffae24', cele: 3, fame: 32, weather: weather[sky], wind: sky === 4 ? -84 : 0,
    night: sky === 1 || sky === 2, pk: {}, relT: 60, comp: 0, full: true, team: true,
    noReplay: true, ...options
  };
  let outcome, calls = 0, phase, age;
  const sc = engine.Scene(type, o, result => { outcome = result; calls++; });
  for (let frame = 0; frame < 1200 && !outcome; frame++) {
    age = phase === sc.ph ? age + 1 : 0;
    phase = sc.ph;
    const {me, b, hd, mates, tk, tkCov, drb, ballPos} = sc.debug();
    assert.ok(Number.isFinite(me.x + me.y + b.x + b.y + b.z), name);
    if (phase === 'aim' && (tk || drb || type === 'int') && age % 20 === 19) {
      const target = tk ? mates[1 - tkCov()] : {x: me.x + 12, y: me.y - 96};
      sc.down(180, 300);
      sc.move(180 + target.x - me.x, 300 + target.y - me.y);
      sc.up();
    } else if (phase === 'aim' && !tk && !drb && type !== 'int') {
      const flip = type === 'clear' || type === 'tackle';
      const aim = type === 'pass' && mates.length ? mates[0] : {x: 228, y: engine.GY};
      const angle = Math.atan2(aim.y - me.y, aim.x - me.x);
      if (age === 16) sc.down(180, 300);
      if (age >= 16) sc.move(180 - Math.cos(angle) * 102, 300 - Math.sin(angle) * (flip ? 99 : 102));
      if (hd ? sc.el >= hd.pre + hd.T - .005 : age === 43) sc.up();
    } else if (phase === 'contact' && age >= 42) {
      const p = ballPos();
      if (p.x > 120 && p.x < 240 && p.y > 320 && p.y < 470) {
        sc.down(p.x, p.y + .18 * p.r);
        sc.up();
      }
    } else if (type === 'int' && phase === 'fly' && age === 12) {
      sc.down(175, 340);
      sc.up();
    }
    engine.tick(sc, 1 / 60);
  }
  assert.equal(calls, 1, name + ' should finish once');
  return JSON.stringify(outcome);
}

assert.equal(current.list.length, 26);
let count = 0;
for (let index = 0; index < current.list.length; index++) {
  for (let tier = 0; tier < 5; tier++) for (let sky = 0; sky < weather.length; sky++) {
    const result = attempt(current, index, tier, sky);
    if (baseline) assert.equal(result, attempt(baseline, index, tier, sky),
      [current.list[index][1], tier, sky].join(' / '));
    count++;
  }
}
console.log(count, baseline ? 'results matched the baseline' : 'scenes completed');

const penalty = current.list.findIndex(item => item[1] === 'Penalty');
function replaySeconds(fps) {
  current.seed(12345);
  current.ACT.practiceStart(penalty);
  const sc = current.play, dt = 1 / fps;
  sc.down(180, 310);
  sc.move(137, 405);
  sc.up();
  let seconds = 0;
  for (let i = 0; current.play && i < 15 * fps; i++) {
    if (i === Math.round(.82 * fps)) {
      const point = sc.debug().ballPos();
      sc.down(point.x, point.y + .16 * point.r);
      sc.up();
    }
    if (sc.ph === 'replay') seconds += dt;
    current.tick(sc, dt);
  }
  assert.equal(sc.res, 'goal');
  assert.ok(!current.play && seconds > 1);
  current.ACT.practiceClose();
  return seconds;
}
const durations = [30, 60, 90, 120, 144].map(replaySeconds);
assert.ok(Math.max(...durations) - Math.min(...durations) <= .05);
assert.equal(current.career, 'null');
current.createPlayer();
const saved = current.career;
replaySeconds(60);
assert.equal(current.career, saved);

current.fixture();
const scene = current.play;
const event = {button: 0, pointerId: 1, clientX: 180, clientY: 300, preventDefault() {}};
current.events.pointerdown(event);
current.events.pointermove({...event, clientY: 390});
current.events.pointerup({...event, pointerId: 2});
assert.ok(scene.drag);
current.events.pointercancel(event);
current.events.pointerup(event);
assert.ok(!scene.drag && scene.ph === 'aim');
current.ACT.pause();
assert.ok(current.paused);
current.ACT.unpause();
assert.ok(!current.paused && scene === current.play);
current.events.pointerdown(event);
current.events.pointerup({...event, clientY: 390});
assert.equal(scene.ph, 'contact');
console.log('Replay timing, practice isolation, pause and pointer input passed');
