export const LINKS = {
  linkedin: 'https://www.linkedin.com/in/guilherme-rebou%C3%A7as-3ba519265',
  github: 'https://github.com/guireboko',
  email: 'mailto:guilhermereboucas05@gmail.com',
}

/** Cada área do portfólio é um planeta. `lugar`: [x, y, z] no computador; `celular`: idem, em pé. */
export const planetas = [
  { id: 'sobre', tipo: 0, raio: 0.52, cores: ['#0b3a8f', '#2f8f6b', '#e6f1ff'], lugar: [-3.5, 1.45, 0.4], celular: [-0.95, 2.35, 0] },
  { id: 'experiencia', tipo: 1, raio: 0.68, anel: true, cores: ['#7a2f12', '#f0a04b', '#ffe3b0'], lugar: [3.45, 1.4, 0.2], celular: [1.0, 1.85, 0] },
  { id: 'socialcred', tipo: 2, raio: 0.56, cores: ['#0c0a26', '#3b2a86', '#ffc46b'], lugar: [4.05, -0.25, 0.6], celular: [0.98, -0.75, 0.9] },
  { id: 'projetos', tipo: 3, raio: 0.56, cores: ['#1a0f14', '#5a2230', '#ff7a2f'], lugar: [-4.1, -0.2, 0.6], celular: [-0.98, 0.35, 0.9] },
  { id: 'habilidades', tipo: 4, raio: 0.56, cores: ['#1b0a55', '#8a2be2', '#4de3ff'], lugar: [-2.5, -1.7, 0.9], celular: [-0.95, -1.75, 0.6] },
  { id: 'contato', tipo: 5, raio: 0.46, cores: ['#1d5f8a', '#7cc4e0', '#e8fbff'], lugar: [2.6, -1.65, 0.9], celular: [0.95, -2.2, 0.6] },
]
