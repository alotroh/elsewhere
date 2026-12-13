import { useEffect, useRef } from 'react';

const frameCount = 72;
const frameInterval = 1000 / 9;
const frameUrl = (directory: string, index: number) =>
  `${directory}/frame_${String(index).padStart(3, '0')}.webp`;

export default function FrameTurntable({ name, directory, active, reduced }: {
  name: string;
  directory: string;
  active: boolean;
  reduced: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const index = useRef(0);

  useEffect(() => {
    if (!active || reduced) return;
    const surface = canvas.current!;
    const context = surface.getContext('2d');
    if (!context) return;
    const pending = new Map<number, Promise<HTMLImageElement | null>>();
    let disposed = false;
    let timer = 0;
    let playing = false;

    const load = (number: number) => {
      const cached = pending.get(number);
      if (cached) return cached;
      const image = new Image();
      image.src = frameUrl(directory, number);
      const decoded = image.decode().then(() => image, () => null);
      pending.set(number, decoded);
      return decoded;
    };

    const draw = async () => {
      const current = index.current;
      const image = await load(current);
      if (disposed || document.hidden) { playing = false; return; }
      if (image) {
        context.clearRect(0, 0, surface.width, surface.height);
        context.drawImage(image, 0, 0);
        surface.dataset.frame = String(current);
      }
      pending.delete(current);
      index.current = (current + 1) % frameCount;
      for (let offset = 0; offset < 4; offset++) {
        void load((index.current + offset) % frameCount);
      }
      timer = window.setTimeout(draw, frameInterval);
    };
    const wake = () => {
      if (!document.hidden && !playing) {
        playing = true;
        void draw();
      }
    };
    document.addEventListener('visibilitychange', wake);
    wake();
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', wake);
      pending.clear();
    };
  }, [active, directory, reduced]);

  return <div className="look-viewport frame-turntable" role="img" aria-label={name}>
    <div className="turntable-art">
      <img src={frameUrl(directory, 0)} alt="" width="480" height="1180" decoding="async" />
      <canvas ref={canvas} width="480" height="1180" aria-hidden="true" />
    </div>
  </div>;
}
