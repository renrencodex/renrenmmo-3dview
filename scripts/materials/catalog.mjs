import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { loadEnv } from 'vite';
import { walk, indexTextures } from '../../server/material-files.js';

export const project = fileURLToPath(new URL('../../', import.meta.url));
const env = loadEnv('production', project, 'MATERIAL_');
export const source = path.resolve(project, env.MATERIAL_SOURCE_ROOT || '/root/workspace/material');
export const work = path.join(project, '.material-work');
export const store = path.join(project, 'material-store');
export const next = path.join(work, 'next');
export const hash = data => createHash('sha256').update(data).digest('hex');
export const script = name => fileURLToPath(new URL(name, import.meta.url));
export function readJSON(file, fallback) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
}
export function writeJSON(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + '.tmp', JSON.stringify(data) + '\n');
  fs.renameSync(file + '.tmp', file);
}
export function safePath(base, relative) {
  const file = path.resolve(base, relative);
  if (!file.startsWith(base + path.sep)) throw new Error('Path outside store: ' + relative);
  return file;
}

export function scan() {
  const input = fs.realpathSync(source);
  for (const dir of [work, store]) {
    if (dir === input || dir.startsWith(input + '/') || input.startsWith(dir + '/') ||
        (fs.existsSync(dir) && fs.lstatSync(dir).isSymbolicLink())) throw Error('Input and output must be separate directories');
  }
  if (fs.existsSync(next) && fs.lstatSync(next).isSymbolicLink()) throw Error('Invalid staging directory');
  fs.mkdirSync(work, { recursive: true });
  const cacheFile = path.join(work, 'hashes.json');
  const cache = readJSON(cacheFile, {});
  const files = [], archives = [];
  function add(base, file, archive) {
    const absolute = safePath(base, file.path);
    const stat = fs.statSync(absolute, { bigint:true });
    const stamp = [stat.ino, stat.size, stat.mtimeNs, stat.ctimeNs].join(':');
    if (cache[absolute]?.stamp !== stamp) {
      cache[absolute] = { stamp, sha:hash(fs.readFileSync(absolute)) };
    }
    const sha = cache[absolute].sha;
    const relative = archive ? archive.path + '.contents/' + file.path : file.path;
    const entry = { ...file, path:relative, pack:relative.split('/')[0], absolute, sha, archive:archive?.path };
    if (file.kind !== 'archive' || archive) {
      files.push(entry);
      return;
    }
    const unpacked = path.join(work, 'archives', sha);
    const marker = unpacked + '.json';
    if (!fs.existsSync(marker)) {
      fs.rmSync(unpacked, { force:true, recursive:true });
      fs.mkdirSync(unpacked, { recursive:true });
      const ignored = JSON.parse(execFileSync('python3', [script('archives.py'), absolute, unpacked]));
      writeJSON(marker, ignored);
    }
    const contents = [];
    walk(unpacked, contents);
    archives.push({ path:file.path, sha, ignored:readJSON(marker), extracted:contents.length });
    for (const member of contents) add(unpacked, member, entry);
  }
  const original = [];
  walk(source, original);
  for (const file of original) add(source, file);
  writeJSON(cacheFile, cache);
  // Original exports are always authoritative over duplicate archive entries.
  files.sort((a,b) => Number(!!a.archive)-Number(!!b.archive) || a.path.localeCompare(b.path,'zh-CN'));
  const exact = new Map(files.map(f => [f.path,f]));
  const lower = new Map(files.map(f => [f.path.toLowerCase(),f]));
  const native = files.filter(f => !f.archive);
  const legacy = indexTextures(native, new Map(native.map(f=>[f.path.toLowerCase(),f])));
  const images = new Map();
  for (const item of files.filter(f => f.kind === 'image')) {
    const key = (item.archive || item.pack) + '/' + item.name.toLowerCase();
    if (!images.has(key)) images.set(key, []);
    images.get(key).push(item);
  }
  function lookup(file, relative) {
    const normalized = path.posix.normalize(relative);
    const sibling = exact.get(normalized) || lower.get(normalized.toLowerCase());
    if (sibling && sibling.pack === file.pack && sibling.archive === file.archive) return sibling;
    if (!file.archive) return legacy.findTexture(normalized);
    const group = images.get(file.archive + '/' + path.basename(relative).toLowerCase());
    if (group && group.every(f => f.sha === group[0].sha)) return group[0];
    const originals = images.get(file.pack + '/' + path.basename(relative).toLowerCase());
    if (originals?.every(f => f.sha === originals[0].sha)) return originals[0];
    return legacy.findTexture(file.pack + '/FBX/' + path.basename(relative));
  }
  const models = files.filter(f => f.kind === 'model' || f.kind === 'source');
  const residual = files.filter(f => f.kind === 'image' || f.kind === 'document');
  const report = { original:original.length, base:models.filter(f=>!f.archive).length,
    archived:models.filter(f=>f.archive).length, formats:Object.fromEntries(
      [...new Set(models.map(f=>f.extension))].map(ext=>[ext,models.filter(f=>f.extension===ext).length])),
    other:residual.length, archives };
  writeJSON(path.join(work, 'scan.json'), report);
  console.log(JSON.stringify({ ...report, archives:archives.length }));
  return { files, models, residual, report, lookup, materialMaps:legacy.materialMaps };
}

// A loose binary blob lacks accessor layouts and cannot be decoded as a mesh.
// Keep its provenance and distinguish exact copies of already embedded buffers.
export function unreferencedFiles(files, entries) {
  const used = new Map();
  for (const entry of entries) {
    used.set(entry.input,entry.sha);
    for (const [name,digest] of Object.entries(entry.dependencies)) used.set(name,digest);
  }
  const byDigest = new Map();
  for (const [name,digest] of used) if (!byDigest.has(digest)) byDigest.set(digest,name);
  return files.filter(f=>!used.has(f.path)).map(f=>({
    input:f.path, sha:f.sha, size:f.size, duplicateOf:byDigest.get(f.sha) || null,
  }));
}
