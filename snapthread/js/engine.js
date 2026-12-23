// Rendering, particles, ribbons and sound. No game rules live here.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export { THREE };

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const touch = matchMedia('(pointer:coarse)').matches;

export const canvas = document.getElementById('view');
export const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;

export const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xd0806a, 0.0068);
export const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);

// ---- light: low sun ahead of the player, cool fill from the sky
export const time = { value: 0 };
const SUN = V(-0.45, 0.62, -0.62).normalize();
export const sun = new THREE.DirectionalLight(0xffc48a, 3.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
scene.add(new THREE.HemisphereLight(0x8fa9e0, 0x6d4a55, 1.55));
const fill = new THREE.DirectionalLight(0x9db4ff, 0.75); fill.position.set(6, 8, 14); scene.add(fill);

const NOISE = `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}`;
const HORIZON = 'vec3(.90,.42,.25)';

const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: time },
  vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `varying vec3 d;uniform float t;${NOISE}
  void main(){vec3 n=normalize(d);float h=n.y;
   vec3 c=mix(${HORIZON},vec3(.62,.27,.38),smoothstep(-.02,.2,h));
   c=mix(c,vec3(.10,.13,.32),smoothstep(.12,.62,h));
   vec3 s=normalize(vec3(-.12,.10,-1.));float k=max(dot(n,s),0.);
   c+=vec3(1.,.55,.22)*pow(k,14.)*.6;
   c=mix(c,vec3(2.3,1.25,.55),smoothstep(.9925,.9935,k));
   vec2 u=n.xz/(abs(h)+.14);float f=smoothstep(.48,.85,fbm(u*vec2(.7,1.7)+t*.006));
   c=mix(c,mix(vec3(1.,.56,.45),vec3(.42,.27,.45),smoothstep(0.,.5,h)),f*.75*smoothstep(.0,.1,h)*(1.-smoothstep(.985,.992,k)));
   float st=step(.9975,hash(floor(n.xz*260.)))*smoothstep(.35,.7,h);c+=st*.7;
   gl_FragColor=vec4(c,1.);}` }));
scene.add(sky);

const sea = new THREE.Mesh(new THREE.PlaneGeometry(1300, 1300, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  fog: false, uniforms: { t: time },
  vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;uniform float t;${NOISE}
  void main(){vec2 p=w.xz*.028;float a=fbm(p+vec2(t*.02,t*.012));float b=fbm(p*1.7+a*1.6-t*.01);
   float l=fbm(p*1.7+a*1.6-t*.01+vec2(.10,.14));
   vec3 c=mix(vec3(.13,.10,.28),vec3(.78,.36,.34),smoothstep(.25,.72,b));
   c+=vec3(1.,.62,.34)*clamp((b-l)*3.2,0.,.8);
   float dist=length(w.xz-cameraPosition.xz);
   c=mix(c,${HORIZON},1.-exp(-dist*.0038));gl_FragColor=vec4(c,1.);}` }));
sea.position.y = -17; scene.add(sea);

// ---- materials
const rimPatch = s => {
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>',
    `float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.2);
     outgoingLight+=vec3(1.,.58,.36)*rim*.55;\n#include <opaque_fragment>`);
};
export function solid(opts = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.86, metalness: 0.04, ...opts });
  m.onBeforeCompile = rimPatch;
  return m;
}
export const glow = (hex, power = 2, opts = {}) =>
  new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(power), ...opts });

