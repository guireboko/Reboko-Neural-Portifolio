import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { planetas } from '../data/cosmos'
import { montar } from '../eu/montar'
import * as glsl from './shaders'

const aproximar = THREE.MathUtils.damp

function Nebulosa({ celular, uniforms }) {
  const { gl } = useThree()
  const alvo = useMemo(() => new THREE.WebGLRenderTarget(celular ? 1024 : 2048, celular ? 512 : 1024, { type: THREE.HalfFloatType, wrapS: THREE.RepeatWrapping }), [celular])
  const esfera = useRef()
  useEffect(() => {
    const cena = new THREE.Scene()
    const material = new THREE.ShaderMaterial({ vertexShader: glsl.quadroVert, fragmentShader: glsl.nebulosaFrag, depthTest: false })
    const quadro = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material)
    cena.add(quadro)
    gl.setRenderTarget(alvo)
    gl.render(cena, new THREE.Camera())
    gl.setRenderTarget(null)
    material.dispose()
    quadro.geometry.dispose()
    return () => alvo.dispose()
  }, [gl, alvo])
  // Atrás do retrato o céu fica escuro; dentro da mente ele acende.
  useFrame((_, dt) => {
    esfera.current.rotation.y += dt * 0.006
    esfera.current.material.color.setScalar(0.3 + 0.7 * uniforms.uPensar.value)
  })
  return (
    <mesh ref={esfera} rotation={[0.15, Math.PI * 0.72, 0]} renderOrder={-2}>
      <sphereGeometry args={[60, 48, 32]} />
      <meshBasicMaterial map={alvo.texture} side={THREE.BackSide} depthWrite={false} />
    </mesh>
  )
}

function Estrelas({ quantas, uniforms }) {
  const geometria = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = []
    const cor = []
    const tam = []
    const tons = ['#ffffff', '#bcd0ff', '#ffd9b0', '#ffb3d9'].map((c) => new THREE.Color(c))
    for (let i = 0; i < quantas; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(26 + Math.random() * 26)
      pos.push(...v)
      const grande = Math.random() ** 14
      tons[Math.floor(Math.random() * 4)].toArray(cor, i * 3)
      tam.push(1 + Math.random() * 0.9 + grande * 5)
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aCor', new THREE.Float32BufferAttribute(cor, 3))
    g.setAttribute('aTam', new THREE.Float32BufferAttribute(tam, 1))
    return g
  }, [quantas])
  return <points geometry={geometria} renderOrder={-1}><shaderMaterial args={[{ vertexShader: glsl.estrelaVert, fragmentShader: glsl.estrelaFrag, uniforms }]} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></points>
}

function Dobra({ uniforms }) {
  const geometria = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = []
    const ponta = []
    for (let i = 0; i < 700; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 1.6 + Math.random() * 13
      const p = [Math.cos(a) * r, Math.sin(a) * r, Math.random() * 60]
      pos.push(...p, ...p)
      ponta.push(0, 1)
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('aPonta', new THREE.Float32BufferAttribute(ponta, 1))
    return g
  }, [])
  const linhas = useRef()
  useFrame(() => { linhas.current.visible = uniforms.uWarp.value > 0.01 })
  return <lineSegments ref={linhas} geometry={geometria} frustumCulled={false}><shaderMaterial args={[{ vertexShader: glsl.warpVert, fragmentShader: glsl.warpFrag, uniforms }]} transparent depthWrite={false} blending={THREE.AdditiveBlending} /></lineSegments>
}

