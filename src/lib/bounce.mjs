// The strobe photograph on the home page: a ball thrown from the left edge that keeps bouncing across the frame.
// x = vₓt and y = vᵧt − ½gt² in every hop. A bounce returns `BOUNCE` of the vertical speed and none of the horizontal
// speed is lost, so each hop is BOUNCE² as high as the last and the images stay evenly spaced sideways.
import {rad} from './physics.mjs';
import {ball,stick,text,BLACK} from './draw.mjs';
export const BOUNCE=.76,GRAVITY=9.81;
export const hero={angle:{label:'Launch angle',unit:'°',value:66,min:35,max:75,step:1},speed:{label:'Launch speed',unit:'m/s',value:4.4,min:2.5,max:4.5,step:.1},flash:{label:'Flash every',unit:'s',value:.04,min:.02,max:.1,step:.01}};
/** Position of the ball at time t, in metres from the launch point on the floor. */
export function bounceAt(speed,angle,t){const vx=speed*Math.cos(rad(angle)),x=vx*t;let v=speed*Math.sin(rad(angle)),left=t;for(let hop=0;hop<12;hop++){const air=2*v/GRAVITY;if(left<=air)return {x,y:v*left-.5*GRAVITY*left*left,hop};left-=air;v*=BOUNCE;}return {x,y:0,hop:12};}
/** Every exposure that falls inside a frame `width` metres wide. */
export function exposures({speed,angle,flash},width){const out=[],vx=speed*Math.cos(rad(angle));for(let i=0;i*flash*vx<=width&&i<600;i++)out.push(bounceAt(speed,angle,i*flash));return out;}
/** The numbers quoted under the photograph. */
export function bounceFacts({speed,angle}){const vx=speed*Math.cos(rad(angle)),vy=speed*Math.sin(rad(angle));return {peak:vy*vy/(2*GRAVITY),slowest:vx,fastest:speed,first:2*vx*vy/GRAVITY};}
/** Frame sizes. `scale` is drawing units per metre; the width covers the widest screens and is cropped by the page. */
export const frames={wide:{width:2700,height:580,scale:345,radius:12.5,thick:44,size:18},phone:{width:900,height:250,scale:158,radius:6.5,thick:32,size:15}};
/** The photograph. Unless `still`, each exposure carries `--i`, its place in the order of the flashes (0 to 1 on screen). */
export function photograph(settings,frame='wide',still=false){const f=frames[frame],floor=f.height-f.thick-(frame==='wide'?34:16),left=f.radius*.4,shots=exposures(settings,(f.width+40)/f.scale),X=p=>left+p.x*f.scale,Y=p=>floor-f.radius-p.y*f.scale;
 const seen=shots.filter(p=>X(p)<(frame==='wide'?1400:430)).length;let s='';
 shots.forEach((p,i)=>{const b=ball(X(p),Y(p),f.radius);s+=still?b:b.replace('<circle ',`<circle style="--i:${Math.round(i/seen*1000)/1000}" `);});
 const mirror=shots.filter(p=>p.y*f.scale<60).map(p=>ball(X(p),floor+f.radius+p.y*f.scale*.9,f.radius,Math.max(0,.26*(1-p.y*f.scale/60)))).join('');
 return `<g class="mirror">${mirror}</g><g class="shots">${s}</g>`+stick({x:0,y:f.height-f.thick,length:f.width,thick:f.thick,at:left,k:f.scale/100,unit:'',room:frame==='wide'?60:40,size:f.size})+(frame==='wide'?text(left+8,f.height-6,'cm',{c:BLACK,size:15,weight:500}):text(f.scale*.1+left+3,f.height-6,'cm',{c:BLACK,size:13,weight:500}));}
