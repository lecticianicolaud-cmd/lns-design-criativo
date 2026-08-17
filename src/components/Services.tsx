import React, { useState } from "react";
import { INITIAL_SERVICES } from "../data";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { motion, AnimatePresence } from "motion/react";
import { 
  PenTool,
  Palette,
  Share2,
  LayoutTemplate,
  Image,
  Monitor,
  Contact,
  Box,
  Mail,
  Check, 
  MessageSquare,
  Sparkles,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Globe,
  Award,
  FileText
} from "lucide-react";
import ScrollReveal from "./ScrollReveal";

// 6 Core Commercial Pillars recommended in the audit
const COMMERCIAL_SERVICES = [
  {
    id: "design_grafico",
    icon: <Palette className="h-6 w-6 text-amber-500" />,
    name: "Design Gráfico",
    tagline: "Flyers, cartazes, banners e peças promocionais",
    desc: "Criação de materiais gráficos de alto impacto visual para eventos, lançamentos e campanhas publicitárias com rigor técnico.",
    deliverables: [
      "Flyers promocionais e cartazes para impressão e digital",
      "Banners estáticos e dinâmicos para web",
      "Tratamento visual e fotomontagens de alta precisão",
      "Ficheiros prontos para gráfica em alta resolução (PDF/X)"
    ],
    highlight: false
  },
  {
    id: "identidade_visual",
    icon: <PenTool className="h-6 w-6 text-zinc-950 dark:text-amber-400" />,
    name: "Identidade Visual & Logotipos",
    tagline: "Logotipo exclusivo, paleta, tipografia e manual",
    desc: "Construção de uma identidade visual única e memorável que transmite autoridade e conecta a sua marca aos clientes certos.",
    deliverables: [
      "Logótipo 100% original vetorizado (AI, SVG, PDF)",
      "Manual de Identidade Visual com regras de uso",
      "Paleta de cores primárias/secundárias e guia tipográfico",
      "Design de cartões de visita e papelaria institucional"
    ],
    highlight: true
  },
  {
    id: "social_media",
    icon: <Share2 className="h-6 w-6 text-amber-500" />,
    name: "Social Media Design",
    tagline: "Artes, campanhas e identidade para redes",
    desc: "Design de posts, stories e capas com linguagem visual coerente para elevar a presença da sua empresa no Instagram, Facebook e WhatsApp.",
    deliverables: [
      "Packs de posts e stories alinhados à identidade da marca",
      "Design de capas para redes sociais e destaques",
      "Templates editáveis e padronização visual",
      "Artes promocionais para WhatsApp Status e catálogo"
    ],
    highlight: false
  },
  {
    id: "web_design",
    icon: <Globe className="h-6 w-6 text-amber-500" />,
    name: "Web Design & Landing Pages",
    tagline: "Sites institucionais e páginas comerciais",
    desc: "Desenvolvimento de páginas web modernas, responsivas e focadas em conversão para apresentar os seus serviços com profissionalismo.",
    deliverables: [
      "Landing pages comerciais de alta conversão",
      "Sites institucionais elegantes e rápidos",
      "Layout 100% otimizado para telemóveis e computadores",
      "Integração direta com WhatsApp e formulários"
    ],
    highlight: false
  },
  {
    id: "materiais_publicitarios",
    icon: <Box className="h-6 w-6 text-amber-500" />,
    name: "Materiais Publicitários & Editorial",
    tagline: "Menus, outdoors, brochuras e catálogos",
    desc: "Peças publicitárias para impressão de pequeno e grande formato que valorizam os seus produtos nos pontos de contacto físicos.",
    deliverables: [
      "Design de ementas/menus para restauração",
      "Outdoors, lonas publicitárias e roll-up banners",
      "Catálogos comerciais e brochuras institucionais",
      "Embalagens, etiquetas e sacos personalizados"
    ],
    highlight: false
  }
];

