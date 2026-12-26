import { useCallback, useEffect, useRef, useState } from 'react';

const SAVE_EVERY_MS = 12000;

/**
 * Follows the player's clock. `onSave(seconds)` is called now and then while the
 * video plays, and when it stops or the page is left.
 */
export default function usePlaybackProgress({ playerRef, isPlaying, startTime, onSave }) {
  const [currentTime, setCurrentTime] = useState(startTime);
  const position = useRef(startTime);
  const onSaveRef = useRef(onSave);
  useEffect(() => {
    onSaveRef.current = onSave;
  });

  const sync = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    position.current = player.getCurrentTime() || 0;
    setCurrentTime(position.current);
  }, [playerRef]);

  useEffect(() => {
    if (!isPlaying) return undefined; // opening a video does not overwrite the saved place
    const save = () => onSaveRef.current(position.current);
    let lastSave = Date.now();
    const timer = setInterval(() => {
      sync();
      if (Date.now() - lastSave < SAVE_EVERY_MS) return;
      lastSave = Date.now();
      save();
    }, 1000);
    window.addEventListener('pagehide', save);
    return () => {
      clearInterval(timer);
      window.removeEventListener('pagehide', save);
      save();
    };
  }, [isPlaying, sync]);

  return { currentTime, sync };
}
