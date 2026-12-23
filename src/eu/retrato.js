import * as THREE from 'three'
import medidas from './relevo.json'
import { materiaisCerebro } from './materiais'

/** Centímetros da foto para unidades da cena. */
const K = 0.125
const { largura, altura, passo, f, cx, cy, z: fundo, origem } = medidas
/** Onde o crânio apoia no pescoço, um pouco abaixo e atrás das orelhas: é em volta daqui que a cabeça gira. */
const NUCA = [-0.05, -0.3, -0.25]

const baixar = async (endereco) => {
  const r = await fetch(endereco)
  if (!r.ok) throw new Error(`${endereco}: ${r.status}`)
  return r.arrayBuffer()
}

/** O movimento da cabeça e a onda que abre a testa, iguais na foto e nos pontos. */
const comum = /* glsl */ `
uniform vec3 uGiro;uniform mat3 uCorpo;uniform vec3 uPivo;uniform float uTempo;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float v1(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float onda(vec3 p){return clamp(length((p.xy-vec2(0.,.72))*vec2(1.,.85))/3.9+(v1(p*3.2)-.5)*.2+(v1(p*13.)-.5)*.08,0.,1.);}
// Do pescoço para cima: virar, inclinar e tombar. uCorpo leva o retrato todo, ombros incluídos, sem mexer no cérebro.
mat3 cabeca(float w){vec3 c=cos(uGiro*w),s=sin(uGiro*w);return mat3(c.x,0.,-s.x,0.,1.,0.,s.x,0.,c.x)*mat3(1.,0.,0.,0.,c.y,s.y,0.,-s.y,c.y)*mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.);}
mat3 giro(float w){return uCorpo*cabeca(w);}
vec3 mover(vec3 p,float w){p=cabeca(w)*(p-uPivo)+uPivo;float r=sin(uTempo*1.25);p.y+=r*.010;p.z+=r*.016*(1.-w);return uCorpo*p;}`

/** A cena passa pelo tom ACES no fim; isto desfaz a conta para a foto sair com a cor original. */
const semTom = /* glsl */ `
vec3 semTom(vec3 c){
  c=clamp(c,0.,.93);
  c=mat3(.643038,.059269,.005962,.311187,.931436,.063929,.045775,.009295,.930118)*c;
  vec3 a=1.-.983729*c,b=.0245786-.4329510*c,d=-.000090537-.238081*c;
  c=(-b+sqrt(max(b*b-4.*a*d,0.)))/(2.*a);
  return mat3(1.764741,-.147028,-.036337,-.675778,1.160251,-.162436,-.088963,-.013224,1.198773)*c*.6/1.05;}`

/** Distância da câmera do site ao retrato, na escala dele: computador e celular. */
const LONGE = [7.9, 14.1]

function lerRelevo(dados, celular) {
  const n = largura * altura
  const z = new Int16Array(dados, 0, n)
  const w = new Uint8Array(dados, n * 2, n)
  const pos = new Float32Array(n * 3)
  const uv = new Float32Array(n * 2)
  const peso = Float32Array.from(w, (v) => v / 255)
  for (let i = 0; i < n; i++) {
    const u = (i % largura) * passo
    const v = Math.floor(i / largura) * passo
    const d = z[i] / 1000 + fundo
    // A foto foi tirada de perto. Abrir cada ponto conforme a distância da câmera do site refaz o mesmo contorno, sem sobras no maxilar.
    const fz = (-d - origem[2]) * K
    const abre = (-origem[2] * (1 - fz / LONGE[+celular])) / f
    pos.set([((u - cx) * abre - origem[0]) * K, (-(v - cy) * abre - origem[1]) * K, fz], i * 3)
    uv.set([u / ((largura - 1) * passo), 1 - v / 870], i * 2)
  }
  return { pos, uv, peso }
}

const lerFoto = (imagem) => {
  const c = document.createElement('canvas')
  c.width = imagem.width
  c.height = imagem.height
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(imagem, 0, 0)
  return x.getImageData(0, 0, c.width, c.height)
}

