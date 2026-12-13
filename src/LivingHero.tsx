import { useEffect, useRef } from 'react';
import './living.css';

const assets = '/assets/living/';

export function LivingHero({ active, mobile, reduced }: { active: boolean; mobile: boolean; reduced: boolean }) {
  const scene = useRef<HTMLDivElement>(null);
  const linen = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const root = scene.current!;
    const canvas = linen.current!;
    const context = canvas.getContext('2d');
    const texture = new Image();
    let frame = 0;
    let width = 0;
    let height = 0;
    let ratio = 1;
    let x = 0;
    let y = 0;
    let targetX = 0;
    let targetY = 0;
    let previous = 0;
    let time = 0;

    function draw(delta: number) {
      time += delta;
      const ease = 1 - Math.exp(-delta * 5);
      x += (targetX - x) * ease;
      y += (targetY - y) * ease;
      root.style.setProperty('--look-x', x.toFixed(3));
      root.style.setProperty('--look-y', y.toFixed(3));
      if (!context || !texture.naturalWidth) return;
      context.clearRect(0, 0, width, height);
      // Wide canvas strips sample the original cloth and bend at different wind phases.
      const ribbons = mobile ? [[-.23, .12, .9, .12, .55], [.62, .46, .74, .09, .45]]
        : [[-.09, .085, .62, .13, .8], [.62, .11, .57, .115, .74], [-.21, .71, .58, .15, .68], [.75, .59, .38, .10, .65]];
      for (const [left, top, size, thickness, opacity] of ribbons) {
        context.globalAlpha = opacity;
        const segments = 96;
        const step = size * width / segments;
        const sourceStep = texture.width / segments;
        const offset = left * width + x * 14;
        for (let i = 0; i < segments; i++) {
          const edge = Math.round((offset + i * step) * ratio) / ratio;
          const nextEdge = Math.round((offset + (i + 1) * step) * ratio) / ratio;
          const wave = Math.sin(i * .15 - time * .8 + top * 9) * height * .009;
          const sweep = Math.sin(i / segments * Math.PI) * height * .045;
          context.drawImage(texture, i * sourceStep, 0, sourceStep, texture.height,
            edge, top * height + wave + sweep + y * 8, nextEdge - edge, height * thickness);
        }
      }
    }

    function tick(now: number) {
      frame = 0;
      if (!active || reduced || document.hidden) { previous = 0; return; }
      draw(previous ? Math.min((now - previous) / 1000, .05) : 0);
      previous = now;
      frame = requestAnimationFrame(tick);
    }
    function wake() {
      if (!frame && active && !reduced && !document.hidden) frame = requestAnimationFrame(tick);
    }
    function resize() {
      width = root.clientWidth;
      height = root.clientHeight;
      ratio = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context?.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(0);
    }
    function move(event: PointerEvent) {
      if (!active || reduced || mobile || event.pointerType !== 'mouse') return;
      targetX = event.clientX / innerWidth * 2 - 1;
      targetY = event.clientY / innerHeight * 2 - 1;
    }
    function reset() { targetX = 0; targetY = 0; }
    const observer = new ResizeObserver(resize);
    observer.observe(root);
    texture.onload = () => { draw(0); wake(); };
    texture.src = `${assets}linen.webp`;
    root.addEventListener('pointermove', move, { passive: true });
    root.addEventListener('pointerleave', reset);
    document.addEventListener('visibilitychange', wake);
    wake();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      texture.onload = null;
      root.removeEventListener('pointermove', move);
      root.removeEventListener('pointerleave', reset);
      document.removeEventListener('visibilitychange', wake);
    };
  }, [active, mobile, reduced]);

  return <div ref={scene} className="living-hero" data-active={active}>
    <h1 className="sr-only">ELSEWHERE — Living Reality</h1>
    <img className="living-ground" src={`${assets}ground.webp`} alt="" fetchPriority="high" />
    <img className="living-clouds" src={`${assets}clouds.webp`} alt="" />
    <canvas ref={linen} className="living-linen" aria-hidden="true" />
    <div className="living-water" aria-hidden="true" />
    <div className="living-subject">
      <div className="living-shadow" aria-hidden="true" />
      <img className="living-reflection" src={`${assets}chair.webp`} alt="" />
      <img className="living-chair" src={`${assets}chair.webp`} alt="Модель в тёмном пальто сидит в кресле, накрытом льняной тканью, посреди солончака." fetchPriority="high" />
    </div>
    <div className="living-impact" aria-hidden="true">
      <img className="living-drop" src={`${assets}drop.webp`} alt="" />
      <img className="living-ring" src={`${assets}ripple.webp`} alt="" />
    </div>
  </div>;
}
