// As vistas de lado: a foto refeita com a cabeça virada 13 graus para cada lado, presa à geometria do modelo na mesma pose.
// Entrada, em $ROSTO/vistas, para "esq" e "dir": <lado>.png (1254x1254), <lado>-1.f32 (lugar em repouso) e <lado>-2.f32 (normal e peso + 1).
// Os dois últimos são 1280x1280, de baixo para cima, do mesmo enquadramento. <lado>.json guarda o giro da pose (uGiro e uCorpo).
// Mais base-pele.webp e base-cabelo.webp: as texturas do passo anterior, que são a base da pintura.
import { createRequire } from 'node:module'
import { readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
const sharp = createRequire(process.env.SHARP)('sharp')
const { ROSTO, SITE } = process.env
const G = 1280
const m = JSON.parse(readFileSync(`${SITE}/src/eu/medidas.json`))
const K = 0.125, LONGE = 7.9, LENTE = 0.9, NUCA = [-0.05, -0.3, -0.25]
/** A cena na captura: para onde fica a câmera (DE_FRENTE) e o lugar dela nas medidas do retrato (LUGAR e RECUO, em Cena.jsx). */
const VISTA = [Math.sin(-0.17), 0, Math.cos(-0.17)], OLHO = [-1.75 / 1.2, 0.36 / 1.2, 9.4 / 1.2]
const ss = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Quanto a imagem gerada subiu em relação à pose, por altura, em pixels de 1254. */
const SUBIU = { esq: [[0, 0], [1254, 0]], dir: [[0, 0], [130, 0], [430, -1], [570, -1], [645, -2], [765, -3], [920, -5], [1060, -9], [1254, -9]] }
const entre = (t, x) => { const i = Math.max(1, t.findIndex(([a]) => a >= x)); const [[a, b], [c, d]] = [t[i - 1], t[i]]; return b + ((d - b) * (x - a)) / (c - a) }
const f32 = (n) => new Float32Array(readFileSync(n).buffer.slice(0))
/** Onde um ponto em repouso cai na foto de frente, em pixels dela. O mesmo que naFoto, em retrato.js. */
const naFoto = (x, y, z) => {
  const zc = z / K + m.origem[2], abre = (m.origem[2] / zc) * (1 - z / LONGE)
  return [m.cx + (m.f * (x / K + m.origem[0])) / abre / -zc, m.cy - (m.f * (y / K + m.origem[1])) / abre / -zc]
}
/** Borda macia da foto original: embaixo e nos lados ela some. */
const borda = (x, y, z) => {
  const [u, v] = naFoto(x, y, z)
  return ss(0, 0.13, 1 - v / m.altura) * ss(0, 40, u) * ss(0, 40, 800 - u)
}
/** Caixa deslizante nos dois sentidos. */
function borrar(a, r) {
  const b = new Float32Array(G)
  for (const [p, l] of [[1, G], [G, 1]]) for (let j = 0; j < G; j++) { let s = 0; const o = j * l, v = (i) => a[o + Math.max(0, Math.min(G - 1, i)) * p]; for (let i = -r; i <= r; i++) s += v(i); for (let i = 0; i < G; i++) { b[i] = s / (2 * r + 1); s += v(i + r + 1) - v(i - r) } for (let i = 0; i < G; i++) a[o + i * p] = b[i] }
}
/** A foto de frente do site: é dela que saem a cor e o meio do rosto. */
const frente = await sharp(`${SITE}/public/models/eu-frente.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
const daFoto = (u, v) => {
  const { width: W, height: H } = frente.info, x = Math.max(0, Math.min(W - 1.01, (u * W) / 800 - 0.5)), y = Math.max(0, Math.min(H - 1.01, (v * H) / m.altura - 0.5)), a = x | 0, b = y | 0, s = x - a, t = y - b, o = (b * W + a) * 4, d = frente.data
  return [0, 1, 2, 3].map((e) => (d[o + e] * (1 - s) + d[o + 4 + e] * s) * (1 - t) + (d[o + W * 4 + e] * (1 - s) + d[o + W * 4 + 4 + e] * s) * t)
}
const vistas = []
for (const lado of ['esq', 'dir']) {
  const [A, B] = [f32(`${ROSTO}/vistas/${lado}-1.f32`), f32(`${ROSTO}/vistas/${lado}-2.f32`)]
  const n = G * G, de = (i) => (G - 1 - Math.floor(i / G)) * G + (i % G)
  // Fora da malha vale o ponto mais próximo. A beirada é evitada: ali o ponto pode ser de trás.
  const fonte = Int32Array.from({ length: n }, (_, i) => { const x = i % G, y = (i / G) | 0; if (x < 4 || y < 4 || x > G - 5 || y > G - 5) return -1; for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) if (A[de((y + b) * G + x + a) * 4 + 3] < 0.5) return -1; return de(i) })
  const D = Float32Array.from(fonte, (v) => (v < 0 ? 1e9 : 0))
  const passa = (i, j, c) => { if (fonte[j] >= 0 && D[j] + c < D[i]) { D[i] = D[j] + c; fonte[i] = fonte[j] } }
  for (let r = 0; r < 2; r++) {
    for (let i = G + 1; i < n; i++) { passa(i, i - 1, 1); passa(i, i - G, 1); passa(i, i - G - 1, 1.41); passa(i, i - G + 1, 1.41) }
    for (let i = n - G - 2; i >= 0; i--) { passa(i, i + 1, 1); passa(i, i + G, 1); passa(i, i + G + 1, 1.41); passa(i, i + G - 1, 1.41) }
  }
  // O mesmo movimento do site (mover, em retrato.js), nesta pose, de ida e de volta.
  const pose = JSON.parse(readFileSync(`${ROSTO}/vistas/${lado}.json`)), co = pose.corpo
  const vira = ([x, y, z], w) => { // cabeca(w) * p
    const [a, b, c] = pose.giro.map((v) => v * w)
    ;[x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]
    ;[y, z] = [y * Math.cos(b) - z * Math.sin(b), y * Math.sin(b) + z * Math.cos(b)]
    return [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]
  }
  const desvira = ([x, y, z], w) => {
    const [a, b, c] = pose.giro.map((v) => v * w)
    ;[x, z] = [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)]
    ;[y, z] = [y * Math.cos(b) + z * Math.sin(b), -y * Math.sin(b) + z * Math.cos(b)]
    return [x * Math.cos(c) + y * Math.sin(c), -x * Math.sin(c) + y * Math.cos(c), z]
  }
  const lente = (d, z0) => 1 + LENTE * ((LONGE - d) / (LONGE - z0) - 1)
  const ida = (p, w) => {
    const q = vira(p.map((v, e) => v - NUCA[e]), w).map((v, e) => v + NUCA[e]), t = [0, 1, 2].map((k) => co[k] * q[0] + co[k + 3] * q[1] + co[k + 6] * q[2])
    const d = t[0] * VISTA[0] + t[2] * VISTA[2], k = lente(d, p[2]); return t.map((v, e) => VISTA[e] * d + (v - VISTA[e] * d) * k)
  }
  const volta = (q, w) => {
    const d = q[0] * VISTA[0] + q[2] * VISTA[2]; let z0 = q[2], p
    for (let r = 0; r < 6; r++) { const k = lente(d, z0), t = q.map((v, e) => VISTA[e] * d + (v - VISTA[e] * d) / k), u = [0, 1, 2].map((e) => co[e * 3] * t[0] + co[e * 3 + 1] * t[1] + co[e * 3 + 2] * t[2]); p = desvira(u.map((v, e) => v - NUCA[e]), w).map((v, e) => v + NUCA[e]); z0 = p[2] }
    return p
  }
  /** Ponto da pose que cai no pixel (x, y) da captura, a uma dada profundidade. */
  const noPixel = (x, y, z) => { const t = Math.tan((17 * Math.PI) / 180) / 512, d = OLHO[2] - z; return [OLHO[0] + d * t * (662 + (x + 0.5) / 1.25 - 850), OLHO[1] + d * t * (512 - (y + 0.5) / 1.25), z] }
  const [zp, wp] = [new Float32Array(n), new Float32Array(n)]
  let erro = 0, vistos = 0
  for (let i = 0; i < n; i++) { if (fonte[i] < 0) continue; const f = fonte[i] * 4, q = ida([A[f], A[f + 1], A[f + 2]], B[f + 3] - 1); zp[i] = q[2]; wp[i] = Math.max(0, Math.min(1, B[f + 3] - 1)); if (D[i] === 0 && i % 97 === 0) { const e = noPixel(i % G, (i / G) | 0, q[2]); erro += Math.hypot(e[0] - q[0], e[1] - q[1]); vistos++ } }
  // Onde a camisa e o pescoço encostam no rosto, eles começam na profundidade e no peso dele e vão mudando em 44 pixels.
  // A mudança cai toda no corpo: o contorno do rosto fica firme e a linha do maxilar não rasga.
  const cab0 = wp.slice(), cola = Int32Array.from(cab0, (w, i) => (w > 0.85 ? i : -1)), C = Float32Array.from(cola, (v) => (v < 0 ? 1e9 : 0)), [z0, w0] = [zp.slice(), wp.slice()]
  { const t = (i, j, c) => { if (cola[j] >= 0 && C[j] + c < C[i]) { C[i] = C[j] + c; cola[i] = cola[j] } }; for (let r = 0; r < 2; r++) { for (let i = G + 1; i < n; i++) { t(i, i - 1, 1); t(i, i - G, 1); t(i, i - G - 1, 1.41); t(i, i - G + 1, 1.41) } for (let i = n - G - 2; i >= 0; i--) { t(i, i + 1, 1); t(i, i + G, 1); t(i, i + G + 1, 1.41); t(i, i + G - 1, 1.41) } } }
  for (let i = 0; i < n; i++) if (C[i] > 0 && cola[i] >= 0) { const k = ss(2, 46, C[i]); zp[i] = z0[cola[i]] * (1 - k) + z0[i] * k; wp[i] = w0[cola[i]] * (1 - k) + w0[i] * k }
  for (let k = 0; k < 2; k++) { borrar(zp, 4); borrar(wp, 6) }
  // cor, com a pequena subida desfeita
  const bruta = await sharp(`${ROSTO}/vistas/${lado}.png`).resize(G, G, { kernel: 'lanczos3' }).removeAlpha().raw().toBuffer()
  const cor = new Float32Array(n * 3)
  for (let y = 0; y < G; y++) { const q = Math.max(0, Math.min(G - 1.01, y + (entre(SUBIU[lado], (y * 1254) / G) * G) / 1254)), a = q | 0, t = q - a; for (let x = 0; x < G * 3; x++) cor[y * G * 3 + x] = bruta[a * G * 3 + x] * (1 - t) + bruta[(a + 1) * G * 3 + x] * t }
  // fundo: um plano por canal, medido longe da pessoa
  const plano = [0, 1, 2].map((c) => { const M = Array.from({ length: 3 }, () => [0, 0, 0, 0]); for (let y = 6; y < G - 6; y += 6) for (let x = 6; x < G - 6; x += 6) { const i = y * G + x; if (D[i] < 90) continue; const v = [1, x / G, y / G, cor[i * 3 + c]]; for (let a = 0; a < 3; a++) for (let b = 0; b < 4; b++) M[a][b] += v[a] * v[b] } for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = 0; j < 4; j++) M[k][j] -= f * M[i][j] } return M.map((l, i) => l[3] / l[i]) })
  const img = Buffer.alloc(n * 4), al = new Float32Array(n)
  // Cada pixel da beirada é comparado com a cor de dentro mais próxima: a distância dela ao fundo vale opaco.
  const miolo = Int32Array.from({ length: n }, (_, i) => (D[i] < 1 && dentro(i) ? i : -1)), M = Float32Array.from(miolo, (v) => (v < 0 ? 1e9 : 0))
  { const t = (i, j, c) => { if (miolo[j] >= 0 && M[j] + c < M[i]) { M[i] = M[j] + c; miolo[i] = miolo[j] } }; for (let r = 0; r < 2; r++) { for (let i = G + 1; i < n; i++) { t(i, i - 1, 1); t(i, i - G, 1); t(i, i - G - 1, 1.41); t(i, i - G + 1, 1.41) } for (let i = n - G - 2; i >= 0; i--) { t(i, i + 1, 1); t(i, i + G, 1); t(i, i + G + 1, 1.41); t(i, i + G - 1, 1.41) } } }
  for (let i = 0; i < n; i++) {
    const x = i % G, y = (i / G) | 0, g = plano.map(([a, b, c]) => a + (b * x) / G + (c * y) / G), s = fonte[i] * 4
    const some = borda(A[s], A[s + 1], A[s + 2])
    // o esfumado de baixo já vem misturado ao fundo: aqui ele é desfeito
    const t = Math.max(some, 0.12), c = g.map((f, e) => (cor[i * 3 + e] - (1 - t) * f) / t)
    const d = Math.hypot(...c.map((v, e) => v - g[e]))
    // Longe do contorno é tudo dentro; longe para fora é tudo fundo.
    const cheio = miolo[i] < 0 ? 1e9 : Math.hypot(...g.map((f, e) => cor[miolo[i] * 3 + e] - f))
    const a = D[i] > 26 ? 0 : M[i] === 0 ? 1 : ss(0.1 + 0.2 * (1 - cab0[i]), 0.95, d / Math.max(40, cheio))
    // Embaixo, camisa e pescoço ficam por conta da malha; o queixo vai inteiro.
    const cab = ss(0.5, 0.9, cab0[i])
    al[i] = a * (cab * ss(0.15, 0.4, some) + (1 - cab) * ss(0.55, 0.9, some))
    // A camisa é a da malha; daqui só vem a faixa que encosta no rosto.
    al[i] *= 1 - ss(95, 55, cor[(miolo[i] < 0 ? i : miolo[i]) * 3]) * (1 - cab) * ss(16, 44, C[i])
    for (let e = 0; e < 3; e++) img[i * 4 + e] = Math.max(0, Math.min(255, a > 0.05 ? (c[e] - (1 - a) * g[e]) / a : c[e]))
    // Na beirada da camisa vale a cor de dentro: o fundo claro deixava um fio nela.
    if (M[i] > 0 && miolo[i] >= 0 && cab0[i] < 0.4 && C[i] > 24 && cor[miolo[i] * 3] < 95) for (let e = 0; e < 3; e++) img[i * 4 + e] = cor[miolo[i] * 3 + e]
    img[i * 4 + 3] = 255 * al[i]
  }
  function dentro(i) { const x = i % G, y = (i / G) | 0; for (const r of [9]) for (let k = 0; k < 12; k++) { const X = Math.round(x + r * Math.cos(k * 0.5236)), Y = Math.round(y + r * Math.sin(k * 0.5236)); if (X < 0 || Y < 0 || X >= G || Y >= G || A[de(Y * G + X) * 4 + 3] < 0.5) return 0 } return 1 }
  let doMeio
  // A cor é a da foto de frente. No meio do rosto entra a própria foto; onde ela não alcança (orelha, têmpora, borda do maxilar)
  // fica a imagem gerada, com a cor local igualada à da foto.
  {
    const foto = new Float32Array(n * 3), meio = new Float32Array(n), vale = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      if (al[i] < 0.02) continue
      const p = volta(noPixel(i % G, (i / G) | 0, zp[i]), wp[i]), [u, v] = naFoto(...p), c = daFoto(u, v), nz = B[fonte[i] * 4 + 2], dentroDela = ss(225, 252, c[3])
      for (let e = 0; e < 3; e++) foto[i * 3 + e] = c[e]
      const cabeca = ss(0.85, 0.98, cab0[i])
      // Embaixo do queixo a foto vale até a beirada: é onde está a linha da barba.
      const queixo = ss(-0.25, -0.5, B[fonte[i] * 4 + 1]) * ss(0.45, 0.3, Math.abs(p[0] - NUCA[0])) * ss(-0.35, -0.5, p[1])
      // Olhos, nariz e boca são sempre os da foto, inteiros. As orelhas e o cabelo em volta delas são sempre os da imagem gerada.
      const centro = ss(0.62, 0.5, Math.abs(p[0] - NUCA[0])) * ss(-0.75, -0.6, p[1]) * ss(0.65, 0.5, p[1]) * ss(0.7, 0.85, p[2]), orelha = 1 - ss(0.7, 0.8, Math.abs(p[0] - NUCA[0])) * ss(0.85, 0.7, p[2])
      meio[i] = cabeca * dentroDela * Math.max(ss(0.5, 0.72, nz), queixo * ss(0.02, 0.15, nz), centro) * orelha * ss(0, 6, 8 - D[i])
      vale[i] = ss(250, 255, c[3]) * ss(0.5, 0.75, nz) * Math.max(cabeca, ss(50, 80, C[i])) * (D[i] < 1 ? 1 : 0)
    }
    // Fio de cabelo sobre pele, ou o contrário, não serve para comparar cor.
    for (let i = 0; i < n; i++) if (vale[i] > 0) vale[i] *= ss(0.45, 0.2, Math.abs(Math.log((foto[i * 3 + 1] + 12) / (img[i * 4 + 1] + 12))))
    // Some para dentro, nunca para fora: a foto não chega onde não vale.
    const cheio = meio.slice(); borrar(meio, 14); borrar(meio, 14)
    for (let i = 0; i < n; i++) meio[i] = Math.min(cheio[i], ss(0.45, 0.95, meio[i]))
    const razao = new Float32Array(n * 3), soma = new Float32Array(n)
    for (const [r, forca] of [[36, 1], [130, 0.02]]) {
      const w = vale.slice(); borrar(w, r); borrar(w, r)
      for (let i = 0; i < n; i++) soma[i] += w[i] * forca
      for (let e = 0; e < 3; e++) {
        const [a, b] = [new Float32Array(n), new Float32Array(n)]
        for (let i = 0; i < n; i++) { a[i] = vale[i] * (foto[i * 3 + e] + 4); b[i] = vale[i] * (img[i * 4 + e] + 4) }
        for (const q of [a, b]) { borrar(q, r); borrar(q, r) }
        for (let i = 0; i < n; i++) if (w[i] > 1e-6) razao[i * 3 + e] += w[i] * forca * Math.log(Math.max(0.82, Math.min(1.22, a[i] / b[i])))
      }
    }
    const antes = [0, 0, 0]; let quantos = 0
    for (let i = 0; i < n; i++) {
      if (al[i] < 0.02) continue
      if (vale[i] > 0.9) { quantos++; for (let e = 0; e < 3; e++) antes[e] += img[i * 4 + e] - foto[i * 3 + e] }
      for (let e = 0; e < 3; e++) { const g = (img[i * 4 + e] + 4) * Math.exp(razao[i * 3 + e] / Math.max(soma[i], 1e-9)) - 4; img[i * 4 + e] = Math.max(0, Math.min(255, g * (1 - meio[i]) + foto[i * 3 + e] * meio[i])) }
    }
    console.log(lado, 'cor gerada menos foto, antes', antes.map((v) => (v / quantos).toFixed(1)).join(' '))
    doMeio = meio
    await sharp(Buffer.from(meio.map((v) => v * 255)), { raw: { width: G, height: G, channels: 1 } }).png().toFile(`${ROSTO}/vistas/meio-${lado}.png`)
  }
  vistas.push({ A, B, de, ida, vira, co, img, al, meio: doMeio })
}

// ---- a pintura: cada ponto da textura do modelo procura onde ele aparece em cada vista
const fonteSite = readFileSync(`${SITE}/src/eu/retrato.js`, 'utf8').replace(/import medidas.*\n/, () => `const medidas = ${JSON.stringify(m)}\n`).replace("'./piscada'", "'./piscada.js'")
const provisorio = `${SITE}/src/eu/.forno.mjs`
writeFileSync(provisorio, fonteSite + '\nexport { lerMalha, lerCabelo }\n')
let site; try { site = await import(pathToFileURL(provisorio)) } finally { unlinkSync(provisorio) }
const malha = readFileSync(`${SITE}/public/models/eu-malha.bin`), { g: corpo, raios } = site.lerMalha(malha.buffer.slice(malha.byteOffset, malha.byteOffset + malha.byteLength), false), casca = site.lerCabelo(raios, false)
const TELA = Math.tan((17 * Math.PI) / 180) / 512
/** Cor e certeza de um ponto em uma vista. */
function olhar(v, p, no, w) {
  const q = v.ida(p, w), r = v.vira(no, w), t = [0, 1, 2].map((k) => v.co[k] * r[0] + v.co[k + 3] * r[1] + v.co[k + 6] * r[2])
  const d = OLHO[2] - q[2], X = ((q[0] - OLHO[0]) / (d * TELA) + 188) * 1.25 - 0.5, Y = (512 - (q[1] - OLHO[1]) / (d * TELA)) * 1.25 - 0.5, a = X | 0, b = Y | 0
  if (a < 2 || b < 2 || a > G - 4 || b > G - 4) return null
  const e = OLHO.map((c, k) => c - q[k]), deFrente = (t[0] * e[0] + t[1] * e[1] + t[2] * e[2]) / Math.hypot(...e), i = b * G + a
  if (deFrente < 0.08) return null
  const s = v.de(Math.round(Y) * G + Math.round(X)) * 4
  const x = X - a, y = Y - b, mist = (f) => (f(i) * (1 - x) + f(i + 1) * x) * (1 - y) + (f(i + G) * (1 - x) + f(i + G + 1) * x) * y
  if (v.A[s + 3] < 0.5) return null
  const longe = Math.hypot(v.A[s] - p[0], v.A[s + 1] - p[1], v.A[s + 2] - p[2])
  const certeza = ss(0.16, 0.07, longe) * ss(0.08, 0.4, deFrente) * ss(0.85, 1, mist((k) => v.al[k]))
  return certeza > 0.001 ? { certeza, peso: certeza * deFrente ** 4, meio: mist((k) => v.meio[k]), cor: [0, 1, 2].map((c) => mist((k) => v.img[k * 4 + c])) } : null
}
/** Em volta de cada ponto do pescoço tudo é pele? A gola e a borda da camisa ficam como estão. */
const soPele = (d, W, H, a, b) => { for (let y = -18; y <= 18; y += 6) for (let x = -18; x <= 18; x += 6) { const k = (Math.max(0, Math.min(H - 1, b + y)) * W + Math.max(0, Math.min(W - 1, a + x))) * 4; if (d[k + 3] > 60 && d[k] < 62 && d[k] - d[k + 2] < 14) return false } return true }
async function pintar(nome, g, pode) {
  const base = await sharp(`${ROSTO}/vistas/base-${nome}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), { width: W, height: H } = base.info, N = W * H
  const [P, U, Q, w, I] = [g.attributes.position, g.attributes.uv, g.attributes.normal, g.attributes.aPeso, g.index.array], certo = new Float32Array(N), nova = new Float32Array(N * 3)
  for (let t = 0; t < I.length; t += 3) {
    const v = [I[t], I[t + 1], I[t + 2]], x = v.map((k) => U.getX(k) * W - 0.5), y = v.map((k) => (1 - U.getY(k)) * H - 0.5)
    const area = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(area) < 1e-6) continue
    const P3 = v.map((k) => [P.getX(k), P.getY(k), P.getZ(k)]), N3 = v.map((k) => [Q.getX(k), Q.getY(k), Q.getZ(k)]), W3 = v.map((k) => w.getX(k))
    for (let b = Math.max(0, Math.floor(Math.min(...y))); b <= Math.min(H - 1, Math.ceil(Math.max(...y))); b++) for (let a = Math.max(0, Math.floor(Math.min(...x))); a <= Math.min(W - 1, Math.ceil(Math.max(...x))); a++) {
      const k1 = ((a - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (b - y[0])) / area, k2 = ((x[1] - x[0]) * (b - y[0]) - (a - x[0]) * (y[1] - y[0])) / area, k0 = 1 - k1 - k2
      if (k0 < -0.02 || k1 < -0.02 || k2 < -0.02 || !pode(a / W, b / H)) continue
      const tronco = nome === 'pele' && b / H > 0.75; if (tronco && !soPele(base.data, W, H, a, b)) continue
      const p = [0, 1, 2].map((e) => k0 * P3[0][e] + k1 * P3[1][e] + k2 * P3[2][e]), no = [0, 1, 2].map((e) => k0 * N3[0][e] + k1 * N3[1][e] + k2 * N3[2][e]), l = Math.hypot(...no) || 1
      const achados = vistas.map((vi) => olhar(vi, p, no.map((c) => c / l), k0 * W3[0] + k1 * W3[1] + k2 * W3[2])).filter(Boolean), o = b * W + a
      if (!achados.length) continue
      const soma = achados.reduce((c, q) => c + q.peso, 0)
      // O meio do rosto já é a foto, com toda a nitidez: fica como está.
      certo[o] = Math.max(...achados.map((q) => q.certeza)) * (tronco ? ss(0.93, 1, borda(...p)) : 1) * (1 - ss(0.6, 1, achados.reduce((c, q) => c + (q.meio * q.peso) / soma, 0)))
      for (let e = 0; e < 3; e++) nova[o * 3 + e] = achados.reduce((c, q) => c + q.cor[e] * q.peso, 0) / soma
    }
  }
  // Emenda macia com o que já estava pintado, sem passar para fora da pintura.
  if (nome === 'pele') { const c = certo.slice(), b = new Float32Array(Math.max(W, H)); for (let volta = 0; volta < 2; volta++) for (const [p, l, n1, n2] of [[1, W, W, H], [W, 1, H, W]]) for (let j = 0; j < n2; j++) { const o = j * l, v = (i) => c[o + Math.max(0, Math.min(n1 - 1, i)) * p]; let s = 0; for (let i = -10; i <= 10; i++) s += v(i); for (let i = 0; i < n1; i++) { b[i] = s / 21; s += v(i + 11) - v(i - 10) } for (let i = 0; i < n1; i++) c[o + i * p] = b[i] } for (let i = 0; i < N; i++) if (((i / W) | 0) / H > 0.75) certo[i] = Math.min(certo[i], ss(0.5, 1, c[i])) }
  const saida = Buffer.from(base.data)
  for (let i = 0; i < N; i++) if (certo[i] > 0) for (let e = 0; e < 3; e++) saida[i * 4 + e] = Math.round(base.data[i * 4 + e] * (1 - certo[i]) + nova[i * 3 + e] * certo[i])
  await sharp(saida, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 90, alphaQuality: 95, smartSubsample: true }).toFile(`${SITE}/public/models/eu-${nome}.webp`)
  await sharp(saida, { raw: { width: W, height: H, channels: 4 } }).flatten({ background: '#b02020' }).resize({ height: 1000 }).png().toFile(`${ROSTO}/vistas/ver-${nome}.png`)
  console.log(nome, 'pintado', ((100 * certo.reduce((a, v) => a + (v > 0.5), 0)) / N).toFixed(1) + '%')
}
await pintar('pele', corpo, (u, v) => u < 0.75)
await pintar('cabelo', casca, () => true)
