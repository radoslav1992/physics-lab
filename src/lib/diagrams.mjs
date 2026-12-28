// The stage drawings, computed from the state that physics.mjs returns. Every stage has a black print (`diagram`) and
// some also have a white plate of graphs or readings beside it (`plot`). Motion is drawn as a strobe photograph: one
// exposure per flash at equal time steps, so the spacing shows the speed. Each drawing is a function of its frame size,
// so the same code draws a wide stage and a phone-sized one.
import {rad,fmt,fall,sig,clock,R_EARTH} from './physics.mjs';
import {WHITE,BLACK,SILVER,GREY,BOXWOOD,RED,defs,line,path,area,rect,box,ball,dot,ring,now,text,slip,arrow,flashes,exposure,stick,axes} from './draw.mjs';
const say=(x,y,t,o={})=>text(x,y,t,{halo:BLACK,...o});
const minus=x=>fmt(x).replace('-','−');
const FONT='font-family="Archivo, Arial, sans-serif"';
/** Says when an animation does not run in real time (see playTime in physics.mjs). */
const pace=m=>{const k=m.duration/m.playTime;return k>1.05?`The animation is sped up ${fmt(k,k<10?1:0)}×.`:k<.95?`The animation is slowed down ${fmt(1/k,1)}×.`:'The animation runs in real time.';};

/* Motion as a function of time, shared by the exposures and the graphs. */
const rampTime=m=>Math.sqrt(2*m.length/(9.81*Math.sin(rad(m.angle))));
const rampState=(m,t)=>{const s=Math.min(m.length,.5*9.81*Math.sin(rad(m.angle))*t*t),potential=m.mass*9.81*Math.max(0,m.height-s*Math.sin(rad(m.angle)));return {s,potential,kinetic:m.total-potential};};
const springPeriod=m=>2*Math.PI*Math.sqrt(m.mass/m.k);
const springState=(m,t)=>{const x=m.amplitude*Math.cos(2*Math.PI*t/springPeriod(m)),potential=.5*m.k*x*x;return {x,potential,kinetic:m.total-potential};};
const cartAt=(m,which,t)=>{const v=which===1?m.v1:m.v2,u=which===1?m.u1:m.u2;return m.meets?(t<2?v:u)*(t-2):(which===1?-.5:.5)+v*t;};
/** The flash interval used for a motion, or null when nothing on the stage moves. */
export function flashStep(slug,m){
 const span={'projectile-motion':()=>[2*m.vy/m.g,14],'motion-graphs':()=>[m.duration,12],'energy-conservation':()=>[rampTime(m),9],pendulum:()=>[m.period/2,8],'spring-oscillator':()=>[springPeriod(m)/2,8],'wave-explorer':()=>[1/m.frequency,10],'free-fall':()=>[m.duration,10],'circular-motion':()=>[m.period,14],collisions:()=>[4,14]}[slug]?.();
 return span?flashes(...span):null;}

/* Parts used by more than one stage. */
const zigzag=(x1,y1,x2,y2,c=WHITE)=>{const L=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/L,uy=(y2-y1)/L,body=92,lead=(L-body)/2,p=(a,b)=>[x1+ux*a-uy*b,y1+uy*a+ux*b],pts=[p(0,0),p(lead,0)];for(let i=0;i<8;i++)pts.push(p(lead+body*(i+.5)/8,i%2?-13:13));pts.push(p(lead+body,0),p(L,0));return path(pts,c,3);};
const battery=(x,y)=>line(x-26,y-7,x+26,y-7,WHITE,3)+line(x-13,y+7,x+13,y+7,WHITE,6)+text(x+34,y-14,'+',{size:20});
/** Stacked energies against time: one column per flash, or a continuous area when the motion repeats. The total never changes. */
function energyPlate(W,H,at,duration,times,m,state){
 const x=64,y=104,w=W-x-22,h=H-y-52,total=m.total||1,{s,X,Y}=axes({x,y,w,h,xmax:duration,ymax:total,title:'',xtitle:'Time (s)'});let out=s;
 if(times){const bw=Math.min(22,w/times.length*.6);for(const t of times){const e=state(t),o=t<=at+1e-9?1:.25,left=Math.max(x+2,Math.min(x+w-bw,X(t)-bw/2));out+=rect(left,Y(e.potential),bw,y+h-1-Y(e.potential),BLACK,o)+rect(left,Y(total),bw,Y(e.potential)-Y(total),RED,o);}}
 else{const curve=(from,to)=>Array.from({length:81},(_,i)=>{const t=from+(to-from)*i/80;return [X(t),Y(state(t).potential)];}),fill=(from,to,o)=>to-from<1e-9?'':area([[X(from),Y(0)],...curve(from,to),[X(to),Y(0)]],BLACK,o)+area([[X(from),Y(total)],...curve(from,to),[X(to),Y(total)]],RED,o);out+=fill(0,at,1)+fill(at,duration,.25);}
 out+=line(X(at),y-6,X(at),y+h,BLACK,2)+now(X(at),y-7);
 const key=(kx,c,name,v)=>rect(kx,24,14,14,c)+text(kx+22,37,name,{c:BLACK,size:16})+text(kx,66,fmt(v)+' J',{c:BLACK,size:22,weight:650});
 return out+key(22,BLACK,'Potential',m.potential)+key(22+(W-44)*.36,RED,'Kinetic',m.kinetic)+text(22+(W-44)*.72,37,'Total',{c:BLACK,size:16})+text(22+(W-44)*.72,66,fmt(m.total)+' J',{c:BLACK,size:22,weight:650});}
const fact=(W,y,label,value,mark='')=>mark+text(22+(mark?34:0),y,label,{c:BLACK,size:16.5})+text(W-22,y,value,{c:BLACK,size:19,weight:650,anchor:'end'});
const markAway=y=>arrow(22,y-6,46,y-6,BLACK,3),markIn=y=>arrow(22,y-6,46,y-6,RED,3);
const lines=(x,y,rows,o={})=>rows.map((t,i)=>text(x,y+i*24,t,{c:BLACK,size:16.5,...o})).join('');

