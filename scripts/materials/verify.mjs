import fs from 'node:fs';
import path from 'node:path';
import { work, hash, safePath, readJSON, writeJSON } from './catalog.mjs';
import { validate, decode } from './glb.mjs';

function stamp(file) {
  const stat = fs.lstatSync(file, {bigint:true});
  if (!stat.isFile()) throw Error('Expected regular file: ' + file);
  return [stat.dev,stat.ino,stat.size,stat.mtimeNs,stat.ctimeNs].join(':');
}

// A resumed conversion can reuse checks only for unchanged files that have
// already been read back, hashed and validated. No cache lives in the store.
export async function checkFiles(dir, entries, resume) {
  let cursor=0, checked=0, validated=0;
  async function worker() {
    while (cursor < entries.length) {
      const entry = entries[cursor++];
      if (entry.duplicate) continue;
      const file = safePath(dir,entry.output);
      const cache = path.join(work,'verified',hash(entry.output)+'.json');
      const token = stamp(file);
      const key = hash(JSON.stringify([token,entry.sha256,entry.size,entry.stats]));
      if (!resume || readJSON(cache)?.key !== key) {
        const data = await fs.promises.readFile(file);
        if (hash(data) !== entry.sha256 || data.length !== entry.size) throw Error('Checksum mismatch: '+file);
        if (entry.stats) {
          const stats = await validate(data);
          if (JSON.stringify(stats) !== JSON.stringify(entry.stats)) throw Error('GLB stats mismatch: '+file);
        }
        if (stamp(file)!==token) throw Error('File changed during validation: '+file);
        if (resume) writeJSON(cache,{key});
        validated++;
      }
      if (entry.preview) {
        const preview = safePath(dir,entry.preview.path);
        const data = fs.readFileSync(preview);
        if (hash(data) !== entry.preview.sha256) throw Error('Changed preview: '+file);
        for (const image of decode(data).json.images) {
          const rel = path.posix.join(path.posix.dirname(entry.output),decodeURIComponent(image.uri));
          if (!fs.existsSync(safePath(dir,rel))) throw Error('Missing preview texture: '+rel);
        }
      }
      if (++checked%250===0) console.log('Checked',checked);
    }
  }
  await Promise.all(Array.from({length:4},worker));
  console.log({checked,validated});
}
