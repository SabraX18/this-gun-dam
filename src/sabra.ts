import { weaponStats } from './run.ts';
import type { Run } from './run';
type Phase='idle'|'ready'|'strike'|'recover';
const approach=(a:number,b:number,p:number)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*Math.max(0,Math.min(1,p));
export const WALK_POSES=[
 [-4,0,3,-3,0],[-3,-1,3,-4,-1],[0,-4,0,0,-1],[3,-3,-4,0,0],
 [4,-1,-4,0,0],[3,-4,-3,-1,-1],[0,0,0,-4,-1],[-3,0,3,-3,0],
] as const;
export function sabraPose(r:Run,faceLeft=false){
 const moving=Math.hypot(r.dx,r.dy)>.1, frame=moving?Math.floor(r.time*15.6)%8:-1;
 const [leftX,leftY,rightX,rightY,bob]=WALK_POSES[frame]??[0,0,0,0,0];
 const idle=faceLeft?Math.PI-2.46:2.46, active=r.saberStrike, age=active?r.time-active.time:Infinity;
 const base={frame,leftX,leftY,rightX,rightY,bob,blade:idle,reach:0,lean:0,torso:0,plant:false,phase:'idle' as Phase};
 if(active&&age>=0&&age<.285){
   const angle=active.angle, side=Math.cos(angle)<0?-1:1;
   if(age<.105)return {...base,frame:-1,plant:true,torso:side*(.19+age),phase:'strike' as const,blade:angle+side*(age/.105)*.82,reach:1,lean:side*3};
   const settle=(age-.105)/.18;
   return {...base,frame:settle<.62?-1:base.frame,plant:settle<.62,torso:side*.29*(1-settle),phase:'recover' as const,blade:approach(angle+side*.82,idle,settle),reach:1-settle,lean:side*3*(1-settle)};
 }
 const g=r.gear.find(item=>!item.follower&&(item.id==='saber'||item.id==='crescent'));
 if(g&&g.ready<.14){
   const range=weaponStats(r,g).range;
   let min=range+19, dir=0;
   for(const b of r.bots){if(b.hp<=0)continue;const dx=b.x-r.x,dy=b.y-r.y,d=Math.hypot(dx,dy);if(d<min){min=d;dir=Math.atan2(dy,dx);}}
   if(min<range+19){const side=Math.cos(dir)<0?-1:1;return {...base,phase:'ready' as const,blade:dir-side*1.05,reach:.33,lean:-side*2,torso:-side*.11};}
 }
 return base;
}
