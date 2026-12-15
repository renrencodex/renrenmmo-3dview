import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { readAudioCatalog } from '../server/audio-preview.js';
import { afterTrack, clipOf, filterTracks, initialSelection, timeLabel } from '../src/audio/library.js';
import { AudioPlayer } from '../src/audio/player.js';

const content = Buffer.from('RIFF');
const step = {
  id: 'stepGrass', file: 'stepGrass.wav', title: '靴底 · 草地', category: '移动音效',
  scene: '跑步脚步', gameRef: 'sfx.mp3 · stepGrass', source: '采样剪辑与混音', credit: 'Kenney',
  bytes: content.length, sha256: createHash('sha256').update(content).digest('hex'),
  channels: 1, sampleRate: 24000, frames: 19920, peaks: Array.from({ length: 240 }, (_, i) => i),
  variants: [0, 7920, 15840].map(start => ({ start, frames: 4080 })),
};

test('audio index accepts only complete, unchanged files named by the export', t => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-sound-')));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const read = () => readAudioCatalog(dir);
  const write = (...tracks) => fs.writeFileSync(path.join(dir, 'catalog.json'), JSON.stringify({ version: 1, tracks }));
  const wav = path.join(dir, step.file);
  const stale = path.join(dir, 'old.wav');
  assert.match(read().listing.error, /尚未安装/);
  write(step);
  assert.match(read().listing.error, /不完整/);
  fs.writeFileSync(stale, content);
  fs.writeFileSync(wav, content);
  assert.deepEqual([...read().files.keys()], ['@audio/stepGrass.wav']);
  assert.deepEqual(read().listing.tracks, [step]);
  fs.writeFileSync(path.join(dir,'bowString.wav'), content);
  write({ ...step, id:'bowString', file:'bowString.wav', credit:'原创合成' });
  assert.equal(read().listing.tracks[0].credit, '');
  assert.match(read().listing.tracks[0].source,/原创合成/);
  write(step);

  write(step, step);
  assert.equal(read().files.size, 0);
  for (const invalid of [
    { id: '../old', file: '../old.wav' }, { file: 'index.html' }, { peaks: [256] },
    { frames: step.frames - 1 }, { variants: [step.variants[0], ...step.variants] },
    { bytes: 5 }, { sha256: 'bad' },
  ]) {
    write(step, { ...step, id: 'old', file: 'old.wav', ...invalid });
    assert.deepEqual(read().listing.tracks, []);
  }
  write(step);
  fs.writeFileSync(wav, 'xxxx');
  assert.equal(read().files.size, 0);
  fs.unlinkSync(wav);
  fs.symlinkSync(stale, wav);
  assert.equal(read().files.size, 0);
});

test('audio search, sharing and transport respect the selected list and version', () => {
  const theme = { ...step, id: 'title', file: 'title.mp3', category: '背景音乐', title: '裂隙余烬',
    scene: '序章', gameRef: 'title-0.mp3', variants: [] };
  const fight = { ...theme, id: 'fury', category: '战斗音乐' };
  const list = [theme, fight, step];
  assert.deepEqual(filterTracks(list, '移动音效', 'STEPgrass.wav 跑步 草地 sfx'), [step]);
  assert.deepEqual(filterTracks(list, '战斗音乐', '跑步'), []);
  assert.deepEqual(initialSelection(list, '?track=stepGrass&variant=2'), { track: step, variant: 2 });
  assert.deepEqual(initialSelection(list, '?track=unknown&variant=3'), { track: theme, variant: 0 });
  assert.equal(initialSelection(list, '?track=stepGrass&variant=4').variant, 0);
  assert.equal(clipOf(step, 0).duration, 0.83);
  const clip = clipOf(step, 2);
  assert.equal(clip.start, 0.33);
  assert.equal(clip.duration, 0.17);
  assert.deepEqual(clip.peaks, step.peaks.slice(95, 145));
  assert.equal(timeLabel(clip.duration), '0.17 s');
  assert.equal(timeLabel(120), '2:00');
  assert.equal(afterTrack(list, theme, 'auto'), fight);
  assert.equal(afterTrack(list, fight, 'auto'), undefined);
  assert.equal(afterTrack([step, theme], step, 'auto'), undefined);
  assert.equal(afterTrack(list, step, 'one'), step);
  assert.equal(afterTrack(list, step, 'list'), theme);
  assert.equal(afterTrack([theme], step, 'list'), undefined);
});

test('a late WAV decode cannot replace the current clip or restart it after stop', async t => {
  const pending = Promise.withResolvers();
  const decoding = Promise.withResolvers();
  const calls = [];
  const context = {
    currentTime: 0, resume() {}, close() {}, createGain: () => ({ connect() {}, gain: {} }),
    decodeAudioData() { decoding.resolve(); return pending.promise; },
    createBufferSource: () => ({ connect() {}, start(...args) { calls.push(args); }, stop() {}, disconnect() {} }),
  };
  t.mock.method(globalThis, 'fetch', async () => ({ ok: true, arrayBuffer() {} }));
  const player = new AudioPlayer();
  player.context = context;
  player.select(step, 1);
  const first = player.play();
  await decoding.promise;
  player.select(step, 2);
  const buffer = player.buffer = {};
  await player.play();
  pending.resolve({});
  await first;
  assert.equal(player.buffer, buffer);
  assert.deepEqual(calls, [[0, 0.33, 0.17]]);
  context.currentTime = 0.1;
  player.pause();
  assert.equal(player.position, 0.1);
  player.seek(0.08);
  await player.play();
  assert.equal(calls.length, 2);
  assert.ok(Math.abs(calls[1][1] - 0.41) < 1e-8);
  player.stop();
  assert.equal(player.position, 0);
  assert.equal(player.status, 'idle');
  player.dispose();
  assert.equal(player.buffer, null);
});
