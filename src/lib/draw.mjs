// The drawing kit behind every stage, contact-sheet frame and the strobe photograph on the home page.
// Two surfaces: a black "print" (things photographed: white, with ruler red for a second object) and a white "plate"
// (measurements: black, with ruler red for a second series). Boxwood yellow is only ever a scale or the selected moment.
export const WHITE='#fff',BLACK='#000',SILVER='#D5D7DA',GREY='#6B6F75',BOXWOOD='#F2B90F',RED='#C2241B';
export const STROKE=2.5;
const n=x=>{const r=Math.round(x*100)/100;return Object.is(r,-0)?0:r;};
/** Shared fills. A ball fades to clear at its unlit edge, so overlapping exposures add up as they do on film. */
export const defs=`<defs><radialGradient id="ball" cx=".5" cy=".5" r=".5" fx=".34" fy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".94"/><stop offset=".82" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/></radialGradient><radialGradient id="ball-red" cx=".5" cy=".5" r=".5" fx=".34" fy=".3"><stop offset="0" stop-color="#C2241B"/><stop offset=".7" stop-color="#C2241B"/><stop offset="1" stop-color="#C2241B" stop-opacity=".55"/></radialGradient></defs>`;
const dashed=d=>d?` stroke-dasharray="${d}"`:'';
const faded=o=>o<1?` opacity="${n(o)}"`:'';
export const line=(x1,y1,x2,y2,c=WHITE,w=STROKE,dash='')=>`<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${c}" stroke-width="${w}"${dashed(dash)}/>`;
export const path=(pts,c=WHITE,w=STROKE,dash='',o=1)=>`<path d="${pts.map(([x,y],i)=>(i?'L':'M')+n(x)+' '+n(y)).join('')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"${dashed(dash)}${faded(o)}/>`;
export const area=(pts,c,o=1)=>`<path d="${pts.map(([x,y],i)=>(i?'L':'M')+n(x)+' '+n(y)).join('')}Z" fill="${c}"${faded(o)}/>`;
export const rect=(x,y,w,h,c,o=1)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0,w))}" height="${n(Math.max(0,h))}" fill="${c}"${faded(o)}/>`;
export const box=(x,y,w,h,c=WHITE,o=.14,sw=STROKE)=>`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${c}" fill-opacity="${o}" stroke="${c}" stroke-width="${sw}"/>`;
export const ball=(x,y,r,o=1,red=false)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="url(#ball${red?'-red':''})"${faded(o)}/>`;
export const dot=(x,y,r,c=WHITE,o=1)=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${c}"${faded(o)}/>`;
export const ring=(x,y,r,c=WHITE,w=STROKE,dash='')=>`<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="${c}" stroke-width="${w}"${dashed(dash)}/>`;
/** The selected moment on a graph. */
export const now=(x,y)=>`<circle cx="${n(x)}" cy="${n(y)}" r="7.5" fill="${BOXWOOD}" stroke="${BLACK}" stroke-width="2.5"/>`;
export const text=(x,y,t,{c=WHITE,size=17,anchor='start',weight=500,halo=''}={})=>`<text x="${n(x)}" y="${n(y)}" fill="${c}" font-size="${size}" font-weight="${weight}"${anchor==='start'?'':` text-anchor="${anchor}"`}${halo?` stroke="${halo}" stroke-width="6" stroke-linejoin="round" paint-order="stroke"`:''}>${t}</text>`;
/** White lettering on a red slip: ruler red itself is too dark to read as small text on black. */
export const slip=(x,y,t,anchor='start',size=17,width=t.length*size*.475+18)=>{const left=anchor==='end'?x-width:anchor==='middle'?x-width/2:x;return rect(left,y-18,width,26,RED)+text(left+width/2,y,t,{anchor:'middle',size});};
export const arrow=(x1,y1,x2,y2,c=WHITE,w=3.5)=>{const len=Math.hypot(x2-x1,y2-y1);if(len<2)return '';const a=Math.atan2(y2-y1,x2-x1),z=Math.min(15,len),k=.42,bx=x2-z*.8*Math.cos(a),by=y2-z*.8*Math.sin(a);return line(x1,y1,bx,by,c,w)+area([[x2,y2],[x2-z*Math.cos(a-k),y2-z*Math.sin(a-k)],[x2-z*Math.cos(a+k),y2-z*Math.sin(a+k)]],c);};
/** 1, 2 or 5 times a power of ten, at least `raw`. */
export const nice=raw=>{const p=10**Math.floor(Math.log10(raw)+1e-9),m=raw/p;return (m<=1.0001?1:m<=2.0001?2:m<=5.0001?5:10)*p;};
const tidy=x=>Number(x.toPrecision(6))+0;
export const figure=x=>tidy(x).toLocaleString('en-US',{maximumFractionDigits:6}).replace('-','−');
/** Equal flash times that cover a motion with at least `least` exposures. */
export function flashes(duration,least=12){const raw=duration/least,p=10**Math.floor(Math.log10(raw)+1e-9),dt=tidy([5,4,2.5,2,1].find(k=>k*p<=raw*1.0001)*p),times=[];for(let i=0;i*dt<=duration*(1+1e-9);i++)times.push(i*dt);return {dt,times};}
/** How bright an exposure prints: the flashes so far are clear, the ones to come are faint. */
export const exposure=(t,at,past=.74,future=.27)=>t<=at+1e-9?past:future;
/** A boxwood stick with real numerals. `at` is where the value 0 falls, `k` is drawing units per unit of measurement. */
export function stick({x,y,length,thick=34,at,k,unit,vertical=false,down=false,room=60,size=15,from=-Infinity,to=Infinity}){
 const step=nice(room/k),minor=step/10*k>=5?step/10:step/5*k>=4?step/5:step/2,dir=vertical&&!down?-1:1,start=vertical?y:x,end=start+length;
 const values=[(start-at)/(k*dir),(end-at)/(k*dir)].sort((a,b)=>a-b),mark=(v,len)=>{const p=n(at+v*k*dir);return vertical?`M${n(x+thick)} ${p}h${-len}`:`M${p} ${y}v${len}`;};
 let fine='',bold='',numerals='',unitDone=false;
 for(let i=Math.ceil(values[0]/minor-1e-6);i<=values[1]/minor+1e-6;i++){const v=i*minor,p=at+v*k*dir;if(p<start+1||p>end-1||v<from-1e-9||v>to+1e-9)continue;const major=Math.abs(v/step-Math.round(v/step))<1e-6,half=Math.abs(v/step*2-Math.round(v/step*2))<1e-6;if(!major){fine+=mark(v,vertical?(half?thick*.24:thick*.15):(half?thick*.36:thick*.22));continue;}bold+=mark(v,thick*(vertical?.34:.5));
  const label=figure(v),wide=label.length*size*.6;if(vertical){if(p>start+size*.6&&p<end-size*.6)numerals+=text(x+thick*.6,p+size*.35,label,{c:BLACK,size:Math.min(size,thick*.56/wide*size),weight:600,anchor:'end'});}else if(p-wide/2>start+3&&p+wide/2+(unitDone?0:unit.length*9)<end-3){const first=!unitDone&&v>1e-9;numerals+=text(p,y+thick-6,label+(first?` ${unit}`:''),{c:BLACK,size,weight:600,anchor:'middle'});if(first)unitDone=true;}}
 return (vertical?rect(x,y,thick,length,BOXWOOD):rect(x,y,length,thick,BOXWOOD))+`<path d="${fine}" stroke="${BLACK}" stroke-width="1" fill="none"/><path d="${bold}" stroke="${BLACK}" stroke-width="2" fill="none"/>`+numerals;}
