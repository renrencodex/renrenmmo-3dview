import labels from './labels.json' with { type: 'json' };
import { buildLinks, searchCatalog } from './search.js';
import { indexThumbnails, thumbnailDir } from './thumbnails.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { indexEquipment } from './equipment.js';
import { campParticles, isleModels, referenceModels, referenceName, gameReference, equipmentFiles, previewFiles, groundFiles, professionFiles } from './preview-files.js';
import { gameDirectory, readExtension } from './extension.js';
import { characterIds, characterLabels } from './characters.js';
import { walk, indexTextures } from './material-files.js';
import { extendRoot, getMaterialRoot, liteRoot, modelPath, readModelJSON } from './material-paths.js';
import { acceptsBrotli, indexLite, motionLibrary } from './lite.js';
import { cloudProxy, cloudService, cloudSettings } from './cloud.js';
export { indexTextures };

const root = getMaterialRoot();
const cloud = cloudSettings();
const proxy = cloudProxy();
const project = fileURLToPath(new URL('../', import.meta.url));
const materialDirs = [root, fs.realpathSync(root)];
for (const output of [extendRoot,liteRoot]) {
  if (materialDirs.some(dir => dir === output || dir.startsWith(output + path.sep) || output.startsWith(dir + path.sep)))
    throw Error('原库与预览包目录不能重叠');
}
const legacyAnimationPath = 'Universal Animation Library[Pro]/Unreal-Godot/UAL1.glb';
const axeDirectory = fileURLToPath(new URL('../generated/animations/TwoHandAxe/', import.meta.url));
const staffDirectory = fileURLToPath(new URL('../generated/animations/Staff/', import.meta.url));
const humanDirectory = fileURLToPath(new URL('../generated/animations/Human', import.meta.url));
// 只开放固定的五个派生文件，清单不能指定静态路径。
const humanFiles = new Map(['player','movement','weapons','combat','daily']
  .map(pack => ['@animations/Human/'+pack+'.glb',pack+'.glb']));
const gameTextures = new Map(previewFiles.map(name => ['@preview/' + name, name]));
const modelReferences = new Map([...referenceModels, ...isleModels].map(file => ['@preview/' + referenceName(file), referenceName(file)]));
const equipmentAssets = new Map(equipmentFiles.map(name => ['@preview/' + name, name]));
const professionAssets = new Map(professionFiles.map(name => ['@preview/' + name, name]));
const groundTextures = new Map([...groundFiles,...Object.keys(campParticles)].map(name => ['@preview/' + name, name]));
const previewKinds = new Set(['model', 'image', 'dependency', 'document']);
const mimeTypes = {
  '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.fbx': 'application/octet-stream',
  '.obj': 'text/plain; charset=utf-8', '.mtl': 'text/plain; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8', '.yaml': 'text/plain; charset=utf-8',
  '.zip': 'application/zip', '.mp3': 'audio/mpeg', '.wav': 'audio/wav',
};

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

function makeCatalog() {
  const files = [];
  walk(root, files);
  files.sort((a, b) => a.path.localeCompare(b.path, 'zh-CN'));
  const extension = readExtension(root);
  const { game, audio } = extension;
  const thumbnails = indexThumbnails(files, extension.thumbnails);
  for (const file of files) Object.assign(file, labels.assets[file.path]);
  const fileMap = new Map(files.map(file => [file.path, file]));
  const lite = indexLite(root,fileMap);
  const lowerMap = new Map(files.map(file => [file.path.toLowerCase(), file]));
  const modelsByPackAndStem = new Map();
  for (const file of files) {
    if (file.kind !== 'model') continue;
    const key = `${file.pack}\0${file.stem.toLowerCase()}`;
    if (!modelsByPackAndStem.has(key)) modelsByPackAndStem.set(key, []);
    modelsByPackAndStem.get(key).push(file);
  }
  for (const file of files) {
    file.previewPath = preferredPreview(file, modelsByPackAndStem, fileMap);
    if (lite.models.get(file.previewPath)?.model) file.litePreview = true;
    const ref = gameReference(file.path);
    if (ref && game.has(ref)) file.gamePath = '@preview/' + ref;
  }

  const packs = new Map();
  const formats = new Map();
  const kinds = new Map();
  for (const file of files) {
    if (!packs.has(file.pack)) packs.set(file.pack, { name: file.pack, files: 0, models: 0, images: 0 });
    const pack = packs.get(file.pack);
    pack.files++;
    if (file.kind === 'model') pack.models++;
    if (file.kind === 'image') pack.images++;
    formats.set(file.extension, (formats.get(file.extension) || 0) + 1);
    kinds.set(file.kind, (kinds.get(file.kind) || 0) + 1);
  }
  const config = makeConfigurator(files, fileMap);
  config.litePreview = lite.textures.size > 0;
  if (config.animationLibrary?.path === motionLibrary && lite.clips.size) config.animationLibrary.perClip = true;
  config.cloudPreview = !!(cloud || proxy);
  const available = name => game.has(name);
  config.gamePreview = previewFiles.every(available);
  config.forestPreview = ['logging_axe.glb','item_wood_log.glb','item_firewood.glb'].every(available);
  config.miningPreview = ['pickaxe_bronze.glb','pickaxe_steel.glb'].every(available);
  config.groundPreview = groundFiles.every(available);
  config.professionPreview = professionFiles.every(available);
  if (extension.equipment && equipmentFiles.every(available)) config.equipment = extension.equipment;
  config.islePreview = !!config.equipment && config.groundPreview && config.forestPreview &&
    ['item_iron_ore.glb','item_raw_gem.glb','pickaxe_bronze.glb'].every(available) &&
    Object.keys(campParticles).every(available) && isleModels.map(referenceName).every(available);
  indexEquipment(config, files, labels);
  for (const item of [...config.parts, ...config.hair, ...config.characters, ...config.handItems, ...config.outfits]) {
    const file = fileMap.get(item.full || item.path);
    if (file) Object.assign(item, { thumbnail: file.thumbnail, names: file.names, keys: file.keys });
  }
  const { findTexture, materialMaps } = indexTextures(files, lowerMap);
  config.materialMaps = materialMaps;
  const summary = {
    apiVersion: 2,
    root,
    total: files.length,
    models: kinds.get('model') || 0,
    packs: [...packs.values()].sort((a, b) => b.models - a.models),
    formats: [...formats].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    kinds: Object.fromEntries(kinds),
    config,
  };
  const links = buildLinks(config, audio.listing.tracks);
  return { files, fileMap, lowerMap, summary, findTexture, audio, thumbnails, game, links, lite };
}

