import * as THREE from 'three';
import { vertexShader, fragmentShader } from './shaders';

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src;
});

export class PaperScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 30);
  private print = document.createElement('canvas');
  private texture = new THREE.CanvasTexture(this.print);
  private geometry: THREE.PlaneGeometry;
  private material: THREE.ShaderMaterial;
  private paper: THREE.Mesh;
  private shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>;
  private key = new THREE.DirectionalLight(0xffffff, 1);
  private depthMaterial: THREE.ShaderMaterial;
  private images: HTMLImageElement[] = [];
  private width = 1;
  private height = 1;
  private aspect = 1;
  private progress = 0;
  private frame = 0;
  private disposed = false;
  private mobile: boolean;
  private left: HTMLElement;
  private right: HTMLElement;
  ready: Promise<void>;

  constructor(private host: HTMLElement, onFailure: () => void) {
    this.left = host.parentElement!.querySelector<HTMLElement>('.hand-left')!;
    this.right = host.parentElement!.querySelector<HTMLElement>('.hand-right')!;
    this.mobile = matchMedia('(max-width: 600px)').matches;
    this.renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0xffffff, 0);
    this.renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 2), 2.5));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.appendChild(this.renderer.domElement);
    this.renderer.domElement.addEventListener('webglcontextlost', this.contextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestored);
    this.camera.position.z = 8;
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;
    this.geometry = new THREE.PlaneGeometry(2, 2, this.mobile ? 56 : 128, this.mobile ? 64 : 128);
    this.material = new THREE.ShaderMaterial({
      uniforms: { uProgress: { value: 0 }, uAspect: { value: 1 }, uPrint: { value: this.texture } },
      vertexShader, fragmentShader, side: THREE.DoubleSide,
    });
    this.paper = new THREE.Mesh(this.geometry, this.material);
    this.depthMaterial = new THREE.ShaderMaterial({
      uniforms: this.material.uniforms, vertexShader,
      fragmentShader: '#include <packing>\nvoid main(){gl_FragColor=packDepthToRGBA(gl_FragCoord.z);}',
      side: THREE.DoubleSide,
    });
    this.paper.customDepthMaterial = this.depthMaterial;
    this.paper.castShadow = true;
    this.paper.frustumCulled = false;
    this.scene.add(this.paper);
    // The light's depth pass uses the exact same vertex deformation as the print.
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShadowMaterial({
      color: 0x30291f, opacity: 0, depthWrite: false,
    }));
    this.shadow.position.z = -.55;
    this.shadow.receiveShadow = true;
    this.scene.add(this.shadow);
    this.key.position.set(3.2, 4.2, 7.5);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(1024, 1024);
    this.key.shadow.bias = -.0005;
    this.key.shadow.normalBias = .008;
    this.key.shadow.radius = 4;
    this.scene.add(this.key, this.key.target);
    this.resize();
    this.ready = Promise.all([loadImage('/assets/hero-base.jpeg'), loadImage('/assets/hero-typography-editorial-v2.png')])
      .then(([base, title]) => {
        if (this.disposed) return;
        this.images = [base, title]; this.resize(); this.render();
        host.dataset.ready = 'true'; this.wake();
      }).catch(() => { if (!this.disposed) onFailure(); });
    window.addEventListener('resize', this.resize);
    document.addEventListener('visibilitychange', this.visibility);
  }
  private contextLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(this.frame); this.frame = 0; this.host.dataset.ready = 'false'; };
  private contextRestored = () => { this.texture.needsUpdate = true; this.host.dataset.ready = 'true'; this.render(); this.wake(); };
  private visibility = () => {
    if (document.hidden) { cancelAnimationFrame(this.frame); this.frame = 0; }
    else { this.render(); this.wake(); }
  };
  private resize = () => {
    this.width = this.host.clientWidth; this.height = this.host.clientHeight;
    this.aspect = this.width / this.height;
    this.camera.left = -this.aspect; this.camera.right = this.aspect; this.camera.updateProjectionMatrix();
    this.shadow.scale.set(this.aspect * 2, 2, 1);
    const shadowSize = Math.max(2, this.aspect * 1.5);
    Object.assign(this.key.shadow.camera, { left: -shadowSize, right: shadowSize, top: shadowSize, bottom: -shadowSize, near: .1, far: 20 });
    this.key.shadow.camera.updateProjectionMatrix();
    const mobile = matchMedia('(max-width: 600px)').matches;
    if (mobile !== this.mobile) {
      this.mobile = mobile; this.geometry.dispose();
      this.geometry = new THREE.PlaneGeometry(2, 2, mobile ? 56 : 128, mobile ? 64 : 128);
      this.paper.geometry = this.geometry;
    }
    this.renderer.setSize(this.width, this.height);
    this.material.uniforms.uAspect.value = this.aspect;
    const dpi = Math.min(Math.max(devicePixelRatio || 1, 2), 2.5, this.renderer.capabilities.maxTextureSize / Math.max(this.width, this.height));
    this.print.width = Math.round(this.width * dpi); this.print.height = Math.round(this.height * dpi);
    this.bake(); this.setProgress(this.progress);
  };
  private bake() {
    if (!this.images.length) return;
    const ctx = this.print.getContext('2d')!;
    const w = this.print.width, h = this.print.height;
    const base = this.images[0];
    const scale = Math.max(w / base.width, h / base.height);
    const dw = base.width * scale, dh = base.height * scale;
    const x = (w - dw) / 2, y = (h - dh) / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    // Original photograph, exact centered cover crop. No cutout, re-touch or overscan.
    ctx.drawImage(base, x, y, dw, dh);
    // Measure the PNG's actual DOM layout so the scroll handoff is pixel-aligned.
    const title = this.host.parentElement!.querySelector<HTMLImageElement>('.hero-title-render')!;
    const rect = title.getBoundingClientRect();
    const stage = this.host.getBoundingClientRect();
    const dpi = w / this.width;
    ctx.drawImage(this.images[1], (rect.left - stage.left) * dpi, (rect.top - stage.top) * dpi, rect.width * dpi, rect.height * dpi);
    this.texture.needsUpdate = true;
  }
  setProgress(p: number) {
    this.progress = p;
    this.material.uniforms.uProgress.value = p;
    const ball = smooth(.70, .90, p), exit = smooth(.90, 1, p);
    this.paper.rotation.set(ball * .45, ball * .6, ball * -.45 + exit * -.25);
    this.paper.position.set(exit * this.aspect * 2.2, exit * 1.5, 0);
    this.paper.visible = p < 1;
    const fold = smooth(.30, .70, p);
    const sx = THREE.MathUtils.lerp(THREE.MathUtils.lerp(1, .24, fold), .115 / this.aspect, ball);
    this.shadow.material.opacity = smooth(.17, .4, p) * .24 * (1 - exit);
    this.paper.updateMatrixWorld();
    [this.left, this.right].forEach((el, i) => {
      const sign = i === 0 ? -1 : 1;
      const grip = new THREE.Vector3(sign * this.aspect * sx, 0, 0).applyMatrix4(this.paper.matrixWorld).project(this.camera);
      const arrival = (1 - smooth(0, .15, p)) * (this.width * .22 + 180);
      const x = (grip.x + 1) * this.width / 2 + sign * arrival;
      const y = (1 - grip.y) * this.height / 2;
      el.style.transform = `translate3d(${x}px,${y}px,0) rotate(${-this.paper.rotation.z}rad) scale(${i === 0 ? 1 : -1},1)`;
      el.style.opacity = String(p >= 1 || p <= 0 ? 0 : 1);
    });
    this.host.dataset.progress = p.toFixed(4);
    this.host.dataset.gpu = p >= 1 ? 'paused' : 'active';
    this.host.style.pointerEvents = p >= 1 ? 'none' : 'auto';
    this.host.style.opacity = p > .001 && this.images.length ? '1' : '0';
    if (p >= 1) { cancelAnimationFrame(this.frame); this.frame = 0; this.renderer.clear(); }
    else { this.render(); this.wake(); }
  }
  private render() { if (!this.disposed && !document.hidden) this.renderer.render(this.scene, this.camera); }
  private wake() { this.render(); }
  dispose() {
    this.disposed = true; cancelAnimationFrame(this.frame);
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.visibility);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.contextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.contextRestored);
    this.geometry.dispose(); this.material.dispose(); this.depthMaterial.dispose(); this.texture.dispose();
    this.key.shadow.map?.dispose(); this.key.dispose();
    this.shadow.geometry.dispose(); this.shadow.material.dispose(); this.renderer.dispose(); this.renderer.domElement.remove();
  }
}
