import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import FrameTurntable from './FrameTurntable';

type Look = { name: string; url: string; format?: 'frames' };
const slotCount = 3;
const highlandCoat: Look = {
  name: 'The Highland Coat',
  url: '/assets/highland-coat/frames',
  format: 'frames',
};

function release(root: THREE.Object3D) {
  root.traverse(object => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(material => {
      for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose();
      material.dispose();
    });
  });
}

function LookViewer({ look, active, reduced }: { look: Look; active: boolean; reduced: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const playback = useRef({ active, reduced });
  const redraw = useRef<() => void>(() => {});
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => { playback.current = { active, reduced }; redraw.current(); }, [active, reduced]);
  useEffect(() => {
    const element = host.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
    catch { setUnavailable(true); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setClearColor(0xffffff, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(29, 1, .01, 50);
    camera.position.set(0, 1.05, 4.8); camera.lookAt(0, 1, 0);
    const turntable = new THREE.Group(); scene.add(turntable);
    scene.add(new THREE.HemisphereLight(0xe9f3ff, 0xb9ac9c, 2.5));
    const key = new THREE.DirectionalLight(0xffffff, 3.5); key.position.set(3, 5, 4); scene.add(key);
    const rim = new THREE.DirectionalLight(0xdce9ff, 2); rim.position.set(-3, 3, -2); scene.add(rim);
    let disposed = false, frame = 0, last = 0, loaded = false;
    const draw = (time = performance.now()) => {
      frame = 0;
      if (disposed || document.hidden || !playback.current.active || !loaded) { last = 0; return; }
      if (!playback.current.reduced && last) turntable.rotation.y += Math.min((time - last) / 1000, .05) * .22;
      last = time;
      renderer.render(scene, camera);
      element.dataset.rotation = turntable.rotation.y.toFixed(4);
      if (!playback.current.reduced) frame = requestAnimationFrame(draw);
    };
    const wake = () => { cancelAnimationFrame(frame); frame = 0; draw(); };
    redraw.current = wake;
    const resize = () => {
      const { width, height } = element.getBoundingClientRect();
      renderer.setSize(width, height); camera.aspect = width / Math.max(height, 1);
      camera.position.z = Math.max(4.8, 2.6 / camera.aspect);
      camera.updateProjectionMatrix(); wake();
    };
    const observer = new ResizeObserver(resize); observer.observe(element);
    document.addEventListener('visibilitychange', wake);
    new GLTFLoader().load(look.url, gltf => {
      if (disposed) { release(gltf.scene); return; }
      const bounds = new THREE.Box3().setFromObject(gltf.scene);
      const size = bounds.getSize(new THREE.Vector3());
      const center = bounds.getCenter(new THREE.Vector3());
      if (!Number.isFinite(size.y) || size.y <= 0) { release(gltf.scene); setUnavailable(true); return; }
      const scale = 2 / size.y;
      gltf.scene.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
      gltf.scene.scale.setScalar(scale);
      // Deliberately do not start AnimationMixer: approved motion is a turntable, not a walk cycle.
      turntable.add(gltf.scene); loaded = true; element.dataset.loaded = 'true'; resize();
    }, undefined, () => { if (!disposed) setUnavailable(true); });
    return () => {
      disposed = true; cancelAnimationFrame(frame); observer.disconnect();
      document.removeEventListener('visibilitychange', wake); redraw.current = () => {};
      release(scene); renderer.dispose(); renderer.domElement.remove();
    };
  }, [look.url]);
  return <figure className="collection-look"><div className="look-viewport" ref={host} role="img" aria-label={`${look.name}, rotating collection look`} />
    <figcaption>{look.name}{unavailable && <span role="status"> — Preview unavailable</span>}</figcaption></figure>;
}

export default function Collection({ active, reduced }: { active: boolean; reduced: boolean }) {
  const [looks, setLooks] = useState<Look[]>([highlandCoat]);
  useEffect(() => {
    const abort = new AbortController();
    fetch('/assets/collection.json', { signal: abort.signal, cache: 'no-cache' }).then(response => {
      if (!response.ok) throw new Error('Collection manifest unavailable');
      return response.json() as Promise<unknown>;
    }).then(data => {
      if (!Array.isArray(data)) return;
      const configured = data.filter((item): item is Look =>
        !!item && typeof item.name === 'string' && typeof item.url === 'string'
        && (item.format === 'frames' ? /^\/assets\/[\w/-]+$/.test(item.url) : /^\/assets\/.*\.(glb|gltf)$/i.test(item.url)));
      if (configured.length && !abort.signal.aborted) setLooks(configured);
    }).catch(() => { /* The bundled Highland Coat stays available if the manifest fails. */ });
    return () => abort.abort();
  }, []);
  return <section className="screen-two" id="collection" data-visible={active} aria-hidden={!active} aria-label="Collection 001">
    <div className="collection-content" inert={!active}>
      <div className="collection-looks" data-count={looks.length} tabIndex={0} role="region" aria-label="Collection looks">
        {looks.map(look => look.format === 'frames'
          ? <figure className="collection-look" key={look.url}>
              <FrameTurntable name={look.name} directory={look.url} active={active} reduced={reduced} />
              <figcaption>{look.name}</figcaption>
            </figure>
          : <LookViewer key={look.url} look={look} active={active} reduced={reduced} />)}
        {Array.from({ length: Math.max(0, slotCount - looks.length) }, (_, index) => {
          const number = String(looks.length + index + 1).padStart(2, '0');
          return <figure className="collection-look look-placeholder" key={number}>
            <div className="look-viewport" aria-hidden="true"><span>+</span></div>
            <figcaption>Look {number} <span>Coming soon</span></figcaption>
          </figure>;
        })}
      </div>
    </div>
  </section>;
}
