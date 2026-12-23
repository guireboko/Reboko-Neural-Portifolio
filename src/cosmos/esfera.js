/** As partes do cérebro: cada ponto fica em uma direção a partir do centro, e o arquivo guarda só a distância. */
export const PARTES = [
  { nome: 'direito', n: 80, centro: [-0.6, -0.05, 0] },
  { nome: 'esquerdo', n: 80, centro: [0.6, -0.05, 0] },
  { nome: 'cerebelo', n: 48, centro: [0, -0.84, -0.7] },
]
export const ALCANCE = 2.6

/** Esfera de triângulos quase iguais, sem pontos repetidos. A ordem é sempre a mesma, no script e no navegador. */
export function esfera(n) {
  const f = (1 + Math.sqrt(5)) / 2
  const cantos = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]]
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]]
  const total = 10 * n * n + 2
  const direcoes = new Float32Array(total * 3)
  const indices = new Uint16Array(faces.length * n * n * 3)
  const vistos = new Map()
  let quantos = 0
  let k = 0
  const ponto = (face, i, j) => {
    const pesos = [n - i - j, i, j]
    // Pontos de borda pertencem a duas faces: a chave usa os cantos, não a face.
    const chave = pesos.map((p, e) => [face[e], p]).filter(([, p]) => p).sort((a, b) => a[0] - b[0]).join()
    const visto = vistos.get(chave)
    if (visto !== undefined) return visto
    const v = [0, 1, 2].map((e) => pesos.reduce((s, p, c) => s + cantos[face[c]][e] * p, 0))
    const m = Math.hypot(...v)
    direcoes.set(v.map((x) => x / m), quantos * 3)
    vistos.set(chave, quantos)
    return quantos++
  }
  for (const face of faces) {
    const grade = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 - i }, (_, j) => ponto(face, i, j)))
    for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) {
      indices.set([grade[i][j], grade[i + 1][j], grade[i][j + 1]], k)
      k += 3
      if (j < n - i - 1) { indices.set([grade[i + 1][j], grade[i + 1][j + 1], grade[i][j + 1]], k); k += 3 }
    }
  }
  return { direcoes, indices, total }
}
