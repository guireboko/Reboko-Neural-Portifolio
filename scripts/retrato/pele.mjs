// Ajusta a cabeça à foto: orelhas, bochechas, queixo e pescoço passam a cair no contorno real.
import { readFileSync, writeFileSync } from 'node:fs'
import { sharp, PASTA, TEMP, cl, ss, TOPO, W, H, cabeca, faces, UV, F, cam, proj, desproj, triangulo } from './base.mjs'
const al = new Float32Array(readFileSync(`${TEMP}/al.bin`).buffer.slice(0))
const N = cabeca.length / 3
const fs = faces.filter(([m]) => m === 'M_Face' || m === 'M_BackHead').map(([m, q]) => ({ costas: m === 'M_BackHead', v: q.map((p) => p[0]), t: q.map((p) => [UV[p[1] * 2] - (m === 'M_BackHead' ? 1 : 0), UV[p[1] * 2 + 1]]) }))
  // tira a parte de dentro da boca e o fundo dos olhos, que têm ilhas próprias no canto da textura das costas
  .filter((f) => !(f.costas && f.t.some(([u, v]) => (u < .25 && v > .69) || (u > .70 && v > .82))))
const usa = new Uint8Array(N); fs.forEach((f) => f.v.forEach((v) => { usa[v] = 1 }))
const P = Array.from({ length: N }, (_, i) => proj(cam([cabeca[i * 3], cabeca[i * 3 + 1], cabeca[i * 3 + 2]])))
const orelha = new Float32Array(N)
for (const f of fs) if (!f.costas) f.v.forEach((v, i) => { const [a, b] = f.t[i], u = Math.min(a, 1 - a); if (b > .37 && b < .69) orelha[v] = Math.max(orelha[v], ss(.1, .075, u)) })
const normais = () => {
  const n = new Float32Array(N * 3), X = P.map((p) => desproj(...p))
  for (const f of fs) for (let i = 1; i < f.v.length - 1; i++) { const [a, b, c] = [f.v[0], f.v[i], f.v[i + 1]], p = [0, 1, 2].map((e) => X[b][e] - X[a][e]), q = [0, 1, 2].map((e) => X[c][e] - X[a][e]), k = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; for (const v of [a, b, c]) for (let e = 0; e < 3; e++) n[v * 3 + e] += k[e] }
  for (let i = 0; i < N; i++) { const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1; for (let e = 0; e < 3; e++) n[i * 3 + e] /= l }
  return n
}
const mascara = () => { const m = new Uint8Array(W * H); for (const f of fs) for (let i = 1; i < f.v.length - 1; i++) triangulo(P[f.v[0]], P[f.v[i]], P[f.v[i + 1]], W, H, (k) => { m[k] = 1 }); return m }
// contorno da foto por linha; do maxilar para baixo o pescoço encosta na camisa, então é traçado à mão
const linha = (pts, y) => { y -= TOPO; if (y <= pts[0][1]) return pts[0][0]; for (let i = 1; i < pts.length; i++) if (y <= pts[i][1]) return pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * (y - pts[i - 1][1]) / (pts[i][1] - pts[i - 1][1]); return pts.at(-1)[0] }
const PE = [[217, 565], [213, 600], [211, 640], [212, 680], [216, 710], [221, 735], [230, 755], [241, 775], [255, 800]], PD = [[529, 606], [515, 622], [503, 635], [499, 650], [494, 680], [489, 720], [487, 760], [487, 800]]
// o pescoço fica mais longe que o maxilar: na câmera do site ele escaparia um pouco para fora
const folga = (y, lado) => 5 * Math.exp(-(((y - TOPO - (lado ? 645 : 605)) / 75) ** 2))
const foto = (y, lado) => { if (y - TOPO > (lado ? 604 : 564)) return linha(lado ? PD : PE, y) + (lado ? -1 : 1) * folga(y, lado); if (lado) { for (let x = W - 1; x > 400; x--) if (al[y * W + x] > .5) return x + 1 } else for (let x = 0; x < 400; x++) if (al[y * W + x] > .5) return x; return null }
const suave = (a, r) => a.map((_, i) => { let s = 0, w = 0; for (let k = -r; k <= r; k++) if (a[i + k] != null) { s += a[i + k]; w++ } return w ? s / w : 0 })
// alisa o deslocamento ao longo da malha: o contorno fica, os vincos somem
const viz = Array.from({ length: N }, () => new Set()); for (const f of fs) f.v.forEach((v, i) => { const b = f.v[(i + 1) % f.v.length]; viz[v].add(b); viz[b].add(v) })
const P0 = P.map((p) => [...p])
const alisar = (vezes) => { let D = P.map((p, i) => [p[0] - P0[i][0], p[1] - P0[i][1]]); for (let k = 0; k < vezes; k++) D = D.map((d, i) => { if (!viz[i].size) return d; let a = 0, b = 0; for (const j of viz[i]) { a += D[j][0]; b += D[j][1] } const n = viz[i].size, w = orelha[i] > .5 ? .15 : .6; return [d[0] + (a / n - d[0]) * w, d[1] + (b / n - d[1]) * w] }); P.forEach((p, i) => { p[0] = P0[i][0] + D[i][0]; p[1] = P0[i][1] + D[i][1] }) }
const mediana = (a, r) => a.map((v, i) => { const q = a.slice(Math.max(0, i - r), i + r + 1).filter((x) => x != null).sort((x, y) => x - y); return q.length ? q[q.length >> 1] : null })
const Y0 = [341 + TOPO, 357 + TOPO]
// orelhas: primeiro a altura, depois a largura
for (let i = 0; i < N; i++) if (orelha[i]) { const d = P[i][0] > 400; const y = P[i][1] - TOPO; P[i][1] += orelha[i] * (d ? mix3(y, 364, 503, 355, 500) : mix3(y, 344, 486, 339, 486)) }
function mix3(y, a, b, c, d) { const t = cl((y - a) / (b - a)); return c + (d - c) * t - (a + (b - a) * t) }
const lados = (vezes, largo = 42) => { for (let it = 0; it < vezes; it++) {
  const m = mascara()
  for (const lado of [0, 1]) {
    const dx = Array(H).fill(null), xm = Array(H).fill(null)
    for (let y = Y0[lado]; y < H; y++) { let x = lado ? W - 1 : 0; while (x >= 0 && x < W && !m[y * W + x]) x += lado ? -1 : 1; const p = foto(y, lado); if (p == null || x < 0 || x >= W) continue; xm[y] = x + lado; dx[y] = cl(p - xm[y], -30, 30) }
    const D = suave(dx, it < 4 && largo > 20 ? 6 : 2), L = suave(xm, 3), fim = lado ? 500 : 487
    if (it === vezes - 1) console.log(lado, 'erro médio px', dx.filter((v) => v != null).reduce((a, v) => a + Math.abs(v), 0) / dx.filter((v) => v != null).length)
    for (let i = 0; i < N; i++) if (usa[i]) {
      const y = Math.round(P[i][1]); if (lado ? P[i][0] < 400 : P[i][0] >= 400) continue
      const yy = cl(y, Y0[lado], H - 1), dentro = lado ? L[yy] - P[i][0] : P[i][0] - L[yy]
      const o = orelha[i], alto = ss(fim + 12, fim - 6, y - TOPO)
      if (largo < 20 && alto > 0) continue
      const raiz = lado ? 586 : 197, t = cl((lado ? P[i][0] - raiz + 6 : raiz + 6 - P[i][0]) / Math.max(6, Math.abs(L[yy] - raiz)))
      const k = alto * o * t + (1 - alto) * Math.exp(-((Math.max(0, dentro) / largo) ** 2)) * ss(Y0[lado] - 10, Y0[lado], y)
      P[i][0] += D[yy] * k * .8
    }
  }
} }

