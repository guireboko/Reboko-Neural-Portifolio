import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import * as glsl from './shaders'
import { BOCA, eixo } from './caminho'
import { dado, fitas, ruido } from './fios'

const v2 = new THREE.Vector2()
/** Fenda entre duas paredes de dobras: estreita e alta, gira devagar e se abre no fim. */
function parede(celular) {
  const [voltas, passos] = celular ? [120, 170] : [168, 240]
  const [pos, sulco, indice] = [[], [], []]
  for (let j = 0; j <= passos; j++) {
    const t = j / passos
    const z = -0.35 + (BOCA + 0.35) * t
    const e = eixo(z, v2)
    const [ex, ey] = [e.x, e.y]
    const abre = 1 + 2.4 * THREE.MathUtils.smoothstep(-z, 11, 14.6) ** 2
    const gira = 0.35 + t * 1.5
    const [c, s] = [Math.cos(gira), Math.sin(gira)]
    for (let i = 0; i <= voltas; i++) {
      const a = ((i % voltas) / voltas) * Math.PI * 2
      const [u, w] = [Math.cos(a), Math.sin(a)]
      const [px, py, pz] = [u * 1.9, w * 1.9, z * 0.95]
      const torce = ruido(px * 0.8 + 3, py * 0.8, pz * 0.8) * 1.7
      const n = ruido(px * 1.05 + torce, py * 1.05 + 9, pz * 1.05 + torce) + 0.3 * ruido(px * 2.3, py * 2.3 + 4, pz * 2.3)
      const h = Math.sqrt(Math.abs(Math.sin(n * 17)))
      const r = abre * (1 + 0.5 * (ruido(u * 1.3 + 20, w * 1.3, z * 0.35) - 0.5)) + 0.42 * (1 - h)
      const [x, y] = [u * 1.55 * r, w * 2.5 * r]
      pos.push(x * c - y * s + ex, x * s + y * c + ey, z)
      sulco.push(h)
      if (i < voltas && j < passos) { const k = j * (voltas + 1) + i; indice.push(k, k + 1, k + voltas + 1, k + 1, k + voltas + 2, k + voltas + 1) }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('aSulco', new THREE.Float32BufferAttribute(sulco, 1))
  g.setIndex(indice)
  g.computeVertexNormals()
  return g
}

/** Fibras longas que acompanham a passagem e se abrem em leque na saída. */
function fibras(quantas) {
  const s = dado(21)
  return fitas(Array.from({ length: quantas }, () => {
    const [a, r, k, torce] = [s() * Math.PI * 2, 0.75 + s() ** 0.7 * 1.25, s(), (s() - 0.5) * 2.4]
    const [de, ate] = [-0.6 - s() ** 2 * 6, BOCA - s() ** 1.3 * 5]
    const pontos = Array.from({ length: 84 }, (_, i) => {
      const z = de + ((ate - de) * i) / 83
      const abre = 1 + 2 * THREE.MathUtils.smoothstep(-z, 11, 15) ** 2
      const e = eixo(z, v2)
      const g = a + torce * (z / BOCA) + (ruido(k * 40, z * 0.32, 1) - 0.5) * 1.5
      const q = (r + (ruido(k * 90, z * 0.4, 5) - 0.5) * 0.8) * abre
      return new THREE.Vector3(e.x + Math.cos(g) * q, e.y + Math.sin(g) * q * 1.25, z)
    })
    return { pontos, largura: 0.005 + s() ** 4 * 0.035, k }
  }))
}

/** Um neurônio: corpo, dendritos que se dividem e um axônio longo. `aLonge` mede a distância até o corpo. */
function neuronio(semente) {
  const s = dado(semente)
  const partes = []
  let corpo = new THREE.IcosahedronGeometry(0.17, 5)
  corpo.deleteAttribute('uv')
  corpo.deleteAttribute('normal')
  corpo = mergeVertices(corpo)
  const p = corpo.attributes.position
  const v = new THREE.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    v.multiplyScalar(0.8 + 0.55 * ruido(v.x * 9 + semente, v.y * 9, v.z * 9))
    p.setXYZ(i, v.x, v.y * 1.25, v.z)
  }
  corpo.computeVertexNormals()
  corpo.setAttribute('aLonge', new THREE.Float32BufferAttribute(new Float32Array(p.count), 1))
  partes.push(corpo)
  const ramo = (origem, direcao, tamanho, grosso, longe, nivel) => {
    const pontos = [origem.clone()]
    const d = direcao.clone()
    for (let i = 0; i < 5; i++) {
      d.add(new THREE.Vector3(s() - 0.5, s() - 0.5, s() - 0.5).multiplyScalar(0.55)).normalize()
      pontos.push(pontos[i].clone().addScaledVector(d, tamanho / 5))
    }
    const curva = new THREE.CatmullRomCurve3(pontos)
    const [n, lados] = [nivel ? 9 : 14, nivel > 1 ? 4 : 6]
    const tubo = new THREE.TubeGeometry(curva, n, 1, lados, false)
    const q = tubo.attributes.position
    const longes = []
    for (let i = 0; i <= n; i++) {
      const c = curva.getPointAt(i / n)
      // O ramo começa largo no corpo e afina; pequenos nós quebram a regularidade.
      const raio = grosso * (0.35 + 0.65 * (1 - i / n) ** (nivel ? 1 : 1.8)) * (0.85 + 0.3 * s())
      for (let j = 0; j <= lados; j++) {
        const k = i * (lados + 1) + j
        v.fromBufferAttribute(q, k).sub(c).multiplyScalar(raio).add(c)
        q.setXYZ(k, v.x, v.y, v.z)
        longes.push(longe + (tamanho * i) / n)
      }
    }
    tubo.deleteAttribute('uv')
    tubo.computeVertexNormals()
    tubo.setAttribute('aLonge', new THREE.Float32BufferAttribute(longes, 1))
    partes.push(tubo)
    if (nivel < 3) for (let i = 0; i < 2; i++) ramo(pontos[5], d.clone().add(new THREE.Vector3(s() - 0.5, s() - 0.5, s() - 0.5).multiplyScalar(1.5)).normalize(), tamanho * 0.68, grosso * 0.42, longe + tamanho, nivel + 1)
  }
  for (let i = 0; i < 6; i++) {
    const d = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(1 - (2 * (i + 0.5)) / 6), i * 2.4 + s())
    ramo(d.clone().multiplyScalar(0.1), d, 0.42 + s() * 0.25, i ? 0.05 : 0.065, 0.1, i ? 1 : 0)
  }
  return mergeGeometries(partes)
}

