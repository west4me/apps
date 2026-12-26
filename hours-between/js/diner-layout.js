// Shared construction and movement dimensions. All values in metres.
export const DINER={floor:.145,ceiling:2.77,door:{x:6,z:1.25,width:1.16,height:2.30},clock:{x:5.43,y:2.36,z:-3.302,radius:.26},seat:.886};
export function clockAngles(minutes){return {hour:-minutes*Math.PI/360,minute:-(minutes%60)*Math.PI/30}}
export const COUNTER=[[4.65,.99],[-3.34,.99]];
for(let i=1;i<=20;i++){const a=Math.PI/2+i*Math.PI/20;COUNTER.push([-3.34+Math.cos(a),-.12+1.11*Math.sin(a)])}
COUNTER.push([4.65,-1.23],[4.65,-.61],[-3.19,-.61]);
for(let i=1;i<=16;i++){const a=3*Math.PI/2-i*Math.PI/16;COUNTER.push([-3.19+.51*Math.cos(a),-.10+.51*Math.sin(a)])}
COUNTER.push([4.65,.41]);
export const STOOLS=[...Array.from({length:7},(_,i)=>[-3.04+i*1.12,1.57]),[1.03,-1.76],[1.80,-1.76]];
function inside(x,z,poly){let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [a,b]=poly[i],[c,d]=poly[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit}return hit}
function distance(x,z,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t)}
export function dinerWalkable(x,z){
 if(x<=-5.55||x>=5.76||z<=-3.16||z>=2.63)return false;
 if(x< -4.20&&z>1.15&&Math.hypot(x+4.20,z-1.15)>1.42)return false;
 // Patron aisle follows both sides of the U rather than pretending the
 // counter is a wall. The well is staff-only, but the two ends remain walkable.
 if(inside(x,z,COUNTER)||COUNTER.some((a,i)=>distance(x,z,a,COUNTER[(i+1)%COUNTER.length])<.17))return false;
 if(x>-3.20&&x<4.88&&z>-.78&&z<.59)return false;
 if(x>2.65&&z<-2.34)return false;
 if(x>5.18&&z>-2.04&&z<-.74)return false; // handwashing sink
 if(Math.hypot(x-5.48,z+.27)<.28)return false; // worktop and cabinets
 if(STOOLS.some(([a,b])=>Math.hypot(x-a,z-b)<.34))return false;
 return true
}
