// Camiseta e óculos.
import * as THREE from 'three'
import { RUIDO, K } from './pele'
export function camiseta() {
  const A = 160,
    B = 46,
    p = [],
    ix = [],
    uv = []
  const C = (a) => {
    const s = Math.sin(a),
      c = Math.cos(a)
    return [6.9 * s, -10.0 - (c > 0 ? 3.0 * c ** 1.5 : -0.9 * Math.abs(c)), -1.4 + 6.6 * c]
  }
  for (let i = 0; i <= A; i++) {
    const a = (i / A) * 2 * Math.PI,
      s = Math.sin(a),
      c = Math.cos(a),
      l = Math.abs(s) ** 1.4
    const P0 = C(a),
      P1 = [17.8 * Math.sign(s) * Math.abs(s) ** 0.8, -15.2 * l - 19.5 * (1 - l), -1.6 + 9.6 * c],
      P2 = [21.5 * Math.sign(s) * Math.abs(s) ** 0.75, -40, -2 + 11.2 * Math.sign(c) * Math.abs(c) ** 0.8]
    for (let j = 0; j <= B; j++) {
      const t = j / B
      let q
      if (t < 0.5) {
        const u = t * 2
        const M = [0, 1, 2].map((e) => (P2[e] - P0[e]) * 0.5),
          T0 = [P1[0] - P0[0], (P1[1] - P0[1]) * mixL(l), P1[2] - P0[2]]
        q = H(P0, P1, T0, M, u)
      } else {
        const u = t * 2 - 1
        const M = [0, 1, 2].map((e) => (P2[e] - P0[e]) * 0.5)
        q = H(P1, P2, M, [0, P2[1] - P1[1], 0], u)
      }
      p.push(...q)
      uv.push(i / A, t)
      if (i < A && j < B) {
        const o = i * (B + 1) + j
        ix.push(o, o + 1, o + B + 1, o + 1, o + B + 2, o + B + 1)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  g.computeVertexNormals()
  // gola: tubo achatado
  const curva = new THREE.CatmullRomCurve3(
    Array.from({ length: 60 }, (_, i) => new THREE.Vector3(...C((i / 60) * 2 * Math.PI))),
    true,
  )
  const gola = new THREE.TubeGeometry(curva, 200, 0.27, 10, true)
  g.scale(K, K, K)
  gola.scale(K, K, K)
  return { g, gola }
}
const mixL = (l) => 0.35 + 0.4 * l,
  H = (a, b, m, n, u) =>
    [0, 1, 2].map((e) => (2 * u ** 3 - 3 * u * u + 1) * a[e] + (u ** 3 - 2 * u * u + u) * m[e] + (-2 * u ** 3 + 3 * u * u) * b[e] + (u ** 3 - u * u) * n[e])
export function materialPano() {
  const m = new THREE.MeshPhysicalMaterial({
    color: '#0d0d10',
    roughness: 0.92,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenColor: '#5b5f70',
    side: 2,
    envMapIntensity: 0.6,
  })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vL;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvL=position*8.;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vL;\n' + RUIDO).replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
  {vec3 q=vL;float d=vr(q*vec3(.10,.05,.10)+vec3(0.,vr(q*.09)*2.,0.));float h=vr(vec3(q.x*.17+q.y*.10,q.y*.06,q.z*.12)+d)*1.1+vr(q*vec3(.45,.16,.45))*.25;h+=(sin(q.x*34.)*sin(q.y*34.))*.004*smoothstep(.05,.01,length(fwidth(q)));
  h*=.125;vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);normal=normalize(abs(det)*normal-g);}`.replace(
        'smoothstep(.05,.01,',
        'inv(.05,.01,',
      ),
    )
  }
  return m
}
export function oculos() {
  const G = new THREE.Group(),
    metal = new THREE.MeshPhysicalMaterial({ color: '#2a2622', metalness: 1, roughness: 0.28 }),
    vidro = new THREE.MeshPhysicalMaterial({
      color: '#fff',
      transparent: true,
      opacity: 0.045,
      roughness: 0.02,
      envMapIntensity: 0.8,
      depthWrite: false,
      side: 2,
    }),
    borda = new THREE.MeshPhysicalMaterial({ color: '#dfe6ea', transparent: true, opacity: 0.42, roughness: 0.1 })
  const cy = 2.95,
    L = 4.8,
    A = 2.9,
    r = 0.75,
    zz = (x) => 11.15 - 0.018 * x * x - 0.0 * x
  const tubo = (P, w, m, f) => {
    const o = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          P.map((p) => new THREE.Vector3(...p)),
          f,
          'centripetal',
        ),
        P.length * 6,
        w,
        8,
        f,
      ),
      m,
    )
    G.add(o)
    return o
  }
  for (const s of [1, -1]) {
    const cx = 3.35,
      q = []
    const N = 9
    const cant = [
      [L / 2 - r, A / 2 - r, 0],
      [-L / 2 + r, A / 2 - r, 1],
      [-L / 2 + r, -A / 2 + r, 2],
      [L / 2 - r, -A / 2 + r, 3],
    ]
    for (const [x, y, k] of cant)
      for (let i = 0; i <= N; i++) {
        const a = ((k + i / N) * Math.PI) / 2
        q.push([x + Math.cos(a) * r, y + Math.sin(a) * r])
      }
    const P = q.map(([x, y]) => [s * (cx + x), cy + y, zz(cx + x) + 0.02 * y])
    tubo(P, 0.028, borda, true)
    const v = [s * cx, cy, zz(cx) + 0.02]
    const g = new THREE.BufferGeometry()
    const p = [...v],
      ix = []
    P.forEach((w, i) => {
      p.push(...w)
      ix.push(0, 1 + i, 1 + ((i + 1) % P.length))
    })
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    G.add(new THREE.Mesh(g, vidro))
    // haste e apoio
    tubo(
      [
        [s * 5.75, cy + 0.75, zz(5.8) + 0.05],
        [s * 6.5, cy + 0.85, 10.0],
        [s * 7.35, cy + 0.95, 7.6],
        [s * 7.95, cy + 0.95, 3.5],
        [s * 8.05, cy + 0.8, 0.8],
        [s * 8.0, cy + 0.1, -0.9],
        [s * 7.8, cy - 1, -1.7],
      ],
      0.055,
      metal,
    )
  }
  tubo(
    [
      [-0.98, cy + 0.45, zz(1) + 0.05],
      [-0.6, cy + 0.78, zz(0.6) + 0.12],
      [0, cy + 0.9, zz(0) + 0.15],
      [0.6, cy + 0.78, zz(0.6) + 0.12],
      [0.98, cy + 0.45, zz(1) + 0.05],
    ],
    0.05,
    metal,
  )
  G.scale.setScalar(K)
  return G
}
