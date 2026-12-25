import assert from 'node:assert/strict';
import * as THREE from 'three';
import {CameraRig,WalkSteering,angleDelta,clipCamera} from './src/camera-rig.js';
import {WorldRenderer} from './src/render3d.js';
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} ≈ ${b}`);

for(const heading of [0,Math.PI/2,Math.PI,-Math.PI/2,.47]){const rig=new CameraRig();rig.recenter(heading);const p=rig.offset(),length=Math.hypot(p.x,p.z);near(p.x/length,-Math.cos(heading));near(p.z/length,-Math.sin(heading));assert.ok(p.y>0);}
const orbit=new CameraRig();orbit.orbit(400,10000);assert.ok(orbit.pitch<=1.08);orbit.orbit(0,-20000);assert.ok(orbit.pitch>=.10);for(let i=0;i<100;i++)orbit.zoom(999);assert.equal(orbit.distance,20);for(let i=0;i<100;i++)orbit.zoom(-999);assert.equal(orbit.distance,2.8);
const manualYaw=orbit.yaw;orbit.update(1,0,true);near(orbit.yaw,manualYaw);orbit.autoFollow=false;orbit.update(5,0,true);near(orbit.yaw,manualYaw);orbit.autoFollow=true;orbit.update(1,0,true);assert.notEqual(orbit.yaw,manualYaw);
orbit.dragging=true;const heldYaw=orbit.yaw;orbit.update(10,Math.PI,true);near(orbit.yaw,heldYaw);orbit.dragging=false;

function runCamera(fps){const rig=new CameraRig();for(let i=0;i<fps*2;i++)rig.update(1/fps,.6,true);return rig.yaw;}
near(runCamera(30),runCamera(120));
// Holding sideways movement stays straight as the camera settles behind the avatar.
const rig=new CameraRig(),walk=new WalkSteering();let x=0,y=0;
for(let i=0;i<600;i++){const d=walk.direction(1,0,rig.yaw,rig.revision);x+=d.x/60;y+=d.y/60;rig.update(1/60,Math.atan2(d.y,d.x),true);}
near(x,10);near(y,0);assert.ok(Math.abs(angleDelta(rig.yaw,-Math.PI/2))<.001);
rig.orbit(-100,0);const steered=walk.direction(1,0,rig.yaw,rig.revision);near(steered.x,Math.cos(rig.yaw));near(steered.y,-Math.sin(rig.yaw));walk.direction(0,0,rig.yaw,rig.revision);const forward=walk.direction(0,-1,rig.yaw,rig.revision);near(forward.x,-Math.sin(rig.yaw));near(forward.y,-Math.cos(rig.yaw));

const target={x:0,y:1.3,z:0},desired={x:0,y:4,z:8},wall={min:{x:-2,y:0,z:3},max:{x:2,y:10,z:5}};
assert.deepEqual(clipCamera(target,desired),desired);const safe=clipCamera(target,desired,[wall]);assert.ok(safe.z<2.78&&safe.z>0,'Camera stays in front of the wall');
const room={min:{x:1.4,y:.3,z:1.4},max:{x:28.6,y:20,z:28}};const inside=clipCamera({x:2,y:1.3,z:2},{x:-5,y:5,z:-5},[],room);assert.ok(inside.x>=1.4&&inside.z>=1.4);

// Exercise the actual follow method with Three.js camera objects, without a browser or GPU.
function renderer(){const r=Object.create(WorldRenderer.prototype);Object.assign(r,{cameraRig:new CameraRig(),camera:new THREE.PerspectiveCamera(48,16/9,.1,450),focus:new THREE.Vector3(),sun:new THREE.DirectionalLight(),buildingMeshes:[],cameraRoom:null,cameraReady:false});return r;}
const r=renderer(),obstruction={visible:true,userData:{cameraBox:new THREE.Box3(new THREE.Vector3(-2,0,3),new THREE.Vector3(2,10,5))}};r.buildingMeshes.push(obstruction);r.follow(0,0,false,{dt:1/60});assert.ok(r.camera.position.z<2.78);assert.equal(obstruction.visible,true,'Buildings stay visible during camera avoidance');
r.buildingMeshes=[];for(let i=0;i<120;i++)r.follow(i/30,4,false,{dt:1/60,heading:0,moving:true});assert.ok(Math.abs(r.focus.x-119/30)<.2,'Camera target tracks the moving character');assert.ok(r.camera.position.x<r.focus.x,'Camera settles behind eastbound walking');
console.log('PASS: full orbit, recentering, zoom/pitch limits, manual override, frame-rate-independent follow, stable WASD, wall avoidance and actual Three.js camera tracking');
