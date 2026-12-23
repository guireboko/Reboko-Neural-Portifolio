// A foto como relevo fino por cima da cabeça: em repouso a imagem é a da foto, pixel a pixel, e some conforme a cabeça vira.
import { readFileSync, writeFileSync } from 'node:fs'
import { sharp, TEMP, cl, ss, mix, TOPO, W, H, proj, desproj, dist, borrar, triangulo } from './base.mjs'
const SITE = process.env.SITE, f32 = (n) => new Float32Array(readFileSync(`${TEMP}/${n}.bin`).buffer.slice(0))
const al = f32('al'), cor = f32('cor'), m = JSON.parse(readFileSync(`${SITE}/src/eu/medidas.json`)), bruto = readFileSync(`${SITE}/public/models/eu-malha.bin`), dados = bruto.buffer.slice(bruto.byteOffset, bruto.byteOffset + bruto.length)
let onde = 0; const ler = (T, n) => { const v = new T(dados, onde, n); onde += v.byteLength; return v }, { colunas: NA, linhas: NE } = m.cabelo
const [pos, , nor, idx, raios, peso] = [ler(Uint16Array, m.vertices * 3), ler(Uint16Array, m.vertices * 2), ler(Int16Array, m.vertices * 3), ler(Uint16Array, m.indices), ler(Uint16Array, NA * NE), ler(Uint8Array, m.vertices)]
// ---- profundidade, normal e peso do que se vê de frente
const Z = new Float32Array(W * H).fill(1e9), nv = [0, 1, 2].map(() => new Float32Array(W * H)), w = new Float32Array(W * H)
const P = Array.from({ length: m.vertices }, (_, i) => [pos[i * 3] / 50 - 200, pos[i * 3 + 1] / 50 - 200, pos[i * 3 + 2] / 800])
const pinta = (V, n, p, I, passa) => { for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]]; triangulo(V[a], V[b], V[c], W, H, (k, s, t, r) => { const z = s * V[a][2] + t * V[b][2] + r * V[c][2]; if (z >= Z[k] || (passa && !passa(s, t, r, a, b, c))) return; Z[k] = z; for (let e = 0; e < 3; e++) nv[e][k] = s * n[a * 3 + e] + t * n[b * 3 + e] + r * n[c * 3 + e]; w[k] = s * p[a] + t * p[b] + r * p[c] }) } }
pinta(P, Float32Array.from(nor, (v) => v / 32767), Float32Array.from(peso, (v) => v / 255), idx)
{ const { data, info } = await sharp(`${TEMP}/cabelo.png`).raw().toBuffer({ resolveWithObject: true }), V = [], X = [], n = new Float32Array(NA * NE * 3), I = [], { centro, de, ate, eixos } = m.cabelo
  for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const a = i / (NA - 1) * 2 * Math.PI - Math.PI, e = (de + j / (NE - 1) * (ate - de)) * Math.PI / 180, h = [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], c = eixos.map((l, k) => centro[k] + (l[0] * h[0] + l[1] * h[1] + l[2] * h[2]) * raios[j * NA + i] / 3000); X.push(c); V.push(proj(c)); if (i < NA - 1 && j < NE - 1) { const q = j * NA + i; I.push(q, q + 1, q + NA, q + 1, q + NA + 1, q + NA) } }
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = I.slice(i, i + 3), p = X[b].map((v, e) => v - X[a][e]), q = X[c].map((v, e) => v - X[a][e]), k = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; for (const v of [a, b, c]) for (let e = 0; e < 3; e++) n[v * 3 + e] += k[e] }
  for (let i = 0; i < NA * NE; i++) { const l = Math.hypot(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]) || 1; for (let e = 0; e < 3; e++) n[i * 3 + e] /= l }
  pinta(V, n, new Float32Array(NA * NE).fill(1), I, (s, t, r, a, b, c) => { const u = [a, b, c].reduce((q, v, k) => q + (v % NA) * [s, t, r][k], 0) / (NA - 1), v = [a, b, c].reduce((q, v, k) => q + Math.floor(v / NA) * [s, t, r][k], 0) / (NE - 1); return data[(Math.min(info.height - 1, Math.floor((1 - v) * info.height)) * info.width + Math.min(info.width - 1, Math.floor(u * info.width))) * 4 + 3] > 128 }) }
