import * as THREE from 'three'

/** Faz qualquer material se desfazer em fagulhas. `normalFixa` impede que o verso dos fios de cabelo inverta a luz. */
export function dissolver(material, uniforme, { normalFixa = false, corte = '' } = {}) {
  material.onBeforeCompile = (s) => {
    s.uniforms.uSumir = uniforme
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLugar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLugar = position;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uSumir; varying vec3 vLugar;
float grao(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
float resto = grao(floor(vLugar * 90.)) * .7 + (vLugar.y + 2.8) / 4.6 * .3 - uSumir * 1.08;
if (uSumir > .001 && resto < 0.) discard;
${corte}`)
      .replace('#include <opaque_fragment>', 'if (uSumir > .001) outgoingLight += vec3(1., .5, .28) * smoothstep(.12, 0., resto) * 1.6;\n#include <opaque_fragment>')
    if (normalFixa) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
  }
  material.customProgramCacheKey = () => `${normalFixa}${corte}`
  return material
}

const vertCerebro = (corpo) => `
uniform float uTempo, uVazio, uTamanho, uEscala; varying vec3 vCor; varying float vForca;
void main(){
  vec3 p = position + normalize(position + 1e-4) * .012 * sin(uTempo * 1.1 + position.y * 6.);
  vec4 v = modelViewMatrix * vec4(p, 1.);
  float frente = smoothstep(-1.3, 1.5, v.z - (modelViewMatrix * vec4(0., 0., 0., 1.)).z);
  float onda = pow(.5 + .5 * sin(uTempo * 1.5 - length(position - vec3(.1, -.7, .2)) * 5.5), 9.);
  vec3 cor = mix(vec3(.12, .55, 1.), vec3(1., .16, .62), smoothstep(-1.2, 1.2, position.z + position.y * .5));
  gl_Position = projectionMatrix * v;
  ${corpo}
}`
/** O cérebro: as partículas originais e as ligações entre elas. */
export function materiaisCerebro(uniforms) {
  const base = { uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }
  return {
    pontos: new THREE.ShaderMaterial({ ...base,
      vertexShader: vertCerebro('vCor = cor * (.35 + frente * .9) + onda * vec3(1., .75, .5) * 1.3 * frente; vForca = (1. - uVazio) * (.25 + frente * .75); gl_PointSize = max(1.5, uTamanho * (.95 + onda * .9) * uEscala / -v.z);'),
      fragmentShader: 'varying vec3 vCor; varying float vForca; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vCor, vForca * smoothstep(.5, .15, d)); }' }),
    linhas: new THREE.ShaderMaterial({ ...base,
      vertexShader: vertCerebro('vCor = mix(cor, vec3(1., .75, .5), onda); vForca = (1. - uVazio) * frente * frente * (.13 + onda * .9);'),
      fragmentShader: 'varying vec3 vCor; varying float vForca; void main(){ gl_FragColor = vec4(vCor, vForca); }' }),
  }
}
