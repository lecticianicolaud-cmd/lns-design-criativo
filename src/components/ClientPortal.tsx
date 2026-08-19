import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User,
  Phone,
  Lock,
  CheckCircle2,
  AlertCircle,
  Clock,
  Download,
  Eye,
  FileText,
  FolderDown,
  Sparkles,
  ShieldCheck,
  Search,
  Filter,
  ExternalLink,
  MessageCircle,
  Receipt,
  Calendar,
  DollarSign,
  ChevronRight,
  LogOut,
  RefreshCw,
  Camera,
  Layers,
  FileCheck,
  Check,
  X,
  Share2,
  Image as ImageIcon,
  FileType
} from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { useToast } from "../context/ToastContext";
import { BudgetRequest, CreativeDeliverable, DigitalContract } from "../types";
import { getBudgetsFromFirestore, saveClientToFirestore, getContractsFromFirestore, saveContractToFirestore } from "../lib/firestore";
import { exportContractPDF, generateContractPDFDataUri } from "../lib/pdfSealUtils";
import ClientAccessGate from "./ClientAccessGate";

interface ClientAccount {
  name: string;
  phone: string;
  pin: string;
  biometricEnabled?: boolean;
  savePinEnabled?: boolean;
  profilePhoto?: string;
}

interface ClientPortalProps {
  onClose?: () => void;
  onNavigateToQuote?: () => void;
  initialTab?: "login" | "register";
}

// Sample fallback creative deliverables if a budget doesn't have custom ones attached yet
const getDemoDeliverablesForBudget = (budget: BudgetRequest): CreativeDeliverable[] => {
  const isApproved = budget.status === "Aprovado" || budget.status === "Concluído";
  if (!isApproved) return [];

  return [
    {
      id: `deliv-svg-${budget.id}`,
      title: `Logótipo Vetorial Master (${budget.projectType})`,
      fileType: "SVG",
      fileUrl: "https://raw.githubusercontent.com/lucide-icons/lucide/main/icons/pen-tool.svg",
      fileSize: "1.8 MB",
      description: "Ficheiro vetorial escalável em SVG com fundo transparente para impressão e web.",
      uploadedAt: budget.date ? budget.date.split("T")[0] : "2026-07-28",
      downloadCount: 4
    },
    {
      id: `deliv-pdf-${budget.id}`,
      title: `Manual de Identidade Visual & Guia de Marca`,
      fileType: "PDF",
      fileUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
      fileSize: "8.4 MB",
      description: "Documento executivo em PDF com paleta de cores, tipografia e regras de aplicação da marca.",
      uploadedAt: budget.date ? budget.date.split("T")[0] : "2026-07-29",
      downloadCount: 2
    },
    {
      id: `deliv-zip-${budget.id}`,
      title: `Pack HD Redes Sociais & Mockups 3D`,
      fileType: "AI/ZIP",
      fileUrl: "#",
      fileSize: "45.2 MB",
      description: "Arquivo comprimido com mockups 3D em alta resolução e artes editáveis em PNG/PSD.",
      uploadedAt: budget.date ? budget.date.split("T")[0] : "2026-07-30",
      downloadCount: 7
    }
  ];
};

