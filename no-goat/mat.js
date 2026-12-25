// One physically based material for everything: colour, roughness, metal, glow and a texture layer live on the vertices.
import * as T from 'three';
export const U={wet:{value:0},frost:{value:0}};
let arr=null;const ready=[];
export function loadDetail(url){return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{const N=i.width,n=i.height/N,c=document.createElement('canvas');c.width=N;c.height=i.height;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(i,0,0);const d=new T.DataArrayTexture(new Uint8Array(g.getImageData(0,0,N,i.height).data.buffer),N,N,n);d.wrapS=d.wrapT=T.RepeatWrapping;d.minFilter=T.LinearMipmapLinearFilter;d.magFilter=T.LinearFilter;d.generateMipmaps=true;d.anisotropy=8;d.needsUpdate=true;arr=d;tex.value=d;ok(d)};i.onerror=no;i.src=url})}
const tex={value:null};
// scale of each texture layer, in repeats per metre, and strength of its relief
const SC='const float LS[8]=float[8](1.1,3.2,1.0,1.6,1.9,2.6,3.,2.6);const float LN[8]=float[8](.75,.5,.55,.5,.04,.85,.8,.35);';
export function pbr(o={}){const m=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,side:o.side??T.FrontSide,transparent:!!o.transparent,envMapIntensity:o.env??1});const u={uGlow:{value:o.glow??1},uSnow:{value:o.snow??0},uCut:{value:o.cut??0},uTint:{value:new T.Color(1,1,1)},uSss:{value:o.sss??0}};m.userData.u=u;
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,u,{uDet:tex,uFrost:U.frost});
  s.vertexShader='attribute vec4 mt;varying vec4 vMt;flat varying int vLay;varying vec3 vOP,vON,vWN2,vWP2;attribute vec3 bp,bn;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvMt=mt;vLay=int(mt.w+.5);
vOP=bp;vON=bn;`).replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
{vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vWP2=(modelMatrix*q).xyz;vWN2=normalize(mat3(modelMatrix)*objectNormal);
#ifdef USE_INSTANCING
vWN2=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*objectNormal);
#endif
}`);
  s.fragmentShader=`precision highp sampler2DArray;uniform sampler2DArray uDet;uniform float uGlow,uSnow,uCut,uFrost,uSss;uniform vec3 uTint;varying vec4 vMt;flat varying int vLay;varying vec3 vOP,vON,vWN2,vWP2;${SC}
vec3 gDet;vec3 gDn;float gSn;
void tri(){vec3 w=pow(abs(vON),vec3(5.));w/=w.x+w.y+w.z+1e-5;float k=LS[vLay],L=float(vLay);vec3 p=vOP*k;vec3 a=texture(uDet,vec3(p.zy,L)).rgb,b=texture(uDet,vec3(p.xz,L)).rgb,c=texture(uDet,vec3(p.xy,L)).rgb;gDet=vec3(a.b*w.x+b.b*w.y+c.b*w.z);vec2 na=a.rg*2.-1.,nb=b.rg*2.-1.,nc=c.rg*2.-1.;gDn=(vec3(0.,na.y,na.x)*w.x+vec3(nb.x,0.,nb.y)*w.y+vec3(nc.x,nc.y,0.)*w.z)*LN[vLay];}
float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
`+s.fragmentShader
   .replace('#include <color_fragment>',`#include <color_fragment>\ntri();if(uCut>0.&&hs(floor(gl_FragCoord.xy))<uCut*1.02)discard;diffuseColor.rgb*=mix(1.,gDet.x*1.18,vLay==4?.10:.85)*uTint;gSn=0.;if(uSnow>0.){float n=ns(vWP2.xz*3.)+.5*ns(vWP2.xz*11.);gSn=smoothstep(.55,.8,vWN2.y*uSnow+n*.16-.02);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.95),gSn);}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(mix(vMt.x+(gDet.x-.8)*(vLay==4?.05:.25),.9,gSn),.05,1.);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMt.y*(1.-gSn);')
   .replace('#include <normal_fragment_maps>','{vec3 d=gDn*(1.-gSn*.8);\n#ifndef USE_SKINNING\nnormal=normalize(normal+(viewMatrix*vec4(d,0.)).xyz*.9);\n#else\nnormal=normalize(normal+(viewMatrix*vec4(d,0.)).xyz*.55);\n#endif\n}')
   .replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*vMt.z*6.*uGlow;if(uSss>0.){float f=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.5);totalEmissiveRadiance+=diffuseColor.rgb*f*uSss;}');
 };m.customProgramCacheKey=()=>'ng1';return m}
export {tex};
