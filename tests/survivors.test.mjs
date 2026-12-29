import test from 'node:test';
import assert from 'node:assert/strict';
let M;
try { M=await import('../src/run.ts'); } catch (e) { if(e.code!=='ERR_MODULE_NOT_FOUND') throw e; }
const create=(id='sabra')=>{assert.ok(M?.createRun,'run model must exist');return M.createRun(id,20,23)};
test('three mechs start with distinct weapons and only their base hardpoints',()=>{const runs=['sabra','hercules','mystic'].map(create);assert.equal(new Set(runs.map(r=>r.gear[0].id)).size,3);assert.ok(runs.every(r=>r.gear.length===1&&!r.gear[0].follower));});
test('XP opens three distinct choices and pauses the entire simulation',()=>{const r=create();M.addXP(r,200);assert.equal(r.state,'draft');assert.equal(new Set(r.choices).size,3);M.step(r,1,{x:1,y:0});assert.equal(r.time,0);assert.equal(r.x,0);assert.equal(M.choose(r,'cheat'),false);assert.equal(M.choose(r,r.choices[0]),true);});
test('off-frame weapon summons one follower; repeated drafts level that follower',()=>{const r=create();M.equip(r,'rail');M.equip(r,'rail');assert.deepEqual(r.gear.find(g=>g.id==='rail'),{id:'rail',level:2,follower:true,ready:0});});
test('evolution is chest-gated by a capped weapon and its matching passive',()=>{const r=create();M.equip(r,'saber');assert.equal(M.openCrate(r).evolved,false);while(r.gear[0].level<5)M.equip(r,'saber');assert.equal(M.openCrate(r).evolved,false);M.equip(r,'flux');assert.equal(M.openCrate(r).evolved,true);assert.equal(r.gear[0].id,'crescent');assert.equal(M.openCrate(r).evolved,false);});
test('clock introduces an arena boss; killing it wins and banks salvage exactly once',()=>{const r=create();r.time=M.BOSS_AT-.1;M.step(r,.1,{x:0,y:0});const boss=r.bots.find(b=>b.type==='boss');assert.ok(boss);assert.equal(r.state,'fighting');M.damage(r,boss,boss.hp);assert.equal(r.state,'won');const p=M.settle(r,{scrap:20,wins:0,best:0});assert.ok(p.scrap>20);assert.equal(p.wins,1);assert.equal(M.settle(r,p),p);});
test('movement is normalized and a hostile hit can end the run',()=>{const r=create();M.step(r,.1,{x:1,y:1});assert.ok(Math.abs(Math.hypot(r.x,r.y)-M.MECHS.sabra.speed*.1)<.001);r.hp=1;r.bots.push({id:999,type:'crawler',x:r.x,y:r.y,hp:900,maxHp:900,cool:0});r.gear[0].ready=999;M.step(r,.03,{x:0,y:0});assert.equal(r.state,'lost');});
test('boss and escort do not re-spawn across repeated time steps',()=>{
 const r=create();r.time=M.BOSS_AT-.04;for(let i=0;i<10;i++)M.step(r,.05,{x:0,y:0});
 assert.equal(r.bots.filter(b=>b.type==='boss').length,1);
});
test('killing an elite drops a real accessible crate without granting an evolution early',()=>{
 const r=create();const e={id:999,type:'elite',x:5,y:0,hp:10,maxHp:10,cool:0};r.bots.push(e);
 M.damage(r,e,10);assert.equal(r.drops.filter(p=>p.kind==='crate').length,1);
 assert.equal(r.gear[0].level,1);M.step(r,.02,{x:0,y:0});
 assert.equal(r.state,'crate');assert.equal(r.gear[0].level,2);M.resume(r);assert.equal(r.state,'fighting');
});
test('the carrier is one traversable map past the old arena boundary',()=>{
 const r=create();r.x=1030;
 for(let frame=0;frame<35;frame++) M.step(r,.1,{x:1,y:0});
 assert.ok(r.x>1300);assert.equal(r.state,'fighting');
});
test('Orbit Breaker deck landmarks change across continuous world coordinates',async()=>{
 const {sectorAt}=await import('../src/orbit.ts');
 assert.equal(sectorAt(0,0),'Flight Deck');
 assert.equal(sectorAt(-830,120),'Cargo Spine');
 assert.equal(sectorAt(960,120),'Hull Breach');
 assert.equal(sectorAt(20,-890),'Engine Array');
});