function semearNeuronios(quantos, semente) {
  const s = dado(semente)
  return Array.from({ length: quantos }, (_, i) => {
    const z = -3.2 - ((i + s()) / quantos) * 10.6
    const a = s() * Math.PI * 2
    const r = 0.95 + s() * 0.95 + THREE.MathUtils.smoothstep(-z, 11, 14.5) * 1.1
    const e = eixo(z, v2)
    const m = new THREE.Matrix4().compose(new THREE.Vector3(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 1.2, z), new THREE.Quaternion().random(), new THREE.Vector3().setScalar(0.55 + s() * 0.65))
    return m
  })
}

/** O lado de dentro: só existe durante a travessia. */
export function Entrada({ uniforms, celular }) {
  const grupo = useRef()
  const pecas = useMemo(() => {
    const u = { uTempo: uniforms.uTempo, uTesta: uniforms.uTesta, uTelaPx: uniforms.uTelaPx, uVoo: uniforms.uVoo }
    const mat = (vertexShader, fragmentShader, resto) => new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, ...resto })
    const paredes = new THREE.Mesh(parede(celular), mat(glsl.tunelVert, glsl.tunelFrag, { side: THREE.DoubleSide }))
    const feixes = new THREE.Mesh(fibras(celular ? 80 : 135), mat(glsl.fibraVert, glsl.fibraFrag, { transparent: true, depthWrite: false, side: THREE.DoubleSide }))
    const material = mat(glsl.neuronioVert, glsl.neuronioFrag)
    const celulas = [3, 11, 29].map((semente) => {
      const lugares = semearNeuronios(celular ? 7 : 11, semente)
      const m = new THREE.InstancedMesh(neuronio(semente), material, lugares.length)
      lugares.forEach((l, i) => m.setMatrixAt(i, l))
      return m
    })
    const todas = [paredes, ...celulas, feixes]
    for (const m of todas) m.frustumCulled = false
    return todas
  }, [uniforms, celular])
  useEffect(() => () => { for (const m of pecas) { m.geometry.dispose(); m.material.dispose() } }, [pecas])
  // Aparece por dois quadros no começo, vazio, para a placa de vídeo já ter tudo pronto na hora do clique.
  const quadros = useRef(0)
  useFrame(() => { const p = uniforms.uVoo.value; grupo.current.visible = quadros.current++ < 3 || (p > 0.02 && p < 0.999) })
  return <group ref={grupo}>{pecas.map((m) => <primitive key={m.uuid} object={m} />)}</group>
}