// fora da malha vale o vizinho mais próximo: ali a foto tem fio solto ou borda
const beira = dist((i) => Z[i] > 1e8)
const fonte = Int32Array.from({ length: W * H }, (_, i) => (beira[i] > 3 && (al[i] > .3 || i < W * (TOPO + 4)) ? i : -1)); const D = new Float32Array(W * H).fill(1e9); fonte.forEach((v, i) => { if (v >= 0) D[i] = 0 })
const passo1 = (i, j, c) => { if (fonte[j] >= 0 && D[j] + c < D[i]) { D[i] = D[j] + c; fonte[i] = fonte[j] } }
for (let r = 0; r < 2; r++) { for (let i = W + 1; i < W * H; i++) { passo1(i, i - 1, 1); passo1(i, i - W, 1); passo1(i, i - W - 1, 1.41); passo1(i, i - W + 1, 1.41) } for (let i = W * H - W - 2; i >= 0; i--) { passo1(i, i + 1, 1); passo1(i, i + W, 1); passo1(i, i + W + 1, 1.41); passo1(i, i + W - 1, 1.41) } }
const cheio = (A) => Float32Array.from(fonte, (j) => A[Math.max(0, j)]), z = borrar(cheio(Z), 1.6), n3 = nv.map((c) => borrar(cheio(c), 3)), wc = borrar(cheio(w), 2)
// ---- grade
const contorno = dist((i) => al[i] < .5 && i >= W * (TOPO + 4))
const PASSO = 4, gw = W / PASSO + 1, gh = Math.floor(H / PASSO) + 1, G = gw * gh, prof = new Uint16Array(G), nn = new Int8Array(G * 3), firme = new Uint8Array(G), pw = new Uint8Array(G)
for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const g = j * gw + i, x = Math.min(W - 1, i * PASSO), y = Math.min(H - 1, j * PASSO), k = y * W + x; prof[g] = z[k] * 800; const l = Math.hypot(n3[0][k], n3[1][k], n3[2][k]) || 1; for (let e = 0; e < 3; e++) nn[g * 3 + e] = n3[e][k] / l * 127; pw[g] = wc[k] * 255
  // degrau de profundidade ou contorno: ali o relevo esticaria, então a foto some mais cedo
  let a = 1e9, b = 0; for (let r = -5; r <= 5; r++) for (let q = -5; q <= 5; q++) { const v = z[cl(y + r, 0, H - 1) * W + cl(x + q, 0, W - 1)]; a = Math.min(a, v); b = Math.max(b, v) } firme[g] = 255 * ss(2.2, .7, b - a) * ss(4, 14, contorno[k]) }
writeFileSync(`${SITE}/public/models/eu-frente.bin`, Buffer.concat([prof, nn, firme, pw].map((v) => Buffer.from(v.buffer))))
m.frente = { colunas: gw, linhas: gh, passo: PASSO, topo: TOPO }; writeFileSync(`${SITE}/src/eu/medidas.json`, JSON.stringify(m))
// na borda da pele a foto traz um fio claro do fundo: vale a cor de 7 px para dentro
{ const d = dist((i) => al[i] < .5), o = Float32Array.from(cor); for (let y = TOPO + 330; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, k = ss(8, 5, d[i]); if (!k || al[i] < .01) continue; let b = -1, m = 1e9; for (let r = -9; r <= 9; r++) for (let q = -9; q <= 9; q++) { const X = x + q, Y = y + r; if (X < 0 || X >= W || Y >= H || q * q + r * r >= m || d[Y * W + X] < 7) continue; m = q * q + r * r; b = Y * W + X } if (b >= 0) for (let e = 0; e < 3; e++) cor[i * 3 + e] = mix(o[i * 3 + e], o[b * 3 + e], k) } }
// a ponta da gola encosta no maxilar: ali o recorte misturou pele com camisa
for (let y = TOPO + 568; y < TOPO + 579; y++) for (let x = 204; x < 216; x++) { const k = ss(216, 213.5, x) * ss(567, 570, y - TOPO + (x - 204) * .1); for (let e = 0; e < 3; e++) cor[(y * W + x) * 3 + e] = mix(cor[(y * W + x) * 3 + e], [15, 14, 16][e], k) }
const img = Buffer.alloc(W * H * 4); for (let i = 0; i < W * H; i++) { for (let e = 0; e < 3; e++) img[i * 4 + e] = cl(Math.round(cor[i * 3 + e]), 0, 255); img[i * 4 + 3] = 255 * al[i] }
// cor por baixo da transparência, para a borda não puxar escuro nem azul
{ const q = Int32Array.from(al, (a, i) => (a > .5 ? i : -1)), d = Float32Array.from(q, (v) => (v < 0 ? 1e9 : 0)), t = (i, j, c) => { if (q[j] >= 0 && d[j] + c < d[i]) { d[i] = d[j] + c; q[i] = q[j] } }; for (let i = W; i < W * H; i++) { t(i, i - 1, 1); t(i, i - W, 1) } for (let i = W * H - W - 1; i >= 0; i--) { t(i, i + 1, 1); t(i, i + W, 1) } for (let i = 0; i < W * H; i++) if (al[i] < .06 && d[i] < 40) for (let e = 0; e < 3; e++) img[i * 4 + e] = img[q[i] * 4 + e] }
await sharp(img, { raw: { width: W, height: H, channels: 4 } }).webp({ quality: 93, alphaQuality: 100, smartSubsample: true }).toFile(`${SITE}/public/models/eu-frente.webp`)
await sharp({ create: { width: W, height: H, channels: 3, background: '#303034' } }).composite([{ input: img, raw: { width: W, height: H, channels: 4 } }]).png().toFile(`${TEMP}/frente-ver.png`)
console.log('frente', gw, gh)
