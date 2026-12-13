import fs from 'node:fs';
import path from 'node:path';
import { scan, source, checkSeparateOutput, work, next, hash, safePath, readJSON, writeJSON, script, unreferencedFiles } from './catalog.mjs';
import { defaultRoot } from '../../server/material-paths.js';
import { bake } from './blend.mjs';
import { pack, validate } from './glb.mjs';
import { checkFiles } from './verify.mjs';
import { cleanLibrary, planLibrary } from './clean.mjs';
import { walk } from '../../server/material-files.js';

const command = process.argv[2];
const flags = process.argv.slice(3);
const manifest = '.manifest.json';
const clean = path.join(work,'clean');

function outputName(file) {
  return file.kind === 'model' || file.kind === 'source'
    ? file.path.slice(0,-file.extension.length) + '.glb' : file.path;
}
function put(file, data) {
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file + '.tmp', data);
  fs.renameSync(file + '.tmp',file);
}
function sample(models) {
  const seen = new Set();
  return models.filter(f => {
    const group = f.pack + (f.archive || '') + f.extension;
    if (seen.has(group) && !/^(Regular_Male_FullBody|Male_Knight_Body_Armor|Fern_1|Firepit|Axe_Double|UAL1)\./.test(f.name)) return false;
    seen.add(group);
    return true;
  });
}

async function build(catalog, models, subset) {
  const { files, residual, report, lookup } = catalog;
  if (!models.length) throw Error('Empty model catalog');
  const sources = new Map(files.map(f => [f.absolute, f]));
  const entries = [], failures = [], outputs = new Set(), duplicates = new Map();
  const blends = models.filter(f => f.extension === '.blend');
  if (blends.length) bake(catalog, blends);
  const versions = new Map();
  function version(ext) {
    if (!versions.has(ext)) {
      const scripts = ['catalog.mjs','glb.mjs'];
      if (ext === '.obj' || ext === '.fbx') scripts.push('legacy.mjs','../../src/lib/propLoader.js');
      if (ext === '.blend') scripts.push('blender.py');
      versions.set(ext,hash(scripts.map(s=>hash(fs.readFileSync(script(s)))).join('')));
    }
    return versions.get(ext);
  }
  const packHashes = new Map();
  for (const {pack} of files) {
    if (!packHashes.has(pack)) packHashes.set(pack, hash(JSON.stringify(
      files.filter(f=>f.pack===pack && ['image','dependency'].includes(f.kind)).map(f=>[f.path,f.sha]))));
  }
  for (const file of subset ? models : [...models, ...residual]) {
    const output = outputName(file);
    if (outputs.has(output)) throw Error('Conflicting outputs: ' + output);
    const dest = safePath(next, output);
    const isModel = output.endsWith('.glb');
    const key = hash([file.sha, packHashes.get(file.pack), version(file.extension)].join(''));
    const checkpoint = path.join(work,'state',hash(file.path)+'.json');
    const previous = readJSON(checkpoint);
    let entry = previous;
    const current = entry?.key === key && entry.input === file.path &&
      (!entry.duplicate || outputs.has(entry.output)) &&
      fs.statSync(safePath(next,entry.output),{throwIfNoEntry:false})?.size === entry.size &&
      (!entry.preview || fs.existsSync(safePath(next,entry.preview.path)));
    try {
      const deps = new Map();
      const use = ref => {
        deps.set(ref.path,ref.sha);
        return ref;
      };
      function resolve(relative, optional=false) {
        const ref = lookup(file, relative);
        if (!ref && optional) return null;
        if (!ref) throw Error('Missing dependency: ' + relative);
        return use(ref);
      }
      let data, preview;
      if (!current) {
        entry = { input:file.path, sha:file.sha, output, key };
        if (isModel) {
          const legacy = ['.fbx','.obj'].includes(file.extension);
          let original;
          if (legacy) {
            const { legacyModel } = await import('./legacy.mjs');
            original = await legacyModel(file, catalog, resolve);
          } else {
            if (file.baked) for (const ref of readJSON(file.baked + '.json').used) use(sources.get(ref));
            original = fs.readFileSync(file.baked || file.absolute);
          }
          ({bytes:data, preview} = pack(file,original,resolve,legacy));
          entry.stats = await validate(data);
          if (file.name === 'UAL1.glb' && entry.stats.animations !== 120) throw Error('UAL1 clips changed');
        } else data = fs.readFileSync(file.absolute);
        entry.dependencies = Object.fromEntries(deps);
        entry.size = data.length;
        entry.sha256 = isModel ? hash(data) : file.sha;
      }
      // A matching name alone is insufficient. Only fold byte-identical archive
      // outputs with the same dependency contents, never two original exports.
      const identity = JSON.stringify([file.pack, entry.sha256, Object.values(entry.dependencies).sort()]);
      const duplicate = file.archive && duplicates.get(identity);
      if (duplicate) {
        // A sample might have exported this archive file before its matching
        // original was in the batch. Retire that staged copy on the full run.
        if (!subset && fs.existsSync(dest)) fs.unlinkSync(dest);
        entry.output = duplicate;
        entry.duplicate = true;
      } else {
        if (entry.duplicate) throw Error('Obsolete archive checkpoint, clear staging cache');
        duplicates.set(identity,output);
        outputs.add(output);
        if (!current) {
          if (previous?.sha256 !== entry.sha256 || previous.output !== output ||
              fs.statSync(dest,{throwIfNoEntry:false})?.size !== data.length) put(dest,data);
          if (preview) {
            entry.preview = {path:'.preview/'+output+'.shared', sha256:hash(preview)};
            put(safePath(next,entry.preview.path), preview);
          }
        }
      }
      if (!current || duplicate) writeJSON(checkpoint,entry);
      entries.push(entry);
    } catch (err) {
      failures.push({input:file.path,error:err.message});
      console.error(file.path,err.stack?.slice(0,900));
    }
    if ((entries.length+failures.length)%100===0) console.log('Processed',entries.length, 'errors',failures.length);
  }
  const errorFile = path.join(work,'errors.json');
  writeJSON(errorFile,failures);
  if (failures.length) throw Error(failures.length+' failures, see '+errorFile);
  console.log('Validated', entries.length, 'unique outputs', outputs.size);
  if (subset) return;
  report.unreferenced = unreferencedFiles(files,entries);
  const index = { version:1, report, entries };
  writeJSON(path.join(next,manifest),index);
  await verify(next, true);
  await organize(next,defaultRoot);
}

