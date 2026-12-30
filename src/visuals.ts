import Phaser from 'phaser';
import { CARRIER_EDGE, deckHash, sectorAt } from './orbit';
import type { BotType, Effect } from './run';
const palette:Record<BotType,[number,number,number,number]> = {
 crawler:[0x6a1a48,0xc83762,0xf48ba0,0xffced7],
 charger:[0x54366b,0x9c49b8,0xd481e7,0xff8fcc],
 turret:[0x443c67,0x8b82b8,0xd3c5ea,0xff93d6],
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
 const g=scene.add.graphics().setDepth(-20), tile=96;
 let last='';
 const shades=[0x292450,0x30295d,0x2d2855,0x352b61,0x27234b];
 const q=(x:number,y:number,w:number,h:number,c:number)=>top(g,x,y,w,h,c);
 const panel=(x:number,y:number,w:number,h:number,face:number,light:number)=>{
   q(x+5,y+8,w,h,0x15132f);q(x,y,w,h,0x17142e);
   q(x+2,y+2,w-4,h-5,face);q(x+3,y+3,w-6,2,light);
   q(x+3,y+h-6,w-6,2,0x1b183c);
 };
 return (x:number,y:number)=>{
   const cam=scene.cameras.main,w=cam.width/cam.zoom,h=cam.height/cam.zoom;
   const l=Math.floor((x-w/2-98)/tile),t=Math.floor((y-h/2-98)/tile);
   const cols=Math.ceil(w/tile)+4,rows=Math.ceil(h/tile)+4;
   const stamp=[l,t,cols,rows].join(':');if(last===stamp)return;last=stamp;g.clear();
   for(let j=t;j<t+rows;j++)for(let i=l;i<l+cols;i++){
     const X=i*tile,Y=j*tile,k=deckHash(i,j),sector=sectorAt(X+48,Y+48);
     if(X< -CARRIER_EDGE||Y< -CARRIER_EDGE||X>=CARRIER_EDGE||Y>=CARRIER_EDGE){
       q(X,Y,tile,tile,0x090a25);
       for(let z=0;z<7;z++){const n=deckHash(i*11+z,j*7);q(X+(n%91),Y+((n>>>9)%92),z===0?3:1,z===0?3:1,z===0?0xcab6ff:0x574476);}continue;
     }
     q(X,Y,tile,tile,0x151333);q(X+1,Y+1,94,94,shades[k%5]);
     q(X+3,Y+3,90,2,0x51417a);q(X+3,Y+5,2,85,0x41346e);
     q(X+6,Y+91,84,2,0x231e47);q(X+90,Y+5,2,84,0x211b43);
     for(const dx of [7,85])for(const dy of [7,85]){q(X+dx,Y+dy,3,3,0x75649a);q(X+dx,Y+dy+3,3,1,0x191634);}
     for(let z=0;z<8;z++){const n=deckHash(i*9+z,j*9-z);q(X+9+n%71,Y+10+(n>>>12)%71,3+n%9,1,n%2?0x3f3366:0x231b45);}
     const lane=sector==='Flight Deck'?(j===0||j===-1):(Math.abs(j)%8===0);
     if(lane){
       const py=Y+(j===-1?77:18);
       q(X+10,py,53,3,0x746ca2);q(X+10,py+3,53,1,0x433c73);
       if(k%3===0){q(X+69,py-3,11,8,0x251e4a);q(X+71,py-1,7,3,0x5ccbee);}
     }else if(sector==='Cargo Spine'&&k%6<2){
       const py=Y+18, px=X+15;
       panel(px,py,60,32,0x504371,0x8a77b7);for(let n=0;n<5;n++)q(px+8+n*10,py+7,3,18,0x322951);
       q(px+7,py+23,41,3,0xa26685);q(px+50,py+10,5,6,0xefb169);
     }else if(sector==='Engine Array'&&k%5<2){
       panel(X+10,Y+25,76,36,0x39305f,0x7460a2);
       for(let n=0;n<8;n++)q(X+18+n*8,Y+31,4,20,n%2?0x614f93:0x1b1939);
       q(X+16,Y+57,48,2,0x36a7c3);q(X+16,Y+60,30,2,0x544e99);
     }else if(sector==='Hull Breach'&&k%4<2){
       // Torn plating is flush with the deck; lanes remain traversable.
       for(let n=0;n<6;n++){q(X+12+n*11,Y+66-n*7,17,8,0x1a163a);q(X+13+n*11,Y+65-n*7,11,2,0x9668a5);}
       q(X+57,Y+17,19,4,0x62447d);q(X+67,Y+23,6,3,0xd7729d);
     }else if(k%7===0){
       panel(X+10,Y+20,53,43,0x3f3266,0x6c5494);
       for(let n=0;n<5;n++)q(X+15,Y+28+n*5,41,2,0x29234e);
     }
     if(i===-40||i===39||j===-40||j===39){
       const py=j===-40?Y:j===39?Y+91:Y+10, px=i===-40?X:i===39?X+90:X+2;
       if(j===-40||j===39){q(X,py,96,5,0x8070b7);for(let z=0;z<6;z++)q(X+z*16,py,7,3,0xc38abe);}
       if(i===-40||i===39){q(px,Y,5,96,0x8070b7);for(let z=0;z<6;z++)q(px,Y+z*16,3,7,0xc38abe);}
     }
   }
   if(l<=2&&l+cols>-2&&t<=2&&t+rows>-2){
     g.lineStyle(4,0x836eb2,.58).strokeCircle(0,0,133);
     g.lineStyle(2,0xb68ac5,.45).strokeCircle(0,0,145);
     for(let n=0;n<8;n++){const a=n*Math.PI/4;q(Math.round(Math.cos(a)*144)-2,Math.round(Math.sin(a)*144)-2,5,5,0x7dd8f5);}
     q(-20,-2,40,4,0x8271a9);q(-2,-20,4,40,0x8271a9);
   }
 };
}
export function effect(g:Phaser.GameObjects.Graphics,e:Effect){
 const a=Math.min(1,e.life*3.2), bonus=(e.grade??1)-1;
 if(e.type==='line'){
   g.lineStyle(13+bonus*2,e.color,a*.22).lineBetween(e.x,e.y,e.tx,e.ty);g.lineStyle(4+bonus,0xfff1dc,a).lineBetween(e.x,e.y,e.tx,e.ty);
 }else if(e.type==='overdrive'){
   const t=1-Math.min(1,e.life/.66),fade=1-t,r=e.tx;
   // The boundary and translucent disk are the actual hit area; the interior shockwave is cosmetic.
   g.fillStyle(0xffc14e,.13*fade).fillCircle(e.x,e.y,r);
   g.lineStyle(9,0xea8c38,.35*fade).strokeCircle(e.x,e.y,r-4);
   g.lineStyle(3,0xffe8a1,fade).strokeCircle(e.x,e.y,r);
   g.lineStyle(5,0xffc663,.78*fade).strokeCircle(e.x,e.y,Math.max(10,r*(.18+.82*t)));
   g.fillStyle(0xfff6ce,.24*fade).fillCircle(e.x,e.y,32+24*t);
   for(let i=0;i<16;i++){const z=i*Math.PI/8,rr=r*(.36+.61*t),size=3+Math.round(3*fade);g.fillStyle(i%2?0xfff5b8:0xffaa45,fade).fillRect(Math.round(e.x+Math.cos(z)*rr),Math.round(e.y+Math.sin(z)*rr),size,size);}
 }else if(e.type==='arc'){
   const half=e.angle??1.12,start=e.ty-half,end=e.ty+half;
   const ring=(radius:number,width:number,color:number,alpha:number)=>{g.lineStyle(width,color,alpha);g.beginPath().arc(e.x,e.y,radius,start,end).strokePath();};
   ring(e.tx-5,10+bonus*2,e.color,a*.38);
   ring(e.tx-2,4+bonus,0xafeeff,a);
   ring(e.tx-10,2,0x388ffa,a*.82);
   for(const t of [start,end])g.fillStyle(0xe3fcff,a).fillRect(e.x+Math.cos(t)*(e.tx-2)-2,e.y+Math.sin(t)*(e.tx-2)-2,4,4);
 }else{
   const radius=e.tx*(e.type==='burst'?1.25-a*.45:1-a*.12);
   g.fillStyle(e.color,a*.08).fillCircle(e.x,e.y,radius);g.lineStyle(e.type==='burst'?2:4+bonus,e.color,a*.8).strokeCircle(e.x,e.y,radius);
   for(let i=0;i<6;i++){const z=i*Math.PI/3+a;g.fillStyle(e.color,a*.85).fillRect(e.x+Math.cos(z)*radius,e.y+Math.sin(z)*radius,3,3);}
 }
}
