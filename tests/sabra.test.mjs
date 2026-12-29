import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, equip, step } from '../src/run.ts';
import { sabraPose } from '../src/sabra.ts';
const bot=(x,y=0)=>({id:398,type:'crawler',x,y,hp:1000,maxHp:1000,cool:999});
test('Sabra alternates which foot lifts without changing the approved idle stance',()=>{
 const r=createRun('sabra');r.dx=1;
 const a=sabraPose(r);r.time=.24;const b=sabraPose(r);
 assert.notEqual(a.leftY,b.leftY);assert.notEqual(a.rightY,b.rightY);assert.notEqual(a.leftY,a.rightY);
 r.dx=0;assert.equal(sabraPose(r).leftY,0);assert.equal(sabraPose(r).rightY,0);
});
test('an in-range hit triggers the aimed swing on the same tick as original damage',()=>{
 const r=createRun('sabra');const e=bot(0,-65);r.bots.push(e);
 step(r,.016,{x:0,y:0});
 assert.equal(e.hp,969);
 assert.equal(r.saberStrike.angle,-Math.PI/2);
 const hit=sabraPose(r);assert.equal(hit.phase,'strike');assert.equal(hit.blade,-Math.PI/2);
 r.time+=.15;assert.equal(sabraPose(r).phase,'recover');
 r.time+=.35;assert.notEqual(sabraPose(r).phase,'recover');
});
test('a blade readies near an enemy without dealing early damage; followers do not trigger hero pose',()=>{
 const r=createRun('sabra');r.gear[0].ready=.07;r.bots.push(bot(74));assert.equal(sabraPose(r).phase,'ready');
 step(r,.016,{x:0,y:0});assert.equal(r.bots[0].hp,1000);assert.equal(r.saberStrike,undefined);
 const f=createRun('hercules');equip(f,'saber');f.gear[0].ready=999;f.bots.push(bot(-52,35));step(f,.016,{x:0,y:0});
 assert.equal(f.bots[0].hp,969);assert.equal(f.saberStrike,undefined);
});
test('the hit plants the feet and turns the upper body without moving the player',()=>{
 const r=createRun('sabra');r.dx=1;r.time=.05;r.saberStrike={time:r.time,angle:0};
 const strike=sabraPose(r);assert.equal(strike.plant,true);assert.ok(strike.torso>0);assert.equal(strike.frame,-1);
 assert.equal(r.x,0);r.time+=.28;assert.equal(sabraPose(r).plant,false);
});
