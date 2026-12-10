// Builds web/index.html: strips TS types from the engine+AI, concatenates into one classic script, inlines into web/app.html.
import { stripTypeScriptTypes } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const strip = f => stripTypeScriptTypes(readFileSync(f, 'utf8'))
  .split('\n').filter(l => !/^import /.test(l)).map(l => l.replace(/^export /, '')).join('\n');
const engine = strip('engine/euchre.ts') + '\n' + strip('engine/ai.ts');
const peerjs = readFileSync('vendor/peerjs.min.js', 'utf8'); // peerjs@1.5.4, sha256 ad5d8870d1e389914f9cba8d35be313c4327c69ee0a221e482e9bf7621136fe5
const html = readFileSync('web/app.html', 'utf8').replace('/*ENGINE*/', () => engine).replace('/*FONT*/', () => readFileSync('vendor/bricolage.ttf').toString('base64')).replace('/*PEERJS*/', () => peerjs)
;
writeFileSync('web/index.html', html);
console.log('built web/index.html', html.length, 'bytes');