function makeConfigurator(files, fileMap) {
  const preferred = relative => modelPath(relative, name => fileMap.has(name));
  const characterPrefix = 'Universal Base Characters[Source]/Base Characters/Exports/Godot - UE/';
  const characters = characterIds.map(id => ({
    id,
    label: characterLabels[id],
    gender: id.endsWith('Male') ? 'Male' : 'Female',
    teen: id.startsWith('Teen'),
    full: preferred(`${characterPrefix}${id}_FullBody.gltf`),
    head: preferred(`${characterPrefix}${id}_OnlyHead.gltf`),
  })).filter(item => fileMap.has(item.full)).map(item => ({
    ...item, head: fileMap.has(item.head) ? item.head : null,
  }));

  const parts = [];
  const outfits = [];
  const hair = [];
  const handItems = [];
  for (const file of files) {
    if (file.kind !== 'model') continue;
    if (file.extension !== '.glb' && preferred(file.path) !== file.path) continue;
    const partMatch = file.path.startsWith('服装/部件/')
      ? file.name.match(/^(Male|Female)_(Knight|Noble|Peasant|Ranger|Wizard)_(.+)\.glb$/)
      : file.path.match(/^Modular Character Outfits - Fantasy\[Source\]\/Exports\/glTF \(Godot-Unreal\)\/Modular Parts\/(Male|Female)_(Knight|Noble|Peasant|Ranger|Wizard)_(.+)\.(?:gltf|glb)$/);
    if (partMatch) {
      const slot = partMatch[3].split('_')[0];
      parts.push({ path: file.path, name: file.stem, gender: partMatch[1], style: partMatch[2], slot, variant: partMatch[3] });
    }
    const outfitMatch = file.path.startsWith('服装/套装/')
      ? file.name.match(/^(Male|Female)_(Knight|Noble|Peasant|Ranger|Wizard)(?:_(Cloth))?\.glb$/)
      : file.path.match(/^Modular Character Outfits - Fantasy\[Source\]\/Exports\/glTF \(Godot-Unreal\)\/Outfits\/(Male|Female)_(Knight|Noble|Peasant|Ranger|Wizard)(?:_(Cloth))?\.(?:gltf|glb)$/);
    if (outfitMatch) outfits.push({ path: file.path, gender: outfitMatch[1], style: outfitMatch[2], variant: outfitMatch[3] || '' });
    const hairMatch = file.path.startsWith('人物/发型/')
      ? file.path.match(/^人物\/发型\/(男|女)\/(Hair_.+)\.glb$/)
      : file.path.match(/^Universal Base Characters\[Source\]\/Hairstyles\/Rigged to Head Bone\/glTF \(Godot -Unreal\)\/(Male|Female)\/(Hair_.+)\.(?:gltf|glb)$/);
    if (hairMatch) hair.push({ path: file.path, gender: ({男:"Male", 女:"Female"})[hairMatch[1]] || hairMatch[1], name: hairMatch[2], teen: hairMatch[2].endsWith('_Teen') });
  }
  const axeLibrary = readAxeLibrary(characters, fileMap);
  parts.sort((a, b) => a.name.localeCompare(b.name));
  hair.sort((a, b) => a.name.localeCompare(b.name));
  return {
    characters, parts, outfits, hair, handItems,
    animationLibrary: readAnimationLibrary(fileMap),
    humanLibrary: readHumanLibrary(),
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
  const props = variants.map(item => ({
    ...item, path: modelPath(item.path, name => fileMap.has(name)),
  })).filter(item => fileMap.has(item.path));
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
    const clean = '贴图/粒子特效/' + name + '.png';
    const file = fileMap.has(clean) ? clean : 'Kenney Particle Pack/addons/kenney_particle_pack/' + name + '.png';
    if (fileMap.has(file)) particles[name] = file;
  }
  return { ...data, rigs, variants, particles };
}