// o pescoço continua largo por trás do maxilar, onde a foto não mostra
const NE = [[226, 470], [218, 530], [214, 590], ...PE.slice(2)], ND = [[532, 470], [521, 550], [508, 620], ...PD.slice(3)]
const nuca = () => { const soPescoco = fs.filter((f) => f.v.every((v) => cabeca[v * 3 + 1] < -3.5 && cabeca[v * 3 + 2] < 4 && !orelha[v])), e = new Set(soPescoco.flatMap((f) => f.v))
  for (let it = 0; it < 8; it++) { const m = new Uint8Array(W * H); for (const f of soPescoco) for (let i = 1; i < f.v.length - 1; i++) triangulo(P[f.v[0]], P[f.v[i]], P[f.v[i + 1]], W, H, (k) => { m[k] = 1 })
    for (const lado of [0, 1]) { const dx = Array(H).fill(null), xm = Array(H).fill(null); for (let y = 470 + TOPO; y < H; y++) { let x = lado ? W - 1 : 0; while (x >= 0 && x < W && !m[y * W + x]) x += lado ? -1 : 1; if (x < 0 || x >= W) continue; xm[y] = x + lado; dx[y] = cl(linha(lado ? ND : NE, y) + (lado ? -1 : 1) * folga(y, lado) - xm[y], -14, 14) * ss(525 + TOPO, 585 + TOPO, y) }
      const D = suave(dx, 9), L = suave(xm, 5); if (it === 7) console.log('nuca', dx.filter((_, y) => y % 25 === 0 && y > 530).map((v) => v?.toFixed(1)).join(' '))
      for (const i of e) { const y = cl(Math.round(P[i][1]), 0, H - 1); if (xm[y] == null || (lado ? P[i][0] < 370 : P[i][0] >= 370)) continue; P[i][0] += D[y] * Math.exp(-((Math.max(0, lado ? L[y] - P[i][0] : P[i][0] - L[y]) / 40) ** 2)) * ss(-3.5, -5, cabeca[i * 3 + 1]) * .8 } } } }
