import * as THREE from 'three'
import medidas from './medidas.json'
import { palpebras } from './piscada'

/** Centímetros da foto para unidades da cena. */
const K = 0.125
const { vertices, indices, f, cx, cy, altura, origem, cabelo, frente } = medidas
/** Onde o crânio apoia no pescoço, um pouco abaixo e atrás das orelhas: é em volta daqui que a cabeça gira. */
const NUCA = [-0.05, -0.3, -0.25]
/** A luz de recorte nas bordas do retrato. Trocar o fundo da abertura pede só mexer aqui. */
export const CONTORNO = { esquerda: [0.42, 0.46, 0.6], direita: [0.62, 0.5, 0.4], forca: 0.1 }

/** Quanto do efeito de lente de perto some quando a cabeça vira: 0 deixa tudo, 1 tira tudo. */
const LENTE = 0.9

/** De frente quem aparece é a própria foto, em relevo. Ela some entre estes ângulos (graus) e deixa a cabeça inteira; o segundo par é onde o relevo esticaria. */
const FOTO_ATE = [4.5, 10, 3.3, 5.6]

/** Até o primeiro ângulo o rosto termina no fio da barba, como na foto; no segundo já se vê o maxilar inteiro. */
const MAXILAR = [6, 14]

/** Entre estes ângulos (graus) a vista de lado entra por cima; ela é uma foto inteira, com orelha, maxilar e pescoço próprios. */
const VISTA = [3.5, 7]
/** Giro da cabeça em que cada vista foi feita: esquerda e direita da tela. */
const VISTAS = [['esq', -13], ['dir', 13]]

const baixar = async (endereco) => {
  const r = await fetch(endereco)
  if (!r.ok) throw new Error(`${endereco}: ${r.status}`)
  return r.arrayBuffer()
}

/** O movimento da cabeça e a onda que abre a testa, iguais na foto e nos pontos. */
const comum = /* glsl */ `
uniform vec3 uGiro;uniform mat3 uCorpo;uniform vec3 uPivo,uVista;uniform float uTempo,uLonge,uLente;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float v1(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float onda(vec3 p){return clamp(length((p.xy-vec2(0.,.72))*vec2(1.,.85))/3.9+(v1(p*3.2)-.5)*.2+(v1(p*13.)-.5)*.08,0.,1.);}
// Do pescoço para cima: virar, inclinar e tombar. uCorpo leva o retrato todo, ombros incluídos, sem mexer no cérebro.
mat3 cabeca(float w){vec3 c=cos(uGiro*w),s=sin(uGiro*w);return mat3(c.x,0.,-s.x,0.,1.,0.,s.x,0.,c.x)*mat3(1.,0.,0.,0.,c.y,s.y,0.,-s.y,c.y)*mat3(c.z,s.z,0.,-s.z,c.z,0.,0.,0.,1.);}
mat3 giro(float w){return uCorpo*cabeca(w);}
// De perto, o que vem para a frente ao virar cresce demais e o rosto muda de forma. Aqui cada ponto guarda o tamanho que tinha de frente, como em uma lente longa.
vec3 mover(vec3 p,float w){float z=p.z;p=cabeca(w)*(p-uPivo)+uPivo;p=uCorpo*p;float d=dot(p,uVista);
p=uVista*d+(p-uVista*d)*mix(1.,(uLonge-d)/(uLonge-z),uLente);float r=sin(uTempo*1.25);p.y+=r*.010;p.z+=r*.016*(1.-w);return p;}`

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

/** Da câmera da foto (cm) para a cena. A foto foi tirada de perto: abrir cada ponto conforme a distância da câmera do site refaz o mesmo contorno. */
function levar(x, y, z, celular, saida, i) {
  const fundo = (z - origem[2]) * K
  const abre = (origem[2] / z) * (1 - fundo / LONGE[+celular])
  saida[i] = (x * abre - origem[0]) * K
  saida[i + 1] = (y * abre - origem[1]) * K
  saida[i + 2] = fundo
}

/** Pele, olhos e camisa: malha pronta, já encaixada na foto. */
function lerMalha(dados, celular) {
  let onde = 0
  const ler = (Tipo, n) => { const v = new Tipo(dados, onde, n); onde += v.byteLength; return v }
  const [bruto, uv, normal, indice, raios, peso] = [ler(Uint16Array, vertices * 3), ler(Uint16Array, vertices * 2), ler(Int16Array, vertices * 3), ler(Uint16Array, indices), ler(Uint16Array, cabelo.colunas * cabelo.linhas), ler(Uint8Array, vertices)]
  const pos = new Float32Array(vertices * 3)
  const borda = new Uint8Array(vertices)
  const some = THREE.MathUtils.smoothstep
  for (let i = 0; i < vertices; i++) {
    const [u, v, d] = [bruto[i * 3] / 50 - 200, bruto[i * 3 + 1] / 50 - 200, bruto[i * 3 + 2] / 800]
    levar(((u - cx) * d) / f, (-(v - cy) * d) / f, -d, celular, pos, i * 3)
    borda[i] = 255 * some(1 - v / altura, 0, 0.13) * some(u, 0, 40) * some(800 - u, 0, 40)
  }
  return { g: arredondar({ pos, uv, normal, peso, borda, indice }), raios }
}

