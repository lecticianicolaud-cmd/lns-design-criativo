import { PortfolioItem, FAQItem, ServiceItem, CommentItem } from "./types";

export const INITIAL_SERVICES: ServiceItem[] = [
  {
    id: "logotipos",
    name: "Criação de Logotipos",
    description: "Criação de logótipos únicos, memoráveis e totalmente originais que traduzem a essência do seu negócio.",
    benefits: [
      "Ficheiros em vetor de alta resolução (AI, SVG, PDF)",
      "Variações de cores (completo, preto, branco)",
      "Guia rápido de uso da marca",
      "Garantia de originalidade"
    ]
  },
  {
    id: "identidade_visual",
    name: "Identidade Visual",
    description: "Desenvolvimento de toda a identidade da marca, incluindo paleta de cores, tipografia, padrões de design e branding coerente.",
    benefits: [
      "Manual de Identidade Visual Completo",
      "Definição de tipografia e paleta de cores",
      "Aplicações de marca (papel timbrado, envelopes)",
      "Design de cartões de visita incluído"
    ]
  },
  {
    id: "redes_sociais",
    name: "Design para Redes Sociais",
    description: "Artes e posts profissionais com designs personalizados para destacar a sua marca no Instagram, LinkedIn e WhatsApp.",
    benefits: [
      "Templates editáveis para posts e stories",
      "Imagens de capa para canais",
      "Destaques de Instagram personalizados",
      "Layouts otimizados para máxima conversão"
    ]
  },
  {
    id: "flyers",
    name: "Flyers e Panfletos",
    description: "Panfletos informativos e de alta qualidade visual para divulgar eventos, promoções, produtos ou os serviços da sua empresa.",
    benefits: [
      "Formatos padrão (A5, A6, DL ou personalizados)",
      "Layout frente e verso (opcional)",
      "Ficheiros prontos para impressão em qualquer gráfica",
      "Versão digital otimizada para envio no WhatsApp"
    ]
  },
  {
    id: "cartazes",
    name: "Cartazes e Posters",
    description: "Design de posters e cartazes de grande impacto visual para eventos, espetáculos ou decoração comercial.",
    benefits: [
      "Alta definição para grandes formatos (A3, A2, A1, A0)",
      "Layout focado na legibilidade e atração visual",
      "Tipografia expressiva alinhada com o evento",
      "Formatos adequados para displays digitais ou físicos"
    ]
  },
  {
    id: "banners",
    name: "Banners Digitais e Físicos",
    description: "Design de banners publicitários para websites, redes de display ou banners físicos (Roll-ups, lonas e outdoors).",
    benefits: [
      "Layouts adaptados para Roll-up (85x200cm ou similar)",
      "Banners digitais em múltiplos tamanhos padrão",
      "Design resistente ao zoom e em alta definição",
      "Foco na legibilidade e na Chamada para Ação (CTA)"
    ]
  },
  {
    id: "cartoes_visita",
    name: "Cartões de Visita",
    description: "Cartões de visita profissionais e elegantes que transmitem credibilidade logo no primeiro contacto.",
    benefits: [
      "Formatos standard (9x5cm ou 8.5x5.5cm)",
      "Design moderno, frente e verso",
      "Instruções técnicas para acabamentos (verniz, relevo)",
      "Exportação em PDF pronto para corte e impressão"
    ]
  },
  {
    id: "cartoes_personalizados",
    name: "Cartões Personalizados",
    description: "Cartões personalizados exclusivos para fidelização, agradecimento, datas comemorativas ou ocasiões especiais da sua marca.",
    benefits: [
      "Design exclusivo e alinhado com a identidade visual",
      "Acabamentos especiais e sugestões de suporte",
      "Formatos criativos para cartões de fidelidade ou parabéns",
      "Pronto para impressão ou envio digital"
    ]
  },
  {
    id: "templates",
    name: "Design de Templates",
    description: "Criação de modelos e templates corporativos prontos a usar no Canva, PowerPoint ou Word para a autonomia da sua equipa.",
    benefits: [
      "Templates Canva organizados e fáceis de editar",
      "Apresentações corporativas profissionais",
      "Modelos de propostas comerciais e faturas",
      "Consistência visual garantida"
    ]
  },
  {
    id: "convites",
    name: "Convites Especiais",
    description: "Convites personalizados para aniversários, casamentos, eventos corporativos e festas, com temas exclusivos e muito estilo.",
    benefits: [
      "Design temático personalizado",
      "Formatos para impressão tradicional",
      "Convites digitais interativos com links rápidos",
      "Design de convites estáticos para envio por WhatsApp"
    ]
  }
];

