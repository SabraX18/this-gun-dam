import test from 'node:test';
import assert from 'node:assert/strict';
import { createRun,equip,choose,addXP,activate,damage,upgradePreview,weaponStats } from '../src/run.ts';
const bot=(id,x,y,hp=1000)=>({id,type:'crawler',x,y,hp,maxHp:hp,cool:999});
test('Bigger Blast extends actual full-disk hit boundary, not damage or saber stats',()=>{
 const r=createRun('sabra');const sword=weaponStats(r,r.gear[0]);
 assert.deepEqual(upgradePreview(r,'biggerBlast').lines,['220 → 240 radius','85 damage / hit (unchanged)']);
 for(let i=0;i<5;i++)equip(r,'biggerBlast');
 assert.equal(r.passives.biggerBlast,3);
 assert.deepEqual(weaponStats(r,r.gear[0]),sword);
 r.bots=[bot(1,0,0),bot(2,0,-275),bot(3,280,0),bot(4,281,0)];
 r.special=100;assert.equal(activate(r),true);
 assert.deepEqual(r.bots.map(b=>b.hp),[915,915,915,1000]);
 assert.equal(r.fx[0].tx,280);assert.equal(r.fx[0].type,'overdrive');assert.equal(r.special,0);
});
test('Quick Charge is independent of radius, boosts charge per kill, and caps correctly',()=>{
 const r=createRun('sabra');assert.deepEqual(upgradePreview(r,'quickCharge').lines,['5% → 6% charge / kill','20 → 17 kills from empty']);
 for(let i=0;i<5;i++)equip(r,'quickCharge');
 assert.equal(r.passives.quickCharge,3);
 for(let i=0;i<12;i++)damage(r,bot(i,0,0,1),1);
 assert.equal(r.special,96);assert.equal(activate(r),false);
 damage(r,bot(13,0,0,1),1);assert.equal(r.special,100);
 r.bots=[bot(14,220,0),bot(15,221,0)];
 assert.equal(activate(r),true);assert.deepEqual(r.bots.map(b=>b.hp),[915,1000]);
});
test('Only Sabra receives new cards; capped ranks cannot be chosen',()=>{
 for(const mech of ['sabra','hercules','mystic']){
  const r=createRun(mech,0,5);let seen=new Set();
  for(let i=0;i<50;i++){r.state='fighting';r.queued=0;addXP(r,r.next);r.choices.forEach(x=>seen.add(x));}
  assert.equal(seen.has('biggerBlast'),mech==='sabra');
  assert.equal(seen.has('quickCharge'),mech==='sabra');
  if(mech!=='sabra'){equip(r,'quickCharge');equip(r,'biggerBlast');assert.deepEqual(r.passives,{});damage(r,bot(1,0,0,1),1);assert.equal(r.special,5);}
 }
 const r=createRun('sabra');for(let i=0;i<3;i++)equip(r,'quickCharge');
 r.state='draft';r.queued=1;r.choices=['quickCharge'];assert.equal(choose(r,'quickCharge'),false);
});