/** Divide cada triângulo da pele em quatro e curva os novos pontos pelas normais: o contorno deixa de ser feito de retas. */
function arredondar({ pos, uv, normal, peso, borda, indice }) {
  const meios = new Map()
  const [P, U, N, W, B, I] = [Array.from(pos), Array.from(uv), Array.from(normal), Array.from(peso), Array.from(borda), []]
  const meio = (a, b) => {
    const chave = a < b ? a * 65536 + b : b * 65536 + a
    if (meios.has(chave)) return meios.get(chave)
    const n = W.length
    const na = [0, 1, 2].map((e) => N[a * 3 + e] / 32767)
    const nb = [0, 1, 2].map((e) => N[b * 3 + e] / 32767)
    const d = [0, 1, 2].map((e) => (P[b * 3 + e] - P[a * 3 + e]) / 2)
    const [ea, eb] = [d[0] * na[0] + d[1] * na[1] + d[2] * na[2], -(d[0] * nb[0] + d[1] * nb[1] + d[2] * nb[2])]
    const s = [0, 1, 2].map((e) => na[e] + nb[e])
    const l = Math.hypot(...s) || 1
    for (let e = 0; e < 3; e++) {
      P.push((P[a * 3 + e] + P[b * 3 + e]) / 2 - (ea * na[e] + eb * nb[e]) / 4)
      N.push((s[e] / l) * 32767)
    }
    for (let e = 0; e < 2; e++) U.push((U[a * 2 + e] + U[b * 2 + e]) / 2)
    W.push((W[a] + W[b]) / 2)
    B.push((B[a] + B[b]) / 2)
    meios.set(chave, n)
    return n
  }
  for (let i = 0; i < indices; i += 3) {
    const [a, b, c] = [indice[i], indice[i + 1], indice[i + 2]]
    if (i < medidas.tronco) { I.push(a, b, c); continue }
    const [ab, bc, ca] = [meio(a, b), meio(b, c), meio(c, a)]
    I.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(U), 2, true))
  g.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(N), 3, true))
  g.setAttribute('aPeso', new THREE.BufferAttribute(new Uint8Array(W), 1, true))
  g.setAttribute('aBorda', new THREE.BufferAttribute(new Uint8Array(B), 1, true))
  g.setIndex(I)
  return g
}

/** A foto em relevo, por cima da cabeça e na mesma profundidade dela. */
function lerFrente(dados, foto, celular) {
  const { colunas, linhas, passo } = frente
  const n = colunas * linhas
  const [prof, normal, firme, peso] = [new Uint16Array(dados, 0, n), new Int8Array(dados, n * 2, n * 3), new Uint8Array(dados, n * 5, n), new Uint8Array(dados, n * 6, n)]
  const [pos, uv, borda, indice] = [new Float32Array(n * 3), new Float32Array(n * 2), new Uint8Array(n), []]
  const some = THREE.MathUtils.smoothstep
  const vazio = (i, j) => [[0, 0], [1, 0], [0, 1], [1, 1]].every(([a, b]) => foto.data[(Math.min(foto.height - 1, j + b) * foto.width + Math.min(foto.width - 1, i + a)) * 4 + 3] < 3)
  for (let j = 0; j < linhas; j++) for (let i = 0; i < colunas; i++) {
    const k = j * colunas + i
    const [u, v, d] = [i * passo, Math.min(altura, j * passo), prof[k] / 800]
    levar(((u - cx) * d) / f, (-(v - cy) * d) / f, -d, celular, pos, k * 3)
    uv.set([u / (passo * (colunas - 1)), 1 - v / altura], k * 2)
    borda[k] = 255 * some(1 - v / altura, 0, 0.13) * some(u, 0, 40) * some(800 - u, 0, 40)
    if (i < colunas - 1 && j < linhas - 1 && !vazio(i, j)) indice.push(k, k + colunas, k + 1, k + 1, k + colunas, k + colunas + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true))
  g.setAttribute('aFirme', new THREE.BufferAttribute(firme, 1, true))
  g.setAttribute('aPeso', new THREE.BufferAttribute(peso, 1, true))
  g.setAttribute('aBorda', new THREE.BufferAttribute(borda, 1, true))
  g.setIndex(indice)
  return g
}