export const INITIAL_PORTFOLIO: PortfolioItem[] = [
  {
    id: "proj-bones-personalizados",
    title: "Bonés Personalizados & Merchandising",
    category: "Identidade Visual",
    imageUrl: "/input_file_0.jpg",
    description: "Design e personalização de bonés exclusivos com aplicação de logotipo e acabamento premium.",
    selected: true,
    date: "2026",
    tags: ["Merchandising", "Identidade Visual", "Estamparia"]
  },
  {
    id: "proj-colete-refletor-angola",
    title: "Fardamento Técnico & Colete Refletor",
    category: "Identidade Visual",
    imageUrl: "/input_file_1.jpg",
    description: "Design de vestuário e fardamento técnico de alta visibilidade com aplicação de brasão e bandeira de Angola.",
    selected: true,
    date: "2026",
    tags: ["Fardamento", "Angola", "Identidade Visual"]
  },
  {
    id: "proj-cartaz-editorial-aniversario",
    title: "Cartaz de Evento & Celebração",
    category: "Cartazes e Posters",
    imageUrl: "/input_file_2.jpg",
    description: "Arte gráfica editorial para eventos e celebrações com tipografia refinada e alto contraste.",
    selected: true,
    date: "2026",
    tags: ["Cartazes", "Eventos", "Editorial"]
  },
  {
    id: "proj-identidade-palco-show",
    title: "Identidade de Palco & Show",
    category: "Criação de Logotipos",
    imageUrl: "/input_file_3.jpg",
    description: "Criação de logotipo dinâmico e peças visuais para presença de palco e suportes digitais.",
    selected: true,
    date: "2026",
    tags: ["Logotipo", "Música", "Show"]
  },
  {
    id: "proj-flyers-promocionais",
    title: "Flyers Promocionais & Panfletos",
    category: "Flyers e Panfletos",
    imageUrl: "/input_file_4.jpg",
    description: "Design de flyers otimizados para campanhas de divulgação e partilha em redes sociais.",
    selected: true,
    date: "2026",
    tags: ["Flyers", "Redes Sociais", "Divulgação"]
  },
  {
    id: "proj-cartoes-visita-corporativos",
    title: "Cartões de Visita Corporativos",
    category: "Cartões de Visita",
    imageUrl: "/input_file_5.jpg",
    description: "Design de cartões de visita frente e verso com acabamento sofisticado para networking profissional.",
    selected: true,
    date: "2026",
    tags: ["Cartões", "Corporativo", "Estacionário"]
  },
  {
    id: "proj-brindes-merchandising-exclusivo",
    title: "Brindes Exclusivos & Linha Promocional",
    category: "Identidade Visual",
    imageUrl: "/input_file_6.jpg",
    description: "Desenvolvimento e aplicação de marca em brindes e artigos promocionais.",
    selected: true,
    date: "2026",
    tags: ["Brindes", "Merchandising", "Identidade Visual"]
  },
  {
    id: "proj-polo-corporativa-lns",
    title: "Polo Corporativo & Fardamento LNS",
    category: "Identidade Visual",
    imageUrl: "/input_file_7.jpg",
    description: "Design de fardamento corporativo premium com polo preta de zíper, estampa dos serviços da LNS Creative Design e slogan 'Transformo ideias em identidades visuais'.",
    selected: true,
    date: "2026",
    tags: ["Fardamento", "Polo", "Identidade Visual", "Merchandising", "Vestuário"]
  }
];

