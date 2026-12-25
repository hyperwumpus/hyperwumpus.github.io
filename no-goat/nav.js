// Walls, doors, stairs, paths, and who can see what.
import {WALLS,SOLID,UP} from './set.js';
const cl=(v,a,b)=>v<a?a:v>b?b:v;export const R=.27,B={x0:-8.15,x1:8.15,z0:-3.3,z1:.42},LANE=-3.13;
export const doors={kitchen:{o:0},bath:{o:0},bedroom:{o:0},front:{o:0},back:{o:0}};// o = how open, 0..1
export const stairY=x=>UP*cl((x+3.8)/3.8,0,1),stepY=x=>x<=-3.8?0:x>=0?UP:UP*(Math.floor((x+3.8)/3.8*14)+1)/14;
const NB=SOLID.map(s=>s.n==='table'?{...s,b:[4.2,7.0,-2.02,-.55]}:s);
const hit=(b,r,x,z)=>x>b[0]-r&&x<b[1]+r&&z>b[2]-r&&z<b[3]+r;
// move a body, pushing it out of furniture and walls
export function move(e,dx,dz,r=R){if(e.st){e.x=cl(e.x+dx,-4.1,.40);e.z+=(LANE-e.z)*.25;if(e.x<-3.94){e.st=0;e.l=0}else if(e.x>.20){e.st=0;e.l=1}return}
 let x=cl(e.x+dx,B.x0,B.x1),Z0=e.fr?-9:B.z0,z=cl(e.z+dz,Z0,B.z1);e.wall=null;for(const s of SOLID){if(s.l!==e.l||s.n===e.ign)continue;const b=s.b;if(!hit(b,r,x,z))continue;const px=cl(x,b[0],b[1]),pz=cl(z,b[2],b[3]);let ax=x-px,az=z-pz,d=Math.hypot(ax,az);if(d>1e-5){if(d<r){x=px+ax/d*r;z=pz+az/d*r}}else{const q=[[x-b[0]+r,0],[b[1]-x+r,1],[z-b[2]+r,2],[b[3]-z+r,3]].sort((a,b)=>a[0]-b[0])[0];if(q[1]===0)x=b[0]-r;else if(q[1]===1)x=b[1]+r;else if(q[1]===2)z=b[2]-r;else z=b[3]+r}}
 for(const w of WALLS){if(w.l!==e.l||Math.abs(x-w.x)>=r+.07)continue;const a=w.gap[0]+.20,b=w.gap[1]>.6?9:w.gap[1]-.20;const inG=z>a-.02&&z<b+.02,shut=e.goat&&w.door&&doors[w.door].o<.45;if(inG&&!shut&&Math.abs(e.x-w.x)<r+.09)z=cl(z,a,b);else if(!inG||shut){x=w.x+(e.x<w.x?-1:1)*(r+.071);e.wall=w}}
 e.x=cl(x,B.x0,B.x1);e.z=cl(z,Z0,B.z1)}
// ---- waypoints
const N=[],S0=0,S1=1;N.push({x:-4.16,z:LANE,l:0},{x:.38,z:LANE,l:1});
const cross=(a,b,q,r)=>{// segment against box
 let t0=0,t1=1;const dx=b.x-a.x,dz=b.z-a.z;for(const[p,d,lo,hi]of[[a.x,dx,q[0]-r,q[1]+r],[a.z,dz,q[2]-r,q[3]+r]]){if(Math.abs(d)<1e-7){if(p<lo||p>hi)return null}else{let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return null}}return[t0,t1]};
