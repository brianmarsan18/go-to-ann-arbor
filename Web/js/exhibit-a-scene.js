import * as THREE from 'three/webgpu';
import { PersonCrowd, PersonRig } from './pedestrians.js';
import { walls, benches, table, ENTRY, FILE, professors, sightDistance } from './exhibit-a-floor.js';

const wood = 0x704831, panel = 0x493429, stone = 0xc4b394, brass = 0xd6af58;
function box(root,x,y,z,w,h,d,color) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), new THREE.MeshLambertMaterial({color}));
  mesh.position.set(x,y,z); root.add(mesh); return mesh;
}
function slab(root,r,y,h,color) {
  return box(root,(r[0]+r[2])/2,y,(r[1]+r[3])/2,r[2]-r[0],h,r[3]-r[1],color);
}
// Flat signs stay legible in the city's changing light.
function lettering(root, text, x,y,z,width,height, fg='#ffdf82',bg='#213c38') {
  const c=document.createElement('canvas'); c.width=512; c.height=128;
  const ctx=c.getContext('2d');
  ctx.fillStyle=bg; ctx.fillRect(0,0,512,128);
  ctx.strokeStyle=fg; ctx.lineWidth=3; ctx.strokeRect(6,6,500,116);
  ctx.fillStyle=fg; ctx.font='bold 58px Georgia'; ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText(text,256,66,472);
  const tex=new THREE.CanvasTexture(c); tex.colorSpace=THREE.SRGBColorSpace;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}));
  sign.position.set(x,y,z);root.add(sign); return sign;
}

const flatFloor = () => 0;
function crowdAt(root, count) {
  const crowd = new PersonCrowd(count, { farDistance: Infinity, castShadow: false });
  // PersonCrowd shares character geometry with the city.
  for (const mesh of crowd.meshes) mesh.userData.sharedPersonGeometry = true;
  root.add(...crowd.meshes);
  return crowd;
}
function ring(root,size,color) {
  const mesh=new THREE.Mesh(new THREE.RingGeometry(size*0.86,size,48),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,depthWrite:false}));
  mesh.rotation.x=-Math.PI/2;mesh.position.y=0.12;root.add(mesh);return mesh;
}
export function streetMarker(scene,spot,y,label,withPartner) {
  const root=new THREE.Group();scene.add(root);root.position.set(spot.x,y,spot.z);
  const markerRing = ring(root, 2.45, 0xffc83e);
  // Keep the start zone readable on the sloped courtyard landscaping.
  markerRing.material.transparent = true;
  markerRing.material.opacity = 0.92;
  markerRing.renderOrder = 4;
  const banner=lettering(root,label,0,3.3,0,3.5,0.88);
  if (withPartner) {
    const crowd = crowdAt(root, 1);
    const partner = new PersonRig({seed:17, hair:0.6, female:true});
    partner.update(0.016, 0.8, 0, Math.PI, flatFloor);
    crowd.begin(); crowd.add(partner); crowd.end();
  }
  return {root,banner};
}

const SIGHT_SEGMENTS = 32;
function visionMesh(scene) {
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.Float32BufferAttribute((SIGHT_SEGMENTS + 2) * 3, 3);
  geometry.setAttribute('position', positions.setUsage(THREE.DynamicDrawUsage));
  const triangles = [];
  for (let i = 1; i <= SIGHT_SEGMENTS; i++) triangles.push(0, i, i + 1);
  geometry.setIndex(triangles);
  const fill = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
    color: 0xdb8738, opacity: 0.45, transparent: true, depthWrite: false, side: THREE.DoubleSide
  }));
  // A contrasting perimeter stays readable on both wood and the hall runner.
  const outline = new THREE.BufferGeometry();
  outline.setAttribute('position', positions);
  const edge = new THREE.LineLoop(outline, new THREE.LineBasicMaterial({color: 0xffcc86, depthWrite: false}));
  fill.frustumCulled = edge.frustumCulled = false;
  fill.add(edge);
  scene.add(fill);
  return { positions, fill, edge };
}

function setVision({ positions, fill, edge }, professor, caught) {
  positions.setXYZ(0, professor.x, 0.085, professor.z);
  for (let i = 0; i <= SIGHT_SEGMENTS; i++) {
    const angle = professor.yaw + professor.half * (2 * i / SIGHT_SEGMENTS - 1);
    const reach = sightDistance(professor, angle);
    positions.setXYZ(i + 1, professor.x + Math.sin(angle) * reach, 0.085, professor.z + Math.cos(angle) * reach);
  }
  positions.needsUpdate = true;
  fill.material.color.setHex(caught ? 0xe63533 : 0xdb8738);
  edge.material.color.setHex(caught ? 0xffa293 : 0xffcc86);
}

