const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
export const angleDelta=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
export const behindHeading=heading=>-heading-Math.PI/2;
export const smoothAngle=(from,to,dt,rate=10)=>from+angleDelta(from,to)*(1-Math.exp(-rate*dt));

// Kept independent of WebGL so movement, orbit and wall avoidance can be tested.
export class CameraRig{
 constructor(){this.yaw=0;this.pitch=.34;this.distance=8;this.autoFollow=true;this.manualHold=0;this.revision=0;this.dragging=false;}
 orbit(dx,dy){this.yaw-=dx*.005;this.pitch=clamp(this.pitch+dy*.004,.10,1.08);this.manualHold=2.5;this.revision++;}
 zoom(delta){this.distance=clamp(this.distance*Math.exp(clamp(delta,-300,300)*.0015),2.8,20);}
 recenter(heading){this.yaw=behindHeading(heading);this.pitch=.34;this.manualHold=0;this.revision++;}
 toggleDistance(){this.distance=this.distance<11?15:8;}
 update(dt,heading,moving,driving=false){this.manualHold=Math.max(0,this.manualHold-dt);if(this.autoFollow&&moving&&!this.dragging&&this.manualHold===0)this.yaw=smoothAngle(this.yaw,behindHeading(heading),dt,driving?3.4:2.5);}
 offset(){const flat=Math.cos(this.pitch)*this.distance;return {x:Math.sin(this.yaw)*flat,y:Math.sin(this.pitch)*this.distance,z:Math.cos(this.yaw)*flat};}
}

// Automatic camera turning must not continuously turn the walking direction.
// Re-anchor movement on a key-direction change or a deliberate camera orbit.
export class WalkSteering{
 constructor(){this.reset();}
 reset(){this.inputKey='';this.anchor=0;this.revision=-1;}
 direction(x,y,yaw,revision=0){if(!x&&!y){this.reset();return {x:0,y:0};}const key=x+','+y;if(key!==this.inputKey||revision!==this.revision){this.anchor=yaw;this.inputKey=key;this.revision=revision;}const length=Math.hypot(x,y);return {x:(x*Math.cos(this.anchor)+y*Math.sin(this.anchor))/length,y:(-x*Math.sin(this.anchor)+y*Math.cos(this.anchor))/length};}
}

function entersBox(from,to,box,padding){let enter=0,exit=1,inside=true;for(const axis of ['x','y','z']){const min=box.min[axis]-padding,max=box.max[axis]+padding;if(from[axis]<min||from[axis]>max)inside=false;const step=to[axis]-from[axis];if(Math.abs(step)<1e-9){if(from[axis]<min||from[axis]>max)return null;continue;}let a=(min-from[axis])/step,b=(max-from[axis])/step;if(a>b)[a,b]=[b,a];enter=Math.max(enter,a);exit=Math.min(exit,b);if(enter>exit)return null;}return inside?null:enter;}
export function clipCamera(target,desired,boxes=[],room=null){
 let end={...desired};if(room)for(const axis of ['x','y','z'])end[axis]=clamp(end[axis],room.min[axis],room.max[axis]);
 let fraction=1;for(const box of boxes){const entry=entersBox(target,end,box,.22);if(entry!==null)fraction=Math.min(fraction,Math.max(0,entry-.015));}
 return {x:target.x+(end.x-target.x)*fraction,y:Math.max(.3,target.y+(end.y-target.y)*fraction),z:target.z+(end.z-target.z)*fraction};
}

export function bindCameraInput(element,rig,enabled){
 let drag=null;element.style.touchAction='none';element.tabIndex=0;
 const release=()=>{const previous=drag;drag=null;rig.dragging=false;if(previous){rig.manualHold=2.5;if(element.hasPointerCapture?.(previous.id))element.releasePointerCapture(previous.id);}element.classList.remove('looking');};
 element.addEventListener('contextmenu',e=>{if(enabled())e.preventDefault();});
 element.addEventListener('pointerdown',e=>{if(drag||!enabled()||![0,2].includes(e.button))return;e.preventDefault();element.focus({preventScroll:true});drag={id:e.pointerId,x:e.clientX,y:e.clientY};rig.dragging=true;rig.manualHold=2.5;element.setPointerCapture(e.pointerId);element.classList.add('looking');});
 element.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;if(!enabled()){release();return;}rig.orbit(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])element.addEventListener(event,release);
 element.addEventListener('wheel',e=>{if(!enabled())return;e.preventDefault();rig.zoom(e.deltaY);},{passive:false});
 window.addEventListener('blur',release);
 return {cancel:release};
}
