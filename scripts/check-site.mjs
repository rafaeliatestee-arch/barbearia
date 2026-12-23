import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(projectRoot, 'dist');
const errors = [];
const assets = new Set();
let referenceCount = 0;
let ignoredCount = 0;

const display = file => relative(projectRoot, file).split(sep).join('/');
const lineAt = (source, offset) => source.slice(0, offset).split('\n').length;
const decodeEntities = value => value.replace(/&amp;/gi, '&')
  .replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)))
  .replace(/&#x([\da-f]+);/gi, (_, number) => String.fromCodePoint(parseInt(number, 16)));

async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (entry.name.startsWith('__qa')) {
      ignoredCount += 1;
      continue;
    }
    const fullPath = resolve(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(fullPath));
    else if (entry.isFile()) files.push(fullPath);
  }
  return files.sort();
}

async function checkReference(rawReference, owner, source, offset) {
  const reference = decodeEntities(rawReference).trim();
  // Anchors and URI schemes include data SVGs, mailto, tel, blob and external URLs.
  if (!reference || reference.startsWith('#') || reference.startsWith('//')
      || /^[a-z][a-z\d+.-]*:/i.test(reference)) return;
  const rawPath = reference.split(/[?#]/, 1)[0];
  if (!rawPath) return;
  let pathname;
  try {
    pathname = decodeURIComponent(rawPath);
  } catch {
    errors.push(display(owner) + ':' + lineAt(source, offset) + ' — URL local inválida: ' + reference);
    return;
  }
  const target = pathname.startsWith('/')
    ? resolve(dist, '.' + pathname)
    : resolve(dirname(owner), pathname);
  const fromDist = relative(dist, target);
  if (fromDist.startsWith('..' + sep) || fromDist === '..' || isAbsolute(fromDist)) {
    errors.push(display(owner) + ':' + lineAt(source, offset) + ' — referência fora de dist: ' + reference);
    return;
  }
  referenceCount += 1;
  assets.add(target);
  try {
    const info = await stat(target);
    if (info.isDirectory()) {
      const index = await stat(resolve(target, 'index.html'));
      if (!index.isFile()) throw new Error('index.html ausente');
    } else if (!info.isFile()) {
      throw new Error('não é um arquivo');
    }
  } catch {
    errors.push(display(owner) + ':' + lineAt(source, offset) + ' — arquivo ausente: ' + reference);
  }
}

async function checkHTML(file) {
  const source = await readFile(file, 'utf8');
  // Keep offsets stable while ignoring commented-out markup.
  const markup = source.replace(/<!--[\s\S]*?-->/g, match => match.replace(/[^\n]/g, ' '));
  const attribute = /\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+))/gi;
  for (const match of markup.matchAll(attribute)) {
    await checkReference(match[1] ?? match[2] ?? match[3], file, source, match.index);
  }
}

async function checkCSS(file) {
  const source = await readFile(file, 'utf8');
  const css = source.replace(/\/\*[\s\S]*?\*\//g, match => match.replace(/[^\n]/g, ' '));
  const url = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi;
  for (const match of css.matchAll(url)) {
    await checkReference(match[1] ?? match[2] ?? match[3], file, source, match.index);
  }
  // Quoted @import references do not use url(...).
  const imported = /@import\s+(?:"([^"]*)"|'([^']*)')/gi;
  for (const match of css.matchAll(imported)) {
    await checkReference(match[1] ?? match[2], file, source, match.index);
  }
}

try {
  const files = await walk(dist);
  if (!files.includes(resolve(dist, 'index.html'))) errors.push('dist/index.html está ausente.');
  const htmlFiles = files.filter(file => extname(file) === '.html');
  const cssFiles = files.filter(file => extname(file) === '.css');
  const jsFiles = files.filter(file => ['.js', '.mjs', '.cjs'].includes(extname(file)));
  for (const file of htmlFiles) await checkHTML(file);
  for (const file of cssFiles) await checkCSS(file);
  for (const file of jsFiles) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.error || result.status !== 0) {
      errors.push(display(file) + ' — JavaScript inválido:\n'
        + (result.error?.message || result.stderr || result.stdout || 'falha no node --check').trim());
    }
  }
  const sizes = await Promise.all(files.map(async file => (await stat(file)).size));
  const bytes = sizes.reduce((total, size) => total + size, 0);
  console.log('Verificados: ' + htmlFiles.length + ' HTML, ' + cssFiles.length + ' CSS e ' + jsFiles.length + ' JavaScripts.');
  console.log('Referências locais: ' + referenceCount + '; destinos únicos: ' + assets.size + '.');
  console.log('Pacote estático: ' + files.length + ' arquivos, ' + bytes + ' bytes (' + (bytes / 1024 / 1024).toFixed(2) + ' MiB).');
  if (ignoredCount) console.log('Entradas temporárias __qa ignoradas: ' + ignoredCount + '.');
  if (errors.length) {
    console.error('\nValidação falhou (' + errors.length + ' problema(s)):\n- ' + errors.join('\n- '));
    process.exitCode = 1;
  } else {
    console.log('Validação concluída. dist já está pronto para hospedagem estática; nenhuma compilação foi necessária.');
  }
} catch (error) {
  console.error('Falha ao validar o site: ' + error.message);
  process.exitCode = 1;
}
