// Recorta só as pálpebras de uma versão do retrato com os olhos fechados e acerta a cor delas com a foto.
// Entrada, em $ROSTO/piscada: aberto.png e fechado.png, quadradas, com a foto de 800x870 no ponto (112, 77) de 1024.
import { createRequire } from 'node:module'
const sharp = createRequire(process.env.SHARP)('sharp')
const { ROSTO, SITE } = process.env
const E = 1.5 // pontos da textura por ponto da foto
const [X, Y, L, A] = [232, 411, 336, 96] // a faixa dos olhos, na foto
const OLHOS = [[305, 463], [485, 467]] // centro de cada olho
const [RX, RY] = [62, 33]
const [w, h] = [L * E, A * E]

const faixa = async (nome) => {
  const cheia = await sharp(`${ROSTO}/piscada/${nome}.png`).resize(1024 * E, 1024 * E, { kernel: 'lanczos3' }).removeAlpha().png().toBuffer()
  return sharp(cheia).extract({ left: (112 + X) * E, top: (77 + Y) * E, width: w, height: h }).raw().toBuffer()
}
/** Plano a + bx + cy que melhor explica os pontos. */
const plano = (p) => {
  const m = Array.from({ length: 3 }, () => [0, 0, 0, 0])
  for (const [x, y, v] of p) [1, x, y].forEach((a, i) => [1, x, y, v].forEach((b, j) => (m[i][j] += a * b)))
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const f = m[k][i] / m[i][i]; for (let j = 0; j < 4; j++) m[k][j] -= f * m[i][j] }
  return m.map((l, i) => l[3] / l[i])
}
const foto = await faixa('aberto')
const saida = Buffer.alloc(w * h * 4)
const q = await faixa('fechado')
const longe = (x, y, [cx, cy]) => Math.hypot((x / E + X - cx) / RX, (y / E + Y - cy) / RY)
// A diferença de cor é medida só na pele em volta do olho, onde nada mudou.
const cor = OLHOS.map((o) => [0, 1, 2].map((c) => {
  const p = []
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = longe(x, y, o), i = (y * w + x) * 3; if (d > 0.85 && d < 1.15 && foto[i] > 110 && Math.abs(foto[i] - q[i]) < 45) p.push([x / w, y / h, foto[i + c] - q[i + c]]) }
  return plano(p)
}))
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const k = +(x / E + X > 395), d = longe(x, y, OLHOS[k]), i = (y * w + x) * 3, s = (y * w + x) * 4
  for (let c = 0; c < 3; c++) { const [a, b, e] = cor[k][c]; saida[s + c] = Math.max(0, Math.min(255, q[i + c] + a + (b * x) / w + (e * y) / h)) }
  const t = Math.max(0, Math.min(1, (1 - d) / 0.3))
  saida[s + 3] = 255 * t * t * (3 - 2 * t)
}
await sharp(saida, { raw: { width: w, height: h, channels: 4 } }).webp({ quality: 90, alphaQuality: 95 }).toFile(`${SITE}/public/models/eu-piscada.webp`)
