// Rendering, particles and sound. No game rules live here.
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
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const touch = matchMedia('(pointer:coarse)').matches;

export const canvas = document.getElementById('view');
export const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
export const scene = new THREE.Scene(); scene.fog = new THREE.Fog(0x334466, 60, 190);
export const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 700);

// every uniform a shader might share
export const U = { t: { value: 0 }, moon: { value: V(0, 10, -1) }, moonK: { value: 1 }, glowX: { value: V(0, 0, 0) }, glowK: { value: 0 },
  top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, shal: { value: new THREE.Color() }, stars: { value: 1 }, storm: { value: 0 }, dawn: { value: 0 } };
export const NOISE = `float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}`;

const sky = new THREE.Mesh(new THREE.PlaneGeometry(1100, 520), new THREE.ShaderMaterial({ depthWrite: false, fog: false, uniforms: U,
  vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;uniform float t,moonK,stars,storm,dawn;uniform vec3 moon,top,mid,hor;${NOISE}
  void main(){vec2 p=vec2(w.x-cameraPosition.x,w.y);float h=clamp(p.y/105.,-.1,1.);
   vec3 c=mix(hor*.8,mid,smoothstep(-.02,.24,h));c=mix(c,top,smoothstep(.22,.95,h));
   vec2 m=(vec2(moon.x-cameraPosition.x,moon.y-cameraPosition.y))*7.05+vec2(0.,cameraPosition.y);float d=length(p-m);
   float cl=fbm(vec2(p.x*.011+t*.006,p.y*.034+3.));float cl2=fbm(vec2(p.x*.02-t*.004+9.,p.y*.05));
   float cm=smoothstep(.45,.85,cl+storm*.22);vec3 lit=mix(mid*1.15,vec3(.95,.82,.62),exp(-d*.022)*moonK*.6);
   c=mix(c,mix(mix(top,mid,.6)*.75,lit,smoothstep(.3,.8,cl2)),cm*(.55+storm*.35)*smoothstep(-.02,.12,h));
   c+=vec3(1.,.88,.62)*(exp(-d*.045)*.36+exp(-d*.013)*.08)*moonK;
   vec2 g=floor(p*1.1);float s=hash(g);vec2 f=fract(p*1.1)-.5;float tw=.6+.4*sin(t*2.+s*90.);
   c+=step(.985,s)*smoothstep(.34,.0,length(f))*tw*stars*(1.-cm)*smoothstep(.02,.35,h)*vec3(.9,.95,1.)*1.3;
   float band=exp(-pow((p.y-62.-p.x*.22)/24.,2.));c+=band*fbm(p*.05)*stars*.16*vec3(.6,.65,1.);
   c=mix(c,mix(vec3(1.5,.75,.42),vec3(.55,.5,.75),smoothstep(-.02,.6,h)),dawn*.85);
   gl_FragColor=vec4(c,1.);}` }));
sky.position.z = -230; sky.position.y = 100; sky.renderOrder = -10; scene.add(sky);

// ---- light comes from the moon itself, wherever the player puts it
export const hemi = new THREE.HemisphereLight(0x7f9be0, 0x2a2440, 1.1); scene.add(hemi);
export const moonLight = new THREE.SpotLight(0xffe2a8, 90, 80, 1.15, 0.8, 0.75); moonLight.castShadow = true; moonLight.shadow.mapSize.set(1024, 1024); moonLight.shadow.bias = -0.0015; moonLight.shadow.normalBias = 0.05; moonLight.shadow.camera.near = 1; moonLight.shadow.radius = 3; scene.add(moonLight, moonLight.target);
export const front = new THREE.DirectionalLight(0xb9ccff, 0.55); front.position.set(-3, 6, 20); scene.add(front);
export const lamp = new THREE.PointLight(0xffb35c, 0, 16, 1.6); scene.add(lamp);

export function solid(o = {}) { return new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.82, metalness: 0.02, ...o }); }
export const glow = (hex, p = 1.6, o = {}) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(p), fog: false, ...o });
export class Kit {
  constructor() { this.parts = []; }
  add(geo, hex, { p = [0, 0, 0], r = [0, 0, 0], s = 1, vary = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    g.applyMatrix4(new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s)));
    const n = g.attributes.position.count, c = new Float32Array(n * 3), b = new THREE.Color(hex);
    for (let i = 0; i < n; i += 3) { const k = 1 + (Math.random() - 0.5) * vary; for (let j = 0; j < 3; j++) c.set([b.r * k, b.g * k, b.b * k], (i + j) * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); this.parts.push(g); return this; }
  mesh(mat = solid(), smoothN = false) { const g = mergeGeometries(this.parts); if (!smoothN) g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
}
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), ball = (r, d = 2) => new THREE.IcosahedronGeometry(r, d), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), ring = (r, t, n = 24, a) => new THREE.TorusGeometry(r, t, 8, n, a), orb = r => new THREE.SphereGeometry(r, 20, 14);

// ---- particles (additive sparkles and soft spray)
const PN = 700, pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3), ps = new Float32Array(PN), parts = Array.from({ length: PN }, () => ({ l: 0, m: 1, v: V(), s: 0, g: 0, d: 0 }));
const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3)); pg.setAttribute('size', new THREE.BufferAttribute(ps, 1));
const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 700 } },
  vertexShader: 'attribute float size;attribute vec3 color;varying vec3 c;uniform float h;void main(){c=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_PointSize=size*h/-p.z;gl_Position=projectionMatrix*p;}',
  fragmentShader: 'varying vec3 c;void main(){gl_FragColor=vec4(c,smoothstep(.5,.1,length(gl_PointCoord-.5)));}' });
const pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.renderOrder = 6; scene.add(pts);
let pi = 0; const tc = new THREE.Color();
export function spark(x, y, z, hex, { n = 1, sp = 3, up = 0, s = 0.25, l = 0.7, g = 9, d = 1, pow = 1.2, w = 0 } = {}) { tc.set(hex);
  for (let k = 0; k < n; k++) { const i = pi = (pi + 1) % PN, q = parts[i]; pp.set([x + rand(-w, w), y + rand(-w, w) * 0.4, z + rand(-0.6, 0.6)], i * 3); q.v.set(rand(-1, 1), rand(-1, 1), rand(-0.5, 0.5)).normalize().multiplyScalar(sp * rand(0.3, 1)); q.v.y += up * rand(0.5, 1); q.l = q.m = l * rand(0.6, 1.3); q.s = s * rand(0.5, 1.4); q.g = g; q.d = d; pc.set([tc.r * pow, tc.g * pow, tc.b * pow], i * 3); } }
export function fx(dt) { for (let i = 0; i < PN; i++) { const q = parts[i]; if (q.l <= 0) { ps[i] = 0; continue; } q.l -= dt; q.v.y -= q.g * dt; q.v.multiplyScalar(Math.max(0, 1 - q.d * dt)); pp[i * 3] += q.v.x * dt; pp[i * 3 + 1] += q.v.y * dt; pp[i * 3 + 2] += q.v.z * dt; ps[i] = q.s * Math.min(1, q.l / q.m * 1.6); } pg.attributes.position.needsUpdate = pg.attributes.color.needsUpdate = pg.attributes.size.needsUpdate = true; }

// ---- post
const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: touch ? 2 : 4 }), composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.7, 0.92);
bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = min(max(texture2D( tDiffuse, vUv ), vec4(0.)), vec4(30.));'); composer.addPass(bloom);
export const grade = new ShaderPass({ uniforms: { tDiffuse: { value: null }, fade: { value: 0 }, flash: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: 'varying vec2 u;uniform sampler2D tDiffuse;uniform float fade,flash;void main(){vec2 d=u-.5;vec3 c=texture2D(tDiffuse,u).rgb;c*=1.-dot(d,d)*.75;c+=flash*vec3(.7,.75,1.);c*=1.-fade;gl_FragColor=vec4(c,1.);}' });
composer.addPass(grade); composer.addPass(new OutputPass());
let quality = 1; export const view = { h: 22, w: 30, dist: 38 };
export function resize() { const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, 1.6) * quality; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); composer.setPixelRatio(dpr); composer.setSize(w, h); bloom.setSize(w * dpr * 0.5, h * dpr * 0.5);
  camera.aspect = w / h; view.h = Math.max(21.5, 18.5 / camera.aspect); view.w = view.h * camera.aspect; view.dist = view.h / 2 / Math.tan(camera.fov * Math.PI / 360); pm.uniforms.h.value = h * dpr * 1.7; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
let slow = 0, frames = 0; export function watchSpeed(dt) { if (document.hidden || dt > 0.3) return; frames++; if (dt > 0.026) slow++; if (frames >= 90) { if (slow > 45 && quality > 0.55) { quality -= 0.15; resize(); } frames = slow = 0; } }
export function draw() { sky.position.x = camera.position.x; composer.render(); }

// ---- sound: a small music box, the sea, and squeaks. All synthesised.
let ac, master, music, sfx, wet, seaF, seaG, nb; export let muted = false;
const SC = { calm: [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880], sad: [220, 261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784] };
const BASS = { calm: [130.8, 110, 87.3, 98], sad: [110, 87.3, 130.8, 82.4] };
export const sound = { mood: 'calm', busy: 0, quiet: 0,
  start() { if (ac) { ac.resume(); return; } try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const co = ac.createDynamicsCompressor(); co.connect(ac.destination); master = ac.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(co); music = ac.createGain(); music.gain.value = 0.5; sfx = ac.createGain(); sfx.gain.value = 0.75; music.connect(master); sfx.connect(master);
    const dl = ac.createDelay(1), fb = ac.createGain(); wet = ac.createGain(); dl.delayTime.value = 0.37; fb.gain.value = 0.45; wet.gain.value = 0.4; music.connect(dl); sfx.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = nb.getChannelData(0); let br = 0; for (let i = 0; i < d.length; i++) { br = (br + 0.03 * (Math.random() * 2 - 1)) / 1.03; d[i] = br * 6 + (Math.random() * 2 - 1) * 0.15; }
    const s = ac.createBufferSource(); s.buffer = nb; s.loop = true; seaF = ac.createBiquadFilter(); seaF.type = 'lowpass'; seaF.frequency.value = 420; seaG = ac.createGain(); seaG.gain.value = 0.12; s.connect(seaF); seaF.connect(seaG); seaG.connect(master); s.start();
    let step = 0, next = ac.currentTime + 0.2, i = 4; setInterval(() => { if (ac.state !== 'running') return; if (next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
      while (next < ac.currentTime + 0.25) { const m = sound.mood, b = Math.floor(step / 6), s6 = step % 6, bar = b % 8, beat = sound.busy ? 0.16 : 0.27;
        if (!sound.quiet) { if (s6 === 0) tone(BASS[m][b % 4], next, 1.5, 0.15, 'sine', music); if (s6 === 2 || s6 === 4) tone(BASS[m][b % 4] * (s6 === 2 ? 2 : 3), next, 0.8, 0.05, 'triangle', music);
          const pat = [1, 0, 0.45, 0.75, 0.3, 0.5][s6]; if (Math.random() < pat * (bar === 7 ? 0.4 : 0.8)) { i = clamp(i + Math.round(rand(-2.3, 2.3)), 0, 9); box1(SC[m][i] * 2, next, 0.13); }
          if (sound.busy) { if (s6 % 3 === 0) thud(70, next, 0.5, music); if (s6 === 5) thud(110, next, 0.25, music); } } next += beat; step++; } }, 90); },
  mute(v) { muted = v; if (master) master.gain.value = v ? 0 : 0.85; }, pause(v) { if (ac) v ? ac.suspend() : ac.resume(); },
  sea(motion) { if (!ac) return; const t = ac.currentTime; seaF.frequency.setTargetAtTime(330 + motion * 900, t, 0.12); seaG.gain.setTargetAtTime(0.09 + motion * 0.2, t, 0.12); },
  play(n, k = 1) { if (!ac || muted) return; const t = ac.currentTime;
    if (n === 'squeak') for (let j = 0; j < k; j++) slide(rand(1300, 1700), rand(1900, 2500), t + j * 0.13, 0.08, 0.09, 'triangle'); else if (n === 'sad') { slide(1500, 900, t, 0.3, 0.08, 'triangle'); }
    else if (n === 'star') [5, 7, 9].forEach((j, q) => box1(SC.calm[j] * 2, t + q * 0.08, 0.2, sfx)); else if (n === 'bell') { for (const [f, v] of [[620, 0.2], [1240, 0.1], [1865, 0.08]]) tone(f, t, 2, v, 'sine', sfx); }
    else if (n === 'splash') hiss(t, 0.4 * k, 1400, 0.3 * k, 300); else if (n === 'clink') { tone(2300, t, 0.25, 0.12, 'sine', sfx); tone(3500, t, 0.18, 0.07, 'sine', sfx); } else if (n === 'crack') { hiss(t, 0.12, 4200, 0.5, 1200); tone(1900, t, 0.3, 0.16, 'triangle', sfx); }
    else if (n === 'break') { for (let j = 0; j < 6; j++) tone(rand(1500, 4200), t + j * 0.045, 0.3, 0.1, 'triangle', sfx); hiss(t, 0.4, 3000, 0.5, 600); } else if (n === 'open') [2, 4, 6, 8].forEach((j, q) => box1(SC.calm[j], t + q * 0.07, 0.22, sfx));
    else if (n === 'whale') { slide(140, 260, t, 1.1, 0.35, 'sine'); slide(260, 110, t + 1.05, 1.6, 0.35, 'sine'); } else if (n === 'roar') { slide(95, 40, t, 1.4, 0.5, 'sawtooth'); hiss(t, 1.2, 300, 0.5, 80); } else if (n === 'thunder') { hiss(t, 1.8, 260, 0.8, 50); thud(45, t, 0.9, sfx); }
    else if (n === 'bite') { hiss(t, 0.09, 2600, 0.7, 700); thud(160, t, 0.4, sfx); } else if (n === 'lamp') { [0, 4, 7].forEach((j, q) => tone(SC.calm[j], t + q * 0.12, 2.2, 0.13, 'sine', sfx)); } else if (n === 'ui') box1(1046, t, 0.12, sfx); } };
function env(t, d, v, o) { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); g.connect(o); return g; }
function tone(f, t, d, v, type, o) { const s = ac.createOscillator(); s.type = type; s.frequency.value = f; s.connect(env(t, d, v, o)); s.start(t); s.stop(t + d + 0.05); }
function slide(a, b, t, d, v, type) { const s = ac.createOscillator(); s.type = type; s.frequency.setValueAtTime(a, t); s.frequency.exponentialRampToValueAtTime(b, t + d); s.connect(env(t, d, v, sfx)); s.start(t); s.stop(t + d + 0.05); }
function box1(f, t, v, o = music) { tone(f, t, 1.5, v, 'sine', o); tone(f * 3.01, t, 0.35, v * 0.3, 'sine', o); tone(f * 5.4, t, 0.1, v * 0.15, 'sine', o); }
function thud(f, t, v, o) { const s = ac.createOscillator(); s.frequency.setValueAtTime(f * 2, t); s.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.3); s.connect(env(t, 0.35, v, o)); s.start(t); s.stop(t + 0.4); }
function hiss(t, d, f, v, f2) { const s = ac.createBufferSource(); s.buffer = nb; const b = ac.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 0.8; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(b); b.connect(env(t, d, v * 2, sfx)); s.start(t, Math.random()); s.stop(t + d + 0.05); }