function Eu({ partes, uniforms, estado, celular }) {
  const grupo = useRef()
  const inteiro = useRef()
  const alvo = useMemo(() => new THREE.Vector3(), [])
  useFrame(({ clock, camera }, dt) => {
    const g = grupo.current
    const { mapa, calmo, mouse, giro } = estado.current
    const t = calmo ? 0 : clock.elapsedTime
    const pensar = uniforms.uPensar.value
    const mente = pensar > 0.5
    giro.y = giro.preso ? giro.y : aproximar(giro.y, 0, 1.2, dt)
    inteiro.current.visible = pensar < 0.56
    partes.cerebro.visible = pensar > 0.7
    partes.armacao.visible = pensar < 0.16
    uniforms.uSumir.value = THREE.MathUtils.smoothstep(pensar, 0.16, 0.5)
    uniforms.uVazio.value = 1 - THREE.MathUtils.smoothstep(pensar, 0.72, 0.98)
    // A cabeça acompanha o mouse; o corpo quase não se mexe.
    const solta = mapa ? 0 : 1
    partes.cabeca.rotation.y = aproximar(partes.cabeca.rotation.y, solta * (mouse.x * 0.3 + (celular ? 0 : -0.14) + Math.sin(t * 0.45) * 0.05), 3.2, dt)
    partes.cabeca.rotation.x = aproximar(partes.cabeca.rotation.x, solta * (-mouse.y * 0.13 + Math.sin(t * 0.7) * 0.012), 3.2, dt)
    if (inteiro.current.visible) partes.olhar(alvo.copy(camera.position).add({ x: mouse.x * camera.position.z * 0.16, y: mouse.y * camera.position.z * 0.1, z: 0 }), t, calmo)
    partes.corpo.scale.z = 1 + Math.sin(t * 1.3) * 0.006
    const alvoY = mente ? 0.75 + Math.sin(t * 0.25) * 0.5 : solta * ((celular ? 0 : -0.16) + giro.y)
    g.rotation.y = aproximar(g.rotation.y, alvoY, giro.preso ? 14 : 3, dt)
    const passo = calmo ? 60 : mente === mapa ? 6 : 2.5
    // Só vai para o centro depois que a câmera entrou na testa.
    g.position.x = aproximar(g.position.x, mente || celular ? 0 : 1.7, passo, dt)
    g.position.y = aproximar(g.position.y, mente ? 0 : celular ? 1.0 : 0.18, passo, dt)
    g.scale.setScalar(aproximar(g.scale.x, celular ? (mente ? 0.5 : 0.72) : mente ? 1 : 1.12, passo, dt))
  })
  return (
    <group ref={grupo} position={[celular ? 0 : 1.7, celular ? 1 : 0.18, 0]} scale={celular ? 0.72 : 1.12}>
      <group ref={inteiro}><primitive object={partes.cabeca} /><primitive object={partes.corpo} /></group>
      <primitive object={partes.cerebro} />
      <points geometry={partes.poeira} frustumCulled={false}><shaderMaterial args={[{ vertexShader: glsl.nuvemVert, fragmentShader: glsl.nuvemFrag, uniforms }]} /></points>
    </group>
  )
}

function Luzes({ celular }) {
  const { gl, scene } = useThree()
  useEffect(() => {
    const forno = new THREE.PMREMGenerator(gl)
    const sala = new RoomEnvironment()
    const ambiente = forno.fromScene(sala, 0.04)
    scene.environment = ambiente.texture
    scene.environmentIntensity = 0.26
    return () => { scene.environment = null; ambiente.dispose(); forno.dispose() }
  }, [gl, scene])
  return (
    <>
      <directionalLight color="#fff0e0" intensity={2.0} position={[3.6, 3.4, 5.4]} castShadow shadow-mapSize={celular ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.02}
        shadow-camera-left={-4} shadow-camera-right={5} shadow-camera-top={4} shadow-camera-bottom={-4} />
      <directionalLight color="#cdbcff" intensity={1.9} position={[-4, 3, -5]} />
      <directionalLight color="#ffc9a0" intensity={1.5} position={[5, 1, -5]} />
    </>
  )
}

