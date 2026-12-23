// Esculpe o cérebro do site por conta própria, sem modelo de terceiros:
// lobos por formas simples somadas, dobras por um padrão que se organiza sozinho na superfície.
// node scripts/esculpir-cerebro.mjs
import { writeFile } from 'node:fs/promises'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { ALCANCE, PARTES, esfera } from '../src/cosmos/esfera.js'

let semente = 7
const sorte = () => { semente = (semente + 0x6d2b79f5) | 0; let t = Math.imul(semente ^ (semente >>> 15), 1 | semente); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

const elipse = (x, y, z, [cx, cy, cz], [rx, ry, rz]) => (Math.hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) * Math.min(rx, ry, rz)
const uniao = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25 }
const corta = (a, b, k) => -uniao(-a, -b, k)
const linha = (x, y, z, pontos) => {
  let menor = 9
  for (let i = 0; i < pontos.length - 1; i++) {
    const [a, b] = [pontos[i], pontos[i + 1]]
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
    const t = Math.min(1, Math.max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)))
    menor = Math.min(menor, Math.hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t))
  }
  return menor
}
/** Sulco lateral: separa o lobo temporal do frontal. */
const LATERAL = [[0.72, -0.5, 1.1], [1.12, -0.4, 0.82], [1.4, -0.24, 0.3], [1.46, 0.02, -0.5]]
const hemisferio = (x, y, z) => {
  let d = elipse(x, y, z, [0.56, 0.2, -0.05], [0.86, 0.96, 1.6])
  d = uniao(d, elipse(x, y, z, [0.46, 0.12, 0.85], [0.72, 0.74, 0.82]), 0.25)
  d = uniao(d, elipse(x, y, z, [0.5, 0, -1.1], [0.52, 0.7, 0.66]), 0.25)
  d = corta(d, -(y + 0.42 + 0.12 * Math.max(0, z)), 0.22)
  d = uniao(d, elipse(x, y, z, [0.95, -0.55, 0.12], [0.42, 0.38, 1.02]), 0.1)
  d = corta(d, -(linha(x, y, z, LATERAL) - 0.05), 0.1)
  return corta(d, 0.012 - x, 0.085)
}
const FORMAS = {
  direito: (x, y, z) => hemisferio(-x, y, z),
  esquerdo: hemisferio,
  cerebelo: (x, y, z) => uniao(elipse(x, y, z, [0.46, -0.86, -0.7], [0.62, 0.48, 0.64]), elipse(x, y, z, [-0.46, -0.86, -0.7], [0.62, 0.48, 0.64]), 0.12),
}

