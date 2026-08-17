import React from "react";
import { FAQItem } from "../types";
import { INITIAL_FAQS } from "../data";
import { HelpCircle, ChevronDown, ChevronUp, Search, MessageSquare } from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import ScrollReveal from "./ScrollReveal";

// Translated questions and answers for the most important FAQs to keep the experience exceptionally high quality
const FAQ_TRANSLATIONS: Record<string, Record<number, { question: string; answer: string }>> = {
  en: {
    1: {
      question: "Who is responsible for LNS Creative Design?",
      answer: "LNS Creative Design is led by graphic designer Lectícia Nicolau da Silva, specializing in the creation of high-impact visual identities and professional merchandising in Angola."
    },
    2: {
      question: "What are the main graphic design services offered?",
      answer: "I offer a wide range of services: logo design, complete visual identity, social media design, flyers, posters, banners, business cards, custom template design, and exclusive invitations."
    },
    3: {
      question: "Where is LNS Creative Design based?",
      answer: "I am located in Viana, Luanda, Angola, but operate fully digitally, serving clients from any Angolan province and internationally."
    },
    4: {
      question: "Do you serve clients outside Luanda or outside Angola?",
      answer: "Yes! As a digital design studio, I serve clients in all provinces of Angola (such as Benguela, Huambo, Cabinda, Lubango, etc.) and international clients. Final files are delivered digitally and securely."
    },
    5: {
      question: "How can I view your portfolio of completed works?",
      answer: "You can explore my primary works directly in the 'Portfolio' section of this website or on my Instagram profile @lecticianicolaudasilva08."
    },
    11: {
      question: "How does the logo creation process work?",
      answer: "The process involves 4 steps: 1) Briefing (collecting business details and preferences), 2) Research and Concept Creation, 3) Concept Presentation, and 4) Revisions and final file delivery."
    },
    12: {
      question: "What is included in the full Visual Identity service?",
      answer: "It typically includes the main logo, secondary logos (submarks), official color palette with HEX/RGB codes, selected typography (fonts), brand patterns, and digital application mockups."
    },
    13: {
      question: "How many revisions can I request for a project?",
      answer: "I guarantee flexibility so you are 100% satisfied. I generally offer up to 3 to 5 rounds of revisions included in the base budget, depending on the contracted package."
    },
    14: {
      question: "How long does it take to develop a logo?",
      answer: "The average delivery time for the first logo concepts is 3 to 7 business days after confirming the downpayment and completing the briefing."
    },
    18: {
      question: "Do you provide physical printing of materials (flyers, cards, etc.)?",
      answer: "Physical printing depends on the preference of each client. I can deliver only the high-definition digital files ready for your trusted print shop, or handle the entire printing and physical delivery process myself. Please note that there will be an additional fee associated with printing and delivery, varying based on your location."
    },
    21: {
      question: "How can I request a custom quote?",
      answer: "You can request a quote by filling out the interactive form on this website or by contacting Lectícia directly via WhatsApp."
    },
    22: {
      question: "What payment methods do you accept?",
      answer: "I accept bank transfers, Multicaixa Express payments, direct bank deposits in Angolan banks, and in-person cash payments exclusively for scheduled meetings in Luanda."
    },
    23: {
      question: "How does the payment schedule work?",
      answer: "I operate on a 50/50 standard payment term. A 50% downpayment is required to start the project, and the remaining 50% is paid upon design approval, prior to file delivery."
    },
    24: {
      question: "Are bank details listed publicly on the website?",
      answer: "No. For maximum security, bank details (IBAN) are not listed publicly. Please request them directly from the designer via WhatsApp."
    },
    31: {
      question: "In what file formats are the final designs delivered?",
      answer: "I deliver fully editable vector files (AI, SVG, PDF) along with high-definition preview images (PNG, JPEG) uploaded to a secure Google Drive folder."
    },
    32: {
      question: "Will I have permanent access to the files on Google Drive?",
      answer: "Yes, your files will remain hosted securely on Google Drive, and you can download them whenever you need them."
    }
  },
  es: {
    1: {
      question: "¿Quién es la responsable de LNS Creative Design?",
      answer: "LNS Creative Design está liderada por la diseñadora gráfica Lectícia Nicolau da Silva, especialista en la creación de identidades visuales de gran impacto y merchandising profesional en Angola."
    },
    2: {
      question: "¿Cuáles son los principales servicios de diseño gráfico ofrecidos?",
      answer: "Ofrezco una amplia gama de servicios: creación de logotipos, identidad visual completa, diseño para redes sociales, flyers, carteles, banners, tarjetas de visita, diseño de plantillas personalizadas e invitaciones exclusivas."
    },
    3: {
      question: "¿Dónde tiene su sede LNS Creative Design?",
      answer: "Estoy ubicada en Viana, Luanda, Angola, pero funciono de forma totalmente digital, atendiendo a clientes de cualquier provincia angoleña e internacionalmente."
    },
    4: {
      question: "¿Atiende a clientes fuera de Luanda o fuera de Angola?",
      answer: "¡Sí! Al ser un estudio de diseño digital, atiendo a clientes en todas las provincias de Angola (como Benguela, Huambo, Cabinda, Lubango, etc.) y también clientes internacionales. El envío de los archivos finales es digital y seguro."
    },
    5: {
      question: "¿Cómo puedo ver el portafolio de trabalhos ya realizados?",
      answer: "Puede explorar mis principales trabajos directamente en la sección 'Portafolio' de este sitio web o en mi perfil de Instagram @lecticianicolaudasilva08."
    },
    11: {
      question: "¿Cómo funciona el proceso de creación de un logotipo?",
      answer: "O proceso consta de 4 pasos: 1) Briefing (recopilación de información y preferencias), 2) Investigación y Creación de Conceptos, 3) Presentación de Propuestas, y 4) Ajustes y Entrega de archivos finales."
    },
    12: {
      question: "¿Qué se incluye en el servicio de Identidad Visual completa?",
      answer: "Normalmente incluye el logotipo principal, logotipos secundarios (submarcas), paleta de colores oficial con códigos HEX/RGB, tipografía seleccionada, patrones de marca y simulaciones digitales (mockups) de aplicación."
    },
    13: {
      question: "¿Cuántas modificaciones o revisiones puedo solicitar en un proyecto?",
      answer: "Garantizo flexibilidad para que quede 100% satisfecho. Generalmente ofrezco de 3 a 5 rondas de modificaciones incluidas en el presupuesto base, según el paquete contratado."
    },
    14: {
      question: "¿Cuánto tiempo toma el desarrollo de un logotipo?",
      answer: "El plazo promedio de entrega para las primeras propuestas de logotipo es de 3 a 7 días hábiles tras confirmar el pago inicial y completar el briefing."
    },
    18: {
      question: "¿Realiza la impresión física de los materiales (flyers, tarjetas, etc.)?",
      answer: "La impresión física depende de la preferencia de cada cliente. Puedo entregar solo los archivos digitales listos para imprimir en su gráfica de confianza, o encargarme de todo el proceso de impresión y entrega física. Tenga en cuenta que habrá una tarifa adicional por la impresión y entrega del material, la cual varía según su ubicación."
    },
    21: {
      question: "¿Cómo puedo solicitar un presupuesto personalizado?",
      answer: "Puede solicitar un presupuesto completando el formulario interactivo en este sitio o contactando directamente a Lectícia a través de WhatsApp."
    },
    22: {
      question: "¿Qué métodos de pago se aceptan?",
      answer: "Acepto transferencias bancarias, pagos por Multicaixa Express, depósitos bancarios directos en Angola y pagos en efectivo presenciales únicamente para reuniones programadas en Luanda."
    },
    23: {
      question: "¿Cómo funciona el calendario de pagos?",
      answer: "Trabajo con el método estándar 50/50. Se requiere un anticipo del 50% para comenzar el proyecto, y el 50% restante se paga tras la aprobación del diseño, antes del envío de los archivos."
    },
    24: {
      question: "¿Las coordenadas bancarias se encuentran públicas en la web?",
      answer: "No. Por motivos de seguridad, las coordenadas bancarias (IBAN) no se muestran públicamente. Solicítelas directamente a la diseñadora por WhatsApp."
    },
    31: {
      question: "¿En qué formatos de archivo se entregan los diseños finales?",
      answer: "Entrego archivos vectoriales totalmente editables (AI, SVG, PDF) junto con imágenes de alta definición (PNG, JPEG) cargadas en una carpeta segura de Google Drive."
    },
    32: {
      question: "¿Tendré acceso permanente a los archivos en Google Drive?",
      answer: "Sí, sus archivos permanecerán alojados de forma segura en Google Drive y podrá descargarlos siempre que lo necesite."
    }
  }
};

