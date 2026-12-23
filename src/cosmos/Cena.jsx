import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { montar } from '../eu/retrato'
import { montarAtlas } from './atlas'
import { mola } from './caminho'
import { Cerebro } from './Cerebro'
import { Entrada } from './Entrada'
import { Estudio } from './Estudio'
import { Rotulos } from './Rotulos'
import { Voo } from './Voo'
import { criarPiscada, piscar } from '../eu/piscada'
import { OLHAR, fracao, mirar, mirarInclinado, ouvirInclinacao } from './olhar'

const aproximar = THREE.MathUtils.damp
/** Lugar do retrato na abertura: x, y e escala, no computador e no celular. */
const LUGAR = [[1.75, -0.36, 1.2], [0, 0.95, 0.78]]
/** O retrato fica à direita no computador e acima no celular; estes giros o deixam de frente para a câmera. */
const DE_FRENTE = [-0.17, 0]
const INCLINA = [0, 0.1]
/** Distância da câmera na abertura, a mesma de Voo. */
const RECUO = [9.4, 11]
const virada = new THREE.Matrix4()
const angulos = new THREE.Euler()
/** No celular o texto muda de altura com a tela e o idioma: o retrato se encaixa no espaço que sobra acima dele. */
function encaixar(tela) {
  const topo = document.querySelector('.abertura h1')?.getBoundingClientRect().top
  if (!topo) return
  const porUnidade = tela / (22 * Math.tan(THREE.MathUtils.degToRad(17)))
  // Do topo do cabelo ao queixo são 3,65 unidades; o queixo fica 1,32 abaixo do centro.
  const s = THREE.MathUtils.clamp((topo - 48) / (porUnidade * 3.65), 0.4, 0.78)
  const y = Math.max(0.95, (tela / 2 - topo + 20) / porUnidade + 1.32 * s)
  LUGAR[1] = [0, y, s]
  INCLINA[1] = Math.atan((y + 0.21 * s) / 11)
}
function Eu({ partes, uniforms, estado, celular }) {
  const grupo = useRef()
  const pisca = useRef(criarPiscada())
  const molas = useRef({ yaw: { x: 0, v: 0 }, pitch: { x: 0, v: 0 }, luzX: { x: 0, v: 0 }, luzY: { x: 0, v: 0 }, ombros: { x: 0, v: 0 }, ombrosAlto: { x: 0, v: 0 }, frente: { x: DE_FRENTE[+celular], v: 0 }, inclina: { x: INCLINA[+celular], v: 0 }, x: { x: LUGAR[+celular][0], v: 0 }, y: { x: LUGAR[+celular][1], v: 0 }, s: { x: LUGAR[+celular][2], v: 0 } })
  const quadro = useRef(0)
  const alvo = useMemo(() => ({ x: 0, y: 0 }), [])
  const sensor = useMemo(() => ({ meio: null, beta: 0, gamma: 0 }), [])
  useEffect(() => (celular ? ouvirInclinacao(sensor) : undefined), [celular, sensor])
  useFrame(({ clock, size }, dt) => {
    dt = Math.min(dt, 0.05)
    if (celular && !estado.current.mapa && quadro.current++ % 20 === 0) encaixar(size.height)
    const g = grupo.current
    const m = molas.current
    const { mapa, calmo, mouse, giro } = estado.current
    const t = calmo ? 0 : clock.elapsedTime
    const pensar = uniforms.uPensar.value
    uniforms.uFormar.value = calmo ? 1 : Math.min(1, uniforms.uFormar.value + dt / 3)
    const chegou = THREE.MathUtils.smoothstep(uniforms.uFormar.value, 0.52, 1)
    uniforms.uSumir.value = Math.max(1 - chegou, THREE.MathUtils.smoothstep(pensar, 0.04, 0.42))
    partes.retrato.visible = uniforms.uSumir.value < 0.999
    partes.poeira.visible = uniforms.uSumir.value > 0.001
    giro.y = THREE.MathUtils.clamp(giro.preso ? giro.y : aproximar(giro.y, 0, 1.6, dt), -0.13, 0.13)
    // Retrato: a luz chega primeiro, a cabeça vai atrás dela e os ombros vão atrás da cabeça.
    const agora = performance.now()
    const segue = !mapa && agora < mouse.ate
    if (segue) mirar(alvo, mouse, { lugar: LUGAR[+celular], frente: DE_FRENTE[+celular], inclina: INCLINA[+celular], camera: RECUO[+celular], aspecto: size.width / size.height, celular, calmo, extra: giro.y })
    else if (mapa || calmo) Object.assign(alvo, { x: 0, y: 0 })
    else mirarInclinado(alvo, sensor, dt)
    // Enquanto os pontos montam o rosto ele fica de frente; só depois procura o ponteiro.
    const inteiro = 1 - uniforms.uSumir.value
    alvo.x *= inteiro
    alvo.y *= inteiro
    // Pisca só com o retrato inteiro. É um movimento mínimo, então vale também com movimento reduzido.
    uniforms.uPisca.value = piscar(pisca.current, dt, inteiro > 0.999 && !mapa)
    const luzX = mola(m.luzX, fracao(alvo.x), OLHAR.T_LUZ, dt)
    const luzY = mola(m.luzY, alvo.y / OLHAR.ALTO, OLHAR.T_LUZ, dt)
    uniforms.uLuz.value.set(luzX * 0.3, luzY * 0.2 + 0.3, 1.1)
    if (!mapa && !calmo) {
      const vivo = 0.35 + 0.65 * THREE.MathUtils.smoothstep(agora - mouse.mexeu, 1500, 5000)
      alvo.x += vivo * OLHAR.VIVO_LADO * (Math.sin(t * 0.42) * 0.75 + Math.sin(t * 0.97) * 0.25)
      alvo.y += vivo * OLHAR.VIVO_ALTO * Math.sin(t * 0.61)
    }
    const ritmo = segue || mapa ? OLHAR.T_CABECA : OLHAR.T_VOLTA
    const yaw = mola(m.yaw, alvo.x, ritmo, dt)
    const pitch = mola(m.pitch, alvo.y, ritmo, dt)
    const ombros = mola(m.ombros, yaw * OLHAR.OMBROS, OLHAR.T_OMBROS, dt)
    const ombrosAlto = mola(m.ombrosAlto, pitch * OLHAR.OMBROS_ALTO, OLHAR.T_OMBROS, dt)
    uniforms.uGiro.value.set(yaw - ombros, ombrosAlto - pitch, calmo ? 0 : -OLHAR.TOMBO * yaw)
    const frente = mola(m.frente, mapa ? 0 : DE_FRENTE[+celular], calmo ? 0.01 : 0.9, dt)
    const inclina = mola(m.inclina, INCLINA[+celular], calmo ? 0.01 : 0.9, dt)
    // Para que lado, no retrato, fica a câmera.
    uniforms.uVista.value.set(0, 0, 1).applyEuler(angulos.set(inclina, frente, 0, 'XYZ'))
    uniforms.uCorpo.value.setFromMatrix4(virada.makeRotationFromEuler(angulos.set(inclina - ombrosAlto, frente + ombros, 0, 'XYZ')))
    const tempo = calmo ? 0.01 : 0.75
    const passo = calmo ? 0 : 1
    g.position.x = mola(m.x, LUGAR[+celular][0], tempo, dt) + passo * OLHAR.PASSO[0] * fracao(yaw)
    g.position.y = mola(m.y, LUGAR[+celular][1], tempo, dt) + passo * OLHAR.PASSO[1] * (pitch / OLHAR.ALTO)
    g.scale.setScalar(mola(m.s, LUGAR[+celular][2], tempo, dt))
  })
  return (
    <group ref={grupo} position={[LUGAR[+celular][0], LUGAR[+celular][1], 0]} scale={LUGAR[+celular][2]}>
      <primitive object={partes.retrato} />
      <primitive object={partes.poeira} />
    </group>
  )
}

