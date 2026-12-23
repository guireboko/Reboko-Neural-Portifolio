// Pinta a pele, os olhos e a camisa em uma só textura e grava as malhas do site.
import { readFileSync, writeFileSync } from 'node:fs'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { sharp, TEMP, cl, ss, mix, TOPO, W, H, F, M, cam, proj, desproj, dist, borrar, cubica, triangulo, QUEIXO, ESQ, DIR, emX, emY } from './base.mjs'
const f32 = (n) => new Float32Array(readFileSync(`${TEMP}/${n}.bin`).buffer.slice(0))
const al = f32('al'), cor = f32('cor'), ha = f32('ha'), { pts, fs } = JSON.parse(readFileSync(`${TEMP}/pele.json`)), cab = JSON.parse(readFileSync(`${TEMP}/cabelo.json`))
const cortes = [
  [[-9, -1], [-3, -1], [-1, -.4], [1, -.6], [2, -1], [3, -1.5], [5, -2.4], [6, -2.8], [7, -3.7], [7.7, -6.1], [8.7, -7.3], [9.5, -8], [10.5, -9.3], [13, -11]],
  [[-9, -1], [-3, -1], [-1, -.6], [1, -1.1], [3, -2.2], [5, -3.6], [6, -4.45], [7, -5.6], [8.7, -7.3], [9.5, -8], [10.5, -9.3], [13, -11]],
]
/** O maxilar de verdade, visto quando a cabeça vira: desce da orelha, arredonda o canto e segue até o queixo. */
const osso = [[-9, 0], [-2, 0], [-1, -.2], [-.2, -1.3], [.4, -2.3], [1.1, -3.25], [2, -3.9], [3.2, -4.4], [5, -4.95], [7, -6], [8.2, -6.5], [8.7, -6.7], [9.5, -7.15], [10.5, -8.6], [13, -11]]
const orelhaSolta = (p) => p[6] > .7 && (p[4] > -1.5 || Math.abs(p[3]) > 6.2)
/** Altura acima de cada borda, em cm: a que vale de frente e a do osso. */
const acimaOsso = (p) => (orelhaSolta(p) ? 9 : p[4] - emX(osso, p[5]) - .35 * ss(3, 1.5, Math.abs(p[3])))
const acima = (p) => (orelhaSolta(p) ? 9 : p[4] - emX(cortes[+(p[3] > 0)], p[5]))
for (let i = fs.length - 1; i >= 0; i--) if (fs[i].v.every((v) => acimaOsso(pts[v]) < -1.6)) fs.splice(i, 1)
const N = pts.length, T = 2048, FACE = 1536, COSTAS = 512
const camisa = (x, y) => (y > TOPO + 566 && x < emY(ESQ, y) - 1) || (y > TOPO + 612 && x > emY(DIR, y) + 1)
// ---- cabeça e pescoço separados pelo fio da barba
const naCabeca = (x, y) => y - TOPO < (x < 226 ? 580 - (226 - x) * 2 : x > 520 ? 616 - (x - 520) * 1.5 : emX(QUEIXO, x))
const dDentro = dist((i) => !naCabeca(i % W, (i / W) | 0)), dFora = dist((i) => naCabeca(i % W, (i / W) | 0))
// ---- fontes: pele e camisa, cada uma estendida para fora do seu contorno
const estender = (ok, n) => { const o = Float32Array.from(cor), v = Uint8Array.from({ length: W * H }, (_, i) => (ok(i) ? 1 : 0)); for (let p = 0; p < n; p++) { const novo = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (v[i]) continue; let w = 0; const s = [0, 0, 0]; for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) if (v[j]) { w++; for (let e = 0; e < 3; e++) s[e] += o[j * 3 + e] } if (w) novo.push([i, s.map((q) => q / w)]) } for (const [i, c] of novo) { v[i] = 1; for (let e = 0; e < 3; e++) o[i * 3 + e] = c[e] } } return o }
const paraFora = dist((i) => al[i] < .5)
const pele = estender((i) => paraFora[i] > 5 && !camisa(i % W, (i / W) | 0), 14), pano = estender((i) => al[i] > .85 && camisa(i % W, (i / W) | 0) && camisa(i % W + (i % W > 380 ? -7 : 7), (i / W) | 0), 150)
const pw0 = Float32Array.from({ length: W * H }, (_, i) => (al[i] > .5 && !camisa(i % W, (i / W) | 0) ? 1 : 0) * ss(.3, .03, ha[i]))
const canal = (S) => [0, 1, 2].map((e) => Float32Array.from({ length: W * H }, (_, i) => S[i * 3 + e])), CP = canal(pele)
const baixa = CP.map((c) => borrar(c, 5, pw0)), media = CP.map((c) => borrar(c, 7, pw0))
// ---- tronco: pescoço e camisa inteiros, com o pescoço continuado por trás do maxilar
const topoDir = (x) => TOPO + 612 + (x - 499) * .55 // borda de cima da camisa à direita, até onde a foto a mostra
const ehCamisa = (x, y) => (x < emY(ESQ, y) && y > TOPO + 566) || (x > emY(DIR, y) && y > topoDir(Math.min(x, 517)))
const tronco = Float32Array.from(cor), falta = new Uint8Array(W * H)
for (let y = TOPO + 566; y < TOPO + 579; y++) for (let x = 200; x < 215; x++) for (let e = 0; e < 3; e++) tronco[(y * W + x) * 3 + e] = Math.min(tronco[(y * W + x) * 3 + e], [16, 15, 17][e])
{ const y0 = TOPO + 440
  for (let y = y0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, l = emY(ESQ, y), r = emY(DIR, y), barba = 6 + 6 * ss(262, 300, x) * ss(478, 440, x)
    if (ehCamisa(x, y)) { if (dFora[i] < 4) for (let e = 0; e < 3; e++) tronco[i * 3 + e] = pano[i * 3 + e]; continue }
    if (x < l - 6 || x > r + 6) { falta[i] = 2; continue }
    if (dFora[i] < barba || x < l + 4 || x > r - 4) falta[i] = 1 }
  // pele que não se vê: cresce da que se vê e depois assenta
  let borda = []; for (let i = y0 * W; i < W * H; i++) if (!falta[i] && !ehCamisa(i % W, (i / W) | 0)) borda.push(i)
  const feito = Uint8Array.from(falta, (v) => (v ? 0 : 1)), alvo = []
  for (let i = 0; i < y0 * W; i++) feito[i] = 1
  for (let i = y0 * W; i < W * H; i++) if (!falta[i] && ehCamisa(i % W, (i / W) | 0)) feito[i] = 1
  while (borda.length) { const n = []; for (const i of borda) for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= y0 * W && j < W * H && !feito[j]) { feito[j] = 1; for (let e = 0; e < 3; e++) tronco[j * 3 + e] = tronco[i * 3 + e]; alvo.push(j); n.push(j) } borda = n }
  const pode = new Uint8Array(W * H); for (const j of alvo) pode[j] = 1; const pele1 = (j) => j >= y0 * W && j < W * H && (pode[j] || !ehCamisa(j % W, (j / W) | 0))
  for (let k = 0; k < 700; k++) for (const i of k % 2 ? alvo : [...alvo].reverse()) { let w = 0; const s = [0, 0, 0]; for (const j of [i - 1, i + 1, i - W, i + W]) if (pele1(j)) { w++; for (let e = 0; e < 3; e++) s[e] += tronco[j * 3 + e] } if (w) for (let e = 0; e < 3; e++) tronco[i * 3 + e] = s[e] / w }
  // sombra do maxilar, mais funda quanto mais escondido, e o grão da pele
  const liso = Float32Array.from(tronco); for (const i of alvo) { const x = i % W, y = (i / W) | 0, s = 1 - .42 * ss(4, 75, dDentro[i]), g = (TOPO + 440 + ((y + x * 3) % 90)) * W + 232 + ((x * 5 + y) % 80); for (let e = 0; e < 3; e++) tronco[i * 3 + e] = cl(liso[i * 3 + e] * s + cl(pele[g * 3 + e] - baixa[e][g], -5, 5) * .5 * s, 0, 255) } }
