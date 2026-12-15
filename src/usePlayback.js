import { useState } from 'react';
import { useMemory } from './lib/workspace.js';

export function usePlayback(key, loop, setLoop) {
  const [state, update] = useMemory(key + '.play', { paused:false, speed:1 });
  const [replayId, bump] = useState(0);
  const [finishId, finish] = useState(0);
  const setPaused = paused => update(old => ({ ...old, paused }));
  const setSpeed = speed => update(old => ({ ...old, speed }));
  const replay = () => { setPaused(false); bump(n => n+1); };
  const release = () => { setPaused(false); finish(n => n+1); };
  return { ...state, setPaused, setSpeed, loop, setLoop, replay, replayId, release, finishId };
}
