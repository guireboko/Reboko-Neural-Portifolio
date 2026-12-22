import * as THREE from 'three'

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
