import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { planetas } from '../data/cosmos'
import { montar } from '../eu/retrato'
import { OLHAR, fracao, mirar, mirarInclinado, ouvirInclinacao } from './olhar'
import * as glsl from './shaders'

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
/** Mola sem tranco: acelera e freia devagar, mesmo quando o destino muda no meio do caminho. */
function mola(m, alvo, tempo, dt) {
  const w = 2 / Math.max(tempo, 0.0001)
  const x = w * dt
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const falta = m.x - alvo
  const passo = (m.v + w * falta) * dt
  m.v = (m.v - w * passo) * e
  m.x = alvo + (falta + passo) * e
  return m.x
}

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
  useFrame(() => {
    esfera.current.rotation.y = Math.PI * 0.72 + uniforms.uTempo.value * 0.006
    esfera.current.material.color.setScalar(0.3 + 0.7 * uniforms.uPensar.value)
  })
  return (
    <mesh ref={esfera} rotation={[0.15, 0, 0]} renderOrder={-2}>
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
  const molas = useRef({ yaw: { x: 0, v: 0 }, pitch: { x: 0, v: 0 }, luzX: { x: 0, v: 0 }, luzY: { x: 0, v: 0 }, ombros: { x: 0, v: 0 }, ombrosAlto: { x: 0, v: 0 }, cerebro: { x: 0, v: 0 }, frente: { x: DE_FRENTE[+celular], v: 0 }, inclina: { x: INCLINA[+celular], v: 0 }, x: { x: LUGAR[+celular][0], v: 0 }, y: { x: LUGAR[+celular][1], v: 0 }, s: { x: LUGAR[+celular][2], v: 0 } })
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
    const mente = pensar > 0.5
    uniforms.uFormar.value = calmo ? 1 : Math.min(1, uniforms.uFormar.value + dt / 3)
    const chegou = THREE.MathUtils.smoothstep(uniforms.uFormar.value, 0.52, 1)
    uniforms.uSumir.value = Math.max(1 - chegou, THREE.MathUtils.smoothstep(pensar, 0.04, 0.42))
    uniforms.uVazio.value = 1 - THREE.MathUtils.smoothstep(pensar, 0.7, 0.98)
    partes.retrato.visible = uniforms.uSumir.value < 0.999
    partes.poeira.visible = uniforms.uSumir.value > 0.001
    partes.cerebro.visible = pensar > 0.68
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
    const luzX = mola(m.luzX, fracao(alvo.x), OLHAR.T_LUZ, dt)
    const luzY = mola(m.luzY, alvo.y / OLHAR.ALTO, OLHAR.T_LUZ, dt)
    uniforms.uLuz.value.set(luzX * 1.6, luzY * 1.2 + 0.3, 1.1)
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
    const inclina = mola(m.inclina, mente ? 0 : INCLINA[+celular], calmo ? 0.01 : 0.9, dt)
    uniforms.uCorpo.value.setFromMatrix4(virada.makeRotationFromEuler(angulos.set(inclina - ombrosAlto, frente + ombros, 0, 'XYZ')))
    // Cérebro: o giro do grupo é só dele.
    g.rotation.y = mola(m.cerebro, mente ? 0.75 + Math.sin(t * 0.25) * 0.5 : 0, calmo ? 0.01 : 0.9, dt)
    // Só vai para o centro depois que a câmera entrou na testa.
    const tempo = calmo ? 0.01 : 0.75
    const passo = calmo ? 0 : 1
    g.position.x = mola(m.x, mente ? 0 : LUGAR[+celular][0], tempo, dt) + passo * OLHAR.PASSO[0] * fracao(yaw)
    g.position.y = mola(m.y, mente ? 0 : LUGAR[+celular][1], tempo, dt) + passo * OLHAR.PASSO[1] * (pitch / OLHAR.ALTO)
    g.scale.setScalar(mola(m.s, mente ? (celular ? 0.5 : 1) : LUGAR[+celular][2], tempo, dt))
  })
  return (
    <group ref={grupo} position={[LUGAR[+celular][0], LUGAR[+celular][1], 0]} scale={LUGAR[+celular][2]}>
      <primitive object={partes.retrato} />
      <primitive object={partes.cerebro} />
      <primitive object={partes.poeira} />
    </group>
  )
}

