import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const materialRoot = process.env.MATERIAL_ROOT || '/root/workspace/material';
const root = path.resolve(materialRoot);
const animationLibraryPath = 'Universal Animation Library[Pro]/Unreal-Godot/UAL1.glb';
const axeDirectory = fileURLToPath(new URL('../generated/animations/TwoHandAxe/', import.meta.url));
const staffDirectory = fileURLToPath(new URL('../generated/animations/Staff/', import.meta.url));
const modelExtensions = new Set(['.gltf', '.glb', '.fbx', '.obj']);
const imageExtensions = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const sourceExtensions = new Set(['.blend']);
const dependencyExtensions = new Set(['.bin', '.mtl']);
const documentExtensions = new Set(['.txt', '.md', '.json', '.yaml', '.ini']);
const previewKinds = new Set(['model', 'image', 'dependency', 'document']);
const mimeTypes = {
  '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.fbx': 'application/octet-stream',
  '.obj': 'text/plain; charset=utf-8', '.mtl': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.yaml': 'text/plain; charset=utf-8',
  '.zip': 'application/zip',
};

function kindFor(ext) {
  if (modelExtensions.has(ext)) return 'model';
  if (imageExtensions.has(ext)) return 'image';
  if (sourceExtensions.has(ext)) return 'source';
  if (dependencyExtensions.has(ext)) return 'dependency';
  if (documentExtensions.has(ext)) return 'document';
  if (ext === '.zip') return 'archive';
  return 'other';
}

function walk(dir, results) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(absolute, results);
    else if (entry.isFile()) {
      const relative = path.relative(root, absolute).split(path.sep).join('/');
      const ext = path.extname(entry.name).toLowerCase();
      results.push({
        path: relative,
        name: entry.name,
        stem: entry.name.slice(0, entry.name.length - ext.length) || entry.name,
        extension: ext || '(无扩展名)',
        pack: relative.split('/')[0],
        kind: kindFor(ext),
        size: fs.statSync(absolute).size,
      });
    }
  }
}

function preferredPreview(file, modelsByPackAndStem, fileMap) {
  if (file.kind === 'model' || file.kind === 'image') return file.path;
  if (file.kind !== 'source' && file.kind !== 'dependency') return null;
  if (file.extension === '.bin') {
    const sibling = file.path.slice(0, -4) + '.gltf';
    if (fileMap.has(sibling)) return sibling;
  }
  if (file.extension === '.mtl') {
    const sibling = file.path.slice(0, -4) + '.obj';
    if (fileMap.has(sibling)) return sibling;
  }
  const choices = modelsByPackAndStem.get(`${file.pack}\0${file.stem.toLowerCase()}`) || [];
  const order = { '.gltf': 0, '.glb': 1, '.fbx': 2, '.obj': 3 };
  choices.sort((a, b) => order[a.extension] - order[b.extension]);
  return choices[0]?.path || null;
}

