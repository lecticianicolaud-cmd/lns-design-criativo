import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { 
  Settings, 
  Menu, 
  X, 
  MessageSquare,
  PenTool,
  Fingerprint,
  Users,
  Home,
  Layers,
  Image,
  CreditCard,
  HelpCircle,
  Star,
  Phone,
  Calculator,
  ChevronRight,
  Sparkles,
  ExternalLink,
  Shield,
  Clock,
  ArrowRight
} from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { useAuth } from "../context/AuthContext";
import { getClientsFromFirestore, getRegisteredClientsFromFirestore } from "../lib/firestore";

interface HeaderNavItem {
  label: string;
  href: string;
  icon: any;
  desc: string;
  badge?: string;
  isHighlight?: boolean;
}

interface HeaderProps {
  activePage?: "home" | "cliente" | "admin" | "orcamento";
  onNavigate?: (page: "home" | "cliente" | "admin" | "orcamento", targetSection?: string) => void;
  isAdminOpen: boolean;
  setIsAdminOpen: (open: boolean) => void;
  isClientOpen: boolean;
  setIsClientOpen: (open: boolean) => void;
  portfolioCount: number;
}

export default function Header({ 
  activePage = "home",
  onNavigate,
  isAdminOpen, 
  setIsAdminOpen, 
  isClientOpen,
  setIsClientOpen,
  portfolioCount,
}: HeaderProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const { language, t } = useLanguageTheme();
  const { isAdmin } = useAuth();
  const [pendingCount, setPendingCount] = React.useState(0);
  const [unreadClientsCount, setUnreadClientsCount] = React.useState(0);

  // Lock body scroll and handle Escape key when drawer is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setIsMobileMenuOpen(false);
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else {
      document.body.style.overflow = "";
    }
  }, [isMobileMenuOpen]);

  const handleAdminToggle = () => {
    if (onNavigate) {
      if (activePage === "admin") {
        onNavigate("home");
      } else {
        onNavigate("admin");
      }
    } else {
      setIsAdminOpen(!isAdminOpen);
      if (!isAdminOpen) {
        setIsClientOpen(false);
      }
    }
  };

  const handleClientToggle = () => {
    if (onNavigate) {
      if (activePage === "cliente") {
        onNavigate("home");
      } else {
        onNavigate("cliente");
      }
    } else {
      setIsClientOpen(!isClientOpen);
      if (!isClientOpen) {
        setIsAdminOpen(false);
      }
    }
  };

  const updatePendingCount = () => {
    try {
      const stored = localStorage.getItem("lns_budget_requests");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const count = parsed.filter((b: any) => b.status === "Pendente").length;
          setPendingCount(count);
          return;
        }
      }
      setPendingCount(1); // Default to 1 (Manuel Santos demo budget)
    } catch (e) {
      setPendingCount(0);
    }
  };

  const updateUnreadClientsCount = async () => {
    try {
      let readKeys: string[] = [];
      try {
        readKeys = JSON.parse(localStorage.getItem("lns_read_client_keys") || "[]");
      } catch {
        readKeys = [];
      }

      let localPinClients: any[] = [];
      try {
        const stored = localStorage.getItem("lns_client_accounts");
        if (stored) localPinClients = JSON.parse(stored);
      } catch {}

      let localEmailClients: any[] = [];
      try {
        const stored = localStorage.getItem("lns_users_list");
        if (stored) localEmailClients = JSON.parse(stored);
      } catch {}

      const [pinFirestore, emailFirestore] = await Promise.all([
        getClientsFromFirestore().catch(() => []),
        getRegisteredClientsFromFirestore().catch(() => [])
      ]);

      const pinMap = new Map<string, any>();
      if (Array.isArray(localPinClients)) {
        localPinClients.forEach(c => { if (c && c.phone) pinMap.set(c.phone, c); });
      }
      if (Array.isArray(pinFirestore)) {
        pinFirestore.forEach(c => { if (c && c.phone) pinMap.set(c.phone, c); });
      }

      const emailMap = new Map<string, any>();
      if (Array.isArray(localEmailClients)) {
        localEmailClients.forEach(c => {
          const key = c.id || c.uid || c.email;
          if (key) emailMap.set(key, c);
        });
      }
      if (Array.isArray(emailFirestore)) {
        emailFirestore.forEach(c => {
          const key = c.id || c.uid || c.email;
          if (key) emailMap.set(key, c);
        });
      }

      let unreadCount = 0;
      pinMap.forEach((_client, phone) => {
        if (!readKeys.includes(`pin-${phone}`)) {
          unreadCount++;
        }
      });

      emailMap.forEach((_client, key) => {
        if (!readKeys.includes(`email-${key}`)) {
          unreadCount++;
        }
      });

      setUnreadClientsCount(unreadCount);
    } catch (e) {
      console.error("Error updating unread clients count:", e);
    }
  };

  React.useEffect(() => {
    updatePendingCount();
    updateUnreadClientsCount();

    const handleBudgetsUpdated = () => {
      updatePendingCount();
    };

    const handleClientsUpdated = () => {
      updateUnreadClientsCount();
    };

    window.addEventListener("lns_budgets_updated", handleBudgetsUpdated);
    window.addEventListener("lns_clients_updated", handleClientsUpdated);
    window.addEventListener("storage", handleClientsUpdated);

    return () => {
      window.removeEventListener("lns_budgets_updated", handleBudgetsUpdated);
      window.removeEventListener("lns_clients_updated", handleClientsUpdated);
      window.removeEventListener("storage", handleClientsUpdated);
    };
  }, []);

  const headerRef = React.useRef<HTMLElement>(null);

  // Dynamically update CSS custom property for header height and scroll-margin-top
  React.useEffect(() => {
    const updateHeaderMetrics = () => {
      if (headerRef.current) {
        const height = headerRef.current.getBoundingClientRect().height;
        if (height > 0) {
          document.documentElement.style.setProperty("--header-height", `${height}px`);
          // Add 1.25rem (20px) optical clearance so section headings are never occluded
          document.documentElement.style.setProperty("--scroll-snap-margin", `${height + 20}px`);
        }
      }
    };

    updateHeaderMetrics();

    let resizeObserver: ResizeObserver | null = null;
    if (headerRef.current && typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        updateHeaderMetrics();
      });
      resizeObserver.observe(headerRef.current);
    }

    window.addEventListener("resize", updateHeaderMetrics);
    return () => {
      window.removeEventListener("resize", updateHeaderMetrics);
      if (resizeObserver && headerRef.current) {
        resizeObserver.disconnect();
      }
    };
  }, []);

  const isEn = language === "en";

  // Body scroll lock and escape key handler when mobile drawer is open
  React.useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          setIsMobileMenuOpen(false);
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "";
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else {
      document.body.style.overflow = "";
    }
  }, [isMobileMenuOpen]);

  const navItems: HeaderNavItem[] = [
    { 
      label: t.navInicio, 
      href: "#inicio", 
      icon: Home, 
      desc: isEn ? "Hero, highlights & intro" : "Apresentação & destaques",
    },
    { 
      label: t.navServicos, 
      href: "#servicos", 
      icon: Layers, 
      desc: isEn ? "Design services & packages" : "Serviços & soluções",
    },
    { 
      label: t.navPortfolio, 
      href: "#portfolio", 
      icon: Image, 
      desc: isEn ? "Creative gallery & projects" : "Portfólio & case studies",
      badge: portfolioCount > 0 ? `${portfolioCount}` : undefined
    },
    { 
      label: isEn ? "Process" : "Processo", 
      href: "#processo", 
      icon: PenTool, 
      desc: isEn ? "5-step workflow & delivery" : "Como trabalhamos em 5 etapas",
    },
    { 
      label: t.navPagamentos, 
      href: "#pagamento", 
      icon: CreditCard, 
      desc: isEn ? "Bank coordinates & IBAN" : "Coordenadas bancárias & IBAN",
    },
    { 
      label: t.navFaqs, 
      href: "#faqs", 
      icon: HelpCircle, 
      desc: isEn ? "Frequently asked questions" : "Perguntas frequentes",
    },
    { 
      label: t.navComentarios, 
      href: "#comentarios", 
      icon: Star, 
      desc: isEn ? "Client reviews & feedback" : "Avaliações de clientes",
    },
    { 
      label: t.navContacto, 
      href: "#contacto", 
      icon: Phone, 
      desc: isEn ? "Direct message & contact form" : "Mensagem direta & formulário",
    },
  ];

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    if (onNavigate) {
      onNavigate("home", href);
    } else {
      if (isAdminOpen) {
        setIsAdminOpen(false);
      }
      if (isClientOpen) {
        setIsClientOpen(false);
      }
      setTimeout(() => {
        const element = document.querySelector(href);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
      }, 100);
    }
  };

  const handleWhatsappClick = () => {
    const defaultMsg = encodeURIComponent(
      "Olá Lectícia! Gostaria de solicitar um orçamento para serviços de design na LNS Creative."
    );
    try {
      window.dispatchEvent(new CustomEvent("lns_prefill_quote", {
        detail: {
          contactType: "WhatsApp"
        }
      }));
    } catch {}

    window.open(`https://wa.me/244945915082?text=${defaultMsg}`, "_blank", "noopener,noreferrer");
    setIsMobileMenuOpen(false);
  };

  return (
    <header ref={headerRef} className="sticky top-0 z-50 w-full border-b border-stone-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/85 backdrop-blur-md transition-colors duration-300">
      <div className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
        
        {/* Logo LNS Creative Design */}
        <a 
          href="#inicio" 
          onClick={(e) => {
            e.preventDefault();
            if (onNavigate) onNavigate("home", "#inicio");
            else handleNavClick(e, "#inicio");
          }} 
          className="flex items-center gap-2 sm:gap-3 group shrink-0 min-w-fit select-none"
        >
          <div className="relative flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-zinc-950 shadow-md shadow-amber-500/10 transition-transform group-hover:scale-105">
            <PenTool className="h-4 w-4 sm:h-5 sm:w-5 stroke-[2.5]" />
            <div className="absolute -inset-1 rounded-xl bg-amber-500/20 blur opacity-0 transition-opacity group-hover:opacity-100" />
          </div>
          <div className="shrink-0">
            <span className="block font-sans text-lg sm:text-2xl font-black tracking-wider text-stone-900 dark:text-white uppercase whitespace-nowrap">
              LNS
            </span>
            <span className="block -mt-1 font-mono text-[8.5px] sm:text-[10px] font-semibold tracking-[0.2em] sm:tracking-[0.25em] text-amber-600 dark:text-amber-400 uppercase whitespace-nowrap">
              Creative Design
            </span>
          </div>
        </a>

        {/* Desktop Navigation (shown on xl and wider screens) */}
        <nav className="hidden xl:flex items-center gap-3.5 2xl:gap-5 shrink-0">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              onClick={(e) => handleNavClick(e, item.href)}
              className="font-sans text-xs 2xl:text-sm font-semibold text-stone-700 dark:text-zinc-400 transition-colors hover:text-amber-600 dark:hover:text-amber-400 whitespace-nowrap"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Right Header Section: CTA + Hamburger Menu */}
        <div className="flex items-center gap-1.5 sm:gap-3 ml-auto shrink-0">
          
          {/* Main Solicitar Orçamento CTA Button */}
          <button
            type="button"
            onClick={handleWhatsappClick}
            className="flex items-center gap-1.5 sm:gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 px-2.5 sm:px-4 py-2 font-sans text-[11px] sm:text-xs font-black text-zinc-950 hover:from-amber-400 hover:to-yellow-400 shadow-md shadow-amber-500/15 transition-all hover:-translate-y-0.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <MessageSquare className="h-3.5 w-3.5 fill-current shrink-0" />
            <span className="hidden xs:inline sm:inline">{t.solicitarOrcamento}</span>
            <span className="inline xs:hidden sm:hidden">Orçamento</span>
          </button>

          {/* Universal Hamburger Menu Button */}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(prev => !prev)}
            className={`relative flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border transition-all cursor-pointer shrink-0 ${
              isMobileMenuOpen
                ? "bg-amber-500 text-zinc-950 border-amber-500 shadow-md shadow-amber-500/20"
                : "border-stone-200 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-900 text-stone-800 dark:text-zinc-200 hover:bg-stone-200 dark:hover:bg-zinc-800"
            }`}
            aria-label={isMobileMenuOpen ? "Fechar menu" : "Abrir menu e acessos"}
            title="Menu & Acessos"
          >
            {isMobileMenuOpen ? <X className="h-4.5 w-4.5 sm:h-5 sm:w-5 stroke-[2.5]" /> : <Menu className="h-4.5 w-4.5 sm:h-5 sm:w-5 stroke-[2.5]" />}
            
            {/* Discrete notification dot on hamburger icon if there are pending items */}
            {(pendingCount > 0 || unreadClientsCount > 0) && !isMobileMenuOpen && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white shadow-sm ring-2 ring-white dark:ring-zinc-950">
                {(pendingCount + unreadClientsCount) > 9 ? "9+" : (pendingCount + unreadClientsCount)}
              </span>
            )}
          </button>
        </div>

      </div>

      {/* Accessible Slide-Out Drawer Menu (Contains Portals, Tools & Full Navigation) */}
      {typeof document !== "undefined" && createPortal(
        <AnimatePresence>
          {isMobileMenuOpen && (
            <div className="fixed inset-0 z-[99999] h-screen h-[100dvh] w-screen overflow-hidden">
              {/* Backdrop Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: "easeOut" }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/80 backdrop-blur-sm cursor-pointer"
                aria-hidden="true"
              />

              {/* Slide-out Drawer Panel */}
              <motion.aside
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", stiffness: 330, damping: 32, mass: 0.9 }}
                className="fixed top-0 right-0 bottom-0 h-full max-h-[100dvh] w-[90vw] max-w-sm sm:max-w-md bg-zinc-950 border-l border-zinc-800/90 shadow-2xl flex flex-col z-20 overflow-hidden"
                role="dialog"
                aria-modal="true"
                aria-label="Menu de Navegação Principal"
              >
                {/* Drawer Top Header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-900 bg-zinc-950 sticky top-0 z-20 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-zinc-950 shadow-sm font-black">
                      <PenTool className="h-4 w-4 stroke-[2.5]" />
                    </div>
                    <div>
                      <span className="block font-sans text-sm font-black tracking-wider text-white uppercase">
                        LNS Creative
                      </span>
                      <span className="block -mt-0.5 font-mono text-[9px] font-bold tracking-[0.2em] text-amber-400 uppercase">
                        Menu & Acessos
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
                    aria-label="Fechar menu"
                  >
                    <X className="h-4.5 w-4.5" />
                  </button>
                </div>

                {/* Scrollable Drawer Content */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5 divide-y divide-zinc-900 scrollbar-thin">
                  
                  {/* Fast Portal Access Cards */}
                  <div className="space-y-2.5 pb-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="block font-mono text-[10px] font-bold tracking-widest text-zinc-400 uppercase">
                        {isEn ? "EXCLUSIVE PORTALS" : "PORTAIS EXCLUSIVOS"}
                      </span>
                      <span className="font-mono text-[9px] text-amber-500/80">Área Reservada</span>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-2.5">
                      {/* Client Portal Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          handleClientToggle();
                        }}
                        className={`flex flex-col items-start justify-between p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] group cursor-pointer ${
                          isClientOpen || activePage === "cliente"
                            ? "border-amber-500 bg-amber-500/15 shadow-md shadow-amber-500/10 ring-1 ring-amber-500/30"
                            : "border-zinc-800 bg-zinc-900/90 hover:bg-zinc-850 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full mb-3">
                          <div className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
                            isClientOpen || activePage === "cliente"
                              ? "bg-amber-500 text-zinc-950 border-amber-400"
                              : "bg-amber-500/10 text-amber-400 border-amber-500/20 group-hover:bg-amber-500/20"
                          }`}>
                            <Fingerprint className="h-4 w-4" />
                          </div>
                          <ChevronRight className="h-3.5 w-3.5 text-zinc-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                        </div>
                        <div>
                          <span className="block font-sans text-xs font-bold text-zinc-100 group-hover:text-amber-300 transition-colors">Área Cliente</span>
                          <span className="block font-mono text-[9px] text-zinc-400 mt-0.5">Login & Cadastro</span>
                        </div>
                      </button>

                      {/* Admin Panel Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          handleAdminToggle();
                        }}
                        className={`flex flex-col items-start justify-between p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] group cursor-pointer ${
                          isAdminOpen || activePage === "admin"
                            ? "border-amber-500 bg-amber-500/15 shadow-md shadow-amber-500/10 ring-1 ring-amber-500/30"
                            : "border-zinc-800 bg-zinc-900/90 hover:bg-zinc-850 hover:border-zinc-700"
                        }`}
                      >
                        <div className="flex items-center justify-between w-full mb-3">
                          <div className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
                            isAdminOpen || activePage === "admin"
                              ? "bg-amber-500 text-zinc-950 border-amber-400"
                              : "bg-amber-500/10 text-amber-400 border-amber-500/20 group-hover:bg-amber-500/20"
                          }`}>
                            <Settings className="h-4 w-4" />
                          </div>
                          {pendingCount > 0 || unreadClientsCount > 0 ? (
                            <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[8px] font-black text-white shadow-sm">
                              {pendingCount + unreadClientsCount}
                            </span>
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5 text-zinc-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                          )}
                        </div>
                        <div>
                          <span className="block font-sans text-xs font-bold text-zinc-100 group-hover:text-amber-300 transition-colors">{t.painelDesigner}</span>
                          <span className="block font-mono text-[9px] text-zinc-400 mt-0.5">Área Restrita</span>
                        </div>
                      </button>
                    </div>
                  </div>

                  {/* Main Navigation Links List */}
                  <div className="pt-4 space-y-1.5">
                    <span className="block font-mono text-[10px] font-bold tracking-widest text-zinc-400 uppercase px-1 mb-2">
                      {isEn ? "MAIN SECTIONS" : "SECÇÕES DO ESTÚDIO"}
                    </span>

                    <nav className="space-y-1" aria-label="Links das secções">
                      {navItems.map((item) => {
                        const IconComponent = item.icon;
                        return (
                          <a
                            key={item.href}
                            href={item.href}
                            onClick={(e) => handleNavClick(e, item.href)}
                            className={`flex items-center justify-between p-2.5 rounded-2xl transition-all duration-200 active:scale-[0.98] ${
                              item.isHighlight
                                ? "bg-amber-500/10 border border-amber-500/30 text-amber-300 hover:bg-amber-500/20"
                                : "hover:bg-zinc-900/90 text-zinc-300 hover:text-white border border-transparent hover:border-zinc-800/80"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors ${
                                item.isHighlight 
                                  ? "bg-amber-500/20 text-amber-400 border border-amber-500/40" 
                                  : "bg-zinc-900 text-zinc-400 border border-zinc-800"
                              }`}>
                                <IconComponent className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className={`font-sans text-xs sm:text-sm font-bold truncate ${
                                    item.isHighlight ? "text-amber-300" : "text-zinc-100"
                                  }`}>
                                    {item.label}
                                  </span>
                                  {item.badge && (
                                    <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-zinc-800 border border-zinc-700 px-1.5 text-[9px] font-mono font-bold text-amber-400">
                                      {item.badge}
                                    </span>
                                  )}
                                  {item.isHighlight && (
                                    <span className="inline-flex items-center gap-1 shrink-0 rounded-md bg-amber-500 text-zinc-950 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wider">
                                      <Sparkles className="h-2.5 w-2.5" /> Directo
                                    </span>
                                  )}
                                </div>
                                <p className="font-sans text-[11px] text-zinc-500 truncate mt-0.5">
                                  {item.desc}
                                </p>
                              </div>
                            </div>

                            <ChevronRight className={`h-4 w-4 shrink-0 transition-transform ${
                              item.isHighlight ? "text-amber-400" : "text-zinc-600"
                            }`} />
                          </a>
                        );
                      })}
                    </nav>
                  </div>
                </div>

                {/* Drawer Bottom CTA Action Bar */}
                <div className="p-4 sm:p-5 border-t border-zinc-900 bg-zinc-950 space-y-2.5 mt-auto shrink-0">
                  <button
                    type="button"
                    onClick={handleWhatsappClick}
                    className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 text-zinc-950 font-extrabold text-xs uppercase tracking-wider transition-all shadow-lg shadow-amber-500/20 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                  >
                    <MessageSquare className="h-4 w-4 fill-current stroke-none" />
                    <span>{t.solicitarOrcamento}</span>
                    <ArrowRight className="h-4 w-4 stroke-[2.5]" />
                  </button>

                  <div className="flex items-center justify-between px-2 pt-1 text-[10px] font-mono text-zinc-500">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      <span>LNS Studio Online</span>
                    </div>
                    <span>v3.2 • Mobile Ready</span>
                  </div>
                </div>
              </motion.aside>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </header>
  );
}