/** Uma vista de lado: folha de pontos que já nasce na forma do modelo naquela pose. */
function lerVista(dados, { colunas, linhas }, celular) {
  const n = colunas * linhas
  const [bruto, normal, peso] = [new Int16Array(dados, 0, n * 3), new Int8Array(dados, n * 6, n * 3), new Uint8Array(dados, n * 9, n)]
  const [pos, uv, indice] = [new Float32Array(n * 3), new Float32Array(n * 2), []]
  for (let k = 0; k < n; k++) {
    const [x, y, z] = [bruto[k * 3] / 8000, bruto[k * 3 + 1] / 8000, bruto[k * 3 + 2] / 8000]
    // As medidas são as do computador; no celular a câmera fica mais longe e o rosto abre um pouco mais.
    const abre = (1 - z / LONGE[+celular]) / (1 - z / LONGE[0])
    pos.set([(x / K + origem[0]) * abre * K - origem[0] * K, (y / K + origem[1]) * abre * K - origem[1] * K, z], k * 3)
    const [i, j] = [k % colunas, Math.floor(k / colunas)]
    uv.set([i / (colunas - 1), 1 - j / (linhas - 1)], k * 2)
    if (i < colunas - 1 && j < linhas - 1) indice.push(k, k + colunas, k + 1, k + 1, k + colunas, k + colunas + 1)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3, true))
  g.setAttribute('aPeso', new THREE.BufferAttribute(peso, 1, true))
  g.setIndex(indice)
  return g
}

/** O cabelo é uma casca em volta do crânio: um raio para cada direção. */
function lerCabelo(raios, celular) {
  const { centro, colunas, linhas, de, ate, eixos } = cabelo
  const pos = new Float32Array(colunas * linhas * 3)
  const uv = new Float32Array(colunas * linhas * 2)
  const indice = []
  for (let j = 0; j < linhas; j++) for (let i = 0; i < colunas; i++) {
    const n = j * colunas + i
    const a = (i / (colunas - 1)) * 2 * Math.PI - Math.PI
    const e = THREE.MathUtils.degToRad(de + (j / (linhas - 1)) * (ate - de))
    const h = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)]
    const c = eixos.map((l, k) => centro[k] + (l[0] * h[0] + l[1] * h[1] + l[2] * h[2]) * (raios[n] / 3000))
    levar(c[0], c[1], c[2], celular, pos, n * 3)
    uv.set([i / (colunas - 1), j / (linhas - 1)], n * 2)
    if (i < colunas - 1 && j < linhas - 1) indice.push(n, n + 1, n + colunas, n + 1, n + colunas + 1, n + colunas)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setAttribute('aPeso', new THREE.BufferAttribute(new Float32Array(colunas * linhas).fill(1), 1))
  g.setAttribute('aBorda', new THREE.BufferAttribute(new Float32Array(colunas * linhas).fill(1), 1))
  g.setIndex(indice)
  g.computeVertexNormals()
  return g
}

/** Para onde a poeira do retrato vai: flutua dentro da passagem, atrás da testa. */
function passagem(quantos) {
  const p = new Float32Array(quantos * 3)
  for (let i = 0; i < quantos; i++) {
    const [a, r, z] = [Math.random() * Math.PI * 2, 0.5 + Math.random() * 1.6, 1 + Math.random() * 7]
    p.set([Math.cos(a) * r, 0.72 + Math.sin(a) * r, -z], i * 3)
  }
  return new THREE.BufferAttribute(p, 3)
}

/** Sorte com semente: os fios nascem sempre iguais. */
const dado = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

