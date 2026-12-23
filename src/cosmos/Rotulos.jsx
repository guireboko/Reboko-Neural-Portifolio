import { useImperativeHandle, useRef } from 'react'
import { regioes } from '../data/cosmos'
import { altura } from './caminho'

/** Os nomes das regiões, ligados a elas por uma linha fina. Ficam parados; só a ponta no cérebro acompanha. */
export function Rotulos({ ref, areas, estado, visivel, perto, setPerto, escolher, celular }) {
  const raiz = useRef(null)
  const botoes = useRef([])
  const linhas = useRef([])
  const pontas = useRef([])
  const mostrou = useRef(false)
  const medidas = useRef([])
  useImperativeHandle(ref, () => ({
    esconder() { if (mostrou.current) { mostrou.current = false; raiz.current.dataset.aceso = 'nao' } },
    colocar({ width: w, height: h }, longe, aceso, projetar) {
      if (!raiz.current) { mostrou.current = false; return }
      if (aceso !== mostrou.current) { mostrou.current = aceso; raiz.current.dataset.aceso = aceso ? 'sim' : 'nao' }
      if (!aceso) return
      const porUnidade = h / altura(longe)
      const [cx, cy] = [w / 2, h / 2]
      regioes.forEach(({ rotulo: r, id }, i) => {
        const b = botoes.current[i]
        if (!b) return
        const p = projetar(i)
        const [px, py] = [(p.x * 0.5 + 0.5) * w, (0.5 - p.y * 0.5) * h]
        const m = (medidas.current[i] ??= {})
        if (m.w !== w || m.h !== h || m.texto !== b.textContent) Object.assign(m, { w, h, texto: b.textContent, largo: b.offsetWidth, alto: b.offsetHeight })
        let [x, y, d] = [0, 0, '']
        if (celular) {
          // Em pé: três nomes acima do cérebro e três abaixo, o do meio um degrau mais longe.
          x = Math.min(w - m.largo - 10, Math.max(10, r.x === 0 ? cx - m.largo / 2 : r.x < 0 ? 10 : w - m.largo - 10))
          const beira = r.linha < 0 ? cy - 1.42 * porUnidade - 34 : cy + 1.34 * porUnidade + 34
          y = beira + r.linha * (r.x === 0 ? 50 : 0) - m.alto / 2
          // Em tela baixa os nomes se apertam para não encostar nos botões nem uns nos outros.
          y = r.linha > 0 ? Math.min(y, h * 0.95 - 56 - m.alto - (r.x === 0 ? 0 : m.alto + 1)) : Math.max(y, 68)
          const [bx, by] = [r.x === 0 ? cx : r.x < 0 ? x + m.largo * 0.55 : x + m.largo * 0.45, r.linha < 0 ? y + m.alto - 6 : y + 6]
          d = `M${px.toFixed(1)} ${py.toFixed(1)}L${bx.toFixed(1)} ${(by + (py - by) * 0.42).toFixed(1)}V${by.toFixed(1)}`
        } else {
          const coluna = Math.min(1.45 * porUnidade + 0.06 * w, w / 2 - m.largo - 20)
          x = r.lado < 0 ? cx - coluna - m.largo : cx + coluna
          y = cy + r.y * Math.min(h, 1.35 * porUnidade * 2) - m.alto / 2
          const [bx, by] = [r.lado < 0 ? x + m.largo + 4 : x - 4, y + m.alto / 2]
          const dobra = bx - r.lado * Math.min(46, Math.abs(px - bx) * 0.35)
          d = `M${px.toFixed(1)} ${py.toFixed(1)}L${dobra.toFixed(1)} ${by.toFixed(1)}H${bx.toFixed(1)}`
        }
        b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`
        linhas.current[i].setAttribute('d', d)
        pontas.current[i].setAttribute('transform', `translate(${px.toFixed(1)} ${py.toFixed(1)})`)
        if (estado.current.saiuDe === id) {
          estado.current.saiuDe = null
          b.focus({ preventScroll: true })
        }
      })
    },
  }), [celular, estado])
  if (!visivel) return null
  const sai = (id) => () => setPerto((x) => (x === id ? null : x))
  return (
    <div className="rotulos" ref={raiz} data-aceso="nao">
      <svg aria-hidden="true">
        {regioes.map((r, i) => (
          <g key={r.id} style={{ '--cor': r.cor, '--i': i }} data-perto={perto === r.id}>
            <path ref={(e) => { linhas.current[i] = e }} pathLength="1" />
            <g ref={(e) => { pontas.current[i] = e }}><circle className="anel" r="9" /><circle r="2.6" /></g>
          </g>
        ))}
      </svg>
      {regioes.map((r, i) => (
        <button key={r.id} ref={(e) => { botoes.current[i] = e }} className="rotulo" type="button" style={{ '--cor': r.cor, '--i': i, textAlign: r.rotulo.lado < 0 ? 'right' : 'left' }} data-perto={perto === r.id}
          onClick={() => escolher(r.id)} onFocus={() => setPerto(r.id)} onBlur={sai(r.id)} onPointerEnter={(e) => { if (e.pointerType !== 'touch') setPerto(r.id) }} onPointerLeave={sai(r.id)}>
          <b>{areas[r.id].nome}</b> <small>{areas[r.id].regiao}</small>
        </button>
      ))}
    </div>
  )
}