const wide=[960,440],phone=[440,360],half=[480,440],halfPhone=[440,400];
const stages={
 'projectile-motion':{photo:{wide,phone,draw(m,W,H){
  const small=W<600,floor=H-34,r=small?9:13,left=small?24:52,k=Math.min((W-left-(small?28:64))/Math.max(m.range,1e-6),(floor-2*r-(small?48:56))/Math.max(m.peak,1e-6));
  const at=t=>[left+m.vx*t*k,floor-r-(m.vy*t-.5*m.g*t*t)*k],end=2*m.vy/m.g,mid=left+m.range*k/2,top=at(end/2)[1];
  let s=path(Array.from({length:61},(_,i)=>at(i/60*end)),GREY,1.5);
  for(const t of flashStep('projectile-motion',m).times)s+=ball(...at(t),r,exposure(t,m.t));
  s+=ball(left+m.x*k,floor-r-m.y*k,r+2);
  const room=m.peak*k>86;
  s+=say(mid,top-r-12,`Peak ${fmt(m.peak,m.peak<.01?4:2)} m`,{anchor:'middle'})+say(mid,room?floor-20:top-r-36,`Range ${fmt(m.range)} m`,{anchor:'middle'});
  return s+stick({x:0,y:floor,length:W,at:left,k,unit:'m'});}}},
 'motion-graphs':{layout:'rows',photo:{wide:[960,132],phone:[440,128],draw(m,W,H){
  const X0=t=>m.v0*t+.5*m.a*t*t,turn=m.a?-m.v0/m.a:-1,ends=[0,X0(m.duration),...(turn>0&&turn<m.duration?[X0(turn)]:[])],lo=Math.min(...ends),hi=Math.max(...ends),floor=H-34,r=11,pad=44,k=(W-2*pad)/Math.max(hi-lo,1),at=pad-lo*k+(hi-lo<1?(W-2*pad-(hi-lo)*k)/2:0),v=m.v0+m.a*m.t,vmax=Math.max(1,Math.abs(m.v0),Math.abs(m.v0+m.a*m.duration)),x=at+m.x*k;
  let s='';for(const t of flashStep('motion-graphs',m).times)s+=ball(at+X0(t)*k,floor-r,r,exposure(t,m.t));
  const reach=Math.sign(v)*(16+70*Math.abs(v)/vmax),flip=v>=0?x+reach+120>W:x+reach-120<0;
  s+=ball(x,floor-r,r+2)+(Math.abs(v)>1e-9?arrow(x,floor-r-34,x+reach,floor-r-34):'')+say(flip?x-Math.sign(v||1)*12:x+(v?reach:0)+Math.sign(v||1)*10,floor-r-28,`v = ${minus(v)} m/s`,{anchor:(v<0)!==flip?'end':'start'});
  return s+stick({x:0,y:floor,length:W,at,k,unit:'m'});}},
  plot:{wide:[960,308],phone:[440,560],draw(m,W,H){
  const small=W<600,X0=t=>m.v0*t+.5*m.a*t*t,V=t=>m.v0+m.a*t,ts=Array.from({length:61},(_,i)=>i/60*m.duration),times=flashStep('motion-graphs',m).times;let s='';
  [['Position (m)',X0,BLACK,m.x],['Velocity (m/s)',V,RED,m.velocity]].forEach(([title,fn,c,value],i)=>{const vs=ts.map(fn),lo=Math.min(0,...vs),hi=Math.max(0,...vs,lo===0&&Math.max(...vs)===0?1:0),a=axes({x:small?64:64+i*478,y:small?48+i*280:48,w:small?W-86:392,h:small?172:H-48-52,xmax:m.duration,ymin:lo,ymax:hi,title,xtitle:'Time (s)',c});
   s+=a.s+path(ts.map(t=>[a.X(t),a.Y(fn(t))]),c,3)+times.map(t=>dot(a.X(t),a.Y(fn(t)),4,c,t<=m.t+1e-9?1:.35)).join('')+now(a.X(m.t),a.Y(value));});return s;}}},
 'force-and-friction':{photo:{wide,phone,draw(m,W,H){
  const small=W<600,floor=H-(small?96:122),bw=small?92:150,bh=small?88:120,left=(W-bw)/2,right=left+bw,room=left-(small?14:60),k=room/Math.max(m.force,m.limit,5),yp=floor-bh*.62,yf=floor-14,T=small?16:18;
  let s=line(0,floor,W,floor,WHITE,3);for(let x=-20;x<W;x+=16)s+=line(x,floor+14,x+12,floor+2,GREY,1.5);
  s+=box(left,floor-bh,bw,bh)+text(W/2,floor-bh/2+7,`${m.mass} kg`,{anchor:'middle',size:22,weight:650});
  s+=arrow(right,yp,right+m.force*k,yp,WHITE,8)+say(right+14,yp-22,`Push ${fmt(m.force)} N`,{size:T});
  s+=line(left,yf,left-m.limit*k,yf,SILVER,1.5,'3 5')+line(left-m.limit*k,yf-11,left-m.limit*k,yf+11,SILVER,2)+arrow(left,yf,left-m.friction*k,yf,RED,8)+slip(left-12,yf-34,`Friction ${fmt(m.friction)} N`,'end');
  s+=text(small?14:60,floor+(small?46:52),`Friction limit μN = ${fmt(m.limit)} N`,{c:SILVER,size:T});
  return s+text(small?14:60,floor+(small?74:84),m.net>1e-10?`Net force ${fmt(m.net)} N to the right: it slides`:'The forces balance: the block stays at rest',{size:T,weight:650});}}},
 'energy-conservation':{layout:'split',photo:{wide:half,phone:halfPhone,draw(m,W,H){
  const floor=H-46,x0=80,base=m.height/Math.tan(rad(m.angle)),k=Math.min((W-x0-40)/base,(floor-84)/m.height),top=floor-m.height*k,a=rad(m.angle),z=26;
  const block=(s,o,c=WHITE)=>{const u=s*k,x=x0+u*Math.cos(a),y=top+u*Math.sin(a);return `<g transform="translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${m.angle})">${rect(0,-z,z,z,c,o)}</g>`;};
  let s=area([[x0,top],[x0+base*k,floor],[x0,floor]],WHITE,.13)+path([[x0,floor],[x0,top],[x0+base*k,floor]])+line(0,floor,W,floor,WHITE,2.5);
  for(const t of flashStep('energy-conservation',m).times)s+=block(rampState(m,t).s,exposure(t,m.t,.5,.16));
  s+=block(m.s,1)+line(52,floor-m.h*k,x0+(m.s*k)*Math.cos(a),floor-m.h*k,SILVER,1.5,'3 5');
  s+=say(W-20,38,`Height ${fmt(m.h)} m`,{anchor:'end'})+say(W-20,64,`Speed ${fmt(m.speed)} m/s`,{anchor:'end'})+text(Math.min(W-20,x0+base*k),floor+30,`${m.angle}° ramp`,{anchor:'end',c:SILVER});
  return s+stick({x:0,y:0,length:H,thick:52,at:floor,k,unit:'m',vertical:true});}},
  plot:{wide:half,phone:halfPhone,draw:(m,W,H)=>energyPlate(W,H,m.t,rampTime(m),flashStep('energy-conservation',m).times,m,t=>rampState(m,t))}},
 pendulum:{layout:'split',photo:{wide:half,phone:halfPhone,draw(m,W,H){
  const px=W/2+18,py=40,k=(H-120)/Math.max(m.length,1),r=15,end=t=>{const a=rad(m.amplitude)*Math.cos(2*Math.PI*t/m.period);return [px+m.length*k*Math.sin(a),py+m.length*k*Math.cos(a)];},[bx,by]=[px+m.length*k*Math.sin(rad(m.theta)),py+m.length*k*Math.cos(rad(m.theta))];
  let s=line(px,py,px,py+m.length*k+34,GREY,1.5,'3 5');
  for(const t of flashStep('pendulum',m).times){const [x,y]=end(t);s+=`<g opacity=".34">${line(px,py,x,y,WHITE,1.5)}</g>`+ball(x,y,r,.4);}
  s+=line(px,py,bx,by)+ball(bx,by,r+3)+rect(px-70,py-10,140,10,WHITE)+dot(px,py,5,BLACK)+ring(px,py,5,WHITE,2);
  s+=say(W-20,H-46,`L = ${fmt(m.length)} m`,{anchor:'end'})+say(W-20,H-20,`θ = ${minus(m.theta)}°`,{anchor:'end'});
  return s+stick({x:0,y:0,length:H,thick:52,at:py,k,unit:'m',vertical:true,down:true});}},
  plot:{wide:half,phone:[440,360],draw(m,W,H){const D=2*m.period,a=axes({x:64,y:96,w:W-88,h:H-156,xmax:D,ymin:-m.amplitude,ymax:m.amplitude,title:'',xtitle:'Time (s)'}),th=t=>m.amplitude*Math.cos(2*Math.PI*t/m.period),{dt}=flashStep('pendulum',m);let s=a.s+text(22,40,'Angle from vertical (°)',{c:BLACK,weight:650})+path(Array.from({length:97},(_,i)=>{const t=i/96*D;return [a.X(t),a.Y(th(t))];}),BLACK,3);
   for(let i=0;i*dt<=D+1e-9;i++)s+=dot(a.X(i*dt),a.Y(th(i*dt)),4,BLACK,i*dt<=m.t+1e-9?1:.35);
   const y=a.Y(m.amplitude)-18;return s+now(a.X(m.t),a.Y(m.theta))+line(a.X(0),y,a.X(m.period),y,BLACK,1.5)+line(a.X(0),y-6,a.X(0),y+6,BLACK,1.5)+line(a.X(m.period),y-6,a.X(m.period),y+6,BLACK,1.5)+text(a.X(m.period)+10,y+5,`one period, ${fmt(m.period)} s`,{c:BLACK,size:15});}}},
 'spring-oscillator':{layout:'split',photo:{wide:half,phone:halfPhone,draw(m,W,H){
  const cx=W*.6,k=(W-cx-46)/1,y=H*.44,z=30,x=cx+m.x*k,foot=H-34,lamp=y-z-34;
  const pts=[[26,y],[44,y]],a=44,b=x-z-14;for(let i=0;i<=108;i++){const u=i/108;pts.push([a+(b-a)*u+7*Math.sin(2*Math.PI*9*u)*(u>0&&u<1?1:0),y-17*Math.sin(2*Math.PI*9*u+Math.PI/2)*Math.min(1,u*12,(1-u)*12)]);}pts.push([b,y],[x-z,y]);
  let s=rect(14,y-64,12,64+z,WHITE)+line(14,y+z,W,y+z,WHITE)+line(cx,lamp-24,cx,foot,GREY,1.5,'3 5');
  for(const t of flashStep('spring-oscillator',m).times)s+=ball(cx+springState(m,t).x*k,lamp,9,.42);
  s+=path(pts,WHITE,2.5)+box(x-z,y-z,2*z,2*z)+line(x,y-z,x,lamp,WHITE)+ball(x,lamp,11)+text(x,y+6,fmt(m.mass)+' kg',{anchor:'middle',size:15,weight:600});
  s+=say(cx,y+z+34,'Rest position',{anchor:'middle',c:SILVER,size:16})+say(W-20,38,`x = ${minus(m.x)} m`,{anchor:'end'});
  return s+stick({x:0,y:foot,length:W,at:cx,k,unit:'m'});}},
  plot:{wide:half,phone:halfPhone,draw:(m,W,H)=>energyPlate(W,H,m.t,2*springPeriod(m),null,m,t=>springState(m,t))}},
 'wave-explorer':{photo:{wide,phone,draw(m,W,H){
  const small=W<600,foot=H-34,left=small?20:44,k=(W-2*left)/12,cy=(foot+(small?24:20))/2,sy=(cy-(small?48:62))/2,Y=(x,t)=>cy-sy*m.amplitude*Math.sin(2*Math.PI*(x/m.wavelength-m.frequency*t)),{dt}=flashStep('wave-explorer',m),count=Math.max(120,Math.round(12/m.wavelength*24)),curve=t=>Array.from({length:count+1},(_,i)=>{const x=i/count*12;return [left+x*k,Y(x,t)];}),px=left+4*k;
  let s=line(0,cy,W,cy,GREY,1.5);
  [.12,.2,.34].forEach((o,i)=>{const t=m.t-(3-i)*dt;s+=path(curve(t),WHITE,2.5,'',o);});
  s+=path(curve(m.t),WHITE,4)+line(px,cy-sy*m.amplitude,px,cy+sy*m.amplitude,RED,2)+line(px-9,cy-sy*m.amplitude,px+9,cy-sy*m.amplitude,RED,2)+line(px-9,cy+sy*m.amplitude,px+9,cy+sy*m.amplitude,RED,2)+dot(px,Y(4,m.t),small?9:12,WHITE)+dot(px,Y(4,m.t),small?7:9.5,RED);
  let crest=((.25+m.frequency*m.t)%1)*m.wavelength;const first=crest,second=crest+m.wavelength,yl=cy-sy*m.amplitude-22;
  if(second<=12)s+=line(left+first*k,yl,left+second*k,yl,SILVER,1.5)+line(left+first*k,yl-6,left+first*k,yl+6,SILVER,1.5)+line(left+second*k,yl-6,left+second*k,yl+6,SILVER,1.5)+say(left+(first+second)/2*k,yl-10,`λ = ${fmt(m.wavelength)} m`,{anchor:'middle',size:small?15:17});
  const low=foot-16;s+=small?say(left,low,'Red bead stays at 4 m',{size:15}):slip(left,low,'The red bead only moves up and down, at 4 m');
  s+=say(W-left-(small?44:58),low,small?'Wave':'Wave travels right',{anchor:'end',size:small?15:17})+arrow(W-left-(small?38:48),low-6,W-left,low-6);
  return s+stick({x:0,y:foot,length:W,at:left,k,unit:'m'});}}},
 'ohms-law':{layout:'split',photo:{wide:half,phone:[440,360],draw(m,W,H){
  const l=78,r=W-122,t=84,b=H-84,cy=(t+b)/2,w=m.current>0?Math.min(10,3+m.current*30):0;
  return path([[l,cy-7],[l,t],[r,t],[r,cy-60]],WHITE,3)+path([[l,cy+7],[l,b],[r,b],[r,cy+60]],WHITE,3)+zigzag(r,cy-60,r,cy+60)+battery(l,cy)+text(l+36,cy+22,`${fmt(m.voltage)} V`,{size:22,weight:650})+text(r+24,cy+7,`${fmt(m.resistance)} Ω`,{size:20,weight:650})+(w?arrow((l+r)/2-55,t-26,(l+r)/2+55,t-26,RED,w):'')+slip((l+r)/2,t+42,`I = ${fmt(m.current,3)} A`,'middle')+text((l+r)/2,b+36,'Conventional current, + to −',{anchor:'middle',c:SILVER,size:16});}},
  plot:{wide:half,phone:[440,360],draw(m,W,H){const top=24/m.resistance,a=axes({x:76,y:56,w:W-104,h:H-116,xmax:24,ymax:top*1.08,title:'Current (A)',xtitle:'Voltage (V)'}),X=a.X(m.voltage),Y=a.Y(m.current),in_=X-a.X(0)>190&&a.Y(0)-Y>44;return a.s+rect(a.X(0)+1,Y,X-a.X(0)-1,a.Y(0)-Y-1,SILVER)+path([[a.X(0),a.Y(0)],[a.X(24),a.Y(top)]],BLACK,3)+(in_?text(X-12,a.Y(0)-14,`Area = VI = ${fmt(m.power)} W`,{c:BLACK,size:16,weight:600,anchor:'end'}):text(a.X(0)+20,a.Y(top)+6,`VI = ${fmt(m.power)} W`,{c:BLACK,size:16,weight:600}))+now(X,Y);}}},
 'resistor-circuits':{photo:{wide,phone:[440,380],draw(m,W,H){
  const small=W<600,t=small?92:92,b=H-(small?92:92),l=small?48:150,cy=(t+b)/2,S=small?16:20,weight=i=>3+8*Math.min(1,i/(m.current||1));let s='';
  const value=(x,y,name,r,v,anchor='start')=>text(x,y,`${name} = ${fmt(r)} Ω`,{size:S,weight:650,anchor})+text(x,y+S*1.35,`${fmt(v)} V across`,{size:S-2,c:SILVER,anchor});
  if(m.parallel){const x1=small?148:470,x2=small?306:770;
   s+=path([[l,cy-7],[l,t],[x2,t],[x2,cy-60]],WHITE,3)+path([[l,cy+7],[l,b],[x2,b],[x2,cy+60]],WHITE,3)+line(x1,t,x1,cy-60,WHITE,3)+line(x1,cy+60,x1,b,WHITE,3)+zigzag(x1,cy-60,x1,cy+60)+zigzag(x2,cy-60,x2,cy+60)+dot(x1,t,5)+dot(x1,b,5);
   [[x1,'R₁',m.r1,m.v1,m.i1,'I₁'],[x2,'R₂',m.r2,m.v2,m.i2,'I₂']].forEach(([x,name,r,v,i,I])=>{s+=value(x+24,cy-14,name,r,v)+slip(x+24,cy+(small?46:50),`${I} = ${fmt(i,3)} A`,'start',small?14:17)+arrow(x-28,cy-44,x-28,cy+44,RED,weight(i));});
   s+=arrow((l+x1)/2-(small?34:60),t-24,(l+x1)/2+(small?34:60),t-24,RED,weight(m.current))+slip(small?l-30:l+20,t-(small?52:46),`I = ${fmt(m.current,3)} A in total`);}
  else{const r=W-l,c1=l+(r-l)*(small?.26:.3),c2=l+(r-l)*(small?.74:.7);
   s+=path([[l,cy-7],[l,t],[c1-60,t]],WHITE,3)+line(c1+60,t,c2-60,t,WHITE,3)+path([[c2+60,t],[r,t],[r,b],[l,b],[l,cy+7]],WHITE,3)+zigzag(c1-60,t,c1+60,t)+zigzag(c2-60,t,c2+60,t);
   s+=value(c1,t+48,'R₁',m.r1,m.v1,'middle')+value(c2,t+48,'R₂',m.r2,m.v2,'middle')+arrow(W/2+(small?60:80),b-28,W/2-(small?60:80),b-28,RED,weight(m.current))+slip(W/2,b-48,`I = ${fmt(m.current,3)} A everywhere`,'middle');}
  s+=battery(l,cy)+text(l+(small?26:36),cy+(small?30:26),`${fmt(m.voltage)} V`,{size:S+2,weight:650});
  return s+text(W/2,H-(small?22:26),`One resistor to replace both: ${fmt(m.resistance)} Ω`,{anchor:'middle',size:S,weight:650});}}},
 refraction:{photo:{wide,phone:[440,400],draw(m,W,H){
  const small=W<600,cx=W/2,cy=H/2,R=small?128:158,a=rad(m.angle),far=Math.hypot(W,H),glow=x=>.38*(x-1)/1.5,S=small?17:20;
  const beam=(dx,dy)=>{const q=Math.min(dx?(W/2)/Math.abs(dx):far,dy?(H/2)/Math.abs(dy):far);return [cx+dx*q,cy+dy*q];};
  let s=rect(0,0,W,cy,WHITE,glow(m.n1))+rect(0,cy,W,cy,WHITE,glow(m.n2))+line(0,cy,W,cy,WHITE,2)+line(cx,cy-R-34,cx,cy+R+34,SILVER,1.5,'3 5');
  let ticks='',long='';for(let d=0;d<360;d+=5){const q=rad(d),L=d%30===0?16:d%10===0?11:6;(L===16?long+=`M${(cx+R*Math.sin(q)).toFixed(1)} ${(cy-R*Math.cos(q)).toFixed(1)}L${(cx+(R+L)*Math.sin(q)).toFixed(1)} ${(cy-(R+L)*Math.cos(q)).toFixed(1)}`:ticks+=`M${(cx+R*Math.sin(q)).toFixed(1)} ${(cy-R*Math.cos(q)).toFixed(1)}L${(cx+(R+L)*Math.sin(q)).toFixed(1)} ${(cy-(R+L)*Math.cos(q)).toFixed(1)}`);}
  s+=ring(cx,cy,R,BOXWOOD,2)+`<path d="${ticks}" stroke="${BOXWOOD}" stroke-width="1.5"/><path d="${long}" stroke="${BOXWOOD}" stroke-width="3"/>`;
  for(const [q,t] of [[30,'30'],[60,'60'],[150,'30'],[120,'60'],[210,'30'],[240,'60'],[300,'60'],[330,'30']])s+=text(cx+(R+31)*Math.sin(rad(q)),cy-(R+31)*Math.cos(rad(q))+5,t,{c:BOXWOOD,size:15,weight:600,anchor:'middle'});
  const arc=(from,to,r)=>path(Array.from({length:17},(_,i)=>{const q=from+(to-from)*i/16;return [cx+r*Math.sin(q),cy-r*Math.cos(q)];}),WHITE,2);
  const mid=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f],start=beam(-Math.sin(a),-Math.cos(a)),out=m.tir?beam(Math.sin(a),-Math.cos(a)):beam(Math.sin(rad(m.refracted)),Math.cos(rad(m.refracted))),h1=mid(start,[cx,cy],.45),h2=mid([cx,cy],out,.62);
  s+=line(...start,cx,cy,WHITE,4)+arrow(...start,...h1,WHITE,4)+line(cx,cy,...out,WHITE,4)+arrow(cx,cy,...h2,WHITE,4)+(m.angle>0?arc(0,-a,54):'')+(m.tir?arc(0,a,54):m.refracted>0?arc(Math.PI,Math.PI-rad(m.refracted),54):'');
  const p=small?14:28;s+=text(p,34,`n₁ = ${m.n1}`,{size:S,weight:650})+text(p,H-20,`n₂ = ${m.n2}`,{size:S,weight:650})+say(W-p,34,`θ₁ = ${fmt(m.angle)}°`,{size:S,weight:650,anchor:'end'});
  return s+(m.tir?slip(W-p,H-22,'Total internal reflection','end'):text(W-p,H-20,`θ₂ = ${fmt(m.refracted)}°`,{size:S,weight:650,anchor:'end'}));}}},
 'thin-lens':{photo:{wide,phone,draw(m,W,H){
  const small=W<600,foot=H-34,cx=W/2,cy=(foot+10)/2,k=(W/2-(small?22:44))/Math.max(m.distance,2*m.f,Math.min(80,Math.abs(m.image??0))),tall=m.atFocus?m.height:Math.max(m.height,Math.min(Math.abs(m.magnification)*m.height,3.2*m.height)),ky=Math.min((cy-(small?44:52))/tall,34),X=x=>cx+x*k,Y=y=>cy-y*ky,ox=X(-m.distance),oy=Y(m.height),f=m.f,edge=(W-cx)/k,S=small?15:17;
  const top=cy-(small?112:150),bulge=small?14:19;
  let s=line(0,cy,W,cy,SILVER,1.5)+`<path d="M${cx} ${top}Q${cx+2*bulge} ${cy} ${cx} ${2*cy-top}Q${cx-2*bulge} ${cy} ${cx} ${top}Z" fill="${WHITE}" fill-opacity=".2" stroke="${WHITE}" stroke-width="2.5"/>`;
  for(const q of [-f,f])s+=dot(X(q),cy,5)+text(X(q),cy+24,'F',{anchor:'middle',size:S});
  s+=line(ox,oy,cx,oy,WHITE,2.5)+line(cx,oy,W,Y(m.height-edge*m.height/f),WHITE,2.5)+line(ox,oy,W,Y(-edge*m.height/m.distance),WHITE,2.5)+arrow(ox,cy,ox,oy,WHITE,6)+say(ox,oy-14,'Object',{anchor:ox<60?'start':'middle',size:S});
  if(m.atFocus)return s+slip(small?14:28,foot-16,'Object at the focus: the rays leave parallel')+stick({x:0,y:foot,length:W,at:cx,k,unit:'cm'});
  const ix=X(m.image),iy=Y(m.magnification*m.height);
  if(m.image<0)s+=line(cx,oy,ix,iy,SILVER,2,'7 6')+line(cx,cy,ix,iy,SILVER,2,'7 6');
  if(ix>10&&ix<W-10&&iy>26&&iy<foot-10)s+=arrow(ix,cy,ix,iy,RED,6)+slip(Math.max(40,Math.min(W-40,ix)),iy>cy?Math.min(foot-12,iy+28):Math.max(24,iy-16),'Image','middle');
  else s+=slip(small?14:28,foot-16,'The image is outside the picture: use the numbers');
  return s+stick({x:0,y:foot,length:W,at:cx,k,unit:'cm'});}}},
 buoyancy:{photo:{wide,phone:[440,400],draw(m,W,H){
  const small=W<600,z=small?118:150,surface=small?166:196,y=surface-z*(1-m.fraction/100),mid=y+z/2,left=small?64:300,L=small?14:150,R=small?W-14:W-150,bottom=H-(small?52:52),ax=left+z+(small?34:64),k=(small?84:98)/Math.max(1e-6,m.weight,m.buoyancy),S=small?16:19;
  let s=rect(L,surface,R-L,bottom-surface,WHITE,.17)+path([[L,surface-(small?60:90)],[L,bottom],[R,bottom],[R,surface-(small?60:90)]],WHITE,3)+line(L,surface,R,surface,WHITE,2)+box(left,y,z,z,WHITE,.3);
  s+=arrow(ax,mid,ax,mid-m.buoyancy*k,WHITE,8)+arrow(ax,mid,ax,mid+m.weight*k,RED,8)+dot(ax,mid,5)+say(ax+24,mid-20,`Buoyancy ${fmt(m.buoyancy)} N`,{size:S})+slip(ax+24,mid+34,`Weight ${fmt(m.weight)} N`);
  s+=stick({x:left-48,y:y-12,length:z+24,thick:48,at:y+z,k:z/100,unit:'%',vertical:true,room:z*.24,from:0,to:100})+text(left,y-18,`${m.fraction}% immersed`,{size:S,weight:650});
  return s+text(small?14:150,H-16,Math.abs(m.net)<5e-3?'Net force 0 N: it floats at this level':m.net>0?`Net force ${fmt(m.net)} N up: it rises`:`Net force ${fmt(-m.net)} N down: it sinks`,{size:S,weight:650});}}},
 'free-fall':{layout:'split',photo:{wide:half,phone:[440,420],draw(m,W,H){
  const top=82,ground=H-46,k=(ground-top)/m.height,vac=fall(m.height,m.g),own=m.air?fall(m.height,m.g,m.vt):vac,{times}=flashStep('free-fall',m),a=W*.42,b=W*.76;
  let s=line(52,top,W,top,GREY,1.5,'3 5')+line(52,ground,W,ground,WHITE,2.5);
  for(const [x,o,red,name,r] of m.air?[[a,vac,false,'No air',10],[b,own,true,'With air',10]]:[[a,vac,false,`${fmt(m.mass,3)} kg`,8],[b,vac,true,`${fmt(10*m.mass,3)} kg`,13]]){const at=t=>top+o.at(t).y*k-r;for(const t of times)if(t<=o.time*(1+1e-9))s+=ball(x,at(t),r,exposure(t,m.t,...(red?[.9,.42]:[])),red);s+=ball(x,at(m.t),r+1.5,1,red)+(red?slip(x,34,name,'middle'):text(x,34,name,{anchor:'middle'}))+text(x,H-16,`${fmt(o.time)} s`,{anchor:'middle',weight:650});}
  return s+text(70,H-16,'Lands',{c:SILVER,size:16})+stick({x:0,y:0,length:H,at:ground,k,unit:'m',thick:52,vertical:true});}},
  plot:{wide:half,phone:[440,440],draw(m,W,H){
  const vac=fall(m.height,m.g),own=m.air?fall(m.height,m.g,m.vt):vac,{times}=flashStep('free-fall',m),h=(H-172)/2,x=66,w=W-x-26;
  const up=axes({x,y:46,w,h,xmax:m.duration,ymax:vac.impact,title:'Speed (m/s)',yticks:3}),dn=axes({x,y:46+h+68,w,h,xmax:m.duration,ymax:m.height,title:'Height (m)',xtitle:'Time (s)',yticks:3});let s=up.s+dn.s;
  if(m.air&&m.vt<=vac.impact){const y=up.Y(m.vt);s+=line(x,y,x+w,y,RED,1.5,'3 5');
   // Once the curve has settled there is room under it on the right; until then the space above the line is free.
   const settled=own.impact>.95*m.vt;s+=text(settled?x+w:x+10,settled?y+19:y-8,`Terminal velocity ${fmt(m.vt,1)} m/s`,{c:RED,size:15,weight:600,anchor:settled?'end':'start'});}
  for(const [o,c] of m.air?[[vac,BLACK],[own,RED]]:[[own,BLACK]])for(const [g,fn] of [[up,p=>p.v],[dn,p=>m.height-p.y]]){s+=path(Array.from({length:49},(_,i)=>{const t=o.time*i/48;return [g.X(t),g.Y(fn(o.at(t)))];}),c,3)+times.filter(t=>t<=o.time*(1+1e-9)).map(t=>dot(g.X(t),g.Y(fn(o.at(t))),4,c,t<=m.t+1e-9?1:.35)).join('');const q=Math.min(m.t,o.time);s+=now(g.X(q),g.Y(fn(o.at(q))));}
  return s;}}},
 'circular-motion':{layout:'split',photo:{wide:half,phone:[440,420],draw(m,W,H){
  const cx=W/2,cy=H/2,R=Math.min(W,H)/2-72,orbit=m.mode==='orbit',car=m.mode==='car',turn=m.skids?R*m.turn/m.radius:R,ox=cx+R-turn,rate=m.skids?m.speed/m.turn:2*Math.PI/m.period,place=t=>[ox+turn*Math.cos(rate*t),cy-turn*Math.sin(rate*t)],phi=rate*m.t,[px,py]=place(m.t),tx=-Math.sin(phi),ty=-Math.cos(phi),nx=-Math.cos(phi),ny=Math.sin(phi),r=orbit?8:12;let s='';
  if(orbit){const earth=R*R_EARTH/m.radius;s+=dot(cx,cy,earth,WHITE,.2)+ring(cx,cy,earth)+text(cx,earth<34?(ny<0?cy-earth-12:cy+earth+24):cy+42,'Earth',{anchor:'middle'});}
  else if(car)s+=ring(cx,cy,R,GREY,34)+ring(cx,cy,R,WHITE,1.5,'10 12')+(m.skids?path(Array.from({length:61},(_,i)=>{const q=i/60*Math.min(2*Math.PI,760/turn);return [ox+turn*Math.cos(q),cy-turn*Math.sin(q)];}),RED,2.5,'6 6'):'');
  else s+=ring(cx,cy,R,GREY,1.5);
  for(const t of flashStep('circular-motion',m).times)if(t<m.period*(1-1e-6)&&(!m.skids||rate*t<Math.PI*1.2))s+=ball(...place(t),r,exposure(t,m.t));
  s+=(m.skids?'':line(cx,cy,px,py,car||orbit?SILVER:WHITE,car||orbit?1.5:2.5,car||orbit?'3 5':''))+dot(cx,cy,car||orbit?3:6);
  s+=arrow(px,py,px+74*tx,py+74*ty,WHITE,5)+arrow(px,py,px+66*nx,py+66*ny,RED,5)+ball(px,py,r+2)+say(px+94*tx,py+94*ty+6,'v',{anchor:'middle',size:20,weight:650})+slip(px+44*nx-26*tx,py+44*ny-26*ty+6,'F','middle',17,26);
  if(px<0||px>W||py<0||py>H)s+=slip(20,H-20,'The car has left the picture');
  return s+text(20,34,orbit?`r = ${sig(m.radius/1000)} km from Earth’s center`:`r = ${fmt(m.radius)} m`);}},
  plot:{wide:half,phone:[440,380],draw(m,W,H){
  let s=text(22,44,'Centripetal force',{c:BLACK,size:16.5})+text(22,86,`${m.mode==='orbit'?sig(m.force):fmt(m.force,m.mode==='car'?0:2)} N`,{c:RED,size:36,weight:650});
  if(m.mode==='orbit')return s+text(W-22,86,'gravity, GMm/r²',{c:BLACK,size:16.5,anchor:'end'})+fact(W,136,'Acceleration GM/r²',`${fmt(m.a,3)} m/s²`,markIn(136))+fact(W,172,'Speed √(GM/r)',`${fmt(m.speed/1000)} km/s`,markAway(172))+fact(W,208,'One orbit takes',clock(m.period))+fact(W,244,'Altitude, drawn to scale',`${fmt(m.altitude)} km`)+lines(22,296,['No outward force acts on it: the satellite','keeps falling around Earth.']);
  if(m.mode==='car'){const k=(W-44)/Math.max(m.force,m.grip,1e-6);return s+text(W-22,86,'needed from friction',{c:BLACK,size:16.5,anchor:'end'})+rect(22,100,m.force*k,14,RED)+text(22,150,`Most friction can give, μmg`,{c:BLACK,size:16.5})+text(W-22,150,`${fmt(m.grip,0)} N`,{c:BLACK,size:19,weight:650,anchor:'end'})+rect(22,162,m.grip*k,14,BLACK)+fact(W,214,'Top speed for this curve',`${fmt(m.limit,1)} m/s`)+lines(22,258,m.skids?['Too fast: the car skids wide.',`Tightest turn now: r = ${fmt(m.turn,1)} m`]:['The car holds the curve.'],{weight:650,...(m.skids?{c:RED}:{})})+lines(22,m.skids?316:296,['No outward force acts on the car:',m.skids?'friction is too weak to turn it.':'friction alone turns it inward.']);}
  return s+text(W-22,86,'string tension, mv²/r',{c:BLACK,size:16.5,anchor:'end'})+fact(W,136,'Acceleration v²/r',`${fmt(m.a)} m/s²`,markIn(136))+fact(W,172,'Speed along the tangent',`${fmt(m.speed)} m/s`,markAway(172))+fact(W,208,'One lap takes',clock(m.period))+fact(W,244,'Revolutions per minute',`${fmt(m.rpm,1)}`)+lines(22,296,['No outward force acts on the puck. Cut the','string and it moves off in a straight line','along the tangent.']);}}},
 collisions:{layout:'rows',photo:{wide:[960,232],phone:[440,230],draw(m,W,H){
  const small=W<600,cx=W/2,foot=H-34,vmax=Math.max(.5,...[m.v1,m.v2,m.u1,m.u2].map(Math.abs)),k=(W/2-(small?86:150))/(m.meets?2*vmax:.5+4*vmax),w1=small?34+4*m.m1:52+6*m.m1,w2=small?34+4*m.m2:52+6*m.m2,ch=small?36:44,ty=foot-12,x1=cx+m.s1*k,x2=cx+m.s2*k,S=small?14:17;
  const cart=(x,w,mass,c)=>box(x,ty-ch,w,ch,c,c===RED?.55:.14)+dot(x+12,foot-7,7,WHITE)+dot(x+w-12,foot-7,7,WHITE)+text(x+w/2,ty-ch/2+5,fmt(mass)+' kg',{anchor:'middle',size:small?14:16,weight:650});
  const lamp=[ty-ch-14,ty-ch-32];let s='';
  for(const t of flashStep('collisions',m).times)s+=ball(cx+cartAt(m,1,t)*k-6,lamp[0],6,exposure(t,m.t,.7,.24))+dot(cx+cartAt(m,2,t)*k+6,lamp[1],6,RED,exposure(t,m.t,.9,.38));
  s+=line(x1-6,ty-ch,x1-6,lamp[0])+line(x2+6,ty-ch,x2+6,lamp[1])+ball(x1-6,lamp[0],8)+dot(x2+6,lamp[1],8,RED)+cart(x1-w1,w1,m.m1,WHITE)+cart(x2,w2,m.m2,RED);
  const velocity=(face,v,dir,y)=>{const a=face+dir*10,b=a+dir*(small?40:70)*Math.abs(v)/vmax;return (Math.abs(b-a)<6?'':v*dir>0?arrow(a,y,b,y,dir>0?RED:WHITE,4):arrow(b,y,a,y,dir>0?RED:WHITE,4))+say(a,y-12,`${minus(v)} m/s`,{size:S,anchor:dir<0?'end':'start',weight:600});};
  s+=velocity(x1,m.n1,-1,lamp[1]-20)+velocity(x2,m.n2,1,lamp[1]-20);
  s+=text(small?14:22,28,m.meets?(m.after?'After the collision':'Before the collision'):'No collision',{size:S,weight:650})+(m.meets?'':text(W-(small?14:22),small?50:28,small?'Cart 1 never catches cart 2':'Cart 1 never catches cart 2: make v₁ greater than v₂',{size:S,anchor:'end'}));
  return s+stick({x:0,y:foot,length:W,at:cx,k,unit:'m'});}},
  plot:{wide:[960,208],phone:[440,240],draw(m,W,H){
  const small=W<600,cx=small?W/2+20:W/2,room=small?120:320,p=[['Cart 1',m.m1*m.n1,BLACK,1],['Cart 2',m.m2*m.n2,RED,1],['Total',m.m1*m.n1+m.m2*m.n2,BLACK,1]],k=room/Math.max(1e-9,...[m.m1*m.v1,m.m2*m.v2,m.m1*m.u1,m.m2*m.u2,m.p].map(Math.abs)),ke=.5*m.m1*m.n1**2+.5*m.m2*m.n2**2,e=m.e===1?'elastic':m.e===0?'perfectly inelastic':'inelastic';
  let s=text(small?16:22,32,'Momentum now (kg·m/s)',{c:BLACK,weight:650});
  p.forEach(([name,v,c],i)=>{const y=52+i*34,b=v*k;s+=text(small?16:22,y+18,name,{c:BLACK,weight:i===2?650:500})+rect(Math.min(cx,cx+b),y,Math.abs(b),24,c)+text(W-(small?16:22),y+18,minus(v),{c:BLACK,weight:650,anchor:'end',size:19});});
  s+=line(cx,46,cx,150,GREY,1.5)+line(small?16:22,83.5+34*.97,W-(small?16:22),83.5+34*.97,SILVER,1);
  return s+text(small?16:22,small?186:190,`Kinetic energy now ${fmt(ke)} J`,{c:BLACK,size:16.5})+text(small?16:W-22,small?214:190,`e = ${m.e}, ${e}`,{c:BLACK,size:16.5,anchor:small?'start':'end'});}}},
};
const wrap=s=>`<g ${FONT}>${s}</g>`;
/** Layout and frame sizes of a stage: `full` (print only), `split` (print beside plate) or `rows` (print above plate). */
export const stageFor=slug=>{const {layout='full',photo,plot}=stages[slug];return {layout,photo:{wide:photo.wide,phone:photo.phone},plot:plot?{wide:plot.wide,phone:plot.phone}:null};};
export const diagram=(slug,m,size='wide')=>{const {photo}=stages[slug];return wrap(photo.draw(m,...photo[size]));};
export const plot=(slug,m,size='wide')=>{const p=stages[slug].plot;return p?wrap(p.draw(m,...p[size])):'';};
/** One line under the stage that says how to read the exposures. */
export function flashNote(slug,m){const f=flashStep(slug,m);if(!f)return '';const every=f.dt<120?`${fmt(f.dt,4)} s`:clock(f.dt);
 const meaning={'circular-motion':'The gaps are equal because the speed never changes.',pendulum:'The gaps are widest at the bottom of the swing, where it moves fastest.','spring-oscillator':'The gaps are widest at the rest position, where it moves fastest.','wave-explorer':'The faint curves are the last three flashes.',collisions:'Each cart carries a lamp: wider gaps mean a faster cart.'}[slug]??'Wider gaps mean it is moving faster.';
 return `One flash every ${every}. ${meaning}${m.playTime?' '+pace(m):''}`;}
/** The whole stage as one SVG file, for “Save diagram”. */
export function poster(slug,m,title){const {layout,photo,plot:second}=stageFor(slug),W=960,H=440,[pw,ph]=photo.wide;
 let s=rect(0,0,W,H,BLACK)+`<svg width="${pw}" height="${ph}" viewBox="0 0 ${pw} ${ph}">${diagram(slug,m)}</svg>`;
 if(second){const [w,h]=second.wide,x=layout==='split'?pw:0,y=layout==='split'?0:ph;s+=rect(x,y,w,h,WHITE)+`<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${plot(slug,m)}</svg>`;}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 488">${defs}<rect width="960" height="488" fill="#fff"/>${s}<g ${FONT}>${text(16,471,`thephysicslab.org: ${title.replaceAll('&','&amp;')}. Idealized model.`,{c:BLACK,size:16})}</g></svg>`;}

/** One measurement as markup: a true minus sign, and a degree sign set tight against its number. */
export const readout=({value,unit})=>String(value).replace(/^-/,'−')+(unit==='°'?'°':unit?` <small>${unit}</small>`:'');
