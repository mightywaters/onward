/* Onward header logo: the person pushes the chair three times when a page opens, then returns to the still logo.
   Short bursts keep motion under 5 seconds (WCAG 2.2.2). Reduced-motion users see the still logo. */
(function(){
const SAND='#F2EBDD',INK='#17171A',GOLD='#E8B400',BLUE='#2C6FA8';
const WC=[42,66],WR=22,HIP=[47,57];
const UP=14.5,FORE=14.5;            // arm segment lengths
const PERIOD=1.4;                    // seconds per push
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const lerp=(a,b,t)=>a+(b-a)*t;
const rot=(p,c,deg)=>{const r=deg*Math.PI/180,dx=p[0]-c[0],dy=p[1]-c[1];return [c[0]+dx*Math.cos(r)-dy*Math.sin(r),c[1]+dx*Math.sin(r)+dy*Math.cos(r)];};
function pose(t){                    // t in [0,1) of one push cycle
  const P=.46;                       // push phase share
  let hand,lean,nod,onRim;
  const A0=-118,A1=-38;              // rim angles (deg): catch behind the top, release in front
  if(t<P){const u=ease(t/P);const a=lerp(A0,A1,u)*Math.PI/180;hand=[WC[0]+WR*Math.cos(a),WC[1]+WR*Math.sin(a)];lean=lerp(-2,11,u);nod=lerp(0,4,u);onRim=1;}
  else{const u=ease((t-P)/(1-P));
    // recovery: hand lifts off the rim and swings back along a wider arc
    // semicircular recovery: the hand drops just inside the rim on the way back, keeping the elbow low and behind
    const a=lerp(A1,A0,u)*Math.PI/180, r=WR-6*Math.sin(Math.PI*u);
    hand=[WC[0]+r*Math.cos(a),WC[1]+r*Math.sin(a)];
    lean=lerp(11,-2,u);nod=lerp(4,0,u);onRim=0;}
  return {hand,lean,nod,onRim};
}
function ik(sh,hand){                // two-segment arm; elbow bends up and back
  let dx=hand[0]-sh[0],dy=hand[1]-sh[1],d=Math.hypot(dx,dy);const max=UP+FORE-.01;
  if(d>max){hand=[sh[0]+dx/d*max,sh[1]+dy/d*max];dx=hand[0]-sh[0];dy=hand[1]-sh[1];d=max;}
  const a=Math.atan2(dy,dx),b=Math.acos((UP*UP+d*d-FORE*FORE)/(2*UP*d));
  const e1=[sh[0]+UP*Math.cos(a+b),sh[1]+UP*Math.sin(a+b)],e2=[sh[0]+UP*Math.cos(a-b),sh[1]+UP*Math.sin(a-b)];
  return [e1[0]<e2[0]?e1:e2,hand];   // the elbow always points backward, as in a real push
}
let wheelAngle=0,last=null;
function draw(svg,t,wa){
  const p=pose(t);
  const R=pt=>rot(pt,HIP,p.lean);
  const torso=[[58,28],[50,30],[42,58],[50,58]].map(R);
  const back=[[40,24],[58,28],[52,32]];   // the backrest is part of the chair, so it stays still
  const head=rot(rot([66,18],HIP,p.lean),R([57,29]),p.nod);
  const sh=R([55,31]);
  const [el,hd]=ik(sh,p.hand);
  const pts=a=>a.map(q=>q.map(v=>v.toFixed(2)).join(',')).join(' ');
  const mk=(deg,r)=>{const a=deg*Math.PI/180;return [WC[0]+WR*Math.cos(a),WC[1]+WR*Math.sin(a)];};
  const m1=mk(wa,0),m2=mk(wa+120,0),m3=mk(wa+240,0);
  svg.innerHTML=`<rect width="100" height="100" fill="${SAND}"/>
  <circle cx="42" cy="66" r="22" fill="none" stroke="${INK}" stroke-width="9"/>
  ${[m1,m2,m3].map(m=>`<circle cx="${m[0].toFixed(2)}" cy="${m[1].toFixed(2)}" r="1.6" fill="${SAND}"/>`).join('')}
  <circle cx="42" cy="66" r="7" fill="${BLUE}"/>
  <polygon points="44,54 72,54 72,60" fill="${BLUE}"/>
  <path d="M50 29.5 L46.5 55" stroke="${BLUE}" stroke-width="3" stroke-linecap="round"/>
  <polygon points="68,56 76,56 80,84" fill="${GOLD}"/>
  <polygon points="${pts(torso)}" fill="${INK}"/>
  <polygon points="${pts(back)}" fill="${GOLD}"/>
  <circle cx="${head[0].toFixed(2)}" cy="${head[1].toFixed(2)}" r="9" fill="${INK}"/>
  <path d="M${sh[0].toFixed(2)} ${sh[1].toFixed(2)} L${el[0].toFixed(2)} ${el[1].toFixed(2)} L${hd[0].toFixed(2)} ${hd[1].toFixed(2)}" fill="none" stroke="${INK}" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${hd[0].toFixed(2)}" cy="${hd[1].toFixed(2)}" r="3.4" fill="${p.onRim?GOLD:INK}"/>`;
}

const mark=document.querySelector('.brand .mark');
if(!mark||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
const PUSHES=3;let start=null,raf=0;
const STILL=mark.innerHTML;              // the original, non-animated logo
function rest(){mark.innerHTML=STILL;}
function frame(now){
  const s=now/1000;if(start===null){start=s;last=null;}
  const el=s-start;
  if(el>=PUSHES*PERIOD){rest();raf=0;return;}   // when the pushes end, show the still logo again
  const t=(el/PERIOD)%1;
  if(last!==null){wheelAngle+=(s-last)*(pose(t).onRim?230:120);}
  last=s;draw(mark,t,wheelAngle);raf=requestAnimationFrame(frame);
}
function play(){if(raf)return;start=null;raf=requestAnimationFrame(frame);}
play();
addEventListener('hashchange',play);
})();
