import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { extendRoot } from '../server/material-paths.js';
import { digest, gameFiles, groups, readExtension, readFile, readStore } from '../server/extension.js';
import { thumbnailName } from '../server/thumbnails.js';
import { readAudioCatalog } from '../server/audio-preview.js';
import { audioNames, publishGroup, withExtensionLock } from './extension-output.mjs';
import { project, safePath, source, work } from './materials/catalog.mjs';

async function migrate(group, options) {
  const files = new Map();
  if (group === 'thumbnails') {
    const { models } = readStore(source);
    for (const model of models.values()) {
      const file = safePath(source, model.output);
      const stat = fs.statSync(file);
      // 仅迁移工具识别旧机器上以绝对路径和 mtime 命名的缓存。
      const old = digest(JSON.stringify([1, source, model.output, stat.size, stat.mtimeMs])) + '.webp';
      const image = path.join(work, 'thumbnails', old);
      if (!fs.existsSync(image)) throw Error('旧缩略图不匹配，请运行 npm run generate:thumbnails');
      files.set(thumbnailName(model), readFile(image));
    }
  } else {
    const audio = group === 'audio';
    const dir = audio ? path.join(work, 'audio/listen') : path.join(project, 'generated/game-preview');
    if (!fs.existsSync(dir)) throw Error(audio ? '请先导出游戏试听包' : '请先运行 npm run generate:preview -- /游戏仓库绝对路径');
    const names = audio ? audioNames(readAudioCatalog(dir)) : gameFiles;
    if (!audio && names.some(name => !fs.existsSync(path.join(dir, name))))
      throw Error('旧预览不完整，请先运行 npm run generate:preview -- /游戏仓库绝对路径 再迁移其余分组');
    for (const name of names) files.set(name, readFile(path.join(dir, name)));
  }
  if (await publishGroup(group, files, options)) console.log('已导入', group, files.size, '个文件');
}

function verify() {
  const { game, audio, thumbnails } = readExtension(source, { strict: true });
  audioNames(audio);
  console.log('扩展包校验通过，游戏预览', game.size, '个文件，试听', audio.files.size, '条，缩略图', thumbnails.size, '张');
}

const [command, option] = process.argv.slice(2);
if (command === 'prepare' && option === '--audio') {
  await migrate('audio');
} else if (command === 'prepare' && !option) {
  // 已安装或由新版生成器更新的分组优先，避免旧缓存覆盖较新内容。
  for (const group of groups) {
    if (!fs.existsSync(path.join(extendRoot, group))) await migrate(group, { onlyMissing: true });
  }
  verify();
} else if (command === 'verify') {
  verify();
} else if (command === 'pack') {
  await withExtensionLock(() => {
    verify();
    const output = path.join(work, 'material-store-extend.zip');
    execFileSync('python3', [fileURLToPath(new URL('./pack-extension.py', import.meta.url)), extendRoot, output]);
    console.log(output, 'SHA-256', digest(readFile(output)));
  });
} else {
  throw Error('用法：extend.mjs prepare [--audio] | verify | pack');
}
