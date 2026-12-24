import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { ATLAS, ATLAS_SIZE } from './atlas.js'
import { C, CAST, DOORS } from './config.js'

const col = h => new THREE.Color(h)
const PAL = { teal: '#1f5a5c', tealD: '#153f43', cream: '#f0dcb4', plum: '#5b2f4d', plumD: '#3c1f38', mustard: '#d9a441', coral: '#d8674f', wood: '#9a5f3a', woodD: '#5f3724', night: '#171427' }

// many small boxes and cylinders become one mesh, so phones only draw a few things
class Batch {
  constructor() { this.g = [] }
  add(geo, x, y, z, c, ry = 0) { geo.rotateY(ry); geo.translate(x, y, z); const n = geo.attributes.position.count, k = col(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.deleteAttribute('uv'); this.g.push(geo.index ? geo.toNonIndexed() : geo); return this }
  box(x, y, z, w, h, d, c, ry) { return this.add(new THREE.BoxGeometry(w, h, d), x, y + h / 2, z, c, ry) }
  cyl(x, y, z, r, h, c, r2 = r, n = 10) { return this.add(new THREE.CylinderGeometry(r2, r, h, n), x, y + h / 2, z, c) }
  ball(x, y, z, r, c, d = 0) { return this.add(new THREE.IcosahedronGeometry(r, d), x, y, z, c) }
  mesh(mat, shadow = true) { const m = new THREE.Mesh(mergeGeometries(this.g), mat); m.castShadow = shadow; m.receiveShadow = true; return m }
}
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep) } return t }

const PROP = {
  vase: b => b.cyl(0, 0, 0, .13, .06, PAL.cream).cyl(0, .06, 0, .15, .3, '#3f8a8c', .25).cyl(0, .36, 0, .2, .16, '#3f8a8c', .1).cyl(0, .5, 0, .1, .07, PAL.mustard, .15).ball(.02, .72, 0, .17, PAL.coral).ball(-.12, .66, .05, .12, '#f1b19a'),
  lamp: b => b.cyl(0, 0, 0, .2, .06, PAL.mustard).cyl(0, .06, 0, .035, 1.05, PAL.mustard).cyl(0, 1.02, 0, .3, .36, '#ffe3a1', .18, 12),
  table: b => b.cyl(0, 0, 0, .28, .07, PAL.woodD).cyl(0, .06, 0, .07, .55, PAL.wood).cyl(0, .58, 0, .56, .08, '#b8764a', .56, 16).cyl(.18, .66, .08, .09, .12, PAL.cream).cyl(-.2, .66, -.1, .12, .03, PAL.cream),
  plant: b => { b.cyl(0, 0, 0, .2, .34, PAL.coral, .28); for (let i = 0; i < 6; i++) { const a = i * 1.05; b.ball(Math.cos(a) * .2, .55 + (i % 3) * .16, Math.sin(a) * .2, .2, i % 2 ? '#3f7d57' : '#55986a') } b.ball(0, 1, 0, .22, '#6bb07c') },
  chair: b => { b.box(0, .28, 0, .6, .16, .56, PAL.plum).box(0, .4, -.24, .6, .52, .12, '#74406a'); for (const [x, z] of [[-.24, -.2], [.24, -.2], [-.24, .2], [.24, .2]]) b.box(x, 0, z, .07, .3, .07, PAL.woodD) },
  stack: b => b.box(0, 0, 0, .8, .3, .5, '#8c5a3c').box(.04, .3, 0, .62, .26, .44, PAL.tealD, .2).box(-.03, .56, .02, .46, .2, .36, PAL.mustard, -.15),
}
const PCOL = { vase: ['#3f8a8c', PAL.coral], lamp: ['#ffe3a1', PAL.mustard], table: ['#b8764a', PAL.cream], plant: ['#55986a', PAL.coral], chair: ['#74406a', PAL.woodD], stack: ['#8c5a3c', PAL.mustard] }

