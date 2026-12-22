import { LINKS } from './cosmos'

const G = LINKS.github
const Q = 'https://guireboko.github.io/quintal/'
export const textos = {
  pt: {
    chamada: 'Construo sistemas de ponta a ponta e cuido de quem tem acesso a eles.',
    apoio: 'Desenvolvedor na SAE e Analista de Segurança da Informação na Stefanini, em São Paulo.',
    entrar: 'Entrar na minha mente', falar: 'Falar comigo',
    voltarInicio: 'Voltar ao início', voltarMapa: 'Ver todos os planetas', mapa: 'Planetas do portfólio de Guilherme Rebouças', outros: 'Outros planetas',
    carregando: 'Montando o Guilherme…', sem3d: 'Seu navegador não abriu a versão 3D, então aqui está tudo em texto.', idioma: 'Idioma',
    viagem: { iniciar: 'Iniciar viagem', nome: 'Viagem pelos planetas', passo: (n, total, nome) => `${n} de ${total}: ${nome}`, pausar: 'Pausar', continuar: 'Continuar', proximo: 'Próximo', encerrar: 'Encerrar' },
    areas: {
      sobre: { nome: 'Sobre', titulo: 'Eu sou o Guilherme', texto: [
        'Tenho 21 anos, moro em São Paulo e sou formado em Análise e Desenvolvimento de Sistemas pela SPTech.',
        'Trabalho em duas frentes. Na SAE, desenvolvo produtos completos, da ideia ao sistema funcionando. Na Stefanini, cuido de identidades e acessos: quem pode entrar em quê, e por quê.',
        'Uma frente ajuda a outra. A segurança me ensinou a entender a regra antes de mexer no sistema, e o desenvolvimento me fez pensar em quem vai usar.',
        'Quero crescer em nuvem e dados. Falo português e inglês.'] },
      experiencia: { nome: 'Experiência', titulo: 'Onde eu trabalho', itens: [
        { nome: 'Desenvolvimento de sistemas', nota: 'SAE, atual', texto: 'Cuido de projetos inteiros: definição do que o sistema precisa fazer, telas, serviços, banco de dados, testes e documentação. Sou responsável pela SocialCred e por serviços de carteira digital, pagamentos, cadastro e busca em documentos jurídicos. Também desenvolvo serviços de IA para texto, imagem e áudio.' },
        { nome: 'Analista de Segurança da Informação Jr.', nota: 'Stefanini, desde 2026', texto: 'Gestão de identidades e acessos em ambiente corporativo: criação e encerramento de contas, grupos, permissões e governança, com Active Directory, Microsoft 365 e SAP. Contato com equipes da América Latina.' },
        { nome: 'Estagiário em serviços de TI', nota: 'Stefanini, 2025 a 2026', texto: 'Atendimento de chamados com prazo acordado, ServiceNow e documentação de processos. Fui efetivado depois de um ano e meio.' },
        { nome: 'Análise e Desenvolvimento de Sistemas', nota: 'SPTech, concluído em 2026', texto: 'Projeto final em grupo para uma floricultura de verdade.' }] },
      socialcred: { nome: 'SocialCred', titulo: 'SocialCred', texto: [
        'Plataforma de créditos sociais da SAE. A pessoa recebe, guarda, troca e usa créditos; a empresa parceira recebe esses créditos e acompanha tudo. Sou o responsável pelo projeto.'], itens: [
        { nome: 'Três públicos, um só login', texto: 'Cliente, empresa parceira e equipe da SAE usam o mesmo sistema, e cada cargo vê só o que pode usar.' },
        { nome: 'Carteira digital', texto: 'Saldo, extrato, transferência, compra, venda e câmbio entre moedas e créditos, alguns deles ligados a blockchain.' },
        { nome: 'Painéis para decidir', texto: 'Cada público tem sua análise: quanto recebeu, gastou e guardou, e como o sistema está funcionando.' },
        { nome: 'Vários serviços trabalhando juntos', texto: 'Carteira, pagamentos, cadastro, acesso e suporte são serviços separados. A SocialCred conversa com todos e entrega uma tela só.' },
        { nome: 'Como é feita', texto: 'React no navegador, Rust no servidor, PostgreSQL, Redis, Kafka e Docker, com testes automáticos no servidor e nas telas.' }], fim: 'O código é privado, mas conto mais em uma conversa.' },
      projetos: { nome: 'Projetos', titulo: 'O que eu já construí', itens: [
        { nome: 'Carteira digital e pagamentos', nota: 'SAE', texto: 'Dois serviços: um guarda saldos e cada movimentação; o outro cuida de PIX, boleto e cartão. Rust, PostgreSQL e Kafka.' },
        { nome: 'IA para texto, imagem e áudio', nota: 'SAE', texto: 'Serviços que conversam com contexto, leem documentos por foto e transcrevem áudio, conferindo o resultado antes de passar adiante.' },
        { nome: 'Busca em documentos jurídicos', nota: 'SAE', texto: 'Encontra leis e casos parecidos mesmo quando a pergunta vem em linguagem do dia a dia. Rust, Python e busca por significado.' },
        { nome: 'Cadastro de pessoas e empresas', nota: 'SAE', texto: 'Um serviço único de cadastro, com os vínculos entre pessoas e empresas, usado pela SocialCred.' },
        { nome: 'Oito ferramentas de código aberto', nota: 'Projeto próprio', texto: 'Acessibilidade, testes, revisão de código e PostgreSQL, publicadas com testes automáticos no Linux e no Windows.', link: G },
        { nome: 'thIAgo', nota: 'Projeto próprio', texto: 'Assistente que responde dúvidas de gestão de acessos consultando documentos e mostrando as fontes. FastAPI e React.' },
        { nome: 'Rosa & Cia Digital', nota: 'SPTech, em grupo', texto: 'Loja, gestão, pagamentos, painéis, aplicativo e IA para uma floricultura real.' },
        { nome: 'Reboko Yupoo API', nota: 'Freelancer', texto: 'Catálogo ligado aos álbuns de fornecedores.' },
        { nome: 'Quintal', nota: 'Projeto próprio', texto: 'Um passeio interativo onde cada ferramenta vira uma brincadeira.', link: Q }] },
      habilidades: { nome: 'Habilidades', titulo: 'Com o que eu trabalho', itens: [
        { nome: 'Servidor e dados', texto: 'Rust, Python, FastAPI, Java, Node.js, APIs REST, PostgreSQL, Redis e Kafka.' },
        { nome: 'Interface', texto: 'React, TypeScript, JavaScript e Three.js, a base deste site.' },
        { nome: 'IA aplicada', texto: 'Modelos de linguagem, busca em documentos (RAG), leitura de imagem e transcrição de áudio. Também desenvolvo com agentes de IA, sempre com especificação e testes.' },
        { nome: 'Nuvem e infraestrutura', texto: 'Docker, Linux e Terraform, com ambientes preparados para AWS e Google Cloud.' },
        { nome: 'Segurança e acessos', texto: 'IAM, Active Directory, Microsoft 365, SAP e ServiceNow.' },
        { nome: 'Produto e documentação', texto: 'Requisitos, desenho de APIs e de banco de dados e manuais de operação.' }] },
      contato: { nome: 'Contato', titulo: 'Vamos conversar?', texto: ['Procura alguém que entende de segurança e também constrói o sistema inteiro? Me chame.'], links: [{ nome: 'LinkedIn', href: LINKS.linkedin }, { nome: 'E-mail', href: LINKS.email }, { nome: 'GitHub', href: G }] },
    },
  },
  en: {
    chamada: 'I build systems end to end and look after who can access them.',
    apoio: 'Developer at SAE and Information Security Analyst at Stefanini, in São Paulo, Brazil.',
    entrar: 'Step into my mind', falar: 'Get in touch',
    voltarInicio: 'Back to start', voltarMapa: 'See all planets', mapa: "Planets of Guilherme Rebouças's portfolio", outros: 'Other planets',
    carregando: 'Putting Guilherme together…', sem3d: "Your browser couldn't open the 3D version, so here is everything as text.", idioma: 'Language',
    viagem: { iniciar: 'Start the journey', nome: 'Journey through the planets', passo: (n, total, nome) => `${n} of ${total}: ${nome}`, pausar: 'Pause', continuar: 'Resume', proximo: 'Next', encerrar: 'End' },
    areas: {
      sobre: { nome: 'About', titulo: "I'm Guilherme", texto: [
        "I'm 21, live in São Paulo and have a degree in Systems Analysis and Development from SPTech.",
        'I work on two fronts. At SAE, I develop complete products, from the idea to a working system. At Stefanini, I look after identities and access: who can get into what, and why.',
        'Each one helps the other. Security taught me to understand the rule before touching the system, and development made me think about the people who will use it.',
        'I want to grow in cloud and data. I speak Portuguese and English.'] },
      experiencia: { nome: 'Experience', titulo: 'Where I work', itens: [
        { nome: 'Systems development', nota: 'SAE, current', texto: 'I take care of whole projects: defining what the system must do, screens, services, database, tests and documentation. I am responsible for SocialCred and for the digital wallet, payments, registration and legal document search services. I also develop AI services for text, image and audio.' },
        { nome: 'Junior Information Security Analyst', nota: 'Stefanini, since 2026', texto: 'Identity and access management in a corporate environment: opening and closing accounts, groups, permissions and governance, with Active Directory, Microsoft 365 and SAP. Contact with teams across Latin America.' },
        { nome: 'IT services intern', nota: 'Stefanini, 2025 to 2026', texto: 'Ticket support with agreed deadlines, ServiceNow and process documentation. Hired full time after a year and a half.' },
        { nome: 'Systems Analysis and Development', nota: 'SPTech, completed in 2026', texto: 'Group capstone project for a real flower shop.' }] },
      socialcred: { nome: 'SocialCred', titulo: 'SocialCred', texto: [
        "SAE's social credits platform. People receive, keep, exchange and use credits; partner companies accept those credits and follow everything. I am responsible for the project."], itens: [
        { nome: 'Three audiences, one login', texto: 'Customers, partner companies and the SAE team use the same system, and each role sees only what it can use.' },
        { nome: 'Digital wallet', texto: 'Balance, statement, transfers, buying, selling and exchange between currencies and credits, some of them linked to blockchain.' },
        { nome: 'Dashboards for decisions', texto: 'Each audience has its own analysis: how much came in, was spent and was saved, and how the system is running.' },
        { nome: 'Many services working together', texto: 'Wallet, payments, registration, access and support are separate services. SocialCred talks to all of them and delivers a single screen.' },
        { nome: 'How it is built', texto: 'React in the browser, Rust on the server, PostgreSQL, Redis, Kafka and Docker, with automated tests on both the server and the screens.' }], fim: 'The code is private, but I can tell you more in a conversation.' },
      projetos: { nome: 'Projects', titulo: "What I've built", itens: [
        { nome: 'Digital wallet and payments', nota: 'SAE', texto: 'Two services: one keeps balances and every transaction; the other handles PIX, bank slips and cards. Rust, PostgreSQL and Kafka.' },
        { nome: 'AI for text, image and audio', nota: 'SAE', texto: 'Services that hold a conversation in context, read documents from photos and transcribe audio, checking the result before passing it on.' },
        { nome: 'Legal document search', nota: 'SAE', texto: 'Finds laws and similar cases even when the question comes in everyday language. Rust, Python and search by meaning.' },
        { nome: 'People and company registry', nota: 'SAE', texto: 'A single registration service, with the links between people and companies, used by SocialCred.' },
        { nome: 'Eight open source tools', nota: 'Own project', texto: 'Accessibility, testing, code review and PostgreSQL, published with automated tests on Linux and Windows.', link: G },
        { nome: 'thIAgo', nota: 'Own project', texto: 'An assistant that answers access management questions by searching documents and showing its sources. FastAPI and React.' },
        { nome: 'Rosa & Cia Digital', nota: 'SPTech, group project', texto: 'Store, management, payments, dashboards, mobile app and AI for a real flower shop.' },
        { nome: 'Reboko Yupoo API', nota: 'Freelance', texto: "A catalog connected to suppliers' albums." },
        { nome: 'Quintal', nota: 'Own project', texto: 'An interactive stroll where each tool becomes something to play with.', link: Q }] },
      habilidades: { nome: 'Skills', titulo: 'What I work with', itens: [
        { nome: 'Back end and data', texto: 'Rust, Python, FastAPI, Java, Node.js, REST APIs, PostgreSQL, Redis and Kafka.' },
        { nome: 'Front end', texto: 'React, TypeScript, JavaScript and Three.js, which this site is built on.' },
        { nome: 'Applied AI', texto: 'Language models, document search (RAG), image reading and audio transcription. I also develop with AI agents, always with specifications and tests.' },
        { nome: 'Cloud and infrastructure', texto: 'Docker, Linux and Terraform, with environments prepared for AWS and Google Cloud.' },
        { nome: 'Security and access', texto: 'IAM, Active Directory, Microsoft 365, SAP and ServiceNow.' },
        { nome: 'Product and documentation', texto: 'Requirements, API and database design, and operation manuals.' }] },
      contato: { nome: 'Contact', titulo: "Let's talk?", texto: ['Looking for someone who understands security and also builds the whole system? Reach out.'], links: [{ nome: 'LinkedIn', href: LINKS.linkedin }, { nome: 'Email', href: LINKS.email }, { nome: 'GitHub', href: G }] },
    },
  },
}
