// Keep only the latest target while the decoder is serving the previous seek.
export function scrubGarden(video: HTMLVideoElement, source: string, onReady: () => void, onError: () => void) {
  const fps = 24;
  let target = 0;
  let frame = 0;
  const seek = () => {
    frame = 0;
    if (video.readyState < 2 || video.seeking || !Number.isFinite(video.duration)) return;
    const time = Math.max(0, Math.min(target, video.duration - 1 / fps));
    if (Math.abs(video.currentTime - time) > 0.25 / fps) video.currentTime = time;
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(seek);
  };
  // The initial paused frame is the only one needed for the photo handoff.
  const ready = () => { onReady(); schedule(); };
  video.addEventListener('loadeddata', ready, { once: true });
  video.addEventListener('seeked', schedule);
  video.addEventListener('error', onError);
  video.src = source;

  return {
    update(progress: number) {
      if (!Number.isFinite(video.duration)) return;
      target = Math.round(progress * (video.duration * fps - 1)) / fps;
      schedule();
    },
    dispose() {
      cancelAnimationFrame(frame);
      video.removeEventListener('loadeddata', ready);
      video.removeEventListener('seeked', schedule);
      video.removeEventListener('error', onError);
      video.removeAttribute('src');
      video.load();
    },
  };
}
