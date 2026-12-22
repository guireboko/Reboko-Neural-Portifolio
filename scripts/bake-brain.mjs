// Transforma o cérebro (17 MB) em uma nuvem de pontos leve: node scripts/bake-brain.mjs
import { readFile, writeFile } from 'node:fs/promises'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const TOTAL = 50000
const dados = await readFile(new URL('../public/models/brain.glb', import.meta.url))
const { scene } = await new GLTFLoader().parseAsync(dados.buffer.slice(dados.byteOffset, dados.byteOffset + dados.length), '')
scene.updateMatrixWorld(true)

const caixa = new THREE.Box3().setFromObject(scene)
const centro = caixa.getCenter(new THREE.Vector3())
const escala = 2 / Math.max(...caixa.getSize(new THREE.Vector3()).toArray())
const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
const triangulos = []
let area = 0
scene.traverse((malha) => {
  if (!malha.isMesh) return
  const posicao = malha.geometry.attributes.position
  const indice = malha.geometry.index
  const n = indice ? indice.count : posicao.count
  for (let i = 0; i < n; i += 3) {
    const v = [a, b, c].map((alvo, k) => alvo.fromBufferAttribute(posicao, indice ? indice.getX(i + k) : i + k).applyMatrix4(malha.matrixWorld).sub(centro).multiplyScalar(escala).clone())
    const normal = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]))
    area += normal.length()
    triangulos.push({ v, normal: normal.normalize(), ate: area })
  }
})
const saida = new Int16Array(TOTAL * 6)
for (let i = 0; i < TOTAL; i++) {
  const alvo = Math.random() * area
  let [de, ate] = [0, triangulos.length - 1]
  while (de < ate) {
    const meio = (de + ate) >> 1
    if (triangulos[meio].ate < alvo) de = meio + 1
    else ate = meio
  }
  const { v, normal } = triangulos[de]
  let [r, s] = [Math.random(), Math.random()]
  if (r + s > 1) [r, s] = [1 - r, 1 - s]
  const p = v[0].clone().addScaledVector(v[1].clone().sub(v[0]), r).addScaledVector(v[2].clone().sub(v[0]), s)
  saida.set([p.x, p.y, p.z, normal.x, normal.y, normal.z].map((x) => Math.round(x * 32767)), i * 6)
}
await writeFile(new URL('../public/models/brain-points.bin', import.meta.url), Buffer.from(saida.buffer))
console.log('triângulos', triangulos.length, 'tamanho', caixa.getSize(new THREE.Vector3()).multiplyScalar(escala).toArray())
