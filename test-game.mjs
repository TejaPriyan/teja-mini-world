import assert from 'node:assert/strict';
import {venues,newTown,tickTown,blocked,buildings,door,moveBody} from './src/world.js';
import {createGame,tickGame} from './src/games.js';
const sound={play(){},tone(){}};
const input={x:0,y:0,action:false,interact:false};
const tick=(g,dt=.016,extra={})=>tickGame(g,dt,{...input,...extra},sound);
const t=newTown();tickTown(t,1);assert.equal(t.cars.length,90);assert.equal(t.npcs.length,80);assert.ok(t.npcs.every(n=>Number.isFinite(n.x)&&Number.isFinite(n.y)));for(const b of buildings)assert.equal(blocked(door(b).x,door(b).y),false,b.name+' entrance must be reachable');
const b=buildings[0],p={x:b.x,y:b.y+b.h/2+20};moveBody(p,0,-100);assert.ok(p.y>=b.y+b.h/2+14,'Buildings block walking');
for(const v of venues){const g=createGame(v);
 if(v.id==='race'){for(let i=0;i<12;i++){Object.assign(g.player,g.checks[g.check]);tick(g);}}
 if(v.id==='farm'){for(const plot of g.entities.slice(0,8)){Object.assign(g.player,{x:plot.x,y:plot.y});tick(g,.016,{interact:true});assert.equal(plot.state,1);tick(g,4.1);assert.equal(plot.state,2);tick(g,.016,{interact:true});}}
 if(v.id==='cafe'){for(let i=0;i<6;i++){const guest=g.entities.find(e=>e.kind==='customer');const counter=g.entities.find(e=>e.kind===guest.want);Object.assign(g.player,{x:counter.x,y:counter.y});tick(g,.016,{interact:true});Object.assign(g.player,{x:guest.x,y:guest.y});tick(g,.016,{interact:true});}}
 if(v.id==='factory'){for(let i=0;i<8;i++){tick(g,2.4);const parcel=g.entities.find(e=>e.kind==='parcel');Object.assign(g.player,{x:parcel.x,y:parcel.y});tick(g,.016,{interact:true});assert.notEqual(g.carrying,null);const bin=g.entities.find(e=>e.kind==='bin'&&e.bin===g.carrying);Object.assign(g.player,{x:bin.x,y:bin.y});tick(g,.016,{interact:true});}}
 if(['dungeon','harbor','park','marble'].includes(v.id)){for(const o of [...g.entities].filter(e=>['crystal','chest','star'].includes(e.kind))){Object.assign(g.player,{x:o.x,y:o.y});tick(g);}}
 if(v.id==='space'){for(let i=0;i<18;i++){g.entities=[{id:'e999',kind:'enemyShip',x:600,y:400}];g.shots=[{id:'shot',kind:'shot',x:600,y:400}];g.spawn=1;tick(g);}}
 if(v.id==='range'){for(let i=0;i<12;i++){g.spawn=999;g.entities=[{id:'e999',kind:'target',x:600,y:200,base:600,phase:-g.time*1.7}];g.shots=[{id:'test-shot',kind:'shot',x:600,y:200,vx:0,vy:0}];tick(g);}}
 assert.equal(g.won,true,v.id+' can be completed');assert.equal(g.score,g.goal);console.log('PASS: '+v.id+' completion and scoring');
}
const lose=createGame(venues[0]);for(let i=0;i<3;i++){lose.entities=[{id:'e999',kind:'enemyShip',x:lose.player.x,y:lose.player.y}];lose.invul=0;tick(lose);}assert.equal(lose.won,false);assert.equal(lose.health,0);
// Regression checks for minigame fixes (race/factory loss, rock clearance, aimAngle, marble bounce, timeouts).
const raceLose=createGame(venues.find(v=>v.id==='race'));raceLose.entities.forEach(r=>r.progress=3);tick(raceLose);assert.equal(raceLose.ended,true);assert.equal(raceLose.won,false);
const factLose=createGame(venues.find(v=>v.id==='factory'));for(let i=0;i<3;i++){factLose.entities=[{id:'p'+i,kind:'parcel',x:1115,y:630,bin:0}];tick(factLose,.2);}assert.equal(factLose.ended,true);assert.equal(factLose.won,false);
const harbor=createGame(venues.find(v=>v.id==='harbor'));const hChests=harbor.entities.filter(e=>e.kind==='chest'),hRocks=harbor.entities.filter(e=>e.kind==='rock');assert.ok(hRocks.every(r=>hChests.every(c=>Math.hypot(r.x-c.x,r.y-c.y)>=85)),'Harbor rocks stay clear of chests');
const dungeon=createGame(venues.find(v=>v.id==='dungeon'));const dRock=dungeon.entities.find(e=>e.kind==='rock');const dOrc=dungeon.entities.find(e=>e.kind==='enemy');dOrc.x=dRock.x-(dRock.r+19);dOrc.y=dRock.y;dungeon.player.x=dRock.x+200;dungeon.player.y=dRock.y;for(let i=0;i<40;i++)tick(dungeon,.05);assert.ok(Math.hypot(dOrc.x-dRock.x,dOrc.y-dRock.y)>=(dRock.r||30)+17,'Dungeon enemies respect rock obstacles');
const rng=createGame(venues.find(v=>v.id==='range'));tick(rng,.016,{action:true,aimAngle:-Math.PI/4});assert.ok(Math.abs(rng.player.angle+Math.PI/4)<.001);assert.equal(rng.shots.length,1);assert.ok(Math.abs(rng.shots[0].angle+Math.PI/4)<.001,'Range blaster supports pointer aiming');
const mbl=createGame(venues.find(v=>v.id==='marble'));assert.ok(mbl.entities.some(e=>e.kind==='wall'),'Marble has internal obstacle walls');mbl.vx=500;mbl.player.x=1122;tick(mbl,.016);assert.ok(mbl.vx<0,'Marble wall collision reflects velocity');
const timerGame=createGame(venues.find(v=>v.id==='farm'));tick(timerGame,91);assert.equal(timerGame.ended,true);assert.equal(timerGame.won,false);
console.log('PASS: damage, failure, world simulation, minigame regressions, and building collision');

