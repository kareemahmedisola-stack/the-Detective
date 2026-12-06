/* livefire.js - the live night fight of the Siege (the old Night Watch, merged into the Siege).
   The siege plan decides WHO attacks each gate (type, strength, what your orders already destroyed).
   This module lets you shoot them in real time, by ear. The share you stop changes the outcome.

   KEYS (defaults, all re-bindable from the Siege: Battle orders > 7):
     SPACE        fire at the gate you are facing
     LEFT / RIGHT turn the aim West <-> North <-> River (a tone and pan tell you where you face)
   Extras: 1 2 3 face a gate, Z X C face and fire at West, North, River, UP fires, DOWN or R reloads,
           H where are they, P or Esc pause, T assisted mode. */
(function (w) {
  'use strict';
  var D = document, rnd = Math.random, ri = function (n) { return Math.floor(rnd() * n); };
  var LN = ['West', 'North', 'River'], SC = ['W', 'N', 'R'], PAN = [-.85, 0, .85], NOTE = [330, 440, 554];

  var WEAPONS = [
    { id: 'pistol', n: 'Pistol', mag: 8, gap: .34, dmg: 1, rel: 1.3, what: '8 shots, steady. Free.' },
    { id: 'rifle', n: 'Rifle', mag: 6, gap: .5, dmg: 2, rel: 1.6, what: '6 shots. Every hit does double damage.' },
    { id: 'smg', n: 'Submachine gun', mag: 24, gap: .13, dmg: 1, rel: 1.8, what: '24 fast shots. Hold the fire key.' },
    { id: 'mg', n: 'Machine gun', mag: 60, gap: .085, dmg: 1, rel: 2.6, what: '60 rapid shots, then a long reload.' },
    { id: 'sniper', n: 'Sniper rifle', mag: 5, gap: .9, dmg: 4, rel: 2.2, what: '5 shots. Every hit does four damage. Best against engines and brutes.' },
    { id: 'rpg', n: 'Rocket launcher', mag: 1, gap: 1.2, dmg: 6, splash: 3, rel: 2.6, what: 'One rocket, slow reload. Six damage, and the blast hurts the next two enemies behind. Smashes rams and towers.' }
  ];
  var TYPES = {
    runner: { n: 'runner', hp: 1, spd: .16, dmg: 1, w: 1, em: '🏃' },
    raider: { n: 'raider', hp: 2, spd: .095, dmg: 2, w: 2, em: '⚔️' },
    sapper: { n: 'sapper', hp: 1, spd: .075, dmg: 3, w: 2, em: '💣' },
    brute: { n: 'armoured brute', hp: 4, spd: .06, dmg: 3, w: 4, em: '🛡️' },
    ram: { n: 'battering ram', hp: 6, spd: .05, dmg: 4, w: 6, em: '🐏' },
    tower: { n: 'siege tower', hp: 8, spd: .04, dmg: 5, w: 8, em: '🏰' },
    boat: { n: 'river boat', hp: 2, spd: .11, dmg: 2, w: 2, em: '🛶' },
    friend: { n: 'messenger', hp: 1, spd: .09, dmg: 0, w: 0, em: '🔔', friend: true }
  };

  /* ---------------- keys and settings (saved) ---------------- */
  var KEYS = { fire: ' ', left: 'ArrowLeft', right: 'ArrowRight' }, SET = { call: 1 };
  try { Object.assign(KEYS, JSON.parse(localStorage.getItem('lf_keys') || '{}')); Object.assign(SET, JSON.parse(localStorage.getItem('lf_set') || '{}')); } catch (e) {}
  function saveK() { try { localStorage.setItem('lf_keys', JSON.stringify(KEYS)); } catch (e) {} }
  function saveS() { try { localStorage.setItem('lf_set', JSON.stringify(SET)); } catch (e) {} }
  var NAMES = { ' ': 'Space', ArrowLeft: 'Left arrow', ArrowRight: 'Right arrow', ArrowUp: 'Up arrow', ArrowDown: 'Down arrow', Enter: 'Enter', Backspace: 'Backspace', ',': 'comma', '.': 'full stop', '/': 'slash', ';': 'semicolon', "'": 'apostrophe', '[': 'left bracket', ']': 'right bracket' };
  function keyName(k) { return NAMES[k] || (k.length === 1 ? k.toUpperCase() : k); }
  function nk(e) { var k = e.key; return k.length === 1 ? k.toLowerCase() : k; }
  var RESERVED = ['escape', 'tab', 'enter', 'backspace', 'p', 'r', 'h', 't', 'm', 'q', 'w', 'g', 'y', 'e', 'k', 'f', 'j', '?', 'z', 'x', 'c', '1', '2', '3', 'arrowup', 'arrowdown'];
  function rebind(speak) {
    return new Promise(function (res) {
      var steps = [['fire', 'FIRE'], ['left', 'turn LEFT'], ['right', 'turn RIGHT']], i = 0, K = {}, used = [];
      function ask(pre) { speak((pre || '') + 'Press the key you want to ' + steps[i][1] + '. Press Escape to keep your old keys.'); }
      function done(ok) { removeEventListener('keydown', onKey, true); res(ok); }
      function onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        var k = e.key; if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Dead', 'Process'].indexOf(k) >= 0) return;
        e.preventDefault(); e.stopPropagation();
        if (k === 'Escape') { speak('Keys unchanged.'); done(false); return; }
        var lk = nk(e);
        if (RESERVED.indexOf(lk.toLowerCase()) >= 0 || /^F\d+$/.test(k)) { speak(keyName(k) + ' is used for something else in the game. Choose another key.'); return; }
        if (used.indexOf(lk) >= 0) { speak('You already used that key. Choose another.'); return; }
        K[steps[i][0]] = lk; used.push(lk); i++;
        if (i >= steps.length) { KEYS.fire = K.fire; KEYS.left = K.left; KEYS.right = K.right; saveK(); speak('Done. Fire is ' + keyName(KEYS.fire) + '. Turn left is ' + keyName(KEYS.left) + '. Turn right is ' + keyName(KEYS.right) + '.'); done(true); }
        else ask(keyName(lk) + ' set. ');
      }
      addEventListener('keydown', onKey, true); ask('');
    });
  }

  /* ---------------- audio (own context, all synthesised) ---------------- */
  var AC = null, MS = null, NB = null;
  function ac() {
    if (!AC) { try { AC = new (w.AudioContext || w.webkitAudioContext)(); MS = AC.createDynamicsCompressor(); var g = AC.createGain(); g.gain.value = 1; MS.connect(g); g.connect(AC.destination); } catch (e) { return null; } }
    if (AC.state === 'suspended') try { AC.resume(); } catch (e) {} return AC;
  }
  function nbuf() { if (!NB) { NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate); var d = NB.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; } return NB; }
  function outN(pan, v) { var g = AC.createGain(); g.gain.value = v; if (AC.createStereoPanner) { var p = AC.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan || 0)); g.connect(p); p.connect(MS); } else g.connect(MS); return g; }
  function nz(t, d, type, f0, f1, v, pan) {
    if (!ac()) return; var s = AC.createBufferSource(); s.buffer = nbuf(); var f = AC.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    var g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + Math.min(.008, d / 4)); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f); f.connect(g); g.connect(outN(pan, v)); s.start(t, rnd()); s.stop(t + d + .05);
  }
  function os(t, d, type, f0, f1, v, pan) {
    if (!ac()) return; var o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    var g = AC.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .01); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g); g.connect(outN(pan, v)); o.start(t); o.stop(t + d + .05);
  }
  var now = function () { return AC ? AC.currentTime : 0; };
  var SND = {
    shot: function (id, v) { if (!ac()) return; v = v || 1; var t = now() + .005, big = id === 'rifle' || id === 'mg' || id === 'sniper' || id === 'rpg';
      if (id === 'rpg') { nz(t, .5, 'bandpass', 400, 2400, .6 * v, 0); os(t, .5, 'sawtooth', 220, 700, .12 * v, 0); nz(t + .5, 1, 'lowpass', 1000, 90, .9 * v, 0); os(t + .5, .8, 'sine', 95, 28, .9 * v, 0); return; }
      nz(t, big ? .2 : .1, 'highpass', big ? 900 : 1500, 300, .9 * v, 0); os(t, big ? .16 : .09, 'sine', big ? 160 : 210, 45, .9 * v, 0);
      if (id === 'pistol') nz(t + .02, .3, 'lowpass', 900, 150, .12 * v, 0); if (id === 'rifle') nz(t + .03, .6, 'bandpass', 1200, 300, .16 * v, 0);
      if (id === 'sniper') nz(t + .05, .9, 'bandpass', 1800, 400, .25 * v, 0); if (id === 'mg') os(t, .1, 'square', 110, 60, .12 * v, 0); },
    auto: function (l, big) { if (!ac()) return; var t = now() + .005; nz(t, big ? .16 : .09, 'highpass', big ? 900 : 1500, 300, .32, PAN[l]); os(t, .1, 'sine', big ? 150 : 200, 50, .3, PAN[l]); },
    click: function () { if (!ac()) return; var t = now() + .005; nz(t, .03, 'highpass', 2500, 2000, .5, 0); os(t, .03, 'square', 1800, 1500, .08, 0); },
    edge: function (l) { if (!ac()) return; var t = now() + .005; os(t, .07, 'triangle', 150, 110, .3, PAN[l]); },
    reload: function (dur) { if (!ac()) return; var t = now() + .02; nz(t, .05, 'highpass', 2200, 1800, .5, 0); os(t + dur * .45, .06, 'square', 900, 700, .12, 0); nz(t + dur * .45, .05, 'highpass', 2000, 1500, .5, 0); nz(t + dur - .1, .08, 'lowpass', 1500, 400, .7, 0); os(t + dur - .1, .1, 'sine', 150, 70, .5, 0); },
    aim: function (l, busy) { if (!ac()) return; var t = now() + .005; os(t, .09, 'sine', NOTE[l], NOTE[l], .25, PAN[l]); if (busy) os(t + .1, .08, 'sine', NOTE[l] * 1.5, NOTE[l] * 1.5, .2, PAN[l]); },
    hit: function (l, hv) { if (!ac()) return; var t = now() + .005; nz(t, .09, 'bandpass', 900, 400, .6, PAN[l]); os(t, .1, 'sine', hv ? 90 : 140, 60, .5, PAN[l]); },
    miss: function (l) { if (!ac()) return; var t = now() + .04; nz(t, .35, 'bandpass', 3000, 900, .3, PAN[l]); os(t + .12, .25, 'sine', 2200, 1400, .07, PAN[l]); },
    die: function (l, type) { if (!ac()) return; var t = now() + .02, p = PAN[l];
      if (type === 'sapper') { nz(t, .5, 'lowpass', 1200, 100, .9, p); os(t, .4, 'sine', 120, 35, .7, p); }
      else if (type === 'ram' || type === 'tower') { nz(t, .9, 'lowpass', 1400, 80, 1, p); os(t, .9, 'sine', 80, 28, .9, p); os(t + .1, .6, 'sawtooth', 200, 60, .2, p); }
      else if (type === 'brute') { nz(t, .25, 'bandpass', 1000, 500, .7, p); os(t, .5, 'sine', 90, 40, .7, p); os(t + .05, .4, 'triangle', 300, 90, .3, p); }
      else if (type === 'boat') { nz(t, .4, 'bandpass', 1500, 300, .6, p); os(t, .3, 'sine', 180, 70, .4, p); }
      else os(t, .3, 'triangle', 420, 110, .4, p); },
    breach: function (dmg) { if (!ac()) return; var t = now() + .01; nz(t, 1.1, 'lowpass', 900, 80, .9, 0); os(t, .9, 'sine', 90, 26, .9, 0); if (dmg >= 3) nz(t + .1, .6, 'lowpass', 600, 70, .6, 0); },
    bad: function () { if (!ac()) return; var t = now() + .01; os(t, .5, 'triangle', 311, 300, .35, 0); os(t, .5, 'triangle', 440, 420, .3, 0); os(t + .25, .6, 'triangle', 220, 200, .3, 0); },
    good: function () { if (!ac()) return; var t = now() + .01;[523, 659, 784].forEach(function (f, i) { os(t + i * .11, .4, 'sine', f, f, .28, 0); }); },
    horn: function () { if (!ac()) return; var t = now() + .01;[[196, 0], [262, .5], [330, 1]].forEach(function (a) { os(t + a[1], .5, 'sawtooth', a[0], a[0], .12, 0); os(t + a[1], .5, 'square', a[0] * 1.5, a[0] * 1.5, .05, 0); }); },
    thump: function () { if (!ac()) return; var t = now() + .01; os(t, .2, 'sine', 70, 45, .55, 0); },
    tick: function () { if (!ac()) return; var t = now() + .01; os(t, .05, 'sine', 900, 900, .15, 0); }
  };
  function step(e) { /* the sound of one enemy, once per beat; louder, faster, higher as it nears */
    var d = Math.min(1, e.d), p = PAN[e.lane] + (rnd() - .5) * .08, v = .08 + .8 * d * d, t = now() + .005;
    if (e.k === 'runner') { os(t, .06, 'triangle', 520 + 380 * d, 420 + 300 * d, v * .7, p); nz(t, .05, 'highpass', 2500, 2000, v * .5, p); }
    else if (e.k === 'raider') { os(t, .14, 'sine', 120, 70, v, p); nz(t, .1, 'lowpass', 500, 200, v * .7, p); nz(t + .04, .05, 'bandpass', 3200, 3000, v * .25, p); }
    else if (e.k === 'brute') { os(t, .3, 'sine', 72, 38, v * 1.1, p); nz(t + .02, .18, 'bandpass', 1000, 600, v * .5, p); os(t + .02, .12, 'square', 200, 160, v * .12, p); }
    else if (e.k === 'ram') { os(t, .35, 'sine', 55, 30, v * 1.3, p); nz(t, .25, 'lowpass', 700, 120, v * .8, p); os(t + .28, .3, 'sine', 50, 28, v * 1.1, p); }
    else if (e.k === 'tower') { os(t, .7, 'sawtooth', 95 + 25 * d, 60, v * .3, p); nz(t, .6, 'bandpass', 500, 260, v * .5, p); os(t + .1, .3, 'sine', 48, 34, v * .8, p); }
    else if (e.k === 'boat') { nz(t, .22, 'bandpass', 1400, 700, v * .6, p); os(t + .12, .12, 'sine', 240, 160, v * .3, p); }
    else if (e.k === 'friend') { os(t, .55, 'sine', 880, 880, v * .45, p); os(t, .45, 'sine', 1320, 1320, v * .25, p); }
    else if (e.k === 'sapper') { nz(t, .05, 'highpass', 3500, 3000, v * .5, p); os(t, .06, 'sawtooth', 900, 500, v * .1, p); }
  }
  function intervalOf(e) { var d = Math.min(1, e.d); return e.k === 'runner' ? .34 - .16 * d : e.k === 'raider' ? .85 - .5 * d : e.k === 'brute' ? 1.1 - .55 * d : e.k === 'ram' ? 1.3 - .5 * d : e.k === 'tower' ? 1.5 - .5 * d : e.k === 'boat' ? .6 - .25 * d : e.k === 'friend' ? 1.05 : .55 - .3 * d; }
  function humStart(e) {
    if (!ac()) return; var o = AC.createOscillator(), g = AC.createGain(), o2 = AC.createOscillator(); o.type = 'sawtooth'; o2.type = 'sine'; g.gain.value = 0;
    if (AC.createStereoPanner) { var p = AC.createStereoPanner(); p.pan.value = PAN[e.lane]; g.connect(p); p.connect(MS); } else g.connect(MS);
    var lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1200; o.connect(lp); lp.connect(g); o2.connect(g); o.start(); o2.start(); e.hum = { o: o, o2: o2, g: g };
  }
  function humSet(e) { if (!e.hum) return; var d = Math.min(1, e.d), t = AC.currentTime; e.hum.o.frequency.setTargetAtTime(90 + 260 * d, t, .05); e.hum.o2.frequency.setTargetAtTime(180 + 520 * d, t, .05); e.hum.g.gain.setTargetAtTime(.02 + .2 * d * d, t, .05); }
  function humStop(e) { if (!e.hum) return; try { e.hum.g.gain.setTargetAtTime(0, AC.currentTime, .03); e.hum.o.stop(AC.currentTime + .2); e.hum.o2.stop(AC.currentTime + .2); } catch (x) {} e.hum = null; }

  /* ---------------- composing a night from the siege plan ---------------- */
  function compose(x, day) {
    var t = x.type, info = x.info || {}, target = Math.max(2.5, x.A / 2.2), list = [], tot = 0, pool;
    function add(k) { list.push(k); tot += TYPES[k].w; }
    if (t === 'ladders') pool = ['runner', 'runner', 'raider', 'raider'];
    else if (t === 'ram') { if (!info.destroyed) add('ram'); pool = ['raider', 'raider', 'runner', 'brute']; }
    else if (t === 'tower') { if (!info.destroyed) add('tower'); pool = ['raider', 'raider', 'brute', 'runner']; }
    else if (t === 'sappers') pool = info.answer === 'mine' ? ['runner', 'raider'] : ['sapper', 'sapper', 'raider', 'runner'];
    else if (t === 'boats') pool = info.destroyed ? ['runner', 'raider'] : info.answer === 'boom' ? ['boat', 'raider', 'runner'] : ['boat', 'boat', 'raider', 'runner'];
    else pool = ['runner', 'raider'];
    if (day >= 4) pool.push('brute');
    var guard = 0; while (tot < target && guard++ < 80) add(pool[ri(pool.length)]);
    if (list.length < 2) add('runner');
    for (var i = list.length - 1; i > 0; i--) { var j = ri(i + 1), tmp = list[i]; list[i] = list[j]; list[j] = tmp; }
    return list;
  }

  /* ---------------- the live fight ---------------- */
  var CSS = '#lf .lane{position:relative;height:min(40vh,320px);min-height:220px;border:2px solid #5b3d3a;border-radius:.6rem;background:linear-gradient(#150f2a,#2a1c3c);overflow:hidden}' +
    '#lf .lane.aim{border-color:#f2c14e;box-shadow:0 0 0 3px rgba(242,193,78,.45) inset}#lf .lane .nm{position:absolute;top:.3rem;left:0;right:0;text-align:center;font-size:.72rem;letter-spacing:.12em;text-transform:uppercase;color:#c5b4b0}' +
    '#lf .lane .wall{position:absolute;left:0;right:0;bottom:0;height:12%;background:repeating-linear-gradient(90deg,#5b3d3a 0 18px,#463030 18px 20px);border-top:3px solid #8a5a50}' +
    '#lf .lane .xh{position:absolute;bottom:14%;left:50%;transform:translateX(-50%);font-size:1.4rem}#lf .en{position:absolute;left:50%;transform:translateX(-50%);font-size:2rem;line-height:1;transition:top .04s linear}' +
    '#lf .en.fr{filter:drop-shadow(0 0 6px #ffd400)}#lf .en .hp{display:block;margin:0 auto;height:4px;background:#7dd18b;border-radius:2px}' +
    '#lf #field{display:grid;grid-template-columns:repeat(3,1fr);gap:.5rem;margin:.6rem 0}#lf #field.shake{animation:shk .5s ease-out}' +
    '#lf .flash{animation:lff .18s}@keyframes lff{0%{background:#fff}100%{background:inherit}}#lf .fire{background:#c43c2e;border-color:#ff8a96;color:#fff;text-align:center;font-size:1.15rem;min-height:60px}';
  var running = null;
  function run(o) {
    return new Promise(function (resolve) {
      var root = o.root, say = o.say || function () {}, G, timer, lastT = performance.now(), lastCall = 0, over = false, T0 = 0;
      if (!D.getElementById('lf-css')) { var st = D.createElement('style'); st.id = 'lf-css'; st.textContent = CSS; D.head.appendChild(st); }
      var wp = WEAPONS.filter(function (x) { return x.id === o.weapon; })[0] || WEAPONS[0];
      var mult = (1 + .04 * o.day) * (o.assist ? .75 : 1);
      root.innerHTML = '<div id="lf"><h2 id="vh" tabindex="-1">Hold the wall</h2><p id="lf-hud" class="hint"></p>' +
        '<div id="field" aria-hidden="true">' + LN.map(function (n, i) { return '<div class="lane" id="ln' + i + '"><span class="nm">' + n + (i === 0 ? ' gate' : i === 1 ? ' wall' : ' gate') + '</span><span class="xh">🎯</span><div class="wall"></div></div>'; }).join('') + '</div>' +
        '<div class="row"><button class="btn fire" data-q="0" type="button">Shoot West</button><button class="btn fire" data-q="1" type="button">Shoot North</button><button class="btn fire" data-q="2" type="button">Shoot River</button></div>' +
        '<div class="row"><button class="btn" data-a="L" type="button">Turn left</button><button class="btn fire" id="lf-fire" type="button">FIRE</button><button class="btn" data-a="R" type="button">Turn right</button></div>' +
        '<div class="row"><button class="btn" id="lf-rel" type="button">Reload (R)</button><button class="btn" id="lf-hear" type="button">Where are they? (H)</button><button class="btn" id="lf-pause" type="button">Pause (P)</button></div>' +
        '<p class="hint">Fire: <kbd>' + keyName(KEYS.fire) + '</kbd> Turn left: <kbd>' + keyName(KEYS.left) + '</kbd> Turn right: <kbd>' + keyName(KEYS.right) + '</kbd>. Never shoot the bell.</p></div>';
      try { D.activeElement && D.activeElement.blur(); } catch (e) {}
      function $(s) { return root.querySelector(s); }
      var sec = {}; SC.forEach(function (s, i) { sec[s] = { total: 0, stopped: 0, leaked: 0, leakDmg: 0, count: 0 }; });
      G = { t: 0, queue: [], enemies: [], id: 0, aim: 1, ammo: wp.mag, reload: 0, nextShot: 0, paused: false, shots: 0, hits: 0, kills: 0, fS: 0, fK: 0, heart: 0, auto: [], end: 0 };
      /* build the queue */
      var counts = 0, lanes = SC.map(function (s) { var l = compose(o.st.sec[s], o.day); counts += l.length; return l; });
      var dur = Math.min(55, 20 + counts * 1.4);
      lanes.forEach(function (l, i) { l.forEach(function (k) { var T = TYPES[k], tt = (k === 'ram' || k === 'tower') ? 1 + rnd() * dur * .35 : 1.5 + rnd() * (dur - 1.5); G.queue.push({ t: tt, k: k, lane: i }); sec[SC[i]].total += T.w; sec[SC[i]].count++; }); });
      var nf = o.day >= 5 ? 2 : o.day >= 2 && rnd() < .6 ? 1 : 0; for (var f = 0; f < nf; f++) G.queue.push({ t: 5 + rnd() * (dur - 9), k: 'friend', lane: ri(3) });
      G.queue.sort(function (a, b) { return a.t - b.t; });
      /* guns already mounted on the walls help, at a lower level */
      var AUTO = { mg: [1.1, 1], smg: [1.7, 1], rifle: [2.4, 2], pistol: [3.4, 1] };
      SC.forEach(function (s, i) { var g = (o.gear || {})[s] || {}, best = ['mg', 'smg', 'rifle', 'pistol'].filter(function (k) { return g[k]; })[0];
        if (best) G.auto.push({ lane: i, id: best, gap: AUTO[best][0], dmg: AUTO[best][1], next: 2 });
        if (g.rpg) G.auto.push({ lane: i, id: 'rpg', gap: 6, dmg: 6, next: 4 });
        if (g.boat && i === 2) G.auto.push({ lane: i, id: 'boat', gap: 2.5, dmg: 2, next: 3 }); });

      function hud() { var st = 0, tt = 0; SC.forEach(function (s) { st += sec[s].stopped; tt += sec[s].total; });
        $('#lf-hud').textContent = wp.n + ' · ' + (G.reload > 0 ? 'Reloading' : 'Ammo ' + G.ammo) + ' · Facing ' + LN[G.aim] + ' · Stopped ' + st + ' of ' + tt + ' strength · Leaked ' + SC.reduce(function (a, s) { return a + sec[s].leaked; }, 0); }
      function call(t) { if (!SET.call) return; var n = performance.now(); if (n - lastCall < 650) return; lastCall = n; say(t); }
      function laneEl(i) { return $('#ln' + i); }
      function setAim(l, silent) { if (l < 0 || l > 2) { if (!silent) SND.edge(G.aim); return; } G.aim = l; for (var i = 0; i < 3; i++) laneEl(i).classList.toggle('aim', i === l); if (!silent) SND.aim(l, G.enemies.some(function (e) { return e.lane === l; })); hud(); }
      function shake() { var f = $('#field'); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
      function nearest(l) { var b = null; G.enemies.forEach(function (e) { if (e.lane === l && !TYPES[e.k].friend && (!b || e.d > b.d)) b = e; }); return b; }
      function nearestAny(l) { var b = null; G.enemies.forEach(function (e) { if (e.lane === l && (!b || e.d > b.d)) b = e; }); return b; }
      function removeE(e) { humStop(e); if (e.el && e.el.parentNode) e.el.parentNode.removeChild(e.el); G.enemies = G.enemies.filter(function (x) { return x !== e; }); }
      function spawn(q) {
        var T = TYPES[q.k], e = { id: ++G.id, k: q.k, lane: q.lane, d: 0, hp: T.hp, max: T.hp, nextSnd: 0, spd: T.spd * mult, el: null };
        var el = D.createElement('div'); el.className = 'en' + (T.friend ? ' fr' : ''); el.innerHTML = T.em + '<i class="hp"></i>'; laneEl(q.lane).appendChild(el); e.el = el; G.enemies.push(e);
        if (q.k === 'sapper') humStart(e);
        call(LN[q.lane] + (T.friend ? ' bell' : q.k === 'ram' || q.k === 'tower' || q.k === 'boat' ? ' ' + (q.k === 'boat' ? 'boats' : q.k) : ''));
      }
      function damage(e, dmg, byPlayer) {
        e.hp -= dmg; e.el.querySelector('.hp').style.width = Math.max(0, e.hp / e.max * 100) + '%';
        if (e.hp <= 0) kill(e, byPlayer);
      }
      function kill(e, byPlayer) {
        var T = TYPES[e.k]; setTimeout(function () { SND.die(e.lane, e.k); }, 90);
        if (T.friend) { G.fK++; SND.bad(); say('You shot the messenger at the ' + LN[e.lane] + '. The garrison saw it.'); shake(); removeE(e); return; }
        G.kills++; sec[SC[e.lane]].stopped += T.w; try { Arsenal.count('kill'); } catch (x) {}
        if (e.k === 'sapper') call('Sapper down'); else if (e.k === 'ram' || e.k === 'tower') call(T.n + ' destroyed');
        removeE(e); hud();
      }
      function reload(auto) { if (G.paused || over || G.reload > 0 || G.ammo >= wp.mag) return; G.reload = wp.rel; SND.reload(wp.rel); call(auto ? 'Empty. Reloading.' : 'Reloading.'); hud(); }
      function fire(l) {
        if (over || G.paused) return; if (l != null && l !== G.aim) setAim(l, true);
        var n = performance.now() / 1000; if (G.reload > 0) { SND.click(); return; } if (n < G.nextShot) return;
        if (G.ammo <= 0) { SND.click(); reload(true); return; }
        G.nextShot = n + wp.gap; G.ammo--; G.shots++; SND.shot(wp.id);
        var t = nearestAny(G.aim), lane = laneEl(G.aim);
        if (!t || t.d < .02) { setTimeout(function () { SND.miss(G.aim); }, 40); }
        else { G.hits++; setTimeout(function () { SND.hit(t.lane, t.hp > 3); }, 30); lane.classList.remove('flash'); void lane.offsetWidth; lane.classList.add('flash');
          if (wp.splash) { var behind = G.enemies.filter(function (x) { return x !== t && x.lane === t.lane && !TYPES[x.k].friend; }).sort(function (a, b) { return b.d - a.d; }).slice(0, 2); damage(t, wp.dmg, true); behind.forEach(function (b) { damage(b, wp.splash, true); }); }
          else damage(t, wp.dmg, true); }
        hud();
      }
      function hear() { var c = [0, 0, 0]; G.enemies.forEach(function (e) { c[e.lane]++; }); var nr = G.enemies.slice().sort(function (a, b) { return b.d - a.d; })[0];
        say((G.reload > 0 ? 'Reloading. ' : G.ammo + ' shots left. ') + 'Facing ' + LN[G.aim] + '. West ' + c[0] + ', North ' + c[1] + ', River ' + c[2] + '. ' + (nr ? 'Closest: ' + TYPES[nr.k].n + ' at the ' + LN[nr.lane] + '.' : 'None on the field yet.')); }
      function pause() { if (over) return; G.paused = !G.paused; $('#lf-pause').textContent = G.paused ? 'Resume (P)' : 'Pause (P)';
        if (G.paused) { G.enemies.forEach(function (e) { if (e.hum) e.hum.g.gain.setTargetAtTime(0, AC.currentTime, .02); }); say('Paused. Press P to resume.'); } else { lastT = performance.now(); say('Resumed.'); } }

      function tick() {
        if (over || G.paused) return; var t = performance.now(), dt = Math.min(.12, (t - lastT) / 1000); lastT = t; G.t += dt;
        if (G.reload > 0) { G.reload -= dt; if (G.reload <= 0) { G.reload = 0; G.ammo = wp.mag; call('Ready'); hud(); } }
        while (G.queue.length && G.queue[0].t <= G.t) spawn(G.queue.shift());
        var nt = now();
        G.auto.forEach(function (a) { if (G.t < a.next) return; var tg = a.id === 'boat' ? G.enemies.filter(function (e) { return e.lane === a.lane && e.k === 'boat'; })[0] : a.id === 'rpg' ? G.enemies.filter(function (e) { return e.lane === a.lane && (e.k === 'ram' || e.k === 'tower' || e.k === 'brute') && e.d > .3; })[0] : nearest(a.lane);
          if (!tg) { a.next = G.t + .4; return; } a.next = G.t + a.gap; if (a.id === 'rpg') SND.shot('rpg', .7); else SND.auto(a.lane, a.id !== 'pistol'); damage(tg, a.dmg, false); });
        G.enemies.slice().forEach(function (e) {
          e.d += e.spd * dt; if (nt >= e.nextSnd) { step(e); e.nextSnd = nt + intervalOf(e); } if (e.k === 'sapper') humSet(e);
          if (e.d >= 1) { var T = TYPES[e.k];
            if (T.friend) { G.fS++; try { Arsenal.count('friend'); } catch (x) {} SND.good(); say('The messenger reaches the ' + LN[e.lane] + ' gate with grain. The garrison cheers.'); removeE(e); }
            else { var s = sec[SC[e.lane]]; s.leaked++; s.leakDmg += T.dmg; SND.breach(T.dmg); shake(); call(LN[e.lane] + ' breached'); removeE(e); hud(); } }
          else if (e.el) e.el.style.top = (6 + e.d * 74) + '%'; });
        var left = SC.reduce(function (a, s) { return a + sec[s].leaked; }, 0);
        if (left >= 6) { G.heart -= dt; if (G.heart <= 0) { G.heart = .9; SND.thump(); setTimeout(SND.thump, 170); } }
        if (!G.queue.length && !G.enemies.length) { G.end += dt; if (G.end > 1.2) finish(); }
      }
      function finish() {
        if (over) return; over = true; clearInterval(timer); G.enemies.slice().forEach(humStop); removeEventListener('keydown', onKey, true); removeEventListener('blur', onBlur); running = null;
        var out = { sec: {}, kills: G.kills, shots: G.shots, hits: G.hits, friendSaved: G.fS, friendShot: G.fK, total: 0, stopped: 0 };
        SC.forEach(function (s) { out.sec[s] = sec[s]; out.total += sec[s].total; out.stopped += sec[s].stopped; });
        resolve(out);
      }
      function onBlur() { if (!over && !G.paused) pause(); }
      function onKey(e) {
        if (e.ctrlKey || e.metaKey || e.altKey) return; var k = e.key, lk = nk(e);
        if (k === 'Tab') return;
        var mine = true;
        if (lk === KEYS.fire) fire();
        else if (lk === KEYS.left) setAim(G.aim - 1);
        else if (lk === KEYS.right) setAim(G.aim + 1);
        else if (lk === 'escape' || lk === 'p') pause();
        else if (G.paused) mine = true;
        else if (lk === '1' || lk === '2' || lk === '3') setAim(+lk - 1);
        else if (lk === 'z') fire(0); else if (lk === 'x') fire(1); else if (lk === 'c') fire(2);
        else if (lk === 'arrowup') fire(); else if (lk === 'arrowdown' || lk === 'r') reload();
        else if (lk === 'h') hear();
        else if (lk === 't') { o.assist = !o.assist; mult = (1 + .04 * o.day) * (o.assist ? .75 : 1); G.enemies.forEach(function (x) { x.spd = TYPES[x.k].spd * mult; }); try { Sfx.setAssist && Sfx.setAssist(o.assist); } catch (x) {} say('Assisted mode ' + (o.assist ? 'on' : 'off')); }
        else mine = true;
        if (['q', 'w', 'g', 'y', 'e', 'k', 'f', 'j', '?'].indexOf(lk) >= 0 || /^F\d+$/.test(k)) mine = false;
        if (mine) { e.preventDefault(); e.stopPropagation(); if (D.activeElement && D.activeElement.tagName === 'BUTTON') D.activeElement.blur(); }
      }
      [].forEach.call(root.querySelectorAll('[data-q]'), function (b) { var l = +b.dataset.q; b.onpointerdown = function (e) { e.preventDefault(); fire(l); }; });
      [].forEach.call(root.querySelectorAll('[data-a]'), function (b) { b.onclick = function () { setAim(G.aim + (b.dataset.a === 'L' ? -1 : 1)); }; });
      $('#lf-fire').onpointerdown = function (e) { e.preventDefault(); fire(); };
      $('#lf-rel').onclick = function () { reload(); }; $('#lf-hear').onclick = hear; $('#lf-pause').onclick = pause;
      addEventListener('keydown', onKey, true); addEventListener('blur', onBlur);
      ac(); SND.horn(); setAim(1, true); hud();
      say('Hold the wall. ' + wp.n + ' ready. Fire with ' + keyName(KEYS.fire) + '. Turn with ' + keyName(KEYS.left) + ' and ' + keyName(KEYS.right) + '. You face the North wall.');
      lastT = performance.now(); timer = setInterval(tick, 40); running = { stop: finish };
    });
  }

  w.LiveFire = { run: run, WEAPONS: WEAPONS, keys: function () { return KEYS; }, keyName: keyName, rebind: rebind, settings: SET, saveSettings: saveS,
    toggleCalls: function () { SET.call = SET.call ? 0 : 1; saveS(); return SET.call; }, stop: function () { if (running) running.stop(); } };
})(window);