// a emenda entre a pele da foto e a inventada se dilui; perto da gola, nada de pele sobre o pano
{ const base = Float32Array.from(tronco)
  for (let y = TOPO + 560; y < H - 8; y++) for (let x = 210; x < 505; x++) { const i = y * W + x, d = dFora[i]; if (d <= 0 || d > 26 || x < emY(ESQ, y) + 6 || x > emY(DIR, y) - 6) continue; const k = ss(26, 14, d) * .85; if (k > 0) for (let e = 0; e < 3; e++) { let s = 0, w = 0; for (let b = -8; b <= 8; b += 2) for (let a = -8; a <= 8; a += 2) { const g = Math.exp(-(a * a + b * b) / 40); s += base[((y + b) * W + x + a) * 3 + e] * g; w += g } tronco[i * 3 + e] = mix(base[i * 3 + e], s / w + cl(base[i * 3 + e] - s / w, -5, 5) * .5, k) } }
  for (let y = TOPO + 600; y < TOPO + 712; y++) for (let x = 485; x < 545; x++) { const i = y * W + x, r = emY(DIR, y), acimaDaGola = y < topoDir(x) + 12; if (x > r - .5 && y > topoDir(Math.min(x, 535)) - 4 && (x < r + 6 || acimaDaGola)) for (let e = 0; e < 3; e++) tronco[i * 3 + e] = Math.min(tronco[i * 3 + e], [5, 4, 6][e]) } }
