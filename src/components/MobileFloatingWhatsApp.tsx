import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { MessageSquare, Sparkles } from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";

interface MobileFloatingWhatsAppProps {
  agentName?: string;
}

interface RippleEffect {
  id: number;
  x: number;
  y: number;
  size: number;
}

export default function MobileFloatingWhatsApp({ agentName }: MobileFloatingWhatsAppProps = {}) {
  const { language } = useLanguageTheme();
  const [isVisible, setIsVisible] = useState(false);
  const [ripples, setRipples] = useState<RippleEffect[]>([]);

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      const windowHeight = window.innerHeight;
      const documentHeight = document.documentElement.scrollHeight;
      
      // 1. Show floating button after the user scrolls past the hero section (180px)
      const isPastHero = scrollY > 180;
      
      // 2. Detect if the user has reached or is viewing the footer (where contact buttons already exist)
      let isAtFooter = false;
      const footerElement = document.querySelector("footer");
      
      if (footerElement) {
        const footerRect = footerElement.getBoundingClientRect();
        // Hide as soon as the top of the footer enters near the viewport bottom
        if (footerRect.top <= windowHeight - 40) {
          isAtFooter = true;
        }
      } else {
        // Fallback calculation if footer element isn't found
        if (documentHeight - (scrollY + windowHeight) < 350) {
          isAtFooter = true;
        }
      }

      // Only display floating button if scrolled past hero AND not yet at the footer
      if (isPastHero && !isAtFooter) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // 1. Calculate click coordinates for ripple animation
    const buttonRect = e.currentTarget.getBoundingClientRect();
    const rippleSize = Math.max(buttonRect.width, buttonRect.height) * 2;
    const rippleX = e.clientX - buttonRect.left - rippleSize / 2;
    const rippleY = e.clientY - buttonRect.top - rippleSize / 2;
    const newRipple: RippleEffect = {
      id: Date.now() + Math.random(),
      x: rippleX,
      y: rippleY,
      size: rippleSize,
    };

    setRipples((prev) => [...prev, newRipple]);

    // 2. Dispatch custom quote/contact event so system registers interaction and opens WhatsApp prefill
    window.dispatchEvent(
      new CustomEvent("lns_prefill_quote", {
        detail: {
          contactType: "WhatsApp_Floating_Mobile",
          service: "Design Gráfico / Portfólio",
          source: "Mobile_Floating_Button",
          agent: agentName || "LNS Creative"
        }
      })
    );

    // 3. Open WhatsApp directly with personalized greeting if agentName is present
    const greetingName = agentName ? agentName.trim() : "Lectícia";
    const defaultMsg = encodeURIComponent(
      `Olá ${greetingName}! Estive a ver o vosso portfólio na LNS Creative e gostaria de solicitar um orçamento para um projeto de design.`
    );
    window.open(`https://wa.me/244945915082?text=${defaultMsg}`, "_blank", "noopener,noreferrer");
  };

  const removeRipple = (rippleId: number) => {
    setRipples((prev) => prev.filter((r) => r.id !== rippleId));
  };

  const displayName = agentName ? agentName.trim() : null;

  const buttonText = language === "en" 
    ? (displayName ? `Talk to ${displayName}` : "Talk to LNS")
    : language === "es" 
    ? (displayName ? `Hablar con ${displayName}` : "Hablar con LNS")
    : (displayName ? `Falar com ${displayName}` : "Falar com a LNS");

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 30 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 30 }}
          transition={{ type: "spring", stiffness: 350, damping: 25 }}
          className="fixed bottom-5 right-4 z-40 md:hidden print-hide"
        >
          <button
            type="button"
            onClick={handleClick}
            className="group relative flex items-center gap-2.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 py-3.5 px-5 text-zinc-950 font-sans text-xs font-black uppercase tracking-wider shadow-[0_8px_25px_rgba(245,158,11,0.45)] border-2 border-white/60 dark:border-zinc-900 active:scale-95 transition-all duration-200 cursor-pointer select-none"
            aria-label="Falar com a LNS no WhatsApp"
          >
            {/* Ripple Animation Layer */}
            <div className="absolute inset-0 overflow-hidden rounded-full pointer-events-none">
              <AnimatePresence>
                {ripples.map((ripple) => (
                  <motion.span
                    key={ripple.id}
                    initial={{ scale: 0, opacity: 0.65 }}
                    animate={{ scale: 1, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.6, ease: "easeOut" }}
                    onAnimationComplete={() => removeRipple(ripple.id)}
                    style={{
                      position: "absolute",
                      left: ripple.x,
                      top: ripple.y,
                      width: ripple.size,
                      height: ripple.size,
                    }}
                    className="rounded-full bg-white/50 pointer-events-none"
                  />
                ))}
              </AnimatePresence>
            </div>

            {/* Ambient Pulse Ping animation */}
            <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-zinc-950" />
            </span>

            {/* WhatsApp / Chat Icon with pulse */}
            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-zinc-950 text-amber-400 shadow-sm relative z-10">
              <MessageSquare className="h-3.5 w-3.5 fill-current" />
            </div>

            {/* Label */}
            <span className="font-extrabold text-zinc-950 whitespace-nowrap drop-shadow-sm relative z-10">
              {buttonText}
            </span>

            <Sparkles className="h-3.5 w-3.5 text-zinc-950/70 relative z-10" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
