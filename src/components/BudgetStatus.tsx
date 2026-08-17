import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Search, 
  RefreshCw, 
  ChevronDown, 
  ChevronUp, 
  FileText, 
  AlertCircle, 
  Plus, 
  MessageSquare,
  Sparkles,
  Landmark,
  Smartphone,
  CreditCard,
  CheckCircle2,
  PenTool,
  ShieldCheck,
  Calendar,
  X,
  Trash2,
  Printer,
  Download,
  Lock,
  UserCheck
} from "lucide-react";
import { BudgetRequest } from "../types";
import { getSingleBudgetFromFirestore } from "../lib/firestore";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { useToast } from "../context/ToastContext";
import ScrollReveal from "./ScrollReveal";
import { 
  renderSealAndSignatureToCanvas, 
  exportSealCertificatePDF, 
  exportCombinedStampAndSignaturePNG,
  exportSingleBudgetPDF
} from "../lib/pdfSealUtils";

export default function BudgetStatus() {
  const { language } = useLanguageTheme();
  const { showToast } = useToast();
  
  const [isVisitor, setIsVisitor] = React.useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const loggedIn = localStorage.getItem("lns_logged_in_client");
      return !loggedIn;
    } catch {
      return true;
    }
  });

  React.useEffect(() => {
    const checkVisitor = () => {
      try {
        const loggedIn = localStorage.getItem("lns_logged_in_client");
        setIsVisitor(!loggedIn);
      } catch {}
    };

    window.addEventListener("storage", checkVisitor);
    window.addEventListener("lns_visitor_state_changed", checkVisitor);
    return () => {
      window.removeEventListener("storage", checkVisitor);
      window.removeEventListener("lns_visitor_state_changed", checkVisitor);
    };
  }, []);

  const triggerMandatoryRegistrationPrompt = () => {
    window.dispatchEvent(
      new CustomEvent("lns_trigger_mandatory_registration", {
        detail: { reason: "restricted_status", section: "budget_status" }
      })
    );
  };
  
  const [localBudgets, setLocalBudgets] = React.useState<BudgetRequest[]>([]);
  const [isSyncing, setIsSyncing] = React.useState(false);
  const [expandedBudgetId, setExpandedBudgetId] = React.useState<string | null>(null);
  const [searchId, setSearchId] = React.useState("");
  const [isSearching, setIsSearching] = React.useState(false);
  const [selectedVerifyBudget, setSelectedVerifyBudget] = React.useState<BudgetRequest | null>(null);
  const verifyCanvasRef = React.useRef<HTMLCanvasElement | null>(null);

  React.useEffect(() => {
    if (selectedVerifyBudget && verifyCanvasRef.current) {
      renderSealAndSignatureToCanvas(verifyCanvasRef.current, {
        hash: `LNS-DSG-${selectedVerifyBudget.id.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase()}`,
      });
    }
  }, [selectedVerifyBudget]);

  // Translations
  const trans = {
    pt: {
      sectionTitle: "Rastrear Pedido de Orçamento",
      sectionDesc: "Acompanhe o progresso do seu orçamento em tempo real através do código de rastreio (ID do Pedido). Os pedidos efetuados neste navegador são guardados de forma totalmente privada e automática.",
      noBudgets: "Nenhum pedido de orçamento encontrado localmente neste dispositivo.",
      importTitle: "Encontrar outro Orçamento",
      importPlaceholder: "Introduza o ID do orçamento (ex: budget-1718919289292)",
      importBtn: "Rastrear Orçamento",
      syncBtn: "Sincronizar Estados",
      statusPending: "Pendente",
      statusApproved: "Aprovado",
      statusSent: "Enviado",
      statusRejected: "Rejeitado",
      descPending: "O seu pedido foi recebido com sucesso e encontra-se em análise de requisitos pela Designer. Entraremos em contacto em breve! ✨",
      descApproved: "Boas notícias! O seu orçamento foi aprovado pela designer. Clique no botão de WhatsApp abaixo para agendarmos o início dos trabalhos! 🎉",
      descSent: "A proposta detalhada do seu projeto já foi elaborada e enviada! Por favor, consulte os seus canais de contacto (e-mail ou telefone). 😊",
      descRejected: "De momento não temos vaga na agenda para aceitar novos projetos com este perfil. Agradecemos o interesse nos nossos serviços.",
      btnChat: "Conversar no WhatsApp",
      detailShow: "Ver detalhes do pedido",
      detailHide: "Ocultar detalhes",
      searchSuccess: "Orçamento localizado com segurança e adicionado à sua lista!",
      searchNotFound: "Não foi encontrado nenhum orçamento correspondente a este ID de rastreio.",
      syncSuccess: "Estados dos orçamentos atualizados com sucesso!",
      idLabel: "Código do Pedido",
      refLabel: "Orçamento",
      valueLabel: "Preço Estimado",
      dateLabel: "Data de Submissão",
    },
    en: {
      sectionTitle: "Track Quote Request",
      sectionDesc: "Follow the progress of your project in real-time using your tracking code (Request ID). Quote requests submitted on this browser are securely saved locally.",
      noBudgets: "No quote requests found on this device.",
      importTitle: "Find another Budget",
      importPlaceholder: "Enter budget ID (e.g., budget-1718919289292)",
      importBtn: "Track Budget",
      syncBtn: "Sync Status",
      statusPending: "Pending",
      statusApproved: "Approved",
      statusSent: "Sent",
      statusRejected: "Rejected",
      descPending: "Your request was received and is under analysis by the designer. We will contact you soon! ✨",
      descApproved: "Great news! Your budget is approved. Click the WhatsApp button below to schedule the start of your project! 🎉",
      descSent: "The detailed proposal has been created and sent! Please check your communication channels. 😊",
      descRejected: "Currently, we don't have open slots in our schedule for this project type. Thank you for your interest.",
      btnChat: "Chat on WhatsApp",
      detailShow: "Show request details",
      detailHide: "Hide details",
      searchSuccess: "Budget securely located and added to your tracking list!",
      searchNotFound: "No budget request was found matching this tracking ID.",
      syncSuccess: "Budget statuses successfully updated!",
      idLabel: "Request Code",
      refLabel: "Budget",
      valueLabel: "Estimated Price",
      dateLabel: "Submission Date",
    }
  };

  const t = language === "en" ? trans.en : trans.pt;

  // Load budgets from localStorage on mount (for local tracking)
  React.useEffect(() => {
    const loadLocal = () => {
      try {
        const stored = localStorage.getItem("lns_budget_requests");
        if (stored) {
          setLocalBudgets(JSON.parse(stored));
        }
      } catch (err) {
        console.error("Error loading budgets from localStorage:", err);
      }
    };
    
    loadLocal();
    
    window.addEventListener("lns_budgets_updated", loadLocal);
    return () => {
      window.removeEventListener("lns_budgets_updated", loadLocal);
    };
  }, []);

  // Sync statuses from Firestore for Guest Users
  const handleSync = async () => {
    if (localBudgets.length === 0) return;
    setIsSyncing(true);
    let updatedCount = 0;
    
    try {
      const updatedBudgets = [...localBudgets];
      for (let i = 0; i < updatedBudgets.length; i++) {
        const budget = updatedBudgets[i];
        const liveBudget = await getSingleBudgetFromFirestore(budget.id);
        if (liveBudget) {
          if (liveBudget.status !== budget.status || liveBudget.budgetNumber !== budget.budgetNumber || liveBudget.budget !== budget.budget) {
            updatedBudgets[i] = liveBudget;
            updatedCount++;
          }
        }
      }
      
      if (updatedCount > 0) {
        setLocalBudgets(updatedBudgets);
        localStorage.setItem("lns_budget_requests", JSON.stringify(updatedBudgets));
        window.dispatchEvent(new Event("lns_budgets_updated"));
      }
      showToast(t.syncSuccess, "success");
    } catch (err) {
      console.error("Error syncing budgets:", err);
    } finally {
      setIsSyncing(false);
    }
  };

  // Search/Import budget by ID
  const handleSearchAndImport = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = searchId.trim();
    if (!cleanId) return;

    setIsSearching(true);
    try {
      const budget = await getSingleBudgetFromFirestore(cleanId);
      if (budget) {
        // Add to local list if not already there
        const exists = localBudgets.some(b => b.id === budget.id);
        let newList = [...localBudgets];
        if (exists) {
          newList = newList.map(b => b.id === budget.id ? budget : b);
        } else {
          newList = [budget, ...newList];
        }
        
        setLocalBudgets(newList);
        localStorage.setItem("lns_budget_requests", JSON.stringify(newList));
        window.dispatchEvent(new Event("lns_budgets_updated"));
        setSearchId("");
        showToast(t.searchSuccess, "success");
        setExpandedBudgetId(budget.id);
      } else {
        showToast(t.searchNotFound, "error");
      }
    } catch (err) {
      console.error("Error searching budget:", err);
      showToast(t.searchNotFound, "error");
    } finally {
      setIsSearching(false);
    }
  };

  const getStatusConfig = (status: BudgetRequest['status']) => {
    switch (status) {
      case 'Pendente':
        return {
          color: "text-amber-400 bg-amber-500/10 border-amber-500/20",
          light: "bg-amber-400 shadow-amber-400/50",
          progress: 25,
          text: t.statusPending,
          desc: t.descPending,
          stepIndex: 1
        };
      case 'Enviado':
        return {
          color: "text-sky-400 bg-sky-500/10 border-sky-500/20",
          light: "bg-sky-400 shadow-sky-400/50",
          progress: 60,
          text: t.statusSent,
          desc: t.descSent,
          stepIndex: 2
        };
      case 'Aprovado':
        return {
          color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
          light: "bg-emerald-400 shadow-emerald-400/50",
          progress: 100,
          text: t.statusApproved,
          desc: t.descApproved,
          stepIndex: 3
        };
      case 'Rejeitado':
        return {
          color: "text-red-400 bg-red-500/10 border-red-500/20",
          light: "bg-red-400 shadow-red-400/50",
          progress: 100,
          text: t.statusRejected,
          desc: t.descRejected,
          stepIndex: 0
        };
      default:
        return {
          color: "text-zinc-400 bg-zinc-500/10 border-zinc-500/20",
          light: "bg-zinc-400 shadow-zinc-400/50",
          progress: 10,
          text: status,
          desc: "Pedido recebido...",
          stepIndex: 0
        };
    }
  };

  const handleWhatsAppChat = (budget: BudgetRequest) => {
    const message = `Olá Lectícia! Sou o(a) ${budget.name}. Gostaria de acompanhar o andamento do meu pedido de orçamento para *${budget.projectType}* (Orçamento nº ${budget.budgetNumber || ""}, ID: ${budget.id}).`;
    window.open(`https://wa.me/244945915082?text=${encodeURIComponent(message)}`, "_blank");
  };

  const handleUpdatePaymentMethod = async (budget: BudgetRequest, method: 'Transferência Bancária' | 'Multicaixa Express') => {
    const updatedBudget = { ...budget, paymentMethod: method };
    const updatedList = localBudgets.map(b => b.id === budget.id ? updatedBudget : b);
    setLocalBudgets(updatedList);
    localStorage.setItem("lns_budget_requests", JSON.stringify(updatedList));
    window.dispatchEvent(new Event("lns_budgets_updated"));

    try {
      const { updateBudgetStatusInFirestore } = await import("../lib/firestore");
      await updateBudgetStatusInFirestore(budget.id, undefined, undefined, undefined, undefined, method);
    } catch (err) {
      console.error("Firestore update error:", err);
    }

    // Auto-send notification to Lectícia's WhatsApp (+244 945 915 082)
    try {
      const waMessage = `Olá Lectícia! Confirmo a escolha do método de pagamento *${method}* para o Orçamento ${budget.budgetNumber || budget.id} (${budget.projectType}). Cliente: ${budget.name} (${budget.contactVal}).`;
      window.open(`https://wa.me/244945915082?text=${encodeURIComponent(waMessage)}`, "_blank");
    } catch (waErr) {
      console.error("WhatsApp notification launch error:", waErr);
    }

    showToast(
      language === "en"
        ? `Payment method '${method}' registered and sent to Lectícia's WhatsApp! 💳`
        : language === "es"
        ? `¡Método de pago '${method}' registrado y enviado al WhatsApp de Lectícia! 💳`
        : `Método de pagamento '${method}' registado e enviado para o WhatsApp de Lectícia (+244 945 915 082)! 💳`,
      "success"
    );
  };

  const handleVerifySignature = (budget: BudgetRequest) => {
    setSelectedVerifyBudget(budget);
    showToast(
      language === "en"
        ? `✔ Opening Digital Signature & Official Seal for ${budget.budgetNumber || budget.id}...`
        : language === "es"
        ? `✔ Abriendo Firma Digital y Sello Oficial para ${budget.budgetNumber || budget.id}...`
        : `✔ A abrir Assinatura Digital e Carimbo Oficial do Orçamento ${budget.budgetNumber || budget.id}...`,
      "success"
    );
  };

  return (
    <div id="rastreamento" className="w-full bg-stone-50/50 dark:bg-zinc-950/20 border-t border-stone-200 dark:border-zinc-900 py-16 px-4 sm:px-6 lg:px-8 snap-start transition-colors duration-300">
      <ScrollReveal direction="up" duration={0.8}>
        <div className="mx-auto max-w-4xl">
        
        {/* Header Block */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-mono font-bold mb-4 uppercase tracking-wider">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Painel de Rastreio Público</span>
          </div>
          <h2 className="font-sans text-2xl font-black tracking-tight text-stone-900 dark:text-white sm:text-3xl">
            {t.sectionTitle}
          </h2>
          <p className="mt-3 max-w-2xl mx-auto text-sm text-stone-600 dark:text-zinc-400 leading-relaxed font-medium">
            {t.sectionDesc}
          </p>
        </div>

        {/* Sync & Find Row */}
        <div className="space-y-8">
          {/* Visitor Mode Restricted Notice */}
          {isVisitor && (
            <div className="rounded-2xl border-2 border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-amber-500/15 p-5 shadow-lg relative overflow-hidden">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow-md">
                    <Lock className="h-5 w-5 stroke-[2.5]" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] font-bold text-amber-400 uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">
                        {language === "en" ? "RESTRICTED AREA: TRACKING" : "ÁREA RESTRITA: RASTREIO DE ORÇAMENTOS"}
                      </span>
                    </div>
                    <h4 className="font-sans text-sm sm:text-base font-extrabold text-white">
                      {language === "en" ? "Mandatory Registration Required" : "Registo Obrigatório para Rastrear e Acompanhar"}
                    </h4>
                    <p className="font-sans text-xs text-zinc-300 leading-relaxed max-w-xl">
                      {language === "en"
                        ? "Real-time quote tracking, proposal updates, and certificate downloads are restricted to registered clients. Complete your registration now to unlock access."
                        : "O rastreio de propostas e histórico de orçamentos é exclusivo para clientes registados. Conclua o seu registo obrigatório para desbloquear o acesso completo."}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={triggerMandatoryRegistrationPrompt}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-zinc-950 font-sans text-xs font-black uppercase tracking-wider hover:brightness-110 shadow-md shadow-amber-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                >
                  <UserCheck className="h-4 w-4 stroke-[2.5]" />
                  <span>{language === "en" ? "Complete Registration" : "Fazer Registo Obrigatório"}</span>
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Find budget form */}
            <form onSubmit={handleSearchAndImport} className="md:col-span-8 flex gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  placeholder={t.importPlaceholder}
                  value={searchId}
                  onChange={(e) => setSearchId(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-3 pl-11 text-xs text-stone-900 dark:text-white placeholder-stone-400 dark:placeholder-zinc-500 outline-none transition-colors focus:border-amber-500 font-mono shadow-sm"
                />
                <Search className="absolute left-4 top-3.5 h-4 w-4 text-stone-400 dark:text-zinc-500" />
              </div>
              <button
                type="submit"
                disabled={isSearching}
                className="px-5 py-3 rounded-xl bg-stone-900 dark:bg-zinc-900 hover:bg-stone-800 dark:hover:bg-zinc-800 text-xs font-bold text-white border border-stone-800 dark:border-zinc-800 transition-colors cursor-pointer flex items-center gap-2 whitespace-nowrap disabled:opacity-50 shadow-sm"
              >
                {isSearching ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{t.importBtn}</span>
              </button>
            </form>

            {/* Sync Button */}
            <div className="md:col-span-4 flex justify-end">
              <button
                onClick={handleSync}
                disabled={isSyncing || localBudgets.length === 0}
                className="w-full md:w-auto px-5 py-3 rounded-xl bg-amber-500/10 hover:bg-amber-500/25 border border-amber-500/20 text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-40 shadow-sm"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? "animate-spin" : ""}`} />
                <span>{t.syncBtn}</span>
              </button>
            </div>
          </div>

          {/* Budget Requests List */}
          <div className="space-y-4">
            {localBudgets.length === 0 ? (
              <div className="rounded-2xl border border-stone-200 dark:border-zinc-900 bg-white/60 dark:bg-zinc-950/40 p-10 text-center shadow-sm">
                <AlertCircle className="mx-auto h-8 w-8 text-stone-400 dark:text-zinc-600 mb-3" />
                <p className="text-stone-500 dark:text-zinc-500 text-xs font-medium font-sans">{t.noBudgets}</p>
              </div>
            ) : (
              localBudgets.map((budget) => {
                const config = getStatusConfig(budget.status);
                const isExpanded = expandedBudgetId === budget.id;
                
                return (
                  <div 
                    key={budget.id}
                    className="rounded-2xl border border-stone-200 dark:border-zinc-900 bg-white dark:bg-zinc-950/60 hover:border-amber-500/30 dark:hover:border-zinc-800 transition-all overflow-hidden shadow-sm"
                  >
                    {/* Summary Row */}
                    <div 
                      onClick={() => setExpandedBudgetId(isExpanded ? null : budget.id)}
                      className="p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 cursor-pointer select-none"
                    >
                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20 shadow-sm">
                            {budget.budgetNumber || t.refLabel}
                          </span>
                          <h4 className="text-sm font-black text-stone-900 dark:text-white font-sans">{budget.projectType}</h4>
                          <div className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[10px] font-bold ${config.color}`}>
                            <span className={`h-1.5 w-1.5 rounded-full ${config.light} animate-ping`} />
                            <span>{config.text}</span>
                          </div>
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-stone-500 dark:text-zinc-500 font-mono">
                          <span>{t.dateLabel}: <b className="text-stone-700 dark:text-zinc-400">{budget.date}</b></span>
                          <span className="hidden sm:inline text-stone-300 dark:text-zinc-800">|</span>
                          <span>{t.valueLabel}: <b className="text-amber-600 dark:text-amber-400">{(budget.budget || 0).toLocaleString()} Kz</b></span>
                          {budget.preferredStartDate && (
                            <>
                              <span className="hidden sm:inline text-stone-300 dark:text-zinc-800">|</span>
                              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold">
                                <Calendar className="h-3 w-3 shrink-0" />
                                <span>Início: <b>{budget.preferredStartDate}</b></span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end border-t border-stone-100 dark:border-zinc-900/40 md:border-t-0 pt-3 md:pt-0">
                        <span className="text-[10px] text-stone-400 dark:text-zinc-500 hover:text-stone-700 dark:hover:text-zinc-300 transition-colors font-mono hidden sm:inline">
                          ID: {budget.id}
                        </span>
                        <button className="p-1.5 rounded-lg bg-stone-100 dark:bg-zinc-900 text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-200 dark:hover:bg-zinc-800 transition-colors">
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Expansion details */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2 }}
                          className="border-t border-zinc-900/60 bg-zinc-950/80 px-6 py-5 space-y-5"
                        >
                          <div className="space-y-3">
                            <div className="flex justify-between items-center text-[11px] font-mono">
                              <span className="text-zinc-400">Progresso do Pedido</span>
                              <span className="text-amber-400 font-bold">{config.progress}%</span>
                            </div>
                            <div className="w-full h-2 rounded-full bg-zinc-900 overflow-hidden">
                              <div 
                                className="h-full rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 transition-all duration-500"
                                style={{ width: `${config.progress}%` }}
                              />
                            </div>
                            <p className="text-xs text-zinc-300 font-sans leading-relaxed bg-zinc-900/40 p-3 rounded-xl border border-zinc-900">
                              {config.desc}
                            </p>
                          </div>

                          <div className="space-y-1.5">
                            <span className="text-[10px] text-zinc-500 uppercase font-mono tracking-wider">A Minha Ideia Enviada:</span>
                            <div className="rounded-xl bg-zinc-900/20 p-3.5 text-xs text-zinc-400 leading-relaxed font-sans border border-zinc-900/40 max-h-36 overflow-y-auto whitespace-pre-wrap">
                              {budget.description}
                            </div>
                          </div>

                          <div className="rounded-xl bg-zinc-900/40 p-3.5 border border-zinc-900 space-y-2.5 text-xs">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-2.5">
                                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                                  {budget.paymentMethod === "Multicaixa Express" ? <Smartphone className="h-4 w-4" /> : <Landmark className="h-4 w-4" />}
                                </div>
                                <div>
                                  <span className="text-[10px] text-zinc-500 font-mono block">Método de Pagamento Registado:</span>
                                  <span className="font-extrabold text-white">{budget.paymentMethod || "Transferência Bancária"}</span>
                                </div>
                              </div>
                              <span className="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20 self-start sm:self-auto flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                                {budget.paymentMethod === "Multicaixa Express" ? "Express (+244 945 915 082)" : "IBAN / Transferência Directa"}
                              </span>
                            </div>

                            {/* Quick Change / Re-confirm Payment Method Buttons */}
                            <div className="pt-2 border-t border-zinc-850/60 flex flex-wrap items-center gap-2">
                              <span className="text-[10px] font-mono text-zinc-500">Alterar / Confirmar Escolha:</span>
                              <button
                                type="button"
                                onClick={() => handleUpdatePaymentMethod(budget, "Transferência Bancária")}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer flex items-center gap-1.5 ${
                                  budget.paymentMethod === "Transferência Bancária" || !budget.paymentMethod
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                                    : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
                                }`}
                              >
                                <Landmark className="h-3 w-3" />
                                <span>IBAN Bancário</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleUpdatePaymentMethod(budget, "Multicaixa Express")}
                                className={`px-2.5 py-1 rounded-lg text-[10px] font-bold font-mono transition-all cursor-pointer flex items-center gap-1.5 ${
                                  budget.paymentMethod === "Multicaixa Express"
                                    ? "bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm"
                                    : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
                                }`}
                              >
                                <Smartphone className="h-3 w-3" />
                                <span>MCX Express</span>
                              </button>
                            </div>
                          </div>

                          {/* Impressão Gráfica Física Section */}
                          {(budget.hasPhysicalPrinting || budget.printingMaterialType) && (
                            <div className="rounded-xl bg-amber-500/10 p-3.5 border border-amber-500/30 space-y-2 text-xs">
                              <div className="flex items-center gap-2 text-amber-400 font-bold">
                                <Printer className="h-4 w-4" />
                                <span>Impressão Gráfica Física Solicitada (Parceria Gráfica LNS)</span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px] text-zinc-300">
                                <div>
                                  <span className="text-zinc-500 block">Tipo de Material:</span>
                                  <span className="font-bold text-white">{budget.printingMaterialType || "Material Impresso"}</span>
                                </div>
                                <div>
                                  <span className="text-zinc-500 block">Quantidade:</span>
                                  <span className="font-bold text-white">{budget.printingQuantity || 100} un.</span>
                                </div>
                                <div>
                                  <span className="text-zinc-500 block">Custo de Impressão:</span>
                                  <span className="font-bold text-amber-400">{(budget.printingCost || 0).toLocaleString()} Kz</span>
                                </div>
                              </div>
                              {budget.printingNotes && (
                                <div className="text-[11px] text-zinc-400 font-sans border-t border-amber-500/20 pt-1.5">
                                  <b>Observações/Especificações:</b> {budget.printingNotes}
                                </div>
                              )}
                              <div className="pt-2 border-t border-amber-500/20 flex items-center justify-between font-mono text-xs">
                                <span className="text-zinc-400">Total com Impressão Gráfica:</span>
                                <span className="font-extrabold text-amber-400 text-sm">
                                  {((budget.budget || 0) + (budget.printingCost || 0)).toLocaleString()} Kz
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Assinatura e Carimbo Digital LNS Validation */}
                          <div className="rounded-xl bg-gradient-to-r from-emerald-950/30 via-zinc-900/60 to-zinc-900/40 p-3 sm:p-3.5 border border-emerald-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs w-full max-w-full overflow-hidden">
                            <div className="flex items-center gap-2.5 min-w-0 max-w-full">
                              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                                <ShieldCheck className="h-4 w-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="text-[10px] text-zinc-400 font-mono block truncate">Autenticidade da Folha de Orçamento:</span>
                                <span className="font-extrabold text-white flex flex-wrap items-center gap-1.5 text-xs">
                                  <span className="truncate max-w-full">Assinatura Digital & Carimbo Oficial LNS</span>
                                  <span className="text-[9px] font-mono text-emerald-300 bg-emerald-500/20 px-1.5 py-0.5 rounded border border-emerald-500/30 shrink-0">VALIDADO</span>
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleVerifySignature(budget)}
                              className="w-full sm:w-auto px-3 py-2 sm:py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 font-mono text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 shrink-0 self-stretch sm:self-auto"
                            >
                              <PenTool className="h-3.5 w-3.5" />
                              <span>Verificar Carimbo Digital</span>
                            </button>
                          </div>

                          <div className="flex flex-col sm:flex-row gap-3 pt-2">
                            <button
                              type="button"
                              onClick={() => {
                                exportSingleBudgetPDF(budget);
                                showToast("Folha de Orçamento em PDF gerada com sucesso!", "success");
                              }}
                              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black px-4 py-2.5 text-xs transition-all cursor-pointer shadow-lg shadow-amber-500/10"
                            >
                              <Download className="h-4 w-4" />
                              <span>Baixar Folha de Orçamento (PDF)</span>
                            </button>

                            <button
                              onClick={() => handleWhatsAppChat(budget)}
                              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 px-4 py-2.5 text-xs font-bold text-emerald-400 transition-all cursor-pointer"
                            >
                              <MessageSquare className="h-4 w-4" />
                              <span>{t.btnChat}</span>
                            </button>

                            <div className="flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 px-4 py-2 text-[10px] text-zinc-400 font-mono select-all truncate max-w-full">
                              {t.idLabel}: {budget.id}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </ScrollReveal>

    {/* RESPONSIVE DIGITAL SEAL & SIGNATURE VERIFICATION CANVAS MODAL */}
    <AnimatePresence>
      {selectedVerifyBudget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            className="relative w-full max-w-xl sm:max-w-2xl md:max-w-3xl bg-zinc-950 border border-zinc-800 rounded-2xl p-4 sm:p-6 space-y-4 shadow-2xl text-white my-auto max-h-[92vh] overflow-y-auto"
          >
            {/* Modal Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-850">
              <div className="flex items-center gap-2.5 min-w-0 max-w-[85%]">
                <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 shrink-0">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-sans font-extrabold text-sm sm:text-base text-white truncate">
                    Certificado Digital & Carimbo Oficial
                  </h3>
                  <p className="text-[10px] sm:text-xs text-zinc-400 font-mono truncate">
                    Orçamento {selectedVerifyBudget.budgetNumber || selectedVerifyBudget.id}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedVerifyBudget(null)}
                className="p-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Signature Canvas Area with Responsive Breakpoints */}
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-mono text-zinc-400">
                <span className="flex items-center gap-1.5 font-bold text-emerald-400">
                  <Sparkles className="h-3.5 w-3.5" />
                  Carimbo & Assinatura Digital Auditável
                </span>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                  VERIFICADO ✔
                </span>
              </div>

              {/* Responsive Canvas Box */}
              <div className="relative w-full max-w-full overflow-hidden rounded-xl bg-white p-2 sm:p-3 shadow-lg border border-zinc-200">
                <canvas
                  ref={verifyCanvasRef}
                  className="w-full h-auto max-w-full block object-contain aspect-[11/4.2] rounded-lg"
                />
              </div>

              {/* Mobile Text Layout Fallback (Ensures full accessibility on small mobile screens) */}
              <div className="block sm:hidden p-3 rounded-xl bg-zinc-900 border border-zinc-800 space-y-2 text-xs">
                <div className="flex items-center justify-between text-[10px] font-mono text-amber-400 pb-1 border-b border-zinc-800">
                  <span>LNS CREATIVE DESIGN</span>
                  <span>CARIMBO OFICIAL</span>
                </div>
                <div className="flex flex-col gap-1 text-[11px]">
                  <div className="font-bold text-white truncate">
                    Signatária: Lectícia Nicolau da Silva
                  </div>
                  <div className="text-zinc-400 truncate text-[10px]">
                    Diretora Criativa & Founder
                  </div>
                  <div className="font-mono text-[9px] text-emerald-400 break-all pt-1">
                    Hash: LNS-DSG-{(selectedVerifyBudget.id || "2026").replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase()}
                  </div>
                </div>
              </div>
            </div>

            {/* Verification Metadata Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono bg-zinc-900/60 p-3 rounded-xl border border-zinc-850">
              <div className="space-y-1">
                <span className="text-[10px] text-zinc-500 block uppercase">Código de Autenticidade:</span>
                <span className="font-bold text-emerald-300 break-all text-[11px] block">
                  LNS-DSG-{(selectedVerifyBudget.id || "2026").replace(/[^a-zA-Z0-9]/g, "").toUpperCase()}
                </span>
              </div>
              <div className="space-y-1 sm:text-right">
                <span className="text-[10px] text-zinc-500 block uppercase">NIF & Sede Registados:</span>
                <span className="font-bold text-zinc-300 text-[11px] block truncate">
                  NIF: 01007672LA040 • Viana, Luanda
                </span>
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  exportSealCertificatePDF({
                    hash: `LNS-DSG-${selectedVerifyBudget.id.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase()}`,
                  });
                  showToast("📄 Certificado PDF transferido com sucesso!", "success");
                }}
                className="px-3 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <FileText className="h-4 w-4" />
                <span>Baixar Certificado PDF</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportCombinedStampAndSignaturePNG({
                    hash: `LNS-DSG-${selectedVerifyBudget.id.replace(/[^a-zA-Z0-9]/g, "").slice(-8).toUpperCase()}`,
                  });
                  showToast("🖼️ Carimbo & Assinatura PNG baixados!", "success");
                }}
                className="px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white border border-zinc-800 font-bold text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <PenTool className="h-4 w-4 text-amber-400" />
                <span>Baixar Carimbo PNG</span>
              </button>

              <button
                type="button"
                onClick={() => setSelectedVerifyBudget(null)}
                className="px-3 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-bold text-xs transition-all cursor-pointer text-center"
              >
                Fechar
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  </div>
  );
}