const clear=(a,b)=>{if(a.l!==b.l)return false;for(const s of NB){if(s.l!==a.l||s.n===a.ign||s.n===b.ign)continue;const r=R-.03;if(hit(s.b,r,a.x,a.z)||hit(s.b,r,b.x,b.z)){if(cross(a,b,s.b,-.02))return false;continue}if(cross(a,b,s.b,r))return false}for(const w of WALLS){if(w.l!==a.l||(a.x-w.x)*(b.x-w.x)>=0)continue;for(const o of[-.37,0,.37]){const u=cl((w.x+o-a.x)/(b.x-a.x),0,1),z=a.z+(b.z-a.z)*u;if(z<w.gap[0]+.21||z>(w.gap[1]>.6?9:w.gap[1]-.21))return false}}return true};
for(const s of NB){const r=R+.07;for(const x of[s.b[0]-r,s.b[1]+r])for(const z of[s.b[2]-r,s.b[3]+r])if(x>B.x0&&x<B.x1&&z>B.z0&&z<B.z1&&!NB.some(q=>q.l===s.l&&hit(q.b,R-.02,x,z))&&!WALLS.some(w=>w.l===s.l&&Math.abs(w.x-x)<R+.07))N.push({x,z,l:s.l})}
for(const w of WALLS){const m=w.gap[1]>.6?-.75:(w.gap[0]+w.gap[1])/2;for(const s of[-1,1])N.push({x:w.x+s*.46,z:m,l:w.l})}
for(const l of[0,1])for(const x of[-7.4,-6.2,-4.2,-3,-.2,1.2,2.1,3.4,7.6])N.push({x,z:-.25,l});
const E=N.map((a,i)=>N.map((b,j)=>j).filter(j=>j!==i&&clear(a,N[j])).map(j=>[j,Math.hypot(a.x-N[j].x,a.z-N[j].z)]));E[S0].push([S1,5]);E[S1].push([S0,5]);
export function path(e,g){const n=N.length,D=new Float64Array(n+1).fill(1e9),P=new Int32Array(n+1).fill(-2),Q=new Uint8Array(n+1),s={x:e.x,z:e.z,l:e.l,ign:e.ign},t={x:g.x,z:g.z,l:g.l,ign:g.ign};if(!e.st&&clear(s,t))return[t];const te=N.map((a,j)=>clear(a,t)?Math.hypot(a.x-t.x,a.z-t.z):-1);if(e.st){D[S0]=(e.x+4.1)*1.27;D[S1]=(.4-e.x)*1.27;P[S0]=P[S1]=-1}else N.forEach((a,j)=>{if(clear(s,a)){D[j]=Math.hypot(a.x-s.x,a.z-s.z);P[j]=-1}});
 for(;;){let k=-1,m=1e8;for(let i=0;i<=n;i++)if(!Q[i]&&D[i]<m){m=D[i];k=i}if(k<0)return null;if(k===n)break;Q[k]=1;if(te[k]>=0&&m+te[k]<D[n]){D[n]=m+te[k];P[n]=k}for(const[j,w]of E[k])if(m+w<D[j]){D[j]=m+w;P[j]=k}}
 const o=[t];let k=P[n];while(k>=0){o.unshift(N[k]);k=P[k]}return o}
// walk along a path; returns true when it runs out
export function follow(e,sp,dt,r){const p=e.path;if(!p||!p.length){e.vx=e.vz=0;return true}const t=p[0];if(e.st){const up=t.l===1&&(t.x>.1||t===N[S1]),dir=up?1:-1,q=sp*.72;e.vx=dir*q;e.vz=0;move(e,dir*q*dt,0,r);if(!e.st&&(p[0]===N[S0]||p[0]===N[S1]))p.shift();return false}
 const n=p[1];if((t===N[S0]&&n===N[S1])||(t===N[S1]&&n===N[S0])){if(Math.hypot(t.x-e.x,t.z-e.z)<.16){p.shift();e.st=1;e.x=n===N[S1]?-3.86:.12;return false}}else if(t.l!==e.l){if(p.length>1){p.shift();return false}e.path=null;return false}
 const dx=t.x-e.x,dz=t.z-e.z,d=Math.hypot(dx,dz),s=Math.min(d,sp*dt);if(d<.05+(p.length>1?.10:0)){p.shift();if(!p.length){e.vx=e.vz=0;return true}return false}e.vx=dx/d*sp;e.vz=dz/d*sp;const ox=e.x,oz=e.z;move(e,dx/d*s,dz/d*s,r);if(Math.hypot(e.x-ox,e.z-oz)<s*.25){e.stuck=(e.stuck||0)+dt;if(e.stuck>.6){e.stuck=0;e.path=null}}else e.stuck=0;return false}
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),lev=e=>e.st?(e.x>-1.6?1:0):e.l;
// line of sight: 0 blocked, .5 tucked behind low furniture, 1 plain view
export function sight(a,b,high){const l=lev(a);if(l!==lev(b))return 0;for(const w of WALLS){if(w.l!==l||(a.x-w.x)*(b.x-w.x)>=0)continue;const z=a.z+(b.z-a.z)*(w.x-a.x)/(b.x-a.x);if(z<w.gap[0]||z>w.gap[1])return 0;if(w.door&&doors[w.door].o<.35)return 0}let q=1;for(const s of SOLID){if(s.l!==l||s.n===a.ign||s.n==='hole'||(s.n==='stairs'&&(a.st||b.st))||s.h<.5)continue;const c=cross(a,b,s.b,-.04);if(!c||c[1]-c[0]<.02)continue;if(s.h>1.2)return 0;const d=dist(a,b)*(1-c[1]);if(d<1.15&&!high)q=.5}return q}
export function ray(x,z,l,dx,dz,max){let t=max;for(const w of WALLS){if(w.l!==l||Math.abs(dx)<1e-6)continue;const u=(w.x-x)/dx;if(u<=0||u>=t)continue;const q=z+dz*u;if(q<w.gap[0]||q>w.gap[1]||(w.door&&doors[w.door].o<.35))t=u}for(const s of SOLID){if(s.l!==l||s.h<.5||s.n==='hole')continue;const c=cross({x,z},{x:x+dx*t,z:z+dz*t},s.b,0);if(c&&c[0]>.002)t=Math.min(t,c[0]*t+(s.h<1.2?.05:0))}if(dz>1e-6)t=Math.min(t,(.68-z)/dz);if(dz<-1e-6)t=Math.min(t,(-3.58-z)/dz);if(dx>1e-6)t=Math.min(t,(8.38-x)/dx);if(dx<-1e-6)t=Math.min(t,(-8.38-x)/dx);return Math.max(.05,t)}
export const nodes=N;
