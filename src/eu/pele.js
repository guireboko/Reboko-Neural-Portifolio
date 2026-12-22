// Pele e olhos. As medidas estão em centímetros; K converte para a escala da cena.
import * as THREE from 'three'
export const K = 0.125
// ---------- pele ----------
export const RUIDO = `float inv(float a,float b,float v){return 1.-smoothstep(b,a,v);}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vr(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float poro(vec3 x){vec3 i=floor(x),f=fract(x);float d=1.;for(int a=-1;a<2;a++)for(int b=-1;b<2;b++)for(int c=-1;c<2;c++){vec3 g=vec3(a,b,c);vec3 o=g+vec3(h3(i+g),h3(i+g+7.),h3(i+g+13.))-f;d=min(d,dot(o,o));}return sqrt(d);}`
// onde nasce cabelo: 0 pele, 1 cheio (cm). Igual em JS e GLSL.
export const DENS = `float densidade(vec3 p){float zf=p.y<5.3?mix(2.6,3.9,smoothstep(2.,5.3,p.y)):p.y<6.9?mix(3.9,7.0,(p.y-5.3)/1.6):mix(7.0,11.5,(p.y-6.9)/1.4);zf+=.35*sin(p.y*5.)+.25*sin(p.x*3.1);float t=inv(-1.2,-4.6,p.z);float a=mix(3.9,-7.4,t),b=mix(8.2,-3.8,t);return smoothstep(a,b,p.y)*inv(.6,-1.1,p.z-zf)*(1.-smoothstep(7.1,7.5,abs(p.x))*inv(5.,4.2,p.y)*inv(2.6,2.2,p.z)*smoothstep(-3.6,-2.8,p.z));}`
const ss = (a, b, v) => {
    v = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return v * v * (3 - 2 * v)
  },
  mx = (a, b, t) => a + (b - a) * t
