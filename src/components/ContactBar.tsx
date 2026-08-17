import React from "react";
import { Phone, Instagram, MessageSquare, ExternalLink } from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import ScrollReveal from "./ScrollReveal";

export default function ContactBar() {
  const { language, t } = useLanguageTheme();

  const contacts = [
    {
      name: "WhatsApp",
      value: "+244 945 915 082",
      href: "https://wa.me/244945915082?text=Ol%C3%A1%20Lect%C3%ADcia%21%20Gostaria%20de%20solicitar%20um%20or%C3%A7amento%20para%20servi%C3%A7os%20de%20design%20gr%C3%A1fico.",
      icon: <MessageSquare className="h-5 w-5 text-amber-400 fill-amber-400/10" />,
      actionLabel: language === "en" ? "Chat on WhatsApp" : language === "es" ? "Chatear por WhatsApp" : "Conversar no WhatsApp"
    },
    {
      name: language === "en" ? "Phone Calls" : language === "es" ? "Llamadas Normales" : "Chamadas Normais",
      value: "+244 945 915 082 / +244 958 645 400",
      href: "tel:+244945915082",
      icon: <Phone className="h-5 w-5 text-amber-400" />,
      actionLabel: language === "en" ? "Call now" : language === "es" ? "Llamar agora" : "Telefonar agora"
    },
    {
      name: "Instagram",
      value: "lecticianicolaudasilva08",
      href: "https://instagram.com/lecticianicolaudasilva08",
      icon: <Instagram className="h-5 w-5 text-amber-400" />,
      actionLabel: language === "en" ? "Follow Profile" : language === "es" ? "Seguir Perfil" : "Seguir Perfil"
    }
  ];

  const handleWhatsAppClick = (e: React.MouseEvent) => {
    e.preventDefault();
    const defaultMsg = encodeURIComponent(
      "Olá Lectícia! Tenho uma ideia e gostaria de falar com a LNS Creative Design sobre um projeto."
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

  return (
    <footer className="border-t border-stone-200 dark:border-zinc-900 bg-stone-50 dark:bg-zinc-950 px-4 py-16 sm:px-6 lg:px-8 transition-colors duration-300 snap-start">
      <ScrollReveal direction="up" duration={0.8}>
        <div className="mx-auto max-w-7xl">
        
        {/* Powerful Final Closing Commercial Block (Point 10) */}
        <div className="mb-12 rounded-3xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-zinc-900/40 to-zinc-950 p-8 sm:p-12 text-center relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
          <span className="inline-block font-mono text-xs font-bold tracking-widest text-amber-500 uppercase mb-3 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30">
            {language === "en" ? "Let's work together" : language === "es" ? "Trabajemos juntos" : "Vamos iniciar o seu projeto"}
          </span>
          <h3 className="font-sans text-3xl sm:text-4xl lg:text-5xl font-extrabold text-stone-900 dark:text-white tracking-tight">
            {language === "en" ? "Got an idea?" : language === "es" ? "¿Tienes una idea?" : "Tens uma ideia?"}
          </h3>
          <p className="mt-4 max-w-2xl mx-auto font-sans text-base sm:text-lg text-stone-700 dark:text-zinc-300 font-medium leading-relaxed">
            {language === "en"
              ? "Let's turn it into visual impact. Whether it's a complete visual identity, an ad campaign, or simply an idea still on paper."
              : language === "es"
              ? "Vamos a transformarla en impacto visual. Ya sea una identidad visual completa, una campaña o simplemente una idea que aún está en el papel."
              : "Vamos transformá-la em impacto visual. Seja uma identidade visual, uma campanha ou simplesmente uma ideia que ainda está no papel."}
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="https://wa.me/244945915082?text=Ol%C3%A1%20Lect%C3%ADcia%21%20Tenho%20uma%20ideia%20e%20gostaria%20de%20falar%20com%20a%20LNS%20Creative%20Design."
              onClick={handleWhatsAppClick}
              className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-amber-500 via-yellow-500 to-amber-400 px-8 py-4 font-sans text-sm font-black text-zinc-950 shadow-xl shadow-amber-500/25 hover:scale-105 transition-all cursor-pointer"
            >
              <MessageSquare className="h-5 w-5 fill-current" />
              <span>{language === "en" ? "Talk to LNS" : language === "es" ? "Hablar con LNS" : "Falar com a LNS"}</span>
            </a>
            <a
              href="#contacto"
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-7 py-4 font-sans text-sm font-bold text-stone-800 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white transition-all shadow-sm cursor-pointer"
            >
              <Phone className="h-4 w-4 text-amber-500" />
              <span>{language === "en" ? "Fill Quote Form" : language === "es" ? "Completar Formulario" : "Preencher Formulário"}</span>
            </a>
          </div>
        </div>

        {/* Main Contacts Bar Block */}
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/10 p-6 sm:p-8 backdrop-blur-sm grid grid-cols-1 md:grid-cols-3 gap-6 shadow-sm">
          {contacts.map((contact) => (
            <a
              key={contact.name}
              href={contact.href}
              onClick={contact.name === "WhatsApp" ? handleWhatsAppClick : undefined}
              target="_blank"
              rel="noreferrer noopener"
              className="group flex items-start gap-4 p-4 rounded-xl hover:bg-stone-100 dark:hover:bg-zinc-900/40 border border-transparent hover:border-stone-200 dark:hover:border-zinc-800/80 transition-all cursor-pointer"
            >
              {/* Icon round background */}
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 dark:bg-zinc-900 text-amber-600 dark:text-amber-500 border border-stone-200 dark:border-zinc-800 transition-colors group-hover:bg-amber-500 group-hover:text-zinc-950">
                {contact.icon}
              </div>
              
              <div className="flex-1 min-w-0">
                <span className="block font-mono text-[10px] font-bold text-stone-500 dark:text-zinc-500 uppercase tracking-widest">
                  {contact.name}
                </span>
                <span className="block font-sans text-sm font-bold text-stone-900 dark:text-white mt-1 break-words group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">
                  {contact.value}
                </span>
                <span className="inline-flex items-center gap-1 font-sans text-[11px] font-semibold text-amber-600 dark:text-amber-500/80 group-hover:text-amber-700 dark:group-hover:text-amber-400 mt-2">
                  <span>{contact.actionLabel}</span>
                  <ExternalLink className="h-3 w-3" />
                </span>
              </div>
            </a>
          ))}
        </div>

        {/* Brand Copyright and Slogan Footer */}
        <div className="mt-12 pt-8 border-t border-stone-200 dark:border-zinc-900 flex flex-col md:flex-row items-center justify-between gap-4 text-center text-xs text-stone-500 dark:text-zinc-500 font-sans">
          <div>
            <span className="block font-black text-sm tracking-widest text-stone-700 dark:text-zinc-400 uppercase">LNS Creative Design</span>
            <span className="block font-mono text-[9px] text-amber-600/80 dark:text-amber-400/60 uppercase tracking-widest mt-0.5">"{t.footerSlogan}"</span>
          </div>
          
          <div>
            <p className="font-medium">© {new Date().getFullYear()} LNS Creative Design por Lectícia Nicolau da Silva.</p>
            <p className="mt-1 font-mono text-[10px] text-stone-400 dark:text-zinc-600">
              {language === "en" ? "Angola — All rights reserved." : language === "es" ? "Angola — Todos los derechos reservados." : "Angola — Todos os direitos reservados."}
            </p>
          </div>
        </div>

        </div>
      </ScrollReveal>
    </footer>
  );
}

