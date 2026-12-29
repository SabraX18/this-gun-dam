import Phaser from 'phaser';
import type { BotType, Effect } from './run';
const palette:Record<BotType,[number,number,number,number]> = {
 crawler:[0x693a32,0xb87052,0xd2a378,0xff934d],
 charger:[0x634246,0xa5484d,0xd97674,0xff6a69],
 turret:[0x304f48,0x598275,0xa0bb9d,0xc8ff85],
 elite:[0x5b3233,0x905957,0xdba27b,0xffcc83],
 boss:[0x4a363b,0x904a47,0xc38b72,0xffad64]
};
const top=(g:Phaser.GameObjects.Graphics,x:number,y:number,w:number,h:number,c:number)=>g.fillStyle(c).fillRect(x,y,w,h);
export function buildBotTextures(scene:Phaser.Scene){
 const names:BotType[]=['crawler','charger','turret','elite','boss'];
 for(const type of names)for(let frame=0;frame<2;frame++){
  const [dark,metal,edge,hot]=palette[type],g=scene.add.graphics(),ink=0x11151f;
  const q=(x:number,y:number,w:number,h:number,c:number)=>top(g,x,y,w,h,c);
  const foot=frame?2:0;
  if(type==='crawler'){
    q(8,11,26,19,ink);q(11,8,20,23,dark);q(13,10,15,15,metal);q(14,10,9,3,edge);
    for(const i of [0,1]){q(3+i*30,17,9,13,ink);q(5+i*30,19,5,8,metal);q(4+i*29,28+(i?2-foot:foot),10,5,ink);q(7+i*25,27+(i?2-foot:foot),7,3,edge);}
    q(12,22,18,6,ink);q(19,23,9,2,hot);q(21,27,6,3,dark);
  }else if(type==='charger'){
    q(8,7,27,24,ink);q(12,6,20,21,dark);q(15,10,14,17,metal);q(16,11,10,2,edge);
    q(3,15,10,17,dark);q(30,15,10,17,dark);q(3,20,8,5,edge);q(32,20,8,5,edge);
    q(9,27+foot,9,11,ink);q(26,29-foot,9,11,ink);q(11,28+foot,5,7,metal);q(26,30-foot,6,7,metal);q(17,19,10,3,ink);q(19,20,7,1,hot);q(20,26,4,3,hot);
  }else if(type==='turret'){
    q(4,22,36,14,ink);q(6,24,32,9,dark);q(8,27,8,3,metal);q(27,27,8,3,metal);
    q(10,12,24,15,metal);q(14,9,15,8,edge);q(19,5,6,9,ink);q(20,4,4,8,hot);
    q(16,17,14,8,ink);q(18,18,3,2,hot);q(23,19,4,3,hot);q(11,23,6,2,edge);q(27,23,5,2,edge);
  }else{
    q(3,13,38,19,ink);q(6,9,13,22,dark);q(26,9,13,22,dark);q(9,12,8,17,metal);q(28,12,8,17,metal);
    q(13,6,17,23,ink);q(15,7,13,20,metal);q(17,8,9,3,edge);q(16,15,11,5,dark);q(18,16,7,2,hot);
    q(17,24,9,4,hot);q(9,28+foot,9,11,ink);q(25,30-foot,9,11,ink);q(11,29+foot,5,7,metal);q(26,31-foot,6,7,metal);
    if(type==='boss'){q(3,5,5,10,edge);q(36,5,5,10,edge);q(3,20,5,3,hot);q(36,20,5,3,hot);q(21,29,3,7,edge);}
  }
  g.generateTexture(type+'-'+frame,44,44);g.destroy();
 }
}
export function paintArena(scene:Phaser.Scene){
 const g=scene.add.graphics().setDepth(-20);
 g.fillStyle(0x070e1a).fillRect(-1500,-1500,3000,3000);
 for(let y=-1040,iy=0;y<1040;y+=52,iy++)for(let x=-1040,ix=0;x<1040;x+=52,ix++){
   const h=((ix*191+iy*113)^(ix*iy*23))%19;
   g.fillStyle([0x1b2531,0x1e2937,0x212d3b,0x1c2734,0x232e3c][h%5]).fillRect(x+1,y+1,50,50);
   g.fillStyle(0x64798b,.15).fillRect(x+4,y+4,42,1).fillRect(x+4,y+4,1,42);
   if(h%4===0){g.fillStyle(0x566475,.29).fillRect(x+7,y+35,20,1).fillRect(x+7,y+38,13,1);g.fillStyle(0x0a1520,.22).fillRect(x+39,y+40,7,6);}
   if(h%11===0){g.fillStyle(0x070d17,.55).fillRect(x+12,y+10,26,8);g.fillStyle(0x536577,.6).fillRect(x+13,y+11,23,1);for(let k=0;k<5;k++)g.fillStyle(0x304456).fillRect(x+15+k*4,y+13,2,4);}
 }
 for(const x of [-748,-281,280,749]){g.fillStyle(0x111b29,.85).fillRect(x-12,-1040,24,2080);for(let y=-1020;y<1035;y+=90)g.fillStyle(0xb88950,.42).fillRect(x-2,y,4,24);}
 for(const y of [-618,-297,299,622]){g.fillStyle(0x101925,.92).fillRect(-1040,y-8,2080,16);for(let x=-1014;x<1035;x+=80)g.fillStyle(0x53bdd8,.29).fillRect(x,y-1,18,2);}
 g.lineStyle(44,0x141f2b,.75).strokeCircle(0,0,197);
 g.lineStyle(2,0x72c4dc,.4).strokeCircle(0,0,214).strokeCircle(0,0,181);
 g.lineStyle(1,0x82b5cc,.23).strokeCircle(0,0,134);
 for(let i=0;i<48;i++){const a=i*Math.PI/24;g.lineStyle(i%4?2:3,i%4?0x426572:0x70c7df,.6).lineBetween(Math.cos(a)*193,Math.sin(a)*193,Math.cos(a)*206,Math.sin(a)*206);}
 for(const [x,y] of [[-385,-425],[350,-430],[-378,452],[358,447],[-721,0],[716,2],[-110,-700],[125,720]]){
   g.fillStyle(0x101825,.7).fillRect(x-72,y-45,144,91);g.lineStyle(2,0x627b8d,.5).strokeRect(x-72,y-45,144,91);
   for(let i=0;i<12;i++){g.lineStyle(2,0xbc8c4f,.35).lineBetween(x-68+i*11,y+40,x-63+i*11,y+31);}
   g.fillStyle(0x243d4c,.75).fillRect(x-42,y-19,84,36);g.fillStyle(0x507687,.3).fillRect(x-40,y-18,80,2);g.fillStyle(0x48c1d9,.4).fillRect(x-31,y+11,62,2);
 }
 for(let r=0;r<4;r++){const pos=1046+r*7;g.lineStyle(2,0x84d0e0,.16).strokeRect(-pos,-pos,pos*2,pos*2);}
}
export function effect(g:Phaser.GameObjects.Graphics,e:Effect){
 const a=Math.min(1,e.life*3.2);
 if(e.type==='line'){
   g.lineStyle(13,e.color,a*.22).lineBetween(e.x,e.y,e.tx,e.ty);g.lineStyle(4,0xfff1dc,a).lineBetween(e.x,e.y,e.tx,e.ty);
 }else if(e.type==='arc'){
   g.lineStyle(12,e.color,a*.35);g.beginPath().arc(e.x,e.y,e.tx,e.ty-1.12,e.ty+1.12).strokePath();
   g.lineStyle(3,0xe3fcff,a);g.beginPath().arc(e.x,e.y,e.tx-6,e.ty-1.08,e.ty+1.08).strokePath();
 }else{
   const radius=e.tx*(e.type==='burst'?1.25-a*.45:1-a*.12);
   g.fillStyle(e.color,a*.08).fillCircle(e.x,e.y,radius);g.lineStyle(e.type==='burst'?2:4,e.color,a*.8).strokeCircle(e.x,e.y,radius);
   for(let i=0;i<6;i++){const z=i*Math.PI/3+a;g.fillStyle(e.color,a*.85).fillRect(e.x+Math.cos(z)*radius,e.y+Math.sin(z)*radius,3,3);}
 }
}
