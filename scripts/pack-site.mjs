// Junta em _site/ só o que o site usa. A lista vem do sw.js, então um arquivo esquecido lá quebra aqui, antes de publicar.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'; import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const files = new Set([...readFileSync('sw.js', 'utf8').match(/FILES = \[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).filter(f => f !== './'));
for (const f of [...files]) if (f.endsWith('.js')) for (const [, x] of readFileSync(f, 'utf8').matchAll(/from '\.\/([\w-]+\.js)'/g))
  if (!files.has(x)) throw Error(`${f} usa ${x}, que falta na lista do sw.js`);
rmSync('_site', { recursive: true, force: true }); mkdirSync('_site');
for (const f of [...files, 'sw.js', 'icon-512.png']) { if (!existsSync(f)) throw Error('falta ' + f); cpSync(f, '_site/' + f); }
console.log(`_site/ pronto, ${files.size + 2} arquivos`);
