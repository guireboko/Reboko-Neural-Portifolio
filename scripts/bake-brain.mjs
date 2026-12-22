// Cada bolinha do cérebro original (17 MB de malha) vira um ponto, ligado aos vizinhos:
// node scripts/bake-brain.mjs caminho/do/brain.glb
import { readFile, writeFile } from 'node:fs/promises'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const dados = await readFile(process.argv[2])
const { scene } = await new GLTFLoader().parseAsync(dados.buffer.slice(dados.byteOffset, dados.byteOffset + dados.length), '')
scene.updateMatrixWorld(true)
const pontos = []
scene.traverse((m) => {
  if (!m.isMesh) return
  let g = new THREE.BufferGeometry().setAttribute('position', m.geometry.attributes.position.clone())
  if (m.geometry.index) g.setIndex(m.geometry.index)
  g = mergeVertices(g.applyMatrix4(m.matrixWorld), 1e-5)
  const pos = g.attributes.position
  const pai = Uint32Array.from({ length: pos.count }, (_, i) => i)
  const raiz = (i) => { while (pai[i] !== i) i = pai[i] = pai[pai[i]]; return i }
  for (let i = 0; i < g.index.count; i += 3) for (const e of [1, 2]) pai[raiz(g.index.getX(i))] = raiz(g.index.getX(i + e))
  const bolas = new Map()
  for (let i = 0; i < pos.count; i++) {
    const r = raiz(i)
    const b = bolas.get(r) ?? [0, 0, 0, 0]
    bolas.set(r, [b[0] + pos.getX(i), b[1] + pos.getY(i), b[2] + pos.getZ(i), b[3] + 1])
  }
  for (const [x, y, z, n] of bolas.values()) pontos.push(new THREE.Vector3(x / n, y / n, z / n))
})
const caixa = new THREE.Box3().setFromPoints(pontos)
const centro = caixa.getCenter(new THREE.Vector3())
const escala = 2 / Math.max(...caixa.getSize(new THREE.Vector3()).toArray())
pontos.forEach((p) => p.sub(centro).multiplyScalar(escala))

const LADO = 0.07
const celulas = new Map()
const chave = (p, d = [0, 0, 0]) => ['x', 'y', 'z'].map((e, k) => Math.floor(p[e] / LADO) + d[k]).join()
pontos.forEach((p, i) => { const c = chave(p); if (celulas.has(c)) celulas.get(c).push(i); else celulas.set(c, [i]) })
const pares = new Set()
pontos.forEach((p, i) => {
  if (i % 2) return
  const perto = []
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const j of celulas.get(chave(p, [a, b, c])) ?? []) {
    const d = p.distanceTo(pontos[j])
    if (j !== i && d < LADO && d > 0.02) perto.push([d, j])
  }
  for (const [, j] of perto.sort((a, b) => b[0] - a[0]).slice(0, 2)) pares.add(i < j ? `${i},${j}` : `${j},${i}`)
})
const ligacoes = [...pares].flatMap((p) => p.split(',').map(Number))
if (pontos.length > 65535) throw new Error('pontos demais para índices de 16 bits')
await writeFile(new URL('../public/models/cerebro.bin', import.meta.url), Buffer.concat([
  Buffer.from(Uint32Array.of(pontos.length, ligacoes.length).buffer),
  Buffer.from(Int16Array.from(pontos.flatMap((p) => p.toArray().map((v) => Math.round(v * 32767)))).buffer),
  Buffer.from(Uint16Array.from(ligacoes).buffer),
]))
console.log('partículas', pontos.length, 'ligações', ligacoes.length / 2)