// Collects coloured shapes and bakes them into one mesh
export class Kit {
  constructor() { this.parts = []; }
  add(geo, hex, { p = [0, 0, 0], r = [0, 0, 0], s = 1, vary = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    const sc = Array.isArray(s) ? V(...s) : V(s, s, s);
    g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), sc));
    const n = g.attributes.position.count, c = new Float32Array(n * 3), base = new THREE.Color(hex);
    for (let i = 0; i < n; i += 3) {
      const k = 1 + (Math.random() - 0.5) * vary;
      for (let j = 0; j < 3; j++) c.set([base.r * k, base.g * k, base.b * k], (i + j) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    this.parts.push(g); return this;
  }
  raw(g) { this.parts.push(g); return this; }
  mesh(mat = solid(), cast = true) {
    const g = mergeGeometries(this.parts); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; return m;
  }
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
export const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
export const ring = (r, t, n = 24) => new THREE.TorusGeometry(r, t, 6, n);

// ---- ribbon: camera-facing strip (thread, scarf, blade trail)
export class Ribbon {
  constructor(n, mat) {
    this.n = n; this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 6);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    this.geo.setIndex(idx);
    mat.side = THREE.DoubleSide;
    this.mesh = new THREE.Mesh(this.geo, mat); this.mesh.frustumCulled = false; this.mesh.visible = false;
    scene.add(this.mesh);
  }
  set(points, width) {
    const d = V(), c = V(), s = V();
    for (let i = 0; i < this.n; i++) {
      const p = points[i], a = points[Math.max(0, i - 1)], b = points[Math.min(this.n - 1, i + 1)];
      d.subVectors(b, a); c.subVectors(camera.position, p); s.crossVectors(d, c);
      if (s.lengthSq() < 1e-9) s.set(1, 0, 0);
      s.normalize().multiplyScalar(typeof width === 'function' ? width(i / (this.n - 1)) : width);
      this.pos.set([p.x + s.x, p.y + s.y, p.z + s.z, p.x - s.x, p.y - s.y, p.z - s.z], i * 6);
    }
    this.geo.attributes.position.needsUpdate = true; this.mesh.visible = true;
  }
  hide() { this.mesh.visible = false; }
  dispose() { scene.remove(this.mesh); this.geo.dispose(); this.mesh.material.dispose(); }
}

// ---- particles
const PN = 900, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), ps = new Float32Array(PN), parts = [];
for (let i = 0; i < PN; i++) parts.push({ l: 0, m: 1, v: V(), s: 0, g: 0, d: 0 });
const pg = new THREE.BufferGeometry();
pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
pg.setAttribute('color', new THREE.BufferAttribute(pc, 3));
pg.setAttribute('size', new THREE.BufferAttribute(ps, 1));
const pm = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 } },
  vertexShader: `attribute float size;attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);
   gl_PointSize=size*h/-p.z;gl_Position=projectionMatrix*p;}`,
  fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.12,d));}' });
const points = new THREE.Points(pg, pm); points.frustumCulled = false; scene.add(points);
let pi = 0; const tc = new THREE.Color();
export function spark(p, hex, { n = 1, sp = 4, up = 0, s = 0.2, l = 0.5, g = 9, d = 2, pow = 2, spread = 0 } = {}) {
  tc.set(hex);
  for (let k = 0; k < n; k++) {
    const i = pi = (pi + 1) % PN, q = parts[i];
    pp[i * 3] = p.x + rand(-spread, spread); pp[i * 3 + 1] = p.y + rand(-spread, spread) * 0.5; pp[i * 3 + 2] = p.z + rand(-spread, spread);
    q.v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(sp * rand(0.3, 1)); q.v.y += up;
    q.l = q.m = l * rand(0.6, 1.2); q.s = s * rand(0.6, 1.3); q.g = g; q.d = d;
    pc[i * 3] = tc.r * pow; pc[i * 3 + 1] = tc.g * pow; pc[i * 3 + 2] = tc.b * pow;
  }
}
const rings = [];
for (let i = 0; i < 10; i++) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  m.visible = false; scene.add(m); rings.push({ m, t: 1, d: 1, r: 1 });
}
let ri = 0;
export function shock(p, r = 4, hex = 0xffb27a, d = 0.38, pow = 2.2) {
  const q = rings[ri = (ri + 1) % rings.length]; q.t = 0; q.d = d; q.r = r; q.pow = pow;
  q.c = new THREE.Color(hex); q.m.position.copy(p); q.m.position.y += 0.12; q.m.visible = true;
}
const flashLight = new THREE.PointLight(0xffa060, 0, 18, 1.6); scene.add(flashLight);
export function flash(p, hex, power = 60) { flashLight.position.copy(p); flashLight.position.y += 1.4; flashLight.color.set(hex); flashLight.intensity = power; }
export function fx(dt) {
  for (let i = 0; i < PN; i++) {
    const q = parts[i]; if (q.l <= 0) { ps[i] = 0; continue; }
    q.l -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(Math.max(0, 1 - q.d * dt));
    pp[i * 3] += q.v.x * dt; pp[i * 3 + 1] += q.v.y * dt; pp[i * 3 + 2] += q.v.z * dt;
    ps[i] = q.s * Math.max(0, q.l / q.m);
  }
  pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = pg.attributes.size.needsUpdate = true;
  for (const q of rings) if (q.m.visible) {
    q.t += dt / q.d; if (q.t >= 1) { q.m.visible = false; continue; }
    const e = 1 - (1 - q.t) ** 3; q.m.scale.setScalar(q.r * e + 0.01); q.m.material.color.copy(q.c).multiplyScalar(q.pow * (1 - q.t));
  }
  flashLight.intensity = damp(flashLight.intensity, 0, 9, dt);
}