// a linha entre pescoço e gola: sem fio claro e sem serrilhado
for (let y = TOPO + 616; y < TOPO + 715; y++) { const r = emY(DIR, y), m = (y * W + Math.round(r) - 7) * 3; for (let x = Math.round(r) - 6; x <= r; x++) for (let e = 0; e < 3; e++) { const k = (y * W + x) * 3 + e; tronco[k] = Math.min(tronco[k], tronco[m + e]) } }
{ const base = Float32Array.from(tronco); for (let y = TOPO + 572; y < H - 3; y++) for (const [c, t] of [[emY(ESQ, y), 760], [emY(DIR, y), 720]]) { if (y > TOPO + t || (c > 400 && y < TOPO + 618)) continue; for (let x = Math.floor(c) - 3; x <= c + 4; x++) for (let e = 0; e < 3; e++) { let s = 0, w = 0; for (let b = -2; b <= 2; b++) for (let a = -1; a <= 1; a++) { const g = Math.exp(-(a * a) / 1.2 - b * b / 3); s += base[((y + b) * W + x + a) * 3 + e] * g; w += g } tronco[(y * W + x) * 3 + e] = s / w } } }
/** O que é cabeça na foto; a faixa logo abaixo da linha vai junto, esmaecendo, por causa dos fios da barba. */
const HM = Float32Array.from({ length: W * H }, (_, i) => { const d = dFora[i] > 0 ? dFora[i] - .5 : .5 - dDentro[i], x = i % W, a = ss(1.1, -1.1, d), l = 11 * ss(262, 300, x) * ss(474, 440, x); return d <= 0 || d > l ? a : Math.max(a, ss(l, l * .35, d)) })
/** A mesma linha para a cabeça, em cm: positivo acima dela. */
const HC = HM.map((_, i) => (dFora[i] > 0 ? .5 - dFora[i] : dDentro[i] - .5) / 24)
const dCamisa = dist((i) => camisa(i % W, (i / W) | 0))
writeFileSync(`${TEMP}/hm.bin`, Buffer.from(HM.buffer))
await sharp(Buffer.from(Uint8Array.from(tronco, (v) => cl(v, 0, 255))), { raw: { width: W, height: H, channels: 3 } }).png().toFile(`${TEMP}/tronco.png`)
// ---- malha: normais, visibilidade na foto, sombra própria
const X = pts.map((p) => desproj(p[0], p[1], p[2])), nor = new Float32Array(N * 3), idx = []
for (const f of fs) for (let i = 1; i < f.v.length - 1; i++) { const [a, b, c] = [f.v[0], f.v[i], f.v[i + 1]]; idx.push(a, b, c); const p = X[b].map((v, e) => v - X[a][e]), q = X[c].map((v, e) => v - X[a][e]), k = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; for (const v of [a, b, c]) for (let e = 0; e < 3; e++) nor[v * 3 + e] += k[e] }
for (let i = 0; i < N; i++) { const l = Math.hypot(nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]) || 1; for (let e = 0; e < 3; e++) nor[i * 3 + e] /= l }
const Z = new Float32Array(W * H).fill(1e9); for (let i = 0; i < idx.length; i += 3) { const [a, b, c] = [pts[idx[i]], pts[idx[i + 1]], pts[idx[i + 2]]]; triangulo(a, b, c, W, H, (k, u, v, t) => { const z = u * a[2] + v * b[2] + t * c[2]; if (z < Z[k]) Z[k] = z }) }
// a foto não vale a menos de 3 px atrás de um degrau (o fio da barba não pode cair no pescoço)
const Zm = new Float32Array(W * H).fill(1e9); for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) { let m = 1e9; for (let r = -3; r <= 3; r++) for (let q = -3; q <= 3; q++) m = Math.min(m, Z[(y + r) * W + x + q]); Zm[y * W + x] = m }
const degrau = dist((i) => Z[i] < 1e8 && Z[i] - Zm[i] > .8)
const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(X.flat()), 3)); g.setIndex([...idx]); const bvh = new MeshBVH(g), raio = new THREE.Ray()
const ao = new Float32Array(N), DR = Array.from({ length: 56 }, (_, i) => { const y = 1 - 2 * (i + .5) / 56, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r] })
for (let i = 0; i < N; i++) { const n = [0, 1, 2].map((e) => nor[i * 3 + e]); let s = 0, w = 0; for (const d of DR) { const c = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]; if (c < .08) continue; w += c; raio.origin.set(X[i][0] + n[0] * .04, X[i][1] + n[1] * .04, X[i][2] + n[2] * .04); raio.direction.set(...d); const h = bvh.raycastFirst(raio, THREE.DoubleSide); if (!h || h.distance > 9) s += c; else s += c * ss(1, 9, h.distance) * .6 } ao[i] = s / w }
const frente = (n, p) => { const q = desproj(...p), l = Math.hypot(...q); return -(n[0] * q[0] + n[1] * q[1] + n[2] * q[2]) / l }
// entre os lábios e na beira das narinas vale sempre a foto: a dobra da malha riscaria uma linha
const dobra = ([u, v]) => (Math.abs(u - 386) < 66 && Math.abs(v - TOPO - 602) < 17) || (Math.abs(u - 396) < 60 && Math.abs(v - TOPO - 514) < 20)
// abaixo da linha a foto mostra o pescoço: o maxilar ali herda a pele da bochecha
const peso = (n, p) => { const x = Math.round(p[0] - .5), y = Math.round(p[1] - .5); if (x < 3 || y < 3 || x >= W - 3 || y >= H - 2) return 0; const k = y * W + x, lado = Math.max(ss(340, 292, x), ss(436, 484, x)); return pesoFoto(n, p, x, y, k) * ss(mix(-.12, .08, lado), mix(0, .5, lado), HC[k]) * (y > TOPO + 540 ? ss(3, 14, dCamisa[k]) : 1) }
const pesoFoto = (n, p, x, y, k) => { if (dobra(p) && p[2] - Zm[k] < 1.5) return ss(-.35, .1, frente(n, p)); const vis = p[2] - Zm[k] < .55 + .9 * ss(.6, .1, frente(n, p)) ? 1 : 0; const m = Math.min(1e8, Zm[Math.max(0, k - 9 * W)], Zm[k], Zm[Math.max(0, k - 5 * W)]), atras = p[2] - m > .8 && p[1] > TOPO + 560; return vis * ss(.2, .48, frente(n, p)) * pw0[k] * (atras ? ss(3, 20, degrau[k]) : 1) }
// ---- preenchimento por vértice: o que a foto não vê herda a cor dos vizinhos, com a sombra do lugar
const viz = Array.from({ length: N }, () => new Set()); for (const f of fs) f.v.forEach((v, i) => { const b = f.v[(i + 1) % f.v.length]; viz[v].add(b); viz[b].add(v) })
const vw = new Float32Array(N), vc = Array.from({ length: N }, (_, i) => { vw[i] = peso([0, 1, 2].map((e) => nor[i * 3 + e]), pts[i]); if (ao[i] < .12) vw[i] = Math.min(.4, vw[i]); const k = cl(Math.round(pts[i][1]), 0, H - 1) * W + cl(Math.round(pts[i][0]), 0, W - 1); return vw[i] > .5 ? media.map((m) => m[k]) : [178, 128, 102] })
const sombra = Float32Array.from(ao, (a, i) => mix(pts[i][6] > .3 ? .5 : .38, 1, ss(.0, .62, a)))
// a cor vista já traz a sombra do seu lugar: tira antes de espalhar, para não escurecer duas vezes
for (let i = 0; i < N; i++) if (vw[i] > .5 && !pts[i][6]) vc[i] = vc[i].map((v) => v / Math.max(.7, mix(1, sombra[i], .85)))
const ordem = [...Array(N).keys()]; for (let k = 0; k < 900; k++) { for (const i of k % 2 ? ordem : [...ordem].reverse()) if (vw[i] <= .5 && viz[i].size) { const s = [0, 0, 0]; for (const j of viz[i]) for (let e = 0; e < 3; e++) s[e] += vc[j][e]; for (let e = 0; e < 3; e++) vc[i][e] = s[e] / viz[i].size } }
// por baixo do cabelo o couro é escuro, para nenhuma fresta entre os fios mostrar pele
const couro = pts.map((p, i) => { const q = X[i].map((v, e) => v - cab.C[e]), h = [0, 1, 2].map((c) => M[0][c] * q[0] + M[1][c] * q[1] + M[2][c] * q[2]), a = Math.atan2(h[0], h[2]), e = Math.atan2(h[1], Math.hypot(h[0], h[2])) * 180 / Math.PI; if (e < cab.E0 || (p[6] > .1 && Math.abs(p[3]) > 7.7)) return 0; const lado = ss(55, 72, Math.abs(a) * 180 / Math.PI); return mix(1, .9, lado) * ss(mix(1.1, -1.2, lado), mix(2, 2, lado), cab.dl[cl(Math.round((e - cab.E0) / (cab.E1 - cab.E0) * (cab.NE - 1)), 0, cab.NE - 1) * cab.NA + cl(Math.round((a + Math.PI) / 2 / Math.PI * (cab.NA - 1)), 0, cab.NA - 1)]) })
const aoRef = Float32Array.from(sombra); console.log('vértices vistos', vw.filter((v) => v > .5).length, 'de', N)
// ---- pintura
const img = new Float32Array(T * T * 4), feito = new Uint8Array(T * T)
const uvA = (f, t) => (f.c ? [FACE + 4 + t[0] * (COSTAS - 8), 4 + (1 - t[1]) * (COSTAS - 8)] : [4 + t[0] * (FACE - 8), 4 + (1 - t[1]) * (FACE - 8)])
const h1 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }, n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return mix(mix(h1(i, j), h1(i + 1, j), x - i), mix(h1(i, j + 1), h1(i + 1, j + 1), x - i), y - j) }
/** Fios curtos e deitados, na escala da barba e do degradê. */
const grao = (x, y) => n2(x / 1.7, y / 4) * .6 + n2(x / 3 + 50, y / 2 + 9) * .4
const pp = (v, a, n) => { const t = ((v % (2 * n)) + 2 * n) % (2 * n); return a + (t > n ? 2 * n - t : t) }
const p6 = (h, p, q, r, u, v, t) => u * h(pts[p]) + v * h(pts[q]) + t * h(pts[r])
/** A transparência guarda a ordem em que o maxilar aparece: 1 já se vê de frente, daí para baixo só com a cabeça virada. */
const ordemDe = (s0, s1) => { if (s0 >= .05) return 1; const fim = ss(-1.1, 0, s1) * .3; if (s1 <= 0) return Math.min(fim, .3); const perto = cl((s0 + .05) / .1), longe = cl(-s0 / Math.max(.05, s1 - s0)); return perto > 0 ? mix(.86, 1, perto) : mix(.84, .3, longe) }
for (const f of fs) { const A = f.t.map((t) => uvA(f, t)); for (let i = 1; i < f.v.length - 1; i++) { const [a, b, c] = [0, i, i + 1], [p, q, r] = [a, b, c].map((k) => f.v[k])
  triangulo(A[a], A[b], A[c], T, T, (k, u, v, t, x, y) => {
    const P = [0, 1, 2].map((e) => u * pts[p][e] + v * pts[q][e] + t * pts[r][e]), n = [0, 1, 2].map((e) => u * nor[p * 3 + e] + v * nor[q * 3 + e] + t * nor[r * 3 + e]), l = Math.hypot(...n) || 1
    let w = peso(n.map((v) => v / l), P); const esc = u * ao[p] + v * ao[q] + t * ao[r], som = u * aoRef[p] + v * aoRef[q] + t * aoRef[r]; 
    const junto = p6(acima, p, q, r, u, v, t), sobreOsso = p6(acimaOsso, p, q, r, u, v, t), s0 = junto > 4 ? 9 : Math.min(cubica(HC, 1, P[0], P[1], 0), junto + .37), baixo = 1 - .3 * ss(.7, -.7, sobreOsso) * ss(.2, -.6, s0)
    const cx = pp(x * .5, 232, 90), cy = pp(y * .5, 440 + TOPO, 90), ck = Math.round(cy) * W + Math.round(cx)
    for (let e = 0; e < 3; e++) { const fill = (u * vc[p][e] + v * vc[q][e] + t * vc[r][e]) * mix(1, som, .85), hp = cl(cubica(pele, 3, cx, cy, e) - baixa[e][ck], -7, 7); const foto = w > 0 ? cl(cubica(pele, 3, P[0], P[1], e), 0, 255) : 0; const c0 = u * couro[p] + v * couro[q] + t * couro[r], c = c0 * mix(1, .55 + .9 * grao(x, y), ss(1, .6, c0)); img[k * 4 + e] = mix(mix((fill + hp * .8 * som) * baixo, [36, 28, 24][e] + hp, c), foto, w) }
    img[k * 4 + 3] = ordemDe(s0, junto > 4 ? 9 : sobreOsso); feito[k] = 1 }, .5) } }
