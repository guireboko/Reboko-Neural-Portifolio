import { useCallback, useEffect, useRef, useState } from 'react'
import { Cena, Rede } from './cosmos/Cena'
import { planetas } from './data/cosmos'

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
  const id = location.hash.slice(1)
  return { mapa: id !== '', foco: planetas.some((p) => p.id === id) ? id : null }
}

function Conteudo({ planeta }) {
  return (
    <>
      {planeta.texto?.map((t) => <p key={t}>{t}</p>)}
      {planeta.itens && <dl>{planeta.itens.map((i) => <div key={i.nome}><dt>{i.link ? <a href={i.link} target="_blank" rel="noreferrer">{i.nome}</a> : i.nome}</dt><dd>{i.texto}</dd></div>)}</dl>}
      {planeta.links && <p className="contatos">{planeta.links.map((l) => <a key={l.nome} href={l.href}>{l.nome}</a>)}</p>}
    </>
  )
}

function SemCena() {
  return (
    <main className="simples">
      <h1>Guilherme Rebouças</h1>
      <p>Seu navegador não conseguiu abrir a versão 3D, então aqui está tudo em texto.</p>
      {planetas.map((p) => <section key={p.id}><h2>{p.titulo}</h2><Conteudo planeta={p} /></section>)}
    </main>
  )
}

export default function App() {
  const [{ mapa, foco }, setLugar] = useState(lerEndereco)
  const [pronto, setPronto] = useState(false)
  const [caiu, setCaiu] = useState(!temWebgl)
  const celular = usarMidia('(max-width: 760px), (max-aspect-ratio: 4/5)')
  const calmo = usarMidia('(prefers-reduced-motion: reduce)')
  const titulo = useRef(null)
  const estado = useRef({ mapa: false, foco: null, calmo: false, mouse: { x: 0, y: 0, ativo: false }, giro: { y: 0, preso: false } })
  useEffect(() => { Object.assign(estado.current, { mapa, foco, calmo }) }, [mapa, foco, calmo])

  useEffect(() => {
    const ouvir = () => setLugar(lerEndereco())
    addEventListener('popstate', ouvir)
    return () => removeEventListener('popstate', ouvir)
  }, [])
  const ir = useCallback((destino) => {
    history.pushState(null, '', destino ? `#${destino}` : location.pathname)
    setLugar(lerEndereco())
  }, [])
  useEffect(() => { if (foco) titulo.current?.focus({ preventScroll: true }) }, [foco])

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
  if (caiu) return <SemCena />
  const indice = planetas.findIndex((p) => p.id === foco)
  const planeta = planetas[indice]
  const vizinho = (n) => planetas[(indice + n + planetas.length) % planetas.length]

  return (
    <main className={`cosmos ${pronto ? 'pronto' : ''}`}>
      <div className="cena"><Rede aoCair={aoCair}><Cena estado={estado} mapa={mapa} foco={foco} escolher={ir} celular={celular} aoCarregar={aoCarregar} aoCair={aoCair} /></Rede></div>
      {!mapa && (
        <section className="abertura">
          <h1>Guilherme <span>Rebouças</span></h1>
          <p>Desenvolvedor em São Paulo. Trabalho com segurança da informação e crio coisas para a web com IA.</p>
          <button className="entrar" type="button" onClick={() => ir('mapa')}>Entrar na minha mente</button>
        </section>
      )}
      {mapa && !planeta && <h1 className="oculto">Planetas do portfólio de Guilherme Rebouças</h1>}
      {mapa && <button className="voltar" type="button" onClick={() => ir(planeta ? 'mapa' : '')}>{planeta ? 'Ver todos os planetas' : 'Voltar ao início'}</button>}
      {planeta && (
        <article className="painel" key={planeta.id} style={{ '--cor': planeta.cores[2] }}>
          <h2 ref={titulo} tabIndex={-1}>{planeta.titulo}</h2>
          <Conteudo planeta={planeta} />
          <nav aria-label="Outros planetas">
            <button type="button" onClick={() => ir(vizinho(-1).id)}><span aria-hidden="true">←</span> {vizinho(-1).nome}</button>
            <button type="button" onClick={() => ir(vizinho(1).id)}>{vizinho(1).nome} <span aria-hidden="true">→</span></button>
          </nav>
        </article>
      )}
      <p className="carregando" role="status">{pronto ? '' : 'Juntando estrelas…'}</p>
    </main>
  )
}
