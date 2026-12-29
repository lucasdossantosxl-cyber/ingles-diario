// Monta www/ para o app: um pacote só, sem nada vindo da internet. O site não usa este arquivo.
import { build } from 'esbuild'; import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url)); process.chdir(root);
rmSync('www', { recursive: true, force: true }); mkdirSync('www');
const swap = { name: 'versao-do-app', setup: b => b.onResolve({ filter: /^\.\/(platform|sdk)\.js$/ }, a => ({ path: `${root}native/${a.path.slice(2)}` })) };
await build({ entryPoints: ['app.js', 'native/fonts.css'], entryNames: '[name]', bundle: true, format: 'esm', splitting: true, minify: true, target: ['chrome107', 'safari16'], supported: { 'top-level-await': true }, loader: { '.woff2': 'file' }, assetNames: '[name]', legalComments: 'linked', outdir: 'www', plugins: [swap], logLevel: 'warning' });
let html = readFileSync('index.html', 'utf8');
const change = (from, to) => { const n = html.replace(from, to); if (n === html) throw Error('index.html mudou: não achei ' + from); html = n; };
change(/<meta http-equiv="Content-Security-Policy"[^>]*>/, `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://api.github.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'">`);
change(/<link rel="preconnect"[^>]*>\n/, ''); change(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '<link rel="stylesheet" href="fonts.css">'); change(/<link rel="manifest"[^>]*>\n/, '');
if (/https:\/\/(fonts|www\.gstatic|apis)/.test(html)) throw Error('sobrou endereço externo');
writeFileSync('www/index.html', html);
for (const f of ['style.css', 'icon.svg', 'icon-192.png']) cpSync(f, 'www/' + f);
console.log('www/ pronto');