/** Fios soltos sobre a casca. São mais densos onde a foto não chega; na frente só quebram o contorno. */
function pentear(casca, foto, total) {
  const { colunas, linhas } = cabelo
  const [p, n] = [casca.attributes.position.array, casca.attributes.normal.array]
  const sorte = dado(7)
  const gomos = 4
  const pos = [], tg = [], lado = [], cor = [], nor = [], indice = []
  const [raiz, fora, rumo, aux] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  for (let feitos = 0, voltas = 0; feitos < total && voltas < total * 12; voltas++) {
    const i = Math.floor(sorte() * (colunas - 1))
    const j = Math.floor((Math.asin(sorte() * 1.76 - 0.76) * 180 / Math.PI - cabelo.de) / (cabelo.ate - cabelo.de) * (linhas - 1))
    if (j < 1 || j > linhas - 2) continue
    const v = j * colunas + i
    fora.fromArray(n, v * 3)
    const k = (Math.floor((1 - j / (linhas - 1)) * (foto.height - 1)) * foto.width + Math.floor((i / (colunas - 1)) * (foto.width - 1))) * 4
    if ([0, -10, 10, -10 * foto.width, 10 * foto.width].some((q) => (foto.data[k + q * 4 + 3] ?? 255) < 215)) continue
    const deFrente = THREE.MathUtils.smoothstep(fora.z, 0.3, 0.62)
    if (sorte() < deFrente * 0.93) continue
    raiz.fromArray(p, v * 3).addScaledVector(fora, -0.03)
    // Penteado curto: cai para a frente e para baixo, com bastante desordem.
    aux.set(sorte() - 0.5, sorte() - 0.5, sorte() - 0.5).multiplyScalar(1.9)
    rumo.set(0, -0.55, 0.5).add(aux)
    rumo.addScaledVector(fora, -rumo.dot(fora)).normalize()
    const comprido = (0.08 + sorte() * 0.1) * (j / linhas < 0.5 ? 0.45 : 1)
    const ergue = 0.14 + sorte() * 0.3
    const luz = 0.8 + sorte() * 0.65
    // cada fio faz a sua curva
    const curva = new THREE.Vector3().crossVectors(rumo, fora).multiplyScalar((sorte() - 0.5) * 1.1)
    const base = pos.length / 3
    for (let q = 0; q <= gomos; q++) {
      const t = q / gomos
      aux.copy(raiz).addScaledVector(rumo, comprido * t).addScaledVector(curva, comprido * Math.sin(t * 2.6)).addScaledVector(fora, comprido * ergue * (1.6 * t - 1.1 * t * t))
      for (const l of [-1, 1]) {
        pos.push(aux.x, aux.y, aux.z)
        tg.push(rumo.x + fora.x * ergue * (1.6 - 2.2 * t), rumo.y + fora.y * ergue * (1.6 - 2.2 * t), rumo.z + fora.z * ergue * (1.6 - 2.2 * t))
        lado.push(l * (1 - t * 0.85) * (0.6 + 0.4 * sorte()))
        nor.push(fora.x, fora.y, fora.z)
        for (let e = 0; e < 3; e++) cor.push(Math.min(255, foto.data[k + e] * luz))
      }
      if (q < gomos) { const b = base + q * 2; indice.push(b, b + 1, b + 2, b + 1, b + 3, b + 2) }
    }
    feitos++
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('aRumo', new THREE.Float32BufferAttribute(tg, 3))
  g.setAttribute('aLado', new THREE.Float32BufferAttribute(lado, 1))
  g.setAttribute('aCor', new THREE.BufferAttribute(new Uint8Array(cor), 3, true))
  g.setIndex(indice)
  return g
}

const lerFoto = (imagem, reduz = 1) => {
  const c = document.createElement('canvas')
  c.width = imagem.width / reduz
  c.height = imagem.height / reduz
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(imagem, 0, 0, c.width, c.height)
  return x.getImageData(0, 0, c.width, c.height)
}

/** Cada ponto nasce em um lugar da pele, da camisa ou do cabelo, com a cor dali, e já sabe seu lugar na passagem. */
function semear(fontes, alvo, total) {
  const [p, cor, w, destino] = [new Float32Array(total * 3), new Uint8Array(total * 3), new Float32Array(total), new Float32Array(total * 3)]
  // Só o que se vê de frente; triângulos maiores recebem mais pontos.
  const tri = []
  let soma = 0
  fontes.forEach(({ g }, n) => {
    const [q, x] = [g.attributes.position.array, g.index.array]
    for (let i = 0; i < x.length; i += 3) {
      const [a, b, c] = [x[i] * 3, x[i + 1] * 3, x[i + 2] * 3]
      const area = (q[b] - q[a]) * (q[c + 1] - q[a + 1]) - (q[c] - q[a]) * (q[b + 1] - q[a + 1])
      if (area > 1e-7) tri.push([(soma += area), n, x[i], x[i + 1], x[i + 2]])
    }
  })
  for (let i = 0, voltas = 0; i < total && voltas < total * 20; voltas++) {
    const r = Math.random() * soma
    let [de, ate] = [0, tri.length - 1]
    while (de < ate) { const m = (de + ate) >> 1; if (tri[m][0] < r) de = m + 1; else ate = m }
    const [, n, ...v] = tri[de]
    const { g, foto } = fontes[n]
    let [s, t] = [Math.random(), Math.random()]
    if (s + t > 1) [s, t] = [1 - s, 1 - t]
    const k3 = [1 - s - t, s, t]
    const em = (nome, e) => { const at = g.attributes[nome]; return k3.reduce((x, k, j) => x + k * at.getComponent(v[j], e), 0) }
    const k = (Math.floor((1 - em('uv', 1)) * (foto.height - 1)) * foto.width + Math.floor(em('uv', 0) * (foto.width - 1))) * 4
    if (foto.data[k + 3] < 200 || em('aBorda', 0) < 0.4) continue
    const b = Math.floor(Math.random() * alvo.count)
    for (let e = 0; e < 3; e++) {
      p[i * 3 + e] = em('position', e)
      cor[i * 3 + e] = foto.data[k + e]
      destino[i * 3 + e] = alvo.array[b * 3 + e]
    }
    w[i++] = em('aPeso', 0)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(p, 3))
  g.setAttribute('aCor', new THREE.BufferAttribute(cor, 3, true))
  g.setAttribute('aPeso', new THREE.BufferAttribute(w, 1))
  g.setAttribute('aCerebro', new THREE.BufferAttribute(destino, 3))
  g.setAttribute('aSorte', new THREE.BufferAttribute(Float32Array.from({ length: total }, Math.random), 1))
  return g
}

const num = (v) => v.toFixed(6)
/** Onde cada ponto cai na foto e quanto a foto manda ali: 1 de frente, 0 com a cabeça virada. */
const fotoVert = /* glsl */ `
varying vec2 vFoto;varying float vReta;
vec2 naFoto(vec3 p){float z=p.z/${num(K)}+(${num(origem[2])});vec2 q=(p.xy/${num(K)}+vec2(${num(origem[0])},${num(origem[1])}))/((${num(origem[2])}/z)*(1.-p.z/uLonge));
return vec2((${num(cx)}+${num(f)}*q.x/-z)/800.,1.-(${num(cy)}-${num(f)}*q.y/-z)/${num(altura)});}
float virado(float w){vec3 c=(modelMatrix*vec4(mover(vec3(0.,.35,.2),w),1.)).xyz;return degrees(acos(clamp(dot(normalize(mat3(modelMatrix)*giro(w)[2]),normalize(cameraPosition-c)),-1.,1.)));}
float reta(){return 1.-smoothstep(${num(FOTO_ATE[0])},${num(FOTO_ATE[1])},virado(1.));}`
/** Enquanto a foto manda, nada da cabeça aparece fora do contorno dela. O topo do cabelo, que a foto corta, é sempre da casca. */
const fotoFrag = /* glsl */ `
uniform sampler2D uFoto;varying vec2 vFoto;varying float vReta;
float topo(){return smoothstep(${num(1 - (frente.topo + 5) / altura)},${num(1 - (frente.topo + 34) / altura)},vFoto.y);}
float recorte(){return mix(1.,smoothstep(.25,.8,texture2D(uFoto,vFoto).a),vReta*topo());}`

const luzVert = /* glsl */ `
varying mat3 vGiro,vCena;varying vec3 vL,vA,vM;varying float vFica;
/** Quantos graus a cabeça está virada para a direita da tela, contando de quem olha. */
float lado(){vec3 c=(modelMatrix*vec4(mover(vec3(0.,.35,.2),1.),1.)).xyz,d=(cameraPosition-c)*(mat3(modelMatrix)*giro(1.));return -degrees(atan(d.x,d.z));}
float vista(float l){return clamp((l-${num(VISTA[0])})/${num(VISTA[1] - VISTA[0])},0.,1.);}
/** O estúdio fica preso à direção da câmera, para o retrato em repouso ter exatamente a luz da foto. */
mat3 estudio(){vec3 d=normalize(cameraPosition-modelMatrix[3].xyz);float a=atan(d.x,d.z),c=cos(a),s=sin(a);return mat3(c,0.,s,0.,1.,0.,-s,0.,c);}
vec4 pousar(vec3 p,float w){vL=p;vFica=1.-smoothstep(.55,.9,vista(abs(lado())));vA=normal;mat3 m=mat3(modelMatrix)/length(modelMatrix[0].xyz);vCena=estudio();vGiro=m*giro(w);vec4 q=modelMatrix*vec4(mover(p,w),1.);vM=cameraPosition-q.xyz;return q;}`
/** Quanto da luz muda quando a cabeça vira. Pouco: a cor do rosto tem que ser a mesma para onde quer que ele olhe. */
const RELUZ = 0.25
const luzFrag = /* glsl */ `
uniform float uSumir,uForca;uniform vec3 uLuz,uEsquerda,uDireita;varying mat3 vGiro,vCena;varying vec3 vL,vA,vM;varying float vFica;
/** Luz de contorno. A vista de lado não usa: a borda dela já é a da imagem. */
float contorno=1.;
const vec3 CHAVE=vec3(-.56,.38,.74);
float difusa(vec3 n){return .42+.9*pow(clamp(dot(n,CHAVE)*.62+.38,0.,1.),1.4);}
float brilho(vec3 n,vec3 v,float p){return pow(max(dot(n,normalize(CHAVE+v)),0.),p);}
vec3 acender(vec3 c,vec3 n0,float dureza,float forca){
  // A luz da foto já está na cor. Aqui entra só a diferença entre a pose da foto e a pose de agora.
  vec3 n=normalize(vCena*(vGiro*n0)),v=normalize(vCena*vM),z=vec3(0.,0.,1.);
  n=normalize(mix(n0,n,${num(RELUZ)}));c*=clamp(difusa(n)/difusa(n0),.35,1.75);
  c+=vec3(1.,.93,.86)*max(brilho(n,v,dureza)-brilho(n0,z,dureza),-.25*c.g)*forca*smoothstep(.02,.35,c.r);
  float ponta=max(dot(n,normalize(uLuz)),0.);c*=.9+.2*ponta*ponta;
  float rim=pow(1.-clamp(dot(n,v),0.,1.),2.4);
  return c+(uEsquerda*smoothstep(.1,-.9,n.x)+uDireita*smoothstep(.2,1.,n.x)*.35)*rim*contorno*uForca*smoothstep(.01,.3,c.r);}
float queimar(){float o=onda(vL)-uSumir*1.12+.02;if(uSumir>.001&&o<0.)discard;return o;}
/** Quando a vista de lado cobre tudo, o que está embaixo dela some: assim nada sobra para fora do contorno. */
vec4 fechar(vec3 c,float a,float o){a*=vFica;if(a<.004)discard;c=semTom(c);if(uSumir>.001)c+=vec3(1.5,.62,.3)*(1.-smoothstep(0.,.05,o))*1.4;return vec4(c,a);}
/** Poros e fios: o claro-escuro fino da própria foto inclina a superfície. */
float fino(sampler2D t,vec2 u){const vec3 l=vec3(.3,.59,.11);return dot(texture2D(t,u).rgb,l)-dot(texture2D(t,u,3.).rgb,l);}
vec3 relevo(sampler2D t,vec2 u,vec3 n,float k){
  vec2 dx=dFdx(u),dy=dFdy(u);float h=fino(t,u);vec2 d=vec2(fino(t,u+dx)-h,fino(t,u+dy)-h)*k;
  vec3 px=dFdx(vL),py=dFdy(vL),a=cross(py,n),b=cross(n,px);float e=dot(px,a);
  vec3 g=(a*d.x+b*d.y)*sign(e);return normalize(max(abs(e),1e-9)*n-g);}`
const peleVert = comum + luzVert + fotoVert + /* glsl */ `
attribute float aPeso,aBorda;varying vec2 vUv;varying float vB,vVira,vPescoco;
void main(){vUv=uv;vB=aBorda;vFoto=naFoto(position);vReta=reta();vVira=smoothstep(${num(MAXILAR[0])},${num(MAXILAR[1])},virado(1.));gl_Position=projectionMatrix*viewMatrix*pousar(position,aPeso);
// A vista de lado não traz a camisa: a da malha continua. O pescoço sai junto com o rosto, menos no esfumado de baixo.
vPescoco=mix(1.,vFica,smoothstep(.8,1.,aBorda));vFica=mix(1.,vFica,smoothstep(.3,.8,aPeso));}`
const peleFrag = comum + semTom + luzFrag + fotoFrag + palpebras(altura) + /* glsl */ `
uniform sampler2D uPele;varying vec2 vUv;varying float vB,vVira,vPescoco;
void main(){
  vec4 t=texture2D(uPele,vUv);float a=t.a*vB,pescoco=mix(1.,min(1.,vPescoco/max(vFica,.001)),smoothstep(.1,.25,t.r));
  if(vUv.y>.25)a=vB*recorte()*smoothstep(mix(.86,.02,vVira),mix(1.,.3,vVira),t.a);a*=pescoco;if(a<.012)discard;float o=queimar();
  vec3 n=relevo(uPele,vUv,normalize(vA),.006);
  gl_FragColor=fechar(vUv.y>.25?acender(piscada(t.rgb,vFoto),n,26.,.16*step(vUv.x,.75)):acender(t.rgb,n,26.,0.),a,o);}`
const frenteVert = comum + luzVert + fotoVert + /* glsl */ `
attribute float aPeso,aBorda,aFirme;varying float vB;
void main(){vFoto=uv;float g=virado(1.);vB=aBorda;
vReta=1.-smoothstep(mix(${num(FOTO_ATE[2])},${num(FOTO_ATE[0])},aFirme),mix(${num(FOTO_ATE[3])},${num(FOTO_ATE[1])},aFirme),g);
vec4 q=pousar(position,aPeso);q.xyz+=normalize(vM)*mix(.14,1.3,vReta*vReta)*length(modelMatrix[0].xyz);
gl_Position=g<${num(FOTO_ATE[1])}?projectionMatrix*viewMatrix*q:vec4(2.,2.,2.,1.);}`
const frenteFrag = comum + semTom + luzFrag + fotoFrag + palpebras(altura) + /* glsl */ `
varying float vB;
void main(){vec4 t=texture2D(uFoto,vFoto);float a=t.a*vB*vReta*topo();if(a<.004)discard;float o=queimar();
gl_FragColor=fechar(acender(piscada(t.rgb,vFoto),normalize(vA),26.,.08),a,o);}`
/** A vista de lado já sai do forno com a cor e a luz da foto de frente: aqui ela é iluminada igual a ela. */
const vistaVert = comum + luzVert + fotoVert + /* glsl */ `
uniform float uLado;attribute float aPeso;varying vec2 vUv;varying float vEntra;
void main(){vUv=uv;vFoto=naFoto(position);vEntra=smoothstep(0.,.6,vista(sign(uLado)*lado()));
vec4 q=pousar(position,aPeso);vFica=1.;gl_Position=vEntra>0.?projectionMatrix*viewMatrix*q:vec4(2.,2.,2.,1.);}`
const vistaFrag = comum + semTom + luzFrag + palpebras(altura) + /* glsl */ `
uniform sampler2D uVistaFoto;varying vec2 vUv,vFoto;varying float vEntra;
void main(){vec4 t=texture2D(uVistaFoto,vUv);float a=t.a*vEntra;if(a<.004)discard;float o=queimar();contorno=0.;
gl_FragColor=fechar(acender(piscada(t.rgb,vFoto),normalize(vA),26.,.08),a,o);}`
const cascaFrag = comum + semTom + luzFrag + fotoFrag + /* glsl */ `
uniform sampler2D uCabelo;varying vec2 vUv;varying float vB;
void main(){
  vec4 t=texture2D(uCabelo,vUv);vec3 g=normalize(vA);
  // Perto do contorno a casca se desfaz em fios, em vez de terminar em um corte.
  float nv=dot(normalize(vGiro*g),normalize(vM)),f=v1(vec3(vUv*vec2(300.,90.),0.));
  float a=t.a*smoothstep(0.,.2,nv+(f-.5)*.16)*recorte();if(a<.02)discard;float o=queimar();
  vec3 n=relevo(uCabelo,vUv,g,.02);
  gl_FragColor=fechar(acender(t.rgb,n,14.,.09),a,o);}`
/** Miolo da casca, um pouco menor e sem a borda macia: tapa o fundo atrás das mechas. */
const mioloVert = comum + luzVert + fotoVert + /* glsl */ `
attribute float aPeso;varying vec2 vUv;
void main(){vUv=uv;vFoto=naFoto(position);vReta=reta();gl_Position=projectionMatrix*viewMatrix*pousar(position-normal*.02,aPeso);}`
const mioloFrag = comum + semTom + luzFrag + fotoFrag + /* glsl */ `
uniform sampler2D uCabelo;varying vec2 vUv;
void main(){vec4 t=texture2D(uCabelo,vUv);float o=queimar();
// Por dentro ele é só sombra: é o que se vê entre a testa e a franja com a cabeça virada.
if(!gl_FrontFacing){if(t.a*recorte()<.5)discard;gl_FragColor=fechar(min(t.rgb*.4,vec3(.012,.009,.008)),1.,o);return;}
if(t.a*recorte()<.9||dot(t.rgb,vec3(.33))>.1)discard;gl_FragColor=fechar(acender(t.rgb,normalize(vA),14.,.03),1.,o);}`
const fioVert = comum + luzVert + fotoVert + /* glsl */ `
attribute vec3 aRumo,aCor;attribute float aLado;varying vec3 vCor;varying float vF,vLado;
void main(){vCor=pow(aCor,vec3(2.2));vLado=sign(aLado);vec4 q=pousar(position,1.);vec3 r=normalize(vGiro*aRumo),l=normalize(cross(r,normalize(vM)));
q.xyz+=l*aLado*.0046*(1.-reta()*smoothstep(${num(1 - (frente.topo + 5) / altura)},${num(1 - (frente.topo + 34) / altura)},naFoto(position).y))*length(modelMatrix[0].xyz);vF=abs(aLado);gl_Position=projectionMatrix*viewMatrix*q;}`
const fioFrag = comum + semTom + luzFrag + /* glsl */ `
varying vec3 vCor;varying float vF,vLado;
void main(){float o=queimar();gl_FragColor=fechar(acender(vCor,normalize(vA),14.,.05),smoothstep(1.,.2,abs(vLado))*smoothstep(.12,.5,vF)*.8,o);}`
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
  vec3 frio=mix(vec3(1.,.55,.24),vec3(.55,.62,.42),step(.7,fract(aSorte*13.)));
  vec3 foto=semTom(pow(aCor,vec3(2.2)))+.012;
  vCor=mix(foto,frio*.75,smoothstep(.25,.85,c))+vec3(1.,.5,.25)*meio*pow(aSorte,6.)*1.2;
  float vive=step(o,uSumir*1.12)*step(smoothstep(.4,.62,uPensar),aSorte*.999)*smoothstep(0.,.12,uFormar);
  vF=mix(.35+.65*q,1.,c);
  gl_PointSize=min(uTamanho*mix(1.9,.45+aSorte*.6,max(smoothstep(0.,.4,c),1.-q))/-v.z,3.+aSorte*2.5)*uEscala;
  vF*=smoothstep(.15,1.,-v.z);
  if(vive<.02)gl_Position=vec4(2.,2.,2.,1.);
}`
const pontosFrag = /* glsl */ `varying vec3 vCor;varying float vF;
void main(){vec2 q=gl_PointCoord-.5;if(dot(q,q)>.25)discard;gl_FragColor=vec4(vCor*vF,1.);}`

export async function montar(uniforms, celular) {
  const imagem = (n) => new THREE.TextureLoader().loadAsync(`/models/${n}.webp`)
  const [malhaBruta, texPele, texCabelo] = await Promise.all([baixar('/models/eu-malha.bin'), imagem('eu-pele'), imagem('eu-cabelo')])
  for (const t of [texPele, texCabelo]) Object.assign(t, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 })
  Object.assign(uniforms, { uPele: { value: texPele }, uCabelo: { value: texCabelo }, uForca: { value: CONTORNO.forca }, uEsquerda: { value: new THREE.Vector3(...CONTORNO.esquerda) }, uDireita: { value: new THREE.Vector3(...CONTORNO.direita) }, uPivo: { value: new THREE.Vector3(...NUCA) } })
  const { g: corpo, raios } = lerMalha(malhaBruta, celular)
  const casca = lerCabelo(raios, celular)
  const [frenteBruta, texFoto, texOlhos] = await Promise.all([baixar('/models/eu-frente.bin'), imagem('eu-frente'), imagem('eu-piscada')])
  Object.assign(texOlhos, { colorSpace: THREE.SRGBColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter })
  Object.assign(texFoto, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 })
  Object.assign(uniforms, { uFoto: { value: texFoto }, uOlhos: { value: texOlhos }, uLonge: { value: LONGE[+celular] }, uLente: { value: LENTE } })
  const [fotoPele, fotoCabelo] = [lerFoto(texPele.image, 4), lerFoto(texCabelo.image, 2)]
  const retrato = new THREE.Group()
  const partes = [[corpo, peleVert, peleFrag, true], [casca, mioloVert, mioloFrag, true], [casca, peleVert, cascaFrag, true], [pentear(casca, fotoCabelo, celular ? 5000 : 14000), fioVert, fioFrag, false], [lerFrente(frenteBruta, lerFoto(texFoto.image, frente.passo), celular), frenteVert, frenteFrag, true]]
  const lados = await Promise.all(VISTAS.map(([nome]) => Promise.all([baixar(`/models/eu-${nome}.bin`), imagem(`eu-${nome}`)])))
  partes.forEach(([g, vertexShader, fragmentShader, transparent], i) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: transparent, side: transparent && vertexShader !== mioloVert ? THREE.FrontSide : THREE.DoubleSide }))
    m.renderOrder = 1 + i * 0.1
    m.frustumCulled = false
    retrato.add(m)
  })
  lados.forEach(([dados, foto], i) => {
    const [nome, graus] = VISTAS[i]
    Object.assign(foto, { colorSpace: THREE.SRGBColorSpace, anisotropy: 8 })
    const m = new THREE.Mesh(lerVista(dados, medidas.vistas[nome], celular), new THREE.ShaderMaterial({ uniforms: { ...uniforms, uVistaFoto: { value: foto }, uLado: { value: graus } }, vertexShader: vistaVert, fragmentShader: vistaFrag, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide }))
    m.renderOrder = 1.8
    m.frustumCulled = false
    retrato.add(m)
  })

  const poeira = new THREE.Points(semear([{ g: corpo, foto: fotoPele }, { g: casca, foto: fotoCabelo }], passagem(8000), celular ? 22000 : 60000), new THREE.ShaderMaterial({ uniforms, vertexShader: pontosVert, fragmentShader: pontosFrag }))
  poeira.frustumCulled = false
  return { retrato, poeira }
}
