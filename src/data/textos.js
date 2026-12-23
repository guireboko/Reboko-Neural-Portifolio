import { LINKS } from './cosmos'

const G = LINKS.github
const Q = 'https://guireboko.github.io/quintal/'
export const textos = {
  pt: {
    chamada: 'Construo sistemas de ponta a ponta e trabalho com gestão de acessos.',
    apoio: 'Desenvolvedor na SAE, Analista de Segurança da Informação Jr. na Stefanini e autor de catorze ferramentas de código aberto.',
    entrar: 'Entrar na minha mente', falar: 'Falar comigo',
    voltarInicio: 'Voltar ao início', voltarMapa: 'Ver o cérebro inteiro', mapa: 'Regiões da mente de Guilherme Rebouças', outros: 'Outras regiões',
    carregando: 'Montando o Guilherme…', sem3d: 'Seu navegador não abriu a versão 3D, então aqui está tudo em texto.', idioma: 'Idioma',
    viagem: { iniciar: 'Iniciar viagem', nome: 'Viagem pelas regiões da mente', passo: (n, total, nome) => `${n} de ${total}: ${nome}`, pausar: 'Pausar', continuar: 'Continuar', proximo: 'Próximo', encerrar: 'Encerrar' },
    areas: {
      sobre: { nome: 'Sobre', regiao: 'Pré-frontal medial, pensar em si', regiao: 'Pré-frontal medial, pensar em si', titulo: 'Eu sou o Guilherme', texto: [
        'Moro em São Paulo e sou formado em Análise e Desenvolvimento de Sistemas pela SPTech.',
        'Trabalho em duas frentes. Na SAE, desenvolvo produtos completos, da ideia ao sistema funcionando. Na Stefanini, cuido de identidades e acessos: quem pode entrar em quê, e por quê.',
        'A segurança me ensinou a entender a regra antes de mexer no sistema. O desenvolvimento me fez pensar em quem vai usar.',
        'Quero crescer em nuvem e dados. Falo português e inglês.'] },
      experiencia: { nome: 'Experiência', regiao: 'Lobo temporal, memória', regiao: 'Lobo temporal, memória', titulo: 'Trabalho e formação', itens: [
        { nome: 'Desenvolvimento de sistemas', nota: 'SAE, atual', texto: 'Cuido de projetos inteiros: definição do que o sistema precisa fazer, telas, serviços, banco de dados, testes e documentação. Sou responsável pela SocialCred e por serviços de carteira digital, pagamentos, cadastro e busca em documentos jurídicos. Também desenvolvo serviços de IA para texto, imagem e áudio.' },
        { nome: 'Analista de Segurança da Informação Jr.', nota: 'Stefanini, desde 2026', texto: 'Gestão de identidades e acessos em ambiente corporativo: criação e encerramento de contas, grupos, permissões e governança, com Active Directory, Microsoft 365 e SAP. Falo com equipes de toda a América Latina.' },
        { nome: 'Estagiário em serviços de TI', nota: 'Stefanini, 2025 a 2026', texto: 'Atendimento de chamados com SLA, ServiceNow e documentação de processos. Fui efetivado depois de um ano e meio.' },
        { nome: 'Análise e Desenvolvimento de Sistemas', nota: 'SPTech, concluído em 2026', texto: 'Projeto final em grupo para uma floricultura de verdade.' }] },
      socialcred: { nome: 'SocialCred', regiao: 'Orbitofrontal, valor das coisas', titulo: 'SocialCred', texto: [
        'Plataforma de créditos sociais da SAE. A pessoa recebe, guarda, troca e usa créditos; a empresa parceira aceita esses créditos e acompanha o que recebeu.'], itens: [
        { nome: 'Minha parte', texto: 'Sou o responsável pelo projeto: definição do que o sistema precisa fazer, telas, serviços, banco de dados, testes e documentação.' },
        { nome: 'Três públicos, um só login', texto: 'Cliente, empresa parceira e equipe da SAE usam o mesmo sistema, e cada cargo vê só o que pode usar.' },
        { nome: 'Carteira digital', texto: 'Saldo, extrato, transferência, compra, venda e câmbio entre moedas e créditos, alguns deles ligados a blockchain.' },
        { nome: 'Painéis para decidir', texto: 'Cada público tem sua análise: quanto recebeu, gastou e guardou, e como o sistema está funcionando.' },
        { nome: 'Vários serviços trabalhando juntos', texto: 'Carteira, pagamentos, cadastro, acesso e suporte são serviços separados. A SocialCred conversa com todos e entrega uma tela só.' },
        { nome: 'Como é feita', texto: 'React no navegador, Rust no servidor, PostgreSQL, Redis, Kafka e Docker, com testes automáticos no servidor e nas telas.' }], fim: 'O código é privado, mas conto mais em uma conversa.' },
      projetos: { nome: 'Projetos', regiao: 'Pré-frontal lateral, planejamento', titulo: 'O que eu já construí', itens: [
        { nome: 'Cadê a Vaga', nota: 'Projeto pessoal, no ar', texto: 'Você manda uma foto, PDF ou Word do currículo e vê as vagas que combinam com você. A leitura é feita no seu aparelho, e o currículo não sai dele.', link: 'https://cade-a-vaga.vercel.app' },
        { nome: 'Opa, Mudou!', nota: 'Projeto pessoal, extensão do Chrome', texto: 'Vigia uma página ou só um trecho dela e avisa, com som, quando algo muda. Feita para quem acompanha filas e painéis. Ainda não está na loja do Chrome.' },
        { nome: 'ensaio-geral', nota: 'Código aberto', texto: 'Ensaia migrações de PostgreSQL em memória, com linhas nas tabelas, antes de irem para produção. Já rodei com as migrações de seis projetos abertos, entre eles Coder, Lemmy e Mattermost.', link: `${G}/ensaio-geral` },
        { nome: 'cabo-de-guerra', nota: 'Código aberto', texto: 'Mostra no navegador o que o PostgreSQL faz quando duas ou três transações rodam ao mesmo tempo. Comparei o resultado com o PostgreSQL de verdade, da versão 16 à 19.', link: 'https://guireboko.github.io/cabo-de-guerra/' },
        { nome: 'jabuti', nota: 'Código aberto', texto: 'Mostra o que entrou de carona em um pull request, além da mudança principal.', link: `${G}/jabuti` },
        { nome: 'afobado', nota: 'Código aberto', texto: 'Repete uma interação com as respostas do servidor em outra ordem e mostra quando a tela termina errada.', link: `${G}/afobado` },
        { nome: 'Mais dez ferramentas', nota: 'Código aberto', texto: 'Acessibilidade, botão Voltar, textos que não cabem na tela, abas abertas durante um deploy, testes que falham em certas datas, mudanças em JSON Schema e mais. As catorze têm testes no Linux e no Windows, foram feitas com ajuda de IA e ainda são novas.', link: G },
        { nome: 'Carteira digital e pagamentos', nota: 'SAE', texto: 'Dois serviços: um guarda saldos e cada movimentação; o outro cuida de Pix, boleto e cartão. Rust, PostgreSQL e Kafka.' },
        { nome: 'IA para texto, imagem e áudio', nota: 'SAE', texto: 'Serviços que conversam com contexto, leem documentos por foto e transcrevem áudio, conferindo o resultado antes de passar adiante.' },
        { nome: 'Busca em documentos jurídicos', nota: 'SAE', texto: 'Encontra leis e casos parecidos mesmo quando a pergunta vem em linguagem do dia a dia. Rust, Python e busca semântica.' },
        { nome: 'Cadastro de pessoas e empresas', nota: 'SAE', texto: 'Um serviço único de cadastro, com os vínculos entre pessoas e empresas, usado pela SocialCred.' },
        { nome: 'thIAgo', nota: 'Projeto próprio', texto: 'Assistente que responde dúvidas de gestão de acessos consultando documentos e mostrando as fontes. FastAPI e React.' },
        { nome: 'Rosa & Cia Digital', nota: 'SPTech, em grupo', texto: 'Projeto final da faculdade: loja, gestão, pagamentos, painéis, aplicativo e IA para uma floricultura de verdade.' },
        { nome: 'Reboko Yupoo API', nota: 'Freelancer', texto: 'Site de catálogo que mostra álbuns de fornecedores, com filtros e paginação. Next.js, React e TypeScript.' },
        { nome: 'Quintal', nota: 'Projeto próprio', texto: 'Um quintal à noite para explorar no navegador. Seis das minhas ferramentas viram brincadeira ali, e você pode deixar um recado.', link: Q }] },
      habilidades: { nome: 'Habilidades', regiao: 'Córtex motor, movimento', regiao: 'Córtex motor, movimento', titulo: 'Com o que eu trabalho', itens: [
        { nome: 'Servidor e dados', texto: 'Rust, Python, FastAPI, Java, Node.js, APIs REST, PostgreSQL, Redis e Kafka.' },
        { nome: 'Interface', texto: 'React, TypeScript, JavaScript e Three.js, a base deste site.' },
        { nome: 'IA aplicada', texto: 'Modelos de linguagem, busca em documentos (RAG), leitura de imagem e transcrição de áudio. Também desenvolvo com agentes de IA. Minhas ferramentas abertas foram feitas assim, com testes automáticos e as limitações escritas no README.' },
        { nome: 'Testes e entrega', texto: 'Vitest, Playwright e GitHub Actions, com testes no Linux e no Windows.' },
        { nome: 'Nuvem e infraestrutura', texto: 'Docker, Linux e Terraform, com ambientes preparados para AWS e Google Cloud.' },
        { nome: 'Segurança e acessos', texto: 'IAM, Active Directory, Microsoft 365, SAP e ServiceNow.' },
        { nome: 'Produto e documentação', texto: 'Requisitos, desenho de APIs e de banco de dados e manuais de operação.' }] },
      contato: { nome: 'Contato', regiao: 'Área de Broca, fala', regiao: 'Área de Broca, fala', titulo: 'Vamos conversar?', texto: ['Tem uma vaga ou um projeto? Me chame no LinkedIn. Se for sobre uma das minhas ferramentas, abra uma issue no GitHub, em português ou inglês.'], links: [{ nome: 'LinkedIn', href: LINKS.linkedin }, { nome: 'E-mail', href: LINKS.email }, { nome: 'GitHub', href: G }] },
    },
  },
  en: {
    chamada: 'I build systems end to end and work in identity and access management.',
    apoio: 'Developer at SAE, Junior Information Security Analyst at Stefanini and author of fourteen open source tools.',
    entrar: 'Step into my mind', falar: 'Get in touch',
    voltarInicio: 'Back to start', voltarMapa: 'See the whole brain', mapa: "Regions of Guilherme Rebouças's mind", outros: 'Other regions',
    carregando: 'Putting Guilherme together…', sem3d: "Your browser couldn't open the 3D version, so here is everything as text.", idioma: 'Language',
    viagem: { iniciar: 'Start the journey', nome: 'Journey through the regions of the mind', passo: (n, total, nome) => `${n} of ${total}: ${nome}`, pausar: 'Pause', continuar: 'Resume', proximo: 'Next', encerrar: 'End' },
    areas: {
      sobre: { nome: 'About', regiao: 'Medial prefrontal, thinking of oneself', regiao: 'Medial prefrontal, thinking of oneself', titulo: "I'm Guilherme", texto: [
        "I live in São Paulo and have a degree in Systems Analysis and Development from SPTech.",
        'I work on two fronts. At SAE, I develop complete products, from the idea to a working system. At Stefanini, I look after identities and access: who can get into what, and why.',
        'Security taught me to understand the rules before touching a system. Development made me think about the people who will use it.',
        'I want to grow in cloud and data. I speak Portuguese and English.'] },
      experiencia: { nome: 'Experience', regiao: 'Temporal lobe, memory', regiao: 'Temporal lobe, memory', titulo: 'Work and education', itens: [
        { nome: 'Systems development', nota: 'SAE, current', texto: 'I handle whole projects: defining what the system must do, screens, services, database, tests and documentation. I am responsible for SocialCred and for the digital wallet, payments, registration and legal document search services. I also develop AI services for text, image and audio.' },
        { nome: 'Junior Information Security Analyst', nota: 'Stefanini, since 2026', texto: "Identity and access management in a corporate environment: creating and disabling accounts, groups, permissions and governance, with Active Directory, Microsoft 365 and SAP. I'm in contact with teams across Latin America." },
        { nome: 'IT services intern', nota: 'Stefanini, 2025 to 2026', texto: 'Support tickets under SLAs, ServiceNow and process documentation. Hired as a permanent employee after a year and a half.' },
        { nome: 'Systems Analysis and Development', nota: 'SPTech, completed in 2026', texto: 'Group capstone project for a real flower shop.' }] },
      socialcred: { nome: 'SocialCred', regiao: 'Orbitofrontal, the value of things', titulo: 'SocialCred', texto: [
        "SAE's social credits platform. People receive, keep, exchange and use credits; partner companies accept them and track what they receive."], itens: [
        { nome: 'My part', texto: 'I am responsible for the project: defining what the system must do, screens, services, database, tests and documentation.' },
        { nome: 'Three audiences, one login', texto: 'Customers, partner companies and the SAE team use the same system, and each role sees only what it can use.' },
        { nome: 'Digital wallet', texto: 'Balance, statement, transfers, buying, selling and exchange between currencies and credits, some of them linked to blockchain.' },
        { nome: 'Dashboards for decisions', texto: 'Each audience has its own dashboard: how much was received, spent and saved, and how the system is running.' },
        { nome: 'Many services working together', texto: 'Wallet, payments, registration, access and support are separate services. SocialCred talks to all of them and delivers a single screen.' },
        { nome: 'How it is built', texto: 'React in the browser, Rust on the server, PostgreSQL, Redis, Kafka and Docker, with automated tests on both the server and the screens.' }], fim: 'The code is private, but I can tell you more in a conversation.' },
      projetos: { nome: 'Projects', regiao: 'Lateral prefrontal, planning', titulo: "What I've built", itens: [
        { nome: 'Cadê a Vaga', nota: 'Personal project, live', texto: 'Send a photo, PDF or Word file of your CV and see job openings in Brazil that match it. The CV is read on your device and never leaves it.', link: 'https://cade-a-vaga.vercel.app' },
        { nome: 'Opa, Mudou!', nota: 'Personal project, Chrome extension', texto: 'Watches a page, or just one part of it, and plays a sound when something changes. Made for people who keep an eye on queues and dashboards. Not in the Chrome Web Store yet.' },
        { nome: 'ensaio-geral', nota: 'Open source', texto: 'Rehearses PostgreSQL migrations in memory, with rows in the tables, before they reach production. I ran it on the migrations of six open source projects, including Coder, Lemmy and Mattermost.', link: `${G}/ensaio-geral` },
        { nome: 'cabo-de-guerra', nota: 'Open source', texto: 'Shows in the browser what PostgreSQL does when two or three transactions run at the same time. I checked its results against real PostgreSQL, versions 16 to 19.', link: 'https://guireboko.github.io/cabo-de-guerra/' },
        { nome: 'jabuti', nota: 'Open source', texto: 'Shows what slipped into a pull request besides its real change.', link: `${G}/jabuti` },
        { nome: 'afobado', nota: 'Open source', texto: 'Replays an interaction with the server responses in another order and shows when the page ends up wrong.', link: `${G}/afobado` },
        { nome: 'Ten more tools', nota: 'Open source', texto: 'Accessibility, the Back button, text that does not fit, tabs left open during a deploy, tests that fail on certain dates, JSON Schema changes and more. All fourteen have tests on Linux and Windows, were built with AI assistance and are still young.', link: G },
        { nome: 'Digital wallet and payments', nota: 'SAE', texto: 'Two services: one keeps balances and every transaction; the other handles Pix, boleto (Brazilian bank slips) and cards. Rust, PostgreSQL and Kafka.' },
        { nome: 'AI for text, image and audio', nota: 'SAE', texto: 'Services that hold a conversation in context, read documents from photos and transcribe audio, checking the result before passing it on.' },
        { nome: 'Legal document search', nota: 'SAE', texto: 'Finds laws and similar cases even when the question comes in everyday language. Rust, Python and semantic search.' },
        { nome: 'People and company registry', nota: 'SAE', texto: 'A single registration service, with the links between people and companies, used by SocialCred.' },
        { nome: 'thIAgo', nota: 'Own project', texto: 'An assistant that answers access management questions by searching documents and showing its sources. FastAPI and React.' },
        { nome: 'Rosa & Cia Digital', nota: 'SPTech, group project', texto: 'Capstone project: online store, management, payments, dashboards, mobile app and AI for a real flower shop.' },
        { nome: 'Reboko Yupoo API', nota: 'Freelance', texto: "A catalog site that shows suppliers' albums, with filters and pagination. Next.js, React and TypeScript." },
        { nome: 'Quintal', nota: 'Own project', texto: 'A backyard at night to explore in the browser. Six of my tools are playable there, and you can leave a message.', link: Q }] },
      habilidades: { nome: 'Skills', regiao: 'Motor cortex, movement', regiao: 'Motor cortex, movement', titulo: 'What I work with', itens: [
        { nome: 'Back end and data', texto: 'Rust, Python, FastAPI, Java, Node.js, REST APIs, PostgreSQL, Redis and Kafka.' },
        { nome: 'Front end', texto: 'React, TypeScript, JavaScript and Three.js, which this site is built on.' },
        { nome: 'Applied AI', texto: 'Language models, document search (RAG), reading images and audio transcription. I also develop with AI agents. My open source tools were built that way, with automated tests and their limitations written in the README.' },
        { nome: 'Testing and delivery', texto: 'Vitest, Playwright and GitHub Actions, with tests on Linux and Windows.' },
        { nome: 'Cloud and infrastructure', texto: 'Docker, Linux and Terraform, with environments prepared for AWS and Google Cloud.' },
        { nome: 'Security and access', texto: 'IAM, Active Directory, Microsoft 365, SAP and ServiceNow.' },
        { nome: 'Product and documentation', texto: 'Requirements, API and database design, and operations manuals.' }] },
      contato: { nome: 'Contact', regiao: "Broca's area, speech", regiao: "Broca's area, speech", titulo: "Let's talk", texto: ["Have a job or a project in mind? Message me on LinkedIn. If it's about one of my tools, open an issue on GitHub, in English or Portuguese."], links: [{ nome: 'LinkedIn', href: LINKS.linkedin }, { nome: 'Email', href: LINKS.email }, { nome: 'GitHub', href: G }] },
    },
  },
}