// ---- olhos: um pedaço de esfera atrás das pálpebras, com a própria foto; e o escuro entre os lábios
const partes = { pos: [], uv: [], nor: [], w: [], i: [] }, novo = new Map()
const por = (P, t, n, w) => { partes.pos.push(P); partes.uv.push(t); partes.nor.push(n); partes.w.push(w); return partes.pos.length - 1 }
for (const f of fs) { const v = f.v.map((k, i) => { const t = uvA(f, f.t[i]), c = `${k},${t[0].toFixed(1)},${t[1].toFixed(1)}`; if (!novo.has(c)) novo.set(c, por(pts[k], t, [0, 1, 2].map((e) => nor[k * 3 + e]), ss(-15, -8.5, pts[k][4]))); return novo.get(c) }); for (let i = 1; i < v.length - 1; i++) partes.i.push(v[0], v[i], v[i + 1]) }
const remendo = (caixa, lugar, prof, tinta) => { const [x0, y0, x1, y1] = caixa, [ax, ay, aw, ah] = lugar, nx = 24, ny = 14, b = partes.pos.length
  for (let y = 0; y < ah; y++) for (let x = 0; x < aw; x++) { const u = mix(x0, x1, (x + .5) / aw), v = mix(y0, y1, (y + .5) / ah), c = tinta(u, v), k = (ay + y) * T + ax + x; for (let e = 0; e < 3; e++) img[k * 4 + e] = c[e]; img[k * 4 + 3] = 1; feito[k] = 1 }
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = mix(x0, x1, i / nx), v = mix(y0, y1, j / ny), [d, n] = prof(u, v); por([u, v, d], [ax + 1 + (aw - 2) * i / nx, ay + 1 + (ah - 2) * j / ny], n, 1) }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = b + j * (nx + 1) + i; partes.i.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2) } }
const fotoEm = (u, v) => [0, 1, 2].map((e) => cl(cubica(pele, 3, u, v, e), 0, 255))
const olhoCentro = [[-2.8, 3.45, 7.95], [2.8, 3.4, 7.95]]
olhoCentro.forEach((c, n) => { const C = cam(c), R = 1.42, p = proj(C), rx = 47, ry = 24; remendo([p[0] - rx, p[1] - ry, p[0] + rx, p[1] + ry], [FACE + n * 260, COSTAS + 4, 252, 140], (u, v) => { const d = desproj(u, v, 1), a = d.reduce((s, q) => s + q * q, 0), b = d.reduce((s, q, e) => s + q * C[e], 0), k = C.reduce((s, q) => s + q * q, 0) - R * R, D = Math.max(0, b * b - a * k), t = (b - Math.sqrt(D)) / a, X = d.map((q) => q * t); return [t, X.map((q, e) => (q - C[e]) / R)] }, fotoEm) })
{ const m = Z[(568 + TOPO) * W + 385]; remendo([316, 584 + TOPO, 456, 622 + TOPO], [FACE, COSTAS + 160, 280, 76], (u) => [m + .9 + ((u - 386) / 60) ** 2 * 1.1, [0, 0, 1]], fotoEm) }
// fundo das narinas: escuro quente no lugar do vazio
{ const zs = borrar(Float32Array.from(Z, (z) => Math.min(z, 80)), 3); remendo([354, 502 + TOPO, 438, 528 + TOPO], [FACE, COSTAS + 260, 120, 40], (u, v) => [zs[Math.round(v) * W + Math.round(u)] + .6, [0, 0, 1]], (u) => (u < 396 ? [188, 108, 84] : [104, 54, 40])) }
const nPele = partes.pos.length, iPele = partes.i.length
// ---- tronco: um relevo só para pescoço e gola, desenhado antes da cabeça
const PX = 5, YC = TOPO + 440, TY = FACE + 4, TH = T - TY - 4, TX = T - 8, fora = dist((i) => al[i] < .5), gw = W / PX + 1, gh = Math.floor((H - YC) / PX) + 1, b0 = partes.pos.length, i0 = partes.i.length
function at(A, u, v) { return A[cl(Math.round(v), 0, H - 1) * W + cl(Math.round(u), 0, W - 1)] }
/** Pescoço em forma de cilindro; a camisa continua dele para os ombros. */
const prof = (u, v) => { const t = Math.abs(u - 356) / 150, m = Math.min(t, .95), k = cl(at(fora, u, v) / 70), s = Math.max(0, (t - .95) * 150); return 49.4 + Math.max(0, v - 780) * .026 + Math.max(0, 780 - v) * .012 + 4.2 * (1 - Math.sqrt(1 - m * m)) + 2.6 * (1 - Math.exp(-s / 55)) - 2.5 * ss(TOPO + 640, TOPO + 800, v) * ss(0, 40, s) + 6 * (1 - Math.sqrt(1 - (1 - k) ** 2)) * ss(10, 60, s) }
/** Contorno: o da foto na camisa; no pescoço escondido, a continuação dele. */
const contorno = (u, v) => { const l = emY(ESQ, v), r = emY(DIR, v), y = v - TOPO
  if (u < l && y > 566) return cl(cubica(al, 1, u, v, 0))
  if (u > r && y > 600) return ss(-1, 1, v - topoDir(Math.min(u, 535))) * (u < 517 ? 1 : cl(cubica(al, 1, u, v, 0)))
  return ss(-1, 1, u - l) * ss(-1, 1, r - u) * ss(445, 470, y) }