// FBX and MTL exports often reference a bare filename, while the pack ships
// its textures beside the glTF export or in a separate Textures directory.
export function indexTextures(files, lowerMap) {
  const modelDirs = new Set();
  const directories = new Map();
  const images = new Map();
  const sets = new Map();
  for (const file of files) {
    // Material keys are case-insensitive. If two physical directories would
    // have the same key, keep the original materials instead of mixing sets.
    const dir = path.posix.dirname(file.path);
    const folded = dir.toLowerCase();
    if (!directories.has(folded)) directories.set(folded, dir);
    else if (directories.get(folded) !== dir) directories.set(folded, null);
    if (file.extension === '.fbx' || file.extension === '.obj') {
      modelDirs.add(dir);
    }
    if (file.kind !== 'image') continue;
    const key = file.pack + '/' + file.name.toLowerCase();
    if (!images.has(key)) images.set(key, []);
    images.get(key).push(file);
    // Match only siblings in the same export. A similarly named texture
    // elsewhere in the pack can have a different layout or channel packing.
    const match = file.path.toLowerCase().match(/^(.+)_(basecolor|normal|orm|roughness)\.[^.]+$/);
    if (!match) continue;
    const [, prefix, channel] = match;
    if (!sets.has(prefix)) sets.set(prefix, {});
    const set = sets.get(prefix);
    set[channel] = channel in set ? null : file;
  }

  function findTexture(relative, unique = false) {
    const dir = path.posix.dirname(relative);
    if (!modelDirs.has(dir)) return;
    const key = relative.split('/')[0] + '/' + path.posix.basename(relative).toLowerCase();
    const matches = images.get(key);
    if (!matches) return;
    // Prefer nearby copies, then the glTF version over engine-specific maps.
    let best, score = Infinity;
    for (const image of matches) {
      const distance = path.posix.relative(dir, image.path).split('/').length;
      const rank = 3 * distance + (/\/glTF\//i.test(image.path) ? 0 : /\/glTF /i.test(image.path) ? 1 : 2);
      if (rank < score) {
        best = image;
        score = rank;
      } else if (unique && rank === score) {
        best = undefined;
      }
    }
    return best;
  }

  // Index the URL the legacy loader requests, including virtual FBX/OBJ
  // paths that the preview service resolves to another directory.
  const materialMaps = Object.create(null);
  for (const { basecolor, normal, orm, roughness } of sets.values()) {
    if (!basecolor || !(orm || roughness)) continue;
    if (!directories.get(path.posix.dirname(basecolor.path).toLowerCase())) continue;
    const maps = { normal: normal?.path, orm: orm?.path, roughness: orm ? undefined : roughness.path };
    materialMaps[basecolor.path.toLowerCase()] = maps;
    for (const dir of modelDirs) {
      if (!dir.startsWith(basecolor.pack + '/') || !directories.get(dir.toLowerCase())) continue;
      const alias = dir + '/' + basecolor.name;
      if (!lowerMap.has(alias.toLowerCase()) && findTexture(alias, true) === basecolor) {
        materialMaps[alias.toLowerCase()] = maps;
      }
    }
  }
  return { findTexture, materialMaps };
}

function makeCatalog() {
  const files = [];
  walk(root, files);
  files.sort((a, b) => a.path.localeCompare(b.path, 'zh-CN'));
  const fileMap = new Map(files.map(file => [file.path, file]));
  const lowerMap = new Map(files.map(file => [file.path.toLowerCase(), file]));
  const modelsByPackAndStem = new Map();
  for (const file of files) {
    if (file.kind !== 'model') continue;
    const key = `${file.pack}\0${file.stem.toLowerCase()}`;
    if (!modelsByPackAndStem.has(key)) modelsByPackAndStem.set(key, []);
    modelsByPackAndStem.get(key).push(file);
  }
  for (const file of files) file.previewPath = preferredPreview(file, modelsByPackAndStem, fileMap);

  const packs = new Map();
  const formats = new Map();
  const kinds = new Map();
  for (const file of files) {
    if (!packs.has(file.pack)) packs.set(file.pack, { name: file.pack, files: 0, models: 0 });
    const pack = packs.get(file.pack);
    pack.files++;
    if (file.kind === 'model') pack.models++;
    formats.set(file.extension, (formats.get(file.extension) || 0) + 1);
    kinds.set(file.kind, (kinds.get(file.kind) || 0) + 1);
  }
  const config = makeConfigurator(files, fileMap);
  const { findTexture, materialMaps } = indexTextures(files, lowerMap);
  config.materialMaps = materialMaps;
  const summary = {
    root,
    total: files.length,
    models: kinds.get('model') || 0,
    packs: [...packs.values()].sort((a, b) => b.models - a.models),
    formats: [...formats].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    kinds: Object.fromEntries(kinds),
    config,
  };
  return { files, fileMap, lowerMap, summary, findTexture };
}

function makeConfigurator(files, fileMap) {
  const characterPrefix = 'Universal Base Characters[Source]/Base Characters/Exports/Godot - UE/';
  const characters = ['Regular_Male', 'Regular_Female', 'Teen_Male', 'Teen_Female'].map(id => ({
    id,
    label: ({ Regular_Male: '标准男性', Regular_Female: '标准女性', Teen_Male: '少年', Teen_Female: '少女' })[id],
    gender: id.endsWith('Male') ? 'Male' : 'Female',
    teen: id.startsWith('Teen'),
    full: `${characterPrefix}${id}_FullBody.gltf`,
    head: `${characterPrefix}${id}_OnlyHead.gltf`,
  })).filter(item => fileMap.has(item.full) && fileMap.has(item.head));

  const parts = [];
  const outfits = [];
  const hair = [];
  const handItems = [];
  for (const file of files) {
    if (file.kind !== 'model') continue;
    const partMatch = file.path.match(/^Modular Character Outfits - Fantasy\[Source\]\/Exports\/glTF \(Godot-Unreal\)\/Modular Parts\/(Male|Female)_(Knight|Noble|Peasant|Ranger|Wizard)_(.+)\.gltf$/);
    if (partMatch) {
      const slot = partMatch[3].split('_')[0];
      parts.push({ path: file.path, name: file.stem, gender: partMatch[1], style: partMatch[2], slot, variant: partMatch[3] });
    }
    const outfitMatch = file.path.match(/^Modular Character Outfits - Fantasy\[Source\]\/Exports\/glTF \(Godot-Unreal\)\/Outfits\/(Male|Female)_(Knight|Noble|Peasant|Ranger|Wizard)(?:_(Cloth))?\.gltf$/);
    if (outfitMatch) outfits.push({ path: file.path, gender: outfitMatch[1], style: outfitMatch[2], variant: outfitMatch[3] || '' });
    const hairMatch = file.path.match(/^Universal Base Characters\[Source\]\/Hairstyles\/Rigged to Head Bone\/glTF \(Godot -Unreal\)\/(Male|Female)\/(Hair_.+)\.gltf$/);
    if (hairMatch) hair.push({ path: file.path, gender: hairMatch[1], name: hairMatch[2], teen: hairMatch[2].endsWith('_Teen') });
    if (file.extension === '.fbx' && (
      file.path.startsWith('Medieval Weapons Pack by Quaternius/FBX/') ||
      file.path.startsWith('Ultimate RPG Items Pack/FBX/') ||
      file.path.startsWith('Ultimate Gun Pack/FBX/')
    ) && !file.path.slice(file.pack.length + 1).includes('/Accessories/')) {
      handItems.push({ path: file.path, name: file.stem, pack: file.pack, shield: /shield/i.test(file.stem) });
    }
  }
  const axeLibrary = readAxeLibrary(characters, fileMap);
  for (const variant of axeLibrary?.variants || []) {
    if (handItems.some(item => item.path === variant.path)) continue;
    const file = fileMap.get(variant.path);
    handItems.push({ path: file.path, name: file.stem, pack: file.pack, shield: false });
  }
  parts.sort((a, b) => a.name.localeCompare(b.name));
  hair.sort((a, b) => a.name.localeCompare(b.name));
  handItems.sort((a, b) => a.name.localeCompare(b.name));
  return {
    characters, parts, outfits, hair, handItems,
    animationLibrary: readAnimationLibrary(fileMap),
    axeLibrary,
    staffLibrary: readStaffLibrary(characters, fileMap),
  };
}

// Keep generated animations out of the original material index. Only known rigs
// with a compatible character and at least one available prop are advertised.
function readAxeLibrary(characters, fileMap) {
  const manifest = path.join(axeDirectory, 'manifest.json');
  if (!fs.existsSync(manifest)) return null;
  const { clips, fps, dominantHand, rigs, variants } = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const available = {};
  for (const { id } of characters) {
    const file = id + '.glb';
    if (rigs[id]?.file !== file || !fs.existsSync(path.join(axeDirectory, file))) continue;
    available[id] = { file, path: '@animations/TwoHandAxe/' + file, scale: rigs[id].scale };
  }
  const props = variants.filter(item => fileMap.has(item.path));
  if (!props.length || !Object.keys(available).length) return null;
  return { clips, fps, dominantHand, rigs: available, variants: props };
}

function readStaffLibrary(characters, fileMap) {
  const manifest = path.join(staffDirectory, 'manifest.json');
  if (!fs.existsSync(manifest)) return null;
  const data = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  const exists = file => fs.existsSync(path.join(staffDirectory, file));
  const withPath = item => ({ ...item, path: '@animations/Staff/' + item.file });
  const rigs = {};
  for (const { id } of characters) {
    const rig = data.rigs[id];
    if (rig?.file === id + '.glb' && exists(rig.file)) rigs[id] = withPath(rig);
  }
  const variants = data.variants.filter(({ file }) =>
    /^Staff_(Crystal|Wood|Metal)\.glb$/.test(file) && exists(file)).map(withPath);
  if (!variants.length || !Object.keys(rigs).length) return null;
  const particles = {};
  for (const name of ['magic_01', 'flare_01', 'flame_02', 'spark_01']) {
    const file = 'Kenney Particle Pack/addons/kenney_particle_pack/' + name + '.png';
    if (fileMap.has(file)) particles[name] = file;
  }
  return { ...data, rigs, variants, particles };
}

function readAnimationLibrary(fileMap) {
  if (!fileMap.has(animationLibraryPath)) return null;
  const descriptor = fs.openSync(path.join(root, animationLibraryPath), 'r');
  try {
    const header = Buffer.alloc(20);
    fs.readSync(descriptor, header, 0, header.length, 0);
    if (header.toString('ascii', 0, 4) !== 'glTF' || header.toString('ascii', 16, 20) !== 'JSON') return null;
    const length = header.readUInt32LE(12);
    if (length > 20_000_000) return null;
    const jsonChunk = Buffer.alloc(length);
    fs.readSync(descriptor, jsonChunk, 0, length, 20);
    const gltf = JSON.parse(jsonChunk.toString('utf8'));
    return {
      path: animationLibraryPath,
      clips: (gltf.animations || []).map(animation => animation.name).filter(Boolean),
    };
  } finally {
    fs.closeSync(descriptor);
  }
}

let catalog = makeCatalog();

function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function handleApi(req, res, url) {
  if (url.pathname === '/api/summary' && req.method === 'GET') {
    json(res, catalog.summary);
    return true;
  }
  if (url.pathname === '/api/reindex' && req.method === 'POST') {
    catalog = makeCatalog();
    json(res, catalog.summary);
    return true;
  }
  if (url.pathname === '/api/assets' && req.method === 'GET') {
    const scope = url.searchParams.get('scope') || 'model';
    const pack = url.searchParams.get('pack') || '';
    const format = url.searchParams.get('format') || '';
    const query = (url.searchParams.get('q') || '').trim().toLowerCase();
    const page = Math.max(1, Number(url.searchParams.get('page')) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get('pageSize')) || 36));
    const filtered = catalog.files.filter(file => {
      if (scope !== 'all' && file.kind !== scope) return false;
      if (pack && file.pack !== pack) return false;
      if (format && file.extension !== format) return false;
      if (query && !`${file.name} ${file.path}`.toLowerCase().includes(query)) return false;
      return true;
    });
    const start = (page - 1) * pageSize;
    json(res, { total: filtered.length, page, pageSize, items: filtered.slice(start, start + pageSize) });
    return true;
  }
  return false;
}

