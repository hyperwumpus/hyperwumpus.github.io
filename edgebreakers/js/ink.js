// The Edgebreakers look: two-tone paint, printed dots where light turns to shadow, a hard light from behind.
// Lighting is worked out here, so it costs the same on every device and never depends on the stage.
import * as THREE from 'three';
import { figMat } from '../../shared/arena/figure.js';
export const DOT = { value: 6 };
export function paint({ team = 0xffffff, shade = [.44, .36, .68], key = [1.06, 1.03, 1], rim = 0xffffff, rimK = .9, haze = 0xffffff, hazeK = 0, z0 = 4, z1 = 70, sink = 0, dots = 1, glow = 1 } = {}) {
  const m = figMat({ toon: true, team }), base = m.onBeforeCompile, u = m.userData.u; u.uGlow.value = glow;
  Object.assign(u, { uShade: { value: new THREE.Vector3(...shade) }, uKey: { value: new THREE.Vector3(...key) }, uRimC: { value: new THREE.Color(rim).multiplyScalar(rimK) }, uHaze: { value: new THREE.Color(haze) }, uHz: { value: new THREE.Vector4(hazeK, z0, z1, sink) }, uDot: DOT, uDots: { value: dots } });
  m.onBeforeCompile = s => {
    base(s); Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('uniform float uGlow,uCloak,uTime;', 'uniform float uGlow,uCloak,uTime,uDot,uDots;uniform vec3 uShade,uKey,uRimC,uHaze;uniform vec4 uHz;')
      .replace('#include <opaque_fragment>', `{ vec3 N=normalize(normal),V=normalize(vViewPosition),L=vec3(-.46,.72,.52),c0=diffuseColor.rgb;float k=dot(N,L);
        vec2 q=mat2(.8,-.6,.6,.8)*gl_FragCoord.xy/uDot;float h=length(fract(q)-.5),r=.74*smoothstep(.34,-.16,k);float lit=uDots>.5?smoothstep(r-.07,r+.07,h):smoothstep(.02,.1,k);if(k<-.2)lit=0.;
        vec3 c=mix(c0*uShade,c0*uKey,lit);c+=c0*.16*smoothstep(.86,.9,k);float sp=pow(max(dot(N,normalize(L+V)),0.),26.);c+=vec3(1.,.96,.86)*smoothstep(.42,.5,sp)*(vM.y*.75+.05);
        float f=1.-max(dot(N,V),0.);c+=uRimC*smoothstep(.52,.6,f)*clamp(dot(N,vec3(.78,.42,-.2))*1.5,0.,1.)*(.35+c0);
        if(uHz.w>0.)c*=mix(.34,1.,smoothstep(-uHz.w,.05,vOP.y));c=mix(c,uHaze,uHz.x*smoothstep(uHz.y,uHz.z,-vOP.z));
        outgoingLight=c+c0*vM.x*uGlow+uFlash*(.5+f*.6); }\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'eb-paint'; return m;
}
// A real silhouette on the floor: the same body, pressed flat.
export function shadowOf(fig) {
  const u = { uG: { value: 0 }, uX: { value: new THREE.Vector2(-99, 99) }, uA: { value: .5 } }, m = new THREE.MeshBasicMaterial({ color: 0x140a22, transparent: true, depthFunc: THREE.LessDepth, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uG;varying vec3 vW;').replace('#include <project_vertex>', 'vec4 wp=modelMatrix*vec4(transformed,1.);float hh=max(0.,wp.y-uG);vW=vec3(wp.x+hh*.30,hh,wp.z-hh*.34-.05);wp.xyz=vec3(vW.x,uG+.012,vW.z);vec4 mvPosition=viewMatrix*wp;gl_Position=projectionMatrix*mvPosition;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 uX;uniform float uA;varying vec3 vW;').replace('#include <opaque_fragment>', 'if(vW.x<uX.x||vW.x>uX.y||vW.z<-2.2)discard;diffuseColor.a=uA*clamp(1.-vW.y*.16,.25,1.);\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'eb-shadow';
  const k = new THREE.SkinnedMesh(fig.mesh.geometry, m); k.frustumCulled = false; k.renderOrder = 1; k.userData.u = u; fig.root.add(k); k.bind(fig.mesh.skeleton, fig.mesh.bindMatrix); return k;
}
