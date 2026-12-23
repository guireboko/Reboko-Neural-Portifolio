import { Component, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { preload } from 'react-dom'
import { LINKS, regioes } from './data/cosmos'
import { textos } from './data/textos'

const temWebgl = (() => {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')) } catch { return false }
})()
/** O 3D pesa bem mais que o texto: vem em um arquivo separado, pedido já na abertura. */
const pedido = temWebgl && import('./cosmos/Cena').then((m) => ({ default: m.Cena }))
const Cena = lazy(() => pedido)
// Os arquivos do retrato vêm junto com o 3D, sem esperar ele abrir para só então pedir.
if (temWebgl) for (const [arquivo, as] of [['eu-pele.webp', 'image'], ['eu-cabelo.webp', 'image'], ['eu-malha.bin', 'fetch'], ['cortex.bin', 'fetch']]) preload(`/models/${arquivo}`, { as, crossOrigin: 'anonymous' })
/** Navegador que bloqueia o armazenamento dá erro só de tocar em localStorage. */
const guardado = {
  ler: () => { try { return localStorage.getItem('lingua') } catch { return null } },
  gravar: (id) => { try { localStorage.setItem('lingua', id) } catch { /* a escolha vale só nesta visita */ } },
}
if (temWebgl) { preload('/models/eu-frente.webp', { as: 'image', crossOrigin: 'anonymous' }); preload('/models/eu-frente.bin', { as: 'fetch', crossOrigin: 'anonymous' }) }
const TITULO = { pt: 'Guilherme Rebouças | Desenvolvedor e Segurança da Informação', en: 'Guilherme Rebouças | Developer and Information Security' }

const usarMidia = (consulta) => {
  const [vale, setVale] = useState(() => matchMedia(consulta).matches)
  useEffect(() => {
    const m = matchMedia(consulta)
    const ouvir = () => setVale(m.matches)
    m.addEventListener('change', ouvir)
    return () => m.removeEventListener('change', ouvir)
  }, [consulta])
  return vale
}
const lerEndereco = () => {
  const id = location.hash.slice(1).replace(/^sae$/, 'experiencia')
  return { mapa: id !== '', foco: regioes.some((p) => p.id === id) ? id : null }
}

/** O nome sobe letra por letra; quem usa leitor de tela ouve a palavra inteira. */
function Letras({ palavra, espera = 0 }) {
  return <b className="letras" aria-hidden="true">{[...palavra].map((l, i) => <i key={i} style={{ '--n': i + espera }}>{l}</i>)}</b>
}

function Conteudo({ regiao }) {
  return (
    <>
      {regiao.texto?.map((t) => <p key={t}>{t}</p>)}
      {regiao.itens && <dl>{regiao.itens.map((i, n) => <div key={i.nome} style={{ '--i': n }}><dt>{i.link ? <a href={i.link} target="_blank" rel="noreferrer">{i.nome}</a> : i.nome}</dt>{i.nota && <dd className="nota">{i.nota}</dd>}<dd>{i.texto}</dd></div>)}</dl>}
      {regiao.fim && <p className="fim">{regiao.fim}</p>}
      {regiao.links && <p className="contatos">{regiao.links.map((l) => <a key={l.nome} href={l.href}>{l.nome}</a>)}</p>}
    </>
  )
}

/** Tempo de leitura de cada região, em segundos. */
const duracao = ({ texto = [], itens = [], fim = '' }) => {
  const palavras = [...texto, ...itens.flatMap((i) => [i.nome, i.nota ?? '', i.texto]), fim].join(' ').split(/\s+/).length
  return Math.round(Math.min(60, Math.max(9, 5 + palavras / 3.6)))
}

function Viagem({ t, area, passo, total, pausada, pausar, proximo, encerrar }) {
  const barra = useRef(null)
  // O texto rola junto com a barra, para nada ficar escondido.
  useEffect(() => {
    if (pausada) return
    let quadro
    delete document.querySelector('.painel')?.dataset.livre
    const rolar = () => {
      const painel = document.querySelector('.painel')
      const feito = barra.current?.getAnimations()[0]?.effect.getComputedTiming().progress
      if (painel && !painel.dataset.livre && feito != null) painel.scrollTop = (painel.scrollHeight - painel.clientHeight) * Math.min(1, Math.max(0, (feito - 0.22) / 0.66))
      quadro = requestAnimationFrame(rolar)
    }
    quadro = requestAnimationFrame(rolar)
    return () => cancelAnimationFrame(quadro)
  }, [pausada, area])
  return (
    <div className="viagem" role="group" aria-label={t.nome}>
      <p role="status">{t.passo(passo, total, area.nome)}</p>
      <div className="trilha"><i ref={barra} key={area.nome} style={{ animationDuration: `${duracao(area)}s`, animationPlayState: pausada ? 'paused' : 'running' }} onAnimationEnd={proximo} /></div>
      <button className="pausar" type="button" onClick={pausar}>{pausada ? t.continuar : t.pausar}</button>
      <button type="button" onClick={proximo}>{t.proximo}</button>
      <button type="button" onClick={encerrar}>{t.encerrar}</button>
    </div>
  )
}

function Idiomas({ lingua, trocar, rotulo }) {
  return (
    <div className="idiomas" role="group" aria-label={rotulo}>
      {[['pt', 'PT', 'Português'], ['en', 'EN', 'English']].map(([id, curto, longo]) => <button key={id} type="button" lang={id} aria-label={longo} aria-pressed={lingua === id} onClick={() => trocar(id)}>{curto}</button>)}
    </div>
  )
}

/** Se o 3D não baixar ou quebrar, o site continua em texto. */
class Rede extends Component {
  state = { caiu: false }
  static getDerivedStateFromError() { return { caiu: true } }
  componentDidCatch() { this.props.aoCair() }
  render() { return this.state.caiu ? null : this.props.children }
}

function SemCena({ t }) {
  // Se o 3D caiu no meio da leitura, o texto abre no mesmo assunto.
  useEffect(() => { document.getElementById(lerEndereco().foco)?.scrollIntoView() }, [])
  return (
    <main className="simples">
      <h1>Guilherme Rebouças</h1>
      <p>{t.sem3d}</p>
      {regioes.map((p) => <section key={p.id} id={p.id}><h2>{t.areas[p.id].titulo}</h2><Conteudo regiao={t.areas[p.id]} /></section>)}
    </main>
  )
}

export default function App() {
  const [{ mapa, foco }, setLugar] = useState(lerEndereco)
  const [lingua, setLingua] = useState(() => { const salva = guardado.ler(); return textos[salva] ? salva : navigator.language.startsWith('pt') ? 'pt' : 'en' })
  const t = textos[lingua]
  useEffect(() => { document.documentElement.lang = lingua === 'pt' ? 'pt-BR' : 'en' }, [lingua])
  const trocar = (id) => { guardado.gravar(id); setLingua(id) }
  useEffect(() => { document.title = foco ? `${t.areas[foco].nome} | Guilherme Rebouças` : TITULO[lingua] }, [t, lingua, foco])
  const [pronto, setPronto] = useState(false)
  // Em rede lenta o texto não espera o retrato.
  const [demorou, setDemorou] = useState(false)
  useEffect(() => { const espera = setTimeout(() => setDemorou(true), 400); return () => clearTimeout(espera) }, [])
  const [caiu, setCaiu] = useState(!temWebgl)
  const celular = usarMidia('(max-width: 760px) and (min-height: 421px), (max-aspect-ratio: 4/5)')
  const calmo = usarMidia('(prefers-reduced-motion: reduce)')
  const titulo = useRef(null)
  const [viagem, setViagem] = useState(null)
  const estado = useRef({ mapa: false, foco: null, viagem: false, calmo: false, teclado: false, saiuDe: null, mouse: { x: 0, y: 0, mexeu: 0, ate: 0 }, giro: { y: 0, preso: false } })
  useEffect(() => { Object.assign(estado.current, { mapa, foco, calmo, viagem: Boolean(viagem) }) }, [mapa, foco, calmo, viagem])
  // Voltar ao mapa por qualquer caminho encerra a viagem.
  if (viagem && !foco) setViagem(null)

  // Na volta, o texto da abertura espera a câmera chegar perto do retrato.
  useLayoutEffect(() => {
    if (!mapa) document.querySelector('.abertura')?.style.setProperty('--espera', `${Math.max(0, (estado.current.voo ?? 0) * 3.9 - 1.9)}s`)
  }, [mapa])

  useEffect(() => {
    const ouvir = () => setLugar(lerEndereco())
    addEventListener('popstate', ouvir)
    return () => removeEventListener('popstate', ouvir)
  }, [])
  const ir = useCallback((destino) => {
    history.pushState(null, '', destino ? `#${destino}` : location.pathname)
    setLugar(lerEndereco())
  }, [])
  // A cada mudança de lugar o foco vai para o título novo; na volta de uma região, com teclado, para o nome dela (em Rotulos).
  const lugar = useRef(foco ? null : { mapa, foco })
  useEffect(() => {
    const antes = lugar.current
    if (antes?.mapa === mapa && antes.foco === foco) return
    lugar.current = { mapa, foco }
    estado.current.saiuDe = mapa && !foco && estado.current.teclado ? antes?.foco : null
    if (!document.activeElement?.closest('.viagem')) titulo.current?.focus({ preventScroll: true })
  }, [mapa, foco])

  useEffect(() => {
    const { mouse, giro } = estado.current
    // O dedo some ao soltar; o mouse fica. A cabeça segue o ponteiro até `ate` e depois volta para o visitante.
    const apontar = (e) => {
      if (!e.isPrimary) return
      mouse.x = (e.clientX / innerWidth) * 2 - 1
      mouse.y = 1 - (e.clientY / innerHeight) * 2
      mouse.mexeu = performance.now()
      mouse.ate = Infinity
    }
    const mover = (e) => {
      apontar(e)
      if (giro.preso && e.pointerType === 'mouse') giro.y += e.movementX * 0.009
    }
    const segurar = (e) => { apontar(e); estado.current.teclado = false; if (e.target.closest('canvas')) giro.preso = true }
    const largar = (espera) => { giro.preso = false; mouse.ate = Math.min(mouse.ate, performance.now() + espera) }
    const soltar = (e) => { if (e.pointerType === 'mouse') giro.preso = false; else if (e.isPrimary) largar(1100) }
    const sair = () => largar(350)
    const fora = (e) => { if (!e.relatedTarget && e.pointerType === 'mouse') sair() }
    const tecla = (e) => {
      estado.current.teclado = true
      if (e.key !== 'Escape') return
      const { mapa: m, foco: f } = estado.current
      if (f) ir('mapa')
      else if (m) ir('')
    }
    const rolar = (e) => { if (e.deltaY > 20 && !estado.current.mapa) ir('mapa') }
    const ouvintes = { pointermove: mover, pointerdown: segurar, pointerup: soltar, pointercancel: sair, pointerout: fora, blur: sair, keydown: tecla, wheel: rolar }
    for (const [nome, f] of Object.entries(ouvintes)) addEventListener(nome, f, { passive: true })
    return () => { for (const [nome, f] of Object.entries(ouvintes)) removeEventListener(nome, f) }
  }, [ir])

  const aoCarregar = useCallback(() => setPronto(true), [])
  const aoCair = useCallback(() => setCaiu(true), [])
  if (caiu) return <><Idiomas lingua={lingua} trocar={trocar} rotulo={t.idioma} /><SemCena t={t} /></>
  const indice = regioes.findIndex((p) => p.id === foco)
  const regiao = regioes[indice]
  const vizinho = (n) => regioes[(indice + n + regioes.length) % regioes.length]

  const partir = () => { ir(regioes[0].id); setViagem({ pausada: false }) }
  const seguir = () => ir(regioes[indice + 1]?.id ?? 'mapa')
  const parar = (e) => {
    if (!viagem) return
    e.currentTarget.dataset.livre = 'sim'
    setViagem({ pausada: true })
  }

  const rolarComTeclado = (e) => { if (/^(Arrow(Up|Down)|Page|Home|End| )/.test(e.key)) parar(e) }

  return (
    <main className={`cosmos ${pronto ? 'pronto' : ''} ${pronto || demorou ? 'escrito' : ''}`}>
      <div className="cena"><Rede aoCair={aoCair}><Suspense fallback={null}><Cena areas={t.areas} estado={estado} mapa={mapa} foco={foco} escolher={ir} celular={celular} aoCarregar={aoCarregar} aoCair={aoCair} /></Suspense></Rede></div>
      {!mapa && (
        <section className="abertura">
          <h1 ref={titulo} tabIndex={-1} aria-label="Guilherme Rebouças"><Letras palavra="Guilherme" /> <span><Letras palavra="Rebouças" espera={9} /></span></h1>
          <p className="chamada">{t.chamada}</p>
          <p>{t.apoio}</p>
          <button className="entrar" type="button" onClick={() => ir('mapa')}>{t.entrar}</button>
          <a className="falar" href={LINKS.linkedin}>{t.falar}</a>
        </section>
      )}
      {mapa && !regiao && <h1 ref={titulo} tabIndex={-1} className="oculto">{t.mapa}</h1>}
      {mapa && !regiao && <button className="entrar partir" type="button" onClick={partir}>{t.viagem.iniciar}</button>}
      {viagem && regiao && <Viagem t={t.viagem} area={t.areas[regiao.id]} passo={indice + 1} total={regioes.length} pausada={viagem.pausada} pausar={() => setViagem({ pausada: !viagem.pausada })} proximo={seguir} encerrar={() => ir('mapa')} />}
      {mapa && <button className="voltar" type="button" onClick={() => ir(regiao ? 'mapa' : '')}>{regiao ? t.voltarMapa : t.voltarInicio}</button>}
      {regiao && (
        <article className={`painel ${viagem ? 'viajando' : ''}`} key={regiao.id} onWheel={parar} onPointerDown={parar} onKeyDown={rolarComTeclado} style={{ '--cor': regiao.cor }}>
          <p className="area">{t.areas[regiao.id].regiao}</p>
          <h2 ref={titulo} tabIndex={-1}>{t.areas[regiao.id].titulo}</h2>
          <Conteudo regiao={t.areas[regiao.id]} />
          <nav aria-label={t.outros}>
            <button type="button" onClick={() => ir(vizinho(-1).id)}><span aria-hidden="true">←</span> {t.areas[vizinho(-1).id].nome}</button>
            <button type="button" onClick={() => ir(vizinho(1).id)}>{t.areas[vizinho(1).id].nome} <span aria-hidden="true">→</span></button>
          </nav>
        </article>
      )}
      <p className="carregando" role="status">{pronto ? '' : t.carregando}</p>
      <Idiomas lingua={lingua} trocar={trocar} rotulo={t.idioma} />
    </main>
  )
}
