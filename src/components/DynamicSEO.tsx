import React, { useEffect } from "react";
import { useLanguageTheme } from "../context/LanguageThemeContext";

interface SectionMeta {
  title: string;
  description: string;
  keywords: string;
  ogTitle: string;
  ogDescription: string;
}

interface DynamicSEOProps {
  activeSection?: string;
  currentPage?: string;
}

const SECTION_SEO_MAP: Record<string, { pt: SectionMeta; en: SectionMeta; es: SectionMeta }> = {
  inicio: {
    pt: {
      title: "LNS Creative Design | Designer Gráfica em Angola • Luanda",
      description: "Designer gráfica em Angola especializada em identidade visual, criação de logotipos, social media, web design e materiais publicitários em Luanda. LNS por Lectícia Nicolau.",
      keywords: "Designer gráfica em Angola, Designer gráfico Luanda, Identidade Visual Angola, Criação de Logotipo Luanda, Social Media Angola, Web Design Angola, Flyers Luanda, Design Gráfico Viana",
      ogTitle: "LNS Creative Design | Designer Gráfica em Angola • Luanda",
      ogDescription: "Transformo ideias em identidades visuais que fazem marcas serem lembradas. Estúdio de design e branding em Luanda, Angola."
    },
    en: {
      title: "LNS Creative Design | Graphic Designer in Angola • Visual Identity",
      description: "Professional graphic designer in Angola specialized in visual identity, logo design, social media branding, and web design. Led by Lectícia Nicolau.",
      keywords: "Graphic Designer in Angola, Logo Design Luanda, Visual Identity Angola, Brand Designer Africa, Social Media Design Angola",
      ogTitle: "LNS Creative Design | Graphic Designer in Angola",
      ogDescription: "Transforming ideas into memorable visual identities that stand out. Branding and graphic design in Luanda, Angola."
    },
    es: {
      title: "LNS Creative Design | Diseñadora Gráfica en Angola • Luanda",
      description: "Diseñadora gráfica en Angola especializada en identidad visual, logotipos originales, diseño para redes sociales y páginas web. LNS por Lectícia Nicolau.",
      keywords: "Diseñadora gráfica en Angola, Diseño gráfico Luanda, Identidad visual Angola, Creación de logotipos Luanda",
      ogTitle: "LNS Creative Design | Diseñadora Gráfica en Angola",
      ogDescription: "Transformo ideas en identidades visuales memorables. Estudio de diseño y branding en Luanda, Angola."
    }
  },
  servicos: {
    pt: {
      title: "Serviços de Design Gráfico & Logotipos em Angola | LNS Creative Design",
      description: "Serviços de design gráfico em Luanda: criação de logotipos 100% vetoriais, manual de identidade visual, social media design, landing pages e materiais publicitários para empresas angolanas.",
      keywords: "Serviços de design gráfico Angola, Criar logotipo Luanda, Identidade visual empresas Angola, Social media design Luanda, Web design Angola, Outdoors e flyers Luanda",
      ogTitle: "Serviços de Design Gráfico & Identidade Visual em Angola",
      ogDescription: "Criação de logotipos, identidades visuais completas, social media e web design para empresas em Angola."
    },
    en: {
      title: "Graphic Design & Branding Services in Angola | LNS Creative Design",
      description: "Professional design services in Luanda: custom vector logos, brand manuals, social media post templates, responsive web design, and print materials.",
      keywords: "Design services Angola, Logo creation Luanda, Brand identity services Angola, Social media design Africa",
      ogTitle: "Graphic Design & Branding Services in Angola",
      ogDescription: "Custom vector logos, complete brand guidelines, and high-impact design deliverables."
    },
    es: {
      title: "Servicios de Diseño Gráfico e Identidad Visual en Angola | LNS",
      description: "Servicios de diseño en Luanda: logotipos en vector, manuales de marca, diseño para redes sociales y páginas web comerciales en Angola.",
      keywords: "Servicios de diseño gráfico Angola, Crear logo Luanda, Identidad visual Angola, Social media Luanda",
      ogTitle: "Servicios de Diseño Gráfico e Identidad Visual en Angola",
      ogDescription: "Soluciones de diseño y branding para empresas y emprendedores en Angola."
    }
  },
  portfolio: {
    pt: {
      title: "Portfólio de Design Gráfico & Marcas em Angola | LNS Creative Design",
      description: "Explore o portfólio de projetos e marcas desenvolvidas por designer gráfica em Angola. Logótipos em vetor, identidades visuais de sucesso e materiais promocionais reais.",
      keywords: "Portfólio designer gráfico Angola, Exemplos logotipos Luanda, Cases de branding Angola, Trabalhos de design gráfico Luanda, LNS portfólio",
      ogTitle: "Portfólio de Design Gráfico & Logotipos em Angola | LNS",
      ogDescription: "Conheça os projetos de marcas, embalagens, identidade visual e materiais publicitários criados pela LNS Creative Design em Angola."
    },
    en: {
      title: "Design Portfolio & Brand Case Studies in Angola | LNS Creative Design",
      description: "Explore our creative design portfolio: vector logomarks, complete visual identities, commercial flyers, and digital mockups crafted in Angola.",
      keywords: "Design portfolio Angola, Logo showcase Luanda, Branding case studies Africa, Graphic design examples",
      ogTitle: "Design Portfolio & Brand Case Studies | LNS Creative Design",
      ogDescription: "High-impact visual identity projects and graphic design portfolio from Angola."
    },
    es: {
      title: "Portafolio de Diseño Gráfico y Marcas en Angola | LNS",
      description: "Descubra proyectos reales de identidad visual, logotipos vectoriales y publicidad creados por diseñadora gráfica en Angola.",
      keywords: "Portafolio diseñadora gráfica Angola, Ejemplos de marcas Luanda, Proyectos de branding Angola",
      ogTitle: "Portafolio de Diseño Gráfico y Marcas en Angola | LNS",
      ogDescription: "Proyectos y casos de estudio de diseño visual y branding en Angola."
    }
  },
  "sobre-lns": {
    pt: {
      title: "Sobre a LNS Creative Design | Estúdio de Design em Luanda, Angola",
      description: "Conheça a história, missão e posicionamento da LNS Creative Design, estúdio de design e branding sediado em Viana, Luanda, transformando marcas em Angola.",
      keywords: "Estúdio de design Luanda, Agência de branding Angola, Design gráfico Viana Luanda, LNS Creative Design história",
      ogTitle: "Sobre a LNS Creative Design | Estúdio de Design em Luanda",
      ogDescription: "Transformando ideias em legados visuais inesquecíveis no mercado angolano e internacional."
    },
    en: {
      title: "About LNS Creative Design | Branding Studio in Luanda, Angola",
      description: "Learn about the mission, values, and aesthetic direction of LNS Creative Design, a specialized design studio based in Luanda, Angola.",
      keywords: "About LNS Creative Design, Design studio Angola, Luanda creative agency, African branding studio",
      ogTitle: "About LNS Creative Design | Luanda, Angola",
      ogDescription: "Transforming ideas into unforgettable visual legacies for ambitious businesses."
    },
    es: {
      title: "Sobre LNS Creative Design | Estudio de Diseño en Luanda, Angola",
      description: "Conozca la historia y el propósito de LNS Creative Design, estudio de diseño y branding en Luanda, Angola.",
      keywords: "Estudio de diseño Angola, Agencia creativa Luanda, Historia LNS Creative Design",
      ogTitle: "Sobre LNS Creative Design | Estudio de Diseño en Luanda",
      ogDescription: "Transformando ideas en identidades visuales memorables en Angola."
    }
  },
  sobre: {
    pt: {
      title: "Lectícia Nicolau da Silva | Designer Gráfica Profissional em Angola",
      description: "Perfil de Lectícia Nicolau da Silva, fundadora e designer gráfica na LNS Creative Design em Angola. Especialista em branding, identidade corporativa e comunicação visual.",
      keywords: "Lectícia Nicolau da Silva, Designer gráfica angolana, Quem é Lectícia Nicolau, Perfil designer Luanda, Contratar designer Angola",
      ogTitle: "Lectícia Nicolau da Silva | Designer Gráfica em Angola",
      ogDescription: "Especialista em Identidade Visual, Design de Logotipos e Estratégia de Marca em Luanda, Angola."
    },
    en: {
      title: "Lectícia Nicolau da Silva | Professional Graphic Designer in Angola",
      description: "Meet Lectícia Nicolau da Silva, founder and lead brand designer at LNS Creative Design in Luanda, Angola.",
      keywords: "Lectícia Nicolau, Female graphic designer Angola, Brand designer Luanda, Hire designer Angola",
      ogTitle: "Lectícia Nicolau da Silva | Lead Designer in Angola",
      ogDescription: "Visual identity specialist and founder of LNS Creative Design in Luanda."
    },
    es: {
      title: "Lectícia Nicolau da Silva | Diseñadora Gráfica en Angola",
      description: "Perfil profesional de Lectícia Nicolau da Silva, diseñadora gráfica y fundadora de LNS Creative Design en Luanda, Angola.",
      keywords: "Lectícia Nicolau da Silva, Diseñadora gráfica Luanda, Perfil profesional diseño Angola",
      ogTitle: "Lectícia Nicolau da Silva | Diseñadora Gráfica en Angola",
      ogDescription: "Especialista en identidad visual y creación de marcas en Luanda, Angola."
    }
  },
  processo: {
    pt: {
      title: "Processo de Trabalho & Criação de Marcas | LNS Creative Design Angola",
      description: "Metodologia transparente em 5 etapas: briefing & diagnóstico, direção visual, criação vetorial original, refinamento e entrega de ficheiros mestres em Angola.",
      keywords: "Como criar logotipo Angola, Processo de design gráfico, Briefing identidade visual, Vetores originais designer Luanda",
      ogTitle: "Processo de Trabalho | LNS Creative Design Angola",
      ogDescription: "Do briefing à entrega de ficheiros vetoriais prontos para gráfica e digital sem imprevistos."
    },
    en: {
      title: "Design Process & Methodology | LNS Creative Design Angola",
      description: "A structured 5-step creative workflow: briefing, concept strategy, vector design development, revisions, and final master file packaging.",
      keywords: "Design workflow Angola, Brand development steps, Graphic design methodology",
      ogTitle: "Design Process & Methodology | LNS Creative Design",
      ogDescription: "Structured creative workflow ensuring clarity, speed, and premium quality."
    },
    es: {
      title: "Proceso de Trabajo y Metodología | LNS Creative Design Angola",
      description: "Proceso claro en 5 pasos: diagnóstico, concepto visual, diseño en vector, ajustes y entrega de archivos finales en alta resolución.",
      keywords: "Proceso de diseño gráfico Angola, Metodología branding Luanda",
      ogTitle: "Proceso de Trabajo | LNS Creative Design Angola",
      ogDescription: "Paso a paso para crear la identidad visual de su empresa sin dudas ni retrasos."
    }
  },
  comentarios: {
    pt: {
      title: "Avaliações & Opiniões de Clientes | Designer Gráfica em Angola | LNS",
      description: "Veja o que clientes e parceiros em Luanda e no exterior dizem sobre os trabalhos de design gráfico, logotipos e branding da LNS Creative Design.",
      keywords: "Opiniões LNS Creative Design, Avaliações designer gráfica Angola, Clientes satisfeitos Luanda, Testemunhos design gráfico",
      ogTitle: "Avaliações & Opiniões de Clientes | LNS Creative Design",
      ogDescription: "Depoimentos reais de marcas que transformaram a sua comunicação com a LNS Creative Design."
    },
    en: {
      title: "Client Reviews & Testimonials | Graphic Designer in Angola | LNS",
      description: "Read real client testimonials and reviews about branding, logo design, and creative services by LNS Creative Design in Angola.",
      keywords: "LNS Creative Design reviews, Client testimonials Angola, Graphic designer ratings Luanda",
      ogTitle: "Client Reviews & Testimonials | LNS Creative Design",
      ogDescription: "Genuine feedback from businesses transformed by our visual identity work."
    },
    es: {
      title: "Opiniones y Testimonios de Clientes | LNS Creative Design",
      description: "Vea las opiniones y valoraciones reales de clientes sobre nuestros servicios de diseño gráfico y branding en Angola.",
      keywords: "Opiniones diseñadora gráfica Angola, Testimonios clientes Luanda",
      ogTitle: "Opiniones de Clientes | LNS Creative Design Angola",
      ogDescription: "Experiencias de empresas que elevaron su marca con LNS Creative Design."
    }
  },
  pagamento: {
    pt: {
      title: "Pagamentos Seguros (Multicaixa Express & IBAN) | LNS Creative Design Angola",
      description: "Facilidade de pagamento em Angola: Multicaixa Express, Transferência Bancária (IBAN BAI / BFA) e opções seguras para clientes nacionais e internacionais.",
      keywords: "Pagar designer Multicaixa Express, Pagamentos design gráfico Angola, IBAN BAI BFA Luanda, Pagamento seguro design",
      ogTitle: "Formas de Pagamento Seguras em Angola | LNS Creative Design",
      ogDescription: "Multicaixa Express, transferências bancárias diretas e segurança para contratar os seus serviços de design."
    },
    en: {
      title: "Secure Payment Methods in Angola | LNS Creative Design",
      description: "Convenient payment methods in Angola: Multicaixa Express, direct bank transfers (BAI / BFA), and international arrangements.",
      keywords: "Multicaixa Express design payment, Bank transfer Angola, Secure design payments Luanda",
      ogTitle: "Secure Payment Methods | LNS Creative Design Angola",
      ogDescription: "Easy Multicaixa Express and bank transfer payments for all design projects."
    },
    es: {
      title: "Métodos de Pago Seguros en Angola | LNS Creative Design",
      description: "Facilidades de pago en Angola: Multicaixa Express, transferencias bancarias directas (BAI/BFA) y opciones internacionales.",
      keywords: "Pago con Multicaixa Express Angola, Transferencia bancaria Luanda",
      ogTitle: "Métodos de Pago Seguros | LNS Creative Design",
      ogDescription: "Formas seguras de pago para sus proyectos de diseño en Angola."
    }
  },
  faqs: {
    pt: {
      title: "Perguntas Frequentes sobre Design Gráfico em Angola | LNS FAQs",
      description: "Tire as suas dúvidas sobre prazos de entrega, formatos de ficheiros (AI, SVG, PDF, PNG), pagamentos por fases e direitos de uso de logotipos em Angola.",
      keywords: "Perguntas frequentes design gráfico Angola, Prazos criação logotipo Luanda, Formatos vetoriais design, Direitos autorais marca Angola",
      ogTitle: "Perguntas Frequentes sobre Design Gráfico em Angola | LNS",
      ogDescription: "Respostas claras sobre processos, prazos, entregas vetoriais e pagamentos."
    },
    en: {
      title: "Frequently Asked Questions (FAQs) | LNS Creative Design Angola",
      description: "Answers to common questions about project turnaround times, vector source files (AI/PDF), copyright ownership, and payment schedules.",
      keywords: "Graphic design FAQs Angola, Logo delivery time Luanda, Vector file formats explanation",
      ogTitle: "Frequently Asked Questions | LNS Creative Design",
      ogDescription: "Find fast answers to all your design and branding questions."
    },
    es: {
      title: "Preguntas Frecuentes sobre Diseño en Angola | LNS FAQs",
      description: "Respuestas claras sobre plazos de entrega, formatos vectoriales, derechos de autor y formas de pago en Angola.",
      keywords: "Preguntas frecuentes diseño gráfico Angola, Tiempos de entrega logotipo",
      ogTitle: "Preguntas Frecuentes | LNS Creative Design Angola",
      ogDescription: "Aclare todas sus dudas antes de iniciar su proyecto de diseño."
    }
  },
  contacto: {
    pt: {
      title: "Pedir Orçamento de Design Gráfico em Angola | LNS Creative Design",
      description: "Solicite um orçamento gratuito e personalizado para a sua marca com uma designer gráfica em Angola via WhatsApp ou formulário online. Resposta rápida.",
      keywords: "Pedir orçamento designer gráfica Angola, Contacto designer Luanda, WhatsApp designer gráfico Viana, Cotação identidade visual Angola",
      ogTitle: "Pedir Orçamento de Design Gráfico em Angola | LNS Creative Design",
      ogDescription: "Fale diretamente com a designer Lectícia Nicolau no WhatsApp e receba a sua cotação personalizada."
    },
    en: {
      title: "Request a Design Quote in Angola | LNS Creative Design",
      description: "Get a free, custom graphic design and branding quote in Angola. Direct WhatsApp consultation and instant online inquiry form.",
      keywords: "Design quote Angola, Contact graphic designer Luanda, WhatsApp designer Angola",
      ogTitle: "Request a Design Quote in Angola | LNS Creative Design",
      ogDescription: "Direct consultation on WhatsApp and custom proposal for your brand."
    },
    es: {
      title: "Solicitar Presupuesto de Diseño en Angola | LNS Creative Design",
      description: "Pida su presupuesto de diseño gráfico e identidad visual en Angola a través de WhatsApp o formulario web.",
      keywords: "Pedir presupuesto diseño gráfico Angola, Contacto diseñadora Luanda",
      ogTitle: "Solicitar Presupuesto de Diseño en Angola | LNS",
      ogDescription: "Atención directa por WhatsApp y cotización rápida para su marca."
    }
  },
  rastreamento: {
    pt: {
      title: "Rastreamento de Pedido & Portal do Cliente | LNS Creative Design",
      description: "Acompanhe o estado do seu orçamento e projeto de design em tempo real com o código de referência da LNS Creative Design em Luanda, Angola.",
      keywords: "Acompanhar projeto design Luanda, Estado orçamento LNS, Portal cliente designer Angola, Rastrear pedido design",
      ogTitle: "Rastreamento de Pedido | LNS Creative Design",
      ogDescription: "Consulte o estado do seu orçamento e projeto de design em tempo real."
    },
    en: {
      title: "Project Tracking Portal | LNS Creative Design Angola",
      description: "Track your design project status and quote progress in real-time with your reference code.",
      keywords: "Track design project Luanda, Client portal Angola, Order status LNS",
      ogTitle: "Project Tracking Portal | LNS Creative Design",
      ogDescription: "Real-time project tracking for LNS Creative Design clients."
    },
    es: {
      title: "Seguimiento de Proyecto | LNS Creative Design Angola",
      description: "Consulte el estado de su proyecto y presupuesto en tiempo real con su código de referencia.",
      keywords: "Seguimiento proyecto diseño Luanda, Estado pedido LNS Angola",
      ogTitle: "Seguimiento de Proyecto | LNS Creative Design",
      ogDescription: "Rastree su proyecto de diseño en tiempo real."
    }
  }
};