export default function Services() {
  const { language, t } = useLanguageTheme();
  const [showAllServicesTab, setShowAllServicesTab] = useState(false);
  const [activeTabId, setActiveTabId] = useState(INITIAL_SERVICES[0].id);

  const handleServiceInquiry = (serviceName: string) => {
    window.dispatchEvent(new CustomEvent("lns_prefill_quote", {
      detail: {
        projectType: serviceName,
        description: `Olá Lectícia! Tenho interesse no serviço de "${serviceName}" e gostaria de receber uma proposta personalizada.`,
        contactType: "WhatsApp"
      }
    }));
  };

  return (
    <section id="servicos" className="border-t border-stone-200 dark:border-zinc-900 bg-stone-50 dark:bg-zinc-950 px-4 py-24 sm:px-6 lg:px-8 overflow-hidden transition-colors duration-300 snap-start">
      <div className="mx-auto max-w-7xl">
        
        {/* Section Heading */}
        <ScrollReveal direction="up" duration={0.7}>
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-mono font-bold uppercase tracking-wider border border-amber-500/30 mb-4 shadow-sm">
              <Sparkles size={14} /> 
              {language === "en" ? "What We Do" : language === "es" ? "Servicios Comerciales" : "Serviços Estratégicos"}
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-stone-900 dark:text-white font-sans">
              {language === "en" ? "Design & Branding Built for Growth" : "Soluções Visuais que Vendem e Valorizam a Sua Marca"}
            </h2>
            <p className="mt-4 text-stone-600 dark:text-zinc-400 text-sm sm:text-base md:text-lg font-medium leading-relaxed">
              {language === "en"
                ? "Explore our core services designed to turn visual ideas into tangible commercial authority."
                : "Cada serviço é pensado para resolver um desafio de comunicação e transformar a percepção de valor da sua empresa perante os clientes."}
            </p>
          </div>
        </ScrollReveal>

        {/* 6 Structured Commercial Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
          {COMMERCIAL_SERVICES.map((srv, idx) => (
            <ScrollReveal key={srv.id} direction="up" duration={0.5 + idx * 0.08}>
              <div className={`h-full rounded-3xl p-7 flex flex-col justify-between transition-all duration-300 relative group ${
                srv.highlight
                  ? "bg-gradient-to-b from-stone-900 via-zinc-900 to-zinc-950 text-white border-2 border-amber-500 shadow-xl shadow-amber-500/10"
                  : "bg-white dark:bg-zinc-900/40 text-stone-900 dark:text-white border border-stone-200 dark:border-zinc-800/80 hover:border-amber-500/50 shadow-sm"
              }`}>
                
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-105 ${
                      srv.highlight
                        ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/20"
                        : "bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400"
                    }`}>
                      {srv.icon}
                    </div>

                    {srv.highlight && (
                      <span className="font-mono text-[10px] font-bold uppercase tracking-wider bg-amber-400 text-zinc-950 px-3 py-1 rounded-full shadow-sm">
                        {language === "en" ? "Flagship" : "Mais Solicitado"}
                      </span>
                    )}
                  </div>

                  <h3 className="font-sans text-xl font-bold tracking-tight">{srv.name}</h3>
                  <p className={`font-mono text-xs mt-1 font-semibold ${
                    srv.highlight ? "text-amber-400" : "text-amber-600 dark:text-amber-400"
                  }`}>
                    {srv.tagline}
                  </p>

                  <p className={`mt-3 font-sans text-xs leading-relaxed font-medium ${
                    srv.highlight ? "text-zinc-300" : "text-stone-600 dark:text-zinc-400"
                  }`}>
                    {srv.desc}
                  </p>

                  <div className="my-5 border-t border-stone-200/60 dark:border-zinc-800" />

                  {/* Deliverables */}
                  <ul className="space-y-2.5 mb-6">
                    {srv.deliverables.map((item, dIdx) => (
                      <li key={dIdx} className="flex items-start gap-2.5 text-xs font-medium">
                        <div className={`mt-0.5 h-3.5 w-3.5 rounded-full flex items-center justify-center shrink-0 ${
                          srv.highlight ? "bg-amber-400 text-zinc-950" : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                        }`}>
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </div>
                        <span className={srv.highlight ? "text-zinc-200" : "text-stone-700 dark:text-zinc-300"}>
                          {item}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Direct High-Conversion Button: 'Quero este serviço' */}
                <div className="pt-4 border-t border-stone-200/60 dark:border-zinc-800">
                  <button
                    onClick={() => handleServiceInquiry(srv.name)}
                    className={`w-full py-3.5 px-5 rounded-xl font-sans text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      srv.highlight
                        ? "bg-gradient-to-r from-amber-400 to-yellow-400 text-zinc-950 hover:brightness-110 shadow-lg shadow-amber-500/25"
                        : "bg-amber-500/10 hover:bg-amber-500 text-amber-800 dark:text-amber-400 hover:text-zinc-950 border border-amber-500/30 hover:border-amber-500"
                    }`}
                  >
                    <MessageSquare className="h-4 w-4" />
                    <span>{language === "en" ? "I want this service" : "Quero este serviço"}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Expandable Deep-Dive Technical Catalog Button */}
        <div className="mt-12 text-center">
          <button
            onClick={() => setShowAllServicesTab(!showAllServicesTab)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/60 hover:bg-stone-100 dark:hover:bg-zinc-800 text-stone-800 dark:text-zinc-300 text-xs font-bold transition-all cursor-pointer shadow-sm"
          >
            <FileText className="h-4 w-4 text-amber-500" />
            <span>
              {showAllServicesTab 
                ? (language === "en" ? "Hide detailed catalog tabs" : "Ocultar catálogo técnico detalhado")
                : (language === "en" ? "View granular item specifications & formats" : "Ver especificações técnicas detalhadas de todos os formatos")}
            </span>
            {showAllServicesTab ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>

        {/* Detailed technical interactive tab module (Expandable) */}
        <AnimatePresence>
          {showAllServicesTab && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.4 }}
              className="mt-8 pt-8 border-t border-stone-200 dark:border-zinc-900 overflow-hidden"
            >
              <div className="text-center max-w-xl mx-auto mb-8">
                <h3 className="font-sans text-xl font-bold text-stone-900 dark:text-white">
                  {language === "en" ? "Detailed Specifications & Formats" : "Especificações por Tipo de Formato"}
                </h3>
                <p className="font-sans text-xs text-stone-600 dark:text-zinc-400 mt-1 font-medium">
                  {language === "en" 
                    ? "Click on any category below to review deliverables, file types, and turnaround items."
                    : "Selecione uma categoria para consultar entregáveis detalhados, formatos de ficheiro e resolução."}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Tabs Menu */}
                <div className="lg:col-span-4 flex flex-row overflow-x-auto lg:overflow-x-visible lg:flex-col gap-2 pb-4 lg:pb-0 scrollbar-none snap-x">
                  {INITIAL_SERVICES.map((s) => {
                    const isActive = s.id === activeTabId;
                    return (
                      <button
                        key={s.id}
                        onClick={() => setActiveTabId(s.id)}
                        className={`flex items-center gap-3 rounded-xl px-4 py-3 font-sans text-xs font-semibold transition-all shrink-0 text-left cursor-pointer border ${
                          isActive
                            ? "bg-amber-500/10 border-amber-500/60 text-amber-700 dark:text-amber-400 shadow-sm"
                            : "bg-white dark:bg-zinc-900/40 border-stone-200 dark:border-zinc-900 text-stone-700 dark:text-zinc-400 hover:bg-stone-100 dark:hover:bg-zinc-900"
                        }`}
                      >
                        <span className="font-bold">{s.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tab Detail Panel */}
                <div className="lg:col-span-8">
                  {(() => {
                    const selected = INITIAL_SERVICES.find(s => s.id === activeTabId) || INITIAL_SERVICES[0];
                    return (
                      <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 p-6 sm:p-8">
                        <div className="flex items-center justify-between pb-4 border-b border-stone-200 dark:border-zinc-800">
                          <div>
                            <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-500 uppercase tracking-wider">
                              {language === "en" ? "Technical Deliverable" : "Entregável Técnico"}
                            </span>
                            <h4 className="font-sans text-xl font-bold text-stone-900 dark:text-white mt-0.5">{selected.name}</h4>
                          </div>
                          
                          <button
                            onClick={() => handleServiceInquiry(selected.name)}
                            className="px-4 py-2 rounded-xl bg-amber-500 text-zinc-950 font-sans text-xs font-bold hover:brightness-110 cursor-pointer"
                          >
                            {language === "en" ? "Inquire" : "Pedir Cotação"}
                          </button>
                        </div>

                        <p className="mt-4 font-sans text-xs sm:text-sm text-stone-700 dark:text-zinc-300 leading-relaxed font-medium">
                          {selected.description}
                        </p>

                        <div className="mt-6">
                          <h5 className="font-sans text-xs font-bold text-stone-900 dark:text-white uppercase tracking-wider mb-3">
                            {language === "en" ? "Deliverables Included:" : "Itens Incluídos no Pacote:"}
                          </h5>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {selected.benefits.map((b, bIdx) => (
                              <div key={bIdx} className="flex items-start gap-2 text-xs text-stone-700 dark:text-zinc-300 font-medium">
                                <div className="mt-0.5 h-3.5 w-3.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                  <Check className="h-2.5 w-2.5 stroke-[3]" />
                                </div>
                                <span>{b}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </section>
  );
}
