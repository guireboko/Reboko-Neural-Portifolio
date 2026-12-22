import * as THREE from 'three'
import larguras from './larguras.json'

// Malhas do Guilherme. O rosto vem de 478 pontos medidos em uma foto; aqui só se monta.
const AZ = 360
const EL = 270
const C = [247, 185, -80]
const liso = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b)
const dir = (i, j) => { const a = (i / AZ - 0.5) * 2 * Math.PI, e = (0.5 - j / EL) * Math.PI; return [Math.cos(e) * Math.sin(a), -Math.sin(e), Math.cos(e) * Math.cos(a)] }
const paraCena = (x, y, z) => [(x - 247) / 100, (200 - y) / 100, (z + 80) / 100]
function ponto(R, i, j) { const k = Math.min(EL, Math.max(0, j)) * AZ + ((i % AZ) + AZ) % AZ, d = dir(i, j); return [0, 1, 2].map((e) => C[e] + d[e] * R[k]) }

export function cabeca(R, cabelo) {
  const pos = [], uv = [], cab = [], idx = []
  for (let j = 0; j <= EL; j++) for (let i = 0; i <= AZ; i++) { const p = ponto(R, i, j); pos.push(...paraCena(...p)); uv.push(i / AZ, j / EL); cab.push(cabelo[j * (AZ + 1) + i] / 255) }
  for (let j = 0; j < EL; j++) for (let i = 0; i < AZ; i++) { const a = j * (AZ + 1) + i, b = a + 1, c = a + AZ + 1, d = c + 1; idx.push(a, c, b, b, c, d) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  // Costura da nuca: mesmas normais nas duas pontas.
  const n = g.attributes.normal; for (let j = 0; j <= EL; j++) { const a = j * (AZ + 1), b = a + AZ, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) }
  return { g, cab }
}
/** Fios curtos penteados do topo para a frente e para os lados. */
const mecha0 = (p) => Math.sin(p.x * 21 + Math.sin(p.z * 9) * 2) * Math.sin(p.z * 17 + p.y * 13)
export function fios({ g, cab }, total, sorte = Math.random) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index, soma = []; let area = 0; const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3())
  for (let t = 0; t < I.count; t += 3) { const q = [0, 1, 2].map((e) => I.getX(t + e)), h = Math.min(...q.map((v) => cab[v])); [a, b, c].forEach((v, e) => v.fromBufferAttribute(P, q[e])); if (h > 0.55) area += b.clone().sub(a).cross(c.clone().sub(a)).length(); soma.push(area) }
  const SEG = 6, pos = [], nor = [], cor = [], idx = [], topo = new THREE.Vector3(0.05, 1.7, -0.42), centro = new THREE.Vector3(0, 0.71, -0.13)
  for (let s = 0; s < total; s++) {
    const alvo = sorte() * area; let lo = 0, hi = soma.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (soma[m] < alvo) lo = m + 1; else hi = m }
    const q = [0, 1, 2].map((e) => I.getX(lo * 3 + e)); let [u, v] = [sorte(), sorte()]; if (u + v > 1) [u, v] = [1 - u, 1 - v]; const w = [1 - u - v, u, v]
    const p = new THREE.Vector3(), n = new THREE.Vector3(); q.forEach((k, e) => { p.addScaledVector(a.fromBufferAttribute(P, k), w[e]); n.addScaledVector(a.fromBufferAttribute(N, k), w[e]) }); n.normalize()
    const alto = liso(0.45, 1.15, p.y), frente = liso(0.3, 0.75, p.z), comp = THREE.MathUtils.lerp(0.07, 0.3, alto) * (0.55 + sorte() * 0.7 + Math.max(0, mecha0(p)) * 0.5) * (1 - frente * 0.35 * (1 - liso(0.9, 1.2, p.y)))
    const mecha = Math.sin(p.x * 21 + Math.sin(p.z * 9) * 2) * Math.sin(p.z * 17 + p.y * 13), desvio = (sorte() - 0.5) * 0.55 + mecha * 0.55 + Math.sin(p.x * 5 + p.z * 4) * 0.25, larg = 0.0038 + sorte() * 0.003, tom = 0.55 + sorte() * 0.8, base = pos.length / 3
    const d = new THREE.Vector3(), lado = new THREE.Vector3()
    for (let k = 0; k <= SEG; k++) {
      const f = k / SEG; n.copy(p).sub(centro).multiply(a.set(1, 0.9, 0.85)).normalize()
      d.copy(p).sub(topo).normalize(); d.z += 0.25 * alto; d.addScaledVector(n, -d.dot(n)).normalize(); lado.crossVectors(n, d); d.addScaledVector(lado, desvio * (0.5 + f * 0.6)).normalize(); lado.crossVectors(n, d).normalize()
      const l = larg * (1 - f * 0.75); for (const z of [-1, 1]) { pos.push(p.x + lado.x * l * z, p.y + lado.y * l * z, p.z + lado.z * l * z); nor.push(n.x + d.x * 0.25 + lado.x * z * 0.5, n.y + d.y * 0.25 + lado.y * z * 0.5, n.z + d.z * 0.25 + lado.z * z * 0.5); cor.push(0.013 * tom * (1 + f), 0.0088 * tom * (1 + f), 0.0072 * tom * (1 + f)) }
      if (k < SEG) { const r = base + k * 2; idx.push(r, r + 1, r + 2, r + 1, r + 3, r + 2); p.addScaledVector(d, comp / SEG).addScaledVector(n, (alto * 0.55 + 0.2) * comp / SEG * (0.9 - f * 1.5)) }
    }
  }
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); h.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); h.setIndex(idx); return h
}
export function orelha(lado) {
  const g = new THREE.PlaneGeometry(2, 2, 56, 72), p = g.attributes.position, cor = []
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i); const m = Math.max(Math.abs(x), Math.abs(y)), l = Math.hypot(x, y) || 1; x = (x / l) * m; y = (y / l) * m
    const r = m, a = Math.atan2(y, x) // x negativo = para trás
    const larg = (0.17 + 0.035 * y) * (x > 0 ? 0.8 : 1), alt = 0.33
    const tras = 1 - liso(0.2, 0.75, x), helice = Math.exp(-(((r - 0.86) / 0.11) ** 2)) * (0.35 + 0.65 * tras) * liso(-0.95, -0.35, y)
    const anti = Math.exp(-(((Math.hypot(x + 0.02, y - 0.04) - 0.54) / 0.1) ** 2)) * tras * 0.75 * liso(-0.8, -0.3, y), concha = Math.exp(-(((x - 0.14) / 0.3) ** 2) - ((y + 0.12) / 0.34) ** 2), trago = Math.exp(-(((x - 0.66) / 0.14) ** 2) - ((y + 0.1) / 0.17) ** 2)
    const h = 0.07 * helice + 0.05 * anti - 0.11 * concha + 0.055 * trago + 0.012 * (1 - r) - 0.05 * liso(0.92, 1, r)
    p.setXYZ(i, x * larg, y * alt, h); const s = 1 - 0.62 * concha - 0.36 * Math.exp(-(((r - 0.7) / 0.07) ** 2)) * tras; cor.push(0.56 * s, 0.27 * s, 0.19 * s)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3))
  const e = new THREE.Matrix4().makeBasis(new THREE.Vector3(-0.42 * lado, 0.05, 0.9).normalize(), new THREE.Vector3(0.1 * lado, 0.98, -0.16).normalize(), new THREE.Vector3(0.9 * lado, 0, 0.42).normalize()); g.applyMatrix4(e); if (lado < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) [q[i], q[i + 1]] = [q[i + 1], q[i]] }
  g.translate(0.835 * lado, -0.03, -0.1); g.computeVertexNormals(); return g
}
export function tronco(larg = larguras) {
  const w = (y) => { const f = Math.min(280, Math.max(0, y - 200)), i = Math.floor(f); return larg[i] + (larg[Math.min(281, i + 1)] - larg[i]) * (f - i) }
  const lugar = (y, a, folga = 0) => {
    const ombro = liso(300, 395, y), sa = Math.sin(a), ca = Math.cos(a), meia = w(y) + folga
    const prof = THREE.MathUtils.lerp(THREE.MathUtils.lerp(46, 60, liso(205, 270, y)), 98, ombro) + folga, eixo = -98 + 10 * ombro + 8 * liso(300, 220, y) * 0
    const dx = meia * sa, peito = ca > 0 ? 9 * ombro * Math.exp(-((dx / 90) ** 2)) : 5 * ombro, afina = 1 - 0.5 * ombro * liso(0.5, 1, Math.abs(sa))
    let z = eixo + (prof * afina + peito) * Math.sign(ca) * Math.abs(ca) ** THREE.MathUtils.lerp(1, 0.8, ombro)
    if (ca > 0 && !folga) z += 4 * Math.exp(-((dx / 11) ** 2) - ((y - 318) / 12) ** 2) - 4 * Math.exp(-((dx / 9) ** 2) - ((y - 352) / 9) ** 2) + 3.5 * Math.exp(-(((Math.abs(dx) - (52 - (y - 300) * 0.55)) / 7) ** 2)) * liso(275, 300, y) * (1 - liso(345, 360, y))
    return paraCena(247 + dx, y, z)
  }
  const malha = (linhas, S, f, cor) => {
    const pos = [], cores = [], idx = []
    for (let l = 0; l <= linhas; l++) for (let s = 0; s <= S; s++) { const [p, k] = f(l / linhas, Math.PI + (s / S) * 2 * Math.PI); pos.push(...p); if (cor) cores.push(...cor(k)) }
    for (let l = 0; l < linhas; l++) for (let s = 0; s < S; s++) { const a = l * (S + 1) + s, b = a + 1, k = a + S + 1; idx.push(a, k, b, b, k, k + 1) }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (cor) g.setAttribute('color', new THREE.Float32BufferAttribute(cores, cor(0).length)); g.setIndex(idx); g.computeVertexNormals()
    const n = g.attributes.normal; for (let l = 0; l <= linhas; l++) { const a = l * (S + 1), b = a + S, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z) }
    return g
  }
  const pescoco = malha(110, 180, (t, a) => [lugar(200 + t * 200, a), 200 + t * 200], (y) => { const s2 = 0.72 + 0.28 * liso(285, 335, y); return [0.5 * s2, 0.262 * s2, 0.18 * s2] })
  // A camiseta cobre o corpo todo; a gola é um corte suave feito pela transparência.
  const bordaGola = (y, a) => {
    const dx = Math.abs(w(y) * Math.sin(a)), frente = y > 298 ? (Math.hypot(dx / 73, (y - 298) / 63) - 1) * 63 : y - 298 + Math.min(0, (dx / 73 - 1) * 63)
    return THREE.MathUtils.lerp(y - 301, frente, liso(-0.25, 0.25, Math.cos(a)))
  }
  const camiseta = malha(190, 240, (t, a) => {
    const y = 285 + t * 195, g = bordaGola(y, a)
    const prega = (Math.sin(a * 5 + y * 0.035) * 1.5 + Math.sin(a * 11 - y * 0.06) * 0.7) * liso(30, 110, g)
    return [lugar(y, a, 1.6 + 2.2 * Math.exp(-(((g - 5) / 5) ** 2)) + prega), g]
  }, (g) => { const v = 0.0065 * (1 + 0.5 * Math.exp(-(((g - 11) / 1.5) ** 2)) * -1); return [v, v, v * 1.15, Math.min(1, Math.max(0, 0.5 + g / 24))] })
  return { pescoco, camiseta }
}
export function oculos() {
  const grupo = new THREE.Group(), metal = new THREE.MeshStandardMaterial({ color: '#4a3a34', metalness: 1, roughness: 0.28 }), vidro = new THREE.MeshPhysicalMaterial({ color: '#ffffff', transparent: true, opacity: 0.02, envMapIntensity: 0.5, roughness: 0.02, metalness: 0, clearcoat: 1, side: THREE.DoubleSide, depthWrite: false })
  const tubo = (p, r) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...paraCena(...q)))), 40, r, 8), metal)
  grupo.add(tubo([[233, 168, 25], [239, 163, 31], [247, 161, 33], [255, 163, 31], [261, 168, 25]], 0.009))
  for (const l of [-1, 1]) {
    const f = new THREE.Shape(), [a, b, c, d, r] = [-0.3, 0.3, -0.185, 0.185, 0.1]; f.moveTo(a + r, c); f.lineTo(b - r, c); f.quadraticCurveTo(b, c, b, c + r); f.lineTo(b, d - r); f.quadraticCurveTo(b, d, b - r, d); f.lineTo(a + r, d); f.quadraticCurveTo(a, d, a, d - r); f.lineTo(a, c + r); f.quadraticCurveTo(a, c, a + r, c)
    const g = new THREE.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: false, curveSegments: 12 }), x = 247 + l * 43.5, m = new THREE.Mesh(g, vidro); m.position.set(...paraCena(x, 178, 17)); m.rotation.y = l * 0.24; m.rotation.x = 0.06; grupo.add(m)
    const borda = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(f.getPoints(12)), new THREE.LineBasicMaterial({ color: '#cfd6dc', transparent: true, opacity: 0.45 })); borda.position.copy(m.position); borda.rotation.copy(m.rotation); grupo.add(borda)
    grupo.add(tubo([[247 + l * 70, 165, 9], [247 + l * 77, 164, 3], [247 + l * 83, 165, -10], [247 + l * 86, 169, -50], [247 + l * 86, 175, -92], [247 + l * 84, 190, -112]], 0.0085), tubo([[247 + l * 14, 170, 24], [247 + l * 12.5, 177, 20], [247 + l * 13.5, 182, 15]], 0.006))
  }
  return grupo
}