/** Axes on a white plate. Returns the drawing and the two scale functions. */
export function axes({x,y,w,h,xmax,ymin=0,ymax,title,xtitle='',xticks=5,yticks=4,c=BLACK}){
 const span=ymax-ymin||1,X=v=>x+w*v/(xmax||1),Y=v=>y+h-h*(v-ymin)/span;let s='';
 const sy=nice(span/yticks),sx=nice((xmax||1)/xticks);
 for(let i=Math.ceil(ymin/sy-1e-6);i*sy<=ymax+span*1e-6;i++)s+=line(x,Y(i*sy),x+w,Y(i*sy),SILVER,1)+text(x-9,Y(i*sy)+5,figure(i*sy),{c:GREY,size:15,anchor:'end'});
 for(let i=0;i*sx<=xmax*(1+1e-6);i++)s+=line(X(i*sx),y+h,X(i*sx),y+h+6,BLACK,1.5)+text(X(i*sx),y+h+22,figure(i*sx),{c:GREY,size:15,anchor:'middle'});
 s+=line(x,y,x,y+h,BLACK,2)+line(x,y+h,x+w,y+h,BLACK,2)+(ymin<0&&ymax>0?line(x,Y(0),x+w,Y(0),BLACK,2):'')+text(x-9,y-14,title,{c,size:17,weight:650});
 if(xtitle)s+=text(x+w,y+h+42,xtitle,{c:GREY,size:15,anchor:'end'});
 return {s,X,Y};}
