import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { regioes } from '../data/cosmos'
import * as glsl from './shaders'
import { mola, recuo } from './caminho'

const nada = () => null
const v = new THREE.Vector3()

/** O cérebro de frente para a tela. Cada região acende sozinha; os nomes ficam no HTML, em Rotulos. */
export function Cerebro({ atlas, uniforms, estado, perto: apontada, setPerto, escolher, celular, rotulos }) {
  const grupo = useRef()
  const perto = useRef(null)
  useEffect(() => { perto.current = apontada }, [apontada])
  const molas = useRef({ x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, calar: { x: 0, v: 0 }, acesas: regioes.map(() => ({ x: 0, v: 0 })) })
  const pecas = useMemo(() => {
    const meus = {
      uTempo: uniforms.uTempo, uTelaPx: uniforms.uTelaPx, uSinal: uniforms.uSinal, uCorSinal: uniforms.uCorSinal,
      uReg: { value: regioes.map((r, i) => new THREE.Vector4(...atlas.pontos[i], r.raio)) },
      uRegCor: { value: regioes.map((r) => new THREE.Color(r.cor)) },
      uRegAcesa: { value: regioes.map(() => 0) },
      uCalar: { value: 0 }, uSurge: { value: 0 }, uFios: { value: 6 },
    }
    const material = new THREE.ShaderMaterial({ uniforms: meus, vertexShader: glsl.cerebroVert, fragmentShader: glsl.cerebroFrag })
    const cerebelo = material.clone()
    cerebelo.uniforms = { ...meus, uFios: { value: 2 } }
    const fio = { uniforms: meus, vertexShader: glsl.tratoVert, transparent: true, depthWrite: false, side: THREE.DoubleSide }
    const malhas = [
      new THREE.Mesh(atlas.partes.direito, material), new THREE.Mesh(atlas.partes.esquerdo, material), new THREE.Mesh(atlas.partes.cerebelo, cerebelo),
      new THREE.Mesh(atlas.malhaFeixe, new THREE.ShaderMaterial({ ...fio, fragmentShader: glsl.feixeFrag })),
      new THREE.Mesh(atlas.malhaTratos, new THREE.ShaderMaterial({ ...fio, fragmentShader: glsl.tratoFrag })),
    ]
    for (const m of malhas) { m.raycast = nada; m.frustumCulled = false }
    return { meus, malhas }
  }, [atlas, uniforms])
  useEffect(() => () => { for (const m of pecas.malhas) { m.geometry.dispose(); m.material.dispose() } }, [pecas])

  const quadros = useRef(0)
  useFrame(({ camera, clock, size }, dt) => {
    dt = Math.min(dt, 0.05)
    const g = grupo.current
    const { calmo, mouse, foco, mapa } = estado.current
    const p = uniforms.uVoo.value
    g.visible = quadros.current++ < 3 || p > 0.3
    if (!g.visible) { rotulos.current?.esconder(); return }
    const t = calmo ? 0 : clock.elapsedTime
    const m = molas.current
    g.position.copy(uniforms.uCentro.value)
    const solto = calmo || foco ? 0 : 1
    g.rotation.y = mola(m.x, solto * (mouse.x * 0.1 + Math.sin(t * 0.31) * 0.018), 0.8, dt)
    g.rotation.x = mola(m.y, solto * (-mouse.y * 0.06 + Math.sin(t * 0.43) * 0.01), 0.8, dt)
    const { meus } = pecas
    meus.uSurge.value = THREE.MathUtils.smoothstep(p, 0.34, 0.72)
    meus.uCalar.value = mola(m.calar, foco ? 1 : 0, calmo ? 0.01 : 0.5, dt)
    // Em repouso as regiões se revezam; a escolhida ou apontada acorda.
    const pronto = THREE.MathUtils.smoothstep(p, 0.8, 1)
    regioes.forEach((r, i) => {
      const vez = 0.5 + 0.3 * Math.max(0, Math.sin(t * 0.7 - i * 1.05)) ** 3
      const alvo = pronto * (foco ? (foco === r.id ? 0.9 * uniforms.uChegou.value : 0.04) : perto.current === r.id ? 1.15 : perto.current ? 0.16 : vez)
      meus.uRegAcesa.value[i] = mola(m.acesas[i], alvo, calmo ? 0.01 : 0.28, dt)
    })
    g.updateMatrixWorld()
    camera.updateMatrixWorld()
    rotulos.current?.colocar(size, recuo(size.width / size.height), mapa && !foco && p > 0.93, (i) => v.copy(atlas.pontos[i]).applyMatrix4(g.matrixWorld).project(camera))
  })
  const livre = () => estado.current.mapa && !estado.current.foco && uniforms.uVoo.value > 0.9
  return (
    <group ref={grupo}>
      {pecas.malhas.map((m) => <primitive key={m.uuid} object={m} />)}
      {regioes.map((r, i) => (
        <mesh key={r.id} position={atlas.pontos[i]} visible={false} onClick={(e) => { if (livre()) { e.stopPropagation(); escolher(r.id) } }}
          onPointerOver={(e) => { if (livre() && e.pointerType !== 'touch') { e.stopPropagation(); setPerto(r.id) } }} onPointerOut={() => setPerto((x) => (x === r.id ? null : x))}>
          <sphereGeometry args={[r.raio * (celular ? 1 : 0.85), 12, 8]} />
        </mesh>
      ))}
    </group>
  )
}