const mapa = new Int32Array(gw * gh).fill(-1)
const vale = (u, v) => { for (let r = -10; r <= 10; r += 5) for (let q = -10; q <= 10; q += 5) if (contorno(cl(u + q, 0, W - 1), cl(v + r, YC, H - 1)) > .02) return true; return false }
for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const u = i * PX, v = Math.min(H, YC + j * PX); if (!vale(u, v)) continue; const e = 3, P = (a, b) => desproj(a, b, prof(a, b)), p = P(u + e, v).map((q, k) => q - P(u - e, v)[k]), r = P(u, v - e).map((q, k) => q - P(u, v + e)[k]), n = [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]], l = Math.hypot(...n); mapa[j * gw + i] = por([u, v, prof(u, v)], [4 + u / W * TX, TY + (v - YC) / (H - YC) * TH], n.map((q) => q / l), 0) }
for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) { const [a, b, c, d] = [mapa[j * gw + i], mapa[j * gw + i + 1], mapa[(j + 1) * gw + i], mapa[(j + 1) * gw + i + 1]]; if (Math.min(a, b, c, d) >= 0) partes.i.push(a, c, b, b, c, d) }
for (let y = 0; y < TH; y++) for (let x = 0; x < TX; x++) { const u = (x + .5) / TX * W, v = YC + (y + .5) / TH * (H - YC), k = (TY + y) * T + 4 + x; for (let e = 0; e < 3; e++) img[k * 4 + e] = cl(cubica(tronco, 3, u, v, e), 0, 255); img[k * 4 + 3] = contorno(u, v); feito[k] = 1 }
// o tronco vai primeiro na lista: a borda macia da cabeça se mistura com ele
partes.i = [...partes.i.slice(i0), ...partes.i.slice(0, i0)]; const nTronco = partes.i.length - i0
// ---- borda das ilhas
for (let p = 0; p < 8; p++) { const n = []; for (let y = 1; y < T - 1; y++) for (let x = 1; x < T - 1; x++) { const k = y * T + x; if (feito[k]) continue; const j = [k - 1, k + 1, k - T, k + T].filter((q) => feito[q]); if (j.length) n.push([k, [0, 1, 2, 3].map((e) => j.reduce((s, q) => s + img[q * 4 + e], 0) / j.length)]) } for (const [k, c] of n) { feito[k] = 1; for (let e = 0; e < 4; e++) img[k * 4 + e] = c[e] } }
for (let k = 0; k < T * T; k++) if (!feito[k]) { img[k * 4] = 150; img[k * 4 + 1] = 105; img[k * 4 + 2] = 85; img[k * 4 + 3] = 1 }
await sharp(Buffer.from(Uint8Array.from(img, (v, i) => cl(i % 4 === 3 ? v * 255 : v, 0, 255))), { raw: { width: T, height: T, channels: 4 } }).png().toFile(`${TEMP}/pele-tex.png`)
// ---- arquivos do site
const n = partes.pos.length; if (n > 65535) throw Error('vértices demais')
const R = cab.R, buf = [Buffer.from(Uint16Array.from(partes.pos.flatMap(([u, v, d]) => [(u + 200) * 50, (v + 200) * 50, d * 800])).buffer), Buffer.from(Uint16Array.from(partes.uv.flatMap(([a, b]) => [a / T * 65535, (1 - b / T) * 65535])).buffer), Buffer.from(Int16Array.from(partes.nor.flat(), (v) => v * 32767).buffer), Buffer.from(Uint16Array.from(partes.i).buffer), Buffer.from(Uint16Array.from(R, (v) => v * 3000).buffer), Buffer.from(Uint8Array.from(partes.w, (v) => v * 255).buffer)]
const SITE = process.env.SITE; writeFileSync(`${SITE}/public/models/eu-malha.bin`, Buffer.concat(buf))
const q3 = (a) => a.map((v) => +v.toFixed(4))
writeFileSync(`${SITE}/src/eu/medidas.json`, JSON.stringify({ vertices: n, indices: partes.i.length, tronco: nTronco, f: +F.f.toFixed(2), cx: F.cx, cy: F.cy + TOPO, altura: H, origem: q3(cam([0, 0, 0])), pivo: q3(cam([0, -6, -3])), cabelo: { centro: q3(cab.C), colunas: cab.NA, linhas: cab.NE, de: cab.E0, ate: cab.E1, eixos: M.map(q3) } }))
await sharp(`${TEMP}/pele-tex.png`).webp({ quality: 90, alphaQuality: 100, smartSubsample: true }).toFile(`${SITE}/public/models/eu-pele.webp`)
await sharp(`${TEMP}/cabelo.png`).webp({ quality: 88, alphaQuality: 90, smartSubsample: true }).toFile(`${SITE}/public/models/eu-cabelo.webp`)
console.log('vértices', n, 'pele', nPele, 'triângulos', partes.i.length / 3)
