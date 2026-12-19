import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Minus, Plus, RotateCcw } from 'lucide-react';

const models = {
  Freestyle: ['racing-fpv-drone', 'Racing FPV'],
  Cinematic: ['cinewhoop-fpv-drone', 'Cinewhoop FPV'],
  'Long-range': ['quadcopter-drone', 'Quadcopter'],
};

function disposeModel(model) {
  model?.traverse(({ geometry, material }) => {
    geometry?.dispose();
    if (!material) return;
    for (const texture of Object.values(material)) {
      if (texture?.isTexture) {
        texture.source.data?.close?.();
        texture.dispose();
      }
    }
    material.dispose();
  });
}

export default function DroneScene({ flightStyle }) {
  const [slug, title] = models[flightStyle];
  const host = useRef(null);
  const viewer = useRef(null);
  const [status, setStatus] = useState('loading');
  const [spin, setSpin] = useState(false);

  useEffect(() => {
    const container = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      setStatus('failed');
      return;
    }
    const canvas = renderer.domElement;
    container.appendChild(canvas);
    canvas.setAttribute('aria-label', '3D drone model. Drag to orbit or use the controls below.');
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.03, 40);
    const controls = new OrbitControls(camera, canvas);
    controls.enablePan = false;
    controls.autoRotateSpeed = 1.3;
    const room = new RoomEnvironment();
    const generator = new THREE.PMREMGenerator(renderer);
    const studio = generator.fromScene(room, 0.04);
    scene.environment = studio.texture;
    generator.dispose();
    room.dispose();
    const light = new THREE.DirectionalLight(0xfff4df, 2.1);
    light.position.set(3, 6, 4);
    const rim = new THREE.DirectionalLight(0xc9e2ff, 3);
    rim.position.set(-4, 3, -3);
    scene.add(light, rim);

    let model, activeSlug, visible = false, disposed = false, frame, last;
    function draw(time) {
      frame = null;
      if (!visible || disposed || !model) return;
      if (controls.autoRotate) {
        controls.update(Math.min((time - (last ?? time)) / 1000, 0.05));
        requestDraw();
      }
      last = time;
      renderer.render(scene, camera);
    }
    function requestDraw() {
      if (!frame && visible && !disposed) frame = requestAnimationFrame(draw);
    }
    controls.addEventListener('change', requestDraw);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestDraw();
    });
    visibility.observe(container);

    function reset() {
      const cine = activeSlug === 'cinewhoop-fpv-drone';
      const distance = (cine ? 3.82 : 3.5) / Math.min(1, camera.aspect / 1.32);
      camera.setViewOffset(camera.aspect, 1, 0, cine ? 0.1 : 0.045, camera.aspect, 1);
      camera.position.set(0.48, 0.54, 1).setLength(distance);
      controls.minDistance = distance * 0.38;
      controls.maxDistance = distance * 1.65;
      controls.target.set(0, 0, 0);
      controls.update();
      requestDraw();
    }
    function resize() {
      const { clientWidth: w, clientHeight: h } = container;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      reset();
    }
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    resize();
    const fail = () => { if (!disposed) setStatus('failed'); };
    canvas.addEventListener('webglcontextlost', fail);
    viewer.current = {
      controls, reset, requestDraw,
      zoom: factor => {
        camera.position.multiplyScalar(factor);
        controls.update();
        requestDraw();
      },
      load: (slug, signal) => {
        activeSlug = slug;
        setStatus('loading');
        if (model) {
          scene.remove(model);
          disposeModel(model);
          model = null;
          renderer.clear();
        }
        fetch('/models/' + slug + '.glb', { signal })
          .then(response => {
            if (!response.ok) throw Error('Model unavailable');
            return response.arrayBuffer();
          })
          .then(bytes => new GLTFLoader().parseAsync(bytes, ''))
          .then(({ scene: loaded }) => {
            if (disposed || signal.aborted) return disposeModel(loaded);
            model = loaded;
            const box = new THREE.Box3().setFromObject(model);
            model.position.sub(box.getCenter(new THREE.Vector3()));
            scene.add(model);
            reset();
            setStatus('ready');
          })
          .catch(() => { if (!signal.aborted) fail(); });
      },
    };
    return () => {
      disposed = true;
      viewer.current = null;
      cancelAnimationFrame(frame);
      visibility.disconnect();
      observer.disconnect();
      controls.dispose();
      disposeModel(model);
      studio.dispose();
      canvas.removeEventListener('webglcontextlost', fail);
      renderer.dispose();
      canvas.remove();
    };
  }, []);

  useEffect(() => {
    const request = new AbortController();
    viewer.current?.load(slug, request.signal);
    return () => request.abort();
  }, [slug]);

  useEffect(() => {
    if (!viewer.current) return;
    viewer.current.controls.autoRotate = spin;
    viewer.current.requestDraw();
  }, [spin]);

  return (
    <div className="drone-scene" data-model={slug} data-status={status}>
      <div className="canvas-host" ref={host} />
      <strong className="model-title">{title}</strong>
      <a className="model-credit" href={'https://mint.gg/free-3d-models/' + slug}
        target="_blank" rel="noreferrer">Mint / CC0</a>
      {status === 'loading' && <div className="model-message" role="status">Loading 3D model...</div>}
      {status === 'failed' && (
        <div className="scene-fallback">
          <img src={'/models/' + slug + '.jpg'} alt={title} />
          <p>Static preview. Interactive 3D is unavailable.</p>
        </div>
      )}
      {status === 'ready' && (
        <div className="scene-toolbar">
          <button aria-label="Zoom out" onClick={() => viewer.current.zoom(1.2)}><Minus size={17} /></button>
          <button aria-label="Zoom in" onClick={() => viewer.current.zoom(1 / 1.2)}><Plus size={17} /></button>
          <button aria-label="Reset view" onClick={() => { setSpin(false); viewer.current.reset(); }}><RotateCcw size={16} /></button>
          <button onClick={() => setSpin(!spin)} aria-pressed={spin}>{spin ? 'Pause rotation' : 'Rotate view'}</button>
        </div>
      )}
    </div>
  );
}
