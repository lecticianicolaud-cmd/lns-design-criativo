import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Volume2, VolumeX } from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { playSectionSnapSound } from "../lib/soundFx";

interface SectionItem {
  id: string;
  labelPt: string;
  labelEn: string;
  index: string;
}

const SECTIONS: SectionItem[] = [
  { id: "inicio", labelPt: "Início", labelEn: "Home", index: "01" },
  { id: "servicos", labelPt: "Serviços", labelEn: "Services", index: "02" },
  { id: "portfolio", labelPt: "Portfólio", labelEn: "Portfolio", index: "03" },
  { id: "sobre-lns", labelPt: "Sobre LNS", labelEn: "About LNS", index: "04" },
  { id: "processo", labelPt: "Processo", labelEn: "Process", index: "05" },
  { id: "comentarios", labelPt: "Avaliações", labelEn: "Reviews", index: "06" },
  { id: "pagamento", labelPt: "Pagamento", labelEn: "Payment", index: "07" },
  { id: "faqs", labelPt: "FAQs", labelEn: "FAQs", index: "08" },
  { id: "contacto", labelPt: "Orçamento", labelEn: "Quote", index: "09" },
  { id: "rastreamento", labelPt: "Rastreamento", labelEn: "Tracking", index: "10" },
];

export default function SideNavDots() {
  const { language } = useLanguageTheme();
  const isEn = language === "en";
  const [activeSection, setActiveSection] = useState<string>("inicio");
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [hoveredSection, setHoveredSection] = useState<string | null>(null);
  const [isNavContainerHovered, setIsNavContainerHovered] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(() => {
    return localStorage.getItem("lns_sound_fx_muted") === "true";
  });

  const isInitialMount = useRef<boolean>(true);
  const previousSectionRef = useRef<string>("inicio");

  // Toggle sound mute preference
  const toggleSound = () => {
    const nextState = !isMuted;
    setIsMuted(nextState);
    localStorage.setItem("lns_sound_fx_muted", String(nextState));
    if (!nextState) {
      // Play a confirmation chime when unmuting
      playSectionSnapSound(0.9);
    }
  };

  // Setup IntersectionObserver for responsive section detection & snap audio triggers
  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;

    // Read dynamic header offset
    const headerOffsetStr = getComputedStyle(document.documentElement).getPropertyValue("--scroll-snap-margin");
    const dynamicOffset = parseFloat(headerOffsetStr) || 96;

    // Root margin top negative offset equal to dynamic header height
    const observerOptions: IntersectionObserverInit = {
      root: null,
      rootMargin: `-${dynamicOffset}px 0px -40% 0px`,
      threshold: [0.15, 0.4, 0.7],
    };

    const handleIntersect: IntersectionObserverCallback = (entries) => {
      // Find the entry that has the highest intersection ratio
      const intersectingEntries = entries.filter((entry) => entry.isIntersecting);
      if (intersectingEntries.length > 0) {
        // Sort by intersection ratio or boundingClientRect proximity to top
        intersectingEntries.sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        const topEntry = intersectingEntries[0];
        const newSectionId = topEntry.target.id;

        if (newSectionId && newSectionId !== previousSectionRef.current) {
          // Trigger subtle audio snap chime on section transition (skip on initial load)
          if (!isInitialMount.current) {
            playSectionSnapSound();
          }
          previousSectionRef.current = newSectionId;
          setActiveSection(newSectionId);
          window.dispatchEvent(new CustomEvent("lns_section_change", { detail: { sectionId: newSectionId } }));
        }
      }
    };

    const observer = new IntersectionObserver(handleIntersect, observerOptions);

    SECTIONS.forEach((sec) => {
      const el = document.getElementById(sec.id);
      if (el) {
        observer.observe(el);
      }
    });

    // Mark initial mount finished after initial layout settles
    const timer = setTimeout(() => {
      isInitialMount.current = false;
    }, 800);

    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  // Compute total page scroll progress percentage
  const handleScroll = useCallback(() => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = scrollHeight > 0 ? Math.min(Math.max((scrollTop / scrollHeight) * 100, 0), 100) : 0;
    setScrollProgress(progress);
  }, []);

  useEffect(() => {
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [handleScroll]);

  const scrollToSection = useCallback((id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  // Keyboard navigation listener (Up / Down Arrow keys to snap between sections)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      // Check if user is actively interacting with a form element, modal, or contentEditable
      const target = event.target as HTMLElement | null;
      if (target) {
        const isInputField = 
          target.tagName === "INPUT" || 
          target.tagName === "TEXTAREA" || 
          target.tagName === "SELECT" || 
          target.isContentEditable ||
          Boolean(target.closest("[role='dialog']")) ||
          Boolean(target.closest("form")) ||
          Boolean(target.closest(".no-scroll-snap"));

        if (isInputField) {
          return;
        }
      }

      // Check if any open modal or drawer is active in DOM
      if (document.querySelector("[role='dialog'][aria-modal='true']")) {
        return;
      }

      if (event.key === "ArrowDown" || event.key === "PageDown") {
        const currentIndex = SECTIONS.findIndex((s) => s.id === activeSection);
        if (currentIndex < SECTIONS.length - 1) {
          event.preventDefault();
          const nextSection = SECTIONS[currentIndex + 1];
          scrollToSection(nextSection.id);
        }
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        const currentIndex = SECTIONS.findIndex((s) => s.id === activeSection);
        if (currentIndex > 0) {
          event.preventDefault();
          const prevSection = SECTIONS[currentIndex - 1];
          scrollToSection(prevSection.id);
        }
      } else if (event.key === "Home" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        scrollToSection(SECTIONS[0].id);
      } else if (event.key === "End" && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        scrollToSection(SECTIONS[SECTIONS.length - 1].id);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeSection, scrollToSection]);

  return (
    <aside 
      aria-label={isEn ? "Page Sections Navigation (Use Up/Down Arrow keys to navigate)" : "Navegação por Secções (Use as teclas Cima/Baixo para navegar)"}
      className="print-hide fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-40 hidden md:flex flex-col items-center select-none"
      onMouseEnter={() => setIsNavContainerHovered(true)}
      onMouseLeave={() => setIsNavContainerHovered(false)}
    >
      {/* Outer Floating Pill Container */}
      <div 
        role="navigation"
        tabIndex={0}
        aria-label={isEn ? "Section dots" : "Pontos de secção"}
        className="relative flex flex-col items-center gap-2.5 py-3 px-2 rounded-full bg-stone-900/60 dark:bg-zinc-950/75 backdrop-blur-xl border border-stone-700/40 dark:border-zinc-800/80 shadow-[0_10px_30px_rgba(0,0,0,0.35)] focus:outline-none focus:ring-1 focus:ring-amber-500/50 transition-all duration-300"
      >
        
        {/* Subtle Background Progress Rail */}
        <div className="absolute inset-y-3 left-1/2 -translate-x-1/2 w-0.5 bg-stone-700/30 dark:bg-zinc-800/60 rounded-full overflow-hidden pointer-events-none">
          <motion.div 
            className="w-full bg-gradient-to-b from-amber-400 to-yellow-500 rounded-full"
            style={{ height: `${scrollProgress}%` }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          />
        </div>

        {/* Section Navigation Dots */}
        {SECTIONS.map((section, idx) => {
          const isActive = activeSection === section.id;
          const isHovered = hoveredSection === section.id;
          const label = isEn ? section.labelEn : section.labelPt;

          return (
            <div
              key={section.id}
              className="relative flex items-center justify-center group"
              onMouseEnter={() => setHoveredSection(section.id)}
              onMouseLeave={() => setHoveredSection(null)}
            >
              {/* Tooltip on Hover */}
              <AnimatePresence>
                {(isHovered || isActive) && (
                  <motion.div
                    initial={{ opacity: 0, x: 8, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 8, scale: 0.95 }}
                    transition={{ duration: 0.15, ease: "easeOut" }}
                    className={`absolute right-full mr-3 pointer-events-none whitespace-nowrap px-2.5 py-1 rounded-xl shadow-lg border text-xs font-medium flex items-center gap-1.5 ${
                      isActive
                        ? "bg-amber-500 text-zinc-950 border-amber-400 font-bold shadow-amber-500/20"
                        : "bg-zinc-900/90 text-zinc-200 border-zinc-800 backdrop-blur-md"
                    }`}
                  >
                    <span className={`font-mono text-[10px] tracking-wider opacity-80 ${isActive ? "text-zinc-900" : "text-amber-400"}`}>
                      {section.index}
                    </span>
                    <span>{label}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Navigation Interactive Dot Button */}
              <button
                type="button"
                onClick={() => scrollToSection(section.id)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" && idx < SECTIONS.length - 1) {
                    e.preventDefault();
                    scrollToSection(SECTIONS[idx + 1].id);
                  } else if (e.key === "ArrowUp" && idx > 0) {
                    e.preventDefault();
                    scrollToSection(SECTIONS[idx - 1].id);
                  }
                }}
                aria-label={`${isEn ? "Go to" : "Ir para"} ${label} (${section.index})`}
                aria-current={isActive ? "true" : undefined}
                className="relative flex items-center justify-center h-5 w-5 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {/* Active Outer Glow Ring */}
                {isActive && (
                  <motion.span
                    layoutId="activeSideNavGlow"
                    className="absolute inset-0 rounded-full bg-amber-400/20 border border-amber-400/80 shadow-[0_0_12px_rgba(245,158,11,0.6)]"
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                  />
                )}

                {/* Center Dot Indicator */}
                <motion.span
                  animate={{
                    scale: isActive ? 1.25 : isHovered ? 1.1 : 1,
                    backgroundColor: isActive 
                      ? "#f59e0b" 
                      : isHovered 
                        ? "#fbbf24" 
                        : "#71717a"
                  }}
                  transition={{ duration: 0.2 }}
                  className={`h-2 w-2 rounded-full transition-colors ${
                    isActive
                      ? "bg-amber-400 shadow-sm"
                      : "bg-zinc-500/70 hover:bg-amber-300"
                  }`}
                />
              </button>
            </div>
          );
        })}
      </div>

      {/* Footer Controls: Audio Toggle & Scroll Percentage */}
      <motion.div 
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-2 flex flex-col items-center gap-1.5"
      >
        {/* Sound FX Mute/Unmute Toggle */}
        <button
          type="button"
          onClick={toggleSound}
          aria-label={isMuted ? (isEn ? "Enable Sound Effects" : "Ativar Efeitos Sonoros") : (isEn ? "Mute Sound Effects" : "Desativar Efeitos Sonoros")}
          title={isMuted ? (isEn ? "Sound Effects: Muted (Click to enable)" : "Efeitos Sonoros: Mudos (Clique para ativar)") : (isEn ? "Sound Effects: Active (Click to mute)" : "Efeitos Sonoros: Ativos (Clique para desativar)")}
          className={`h-6 w-6 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
            isMuted 
              ? "bg-zinc-900/80 border-zinc-800 text-zinc-500 hover:text-zinc-300"
              : "bg-amber-500/15 border-amber-500/40 text-amber-400 hover:bg-amber-500/25"
          }`}
        >
          {isMuted ? (
            <VolumeX className="h-3 w-3" />
          ) : (
            <Volume2 className="h-3 w-3 animate-pulse" />
          )}
        </button>

        {/* Scroll percentage */}
        <div className="px-1.5 py-0.5 rounded-full bg-stone-900/50 dark:bg-zinc-950/60 border border-stone-800/60 dark:border-zinc-800/80 backdrop-blur-md">
          <span className="font-mono text-[9px] font-bold text-amber-400/90 tabular-nums">
            {Math.round(scrollProgress)}%
          </span>
        </div>

        {/* Keyboard shortcut indicator when hovered */}
        <AnimatePresence>
          {isNavContainerHovered && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-zinc-900/90 border border-zinc-800 text-[8px] font-mono text-zinc-400 shadow-sm"
              title={isEn ? "Use Up/Down Arrow keys to navigate" : "Use as setas Cima/Baixo para navegar"}
            >
              <span>↑</span>
              <span>↓</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </aside>
  );
}
