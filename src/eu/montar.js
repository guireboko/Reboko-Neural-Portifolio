import * as THREE from 'three'
import { cabeca, fios, orelha, tronco, oculos } from './malhas'
import { dissolver, materiaisCerebro } from './materiais'

const baixar = async (endereco) => {
  const r = await fetch(endereco)
  if (!r.ok) throw new Error(`${endereco}: ${r.status}`)
  return r.arrayBuffer()
}

function semear(malha, cerebro, total) {
  const [origem, normais, alvo] = [malha.attributes.position, malha.attributes.normal, cerebro.attributes.position]
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const pos2 = new Float32Array(total * 3)
  const sorte = Float32Array.from({ length: total }, Math.random)
  for (let i = 0; i < total; i++) {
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

export async function montar(uniforms, celular) {
  const [eu, bruto, pele] = await Promise.all([baixar('/models/eu.bin'), baixar('/models/cerebro.bin'), new THREE.TextureLoader().loadAsync('/models/eu-pele.webp')])
  const raios = 360 * 271
  const forma = cabeca(Float32Array.from(new Uint16Array(eu, 0, raios), (v) => v / 200), new Uint8Array(eu, raios * 2))
  Object.assign(pele, { flipY: false, colorSpace: THREE.SRGBColorSpace, anisotropy: 8 })

  const sumir = uniforms.uSumir
  const fisico = (extra) => new THREE.MeshPhysicalMaterial({ roughness: 0.52, ...extra })
  const malha = (g, m) => Object.assign(new THREE.Mesh(g, m), { castShadow: true, receiveShadow: true })
  const cabecaToda = new THREE.Group()
  cabecaToda.add(malha(forma.g, dissolver(fisico({ map: pele, sheen: 0.3, sheenRoughness: 0.5, sheenColor: '#ff9a7a' }), sumir)))
  cabecaToda.add(malha(fios(forma, celular ? 17000 : 34000), dissolver(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.44, side: THREE.DoubleSide }), sumir, { normalFixa: true })))
  for (const lado of [-1, 1]) cabecaToda.add(malha(orelha(lado), dissolver(fisico({ vertexColors: true, side: THREE.DoubleSide }), sumir)))
  const armacao = oculos()
  cabecaToda.add(armacao)
  const { pescoco, camiseta } = tronco()
  const corpo = new THREE.Group()
  corpo.add(malha(pescoco, dissolver(fisico({ vertexColors: true }), sumir, { corte: 'if (length(vec2(vLugar.x / .84, (vLugar.y + .98) / .76)) > 1. && vLugar.y < -1.06) discard;' })))
  corpo.add(malha(camiseta, dissolver(new THREE.MeshStandardMaterial({ vertexColors: true, alphaTest: 0.5, roughness: 0.9, side: THREE.DoubleSide }), sumir)))

  const [quantos, ligacoes] = new Uint32Array(bruto, 0, 2)
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(bruto, 8, quantos * 3), (v) => (v / 32767) * 1.75), 3))
  const rede = g.clone().setIndex(new THREE.BufferAttribute(new Uint16Array(bruto.slice(8 + quantos * 6)), 1))
  if (rede.index.count !== ligacoes) throw new Error('cérebro incompleto')
  const { pontos, linhas } = materiaisCerebro(uniforms)
  const cerebro = new THREE.Group()
  cerebro.add(new THREE.LineSegments(rede, linhas), new THREE.Points(g, pontos))
  return { cabeca: cabecaToda, armacao, corpo, cerebro, poeira: semear(forma.g, g, celular ? 14000 : 34000) }
}