function Planeta({ dados, nome, indice, estado, escolhido, visivel, escolher, celular, tempo, abrir }) {
  const grupo = useRef()
  const rotulo = useRef(null)
  const [perto, setPerto] = useState(false)
  const pulo = useRef({ x: 0.0001, v: 0, espera: 0 })
  const uniforms = useMemo(() => {
    const [a, b, c] = dados.cores.map((x) => new THREE.Color(x))
    return { uTempo: tempo, uAbrir: abrir, uTipo: { value: dados.tipo }, uA: { value: a }, uB: { value: b }, uC: { value: c } }
  }, [dados, tempo, abrir])
  const lugar = celular ? dados.celular : dados.lugar
  const raio = dados.raio * (celular ? 0.62 : 1)
  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, 0.04)
    const g = grupo.current
    const { mapa, calmo, foco } = estado.current
    const t = calmo ? 0 : clock.elapsedTime
    const aberto = mapa ? 1 : 0
    // Os planetas saltam do cérebro um a um, passam um pouco do ponto e assentam.
    const m = pulo.current
    const abriu = aberto && uniforms.uAbrir.value > 0.84
    m.espera = abriu ? m.espera + dt : 0
    const fim = abriu && (calmo || m.espera > indice * 0.13) ? (perto && foco !== dados.id ? 1.14 : 1) : 0
    if (calmo) Object.assign(m, { x: fim, v: 0 })
    else {
      m.v += ((fim - m.x) * 46 - m.v * 8.6) * dt
      m.x += m.v * dt
    }
    const s = m.x
    const volta = (1 - Math.min(1, s)) * 2.4
    g.scale.setScalar(Math.max(s, 0.0001))
    g.visible = s > 0.01
    if (rotulo.current) {
      rotulo.current.style.visibility = s > 0.7 ? 'visible' : 'hidden'
      if (s > 0.7 && estado.current.saiuDe === dados.id) {
        estado.current.saiuDe = null
        rotulo.current.focus({ preventScroll: true })
      }
    }
    const quieto = foco === dados.id ? 0 : 1
    g.position.set((lugar[0] * Math.cos(volta) - lugar[1] * Math.sin(volta)) * s, (lugar[1] * Math.cos(volta) + lugar[0] * Math.sin(volta)) * s + Math.sin(t * 0.6 + indice * 1.7) * 0.07 * quieto, lugar[2])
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
  const molas = useRef(null)
  const alvo = useMemo(() => new THREE.Vector3(), [])
  const salto = useRef({ foco: null, resta: 0, arco: 0 })
  useFrame(({ camera, clock, size, gl }, dt) => {
    dt = Math.min(dt, 0.05)
    const { mapa, foco, calmo, mouse, viagem } = estado.current
    // Na viagem, cada troca de planeta é um salto curto entre as estrelas.
    const s = salto.current
    if (s.foco !== foco) Object.assign(s, { arco: s.foco && foco ? 1 : 0, foco, resta: viagem && foco ? 1 : 0 })
    s.resta = Math.max(0, s.resta - dt / 1.5)
    s.arco = Math.max(0, s.arco - dt / 1.3)
    uniforms.uTempo.value = calmo ? 4 : clock.elapsedTime
    uniforms.uEscala.value = gl.getPixelRatio()
    uniforms.uTamanho.value = size.height * (celular ? 0.0165 : 0.0165)
    const antes = uniforms.uPensar.value
    uniforms.uPensar.value = calmo ? Number(mapa) : THREE.MathUtils.clamp(antes + (mapa ? dt : -dt) / 3.4, 0, 1)
    uniforms.uWarp.value = calmo ? 0 : Math.max(Math.sin(THREE.MathUtils.smoothstep(uniforms.uPensar.value, 0.3, 0.9) * Math.PI), Math.sin(s.resta * Math.PI) * 0.6)
    const planeta = foco && planetas.find((p) => p.id === foco)
    const p = uniforms.uPensar.value
    if (mapa && !calmo && p < 0.5) {
      const [x, base, escala] = LUGAR[+celular]
      const y = base + 0.72 * escala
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
    // Entre dois planetas a câmera recua um pouco, faz a curva e se inclina como um avião.
    if (foco && !calmo) destino.z += Math.sin(Math.min(1, s.arco) * Math.PI) * 1.6
    molas.current ??= Object.fromEntries(['x', 'y', 'z'].flatMap((e) => [[e, { x: camera.position[e], v: 0 }], ['o' + e, { x: 0, v: 0 }]]))
    const m = molas.current
    for (const e of ['x', 'y', 'z']) {
      camera.position[e] = mola(m[e], destino[e], calmo ? 0.01 : 0.62, dt)
      olhar[e] = mola(m['o' + e], alvo[e], calmo ? 0.01 : 0.5, dt)
    }
    camera.up.set(calmo ? 0 : THREE.MathUtils.clamp(m.x.v * 0.022, -0.16, 0.16), 1, 0).normalize()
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

export function Cena({ estado, nomes, mapa, foco, escolher, celular, aoCarregar, aoCair }) {
  const [partes, setPartes] = useState(null)
  // Se a placa de vídeo não acompanha, a imagem perde nitidez em dois degraus antes de travar.
  const [degrau, setDegrau] = useState(0)
  const nitidez = celular ? 1.5 : 1.75
  const uniforms = useMemo(() => ({
    uTempo: { value: 0 }, uSumir: { value: 0 }, uVazio: { value: 1 }, uPensar: { value: 0 }, uWarp: { value: 0 },
    uTamanho: { value: 10 }, uEscala: { value: 1 }, uFormar: { value: 0 }, uGiro: { value: new THREE.Vector3() }, uCorpo: { value: new THREE.Matrix3() }, uLuz: { value: new THREE.Vector3(0, 0, 1) },
  }), [])
  useEffect(() => {
    let vivo = true
    montar(uniforms, celular).then((p) => { if (vivo) { setPartes(p); aoCarregar() } }, (e) => { console.error(e); aoCair() })
    return () => { vivo = false }
  }, [uniforms, celular, aoCarregar, aoCair])
  return (
    <Canvas camera={{ position: [0, 0, 16], fov: 34, near: 0.1, far: 140 }} dpr={[1, [nitidez, (nitidez + 1) / 2, 1][degrau]]} gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.05; gl.domElement.addEventListener('webglcontextlost', aoCair) }}>
      <Suspense fallback={null}>
        <Nebulosa celular={celular} uniforms={uniforms} />
        <Estrelas quantas={celular ? 1800 : 4200} uniforms={uniforms} />
        <Dobra uniforms={uniforms} />
        {partes && <Eu partes={partes} uniforms={uniforms} estado={estado} celular={celular} />}
        {planetas.map((p, i) => <Planeta key={p.id} dados={p} nome={nomes[i]} indice={i} estado={estado} escolhido={foco === p.id} visivel={mapa && !foco} escolher={escolher} celular={celular} tempo={uniforms.uTempo} abrir={uniforms.uPensar} />)}
        <Voo estado={estado} uniforms={uniforms} celular={celular} />
        <Brilho celular={celular} />
        {partes && degrau < 2 && <PerformanceMonitor bounds={() => [35, Infinity]} onDecline={() => setDegrau((d) => d + 1)} />}
      </Suspense>
    </Canvas>
  )
}