function malha({ pos, uv, peso }, foto) {
  const visivel = (i) => {
    const x = Math.min(foto.width - 1, (i % largura) * passo)
    const y = Math.min(foto.height - 1, Math.floor(i / largura) * passo)
    for (const [a, b] of [[0, 0], [-3, 0], [3, 0], [0, -3], [0, 3]]) if (foto.data[(THREE.MathUtils.clamp(y + b, 0, foto.height - 1) * foto.width + THREE.MathUtils.clamp(x + a, 0, foto.width - 1)) * 4 + 3] > 4) return true
    return false
  }
  const vale = Array.from({ length: largura * altura }, (_, i) => visivel(i))
  const indice = []
  for (let j = 0; j < altura - 1; j++) for (let i = 0; i < largura - 1; i++) {
    const a = j * largura + i
    const [b, c, d] = [a + 1, a + largura, a + largura + 1]
    if (vale[a] || vale[b] || vale[c] || vale[d]) indice.push(a, c, b, b, c, d)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('aPeso', new THREE.BufferAttribute(peso, 1))
  g.setIndex(indice)
  g.computeVertexNormals()
  return g
}

/** Cada ponto nasce em um lugar da foto, com a cor dela, e já sabe seu lugar no cérebro. */
function semear({ pos, peso }, foto, cerebro, total) {
  const alvo = cerebro.attributes.position
  const [p, cor, w, destino] = [new Float32Array(total * 3), new Uint8Array(total * 3), new Float32Array(total), new Float32Array(total * 3)]
  for (let i = 0; i < total;) {
    const [u, v] = [Math.random() * (largura - 1.01), Math.random() * (altura - 1.01)]
    const k = (Math.min(foto.height - 1, Math.floor(v * passo)) * foto.width + Math.min(foto.width - 1, Math.floor(u * passo))) * 4
    if (foto.data[k + 3] < 200 || (v * passo > 800 && Math.random() < 0.6)) continue
    const a = Math.floor(v) * largura + Math.floor(u)
    const [s, t] = [u % 1, v % 1]
    const b = Math.floor(Math.random() * alvo.count)
    for (let e = 0; e < 3; e++) {
      const q = (j) => pos[j * 3 + e]
      p[i * 3 + e] = (q(a) * (1 - s) + q(a + 1) * s) * (1 - t) + (q(a + largura) * (1 - s) + q(a + largura + 1) * s) * t
      cor[i * 3 + e] = foto.data[k + e]
      destino[i * 3 + e] = alvo.array[b * 3 + e]
    }
    w[i++] = peso[a]
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  g.setAttribute('aCor', new THREE.BufferAttribute(cor, 3, true))
  g.setAttribute('aPeso', new THREE.BufferAttribute(w, 1))
  g.setAttribute('aCerebro', new THREE.BufferAttribute(destino, 3))
  g.setAttribute('aSorte', new THREE.BufferAttribute(Float32Array.from({ length: total }, Math.random), 1))
  return g
}

const retratoVert = comum + /* glsl */ `
attribute float aPeso;varying vec2 vUv;varying vec3 vL,vN,vA,vM;
void main(){vUv=uv;vL=position;vA=normalize(normal);vN=normalize(mat3(modelMatrix)*giro(aPeso)*normal);
vec4 m=modelMatrix*vec4(mover(position,aPeso),1.);vM=normalize(cameraPosition-m.xyz);gl_Position=projectionMatrix*viewMatrix*m;}`
const retratoFrag = comum + semTom + /* glsl */ `
uniform sampler2D uFoto;uniform float uSumir;uniform vec3 uLuz;varying vec2 vUv;varying vec3 vL,vN,vA,vM;
void main(){
  vec4 t=texture2D(uFoto,vUv);
  float a=t.a*smoothstep(0.,.13,vUv.y)*smoothstep(0.,.05,vUv.x)*smoothstep(1.,.95,vUv.x);
  float o=onda(vL)-uSumir*1.12+.02;
  if(a<.012||(uSumir>.001&&o<0.))discard;
  vec3 n=normalize(vN),k=normalize(vec3(.62,.3,.72));
  // A luz da foto continua lá; virar a cabeça só a faz andar um pouco pelo rosto.
  float vira=dot(n,k)-dot(normalize(vA),k);
  float ponta=max(dot(n,normalize(uLuz)),0.);
  vec3 c=t.rgb*(1.+vira*.75)*(.9+.2*ponta*ponta);
  float rim=pow(1.-clamp(dot(n,normalize(vM)),0.,1.),2.4);
  c+=(vec3(.42,.16,.85)*smoothstep(.1,-.9,n.x)+vec3(.9,.34,.2)*smoothstep(.2,1.,n.x)*.35)*rim*.09*smoothstep(.12,.4,t.r);
  c=semTom(c);
  if(uSumir>.001)c+=vec3(1.5,.62,.3)*(1.-smoothstep(0.,.05,o))*1.4;
  gl_FragColor=vec4(c,a);
}`
const pontosVert = comum + semTom + /* glsl */ `
uniform float uPensar,uTamanho,uEscala,uSumir,uFormar;
attribute float aPeso,aSorte;attribute vec3 aCerebro,aCor;varying vec3 vCor;varying float vF;
void main(){
  float o=onda(position);
  float c=clamp((uPensar-.07-o*.26-aSorte*.1)*2.,0.,1.);c=c*c*c*(c*(c*6.-15.)+10.);
  float meio=sin(c*3.14159);
  // Chegada: os pontos vêm de longe em espiral e pousam na foto.
  float q=clamp(uFormar*1.6-o*.25-aSorte*.35,0.,1.);q=1.-pow(1.-q,4.);
  vec3 inicio=mover(position,aPeso);
  float an=(1.-q)*(2.2+aSorte*2.);vec3 longe=inicio*(1.+(1.-q)*(1.2+aSorte*2.5));
  longe.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*longe.xz;
  vec3 p=mix(longe,aCerebro,c);
  float gi=meio*(1.5+aSorte*.8);p.xz=mat2(cos(gi),-sin(gi),sin(gi),cos(gi))*p.xz;
  vec3 r=vec3(v1(p*1.1+uTempo*.12),v1(p*1.1+9.+uTempo*.12),v1(p*1.1+21.))-.5;
  p+=r*meio*3.2+normalize(p+.001)*meio*(.25+aSorte*1.5);
  p.z+=(1.-c)*smoothstep(0.,.06,uSumir*1.12-o)*.05*aSorte;
  vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
  vec3 frio=mix(vec3(.12,.5,1.),vec3(1.,.16,.6),smoothstep(-1.2,1.2,aCerebro.z+aCerebro.y*.5));
  vec3 foto=semTom(pow(aCor,vec3(2.2)))+.012;
  vCor=mix(foto,frio*.75,smoothstep(.25,.85,c))+vec3(1.,.5,.25)*meio*pow(aSorte,6.)*1.2;
  float vive=step(o,uSumir*1.12)*mix(1.,step(.985,aSorte),smoothstep(.86,1.,uPensar))*smoothstep(0.,.12,uFormar);
  vF=mix(.35+.65*q,1.,c);
  gl_PointSize=min(uTamanho*mix(1.9,.45+aSorte*.6,max(smoothstep(0.,.4,c),1.-q))/-v.z,3.+aSorte*2.5)*uEscala;
  vF*=smoothstep(.15,1.,-v.z);
  if(vive<.02)gl_Position=vec4(2.,2.,2.,1.);
}`
const pontosFrag = /* glsl */ `varying vec3 vCor;varying float vF;
void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25)discard;gl_FragColor=vec4(vCor*vF,1.);}`

export async function montar(uniforms, celular) {
  const [relevoBruto, bruto, textura] = await Promise.all([baixar('/models/eu-relevo.bin'), baixar('/models/cerebro.bin'), new THREE.TextureLoader().loadAsync('/models/eu.webp')])
  Object.assign(textura, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 })
  Object.assign(uniforms, { uFoto: { value: textura }, uPivo: { value: new THREE.Vector3(...NUCA) } })
  const foto = lerFoto(textura.image)
  const relevo = lerRelevo(relevoBruto, celular)
  const retrato = new THREE.Mesh(malha(relevo, foto), new THREE.ShaderMaterial({ uniforms, vertexShader: retratoVert, fragmentShader: retratoFrag, transparent: true }))
  retrato.renderOrder = 1

  const [quantos, ligacoes] = new Uint32Array(bruto, 0, 2)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bruto, 8, quantos * 3), (v) => (v / 32767) * 1.75), 3))
  const rede = g.clone().setIndex(new THREE.BufferAttribute(new Uint16Array(bruto.slice(8 + quantos * 6)), 1))
  if (rede.index.count !== ligacoes) throw new Error('cérebro incompleto')
  const { pontos, linhas } = materiaisCerebro(uniforms)
  const cerebro = new THREE.Group()
  cerebro.add(new THREE.LineSegments(rede, linhas), new THREE.Points(g, pontos))
  const poeira = new THREE.Points(semear(relevo, foto, g, celular ? 22000 : 60000), new THREE.ShaderMaterial({ uniforms, vertexShader: pontosVert, fragmentShader: pontosFrag }))
  poeira.frustumCulled = false
  return { retrato, cerebro, poeira }
}
