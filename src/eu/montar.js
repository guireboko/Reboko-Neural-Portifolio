import * as THREE from 'three'
import { K, materialPele, olho } from './pele'
import { fios, pelos, materialCabelo } from './cabelo'
import { camiseta, materialPano, oculos } from './roupa'
import medidas from './medidas.json'
import { dissolver, materiaisCerebro } from './materiais'

const baixar = async (endereco) => {
  const r = await fetch(endereco)
  if (!r.ok) throw new Error(`${endereco}: ${r.status}`)
  return r.arrayBuffer()
}

function semear(malhas, cerebro, total) {
  const alvo = cerebro.attributes.position
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const pos2 = new Float32Array(total * 3)
  const sorte = Float32Array.from({ length: total }, Math.random)
  for (let i = 0; i < total; i++) {
    const { position: origem, normal: normais } = malhas[i % 5 < 3 ? 0 : 1].attributes
    const a = Math.floor(Math.random() * origem.count)
    const b = Math.floor(Math.random() * alvo.count)
    for (let e = 0; e < 3; e++) {
      pos[i * 3 + e] = origem.array[a * 3 + e]
      nor[i * 3 + e] = normais.array[a * 3 + e]
      pos2[i * 3 + e] = alvo.array[b * 3 + e]
    }
  }
  const g = new THREE.BufferGeometry()
  for (const [nome, dados, n] of [['position', pos, 3], ['aNormal', nor, 3], ['aCerebro', pos2, 3], ['aSorte', sorte, 1]]) g.setAttribute(nome, new THREE.BufferAttribute(dados, n))
  return g
}

/** Cabeça de ICT-FaceKit (MIT) ajustada às fotos. Posições em centímetros. */
function lerCabeca(dados) {
  const [n, tris, nUv, nPisca] = new Uint32Array(dados, 0, 4)
  let i = 16
  const ler = (Tipo, total) => { const a = new Tipo(dados.slice(i, i + total * 2)); i += total * 2; return a }
  const pos = Float32Array.from(ler(Int16Array, n * 3), (v) => v / 1500)
  const nor = Float32Array.from(ler(Int16Array, n * 3), (v) => v / 32767)
  const ao = ler(Uint16Array, n)
  const uv = ler(Uint16Array, nUv * 2)
  const cantos = ler(Uint16Array, tris * 6)
  const quais = ler(Uint16Array, nPisca)
  const quanto = ler(Int16Array, nPisca * 3)
  const pisca = new Float32Array(n * 3)
  quais.forEach((v, j) => { for (let e = 0; e < 3; e++) pisca[v * 3 + e] = quanto[j * 3 + e] / 3000 })
  const vistos = new Map()
  const [p, q, t, o, d, indice] = [[], [], [], [], [], []]
  for (let c = 0; c < cantos.length; c += 2) {
    const [v, u] = [cantos[c], cantos[c + 1]]
    const chave = v * 65536 + u
    if (!vistos.has(chave)) {
      vistos.set(chave, o.length)
      for (let e = 0; e < 3; e++) { p.push(pos[v * 3 + e] * K); q.push(nor[v * 3 + e]); d.push(pisca[v * 3 + e] * K) }
      t.push(uv[u * 2] / 65534, 1 - uv[u * 2 + 1] / 32767)
      o.push(ao[v] / 65535)
    }
    indice.push(vistos.get(chave))
  }
  const g = new THREE.BufferGeometry()
  for (const [nome, d, tam] of [['position', p, 3], ['normal', q, 3], ['uv', t, 2], ['ao', o, 1]]) g.setAttribute(nome, new THREE.Float32BufferAttribute(d, tam))
  g.setIndex(indice)
  g.morphTargetsRelative = true
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(d, 3)]
  return { g, pos, nor, cantos }
}

