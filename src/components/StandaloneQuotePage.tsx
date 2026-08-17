import React from "react";
import ContactForm from "./ContactForm";
import BudgetStatus from "./BudgetStatus";
import BlockedAccessScreen from "./BlockedAccessScreen";
import { PenTool, ArrowLeft, Copy, Check, Share2, Sparkles, ExternalLink, ShieldCheck, HelpCircle, Lock, UserCheck } from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { useToast } from "../context/ToastContext";

interface StandaloneQuotePageProps {
  onBackToHome: () => void;
  onOpenRegister?: () => void;
  onUnlockAccess?: () => void;
}

export default function StandaloneQuotePage({ 
  onBackToHome,
  onOpenRegister,
  onUnlockAccess 
}: StandaloneQuotePageProps) {
  const { language } = useLanguageTheme();
  const { showToast } = useToast();
  const [copiedLink, setCopiedLink] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState<"form" | "status">("form");

  const [isVisitor, setIsVisitor] = React.useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const loggedIn = localStorage.getItem("lns_logged_in_client");
      return !loggedIn;
    } catch {
      return true;
    }
  });

  const [isBlocked, setIsBlocked] = React.useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const loggedIn = localStorage.getItem("lns_logged_in_client");
      if (loggedIn) return false;
      return localStorage.getItem("lns_access_blocked") === "true";
    } catch {
      return false;
    }
  });

  React.useEffect(() => {
    const syncState = () => {
      try {
        const loggedIn = localStorage.getItem("lns_logged_in_client");
        const blocked = localStorage.getItem("lns_access_blocked") === "true";
        setIsVisitor(!loggedIn);
        setIsBlocked(!loggedIn && blocked);
      } catch {}
    };

    window.addEventListener("storage", syncState);
    window.addEventListener("lns_visitor_state_changed", syncState);
    return () => {
      window.removeEventListener("storage", syncState);
      window.removeEventListener("lns_visitor_state_changed", syncState);
    };
  }, []);

  const triggerRegistration = () => {
    if (onOpenRegister) {
      onOpenRegister();
    } else {
      window.dispatchEvent(new CustomEvent("lns_trigger_mandatory_registration", { detail: { reason: "restricted_quote", section: "standalone_quote" } }));
    }
  };

  if (isBlocked) {
    return (
      <BlockedAccessScreen 
        onUnlockSuccess={(account) => {
          if (onUnlockAccess) onUnlockAccess();
          setIsBlocked(false);
        }}
      />
    );
  }

  const getDirectUrl = () => {
    if (typeof window === "undefined") return "https://lnscreativedesignstudio.com/#orcamento";
    const origin = window.location.origin;
    const pathname = window.location.pathname === "/" ? "" : window.location.pathname;
    return `${origin}${pathname}#orcamento`;
  };

  const handleCopyLink = () => {
    const url = getDirectUrl();
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    showToast(
      language === "en"
        ? "Direct Quote Page link copied to clipboard!"
        : "Link direto da página de orçamento copiado!",
      "success"
    );
    setTimeout(() => setCopiedLink(false), 3000);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-amber-500 selection:text-zinc-950 pb-16">
      {/* Top Bar for Standalone Quote Page */}
      <header className="sticky top-0 z-50 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/80 px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo identical to main home page Header */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-zinc-950 shadow-md shadow-amber-500/10">
              <PenTool className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <span className="block font-sans text-xl sm:text-2xl font-black tracking-wider text-white uppercase">
                LNS
              </span>
              <span className="block -mt-1 font-mono text-[10px] font-semibold tracking-[0.25em] text-amber-400 uppercase whitespace-nowrap">
                Creative Design
              </span>
            </div>
            <span className="ml-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 font-mono text-[10px] font-bold text-amber-400 uppercase tracking-widest whitespace-nowrap">
              Portal de Orçamento
            </span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/40 font-mono text-xs text-amber-400 transition-all cursor-pointer"
              title="Copiar link direto desta página para enviar aos clientes"
            >
              {copiedLink ? <Check className="h-4 w-4 text-emerald-400" /> : <Share2 className="h-4 w-4 text-amber-400" />}
              <span>{copiedLink ? "Link Copiado!" : "Copiar Link Direto (#orcamento)"}</span>
            </button>

            <button
              type="button"
              onClick={onBackToHome}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-sans text-xs font-bold transition-all cursor-pointer shadow-md shadow-amber-500/10"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Voltar ao Website Principal</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-8">
        
        {/* Restricted Area Notice for Visitors */}
        {isVisitor && (
          <div className="rounded-3xl border-2 border-amber-500/40 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 p-6 sm:p-8 shadow-2xl relative overflow-hidden">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-zinc-950 shadow-lg shadow-amber-500/20">
                  <Lock className="h-6 w-6 stroke-[2.5]" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] font-bold text-amber-400 uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">
                      Área Restrita do Website
                    </span>
                  </div>
                  <h3 className="font-sans text-base sm:text-lg font-black text-white">
                    Página de Orçamento e Solicitação — Registo Obrigatório
                  </h3>
                  <p className="font-sans text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-2xl">
                    Esta página dedicada a orçamentos e acompanhamento de propostas é uma <strong>área restrita para clientes registados</strong>. Conclua o seu registo obrigatório para enviar pedidos com carimbo oficial e assinaturas da designer.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={triggerRegistration}
                className="w-full md:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-400 text-zinc-950 font-sans text-xs font-black uppercase tracking-wider hover:brightness-110 shadow-lg shadow-amber-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
              >
                <UserCheck className="h-4 w-4 stroke-[2.5]" />
                <span>Fazer Cadastro Obrigatório Agora</span>
              </button>
            </div>
          </div>
        )}

        {/* Banner with Direct Page Info */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-zinc-900 via-zinc-900/90 to-zinc-950 border border-amber-500/20 p-6 sm:p-8 shadow-2xl">
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
            <Sparkles className="h-48 w-48 text-amber-400" />
          </div>
          
          <div className="relative z-10 space-y-3 max-w-3xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 font-mono text-xs text-amber-400 font-bold">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
              <span>Formulário Oficial e Direto de Pedido de Orçamento</span>
            </div>

            <h1 className="text-2xl sm:text-4xl font-extralight tracking-tight text-white font-serif">
              Solicitação de Orçamento Personalizado
            </h1>

            <p className="text-zinc-300 text-xs sm:text-sm leading-relaxed font-sans">
              Esta é a página dedicada e direta para pedir orçamentos à designer <strong>Lectícia Nicolau</strong>. 
              Ao preencher e enviar o seu pedido abaixo, ele é automaticamente registado no nosso sistema seguro e sincronizado com o WhatsApp oficial da designer para atendimento rápido.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab("form")}
                className={`px-4 py-2 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "form"
                    ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20"
                    : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                }`}
              >
                1. Solicitar Novo Orçamento
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("status")}
                className={`px-4 py-2 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                  activeTab === "status"
                    ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/20"
                    : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
                }`}
              >
                2. Acompanhar Estado de Orçamento
              </button>

              <div className="ml-auto flex items-center gap-2 font-mono text-xs text-zinc-400 bg-zinc-950/60 px-3 py-1.5 rounded-lg border border-zinc-800/80">
                <span className="text-zinc-400">Link direto:</span>
                <code className="text-amber-400 font-bold">{getDirectUrl()}</code>
              </div>
            </div>
          </div>
        </div>

        {/* Form or Status View */}
        {activeTab === "form" ? (
          <div className="bg-zinc-900/60 rounded-3xl border border-zinc-800/80 p-2 sm:p-6 shadow-2xl">
            <ContactForm />
          </div>
        ) : (
          <div className="bg-zinc-900/60 rounded-3xl border border-zinc-800/80 p-2 sm:p-6 shadow-2xl">
            <BudgetStatus />
          </div>
        )}
      </main>

      {/* Standalone Footer */}
      <footer className="mt-16 border-t border-zinc-800/80 py-8 text-center font-mono text-xs text-zinc-400 space-y-2">
        <p>© 2026 LNS Creative Design Studio • Lectícia Nicolau. Todos os direitos reservados.</p>
        <p className="text-[11px] text-zinc-400">Luanda, Angola • Atendimento Nacional e Internacional</p>
      </footer>
    </div>
  );
}
