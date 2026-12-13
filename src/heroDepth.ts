import * as THREE from 'three';

/** A small, continuous depth warp: no cut-out edges or invented image pixels. */
export function mountHeroDepth(host: HTMLElement) {
  let disposed = false;
  let frame = 0;
  let loaded = false;
  const pointer = new THREE.Vector2();
  const target = new THREE.Vector2();
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.domElement.className = 'hero-depth';
  renderer.domElement.setAttribute('aria-hidden', 'true');
  host.append(renderer.domElement);
  const texture = new THREE.TextureLoader().load('/assets/garden-desktop.webp', () => {
    if (disposed) { texture.dispose(); return; }
    loaded = true;
    wake();
  });
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.ShaderMaterial({
    uniforms: { art: { value: texture }, pointer: { value: pointer }, cover: { value: new THREE.Vector2(1, 1) } },
    vertexShader: `varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `uniform sampler2D art; uniform vec2 pointer; uniform vec2 cover;
      varying vec2 vUv;
      float region(vec2 p, vec2 center, vec2 size) {
        vec2 d = (p-center)/size; return exp(-dot(d,d)*2.);
      }
      void main() {
        vec2 uv = (vUv-.5)*cover+.5;
        float man = region(uv,vec2(.51,.32),vec2(.18,.48));
        float leftFlower = region(uv,vec2(.14,.74),vec2(.22,.32));
        float rightFlower = region(uv,vec2(.86,.32),vec2(.25,.42));
        float lettering = region(uv,vec2(.51,.77),vec2(.4,.13));
        float depth = .22 + man*.8 + leftFlower*.55 + rightFlower*.95 + lettering*.15;
        // The distortion smoothly vanishes at the edges to preserve cover framing.
        vec2 edge = smoothstep(vec2(0.),vec2(.08),vUv)*smoothstep(vec2(0.),vec2(.08),1.-vUv);
        uv -= pointer*vec2(.006,.004)*depth*edge.x*edge.y;
        gl_FragColor = texture2D(art,uv);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const geometry = new THREE.PlaneGeometry(2, 2);
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(geometry, material));
  const camera = new THREE.Camera();
  function draw() {
    frame = 0;
    if (disposed || !loaded) return;
    pointer.lerp(target, .09);
    if (pointer.distanceTo(target) < .0005) pointer.copy(target);
    renderer.render(scene, camera);
    renderer.domElement.dataset.ready = 'true';
    if (!pointer.equals(target)) frame = requestAnimationFrame(draw);
  }
  function wake() { if (!frame && !disposed && loaded) frame = requestAnimationFrame(draw); }
  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    renderer.setSize(width, height, false);
    const aspect = width / height;
    material.uniforms.cover.value.set(Math.min(1, aspect / (16 / 9)), Math.min(1, (16 / 9) / aspect));
    wake();
  };
  const reset = () => { target.set(0, 0); wake(); };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse' || scrollY > 2 || document.querySelector('dialog[open]')) return reset();
    target.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2);
    wake();
  };
  const scroll = () => {
    // Reset immediately, before the first visible frame of the scrubbing video.
    if (scrollY > 2) { target.set(0, 0); pointer.set(0, 0); wake(); }
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  document.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', reset);
  window.addEventListener('scroll', scroll, { passive: true });
  window.addEventListener('blur', reset);
  const lost = () => { renderer.domElement.style.display = 'none'; };
  renderer.domElement.addEventListener('webglcontextlost', lost);
  resize();
  return () => {
    disposed = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    document.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', reset);
    window.removeEventListener('scroll', scroll);
    window.removeEventListener('blur', reset);
    texture.dispose(); geometry.dispose(); material.dispose(); renderer.dispose();
    renderer.domElement.remove();
  };
}