export default function FAQs() {
  const { language, t } = useLanguageTheme();
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState(language === "en" ? "All" : language === "es" ? "Todos" : "Todos");
  const [openFaqId, setOpenFaqId] = React.useState<number | null>(null);
  const [showAll, setShowAll] = React.useState(false);

  // Sync category and reset showAll on language/category switch
  React.useEffect(() => {
    setSelectedCategory(language === "en" ? "All" : language === "es" ? "Todos" : "Todos");
    setShowAll(false);
  }, [language]);

  React.useEffect(() => {
    setShowAll(false);
  }, [selectedCategory, searchQuery]);

  const categories = [
    language === "en" ? "All" : language === "es" ? "Todos" : "Todos",
    language === "en" ? "General" : language === "es" ? "General" : "Geral",
    language === "en" ? "Creative Process" : language === "es" ? "Proceso Creativo" : "Processo Criativo",
    language === "en" ? "Payments & Quotes" : language === "es" ? "Pagos y Cotizaciones" : "Pagamentos & Orçamentos",
    language === "en" ? "Formats & Delivery" : language === "es" ? "Formatos y Entrega" : "Formatos & Entrega"
  ];

  // Helper to get translated question/answer or fall back to default
  const getFaqData = (faq: FAQItem) => {
    if (language !== "pt" && FAQ_TRANSLATIONS[language]?.[faq.id]) {
      return FAQ_TRANSLATIONS[language][faq.id];
    }
    return { question: faq.question, answer: faq.answer };
  };

  // Helper to translate category badge
  const getTranslatedCategoryBadge = (cat: string) => {
    if (cat === "Geral") return language === "en" ? "General" : language === "es" ? "General" : "Geral";
    if (cat === "Processo Criativo") return language === "en" ? "Creative Process" : language === "es" ? "Proceso Creativo" : "Processo Criativo";
    if (cat === "Pagamentos & Orçamentos") return language === "en" ? "Payments & Quotes" : language === "es" ? "Pagos y Cotizaciones" : "Pagamentos & Orçamentos";
    if (cat === "Formatos & Entrega") return language === "en" ? "Formats & Delivery" : language === "es" ? "Formatos y Entrega" : "Formatos & Entrega";
    return cat;
  };

  // Filter FAQs based on category tab and search query
  const filteredFaqs = INITIAL_FAQS.filter((faq) => {
    let ptCategory = "Todos";
    if (selectedCategory === "General") ptCategory = "Geral";
    else if (selectedCategory === "Creative Process" || selectedCategory === "Proceso Creativo") ptCategory = "Processo Criativo";
    else if (selectedCategory === "Payments & Quotes" || selectedCategory === "Pagos y Cotizaciones") ptCategory = "Pagamentos & Orçamentos";
    else if (selectedCategory === "Formats & Delivery" || selectedCategory === "Formatos y Entrega") ptCategory = "Formatos & Entrega";

    const matchesCategory = selectedCategory === "All" || selectedCategory === "Todos" || faq.category === ptCategory;

    const faqData = getFaqData(faq);
    const matchesSearch = 
      faqData.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faqData.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesCategory && matchesSearch;
  });

  const visibleFaqs = showAll ? filteredFaqs : filteredFaqs.slice(0, 5);

  const handleToggleFaq = (id: number) => {
    setOpenFaqId(openFaqId === id ? null : id);
  };

  const handleContactWhatsApp = () => {
    const text = encodeURIComponent("Olá Lectícia! Tenho uma dúvida sobre os serviços de design que não está listada nas FAQs.");
    window.open(`https://wa.me/244945915082?text=${text}`, "_blank");
  };

  return (
    <section id="faqs" className="border-t border-stone-200 dark:border-zinc-900 bg-stone-50 dark:bg-zinc-950 px-4 py-24 sm:px-6 lg:px-8 transition-colors duration-300 snap-start">
      <ScrollReveal direction="up" duration={0.85}>
        <div className="mx-auto max-w-4xl">
          
          {/* Heading */}
          <div className="text-center mb-12">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-500">
              {language === "en" ? "Complete Library" : language === "es" ? "Biblioteca Completa" : "Biblioteca Completa"}
            </span>
            <h2 className="mt-2 font-sans text-3xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-4xl">
              {t.faqsTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-xl font-sans text-sm text-stone-600 dark:text-zinc-400 font-medium">
              {t.faqsSubtitle}
            </p>
          </div>


        {/* Search & Category Filter Controls */}
        <div className="space-y-4 mb-8">
          
          {/* Search box */}
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-400 dark:text-zinc-500" />
            <input
              type="text"
              placeholder={t.faqsSearchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 py-3.5 pl-12 pr-4 font-sans text-sm text-stone-900 dark:text-zinc-300 placeholder-stone-400 dark:placeholder-zinc-500 outline-none transition-colors focus:border-amber-500"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 font-sans text-xs text-stone-500 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                {t.faqsClear}
              </button>
            )}
          </div>

          {/* Quick Category Tabs */}
          <div className="flex flex-wrap gap-2 pb-2 overflow-x-auto scrollbar-none border-b border-stone-200 dark:border-zinc-900/50">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-lg px-3.5 py-1.5 font-sans text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                  selectedCategory === cat
                    ? "bg-amber-500 text-zinc-950 font-bold"
                    : "bg-white dark:bg-zinc-900/50 text-stone-700 dark:text-zinc-400 border border-stone-200 dark:border-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-900 hover:text-stone-900 dark:hover:text-white"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

        </div>

        {/* FAQs Counter */}
        <div className="mb-4 flex items-center justify-between text-xs font-mono text-stone-500 dark:text-zinc-500">
          <span>{t.faqsShowing} {filteredFaqs.length} {t.faqsOf} {INITIAL_FAQS.length} {t.faqsQuestions}</span>
          {selectedCategory !== (language === "en" ? "All" : language === "es" ? "Todos" : "Todos") && (
            <span>{t.faqsCategoryLabel} {selectedCategory}</span>
          )}
        </div>

        {/* Accordion List */}
        {filteredFaqs.length === 0 ? (
          <div className="text-center py-12 rounded-xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/10">
            <HelpCircle className="mx-auto h-8 w-8 text-stone-400 dark:text-zinc-650 mb-2" />
            <p className="font-sans text-sm text-stone-600 dark:text-zinc-400 font-medium">{t.faqsEmpty}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleFaqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              const faqData = getFaqData(faq);
              return (
                <div 
                  key={faq.id} 
                  className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                    isOpen 
                      ? "border-amber-500/60 bg-amber-500/5 dark:bg-zinc-900/30 shadow-sm" 
                      : "border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/10 hover:border-stone-300 dark:hover:border-zinc-700"
                  }`}
                >
                  {/* Accordion Header */}
                  <button
                    onClick={() => handleToggleFaq(faq.id)}
                    className="w-full flex items-center justify-between p-5 text-left gap-4 font-sans font-semibold text-sm sm:text-base text-stone-900 dark:text-zinc-200 hover:text-amber-700 dark:hover:text-white cursor-pointer"
                  >
                    <div className="flex items-start gap-3">
                      <span className="font-mono text-xs text-amber-600 dark:text-amber-500 mt-1 font-bold">
                        {String(faq.id).padStart(2, '0')}.
                      </span>
                      <span>{faqData.question}</span>
                    </div>
                    <div className="shrink-0 text-stone-400 dark:text-zinc-500">
                      {isOpen ? <ChevronUp className="h-4 w-4 text-amber-600 dark:text-amber-400" /> : <ChevronDown className="h-4 w-4" />}
                    </div>
                  </button>

                  {/* Accordion Content */}
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 border-t border-stone-200 dark:border-zinc-900 font-sans text-xs sm:text-sm text-stone-700 dark:text-zinc-400 leading-relaxed bg-stone-50/50 dark:bg-zinc-950/20 font-medium">
                      <div className="mb-2 inline-block rounded bg-stone-200 dark:bg-zinc-900 px-2 py-0.5 font-mono text-[9px] font-bold text-stone-600 dark:text-zinc-500 uppercase tracking-wide">
                        {getTranslatedCategoryBadge(faq.category)}
                      </div>
                      <p>{faqData.answer}</p>
                    </div>
                  )}
                </div>
              );
            })}

            {/* "Ver mais" / "Ver menos" Toggle Button */}
            {filteredFaqs.length > 5 && (
              <div className="mt-6 flex justify-center">
                <button
                  onClick={() => setShowAll(!showAll)}
                  className="px-6 py-3 rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40 hover:bg-stone-100 dark:hover:bg-zinc-900 text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 font-sans text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 shadow-sm"
                >
                  {showAll ? (
                    <>
                      <ChevronUp className="h-4 w-4" />
                      <span>{language === "en" ? "Show Less" : language === "es" ? "Ver Menos" : "Ver Menos"}</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown className="h-4 w-4" />
                      <span>
                        {language === "en" 
                          ? `Show More (+${filteredFaqs.length - 5} questions)` 
                          : language === "es" 
                          ? `Ver Más (+${filteredFaqs.length - 5} preguntas)` 
                          : `Ver Mais (+${filteredFaqs.length - 5} perguntas)`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        {/* FAQ footer helper */}
        <div className="mt-12 text-center rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/20 p-6 sm:p-8 shadow-sm">
          <h3 className="font-sans text-base sm:text-lg font-bold text-stone-900 dark:text-white">
            {language === "en" ? "Still have questions?" : language === "es" ? "¿Aún tienes dudas?" : "Ainda tem alguma dúvida?"}
          </h3>
          <p className="font-sans text-xs sm:text-sm text-stone-600 dark:text-zinc-400 mt-2 max-w-md mx-auto leading-normal font-medium">
            {language === "en" 
              ? "If your question is not listed in our 40 FAQs library, send us a direct message on WhatsApp for instant clarification."
              : language === "es"
              ? "Si su pregunta no se encuentra en nuestra biblioteca de 40 FAQs, envíenos un mensaje directo por WhatsApp para una aclaración inmediata."
              : "Se a sua pergunta não está listada na nossa biblioteca de 40 FAQs, envie-nos uma mensagem direta pelo WhatsApp para obter um esclarecimento imediato."}
          </p>
          <button
            onClick={handleContactWhatsApp}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-white dark:bg-zinc-900 border border-stone-300 dark:border-zinc-800 hover:border-amber-500 text-amber-700 dark:text-amber-400 font-sans text-xs font-black uppercase tracking-wider px-5 py-3 transition-all cursor-pointer shadow-sm"
          >
            <MessageSquare className="h-4 w-4 fill-current" />
            <span>{t.faqsContactBtn}</span>
          </button>
        </div>

      </div>
      </ScrollReveal>
    </section>
  );
}