function Planeta({ dados, nome, indice, estado, escolhido, visivel, escolher, celular, tempo, abrir }) {
  const grupo = useRef()
  const rotulo = useRef(null)
  const [perto, setPerto] = useState(false)
  const uniforms = useMemo(() => {
    const [a, b, c] = dados.cores.map((x) => new THREE.Color(x))
    return { uTempo: tempo, uAbrir: abrir, uTipo: { value: dados.tipo }, uA: { value: a }, uB: { value: b }, uC: { value: c } }
  }, [dados, tempo, abrir])
  const lugar = celular ? dados.celular : dados.lugar
  const raio = dados.raio * (celular ? 0.62 : 1)
  useFrame(({ clock }, dt) => {
    const g = grupo.current
    const { mapa, calmo, foco } = estado.current
    const t = calmo ? 0 : clock.elapsedTime
    const aberto = mapa ? 1 : 0
    const s = aproximar(g.scale.x, (uniforms.uAbrir.value > 0.8 ? aberto : 0) * (perto && foco !== dados.id ? 1.14 : 1), aberto ? 2.6 - indice * 0.2 : 6, dt)
    g.scale.setScalar(Math.max(s, 0.0001))
    g.visible = s > 0.01
    if (rotulo.current) rotulo.current.style.visibility = s > 0.7 ? 'visible' : 'hidden'
    const quieto = foco === dados.id ? 0 : 1
    g.position.set(lugar[0] * s, lugar[1] * s + Math.sin(t * 0.6 + indice * 1.7) * 0.07 * quieto, lugar[2])
  })
  return (
    <group ref={grupo} scale={0.0001}>
      <mesh onClick={(e) => { e.stopPropagation(); if (visivel) escolher(dados.id) }} onPointerOver={() => setPerto(true)} onPointerOut={() => setPerto(false)}>
        <sphereGeometry args={[raio, 64, 48]} />
        <shaderMaterial args={[{ vertexShader: glsl.planetaVert, fragmentShader: glsl.planetaFrag, uniforms }]} />
      </mesh>
      <mesh scale={1.17}>
        <sphereGeometry args={[raio, 48, 32]} />
        <shaderMaterial args={[{ vertexShader: glsl.planetaVert, fragmentShader: glsl.arFrag, uniforms }]} side={THREE.BackSide} transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
      {dados.anel && (
        <mesh rotation={[-1.2, 0.35, 0]} scale={raio}>
          <ringGeometry args={[1.4, 2.25, 96, 1]} />
          <shaderMaterial args={[{ vertexShader: glsl.anelVert, fragmentShader: glsl.anelFrag, uniforms }]} side={THREE.DoubleSide} transparent depthWrite={false} />
        </mesh>
      )}
      {visivel && !escolhido && (
        <Html center position={[0, -raio - (celular ? 0.24 : 0.32), 0]} zIndexRange={[4, 1]}>
          <button ref={rotulo} className="rotulo" type="button" onClick={() => escolher(dados.id)} onFocus={() => setPerto(true)} onBlur={() => setPerto(false)} onPointerEnter={() => setPerto(true)} onPointerLeave={() => setPerto(false)}>{nome}</button>
        </Html>
      )}
    </group>
  )
}

function Voo({ estado, uniforms, celular }) {
  const olhar = useMemo(() => new THREE.Vector3(), [])
  const destino = useMemo(() => new THREE.Vector3(), [])
  const alvo = useMemo(() => new THREE.Vector3(), [])
  const salto = useRef({ foco: null, resta: 0 })
  useFrame(({ camera, clock, size, gl }, dt) => {
    const { mapa, foco, calmo, mouse, viagem } = estado.current
    // Na viagem, cada troca de planeta é um salto curto entre as estrelas.
    const s = salto.current
    if (s.foco !== foco) Object.assign(s, { foco, resta: viagem && foco ? 1 : 0 })
    s.resta = Math.max(0, s.resta - dt / 1.5)
    const passo = calmo ? 60 : 1
    uniforms.uTempo.value = calmo ? 4 : clock.elapsedTime
    uniforms.uEscala.value = gl.getPixelRatio()
    uniforms.uTamanho.value = size.height * (celular ? 0.0165 : 0.0165)
    const antes = uniforms.uPensar.value
    uniforms.uPensar.value = calmo ? Number(mapa) : THREE.MathUtils.clamp(antes + (mapa ? dt : -dt) / 3.4, 0, 1)
    uniforms.uWarp.value = calmo ? 0 : Math.max(Math.sin(THREE.MathUtils.smoothstep(uniforms.uPensar.value, 0.3, 0.9) * Math.PI), Math.sin(s.resta * Math.PI) * 0.6)
    const planeta = foco && planetas.find((p) => p.id === foco)
    const p = uniforms.uPensar.value
    if (mapa && !calmo && p < 0.5) {
      const [x, y] = celular ? [0, 1.6] : [1.7, 0.98]
      alvo.set(x, y, 0)
      destino.set(x, y, p < 0.12 ? 5 : 1.5)
    } else if (planeta) {
      const [x, y, z] = celular ? planeta.celular : planeta.lugar
      const longe = planeta.raio * (celular ? 4.6 : planeta.anel ? 5.4 : 4.6)
      alvo.set(x + (celular ? 0 : longe * 0.3), y - (celular ? longe * 0.27 : 0), z)
      destino.copy(alvo).add(new THREE.Vector3(0, 0, longe))
    } else {
      alvo.set(0, 0, 0)
      destino.set(mouse.x * (mapa ? 0.7 : 0.25), mouse.y * (mapa ? 0.4 : 0.15), celular ? 11 : mapa ? 10.4 : 9.4)
    }
    for (const e of ['x', 'y', 'z']) {
      camera.position[e] = aproximar(camera.position[e], destino[e], 2.1 * passo, dt)
      olhar[e] = aproximar(olhar[e], alvo[e], 2.4 * passo, dt)
    }
    const fov = 34 + uniforms.uWarp.value * 22
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    camera.lookAt(olhar)
  })
  return null
}