lados(6); alisar(6)
// linha do queixo: aproxima o contorno da malha do que se vê na foto, por ângulo
const Q = [[216, 565], [232, 592], [250, 618], [270, 645], [288, 668], [302, 690], [318, 705], [340, 717], [365, 721], [390, 722], [415, 712], [437, 700], [452, 688], [465, 675], [480, 660], [497, 642], [512, 625], [527, 610]].map(([x, y]) => [x - 380, y - 520]), O = [380, 520 + TOPO]
const raioFoto = (a) => { for (let i = 1; i < Q.length; i++) { const [p, q] = [Q[i - 1], Q[i]], c = Math.cos(a), s = Math.sin(a), ex = q[0] - p[0], ey = q[1] - p[1], de = c * ey - s * ex, r = (p[0] * ey - p[1] * ex) / de, t = (p[0] * s - p[1] * c) / de; if (t >= -.001 && t <= 1.001 && r > 0) return r } return null }
for (let it = 0; it < 5; it++) {
  if (it) alisar(4)
  const n = normais(), nb = 40, R = Array(nb).fill(null), a0 = .32, a1 = Math.PI - .32
  // a malha vista de frente, só o que está perto da câmera: o queixo contra o pescoço
  for (let i = 0; i < N; i++) if (usa[i] && !orelha[i]) { const x = P[i][0] - O[0], y = P[i][1] - O[1], a = Math.atan2(y, x), r = Math.hypot(x, y), X = desproj(...P[i]), l = Math.hypot(...X), nv = -(n[i * 3] * X[0] + n[i * 3 + 1] * X[1] + n[i * 3 + 2] * X[2]) / l; if (a < a0 || a > a1 || nv < 0 || nv > .35 || r > 260 || r < 90) continue; const Yc = cabeca[i * 3 + 1], Zc = cabeca[i * 3 + 2]; if (Yc < -9.2 || Zc < 2.2 + (-Yc - 5) * .9) continue; const b = Math.floor((a - a0) / (a1 - a0) * nb); R[b] = Math.max(R[b] ?? 0, r) }
  const dr = R.map((r, b) => { const f = raioFoto(a0 + (b + .5) / nb * (a1 - a0)); return r && f ? f + 5 - r : null }), D = suave(mediana(dr, 3).map((v) => (v == null ? null : cl(v, -14, 14))), 3)
  if (it === 0 || it === 4) console.log('queixo dr', dr.map((v) => v?.toFixed(0) ?? '-').join(' '))
  for (let i = 0; i < N; i++) if (usa[i] && !orelha[i]) { const x = P[i][0] - O[0], y = P[i][1] - O[1], a = Math.atan2(y, x), r = Math.hypot(x, y); if (a <= 0) continue; const b = cl((a - a0) / (a1 - a0) * nb - .5, 0, nb - 1), i0 = Math.floor(b), i1 = Math.min(nb - 1, i0 + 1), d = D[i0] + (D[i1] - D[i0]) * (b - i0), rm = (raioFoto(a) ?? 200) - d; const k = Math.exp(-(((r - rm) / (r > rm ? 60 : 38)) ** 2)) * ss(0, .3, Math.min(a, Math.PI - a)) * ss(-10.5, -8.5, cabeca[i * 3 + 1]) * .8; P[i][0] += x / r * d * k; P[i][1] += y / r * d * k }
}
alisar(14); lados(4); alisar(4); lados(2); alisar(1); lados(5, 13); nuca(); alisar(2); lados(2, 13)
// compacta: só os vértices usados
const novo = new Int32Array(N).fill(-1), pts = []; let q = 0
for (let i = 0; i < N; i++) if (usa[i]) { novo[i] = q++; pts.push([...P[i], cabeca[i * 3], cabeca[i * 3 + 1], cabeca[i * 3 + 2], orelha[i]].map((v) => +v.toFixed(4))) }
writeFileSync(`${TEMP}/pele.json`, JSON.stringify({ pts, fs: fs.map((f) => ({ c: f.costas ? 1 : 0, v: f.v.map((v) => novo[v]), t: f.t })) })); console.log('vértices', q, 'faces', fs.length)
// conferência
const e = 1.4, s = fs.map((f) => `<polygon points="${f.v.map((v) => `${((P[v][0] + 50) * e).toFixed(1)},${(P[v][1] * e).toFixed(1)}`).join(' ')}" stroke="${f.costas ? '#ff0' : '#0f0'}"/>`).join('')
await sharp({ create: { width: 900 * e, height: 880 * e, channels: 3, background: '#444' } }).composite([{ input: await sharp(`${PASTA}/perfil-li.png`).resize(800 * e).toBuffer(), left: 50 * e, top: TOPO * e }, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${900 * e}" height="${880 * e}"><g fill="none" stroke-width=".35" stroke-opacity=".6">${s}</g></svg>`) }]).png().toFile(`${TEMP}/pele.png`)
