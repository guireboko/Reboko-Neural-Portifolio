import { useCallback, useEffect, useRef, useState } from 'react'
import { Cena, Rede } from './cosmos/Cena'
import { LINKS, planetas } from './data/cosmos'
import { textos } from './data/textos'

const temWebgl = (() => {
  try { return Boolean(document.createElement('canvas').getContext('webgl2')) } catch { return false }
})()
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
  return { mapa: id !== '', foco: planetas.some((p) => p.id === id) ? id : null }
}

/** O nome sobe letra por letra; quem usa leitor de tela ouve a palavra inteira. */
function Letras({ palavra, espera = 0 }) {
  return <b className="letras" aria-hidden="true">{[...palavra].map((l, i) => <i key={i} style={{ '--n': i + espera }}>{l}</i>)}</b>
}

function Conteudo({ planeta }) {
  return (
    <>
      {planeta.texto?.map((t) => <p key={t}>{t}</p>)}
      {planeta.itens && <dl>{planeta.itens.map((i, n) => <div key={i.nome} style={{ '--i': n }}><dt>{i.link ? <a href={i.link} target="_blank" rel="noreferrer">{i.nome}</a> : i.nome}</dt>{i.nota && <dd className="nota">{i.nota}</dd>}<dd>{i.texto}</dd></div>)}</dl>}
      {planeta.fim && <p className="fim">{planeta.fim}</p>}
      {planeta.links && <p className="contatos">{planeta.links.map((l) => <a key={l.nome} href={l.href}>{l.nome}</a>)}</p>}
    </>
  )
}

/** Tempo de leitura de cada planeta, em segundos. */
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

function SemCena({ t }) {
  return (
    <main className="simples">
      <h1>Guilherme Rebouças</h1>
      <p>{t.sem3d}</p>
      {planetas.map((p) => <section key={p.id}><h2>{t.areas[p.id].titulo}</h2><Conteudo planeta={t.areas[p.id]} /></section>)}
    </main>
  )
}

