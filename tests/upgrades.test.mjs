import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun, equip, choose, step, addXP, weaponStats, upgradePreview } from '../src/run.ts';
const foe=(x,y=0)=>({id:999,type:'crawler',x,y,hp:1000,maxHp:1000,cool:999});
test('rank preview is pure and matches the actual next hit',()=>{
 const r=createRun('sabra');const old=JSON.stringify(r);
 assert.deepEqual(upgradePreview(r,'saber').lines,['31 → 41 damage / hit','87 → 91 reach']);
 assert.equal(JSON.stringify(r),old);
 r.state='draft';r.queued=1;r.choices=['saber'];assert.equal(choose(r,'saber'),true);
 assert.equal(r.upgrade.title,'Beam Saber · Rank 2');const b=foe(60);r.bots.push(b);step(r,.01,{x:0,y:0});
 assert.ok(Math.abs((1000-b.hp)-40.92)<1e-9);assert.equal(r.fx[0].grade,2);
});
test('preview and simulation agree for weapons, systems, and capped healing',()=>{
 const r=createRun('sabra');const before=weaponStats(r,r.gear[0]);
 for(const [id,part] of [['rail','squad'],['bits','squad'],['flux','damage'],['actuator','cooldown'],['plating','hull'],['magnet','pickup'],['repair','now']])
   assert.match(upgradePreview(r,id).lines.join(' '),new RegExp(part,'i'));
 equip(r,'flux');equip(r,'actuator');equip(r,'plating');equip(r,'magnet');
 const after=weaponStats(r,r.gear[0]);assert.ok(after.damage>before.damage);assert.ok(after.cooldown<before.cooldown);assert.equal(r.maxHp,123);
 assert.match(upgradePreview(r,'magnet').lines[0],/92 → 114/);
 r.hp=r.maxHp-7;assert.match(upgradePreview(r,'repair').lines[0],/\+7 hull now/);
 assert.match(upgradePreview(r,'saber').lines[0],/35 → 46/);
});
test('when everything is maxed and hull is full, no empty or useless draft interrupts combat',()=>{
 const r=createRun('sabra');
 for(const id of ['saber','rail','bits','flux','actuator','plating','magnet','biggerBlast','quickCharge'])for(let k=0;k<5;k++)equip(r,id);
 addXP(r,20);assert.equal(r.state,'fighting');assert.equal(r.queued,0);
 r.hp-=15;addXP(r,100);assert.equal(r.state,'draft');assert.deepEqual(r.choices,['repair']);
 });
