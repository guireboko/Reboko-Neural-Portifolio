import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { regioes } from '../data/cosmos'
import { CHEGADA, DURACAO, FOV, PARTIDA, altura, desfazer, eixo, mola, naTesta, recuo, ritmo } from './caminho'

const { clamp, lerp, smoothstep } = THREE.MathUtils
/** Segundos de um sinal entre duas regiões vizinhas. */
const SALTO = 1.9
const frente = new THREE.Vector3(0, 0, 1)

/** Toda a câmera: a abertura, a travessia pela testa, o cérebro de frente e a ida até cada região. */
export function Voo({ estado, uniforms, lugar, celular, atlas }) {
  const v = useMemo(() => ({ alvo: new THREE.Vector3(), destino: new THREE.Vector3(), olhar: new THREE.Vector3(), dir: new THREE.Vector3(), lado: new THREE.Vector3(), cima: new THREE.Vector3(), ponto: new THREE.Vector3(), eixo: new THREE.Vector2() }), [])
  const andar = useRef(null)
  const casa = useRef({ x: { x: 0, v: 0 }, y: { x: 0, v: 0 } })
  const mente = useRef(null)
  const salto = useRef({ foco: null, de: null, trato: -1, sentido: 1, t: 1 })

  useFrame(({ camera, clock, size, gl }, dt) => {
    dt = Math.min(dt, 0.05)
    const { mapa, foco, calmo, mouse } = estado.current
    const aspecto = size.width / size.height
    const longe = recuo(aspecto)
    const centroZ = CHEGADA - longe
    uniforms.uTempo.value = calmo ? 4 : clock.elapsedTime
    uniforms.uCentro.value.set(0, 0, centroZ)
    uniforms.uEscala.value = gl.getPixelRatio()

    // A velocidade muda aos poucos: voltar no meio do caminho freia e inverte, sem tranco.
    // Quem chega por um link direto já começa dentro da mente.
    const a = (andar.current ??= { x: +mapa, v: 0 })
    if (calmo) Object.assign(a, { x: +mapa, v: 0 })
    else {
      a.v += ((mapa ? 1 : -1) / DURACAO - a.v) * (1 - Math.exp(-dt / 0.16))
      a.x += a.v * dt
      if (a.x <= 0 || a.x >= 1) Object.assign(a, { x: clamp(a.x, 0, 1), v: 0 })
    }
    const p = a.x
    uniforms.uVoo.value = p
    estado.current.voo = p
    uniforms.uPensar.value = calmo ? p : desfazer(p)

    // Troca de região: o sinal corre pelo trato que liga as duas e a câmera vai junto.
    const s = salto.current
    if (s.foco !== foco) {
      const [de, para] = [s.foco, foco].map((id) => regioes.findIndex((r) => r.id === id))
      const n = regioes.length
      const trato = de < 0 || para < 0 || calmo ? -1 : (de + 1) % n === para ? de : (para + 1) % n === de ? para : -1
      Object.assign(s, { foco, de, trato, sentido: trato === de ? 1 : -1, t: trato < 0 ? 1 : 0 })
      if (trato >= 0) uniforms.uCorSinal.value.set(regioes[para].cor)
    }
    s.t = Math.min(1, s.t + dt / SALTO)
    const corre = smoothstep(s.t, 0.06, 0.94)
    uniforms.uSinal.value.set(s.trato, s.sentido > 0 ? corre : 1 - corre, s.sentido, s.trato < 0 ? 0 : 1 - smoothstep(s.t, 0.9, 1))
    uniforms.uChegou.value = s.t < 1 ? smoothstep(s.t, 0.72, 1) : 1

    // Onde a câmera quer estar dentro da mente.
    const i = regioes.findIndex((r) => r.id === foco)
    if (i >= 0 && atlas) {
      if (s.t < 1) atlas.tratos[s.trato].getPoint(s.sentido > 0 ? corre : 1 - corre, v.ponto)
      else v.ponto.copy(atlas.pontos[i])
      const arco = s.t < 1 ? Math.sin(s.t * Math.PI) : 0
      v.dir.copy(v.ponto).setY(v.ponto.y * 0.6).normalize().multiplyScalar(0.75).add(frente).normalize()
      const perto = (celular ? 4.5 : 3.7) + arco * 0.9
      v.lado.crossVectors(THREE.Object3D.DEFAULT_UP, v.dir).normalize()
      v.cima.crossVectors(v.dir, v.lado)
      v.alvo.copy(v.ponto).addScaledVector(v.lado, celular ? 0 : altura(perto) * Math.min(aspecto, 1.9) * 0.235).addScaledVector(v.cima, celular ? -altura(perto) * 0.2 : 0)
      v.destino.copy(v.alvo).addScaledVector(v.dir, perto)
    } else {
      v.alvo.set(0, celular ? 0 : -0.16, 0)
      v.destino.set(mouse.x * 0.42, 0.12 + mouse.y * 0.24, longe)
      if (calmo) v.destino.set(0, 0.12, longe)
    }
    const m = (mente.current ??= Object.fromEntries([['x', v.destino.x], ['y', v.destino.y], ['z', v.destino.z], ['ox', v.alvo.x], ['oy', v.alvo.y], ['oz', v.alvo.z]].map(([e, x]) => [e, { x, v: 0 }])))
    const tempo = calmo ? 0.01 : s.t < 1 ? 0.36 : 0.62
    for (const e of ['x', 'y', 'z']) {
      v.destino[e] = mola(m[e], v.destino[e], tempo, dt)
      v.alvo[e] = mola(m['o' + e], v.alvo[e], tempo * 0.85, dt)
    }
    v.destino.z += centroZ
    v.alvo.z += centroZ

    // Onde ela fica diante do retrato.
    const [lx, ly, ls] = lugar[+celular]
    const [tx, ty] = [lx, ly + 0.72 * ls]
    const parada = mapa || calmo
    const cx = mola(casa.current.x, parada ? 0 : mouse.x * 0.25, 0.62, dt)
    const cy = mola(casa.current.y, parada ? 0 : mouse.y * 0.15, 0.62, dt)
    const de = PARTIDA[+celular]

    // A travessia liga os dois lugares por uma curva só.
    const z = lerp(de, v.destino.z, ritmo(p))
    if (p <= 0) { camera.position.set(cx, cy, de); v.olhar.set(0, 0, 0) }
    else if (p >= 1) { camera.position.copy(v.destino); v.olhar.copy(v.alvo) }
    else {
      const rosto = smoothstep(p, 0.02, 0.27)
      const saida = smoothstep(-z, 9, -CHEGADA)
      const lugarEm = (zz) => { const e = eixo(zz, v.eixo); const q = naTesta(zz); return [tx * q + e.x, ty * q + e.y] }
      const [ex, ey] = lugarEm(z)
      camera.position.set(lerp(lerp(cx, ex, rosto), v.destino.x, saida), lerp(lerp(cy, ey, rosto), v.destino.y, saida), z)
      const [ox, oy] = lugarEm(z - 4.2)
      const mira = smoothstep(p, 0, 0.22)
      const longeZ = lerp(z - 4.2, 0, smoothstep(z, 1, 4.5))
      v.olhar.set(lerp(0, ox, mira), lerp(0, oy, mira), longeZ).lerp(v.alvo, smoothstep(-z, 4, -CHEGADA))
    }
    camera.lookAt(v.olhar)
    const fov = FOV + 13 * smoothstep(p, 0.14, 0.42) * (1 - smoothstep(p, 0.62, 1))
    if (Math.abs(camera.fov - fov) > 0.005) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }
    uniforms.uTelaPx.value.x = (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2))) / (size.height * uniforms.uEscala.value)
    uniforms.uTamanho.value = size.height * 0.0165
    // O tamanho da abertura na testa, igual à onda que desfaz o retrato.
    const some = calmo ? 0 : smoothstep(uniforms.uPensar.value, 0.04, 0.42)
    uniforms.uTesta.value.set(tx, ty, ls, some > 0 ? Math.min(3.9 * (some * 1.12 + 0.12), 1.12 + 9 * smoothstep(p, 0.35, 0.4)) * ls : 0)
  })
  return null
}
