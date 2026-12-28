// The contact sheet: one small black frame per experiment, all drawn at 360 × 240 with the same 3-unit line, the same
// ball and the same two accents as the stages. Each is computed from the physics of its experiment.
import {rad,fall} from './physics.mjs';
import {WHITE,GREY,BOXWOOD,RED,line,path,box,ball,dot,ring,rect,area,arrow} from './draw.mjs';
const W=360,H=240,S=3,g=9.81;
const each=(n,f)=>Array.from({length:n},(_,i)=>f(i,n>1?i/(n-1):0)).join('');
const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const zig=(x1,y1,x2,y2)=>{const L=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/L,uy=(y2-y1)/L,b=66,q=(L-b)/2,p=(a,o)=>[x1+ux*a-uy*o,y1+uy*a+ux*o],pts=[p(0,0),p(q,0)];for(let i=0;i<8;i++)pts.push(p(q+b*(i+.5)/8,i%2?-11:11));return path([...pts,p(q+b,0),p(L,0)],WHITE,S);};
const cell=(x,y)=>line(x-20,y-6,x+20,y-6,WHITE,S)+line(x-10,y+6,x+10,y+6,WHITE,7);
/** Large-angle pendulum, integrated from θ″ = −(g/L) sin θ. */
const swing=(from,length,step)=>{const out=[];let a=rad(from),w=0,t=0;const d=.0005;for(;w<=0;t+=d){if(Math.abs(t/step-Math.round(t/step))<d/step/2)out.push(a);w-=g/length*Math.sin(a)*d;a+=w*d;if(out.length>40)break;}out.push(a);return out;};
const drawings={
 // Two launches at 27° and 63° with the same speed: different paths, same range.
 'projectile-motion'(){const v=20,k=300/(v*v*Math.sin(rad(54))/g),floor=196;return line(0,floor+9,W,floor+9,WHITE,S)+[[27,.5],[63,1]].map(([deg,o])=>{const vx=v*Math.cos(rad(deg)),vy=v*Math.sin(rad(deg)),T=2*vy/g;return each(deg===63?17:9,(_,u)=>ball(30+vx*u*T*k,floor-(vy*u*T-.5*g*(u*T)**2)*k,8,o));}).join('');},
 // Equal flashes, no air (white) and at terminal velocity in air (red).
 'free-fall'(){const h=50,vt=14,a=fall(h,g),b=fall(h,g,vt),k=196/h,dt=a.time/8;return [[128,a,false],[232,b,true]].map(([x,o,red])=>each(Math.floor(o.time/dt)+1,i=>ball(x,20+o.at(i*dt).y*k,9,red?1:.95,red))).join('')+line(0,232,W,232,WHITE,S);},
 // Position (white) curves as velocity (red) climbs.
 'motion-graphs'(){return path([[60,24],[60,204],[326,204]],WHITE,S)+path(curve(40,u=>[60+250*u,204-164*u*u]),WHITE,S)+path([[60,204],[310,72]],RED,S)+each(8,(_,u)=>dot(60+250*u,204-164*u*u,5));},
 'force-and-friction'(){return line(0,186,W,186,WHITE,S)+each(24,i=>line(i*16-6,200,i*16+6,188,GREY,1.5))+box(136,104,88,81,WHITE,.16,S)+arrow(224,136,330,136,WHITE,7)+arrow(136,172,66,172,RED,7);},
 'circular-motion'(){const cx=180,cy=120,R=88,q=rad(40);return each(18,i=>{const a=q-i/18*2*Math.PI;return ball(cx+R*Math.cos(a),cy-R*Math.sin(a),8,i?.9-.044*i:1);})+line(cx,cy,cx+R*Math.cos(q),cy-R*Math.sin(q),WHITE,S)+dot(cx,cy,5)+arrow(cx+R*Math.cos(q),cy-R*Math.sin(q),cx+R*Math.cos(q)-60*Math.sin(q),cy-R*Math.sin(q)-60*Math.cos(q),WHITE,5)+arrow(cx+R*Math.cos(q),cy-R*Math.sin(q),cx+(R-56)*Math.cos(q),cy-(R-56)*Math.sin(q),RED,6);},
 // Wood at half the density of water floats half under.
 buoyancy(){return rect(0,122,W,118,WHITE,.17)+line(0,122,W,122,WHITE,S)+box(128,72,104,100,WHITE,.3,S)+arrow(180,172,180,226,RED,7)+arrow(180,72,180,18,WHITE,7);},
 'energy-conservation'(){const a=rad(30),x0=34,y0=34,L=340;return area([[x0,y0],[x0+L*Math.cos(a),y0+L*Math.sin(a)],[x0,y0+L*Math.sin(a)]],WHITE,.14)+path([[x0,y0+L*Math.sin(a)],[x0,y0],[x0+L*Math.cos(a),y0+L*Math.sin(a)]],WHITE,S)+line(0,204,W,204,WHITE,S)+each(8,(i,u)=>`<g transform="translate(${(x0+4+(L-40)*u*u*Math.cos(a)).toFixed(1)} ${(y0+2+(L-40)*u*u*Math.sin(a)).toFixed(1)}) rotate(30)">${rect(0,-25,22,22,WHITE,.3+.7*u)}</g>`);},
 // Two balls meeting, one flash per row: time runs down the frame.
 collisions(){const k=30,v1=2.6,v2=-1.4,m1=1,m2=1.6,e=.9,p=m1*v1+m2*v2,u1=(p-m2*e*(v1-v2))/(m1+m2),u2=(p+m1*e*(v1-v2))/(m1+m2);return each(13,i=>{const t=(i-6)*.27,y=18+i*17,q=190;return ball(q-9+(t<0?v1:u1)*t*k*1.9,y,8,.95)+ball(q+9+(t<0?v2:u2)*t*k*1.9,y,8,1,true);});},
 pendulum(){const L=182,x=180,y=22,a=swing(52,1,.0625);return each(a.length,i=>line(x,y,x+L*Math.sin(a[i]),y+L*Math.cos(a[i]),WHITE,1).replace('/>',' opacity=".55"/>')+ball(x+L*Math.sin(a[i]),y+L*Math.cos(a[i]),12,i?.8:1))+line(130,y,230,y,WHITE,7);},
 // Seven flashes of a hanging spring, side by side: the block traces a cosine.
 'spring-oscillator'(){return line(0,14,W,14,WHITE,S)+each(9,(i,u)=>{const x=28+i*38,y=120-46*Math.cos(2*Math.PI*u);return path([[x,14],[x,24],...Array.from({length:12},(_,j)=>[x+(j%2?8:-8),24+(y-40)*(j+.5)/12]),[x,y-16],[x,y-2]],WHITE,2)+rect(x-13,y-2,26,26,WHITE);});},
 'wave-explorer'(){return line(0,120,W,120,GREY,1.5)+each(5,(i,u)=>path(curve(90,q=>[W*q,120-68*Math.sin(2*Math.PI*(q*1.9-.32+(1-u)*.2))]),WHITE,S,'',.16+.84*u**2))+line(180,52,180,188,RED,2)+dot(180,120-68*Math.sin(2*Math.PI*(.95-.32)),10,RED);},
 'ohms-law'(){return path([[84,114],[84,44],[276,44],[276,70]],WHITE,S)+path([[84,126],[84,196],[276,196],[276,170]],WHITE,S)+zig(276,70,276,170)+cell(84,120)+arrow(228,218,132,218,RED,6);},
 'resistor-circuits'(){return path([[56,114],[56,40],[300,40],[300,70]],WHITE,S)+path([[56,126],[56,200],[300,200],[300,170]],WHITE,S)+line(184,40,184,70,WHITE,S)+line(184,170,184,200,WHITE,S)+zig(184,70,184,170)+zig(300,70,300,170)+cell(56,120)+dot(184,40,6)+dot(184,200,6)+arrow(156,84,156,156,RED,8)+arrow(272,84,272,156,RED,4);},
 // Five rays from air into glass (n = 1.5), bent by Snell's law.
 refraction(){return rect(0,120,W,120,WHITE,.17)+line(0,120,W,120,WHITE,S)+each(5,i=>{const a=rad(48),r=Math.asin(Math.sin(a)/1.5),x=100+i*46;return line(x-120*Math.tan(a),0,x,120,WHITE,S)+line(x,120,x+120*Math.tan(r),240,WHITE,S);})+line(192,20,192,220,BOXWOOD,2,'5 6');},
 // Parallel rays through a thin lens to its focus.
 'thin-lens'(){const x=130,f=130;return `<path d="M${x} 16Q${x+34} 120 ${x} 224Q${x-34} 120 ${x} 16Z" fill="${WHITE}" fill-opacity=".2" stroke="${WHITE}" stroke-width="${S}"/>`+line(0,120,W,120,GREY,1.5)+each(7,(_,u)=>{const y=-78+156*u;return line(0,120+y,x,120+y,WHITE,S)+line(x,120+y,W,120+y-(W-x)*y/f,WHITE,S);})+dot(x+f,120,8,RED);},
};
export const frame=slug=>drawings[slug]();
