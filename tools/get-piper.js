#!/usr/bin/env node
/* get-piper.js - downloads everything the game needs to speak with Piper, with no internet afterwards.

   Run once, on a computer with internet, from the game's folder:
       node tools/get-piper.js              the 4 default voices (about 250 MB)
       node tools/get-piper.js --all        all 6 voices
       node tools/get-piper.js --voices en_GB-alba-medium,en_US-ryan-medium
       node tools/get-piper.js --list       show the voices on offer
       node tools/get-piper.js --no-runtime voices only (the runtime is already there)

   It fills the piper/ folder and rewrites piper/voices.json with the voices that are really there.
   Needs Node 18 or newer. Nothing else to install. */
'use strict';
const fs = require('fs'), path = require('path');
const { Readable } = require('stream'), { pipeline } = require('stream/promises');

const OUT = path.join(__dirname, '..', 'piper');
const ORT_VER = '1.18.0';
const PH_PKG = '@diffusionstudio/piper-wasm', PH_VER = '1.0.0';
const HF = 'https://huggingface.co/rhasspy/piper-voices/resolve/main/';
const JSD = 'https://cdn.jsdelivr.net/npm/';

const VOICES = [
  { id: 'en_GB-alba-medium', label: 'Alba', gender: 'female', lang: 'en-GB', dir: 'en/en_GB/alba/medium', def: true },
  { id: 'en_GB-jenny_dioco-medium', label: 'Jenny', gender: 'female', lang: 'en-GB', dir: 'en/en_GB/jenny_dioco/medium', def: true },
  { id: 'en_GB-alan-medium', label: 'Alan', gender: 'male', lang: 'en-GB', dir: 'en/en_GB/alan/medium', def: true },
  { id: 'en_GB-northern_english_male-medium', label: 'Northern', gender: 'male', lang: 'en-GB', dir: 'en/en_GB/northern_english_male/medium', def: true },
  { id: 'en_US-amy-medium', label: 'Amy', gender: 'female', lang: 'en-US', dir: 'en/en_US/amy/medium', def: false },
  { id: 'en_US-ryan-medium', label: 'Ryan', gender: 'male', lang: 'en-US', dir: 'en/en_US/ryan/medium', def: false }
];

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };

if (flag('--list')) {
  VOICES.forEach((v) => console.log((v.def ? '* ' : '  ') + v.id + '  (' + v.gender + ', ' + v.lang + ')'));
  console.log('\n* = downloaded by default. --all downloads every voice.');
  process.exit(0);
}
if (typeof fetch !== 'function') { console.error('This needs Node 18 or newer (https://nodejs.org).'); process.exit(1); }

async function download(url, dest, tries) {
  tries = tries || 3;
  if (fs.existsSync(dest) && fs.statSync(dest).size > 0) { console.log('  have  ' + path.relative(OUT, dest)); return true; }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  for (let t = 1; t <= tries; t++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const total = +res.headers.get('content-length') || 0;
      let got = 0, last = 0;
      const src = Readable.fromWeb(res.body);
      src.on('data', (c) => {
        got += c.length;
        if (total && got - last > 4e6) { last = got; process.stdout.write('\r  get   ' + path.relative(OUT, dest) + '  ' + Math.round(got * 100 / total) + '%   '); }
      });
      await pipeline(src, fs.createWriteStream(dest + '.part'));
      fs.renameSync(dest + '.part', dest);
      process.stdout.write('\r  got   ' + path.relative(OUT, dest) + '  ' + (fs.statSync(dest).size / 1e6).toFixed(1) + ' MB        \n');
      return true;
    } catch (e) {
      try { fs.unlinkSync(dest + '.part'); } catch (x) {}
      console.log('\n  retry ' + t + '/' + tries + ' ' + url + ' (' + e.message + ')');
    }
  }
  console.log('  FAILED ' + url);
  return false;
}
async function listPackage(pkg, ver) {
  try {
    const r = await fetch('https://data.jsdelivr.com/v1/package/npm/' + pkg + '@' + ver + '/flat');
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()).files.map((f) => f.name);
  } catch (e) { console.log('  (could not list ' + pkg + ': ' + e.message + ')'); return null; }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let ok = true;

  if (!flag('--no-runtime')) {
    console.log('\n1. onnxruntime-web ' + ORT_VER + ' (runs the voice model in the page)');
    const files = await listPackage('onnxruntime-web', ORT_VER);
    let want = files ? files.filter((n) => /^\/dist\/(ort\.wasm\.min\.js|ort-wasm[^\/]*\.wasm)$/.test(n) && !/jsep/.test(n))
                     : ['/dist/ort.wasm.min.js', '/dist/ort-wasm-simd-threaded.wasm', '/dist/ort-wasm-simd.wasm', '/dist/ort-wasm.wasm', '/dist/ort-wasm-threaded.wasm'];
    if (!want.length) { console.log('  nothing matched in the package'); ok = false; }
    for (const n of want) ok = (await download(JSD + 'onnxruntime-web@' + ORT_VER + n, path.join(OUT, 'ort', path.basename(n)))) && ok;

    console.log('\n2. espeak-ng phonemizer (turns words into sounds)');
    const pf = await listPackage(PH_PKG, PH_VER);
    for (const f of ['piper_phonemize.js', 'piper_phonemize.wasm', 'piper_phonemize.data']) {
      let n = pf && pf.filter((x) => path.basename(x) === f).sort((a, b) => a.length - b.length)[0];
      if (!n) n = '/build/' + f;
      ok = (await download(JSD + PH_PKG + '@' + PH_VER + n, path.join(OUT, 'runtime', f))) && ok;
    }
  }

  let chosen = VOICES.filter((v) => v.def);
  if (flag('--all')) chosen = VOICES;
  if (val('--voices')) {
    const ids = val('--voices').split(',').map((s) => s.trim());
    chosen = VOICES.filter((v) => ids.includes(v.id));
    if (!chosen.length) { console.error('No voice matched. Use --list to see the names.'); process.exit(1); }
  }
  console.log('\n3. Voices (' + chosen.length + ')');
  for (const v of chosen) {
    const a = await download(HF + v.dir + '/' + v.id + '.onnx', path.join(OUT, 'voices', v.id + '.onnx'));
    const b = await download(HF + v.dir + '/' + v.id + '.onnx.json', path.join(OUT, 'voices', v.id + '.onnx.json'));
    ok = (a && b) && ok;
  }

  /* voices.json lists every voice whose two files are really present */
  const have = VOICES.filter((v) => fs.existsSync(path.join(OUT, 'voices', v.id + '.onnx')) && fs.existsSync(path.join(OUT, 'voices', v.id + '.onnx.json')));
  const manifest = {
    voices: have.map((v) => ({ id: v.id, label: v.label, gender: v.gender, lang: v.lang, model: v.id + '.onnx', config: v.id + '.onnx.json' }))
  };
  fs.writeFileSync(path.join(OUT, 'voices.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log('\npiper/voices.json now lists ' + have.length + ' voice(s): ' + have.map((v) => v.label).join(', '));
  console.log(ok ? '\nDone. Start the game with:  node serve.js --open' : '\nFinished with some failures. Run the command again; files already downloaded are kept.');
  process.exit(ok ? 0 : 2);
})();