async function organize(dir, target) {
  const input = readJSON(path.join(dir,manifest));
  if (!input) throw Error('Missing conversion manifest in ' + dir);
  if (input.version === 2) {
    console.log('Already organized. Verified existing library:',dir);
    return;
  }
  if (fs.existsSync(path.join(clean,manifest))) {
    const staged = readJSON(path.join(clean,manifest));
    if (staged?.version !== 2) throw Error('Unexpected staging manifest: '+clean);
    const {chosen,paths} = planLibrary(input.entries);
    const byInput = new Map(input.entries.map(e=>[e.input,e]));
    if (staged.entries.length + staged.report.excluded.length !== byInput.size || staged.entries.some(e=>{
      const prior = byInput.get(e.input);
      return prior?.sha !== e.sha || prior.sha256 !== e.originalSha256 ||
        paths.get(prior.output) !== e.output || chosen.get(e.output)?.sha256 !== e.sha256;
    })) throw Error('The staged files do not match the input library: '+clean);
  } else {
    await cleanLibrary(dir,clean);
  }
  await verify(clean,true);
  if (!flags.includes('--stage-only')) publish(clean,target);
}

function publish(staged,store) {
  if (fs.existsSync(store) && fs.readdirSync(store).length && !fs.existsSync(path.join(store,manifest))) {
    throw Error('Refusing to replace an unmanaged material-store');
  }
  const old = path.join(work,'previous-'+Date.now());
  if (fs.existsSync(store)) fs.renameSync(store,old);
  try { fs.renameSync(staged,store); }
  catch (err) {
    if (fs.existsSync(old)) fs.renameSync(old,store);
    throw err;
  }
  if (fs.existsSync(old)) console.log('Previous library',old);
  console.log('Published',store);
}

async function verify(dir, resume=false) {
  if (fs.realpathSync(dir) !== dir) throw Error('Invalid library directory: '+dir);
  const index = readJSON(path.join(dir,manifest));
  if (!index) throw Error('Missing conversion manifest in ' + dir);
  const { version, report, entries } = index;
  const indexed = [];
  walk(dir,indexed);
  const pending = new Set(indexed.map(f => f.path));
  const unique = new Set();
  let models=0, previews=0, total=0, warnings=0;
  for (const entry of entries) {
    if (entry.duplicate) continue;
    if (!pending.delete(entry.output)) throw Error('Missing or duplicate: ' + entry.output);
    if (version === 2) {
      if (unique.has(entry.sha256)) throw Error('Duplicate file contents: '+entry.output);
      unique.add(entry.sha256);
    }
    total += entry.size;
    if (entry.stats) {
      models++;
      warnings += entry.stats.warnings;
    }
    if (entry.preview) previews++;
  }
  const byPath = new Map(entries.filter(e=>!e.duplicate).map(e=>[e.output,e.sha256]));
  const sources = new Set(report.archives.map(a=>a.path));
  for (const e of entries) {
    sources.add(e.input);
    for (const name of Object.keys(e.dependencies)) sources.add(name);
  }
  for (const file of report.unreferenced) sources.add(file.input);
  const excluded = report.excluded || [];
  for (const file of excluded) sources.add(file.input);
  const inputs = report.original + report.archives.reduce((sum,a)=>sum+a.extracted,0);
  if (new Set(entries.map(e=>e.input)).size !== entries.length ||
      sources.size !== inputs || pending.size || entries.some(e=>byPath.get(e.output)!==e.sha256) ||
      entries.filter(e=>e.stats).length !== report.base+report.archived ||
      entries.length + excluded.length !== report.base+report.archived+report.other) {
    throw Error('Catalog mismatch. Inputs: '+sources.size+'/'+inputs+'; extra output: '+[...pending].slice(0,4));
  }
  await checkFiles(dir,entries,resume);
  console.log({models,previews,files:indexed.length,total,warnings});
}

if (command==='scan') scan();
else if (command==='clean') {
  await verify(source,true);
  await organize(source,source);
}
else if (command==='convert' && fs.existsSync(path.join(source,manifest))) {
  // Reimporting a published library would discard the original input records
  // and shared texture previews. Only verify it, even for a sample conversion.
  await verify(source,true);
  console.log('Verified existing GLB library, no conversion needed:',source);
} else if (command==='convert') {
  if (!flags.includes('--stage-only')) checkSeparateOutput(defaultRoot);
  const catalog = scan();
  const formats = flags.find(f=>f.startsWith('--formats='))?.slice(10).split(',');
  let models = formats ? catalog.models.filter(f=>formats.includes(f.extension.slice(1))) : catalog.models;
  if (flags.includes('--sample')) models = sample(models);
  await build(catalog,models,!!formats || flags.includes('--sample'));
} else if (command==='verify') await verify(flags.includes('--stage-only') ? clean : source, flags.includes('--resume'));
else throw Error('Expected scan, convert, clean or verify');
