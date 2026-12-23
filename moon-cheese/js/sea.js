// A real (one-dimensional) sea. Water flows between columns, the moon's pull piles it up,
// and because the total amount is fixed, lifting it here drains it over there.
import { THREE, V, rand, clamp, lerp, smooth, scene, solid, Kit, U, NOISE, view, camera } from './core.js';
const DX = 0.25, G = 34;
export class Sea {
  constructor(L) {
    this.L = L; this.x0 = L.ground[0][0]; this.n = Math.round((L.ground.at(-1)[0] - this.x0) / DX) + 1; const n = this.n;
    this.b = new Float32Array(n); this.d = new Float32Array(n); this.u = new Float32Array(n + 1); this.phi = new Float32Array(n); this.t = 0; this.motion = 0;
    let j = 0; for (let i = 0; i < n; i++) { const x = this.x0 + i * DX; while (j < L.ground.length - 2 && x > L.ground[j + 1][0]) j++; const [a, ya] = L.ground[j], [c, yc] = L.ground[j + 1]; const q = clamp((x - a) / (c - a)); this.b[i] = lerp(ya, yc, q) + (Math.sin(x * 1.7) + Math.sin(x * 0.63 + 2)) * 0.07; }
    for (let i = 0; i < n; i++) { const x = this.x0 + i * DX; let lv = 0; for (const [a, c, h] of L.pools || []) if (x > a && x < c) lv = h; this.d[i] = Math.max(0, lv - this.b[i]); }
    this.build();
  }
  idx(x) { return clamp((x - this.x0) / DX, 0, this.n - 1.001); }
  at(arr, x) { const f = this.idx(x), i = f | 0; return lerp(arr[i], arr[i + 1], f - i); }
  ground(x) { return this.at(this.b, x); }
  depth(x) { return this.at(this.d, x); }
  surf(x) { const f = this.idx(x), i = f | 0, a = this.d[i] > 0.02, c = this.d[i + 1] > 0.02; const ha = this.b[i] + this.d[i], hc = this.b[i + 1] + this.d[i + 1]; return a && c ? lerp(ha, hc, f - i) : a ? ha : c ? hc : -99; }
  flow(x) { const f = this.idx(x), i = f | 0; return this.u[i + 1]; }
  push(x, v, w = 1.5) { for (let i = Math.max(1, (this.idx(x - w)) | 0); i < Math.min(this.n, this.idx(x + w)); i++) { const q = (this.x0 + i * DX - x) / w; this.u[i] += v * 2.2 * q * Math.exp(-q * q * 4); } }
  step(dt, moon, storm) {
    const { n, b, d, u, phi } = this; this.t += dt; const t = this.t;
    for (let i = 0; i < n; i++) { const x = this.x0 + i * DX, r = Math.abs(x - moon.x); phi[i] = -moon.A * Math.exp(-((r / 5) ** 2)) + moon.A * 0.46 * Math.exp(-(((r - 10.5) / 3.9) ** 2)); if (storm) phi[i] += storm * Math.sin(x * 0.42 - t * 1.9); }
    const h = dt / 3, drag = Math.exp(-1.5 * h); let mo = 0;
    for (let s = 0; s < 3; s++) {
      for (let i = 1; i < n; i++) { const ha = b[i - 1] + d[i - 1], hc = b[i] + d[i], bed = Math.max(b[i - 1], b[i]), dep = Math.max(ha, hc) - bed; if (dep < 0.015) { u[i] = 0; continue; } u[i] = clamp((u[i] - G * (hc + phi[i] - ha - phi[i - 1]) / DX * h) * drag, -26, 26); }
      for (let i = 1; i < n; i++) if (u[i]) u[i] += 0.16 * ((u[i - 1] || u[i]) + (u[i + 1] || u[i]) - 2 * u[i]);
      for (let i = 1; i < n; i++) { if (!u[i]) continue; const up = u[i] > 0 ? i - 1 : i, bed = Math.max(b[i - 1], b[i]), dep = Math.max(0, b[up] + d[up] - bed); let q = u[i] * dep * h / DX; const mx = d[up] * 0.45; q = clamp(q, -mx, mx); d[i - 1] -= q; d[i] += q; mo += Math.abs(q); }
    }
    this.motion = lerp(this.motion, clamp(mo / 9), 0.1);
  }
  // ---- meshes
  build() {
    this.g = new THREE.Group(); scene.add(this.g); const C = this.L.rock || [0x6f7890, 0x4e5878, 0x39405f], c1 = new THREE.Color(), pos = [], col = [];
    const zs = [2.2, 1, -0.8, -2.6, -5, -8, -12], step = 2, N = Math.floor((this.n - 1) / step); const H = zs.map((z, k) => { const a = []; for (let i = 0; i <= N; i++) { const y = this.b[i * step], bk = [0, 0, 0, 0.3, 0.85, 1.25, 1.5][k] * (this.b[i * step] > 8 ? 0.15 : 1); a.push(y + (k ? rand(-0.12, 0.12) : 0) - (y > -4 ? bk * (y + 5) * rand(0.8, 1) : 0) - (k > 3 && y > 8 ? rand(0, 3) : 0)); } return a; });
    const tri = (a, b, c, hex, v = 0.1) => { c1.set(hex).multiplyScalar(1 + rand(-v, v)); for (const p of [a, b, c]) { pos.push(...p); col.push(c1.r, c1.g, c1.b); } };
    for (let i = 0; i < N; i++) { const xa = this.x0 + i * step * DX, xb = xa + step * DX;
      for (let k = 0; k < zs.length - 1; k++) { const a = [xa, H[k][i], zs[k]], b = [xb, H[k][i + 1], zs[k]], c = [xa, H[k + 1][i], zs[k + 1]], d = [xb, H[k + 1][i + 1], zs[k + 1]], steep = Math.abs(H[k][i + 1] - H[k][i]) > 0.5, y = H[k][i], hex = steep ? C[1] : y > 0.9 ? (this.L.moss ?? 0x5f8a72) : y > -3 ? C[0] : 0xb9a582; tri(a, b, c, hex); tri(b, d, c, hex); }
      // cut face: layers of rock, like a slice of cake
      const ya = H[0][i], yb = H[0][i + 1], lay = [0, 0.35, 1.5, 3.4, 30]; for (let q = 0; q < 4; q++) { const hex = [y0(ya, this), C[1], C[2], 0x272c47][q]; tri([xa, ya - lay[q], 2.2], [xa, ya - lay[q + 1], 2.2], [xb, yb - lay[q], 2.2], hex, 0.05); tri([xb, yb - lay[q], 2.2], [xa, ya - lay[q + 1], 2.2], [xb, yb - lay[q + 1], 2.2], hex, 0.05); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, solid({ side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = true; this.g.add(m);
    // water surface
    this.wz = [2.2, 1.1, 0, -1.3, -3, -5.5, -9, -15, -25, -42, -75, -140, -228]; this.NX = 170; const R = this.wz.length, top = new THREE.BufferGeometry(); this.tp = new Float32Array((this.NX + 1) * R * 3); this.td = new Float32Array((this.NX + 1) * R); top.setAttribute('position', new THREE.BufferAttribute(this.tp, 3)); top.setAttribute('dep', new THREE.BufferAttribute(this.td, 1)); const ix = []; for (let r = 0; r < R - 1; r++) for (let i = 0; i < this.NX; i++) { const a = r * (this.NX + 1) + i, c = a + this.NX + 1; ix.push(a, a + 1, c, a + 1, c + 1, c); } top.setIndex(ix);
    const LIGHT = `uniform float t,moonK,glowK;uniform vec3 moon,glowX,deep,shal,hor,mid;${NOISE}`;
    this.top = new THREE.Mesh(top, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute float dep;varying vec3 w;varying float vd;void main(){w=position;vd=dep;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 w;varying float vd;${LIGHT}
      void main(){if(vd<.03)discard;vec3 g=normalize(cross(dFdx(w),dFdy(w)));if(g.y<0.)g=-g;float far=clamp(-w.z/110.,0.,1.);
       vec2 p=w.xz*vec2(1.1,2.1);float e=.12;float a=noise(p+vec2(t*.7,t*.4))+.5*noise(p*2.3-vec2(t*.9,0.));float bx=noise(p+vec2(e+t*.7,t*.4))+.5*noise((p+vec2(e,0.))*2.3-vec2(t*.9,0.));float bz=noise(p+vec2(t*.7,e+t*.4))+.5*noise((p+vec2(0.,e))*2.3-vec2(t*.9,0.));
       vec3 n=normalize(g+vec3(a-bx,0.,a-bz)/e*.17*(1.-far*.4));vec3 v=normalize(cameraPosition-w),l=normalize(moon-w),h=normalize(v+l);
       float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(mix(shal,deep,smoothstep(.2,3.,vd)),mix(hor,mid,.6)*mix(.5,.72,far),clamp(f*.7+far*.35,0.,.9));
       float dm=length(moon.xy-w.xy);c+=shal*max(dot(n,l),0.)*moonK*18./(12.+dm*dm*.35)*.8;
       float ft=smoothstep(.55,.93,g.y);vec3 l2=normalize(vec3(moon.x-w.x,moon.y+6.,min(-20.,w.z-40.)-w.z));float gl=pow(max(dot(reflect(-v,n),l2),0.),46.);c+=vec3(1.,.88,.62)*moonK*ft*(pow(max(dot(n,h),0.),160.)*1.6+gl*1.3);
       float foam=smoothstep(.45,.05,vd)*(.5+.5*noise(w.xz*3.+t));c=mix(c,vec3(.75,.9,.95)*(.35+.5*moonK),foam*.7);
       float gd=length(w.xz-glowX.xz);vec2 q=fract(w.xz*2.6)-.5;float pk=step(.72,hash(floor(w.xz*2.6)))*smoothstep(.32,.05,length(q))*(.5+.5*sin(t*3.+floor(w.x*2.6)*7.));c+=vec3(.15,.95,.85)*glowK*(exp(-gd*.42)*(.35+pk*1.6));
       gl_FragColor=vec4(c,mix(.86,1.,smoothstep(-2.,-6.,w.z)));}` })); this.top.frustumCulled = false; this.top.renderOrder = 1; this.g.add(this.top);
    // front pane, so you can see under the surface
    const fr = new THREE.BufferGeometry(); this.fp = new Float32Array((this.NX + 1) * 2 * 3); this.fd = new Float32Array((this.NX + 1) * 2 * 2); fr.setAttribute('position', new THREE.BufferAttribute(this.fp, 3)); fr.setAttribute('dep', new THREE.BufferAttribute(this.fd, 2)); const fi = []; for (let i = 0; i < this.NX; i++) { const a = i * 2; fi.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } fr.setIndex(fi);
    this.fr = new THREE.Mesh(fr, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec2 dep;varying vec3 w;varying vec2 vd;void main(){w=position;vd=dep;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 w;varying vec2 vd;${LIGHT}
      void main(){if(vd.y<.03)discard;float y=vd.x;float a=atan(w.x-moon.x,moon.y-w.y+3.);float ray=noise(vec2(a*26.,t*.25))*noise(vec2(a*61.+4.,t*.4));ray=smoothstep(.12,.55,ray)*exp(-y*.26)*exp(-pow(a*1.15,2.))*moonK;
       vec3 c=mix(shal,deep,smoothstep(0.,6.5,y));c+=vec3(.75,.85,.62)*ray*.3;c+=shal*exp(-abs(w.x-moon.x)*.22)*exp(-y*.35)*moonK*.28;
       float gd=length(w.xy-glowX.xy);vec2 pq=w.xy*2.2+vec2(sin(t*.4+w.y),t*.25);vec2 q=fract(pq)-.5;float hs=hash(floor(pq)+7.);float pk=step(.7,hs)*smoothstep(.22*hs,.02,length(q))*(.4+.6*sin(t*2.+hs*90.));c+=vec3(.15,.95,.85)*glowK*exp(-gd*.38)*(.3+pk*1.5);
       float line=smoothstep(.13,.02,y);c=mix(c,vec3(.8,.97,1.)*(.4+.75*moonK),line*.85);gl_FragColor=vec4(c,mix(.5,.84,smoothstep(0.,6.,y))+line*.2);}` })); this.fr.frustumCulled = false; this.fr.renderOrder = 3; this.g.add(this.fr);
  }
  // softened copy of the surface, used for the water behind the action
  back() { const n = this.n, a = this.bk ||= new Float32Array(n), c = this.bc ||= new Float32Array(n + 1), R = 9; for (let i = 0; i < n; i++) c[i + 1] = c[i] + (this.d[i] > 0.05 ? clamp(this.b[i] + this.d[i], -3, 6) : 0); for (let i = 0; i < n; i++) { const l = Math.max(0, i - R), r = Math.min(n, i + R + 1); a[i] = (c[r] - c[l]) / (r - l); } }
  sync() { this.back(); const cx = camera.position.x, NX = this.NX, half = view.w * 0.62 + 3, R = this.wz.length, t = U.t.value;
    for (let r = 0; r < R; r++) { const z = this.wz[r], k = 1 + Math.max(0, -z) / view.dist, bl = smooth(-9, -60, z), a = z > -3 ? 0 : 0.12 + 0.3 * bl;
      for (let i = 0; i <= NX; i++) { const x = cx + (i / NX * 2 - 1) * half * k, o = r * (NX + 1) + i, sx = clamp(x, this.x0, this.x0 + (this.n - 1) * DX), dp = this.depth(sx); let y = dp > 0.02 ? this.surf(sx) : this.ground(sx) - 0.1, dd = dp; if (z < -3) { y = lerp(this.at(this.bk, sx), 0, smooth(-3, -20, z)); dd = 3; } y += Math.sin(x * 0.5 + t * 1.3 + z * 0.7) * a * 0.5; this.tp[o * 3] = x; this.tp[o * 3 + 1] = y; this.tp[o * 3 + 2] = z; this.td[o] = dd; } }
    for (let i = 0; i <= NX; i++) { const x = cx + (i / NX * 2 - 1) * half, dp = this.depth(x), b = this.ground(x), s = dp > 0.02 ? this.surf(x) : b - 0.05; this.fp.set([x, s, 2.21, x, Math.min(s, b - 0.05), 2.21], i * 6); this.fd.set([0, dp, Math.max(0, s - b), dp], i * 4); }
    this.top.geometry.attributes.position.needsUpdate = this.top.geometry.attributes.dep.needsUpdate = this.fr.geometry.attributes.position.needsUpdate = this.fr.geometry.attributes.dep.needsUpdate = true; }
  dispose() { scene.remove(this.g); this.g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
}
const y0 = (y, s) => y > 0.9 ? (s.L.moss ?? 0x5f8a72) : 0xb9a582;
