import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import * as glsl from './shaders'
import { PARTIDA, altura, mola } from './caminho'

/** O fundo de estúdio: uma tela pintada à mão, com a luz atrás de quem está em cena. */
export function Estudio({ uniforms, estado, lugar, celular }) {
  const { gl } = useThree()
  const tela = useMemo(() => new THREE.WebGLRenderTarget(celular ? 512 : 1024, celular ? 512 : 1024, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), [celular])
  const meus = useMemo(() => ({ uTela: { value: tela.texture }, uTempo: uniforms.uTempo, uFoco: { value: new THREE.Vector4(0.2, 0.1, 0.6, 0.6) }, uRato: { value: new THREE.Vector2() }, uFormato: { value: new THREE.Vector2(1, 1) }, uDentro: { value: 0 }, uPiso: { value: 1 }, uChao: { value: -0.5 } }), [tela, uniforms])
  const molas = useMemo(() => ({ x: { x: 0, v: 0 }, y: { x: 0, v: 0 } }), [])
  useEffect(() => {
    const material = new THREE.ShaderMaterial({ vertexShader: glsl.quadroVert, fragmentShader: glsl.telaFrag, depthTest: false })
    const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    quadro.frustumCulled = false
    gl.setRenderTarget(tela)
    gl.render(quadro, new THREE.Camera())
    gl.setRenderTarget(null)
    material.dispose()
    quadro.geometry.dispose()
    return () => tela.dispose()
  }, [gl, tela])
  const centro = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ size, camera }, dt) => {
    dt = Math.min(dt, 0.05)
    const { mouse, calmo } = estado.current
    const p = uniforms.uVoo.value
    const aspecto = size.width / size.height
    meus.uFormato.value.set(aspecto, 1)
    meus.uRato.value.set(mola(molas.x, calmo ? 0 : mouse.x, 0.9, dt), mola(molas.y, calmo ? 0 : mouse.y, 0.9, dt))
    // Na abertura a luz fica atrás da cabeça, puxada para o lado da sombra do rosto; dentro, atrás do cérebro.
    const [x, y, s] = lugar[+celular]
    const tela1 = altura(PARTIDA[+celular])
    const k = THREE.MathUtils.smoothstep(p, 0.24, 0.36)
    const mistura = (a, b) => a + (b - a) * k
    // Lá dentro a luz é um halo em volta do cérebro, do tamanho com que ele aparece ao longe.
    const longe = Math.max(1, camera.position.z - uniforms.uCentro.value.z)
    const halo = Math.min(1, (celular ? 12 : 6.5) / longe)
    centro.copy(uniforms.uCentro.value).project(camera)
    meus.uFoco.value.set(mistura(x / tela1 - (celular ? 0.03 : 0.12), centro.x * 0.5 * aspecto * (1 - 0.6 * halo ** 3)), mistura((y + 0.75 * s) / tela1, centro.y * 0.5 * (1 - 0.6 * halo ** 3) + 0.03 * halo), mistura(celular ? 0.36 : 0.56, (celular ? 0.42 : 0.66) * halo), mistura(celular ? 0.3 : 0.5, (celular ? 0.34 : 0.5) * halo))
    // No meio da travessia a parede quase apaga: a luz volta junto com o cérebro.
    meus.uDentro.value = k * (1.5 - 0.5 * THREE.MathUtils.smoothstep(p, 0.45, 0.95))
    meus.uPiso.value = 1 - k
    meus.uChao.value = celular ? Math.max(-0.5, (y - 2.5 * s) / tela1) : -0.5
  })
  return <mesh frustumCulled={false} renderOrder={-10}><planeGeometry args={[2, 2]} /><shaderMaterial args={[{ vertexShader: glsl.quadroVert, fragmentShader: glsl.estudioFrag, uniforms: meus }]} depthTest={false} depthWrite={false} /></mesh>
}
