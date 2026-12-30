import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRun,step,equip,choose,weaponStats,upgradePreview,addXP} from '../src/run.ts';
const foe=(id,d,a)=>({id,type:'crawler',x:d*Math.cos(a),y:d*Math.sin(a),hp:1000,maxHp:1000,cool:999});
const ready=(r,id)=>{r.choices=[id];r.queued=1;r.state='draft';assert.equal(choose(r,id),true);};
test('Quick Sweep adds actual flank hits and faster follow-up without changing reach or damage',()=>{
 const b=createRun('sabra'),r=createRun('sabra');
 ready(r,'quickSweep');const a=weaponStats(b,b.gear[0]),s=weaponStats(r,r.gear[0]);
 assert.equal(s.range,a.range);assert.equal(s.damage,a.damage);assert.ok(s.arc>a.arc);assert.ok(s.cooldown<a.cooldown);
 const flank=30*Math.PI/180;
 for(const x of [b,r]){x.bots=[foe(1,45,0),foe(2,60,flank),foe(3,100,0)];step(x,.01,{x:0,y:0});}
 assert.equal(b.bots[1].hp,1000);assert.equal(r.bots[1].hp,969);assert.equal(r.bots[2].hp,1000);
 assert.equal(r.fx[0].angle,s.arc/2);assert.equal(r.fx[0].tx,s.range);
 for(const x of [b,r])for(let i=0;i<70;i++)step(x,.01,{x:0,y:0});
 assert.ok(r.bots[0].hp<b.bots[0].hp);
});
test('Long Edge hits harder and farther with exactly the same angle and cooldown',()=>{
 const b=createRun('sabra'),r=createRun('sabra');ready(r,'longEdge');
 const a=weaponStats(b,b.gear[0]),s=weaponStats(r,r.gear[0]);
 assert.equal(s.arc,a.arc);assert.equal(s.cooldown,a.cooldown);assert.ok(s.damage>a.damage);assert.ok(s.range>a.range);
 for(const x of [b,r]){x.bots=[foe(1,45,0),foe(2,98,0),foe(3,55,76*Math.PI/180)];step(x,.01,{x:0,y:0});}
 assert.equal(b.bots[1].hp,1000);assert.ok(r.bots[1].hp<960);assert.equal(r.bots[2].hp,1000);assert.equal(r.fx[0].tx,s.range);
});
test('drafts offer the paired picks and the two paths can mix at a shared rank cap',()=>{
 const r=createRun('sabra',0,8);for(let i=0;i<3;i++){equip(r,'biggerBlast');equip(r,'quickCharge');}addXP(r,8);assert.ok(!r.choices.includes('saber'));assert.ok(r.choices.includes('quickSweep')&&r.choices.includes('longEdge'));
 assert.match(upgradePreview(r,'quickSweep').lines.join(' '),/arc.*between swings/);
 for(const id of ['quickSweep','longEdge','quickSweep','longEdge','quickSweep'])equip(r,id);
 assert.equal(r.gear[0].level,5);assert.equal(r.gear[0].sweep,2);assert.equal(r.gear[0].edge,2);
});
test('Sabra starts with 48 degrees and caps at 144 degrees without changing reach',()=>{
 const r=createRun('sabra');const ladder=[];
 for(let i=0;i<=4;i++){
  const s=weaponStats(r,r.gear[0]);ladder.push(Math.round(s.arc*180/Math.PI));
  assert.equal(s.range,87);assert.equal(s.damage,31);
  if(i<4)equip(r,'quickSweep');
 }
 assert.deepEqual(ladder,[48,72,96,120,144]);
 const a=weaponStats(r,{...r.gear[0],sweep:99});assert.equal(Math.round(a.arc*180/Math.PI),144);
 const b1=foe(1,48,0),b2=foe(2,60,Math.PI*75/180),b3=foe(3,63,Math.PI*69/180);r.bots=[b1,b2,b3];step(r,.01,{x:0,y:0});
 assert.equal(b1.hp,969);assert.equal(b3.hp,969);assert.equal(b2.hp,1000,'a target outside the tighter cap stays safe');
});

test('Sabra-only tuning leaves squad saber and evolved ring intact',()=>{
 const r=createRun('hercules');equip(r,'saber');
 assert.equal(Math.round(weaponStats(r,r.gear[1]).arc*180/Math.PI),132);
 assert.equal(weaponStats(r,{id:'crescent',level:1}).arc,2*Math.PI);
});
