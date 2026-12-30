import Phaser from 'phaser';
import { activate, BOSS_AT, choose, createRun, EQUIP, MECHS, resume, settle, squadOrigin, step, upgradePreview, isSwordPick, isOverdrivePick, overdriveStats } from './run';
import type { Mech, Profile, Run } from './run';
import { buildBotTextures, effect, paintArena } from './visuals';
import { sectorAt } from './orbit';
import { makeSabraRig, drawSabraRig } from './sabra-sprite';
import './style.css';

const mount=document.querySelector<HTMLDivElement>('#app')!;
mount.innerHTML=`<main class="frame"><div id="battlefield"></div>
<section class="hud" hidden>
 <div class="hud-top"><div class="hud-block"><small id="callsign"></small><div class="meter hull"><i></i></div><span id="hull"></span></div>
 <div class="mission"><small id="wave">WAVE 01</small><strong id="clock">00:00</strong><span id="kills"></span><small id="sector"></small></div><button class="pause" id="pause" aria-label="Pause mission"><span aria-hidden="true"></span></button></div>
 <div id="bossbar" hidden><small>SIEGE AUTOMATON</small><div class="meter"><i></i></div></div>
 <aside id="upgrade-receipt" role="status" hidden><b></b><span></span></aside>
 <div class="hud-bottom"><div class="arsenal"><div id="gear"></div><div class="meter xp"><i></i></div><small id="level"></small></div><button id="overdrive" disabled>OVERDRIVE</button></div>
</section><div class="stick" hidden><i></i></div><section id="overlay" class="scrim" aria-live="polite"></section></main>`;
const el=(s:string)=>mount.querySelector<HTMLElement>(s)!;
const hud=el('.hud'), overlay=el('#overlay'), stick=el('.stick');
const profileKey='this-gun-dam-rebuild-v1';
function readProfile():Profile{try{const v=JSON.parse(localStorage.getItem(profileKey)||'{}');return {scrap:Number.isFinite(v.scrap)?Math.max(0,v.scrap):0,wins:Number.isFinite(v.wins)?Math.max(0,v.wins):0,best:Number.isFinite(v.best)?Math.max(0,v.best):0};}catch{return {scrap:0,wins:0,best:0};}}
let profile=readProfile(), run:Run|undefined, selected:Mech='sabra', scene:Battle|undefined, lastOverlay='';
const src=(key:string)=>import.meta.env.BASE_URL+'art/'+key+'.png';
const fmt=(secs:number)=>String(Math.floor(secs/60)).padStart(2,'0')+':'+String(Math.floor(secs)%60).padStart(2,'0');
function show(content:string){overlay.hidden=false;overlay.innerHTML=content;const btn=overlay.querySelector<HTMLButtonElement>('button.primary');btn?.focus({preventScroll:true});}
function title(focus?:Mech){
 run=undefined;lastOverlay='title';hud.hidden=true;stick.hidden=true;scene?.clearActors();
 overlay.classList.add('hangar');
 const active=MECHS[selected], order:Mech[]=['mystic','sabra','hercules'];
 const models=order.map(k=>{const m=MECHS[k];return `<button class="frame-card ${k} ${k===selected?'selected':''}" data-mech="${k}" aria-pressed="${k===selected}"><span class="portrait"><img src="${src(k+'-0')}" alt=""></span><strong>${m.name}</strong><small>${m.role}</small></button>`;}).join('');
 show(`<div class="panel arcade-menu">
 <header class="arcade-top"><p>FRAME SELECT</p><div class="profile"><b>${profile.scrap} SCRAP</b><span>${profile.wins} CLEARS</span></div></header>
 <h1><small>THIS</small> GUN-DAM<span>?</span></h1>
 <div class="frame-roster" aria-label="Select frame">${models}</div>
 <div class="frame-stats"><span><b>${active.hp}</b> HULL</span><span>${EQUIP[active.weapon].name.toUpperCase()}</span></div>
 <footer class="arcade-foot"><p><b>01 · ORBIT BREAKER</b><small>SURVIVE THE SWARM · DESTROY THE BOSS</small></p><button class="primary" id="launch" aria-label="Deploy ${active.name}">DEPLOY <b>›</b></button></footer>
 </div>`);
 overlay.querySelectorAll<HTMLButtonElement>('[data-mech]').forEach(btn=>btn.onclick=()=>{selected=btn.dataset.mech as Mech;title(selected);});
 if(focus)el('[data-mech="'+focus+'"]').focus({preventScroll:true});
 el('#launch').onclick=start;
}
function start(){
 if(!scene)return;
 overlay.classList.remove('hangar');scene.clearActors();run=createRun(selected,profile.scrap);lastOverlay='';overlay.hidden=true;hud.hidden=false;scene.cameraStart();paintHUD(run);
}
function present(r:Run){
 if(r.state===lastOverlay)return;lastOverlay=r.state;stick.hidden=true;
 if(r.state==='fighting'){overlay.hidden=true;return;}
 const shell=(tag:string,h:string,description:string,body:string)=>show(`<div class="panel mid"><p class="eyebrow"><span></span> ${tag}</p><h2>${h}</h2><p class="intro">${description}</p>${body}</div>`);
 if(r.state==='draft'){
  const cards=r.choices.map(id=>{const e=EQUIP[id],existing=r.gear.find(g=>g.id===id),follower=e.mount&&e.mount!==MECHS[r.mech].mount;
   const tag=isSwordPick(id)?'SWORD UPGRADE':isOverdrivePick(id)?'OVERDRIVE UPGRADE':follower?(existing?'SQUAD UPGRADE':'SQUAD RECRUIT'):e.mount?'WEAPON':'SYSTEM';
   const info=upgradePreview(r,id);
   return `<button class="draft" data-equip="${id}"><small>${tag}</small><strong>${e.name}${existing?' · Rank '+(existing.level+1):''}</strong><span>${e.desc}</span><em class="gain">${info.lines.join(' · ')}</em></button>`;}).join('');
  shell('FIELD FABRICATOR / LEVEL '+r.level,'Choose an upgrade','Time is paused. Gear that doesn’t fit your frame calls in a squad unit.',`<div class="draft-grid">${cards}</div>`);
  overlay.querySelectorAll<HTMLButtonElement>('[data-equip]').forEach(b=>b.onclick=()=>{if(choose(r,b.dataset.equip!)){lastOverlay='';present(r);paintHUD(r);}});
 }else if(r.state==='crate'){
  shell('ELITE SALVAGE','Crate recovered',r.loot,'<button class="primary" id="continue">CONTINUE MISSION <b>›</b></button>');el('#continue').onclick=()=>{resume(r);lastOverlay='';present(r);};
 }else if(r.state==='paused'){
  shell('FLIGHT CONTROLS','Mission paused','Your frame and the swarm will hold position.','<button class="primary" id="continue">RESUME <b>›</b></button><button class="secondary" id="hangar">Back to hangar</button>');
  el('#continue').onclick=()=>{resume(r);present(r);};el('#hangar').onclick=()=>{if(confirm('Leave this run? Unbanked salvage will be lost.'))title();};
 }else{
  profile=settle(r,profile);try{localStorage.setItem(profileKey,JSON.stringify(profile));}catch{}
  shell('AFTER ACTION / ORBIT BREAKER',r.state==='won'?'Carrier secured':'Signal lost',`${MECHS[r.mech].name} · ${fmt(r.time)} · ${r.kills} robots destroyed · ${profile.scrap} scrap banked`,'<button class="primary" id="retry">DEPLOY AGAIN <b>›</b></button><button class="secondary" id="hangar">Back to hangar</button>');
  el('#retry').onclick=start;el('#hangar').onclick=()=>title();
 }
}
function paintHUD(r:Run){
 el('#callsign').textContent=MECHS[r.mech].name.toUpperCase();el('#hull').textContent=`${Math.ceil(r.hp)} / ${r.maxHp}`;
 el('.hull i').style.width=`${r.hp/r.maxHp*100}%`;el('.xp i').style.width=`${r.xp/r.next*100}%`;
 el('#wave').textContent=r.boss?'BOSS SIGNAL':`WAVE ${String(Math.floor(r.time/45)+1).padStart(2,'0')}`;
 el('#sector').textContent=sectorAt(r.x,r.y);el('#clock').textContent=fmt(r.time);el('#kills').textContent=r.kills+' KILLS';
 el('#level').textContent=`LEVEL ${r.level}  /  ${r.boss?'DESTROY THE BOSS':fmt(BOSS_AT)+' TO BOSS'}`;
 const over=el('#overdrive') as HTMLButtonElement;over.disabled=r.special<100;over.textContent=`OVERDRIVE ${r.special}%`;const od=overdriveStats(r);over.title=`${od.radius} radius · ${od.damage} damage · +${od.charge}% per kill`;
 const receipt=el('#upgrade-receipt'), upgrade=r.upgrade;receipt.hidden=!upgrade||r.time>=upgrade.until;
 if(upgrade&&!receipt.hidden&&el('#upgrade-receipt b').textContent!==upgrade.title){el('#upgrade-receipt b').textContent=upgrade.title;el('#upgrade-receipt span').textContent=upgrade.lines.join(' · ');}
 const gear=[...r.gear.map(g=>`${EQUIP[g.id].name} · ${g.follower?'SQ ':''}${g.level}`),...Object.entries(r.passives).map(([id,rank])=>`${EQUIP[id].name} · ${rank}`)].join(' / ');if(el('#gear').textContent!==gear)el('#gear').textContent=gear;
 const boss=r.bots.find(b=>b.type==='boss');el('#bossbar').hidden=!boss;if(boss)el('#bossbar i').style.width=`${Math.max(0,boss.hp/boss.maxHp*100)}%`;
}
function pause(){if(run?.state==='fighting'){run.state='paused';present(run);}}
el('#pause').onclick=pause;el('#overdrive').onclick=()=>{if(run)activate(run);};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
class Battle extends Phaser.Scene{
 deck!:(x:number,y:number)=>void;sabraRig!:ReturnType<typeof makeSabraRig>;hero!:Phaser.GameObjects.Image;ground!:Phaser.GameObjects.Graphics;effects!:Phaser.GameObjects.Graphics;botImages=new Map<number, Phaser.GameObjects.Image>();followers:Phaser.GameObjects.Image[]=[];
 keys?:Record<string,Phaser.Input.Keyboard.Key>; pointer?:{id:number;x:number;y:number;dx:number;dy:number};shown=0;face=false;
 constructor(){super('Battle');}
 preload(){for(const m of Object.keys(MECHS))for(let i=0;i<3;i++)this.load.image(m+'-'+i,src(m+'-'+i));}
 create(){
  scene=this;buildBotTextures(this);this.deck=paintArena(this);this.deck(0,0);
  this.ground=this.add.graphics().setDepth(1);this.effects=this.add.graphics().setDepth(10000);
  this.hero=this.add.image(0,0,'sabra-0').setOrigin(.5,.79).setVisible(false);this.sabraRig=makeSabraRig(this);
  this.cameras.main.centerOn(0,0);
  this.input.addPointer(1);
  this.keys=this.input.keyboard?.addKeys('W,A,S,D,UP,LEFT,DOWN,RIGHT') as typeof this.keys;
  this.input.keyboard?.on('keydown-ESC',pause);this.input.keyboard?.on('keydown-SPACE',()=>{if(run)activate(run);});
  const stop=()=>{this.pointer=undefined;stick.hidden=true;};
  this.game.canvas.addEventListener('pointercancel',stop);window.addEventListener('blur',stop);
  this.input.on('pointerdown',(p:Phaser.Input.Pointer)=>{if(run?.state==='fighting'&&!this.pointer){this.pointer={id:p.id,x:p.x,y:p.y,dx:0,dy:0};stick.style.left=p.x+'px';stick.style.top=p.y+'px';stick.hidden=false;stick.firstElementChild?.removeAttribute('style');}});
  this.input.on('pointermove',(p:Phaser.Input.Pointer)=>{const s=this.pointer;if(!s||s.id!==p.id)return;const dx=p.x-s.x,dy=p.y-s.y,f=Math.max(38,Math.hypot(dx,dy));s.dx=dx/f;s.dy=dy/f;(stick.firstElementChild as HTMLElement).style.transform=`translate(${s.dx*22}px,${s.dy*22}px)`;});
  this.input.on('pointerup',(p:Phaser.Input.Pointer)=>{if(this.pointer?.id===p.id)stop();});
  title();
 }
 clearActors(){this.botImages.forEach(i=>i.destroy());this.botImages.clear();this.followers.forEach(i=>i.destroy());this.followers=[];this.hero?.setVisible(false);this.sabraRig?.blade.clear().setVisible(false);this.sabraRig?.torso.setVisible(false);this.ground?.clear();this.effects?.clear();this.pointer=undefined;}
 cameraStart(){this.face=false;this.hero.setPosition(0,0).setVisible(true);this.cameras.main.centerOn(0,0);}
 update(time:number,delta:number){
  const r=run;if(!r)return;
  const key=(...names:string[])=>Number(names.some(k=>this.keys?.[k]?.isDown));
  if(r.state==='fighting'){
    step(r,Math.min(delta/1000,.1),{x:this.pointer?.dx??key('D','RIGHT')-key('A','LEFT'),y:this.pointer?.dy??key('S','DOWN')-key('W','UP')});
    this.draw(r,time);
  }else this.pointer=undefined;
  if(lastOverlay!==r.state)present(r);
  if(time-this.shown>110){this.shown=time;paintHUD(r);}
 }
 draw(r:Run,time:number){
  this.cameras.main.centerOn(r.x,r.y);this.deck(r.x,r.y);
  const walk=Math.abs(r.dx)+Math.abs(r.dy)>.1;if(Math.abs(r.dx)>.05)this.face=r.dx<0;
  const frame=walk?1+Math.floor(r.time*9)%2:0;
  const alpha=r.hurt>0&&Math.floor(time/65)%2?.62:1;
  if(r.mech==='sabra')drawSabraRig(this.hero,this.sabraRig,r,this.face,alpha);
  else this.hero.setPosition(r.x,r.y-(walk?Math.sin(r.time*19)*1.4:Math.sin(r.time*5))).setTexture(r.mech+'-'+frame).setOrigin(.5,.79).setDepth(r.y+1200).setFlipX(this.face).setAlpha(alpha).setScale(.88);
  const g=this.ground.clear();this.effects.clear();
  g.lineStyle(1,0x68acc7,.45).strokeCircle(r.x,r.y+5,26);g.fillStyle(0x090f19,.62).fillEllipse(r.x,r.y+9,35,12);
  for(const p of r.drops){
   if(p.kind==='crate'){g.fillStyle(0xe4a65b,.14).fillCircle(p.x,p.y,22);g.fillStyle(0x2e2225).fillRect(p.x-12,p.y-8,24,16);g.lineStyle(2,0xffbc69).strokeRect(p.x-12,p.y-8,24,16);g.fillStyle(0xffdb95).fillRect(p.x-2,p.y-3,4,6);}
   else{g.fillStyle(0x42e5ef,.12).fillCircle(p.x,p.y,9);g.fillStyle(0x57d8ef).fillTriangle(p.x-4,p.y,p.x,p.y-5,p.x+4,p.y).fillTriangle(p.x-4,p.y,p.x,p.y+5,p.x+4,p.y);g.fillStyle(0xc4ffff).fillRect(p.x-1,p.y-2,2,3);}
  }
  const active=new Set<number>();
  for(const b of r.bots){if(b.hp<=0)continue;active.add(b.id);let im=this.botImages.get(b.id);if(!im){im=this.add.image(b.x,b.y,b.type+'-0').setOrigin(.5,.75);this.botImages.set(b.id,im);}
    const s=b.type==='boss'?2.55:b.type==='elite'?1.35:.92;
    im.setPosition(b.x,b.y).setTexture(b.type+'-'+Math.floor(r.time*7+b.id)%2).setDepth(b.y+1200).setScale(s).setFlipX(b.x<r.x);
    g.fillStyle(0x08101b,.6).fillEllipse(b.x,b.y+6,26*s,9*s);
    if(b.type==='elite'||b.type==='boss'){g.lineStyle(2,b.type==='boss'?0xff725b:0xe8ac65,.6).strokeCircle(b.x,b.y,21*s);}
  }
  for(const [id,img] of this.botImages){if(!active.has(id)){img.destroy();this.botImages.delete(id);}}
  const allies=r.gear.filter(item=>item.follower);
  for(const [i,w] of allies.entries()){
    const at=squadOrigin(r,w),y=at.y-7+Math.sin(r.time*6+i)*2;
    const bank=w.id==='rail'||w.id==='siege'?'hercules':w.id==='saber'||w.id==='crescent'?'sabra':'mystic';
    if(!this.followers[i])this.followers[i]=this.add.image(at.x,y,bank+'-0').setAlpha(.82).setScale(.51);
    this.followers[i].setTexture(bank+'-'+frame).setFlipX(this.face).setPosition(at.x,y).setDepth(y+1200);
    g.lineStyle(1,0x88d7a8,.7).strokeCircle(at.x,at.y+9,12);
  }
  for(const s of r.shots){this.effects.fillStyle(0xff359f,.23).fillCircle(s.x,s.y,10);this.effects.fillStyle(0xff99d5).fillCircle(s.x,s.y,4);}
  for(const e of r.fx)effect(this.effects,e);
 }
}
new Phaser.Game({type:Phaser.AUTO,parent:'battlefield',backgroundColor:'#090a25',scale:{mode:Phaser.Scale.RESIZE,width:960,height:540},render:{pixelArt:true,antialias:false},scene:[Battle],fps:{target:60}});
