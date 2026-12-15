export const categories = [
  '背景音乐', '战斗音乐', '事件音乐', '环境音效', '战斗音效', '移动音效', '法术音效', '物品音效', '界面音效', '怪物音效', '综合试听',
];

export function filterTracks(tracks, category, search) {
  const terms = search.trim().toLowerCase().split(/\s+/);
  return tracks.filter(t => {
    if (category && t.category !== category) return false;
    const text = [t.title, t.id, t.file, t.category, t.scene, t.gameRef].join(' ').toLowerCase();
    return terms.every(term => text.includes(term));
  });
}

export function initialSelection(tracks, query) {
  const params = new URLSearchParams(query);
  const track = tracks.find(t => t.id === params.get('track')) ?? tracks[0];
  const n = Number(params.get('variant'));
  const variant = track.variants.length > 1 && Number.isInteger(n) && n > 0 && n <= track.variants.length ? n : 0;
  return { track, variant };
}

// 版本编号从 1 开始，0 表示按导出的间隔连续试听各版本。
export function clipOf(track, variant) {
  const part = track.variants[variant - 1] ?? { start: 0, frames: track.frames };
  const bins = track.peaks.length / track.frames;
  return {
    start: part.start / track.sampleRate, duration: part.frames / track.sampleRate,
    peaks: track.peaks.slice(Math.floor(part.start * bins), Math.ceil((part.start + part.frames) * bins)),
  };
}

export function timeLabel(seconds) {
  if (seconds < 10) return seconds.toFixed(2) + ' s';
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export function afterTrack(list, track, mode) {
  if (mode === 'one') return track;
  const i = list.indexOf(track);
  if (i < 0) return;
  if (mode === 'list') return list[(i + 1) % list.length];
  const next = list[i + 1];
  if (track.category.endsWith('音乐') && next?.category.endsWith('音乐')) return next;
}
