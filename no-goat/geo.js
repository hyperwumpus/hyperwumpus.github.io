// Small modelling kit: chamfered boxes, turned legs, boards. Every part carries its own colour, roughness, metal, glow and texture layer.
import * as T from 'three';import {RoundedBoxGeometry} from './rbox.js';
const cc=new T.Color(),m4=new T.Matrix4(),e=new T.Euler(),q=new T.Quaternion(),v=new T.Vector3(),n3=new T.Matrix3(),one=new T.Vector3(1,1,1);
let seed=7;export const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;export const reseed=s=>seed=s;
export const M=(c,r=.7,l=0,m=0,g=0)=>({c,r,l,m,g});
const cache=new Map();
export class Geo{constructor(){this.p=[];this.n=[];this.c=[];this.m=[];this.bp=[];this.bn=[];this.st=[new T.Matrix4()]}
 push(x=0,y=0,z=0,ry=0,rx=0,rz=0,s=1){const t=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(s,s,s));this.st.push(this.st[this.st.length-1].clone().multiply(t));return this}
 pop(){this.st.pop();return this}
 add(g,mt,x=0,y=0,z=0,ry=0,rx=0,rz=0,long=1,jit=.07){m4.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz,'YXZ')),one).premultiply(this.st[this.st.length-1]);n3.getNormalMatrix(m4);const P=g.attributes.position,N=g.attributes.normal,I=g.index,k=1+(rnd()-.5)*jit*2;cc.set(mt.c).multiplyScalar(k);const o=[rnd()*7,rnd()*7,rnd()*7],a=v.clone(),L=I?I.count:P.count;
  for(let i=0;i<L;i++){const j=I?I.getX(i):i,px=P.getX(j),py=P.getY(j),pz=P.getZ(j),nx=N.getX(j),ny=N.getY(j),nz=N.getZ(j);a.set(px,py,pz).applyMatrix4(m4);this.p.push(a.x,a.y,a.z);a.set(nx,ny,nz).applyMatrix3(n3).normalize();this.n.push(a.x,a.y,a.z);this.c.push(cc.r,cc.g,cc.b);this.m.push(mt.r,mt.m,mt.g,mt.l);
   // texture space: the grain always runs along the longest side
   if(long===0){this.bp.push(py+o[0],px+o[1],pz+o[2]);this.bn.push(ny,nx,nz)}else if(long===2){this.bp.push(px+o[0],pz+o[1],py+o[2]);this.bn.push(nx,nz,ny)}else{this.bp.push(px+o[0],py+o[1],pz+o[2]);this.bn.push(nx,ny,nz)}}return this}
 box(w,h,d,mt,x=0,y=0,z=0,ry=0,rx=0,rz=0,ch){const r=Math.max(w,h,d)<.13&&ch===undefined?0:ch??Math.min(.012,Math.min(w,h,d)*.3),k=[w,h,d,r].map(a=>a.toFixed(3)).join();let g=cache.get(k);if(!g){g=r<=0?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,1,r);cache.set(k,g)}return this.add(g,mt,x,y,z,ry,rx,rz,w>=h&&w>=d?0:d>=h?2:1)}
 cyl(r0,r1,h,mt,x=0,y=0,z=0,ry=0,rx=0,rz=0,s=14){return this.add(new T.CylinderGeometry(r0,r1,h,s),mt,x,y,z,ry,rx,rz)}
 ball(r,mt,x=0,y=0,z=0,sx=1,sy=1,sz=1,s=12){return this.add(new T.SphereGeometry(r,s,Math.ceil(s*.7)).scale(sx,sy,sz),mt,x,y,z)}
 tor(R,r,mt,x=0,y=0,z=0,ry=0,rx=0,rz=0,arc=6.2832,s=20){return this.add(new T.TorusGeometry(R,r,8,s,arc),mt,x,y,z,ry,rx,rz)}
 lathe(pts,mt,x=0,y=0,z=0,s=14){const g=new T.LatheGeometry(pts.map(a=>new T.Vector2(a[0],a[1])),s);g.computeVertexNormals();return this.add(g,mt,x,y,z)}
 leg(h,r,mt,x,z,y=0){return this.lathe([[0,0],[r*.55,0],[r*.6,h*.05],[r*.5,h*.12],[r*.85,h*.32],[r*1.05,h*.46],[r*.62,h*.58],[r*.95,h*.64],[r*.6,h*.70],[r,h*.76],[r,h]],mt,x,y,z,10)}
 cloth(w,h,mt,x,y,z,ry=0,rx=0,rz=0,f=(u,v)=>0,nu=16,nv=12,th=.02){const g=new T.BoxGeometry(w,h,th,nu,nv,1),P=g.attributes.position;for(let i=0;i<P.count;i++)P.setZ(i,P.getZ(i)+f(P.getX(i)/w,P.getY(i)/h));g.computeVertexNormals();return this.add(g,mt,x,y,z,ry,rx,rz)}
 build(){const g=new T.BufferGeometry(),f=(a,k)=>new T.BufferAttribute(new Float32Array(a),k);g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('color',f(this.c,3));g.setAttribute('mt',f(this.m,4));g.setAttribute('bp',f(this.bp,3));g.setAttribute('bn',f(this.bn,3));g.computeBoundingSphere();return g}}
