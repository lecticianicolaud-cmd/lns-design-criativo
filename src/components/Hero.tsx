import { MessageSquare, ArrowRight, Palette, Phone } from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { motion } from "motion/react";

interface HeroProps {
  onQuoteClick: () => void;
}

export default function Hero({ onQuoteClick }: HeroProps) {
  const { t } = useLanguageTheme();

  const handleWhatsappClick = () => {
    const defaultMsg = encodeURIComponent(
      "Olá Lectícia! Gostaria de solicitar um orçamento para um projeto de design na LNS Creative."
    );
    try {
      window.dispatchEvent(new CustomEvent("lns_prefill_quote", {
        detail: {
          contactType: "WhatsApp"
        }
      }));
    } catch {}
    window.open(`https://wa.me/244945915082?text=${defaultMsg}`, "_blank", "noopener,noreferrer");
  };

  const handleQuoteClick = () => {
    try {
      const isVisitor = localStorage.getItem("lns_is_visitor") === "true" && !localStorage.getItem("lns_logged_in_client");
      if (isVisitor) {
        window.dispatchEvent(new CustomEvent("lns_trigger_mandatory_registration", { detail: { reason: "restricted_quote", section: "hero_cta" } }));
        return;
      }
    } catch {}

    onQuoteClick();
  };

  return (
    <section id="inicio" className="relative flex min-h-[90vh] items-center justify-center overflow-hidden bg-stone-50 dark:bg-zinc-950 px-4 py-20 sm:px-6 lg:px-8 transition-colors duration-300 snap-start">
      {/* Background Image with Dark & Golden Overlays */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-10 dark:opacity-25 scale-105 transition-transform duration-1000"
        style={{ 
          backgroundImage: `url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=80')` 
        }} 
      />
      
      {/* Decorative Grid and Ambient Lights */}
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#d6d3d120_1px,transparent_1px),linear-gradient(to_bottom,#d6d3d120_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#1f293710_1px,transparent_1px),linear-gradient(to_bottom,#1f293710_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
      
      <div className="absolute -top-40 left-1/4 h-[400px] w-[400px] rounded-full bg-amber-400/20 dark:bg-amber-500/10 blur-[100px] pointer-events-none" />
      <div className="absolute top-1/2 right-1/4 h-[350px] w-[350px] rounded-full bg-yellow-400/20 dark:bg-yellow-500/10 blur-[120px] pointer-events-none" />
      
      {/* Light & Dark overlay gradients for impeccable text contrast */}
      <div className="absolute inset-0 z-0 bg-gradient-to-t from-stone-50/90 via-stone-50/70 to-stone-50/30 dark:from-zinc-950 dark:via-zinc-950/80 dark:to-zinc-950/40" />

      {/* Main Content Card/Box */}
      <motion.div 
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                staggerChildren: 0.12,
                delayChildren: 0.1
              }
            }
          }}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-100px" }}
          className="relative z-10 mx-auto max-w-4xl text-center"
        >
        
        {/* Designer Label & Studio Name */}
        <motion.div 
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
          }}
          className="flex flex-col items-center justify-center mb-6"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-600/40 dark:border-amber-500/50 bg-amber-500/10 px-4 py-1.5 font-mono text-xs font-bold tracking-wider text-amber-800 dark:text-amber-300 uppercase shadow-sm mb-3">
            <Palette className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
            <span>{t.designerLabel}</span>
          </div>
          <span className="font-mono text-xs sm:text-sm font-black tracking-widest text-amber-600 dark:text-amber-400 uppercase">
            {t.heroStudioName || "LNS CREATIVE DESIGN"}
          </span>
        </motion.div>

        {/* Brand Tagline */}
        <motion.h1 
          variants={{
            hidden: { opacity: 0, y: 25 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.7, ease: "easeOut" } }
          }}
          className="font-sans text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-stone-900 dark:text-white leading-tight px-2"
        >
          {t.heroHeadline || "Transformo ideias em identidades visuais que fazem marcas serem lembradas."}
        </motion.h1>

        {/* Services List pill bar */}
        <motion.div
          variants={{
            hidden: { opacity: 0, y: 15 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.7, delay: 0.1, ease: "easeOut" } }
          }}
          className="mt-5 inline-block font-mono text-[11px] sm:text-sm text-amber-700 dark:text-amber-300 bg-amber-500/10 px-4 py-2 rounded-xl border border-amber-500/30"
        >
          Design gráfico • Identidade visual • Social Media • Web Design • Materiais publicitários
        </motion.div>

        <motion.p 
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
          }}
          className="mx-auto mt-5 max-w-2xl font-sans text-sm text-stone-700 dark:text-zinc-300 sm:text-base md:text-lg leading-relaxed font-medium px-4"
        >
          Estúdio profissional de design e branding em Luanda. Desenvolvemos logótipos exclusivos, identidades completas e websites para empresas que buscam credibilidade e resultados reais.
        </motion.p>

        {/* CTA Actions Group */}
        <motion.div 
          variants={{
            hidden: { opacity: 0, y: 20 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
          }}
          className="mt-8 flex flex-col w-full max-w-md mx-auto items-stretch justify-center gap-3.5 px-4"
        >
          
          {/* Prominent WhatsApp / Quote CTA */}
          <button
            onClick={handleWhatsappClick}
            className="group relative w-full flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-400 px-6 py-4 font-sans text-sm sm:text-base font-black tracking-wide text-zinc-950 hover:from-amber-400 hover:to-yellow-400 shadow-xl shadow-amber-500/25 transition-all hover:scale-[1.01] cursor-pointer min-h-[52px]"
          >
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-amber-500 to-yellow-400 opacity-50 blur-lg group-hover:opacity-100 transition-opacity pointer-events-none -z-10" />
            <MessageSquare className="h-5 w-5 fill-current shrink-0" />
            <span className="text-center">{t.heroCtaWhatsapp}</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1 shrink-0" />
          </button>

          {/* Secondary View Portfolio Button */}
          <button
            onClick={() => {
              const el = document.getElementById("portfolio");
              if (el) el.scrollIntoView({ behavior: "smooth" });
            }}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 hover:bg-stone-100 dark:hover:bg-zinc-900 px-6 py-4 font-sans text-sm font-bold text-stone-800 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white transition-all shadow-sm cursor-pointer min-h-[50px]"
          >
            <Palette className="h-4 w-4 text-amber-500 shrink-0" />
            <span>{t.heroCtaPortfolio || "Ver portfólio"}</span>
          </button>

          {/* Form CTA */}
          <button
            onClick={handleQuoteClick}
            className="w-full flex items-center justify-center gap-2 rounded-2xl border border-stone-300 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900/30 hover:bg-stone-200 dark:hover:bg-zinc-900 px-6 py-3.5 font-sans text-xs sm:text-sm font-semibold text-stone-700 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white transition-all cursor-pointer min-h-[48px]"
          >
            <Phone className="h-4 w-4 shrink-0" />
            <span>{t.heroCtaForm}</span>
          </button>

        </motion.div>

        {/* Real Quality & Value Badges */}
        <motion.div 
          variants={{
            hidden: { opacity: 0, y: 25 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: "easeOut" } }
          }}
          className="mt-16 grid grid-cols-2 gap-4 border-t border-stone-200 dark:border-zinc-900 pt-10 sm:grid-cols-4 text-center"
        >
          <div className="p-2">
            <span className="block font-sans text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">100% Original</span>
            <span className="block font-mono text-[10px] tracking-wider text-stone-600 dark:text-zinc-400 font-bold uppercase mt-1">Vetores & Identidade</span>
          </div>
          <div className="p-2">
            <span className="block font-sans text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">Sob Medida</span>
            <span className="block font-mono text-[10px] tracking-wider text-stone-600 dark:text-zinc-400 font-bold uppercase mt-1">Foco no seu Negócio</span>
          </div>
          <div className="p-2">
            <span className="block font-sans text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">Alta Qualidade</span>
            <span className="block font-mono text-[10px] tracking-wider text-stone-600 dark:text-zinc-400 font-bold uppercase mt-1">Pronto para Impressão</span>
          </div>
          <div className="p-2">
            <span className="block font-sans text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400">Angola & Global</span>
            <span className="block font-mono text-[10px] tracking-wider text-stone-600 dark:text-zinc-400 font-bold uppercase mt-1">Viana • Luanda</span>
          </div>
        </motion.div>

      </motion.div>
    </section>
  );
}