/**
 * Helper to update or create a meta tag by name or property
 */
function updateMetaTag(attribute: "name" | "property", value: string, content: string) {
  if (typeof document === "undefined") return;
  let element = document.querySelector(`meta[${attribute}="${value}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, value);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content);
}

export default function DynamicSEO({ activeSection: initialSection = "inicio", currentPage = "home" }: DynamicSEOProps) {
  const { language } = useLanguageTheme();
  const langKey = (language === "en" || language === "es" ? language : "pt") as "pt" | "en" | "es";
  const [currentSection, setCurrentSection] = React.useState<string>(initialSection);

  // Sync with prop changes
  useEffect(() => {
    if (initialSection) {
      setCurrentSection(initialSection);
    }
  }, [initialSection]);

  // Listen to custom section change events from navigation and hash changes
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleCustomSection = (e: Event) => {
      const customEvent = e as CustomEvent<{ sectionId: string }>;
      if (customEvent.detail && customEvent.detail.sectionId) {
        setCurrentSection(customEvent.detail.sectionId);
      }
    };

    const handleHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      if (hash && SECTION_SEO_MAP[hash]) {
        setCurrentSection(hash);
      }
    };

    window.addEventListener("lns_section_change", handleCustomSection);
    window.addEventListener("hashchange", handleHashChange);

    // Initial check from hash
    if (window.location.hash) {
      handleHashChange();
    }

    return () => {
      window.removeEventListener("lns_section_change", handleCustomSection);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  // Autonomous IntersectionObserver for landing page sections
  useEffect(() => {
    if (typeof window === "undefined" || currentPage !== "home" || !("IntersectionObserver" in window)) return;

    const sectionIds = Object.keys(SECTION_SEO_MAP);
    
    const observerOptions: IntersectionObserverInit = {
      root: null,
      rootMargin: "-100px 0px -40% 0px",
      threshold: [0.2, 0.5],
    };

    const handleIntersect: IntersectionObserverCallback = (entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (visible.length > 0) {
        visible.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const targetId = visible[0].target.id;
        if (targetId && SECTION_SEO_MAP[targetId]) {
          setCurrentSection(targetId);
        }
      }
    };

    const observer = new IntersectionObserver(handleIntersect, observerOptions);

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => {
      observer.disconnect();
    };
  }, [currentPage]);

  useEffect(() => {
    if (typeof document === "undefined") return;

    // Special pages SEO
    if (currentPage === "admin") {
      document.title = "Painel Administrativo | LNS Creative Design";
      updateMetaTag("name", "robots", "noindex, nofollow");
      return;
    }

    if (currentPage === "client-portal") {
      document.title = "Portal Privado do Cliente | LNS Creative Design";
      updateMetaTag("name", "robots", "noindex, nofollow");
      return;
    }

    // Standard Landing sections SEO
    const sectionKey = SECTION_SEO_MAP[currentSection] ? currentSection : "inicio";
    const meta = SECTION_SEO_MAP[sectionKey][langKey];

    // 1. Update Document Title
    document.title = meta.title;

    // 2. Update Core Meta Tags
    updateMetaTag("name", "title", meta.title);
    updateMetaTag("name", "description", meta.description);
    updateMetaTag("name", "keywords", meta.keywords);
    updateMetaTag("name", "robots", "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1");

    // 3. Update Open Graph Meta Tags
    updateMetaTag("property", "og:title", meta.ogTitle);
    updateMetaTag("property", "og:description", meta.ogDescription);
    const currentUrl = typeof window !== "undefined" 
      ? `${window.location.origin}${window.location.pathname}${sectionKey !== "inicio" ? `#${sectionKey}` : ""}`
      : "https://ais-dev-6r3o5bwo42k2h62rfbs5o5-495973871723.europe-west2.run.app/";
    updateMetaTag("property", "og:url", currentUrl);

    // 4. Update Twitter Card Meta Tags
    updateMetaTag("name", "twitter:title", meta.ogTitle);
    updateMetaTag("name", "twitter:description", meta.ogDescription);

    // 5. Update Canonical link
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = currentUrl;

    // 6. Inject dynamic WebPage JSON-LD Breadcrumb / Schema for Google Crawlers
    let dynamicScript = document.getElementById("dynamic-section-schema") as HTMLScriptElement | null;
    if (!dynamicScript) {
      dynamicScript = document.createElement("script");
      dynamicScript.id = "dynamic-section-schema";
      dynamicScript.type = "application/ld+json";
      document.head.appendChild(dynamicScript);
    }

    const jsonLdPayload = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "name": meta.title,
      "description": meta.description,
      "url": currentUrl,
      "inLanguage": langKey === "en" ? "en" : langKey === "es" ? "es" : "pt-AO",
      "isPartOf": {
        "@type": "WebSite",
        "name": "LNS Creative Design",
        "url": typeof window !== "undefined" ? window.location.origin : "https://ais-dev-6r3o5bwo42k2h62rfbs5o5-495973871723.europe-west2.run.app"
      },
      "about": {
        "@type": "Thing",
        "name": "Design Gráfico e Identidade Visual em Angola",
        "description": "Serviços profissionais de design gráfico e branding por Lectícia Nicolau da Silva em Luanda, Angola"
      }
    };

    dynamicScript.textContent = JSON.stringify(jsonLdPayload);

  }, [currentSection, currentPage, langKey]);

  return null;
}
