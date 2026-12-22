import * as THREE from 'three'

const FOTO = '/models/avatar.png'
const CEREBRO = '/models/brain-points.bin'
const suave = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b)
const morro = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2)

async function lerFoto() {
  const imagem = new Image()
  imagem.src = FOTO
  await imagem.decode()
  const tela = document.createElement('canvas')
  tela.width = imagem.width
  tela.height = imagem.height
  const pincel = tela.getContext('2d', { willReadFrequently: true })
  pincel.drawImage(imagem, 0, 0)
  const { data, width, height } = pincel.getImageData(0, 0, imagem.width, imagem.height)
  const linhas = []
  for (let y = 0; y < height; y++) {
    let [de, ate] = [-1, -1]
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < 200) continue
      if (de < 0) de = x
      ate = x
    }
    linhas.push(de < 0 ? null : { centro: (de + ate) / 2, meia: (ate - de) / 2 })
  }
  return { data, width, linhas }
}

/** Relevo do rosto, em pixels da foto. As posições vêm dos traços dela. */
function relevo(x, y) {
  return (
    27 * morro(x, y, 246, 206, 15, 15) + 15 * morro(x, y, 246, 182, 9, 26) +
    6 * morro(x, y, 246, 148, 62, 12) - 8 * morro(x, y, 208, 172, 20, 10) - 8 * morro(x, y, 285, 172, 20, 10) +
    8 * morro(x, y, 245, 248, 26, 10) + 8 * morro(x, y, 246, 288, 24, 12) + 9 * suave(125, 85, y)
  )
}
/** Um ponto da armação: ponte, hastes ou contorno fino das lentes. */
function oculos() {
  const lado = Math.random() < 0.5 ? -1 : 1
  const parte = Math.random()
  const tremor = () => (Math.random() - 0.5) * 1.3
  if (parte < 0.14) {
    const u = Math.random() * 2 - 1
    return [247 + u * 14, 166 - (1 - u * u) * 4 + tremor(), 113 + tremor()]
  }
  if (parte < 0.5) {
    const u = Math.random()
    return [247 + lado * (75 + 14 * u), 163 + u * 5 + tremor(), 92 - u * 92]
  }
  const a = Math.random() * Math.PI * 2
  const arredondar = (v) => Math.sign(v) * Math.abs(v) ** 0.55
  const x = 45 + 30 * arredondar(Math.cos(a))
  return [247 + lado * x, 178 + 19 * arredondar(Math.sin(a)) + tremor() * 0.6, 112 - ((x - 14) / 62) ** 2 * 20]
}
const queixo = (y) => (y < 215 ? 1e3 : 86 * Math.sqrt(Math.max(0, 1 - ((y - 215) / 90) ** 2.4)))

/** Esculpe um busto de pontos: a foto dá a cor da frente e a silhueta dá o volume. */
function esculpir({ data, width, linhas }, total) {
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const cor = new Float32Array(total * 3)
  const soma = []
  let peso = 0
  linhas.forEach((l, y) => {
    peso += l ? l.meia * THREE.MathUtils.lerp(4.2, 0.62, suave(318, 385, y)) : 0
    soma.push(peso)
  })
  const armacao = Math.round(total * 0.011)
  for (let i = 0; i < total; i++) {
    if (i < armacao) {
      const [x, y, z] = oculos()
      pos.set([(x - 247) / 100, (225 - y) / 100, z / 100], i * 3)
      nor.set([0, 0, 1], i * 3)
      cor.set([0.2, 0.24, 0.42], i * 3)
      continue
    }
    const alvo = Math.random() * peso
    let y = 0
    let fim = soma.length - 1
    while (y < fim) {
      const meio = (y + fim) >> 1
      if (soma[meio] < alvo) y = meio + 1
      else fim = meio
    }
    const linha = linhas[y]
    const cabeca = y < 300
    // Na altura das orelhas a silhueta da foto é mais larga que o rosto.
    const orelha = y > 150 && y < 246
    const meia = orelha ? THREE.MathUtils.lerp(linhas[150].meia, linhas[246].meia, suave(150, 246, y)) : linha.meia
    const eixo = orelha ? 247 : linha.centro
    // Dois terços dos pontos ficam na frente, onde está o rosto.
    const frente = Math.random() < (cabeca ? 0.82 : 0.66)
    const angulo = (Math.random() - 0.5) * Math.PI + (frente ? 0 : Math.PI)
    let x = eixo + meia * Math.sin(angulo)
    const c = Math.cos(angulo)
    let z
    if (cabeca && (y < 215 || Math.abs(x - 246) < queixo(y))) {
      const u = y < 215 ? c : Math.sqrt(1 - ((x - 246) / queixo(y)) ** 2)
      const fundura = y < 215 ? Math.min(meia * 1.12, 96) : 96 - (y - 215) * 0.12
      const chato = 0.42 * suave(212, 268, y)
      z = frente ? fundura * (chato + (1 - chato) * u) + relevo(x, y) * Math.min(1, c * 1.6) : c * THREE.MathUtils.lerp(meia * 1.2, 66, suave(195, 250, y)) - 8
    } else {
      const fundura = THREE.MathUtils.lerp(60, 78, suave(300, 400, y))
      z = -14 + fundura * Math.sign(c) * Math.abs(c) ** (y > 320 ? 0.75 : 1)
    }
    if (orelha && linha.meia > meia + 2 && Math.random() < 0.09) {
      const u = Math.random()
      x = eixo + (Math.random() < 0.5 ? -1 : 1) * (meia - 2 + u * (linha.meia - meia))
      z = 4 - u * 16 + Math.random() * 9
    }
    let [r, g, b] = [0.02, 0.02, 0.03]
    if (frente) {
      const k = (y * width + Math.round(x)) * 4
      if (data[k + 3] > 120) [r, g, b] = [data[k] / 255, data[k + 1] / 255, data[k + 2] / 255].map((v) => v ** 2.2)
    } else if (y > 218 && y < 318) [r, g, b] = [0.3, 0.17, 0.12]
    const brilho = 0.2126 * r + 0.7152 * g + 0.0722 * b
    if (brilho < 0.035) {
      // Cabelo e camiseta quase pretos viram céu noturno, com estrelas.
      const v = Math.random()
      const estrela = v > (y > 300 ? 0.965 : 0.988)
      const base = y > 300 ? [0.03, 0.035, 0.12] : [0.05, 0.05, 0.11]
      // Mechas: o tom muda com o ângulo, não ponto a ponto.
      const mecha = 0.5 + 0.25 * Math.sin(angulo * 61 + Math.sin(y * 0.05 + angulo * 5) * 2.2) + 0.25 * Math.sin(angulo * 97 - y * 0.06 + Math.sin(angulo * 13) * 3)
      const fio = y > 300 ? 0.45 + Math.random() * 1.1 : 0.22 + mecha ** 2 * 0.75 + Math.random() * 0.25 + brilho * 10
      ;[r, g, b] = estrela ? [1.1, 1.0, 1.5] : base.map((q) => q * fio)
    }
    // Embaixo o busto se desfaz em poeira.
    const poeira = Math.max(0, (y - 385) / 100) ** 1.6 * Math.random()
    pos.set([(x - 247 + (Math.random() - 0.5) * poeira * 190) / 100, (225 - y - poeira * 120) / 100, (z + (Math.random() - 0.5) * poeira * 190) / 100], i * 3)
    nor.set([Math.sin(angulo), y < 120 ? (120 - y) / 110 : 0, c], i * 3)
    cor.set([r, g, b], i * 3)
  }
  return { pos, nor, cor }
}