// Tile grain and mortar in metres so long walls keep the same scale as short returns.
function dressSurfaces(scene) {
  const maps = new Map();
  function finish(isOak) {
    if (maps.has(isOak)) return maps.get(isOak);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#e9e5dc'; ctx.fillRect(0,0,256,256);
    let seed = 93;
    const rand = () => ((seed = (1664525*seed + 1013904223) >>> 0)/4294967296);
    for (let i=0; i<7000; i++) {
      ctx.fillStyle = 'rgba(62,45,34,' + (rand()*0.13) + ')';
      ctx.fillRect(rand()*256,rand()*256,isOak ? 6+rand()*39 : 1+rand()*3,1);
    }
    ctx.fillStyle = isOak ? '#948b79' : '#bfb9ae';
    for(let y=0;y<256;y+=64){
      ctx.fillRect(0,y,256,isOak?1:2);
      ctx.fillRect(y%128?64:192,y,2,64);
    }
    const map = new THREE.CanvasTexture(canvas);
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.colorSpace = THREE.SRGBColorSpace;
    maps.set(isOak,map);
    return map;
  }
  scene.traverse(mesh => {
    const g = mesh.geometry;
    if (g?.type !== 'BoxGeometry') return;
    const color = mesh.material.color.getHex();
    if (![wood,panel,stone].includes(color)) return;
    const {width,height,depth} = g.parameters;
    const uv = g.attributes.uv;
    for (let i=0;i<uv.count;i++) {
      const face = Math.floor(i/4);
      uv.setXY(i,uv.getX(i)*(face<2?depth:width)/1.8,uv.getY(i)*(face===2||face===3?depth:height)/1.8);
    }
    mesh.material.map = finish(color!==stone);
  });
}

