// Cabelo, sobrancelhas e cílios, fio a fio.
import * as THREE from 'three'
import { densidade, ss, mx, K } from './pele'
import { sobrancelha, cilios } from './medidas.json'
const sorte = (s) => () => {
  s |= 0
  s = (s + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const C = [0, 4, -0.5]
export function cranio(pos) {
  // raio da cabeça por direção, sem as orelhas
  const P = []
  for (let i = 0; i < 11248; i += 1) {
    const x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2]
    if (y < -8 || (Math.abs(x) > 7.1 && y < 4.4 && y > -3 && z < 2.5 && z > -3.2)) continue
    const d = [x - C[0], y - C[1], z - C[2]],
      r = Math.hypot(...d)
    P.push([d[0] / r, d[1] / r, d[2] / r, r])
  }
  const A = 72,
    B = 40,
    G = new Float32Array((A + 1) * (B + 1))
  for (let j = 0; j <= B; j++)
    for (let i = 0; i < A; i++) {
      const t = (j / B) * Math.PI,
        f = (i / A) * 2 * Math.PI,
        d = [Math.sin(t) * Math.sin(f), Math.cos(t), Math.sin(t) * Math.cos(f)]
      let w = 0,
        s = 0
      for (const p of P) {
        const c = d[0] * p[0] + d[1] * p[1] + d[2] * p[2]
        if (c < 0.97) continue
        const k = Math.exp((c - 1) * 900) + 1e-9
        w += k
        s += k * p[3]
      }
      G[j * (A + 1) + i] = w ? s / w : 8
      if (!i) G[j * (A + 1) + A] = G[j * (A + 1)]
    }
  for (let j = 0; j <= B; j++) G[j * (A + 1) + A] = G[j * (A + 1)]
  return (x, y, z) => {
    const r = Math.hypot(x, y, z) || 1
    const t = (Math.acos(y / r) / Math.PI) * B
    let f = Math.atan2(x, z) / (2 * Math.PI)
    if (f < 0) f += 1
    f *= A
    const i = Math.min(A - 1, f | 0),
      j = Math.min(B - 1, t | 0),
      a = f - i,
      b = t - j,
      o = j * (A + 1) + i
    return (G[o] * (1 - a) + G[o + 1] * a) * (1 - b) + (G[o + A + 1] * (1 - a) + G[o + A + 2] * a) * b
  }
}
export function fios(pos, nor, faces, { mechas = 2100, porMecha = 22, curtos = 34000, SEG = 11, grossura = 1 } = {}) {
  const R = sorte(7),
    raio = cranio(pos)
  const T = []
  let soma = 0
  for (let c = 0; c < faces.length; c += 6) {
    const v = [faces[c], faces[c + 2], faces[c + 4]]
    const q = v.map((k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]])
    const m = [0, 1, 2].map((e) => (q[0][e] + q[1][e] + q[2][e]) / 3)
    if (Math.abs(m[0]) > 7.2 && m[1] < 4.4 && m[1] > -3 && m[2] < 2.5 && m[2] > -2.6) continue
    const D = densidade(...m)
    if (D < 0.04) continue
    const u = [0, 1, 2].map((e) => q[1][e] - q[0][e]),
      w = [0, 1, 2].map((e) => q[2][e] - q[0][e])
    const a = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0])
    soma += a
    T.push([soma, v, q])
  }
  const raiz = () => {
    const x = R() * soma
    let a = 0,
      b = T.length - 1
    while (a < b) {
      const m = (a + b) >> 1
      T[m][0] < x ? (a = m + 1) : (b = m)
    }
    const [, v, q] = T[a]
    let u = R(),
      w = R()
    if (u + w > 1) {
      u = 1 - u
      w = 1 - w
    }
    const k = 1 - u - w
    return [0, 1, 2]
      .map((e) => q[0][e] * k + q[1][e] * u + q[2][e] * w)
      .concat([0, 1, 2].map((e) => nor[v[0] * 3 + e] * k + nor[v[1] * 3 + e] * u + nor[v[2] * 3 + e] * w))
  }
  const P = [],
    TG = [],
    NV = [],
    PR = [],
    IX = []
  const un = (a) => {
      const l = Math.hypot(...a) || 1
      return a.map((v) => v / l)
    },
    cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const fora = (p, h) => {
    const d = [p[0] - C[0], p[1] - C[1], p[2] - C[2]],
      r = Math.hypot(...d),
      k = raio(...d) + h
    if (r < k) for (let e = 0; e < 3; e++) p[e] = C[e] + (d[e] * k) / r
    return p
  }
  const alt = (p) => {
    const d = [p[0] - C[0], p[1] - C[1], p[2] - C[2]]
    return Math.hypot(...d) - raio(...d)
  }
  const fita = (L, larg, tom) => {
    const b = P.length / 3,
      n = L.length
    let a0 = R() * 6.28
    for (let i = 0; i < n; i++) {
      const p = L[i],
        t = un([0, 1, 2].map((e) => L[Math.min(n - 1, i + 1)][e] - L[Math.max(0, i - 1)][e]))
      const ra = un([p[0] - C[0], p[1] - C[1], p[2] - C[2]])
      let A = un(cr(t, ra)),
        B = cr(t, A)
      const s = [0, 1, 2].map((e) => A[e] * Math.cos(a0) + B[e] * Math.sin(a0))
      const f = i / (n - 1),
        w = larg * (f < 0.6 ? 1 : 1 - ((f - 0.6) / 0.4) * 0.85)
      const h = alt(p)
      for (const k of [-1, 1]) {
        P.push(p[0] + s[0] * w * k, p[1] + s[1] * w * k, p[2] + s[2] * w * k)
        TG.push(...t)
        NV.push(...ra)
        PR.push(Math.max(0, h), f, tom)
      }
      if (i < n - 1) {
        const o = b + i * 2
        IX.push(o, o + 1, o + 2, o + 1, o + 3, o + 2)
      }
    }
  }
  const redemoinho = [0.6, 12.6, -4.6]
  for (let m = 0; m < mechas; m++) {
    const r = raiz(),
      p0 = r.slice(0, 3),
      n0 = un(r.slice(3))
    const D = densidade(...p0)
    if (D < 0.62 || R() > ss(0.55, 0.9, D)) continue
    const topo = ss(0.18, 0.62, n0[1]) * ss(6.5, 8.5, p0[1]),
      fr = ss(4.5, 8.5, p0[2]) * ss(6.8, 8.6, p0[1]),
      nuca = ss(-2, -6, p0[2]) * (1 - topo)
    // a frente vai para cima e para trás, sem franja
    const frente = ss(2.5, 7, p0[2]) * ss(6, 7.6, p0[1])
    let comp = mx(0.35, 1.6, ss(0.62, 1, D))
    comp = mx(comp, 3.9, topo)
    comp = mx(comp, 3.1, fr)
    comp = mx(comp, 2.1, nuca * ss(0.6, 1, D))
    comp *= 0.78 + R() * 0.42
    let fl = un([p0[0] - redemoinho[0], p0[1] - redemoinho[1], p0[2] - redemoinho[2]])
    fl = un([mx(fl[0], p0[0] * 0.08 + 0.25, frente), mx(fl[1], 0.45, frente), mx(fl[2], -0.8, frente)])
    const k = dt(fl, n0)
    fl = un(fl.map((v, e) => v - n0[e] * k))
    fl = un([fl[0] + (R() - 0.5) * 0.9, fl[1] + (R() - 0.5) * 0.5, fl[2] + (R() - 0.5) * 0.9])
    const sobe = mx(mx(0.16, 1.1, topo), 1.15, frente) * (0.8 + R() * 0.4)
    let d = un([0, 1, 2].map((e) => n0[e] * sobe + fl[e] * 0.75))
    const ds = comp / SEG,
      G = [],
      F = []
    let p = [...p0]
    for (let i = 0; i <= SEG; i++) {
      G.push([...p])
      F.push([...d])
      const f = i / SEG
      const ca = un([p[0] - C[0], p[1] - C[1], p[2] - C[2]])
      const kk = dt(fl, ca)
      const ft = un(fl.map((v, e) => v - ca[e] * kk))
      d = un([0, 1, 2].map((e) => d[e] + (ft[e] * 0.42 + (e === 1 ? -0.3 * (1 - frente) : 0)) * ds * (0.4 + f)))
      p = [0, 1, 2].map((e) => p[e] + d[e] * ds)
      fora(p, 0.12 + 0.55 * topo * Math.min(1, f * 2))
    }
    const cacho = mx(0.1, 0.38, topo) * (0.6 + R() * 0.7),
      volta = (1.0 + R() * 0.9) * (R() < 0.5 ? -1 : 1),
      fase = R() * 6.28,
      tomM = 0.8 + R() * 0.45
    const cl = mx(0.42, 0.5, topo)
    let A = un(cr(d, [0.3, 0.9, 0.2])),
      nf = Math.round(porMecha * mx(0.75, 1, topo))
    for (let j = 0; j < nf; j++) {
      const ang = R() * 6.28,
        rr = Math.sqrt(R()) * cl,
        solto = R() < 0.1 ? 2 : 1,
        cj = cacho * (0.75 + R() * 0.5) * solto,
        pj = fase + (R() - 0.5) * 0.35 * solto,
        cp = 0.72 + R() * 0.32
      const L = []
      const jx = (R() - 0.5) * 0.14 * solto * solto,
        jy = (R() - 0.5) * 0.14 * solto * solto
      for (let i = 0; i <= SEG; i++) {
        const f = i / SEG,
          q = f * cp * SEG,
          a = Math.min(SEG - 1, q | 0),
          u = q - a
        const c = [0, 1, 2].map((e) => G[a][e] * (1 - u) + G[a + 1][e] * u),
          t = F[a]
        const X = un(cr(t, [0.31, 0.87, 0.38])),
          Y = cr(t, X)
        const ro = rr * (1 - 0.62 * ss(0, 0.8, f)),
          he = cj * ss(0.08, 0.7, f),
          th = pj + volta * f * 6.28
        const ax = Math.cos(ang) * ro + Math.cos(th) * he + jx * f * f,
          ay = Math.sin(ang) * ro + Math.sin(th) * he + jy * f * f
        L.push(
          fora(
            [0, 1, 2].map((e) => c[e] + X[e] * ax + Y[e] * ay),
            i ? 0.04 : -0.03,
          ),
        )
      }
      fita(L, (0.016 + R() * 0.01) * grossura, tomM * (0.85 + R() * 0.3))
    }
  }
  for (let m = 0; m < curtos; m++) {
    const r = raiz(),
      p0 = r.slice(0, 3),
      n0 = un(r.slice(3)),
      D = densidade(...p0)
    if (D < 0.1 || D > 0.97 || R() > D * 1.6) continue
    const frente = ss(2.5, 7, p0[2]) * ss(6, 7.4, p0[1])
    let fl = un([p0[0] - redemoinho[0], p0[1] - redemoinho[1] - 3, p0[2] - redemoinho[2]])
    fl = [mx(fl[0], (R() - 0.5) * 0.8, frente), mx(fl[1], 0.6, frente), mx(fl[2], -0.8, frente)]
    const k = dt(fl, n0)
    fl = un(fl.map((v, e) => v - n0[e] * k))
    const c = mx(0.05, 1.0, ss(0.2, 1, D) ** 1.3) * (0.7 + R() * 0.6)
    const L = []
    for (let i = 0; i <= 3; i++) {
      const f = i / 3
      L.push([0, 1, 2].map((e) => p0[e] + (n0[e] * (0.42 - 0.16 * f) + fl[e] * (0.55 + 0.35 * f) + (R() - 0.5) * 0.1) * c * f))
    }
    fita(L, 0.013 + 0.008 * D, 0.8 + R() * 0.5)
  }
  return monta(P, TG, NV, PR, IX)
}
function monta(P, TG, NV, PR, IX) {
  const g = new THREE.BufferGeometry()
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      P.map((v) => v * K),
      3,
    ),
  )
  g.setAttribute('tang', new THREE.Float32BufferAttribute(TG, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(NV, 3))
  g.setAttribute('info', new THREE.Float32BufferAttribute(PR, 3))
  g.setIndex(IX)
  return g
}
export function materialCabelo(fundo = 1) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#150e0a', roughness: 0.55, side: THREE.DoubleSide, envMapIntensity: 0.35 })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 tang,info;varying vec3 vT,vI;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvT=normalize(normalMatrix*tang);vI=info;')
    const luz = THREE.ShaderChunk.lights_physical_pars_fragment
      .replace(
        'reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );',
        `vec3 H=normalize(directLight.direction+geometryViewDir);float th=dot(gT,H),th2=dot(normalize(gT+geometryNormal*.12),H);float s1=pow(sqrt(max(0.,1.-th*th)),90.),s2=pow(sqrt(max(0.,1.-th2*th2)),22.);float lado=smoothstep(-.15,.45,dot(gV,directLight.direction));reflectedLight.directSpecular+=directLight.color*gO*lado*(s1*.030*vec3(1.,.95,.9)+s2*.030*vec3(.8,.48,.3));`,
      )
      .replace(
        'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );',
        `float tl=dot(gT,directLight.direction);float kd=sqrt(max(0.,1.-tl*tl))*smoothstep(-.35,.6,dot(gV,directLight.direction));reflectedLight.directDiffuse+=kd*directLight.color*gO*BRDF_Lambert(material.diffuseContribution);`,
      )
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vT,vI;vec3 gT,gV;float gO;')
      .replace('#include <lights_physical_pars_fragment>', luz)
      .replace(
        '#include <normal_fragment_begin>',
        `vec3 normal=normalize(vNormal);gV=normal;gT=normalize(vT);normal=normalize(normal-gT*dot(normal,gT)*.7);vec3 nonPerturbedNormal=normal;gO=mix(${fundo ? '.10' : '.8'},1.,${fundo ? 'smoothstep(.0,2.1,vI.x)' : '1.'})*mix(.55,1.,smoothstep(0.,.6,vI.y));`,
      )
      .replace('#include <color_fragment>', 'diffuseColor.rgb*=vI.z*mix(.8,1.35,smoothstep(.35,1.,vI.y));')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=gO;reflectedLight.indirectSpecular*=gO*.35;')
  }
  return m
}
export function pelos(pos, nor) {
  // sobrancelhas e cílios
  const R = sorte(3),
    P = [],
    TG = [],
    NV = [],
    PR = [],
    IX = [],
    MV = []
  const fita = (L, w, tom, n0, mexe = [0, 0, 0]) => {
    const b = P.length / 3,
      n = L.length
    for (let i = 0; i < n; i++) {
      const t = [0, 1, 2].map((e) => L[Math.min(n - 1, i + 1)][e] - L[Math.max(0, i - 1)][e]),
        l = Math.hypot(...t) || 1
      const u = t.map((v) => v / l)
      let s = [u[1] * n0[2] - u[2] * n0[1], u[2] * n0[0] - u[0] * n0[2], u[0] * n0[1] - u[1] * n0[0]]
      const f = i / (n - 1),
        k = w * (1 - f * 0.85)
      for (const q of [-1, 1]) {
        P.push(...[0, 1, 2].map((e) => L[i][e] + s[e] * k * q))
        TG.push(...u)
        NV.push(...n0)
        PR.push(3, f, tom)
        MV.push(...mexe)
      }
      if (i < n - 1) {
        const o = b + i * 2
        IX.push(o, o + 1, o + 2, o + 1, o + 3, o + 2)
      }
    }
  }
  const V = [...Array(9409).keys()].filter((i) => pos[i * 3 + 2] > 4 && pos[i * 3 + 1] > 3.6 && pos[i * 3 + 1] < 8)
  const perto = (x, y) => {
    let W = 0,
      z = 0,
      n = [0, 0, 0]
    for (const i of V) {
      const d = (pos[i * 3] - x) ** 2 + (pos[i * 3 + 1] - y) ** 2
      if (d > 1.2) continue
      const w = Math.exp(-d * 14) + 1e-7
      W += w
      z += w * pos[i * 3 + 2]
      for (let e = 0; e < 3; e++) n[e] += w * nor[i * 3 + e]
    }
    const l = Math.hypot(...n) || 1
    return [z / W, n.map((v) => v / l)]
  }

  for (const [lado, pts] of [
    [1, sobrancelha],
    [-1, sobrancelha.map((p) => [-p[0], p[1]])],
  ]) {
    for (let k = 0; k < 620; k++) {
      const u = Math.pow(R(), 0.92) * (pts.length - 1) * 0.93,
        a = Math.min(pts.length - 2, u | 0),
        f = u - a,
        g = u / (pts.length - 1)
      const larg = mx(0.42, 0.13, ss(0.35, 1, g)) * ss(-0.12, 0.12, g)
      const o = (R() + R() - 1) * larg
      const x = pts[a][0] * (1 - f) + pts[a + 1][0] * f,
        y = pts[a][1] * (1 - f) + pts[a + 1][1] * f + o
      const [z, n] = perto(x, y)
      const ang = mx(1.15, 0.12, ss(0, 0.35, g)) - o * 1.1 + (R() - 0.5) * 0.35
      const cabe = Math.max(0.1, 5.25 - lado * x)
      const c = Math.min(cabe * (0.6 + R() * 0.4), (1 - 0.6 * ss(0.7, 1, g)) * mx(0.55, 0.75, ss(0, 0.4, g)) * (0.7 + R() * 0.5))
      const L = []
      for (let i = 0; i <= 4; i++) {
        const q = i / 4
        const X = x + lado * Math.cos(ang - 0.35 * q) * c * q,
          Y = y + Math.sin(ang - 0.35 * q) * c * q
        const [zz, nn] = i ? perto(X, Y) : [z, n]
        L.push([X + nn[0] * (0.01 + 0.05 * q), Y + nn[1] * (0.01 + 0.05 * q), zz + nn[2] * (0.01 + 0.05 * q)])
      }
      fita(L, 0.0095, 1.1 + R() * 0.9, n)
    }
  }
  for (const lado of [1, -1]) {
    for (const up of [1, 0]) {
      const L = cilios[lado > 0 ? 0 : 1][up ? 0 : 1]
      if (L.length < 4) continue
      for (let k = 0; k < (up ? 150 : 48); k++) {
        const u = R() * (L.length - 1.01),
          i = u | 0,
          f = u - i,
          p = [0, 1, 2, 3, 4, 5].map((j) => L[i][j] * (1 - f) + L[i + 1][j] * f),
          g = u / L.length
        const c = (up ? mx(0.5, 0.85, g) : 0.22) * (0.7 + R() * 0.45),
          sx = lado * mx(-0.25, 0.75, g) + (R() - 0.5) * 0.25
        const Q = []
        for (let s = 0; s <= 4; s++) {
          const q = s / 4
          Q.push([p[0] + sx * c * q, p[1] + (up ? -0.12 * q + 0.75 * q * q : -0.35 * q) * c, p[2] + (0.95 * q - 0.35 * q * q) * c])
        }
        fita(Q, up ? 0.014 : 0.006, 0.3, [0, up ? 1 : -1, 0.3], p.slice(3).map((v) => v * ss(0, 0.12, g)))
      }
    }
  }
  const g = monta(P, TG, NV, PR, IX)
  g.morphTargetsRelative = true
  g.morphAttributes.position = [new THREE.Float32BufferAttribute(MV.map((v) => v * K), 3)]
  return g
}
