import React from "react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import ScrollReveal from "./ScrollReveal";
import { 
  ClipboardCheck, 
  Lightbulb, 
  PenTool, 
  SlidersHorizontal, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  MessageSquare
} from "lucide-react";

export default function WorkProcess() {
  const { language } = useLanguageTheme();

  const steps = [
    {
      step: "01",
      icon: <ClipboardCheck className="h-6 w-6 text-amber-500" />,
      title: language === "en" ? "Briefing & Needs Analysis" : language === "es" ? "Briefing y Diagnóstico" : "Briefing & Diagnóstico",
      desc: language === "en"
        ? "We listen carefully to understand your brand goals, target audience, values, and competitive positioning."
        : language === "es"
        ? "Entendemos la necesidad de su marca, público objetivo, valores y metas comerciales."
        : "Entendemos a fundo a necessidade da sua marca, o seu público-alvo, valores e posicionamento no mercado angolano e global."
    },
    {
      step: "02",
      icon: <Lightbulb className="h-6 w-6 text-amber-500" />,
      title: language === "en" ? "Visual Strategy & Concept" : language === "es" ? "Estrategia y Concepto" : "Estratégia & Direção Visual",
      desc: language === "en"
        ? "We define the creative direction, color psychology, typography moodboards, and unique aesthetic concept."
        : language === "es"
        ? "Definimos la dirección visual, referencias clave y el concepto estético diferenciador."
        : "Definimos a direção visual, moodboard de referências e o conceito estético que tornará a sua marca única e memorável."
    },
    {
      step: "03",
      icon: <PenTool className="h-6 w-6 text-amber-500" />,
      title: language === "en" ? "Creative Development" : language === "es" ? "Desarrollo y Creación" : "Desenvolvimento & Criação",
      desc: language === "en"
        ? "We craft custom, 100% original vector designs, logomarks, color palettes, and real-world brand mockups."
        : language === "es"
        ? "Creamos propuestas visuales exclusivas en vector, libres de plantillas genéricas."
        : "Criamos propostas exclusivas e 100% originais em vetor, sem modelos prontos ou cópias, pensadas para o seu negócio."
    },
    {
      step: "04",
      icon: <SlidersHorizontal className="h-6 w-6 text-amber-500" />,
      title: language === "en" ? "Refinement & Polish" : language === "es" ? "Refinamiento y Ajustes" : "Refinamento & Ajustes",
      desc: language === "en"
        ? "We review the selected direction together and apply precise adjustments based on your constructive feedback."
        : language === "es"
        ? "Ajustamos los detalles con base en su feedback hasta alcanzar la máxima excelencia."
        : "Apresentamos as propostas e ajustamos cada detalhe com base no seu feedback até atingirmos a máxima perfeição."
    },
    {
      step: "05",
      icon: <CheckCircle2 className="h-6 w-6 text-emerald-400" />,
      title: language === "en" ? "Final Delivery & Files" : language === "es" ? "Entrega y Archivos Finales" : "Entrega dos Ficheiros Finais",
      desc: language === "en"
        ? "You receive all master vector files (AI, SVG, PDF, PNG) ready for print, social media, web, and large-scale applications."
        : language === "es"
        ? "Entregamos los archivos finales en alta resolución listos para gráfica, digital y redes sociales."
        : "Entregamos o pacote completo com ficheiros vetoriais (AI, SVG, PDF, PNG) prontos para impressão gráfica e uso digital."
    }
  ];

  const handleStartProject = () => {
    const defaultMsg = encodeURIComponent(
      "Olá Lectícia! Gostaria de iniciar um projeto seguindo o processo de trabalho da LNS Creative Design."
    );
    try {
      window.dispatchEvent(new CustomEvent("lns_prefill_quote", {
        detail: {
          contactType: "WhatsApp",
          description: "Olá Lectícia! Gostaria de iniciar um projeto seguindo o processo de trabalho da LNS Creative Design."
        }
      }));
    } catch {}
    window.open(`https://wa.me/244945915082?text=${defaultMsg}`, "_blank", "noopener,noreferrer");
  };

  return (
    <section id="processo" className="border-t border-stone-200 dark:border-zinc-900 bg-stone-50/60 dark:bg-zinc-950 py-24 px-4 sm:px-6 lg:px-8 relative overflow-hidden snap-start transition-colors duration-300">
      {/* Ambient background glows */}
      <div className="absolute top-1/2 left-0 w-96 h-96 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-10 w-80 h-80 bg-yellow-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto relative z-10">
        
        {/* Section Heading */}
        <ScrollReveal direction="up" duration={0.7}>
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 text-xs font-mono font-bold uppercase tracking-wider border border-amber-500/30 mb-4 shadow-sm">
              <Sparkles size={14} /> 
              {language === "en" ? "Methodology & Transparency" : language === "es" ? "Metodología y Transparencia" : "Processo de Trabalho"}
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-stone-900 dark:text-white font-sans">
              {language === "en" 
                ? "How We Bring Your Brand Vision to Life" 
                : language === "es" 
                ? "Cómo Transformamos su Marca Paso a Paso" 
                : "Como Trabalhamos: Do Briefing à Entrega"}
            </h2>
            <p className="mt-4 text-stone-600 dark:text-zinc-400 text-sm sm:text-base md:text-lg font-medium leading-relaxed">
              {language === "en"
                ? "A structured, stress-free creative process designed to ensure clarity, high aesthetic quality, and dependable timelines for every client."
                : language === "es"
                ? "Un proceso claro y profesional que elimina dudas y garantiza resultados de alto impacto visual para su empresa."
                : "Não abrimos apenas programas gráficos: seguimos um processo estruturado que reduz a insegurança, garante rigor estético e entrega resultados comerciais reais."}
            </p>
          </div>
        </ScrollReveal>

        {/* 5 Steps Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
          {steps.map((item, idx) => (
            <ScrollReveal key={item.step} direction="up" duration={0.6 + idx * 0.1}>
              <div className="h-full rounded-2xl border border-stone-200 dark:border-zinc-800/90 bg-white dark:bg-zinc-900/40 p-6 flex flex-col justify-between hover:border-amber-500/60 dark:hover:border-amber-500/40 transition-all duration-300 shadow-sm hover:shadow-xl hover:shadow-amber-500/5 group">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="h-12 w-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center group-hover:scale-110 transition-transform">
                      {item.icon}
                    </div>
                    <span className="font-mono text-2xl font-black text-stone-300 dark:text-zinc-700 group-hover:text-amber-500 transition-colors">
                      {item.step}
                    </span>
                  </div>

                  <h3 className="font-sans text-base font-bold text-stone-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                    {item.title}
                  </h3>

                  <p className="mt-2.5 font-sans text-xs text-stone-600 dark:text-zinc-400 leading-relaxed font-medium">
                    {item.desc}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-stone-100 dark:border-zinc-800/60 flex items-center gap-1.5 text-[11px] font-mono font-bold text-amber-600 dark:text-amber-400">
                  <span>{language === "en" ? "Stage" : "Etapa"} {item.step}</span>
                  <ArrowRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </ScrollReveal>
          ))}
        </div>

        {/* Quick CTA banner within Process section */}
        <ScrollReveal direction="up" duration={0.7}>
          <div className="mt-14 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-stone-50 to-amber-500/10 dark:from-amber-500/10 dark:via-zinc-900/60 dark:to-amber-500/10 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
            <div>
              <h4 className="font-sans text-lg sm:text-xl font-bold text-stone-900 dark:text-white">
                {language === "en" 
                  ? "Ready to start your project with clear steps and zero guesswork?" 
                  : "Pronto para iniciar o seu projeto com clareza e sem imprevistos?"}
              </h4>
              <p className="font-sans text-xs sm:text-sm text-stone-600 dark:text-zinc-400 mt-1 font-medium">
                {language === "en"
                  ? "Reach out directly on WhatsApp to get your custom timeline and onboarding briefing."
                  : "Fale connosco no WhatsApp para receber o briefing inicial e um plano de trabalho sob medida."}
              </p>
            </div>

            <button
              onClick={handleStartProject}
              className="inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 px-6 py-3.5 font-sans text-xs sm:text-sm font-black text-zinc-950 hover:brightness-110 transition-all shadow-md shadow-amber-500/20 shrink-0 cursor-pointer"
            >
              <MessageSquare className="h-4 w-4 fill-current" />
              <span>{language === "en" ? "Start on WhatsApp" : "Iniciar Projeto no WhatsApp"}</span>
            </button>
          </div>
        </ScrollReveal>

      </div>
    </section>
  );
}