function Brilho({ celular }) {
  const { gl, scene, camera, size, viewport } = useThree()
  const composto = useMemo(() => {
    const c = new EffectComposer(gl, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: celular ? 2 : 4 }))
    c.addPass(new RenderPass(scene, camera))
    c.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.32, 0.7, 0.8))
    c.addPass(new OutputPass())
    return c
  }, [gl, scene, camera, celular])
  useEffect(() => {
    composto.setPixelRatio(viewport.dpr)
    composto.setSize(size.width, size.height)
  }, [composto, viewport.dpr, size])
  useEffect(() => () => composto.dispose(), [composto])
  useFrame(() => composto.render(), 1)
  return null
}

export function Cena({ estado, areas, mapa, foco, escolher, celular, aoCarregar, aoCair }) {
  const [partes, setPartes] = useState(null)
  const [atlas, setAtlas] = useState(null)
  const [perto, setPerto] = useState(null)
  const rotulos = useRef(null)
  // Se a placa de vídeo não acompanha, a imagem perde nitidez em dois degraus antes de travar.
  const [degrau, setDegrau] = useState(0)
  const nitidez = celular ? 1.5 : 1.75
  const uniforms = useMemo(() => ({
    uPisca: { value: 0 }, uTempo: { value: 0 }, uSumir: { value: 0 }, uPensar: { value: 0 }, uVoo: { value: 0 },
    uTesta: { value: new THREE.Vector4() }, uCentro: { value: new THREE.Vector3() }, uTelaPx: { value: new THREE.Vector2(0.001, 0) }, uSinal: { value: new THREE.Vector4(-1, 0, 1, 0) }, uCorSinal: { value: new THREE.Color() }, uChegou: { value: 1 },
    uTamanho: { value: 10 }, uEscala: { value: 1 }, uFormar: { value: 0 }, uGiro: { value: new THREE.Vector3() }, uCorpo: { value: new THREE.Matrix3() }, uVista: { value: new THREE.Vector3(0, 0, 1) }, uLuz: { value: new THREE.Vector3(0, 0, 1) },
  }), [])
  useEffect(() => {
    let vivo = true
    Promise.all([montar(uniforms, celular), montarAtlas(celular)]).then(([p, a]) => { if (vivo) { setPartes(p); setAtlas(a); aoCarregar() } }, (e) => { console.error(e); aoCair() })
    return () => { vivo = false }
  }, [uniforms, celular, aoCarregar, aoCair])
  return (
    <>
    <Canvas camera={{ position: [0, 0, 16], fov: 34, near: 0.1, far: 140 }} dpr={[1, [nitidez, (nitidez + 1) / 2, 1][degrau]]} gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.domElement.addEventListener('webglcontextlost', aoCair) }}>
      <Suspense fallback={null}>
        <Voo estado={estado} uniforms={uniforms} lugar={LUGAR} celular={celular} atlas={atlas} />
        <Estudio uniforms={uniforms} estado={estado} lugar={LUGAR} celular={celular} />
        {partes && <Eu partes={partes} uniforms={uniforms} estado={estado} celular={celular} />}
        <Entrada uniforms={uniforms} celular={celular} />
        {atlas && <Cerebro atlas={atlas} uniforms={uniforms} estado={estado} perto={perto} setPerto={setPerto} escolher={escolher} celular={celular} rotulos={rotulos} />}
        <Brilho celular={celular} />
        {partes && degrau < 2 && <PerformanceMonitor bounds={() => [35, Infinity]} onDecline={() => setDegrau((d) => d + 1)} />}
      </Suspense>
    </Canvas>
    <Rotulos ref={rotulos} areas={areas} estado={estado} visivel={mapa && !foco} perto={perto} setPerto={setPerto} escolher={escolher} celular={celular} />
    </>
  )
}
