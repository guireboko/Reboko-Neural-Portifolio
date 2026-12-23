import * as THREE from 'three'

/** Sorteio com semente: o mesmo desenho em toda visita. */
export const dado = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }

const tang = new THREE.Vector3()
/** Junta várias linhas em uma malha de fitas. Cada linha: pontos, largura, k (sorte) e qual (grupo). */
export function fitas(linhas) {
  const [pos, tan, fio, qual, indice] = [[], [], [], [], []]
  for (const { pontos, largura, k = 0, qual: q = 0 } of linhas) {
    const n = pontos.length
    pontos.forEach((p, i) => {
      tang.subVectors(pontos[Math.min(n - 1, i + 1)], pontos[Math.max(0, i - 1)]).normalize()
      const base = pos.length / 3
      for (const lado of [-1, 1]) {
        pos.push(p.x, p.y, p.z)
        tan.push(tang.x, tang.y, tang.z)
        fio.push(lado, i / (n - 1), k, largura)
        qual.push(q)
      }
      if (i < n - 1) indice.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
    })
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aTang', new THREE.Float32BufferAttribute(tan, 3))
  g.setAttribute('aFio', new THREE.Float32BufferAttribute(fio, 4))
  g.setAttribute('aTrato', new THREE.Float32BufferAttribute(qual, 1))
  g.setIndex(indice)
  return g
}

const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }
/** Ruído de valor suave, de 0 a 1. */
export function ruido(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)]
  const [a, b, c] = [x - i, y - j, z - k].map((v) => v * v * (3 - 2 * v))
  const m = (p, q, t) => p + (q - p) * t
  const face = (e) => m(m(h(i, j, k + e), h(i + 1, j, k + e), a), m(h(i, j + 1, k + e), h(i + 1, j + 1, k + e), a), b)
  return m(face(0), face(1), c)
}
