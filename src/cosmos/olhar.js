const GRAU = Math.PI / 180

/** Ajustes de como a cabeça segue o ponteiro. Se o retrato não convencer virado, baixe LADO e ALTO. */
export const OLHAR = {
  /** Até onde a cabeça vira para a esquerda e para a direita da tela, ombros incluídos. As laterais do rosto foram pintadas a 13° (scripts/retrato/vistas.mjs): passar muito disso entorta o rosto. */
  LADO: [12 * GRAU, 12 * GRAU],
  ALTO: 5 * GRAU,
  /** Para baixo vai menos: na foto a cabeça já está um pouco inclinada. */
  BAIXO: 0.75,
  /** Com movimento reduzido ela ainda responde ao ponteiro, mas pouco. */
  LADO_CALMO: [9 * GRAU, 9 * GRAU],
  ALTO_CALMO: 3 * GRAU,
  /** A que distância à frente do rosto o ponteiro fica, no computador e no celular. Menor: vira mais cedo. */
  FRENTE: [6.5, 3.6],
  /** Parte do giro que é dos ombros. */
  OMBROS: 0.24,
  OMBROS_ALTO: 0.12,
  /** Na foto a cabeça já está inclinada para a frente; isto põe o giro no eixo dela, para o rosto não entortar ao virar. */
  TOMBO: -0.08,
  /** Segundos de cada mola: luz, cabeça, volta para o visitante e ombros, que seguem a cabeça. */
  T_LUZ: 0.22,
  T_CABECA: 0.36,
  T_VOLTA: 0.85,
  T_OMBROS: 0.6,
  /** Vida própria quando ninguém mexe. */
  VIVO_LADO: 1.5 * GRAU,
  VIVO_ALTO: 0.7 * GRAU,
  /** O retrato anda um pouco na direção do ponteiro, em unidades da cena, e se descola do fundo. */
  PASSO: [0.07, 0.035],
}

/** Meio do rosto, entre os olhos e o nariz, nas medidas do retrato. */
const ROSTO = [-0.05, 0.45, 1.1]
const MEIA_LENTE = Math.tan(17 * GRAU)
const suave = (angulo, limite) => limite * Math.tanh(angulo / limite)
const doLado = (angulo, lados) => lados[+(angulo > 0)]
/** O giro como fração do limite, de -1 a 1. */
export const fracao = (angulo) => angulo / doLado(angulo, OLHAR.LADO)

/**
 * Para onde o rosto precisa virar para encarar o ponteiro, a partir do lugar dele na tela.
 * Zero é olhar para o visitante: é o que acontece com o ponteiro em cima do rosto.
 */
export function mirar(saida, ponteiro, { lugar: [x, y, escala], frente, inclina, camera, aspecto, celular, calmo, extra = 0 }) {
  const [px, py, pz] = ROSTO
  const c = Math.cos(frente)
  const s = Math.sin(frente)
  const rostoZ = escala * (pz * c - px * s)
  const rostoX = x + escala * (px * c + pz * s)
  const rostoY = y + escala * (py - pz * Math.sin(inclina))
  const meia = MEIA_LENTE * (camera - rostoZ)
  const d = OLHAR.FRENTE[+celular]
  const lado = Math.atan2(ponteiro.x * meia * aspecto - rostoX, d) + extra
  saida.x = suave(lado, doLado(lado, calmo ? OLHAR.LADO_CALMO : OLHAR.LADO))
  const alto = Math.atan2(ponteiro.y * meia - rostoY, d)
  saida.y = suave(alto, (calmo ? OLHAR.ALTO_CALMO : OLHAR.ALTO) * (alto < 0 ? OLHAR.BAIXO : 1))
  return saida
}

/**
 * Inclinar o celular também move a cabeça, que continua olhando para quem segura.
 * Aqui só se escuta, nunca se pede licença: onde o navegador exige (iPhone), o sensor fica calado e nada muda.
 */
export function ouvirInclinacao(sensor) {
  const ouvir = ({ beta, gamma }) => {
    if (beta === null || gamma === null) return
    // Deitar o celular ou passar da vertical faz os ângulos pularem: recomeça dali.
    if (!sensor.meio || (screen.orientation?.angle ?? 0) !== 0 || Math.abs(gamma - sensor.meio.gamma) > 50 || Math.abs(beta - sensor.meio.beta) > 50) sensor.meio = { beta, gamma }
    Object.assign(sensor, { beta, gamma })
  }
  addEventListener('deviceorientation', ouvir, { passive: true })
  return () => removeEventListener('deviceorientation', ouvir)
}

/** O jeito de segurar vira o novo centro aos poucos, então a cabeça sempre volta para o visitante. */
export function mirarInclinado(saida, { meio, beta, gamma }, dt) {
  if (!meio) return Object.assign(saida, { x: 0, y: 0 })
  const k = 1 - Math.exp(-dt / 4)
  meio.beta += (beta - meio.beta) * k
  meio.gamma += (gamma - meio.gamma) * k
  const lado = (meio.gamma - gamma) * GRAU
  saida.x = suave(lado, doLado(lado, OLHAR.LADO))
  saida.y = suave((beta - meio.beta) * GRAU, OLHAR.ALTO)
  return saida
}