const VS = `
attribute vec3 iPos; attribute vec4 iUv; attribute vec4 iSize; attribute vec4 iTint; attribute vec2 iFx;
varying vec2 vUv; varying vec4 vTint; varying vec2 vQ; varying vec2 vFx; uniform vec3 up;
void main(){ vec2 q=position.xy; q.x*=iSize.z; float s=sin(iSize.w),c=cos(iSize.w); vec2 p=vec2(q.x*iSize.x,q.y*iSize.y); p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);
 vec3 w=iPos+vec3(p.x,0.,0.)+up*p.y; vQ=vec2(position.x+.5,position.y); vUv=vec2(iUv.x+vQ.x*iUv.z,1.-(iUv.y+(1.-vQ.y)*iUv.w)); vTint=iTint; vFx=iFx; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`
const FS = `
uniform sampler2D map; varying vec2 vUv; varying vec4 vTint; varying vec2 vQ; varying vec2 vFx;
void main(){ vec4 t=texture2D(map,vUv); float mist=smoothstep(0.,.13,vQ.y); float a=t.a*vTint.a*mix(.12,1.,mist);
 if(a<.08) discard; vec3 c=t.rgb/max(t.a,.001)*1.0; c=t.rgb; c=mix(vec3(1.,.93,.78),c,mix(.45,1.,mist)); c*=vTint.rgb; float g=dot(c,vec3(.33)); c=mix(c,c*vec3(1.32,1.12,.62)+vec3(.13,.08,.0),vFx.x); c+=vec3(1.,.95,.8)*vFx.y;
 gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`
class Sprites {
  constructor(tex, max) {
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3])
    this.a = {}; for (const [k, n] of [['iPos', 3], ['iUv', 4], ['iSize', 4], ['iTint', 4], ['iFx', 2]]) { const b = new THREE.InstancedBufferAttribute(new Float32Array(max * n), n); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); this.a[k] = b }
    this.g = g; this.max = max; this.up = new THREE.Vector3(0, .9, -.43)
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: { map: { value: tex }, up: { value: this.up } }, transparent: true, side: THREE.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.list = []
  }
  begin() { this.list.length = 0 }
  put(cell, x, y, z, h, { flip = 1, tilt = 0, sx = 1, tint = [1, 1, 1], alpha = 1, gold = 0, flash = 0, dz = 0 } = {}) { if (this.list.length < this.max) this.list.push([cell, x, y, z, h, flip, tilt, sx, tint, alpha, gold, flash, z + dz]) }
  end() {
    this.list.sort((a, b) => a[12] - b[12]); const { iPos, iUv, iSize, iTint, iFx } = this.a
    this.list.forEach((s, i) => { const c = ATLAS[s[0]], w = s[4] * c[2] / c[3] * s[7]; iPos.setXYZ(i, s[1], s[2], s[3]); iUv.setXYZW(i, c[0] / ATLAS_SIZE, c[1] / ATLAS_SIZE, c[2] / ATLAS_SIZE, c[3] / ATLAS_SIZE); iSize.setXYZW(i, w, s[4], s[5], s[6]); iTint.setXYZW(i, ...s[8], s[9]); iFx.setXY(i, s[10], s[11]) })
    for (const k in this.a) this.a[k].needsUpdate = true; this.g.instanceCount = this.list.length
  }
}

