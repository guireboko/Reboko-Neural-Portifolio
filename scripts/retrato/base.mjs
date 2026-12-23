// Peças comuns do forno do retrato. A foto e os ajustes ficam fora do repositório: passe a pasta em ROSTO.
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
export const sharp = createRequire(process.env.SHARP ?? import.meta.url)('sharp')
export const PASTA = process.env.ROSTO
export const TEMP = process.env.TEMPO
export const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const ss = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v) }
export const mix = (a, b, t) => a + (b - a) * t
/** A imagem de trabalho tem 70 px a mais em cima, para o topo do cabelo que a foto corta. */
export const TOPO = 70, W = 800, H0 = 800, H = H0 + TOPO
const lerF32 = (f) => { const b = readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)) }
export const cabeca = lerF32(`${PASTA}/foto3d/cabeca.bin`)
export const { uv: UV, f: faces } = JSON.parse(readFileSync(`${PASTA}/b_faces.json`))
export const F = JSON.parse(readFileSync(`${PASTA}/foto3d/ajuste.json`)).fotos[0]
export const cy0 = F.cy + TOPO
const [ax, ay, az] = F.q, cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay), cz = Math.cos(az), sz = Math.sin(az)
export const M = [[cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx], [sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx], [-sy, cy * sx, cy * cx]]
/** Da cabeça para a câmera da foto; [u, v, d] são pixels e a distância em cm. */
export const cam = (X) => M.map((r, i) => r[0] * X[0] + r[1] * X[1] + r[2] * X[2] + F.q[3 + i])
export const proj = (c) => [F.cx + F.f * c[0] / -c[2], cy0 - F.f * c[1] / -c[2], -c[2]]
export const desproj = (u, v, d) => [(u - F.cx) * d / F.f, -(v - cy0) * d / F.f, -d]
export const dist = (sem, w = W, h = H) => {
  const d = new Float32Array(w * h).map((_, i) => (sem(i) ? 0 : 1e6)), r = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (x) r(i, i - 1, 1); if (y) { r(i, i - w, 1); if (x) r(i, i - w - 1, 1.414); if (x < w - 1) r(i, i - w + 1, 1.414) } }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (x < w - 1) r(i, i + 1, 1); if (y < h - 1) { r(i, i + w, 1); if (x < w - 1) r(i, i + w + 1, 1.414); if (x) r(i, i + w - 1, 1.414) } }
  return d
}
/** Borrão gaussiano com peso opcional. */
export const borrar = (E, r, peso, w = W, h = H) => {
  const t = new Float32Array(w * h), q = new Float32Array(w * h), o = new Float32Array(w * h), n = Math.ceil(r * 2.5), g = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * r * r)))
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, z = 0; for (let k = -n; k <= n; k++) { const X = x + k; if (X < 0 || X >= w) continue; const j = y * w + X, p = g[k + n] * (peso ? peso[j] + 1e-6 : 1); s += E[j] * p; z += p } t[y * w + x] = s; q[y * w + x] = z }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, z = 0; for (let k = -n; k <= n; k++) { const Y = y + k; if (Y < 0 || Y >= h) continue; const j = Y * w + x; s += t[j] * g[k + n]; z += q[j] * g[k + n] } o[y * w + x] = s / z }
  return o
}
/** Preenche triângulos: chama fn(índice, a, b, c) com os pesos de cada pixel. */
export const triangulo = (A, B, C, w, h, fn, folga = 0) => {
  const d = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (!d) return
  for (let y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]) - folga)); y <= Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1]) + folga)); y++) for (let x = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]) - folga)); x <= Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0]) + folga)); x++) {
    const v = ((x + .5 - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y + .5 - A[1])) / d, t = ((B[0] - A[0]) * (y + .5 - A[1]) - (x + .5 - A[0]) * (B[1] - A[1])) / d, u = 1 - v - t
    if (u >= -.001 && v >= -.001 && t >= -.001) fn(y * w + x, u, v, t, x, y)
  }
}
/** Amostra bicúbica (Catmull-Rom) de um canal entrelaçado. */
export const cubica = (img, n, x, y, e, w = W, h = H) => {
  x -= .5; y -= .5; const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const p = (t) => [((-t + 2) * t - 1) * t / 2, ((3 * t - 5) * t * t + 2) / 2, ((-3 * t + 4) * t + 1) * t / 2, (t - 1) * t * t / 2], a = p(fx), b = p(fy); let s = 0
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += img[(cl(iy + j - 1, 0, h - 1) * w + cl(ix + i - 1, 0, w - 1)) * n + e] * a[i] * b[j]
  return s
}
// ---- linhas traçadas sobre a foto (em pixels dela, sem o TOPO)
/** Borda de baixo do maxilar: o fio da barba. Acima é cabeça, abaixo é pescoço. */
export const QUEIXO = [[216, 566], [232, 590], [250, 616], [270, 643], [288, 666], [305, 689], [322, 705], [340, 715], [360, 719], [385, 719], [402, 716], [420, 708], [437, 697], [452, 685], [465, 672], [480, 656], [497, 637], [511, 622], [520, 614]]
/** Lados do pescoço: a gola, onde ela aparece, e daí para cima o pescoço que o maxilar esconde. */
export const ESQ = [[230, 470], [222, 530], [215, 572], [213, 600], [211, 640], [212, 680], [216, 710], [221, 735], [230, 755], [241, 775], [255, 800]]
export const DIR = [[506, 470], [502, 560], [500, 612], [499, 650], [494, 680], [489, 720], [487, 760], [487, 800]]
export const emX = (p, x) => { if (x <= p[0][0]) return p[0][1]; for (let i = 1; i < p.length; i++) if (x <= p[i][0]) return mix(p[i - 1][1], p[i][1], (x - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p.at(-1)[1] }
export const emY = (p, y) => { y -= TOPO; if (y <= p[0][1]) return p[0][0]; for (let i = 1; i < p.length; i++) if (y <= p[i][1]) return mix(p[i - 1][0], p[i][0], (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1])); return p.at(-1)[0] }
