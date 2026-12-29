import Phaser from 'phaser';
import { sabraPose, WALK_POSES } from './sabra';
import type { Run } from './run';
type Poly=readonly (readonly [number,number])[];
const left:Poly=[[37,53],[40,55],[38,61],[37,70],[35,78],[21,79],[22,70],[25,64],[27,58],[31,55]];
const right:Poly=[[42,53],[48,53],[49,57],[56,60],[59,66],[65,72],[68,80],[53,80],[51,72],[49,66],[46,62],[44,59]];
const beam:Poly=[[7,61],[12,57],[20,52],[27,47],[31,46],[34,49],[29,55],[23,59],[17,64],[7,71],[5,71],[5,65]];
const path=(ctx:CanvasRenderingContext2D,p:Poly)=>{ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();};

export function makeSabraRig(scene:Phaser.Scene){
 const src=scene.textures.get('sabra-0').getSourceImage() as HTMLImageElement;
 const mask=(p:Poly)=>{const c=document.createElement('canvas');c.width=c.height=80;const g=c.getContext('2d')!;path(g,p);g.clip();g.drawImage(src,0,0);return c;};
 const legs=[mask(left),mask(right)];
 const upper=scene.textures.createCanvas('sabra-upper',96,96)!;
 const u=upper.getContext();u.imageSmoothingEnabled=false;
 u.translate(8,8);u.drawImage(src,0,0);u.globalCompositeOperation='destination-out';
 for(const p of [left,right,beam]){path(u,p);u.fill();}
 u.globalCompositeOperation='source-over';upper.refresh();
 for(let k=-1;k<8;k++){
   const tex=scene.textures.createCanvas('sabra-rig-'+k,96,96)!;
   const g=tex.getContext();g.imageSmoothingEnabled=false;
   const [lx,ly,rx,ry,bob]=WALK_POSES[k]??[0,0,0,0,0];
   // Low-resolution sprite compositing keeps the approved armor colors and wing silhouette.
   for(const [i,dx,dy] of [[0,lx,ly],[1,rx,ry]]){
     g.save();g.translate(8+(i?46:34),8+54+bob);
     g.rotate(dx*.038);g.drawImage(legs[i],-(i?46:34)+Math.round(dx/2),-54+dy);g.restore();
   }
   // Pixel-sized overlap closes the hip seams between the layered pieces.
   g.drawImage(src,30,51,20,4,38,59+bob,20,4);
   tex.refresh();
 }
 return {blade:scene.add.graphics().setVisible(false), torso:scene.add.image(0,0,'sabra-upper').setVisible(false).setScale(.88).setOrigin(.5,59/96)};
}
export function drawSabraRig(art:Phaser.GameObjects.Image,rig:ReturnType<typeof makeSabraRig>,r:Run,face:boolean,alpha:number){
 const {blade,torso}=rig;
 const pose=sabraPose(r,face),attack=pose.phase!=='idle';
 const targetFace=attack&&Math.abs(Math.cos(pose.blade))>.2?Math.cos(pose.blade)<0:face;
 const y=r.y+2,depth=r.y+1200,side=attack?(targetFace?-1:1):(face?1:-1);
 art.setTexture('sabra-rig-'+pose.frame).setOrigin(.5,.742).setPosition(r.x,y).setDepth(depth).setScale(.88).setFlipX(targetFace).setAlpha(alpha);
 torso.setVisible(true).setPosition(r.x+pose.lean,y-11+pose.bob*.88).setDepth(depth+.05).setRotation(pose.torso).setFlipX(targetFace).setAlpha(alpha);
 blade.clear().setVisible(true).setDepth(depth+0.1).setAlpha(alpha);
 const ox=r.x+pose.lean+side*9+15*Math.sin(pose.torso),oy=y-26+pose.bob*.8,ux=Math.cos(pose.blade),uy=Math.sin(pose.blade);
 const hx=ox+ux*(4+12*pose.reach),hy=oy+uy*(7+12*pose.reach),len=32+(r.gear.find(g=>!g.follower&&(g.id==='saber'||g.id==='crescent'))?.edge??0)*4+(pose.phase==='strike'?7:0);
 const x1=Math.round(hx),y1=Math.round(hy),tipX=Math.round(hx+ux*len),tipY=Math.round(hy+uy*len);
 // A discrete pixel stroke rather than a smooth sword vector at sprite scale.
 const b=(x:number,y:number,w:number,c:number,a=1)=>blade.fillStyle(c,a).fillRect(Math.round(x)-Math.floor(w/2),Math.round(y)-Math.floor(w/2),w,w);
 for(let n=0;n<=6;n++){const u=n/6;b(ox+(x1-ox)*u,oy+(y1-oy)*u,5,0x121b44);b(ox+(x1-ox)*u,oy+(y1-oy)*u-1,3,0x8ba8d5);}
 for(let n=0;n<len;n++){const x=x1+ux*n,y=y1+uy*n;const w=n>len-6?3:6;b(x,y,w+4,0x164fff,.22);b(x,y,w,n%5===0?0x27b8ff:0x2176e9);}
 for(let n=0;n<len;n+=1)b(x1+ux*n,y1+uy*n,n>len-6?1:2,0xbaf8ff);
 b(tipX,tipY,1,0xffffff);b(x1,y1,6,0x111b3a);b(x1,y1-1,4,0xe4eff8);
}