function readHumanLibrary() {
  const manifest = path.join(humanDirectory,'manifest.json');
  if (!fs.existsSync(manifest)) return [];
  const available = new Set([...humanFiles].filter(([,file]) => fs.existsSync(path.join(humanDirectory,file))).map(([id]) => id));
  return JSON.parse(fs.readFileSync(manifest,'utf8')).clips
    .map(clip => ({ ...clip, path:'@animations/Human/'+clip.pack+'.glb' }))
    .filter(clip => available.has(clip.path));
}

function readAnimationLibrary(fileMap) {
  const animationLibraryPath = modelPath(legacyAnimationPath, name => fileMap.has(name));
  if (!fileMap.has(animationLibraryPath)) return null;
  let gltf;
  try { gltf = readModelJSON(path.join(root, animationLibraryPath)); }
  catch { return null; }
  return {
    path: animationLibraryPath,
    labels: labels.motions,
    durations: Object.fromEntries((gltf.animations || []).map(a => [a.name, Math.max(0,
      ...(a.samplers || []).map(s => gltf.accessors?.[s.input]?.max?.[0] || 0))])),
    clips: (gltf.animations || []).map(animation => animation.name).filter(Boolean),
  };
}

let catalog = makeCatalog();

function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function handleApi(req, res, url) {
  if (url.pathname === '/api/audio') {
    if (req.method !== 'GET') { res.writeHead(405); res.end(); }
    else json(res, { apiVersion: 2, ...catalog.audio.listing });
    return true;
  }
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
    json(res, searchCatalog(catalog, url.searchParams));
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
  const human = humanFiles.get(relative) && catalog.summary.config.humanLibrary.some(c => c.path === relative) && humanFiles.get(relative);
  const generated = axe || staff || (human && { file:human });
  const ref = modelReferences.get(relative);
  const profession = (ref && catalog.game.has(ref) && ref) ||
    (catalog.summary.config.professionPreview && professionAssets.get(relative)) ||
    (catalog.summary.config.equipment && equipmentAssets.get(relative));
  const texture = (catalog.summary.config.gamePreview && gameTextures.get(relative)) ||
    (catalog.summary.config.groundPreview && catalog.game.has(groundTextures.get(relative)) && groundTextures.get(relative));
  const audio = catalog.audio.files.get(relative);
  const thumbnail = catalog.thumbnails.get(relative);
  const image = catalog.lite.textures.get(relative)?.get(Number(url.searchParams.get('size') ?? 1024));
  const file = relative.startsWith('@lite/') ? image && { ...image, kind:'image' }
    : relative.startsWith('@thumb/') ? thumbnail : relative.startsWith('@audio/') ? audio
    : profession ? { path: profession, kind: profession.endsWith('.webp') ? 'image' : 'model' } : texture ? { path: texture, kind: 'image' } : generated ? { path: generated.file, kind: 'model' }
    : catalog.fileMap.get(relative) || catalog.lowerMap.get(relative.toLowerCase()) || catalog.findTexture(relative);
  if (!file) { res.writeHead(404); res.end('Asset not found'); return true; }
  const fetchSite = req.headers['sec-fetch-site'];
  const fetchDest = req.headers['sec-fetch-dest'];
  const previewDest = !fetchDest || fetchDest === 'empty' || fetchDest === (audio ? 'audio' : 'image');
  const referer = !fetchSite && req.headers.referer ? URL.parse(req.headers.referer) : null;
  const legacyPreview = referer && ['http:', 'https:'].includes(referer.protocol) && referer.host === req.headers.host;
  if ((!audio && !previewKinds.has(file.kind)) || url.searchParams.has('download') ||
      !previewDest || (fetchSite !== 'same-origin' && !legacyPreview)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('Preview only');
    return true;
  }
  const directory = image ? liteRoot : thumbnail ? thumbnailDir : audio ? audio.directory : (texture || profession) ? gameDirectory : human ? humanDirectory : generated ? path.resolve(axe ? axeDirectory : staffDirectory) : root;
  let absolute = path.resolve(directory, file.path);
  const ctime = texture || profession ? catalog.game.get(file.path) : file.ctime;
  if (ctime !== undefined && fs.lstatSync(absolute, { throwIfNoEntry: false })?.ctimeMs !== ctime) {
    res.writeHead(404); res.end(); return true;
  }
  const requested = url.searchParams.get('preview');
  const clip = requested === 'lite' ? url.searchParams.get('clip') : null;
  const lite = directory === root && file.extension === '.glb' && (clip === null
    ? catalog.lite.models.get(file.path) : file.path === motionLibrary && catalog.lite.clips.get(clip));
  if (clip !== null && !lite) { res.writeHead(404); res.end(); return true; }
  if (directory === root && file.extension === '.glb' && (requested === 'shared' || (requested === 'lite' && !lite))) {
    const preview = path.resolve(directory, '.preview', file.path + '.shared');
    if (fs.existsSync(preview)) absolute = preview;
  }
  const resolved = path.join(fs.realpathSync(directory), path.relative(directory, absolute));
  if ((directory !== root && resolved !== absolute) || !absolute.startsWith(directory + path.sep) || fs.realpathSync(absolute) !== resolved) {
    res.writeHead(403); res.end(); return true;
  }
  let stat = fs.statSync(absolute);
  const ext = path.extname(file.path).toLowerCase();
  const headers = {
    'Content-Type': mimeTypes[ext] || 'application/octet-stream',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  };
  // Range 是原始字节坐标，永远不在压缩流上截取。原件和共享预览也不能误用轻量 GLB 的副本。
  if (ext === '.glb') {
    headers.Vary = 'Accept-Encoding';
    const useBr = !req.headers.range && acceptsBrotli(req.headers['accept-encoding']);
    const preview = requested === 'lite' && lite?.model;
    const br = useBr && (generated || profession ? catalog.lite.compressed(absolute,stat)
      : lite && (preview || !lite.model) && lite.br);
    const variant = br || preview;
    if (variant) {
      absolute = path.join(liteRoot, variant.path);
      stat = fs.lstatSync(absolute,{ throwIfNoEntry:false });
      if (!stat?.isFile() || stat.ctimeMs !== variant.ctime || fs.realpathSync(absolute) !== absolute) {
        res.writeHead(404); res.end(); return true;
      }
      if (br) headers['Content-Encoding'] = 'br';
    }
  }
  let start = 0;
  let end = stat.size - 1;
  const range = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/);
  if (audio && req.headers.range && !range) {
    res.writeHead(416, { 'Content-Range': `bytes */${stat.size}` }); res.end(); return true;
  }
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
  else {
    const stream = fs.createReadStream(absolute, { start, end });
    res.once('close', () => stream.destroy());
    stream.on('error', error => res.destroy(error)).pipe(res);
  }
  return true;
}