// ---- post
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: touch ? 2 : 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.38, 0.5, 1.05);
// one bad pixel must never bloom across the whole screen
bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = min(max(texture2D( tDiffuse, vUv ), vec4(0.)), vec4(40.));');
composer.addPass(bloom);
export const grade = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, hurt: { value: 0 }, focus: { value: 0 }, kick: { value: 0 } },
  vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `varying vec2 u;uniform sampler2D tDiffuse;uniform float hurt,focus,kick;void main(){vec2 d=u-.5;float r=dot(d,d);
   vec2 o=d*(kick*.02+focus*.004);vec3 c=vec3(texture2D(tDiffuse,u+o).r,texture2D(tDiffuse,u).g,texture2D(tDiffuse,u-o).b);
   float g=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g)*vec3(.72,.78,1.08),focus*.45);
   c*=1.-r*(.75+focus*.8);c=mix(c,vec3(.75,.03,.05),hurt*smoothstep(.05,.5,r));gl_FragColor=vec4(c,1.);}` });
composer.addPass(grade); composer.addPass(new OutputPass());

let quality = 1;
export function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, touch ? 1.6 : 1.5) * quality;
  renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
  composer.setPixelRatio(dpr); composer.setSize(w, h);
  bloom.setSize(w * dpr * 0.5, h * dpr * 0.5);
  camera.aspect = w / h; pm.uniforms.h.value = h * dpr * 0.9; camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();
// steps the resolution down if this machine is struggling
let slow = 0, frames = 0;
export function watchSpeed(dt) {
  if (document.hidden || dt > 0.3) return;
  frames++; if (dt > 0.026) slow++;
  if (frames >= 90) { if (slow > 45 && quality > 0.55) { quality -= 0.15; resize(); } frames = slow = 0; }
}
export function draw(focus) {
  sun.target.position.copy(focus); sun.position.copy(focus).addScaledVector(SUN, 42);
  sky.position.copy(camera.position); sea.position.x = camera.position.x; sea.position.z = camera.position.z;
  composer.render();
}