function vizinhos(indices, total) {
  const lista = Array.from({ length: total }, () => new Set())
  for (let i = 0; i < indices.length; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { lista[indices[i + a]].add(indices[i + b]); lista[indices[i + b]].add(indices[i + a]) }
  return lista.map((s) => [...s])
}

/** Espalha um valor pela superfície, como calor. `area` é a variância desejada. */
function difusor(pos, viz) {
  const n = viz.length
  const inicio = new Uint32Array(n + 1)
  viz.forEach((v, i) => { inicio[i + 1] = inicio[i] + v.length })
  const alvo = Uint32Array.from(viz.flat())
  const peso = new Float32Array(alvo.length)
  const passo = 3e-5
  for (let i = 0; i < n; i++) {
    let soma = 0
    for (let k = inicio[i]; k < inicio[i + 1]; k++) {
      const j = alvo[k]
      peso[k] = (passo * 2) / 3 / Math.max(1e-7, (pos[i * 3] - pos[j * 3]) ** 2 + (pos[i * 3 + 1] - pos[j * 3 + 1]) ** 2 + (pos[i * 3 + 2] - pos[j * 3 + 2]) ** 2)
      soma += peso[k]
    }
    if (soma > 0.6) for (let k = inicio[i]; k < inicio[i + 1]; k++) peso[k] *= 0.6 / soma
  }
  return (u, area) => {
    let a = Float32Array.from(u)
    let b = new Float32Array(n)
    for (let t = Math.max(1, Math.round(area / passo)); t > 0; t--) {
      for (let i = 0; i < n; i++) {
        let s = 0
        for (let k = inicio[i]; k < inicio[i + 1]; k++) s += peso[k] * (a[alvo[k]] - a[i])
        b[i] = a[i] + s
      }
      ;[a, b] = [b, a]
    }
    return a
  }
}
const normalizar = (u) => { const m = Math.sqrt(u.reduce((s, v) => s + v * v, 0) / u.length); return u.map((v) => v / m) }

const prontas = PARTES.map(({ nome, n, centro }) => {
  const { direcoes, indices, total } = esfera(n)
  const forma = FORMAS[nome]
  const raio = new Float32Array(total)
  for (let i = 0; i < total; i++) {
    const [x, y, z] = [direcoes[i * 3], direcoes[i * 3 + 1], direcoes[i * 3 + 2]]
    const d = (r) => forma(centro[0] + x * r, centro[1] + y * r, centro[2] + z * r)
    let r = ALCANCE
    while (r > 0.02 && d(r) > 0) r -= 0.01
    let [a, b] = [r, r + 0.01]
    for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (d(m) > 0) b = m; else a = m }
    raio[i] = a
  }
  const lugar = () => { const p = new Float32Array(total * 3); for (let i = 0; i < total * 3; i++) p[i] = centro[i % 3] + direcoes[i] * raio[(i / 3) | 0]; return p }
  const base = lugar()
  const viz = vizinhos(indices, total)
  const espalhar = difusor(base, viz)
  const sulco = new Float32Array(total)
  if (nome === 'cerebelo') {
    const torto = normalizar(espalhar(Float32Array.from({ length: total }, () => sorte() - 0.5), 0.02))
    for (let i = 0; i < total; i++) sulco[i] = Math.abs(Math.sin((base[i * 3 + 1] * 1.0 + Math.abs(base[i * 3]) * 0.22 + torto[i] * 0.012) * 34))
    for (let i = 0; i < total; i++) raio[i] -= 0.035 * (1 - sulco[i])
  } else {
    // Dobras: a faixa nasce correndo da frente para trás, como no lobo frontal, e o ruído a quebra em curvas.
    const LARGURA = 0.215
    const s1 = Math.log(3) / (2 * (2 * Math.PI / LARGURA) ** 2)
    const ruido = normalizar(espalhar(Float32Array.from({ length: total }, () => sorte() - 0.5), s1))
    let u = Float32Array.from({ length: total }, (_, i) => 0.55 * Math.cos((Math.atan2(Math.abs(base[i * 3]) - 0.1, base[i * 3 + 1] + 0.35) * 1.12 * 2 * Math.PI) / LARGURA) + ruido[i])
    for (let volta = 0; volta < 34; volta++) {
      const a = espalhar(u, s1)
      const b = espalhar(a, 2 * s1)
      u = normalizar(a.map((v, i) => v - b[i]))
      if (volta < 33) u = u.map((v) => Math.tanh(v * 1.4))
    }
    const fundo = normalizar(espalhar(Float32Array.from({ length: total }, () => sorte() - 0.5), 0.03))
    for (let i = 0; i < total; i++) {
      sulco[i] = Math.min(1, Math.max(0, 0.5 + 0.42 * u[i])) ** 0.4
      raio[i] -= 0.088 * (1 + 0.22 * Math.max(-1.5, Math.min(1.5, fundo[i]))) * (1 - sulco[i])
    }
  }
  console.log(nome, total, 'pontos')
  return { raio, sulco, indices, total, pos: lugar() }
})

// Sombra: quanto de céu cada ponto enxerga, com as três partes juntas.
const junta = new THREE.BufferGeometry()
const todos = new Float32Array(prontas.reduce((s, p) => s + p.pos.length, 0))
const indice = new Uint32Array(prontas.reduce((s, p) => s + p.indices.length, 0))
let [vp, vi] = [0, 0]
for (const p of prontas) { todos.set(p.pos, vp * 3); p.indices.forEach((v, i) => { indice[vi + i] = v + vp }); vp += p.total; vi += p.indices.length }
junta.setAttribute('position', new THREE.BufferAttribute(todos, 3)).setIndex(new THREE.BufferAttribute(indice, 1))
junta.computeVertexNormals()
const normais = junta.attributes.normal
const arvore = new MeshBVH(junta)
const raioLuz = new THREE.Ray()
const nv = new THREE.Vector3()
let ja = 0
const saida = prontas.map((p) => {
  const sombra = new Uint8Array(p.total)
  for (let i = 0; i < p.total; i++) {
    nv.fromBufferAttribute(normais, ja + i)
    let luz = 0
    for (let k = 0; k < 72; k++) {
      raioLuz.direction.set(sorte() * 2 - 1, sorte() * 2 - 1, sorte() * 2 - 1)
      if (raioLuz.direction.lengthSq() > 1) { k--; continue }
      raioLuz.direction.normalize().add(nv).normalize()
      raioLuz.origin.fromArray(p.pos, i * 3).addScaledVector(nv, 0.004)
      const bate = arvore.raycastFirst(raioLuz, THREE.DoubleSide, 0, 1.1)
      luz += bate ? Math.min(1, bate.distance / 1.1) ** 1.2 : 1
    }
    sombra[i] = Math.round((luz / 72) * 255)
  }
  ja += p.total
  return Buffer.concat([Buffer.from(Uint16Array.from(p.raio, (r) => Math.round((r / ALCANCE) * 65535)).buffer), Buffer.from(Uint8Array.from(p.sulco, (s) => Math.round(s * 255))), Buffer.from(sombra)])
})
const arquivo = Buffer.concat(saida)
await writeFile(new URL('../public/models/cortex.bin', import.meta.url), arquivo)
console.log('cortex.bin', arquivo.length, 'bytes')
