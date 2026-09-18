import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

export default function DroneScene({flightStyle}){
 const host=useRef(null), controlsRef=useRef(null), modelRef=useRef(null);const [failed,setFailed]=useState(false),[rotate,setRotate]=useState(false);
 useEffect(()=>{if(controlsRef.current)controlsRef.current.autoRotate=rotate;},[rotate]);
 useEffect(()=>{if(modelRef.current){modelRef.current.scale.setScalar(flightStyle==='Long-range'?1.12:flightStyle==='Cinematic'?.88:1);}},[flightStyle]);
 useEffect(()=>{
  const container=host.current;let renderer;
  try {renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});}catch{setFailed(true);return;}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));renderer.setClearColor(0x000000,0);container.appendChild(renderer.domElement);
  renderer.domElement.setAttribute('aria-label','Interactive 3D FPV drone. Drag to orbit, or use the rotate view button.');
  const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(40,1,.1,100);camera.position.set(5,5,7);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableZoom=false;controls.enablePan=false;controls.enableDamping=true;controls.minPolarAngle=.15;controls.maxPolarAngle=Math.PI*.8;controls.autoRotateSpeed=1;controlsRef.current=controls;
  scene.add(new THREE.HemisphereLight(0xe8f1d8,0x323525,3));const light=new THREE.DirectionalLight(0xffffff,5);light.position.set(3,6,4);scene.add(light);const rim=new THREE.DirectionalLight(0xff7022,4);rim.position.set(-4,2,-3);scene.add(rim);
  const carbon=new THREE.MeshStandardMaterial({color:0x252a24,roughness:.55,metalness:.75}),orange=new THREE.MeshStandardMaterial({color:0xff792f,metalness:.65,roughness:.25}),black=new THREE.MeshStandardMaterial({color:0x10120f,roughness:.85}),metal=new THREE.MeshStandardMaterial({color:0x999e96,metalness:.9,roughness:.3}),glass=new THREE.MeshStandardMaterial({color:0x19495c,metalness:1,roughness:.08});
  const model=new THREE.Group();model.rotation.y=-.25;scene.add(model);modelRef.current=model;
  const box=(w,h,d,mat,x=0,y=0,z=0,parent=model)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;};
  const cylinder=(r,h,mat,x,y,z,parent=model)=>{const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;};
  box(.95,.1,1.75,carbon,0,0,0);box(.85,.08,1.65,carbon,0,.5,0);box(.68,.42,1.05,black,0,.76,.05);box(.73,.045,.19,carbon,0,.98,.05);
  box(.6,.08,.6,new THREE.MeshStandardMaterial({color:0x274d30,metalness:.4,roughness:.7}),0,.24,0);
  for(const x of [-1,1])for(const z of [-1,1]){const mx=x*1.5,mz=z*1.5;const arm=box(.22,.11,2.25,carbon,mx/2,.04,mz/2);arm.rotation.y=Math.atan2(mx,mz);cylinder(.25,.3,black,mx,.2,mz);cylinder(.255,.09,orange,mx,.39,mz);cylinder(.055,.2,metal,mx,.48,mz);cylinder(.045,.45,orange,x*.36,.26,z*.64);const prop=new THREE.Group();prop.position.set(mx,.5,mz);model.add(prop);for(let k=0;k<3;k++){const blade=new THREE.Mesh(new THREE.SphereGeometry(1,16,8),orange);blade.scale.set(.13,.018,.56);const a=k*Math.PI*2/3;blade.position.set(Math.sin(a)*.49,0,Math.cos(a)*.49);blade.rotation.y=a;prop.add(blade);}}
  box(.57,.45,.32,black,0,.25, -.86);const lens=cylinder(.19,.16,metal,0,.27,-1.08);lens.rotation.x=Math.PI/2;const lensGlass=cylinder(.155,.025,glass,0,.27,-1.17);lensGlass.rotation.x=Math.PI/2;
  const antenna=cylinder(.025,.8,black,.25,.84,.79);antenna.rotation.x=.2;cylinder(.095,.21,black,.25,1.3,.88);
  const grid=new THREE.GridHelper(12,24,0x485235,0x2d3423);grid.position.y=-.85;scene.add(grid);
  const size=()=>{const w=container.clientWidth,h=container.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();};const observer=new ResizeObserver(size);observer.observe(container);size();
  let visible=true;const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});visibility.observe(container);
  renderer.setAnimationLoop(()=>{if(visible){controls.update();renderer.render(scene,camera);}});
  const contextLost=(event)=>{event.preventDefault();setFailed(true);};renderer.domElement.addEventListener('webglcontextlost',contextLost);
  return ()=>{renderer.setAnimationLoop(null);observer.disconnect();visibility.disconnect();controls.dispose();scene.traverse(obj=>{obj.geometry?.dispose();if(obj.material){const materials=Array.isArray(obj.material)?obj.material:[obj.material];materials.forEach(m=>m.dispose());}});renderer.domElement.removeEventListener('webglcontextlost',contextLost);renderer.dispose();renderer.domElement.remove();controlsRef.current=null;modelRef.current=null;};
 },[]);
 return <div className="drone-scene">{failed?<div className="scene-fallback"><img src="/images/fpv-hero.png" alt="FPV drone build concept"/><p>3D isn’t available in this browser. Explore the build concept above.</p></div>:<><div className="canvas-host" ref={host}/><div className="scene-toolbar"><span>DRAG TO EXPLORE · CONCEPT MODEL</span><button onClick={()=>setRotate(!rotate)} aria-pressed={rotate}>{rotate?'Pause rotation':'Rotate view'}</button></div></>}</div>;
}
