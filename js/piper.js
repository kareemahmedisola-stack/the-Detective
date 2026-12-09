/* piper.js - offline Piper neural voices for every game in the package

   HOW IT WORKS
   Every game already talks through the browser's speechSynthesis. This file replaces speechSynthesis
   and SpeechSynthesisUtterance with look-alikes, so no game needs rewriting:
     - If Piper is installed (the piper/ folder holds voices.json and the voice files), the game's
       speech is made by Piper, running inside the page. No internet, no Microsoft or Google voices.
     - If Piper is not installed, still loading, or fails, the call passes straight to the browser's own
       voices exactly as before. Non-English lines (Hausa, Yoruba, Igbo greetings) also use the browser.

   Load this file FIRST, before every other script on the page.

   Inside a game iframe the engine of the menu page (parent) is shared, so the voice model is loaded once.

   SWITCHES (type in the address bar, or call Piper.setMode)
     ?piper=off      use browser voices only (remembered)
     ?piper=on       turn Piper back on
     ?native=1       also list the browser voices next to the Piper ones (remembered; ?native=0 undoes it)

   PUBLIC API  window.Piper = { status(), voices(), error(), init(), preload(cb), setMode(m), say(text), engine }
*/
(function (w) {
  'use strict';
  if (w.__piperShim) return;
  w.__piperShim = true;

  var D = w.document;
  var native = null, NativeUtt = w.SpeechSynthesisUtterance || null;
  try { native = w.speechSynthesis || null; } catch (e) { native = null; }
  var cs = D && D.currentScript;
  var SRC = cs && cs.src ? cs.src : '';
  var ROOT = SRC ? new URL('../piper/', SRC).href : 'piper/';
  function noop() {}
  function store(k, v) { try { if (v === undefined) return w.localStorage.getItem(k); if (v === null) w.localStorage.removeItem(k); else w.localStorage.setItem(k, v); } catch (e) {} return null; }

  /* ---- switches from the address bar ---- */
  try {
    var qs = new URLSearchParams(w.location.search);
    if (qs.get('piper') === 'off') store('piper_mode', 'off');
    if (qs.get('piper') === 'on') store('piper_mode', null);
    if (qs.get('native') === '1') store('piper_native', '1');
    if (qs.get('native') === '0') store('piper_native', null);
  } catch (e) {}

  /* =====================================================================================
     ENGINE: loads onnxruntime-web, the espeak phonemizer and the voice models, makes audio
     ===================================================================================== */
  function createEngine() {
    var E = { status: 'idle', error: '', voices: [], listeners: [] };
    var RT = ROOT + 'runtime/', ORT = ROOT + 'ort/', VO = ROOT + 'voices/';
    var ort = null, phWasm = null, phData = null, phFactory = null;
    var sess = {}, order = [], MAXSESS = 3;
    var ctx = null, chain = Promise.resolve(), initP = null;

    function set(s, err) {
      E.status = s; if (err) { E.error = String((err && err.message) || err); try { console.warn('[Piper]', E.error); } catch (x) {} }
      E.listeners.slice().forEach(function (f) { try { f(s); } catch (x) {} });
    }
    E.on = function (f) { E.listeners.push(f); };
    E.off = function (f) { E.listeners = E.listeners.filter(function (g) { return g !== f; }); };

    function getJSON(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' (' + r.status + ')'); return r.json(); }); }
    function getBuf(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u + ' (' + r.status + ')'); return r.arrayBuffer(); }); }
    function loadScript(u) {
      return new Promise(function (res, rej) {
        var s = D.createElement('script'); s.src = u; s.onload = res;
        s.onerror = function () { rej(new Error('cannot load ' + u)); }; D.head.appendChild(s);
      });
    }

    E.init = function () {
      if (initP) return initP;
      if (store('piper_mode') === 'off') { set('off'); return (initP = Promise.resolve(false)); }
      set('loading');
      initP = getJSON(ROOT + 'voices.json').then(function (m) {
        var list = (m && m.voices) || [];
        if (!list.length) throw new Error('Piper is not installed yet (piper/voices.json lists no voices). Run: node tools/get-piper.js');
        E.voices = list;
        return loadScript(ORT + 'ort.wasm.min.js');
      }).then(function () {
        ort = w.ort; if (!ort) throw new Error('onnxruntime-web did not load');
        ort.env.wasm.wasmPaths = ORT; ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
        return loadScript(RT + 'piper_phonemize.js').catch(function () { return null; });
      }).then(function () {
        if (typeof w.createPiperPhonemize === 'function') { phFactory = w.createPiperPhonemize; return; }
        return import(RT + 'piper_phonemize.js').then(function (mod) { phFactory = mod.default || mod.createPiperPhonemize; });
      }).then(function () {
        if (typeof phFactory !== 'function') throw new Error('piper_phonemize.js has no createPiperPhonemize');
        return Promise.all([getBuf(RT + 'piper_phonemize.wasm'), getBuf(RT + 'piper_phonemize.data')]);
      }).then(function (a) {
        phData = a[1];
        return WebAssembly.compile(a[0]).then(function (m) { phWasm = m; }, function () { phWasm = null; });
      }).then(function () {
        return session(E.voices[0]);           /* the narrator's model must be loaded before we call Piper "ready" */
      }).then(function () { set('ready'); return true; })
        .catch(function (err) { set('failed', err); return false; });
      return initP;
    };

    /* ---- voice sessions (at most MAXSESS models in memory) ---- */
    function voiceById(id) { for (var i = 0; i < E.voices.length; i++) if (E.voices[i].id === id) return E.voices[i]; return null; }
    function session(v) {
      if (sess[v.id]) { order = order.filter(function (i) { return i !== v.id; }); order.push(v.id); return sess[v.id].p; }
      var p = Promise.all([getJSON(VO + v.config), getBuf(VO + v.model)]).then(function (a) {
        return ort.InferenceSession.create(new Uint8Array(a[1]), { executionProviders: ['wasm'] }).then(function (s) { return { s: s, cfg: a[0] }; });
      });
      sess[v.id] = { p: p }; order.push(v.id);
      p.catch(function () { delete sess[v.id]; order = order.filter(function (i) { return i !== v.id; }); });
      while (order.length > MAXSESS) {
        var old = order.shift(), o = sess[old]; delete sess[old];
        if (o) o.p.then(function (x) { try { x.s.release(); } catch (e) {} }, noop);
      }
      return p;
    }

    /* ---- text to phoneme ids using the espeak-ng WebAssembly build ---- */
    function phonemize(text, espeakVoice) {
      return new Promise(function (resolve, reject) {
        var done = false;
        var t = setTimeout(function () { if (!done) { done = true; reject(new Error('phonemizer timed out')); } }, 20000);
        var opts = {
          print: function (line) {
            if (done) return;
            try { var j = JSON.parse(line); if (j && j.phoneme_ids) { done = true; clearTimeout(t); resolve(j.phoneme_ids); } } catch (e) {}
          },
          printErr: noop,
          locateFile: function (f) {
            if (/\.wasm$/.test(f)) return RT + 'piper_phonemize.wasm';
            if (/\.data$/.test(f)) return RT + 'piper_phonemize.data';
            return RT + f;
          },
          getPreloadedPackage: function () { return phData; }
        };
        if (phWasm) opts.instantiateWasm = function (imports, success) {
          WebAssembly.instantiate(phWasm, imports).then(function (inst) { success(inst, phWasm); });
          return {};
        };
        phFactory(opts).then(function (m) {
          try { m.callMain(['-l', espeakVoice, '--input', JSON.stringify([{ text: text }]), '--espeak_data', '/espeak-ng-data']); }
          catch (e) { /* callMain ends with an exit status; the answer already came through print */ }
          setTimeout(function () { if (!done) { done = true; clearTimeout(t); reject(new Error('phonemizer gave no ids')); } }, 50);
        }, function (err) { if (!done) { done = true; clearTimeout(t); reject(err); } });
      });
    }

    /* ---- one piece of text to audio. Calls are queued one at a time (one WebAssembly thread) ---- */
    E.synth = function (voiceId, text, lengthScale, stale) {
      var run = function () {
        if (stale && stale()) return null;
        var v = voiceById(voiceId) || E.voices[0];
        return session(v).then(function (x) {
          if (stale && stale()) return null;
          var cfg = x.cfg, inf = cfg.inference || {};
          return phonemize(text, (cfg.espeak && cfg.espeak.voice) || 'en-us').then(function (ids) {
            if (stale && stale()) return null;
            var n = ids.length;
            var feeds = {
              input: new ort.Tensor('int64', BigInt64Array.from(ids, function (i) { return BigInt(i); }), [1, n]),
              input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(n)]), [1]),
              scales: new ort.Tensor('float32', Float32Array.from([
                inf.noise_scale != null ? inf.noise_scale : 0.667,
                lengthScale * (inf.length_scale || 1),
                inf.noise_w != null ? inf.noise_w : 0.8]), [3])
            };
            if ((cfg.num_speakers || 1) > 1) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(v.sid || 0)]), [1]);
            return x.s.run(feeds).then(function (out) {
              var t = out.output || out[Object.keys(out)[0]];
              var pcm = Float32Array.from(t.data), pk = 0, i;
              for (i = 0; i < pcm.length; i++) { var a = Math.abs(pcm[i]); if (a > pk) pk = a; }
              if (pk > 0 && pk < 0.6) { var g = Math.min(0.85 / pk, 2.5); for (i = 0; i < pcm.length; i++) pcm[i] *= g; }
              return { pcm: pcm, sr: (cfg.audio && cfg.audio.sample_rate) || 22050 };
            });
          });
        });
      };
      var p = chain.then(run);
      chain = p.then(noop, noop);
      return p;
    };

    /* ---- playback ---- */
    function ac() {
      if (!ctx) { var C = w.AudioContext || w.webkitAudioContext; if (!C) return null; ctx = new C(); }
      if (ctx.state === 'suspended') ctx.resume().catch(noop);
      return ctx;
    }
    E.unlock = function () { if (E.status !== 'off' && E.status !== 'failed') ac(); };
    E.play = function (pcm, sr, rate, vol, done) {
      var c = ac(); if (!c) { setTimeout(done, 0); return { stop: noop }; }
      var b = c.createBuffer(1, pcm.length, sr); b.copyToChannel(pcm, 0);
      var s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
      var g = c.createGain(); g.gain.value = vol; s.connect(g); g.connect(c.destination);
      var fin = false, tm;
      function end() { if (fin) return; fin = true; clearTimeout(tm); try { g.disconnect(); } catch (e) {} done(); }
      s.onended = end;
      tm = setTimeout(end, (pcm.length / sr / rate) * 1000 + 2500);   /* safety net if the context stays suspended */
      s.start();
      return { stop: function () { fin = true; clearTimeout(tm); s.onended = null; try { s.stop(); } catch (e) {} try { g.disconnect(); } catch (e) {} } };
    };
    E.pause = function () { if (ctx && ctx.state === 'running') ctx.suspend().catch(noop); };
    E.resume = function () { if (ctx && ctx.state === 'suspended') ctx.resume().catch(noop); };

    /* ---- save every voice file in the browser cache so the game works with no network ---- */
    E.preload = function (cb) {
      cb = cb || noop;
      return E.init().then(function (ok) {
        if (!ok) throw new Error(E.error || 'Piper is not available');
        var urls = [];
        E.voices.forEach(function (v) { urls.push([VO + v.config, v.label + ' settings'], [VO + v.model, v.label + ' voice']); });
        var i = 0;
        function next() {
          if (i >= urls.length) return Promise.resolve(urls.length);
          var u = urls[i++]; cb(i, urls.length, u[1]);
          return fetch(u[0]).then(function (r) { if (!r.ok) throw new Error(u[0] + ' (' + r.status + ')'); return r.arrayBuffer(); }).then(next);
        }
        return next();
      });
    };
    return E;
  }

  /* =====================================================================================
     SHIM: speechSynthesis / SpeechSynthesisUtterance look-alikes for this window
     ===================================================================================== */
  var engine = null;
  try { if (w.parent && w.parent !== w && w.parent.__piperEngine) engine = w.parent.__piperEngine; } catch (e) { engine = null; }
  if (!engine) { engine = createEngine(); w.__piperEngine = engine; }

  var mixNative = store('piper_native') === '1';
  var Q = [], cur = null, gen = 0, VC = null, vcL = [];

  function Utt(text) {
    this.text = text == null ? '' : String(text);
    this.lang = ''; this.pitch = 1; this.rate = 1; this.volume = 1; this.voice = null;
    this.onstart = this.onend = this.onerror = this.onboundary = this.onpause = this.onresume = this.onmark = null;
    this._l = {};
  }
  Utt.prototype.addEventListener = function (t, f) { (this._l[t] = this._l[t] || []).push(f); };
  Utt.prototype.removeEventListener = function (t, f) { this._l[t] = (this._l[t] || []).filter(function (g) { return g !== f; }); };
  Utt.prototype.dispatchEvent = function (e) { fire(this, e.type, e); return true; };

  function fire(u, type, extra) {
    var ev = extra || {}; ev.type = type; ev.target = u; ev.utterance = u;
    try { var h = u['on' + type]; if (typeof h === 'function') h.call(u, ev); } catch (e) {}
    ((u._l && u._l[type]) || []).slice().forEach(function (f) { try { f.call(u, ev); } catch (e) {} });
  }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  var pvCache = null, pvFor = null;
  function piperVoices() {
    if (pvFor === engine.voices && pvCache) return pvCache;
    pvFor = engine.voices;
    pvCache = engine.voices.map(function (v, i) {
      var g = v.gender === 'male' ? 'male' : 'female';
      return {
        name: 'Piper Natural ' + v.label + ' (' + g + ', ' + (v.lang === 'en-US' ? 'US' : 'UK') + ', offline)',
        lang: v.lang || 'en-GB', voiceURI: 'piper:' + v.id, localService: true, default: i === 0, _piper: v
      };
    });
    return pvCache;
  }
  function piperActive() { return engine.status === 'ready'; }

  function getVoices() {
    var nat = []; try { nat = native ? native.getVoices() : []; } catch (e) {}
    if (engine.status === 'idle') engine.init();
    if (!piperActive()) return nat;
    var pv = piperVoices();
    return mixNative ? pv.concat(nat) : pv;
  }
  function fireVC() {
    var e = { type: 'voiceschanged' };
    try { if (VC) VC.call(syn, e); } catch (x) {}
    vcL.slice().forEach(function (f) { try { f.call(syn, e); } catch (x) {} });
  }
  function onStatus(s) { if (s === 'ready' || s === 'failed' || s === 'off') fireVC(); }
  engine.on(onStatus);
  if (native && native.addEventListener) native.addEventListener('voiceschanged', function () { if (!(piperActive() && !mixNative)) fireVC(); });

  function wantsPiper(u) {
    if (u.voice && !u.voice._piper) return false;                       /* a browser voice was picked */
    if (u.lang && !/^en/i.test(u.lang) && !(u.voice && u.voice._piper)) return false;   /* Hausa, Yoruba, Igbo ... */
    return true;
  }
  function toNative(u, onDone) {
    if (!native || !NativeUtt) return null;
    var n = new NativeUtt(u.text);
    n.rate = u.rate; n.pitch = u.pitch; n.volume = u.volume;
    if (u.lang) n.lang = u.lang;
    if (u.voice && !u.voice._piper) n.voice = u.voice;
    n.onstart = function (e) { fire(u, 'start', {}); };
    n.onboundary = function (e) { fire(u, 'boundary', { charIndex: e.charIndex }); };
    n.onend = function () { if (onDone) onDone(); else fire(u, 'end', {}); };
    n.onerror = function (e) { if (onDone) onDone('error'); else fire(u, 'error', { error: (e && e.error) || 'synthesis-failed' }); };
    return n;
  }

  function splitText(t) {
    t = String(t || '').replace(/\s+/g, ' ').trim();
    if (!t) return [];
    var parts = t.match(/[^.!?;:]+[.!?;:]*\s*/g) || [t], out = [], buf = '';
    parts.forEach(function (p) {
      if ((buf + p).length > 230 && buf) { out.push(buf.trim()); buf = p; } else buf += p;
    });
    if (buf.trim()) out.push(buf.trim());
    return out;
  }

  function enqueue(u, piper) {
    var g = gen, j = { u: u, piper: piper, fin: false, h: null };
    if (piper) {
      var v = (u.voice && u.voice._piper) || engine.voices[0];
      var rate = clamp(u.rate || 1, 0.5, 2.5), pr = clamp(Math.pow(u.pitch || 1, 0.8), 0.8, 1.25);
      var ls = clamp(pr / rate, 0.35, 2.2);
      j.pr = pr; j.vol = clamp(u.volume == null ? 1 : u.volume, 0, 1);
      j.chunks = splitText(u.text).map(function (c) {
        return { text: c, p: engine.synth(v.id, c, ls, function () { return g !== gen; }) };
      });
    }
    Q.push(j); pump();
  }

  function pump() {
    if (cur || !Q.length) return;
    var j = Q[0], g = gen; cur = j;
    function done(err) {
      if (j.fin || g !== gen) return;
      j.fin = true; Q.shift(); cur = null;
      if (err) fire(j.u, 'error', { error: err }); else fire(j.u, 'end', {});
      pump();
    }
    fire(j.u, 'start', {});
    if (!j.piper) return runNative(j, done);
    var i = 0;
    (function nextChunk() {
      if (g !== gen || j.fin) return;
      if (i >= j.chunks.length) return done();
      var c = j.chunks[i++];
      c.p.then(function (r) {
        if (g !== gen || j.fin) return;
        if (!r) return nextChunk();
        j.h = engine.play(r.pcm, r.sr, j.pr, j.vol, nextChunk);
      }).catch(function (err) {
        if (g !== gen || j.fin) return;
        try { console.warn('[Piper] speaking this piece with the browser voice instead:', err && err.message); } catch (x) {}
        var n = native && NativeUtt ? new NativeUtt(c.text) : null;
        if (!n) return nextChunk();
        n.rate = j.u.rate; n.volume = j.u.volume; n.onend = n.onerror = nextChunk;
        j.h = { stop: function () { try { native.cancel(); } catch (e) {} } };
        native.speak(n);
      });
    })();
  }
  function runNative(j, done) {
    var n = toNative(j.u, done);
    if (!n) return done('synthesis-unavailable');
    var tm = setTimeout(function () { done(); }, Math.max(4000, String(j.u.text).length * 130));
    var od = n.onend, oe = n.onerror;
    n.onend = function () { clearTimeout(tm); od(); }; n.onerror = function () { clearTimeout(tm); oe(); };
    native.speak(n);
  }

  var syn = {
    speak: function (u) {
      if (!u) return;
      if (!(u instanceof Utt) && NativeUtt && u instanceof NativeUtt) { if (native) native.speak(u); return; }
      if (engine.status === 'idle') engine.init();
      var piper = piperActive() && wantsPiper(u);
      if (!piper && !Q.length && !cur) {              /* nothing of ours is playing: pass straight to the browser */
        var n = toNative(u);
        if (n) native.speak(n); else fire(u, 'error', { error: 'synthesis-unavailable' });
        return;
      }
      enqueue(u, piper);
    },
    cancel: function () {
      gen++;
      var q = Q.slice(), c = cur; Q = []; cur = null;
      if (c && c.h) c.h.stop();
      try { if (native) native.cancel(); } catch (e) {}
      q.forEach(function (j) { if (!j.fin) { j.fin = true; fire(j.u, 'error', { error: 'canceled' }); } });
    },
    pause: function () { try { if (native) native.pause(); } catch (e) {} engine.pause(); },
    resume: function () { try { if (native) native.resume(); } catch (e) {} engine.resume(); },
    getVoices: getVoices,
    addEventListener: function (t, f) { if (t === 'voiceschanged') vcL.push(f); },
    removeEventListener: function (t, f) { vcL = vcL.filter(function (g) { return g !== f; }); }
  };
  Object.defineProperty(syn, 'onvoiceschanged', { get: function () { return VC; }, set: function (f) { VC = f; }, enumerable: true });
  Object.defineProperty(syn, 'speaking', { get: function () { return !!cur || Q.length > 0 || !!(native && native.speaking); }, enumerable: true });
  Object.defineProperty(syn, 'pending', { get: function () { return Q.length > (cur ? 1 : 0) || !!(native && native.pending); }, enumerable: true });
  Object.defineProperty(syn, 'paused', { get: function () { return !!(native && native.paused); }, enumerable: true });

  try { Object.defineProperty(w, 'speechSynthesis', { configurable: true, get: function () { return syn; } }); }
  catch (e) { try { w.speechSynthesis = syn; } catch (x) {} }
  w.SpeechSynthesisUtterance = Utt;

  /* the browser only lets audio start after a key press or click */
  ['keydown', 'pointerdown', 'touchstart', 'click'].forEach(function (ev) { w.addEventListener(ev, function () { engine.unlock(); }, true); });

  /* a game page that closes must not leave its voice running or its listeners behind */
  w.addEventListener('pagehide', function () { try { syn.cancel(); } catch (e) {} engine.off(onStatus); });

  w.Piper = {
    engine: engine,
    status: function () { return engine.status; },
    error: function () { return engine.error; },
    voices: function () { return piperActive() ? piperVoices() : []; },
    init: function () { return engine.init(); },
    preload: function (cb) { return engine.preload(cb); },
    setMode: function (m) {
      if (m === 'off') store('piper_mode', 'off'); else store('piper_mode', null);
      store('piper_native', mixNative ? '1' : null);
      try { w.location.reload(); } catch (e) {}
    },
    say: function (text, voiceIndex) {
      var u = new Utt(text), v = piperVoices()[voiceIndex || 0]; if (v) u.voice = v;
      syn.cancel(); syn.speak(u);
    }
  };
})(window);