export const INITIAL_FAQS: FAQItem[] = [
  // --- GRUPO 1: GERAL (1-10) ---
  {
    id: 1,
    category: "Geral",
    question: "Quem é a responsável pela LNS Creative Design?",
    answer: "A LNS Creative Design é liderada pela designer gráfica Lectícia Nicolau da Silva, especialista na criação de identidades visuais de grande impacto e merchandising profissional em Angola."
  },
  {
    id: 2,
    category: "Geral",
    question: "Quais são os principais serviços de design gráfico oferecidos?",
    answer: "Ofereço uma vasta gama de serviços: criação de logotipos, identidade visual completa, design para redes sociais, flyers, cartazes, banners, cartões de visita, design de templates personalizados e convites exclusivos."
  },
  {
    id: 3,
    category: "Geral",
    question: "Onde está sediada a LNS Creative Design?",
    answer: "Estou localizada em Viana, Luanda, Angola, mas funciono de forma totalmente digital, atendendo clientes de qualquer província angolana e internacionalmente."
  },
  {
    id: 4,
    category: "Geral",
    question: "Atende clientes fora de Luanda ou fora de Angola?",
    answer: "Sim! Sendo um estúdio de design digital, atendo clientes em todas as províncias de Angola (como Benguela, Huambo, Cabinda, Lubango, etc.) e também clientes internacionais. O envio dos ficheiros finais é totalmente digital e seguro."
  },
  {
    id: 5,
    category: "Geral",
    question: "Como posso ver o portfólio de trabalhos já realizados?",
    answer: "Pode explorar os meus principais trabalhos diretamente na secção de 'Portfólio' neste website ou no meu perfil do Instagram @lecticianicolaudasilva08."
  },
  {
    id: 6,
    category: "Geral",
    question: "Os trabalhos apresentados no site são reais?",
    answer: "Sim, todos os projetos exibidos representam peças de portfólio reais criadas por mim, incluindo conceitos de uniformes técnicos, materiais promocionais para a DJ Lectícia, e convites editoriais de alta qualidade."
  },
  {
    id: 7,
    category: "Geral",
    question: "Qual é a missão da LNS Creative Design?",
    answer: "A minha missão é traduzir as ideias dos meus clientes em identidades visuais memoráveis e profissionais que gerem valor, credibilidade e impulsionem o crescimento de marcas e negócios."
  },
  {
    id: 8,
    category: "Geral",
    question: "Qual é a assinatura de marca oficial da LNS Creative Design?",
    answer: "A minha assinatura oficial é: 'Transformo ideias em identidades visuais'. Ela reflete o meu compromisso em levar a imaginação e estratégia até à criação gráfica final."
  },
  {
    id: 9,
    category: "Geral",
    question: "Posso solicitar serviços que não estejam explicitamente listados no site?",
    answer: "Sim! Se precisa de um design específico (como paginação de livros, fardamentos adicionais, brindes corporativos, etc.), contacte-me pelo WhatsApp para que eu possa analisar o seu pedido e criar um orçamento à sua medida."
  },
  {
    id: 10,
    category: "Geral",
    question: "Como posso entrar em contacto para esclarecer dúvidas gerais?",
    answer: "Pode usar a minha barra de contactos (WhatsApp: +244 945 915 082, chamadas normais ou Instagram) ou preencher o formulário de contacto integrado no site."
  },

  // --- GRUPO 2: PROCESSO CRIATIVO & REVISÕES (11-20) ---
  {
    id: 11,
    category: "Processo Criativo",
    question: "Como funciona o processo de criação de um logotipo?",
    answer: "O processo envolve 4 passos: 1) Briefing (onde recolho informações sobre o seu negócio e preferências), 2) Pesquisa e Criação de Conceitos, 3) Apresentação das Propostas, e 4) Ajustes e Entrega dos ficheiros finais."
  },
  {
    id: 12,
    category: "Processo Criativo",
    question: "O que está incluído no serviço de Identidade Visual completa?",
    answer: "Normalmente inclui o logotipo principal, logotipos secundários (submarcas), paleta de cores oficial com códigos HEX/RGB, tipografia (fontes) selecionada, padrões de marca (patterns) e simulações digitais (mockups) de aplicação."
  },
  {
    id: 13,
    category: "Processo Criativo",
    question: "Quantas alterações ou revisões posso solicitar num projeto?",
    answer: "Garanto flexibilidade para que fique 100% satisfeito. Geralmente ofereço até 3 a 5 rondas de alterações incluídas no orçamento base, dependendo do pacote contratado."
  },
  {
    id: 14,
    category: "Processo Criativo",
    question: "Quanto tempo demora o desenvolvimento de um logotipo?",
    answer: "O prazo médio de entrega para as primeiras propostas de logotipo é de 3 a 7 dias úteis após a confirmação do pagamento inicial e preenchimento do briefing."
  },
  {
    id: 15,
    category: "Processo Criativo",
    question: "O que acontece se eu não gostar das primeiras propostas de design?",
    answer: "Não se preocupe! Analiso detalhadamente o que não funcionou para si em relação ao briefing e trabalho numa nova abordagem visual para garantir que a sua marca tenha o visual ideal."
  },
  {
    id: 16,
    category: "Processo Criativo",
    question: "Posso alterar o briefing inicial a meio do projeto?",
    answer: "Pode, mas tenha em conta que alterações estruturais que fujam totalmente do acordo inicial após o início do design podem estar sugeritas a taxas adicionais e a um aumento no prazo de entrega."
  },
  {
    id: 17,
    category: "Processo Criativo",
    question: "Como é feita a aprovação final dos designs?",
    answer: "A aprovação é feita de forma digital por e-mail ou WhatsApp. Após confirmar formalmente que o design está aprovado, procedo com a exportação e envio de todos os ficheiros finais em alta resolução."
  },
  {
    id: 18,
    category: "Processo Criativo",
    question: "Faz a impressão física dos materiais (flyers, cartões, etc.)?",
    answer: "A impressão física depende da preferência de cada cliente. Posso entregar apenas os ficheiros digitais em alta definição configurados para a sua gráfica de confiança, ou tratar eu mesma de todo o processo de impressão e entrega física. Tenha em conta que haverá uma taxa adicional associada à impressão e entrega do material, variando de acordo com a sua localização."
  },
  {
    id: 19,
    category: "Processo Criativo",
    question: "Posso enviar as minhas próprias ideias e esboços para a designer desenvolver?",
    answer: "Com certeza! Adoro colaborar. Pode enviar os seus esboços, referências de imagens ou ideias em texto pelo WhatsApp, e eu encarrego-me de vetorizar e refinar profissionalmente."
  },
  {
    id: 20,
    category: "Processo Criativo",
    question: "Como garante a originalidade de cada logotipo criado?",
    answer: "Todos os meus logótipos são criados do zero, sem uso de templates pré-fabricados. Faço pesquisas de mercado e de marcas para assegurar que a sua marca seja única no seu segmento de atuação."
  },

  // --- GRUPO 3: ORÇAMENTOS & PAGAMENTOS (21-30) ---
  {
    id: 21,
    category: "Pagamentos & Orçamentos",
    question: "Como posso solicitar um orçamento personalizado?",
    answer: "Basta clicar em qualquer um dos botões 'Solicite o seu orçamento' do meu site para iniciar uma conversa direta no WhatsApp ou preencher o formulário integrado de forma simples."
  },
  {
    id: 22,
    category: "Pagamentos & Orçamentos",
    question: "Quanto custa em média a criação de uma Identidade Visual?",
    answer: "Os valores dependem do tamanho e complexidade do projeto (se inclui papelaria, templates para redes sociais, etc.). Contacte-me via WhatsApp para que eu possa enviar-lhe a minha tabela detalhada de preços atualizada."
  },
  {
    id: 23,
    category: "Pagamentos & Orçamentos",
    question: "Como funciona o pagamento dos serviços de design?",
    answer: "Para iniciar qualquer projeto, solicito um sinal inicial de 50% do valor total orçamentado. Os 50% restantes são liquidados imediatamente após a aprovação do design final, antes do envio dos ficheiros editáveis e em alta resolução."
  },
  {
    id: 24,
    category: "Pagamentos & Orçamentos",
    question: "Quais são os métodos de pagamento aceites?",
    answer: "Aceito duas modalidades seguras e convenientes: 1) Transferências Bancárias (incluindo pagamentos por multicaixa express ou IBAN) e 2) Cash presencial (disponível apenas para reuniões de fecho presenciais agendadas)."
  },
  {
    id: 25,
    category: "Pagamentos & Orçamentos",
    question: "Como posso obter as coordenadas bancárias para a transferência?",
    answer: "Para sua total segurança, as minhas coordenadas bancárias (IBAN e Banco) devem ser solicitadas diretamente através do meu contacto oficial de WhatsApp. Clique em qualquer CTA de orçamento para solicitar."
  },
  {
    id: 26,
    category: "Pagamentos & Orçamentos",
    question: "É possível pagar em dinheiro físico (cash presencial)?",
    answer: "Sim, para clientes locais em Luanda, o pagamento do sinal ou do valor final pode ser efetuado em numerário de forma presencial mediante o agendamento prévio de uma reunião de trabalho."
  },
  {
    id: 27,
    category: "Pagamentos & Orçamentos",
    question: "É necessário pagar algum sinal antes de iniciar o trabalho?",
    answer: "Sim. Nenhum projeto criativo é iniciado na minha agenda de trabalho sem a validação do respetivo comprovativo de transferência do sinal de 50%."
  },
  {
    id: 28,
    category: "Pagamentos & Orçamentos",
    question: "Os preços indicados nos orçamentos são negociáveis?",
    answer: "Os meus preços base baseiam-se no tempo técnico e profissional dedicado ao projeto. No entanto, ofereço condições especiais e pacotes promocionais ao contratar múltiplos serviços em conjunto."
  },
  {
    id: 29,
    category: "Pagamentos & Orçamentos",
    question: "Como funciona o reembolso se eu decidir desistir a meio do projeto?",
    answer: "O sinal de 50% garante o bloqueio da minha agenda e o início das pesquisas e criações preliminares. Em caso de desistência após o início das propostas, o valor de sinal não é reembolsável, servindo para cobrir as horas criativas dedicadas."
  },
  {
    id: 30,
    category: "Pagamentos & Orçamentos",
    question: "Posso parcelar o pagamento após a entrega final do projeto?",
    answer: "Não. A entrega dos ficheiros vetoriais finais, editáveis e de alta qualidade só é realizada após a boa cobrança do saldo restante de 50%."
  },

  // --- GRUPO 4: FORMATOS & ENTREGA (31-40) ---
  {
    id: 31,
    category: "Formatos & Entrega",
    question: "Em que formatos digitais vou receber o meu logotipo?",
    answer: "Receberá o seu logotipo em formato vetorial editável (AI ou EPS), em formato de alta resolução para impressão (PDF, SVG) e em formatos prontos a usar no ecrã (PNG com fundo transparente e JPEG)."
  },
  {
    id: 32,
    category: "Formatos & Entrega",
    question: "O que é um ficheiro vetorial e por que é importante?",
    answer: "Um ficheiro vetorial (como .AI ou .SVG) pode ser ampliado infinitamente sem perder qualidade. Isto permite aplicar o seu logotipo desde um cartão de visita pequeno até um enorme outdoor de rua ou fardamento sem pixelizar."
  },
  {
    id: 33,
    category: "Formatos & Entrega",
    question: "Vou receber as fontes (tipografias) utilizadas no meu projeto?",
    answer: "Forneço os nomes das fontes recomendadas e links oficiais para que possa descarregá-las gratuitamente ou adquirir as respetivas licenças de utilização."
  },
  {
    id: 34,
    category: "Formatos & Entrega",
    question: "Os ficheiros de flyers e cartazes vêm prontos para impressão?",
    answer: "Sim. Exporto em PDF/X-1a, que é o padrão de impressão universal, em alta resolução (300 DPI), com o perfil de cor CMYK correto e margens de segurança para que não corra riscos na gráfica."
  },
  {
    id: 35,
    category: "Formatos & Entrega",
    question: "O que é o design para redes sociais e o que vem incluído?",
    answer: "É a criação do layout visual dos posts. Inclui o design gráfico de imagens quadradas ou em formato retrato para o feed, imagens para stories, capas de destaque e banners promocionais de acordo com a sua identidade de marca."
  },
  {
    id: 36,
    category: "Formatos & Entrega",
    question: "Posso obter os ficheiros editáveis das artes criadas para as redes sociais?",
    answer: "Sim, os ficheiros editáveis (como ficheiros originais em PSD/AI) podem ser incluídos nos pacotes avançados ou adquiridos sob taxa específica sob solicitação prévia."
  },
  {
    id: 37,
    category: "Formatos & Entrega",
    question: "Como os ficheiros finais são entregues ao cliente?",
    answer: "Disponibilizo todos os ficheiros organizados por pastas numa ligação privada e vitalícia do Google Drive, para que possa aceder e descarregar facilmente quando e onde quiser."
  },
  {
    id: 38,
    category: "Formatos & Entrega",
    question: "Se eu perder os meus ficheiros de design, guarda cópia de segurança?",
    answer: "Sim! Guardo uma cópia de segurança segura na minha nuvem por um período de até 12 meses. Se perder os seus ficheiros, pode solicitar-me o reenvio gratuito dentro deste período."
  },
  {
    id: 39,
    category: "Formatos & Entrega",
    question: "Com que antecedência devo encomendar os meus convites ou cartazes?",
    answer: "Recomendo que solicite o serviço com pelo menos 5 a 10 dias de antecedência do evento para eu poder garantir um design de alta qualidade e tempo suficiente para ajustes e exportações."
  },
  {
    id: 40,
    category: "Formatos & Entrega",
    question: "Como posso solicitar alterações futuras nos ficheiros após a entrega final?",
    answer: "Se precisar de atualizações futuras (como mudar um número de telefone no cartão ou um texto no flyer), poderá solicitar esse ajuste pontual. Cobro uma pequena taxa de manutenção proporcional à alteração solicitada."
  }
];