/** Os olhos seguem um ponto da cena, com pequenos desvios e piscadas. */
function olharPara(cabeca, olhos, palpebras) {
  const v = new THREE.Vector3()
  const meio = olhos[0].position.clone().add(olhos[1].position).multiplyScalar(0.5)
  let [desvioX, desvioY, troca, piscada] = [0, 0, 0, 2.5]
  return (ponto, t, calmo = false) => {
    if (!calmo && t > troca) {
      desvioX = (Math.random() - 0.5) * 0.07
      desvioY = (Math.random() - 0.5) * 0.04
      troca = t + 0.7 + Math.random() * 2.2
    }
    for (const o of olhos) {
      // Direção única para os dois olhos; de perto, mirar no ponto exato deixaria vesgo.
      cabeca.worldToLocal(v.copy(ponto)).sub(meio).normalize()
      const vale = THREE.MathUtils.smoothstep(v.z, 0.1, 0.7)
      v.set(THREE.MathUtils.clamp(v.x * vale + desvioX, -0.42, 0.42), THREE.MathUtils.clamp(v.y * vale + desvioY, -0.2, 0.16), 1).normalize()
      o.userData.olhar.lerp(v, calmo ? 1 : 0.35).normalize()
    }
    if (t > piscada + 0.17) piscada = t + (Math.random() < 0.15 ? 0.12 : 2.2 + Math.random() * 3.6)
    const fecha = calmo || t < piscada ? 0 : Math.sin(((t - piscada) / 0.17) * Math.PI)
    for (const p of palpebras) p.morphTargetInfluences[0] = fecha * 1.16
  }
}

export async function montar(uniforms, celular) {
  const [eu, bruto, pele] = await Promise.all([baixar('/models/eu.bin'), baixar('/models/cerebro.bin'), new THREE.TextureLoader().loadAsync('/models/eu-pele.webp')])
  const forma = lerCabeca(eu)
  Object.assign(pele, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8 })

  const material = (m, nome) => dissolver(m, uniforms.uSumir, nome)
  const malha = (g, m) => Object.assign(new THREE.Mesh(g, m), { castShadow: true, receiveShadow: true })
  const cabecaToda = new THREE.Group()
  const rosto = malha(forma.g, material(materialPele(pele), 'pele'))
  cabecaToda.add(rosto)
  const olhos = []
  medidas.olhos.forEach(({ c, r }, i) => {
    const o = olho(c, r, new THREE.Vector3(i ? 0.03 : -0.03, -0.02, 1))
    material(o.material, 'olho')
    o.receiveShadow = true
    cabecaToda.add(o)
    olhos.push(o)
  })
  const cabelo = fios(forma.pos, forma.nor, forma.cantos, celular ? { mechas: 1100, porMecha: 15, curtos: 7000, SEG: 8, grossura: 1.6 } : {})
  cabecaToda.add(malha(cabelo, material(materialCabelo(), 'cabelo')))
  const fininhos = new THREE.Mesh(pelos(forma.pos, forma.nor), material(materialCabelo(0), 'pelos'))
  cabecaToda.add(fininhos)
  const brinco = new THREE.MeshPhysicalMaterial({ color: '#e9edf2', metalness: 1, roughness: 0.12, envMapIntensity: 2.5 })
  const armacao = oculos()
  for (const lado of [1, -1]) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), brinco)
    b.position.set(lado * medidas.lobo[0], medidas.lobo[1], medidas.lobo[2])
    armacao.add(b)
  }
  cabecaToda.add(armacao)
  const corpo = new THREE.Group()
  const { g: pano, gola } = camiseta()
  const tecido = material(materialPano(), 'pano')
  corpo.add(malha(pano, tecido), malha(gola, tecido))

  const [quantos, ligacoes] = new Uint32Array(bruto, 0, 2)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bruto, 8, quantos * 3), (v) => (v / 32767) * 1.75), 3))
  const rede = g.clone().setIndex(new THREE.BufferAttribute(new Uint16Array(bruto.slice(8 + quantos * 6)), 1))
  if (rede.index.count !== ligacoes) throw new Error('cérebro incompleto')
  const { pontos, linhas } = materiaisCerebro(uniforms)
  const cerebro = new THREE.Group()
  cerebro.add(new THREE.LineSegments(rede, linhas), new THREE.Points(g, pontos))
  return { cabeca: cabecaToda, olhar: olharPara(cabecaToda, olhos, [rosto, fininhos]), armacao, corpo, cerebro, poeira: semear([forma.g, cabelo], g, celular ? 14000 : 34000) }
}
