// O cabelo como volume próprio: uma casca em volta do crânio, com o contorno da foto e os fios dela.
import { readFileSync, writeFileSync } from 'node:fs'
import * as THREE from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { sharp, TEMP, cl, ss, mix, TOPO, W, H, F, M, cam, proj, desproj, dist, borrar, cubica } from './base.mjs'
const f32 = (n) => new Float32Array(readFileSync(`${TEMP}/${n}.bin`).buffer.slice(0))
const al = f32('al'), cor = f32('cor'), { pts, fs } = JSON.parse(readFileSync(`${TEMP}/pele.json`))
const lum = (i) => cor[i * 3] * .3 + cor[i * 3 + 1] * .59 + cor[i * 3 + 2] * .11
// ---- onde a foto é cabelo: limite à mão (as sobrancelhas ficam de fora) e transparência pelo brilho
const LIM = [[0, 350], [186, 350], [197, 338], [203, 300], [222, 285], [235, 262], [395, 262], [430, 250], [540, 246], [572, 270], [582, 306], [590, 312], [596, 350], [800, 350]]
const lim = (x) => { for (let i = 1; i < LIM.length; i++) if (x <= LIM[i][0]) return mix(LIM[i - 1][1], LIM[i][1], (x - LIM[i - 1][0]) / (LIM[i][0] - LIM[i - 1][0])) + TOPO; return 350 + TOPO }
const L = Float32Array.from({ length: W * H }, (_, i) => lum(i))
// acima desta linha não há pele: brilho ali é fio
const semPele = (x, y) => y < TOPO + (x < 200 || x > 588 ? 344 : x < 217 ? 272 : 214)
const pele0 = Float32Array.from({ length: W * H }, (_, i) => (al[i] > .95 && !semPele(i % W, i / W) && (L[i] > 95 || i / W > lim(i % W)) && cor[i * 3] - cor[i * 3 + 2] > 22 ? 1 : 0))
const Sk = [0, 1, 2].map((e) => borrar(Float32Array.from({ length: W * H }, (_, i) => cor[i * 3 + e]), 14, pele0))
const LS = Float32Array.from({ length: W * H }, (_, i) => Sk[0][i] * .3 + Sk[1][i] * .59 + Sk[2][i] * .11)
const longe = dist((i) => pele0[i] > .5)
const ha = new Float32Array(W * H)
for (let i = 0; i < W * H; i++) { const x = i % W, y = (i / W) | 0, fora = ss(lim(x) + 3, lim(x) - 5, y); if (!fora) continue; const a = ss(.1, .72, (LS[i] - L[i]) / Math.max(30, LS[i] - 42)); ha[i] = Math.max(semPele(x, y) ? 1 : a, ss(5, 16, longe[i])) * fora }
const dh = dist((i) => ha[i] < .5 && al[i] > .5)
// a franja leva os próprios pixels da foto, com a pele que aparece entre os fios: de frente a imagem é a mesma
const hc = cor, hb = borrar(ha, 1).map((v, i) => ss(.03, .4, Math.max(v, ha[i])))
writeFileSync(`${TEMP}/ha.bin`, Buffer.from(ha.buffer)); writeFileSync(`${TEMP}/sk.bin`, Buffer.concat(Sk.map((s) => Buffer.from(s.buffer))))
// ---- crânio
const g = new THREE.BufferGeometry(), idx = []; for (const f of fs) { if (f.v.every((v) => pts[v][6] > .3)) continue; for (let i = 1; i < f.v.length - 1; i++) idx.push(f.v[0], f.v[i], f.v[i + 1]) }
g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flatMap((p) => desproj(p[0], p[1], p[2]))), 3)); g.setIndex(idx); const bvh = new MeshBVH(g)
const C = cam([0, 5, .5]), NA = 361, NE = 141, E0 = -50, E1 = 90
const dir = (a, e) => { const c = Math.cos(e), h = [Math.sin(a) * c, Math.sin(e), Math.cos(a) * c]; return M.map((r) => r[0] * h[0] + r[1] * h[1] + r[2] * h[2]) }
const A = (i) => (i / (NA - 1)) * 2 * Math.PI - Math.PI, EE = (j) => (E0 + (j / (NE - 1)) * (E1 - E0)) * Math.PI / 180
const S = new Float32Array(NA * NE), D = [], raio = new THREE.Ray(new THREE.Vector3(...C))
for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const d = dir(A(i), EE(j)); D.push(d); raio.direction.set(...d); const h = bvh.raycast(raio, THREE.DoubleSide); const m = h.length ? Math.max(...h.map((q) => q.distance)) : 0; S[j * NA + i] = m || NaN }
// a raiz da orelha não é crânio
for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) S[j * NA + i] = Math.min(S[j * NA + i], 7.8 / Math.max(.01, Math.abs(Math.sin(A(i)) * Math.cos(EE(j)))))
for (let k = 0; k < 60; k++) for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) if (Number.isNaN(S[j * NA + i])) { const q = [j * NA + (i + 1) % NA, j * NA + (i + NA - 1) % NA, Math.min(NE - 1, j + 1) * NA + i].map((x) => S[x]).filter((v) => !Number.isNaN(v)); if (q.length) S[j * NA + i] = q.reduce((a, b) => a + b) / q.length }
const alisar = (X, n, w = .5) => { for (let k = 0; k < n; k++) { const Y = Float32Array.from(X); for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const l = i ? i - 1 : NA - 2, r = i < NA - 1 ? i + 1 : 1, u = Math.min(NE - 1, j + 1), b = Math.max(0, j - 1); X[j * NA + i] = mix(Y[j * NA + i], (Y[j * NA + l] + Y[j * NA + r] + Y[u * NA + i] + Y[b * NA + i]) / 4, w) } } }
const Smax = Float32Array.from(S, (v) => Math.min(v, 13)); alisar(Smax, 8)
// ---- distância até a linha do cabelo (cm): na frente vem da foto, atrás é um degradê baixo
const ponto = (k, r) => [0, 1, 2].map((e) => C[e] + D[k][e] * r)
const LB = [[0, 9], [66, 6.2], [72, 3.2], [78, 1.7], [92, 1.5], [102, 1.2], [118, -.4], [135, -1.8], [180, -3.4]]
const base = (a) => { a = Math.abs(a) * 180 / Math.PI; for (let i = 1; i < LB.length; i++) if (a <= LB[i][0]) return mix(LB[i - 1][1], LB[i][1], (a - LB[i - 1][0]) / (LB[i][0] - LB[i - 1][0])); return -3.4 }
const dhS = borrar(Float32Array.from(dh, (v, i) => (ha[i] > .5 || al[i] < .5 ? v : -1)), 3)
const at = (T, u, v) => T[cl(Math.round(v), 0, H - 1) * W + cl(Math.round(u), 0, W - 1)]
const fora = dist((i) => !(ha[i] < .5 && al[i] > .5)), dl = new Float32Array(NA * NE)
for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const k = j * NA + i, a = A(i), r = Smax[k] + 1, [u, v] = proj(ponto(k, r)); const y = 5 + Math.sin(EE(j)) * r, atras = y - base(a); const naFoto = v < TOPO + 5 ? 8 : (at(ha, u, v) > .5 || at(al, u, v) < .5 ? at(dh, u, v) : -at(fora, u, v)) / 26; dl[k] = mix(naFoto, atras, ss(66, 77, Math.abs(a) * 180 / Math.PI)); if (Math.abs(a) < 1.9) dl[k] = Math.min(dl[k], y - mix(3, .5, ss(66, 76, Math.abs(a) * 180 / Math.PI))) }
alisar(dl, 3)
// ---- espessura
const T = new Float32Array(NA * NE); for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const k = j * NA + i, a = Math.abs(A(i)), e = Math.sin(EE(j)); T[k] = mix(mix(1.7, 2.2, a / Math.PI), 3.1, ss(.3, .95, e)) }
const rampa = (k) => mix(mix(.28, .1, ss(1.1, 1.3, Math.abs(A(k % NA)))), 1, ss(-.1, 3, dl[k])), c0 = proj(C), NB = 180
const alvo = Array(NB).fill(null) // contorno da foto por ângulo
for (let b = 0; b < NB; b++) { const f = (b + .5) / NB * 2 * Math.PI - Math.PI, c = Math.cos(f), s = Math.sin(f); let r = 0; for (let q = 60; q < 420; q++) { const x = c0[0] + c * q, y = c0[1] + s * q; if (x < 0 || x >= W || y >= H) break; if (y < TOPO + 3) { r = 0; break } if (at(al, x, y) > .5) r = q } const yf = c0[1] + s * r; if (r && yf < 325 + TOPO) alvo[b] = r }
{ // o topo cortado: completa a curva com a inclinação dos dois lados
  const top = [...alvo.keys()].filter((b) => b < NB / 2 && alvo[b] == null && (b + .5) / NB * 360 - 180 > -140 && (b + .5) / NB * 360 - 180 < -45), a = top[0] - 1, b = top.at(-1) + 1, n = b - a
  const ma = cl((alvo[a] - alvo[a - 6]) / 6, -2, 2) * n, mb = cl((alvo[b + 6] - alvo[b]) / 6, -2, 2) * n
  for (let q = a + 1; q < b; q++) { const t = (q - a) / n, h = 2 * t ** 3 - 3 * t * t + 1; alvo[q] = h * alvo[a] + (t ** 3 - 2 * t * t + t) * ma * .7 + (1 - h) * alvo[b] + (t ** 3 - t * t) * mb * .7 + 9 * Math.sin(Math.PI * t) ** 2 }
  console.log('topo completado', a, b, alvo[a], alvo[(a + b) >> 1], alvo[b])
}
const bin = (u, v) => ((Math.atan2(v - c0[1], u - c0[0]) + Math.PI) / (2 * Math.PI)) * NB
// na altura da orelha o cabelo é raspado, rente à cabeça
const teto = (k) => mix(.2, 6, ss(-6, 24, EE(Math.floor(k / NA)) * 180 / Math.PI))
const R = new Float32Array(NA * NE), raioDe = (k) => Smax[k] + (dl[k] < -.15 ? -.5 : Math.min(T[k] * rampa(k), teto(k)))
for (let it = 0; it < 14; it++) {
  const mx = Array(NB).fill(0); for (let k = 0; k < R.length; k++) { if (dl[k] < 0) continue; const [u, v] = proj(ponto(k, raioDe(k))); const b = Math.floor(bin(u, v)) % NB; mx[b] = Math.max(mx[b], Math.hypot(u - c0[0], v - c0[1])) }
  const e = alvo.map((r, b) => (r && mx[b] ? r - mx[b] : null)), E = e.map((_, b) => { let s = 0, w = 0; for (let q = -1; q <= 1; q++) { const v = e[(b + q + NB) % NB]; if (v != null) { s += v; w++ } } return w ? s / w : 0 })
  if (it === 13) console.log('contorno px', e.filter((v) => v != null).reduce((a, v) => a + Math.abs(v), 0) / e.filter((v) => v != null).length)
  for (let k = 0; k < R.length; k++) { const [u, v] = proj(ponto(k, raioDe(k))), s = Math.hypot(D[k][0], D[k][1]); const b = bin(u, v) - .5, i0 = Math.floor(b), d = mix(E[(i0 + NB) % NB], E[(i0 + 1 + NB) % NB], b - i0); T[k] = cl(T[k] + d * 54 / F.f * ss(.35, .95, s) * .8 / Math.max(.5, rampa(k)), .25, mix(1.3, 6, ss(1.8, 4, dl[k]))) }
  alisar(T, 2, .4)
}
for (let k = 0; k < R.length; k++) R[k] = raioDe(k)
alisar(R, 1, .4)
{ const liso = Float32Array.from(R); alisar(liso, 40); for (let k = 0; k < R.length; k++) { const a = Math.abs(A(k % NA)) * 180 / Math.PI; R[k] = mix(R[k], liso[k], ss(60, 75, a) * ss(28, 12, EE(Math.floor(k / NA)) * 180 / Math.PI)) } }
// mechas: o volume sobe e desce em tufos, como no cabelo cacheado curto
const h1 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }, n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = ss(0, 1, x - i), q = ss(0, 1, y - j); return mix(mix(h1(i, j), h1(i + 1, j), f), mix(h1(i, j + 1), h1(i + 1, j + 1), f), q) }
{ const tufo = (d, s) => { const [x, y, z] = d.map((v) => v * s + 40); return (n2(x + z * .7, y) + n2(y + x * .6 + 9, z) + n2(z + 21, x - y * .5)) / 3 - .5 }; for (let k = 0; k < R.length; k++) R[k] += ss(1.5, 4.5, dl[k]) * (tufo(D[k], 11) * .5 + tufo(D[k], 23) * .4) }
// ---- textura: a foto onde ela alcança, espelhada para os lados, para trás e para cima
const TW = 2048, TH = Math.round(TW * (E1 - E0) / 360), pega = (X, a, e) => { const x = cl((a + Math.PI) / (2 * Math.PI) * (NA - 1), 0, NA - 1.001), y = cl((e * 180 / Math.PI - E0) / (E1 - E0) * (NE - 1), 0, NE - 1.001), i = x | 0, j = y | 0, s = x - i, t = y - j; return mix(mix(X[j * NA + i], X[j * NA + i + 1], s), mix(X[(j + 1) * NA + i], X[(j + 1) * NA + i + 1], s), t) }
const Ns = new Float32Array(NA * NE * 3); for (let j = 0; j < NE; j++) for (let i = 0; i < NA; i++) { const p = (a, b) => ponto(cl(b, 0, NE - 1) * NA + (a + NA - 1) % (NA - 1), R[cl(b, 0, NE - 1) * NA + (a + NA - 1) % (NA - 1)]), a = p(i + 1, j).map((v, e) => v - p(i - 1, j)[e]), b = p(i, j + 1).map((v, e) => v - p(i, j - 1)[e]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1; for (let e = 0; e < 3; e++) Ns[(j * NA + i) * 3 + e] = n[e] / l }
const val = new Uint8Array(TW * TH), tex = new Float32Array(TW * TH * 4), wf = new Float32Array(TW * TH), dlT = new Float32Array(TW * TH)
const N3 = [0, 1, 2].map((e) => Float32Array.from({ length: NA * NE }, (_, k) => Ns[k * 3 + e]))
for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
  const a = (x + .5) / TW * 2 * Math.PI - Math.PI, e = (E1 - (y + .5) / TH * (E1 - E0)) * Math.PI / 180, r = pega(R, a, e), d = dir(a, e), X = [0, 1, 2].map((q) => C[q] + d[q] * r), [u, v] = proj(X), k = y * TW + x
  const l = Math.hypot(...X), nv = -(pega(N3[0], a, e) * X[0] + pega(N3[1], a, e) * X[1] + pega(N3[2], a, e) * X[2]) / l
  dlT[k] = pega(dl, a, e); const dentro = u > 2 && u < W - 2 && v > TOPO + 4 && v < H - 2
  wf[k] = dentro ? ss(.07, .24, nv) : 0; if (dentro && nv > .04) { for (let q = 0; q < 3; q++) tex[k * 4 + q] = cl(cubica(hc, 3, u + .5, v + .5, q), 0, 255); tex[k * 4 + 3] = cl(cubica(hb, 1, u + .5, v + .5, 0)); val[k] = nv > .38 && at(ha, u, v) > .97 && at(al, u, v) > .97 ? 1 : 0 }
}
const LMAX = 46 / 360 * TW, meio = TW / 2, saida = new Float32Array(TW * TH * 4)
// por coluna, o trecho válido
const faixa = Array.from({ length: TW }, (_, x) => { let a = -1, b = -1, m = [0, 0]; for (let y = 0; y < TH; y++) if (val[y * TW + x]) { if (a < 0 || y - b > 8) a = y; b = y; if (b - a > m[1] - m[0]) m = [a, b] } return m })
// colunas com pouco cabelo visível repetiriam em listras: só as fartas servem de fonte
const boas = [...Array(TW).keys()].filter((x) => Math.abs(x - meio) < LMAX && faixa[x][1] - faixa[x][0] > 150); console.log('colunas fonte', boas.length)
const pp = (v, a, b) => { const n = b - a; if (n < 4) return a; let t = ((v - a) % (2 * n) + 2 * n) % (2 * n); return a + (t > n ? 2 * n - t : t) }
for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
  const k = y * TW + x, w = wf[k]; let s = [0, 0, 0]
  if (w < 1) { let xs = Math.round(pp(x + (n2(x / 90, y / 60) - .5) * 24, boas[0], boas.at(-1))); if (faixa[xs][1] - faixa[xs][0] <= 150) xs = boas[Math.floor(h1(xs, 3) * boas.length)]; let [a, b] = faixa[xs]; a += 6; b -= 14; const ys = Math.round(pp(y + (n2(y / 70 + 9, x / 80) - .5) * 20, a, b)); s = [0, 1, 2].map((q) => tex[(ys * TW + xs) * 4 + q]) }
  // reflexo de pele não é cor de cabelo nas partes copiadas
  const l = s[0] * .3 + s[1] * .59 + s[2] * .11, m = ss(.5, .95, (s[0] - s[2]) / (l + 8)); s = s.map((v, q) => mix(v, Math.min(l, 60) * [1.2, .97, .82][q], m))
  { const g = (x + .5) / TW * 360 - 180, sol = ss(-120, -95, g) * ss(-30, -44, g); s = s.map((v, q) => v + sol * [13, 10, 8][q]) } // lado que recebe a luz da foto
  for (let q = 0; q < 3; q++) saida[k * 4 + q] = mix(s[q], tex[k * 4 + q], w)
  const am = Math.abs((x + .5) / TW * 360 - 180), lado = ss(52, 66, am), deg = ss(mix(-.1, -.2, lado), mix(.45, 2.7, lado), dlT[k] + (n2(x / 2.2, y / 9) - .5) * mix(.35, .7, lado)), wa = w * ss(80, 66, am)
  saida[k * 4 + 3] = mix(deg, tex[k * 4 + 3], (y < TH * .12 ? 0 : wa)); if (dlT[k] > 3) saida[k * 4 + 3] = 1
}
await sharp(Buffer.from(Uint8Array.from(saida, (v, i) => (i % 4 === 3 ? v * 255 : cl(v, 0, 255)))), { raw: { width: TW, height: TH, channels: 4 } }).png().toFile(`${TEMP}/cabelo.png`)
await sharp(`${TEMP}/cabelo.png`).flatten({ background: '#c050c0' }).toFile(`${TEMP}/cabelo-ver.png`)
await sharp(Buffer.from(Uint8Array.from(ha, (v) => v * 255)), { raw: { width: W, height: H, channels: 1 } }).png().toFile(`${TEMP}/ha.png`)
writeFileSync(`${TEMP}/cabelo.json`, JSON.stringify({ C, NA, NE, E0, E1, eixos: M, dl: [...dl].map((v) => +v.toFixed(2)), R: [...R].map((v) => +v.toFixed(3)) }))