export default function ClientPortal({ onClose, onNavigateToQuote, initialTab }: ClientPortalProps) {
  const { language } = useLanguageTheme();
  const { showToast } = useToast();

  const [loggedInClient, setLoggedInClient] = React.useState<ClientAccount | null>(null);
  const [clientBudgets, setClientBudgets] = React.useState<BudgetRequest[]>([]);
  const [clientContracts, setClientContracts] = React.useState<DigitalContract[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);

  // Portal Navigation Tabs
  const [activeTab, setActiveTab] = React.useState<"projects" | "downloads" | "contracts" | "profile">("projects");

  // Profile Edit State
  const [profileName, setProfileName] = React.useState("");
  const [profilePhone, setProfilePhone] = React.useState("");
  const [profileWhatsappAlerts, setProfileWhatsappAlerts] = React.useState(true);
  const [profileEmailAlerts, setProfileEmailAlerts] = React.useState(true);
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);

  React.useEffect(() => {
    if (loggedInClient) {
      setProfileName(loggedInClient.name || "");
      setProfilePhone(loggedInClient.phone || "");
    }
  }, [loggedInClient]);

  // Trigger status view activity alert for Admin
  React.useEffect(() => {
    if (loggedInClient) {
      const activityData = {
        type: 'status_view',
        clientName: loggedInClient.name || 'Cliente',
        timestamp: Date.now()
      };
      localStorage.setItem('lns_last_client_activity', JSON.stringify(activityData));
      window.dispatchEvent(new CustomEvent('lns_client_portal_activity', { detail: activityData }));
    }
  }, [loggedInClient, activeTab]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("Todos");

  // File & Contract Preview Modal State
  const [previewFile, setPreviewFile] = React.useState<CreativeDeliverable | null>(null);
  const [selectedContractForSigning, setSelectedContractForSigning] = React.useState<DigitalContract | null>(null);
  const [signingPassword, setSigningPassword] = React.useState("");
  const [isSigning, setIsSigning] = React.useState(false);

  // Load Logged-In Session
  const loadClientSession = () => {
    try {
      const saved = localStorage.getItem("lns_logged_in_client");
      if (saved) {
        setLoggedInClient(JSON.parse(saved));
      } else {
        setLoggedInClient(null);
      }
    } catch (e) {
      console.error("Error loading client session:", e);
      setLoggedInClient(null);
    }
  };

  // Fetch Contracts linked to Client
  const fetchContracts = async (clientPhone?: string, clientName?: string) => {
    try {
      const allContracts = await getContractsFromFirestore();
      if (clientPhone || clientName) {
        const cleanPhone = clientPhone ? clientPhone.replace(/\D/g, "") : "";
        const filtered = allContracts.filter(c => {
          const cPhone = c.clientPhone ? c.clientPhone.replace(/\D/g, "") : "";
          const phoneMatch = cleanPhone && cPhone && (cPhone.includes(cleanPhone) || cleanPhone.includes(cPhone));
          const nameMatch = clientName && c.clientName && c.clientName.toLowerCase().trim().includes(clientName.toLowerCase().trim());
          return phoneMatch || nameMatch;
        });
        setClientContracts(filtered);
      } else {
        setClientContracts([]);
      }
    } catch (err) {
      console.error("Error loading client contracts:", err);
    }
  };

  // Fetch Budgets linked to Client
  const fetchBudgets = async (clientPhone?: string, clientName?: string) => {
    setIsLoading(true);
    try {
      const allBudgets = await getBudgetsFromFirestore();
      
      // Also merge local storage budgets
      let localBudgets: BudgetRequest[] = [];
      try {
        const localSaved = localStorage.getItem("lns_budget_requests");
        if (localSaved) localBudgets = JSON.parse(localSaved);
      } catch {}

      const budgetMap = new Map<string, BudgetRequest>();
      allBudgets.forEach(b => budgetMap.set(b.id, b));
      localBudgets.forEach(b => {
        if (!budgetMap.has(b.id)) budgetMap.set(b.id, b);
      });

      const merged = Array.from(budgetMap.values());

      if (clientPhone || clientName) {
        const cleanPhone = clientPhone ? clientPhone.replace(/\D/g, "") : "";
        const filtered = merged.filter(b => {
          const bContact = b.contactVal ? b.contactVal.replace(/\D/g, "") : "";
          const phoneMatch = cleanPhone && bContact && (bContact.includes(cleanPhone) || cleanPhone.includes(bContact));
          const nameMatch = clientName && b.name && b.name.toLowerCase().trim() === clientName.toLowerCase().trim();
          return phoneMatch || nameMatch;
        });

        setClientBudgets(filtered);
      } else {
        setClientBudgets([]);
      }

      await fetchContracts(clientPhone, clientName);
    } catch (err) {
      console.error("Error loading client budgets:", err);
    } finally {
      setIsLoading(false);
    }
  };

  React.useEffect(() => {
    loadClientSession();
  }, []);

  React.useEffect(() => {
    if (loggedInClient) {
      fetchBudgets(loggedInClient.phone, loggedInClient.name);
    } else {
      setIsLoading(false);
    }
  }, [loggedInClient]);

  const handleLogout = () => {
    localStorage.removeItem("lns_logged_in_client");
    setLoggedInClient(null);
    setClientBudgets([]);
    showToast(
      language === "en" ? "Logged out of Client Portal." : "Sessão encerrada no Portal do Cliente.",
      "info"
    );
  };

  // Trigger file download
  const handleDownloadFile = (file: CreativeDeliverable, budgetNumber?: string) => {
    // Notify admin panel
    const activityData = {
      type: 'file_download',
      clientName: loggedInClient?.name || 'Cliente',
      fileName: file.title || 'Ficheiro',
      timestamp: Date.now()
    };
    localStorage.setItem('lns_last_client_activity', JSON.stringify(activityData));
    window.dispatchEvent(new CustomEvent('lns_client_portal_activity', { detail: activityData }));

    showToast(
      language === "en" ? `Initiating download: ${file.title}...` : `A iniciar transferência: ${file.title}...`,
      "success"
    );

    if (file.fileUrl && file.fileUrl !== "#" && file.fileUrl.startsWith("http")) {
      const a = document.createElement("a");
      a.href = file.fileUrl;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.download = file.title || "LNS_Creative_File";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } else {
      // Simulate downloadable text file or vector mockup
      const dummyContent = `LNS Creative Design Studio - Ficheiro Entregue
Projeto: ${budgetNumber || "LNS-DESIGN"}
Ficheiro: ${file.title}
Data: ${file.uploadedAt}
Status: Licenciado e Aprovado para Uso Comercial

Obrigado por escolher a LNS Creative Design!
WhatsApp: +244 945 915 082
      `;
      const blob = new Blob([dummyContent], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${file.title.replace(/[^a-zA-Z0-9]/g, "_")}.${file.fileType.toLowerCase() === "pdf" ? "pdf" : "txt"}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  // Open WhatsApp chat for project
  const handleOpenWhatsAppForProject = (budget: BudgetRequest) => {
    const text = encodeURIComponent(
      `Olá Lectícia! Sou o(a) cliente ${loggedInClient?.name || budget.name}. Gostava de falar sobre o meu projeto ${budget.projectType} (${budget.budgetNumber || "LNS-REQ"}).`
    );
    window.open(`https://wa.me/244945915082?text=${text}`, "_blank");
  };

  // If not logged in, render the login & access gate
  if (!loggedInClient) {
    return (
      <div className="min-h-[80vh] flex flex-col items-center justify-center p-4 sm:p-8 bg-zinc-950 text-white relative">
        <div className="w-full max-w-md space-y-6">
          <div className="text-center space-y-2">
            <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 font-mono text-[11px] font-bold text-amber-400 uppercase tracking-widest inline-block">
              Portal do Cliente • Área Segura
            </span>
            <h2 className="text-2xl font-black font-sans uppercase tracking-wide text-white">
              Aceda à Sua Área Exclusiva
            </h2>
            <p className="text-xs text-zinc-400 max-w-sm mx-auto leading-relaxed">
              Inicie sessão com o seu número de telefone e PIN para acompanhar o estado dos seus projetos e descarregar ficheiros criativos finais.
            </p>
          </div>

          <ClientAccessGate 
            onClose={onClose}
            initialTab={initialTab}
            onVisitorAccess={onClose}
            onSuccess={(client) => {
              setLoggedInClient(client);
            }}
          />
        </div>
      </div>
    );
  }

  // Gather all deliverables across active budgets
  const allDeliverablesWithBudget: { deliverable: CreativeDeliverable; budget: BudgetRequest }[] = [];
  clientBudgets.forEach(budget => {
    const customOrDemo = budget.deliverables && budget.deliverables.length > 0 
      ? budget.deliverables 
      : getDemoDeliverablesForBudget(budget);
    
    customOrDemo.forEach(deliv => {
      allDeliverablesWithBudget.push({ deliverable: deliv, budget });
    });
  });

  // Filter budgets based on search & status
  const filteredBudgets = clientBudgets.filter(b => {
    const matchesSearch = searchQuery === "" || 
      b.projectType.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.budgetNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.description && b.description.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus = statusFilter === "Todos" || b.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalValue = clientBudgets.reduce((sum, b) => sum + (b.budget || 0), 0);
  const completedProjectsCount = clientBudgets.filter(b => b.status === "Concluído" || b.status === "Aprovado").length;
  const inProgressProjectsCount = clientBudgets.filter(b => b.status === "Pendente" || b.status === "Enviado").length;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-amber-500 selection:text-zinc-950 pb-20">
      
      {/* Top Banner & Client Session Bar */}
      <div className="bg-zinc-900/90 border-b border-zinc-800/80 sticky top-0 z-40 backdrop-blur-xl px-4 sm:px-8 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Client Info */}
          <div className="flex items-center gap-3.5 w-full md:w-auto">
            <div className="relative h-12 w-12 rounded-2xl bg-gradient-to-tr from-amber-500/20 to-yellow-400/20 border border-amber-500/30 flex items-center justify-center shrink-0 overflow-hidden shadow-lg shadow-amber-500/5">
              {loggedInClient.profilePhoto ? (
                <img src={loggedInClient.profilePhoto} alt={loggedInClient.name} className="h-full w-full object-cover" />
              ) : (
                <User className="h-6 w-6 text-amber-400" />
              )}
              <span className="absolute bottom-0.5 right-0.5 h-3 w-3 rounded-full bg-emerald-500 border-2 border-zinc-950" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold text-white font-sans tracking-wide">
                  {loggedInClient.name}
                </h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30 font-mono text-[9px] font-bold text-amber-400 uppercase tracking-widest">
                  Sessão Autenticada
                </span>
              </div>
              <p className="text-xs font-mono text-zinc-400 flex items-center gap-2 mt-0.5">
                <span>{loggedInClient.phone}</span>
                <span className="text-zinc-600">•</span>
                <span className="text-emerald-400 flex items-center gap-1 text-[10px]">
                  <ShieldCheck className="h-3 w-3" />
                  Encriptação Cloud LNS
                </span>
              </p>
            </div>
          </div>

          {/* Quick Session Controls */}
          <div className="flex items-center gap-2.5 w-full md:w-auto justify-end">
            {onNavigateToQuote && (
              <button
                onClick={onNavigateToQuote}
                className="px-3.5 py-2 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5"
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Novo Orçamento</span>
              </button>
            )}

            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-zinc-800/80 hover:bg-red-500/10 border border-zinc-700/80 hover:border-red-500/30 text-zinc-300 hover:text-red-400 text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sair</span>
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

        </div>
      </div>

      {/* Main Portal Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 space-y-8">
        
        {/* KPI Dashboard Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          
          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 space-y-2 relative overflow-hidden group">
            <div className="absolute top-0 right-0 h-16 w-16 bg-amber-500/5 rounded-full blur-xl group-hover:bg-amber-500/10 transition-all" />
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Total Pedidos</span>
              <FileText className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-white font-mono">{clientBudgets.length}</div>
            <span className="text-[10px] text-zinc-500 block font-mono">Orçamentos solicitados</span>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 space-y-2 relative overflow-hidden group">
            <div className="absolute top-0 right-0 h-16 w-16 bg-emerald-500/5 rounded-full blur-xl group-hover:bg-emerald-500/10 transition-all" />
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Em Andamento</span>
              <Clock className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-white font-mono">{inProgressProjectsCount}</div>
            <span className="text-[10px] text-zinc-500 block font-mono">Projetos em produção</span>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 space-y-2 relative overflow-hidden group">
            <div className="absolute top-0 right-0 h-16 w-16 bg-sky-500/5 rounded-full blur-xl group-hover:bg-sky-500/10 transition-all" />
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Concluídos</span>
              <CheckCircle2 className="h-4 w-4 text-sky-400" />
            </div>
            <div className="text-2xl font-black text-white font-mono">{completedProjectsCount}</div>
            <span className="text-[10px] text-zinc-500 block font-mono">Prontos para entrega</span>
          </div>

          <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-2xl p-4 space-y-2 relative overflow-hidden group">
            <div className="absolute top-0 right-0 h-16 w-16 bg-purple-500/5 rounded-full blur-xl group-hover:bg-purple-500/10 transition-all" />
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider">Ficheiros Finais</span>
              <FolderDown className="h-4 w-4 text-purple-400" />
            </div>
            <div className="text-2xl font-black text-white font-mono">{allDeliverablesWithBudget.length}</div>
            <span className="text-[10px] text-zinc-500 block font-mono">Assets para download</span>
          </div>

        </div>

        {/* Primary Navigation Tabs */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-b border-zinc-800/80 pb-4">
          <div className="flex border border-zinc-800/80 gap-1 p-1 bg-zinc-900/80 rounded-2xl w-full sm:w-auto">
            
            <button
              type="button"
              onClick={() => setActiveTab("projects")}
              className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === "projects" 
                  ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/10" 
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Projetos & Status ({clientBudgets.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("downloads")}
              className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 relative ${
                activeTab === "downloads" 
                  ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/10" 
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <Download className="h-4 w-4" />
              <span>Ficheiros Finais ({allDeliverablesWithBudget.length})</span>
              {allDeliverablesWithBudget.length > 0 && (
                <span className={`inline-flex items-center justify-center shrink-0 px-2 py-0.5 rounded-full text-[9px] font-sans font-black ${activeTab === "downloads" ? "bg-zinc-950 text-amber-400" : "bg-amber-400 text-zinc-950"}`}>
                  Prontos
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("contracts")}
              className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 relative ${
                activeTab === "contracts" 
                  ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/10" 
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <FileCheck className="h-4 w-4" />
              <span>Contratos Digitais ({clientContracts.length})</span>
              {clientContracts.filter(c => c.status === "Pendente").length > 0 && (
                <span className={`inline-flex items-center justify-center shrink-0 px-2 py-0.5 rounded-full text-[9px] font-sans font-black ${activeTab === "contracts" ? "bg-zinc-950 text-rose-500" : "bg-rose-500 text-white animate-pulse"}`}>
                  {clientContracts.filter(c => c.status === "Pendente").length} Assinar
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("profile")}
              className={`flex-1 sm:flex-none px-5 py-2.5 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2 ${
                activeTab === "profile" 
                  ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/10" 
                  : "text-zinc-400 hover:text-white"
              }`}
            >
              <User className="h-4 w-4" />
              <span>Meu Perfil</span>
            </button>

          </div>

          {/* Refresh Action */}
          <button
            onClick={() => fetchBudgets(loggedInClient.phone, loggedInClient.name)}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-amber-400 text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-2 shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-amber-400" : ""}`} />
            <span>Atualizar Dados</span>
          </button>
        </div>

        {/* TAB 1: PROJECTS & STATUS LIST */}
        {activeTab === "projects" && (
          <div className="space-y-6">
            
            {/* Search & Status Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Pesquisar por projeto, número de orçamento ou descrição..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800/80 bg-zinc-900/60 px-4 py-2.5 pl-10 text-xs text-white placeholder-zinc-500 outline-none focus:border-amber-400 font-sans"
                />
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 shrink-0">
                {["Todos", "Pendente", "Enviado", "Aprovado", "Concluído"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-2 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      statusFilter === st
                        ? "bg-amber-500/20 border border-amber-500/40 text-amber-400"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>

            {/* Projects List */}
            {isLoading ? (
              <div className="py-16 text-center space-y-3">
                <RefreshCw className="h-8 w-8 text-amber-400 animate-spin mx-auto" />
                <p className="text-xs font-mono text-zinc-400">A sincronizar projetos da base de dados segura...</p>
              </div>
            ) : filteredBudgets.length > 0 ? (
              <div className="grid grid-cols-1 gap-6">
                {filteredBudgets.map((b) => {
                  const isCompleted = b.status === "Concluído" || b.status === "Aprovado";
                  const deliverables = b.deliverables && b.deliverables.length > 0 
                    ? b.deliverables 
                    : getDemoDeliverablesForBudget(b);

                  return (
                    <div 
                      key={b.id}
                      className="bg-zinc-900/60 border border-zinc-800/80 hover:border-amber-500/30 rounded-3xl p-6 transition-all duration-300 space-y-6 shadow-xl relative overflow-hidden"
                    >
                      {/* Top Header Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-800/60 pb-4">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-xl">
                            {b.budgetNumber || "LNS-REQ"}
                          </span>
                          <div>
                            <h4 className="text-base font-bold text-white font-sans">{b.projectType}</h4>
                            <span className="text-[11px] font-mono text-zinc-400">Data de Entrada: {b.date ? b.date.split("T")[0] : "Recente"}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1 rounded-full font-mono text-xs font-bold uppercase tracking-wider ${
                            b.status === "Aprovado" || b.status === "Concluído"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : b.status === "Rejeitado"
                              ? "bg-red-500/10 text-red-400 border border-red-500/20"
                              : "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"
                          }`}>
                            • Status: {b.status || "Pendente"}
                          </span>

                          <span className="font-mono text-xs font-bold text-zinc-200 bg-zinc-950 px-3 py-1 rounded-xl border border-zinc-800">
                            {b.budget ? b.budget.toLocaleString() : "0"} Kz
                          </span>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-xs text-zinc-300 leading-relaxed font-sans bg-zinc-950/50 p-4 rounded-2xl border border-zinc-850">
                        {b.description || "Sem notas ou briefing detalhado fornecido na solicitação."}
                      </p>

                      {/* Milestone Step Tracker */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs font-mono">
                          <span className="text-zinc-400 uppercase font-bold text-[10px]">Evolução do Projeto</span>
                          <span className="text-amber-400 font-bold">{isCompleted ? "100%" : "50%"}</span>
                        </div>
                        <div className="w-full bg-zinc-950 rounded-full h-2.5 border border-zinc-800 overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-1000 ${
                              isCompleted ? "bg-gradient-to-r from-emerald-500 to-teal-400" : "bg-gradient-to-r from-amber-500 to-yellow-400"
                            }`}
                            style={{ width: isCompleted ? "100%" : "50%" }}
                          />
                        </div>

                        {/* Pipeline Steps */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                          <div className="bg-zinc-950/80 border border-emerald-500/30 rounded-xl p-2.5 text-center">
                            <span className="text-[10px] font-mono text-emerald-400 font-bold block">✔ 1. Briefing</span>
                            <span className="text-[9px] text-zinc-400 block">Concluído</span>
                          </div>
                          <div className={`border rounded-xl p-2.5 text-center ${isCompleted ? "bg-zinc-950/80 border-emerald-500/30" : "bg-amber-500/5 border-amber-500/30"}`}>
                            <span className={`text-[10px] font-mono font-bold block ${isCompleted ? "text-emerald-400" : "text-amber-400"}`}>
                              {isCompleted ? "✔ 2. Design" : "⏳ 2. Design"}
                            </span>
                            <span className="text-[9px] text-zinc-400 block">{isCompleted ? "Concluído" : "Em Produção"}</span>
                          </div>
                          <div className={`border rounded-xl p-2.5 text-center ${isCompleted ? "bg-zinc-950/80 border-emerald-500/30" : "bg-zinc-950/40 border-zinc-850"}`}>
                            <span className={`text-[10px] font-mono font-bold block ${isCompleted ? "text-emerald-400" : "text-zinc-500"}`}>
                              {isCompleted ? "✔ 3. Revisão" : "3. Revisão"}
                            </span>
                            <span className="text-[9px] text-zinc-400 block">{isCompleted ? "Aprovado" : "Pendente"}</span>
                          </div>
                          <div className={`border rounded-xl p-2.5 text-center ${isCompleted ? "bg-emerald-500/10 border-emerald-500/40" : "bg-zinc-950/40 border-zinc-850"}`}>
                            <span className={`text-[10px] font-mono font-bold block ${isCompleted ? "text-emerald-400" : "text-zinc-500"}`}>
                              {isCompleted ? "✔ 4. Ficheiros" : "4. Ficheiros"}
                            </span>
                            <span className="text-[9px] text-zinc-400 block">{isCompleted ? "Disponíveis" : "Aguardar"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Deliverables Section for this project */}
                      {deliverables.length > 0 && (
                        <div className="bg-zinc-950/80 rounded-2xl p-4 border border-zinc-800/80 space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                              <Download className="h-4 w-4" />
                              Ficheiros Finais do Projeto ({deliverables.length})
                            </span>
                            <span className="text-[10px] text-emerald-400 font-mono font-bold">● Prontos para Download</span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            {deliverables.map(deliv => (
                              <div key={deliv.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 flex flex-col justify-between gap-2 hover:border-amber-500/40 transition-all">
                                <div>
                                  <div className="flex items-center justify-between mb-1">
                                    <span className="px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 font-mono text-[9px] font-bold uppercase">
                                      {deliv.fileType}
                                    </span>
                                    <span className="text-[9px] font-mono text-zinc-500">{deliv.fileSize}</span>
                                  </div>
                                  <h5 className="text-xs font-bold text-white line-clamp-1">{deliv.title}</h5>
                                </div>

                                <button
                                  onClick={() => handleDownloadFile(deliv, b.budgetNumber)}
                                  className="w-full py-1.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 font-bold text-[11px] font-mono flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                                >
                                  <Download className="h-3 w-3" />
                                  <span>Descarregar</span>
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Footer Actions */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <button
                          onClick={() => handleOpenWhatsAppForProject(b)}
                          className="px-4 py-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-mono font-bold transition-all cursor-pointer flex items-center gap-2"
                        >
                          <MessageCircle className="h-4 w-4" />
                          <span>Falar com LNS Studio no WhatsApp</span>
                        </button>

                        <span className="text-[10px] font-mono text-zinc-500">
                          ID Registo: {b.id}
                        </span>
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-16 text-center bg-zinc-900/40 border border-dashed border-zinc-800 rounded-3xl p-8 space-y-3">
                <FileText className="h-10 w-10 text-zinc-600 mx-auto" />
                <h4 className="text-base font-bold text-white">Nenhum projeto encontrado</h4>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Ainda não existem orçamentos ou projetos associados ao seu número de telefone ({loggedInClient.phone}).
                </p>
                {onNavigateToQuote && (
                  <button
                    onClick={onNavigateToQuote}
                    className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-zinc-950 font-bold text-xs font-mono cursor-pointer shadow-md"
                  >
                    <FileText className="h-4 w-4" />
                    <span>Solicitar Novo Orçamento Grátis</span>
                  </button>
                )}
              </div>
            )}

          </div>
        )}

        {/* TAB 2: CENTRAL DE FICHEIROS FINAIS */}
        {activeTab === "downloads" && (
          <div className="space-y-6">
            
            <div className="bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-500/20 rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <FolderDown className="h-5 w-5 text-amber-400" />
                  Central de Ficheiros Finais & Entregáveis
                </h3>
                <p className="text-xs text-zinc-400">
                  Descarregue artes vetoriais, manuais em PDF e pacotes de alta resolução prontos para impressão ou redes sociais.
                </p>
              </div>

              <span className="px-3 py-1.5 rounded-xl bg-amber-400 text-zinc-950 font-mono text-xs font-black shrink-0">
                {allDeliverablesWithBudget.length} Ficheiros Disponíveis
              </span>
            </div>

            {allDeliverablesWithBudget.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {allDeliverablesWithBudget.map(({ deliverable, budget }) => (
                  <div 
                    key={deliverable.id}
                    className="bg-zinc-900/60 border border-zinc-800/80 hover:border-amber-500/40 rounded-2xl p-5 space-y-4 transition-all duration-300 flex flex-col justify-between group shadow-lg"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/20 font-mono text-xs font-bold text-amber-400">
                          {deliverable.fileType}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400">{deliverable.fileSize}</span>
                      </div>

                      <div>
                        <span className="text-[10px] font-mono text-zinc-500 block uppercase">
                          Projeto: {budget.projectType} ({budget.budgetNumber})
                        </span>
                        <h4 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
                          {deliverable.title}
                        </h4>
                      </div>

                      <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed font-sans">
                        {deliverable.description}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-zinc-800/60 flex items-center gap-2">
                      <button
                        onClick={() => handleDownloadFile(deliverable, budget.budgetNumber)}
                        className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 font-bold text-xs font-mono flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-amber-500/10"
                      >
                        <Download className="h-4 w-4" />
                        <span>Descarregar Ficheiro</span>
                      </button>

                      <button
                        onClick={() => setPreviewFile(deliverable)}
                        className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all cursor-pointer"
                        title="Visualizar Informações do Ficheiro"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-16 text-center bg-zinc-900/40 border border-dashed border-zinc-800 rounded-3xl p-8 space-y-3">
                <FolderDown className="h-10 w-10 text-zinc-600 mx-auto" />
                <h4 className="text-base font-bold text-white">Nenhum ficheiro final disponível ainda</h4>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Assim que o seu projeto for concluído e aprovado pelo studio, os seus ficheiros vetoriais e manuais ficarão disponíveis aqui para download direto.
                </p>
              </div>
            )}

          </div>
        )}

        {/* TAB 3: CONTRATOS DIGITAIS */}
        {activeTab === "contracts" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6 space-y-2">
              <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-bold uppercase tracking-wider">
                <FileCheck className="h-4 w-4" />
                <span>Os Seus Contratos Digitais</span>
              </div>
              <h3 className="text-lg font-bold text-white">Contratos de Prestação de Serviços</h3>
              <p className="text-xs text-zinc-400 max-w-2xl leading-relaxed">
                Consulte a validade jurídica, os termos do serviço, os valores acordados e assine digitalmente os seus documentos com carimbo oficial do LNS Creative Design Studio.
              </p>
            </div>

            {clientContracts.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {clientContracts.map(contract => (
                  <div
                    key={contract.id}
                    className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 space-y-4 hover:border-amber-500/30 transition-all"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-md border border-amber-400/20">
                          {contract.contractNumber}
                        </span>
                        <h4 className="text-base font-bold text-white leading-snug">{contract.title}</h4>
                      </div>

                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-mono uppercase tracking-wider ${
                        contract.status === "Assinado" 
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" 
                          : "bg-amber-500/15 text-amber-400 border border-amber-500/30 animate-pulse"
                      }`}>
                        {contract.status === "Assinado" ? "ASSINADO" : "PENDENTE DE ASSINATURA"}
                      </span>
                    </div>

                    <div className="text-xs text-zinc-300 bg-zinc-950/60 p-3 rounded-xl border border-zinc-800/80 space-y-2 font-sans">
                      <div className="font-semibold text-zinc-400 text-[11px] uppercase tracking-wider">Objeto / Escopo do Serviço:</div>
                      <p className="text-zinc-200 line-clamp-3 leading-relaxed">{contract.scopeOfWork}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                      <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-850">
                        <span className="text-[10px] text-zinc-500 block">VALOR TOTAL</span>
                        <span className="text-amber-400 font-bold text-sm">
                          {typeof contract.totalValue === "number" ? `${contract.totalValue.toLocaleString("pt-PT")} Kz` : contract.totalValue}
                        </span>
                      </div>

                      <div className="bg-zinc-950 p-2.5 rounded-xl border border-zinc-850">
                        <span className="text-[10px] text-zinc-500 block">DATA EMISSÃO</span>
                        <span className="text-white font-medium">{contract.startDate}</span>
                      </div>
                    </div>

                    {contract.status === "Assinado" && contract.clientSignedAt && (
                      <div className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 p-2.5 rounded-xl border border-emerald-500/20 flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        <span>Assinado digitalmente pelo cliente em {new Date(contract.clientSignedAt).toLocaleDateString("pt-PT")}</span>
                      </div>
                    )}

                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => exportContractPDF(contract)}
                        className="flex-1 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-mono font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                      >
                        <Download className="h-3.5 w-3.5 text-amber-400" />
                        <span>Baixar PDF</span>
                      </button>

                      {contract.status !== "Assinado" && (
                        <button
                          type="button"
                          onClick={() => setSelectedContractForSigning(contract)}
                          className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 font-mono font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-amber-500/10"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          <span>Assinar Agora</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-16 text-center bg-zinc-900/40 border border-dashed border-zinc-800 rounded-3xl p-8 space-y-3">
                <FileCheck className="h-10 w-10 text-zinc-600 mx-auto" />
                <h4 className="text-base font-bold text-white">Nenhum contrato registado para a sua conta</h4>
                <p className="text-xs text-zinc-400 max-w-sm mx-auto">
                  Os contratos de prestação de serviços criados para o seu projeto aparecerão automaticamente nesta secção para consulta e assinatura digital.
                </p>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PROFILE SETTINGS */}
        {activeTab === "profile" && (
          <div className="max-w-3xl mx-auto space-y-8 pb-12">
            <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-3xl p-8 space-y-6 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />

              <div className="flex items-center gap-4 border-b border-zinc-800/80 pb-6">
                <div className="h-16 w-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold text-2xl font-mono">
                  {profileName ? profileName.charAt(0).toUpperCase() : <User />}
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white font-sans">Gerir Perfil & Preferências</h3>
                  <p className="text-xs font-mono text-zinc-400 mt-1">Atualize as suas informações e configure as preferências de notificação do estúdio LNS.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                    Nome / Nome da Empresa *
                  </label>
                  <input
                    type="text"
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    placeholder="Seu nome ou marca"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-sm text-white focus:border-amber-400 outline-none font-sans"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                    Telemóvel / WhatsApp (Identificador de Acesso) *
                  </label>
                  <input
                    type="text"
                    value={profilePhone}
                    disabled
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950/50 px-4 py-3 text-sm text-zinc-400 cursor-not-allowed font-mono"
                  />
                  <span className="text-[10px] font-mono text-zinc-500 mt-1 block">O número de telemóvel serve como ID único da sua conta de cliente e não pode ser alterado diretamente.</span>
                </div>

                <div className="pt-4 border-t border-zinc-800 space-y-3">
                  <h4 className="text-xs font-mono font-bold text-amber-400 uppercase tracking-wider">Preferências de Notificação</h4>
                  
                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-colors">
                    <div className="flex items-center gap-3">
                      <MessageCircle className="h-5 w-5 text-emerald-400" />
                      <div>
                        <span className="text-xs font-bold text-white block font-sans">Alertas via WhatsApp (+244)</span>
                        <span className="text-[11px] text-zinc-400 font-sans">Receber avisos quando os projetos mudarem de estado ou os ficheiros estiverem prontos.</span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={profileWhatsappAlerts}
                      onChange={(e) => setProfileWhatsappAlerts(e.target.checked)}
                      className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-500 cursor-pointer"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-950 border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-colors">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-sky-400" />
                      <div>
                        <span className="text-xs font-bold text-white block font-sans">Notificações por Email</span>
                        <span className="text-[11px] text-zinc-400 font-sans">Receber relatórios e cópias de contratos diretamente no seu email.</span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={profileEmailAlerts}
                      onChange={(e) => setProfileEmailAlerts(e.target.checked)}
                      className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-500 cursor-pointer"
                    />
                  </label>
                </div>

                <div className="pt-6 flex justify-end gap-3">
                  <button
                    type="button"
                    disabled={isSavingProfile}
                    onClick={async () => {
                      if (!profileName.trim()) {
                        showToast("Por favor, insira o seu nome.", "error");
                        return;
                      }

                      setIsSavingProfile(true);
                      try {
                        const updatedAccount: ClientAccount = {
                          ...loggedInClient!,
                          name: profileName.trim(),
                          phone: loggedInClient!.phone,
                          pin: loggedInClient!.pin,
                          biometricEnabled: loggedInClient!.biometricEnabled,
                          savePinEnabled: loggedInClient!.savePinEnabled,
                          profilePhoto: loggedInClient!.profilePhoto
                        };

                        await saveClientToFirestore(updatedAccount);
                        localStorage.setItem("lns_logged_in_client", JSON.stringify(updatedAccount));
                        setLoggedInClient(updatedAccount);

                        showToast("Perfil e preferências atualizados com sucesso!", "success");
                      } catch (e) {
                        console.error("Error saving profile:", e);
                        showToast("Erro ao guardar alterações. Tente novamente.", "error");
                      } finally {
                        setIsSavingProfile(false);
                      }
                    }}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 font-bold text-xs font-mono flex items-center gap-2 cursor-pointer shadow-lg shadow-amber-500/20"
                  >
                    {isSavingProfile ? (
                      <span>A guardar alterações...</span>
                    ) : (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Guardar Alterações na Cloud</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* File Preview Modal */}
      <AnimatePresence>
        {previewFile && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-md w-full p-6 space-y-5 relative shadow-2xl"
            >
              <button
                onClick={() => setPreviewFile(null)}
                className="absolute right-4 top-4 p-2 rounded-full text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-mono font-bold text-sm">
                  {previewFile.fileType}
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">{previewFile.title}</h4>
                  <span className="text-xs font-mono text-zinc-400">Tamanho: {previewFile.fileSize}</span>
                </div>
              </div>

              <p className="text-xs text-zinc-300 leading-relaxed bg-zinc-950 p-4 rounded-2xl border border-zinc-850">
                {previewFile.description || "Ficheiro profissional fornecido pela LNS Creative Design Studio."}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    handleDownloadFile(previewFile);
                    setPreviewFile(null);
                  }}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-zinc-950 font-bold text-xs font-mono flex items-center justify-center gap-2 cursor-pointer shadow-md"
                >
                  <Download className="h-4 w-4" />
                  <span>Descarregar Agora</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}

        {/* Contract Signing Modal */}
        {selectedContractForSigning && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-zinc-900 border border-zinc-800 rounded-3xl max-w-lg w-full p-6 space-y-5 relative shadow-2xl"
            >
              <button
                onClick={() => setSelectedContractForSigning(null)}
                className="absolute right-4 top-4 p-2 rounded-full text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 transition-all cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3">
                <div className="h-12 w-12 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">Assinatura Digital do Contrato</h4>
                  <span className="text-xs font-mono text-amber-400">{selectedContractForSigning.contractNumber}</span>
                </div>
              </div>

              <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 space-y-3 text-xs text-zinc-300">
                <div className="flex justify-between border-b border-zinc-850 pb-2">
                  <span className="text-zinc-500">Documento:</span>
                  <span className="font-bold text-white">{selectedContractForSigning.title}</span>
                </div>
                <div className="flex justify-between border-b border-zinc-850 pb-2">
                  <span className="text-zinc-500">Contratante (Cliente):</span>
                  <span className="font-bold text-white">{selectedContractForSigning.clientName}</span>
                </div>
                <div className="flex justify-between border-b border-zinc-850 pb-2">
                  <span className="text-zinc-500">Valor Acordado:</span>
                  <span className="font-bold text-amber-400">
                    {typeof selectedContractForSigning.totalValue === "number" ? `${selectedContractForSigning.totalValue.toLocaleString("pt-PT")} Kz` : selectedContractForSigning.totalValue}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-400 leading-relaxed pt-1">
                  Ao clicar em "Confirmar Assinatura Digital", confirma formalmente a aceitação das cláusulas do contrato com selo e carimbo certificado da LNS Creative Design Studio.
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedContractForSigning(null)}
                  className="flex-1 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs font-mono transition-all cursor-pointer"
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  disabled={isSigning}
                  onClick={async () => {
                    setIsSigning(true);
                    try {
                      const updated: DigitalContract = {
                        ...selectedContractForSigning,
                        clientSigned: true,
                        clientSignedAt: new Date().toISOString(),
                        status: "Assinado"
                      };

                      await saveContractToFirestore(updated);
                      
                      // Update local list
                      setClientContracts(prev => prev.map(c => c.id === updated.id ? updated : c));
                      
                      showToast("Contrato assinado digitalmente com sucesso!", "success");
                      setSelectedContractForSigning(null);
                    } catch (e) {
                      console.error("Error signing contract:", e);
                      showToast("Erro ao assinar o contrato. Tente novamente.", "error");
                    } finally {
                      setIsSigning(false);
                    }
                  }}
                  className="flex-1 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 font-bold text-xs font-mono flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-amber-500/10"
                >
                  {isSigning ? (
                    <span>A Processar...</span>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Confirmar Assinatura</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
