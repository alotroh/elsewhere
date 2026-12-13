const svg = 'http://www.w3.org/2000/svg';
const hold = 3000;
const fade = 800;
const spacing = 26;
const radius = 108;
const desktopQuery = '(min-width: 768px) and (min-aspect-ratio: 4/5) and (hover: hover) and (pointer: fine)';

type Point = { x: number; y: number };
type Stamp = { path: SVGPathElement; time: number };

function polygonRadius(angle: number, sides: number) {
  const sector = 2 * Math.PI / sides;
  const localAngle = angle - sector * Math.round(angle / sector);
  return Math.cos(sector / 2) / Math.cos(localAngle);
}

function brush(center: Point, distance: number) {
  const phase = distance / 320;
  const triangle = Math.max(0, Math.sin(phase));
  const square = Math.max(0, Math.sin(phase - 2.1));
  const turn = phase * .43;
  const points = Array.from({ length: 28 }, (_, index) => {
    const angle = index * 2 * Math.PI / 28;
    const base = 1 + .82 * (triangle * (polygonRadius(angle - turn, 3) - 1) +
      square * (polygonRadius(angle - turn, 4) - 1));
    const edge = base + .06 * Math.sin(angle * 5 + phase) + .035 * Math.sin(angle * 9 - phase);
    return { x: center.x + Math.cos(angle) * radius * edge, y: center.y + Math.sin(angle) * radius * edge };
  });
  const midpoint = (a: Point, b: Point) => `${((a.x + b.x) / 2).toFixed(1)} ${((a.y + b.y) / 2).toFixed(1)}`;
  return `M${midpoint(points.at(-1)!, points[0])}${points.map((point, index) =>
    `Q${point.x.toFixed(1)} ${point.y.toFixed(1)} ${midpoint(point, points[(index + 1) % points.length])}`).join('')}Z`;
}

export function mountHeroNightTrail(hero: HTMLElement, layer: HTMLElement, mask: SVGGElement) {
  const desktop = matchMedia(desktopQuery);
  const stamps: Stamp[] = [];
  let last: (Point & { time: number }) | undefined;
  let distance = 0;
  let frame = 0;
  let timer = 0;

  function draw(now: number) {
    frame = 0;
    while (stamps[0] && now - stamps[0].time >= hold + fade) stamps.shift()!.path.remove();
    const oldest = stamps[0];
    if (!oldest) return;
    const remaining = hold - (now - oldest.time);
    if (remaining > 0) {
      timer = window.setTimeout(() => { timer = 0; frame = requestAnimationFrame(draw); }, remaining);
      return;
    }
    for (const { path, time } of stamps) {
      const progress = (now - time - hold) / fade;
      if (progress <= 0) break;
      path.setAttribute('opacity', String(1 - progress * progress * (3 - 2 * progress)));
    }
    frame = requestAnimationFrame(draw);
  }

  function move(event: PointerEvent) {
    if (!desktop.matches || event.pointerType !== 'mouse') return;
    const bounds = layer.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const now = performance.now();
    const point = {
      x: (event.clientX - bounds.left) * layer.clientWidth / bounds.width,
      y: (event.clientY - bounds.top) * layer.clientHeight / bounds.height,
    };
    const from = last ?? { ...point, time: now };
    const length = Math.hypot(point.x - from.x, point.y - from.y);
    if (last && length < spacing) return;
    const steps = Math.max(1, Math.ceil(length / spacing));
    const previousTime = Math.max(from.time, now - 85);
    for (let step = 1; step <= steps; step++) {
      const fraction = step / steps;
      const path = document.createElementNS(svg, 'path');
      path.setAttribute('d', brush({
        x: from.x + (point.x - from.x) * fraction,
        y: from.y + (point.y - from.y) * fraction,
      }, distance + length * fraction));
      mask.append(path);
      stamps.push({ path, time: previousTime + (now - previousTime) * fraction });
    }
    distance += length;
    last = { ...point, time: now };
    if (!frame && !timer) frame = requestAnimationFrame(draw);
  }

  function endStroke() { last = undefined; }
  function clear() {
    endStroke();
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    frame = timer = 0;
    stamps.length = 0;
    mask.replaceChildren();
  }

  hero.addEventListener('pointermove', move, { passive: true });
  hero.addEventListener('pointerleave', endStroke);
  window.addEventListener('blur', endStroke);
  window.addEventListener('resize', clear);
  desktop.addEventListener('change', clear);
  return () => {
    clear();
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerleave', endStroke);
    window.removeEventListener('blur', endStroke);
    window.removeEventListener('resize', clear);
    desktop.removeEventListener('change', clear);
  };
}