// ---- sound: everything is synthesised, no audio files
let ac, master, music, sfxBus, noiseBuf; export let muted = false;
const SCALE = [146.8, 155.6, 196, 220, 261.6, 293.7, 311.1, 392, 440, 523.3];
export const sound = {
  mood: 0,
  start() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(comp);
    music = ac.createGain(); music.gain.value = 0.5; sfxBus = ac.createGain(); sfxBus.gain.value = 0.8;
    const dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(); dl.delayTime.value = 0.33; fb.gain.value = 0.42; wet.gain.value = 0.35;
    music.connect(master); music.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master); sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    let step = 0, next = ac.currentTime + 0.1, idx = 4;
    setInterval(() => {
      if (ac.state !== 'running') return;
      if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
      while (next < ac.currentTime + 0.25) {
        const m = sound.mood, s = step % 16, bar = Math.floor(step / 16);
        if (s === 0 && bar % 2 === 0) for (const f of bar % 4 ? [98, 146.8, 220] : [73.4, 146.8, 196]) pad(f, next, 5.6);
        if (Math.random() < (m ? 0.42 : 0.24) && s % 2 === 0) { idx = clamp(idx + Math.floor(rand(-2.4, 3)), 0, 9); pluck(SCALE[idx], next, 0.16); }
        if (m >= 1) { if ([0, 3, 6, 10, 12].includes(s)) drum(s === 0 ? 62 : 82, next, s === 0 ? 0.75 : 0.42); if (s % 4 === 2) tick(next, 0.06); }
        if (m >= 2) { if (s % 2 === 0) pluck([73.4, 73.4, 77.8, 98][bar % 4], next, 0.2, 'sawtooth'); if ([8, 14, 15].includes(s)) drum(120, next, 0.4); }
        next += (m >= 2 ? 0.118 : m ? 0.135 : 0.17); step++;
      }
    }, 90);
  },
  mute(v) { muted = v; if (master) master.gain.value = v ? 0 : 0.8; },
  pause(v) { if (ac) v ? ac.suspend() : ac.resume(); },
  play(name, k = 1) {
    if (!ac || muted) return; const t = ac.currentTime;
    if (name === 'throw') { hiss(t, 0.09, 3800, 0.16, 9000); tone(620, 1300, t, 0.09, 0.07); }
    else if (name === 'attach') { tone(880 * k, 860 * k, t, 0.35, 0.16, 'triangle'); tone(1320 * k, 1310 * k, t, 0.2, 0.06); }
    else if (name === 'snap') { hiss(t, 0.16, 900, 0.3, 5200); tone(240, 900, t, 0.14, 0.14, 'sawtooth'); }
    else if (name === 'slam') { drum(95, t, 1, sfxBus); hiss(t, 0.2, 1500, 0.55, 260); }
    else if (name === 'boom') { drum(60, t, 1.3, sfxBus); hiss(t, 0.7, 900, 0.8, 80); }
    else if (name === 'slash') hiss(t, 0.12, 2600 * k, 0.24, 7000 * k);
    else if (name === 'hit') { hiss(t, 0.07, 2600, 0.42, 900); drum(170, t, 0.35, sfxBus); }
    else if (name === 'clang') { for (const f of [1190, 1780, 2630]) tone(f, f * 0.99, t, 0.3, 0.07, 'square'); }
    else if (name === 'dash') hiss(t, 0.2, 700, 0.26, 2600);
    else if (name === 'zip') { hiss(t, 0.3, 700, 0.25, 6000); tone(200, 760, t, 0.26, 0.09, 'sawtooth'); }
    else if (name === 'hurt') { tone(210, 70, t, 0.28, 0.35, 'sawtooth'); drum(80, t, 0.7, sfxBus); }
    else if (name === 'fire') hiss(t, 0.5, 420, 0.32, 1500);
    else if (name === 'gate') { drum(50, t, 1, sfxBus); [0, 4, 5, 7].forEach((n, i) => pluck(SCALE[n], t + i * 0.09, 0.26, 'triangle', sfxBus)); }
    else if (name === 'heal') [5, 7, 9].forEach((n, i) => pluck(SCALE[n], t + i * 0.07, 0.2, 'triangle', sfxBus));
    else if (name === 'ult') { tone(70, 1100, t, 0.8, 0.2, 'sawtooth'); drum(45, t + 0.8, 1.4, sfxBus); }
    else if (name === 'roar') { tone(90, 38, t, 1.5, 0.5, 'sawtooth'); hiss(t, 1.3, 300, 0.5, 90); }
    else if (name === 'style') pluck(SCALE[clamp(k, 0, 9)] * 2, t, 0.15, 'triangle', sfxBus);
  } };
function env(t, d, v, out) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(out); return g; }
function tone(a, b, t, d, v, type = 'sine', out = sfxBus) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d); o.connect(env(t, d, v, out)); o.start(t); o.stop(t + d + 0.05); }
function hiss(t, d, f, v, f2, out = sfxBus) { const s = ac.createBufferSource(); s.buffer = noiseBuf; const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 0.9; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(b); b.connect(env(t, d, v, out)); s.start(t, Math.random() * 0.4); s.stop(t + d + 0.05); }
function drum(f, t, v, out = music) { tone(f * 2.1, f * 0.7, t, 0.34, v, 'sine', out); hiss(t, 0.05, 1200, v * 0.3, 400, out); }
function tick(t, v) { hiss(t, 0.04, 7000, v, 9000, music); }
function pluck(f, t, v, type = 'triangle', out = music) { tone(f, f * 0.998, t, 0.9, v, type, out); tone(f * 2, f * 2, t, 0.3, v * 0.35, 'sine', out); }
function pad(f, t, d) { const o = ac.createOscillator(), g = ac.createGain(), l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 520; o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = rand(-7, 7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 1.6); g.gain.linearRampToValueAtTime(0, t + d); o.connect(l); l.connect(g); g.connect(music); o.start(t); o.stop(t + d); }
