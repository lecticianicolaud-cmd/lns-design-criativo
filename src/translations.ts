export type Language = "pt" | "en" | "es";

export interface Translations {
  // Navigation
  navInicio: string;
  navServicos: string;
  navPortfolio: string;
  navPagamentos: string;
  navFaqs: string;
  navComentarios: string;
  navContacto: string;
  solicitarOrcamento: string;
  painelDesigner: string;

  // Hero
  designerLabel: string;
  heroStudioName: string;
  heroHeadline: string;
  heroServicesList: string;
  heroTitle1: string;
  heroTitle2: string;
  heroTitle3: string;
  heroSubtitle: string;
  heroCtaWhatsapp: string;
  heroCtaForm: string;
  heroCtaPortfolio: string;
  featVector: string;
  featVectorSub: string;
  featHD: string;
  featHDSub: string;
  featService: string;
  featServiceSub: string;
  featEasy: string;
  featEasySub: string;

  // Services
  servicesTitle: string;
  servicesSubtitle: string;
  servicesBenefitsTitle: string;

  // Portfolio
  portfolioTitle: string;
  portfolioSubtitle: string;
  portfolioSearchPlaceholder: string;
  portfolioClear: string;
  portfolioEmpty: string;
  portfolioEmptySub: string;
  portfolioCategoryAll: string;
  portfolioInquiryText: string;

  // Payments
  paymentTitle: string;
  paymentSubtitle: string;
  paymentBankTransfer: string;
  paymentBankTransferDesc: string;
  paymentExpress: string;
  paymentExpressDesc: string;
  paymentDeposit: string;
  paymentDepositDesc: string;
  paymentStep1Title: string;
  paymentStep1Desc: string;
  paymentStep2Title: string;
  paymentStep2Desc: string;
  paymentStep3Title: string;
  paymentStep3Desc: string;

  // FAQs
  faqsTitle: string;
  faqsSubtitle: string;
  faqsSearchPlaceholder: string;
  faqsClear: string;
  faqsShowing: string;
  faqsOf: string;
  faqsQuestions: string;
  faqsCategoryLabel: string;
  faqsEmpty: string;
  faqsContactBtn: string;

  // Contact
  contactTitle: string;
  contactSubtitle: string;
  contactNameLabel: string;
  contactEmailLabel: string;
  contactPhoneLabel: string;
  contactServiceLabel: string;
  contactMessageLabel: string;
  contactSelectPlaceholder: string;
  contactBtnSubmit: string;
  contactSending: string;
  contactSuccessTitle: string;
  contactSuccessMessage: string;
  contactBtnClose: string;

  // Settings Panel
  settingsPanelTitle: string;
  settingsLanguage: string;
  settingsTheme: string;
  themeLight: string;
  themeDark: string;
  themeSystem: string;
  closeBtn: string;
  footerSlogan: string;
}