export class View {
  constructor(canvas, tex) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); this.r.outputColorSpace = THREE.SRGBColorSpace
    this.r.toneMapping = THREE.NoToneMapping; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFSoftShadowMap; this.r.shadowMap.autoUpdate = false
    this.scene = new THREE.Scene(); this.scene.background = col(PAL.night); this.scene.fog = new THREE.Fog(PAL.night, 26, 50)
    this.cam = new THREE.PerspectiveCamera(38, 1, .5, 90); this.look = new THREE.Vector3(0, 0, 6); this.zoom = 1; this.shake = 0
    this.scene.add(new THREE.HemisphereLight('#ffe9cf', '#5a3d5e', 1.75)); const s = this.sun = new THREE.DirectionalLight('#ffd9a0', 2.3); s.position.set(-9, 18, 9); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); Object.assign(s.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 60 }); s.shadow.bias = -.0006; s.shadow.normalBias = .04; this.scene.add(s, s.target)
    this.solid = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })
    tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.anisotropy = 4
    this.sp = new Sprites(tex, 220); this.scene.add(this.sp.mesh)
    this.hero = new Sprites(tex, 6); this.hero.mesh.material.depthTest = false; this.hero.mesh.renderOrder = 9; this.scene.add(this.hero.mesh)
    // round shadows under everyone
    const st = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(20,8,24,.62)'); g.addColorStop(1, 'rgba(20,8,24,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
    this.sh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false }), 220); this.sh.frustumCulled = false; this.sh.renderOrder = 2; this.scene.add(this.sh)
    this.glowT = canvasTex(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64) })
    const ring = new THREE.Mesh(new THREE.RingGeometry(.52, .66, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: .95, depthWrite: false })); ring.renderOrder = 3; this.ring = ring; this.scene.add(ring); this.ring2 = new THREE.Mesh(ring.geometry, ring.material.clone()); this.ring2.material.color.set('#ff5a3c'); this.ring2.renderOrder = 3; this.scene.add(this.ring2); const hg = this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowT, color: '#ffdf9a', transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); hg.scale.set(2.7, 3.1, 1); hg.renderOrder = 8; this.scene.add(hg)
    // bits: broken pieces, bills and dust
    this.bits = []; this.bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({}), 260); this.bm.frustumCulled = false; this.bm.setColorAt(0, col('#fff')); this.scene.add(this.bm)
    const N = 260, pg = new THREE.BufferGeometry(); this.pp = new THREE.BufferAttribute(new Float32Array(N * 3), 3); this.pc = new THREE.BufferAttribute(new Float32Array(N * 3), 3); pg.setAttribute('position', this.pp); pg.setAttribute('color', this.pc)
    this.pts = new THREE.Points(pg, new THREE.PointsMaterial({ map: this.glowT, size: .5, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); this.pts.frustumCulled = false; this.pts.renderOrder = 6; this.scene.add(this.pts); this.parts = Array.from({ length: N }, () => ({ l: 0 })); this.pi = 0
    this.M = new THREE.Matrix4(); this.Q = new THREE.Quaternion(); this.E = new THREE.Euler(); this.V = new THREE.Vector3(); this.W = new THREE.Vector3(); this.rise = []
  }
  setMap(S) {
    if (this.lvl) { this.scene.remove(this.lvl); this.lvl.traverse(o => { o.geometry?.dispose(); if (o.material && o.material !== this.solid) { o.material.map?.dispose(); o.material.dispose() } }) }
    const L = this.lvl = new THREE.Group(); this.scene.add(L); this.bits.length = 0; this.rise.length = 0; for (const p of this.parts) p.l = 0
    const map = S.map, b = new Batch(), glow = []
    const plane = (x0, z0, x1, z1, tex, y = 0, c = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex, color: c })); m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; L.add(m); return m }
    const X = map.X
    const boards = (w, h, a, d) => canvasTex(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? a : d; c.fillRect(0, i * 32, 256, 32); c.fillStyle = 'rgba(40,15,20,.35)'; c.fillRect(0, i * 32, 256, 2); c.fillRect((i * 97) % 256, i * 32, 2, 32) } }, [w, h])
    plane(-X, 2, X, 14, canvasTex(256, 256, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e9cf9f' : '#c98663'; c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = 'rgba(70,30,30,.18)'; c.strokeRect(i * 64 + 1, j * 64 + 1, 62, 62) } }, [4.5, 3]))
    plane(-3.5, -20, 3.5, 2, boards(2, 6, '#8f5638', '#9c6040'))
    // hall carpet
    const carpet = canvasTex(256, 256, (c) => { c.fillStyle = PAL.plum; c.fillRect(0, 0, 256, 256); c.fillStyle = PAL.mustard; c.fillRect(8, 0, 9, 256); c.fillRect(239, 0, 9, 256); c.fillStyle = '#7b4468'; for (let i = 0; i < 2; i++) { c.save(); c.translate(128, 64 + i * 128); c.rotate(Math.PI / 4); c.fillRect(-36, -36, 72, 72); c.fillStyle = PAL.plum; c.fillRect(-22, -22, 44, 44); c.fillStyle = PAL.coral; c.fillRect(-9, -9, 18, 18); c.restore(); c.fillStyle = '#7b4468' } }, [1, 7])
    plane(-1.55, -20, 1.55, 1.6, carpet, .012); plane(-2.4, 5.2, 2.4, 13.6, canvasTex(256, 256, (c) => { c.fillStyle = PAL.tealD; c.fillRect(0, 0, 256, 256); c.strokeStyle = PAL.mustard; c.lineWidth = 7; c.strokeRect(14, 14, 228, 228); c.strokeStyle = '#3d8485'; c.lineWidth = 4; c.strokeRect(30, 30, 196, 196); c.fillStyle = '#2b6b6d'; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(128, 128, 88 - i * 17, 0, 7); c.fillStyle = i % 2 ? '#2b6b6d' : '#3d8485'; c.fill() } }), .012)
    const F = [['#6d8f86', '#769990'], ['#a86a55', '#b27560'], ['#77649a', '#816ea4'], ['#b58c4a', '#bf9753'], ['#5a7f9a', '#6389a4'], ['#9a5d74', '#a4677e'], ['#3f6f70', '#477879']]
    this.signs = map.rooms.map((r, i) => {
      plane(r.x0, r.z0, r.x1, r.z1, boards((r.x1 - r.x0) / 4, (r.z1 - r.z0) / 4, ...F[i])); const w = Math.min(4.6, r.x1 - r.x0 - 1.2), cx = (r.x0 + r.x1) / 2
      if (r.closed) { b.box(cx - 1, 0, r.z1 - 2, 1.2, .9, 1.2, '#a77a4b').box(cx + 1, 0, r.z1 - 3, 1, 1.2, 1, '#8d6238') }
      // beds and a bedside lamp along the back wall
      const n = r.id === 7 ? 4 : r.cap > 10 ? 2 : 2; for (let k = 0; k < n; k++) { const x = r.x0 + (r.x1 - r.x0) * (k + .5) / n, z = r.z0 + .75; if (r.id === 7 && Math.abs(x) < 1) continue; b.box(x, 0, z, 1.5, .3, 1, PAL.woodD).box(x, .3, z, 1.4, .16, .95, PAL.cream).box(x, .3, z + .22, 1.44, .2, .6, F[(i + 2) % 7][1]).box(x, .46, z - .3, .6, .12, .26, '#fff6e2').box(x, 0, z - .5, 1.6, .95, .1, PAL.wood) }
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.15).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(r.side ? r.door.x + r.side * 2.7 : -3.4, .03, r.side ? r.door.z : r.door.z - 1.3); m.renderOrder = 1; L.add(m); return { cv, t, r, n: -1 }
    })
    // walls: teal below, cream cap, low enough to see over
    for (const w of map.walls) { const x = (w.x0 + w.x1) / 2, z = (w.z0 + w.z1) / 2, W = w.x1 - w.x0, D = w.z1 - w.z0; b.box(x, 0, z, W, .16, D + .02, PAL.woodD).box(x, .14, z, W - .04, .66, D - .04, PAL.teal).box(x, .8, z, W + .06, .1, D + .06, PAL.cream) }
    for (const r of map.rooms) if (!r.closed) for (const s of [-1, 1]) { const x = r.side ? r.door.x : s * 1.6, z = r.side ? r.door.z + s * 1.45 : r.door.z; b.box(x, 0, z, .42, 1.25, .42, PAL.wood).box(x, 1.25, z, .5, .12, .5, PAL.mustard) }
    // front desk, bell, key rack
    b.box(-6.6, 0, 9.6, 3.4, .85, .9, PAL.wood).box(-6.6, .85, 9.6, 3.6, .1, 1.05, PAL.cream).box(-6.6, .2, 10.06, 2.9, .45, .04, PAL.mustard).cyl(-5.7, .95, 9.6, .13, .1, PAL.mustard, .05)
    for (const s of [-1, 1]) { b.box(s * 3, 0, 14, .6, 2.3, .6, PAL.wood).box(s * 3, 2.3, 14, .8, .2, .8, PAL.mustard); glow.push([s * 3, 2.75, 14.05, 1.6, '#ffcf7a']); b.ball(s * 3, 2.72, 14, .22, '#fff0c0', 1) }
    for (const p of map.props) if (p.k === 'lamp') glow.push([p.x, 1.2, p.z, 2.2, '#ffc46b', p])
    // street and the bus
    plane(-26, 14, 26, 32, canvasTex(8, 8, c => { c.fillStyle = '#3a3450'; c.fillRect(0, 0, 8, 8) }), -.03); b.box(0, -.03, 15, 52, .06, 1.6, '#6b6480'); for (let i = -4; i < 5; i++) b.box(i * 5, -.02, 20.5, 2.2, .03, .2, '#cdbb8e')
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = s * (12.5 + (i % 2) * 3), z = 10 - i * 11; b.cyl(x, 0, z, .3, 1.4, PAL.woodD).ball(x, 2.3, z, 1.5, '#2c4a4a').ball(x + .5, 3.2, z, 1.1, '#36595a') }
    plane(-40, -45, -X, 14, canvasTex(8, 8, c => { c.fillStyle = '#262a3d'; c.fillRect(0, 0, 8, 8) }), -.05); plane(X, -45, 40, 14, canvasTex(8, 8, c => { c.fillStyle = '#262a3d'; c.fillRect(0, 0, 8, 8) }), -.05); plane(-X, -45, X, -27, canvasTex(8, 8, c => { c.fillStyle = '#262a3d'; c.fillRect(0, 0, 8, 8) }), -.05)
    L.add(b.mesh(this.solid))
    const bb = new Batch(); bb.box(0, .45, 0, 8, 1.7, 2.3, PAL.cream).box(0, .45, 1.16, 8.05, .7, .05, PAL.teal).box(0, .45, -1.16, 8.05, .7, .05, PAL.teal).box(0, 2.15, 0, 7.6, .25, 2.1, PAL.mustard); for (let i = -3; i < 4; i++) bb.box(i * 1.05, 1.35, -1.17, .8, .6, .06, '#ffe6a6').box(i * 1.05, 1.35, 1.17, .8, .6, .06, '#ffe6a6'); for (const x of [-2.6, 2.6]) for (const z of [-1, 1]) bb.add(new THREE.CylinderGeometry(.5, .5, .3, 12).rotateX(Math.PI / 2), x, .5, z, '#241d2e')
    this.bus = bb.mesh(this.solid); this.bus.position.set(-30, 0, 18); L.add(this.bus); this.busT = -1
    this.props = map.props.map(p => { const q = new Batch(); PROP[p.k](q); const m = q.mesh(this.solid); m.position.set(p.x, 0, p.z); m.rotation.y = p.k === 'chair' ? (p.x % 6.6 < 0 === p.x > 0 ? 1.2 : -1.2) : 0; L.add(m); p.m = m; return p })
    this.glows = glow.map(([x, y, z, s, c, p]) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowT, color: c, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false })); m.scale.setScalar(s); m.position.set(x, y, z); m.renderOrder = 4; L.add(m); return { m, p } })
    // cash piles
    this.piles = map.rooms.map(r => { const q = new Batch(); for (let i = 0; i < 5; i++) q.box((i % 2) * .34 - .17, Math.floor(i / 2) * .14, ((i * 7) % 3) * .1 - .1, .32, .12, .56, i % 2 ? '#6fb56f' : '#86c77c', i * .3).box((i % 2) * .34 - .17, Math.floor(i / 2) * .14, ((i * 7) % 3) * .1 - .1, .33, .125, .14, PAL.cream, i * .3); const m = q.mesh(this.solid, false); m.position.set(r.pile.x, .02, r.pile.z); L.add(m); return m })
    // the two doors
    this.gates = [-2.33, 2.33].map(x => { const g = new THREE.Group(); g.position.set(x, 0, 2); const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.8), new THREE.MeshBasicMaterial({ map: t, transparent: true })); m.position.set(0, 2.05, .1); m.rotation.x = -.62; m.renderOrder = 7; g.add(m); const v = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 1.2), new THREE.MeshBasicMaterial({ transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false })); v.position.y = .6; v.renderOrder = 4; g.add(v); L.add(g); return { cv, t, v, m } })
    this.drawGates(S); this.r.shadowMap.needsUpdate = true; this.look.set(S.me.x, 0, S.me.z - 1.5)
  }
  drawGates(S) { S.doors.forEach((k, i) => { const d = DOORS[k], g = this.gates[i], c = g.cv.getContext('2d'); c.clearRect(0, 0, 512, 256); c.fillStyle = '#2a1830'; c.beginPath(); c.roundRect(6, 6, 500, 236, 34); c.fill(); c.fillStyle = d.color; c.beginPath(); c.roundRect(16, 16, 480, 92, 26); c.fill(); c.textAlign = 'center'; c.fillStyle = '#fff8e6'; c.font = '62px Caprasimo'; c.fillText(d.name, 256, 82, 460); c.font = '700 38px Figtree'; c.fillText(d.get, 256, 158, 470); c.fillStyle = '#ffb9a3'; c.fillText(d.cost, 256, 212, 470); g.t.needsUpdate = true; g.v.material.color.set(d.color); g.pop = 1 }) }
  puff(x, y, z, c, n = 6, v = 1.6, up = 1) { const k = col(c); for (let i = 0; i < n; i++) { const p = this.parts[this.pi = (this.pi + 1) % this.parts.length], a = Math.random() * 6.28, s = v * (.3 + Math.random()); Object.assign(p, { x, y, z, vx: Math.cos(a) * s, vy: up * (.4 + Math.random()), vz: Math.sin(a) * s, l: 1, d: 1.2 + Math.random(), c: k }) } }
  shatter(p, vx, vz) { p.m.visible = false; const cs = PCOL[p.k]; for (let i = 0; i < 11; i++) { if (this.bits.length > 250) this.bits.shift(); const s = .1 + Math.random() * .2; this.bits.push({ x: p.x, y: .3 + Math.random() * .6, z: p.z, vx: vx * .4 + (Math.random() - .5) * 5, vy: 2.5 + Math.random() * 4, vz: vz * .4 + (Math.random() - .5) * 5, r: Math.random() * 6, vr: (Math.random() - .5) * 14, s, l: 5, c: col(cs[i % 2]) }) } this.puff(p.x, .5, p.z, '#f0dcb4', 9, 2.4); this.shake = Math.min(.3, this.shake + .13); this.r.shadowMap.needsUpdate = true; for (const g of this.glows) if (g.p === p) g.m.visible = false }
  frame(S, dt, tm, opt = {}) {
    const me = S.me, sp = this.sp, he = this.hero; sp.begin(); he.begin(); let ns = 0
    const shadow = (x, z, s) => { if (ns < 220) { this.M.makeScale(s, 1, s * .8).setPosition(x, .02, z); this.sh.setMatrixAt(ns++, this.M) } }
    for (const g of S.guests) {
      if (g.st === 'gone') continue
      const c = CAST[g.type], v = Math.hypot(g.vx, g.vz), h = c.h * (g.vip ? 1.18 : 1), ro = g.st === 'room'
      g.fl = g.fl || 1; if (Math.abs(g.vx) > 2.2) g.dir = g.vx > 0 ? 1 : -1; g.fl += ((g.dir || 1) - g.fl) * Math.min(1, dt * 20)
      g.ph += dt * (3 + Math.min(v, 8) * 2.1); const float = g.type === 'astronaut' ? .35 + Math.sin(tm * 2 + g.id) * .12 : 0
      const hop = Math.abs(Math.sin(g.ph)) * Math.min(.17, v * .03), dance = g.type === 'disco' && v < 1.5 ? Math.sin(tm * 6 + g.id) * .14 : 0
      const lean = Math.max(-.42, Math.min(.42, -g.vx * .028)) + Math.sin(g.ph) * Math.min(.09, v * .02) + dance
      g.b = Math.max(0, (g.b ?? 1) - dt * 3.2); const warn = g.st !== 'room' && g.pat < .28 ? .5 + .5 * Math.sin(tm * 12) : 0
      const rv = g.line && g.line === S.rv
      sp.put(g.type, g.x, hop + float, g.z, h * (1 + g.b * .28), { flip: Math.abs(g.fl) < .15 ? .15 : g.fl, tilt: lean, tint: warn ? [1, 1 - warn * .5, 1 - warn * .5] : rv ? [1.05, .68, .66] : [1, 1, 1], alpha: g.age === 0 && g.st === 'stray' ? .8 : 1, gold: g.vip, flash: g.b * .1 })
      shadow(g.x, g.z, .95 * (ro ? .9 : 1))
    }
    const lead = (L, tint, flash) => { L.ph = (L.ph || 0) + dt * (3 + Math.hypot(L.vx, L.vz) * 2); L.fl = (L.fl || 1) + (L.face - (L.fl || 1)) * Math.min(1, dt * 14); const v = Math.hypot(L.vx, L.vz), y = .16 + Math.sin(tm * 3) * .05, tilt = Math.max(-.3, Math.min(.3, -L.vx * .03)) + Math.sin(L.ph) * .03, f = Math.abs(L.fl) < .15 ? .15 : L.fl; he.put('concierge', L.x, y, L.z, 1.62, { flip: f, tilt, tint, flash, dz: .2 }); const hy = 1.7 + Math.min(.2, v * .028) + Math.sin(tm * 4) * .03; he.put('hat', L.x - Math.sin(tilt) * 1.7 - L.vx * .016, y + hy * .9, L.z - hy * .43, .34, { flip: f, tilt: tilt * 1.6, tint, flash, dz: .9 + hy * .43 }); shadow(L.x, L.z, 1.15) }
    // a gold glow marks VIPs
    for (const g of S.guests) if (g.vip && g.st !== 'gone' && Math.random() < .06) this.puff(g.x, 1 + Math.random(), g.z, '#ffcb58', 1, .3, .5)
    if (!opt.hideLeader) lead(me, [1.12, 1.12, 1.12], 0)
    this.ring2.visible = !!S.rv; if (S.rv) this.ring2.position.set(S.rv.x, .034, S.rv.z); if (S.rv) lead(S.rv, [3.2, .62, .42], S.rv.mode === 'warn' ? .35 + .35 * Math.sin(tm * 30) : 0)
    for (let i = this.rise.length - 1; i >= 0; i--) { const q = this.rise[i]; q.t += dt; if (q.t > 1.7) { this.rise.splice(i, 1); continue } sp.put(q.type, q.x, q.t * q.t * 1.9, q.z, CAST[q.type].h * (1 - q.t * .18), { alpha: 1 - q.t / 1.7, flash: Math.min(.45, q.t * .6) }); if (Math.random() < .5) this.puff(q.x, .3 + q.t * q.t * 1.9, q.z, '#ffe7a8', 1, .5, 1.4) }
    sp.end(); he.end(); this.sh.count = ns; this.sh.instanceMatrix.needsUpdate = true
    this.halo.position.set(me.x, .95, me.z - .35); this.ring.visible = !opt.hideLeader; this.ring.position.set(me.x, .035, me.z); const rs = 1 + Math.sin(tm * 4) * .05; this.ring.scale.set(rs, 1, rs)
    // room signs, piles
    for (const s of this.signs) if (s.n !== s.r.guests.length) { s.n = s.r.guests.length; const c = s.cv.getContext('2d'); c.clearRect(0, 0, 256, 128); c.textAlign = 'center'; if (s.r.closed) { c.fillStyle = 'rgba(255,240,210,.8)'; c.font = '44px Caprasimo'; c.fillText('Closed', 128, 76) } else { const full = s.n >= s.r.cap; c.fillStyle = full ? 'rgba(216,103,79,.92)' : 'rgba(42,24,48,.72)'; c.beginPath(); c.roundRect(28, 20, 200, 88, 40); c.fill(); c.fillStyle = '#fff3d6'; c.font = '58px Caprasimo'; c.fillText(full ? 'Full' : s.n + '/' + s.r.cap, 128, 84) } s.t.needsUpdate = true }
    this.piles.forEach((m, i) => { const v = S.map.rooms[i].cash; m.visible = v >= .5; const s = Math.min(1.7, .55 + Math.sqrt(v) * .07); m.scale.setScalar(s); m.position.y = .02 + Math.abs(Math.sin(tm * 3)) * .06 })
    for (const g of this.gates) { g.pop = Math.max(0, (g.pop || 0) - dt * 2); g.m.scale.setScalar(1 + Math.sin(g.pop * 9) * g.pop * .15); const sh = opt.home ? 0 : me.z < 4.2 ? .0 : 1; g.op = (g.op ?? 1) + (sh - (g.op ?? 1)) * Math.min(1, dt * 7); g.m.material.opacity = g.op; g.m.visible = g.op > .02; g.v.material.opacity = .24 + Math.sin(tm * 3) * .06 }
    if (this.busT >= 0) { this.busT += dt; const t = this.busT; this.bus.position.x = t < 1 ? -30 + 30 * (1 - (1 - t) ** 3) : t < 2.6 ? 0 : 34 * Math.min(1, (t - 2.6) / 1.4) ** 2; if (t > 4) this.busT = -1 }
    // broken pieces
    let nb = 0; for (let i = this.bits.length - 1; i >= 0; i--) { const q = this.bits[i]; q.l -= dt; if (q.l <= 0) { this.bits.splice(i, 1); continue } q.vy -= 16 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt; if (q.y < q.s * .5) { q.y = q.s * .5; q.vy *= -.35; q.vx *= .7; q.vz *= .7; q.vr *= .6 } const s = q.s * Math.min(1, q.l); this.M.compose(this.V.set(q.x, q.y, q.z), this.Q.setFromEuler(this.E.set(q.r, q.r * .7, 0)), this.W.set(s, s * .6, s * 1.2)); this.bm.setMatrixAt(nb, this.M); this.bm.setColorAt(nb++, q.c) } this.bm.count = nb; this.bm.instanceMatrix.needsUpdate = true; this.bm.instanceColor.needsUpdate = true
    // tail dust shows when a swing is fast enough to hit things
    for (const g of me.g) { const v = Math.hypot(g.vx, g.vz); if (v > C.hitSpeed && Math.random() < .35) this.puff(g.x, .15, g.z, '#ffd9a0', 1, .5, .4) }
    this.parts.forEach((p, i) => { if (p.l > 0) { p.l -= dt * p.d; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= .97; p.vz *= .97; this.pp.setXYZ(i, p.x, p.y, p.z); const k = Math.max(0, p.l) * .8; this.pc.setXYZ(i, p.c.r * k, p.c.g * k, p.c.b * k) } else this.pp.setXYZ(i, 0, -50, 0) }); this.pp.needsUpdate = this.pc.needsUpdate = true
    // camera: further back as the mob grows
    const n = me.g.length, wantZ = opt.zoom || 1 + Math.min(.38, n / 110), k = 1 - Math.exp(-dt * 3.2); this.zoom += (wantZ - this.zoom) * k * .5
    const near = Math.max(0, 1 - Math.abs(me.z - 5) / 4.5), tx = (opt.x ?? me.x * (.82 - near * .5) + me.vx * .12 * (1 - near)), tz = (opt.z ?? me.z - 1 + me.vz * .16); this.look.x += (tx - this.look.x) * k; this.look.z += (tz - this.look.z) * k; this.shake *= Math.exp(-dt * 7)
    const asp = this.cam.aspect, d = this.zoom * (asp < .8 ? 23.5 : 18.5), sx = (Math.random() - .5) * this.shake, sz = (Math.random() - .5) * this.shake
    this.cam.position.set(this.look.x * .92 + sx, d * .84, this.look.z + d * .56 + sz); this.cam.lookAt(this.look.x + sx, 0, this.look.z + sz); this.sun.position.set(-9, 18, -6 + 9); this.sun.target.position.set(0, 0, -6)
    this.r.render(this.scene, this.cam)
  }
  busGo() { this.busT = 0 }
  moveOn(g) { this.rise.push({ type: g.type, x: g.x, z: g.z, t: 0 }) }
  toScreen(x, y, z) { this.V.set(x, y, z).project(this.cam); return [(this.V.x * .5 + .5) * innerWidth, (-this.V.y * .5 + .5) * innerHeight, this.V.z < 1] }
  size() { const w = innerWidth, h = innerHeight; this.r.setPixelRatio(Math.min(devicePixelRatio || 1, this.low ? 1.25 : 2)); this.r.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < .8 ? 42 : 36; this.cam.updateProjectionMatrix() }
}
