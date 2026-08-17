import React from "react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import ScrollReveal from "./ScrollReveal";
import { MessageSquare, ArrowRight, Phone, Sparkles, CheckCircle2 } from "lucide-react";

export default function FinalCTA() {
  const { language } = useLanguageTheme();

  const handleWhatsappClick = () => {
    const defaultMsg = encodeURIComponent(
      language === "en"
        ? "Hello Lectícia! I would like to discuss a new design project for my brand with LNS Creative."
        : language === "es"
        ? "¡Hola Lectícia! Me gustaría hablar sobre un nuevo proyecto de diseño para mi marca con LNS Creative."
        : "Olá Lectícia! Gostaria de falar sobre um novo projeto de design para a minha marca com a LNS Creative."
    );

    // Track/prefill event for form state synchronization
    try {
      window.dispatchEvent(new CustomEvent("lns_prefill_quote", {
        detail: {
          contactType: "WhatsApp",
          description: "Olá Lectícia! Gostaria de conversar sobre um novo projeto para a minha marca com a LNS Creative Design."
        }
      }));
    } catch {}

    // Open WhatsApp directly
    window.open(`https://wa.me/244945915082?text=${defaultMsg}`, "_blank", "noopener,noreferrer");
  };

  const handleFormClick = () => {
    const el = document.getElementById("contacto");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="border-t border-stone-200 dark:border-zinc-900 bg-stone-900 dark:bg-zinc-950 text-white py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden snap-start">
      {/* Background glow & accents */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-amber-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-yellow-500/10 rounded-full blur-[100px] pointer-events-none" />
      
      <div className="max-w-5xl mx-auto relative z-10 text-center">
        <ScrollReveal direction="up" duration={0.8}>
          
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-400/10 border border-amber-400/30 text-amber-400 font-mono text-xs font-bold uppercase tracking-wider mb-6">
            <Sparkles size={14} />
            <span>{language === "en" ? "Let's build something memorable" : "Transforme o Seu Negócio"}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold font-sans tracking-tight text-white leading-tight max-w-4xl mx-auto">
            {language === "en" 
              ? "Ready to turn your idea into a truly unforgettable brand?" 
              : "Vamos transformar a sua ideia em uma marca memorável?"}
          </h2>

          <p className="mt-6 text-stone-300 dark:text-zinc-400 font-sans text-base sm:text-lg md:text-xl max-w-2xl mx-auto font-medium leading-relaxed">
            {language === "en"
              ? "Tell us what you need. From logo and visual identity to promotional materials and web design, we are ready to elevate your business."
              : "Conte-nos o que precisa. Seja um novo logotipo, uma identidade visual completa, materiais gráficos ou website, estamos prontos para elevar o seu negócio ao próximo nível."}
          </p>

          {/* Quick trust highlights */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs sm:text-sm font-medium text-stone-300 dark:text-zinc-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-amber-400" />
              <span>{language === "en" ? "Direct designer communication" : "Atendimento direto com a designer"}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-amber-400" />
              <span>{language === "en" ? "Fast, reliable turnaround" : "Prazos cumpridos com rigor"}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-amber-400" />
              <span>{language === "en" ? "100% Vector master files" : "Ficheiros vetoriais 100% originais"}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto">
            
            <button
              onClick={handleWhatsappClick}
              className="w-full sm:w-auto flex-1 flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 px-8 py-4 font-sans text-sm sm:text-base font-black text-zinc-950 hover:brightness-110 shadow-xl shadow-amber-500/25 transition-all hover:scale-102 cursor-pointer min-h-[52px]"
            >
              <MessageSquare className="h-5 w-5 fill-current" />
              <span>{language === "en" ? "Talk to LNS on WhatsApp" : "Falar com a LNS no WhatsApp"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              onClick={handleFormClick}
              className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-2xl border border-stone-700 dark:border-zinc-800 bg-stone-800/80 dark:bg-zinc-900/80 hover:bg-stone-700 dark:hover:bg-zinc-800 px-6 py-4 font-sans text-sm font-bold text-stone-200 dark:text-zinc-300 hover:text-white transition-all cursor-pointer min-h-[52px]"
            >
              <Phone className="h-4 w-4 text-amber-400" />
              <span>{language === "en" ? "Online Quote" : "Pedir Cotação Online"}</span>
            </button>

          </div>

          <p className="mt-6 font-mono text-[11px] text-stone-400 dark:text-zinc-500">
            {language === "en" 
              ? "Average WhatsApp response time: Under 1 hour • Viana, Luanda" 
              : "Resposta rápida no WhatsApp • Viana, Luanda • Atendimento em Angola e no exterior"}
          </p>

        </ScrollReveal>
      </div>
    </section>
  );
}
