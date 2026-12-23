export const LINKS = {
  linkedin: 'https://www.linkedin.com/in/guilherme-rebou%C3%A7as-3ba519265',
  github: 'https://github.com/guireboko',
  email: 'mailto:guilhermereboucas05@gmail.com',
}

/**
 * Cada área do portfólio é uma região do cérebro, visto de frente: x negativo é a esquerda de quem olha
 * (o hemisfério direito). `ponto` é onde a região fica; `rotulo` é a coluna e a altura do nome no computador
 * e a linha e a posição no celular.
 */
export const regioes = [
  { id: 'sobre', cor: '#f2b84b', parte: 'direito', ponto: [-0.24, 0.5, 1.45], raio: 0.42, rotulo: { lado: -1, y: -0.02, linha: -1, x: 0 } },
  { id: 'experiencia', cor: '#8fcfa6', parte: 'direito', ponto: [-1.12, -0.62, 0.95], raio: 0.42, rotulo: { lado: -1, y: 0.27, linha: 1, x: -1 } },
  { id: 'socialcred', cor: '#f39a8f', parte: 'esquerdo', ponto: [0.42, -0.2, 1.5], raio: 0.36, rotulo: { lado: 1, y: 0.27, linha: 1, x: 0 } },
  { id: 'projetos', cor: '#ff7d4d', parte: 'direito', ponto: [-0.82, 0.6, 1.2], raio: 0.42, rotulo: { lado: -1, y: -0.31, linha: -1, x: -1 } },
  { id: 'habilidades', cor: '#83c5e0', parte: 'esquerdo', ponto: [0.64, 1, 0.7], raio: 0.42, rotulo: { lado: 1, y: -0.31, linha: -1, x: 1 } },
  { id: 'contato', cor: '#e9dfb4', parte: 'esquerdo', ponto: [1.08, 0.02, 1.05], raio: 0.38, rotulo: { lado: 1, y: -0.02, linha: 1, x: 1 } },
]