export const translations: Record<Language, Translations> = {
  pt: {
    navInicio: "Início",
    navServicos: "Serviços",
    navPortfolio: "Portfólio",
    navPagamentos: "Pagamentos",
    navFaqs: "FAQs",
    navComentarios: "Comentários",
    navContacto: "Contacto",
    solicitarOrcamento: "Solicitar Orçamento",
    painelDesigner: "Painel do Designer",

    designerLabel: "Lectícia Nicolau da Silva (Empresária Singular) — Viana, Luanda",
    heroStudioName: "LNS CREATIVE DESIGN",
    heroHeadline: "Transformo ideias em identidades visuais que fazem marcas serem lembradas.",
    heroServicesList: "Design gráfico • Identidade visual • Social Media • Materiais publicitários",
    heroTitle1: "Transformo",
    heroTitle2: "ideias",
    heroTitle3: "identidades visuais",
    heroSubtitle: "Design gráfico profissional feito à medida para destacar a sua marca. Do logotipo de alta qualidade aos uniformes e cartazes comemorativos do seu evento — crio visuais memoráveis de Angola para o mundo.",
    heroCtaWhatsapp: "SOLICITE O SEU ORÇAMENTO VIA WHATSAPP",
    heroCtaForm: "Preencher Formulário",
    heroCtaPortfolio: "Ver portfólio",
    featVector: "100%",
    featVectorSub: "Vetor Original",
    featHD: "Alta",
    featHDSub: "Definição / 300DPI",
    featService: "Rápido",
    featServiceSub: "Atendimento Local",
    featEasy: "Fácil",
    featEasySub: "Entrega Digital",

    servicesTitle: "Meus Serviços",
    servicesSubtitle: "Soluções de design sob medida para as suas necessidades de comunicação.",
    servicesBenefitsTitle: "O que inclui:",

    portfolioTitle: "Trabalhos Realizados",
    portfolioSubtitle: "Transformando conceitos em identidades visuais potentes. Explore os meus designs originais e de alto nível para marcas angolanas.",
    portfolioSearchPlaceholder: "Pesquisar projetos...",
    portfolioClear: "Limpar",
    portfolioEmpty: "Nenhum projeto encontrado",
    portfolioEmptySub: "Nenhum projeto selecionado corresponde à categoria ou pesquisa. Aceda ao 'Painel do Designer' no topo para publicar mais portfólios!",
    portfolioCategoryAll: "Todos",
    portfolioInquiryText: "Olá Lectícia! Vi o seu trabalho \"{title}\" no portfólio do site e gostaria de solicitar um orçamento para um projeto parecido.",

    paymentTitle: "Formas de Pagamento & Processo",
    paymentSubtitle: "Trabalho de forma transparente e segura para garantir a sua tranquilidade em cada etapa do projeto.",
    paymentBankTransfer: "Transferência Bancária / Depósito",
    paymentBankTransferDesc: "Aceito pagamentos diretos via conta bancária (BAI, BFA, etc.). É necessário o envio do comprovativo.",
    paymentExpress: "Multicaixa Express",
    paymentExpressDesc: "Pagamento rápido e seguro diretamente pelo seu telemóvel usando a referência ou número de telefone associado.",
    paymentDeposit: "Sinal de 50%",
    paymentDepositDesc: "O início do projeto é feito após o pagamento de um sinal de 50%, e os restantes 50% são pagos na entrega final.",
    paymentStep1Title: "1. Briefing e Orçamento",
    paymentStep1Desc: "Converso consigo para entender o seu projeto, as suas ideias, prazos e definir o orçamento ideal.",
    paymentStep2Title: "2. Adiantamento e Criação",
    paymentStep2Desc: "Após o sinal de 50%, dou início à criação. Desenvolvo as propostas com base no briefing.",
    paymentStep3Title: "3. Aprovação e Entrega",
    paymentStep3Desc: "Apresento as artes. Após a aprovação e o pagamento final, entrego os ficheiros originais de alta qualidade.",

    faqsTitle: "Perguntas Frequentes (40 FAQs)",
    faqsSubtitle: "Encontre respostas detalhadas para as principais dúvidas sobre orçamentos, prazos de entrega, formatos de ficheiro e métodos de pagamento.",
    faqsSearchPlaceholder: "Pesquise por palavras-chave (Ex: sinal, vetor, PDF, prazo...)",
    faqsClear: "Limpar",
    faqsShowing: "A mostrar",
    faqsOf: "de",
    faqsQuestions: "perguntas",
    faqsCategoryLabel: "Categoria:",
    faqsEmpty: "Nenhuma pergunta encontrada para os termos inseridos.",
    faqsContactBtn: "Fazer uma pergunta no WhatsApp",

    contactTitle: "Solicite um Orçamento Rápido",
    contactSubtitle: "Preencha o formulário abaixo detalhando o seu projeto. Entrarei em contacto consigo o mais breve possível com uma proposta personalizada.",
    contactNameLabel: "O seu Nome Completo",
    contactEmailLabel: "Endereço de E-mail",
    contactPhoneLabel: "Número de Telefone / WhatsApp",
    contactServiceLabel: "Serviço de Design Pretendido",
    contactMessageLabel: "Detalhes do Projeto (O que precisa? Ideias, cores, exemplos...)",
    contactSelectPlaceholder: "Selecione um serviço...",
    contactBtnSubmit: "Enviar Pedido de Orçamento",
    contactSending: "A enviar...",
    contactSuccessTitle: "Pedido Enviado com Sucesso!",
    contactSuccessMessage: "Obrigado pelo seu contacto! O seu pedido de orçamento foi registado. Lectícia Nicolau entrará em contacto consigo muito brevemente via WhatsApp ou E-mail.",
    contactBtnClose: "Fechar Janela",

    settingsPanelTitle: "Ajustes de Exibição & Preferências",
    settingsLanguage: "Idioma do Website",
    settingsTheme: "Tema do Aplicativo",
    themeLight: "Modo Claro",
    themeDark: "Modo Escuro",
    themeSystem: "Tema do Sistema",
    closeBtn: "Fechar Ajustes",
    footerSlogan: "Transformo ideias em identidades visuais"
  },
  en: {
    navInicio: "Home",
    navServicos: "Services",
    navPortfolio: "Portfolio",
    navPagamentos: "Payments",
    navFaqs: "FAQs",
    navComentarios: "Reviews",
    navContacto: "Contact",
    solicitarOrcamento: "Request Quote",
    painelDesigner: "Designer Dashboard",

    designerLabel: "Lectícia Nicolau da Silva (Sole Proprietor) — Viana, Luanda",
    heroStudioName: "LNS CREATIVE DESIGN",
    heroHeadline: "I transform ideas into visual identities that make brands remembered.",
    heroServicesList: "Graphic Design • Visual Identity • Social Media • Advertising Materials",
    heroTitle1: "I transform",
    heroTitle2: "ideas",
    heroTitle3: "into visual identities",
    heroSubtitle: "Professional graphic design custom-tailored to make your brand stand out. From high-quality logos to corporate uniforms and commemorative posters for your event — I create memorable visuals from Angola to the world.",
    heroCtaWhatsapp: "REQUEST YOUR QUOTE ON WHATSAPP",
    heroCtaForm: "Fill Out Form",
    heroCtaPortfolio: "View portfolio",
    featVector: "100%",
    featVectorSub: "Original Vector",
    featHD: "High",
    featHDSub: "Definition / 300DPI",
    featService: "Fast",
    featServiceSub: "Local Response",
    featEasy: "Easy",
    featEasySub: "Digital Delivery",

    servicesTitle: "My Services",
    servicesSubtitle: "Tailored design solutions for all of your communication needs.",
    servicesBenefitsTitle: "What is included:",

    portfolioTitle: "Completed Works",
    portfolioSubtitle: "Transforming concepts into powerful visual identities. Explore my original, high-level designs created for Angolan brands.",
    portfolioSearchPlaceholder: "Search projects...",
    portfolioClear: "Clear",
    portfolioEmpty: "No projects found",
    portfolioEmptySub: "No selected project matches this category or search. Access the 'Designer Dashboard' at the top to publish more portfolios!",
    portfolioCategoryAll: "All",
    portfolioInquiryText: "Hello Lectícia! I saw your project \"{title}\" on your website portfolio and would like to request a quote for a similar project.",

    paymentTitle: "Payment Methods & Process",
    paymentSubtitle: "I work transparently and securely to ensure your peace of mind at every stage of the project.",
    paymentBankTransfer: "Bank Transfer / Deposit",
    paymentBankTransferDesc: "I accept direct payments via bank transfer (BAI, BFA, etc.). Sending the proof of payment is required.",
    paymentExpress: "Multicaixa Express",
    paymentExpressDesc: "Fast and secure payment directly from your phone using reference details or the associated phone number.",
    paymentDeposit: "50% Downpayment",
    paymentDepositDesc: "The project begins after a 50% downpayment, and the remaining 50% is paid upon final delivery.",
    paymentStep1Title: "1. Briefing and Quote",
    paymentStep1Desc: "I discuss with you to understand your project, your ideas, deadlines, and define the ideal budget.",
    paymentStep2Title: "2. Deposit and Creation",
    paymentStep2Desc: "After the 50% deposit, I start the creation phase. I develop drafts based on the briefing.",
    paymentStep3Title: "3. Approval and Delivery",
    paymentStep3Desc: "I present the art. Upon approval and final payment, I deliver the high-quality source files.",

    faqsTitle: "Frequently Asked Questions (40 FAQs)",
    faqsSubtitle: "Find detailed answers to major questions regarding budgets, delivery deadlines, file formats, and payment methods.",
    faqsSearchPlaceholder: "Search by keywords (e.g., downpayment, vector, PDF, deadline...)",
    faqsClear: "Clear",
    faqsShowing: "Showing",
    faqsOf: "of",
    faqsQuestions: "questions",
    faqsCategoryLabel: "Category:",
    faqsEmpty: "No questions found matching your search terms.",
    faqsContactBtn: "Ask a question on WhatsApp",

    contactTitle: "Request a Quick Quote",
    contactSubtitle: "Fill out the form below detailing your project. I will get in touch with you as soon as possible with a personalized proposal.",
    contactNameLabel: "Your Full Name",
    contactEmailLabel: "Email Address",
    contactPhoneLabel: "Phone Number / WhatsApp",
    contactServiceLabel: "Desired Design Service",
    contactMessageLabel: "Project Details (What do you need? Ideas, colors, examples...)",
    contactSelectPlaceholder: "Select a service...",
    contactBtnSubmit: "Send Quote Request",
    contactSending: "Sending...",
    contactSuccessTitle: "Request Sent Successfully!",
    contactSuccessMessage: "Thank you for reaching out! Your quote request has been registered. Lectícia Nicolau will contact you shortly via WhatsApp or Email.",
    contactBtnClose: "Close Window",

    settingsPanelTitle: "Display Settings & Preferences",
    settingsLanguage: "Website Language",
    settingsTheme: "App Theme",
    themeLight: "Light Mode",
    themeDark: "Dark Mode",
    themeSystem: "System Theme",
    closeBtn: "Close Settings",
    footerSlogan: "I transform ideas into visual identities"
  },
  es: {
    navInicio: "Inicio",
    navServicos: "Servicios",
    navPortfolio: "Portafolio",
    navPagamentos: "Pagos",
    navFaqs: "Preguntas",
    navComentarios: "Reseñas",
    navContacto: "Contacto",
    solicitarOrcamento: "Solicitar Presupuesto",
    painelDesigner: "Panel de Diseñadora",

    designerLabel: "Lectícia Nicolau da Silva (Empresaria Individual) — Viana, Luanda",
    heroStudioName: "LNS CREATIVE DESIGN",
    heroHeadline: "Transformo ideas en identidades visuales que hacen que las marcas sean recordadas.",
    heroServicesList: "Diseño gráfico • Identidad visual • Social Media • Materiales publicitarios",
    heroTitle1: "Transformo",
    heroTitle2: "ideas",
    heroTitle3: "en identidades visuales",
    heroSubtitle: "Diseño gráfico profesional hecho a la medida para destacar tu marca. Desde logotipos de alta calidad hasta uniformes y carteles conmemorativos para tu evento: creo imágenes memorables de Angola para el mundo.",
    heroCtaWhatsapp: "SOLICITE SU PRESUPUESTO POR WHATSAPP",
    heroCtaForm: "Completar Formulario",
    heroCtaPortfolio: "Ver portafolio",
    featVector: "100%",
    featVectorSub: "Vector Original",
    featHD: "Alta",
    featHDSub: "Definición / 300DPI",
    featService: "Rápido",
    featServiceSub: "Soporte Local",
    featEasy: "Fácil",
    featEasySub: "Entrega Digital",

    servicesTitle: "Mis Servicios",
    servicesSubtitle: "Soluciones de diseño a la medida para todas tus necesidades de comunicación.",
    servicesBenefitsTitle: "Qué incluye:",

    portfolioTitle: "Trabajos Realizados",
    portfolioSubtitle: "Transformando conceptos en identidades visuales potentes. Explora mis diseños originales y de alto nivel creados para marcas angoleñas.",
    portfolioSearchPlaceholder: "Buscar proyectos...",
    portfolioClear: "Limpar",
    portfolioEmpty: "No se encontraron proyectos",
    portfolioEmptySub: "Ningún proyecto coincide con la categoría o búsqueda. ¡Accede al 'Panel de Diseñadora' en la parte superior para publicar más portafolios!",
    portfolioCategoryAll: "Todos",
    portfolioInquiryText: "¡Hola Lectícia! Vi tu proyecto \"{title}\" en el portafolio de la web y me gustaría solicitar un presupuesto para un proyecto similar.",

    paymentTitle: "Métodos de Pago & Proceso",
    paymentSubtitle: "Trabajo de forma transparente y segura para garantizar tu tranquilidad en cada etapa del proyecto.",
    paymentBankTransfer: "Transferencia Bancaria / Depósito",
    paymentBankTransferDesc: "Acepto pagos directos a través de cuenta bancaria (BAI, BFA, etc.). Se requiere el envío de comprobante.",
    paymentExpress: "Multicaixa Express",
    paymentExpressDesc: "Pago rápido y seguro directamente desde tu móvil usando referencia o el número de teléfono asociado.",
    paymentDeposit: "Señal del 50%",
    paymentDepositDesc: "El proyecto inicia tras el pago del 50% de anticipo, y el 50% restante se abona en la entrega final.",
    paymentStep1Title: "1. Consulta y Presupuesto",
    paymentStep1Desc: "Converso contigo para entender tu proyecto, tus ideas, plazos y definir el presupuesto idóneo.",
    paymentStep2Title: "2. Anticipo y Creación",
    paymentStep2Desc: "Tras la señal del 50%, inicio la creación. Desarrollo las propuestas con base en las necesidades acordadas.",
    paymentStep3Title: "3. Aprobación y Entrega",
    paymentStep3Desc: "Te presento las propuestas. Tras la aprobación y el pago final, entrego los archivos originales en alta calidad.",

    faqsTitle: "Preguntas Frecuentes (40 FAQs)",
    faqsSubtitle: "Encuentra respuestas detalladas a las principales dudas sobre presupuestos, plazos de entrega, formatos de archivos y métodos de pago.",
    faqsSearchPlaceholder: "Busca por palabras clave (Ej: señal, vector, PDF, plazo...)",
    faqsClear: "Limpiar",
    faqsShowing: "Mostrando",
    faqsOf: "de",
    faqsQuestions: "preguntas",
    faqsCategoryLabel: "Categoría:",
    faqsEmpty: "No se encontraron preguntas con los términos introducidos.",
    faqsContactBtn: "Hacer una pregunta por WhatsApp",

    contactTitle: "Solicite un Presupuesto Rápido",
    contactSubtitle: "Complete el formulario a continuación detallando su proyecto. Me pondré en contacto con usted lo antes posible con una propuesta personalizada.",
    contactNameLabel: "Su Nombre Completo",
    contactEmailLabel: "Dirección de E-mail",
    contactPhoneLabel: "Número de Teléfono / WhatsApp",
    contactServiceLabel: "Servicio de Diseño Deseado",
    contactMessageLabel: "Detalles del Proyecto (¿Qué necesita? Ideas, colores, ejemplos...)",
    contactSelectPlaceholder: "Seleccione un servicio...",
    contactBtnSubmit: "Enviar Solicitud de Presupuesto",
    contactSending: "Enviando...",
    contactSuccessTitle: "¡Solicitud Enviada con Éxito!",
    contactSuccessMessage: "¡Gracias por contactarme! Se ha registrado su solicitud de presupuesto. Lectícia Nicolau se comunicará con usted muy pronto por WhatsApp o E-mail.",
    contactBtnClose: "Cerrar Ventana",

    settingsPanelTitle: "Ajustes de Pantalla & Preferencias",
    settingsLanguage: "Idioma del Sitio Web",
    settingsTheme: "Tema de la Aplicación",
    themeLight: "Modo Claro",
    themeDark: "Modo Oscuro",
    themeSystem: "Tema del Sistema",
    closeBtn: "Cerrar Ajustes",
    footerSlogan: "Transformo ideas en identidades visuales"
  }
};
