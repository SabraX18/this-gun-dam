export const CARRIER_EDGE=3840;
export function sectorAt(x:number,y:number){
 if(x>690)return 'Hull Breach';
 if(x< -690)return 'Cargo Spine';
 if(y< -660)return 'Engine Array';
 if(y>720)return 'Transfer Deck';
 return 'Flight Deck';
}
export function deckHash(x:number,y:number){
 return ((Math.imul(x+179,73856093)^Math.imul(y+257,19349663))>>>0);
}