export const INITIAL_COMMENTS: CommentItem[] = [
  {
    id: "cmt-1",
    name: "Domingos Gaspar",
    projectType: "Identidade Visual & Fardamento",
    rating: 5,
    content: "A LNS Creative Design superou todas as nossas expectativas! A qualidade do vetor do nosso logotipo e o acabamento técnico do colete com a bandeira de Angola ficaram sensacionais. Excelente profissionalismo e cumprimento de prazos.",
    date: "2026-07-15",
    likes: 8,
    verifiedClient: true
  },
  {
    id: "cmt-2",
    name: "DJ Lectícia Nicolau da Silva",
    projectType: "Branding & Visual de Eventos",
    rating: 5,
    content: "O design do logotipo e a personalização dos coletes e bonés para os meus shows de DJ ficaram com um dinamismo e energia incríveis. A marca transmite exactamente o ritmo e a conexão que busco no palco!",
    date: "2026-07-10",
    likes: 12,
    verifiedClient: true
  },
  {
    id: "cmt-3",
    name: "Ana Paula Mateus",
    projectType: "Design Editorial & Cartazes",
    rating: 5,
    content: "Trabalho impecável no meu cartaz de comemoração! A combinação dos tons dourados e a disposição da tipografia ficaram extremamente elegantes. Atendimento atencioso e entrega rápida no Google Drive.",
    date: "2026-06-28",
    likes: 5,
    verifiedClient: true
  },
  {
    id: "cmt-4",
    name: "Carlos Eduardo",
    projectType: "Logotipo & Cartões de Visita",
    rating: 5,
    content: "Atendimento muito atencioso, cumpriram os prazos à risca e os ficheiros em PDF e vetor vieram organizadíssimos. O cartão de visita fez um enorme sucesso na nossa conferência em Luanda.",
    date: "2026-06-18",
    likes: 7,
    verifiedClient: true
  }
];

