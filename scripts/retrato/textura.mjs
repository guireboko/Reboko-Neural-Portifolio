// Pinta a pele, os olhos e a camisa em uma só textura e grava as malhas do site.
import { readFileSync, writeFileSync } from 'node:fs'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { sharp, TEMP, cl, ss, mix, TOPO, W, H, F, M, cam, proj, desproj, dist, borrar, cubica, triangulo } from './base.mjs'
const f32 = (n) => new Float32Array(readFileSync(`${TEMP}/${n}.bin`).buffer.slice(0))
const al = f32('al'), cor = f32('cor'), ha = f32('ha'), { pts, fs } = JSON.parse(readFileSync(`${TEMP}/pele.json`)), cab = JSON.parse(readFileSync(`${TEMP}/cabelo.json`))
const N = pts.length, T = 2048, FACE = 1536, COSTAS = 512
const linha = (p, y) => { y -= TOPO; if (y <= p[0][1]) return p[0][0]; for (let i = 1; i < p.length; i++) if (y <= p[i][1]) return mix(p[i - 1][0], p[i][0], (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1])); return p.at(-1)[0] }
const PE = [[217, 565], [213, 600], [211, 640], [212, 680], [216, 710], [221, 735], [230, 755], [241, 775], [255, 800]], PD = [[529, 606], [515, 622], [503, 635], [499, 650], [494, 680], [489, 720], [487, 760], [487, 800]]
const camisa = (x, y) => (y > TOPO + 555 && x < linha(PE, y) - 1) || (y > TOPO + 606 && x > linha(PD, y) + 1)
// ---- fontes: pele e camisa, cada uma estendida para fora do seu contorno
const estender = (ok, n) => { const o = Float32Array.from(cor), v = Uint8Array.from({ length: W * H }, (_, i) => (ok(i) ? 1 : 0)); for (let p = 0; p < n; p++) { const novo = []; for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (v[i]) continue; let w = 0; const s = [0, 0, 0]; for (const j of [i - 1, i + 1, i - W, i + W, i - W - 1, i - W + 1, i + W - 1, i + W + 1]) if (v[j]) { w++; for (let e = 0; e < 3; e++) s[e] += o[j * 3 + e] } if (w) novo.push([i, s.map((q) => q / w)]) } for (const [i, c] of novo) { v[i] = 1; for (let e = 0; e < 3; e++) o[i * 3 + e] = c[e] } } return o }
const paraFora = dist((i) => al[i] < .5)
const pele = estender((i) => paraFora[i] > 5 && !camisa(i % W, (i / W) | 0), 14), pano = estender((i) => al[i] > .85 && camisa(i % W, (i / W) | 0) && camisa(i % W + (i % W > 380 ? -7 : 7), (i / W) | 0), 150)
const pw0 = Float32Array.from({ length: W * H }, (_, i) => (al[i] > .5 && !camisa(i % W, (i / W) | 0) ? 1 : 0) * ss(.3, .03, ha[i]))
const canal = (S) => [0, 1, 2].map((e) => Float32Array.from({ length: W * H }, (_, i) => S[i * 3 + e])), CP = canal(pele)
const baixa = CP.map((c) => borrar(c, 5, pw0)), media = CP.map((c) => borrar(c, 7, pw0))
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
const peso = (n, p) => { const x = Math.round(p[0] - .5), y = Math.round(p[1] - .5); if (x < 3 || y < 3 || x >= W - 3 || y >= H - 2) return 0; const k = y * W + x; if (dobra(p) && p[2] - Zm[k] < 1.5) return ss(-.35, .1, frente(n, p)); const vis = p[2] - Zm[k] < .55 + .9 * ss(.6, .1, frente(n, p)) ? 1 : 0; const m = Math.min(1e8, Zm[Math.max(0, k - 9 * W)], Zm[k], Zm[Math.max(0, k - 5 * W)]), atras = p[2] - m > .8 && p[1] > TOPO + 560; return vis * ss(.2, .48, frente(n, p)) * pw0[k] * (atras ? ss(3, 20, degrau[k]) : 1) }
// ---- preenchimento por vértice: o que a foto não vê herda a cor dos vizinhos, com a sombra do lugar
const viz = Array.from({ length: N }, () => new Set()); for (const f of fs) f.v.forEach((v, i) => { const b = f.v[(i + 1) % f.v.length]; viz[v].add(b); viz[b].add(v) })
const vw = new Float32Array(N), vc = Array.from({ length: N }, (_, i) => { vw[i] = peso([0, 1, 2].map((e) => nor[i * 3 + e]), pts[i]); if (ao[i] < .12) vw[i] = Math.min(.4, vw[i]); const k = cl(Math.round(pts[i][1]), 0, H - 1) * W + cl(Math.round(pts[i][0]), 0, W - 1); return vw[i] > .5 ? media.map((m) => m[k]) : [178, 128, 102] })
const sombra = Float32Array.from(ao, (a, i) => mix(pts[i][6] > .3 ? .5 : .38, 1, ss(.0, .62, a)))
// a cor vista já traz a sombra do seu lugar: tira antes de espalhar, para não escurecer duas vezes
for (let i = 0; i < N; i++) if (vw[i] > .5 && !pts[i][6]) vc[i] = vc[i].map((v) => v / Math.max(.7, mix(1, sombra[i], .85)))
const ordem = [...Array(N).keys()]; for (let k = 0; k < 900; k++) { for (const i of k % 2 ? ordem : [...ordem].reverse()) if (vw[i] <= .5 && viz[i].size) { const s = [0, 0, 0]; for (const j of viz[i]) for (let e = 0; e < 3; e++) s[e] += vc[j][e]; for (let e = 0; e < 3; e++) vc[i][e] = s[e] / viz[i].size } }
// quão longe do que a foto viu: a sombra do queixo e a barba entram aos poucos
const escondido = Float32Array.from(vw, (w) => (w > .5 ? 0 : 1)); for (let k = 0; k < 80; k++) { const a = Float32Array.from(escondido); for (let i = 0; i < N; i++) if (viz[i].size && vw[i] <= .5) { let s = 0; for (const j of viz[i]) s += a[j]; escondido[i] = s / viz[i].size } }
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
for (const f of fs) { const A = f.t.map((t) => uvA(f, t)); for (let i = 1; i < f.v.length - 1; i++) { const [a, b, c] = [0, i, i + 1], [p, q, r] = [a, b, c].map((k) => f.v[k])
  triangulo(A[a], A[b], A[c], T, T, (k, u, v, t, x, y) => {
    const P = [0, 1, 2].map((e) => u * pts[p][e] + v * pts[q][e] + t * pts[r][e]), n = [0, 1, 2].map((e) => u * nor[p * 3 + e] + v * nor[q * 3 + e] + t * nor[r * 3 + e]), l = Math.hypot(...n) || 1
    let w = peso(n.map((v) => v / l), P); const esc = u * ao[p] + v * ao[q] + t * ao[r], som = u * aoRef[p] + v * aoRef[q] + t * aoRef[r]; 
    const Yc = u * pts[p][4] + v * pts[q][4] + t * pts[r][4], Zc = u * pts[p][5] + v * pts[q][5] + t * pts[r][5], ny = n[1] / l, longe = ss(.2, .75, u * escondido[p] + v * escondido[q] + t * escondido[r]), baixo = mix(1, .58, ss(.15, -.6, ny) * ss(-2.5, -4.5, Yc) * longe), barba = longe * ss(-3, -5, Yc) * ss(-10.5, -8.5, Yc) * ss(1, 3.5, Zc)
    const cx = pp(x * .5, 232, 90), cy = pp(y * .5, 440 + TOPO, 90), ck = Math.round(cy) * W + Math.round(cx)
    for (let e = 0; e < 3; e++) { const fill = (u * vc[p][e] + v * vc[q][e] + t * vc[r][e]) * mix(1, som, .85), hp = cl(cubica(pele, 3, cx, cy, e) - baixa[e][ck], -7, 7); const foto = w > 0 ? cl(cubica(pele, 3, P[0], P[1], e), 0, 255) : 0; const c0 = u * couro[p] + v * couro[q] + t * couro[r], c = c0 * mix(1, .55 + .9 * grao(x, y), ss(1, .6, c0)); img[k * 4 + e] = mix(mix((fill + hp * .8 * som) * baixo * (1 - barba * [.2, .2, .19][e] * ss(.45, .85, grao(x + 700, y))), [36, 28, 24][e] + hp, c), foto, w) }
    img[k * 4 + 3] = 1; feito[k] = 1 }, .5) } }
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
{ const zs = borrar(Float32Array.from(Z, (z) => Math.min(z, 80)), 3); remendo([354, 502 + TOPO, 438, 528 + TOPO], [FACE, COSTAS + 260, 120, 40], (u, v) => [zs[Math.round(v) * W + Math.round(u)] + .6, [0, 0, 1]], () => [66, 36, 29]) }
const nPele = partes.pos.length, iPele = partes.i.length
// ---- camisa: relevo próprio, que continua por trás do pescoço
const PX = 8, YC = TOPO + 480, TY = FACE + 4, TH = T - TY - 4, TX = T - 8, fora = dist((i) => al[i] < .5), gw = W / PX + 1, gh = Math.floor((H - YC) / PX) + 2, b0 = partes.pos.length
const zPesc = (lado, y) => { const p = lado ? PD : PE, x = Math.round(linha(p, y)) + (lado ? -6 : 6); return Z[Math.min(H - 1, Math.round(y)) * W + x] }
const zs = [0, 1].map((l) => { const a = Array.from({ length: H }, (_, y) => (y > TOPO + 580 ? zPesc(l, y) : NaN)); const ok = a.filter((v) => v < 100); const m = ok.reduce((s, v) => s + v, 0) / ok.length; const b = a.map((v) => (v < 100 ? v : m)); return b.map((_, i) => { let s = 0, n = 0; for (let k = -25; k <= 25; k++) if (b[i + k]) { s += b[i + k]; n++ } return s / n }) }); console.log('pescoço cm', zs.map((z) => [z[TOPO + 640], z[TOPO + 760]].map((v) => v.toFixed(1))))
const profC = (u, v) => { const lado = u > 380 ? 1 : 0, y = cl(v, 0, H - 1), x = linha(lado ? PD : PE, y), s = lado ? u - x : x - u, z = zs[lado][Math.round(y)]; if (s < 0) return z - .35 + Math.min(4.5, -s * .13); const k = cl(at(fora, u, v) / 70); return z - .35 - 2.6 * (1 - Math.exp(-s / 55)) - 2.5 * ss(TOPO + 640, TOPO + 800, y) + 6 * (1 - Math.sqrt(1 - (1 - k) ** 2)) }
function at(A, u, v) { return A[cl(Math.round(v), 0, H - 1) * W + cl(Math.round(u), 0, W - 1)] }
const mapa = new Int32Array(gw * gh).fill(-1)
const vale = (u, v) => { const lado = u > 380 ? 1 : 0, x = linha(lado ? PD : PE, v), s = lado ? u - x : x - u; if (v < TOPO + (lado ? 590 : 548)) return false; if (s < 0) return s > -48 && v > TOPO + (lado ? 604 : 545); for (let r = -10; r <= 10; r += 5) for (let q = -10; q <= 10; q += 5) if (at(al, u + q, v + r) > .02) return true; return false }
for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const u = i * PX, v = Math.min(H, YC + j * PX); if (!vale(u, v)) continue; const e = 3, P = (a, b) => desproj(a, b, profC(a, b)), p = P(u + e, v).map((q, k) => q - P(u - e, v)[k]), r = P(u, v - e).map((q, k) => q - P(u, v + e)[k]), n = [p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]], l = Math.hypot(...n); mapa[j * gw + i] = por([u, v, profC(u, v)], [4 + u / W * TX, TY + (v - YC) / (H - YC) * TH], n.map((q) => q / l), 0) }
for (let j = 0; j < gh - 1; j++) for (let i = 0; i < gw - 1; i++) { const [a, b, c, d] = [mapa[j * gw + i], mapa[j * gw + i + 1], mapa[(j + 1) * gw + i], mapa[(j + 1) * gw + i + 1]]; if (Math.min(a, b, c, d) >= 0) partes.i.push(a, c, b, b, c, d) }
for (let y = 0; y < TH; y++) for (let x = 0; x < TX; x++) { const u = (x + .5) / TX * W, v = YC + (y + .5) / TH * (H - YC), k = (TY + y) * T + 4 + x, lado = u > 380 ? 1 : 0, xx = linha(lado ? PD : PE, v), s = lado ? u - xx : xx - u; for (let e = 0; e < 3; e++) img[k * 4 + e] = cl(cubica(pano, 3, u, v, e), 0, 255) * mix(1, .55, ss(4, -14, s)); img[k * 4 + 3] = s < 2 ? ss(-40, -26, s) * ss(0, 10, v - TOPO - (lado ? 632 : 572) + s * .3) : s < 34 && v < TOPO + (lado ? 630 : 570) - s * (lado ? .1 : 0) ? 0 : cl(cubica(al, 1, u, v, 0)); feito[k] = 1 }
// ---- borda das ilhas
for (let p = 0; p < 8; p++) { const n = []; for (let y = 1; y < T - 1; y++) for (let x = 1; x < T - 1; x++) { const k = y * T + x; if (feito[k]) continue; const j = [k - 1, k + 1, k - T, k + T].filter((q) => feito[q]); if (j.length) n.push([k, [0, 1, 2, 3].map((e) => j.reduce((s, q) => s + img[q * 4 + e], 0) / j.length)]) } for (const [k, c] of n) { feito[k] = 1; for (let e = 0; e < 4; e++) img[k * 4 + e] = c[e] } }
for (let k = 0; k < T * T; k++) if (!feito[k]) { img[k * 4] = 150; img[k * 4 + 1] = 105; img[k * 4 + 2] = 85; img[k * 4 + 3] = 1 }
await sharp(Buffer.from(Uint8Array.from(img, (v, i) => cl(i % 4 === 3 ? v * 255 : v, 0, 255))), { raw: { width: T, height: T, channels: 4 } }).png().toFile(`${TEMP}/pele-tex.png`)
// ---- arquivos do site
const n = partes.pos.length; if (n > 65535) throw Error('vértices demais')
const R = cab.R, buf = [Buffer.from(Uint16Array.from(partes.pos.flatMap(([u, v, d]) => [(u + 200) * 50, (v + 200) * 50, d * 800])).buffer), Buffer.from(Uint16Array.from(partes.uv.flatMap(([a, b]) => [a / T * 65535, (1 - b / T) * 65535])).buffer), Buffer.from(Int16Array.from(partes.nor.flat(), (v) => v * 32767).buffer), Buffer.from(Uint16Array.from(partes.i).buffer), Buffer.from(Uint16Array.from(R, (v) => v * 3000).buffer), Buffer.from(Uint8Array.from(partes.w, (v) => v * 255).buffer)]
const SITE = process.env.SITE; writeFileSync(`${SITE}/public/models/eu-malha.bin`, Buffer.concat(buf))
const q3 = (a) => a.map((v) => +v.toFixed(4))
writeFileSync(`${SITE}/src/eu/medidas.json`, JSON.stringify({ vertices: n, indices: partes.i.length, pele: iPele, f: +F.f.toFixed(2), cx: F.cx, cy: F.cy + TOPO, altura: H, origem: q3(cam([0, 0, 0])), pivo: q3(cam([0, -6, -3])), cabelo: { centro: q3(cab.C), colunas: cab.NA, linhas: cab.NE, de: cab.E0, ate: cab.E1, eixos: M.map(q3) } }))
await sharp(`${TEMP}/pele-tex.png`).webp({ quality: 90, alphaQuality: 90, smartSubsample: true }).toFile(`${SITE}/public/models/eu-pele.webp`)
await sharp(`${TEMP}/cabelo.png`).webp({ quality: 88, alphaQuality: 90, smartSubsample: true }).toFile(`${SITE}/public/models/eu-cabelo.webp`)
console.log('vértices', n, 'pele', nPele, 'triângulos', partes.i.length / 3)
