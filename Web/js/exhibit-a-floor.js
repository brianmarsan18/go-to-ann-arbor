import { walkPedestrian, jumpPedestrian } from './pedestrian-motion.js';
// Playable excerpt of the public Hutchins Hall first-floor diagram:
// https://michigan.law.umich.edu/resource-center/law-school-maps
// Classroom 100 projects from the long corridor, with the courtyard opposite.
// Dimensions, furniture, and all mock-trial activity are authored for the game.
export const QUAD = { x: 695, z: 618.6 };
export const HALL = { x: 693.8, z: 641 };
export const ENTRY = { x: 10.3, z: 3.6 };
export const FILE = { x: -8.1, z: -8.65 };

export const walls = [
  [-10.2, -10.1, 1.2, -9.8], [-10.2, -10, -9.9, 5.4],
  [0.9, -10, 1.2, 2.25], [-10, 1.95, -3.1, 2.25],
  [-0.6, 1.95, 11.7, 2.25], [11.4, 2, 11.7, 5.4], [-10, 5.15, 11.7, 5.45]
];
export const benches = [-5.8, -3.1, -0.4].flatMap(z =>
  [[-8.65, z, -5.75, z + 0.65], [-3.7, z, -1.3, z + 0.65]]);
export const table = [-9.1, -9.25, -7.1, -8.2];
const solids = [...walls, ...benches, table];
const near = (a,b,r) => Math.hypot(a.x-b.x,a.z-b.z) <= r;

function canStand(x,z) {
  const r = 0.24;
  return !solids.some(([l,t,h,b]) => x > l-r && x < h+r && z > t-r && z < b+r);
}

// Distance to the first obstruction along a unit ray. Both the drawn field
// of view and the detection rule use the same walls and high-backed benches.
export function sightDistance(prof, angle, obstacles = solids) {
  const dx = Math.sin(angle), dz = Math.cos(angle);
  let length = prof.range;
  for (const [x0,z0,x1,z1] of obstacles) {
    const ax = (x0-prof.x)/(dx || 1e-10), bx = (x1-prof.x)/(dx || 1e-10);
    const az = (z0-prof.z)/(dz || 1e-10), bz = (z1-prof.z)/(dz || 1e-10);
    const enter = Math.max(0, Math.min(ax,bx), Math.min(az,bz));
    if (enter <= Math.min(Math.max(ax,bx), Math.max(az,bz))) length = Math.min(length, enter);
  }
  return length;
}

export function newRound() {
  return { player:{...ENTRY, heading:-Math.PI/2, speed:0, position:{y:0}, verticalVel:0, grounded:true}, time:0, pace:0, alert:0, caught:0, carrying:false, moving:false };
}
export function professors(round) {
  const t = round.time;
  // The lecturer turns between the projection screen and the mock jury.
  const turn = Math.min(1, Math.max(0, (Math.cos(t*0.82)+0.14)*2.6));
  const pace = round.pace;
  return [
    {x:-4.8, z:-8.25, yaw: Math.PI*turn, half:0.61, range:7.4, walking:false},
    {x:3.2+3.1*Math.sin(pace), z:3.62, yaw:Math.atan2(Math.cos(pace),0.18), half:0.53, range:3.75, walking:true}
  ];
}
export function stepRound(s,dt,keys) {
  if (s.caught > 0) {
    s.caught = Math.max(0,s.caught-dt);
    if (!s.caught) Object.assign(s,newRound());
    return;
  }
  s.time += dt;
  s.pace += dt * (s.carrying ? 0.72 : 0.49);
  const p = s.player;
  walkPedestrian(p, keys, dt);
  jumpPedestrian(p, keys, dt, 0);
  p.grounded = !p.jumping && !(p.jumpPrep > 0);
  const dx = Math.sin(p.heading) * p.speed * dt;
  const dz = Math.cos(p.heading) * p.speed * dt;
  const previousX = p.x, previousZ = p.z;
  if (canStand(p.x + dx, p.z)) p.x += dx;
  if (canStand(p.x, p.z + dz)) p.z += dz;
  if (p.x === previousX && p.z === previousZ) p.speed = 0;
  const seen = professors(s).some(prof => {
    const x=p.x-prof.x, z=p.z-prof.z, dist=Math.hypot(x,z), angle=Math.atan2(x,z);
    return Math.cos(angle-prof.yaw) >= Math.cos(prof.half) && dist <= sightDistance(prof,angle);
  });
  s.alert = Math.max(0, Math.min(1,s.alert + dt*(seen ? 0.83 : -1.05)));
  if (s.alert >= 1) { s.caught = 1.25; s.moving=false; }
}
export function floorAction(s) {
  if (s.caught) return '';
  if (!s.carrying && near(s.player,FILE,1.75)) return 'Take the envelope';
  if (s.carrying && near(s.player,ENTRY,1.6)) return 'Return to the Quad';
  return '';
}