export function densidade(x, y, z) {
  let zf = y < 5.3 ? mx(2.6, 3.9, ss(2, 5.3, y)) : y < 6.9 ? mx(3.9, 7, (y - 5.3) / 1.6) : mx(7, 11.5, (y - 6.9) / 1.4)
  zf += 0.35 * Math.sin(y * 5) + 0.25 * Math.sin(x * 3.1)
  const t = ss(-1.2, -4.6, z)
  return ss(mx(3.9, -7.4, t), mx(8.2, -3.8, t), y) * ss(0.6, -1.1, z - zf) * (1 - ss(7.1, 7.5, Math.abs(x)) * ss(5, 4.2, y) * ss(2.6, 2.2, z) * ss(-3.6, -2.8, z))
}
export { ss, mx }
export function materialPele(mapa) {
  const m = new THREE.MeshPhysicalMaterial({ map: mapa, roughness: 0.5, specularIntensity: 0.55, ior: 1.42, clearcoat: 0.0 })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL;attribute float ao;varying float vAo;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position*8.;vAo=ao;')
    const luz = THREE.ShaderChunk.lights_physical_pars_fragment
      .replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );',
        `vec3 wr=vec3(.34,.13,.07);float nl=dot(geometryNormal,directLight.direction);vec3 sss=clamp((vec3(nl)+wr)/((1.+wr)*(1.+wr)),0.,1.);reflectedLight.directDiffuse+=sss*directLight.color*BRDF_Lambert(material.diffuseContribution);`,
      )
      .replace(
        'vec3 irradiance = dotNL * directLight.color;',
        'vec3 irradiance = dotNL * directLight.color * smoothstep(.05,.5,vAo)*(1.-.92*smoothstep(.5,.9,gD));',
      )
      .replace('vec3 wr=vec3(.34,.13,.07)', 'vec3 wr=vec3(.34,.13,.07)*smoothstep(.2,.8,vAo)')
    if (!luz.includes('sss')) console.error('trecho de luz mudou')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL;varying float vAo;float gD=0.;\n' + RUIDO + DENS)
      .replace('#include <lights_physical_pars_fragment>', luz)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
      float mancha=vr(vL*1.7)*.5+vr(vL*4.3)*.3+vr(vL*11.)*.2;diffuseColor.rgb*=mix(vec3(.93,.88,.87),vec3(1.05,1.07,1.07),mancha);diffuseColor.rgb*=mix(vec3(1.),vec3(.97,.84,.84),smoothstep(.10,.24,(diffuseColor.r-diffuseColor.g)/diffuseColor.r-.42)*step(vL.y,-1.)*step(-6.5,vL.y)*step(6.,vL.z));
      diffuseColor.rgb*=vec3(.92,.82,.79);diffuseColor.rgb*=mix(vec3(.10,.03,.02),vec3(1.),pow(vec3(clamp(vAo*1.12,0.,1.)),vec3(.8,1.05,1.15)));
      float D=densidade(vL);float ponto=inv(.50,.12,poro(vL*vec3(9.,7.,9.)));D=pow(D,.62)*step(.02,D);D*=mix(.8+.3*vr(vL*6.),1.,D);gD=D;diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.030,.021,.017),vec3(.007,.005,.004),smoothstep(.55,.95,D)),min(.97,1.-pow(1.-clamp(D*mix(.6+.4*ponto,1.05,smoothstep(.45,.85,D)),0.,1.),2.1)));`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float labio=smoothstep(.03,.12,diffuseColor.r-diffuseColor.g*1.75);
      float zonaT=exp(-pow(vL.x/1.7,2.))*smoothstep(-3.,1.,vL.y);float roughnessFactor=roughness+.06*(vr(vL*7.)-.5)-.05*zonaT-.12*labio;`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
      {float e=1.;vec3 q=vL;float px=length(fwidth(vL));float forca=inv(.09,.02,px);
      float h=-(1.-smoothstep(0.,.55,poro(q*8.5)))*.010-(1.-smoothstep(0.,.6,poro(q*17.)))*.004+vr(q*5.)*.012+vr(q*vec3(30.,9.,30.))*.003*labio*4.;h*=.125*forca*(1.-.8*smoothstep(.2,.6,D));roughnessFactor=mix(roughnessFactor,1.,smoothstep(.1,.6,D));
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-g*.7);}`,
      )
  }
  return m
}
// ---------- olhos ----------
export function olho(centro, raio, olhar) {
  const g = new THREE.SphereGeometry(raio * K, 64, 48)
  const u = { uO: { value: olhar.clone().normalize() } }
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, ior: 1.38, envMapIntensity: 0.9 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL,vFrente;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position*8.;vFrente=normalize(normalMatrix*vec3(0.,0.,1.));')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL,vFrente;uniform vec3 uO;\n' + RUIDO).replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float dotNL = saturate( dot( geometryNormal, directLight.direction ) ) * smoothstep( -.1, .5, dot( vFrente, directLight.direction ) );').replace('float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );', 'float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) ) * smoothstep( -.1, .5, dot( vFrente, directLight.direction ) );')).replace(
      '#include <color_fragment>',
      `#include <color_fragment>
    vec3 d=normalize(vL);float a=acos(clamp(dot(d,uO),-1.,1.));float ri=.50;vec3 X=normalize(cross(vec3(0,1,0),uO)),Y=cross(uO,X);float an=atan(dot(d,Y),dot(d,X));float r=a/ri;
    vec3 esc=vec3(.56,.51,.48)*(1.-.25*smoothstep(.6,1.5,a));float veia=smoothstep(.62,.7,vr(vec3(d.xy*26.,a*5.)))*smoothstep(.75,1.4,a);esc=mix(esc,vec3(.62,.32,.28),veia*.28);
    float fib=vr(vec3(cos(an)*16.,sin(an)*16.,r*2.2))*.6+vr(vec3(cos(an)*38.,sin(an)*38.,r*3.))*.4;
    vec3 iris=mix(vec3(.040,.019,.009),vec3(.105,.052,.022),smoothstep(.1,.95,fib));iris=mix(iris,vec3(.15,.075,.028),(1.-smoothstep(.38,.62,r))*.45*fib);iris*=1.-.75*smoothstep(.76,1.,r);
    float pup=1.-smoothstep(.33,.37,r);iris=mix(iris,vec3(.004),pup);
    diffuseColor.rgb=mix(iris,esc,smoothstep(.94,1.06,r));
    diffuseColor.rgb*=mix(.18,1.,inv(.34,-.02,d.y))*mix(.6,1.,smoothstep(-.52,-.3,d.y));`,
    )
  }
  const o = new THREE.Mesh(g, m)
  o.userData.olhar = u.uO.value
  o.position.fromArray(centro).multiplyScalar(K)
  return o
}
