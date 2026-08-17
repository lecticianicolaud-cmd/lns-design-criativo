import React from "react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import ScrollReveal from "./ScrollReveal";
import { Sparkles, Award, Target, Compass, Heart, CheckCircle2, ShieldCheck } from "lucide-react";

export default function AboutLNS() {
  const { language } = useLanguageTheme();

  return (
    <section className="py-24 bg-white dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 px-6 relative overflow-hidden snap-start border-b border-stone-200 dark:border-zinc-800/80" id="sobre-lns">
      {/* Ambient background glows */}
      <div className="absolute top-1/3 right-10 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 left-10 w-80 h-80 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-6xl mx-auto relative z-10">
        <ScrollReveal direction="up" duration={0.8}>
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-mono font-bold uppercase tracking-wider border border-amber-500/30 mb-4 shadow-sm">
              <Sparkles size={14} /> {language === "en" ? "About LNS Studio" : language === "es" ? "Sobre Estudio LNS" : "Sobre a LNS Creative Design"}
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-stone-900 dark:text-white font-sans">
              {language === "en" 
                ? "Transforming Ideas into Unforgettable Visual Legacies"
                : language === "es"
                ? "Transformando ideas en legados visuales inolvidables"
                : "Transformando Ideias em Legados Visuais Inesquecíveis"}
            </h2>
            <p className="mt-4 text-stone-600 dark:text-zinc-400 text-base sm:text-lg font-medium leading-relaxed">
              {language === "en"
                ? "Founded by Lectícia Nicolau da Silva in Viana, Luanda, LNS Creative Design is an independent studio dedicated to elevating brands through authentic visual identities and high-impact graphic design."
                : language === "es"
                ? "Fundado por Lectícia Nicolau da Silva en Viana, Luanda, LNS Creative Design es un estudio independiente dedicado a elevar marcas a través de identidades visuales auténticas y diseño gráfico de alto impacto."
                : "Fundada por Lectícia Nicolau da Silva em Viana, Luanda, a LNS Creative Design é um estúdio independente dedicado a elevar marcas através de identidades visuais autênticas, logotipos de alta precisão e design gráfico de impacto."}
            </p>
          </div>
        </ScrollReveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center mb-16">
          {/* Left Visual Card / Founder Note */}
          <div className="lg:col-span-5">
            <ScrollReveal direction="left" duration={0.8}>
              <div className="relative rounded-3xl border border-amber-500/30 bg-gradient-to-br from-stone-50 via-amber-500/5 to-stone-100 dark:from-zinc-900/90 dark:via-zinc-900 dark:to-zinc-950 p-8 shadow-2xl overflow-hidden">
                <div className="absolute top-0 right-0 w-48 h-48 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />
                
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-600 dark:text-amber-400 font-bold font-mono">
                    LNS
                  </div>
                  <div>
                    <h4 className="font-sans text-lg font-bold text-stone-900 dark:text-white">Lectícia Nicolau da Silva</h4>
                    <p className="font-mono text-xs text-amber-600 dark:text-amber-400 uppercase tracking-wider">Empresária Singular • Viana, Luanda</p>
                  </div>
                </div>

                <blockquote className="font-sans italic text-stone-700 dark:text-zinc-300 text-sm sm:text-base leading-relaxed mb-6 border-l-2 border-amber-500 pl-4">
                  {language === "en"
                    ? "\"Good design is not just what looks good on screen; it's the visual voice that makes your customers trust you before you even speak.\""
                    : language === "es"
                    ? "\"El buen diseño no es solo lo que se ve bien en pantalla; es la voz visual que hace que tus clientes confíen en ti antes de hablar.\""
                    : "\"Um bom design não é apenas o que fica bonito no ecrã; é a voz visual que faz os seus clientes confiarem em si antes mesmo de falar.\""}
                </blockquote>

                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-stone-200 dark:border-zinc-800">
                  <div className="text-center p-3 rounded-xl bg-white dark:bg-zinc-900/60 border border-stone-200 dark:border-zinc-800">
                    <span className="block font-sans text-xl font-black text-amber-600 dark:text-amber-400">100%</span>
                    <span className="font-mono text-[11px] text-stone-500 dark:text-zinc-400 uppercase">{language === "en" ? "Custom Design" : language === "es" ? "Diseño a Medida" : "Design Autoral"}</span>
                  </div>
                  <div className="text-center p-3 rounded-xl bg-white dark:bg-zinc-900/60 border border-stone-200 dark:border-zinc-800">
                    <span className="block font-sans text-xl font-black text-amber-600 dark:text-amber-400">Rigor</span>
                    <span className="font-mono text-[11px] text-stone-500 dark:text-zinc-400 uppercase">{language === "en" ? "Angola & Global" : language === "es" ? "Angola y Global" : "Viana • Luanda"}</span>
                  </div>
                </div>
              </div>
            </ScrollReveal>
          </div>

          {/* Right Core Pillars */}
          <div className="lg:col-span-7">
            <ScrollReveal direction="right" duration={0.8}>
              <div className="space-y-6">
                
                <div className="flex gap-4 items-start p-5 rounded-2xl border border-stone-200 dark:border-zinc-800/80 bg-stone-50/50 dark:bg-zinc-900/30 hover:border-amber-500/40 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                    <Target size={20} />
                  </div>
                  <div>
                    <h3 className="font-sans text-lg font-bold text-stone-900 dark:text-white">
                      {language === "en" ? "Strategic Identity" : language === "es" ? "Identidad Estratégica" : "Identidade Estratégica"}
                    </h3>
                    <p className="mt-1 font-sans text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
                      {language === "en"
                        ? "Every logo and color palette is crafted with market positioning in mind, ensuring your brand stands out in Angola and beyond."
                        : language === "es"
                        ? "Cada logotipo y paleta de colores se crea pensando en el posicionamiento de mercado, asegurando que tu marca destaque."
                        : "Cada logotipo e paleta de cores é desenhado com foco no posicionamento de mercado, garantindo que a sua marca se destaque da concorrência."}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 items-start p-5 rounded-2xl border border-stone-200 dark:border-zinc-800/80 bg-stone-50/50 dark:bg-zinc-900/30 hover:border-amber-500/40 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                    <ShieldCheck size={20} />
                  </div>
                  <div>
                    <h3 className="font-sans text-lg font-bold text-stone-900 dark:text-white">
                      {language === "en" ? "100% Original Vector Art" : language === "es" ? "Arte Vectorial 100% Original" : "Arte 100% Vetor Original"}
                    </h3>
                    <p className="mt-1 font-sans text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
                      {language === "en"
                        ? "Zero templates or generic cliparts. Deliveries include high-resolution vector files ready for large prints, uniforms, and digital use."
                        : language === "es"
                        ? "Cero plantillas o recursos genéricos. Las entregas incluyen archivos vectoriales de alta resolución listos para grandes impresiones."
                        : "Zero modelos prontos ou cópias. Todos os trabalhos são criados de raiz, entregues em alta definição e vetores escaláveis sem perda de qualidade."}
                    </p>
                  </div>
                </div>

                <div className="flex gap-4 items-start p-5 rounded-2xl border border-stone-200 dark:border-zinc-800/80 bg-stone-50/50 dark:bg-zinc-900/30 hover:border-amber-500/40 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0 mt-0.5">
                    <Compass size={20} />
                  </div>
                  <div>
                    <h3 className="font-sans text-lg font-bold text-stone-900 dark:text-white">
                      {language === "en" ? "Commitment & Transparency" : language === "es" ? "Compromiso y Transparencia" : "Compromisso & Transparência"}
                    </h3>
                    <p className="mt-1 font-sans text-sm text-stone-600 dark:text-zinc-400 leading-relaxed">
                      {language === "en"
                        ? "From initial briefing to final delivery, you get clear communication, reliable timelines, and flexible payment methods."
                        : language === "es"
                        ? "Desde el informe inicial hasta la entrega final, obtienes comunicación clara, plazos confiables y métodos de pago flexibles."
                        : "Do briefing inicial à entrega final, ofereço comunicação clara, prazos cumpridos e facilidade nos pagamentos via Multicaixa ou transferência."}
                    </p>
                  </div>
                </div>

              </div>
            </ScrollReveal>
          </div>
        </div>

        {/* Bottom Trust Badges Bar */}
        <ScrollReveal direction="up" duration={0.8}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-8 border-t border-stone-200 dark:border-zinc-800">
            <div className="flex items-center gap-3 p-4 rounded-xl bg-stone-50 dark:bg-zinc-900/50 border border-stone-200 dark:border-zinc-800">
              <CheckCircle2 className="text-amber-500 shrink-0" size={20} />
              <span className="font-sans text-xs sm:text-sm font-semibold text-stone-800 dark:text-zinc-200">
                {language === "en" ? "Branding Experts" : language === "es" ? "Expertos en Branding" : "Especialistas em Branding"}
              </span>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-stone-50 dark:bg-zinc-900/50 border border-stone-200 dark:border-zinc-800">
              <CheckCircle2 className="text-amber-500 shrink-0" size={20} />
              <span className="font-sans text-xs sm:text-sm font-semibold text-stone-800 dark:text-zinc-200">
                {language === "en" ? "Social Media Design" : language === "es" ? "Diseño de Redes Sociales" : "Design Social Media"}
              </span>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-stone-50 dark:bg-zinc-900/50 border border-stone-200 dark:border-zinc-800">
              <CheckCircle2 className="text-amber-500 shrink-0" size={20} />
              <span className="font-sans text-xs sm:text-sm font-semibold text-stone-800 dark:text-zinc-200">
                {language === "en" ? "Corporate Stationery" : language === "es" ? "Papelería Corporativa" : "Papelaria Corporativa"}
              </span>
            </div>
            <div className="flex items-center gap-3 p-4 rounded-xl bg-stone-50 dark:bg-zinc-900/50 border border-stone-200 dark:border-zinc-800">
              <CheckCircle2 className="text-amber-500 shrink-0" size={20} />
              <span className="font-sans text-xs sm:text-sm font-semibold text-stone-800 dark:text-zinc-200">
                {language === "en" ? "Angola & Global" : language === "es" ? "Angola y Global" : "Angola & Global"}
              </span>
            </div>
          </div>
        </ScrollReveal>

      </div>
    </section>
  );
}
