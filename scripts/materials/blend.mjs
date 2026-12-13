import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { work, hash, script, readJSON, writeJSON } from './catalog.mjs';

export function bake(catalog, models) {
  const cache = path.join(work, 'blender');
  fs.mkdirSync(cache, {recursive: true});
  const version = hash(fs.readFileSync(script('blender.py')));
  const jobs = [];
  for (const file of models) {
    const images = Object.create(null);
    const refs = catalog.residual.filter(f => f.kind === 'image' && f.pack === file.pack && f.archive === file.archive);
    for (const ref of refs) (images[ref.name.toLowerCase()] ??= []).push(ref.absolute);
    const key = hash(JSON.stringify([version, file.path, file.sha, refs.map(f => [f.path, f.sha])]));
    file.baked = path.join(cache, key + '.glb');
    if (fs.existsSync(file.baked) && readJSON(file.baked + '.json')?.used) continue;
    jobs.push({ file:file.absolute, dest:file.baked, images });
  }
  if (!jobs.length) return;
  const queue = path.join(cache, 'jobs.json');
  writeJSON(queue, jobs);
  console.log('Blender', jobs.length);
  const log = fs.openSync(path.join(cache, 'blender.log'), 'a');
  try {
    execFileSync(process.env.BLENDER || 'blender', [
      '--background', '--factory-startup', '--disable-autoexec', '-t', '3',
      '--python-exit-code', '1', '--python', script('blender.py'), '--', queue
    ], {stdio: ['ignore', log, log]});
  } finally {
    fs.closeSync(log);
  }
  for (const {file, dest} of jobs) {
    const status = readJSON(dest + '.json');
    if (!status?.used) throw Error(file + ': ' + (status?.error || 'Blender export incomplete'));
  }
}
