import * as THREE from 'three'

const { clamp, smoothstep } = THREE.MathUtils

/** Segundos da testa até o cérebro. */
export const DURACAO = 3.9
/** Distância da câmera na abertura: computador e celular. */
export const PARTIDA = [9.4, 11]
/** Onde o túnel termina e onde a câmera para, já do lado de fora. */
export const BOCA = -14.6
export const CHEGADA = -15.6
export const FOV = 34
const ABRE = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
/** De onde o cérebro inteiro cabe na tela, com espaço para os nomes. */
export const recuo = (aspecto) => Math.max(6.5, 3.35 / (ABRE * aspecto))
export const altura = (longe) => ABRE * longe

/** Curva suave que o túnel e a câmera seguem depois da testa. */
export function eixo(z, alvo) {
  const e = smoothstep(-z, 0.5, 4.5) * (1 - smoothstep(-z, 9, -BOCA))
  return alvo.set(Math.sin(z * 0.46) * 0.75 * e, Math.sin(z * 0.37 + 0.9) * 0.4 * e)
}
/** Quanto o caminho ainda está na altura da testa: 1 no rosto, 0 no fim do túnel. */
export const naTesta = (z) => 1 - smoothstep(-z, 0, 10)
/** O retrato só se abre quando a câmera já está perto; depois a poeira acompanha o resto do caminho. */
export const desfazer = (p) => (p < 0.42 ? 0.42 * (p / 0.42) ** 3 : Math.min(1, 0.42 + (p - 0.42) * 1.45))
/** Ritmo da entrada: sai devagar, atravessa sem pressa e pousa de frente. */
export function ritmo(p) {
  const t = clamp(p, 0, 1)
  return t * t * t * (t * (t * 6 - 15) + 10) * 0.45 + t * t * (3 - 2 * t) * 0.55
}

/** Mola sem tranco: acelera e freia devagar, mesmo quando o destino muda no meio do caminho. */
export function mola(m, alvo, tempo, dt) {
  const w = 2 / Math.max(tempo, 0.0001)
  const x = w * dt
  const e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const falta = m.x - alvo
  const passo = (m.v + w * falta) * dt
  m.v = (m.v - w * passo) * e
  m.x = alvo + (falta + passo) * e
  return m.x
}