// The preview endpoint above must be the only route to the configured library,
// including when it is a project subdirectory with a custom name.
function privateStaticPath(pathname, previewRoot) {
  const decoded = decodeURIComponent(pathname).replaceAll('\\', '/');
  if (/(?:^|\/)(?:material-store(?:-extend|-lite)?(?:\.zip)?|\.material-work|generated\/game-preview)(?:\/|$)/i.test(decoded)) return true;
  const inLibrary = file => materialDirs.some(dir => file === dir || file.startsWith(dir + path.sep));
  if (decoded.startsWith('/@fs/')) return inLibrary(path.resolve('/', decoded.slice('/@fs/'.length)));
  const privateProjectFile = inLibrary(path.resolve(project, '.' + decoded));
  if (!previewRoot) return privateProjectFile;
  // A library named "assets" can coexist with Vite's compiled dist/assets.
  const built = path.resolve(previewRoot, '.' + decoded);
  return inLibrary(built) || (privateProjectFile && !fs.existsSync(built));
}

export function materialApiPlugin() {
  const middleware = (stream, previewRoot) => (req, res, next) => {
    const url = new URL(req.url, 'http://localhost');
    try {
      if (/^\/api\/cloud\/(access|offer|close)$/.test(url.pathname))
        return proxy && req.url === url.pathname ? next() : stream(req,res,url.pathname);
      if (handleApi(req, res, url)) return;
      if (handleAsset(req, res, url)) return;
      if (privateStaticPath(url.pathname, previewRoot)) {
        res.writeHead(403); res.end(); return;
      }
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
    configureServer(server) { server.middlewares.use(middleware(cloudService(server.httpServer,cloud))); },
    configurePreviewServer(server) {
      server.middlewares.use(middleware(cloudService(server.httpServer,cloud),path.resolve(server.config.root, server.config.build.outDir)));
    },
  };
}