export default function App() {
  const [{ mapa, foco }, setLugar] = useState(lerEndereco)
  const [lingua, setLingua] = useState(() => { const salva = localStorage.getItem('lingua'); return textos[salva] ? salva : navigator.language.startsWith('pt') ? 'pt' : 'en' })
  const t = textos[lingua]
  useEffect(() => { document.documentElement.lang = lingua === 'pt' ? 'pt-BR' : 'en' }, [lingua])
  const trocar = (id) => { localStorage.setItem('lingua', id); setLingua(id) }
  const [pronto, setPronto] = useState(false)
  const [caiu, setCaiu] = useState(!temWebgl)
  const celular = usarMidia('(max-width: 760px), (max-aspect-ratio: 4/5)')
  const calmo = usarMidia('(prefers-reduced-motion: reduce)')
  const titulo = useRef(null)
  const [viagem, setViagem] = useState(null)
  const estado = useRef({ mapa: false, foco: null, viagem: false, calmo: false, mouse: { x: 0, y: 0, ativo: false }, giro: { y: 0, preso: false } })
  useEffect(() => { Object.assign(estado.current, { mapa, foco, calmo, viagem: Boolean(viagem) }) }, [mapa, foco, calmo, viagem])
  // Voltar ao mapa por qualquer caminho encerra a viagem.
  if (viagem && !foco) setViagem(null)

  useEffect(() => {
    const ouvir = () => setLugar(lerEndereco())
    addEventListener('popstate', ouvir)
    return () => removeEventListener('popstate', ouvir)
  }, [])
  const ir = useCallback((destino) => {
    history.pushState(null, '', destino ? `#${destino}` : location.pathname)
    setLugar(lerEndereco())
  }, [])
  useEffect(() => { if (foco && !document.activeElement?.closest('.viagem')) titulo.current?.focus({ preventScroll: true }) }, [foco])

  useEffect(() => {
    const { mouse, giro } = estado.current
    const mover = (e) => {
      mouse.x = (e.clientX / innerWidth) * 2 - 1
      mouse.y = 1 - (e.clientY / innerHeight) * 2
      mouse.ativo = true
      if (giro.preso) giro.y += e.movementX * 0.009
    }
    const segurar = (e) => { if (e.target.closest('canvas')) giro.preso = true }
    const soltar = () => { giro.preso = false }
    const sair = () => { mouse.ativo = false; giro.preso = false }
    const tecla = (e) => {
      if (e.key !== 'Escape') return
      const { mapa: m, foco: f } = estado.current
      if (f) ir('mapa')
      else if (m) ir('')
    }
    const rolar = (e) => { if (e.deltaY > 20 && !estado.current.mapa) ir('mapa') }
    const ouvintes = { pointermove: mover, pointerdown: segurar, pointerup: soltar, pointercancel: sair, blur: sair, keydown: tecla, wheel: rolar }
    for (const [nome, f] of Object.entries(ouvintes)) addEventListener(nome, f, { passive: true })
    return () => { for (const [nome, f] of Object.entries(ouvintes)) removeEventListener(nome, f) }
  }, [ir])

  const aoCarregar = useCallback(() => setPronto(true), [])
  const aoCair = useCallback(() => setCaiu(true), [])
  if (caiu) return <><Idiomas lingua={lingua} trocar={trocar} rotulo={t.idioma} /><SemCena t={t} /></>
  const indice = planetas.findIndex((p) => p.id === foco)
  const planeta = planetas[indice]
  const vizinho = (n) => planetas[(indice + n + planetas.length) % planetas.length]

  const partir = () => { ir(planetas[0].id); setViagem({ pausada: false }) }
  const seguir = () => ir(planetas[indice + 1]?.id ?? 'mapa')
  const parar = (e) => {
    if (!viagem) return
    e.currentTarget.dataset.livre = 'sim'
    setViagem({ pausada: true })
  }

  return (
    <main className={`cosmos ${pronto ? 'pronto' : ''}`}>
      <div className="cena"><Rede aoCair={aoCair}><Cena nomes={planetas.map((p) => t.areas[p.id].nome)} estado={estado} mapa={mapa} foco={foco} escolher={ir} celular={celular} aoCarregar={aoCarregar} aoCair={aoCair} /></Rede></div>
      {!mapa && (
        <section className="abertura">
          <h1 aria-label="Guilherme Rebouças"><Letras palavra="Guilherme" /> <span><Letras palavra="Rebouças" espera={9} /></span></h1>
          <p className="chamada">{t.chamada}</p>
          <p>{t.apoio}</p>
          <button className="entrar" type="button" onClick={() => ir('mapa')}>{t.entrar}</button>
          <a className="falar" href={LINKS.linkedin}>{t.falar}</a>
        </section>
      )}
      {mapa && !planeta && <h1 className="oculto">{t.mapa}</h1>}
      {mapa && !planeta && <button className="entrar partir" type="button" onClick={partir}>{t.viagem.iniciar}</button>}
      {viagem && planeta && <Viagem t={t.viagem} area={t.areas[planeta.id]} passo={indice + 1} total={planetas.length} pausada={viagem.pausada} pausar={() => setViagem({ pausada: !viagem.pausada })} proximo={seguir} encerrar={() => ir('mapa')} />}
      {mapa && <button className="voltar" type="button" onClick={() => ir(planeta ? 'mapa' : '')}>{planeta ? t.voltarMapa : t.voltarInicio}</button>}
      {planeta && (
        <article className={`painel ${viagem ? 'viajando' : ''}`} key={planeta.id} onWheel={parar} onPointerDown={parar} style={{ '--cor': planeta.cores[2] }}>
          <h2 ref={titulo} tabIndex={-1}>{t.areas[planeta.id].titulo}</h2>
          <Conteudo planeta={t.areas[planeta.id]} />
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
