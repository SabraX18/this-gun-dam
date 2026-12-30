import { CARRIER_EDGE } from './orbit.ts';
export const MECHS = {
  sabra:{name:'Sabra 18X',role:'Aerial duelist',mount:'blade',weapon:'saber',hp:110,speed:166,color:0x74dfff},
  hercules:{name:'Hercules H2',role:'Heavy artillery',mount:'heavy',weapon:'rail',hp:160,speed:133,color:0xffc56a},
  mystic:{name:'Mystic X7',role:'Remote weapons',mount:'remote',weapon:'bits',hp:92,speed:178,color:0xff768e}
} as const;
export type Mech = keyof typeof MECHS;
export type BotType='crawler'|'charger'|'turret'|'elite'|'boss';
export type Bot={id:number;type:BotType;x:number;y:number;hp:number;maxHp:number;cool:number};
type Gear={id:string;level:number;follower:boolean;ready:number;sweep?:number;edge?:number};
type Pickup={x:number;y:number;kind:'xp'|'crate';value:number};
export type Effect={grade?:number;angle?:number;type:'arc'|'line'|'ring'|'burst'|'overdrive';x:number;y:number;tx:number;ty:number;color:number;life:number};
export type Run={upgrade?:{title:string;lines:string[];until:number};saberStrike?:{time:number;angle:number};mech:Mech;state:'fighting'|'draft'|'crate'|'paused'|'won'|'lost';time:number;x:number;y:number;dx:number;dy:number;hp:number;maxHp:number;xp:number;next:number;level:number;queued:number;choices:string[];gear:Gear[];passives:Record<string,number>;bots:Bot[];drops:Pickup[];fx:Effect[];shots:{x:number;y:number;vx:number;vy:number;life:number}[];kills:number;spawn:number;nextId:number;boss:boolean;elite:number;rng:number;hurt:number;settled:boolean;loot:string;special:number};
export type Profile={scrap:number;wins:number;best:number};
export const BOSS_AT=360;
export const ARENA=CARRIER_EDGE;
const SABRA_START_ARC=48, SABRA_ARC_PER_SWEEP=24, SABRA_MAX_ARC=144;
export const EQUIP:Record<string,{name:string;desc:string;mount?:string;from?:string;recipe?:string;max:number}> = {
  biggerBlast:{name:'Bigger Blast',desc:'Expands your manual Overdrive blast radius.',max:3},
  quickCharge:{name:'Quick Charge',desc:'Recharges your manual Overdrive with fewer kills.',max:3},
  quickSweep:{name:'Quick Sweep',desc:'Covers a wider arc with less time between strikes.',max:4},
  longEdge:{name:'Long Edge',desc:'Hits harder and reaches farther without widening the swipe.',max:4},
  saber:{name:'Beam Saber',desc:'Sweeps a wide arc at nearby enemies.',mount:'blade',recipe:'flux',max:5},
  rail:{name:'Rail Burst',desc:'Pierces a line of armored targets.',mount:'heavy',recipe:'actuator',max:5},
  bits:{name:'Funnel Bits',desc:'Orbiting emitters pulse at close range.',mount:'remote',recipe:'plating',max:5},
  crescent:{name:'Nova Crescent',desc:'Evolved saber. Carves through a full ring.',from:'saber',mount:'blade',max:1},
  siege:{name:'Siege Lance',desc:'Evolved rail. A wide, high-damage beam.',from:'rail',mount:'heavy',max:1},
  halo:{name:'Crimson Halo',desc:'Evolved bits. A much larger shock ring.',from:'bits',mount:'remote',max:1},
  flux:{name:'Flux Capacitor',desc:'More damage. Evolves Beam Saber.',max:5},
  actuator:{name:'Fast Actuator',desc:'Less cooldown. Evolves Rail Burst.',max:5},
  plating:{name:'Reactive Plating',desc:'Adds max health and repairs armor. Evolves Funnel Bits.',max:5},
  magnet:{name:'Salvage Magnet',desc:'Collect energy cores from farther away.',max:5},
  repair:{name:'Field Repair',desc:'Restore 28 hull now.',max:999},
};
const base=['saber','rail','bits','flux','actuator','plating','magnet'];
const evolved=['crescent','siege','halo'];
const n=(a:number,b:number)=>Math.hypot(a,b);
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
function roll(r:Run){r.rng=(Math.imul(r.rng,1664525)+1013904223)>>>0;return r.rng/4294967296;}
export function createRun(mech:Mech,scrap=0,seed=Date.now()):Run{
  const m=MECHS[mech],maxHp=m.hp+Math.min(24,Math.floor(scrap/60)*3);
  return {mech,state:'fighting',time:0,x:0,y:0,dx:0,dy:0,hp:maxHp,maxHp,xp:0,next:8,level:1,choices:[],queued:0,gear:[{id:m.weapon,level:1,follower:false,ready:0}],passives:{},bots:[],drops:[],fx:[],shots:[],kills:0,spawn:.18,nextId:1,boss:false,elite:0,rng:seed>>>0,hurt:0,settled:false,loot:'',special:0};
}
export const isSwordPick=(id:string)=>id==='quickSweep'||id==='longEdge';
export const isOverdrivePick=(id:string)=>id==='biggerBlast'||id==='quickCharge';
export function overdriveStats(r:Pick<Run,'mech'|'passives'>){
 const rank=(id:string)=>r.mech==='sabra'?Math.min(3,r.passives[id]??0):0;
 return {radius:220+20*rank('biggerBlast'),damage:85,charge:5+rank('quickCharge')};
}
function draft(r:Run){
  const pool=(r.mech==='sabra'?[...base,'biggerBlast','quickCharge']:base).filter(id=>(r.gear.find(g=>g.id===id)?.level??r.passives[id]??0)<EQUIP[id].max&&!r.gear.some(g=>EQUIP[g.id].from===id));
  const sword=r.gear.find(g=>g.id==='saber'&&!g.follower);
  if(sword&&sword.level<5)pool.splice(pool.indexOf('saber'),1,'quickSweep','longEdge');
  const out:string[]=[];while(pool.length&&out.length<3)out.push(pool.splice(Math.floor(roll(r)*pool.length),1)[0]);
  if(out.length<3&&r.hp<r.maxHp)out.push('repair');
  if(!out.length){r.queued=0;r.choices=[];return;}
  r.state='draft';r.choices=out;
}
export function addXP(r:Run,xp:number){
  r.xp+=xp;while(r.xp>=r.next){r.xp-=r.next;r.next=Math.round(r.next*1.13+2);r.level++;r.queued++;}
  if(r.queued&&r.state==='fighting')draft(r);
}
export function equip(r:Run,id:string){
  const e=EQUIP[id];if(!e||(isOverdrivePick(id)&&r.mech!=='sabra'))return;
  if(isSwordPick(id)){
   const sword=r.gear.find(g=>g.id==='saber'&&!g.follower);
   if(!sword||sword.level>=5)return;
   Object.assign(sword,swordUpgrade(sword,id));return;
  }
  if(e.mount){const current=r.gear.find(g=>g.id===id);if(current)current.level=Math.min(e.max,current.level+1);else r.gear.push({id,level:1,follower:e.mount!==MECHS[r.mech].mount,ready:0});}
  else if(id==='repair')r.hp=Math.min(r.maxHp,r.hp+28);
  else if((r.passives[id]??0)<e.max){r.passives[id]=(r.passives[id]??0)+1;if(id==='plating'){r.maxHp+=13;r.hp=Math.min(r.maxHp,r.hp+24);}}
}
function swordUpgrade(g:Gear,id:string):Gear{
 return {...g,level:g.level+1,sweep:(g.sweep??0)+Number(id==='quickSweep'),edge:(g.edge??0)+Number(id==='longEdge')};
}
export function weaponStats(r:Pick<Run,'passives'>,g:Pick<Gear,'id'|'level'|'sweep'|'edge'> & Partial<Pick<Gear,'follower'>>){
 const sweep=g.sweep??0,edge=g.edge??0,plain=Math.max(0,g.level-1-sweep-edge);
 const [hit,range,cooldown]=g.id==='saber'?[31,87+plain*4+edge*14,.76]:g.id==='crescent'?[108,151+edge*14,.5]:
   g.id==='rail'?[51,282,1.05]:g.id==='siege'?[158,405,.84]:g.id==='halo'?[102,163,.55]:[24,103+g.level*5,.64];
 const blade=g.id==='saber'||g.id==='crescent';
 const power=blade?edge+plain:g.level-1;
 return {damage:hit*(1+(r.passives.flux??0)*.13)*(1+power*.32),
   range,cooldown:cooldown*(blade?.88**sweep:1)/(1+(r.passives.actuator??0)*.12),
   arc:g.id==='crescent'?2*Math.PI:(g.follower?132:Math.min(SABRA_MAX_ARC,SABRA_START_ARC+SABRA_ARC_PER_SWEEP*sweep))*Math.PI/180};
}
const statNum=(n:number,precision=0)=>Number(n.toFixed(precision)).toString();
export function upgradePreview(r:Run,id:string){
 const e=EQUIP[id],g=r.gear.find(item=>item.id===id),current=r.passives[id]??0,lines:string[]=[];
 let title=e.name;
 if(isSwordPick(id)){
   const g=r.gear.find(item=>item.id==='saber'&&!item.follower);
   if(!g||g.level>=5)return {title,lines:['Requires an unevolved Beam Saber below Rank 5']};
   const a=weaponStats(r,g),b=weaponStats(r,swordUpgrade(g,id));
   title+=' · Saber Rank '+(g.level+1);
   if(id==='quickSweep')lines.push(statNum(a.arc*180/Math.PI)+'° → '+statNum(b.arc*180/Math.PI)+'° arc',a.cooldown.toFixed(2)+'s → '+b.cooldown.toFixed(2)+'s between swings');
   else lines.push(statNum(a.damage)+' → '+statNum(b.damage)+' damage / hit',a.range+' → '+b.range+' reach');
   return {title,lines};
 }
 if(e.mount){
   const next=weaponStats(r,{...g,id,follower:g?.follower??e.mount!==MECHS[r.mech].mount,level:g?Math.min(e.max,g.level+1):1});
   const before=g?weaponStats(r,g):undefined;
   title+=g?' · Rank '+Math.min(e.max,g.level+1):(e.mount!==MECHS[r.mech].mount?' · Squad joined':' · Equipped');
   lines.push((before?statNum(before.damage)+' → ':'')+statNum(next.damage)+' damage / hit');
   if(before&&next.range!==before.range)lines.push(before.range+' → '+next.range+' reach');
   else if(!before)lines.push(e.mount!==MECHS[r.mech].mount?'Adds a squad unit that fires independently':'Adds an auto-firing weapon');
 }else if(isOverdrivePick(id)){
   const a=overdriveStats(r),b=overdriveStats({mech:r.mech,passives:{...r.passives,[id]:Math.min(e.max,current+1)}});
   if(id==='biggerBlast')lines.push(a.radius+' → '+b.radius+' radius',a.damage+' damage / hit (unchanged)');
   else lines.push(a.charge+'% → '+b.charge+'% charge / kill',Math.ceil(100/a.charge)+' → '+Math.ceil(100/b.charge)+' kills from empty');
 }else if(id==='flux')lines.push('+'+(current*13)+'% → +'+((current+1)*13)+'% weapon damage');
 else if(id==='actuator'){
   const g=r.gear[0],a=weaponStats(r,g).cooldown,b=weaponStats({passives:{...r.passives,actuator:current+1}},g).cooldown;
   lines.push(statNum(a,2)+'s → '+statNum(b,2)+'s starter cooldown');
 }else if(id==='plating') lines.push(r.maxHp+' → '+(r.maxHp+13)+' max hull','+'+Math.min(24,r.maxHp+13-r.hp)+' hull now');
 else if(id==='magnet') lines.push((70+current*22)+' → '+(92+current*22)+' pickup range');
 else if(id==='repair') lines.push('+'+Math.min(28,Math.ceil(r.maxHp-r.hp))+' hull now');
 if(!e.mount&&id!=='repair')title+=' · Rank '+(current+1);
 return {title,lines};
}
export function choose(r:Run,id:string){
  if(r.state!=='draft'||!r.choices.includes(id))return false;
  if(isSwordPick(id)&&!r.gear.some(g=>g.id==='saber'&&!g.follower&&g.level<5))return false;
  if(isOverdrivePick(id)&&(r.mech!=='sabra'||(r.passives[id]??0)>=EQUIP[id].max))return false;
  const result=upgradePreview(r,id);equip(r,id);r.upgrade={...result,until:r.time+3.8};r.choices=[];r.queued--;r.state='fighting';if(r.queued)draft(r);return true;
}
export function openCrate(r:Run){
  const g=r.gear.find(g=>EQUIP[g.id].recipe&&g.level===EQUIP[g.id].max&&(r.passives[EQUIP[g.id].recipe!]??0)>0);
  if(g){g.id=evolved.find(id=>EQUIP[id].from===g.id)!;g.level=1;g.ready=0;return {name:EQUIP[g.id].name,evolved:true};}
  const up=r.gear.find(g=>g.level<EQUIP[g.id].max);if(up){
    const pick=up.id==='saber'&&!up.follower?((up.sweep??0)<(up.edge??0)?'quickSweep':'longEdge'):up.id;
    const result=upgradePreview(r,pick);equip(r,pick);return {name:result.title+(result.lines.length?' · '+result.lines.join(' · '):''),evolved:false};
  }
  equip(r,'repair');return {name:'Field Repair',evolved:false};
}
export function resume(r:Run){if(r.state==='paused'||r.state==='crate'){r.state='fighting';if(r.queued)draft(r);}}
export function settle(r:Run,p:Profile):Profile{
  if(r.settled||(r.state!=='won'&&r.state!=='lost'))return p;
  r.settled=true;return {scrap:p.scrap+Math.floor(r.kills/3)+(r.state==='won'?60:0),wins:p.wins+Number(r.state==='won'),best:Math.max(p.best,r.time)};
}
const cfg={crawler:{hp:24,speed:48,touch:7},charger:{hp:37,speed:82,touch:11},turret:{hp:52,speed:40,touch:9},elite:{hp:220,speed:53,touch:18},boss:{hp:2400,speed:38,touch:28}};
function spawn(r:Run,type:BotType){
  const a=roll(r)*Math.PI*2,d=type==='boss'?270:330+roll(r)*200, hp=Math.round(cfg[type].hp*(1+Math.min(1.8,r.time*.004)));
  r.bots.push({id:r.nextId++,type,x:clamp(r.x+Math.cos(a)*d,-ARENA,ARENA),y:clamp(r.y+Math.sin(a)*d,-ARENA,ARENA),hp,maxHp:hp,cool:1.2+roll(r)});
}
export function damage(r:Run,b:Bot,dmg:number){
  if(b.hp<=0)return;b.hp-=dmg;if(b.hp>0)return;
  r.kills++;r.special=Math.min(100,r.special+overdriveStats(r).charge);
  r.fx.push({type:'burst',x:b.x,y:b.y,tx:24,ty:0,color:0xffb775,life:.28});
  if(b.type==='boss'){r.state='won';return;}
  if(b.type==='elite'){r.drops.push({x:b.x,y:b.y,kind:'crate',value:0});}
  r.drops.push({x:b.x,y:b.y,kind:'xp',value:b.type==='elite'?13:b.type==='turret'?3:2});
}
function hurt(r:Run,value:number){if(r.hurt>0||r.state!=='fighting')return;r.hurt=.65;r.hp=Math.max(0,r.hp-value);if(!r.hp)r.state='lost';}
export function squadOrigin(r:Run,g:Gear){let i=r.gear.filter(a=>a.follower).indexOf(g);return g.follower?{x:r.x+(i%2?38:-36),y:r.y+35+Math.floor(i/2)*22}:{x:r.x,y:r.y};}
function fire(r:Run,g:Gear){
  const {x,y}=squadOrigin(r,g);let target:Bot|undefined,dist=Infinity;
  for(const b of r.bots){if(b.hp<=0)continue;const d=n(b.x-x,b.y-y);if(d<dist){dist=d;target=b;}}
  if(!target)return;
  const stats=weaponStats(r,g);
  const angles=Math.atan2(target.y-y,target.x-x), ux=Math.cos(angles),uy=Math.sin(angles);
  const put=(type:Effect['type'],tx:number,ty:number,color:number,angle?:number)=>r.fx.push({type,x,y,tx,ty,color,life:.32,grade:g.level,angle});
  if(g.id==='saber'||g.id==='crescent'){
    const evo=g.id==='crescent', range=stats.range;if(dist>range)return;
    g.ready=stats.cooldown;if(r.mech==='sabra'&&!g.follower)r.saberStrike={time:r.time,angle:angles};put(evo?'ring':'arc',range,angles,evo?0xa5f9ff:0x64c8ff,stats.arc/2);
    for(const b of r.bots){const dx=b.x-x,dy=b.y-y,br=n(dx,dy);if(br<=range&&(evo||br<.001||(dx*ux+dy*uy)/br>=Math.cos(stats.arc/2)))damage(r,b,stats.damage);}
  }else if(g.id==='rail'||g.id==='siege'){
    const evo=g.id==='siege',range=stats.range,width=evo?26:12;if(dist>range)return;
    g.ready=stats.cooldown;put('line',x+range*ux,y+range*uy,evo?0xffdf94:0xffab58);
    for(const b of r.bots){const dx=b.x-x,dy=b.y-y,f=dx*ux+dy*uy;if(f>=-9&&f<=range&&Math.abs(dx*uy-dy*ux)<width+(b.type==='boss'?18:4))damage(r,b,stats.damage);}
  }else{
    const evo=g.id==='halo',range=stats.range;if(dist>range)return;
    g.ready=stats.cooldown;put('ring',range,0,evo?0xff99cc:0xf47592);
    for(const b of r.bots)if(n(b.x-x,b.y-y)<range)damage(r,b,stats.damage);
  }
}
export function activate(r:Run){
 if(r.state!=='fighting'||r.special<100)return false;
 const {radius,damage:hit}=overdriveStats(r),sabra=r.mech==='sabra';
 r.special=0;r.fx.push({type:sabra?'overdrive':'ring',x:r.x,y:r.y,tx:radius,ty:0,color:sabra?0xffcf66:MECHS[r.mech].color,life:sabra?.66:.52});
 for(const b of r.bots){const d=n(b.x-r.x,b.y-r.y);if(sabra?d<=radius:d<radius)damage(r,b,hit);}return true;
}
export function step(r:Run,dt:number,input:{x:number;y:number}){
  if(r.state!=='fighting')return;
  dt=clamp(dt,0,.1);r.time+=dt;r.hurt=Math.max(0,r.hurt-dt);
  const l=Math.max(1,n(input.x,input.y));r.dx=input.x/l;r.dy=input.y/l;
  r.x=clamp(r.x+r.dx*MECHS[r.mech].speed*dt,-ARENA,ARENA);r.y=clamp(r.y+r.dy*MECHS[r.mech].speed*dt,-ARENA,ARENA);
  if(r.time>=BOSS_AT&&!r.boss){r.boss=true;spawn(r,'boss');}
  if(r.elite<4&&r.time>=45+r.elite*70&&!r.boss){r.elite++;spawn(r,'elite');}
  r.spawn-=dt;if(r.spawn<=0){r.spawn=Math.max(.22,.76-r.time*.00165);if(r.bots.length<180){const count=Math.min(5,1+Math.floor(r.time/55));for(let i=0;i<count;i++){const q=roll(r);spawn(r,q<(r.time>65?.18:0)?'turret':q<(r.time>18?.48:0)?'charger':'crawler');}}}
  for(const g of r.gear){g.ready-=dt;if(g.ready<=0)fire(r,g);}
  r.bots=r.bots.filter(b=>b.hp>0);if(r.state!=='fighting')return;
  for(const b of r.bots){const dx=r.x-b.x,dy=r.y-b.y,d=n(dx,dy),ux=dx/Math.max(1,d),uy=dy/Math.max(1,d);
    b.cool-=dt;const ranged=b.type==='turret'||b.type==='boss';
    const speed=cfg[b.type].speed*(b.type==='charger'&&b.cool<-.8&&b.cool>-1.3?2.35:1);
    if(!ranged||d>(b.type==='boss'?140:190)){b.x+=ux*speed*dt;b.y+=uy*speed*dt;}
    if(b.type==='charger'&&b.cool< -1.55)b.cool=1.15;
    if(ranged&&b.cool<=0&&d<460){b.cool=b.type==='boss'?1.7:2.8;for(let i=b.type==='boss'?-2:0;i<=(b.type==='boss'?2:0);i++){const a=Math.atan2(dy,dx)+i*.24;r.shots.push({x:b.x,y:b.y,vx:Math.cos(a)*166,vy:Math.sin(a)*166,life:2.8});}}
    if(d<(b.type==='boss'?39:19))hurt(r,cfg[b.type].touch);
  }
  for(const s of r.shots){s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;if(n(r.x-s.x,r.y-s.y)<12){s.life=0;hurt(r,10);}}r.shots=r.shots.filter(s=>s.life>0);
  if(r.state!=='fighting')return;
  const pickup=70+(r.passives.magnet??0)*22;
  for(const p of r.drops){
    const dx=r.x-p.x,dy=r.y-p.y,d=n(dx,dy);if(d<pickup&&p.kind==='xp'){p.x+=dx/Math.max(1,d)*Math.min(d,265*dt);p.y+=dy/Math.max(1,d)*Math.min(d,265*dt);}
    if(d<20){if(p.kind==='crate'){const loot=openCrate(r);r.loot=loot.name;r.state='crate';}else addXP(r,p.value);p.value=-1;if(r.state!=='fighting')break;}
  }
  r.drops=r.drops.filter(p=>p.value>=0);
  if(r.drops.length>240){const items=r.drops.filter(p=>p.kind==='xp').slice(0,70);if(items.length){items[0].value=items.reduce((a,p)=>a+p.value,0);for(const p of items.slice(1))p.value=-1;r.drops=r.drops.filter(p=>p.value>=0);}}
  for(const e of r.fx)e.life-=dt;r.fx=r.fx.filter(e=>e.life>0);
}