function Brilho({ celular }) {
  const { gl, scene, camera, size } = useThree()
  const composto = useMemo(() => {
    const c = new EffectComposer(gl, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: celular ? 2 : 4 }))
    c.addPass(new RenderPass(scene, camera))
    c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.7, 0.8))
    c.addPass(new OutputPass())
    return c
  }, [gl, scene, camera, celular])
  useEffect(() => {
    composto.setPixelRatio(gl.getPixelRatio())
    composto.setSize(size.width, size.height)
  }, [composto, gl, size])
  useEffect(() => () => composto.dispose(), [composto])
  useFrame(() => composto.render(), 1)
  return null
}

export class Rede extends Component {
  state = { caiu: false }
  static getDerivedStateFromError() { return { caiu: true } }
  componentDidCatch() { this.props.aoCair() }
  render() { return this.state.caiu ? null : this.props.children }
}

export function Cena({ estado, nomes, mapa, foco, escolher, celular, aoCarregar, aoCair }) {
  const [partes, setPartes] = useState(null)
  const uniforms = useMemo(() => ({
    uTempo: { value: 0 }, uSumir: { value: 0 }, uVazio: { value: 1 }, uPensar: { value: 0 }, uWarp: { value: 0 },
    uTamanho: { value: 10 }, uEscala: { value: 1 },
  }), [])
  useEffect(() => {
    let vivo = true
    montar(uniforms, celular).then((p) => { if (vivo) { setPartes(p); aoCarregar() } }, (e) => { console.error(e); aoCair() })
    return () => { vivo = false }
  }, [uniforms, celular, aoCarregar, aoCair])
  return (
    <Canvas shadows="percentage" camera={{ position: [0, 0, 16], fov: 34, near: 0.1, far: 140 }} dpr={celular ? [1, 1.5] : [1, 1.75]} gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05 }}>
      <Suspense fallback={null}>
        <Nebulosa celular={celular} uniforms={uniforms} />
        <Luzes celular={celular} />
        <Estrelas quantas={celular ? 1800 : 4200} uniforms={uniforms} />
        <Dobra uniforms={uniforms} />
        {partes && <Eu partes={partes} uniforms={uniforms} estado={estado} celular={celular} />}
        {planetas.map((p, i) => <Planeta key={p.id} dados={p} nome={nomes[i]} indice={i} estado={estado} escolhido={foco === p.id} visivel={mapa && !foco} escolher={escolher} celular={celular} tempo={uniforms.uTempo} abrir={uniforms.uPensar} />)}
        <Voo estado={estado} uniforms={uniforms} celular={celular} />
        <Brilho celular={celular} />
      </Suspense>
    </Canvas>
  )
}