function handleAsset(req, res, url) {
  if (!url.pathname.startsWith('/asset/')) return false;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405); res.end(); return true;
  }
  let relative;
  try { relative = decodeURIComponent(url.pathname.slice('/asset/'.length)); }
  catch { res.writeHead(400); res.end('Invalid path'); return true; }
  const { axeLibrary, staffLibrary } = catalog.summary.config;
  const axe = Object.values(axeLibrary?.rigs || {}).find(r => r.path === relative);
  const staff = staffLibrary && [...Object.values(staffLibrary.rigs), ...staffLibrary.variants]
    .find(r => r.path === relative);
  const generated = axe || staff;
  const file = generated ? { path: generated.file, kind: 'model' }
    : catalog.fileMap.get(relative) || catalog.lowerMap.get(relative.toLowerCase()) || catalog.findTexture(relative);
  if (!file) { res.writeHead(404); res.end('Asset not found'); return true; }
  const fetchSite = req.headers['sec-fetch-site'];
  const fetchDest = req.headers['sec-fetch-dest'];
  const sameOriginPreview = fetchSite === 'same-origin' && (!fetchDest || fetchDest === 'empty' || fetchDest === 'image');
  const legacyPreview = !fetchSite && req.headers.referer && (!fetchDest || fetchDest === 'empty' || fetchDest === 'image');
  if (!previewKinds.has(file.kind) || url.searchParams.has('download') || (!sameOriginPreview && !legacyPreview)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('Preview only');
    return true;
  }
  const directory = generated ? path.resolve(axe ? axeDirectory : staffDirectory) : root;
  const absolute = path.resolve(directory, file.path);
  if (!absolute.startsWith(directory + path.sep)) { res.writeHead(403); res.end(); return true; }
  const stat = fs.statSync(absolute);
  const ext = path.extname(file.path).toLowerCase();
  const headers = {
    'Content-Type': mimeTypes[ext] || 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  };
  let start = 0;
  let end = stat.size - 1;
  const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  if (range) {
    start = range[1] ? Number(range[1]) : Math.max(0, stat.size - Number(range[2]));
    end = range[2] && range[1] ? Math.min(stat.size - 1, Number(range[2])) : stat.size - 1;
    if (start > end || start >= stat.size) {
      res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); res.end(); return true;
    }
    headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
  }
  headers['Content-Length'] = end - start + 1;
  res.writeHead(range ? 206 : 200, headers);
  if (req.method === 'HEAD') res.end();
  else fs.createReadStream(absolute, { start, end }).pipe(res);
  return true;
}

export function materialApiPlugin() {
  const middleware = (req, res, next) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (handleApi(req, res, url)) return;
      if (handleAsset(req, res, url)) return;
    } catch (error) {
      console.error(error);
      if (!res.headersSent) json(res, { error: error.message }, 500);
      else res.end();
      return;
    }
    next();
  };
  return {
    name: 'material-api',
    configureServer(server) { server.middlewares.use(middleware); },
    configurePreviewServer(server) { server.middlewares.use(middleware); },
  };
}
