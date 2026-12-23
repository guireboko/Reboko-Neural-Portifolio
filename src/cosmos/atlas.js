import * as THREE from 'three'
import { regioes } from '../data/cosmos'
import { ALCANCE, PARTES, esfera } from './esfera'
import { dado, fitas, ruido } from './fios'

/** Lê o cérebro esculpido por scripts/esculpir-cerebro.mjs: distância ao centro, sulco e sombra de cada ponto. */
export async function montarAtlas(celular) {
  const r = await fetch('/models/cortex.bin')
  if (!r.ok) throw new Error(`cortex.bin: ${r.status}`)
  const dados = await r.arrayBuffer()
  const esferas = new Map()
  let ja = 0
  const partes = {}
  for (const { nome, n, centro } of PARTES) {
    if (!esferas.has(n)) esferas.set(n, esfera(n))
    const { direcoes, indices, total } = esferas.get(n)
    const raio = new Uint16Array(dados, ja, total)
    const pos = new Float32Array(total * 3)
    for (let i = 0; i < total; i++) { const d = (raio[i] / 65535) * ALCANCE; for (let e = 0; e < 3; e++) pos[i * 3 + e] = centro[e] + direcoes[i * 3 + e] * d }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSulco', new THREE.BufferAttribute(new Uint8Array(dados, ja + total * 2, total), 1, true))
    g.setAttribute('aSombra', new THREE.BufferAttribute(new Uint8Array(dados, ja + total * 3, total), 1, true))
    g.setIndex(new THREE.BufferAttribute(indices, 1))
    g.computeVertexNormals()
    partes[nome] = g
    ja += total * 4
  }

  // Cada região pousa no ponto mais próximo da superfície de verdade.
  const pontos = regioes.map(({ parte, ponto: [x, y, z] }) => {
    const p = partes[parte].attributes.position
    let [melhor, menor] = [0, 9]
    for (let i = 0; i < p.count; i++) {
      const d = (p.getX(i) - x) ** 2 + (p.getY(i) - y) ** 2 + (p.getZ(i) - z) ** 2
      if (d < menor) { menor = d; melhor = i }
    }
    return new THREE.Vector3().fromBufferAttribute(p, melhor)
  })

  // Os tratos sobem um pouco acima das dobras para nunca atravessá-las.
  const lados = [partes.direito, partes.esquerdo].map((g) => g.attributes.position)
  const v = new THREE.Vector3()
  const alcance = (d) => {
    let r = 0
    for (const p of lados) for (let i = 0; i < p.count; i += 2) {
      v.fromBufferAttribute(p, i)
      const fala = v.dot(d)
      if (fala > r && fala * fala > 0.9965 * v.lengthSq()) r = fala
    }
    return r
  }
  const tratos = pontos.map((a, k) => {
    const b = pontos[(k + 1) % pontos.length]
    const [da, db] = [a.clone().normalize(), b.clone().normalize()]
    const angulo = da.angleTo(db)
    const n = 14
    const raios = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n
      const d = da.clone().multiplyScalar(Math.sin((1 - t) * angulo)).addScaledVector(db, Math.sin(t * angulo)).normalize()
      return { d, r: i === 0 ? a.length() : i === n ? b.length() : alcance(d) + 0.03 }
    })
    const lisos = raios.map(({ d, r }, i) => d.clone().multiplyScalar(i === 0 || i === n ? r : Math.max(r, (raios[i - 1].r + r + raios[i + 1].r) / 3) + Math.sin((i / n) * Math.PI) * 0.04))
    return new THREE.CatmullRomCurve3(lisos)
  })
  const s = dado(5)
  const linhas = tratos.flatMap((curva, qual) => Array.from({ length: celular ? 9 : 16 }, () => {
    const [k, a, afasta] = [s(), s() * 9, 0.02 + s() * 0.09]
    const n = 56
    const pontos = Array.from({ length: n + 1 }, (_, i) => {
      const t = i / n
      const p = curva.getPoint(t)
      const abre = Math.sin(t * Math.PI) ** 0.7 * afasta
      const lado = curva.getTangent(t).cross(v.copy(p).normalize()).normalize()
      const anda = a + t * 5
      return p.addScaledVector(lado, abre * Math.sin(anda) + (ruido(k * 50, t * 5, 2) - 0.5) * 0.06 * abre).addScaledVector(v.copy(p).normalize(), abre * 0.45 * (1 + Math.cos(anda)))
    })
    return { pontos, largura: 0.003 + s() ** 3 * 0.004, k, qual }
  }))

  // O tronco: um feixe que nasce entre os lobos e desce.
  const feixe = Array.from({ length: celular ? 60 : 120 }, () => {
    const [a, r, k] = [s() * Math.PI * 2, Math.sqrt(s()), s()]
    const pontos = Array.from({ length: 40 }, (_, i) => {
      const t = i / 39
      const largo = 0.25 - 0.1 * THREE.MathUtils.smoothstep(t, 0.16, 0.45) + 0.75 * THREE.MathUtils.smoothstep(t, 0.45, 1) ** 2
      const g = a + t * 0.9
      return new THREE.Vector3(Math.cos(g) * r * largo + (ruido(k * 60, t * 3, 1) - 0.5) * 0.2 * t, -0.3 - t * 2.85, -0.2 + Math.sin(g) * r * largo * 0.8)
    })
    return { pontos, largura: 0.006 + s() ** 3 * 0.014, k }
  })
  return { partes, pontos, tratos, malhaTratos: fitas(linhas), malhaFeixe: fitas(feixe) }
}