export function makeFloor(view) {
  const scene=new THREE.Scene(); scene.background=new THREE.Color(0x232e30);
  scene.add(new THREE.HemisphereLight(0xfff3d9,0x9b8076,2.0));
  const sun=new THREE.DirectionalLight(0xffe4b9,2.0);sun.position.set(-8,18,9);scene.add(sun);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.045, 90);
  slab(scene,[-10.45,-10.35,1.45,2.25],-0.28,0.54,wood);
  slab(scene,[-10.45,1.92,11.9,5.65],-0.29,0.56,stone);
  for(let x=-9.5;x<1;x+=0.67) box(scene,x,0,-3.9,0.018,0.012,11.7,panel);
  for(let x=-9.9;x<11.4;x+=1.25) box(scene,x,0.005,3.6,0.022,0.01,3.1,0x938675);
  // A stone border and a woven hall runner tie the entrance back to the classroom.
  slab(scene,[-9.85,3.14,11.35,4.21],0.009,0.012,0x586d6a);
  for(const z of [3.23,4.12]) box(scene,0.75,0.019,z,21.2,0.012,0.045,brass);
  // The courtyard lawn and the cloister piers frame the open side of the cutaway.
  slab(scene,[-3.6,5.5,9.4,11.8],-0.32,0.4,0x6f875d);
  for(let x=-3.4;x<10;x+=2.1) {
    box(scene,x,0.65,5.3,0.32,1.3,0.42,stone);
    box(scene,x,1.32,5.3,0.52,0.16,0.54,0xe3d7ba);
  }
  for (const r of walls) {
    const height = 3.85;
    slab(scene,r,height/2,height,stone);
    const trim = [r[0]-0.025,r[1]-0.025,r[2]+0.025,r[3]+0.025];
    slab(scene,trim,0.48,0.96,panel);
    slab(scene,trim,0.99,0.07,wood); slab(scene,r,height+0.035,0.07,brass);
  }
  // Leaded windows with stone mullions along the rear wall.
  for (const x of [-8.8,-7.45,-1.65,-0.3]) {
    box(scene,x,1.47,-9.72,1.04,1.2,0.09,0x77999d);
    box(scene,x,1.47,-9.64,0.055,1.2,0.09,stone);
    box(scene,x,1.45,-9.64,1.05,0.06,0.09,stone);
  }
  // A limestone surround and oak wainscoting behind the lecturer.
  for (const x of [-9.66,-6.65,-2.62,0.65]) {
    box(scene,x,1.5,-9.62,0.22,3.0,0.36,stone);
    box(scene,x,2.91,-9.58,0.43,0.25,0.42,0xdfd0ad);
  }
  box(scene,-4.5,2.94,-9.78,11.2,0.18,0.42,stone);
  for (let x=-9.55;x<1;x+=0.85) box(scene,x,0.46,-9.61,0.72,0.55,0.16,wood);
  for (const x of [-3.15,-0.57]) {
    box(scene,x,1.12,2.1,0.24,2.24,0.4,stone);
    box(scene,x,2.26,2.1,0.43,0.16,0.46,brass);
  }
  for(const [x,y,roll] of [[-2.5,2.57,0.46],[-1.22,2.57,-0.46]]) {
    const rib=box(scene,x,y,2.1,1.47,0.18,0.36,stone);
    rib.rotation.z=roll;
  }
  lettering(scene,'EXHIBIT A',-4.65,1.55,-9.53,3.65,0.93);
  lettering(scene,'100  ·  MOOT COURT',-6.5,0.99,2.22,3.35,0.6);
  for(const [l,t,r,b] of benches) {
    slab(scene,[l+0.12,t+0.1,r-0.12,b-0.1],0.24,0.46,panel);
    slab(scene,[l,t,r,b],0.53,0.14,wood);
    slab(scene,[l,t+0.48,r,b+0.02],0.83,0.59,wood);
    slab(scene,[l,t+0.47,r,b+0.025],1.14,0.045,brass);
  }
  slab(scene,table,0.87,0.14,panel);
  for(const x of [-8.93,-7.27]) for(const z of [-9.08,-8.36]) box(scene,x,0.43,z,0.12,0.86,0.12,wood);
  const file=box(scene,FILE.x,0.974,FILE.z,0.72,0.075,0.49,0xffce38);
  file.rotation.y=-0.17;box(file,0,0.042,0.03,0.32,0.012,0.15,0xfff3c3);
  const seal = lettering(scene,'FINAL EXAM',FILE.x,1.19,FILE.z+0.32,1.12,0.29,'#ffdd8c','#3f342c');
  // Enclosed ceilings, oak transverse beams, window bays and brass pendant lights.
  slab(scene,[-10.2,-10.1,1.2,2.26],3.93,0.18,0xcabca3);
  slab(scene,[-10.2,1.94,11.7,5.45],3.93,0.18,0xcabca3);
  for (let x=-9; x<11; x+=3.4) {
    box(scene,x,3.71,3.7,0.16,0.27,3.1,wood);
    box(scene,x,3.43,3.68,0.035,0.42,0.035,brass);
    const lantern = box(scene,x,3.15,3.68,0.26,0.42,0.26,0xffe0a3);
    lantern.material.emissive.setHex(0xffd191);
    for (const z of [5.09,2.31]) {
      if (z<3 && x>-3.4 && x<0) continue;
      box(scene,x,2.23,z,1.72,1.88,0.065,wood);
      const glass=box(scene,x,2.23,z+(z>3?-0.045:0.045),1.55,1.73,0.04,0x839fa6);
      glass.material.emissive.setHex(0x253b42);
      const face=z+(z>3?-0.09:0.09);
      box(scene,x,2.23,face,0.055,1.73,0.04,stone);
      box(scene,x,2.33,face,1.55,0.055,0.04,stone);
    }
  }
  for(let z=-9;z<2;z+=2.65) box(scene,-4.4,3.69,z,11.0,0.29,0.19,wood);
  box(scene,11.35,1.26,3.66,0.1,2.52,1.52,wood);
  box(scene,11.27,1.1,3.19,0.13,0.055,0.25,brass);
  lettering(scene,'LAW QUAD',11.24,2.79,3.66,1.42,0.32).rotation.y=-Math.PI/2;
  lettering(scene,'100  ·  MOOT COURT',-2.4,1.85,2.65,1.55,0.32).rotation.y=Math.PI/2;
  dressSurfaces(scene);
  const exitRing=ring(scene,0.87,0x8bedd2);exitRing.position.set(ENTRY.x,0.035,ENTRY.z);
  const crowd = crowdAt(scene, 3);
  const player = new PersonRig({seed:4.2, scale:1, girth:1.02, hair:0.18});
  const faculty = [new PersonRig({seed:36, girth:1.09}), new PersonRig({seed:83, female:true, hair:0.6})];

  const fields = faculty.map(() => visionMesh(scene));
  return {scene,camera,update(s,aspect,dt) {
    const at = s.player;

    const yaw = at.heading + view.orbitYawOffset + (view.controllerManager.keys.lookBack ? Math.PI : 0);
    const pov = view.activePresetId === 'pov';
    const back = yaw + Math.PI;
    const clearance = sightDistance({x:at.x,z:at.z,range:3.5 * view.zoomMultiplier}, back, walls);
    const distance = pov ? 0 : Math.max(0.03, clearance - 0.18);
    player.update(dt,at.x,at.z,at.heading,flatFloor,null,at.position.y);
    crowd.begin(); if (!pov && distance > 0.72) crowd.add(player);
    professors(s).forEach((p,i)=>{
      faculty[i].update(dt,p.x,p.z,p.yaw,flatFloor);
      crowd.add(faculty[i]);
      setVision(fields[i], p, s.caughtBy === i);
    });
    crowd.end();
    file.visible=seal.visible=!s.carrying; exitRing.visible=s.carrying;
    const eye = 1.58 + at.position.y;
    camera.position.set(at.x + Math.sin(back)*distance, eye + distance*(0.17+view.orbitPitchOffset), at.z + Math.cos(back)*distance);
    camera.lookAt(at.x+Math.sin(yaw)*2.3, eye - (pov ? 2.3*view.orbitPitchOffset : 0.24), at.z+Math.cos(yaw)*2.3);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }};
}
export function disposeScene(root) {
  root.traverse(object => {
    if (!object.geometry) return;
    if (!object.userData.sharedPersonGeometry) object.geometry.dispose();
    object.material.map?.dispose();
    object.material.dispose();
  });
  root.removeFromParent();
}
