import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { STLLoader } from 'three/addons/loaders/STLLoader.js';

export default function StlPreview({ file }) {
  const hostRef = useRef(null);
  const [dims, setDims] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) return;
    let cancelled = false;
    let cleanup = () => {};

    async function init() {
      try {
        const buffer = await file.arrayBuffer();
        if (cancelled || !hostRef.current) return;

        const loader = new STLLoader();
        const geometry = loader.parse(buffer);
        geometry.computeVertexNormals();
        geometry.computeBoundingBox();

        const box = geometry.boundingBox;
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        setDims({
          x: Math.round(size.x * 10) / 10,
          y: Math.round(size.y * 10) / 10,
          z: Math.round(size.z * 10) / 10,
        });

        const container = hostRef.current;
        let renderer;
        try {
          renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        } catch {
          setError('3D preview unavailable in this browser. Your STL file is still attached.');
          geometry.dispose();
          return;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setClearColor(0x000000, 0);
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1000);
        camera.position.set(2.2, 1.8, 2.4);

        const controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.enablePan = false;
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.6;

        scene.add(new THREE.HemisphereLight(0xf3f7eb, 0x26291e, 2.6));
        const key = new THREE.DirectionalLight(0xffffff, 3.2);
        key.position.set(4, 6, 5);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xfa762d, 2.2);
        rim.position.set(-4, -2, -4);
        scene.add(rim);

        geometry.center();
        const material = new THREE.MeshStandardMaterial({
          color: 0xfa762d,
          roughness: 0.42,
          metalness: 0.25,
        });
        const mesh = new THREE.Mesh(geometry, material);
        mesh.scale.setScalar(1.5 / maxDim);
        mesh.rotation.x = -Math.PI / 2;
        scene.add(mesh);

        const grid = new THREE.GridHelper(3.5, 14, 0x485235, 0x2a2f22);
        grid.position.y = -0.85;
        scene.add(grid);

        const updateSize = () => {
          const w = container.clientWidth || 300;
          const h = container.clientHeight || 220;
          renderer.setSize(w, h);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        };
        const observer = new ResizeObserver(updateSize);
        observer.observe(container);
        updateSize();

        renderer.setAnimationLoop(() => {
          controls.update();
          renderer.render(scene, camera);
        });

        cleanup = () => {
          renderer.setAnimationLoop(null);
          observer.disconnect();
          controls.dispose();
          geometry.dispose();
          material.dispose();
          renderer.dispose();
          renderer.domElement.remove();
        };
      } catch {
        if (!cancelled) {
          setError('Could not render preview for this file, but it is ready to upload.');
        }
      }
    }

    setError('');
    setDims(null);
    init();

    return () => {
      cancelled = true;
      cleanup();
    };
  }, [file]);

  return (
    <div className="stl-preview-box">
      {error ? (
        <p className="stl-preview-msg">{error}</p>
      ) : (
        <>
          <div className="stl-canvas-host" ref={hostRef} aria-label="3D STL model preview" />
          <div className="stl-preview-meta">
            <span>DRAG TO INSPECT MODEL</span>
            {dims && (
              <span>
                Bounding size: {dims.x} × {dims.y} × {dims.z} units (mm)
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