function pensar(bruto, total) {
  const pos = new Float32Array(total * 3)
  const nor = new Float32Array(total * 3)
  const cor = new Float32Array(total * 3)
  const quantos = bruto.length / 6
  const paleta = ['#5a35ff', '#e0359a', '#ff9a4a', '#29c4d6'].map((c) => new THREE.Color(c))
  const tinta = new THREE.Color()
  for (let i = 0; i < total; i++) {
    const k = (i % quantos) * 6
    const p = [0, 1, 2].map((e) => bruto[k + e] / 32767)
    const folga = i < quantos ? 0 : 0.012
    pos.set(p.map((v) => (v + (Math.random() - 0.5) * folga) * 1.75), i * 3)
    nor.set([3, 4, 5].map((e) => bruto[k + e] / 32767), i * 3)
    const onda = (Math.sin(p[0] * 3.1 + p[1] * 2.3) + Math.sin(p[2] * 4 - p[1] * 2) + 2) * 0.75
    const n = Math.min(2, Math.floor(onda))
    tinta.copy(paleta[n]).lerp(paleta[n + 1], onda - n)
    cor.set([tinta.r, tinta.g, tinta.b], i * 3)
  }
  return { pos, nor, cor }
}

function galaxia(total) {
  const pos = new Float32Array(total * 3)
  for (let i = 0; i < total; i++) {
    const raio = 1 + Math.random() ** 1.7 * 13
    const giro = raio * 0.55 + ((i % 3) * Math.PI * 2) / 3 + (Math.random() - 0.5) * 1.1
    pos.set([Math.cos(giro) * raio, (Math.random() - 0.5) * (2.4 / raio + 0.4) + Math.sin(giro) * raio * 0.35, Math.sin(giro) * raio - 5], i * 3)
  }
  return pos
}

export async function criarNuvem(total) {
  const [foto, bruto] = await Promise.all([
    lerFoto(),
    fetch(CEREBRO).then((r) => {
      if (!r.ok) throw new Error(`cérebro: ${r.status}`)
      return r.arrayBuffer()
    }),
  ])
  const busto = esculpir(foto, total)
  const cerebro = pensar(new Int16Array(bruto), total)
  const sorte = Float32Array.from({ length: total }, Math.random)
  const g = new THREE.BufferGeometry()
  const por = (nome, dados, n) => g.setAttribute(nome, new THREE.BufferAttribute(dados, n))
  por('position', busto.pos, 3)
  por('aNormal', busto.nor, 3)
  por('aCor', busto.cor, 3)
  por('aCerebro', cerebro.pos, 3)
  por('aNormalC', cerebro.nor, 3)
  por('aCorC', cerebro.cor, 3)
  por('aGalaxia', galaxia(total), 3)
  por('aSorte', sorte, 1)
  return g
}
