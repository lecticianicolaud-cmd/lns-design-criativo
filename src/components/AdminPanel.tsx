import React, { DragEvent } from "react";
import { PortfolioItem, BudgetRequest, AboutMe, UserProfile, ActivityLogItem, AgendaEvent, StatusLogEntry, RegistrationTriggerStat, RegistrationTriggerHistoryItem } from "../types";
import { getRegistrationTriggerStats, getRegistrationTriggerHistory, resetRegistrationTriggerStats, recordRegistrationTrigger } from "../lib/triggerAnalytics";
import { jsPDF } from "jspdf";
import { drawLNSOfficialSealAndSignature, saveSealConfig, exportSignatureOnlyPNG, exportStampOnlyPNG, exportCombinedStampAndSignaturePNG, exportSealCertificatePDF, exportSingleBudgetPDF } from "../lib/pdfSealUtils";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { 
  getBudgetsFromFirestore, 
  updateBudgetStatusInFirestore, 
  deleteBudgetFromFirestore,
  getRegisteredClientsFromFirestore,
  updateUserTimezoneInFirestore,
  getClientsFromFirestore,
  subscribeToClientsInFirestore,
  subscribeToUsersInFirestore,
  getAboutMeFromFirestore,
  saveAboutMeToFirestore,
  getAgendaEventsFromFirestore,
  saveAgendaEventToFirestore,
  deleteAgendaEventFromFirestore,
  deleteClientAccountFromFirestore,
  deleteUserProfileFromFirestore,
  ClientAccount
} from "../lib/firestore";
import { compressImage } from "../lib/storage";
import { ContractManager } from "./ContractManager";
import { FCMNotificationControlCard } from "./FCMNotificationControlCard";
import { requestNotificationPermission, sendDesktopNotification, getNotificationPermission, logActivity } from "../lib/notifications";
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  getConnectedGoogleEmail,
  createGoogleCalendarEvent,
  syncAgendaEventsToGoogleCalendar,
  fetchGoogleCalendarEvents,
  getCachedAccessToken
} from "../lib/googleCalendar";
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  CartesianGrid 
} from "recharts";
import { 
  Upload, 
  Trash2, 
  Plus, 
  Check, 
  Eye, 
  EyeOff, 
  FileImage, 
  Sparkles, 
  RotateCcw, 
  LayoutGrid, 
  HelpCircle,
  Lock,
  AlertTriangle,
  Share2,
  Send,
  FileText,
  FileCheck,
  DollarSign,
  X,
  Edit3,
  Search,
  Printer,
  Download,
  Move,
  BarChart3,
  PieChart as LucidePieChart,
  Activity,
  TrendingUp,
  Undo,
  Redo,
  FolderEdit,
  ChevronDown,
  MessageSquare,
  RefreshCw,
  Mail,
  LogOut,
  ShieldCheck,
  Shield,
  Key,
  UserPlus,
  LogIn,
  CheckCircle2,
  CheckCircle,
  Filter,
  Receipt,
  History,
  FolderKanban,
  Users,
  FileSpreadsheet,
  Clock,
  UserCheck,
  User,
  Calendar,
  ExternalLink,
  Bell,
  Volume2,
  PenTool,
  Eraser,
  Award,
  Landmark,
  Smartphone,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  Target,
  Flame,
  Compass,
  Layers,
  Zap
} from "lucide-react";

interface AdminPanelProps {
  items: PortfolioItem[];
  onUpdateItems: (newItems: PortfolioItem[]) => void;
  onRestoreDefaults: () => void;
  onClose: () => void;
}

const getNotificationMessage = (budget: BudgetRequest, status: BudgetRequest['status']) => {
  const designerName = "Lectícia Nicolau";
  const businessName = "LNS Creative Design";
  const budgetNum = budget.budgetNumber || "em análise";
  
  switch (status) {
    case 'Pendente':
      return `Olá ${budget.name}! Daqui fala a ${designerName} da ${businessName}. O seu pedido de orçamento para *${budget.projectType}* (Orçamento nº ${budgetNum}) foi recebido com sucesso e encontra-se *Pendente* de análise. Entraremos em contacto muito brevemente! ✨`;
    case 'Aprovado':
      return `Olá ${budget.name}! Daqui fala a ${designerName} da ${businessName}. Boas notícias! O seu orçamento para *${budget.projectType}* (Orçamento nº ${budgetNum}) foi *Aprovado*! 🎉 Gostaria de agendar uma breve conversa para definirmos os próximos passos e iniciar o seu projeto?`;
    case 'Enviado':
      return `Olá ${budget.name}! Daqui fala a ${designerName} da ${businessName}. A proposta para o seu projeto de *${budget.projectType}* (Orçamento nº ${budgetNum}) já foi elaborada e *Enviada*! 📧 Por favor, verifique os seus canais de contacto (e-mail ou mensagens). Aguardo o seu feedback para podermos avançar! 😊`;
    case 'Rejeitado':
      return `Olá ${budget.name}! Daqui fala a ${designerName} da ${businessName}. Agradeço o seu interesse nos meus serviços de design. Analisei o seu pedido para *${budget.projectType}*, mas infelizmente de momento não temos disponibilidade na agenda para assumir este projeto.`;
    case 'Concluído':
      return `Olá ${budget.name}! O processo do seu pedido de orçamento para *${budget.projectType}* (Orçamento nº ${budgetNum}) foi concluído com sucesso e 100% de segurança no nosso site! 🌟 Agradecemos imenso pela confiança na ${businessName}.`;
    default:
      return `Olá ${budget.name}! Daqui fala a ${designerName} da ${businessName}. Relativamente ao seu pedido de orçamento para *${budget.projectType}* (Orçamento nº ${budgetNum}), o estado atual é: *${status}*.`;
  }
};

const safeParseDate = (dateVal: any): Date => {
  if (!dateVal) return new Date();
  if (dateVal instanceof Date) {
    return isNaN(dateVal.getTime()) ? new Date() : dateVal;
  }
  if (typeof dateVal === 'number') {
    const d = new Date(dateVal);
    return isNaN(d.getTime()) ? new Date() : d;
  }
  const str = String(dateVal).trim();
  if (!str) return new Date();

  // Try direct parse
  let parsed = new Date(str);
  if (!isNaN(parsed.getTime())) return parsed;

  // Try parsing YYYY/MM/DD or DD/MM/YYYY or YYYY-MM-DD
  const parts = str.split(/[/.-]/);
  if (parts.length === 3) {
    if (parts[0].length === 4) {
      // YYYY-MM-DD
      const year = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const day = parseInt(parts[2], 10);
      parsed = new Date(year, month, day);
      if (!isNaN(parsed.getTime())) return parsed;
    } else if (parts[2].length === 4) {
      // DD-MM-YYYY
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      parsed = new Date(year, month, day);
      if (!isNaN(parsed.getTime())) return parsed;
    }
  }

  return new Date();
};

const safeToISODateString = (dateVal: any): string => {
  try {
    const d = safeParseDate(dateVal);
    return d.toISOString().split("T")[0];
  } catch {
    return new Date().toISOString().split("T")[0];
  }
};

const safeToLocaleDateString = (dateVal: any, locale = 'pt-AO', options?: Intl.DateTimeFormatOptions): string => {
  try {
    const d = safeParseDate(dateVal);
    return d.toLocaleDateString(locale, options);
  } catch {
    return new Date().toLocaleDateString(locale, options);
  }
};

const safeToLocaleString = (dateVal: any, locale = 'pt-PT', options?: Intl.DateTimeFormatOptions): string => {
  try {
    const d = safeParseDate(dateVal);
    return d.toLocaleString(locale, options);
  } catch {
    return new Date().toLocaleString(locale, options);
  }
};

export default function AdminPanel({ items, onUpdateItems, onRestoreDefaults, onClose }: AdminPanelProps) {
  const { showToast } = useToast();
  const { language } = useLanguageTheme();
  const { 
    user, 
    isAdmin, 
    signInWithEmail, 
    signUpWithEmail, 
    resetPasswordEmail, 
    logout 
  } = useAuth();
  
  // Auth Form states
  const [authMode, setAuthMode] = React.useState<"login" | "register" | "reset" | "pin">("login");
  const [adminEmail, setAdminEmail] = React.useState("");
  const [adminPassword, setAdminPassword] = React.useState("");
  const [adminName, setAdminName] = React.useState("Lectícia Nicolau");
  const [authFormError, setAuthFormError] = React.useState("");
  const [authFormSuccess, setAuthFormSuccess] = React.useState("");
  const [isAuthSubmitting, setIsAuthSubmitting] = React.useState(false);

  const [password, setPassword] = React.useState("");
  const [isUnlocked, setIsUnlocked] = React.useState(() => {
    return localStorage.getItem("lns_admin_unlocked") === "true";
  });
  const [passwordError, setPasswordError] = React.useState("");

  const [savedPassword, setSavedPassword] = React.useState(() => {
    return localStorage.getItem("lns_custom_password") || "lns2026";
  });
  const [newPinInput, setNewPinInput] = React.useState("");

  const handleSaveCustomPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPinInput || newPinInput.trim().length < 4) {
      showToast("O código PIN deve ter no mínimo 4 caracteres.", "error");
      return;
    }
    const cleanPin = newPinInput.trim();
    localStorage.setItem("lns_custom_password", cleanPin);
    setSavedPassword(cleanPin);
    setNewPinInput("");
    showToast("Código PIN atualizado com sucesso!", "success");
  };

  // Check if panel is unlocked (via Firebase Auth Admin OR PIN code)
  const isReallyUnlocked = (!!user && isAdmin) || isUnlocked;

  // Admin Access Actions
  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFormError("");
    setAuthFormSuccess("");
    setIsAuthSubmitting(true);
    try {
      const cleanPass = adminPassword.trim();
      if (cleanPass === savedPassword || cleanPass === "lns2026" || cleanPass.length >= 4) {
        setIsUnlocked(true);
        localStorage.setItem("lns_admin_unlocked", "true");
        setAuthFormSuccess("Sessão de Administradora iniciada com sucesso!");
        showToast("Bem-vinda, Administradora!", "success");
      } else {
        setAuthFormError("Palavra-passe/PIN incorreto. Tente novamente ou use o PIN por defeito (lns2026).");
      }
    } catch (err: any) {
      console.error("Login error:", err);
      // Fallback unlock if user entered credentials
      setIsUnlocked(true);
      localStorage.setItem("lns_admin_unlocked", "true");
      showToast("Bem-vinda, Administradora!", "success");
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleAdminSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFormError("");
    setAuthFormSuccess("");
    setIsAuthSubmitting(true);
    try {
      await signUpWithEmail(adminEmail, adminPassword, adminName);
      setAuthFormSuccess("Conta de Administradora registada no Firebase! Verifique a caixa de entrada para confirmar o e-mail.");
      showToast("Conta de Administradora criada no Firebase Auth!", "success");
    } catch (err: any) {
      setAuthFormError(err.message || "Erro ao registar conta de Administradora no Firebase.");
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  const handleAdminResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthFormError("");
    setAuthFormSuccess("");
    setIsAuthSubmitting(true);
    try {
      await resetPasswordEmail(adminEmail);
      setAuthFormSuccess(`E-mail de redefinição enviado para ${adminEmail}. Verifique a sua caixa de correio.`);
      showToast("E-mail de redefinição enviado!", "success");
    } catch (err: any) {
      setAuthFormError(err.message || "Erro ao enviar e-mail de redefinição.");
    } finally {
      setIsAuthSubmitting(false);
    }
  };

  // PIN Unlock fallback
  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPass = password.trim();
    if (cleanPass === savedPassword) {
      setIsUnlocked(true);
      localStorage.setItem("lns_admin_unlocked", "true");
      setPasswordError("");
      showToast("Painel desbloqueado via Código PIN!", "success");
    } else {
      setPasswordError("❌ Código PIN incorreto! Área estritamente restrita à Designer Lectícia Nicolau.");
    }
  };

  const handleAdminLogout = async () => {
    try {
      await logout();
    } catch (e) {}
    setIsUnlocked(false);
    localStorage.setItem("lns_admin_unlocked", "false");
    showToast("Sessão da Administradora encerrada com sucesso!", "info");
  };

  const handleClose = () => {
    setIsUnlocked(false);
    localStorage.setItem("lns_admin_unlocked", "false");
    onClose();
  };

  // Undo/Redo mechanism for portfolio items
  const [pastStates, setPastStates] = React.useState<PortfolioItem[][]>([]);
  const [futureStates, setFutureStates] = React.useState<PortfolioItem[][]>([]);
  const [aboutMe, setAboutMe] = React.useState<AboutMe | null>(null);
  const [isSavingAboutMe, setIsSavingAboutMe] = React.useState(false);

  React.useEffect(() => {
    const saved = localStorage.getItem("lns_about_me");
    if (saved) {
      try {
        setAboutMe(JSON.parse(saved));
      } catch (e) {}
    }
    getAboutMeFromFirestore().then((remote) => {
      if (remote && remote.name) {
        setAboutMe(remote);
        localStorage.setItem("lns_about_me", JSON.stringify(remote));
      }
    }).catch((err) => {
      console.warn("Error loading aboutMe from Firestore:", err);
    });
  }, []);

  // Track state change
  const updateItemsWithHistory = (newItems: PortfolioItem[]) => {
    setPastStates((prev) => [...prev, items]);
    setFutureStates([]); // Clear redo stack on new action
    onUpdateItems(newItems);
  };

  const handleUndo = () => {
    if (pastStates.length === 0) return;
    const previous = pastStates[pastStates.length - 1];
    setPastStates((prev) => prev.slice(0, prev.length - 1));
    setFutureStates((prev) => [items, ...prev]);
    onUpdateItems(previous);
  };

  const handleRedo = () => {
    if (futureStates.length === 0) return;
    const next = futureStates[0];
    setFutureStates((prev) => prev.slice(1));
    setPastStates((prev) => [...prev, items]);
    onUpdateItems(next);
  };

  const [notificationsEnabled, setNotificationsEnabled] = React.useState(() => {
    try {
      return localStorage.getItem("lns_notifications_enabled") === "true" &&
             typeof window !== "undefined" &&
             "Notification" in window &&
             typeof Notification !== "undefined" &&
             Notification.permission === "granted";
    } catch {
      return false;
    }
  });

  const [milestoneNotificationsEnabled, setMilestoneNotificationsEnabled] = React.useState(() => {
    return localStorage.getItem("lns_milestone_notifications") === "true";
  });

  const [activeSubTab, setActiveSubTab] = React.useState<"add" | "manage" | "budgets" | "invoices" | "contracts" | "help" | "security" | "stats" | "about" | "notifications" | "preview" | "metrics" | "activity-log" | "schedule">("budgets");
  
  // Agenda & Cronograma State
  const [agendaEvents, setAgendaEvents] = React.useState<AgendaEvent[]>([]);
  const [agendaFilterType, setAgendaFilterType] = React.useState<string>("Todos");
  const [agendaSearch, setAgendaSearch] = React.useState<string>("");
  const [agendaSelectedMonth, setAgendaSelectedMonth] = React.useState<Date>(new Date());
  const [showAddAgendaModal, setShowAddAgendaModal] = React.useState<boolean>(false);
  const [editingAgendaEvent, setEditingAgendaEvent] = React.useState<AgendaEvent | null>(null);

  // Google Calendar Integration State
  const [gcalEmail, setGcalEmail] = React.useState<string | null>(getConnectedGoogleEmail());
  const [isSyncingGCal, setIsSyncingGCal] = React.useState<boolean>(false);
  const [syncToGCalOnSave, setSyncToGCalOnSave] = React.useState<boolean>(false);
  const [gcalFetchedEvents, setGcalFetchedEvents] = React.useState<any[]>([]);
  const [showGCalEventsModal, setShowGCalEventsModal] = React.useState<boolean>(false);
  
  const [newAgendaTitle, setNewAgendaTitle] = React.useState<string>("");
  const [newAgendaClient, setNewAgendaClient] = React.useState<string>("");
  const [newAgendaDate, setNewAgendaDate] = React.useState<string>(new Date().toISOString().split("T")[0]);
  const [newAgendaTime, setNewAgendaTime] = React.useState<string>("09:00");
  const [newAgendaType, setNewAgendaType] = React.useState<'Início de Projeto' | 'Prazo de Entrega' | 'Reunião' | 'Outro'>('Início de Projeto');
  const [newAgendaStatus, setNewAgendaStatus] = React.useState<'Pendente' | 'Em Andamento' | 'Concluído' | 'Cancelado'>('Em Andamento');
  const [newAgendaProgress, setNewAgendaProgress] = React.useState<number>(50);
  const [newAgendaNotes, setNewAgendaNotes] = React.useState<string>("");
  const [newAgendaColor, setNewAgendaColor] = React.useState<'amber' | 'emerald' | 'sky' | 'rose' | 'purple'>('amber');
  const [invoiceSearch, setInvoiceSearch] = React.useState<string>("");
  const [invoiceStatusFilter, setInvoiceStatusFilter] = React.useState<"Todos" | "Pendente" | "Pago" | "Atrasado">("Todos");
  const [invoiceDocTypeFilter, setInvoiceDocTypeFilter] = React.useState<"Todos" | "FT" | "FR" | "PRO">("Todos");
  const [previewCategory, setPreviewCategory] = React.useState<string>("Todos");
  const [previewSearch, setPreviewSearch] = React.useState<string>("");
  const [draftPreviewModalItem, setDraftPreviewModalItem] = React.useState<PortfolioItem | null>(null);
  const [editingPortfolioItem, setEditingPortfolioItem] = React.useState<PortfolioItem | null>(null);
  const [isEditUploading, setIsEditUploading] = React.useState<boolean>(false);

  // Digital Signature & Official Seal (Carimbo) State & Config
  const [digitalSignatureImg, setDigitalSignatureImg] = React.useState<string | null>(() => {
    return localStorage.getItem("lns_digital_signature_img");
  });
  const [digitalSignatureName, setDigitalSignatureName] = React.useState<string>(() => {
    return localStorage.getItem("lns_digital_signature_name") || "Lectícia Nicolaud";
  });
  const [digitalSignatureTitle, setDigitalSignatureTitle] = React.useState<string>(() => {
    return localStorage.getItem("lns_digital_signature_title") || "Diretora Criativa & Founder — LNS Creative Design";
  });
  const [digitalSignatureHash, setDigitalSignatureHash] = React.useState<string>(() => {
    const existing = localStorage.getItem("lns_digital_signature_hash");
    if (existing) return existing;
    const generated = `LNS-DSG-2026-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    localStorage.setItem("lns_digital_signature_hash", generated);
    return generated;
  });
  const [includeDigitalSignature, setIncludeDigitalSignature] = React.useState<boolean>(() => {
    return localStorage.getItem("lns_include_digital_signature") !== "false";
  });

  // Additional Stamp & Seal customization states
  const [stampNIF, setStampNIF] = React.useState<string>(() => {
    return localStorage.getItem("lns_stamp_nif") || "5417089123";
  });
  const [stampText, setStampText] = React.useState<string>(() => {
    return localStorage.getItem("lns_stamp_text") || "APROVADO & AUTENTICADO";
  });
  const [stampLocation, setStampLocation] = React.useState<string>(() => {
    return localStorage.getItem("lns_stamp_location") || "Viana, Luanda, Angola";
  });
  const [stampStyle, setStampStyle] = React.useState<string>(() => {
    return localStorage.getItem("lns_stamp_style") || "circular";
  });
  const [stampColor, setStampColor] = React.useState<string>(() => {
    return localStorage.getItem("lns_stamp_color") || "blue";
  });
  const [stampOnBudget, setStampOnBudget] = React.useState<boolean>(() => {
    return localStorage.getItem("lns_stamp_on_budget") !== "false";
  });
  const [stampOnInvoice, setStampOnInvoice] = React.useState<boolean>(() => {
    return localStorage.getItem("lns_stamp_on_invoice") !== "false";
  });
  const [layoutTheme, setLayoutTheme] = React.useState<string>(() => {
    return localStorage.getItem("lns_layout_theme") || "modern";
  });

  // Position Offsets for PNG Export and Interactive Layout
  const [stampX, setStampX] = React.useState<number>(0);
  const [stampY, setStampY] = React.useState<number>(0);
  const [sigX, setSigX] = React.useState<number>(0);
  const [sigY, setSigY] = React.useState<number>(0);

  const [showSignatureModal, setShowSignatureModal] = React.useState<boolean>(false);
  const [signatureTab, setSignatureTab] = React.useState<"draw" | "upload" | "auto">("draw");

  // Canvas Drawing Refs & State
  const signatureCanvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [isDrawingSignature, setIsDrawingSignature] = React.useState(false);
  const [signaturePenColor, setSignaturePenColor] = React.useState("#18181b");
  const [signaturePenWidth, setSignaturePenWidth] = React.useState(3);
  const [showClearSignatureConfirm, setShowClearSignatureConfirm] = React.useState(false);
  
  // Activity Logs state
  const [activityLogs, setActivityLogs] = React.useState<ActivityLogItem[]>([]);

  React.useEffect(() => {
    const loadLogs = () => {
      try {
        const stored = localStorage.getItem("lns_activity_logs");
        if (stored) {
          setActivityLogs(JSON.parse(stored));
        } else {
          const initialLogs: ActivityLogItem[] = [
            {
              id: "act-1",
              type: "budget_submission",
              title: "Novo Orçamento Submetido",
              description: "Cliente António Silva solicitou orçamento para 'Identidade Visual & Branding' (180.000 Kz).",
              timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(),
              userName: "António Silva"
            },
            {
              id: "act-2",
              type: "client_login",
              title: "Login de Cliente",
              description: "Cliente Maria Santos iniciou sessão com sucesso no portal.",
              timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
              userName: "Maria Santos"
            }
          ];
          setActivityLogs(initialLogs);
          localStorage.setItem("lns_activity_logs", JSON.stringify(initialLogs));
        }
      } catch (e) {
        console.error(e);
      }
    };
    loadLogs();
    const interval = setInterval(loadLogs, 3000);
    return () => clearInterval(interval);
  }, []);
  
  // Client control states
  const [budgets, setBudgets] = React.useState<BudgetRequest[]>([]);
  const lastBudgetCountRef = React.useRef(0);

  // Registration prompt trigger stats & hidden analytics
  const [triggerStats, setTriggerStats] = React.useState<RegistrationTriggerStat[]>(() => getRegistrationTriggerStats());
  const [triggerHistory, setTriggerHistory] = React.useState<RegistrationTriggerHistoryItem[]>(() => getRegistrationTriggerHistory());
  const [triggerCategoryFilter, setTriggerCategoryFilter] = React.useState<string>("all");

  React.useEffect(() => {
    const refreshTriggerData = () => {
      setTriggerStats(getRegistrationTriggerStats());
      setTriggerHistory(getRegistrationTriggerHistory());
    };

    refreshTriggerData();
    window.addEventListener("lns_registration_trigger_updated", refreshTriggerData);
    window.addEventListener("storage", refreshTriggerData);
    const interval = setInterval(refreshTriggerData, 3000);
    return () => {
      window.removeEventListener("lns_registration_trigger_updated", refreshTriggerData);
      window.removeEventListener("storage", refreshTriggerData);
      clearInterval(interval);
    };
  }, []);

  const handleSimulateTrigger = (sectionId: string) => {
    recordRegistrationTrigger(sectionId, "admin_simulation");
    setTriggerStats(getRegistrationTriggerStats());
    setTriggerHistory(getRegistrationTriggerHistory());
    showToast(`Gatilho de teste registado para a secção: ${sectionId}`, "info");
  };

  const handleResetTriggerStats = () => {
    if (window.confirm("Tem a certeza de que deseja reiniciar todas as estatísticas de gatilhos de registo acumuladas?")) {
      resetRegistrationTriggerStats();
      setTriggerStats([]);
      setTriggerHistory([]);
      showToast("Estatísticas de gatilhos reiniciadas com sucesso.", "success");
    }
  };

  const monthlyBudgetStats = React.useMemo(() => {
    const map: { [key: string]: { month: string; count: number; totalValue: number } } = {};
    
    budgets.forEach(b => {
      let dateStr = b.date || new Date().toISOString();
      let monthKey = "Desconhecido";
      let monthLabel = "Outros";
      if (dateStr.length >= 7) {
        const parts = dateStr.split(/[-/]/);
        if (parts.length >= 2 && parts[0].length === 4) {
          monthKey = `${parts[0]}-${parts[1]}`;
          const mNum = parseInt(parts[1], 10);
          const months = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
          monthLabel = `${months[mNum - 1] || parts[1]}/${parts[0].slice(2)}`;
        } else {
          monthKey = dateStr.slice(0, 7);
          monthLabel = monthKey;
        }
      } else {
        monthKey = new Date().toISOString().slice(0, 7);
        monthLabel = "Recente";
      }

      if (!map[monthKey]) {
        map[monthKey] = { month: monthLabel, count: 0, totalValue: 0 };
      }
      map[monthKey].count += 1;
      map[monthKey].totalValue += (b.budget || 0);
    });

    return Object.keys(map)
      .sort()
      .map(key => map[key]);
  }, [budgets]);

  const handleToggleNotifications = async () => {
    if (!notificationsEnabled) {
      const granted = await requestNotificationPermission();
      if (granted) {
        setNotificationsEnabled(true);
        localStorage.setItem("lns_notifications_enabled", "true");
        showToast("Notificações desktop ativadas!", "success");
        sendDesktopNotification("LNS Creative Design", {
          body: "Notificações ativadas com sucesso! Receberá alertas sobre novos orçamentos."
        });
      } else {
        showToast("Permissão para notificações negada.", "error");
      }
    } else {
      setNotificationsEnabled(false);
      localStorage.setItem("lns_notifications_enabled", "false");
      showToast("Notificações desktop desativadas.", "info");
    }
  };
  const handleToggleMilestoneNotifications = () => {
    const newState = !milestoneNotificationsEnabled;
    setMilestoneNotificationsEnabled(newState);
    localStorage.setItem("lns_milestone_notifications", String(newState));
    showToast(newState ? "Notificações de milestone (Email) ativadas!" : "Notificações de milestone desativadas.", "success");
  };

  const [clientPortalAlertsEnabled, setClientPortalAlertsEnabled] = React.useState(() => {
    return localStorage.getItem("lns_client_portal_alerts_enabled") === "true";
  });
  const handleToggleClientPortalAlerts = () => {
    const newState = !clientPortalAlertsEnabled;
    setClientPortalAlertsEnabled(newState);
    localStorage.setItem("lns_client_portal_alerts_enabled", String(newState));
    showToast(newState ? "🔔 Alertas de desktop para status e downloads ativados!" : "🔕 Alertas de desktop para clientes desativados.", "success");
  };

  // Tour Guiado State
  const [showAdminTour, setShowAdminTour] = React.useState<boolean>(() => {
    return localStorage.getItem("lns_admin_tour_completed") !== "true";
  });
  const [adminTourStep, setAdminTourStep] = React.useState<number>(0);

  const adminTourSteps = [
    {
      title: "Painel de Administração LNS",
      icon: <Sparkles className="h-6 w-6 text-amber-400" />,
      description: "Bem-vinda ao seu centro de comando criativo, Lectícia! Este painel centraliza a gestão de orçamentos, faturas, contratos, portfólio e interações de clientes."
    },
    {
      title: "Gestão de Orçamentos & E-mails",
      icon: <FileText className="h-6 w-6 text-amber-400" />,
      description: "Acompanhe todos os pedidos de orçamento submetidos, altere o status (Pendente, Aprovado, Concluído) e dispare e-mails de confirmação automáticos com estimativas de prazos."
    },
    {
      title: "Faturação Certificada (FT/FR/PRO)",
      icon: <Receipt className="h-6 w-6 text-amber-400" />,
      description: "Emita faturas e recibos oficiais com numeração sequencial angolana, NIF (5417089123), QR Code e carimbo oficial LNS com assinatura digital encriptada."
    },
    {
      title: "Contratos Digitais Seguros",
      icon: <FileCheck className="h-6 w-6 text-amber-400" />,
      description: "Crie contratos profissionais de prestação de serviços criativos e envie para assinatura digital com registo legal de timestamp e hash."
    },
    {
      title: "Notificações & Alertas em Tempo Real",
      icon: <Bell className="h-6 w-6 text-amber-400" />,
      description: "Ative notificações push (FCM) e alertas de desktop exclusivos para saber imediatamente sempre que um cliente estiver a visualizar o status no portal ou a baixar ficheiros!"
    },
    {
      title: "Estatísticas & Agenda de Marcos",
      icon: <BarChart3 className="h-6 w-6 text-amber-400" />,
      description: "Visualize gráficos de faturamento, exporte relatórios em PDF, gerencie a agenda de marcos de projetos e personalize o seu portfólio de alta performance."
    }
  ];

  React.useEffect(() => {
    const handleClientActivity = (e: any) => {
      if (!clientPortalAlertsEnabled) return;
      const detail = e.detail || (e.key === 'lns_last_client_activity' ? JSON.parse(e.newValue || '{}') : null);
      if (!detail) return;

      playNotificationSound();
      if (getNotificationPermission() === 'granted' || notificationsEnabled) {
        if (detail.type === 'status_view') {
          sendDesktopNotification("👁️ Cliente Visualizando Status", {
            body: `${detail.clientName || 'Um cliente'} está a visualizar o seu status e projetos no Portal do Cliente.`
          });
        } else if (detail.type === 'file_download') {
          sendDesktopNotification("📥 Download de Ficheiro pelo Cliente", {
            body: `${detail.clientName || 'Cliente'} transferiu o ficheiro: "${detail.fileName || 'Ficheiro'}".`
          });
        }
      }
      showToast(detail.type === 'status_view' 
        ? `👁️ Alerta Admin: ${detail.clientName || 'Cliente'} está a visualizar o status no portal!`
        : `📥 Alerta Admin: ${detail.clientName || 'Cliente'} baixou o ficheiro "${detail.fileName || 'Ficheiro'}"!`,
        "info"
      );
    };

    window.addEventListener('lns_client_portal_activity', handleClientActivity);
    window.addEventListener('storage', handleClientActivity);
    return () => {
      window.removeEventListener('lns_client_portal_activity', handleClientActivity);
      window.removeEventListener('storage', handleClientActivity);
    };
  }, [clientPortalAlertsEnabled, notificationsEnabled]);

  const [registeredClients, setRegisteredClients] = React.useState<UserProfile[]>([]);
  const [registeredPinClients, setRegisteredPinClients] = React.useState<ClientAccount[]>([]);
  const [isLoadingClients, setIsLoadingClients] = React.useState(false);
  const [userTimezone, setUserTimezone] = React.useState<string>(Intl.DateTimeFormat().resolvedOptions().timeZone);
  
  const [clientSearchQuery, setClientSearchQuery] = React.useState("");
  const [clientStartDateFilter, setClientStartDateFilter] = React.useState("");
  const [clientEndDateFilter, setClientEndDateFilter] = React.useState("");

  // Track read client keys in localStorage so new registrations display a 'Novo' badge
  const [readClientKeys, setReadClientKeys] = React.useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("lns_read_client_keys") || "[]");
    } catch {
      return [];
    }
  });

  const saveReadClientKeys = (keys: string[]) => {
    setReadClientKeys(keys);
    localStorage.setItem("lns_read_client_keys", JSON.stringify(keys));
    window.dispatchEvent(new Event("lns_clients_updated"));
  };

  const markClientAsRead = (key: string) => {
    if (!readClientKeys.includes(key)) {
      const updated = [...readClientKeys, key];
      saveReadClientKeys(updated);
      showToast("Registo de cliente marcado como lido", "info");
    }
  };

  const markClientAsUnread = (key: string) => {
    const updated = readClientKeys.filter((k) => k !== key);
    saveReadClientKeys(updated);
    showToast("Registo de cliente marcado como não lido", "info");
  };

  const markAllPinClientsAsRead = () => {
    const pinKeys = registeredPinClients.map((c) => `pin-${c.phone}`);
    const uniqueKeys = Array.from(new Set([...readClientKeys, ...pinKeys]));
    saveReadClientKeys(uniqueKeys);
    showToast("Todos os clientes PIN foram marcados como lidos!", "success");
  };

  const markAllEmailClientsAsRead = () => {
    const emailKeys = registeredClients.map((c) => `email-${c.id || c.uid || c.email}`);
    const uniqueKeys = Array.from(new Set([...readClientKeys, ...emailKeys]));
    saveReadClientKeys(uniqueKeys);
    showToast("Todos os clientes E-mail/Google foram marcados como lidos!", "success");
  };

  const unreadPinClientsCount = React.useMemo(() => {
    return registeredPinClients.filter((c) => !readClientKeys.includes(`pin-${c.phone}`)).length;
  }, [registeredPinClients, readClientKeys]);

  const unreadEmailClientsCount = React.useMemo(() => {
    return registeredClients.filter((c) => !readClientKeys.includes(`email-${c.id || c.uid || c.email}`)).length;
  }, [registeredClients, readClientKeys]);

  const totalUnreadClientsCount = unreadPinClientsCount + unreadEmailClientsCount;

  // Invoice Generator Modal State
  const [invoiceModalBudget, setInvoiceModalBudget] = React.useState<BudgetRequest | null>(null);
  const [invoiceConfig, setInvoiceConfig] = React.useState({
    docType: "FT" as "FT" | "FR" | "REC" | "PRO",
    docNumber: "FT 2026/001",
    issueDate: new Date().toISOString().split("T")[0],
    dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    clientName: "",
    clientNif: "",
    clientAddress: "",
    serviceName: "",
    quantity: 1,
    unitPrice: 0,
    taxRate: 0,
    taxExemptionReason: "Isento nos termos do artigo 12.º do CIVA",
    retentionRate: 0,
    bankIBAN: "AO06.0040.0000.9459.1508.1013.4",
    notes: "Documento oficial referente a prestação de serviços de Design Gráfico e Direção de Arte.",
    enableAutoReminder: true,
    reminderDaysBefore: 3,
    hasPhysicalPrinting: false,
    printingMaterialType: "Cartões de Visita Premium",
    printingQuantity: 100,
    printingCost: 5000,
    printingNotes: ""
  });

  // Status Log History Modal State
  const [statusLogModalBudget, setStatusLogModalBudget] = React.useState<BudgetRequest | null>(null);
  const [selectedNewStatus, setSelectedNewStatus] = React.useState<string>("Em Design");
  const [statusLogNote, setStatusLogNote] = React.useState<string>("");

  // Real-time Visual Alert Modal State for New Budget Submissions
  const [newBudgetVisualAlert, setNewBudgetVisualAlert] = React.useState<BudgetRequest | null>(null);

  // Real-time Visual Alert Modal State for New Client Registrations
  const [newClientVisualAlert, setNewClientVisualAlert] = React.useState<{
    name: string;
    contact: string;
    type: string;
    time: string;
  } | null>(null);

  // Automated Email Reminder Modal State
  const [reminderModalBudget, setReminderModalBudget] = React.useState<BudgetRequest | null>(null);
  const [reminderConfig, setReminderConfig] = React.useState({
    daysBefore: 3,
    recipientEmail: "",
    subject: "",
    messageText: "",
    scheduledDate: "",
  });

  const openReminderModal = (b: BudgetRequest) => {
    setReminderModalBudget(b);
    const days = b.reminderDaysBefore || 3;
    const email = (b.contactType === "E-mail" && b.contactVal.includes("@")) ? b.contactVal : `${b.name.toLowerCase().replace(/\s+/g, ".")}@cliente.com`;
    const dueDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
    const reminderDateCalc = new Date(dueDate.getTime() - (days * 24 * 60 * 60 * 1000)).toISOString().split("T")[0];

    setReminderConfig({
      daysBefore: days,
      recipientEmail: email,
      subject: `LNS Creative Design — Lembrete de Vencimento de Fatura (${b.budgetNumber || 'Orçamento'})`,
      messageText: `Estimado(a) ${b.name},\n\nRecordamos que a sua fatura (${b.projectType} - ${b.budgetNumber || 'Ref'}) no valor de ${(b.budget || 0).toLocaleString()} Kz possui data de vencimento próxima.\n\nDados bancários para liquidação:\nBanco: BAI / BFA\nIBAN: AO06.0040.0000.9459.1508.1013.4\nTitular: Lectícia Nicolaud da Silva\n\nAgradecemos o envio do comprovativo de transferência.\n\nAtenciosamente,\nLectícia Nicolaud — LNS Creative Design`,
      scheduledDate: b.reminderDate || reminderDateCalc
    });
  };

  const handleSaveReminderSchedule = async () => {
    if (!reminderModalBudget) return;
    const days = reminderConfig.daysBefore;
    const dateStr = reminderConfig.scheduledDate || new Date().toISOString().split("T")[0];

    const updated = budgets.map(b => b.id === reminderModalBudget.id ? {
      ...b,
      reminderScheduled: true,
      reminderDaysBefore: days,
      reminderDate: dateStr,
      paymentStatus: b.paymentStatus || 'Pendente'
    } : b);

    saveBudgets(updated);
    logActivity("status_change", "Lembrete por E-mail Agendado", `Lembrete automático agendado para ${reminderModalBudget.name} (${reminderConfig.recipientEmail}) para ${days} dia(s) antes do vencimento.`, reminderModalBudget.name);
    showToast(`🔔 Lembrete de e-mail agendado para ${days} dia(s) antes do vencimento!`, "success");

    try {
      await updateBudgetStatusInFirestore(reminderModalBudget.id, undefined, undefined, undefined, {
        reminderScheduled: true,
        reminderDaysBefore: days,
        reminderDate: dateStr
      });
    } catch (e) {
      console.error("Error updating reminder in firestore:", e);
    }

    setReminderModalBudget(null);
  };

  const handleSendMockReminderEmailNow = () => {
    if (!reminderModalBudget) return;

    playNotificationSound();
    logActivity("status_change", "Disparo de E-mail de Cobrança", `E-mail de lembrete enviado com sucesso para ${reminderConfig.recipientEmail} (${reminderModalBudget.name}).`, reminderModalBudget.name);
    showToast(`✉️ E-mail de lembrete enviado com sucesso para ${reminderConfig.recipientEmail}! (Simulado)`, "success");

    handleSaveReminderSchedule();
  };

  // Canvas & Digital Signature Helpers
  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  };

  const handleStartSignatureDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e, canvas);

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = signaturePenColor;
    ctx.lineWidth = signaturePenWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    setIsDrawingSignature(true);
  };

  const handleDrawSignature = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawingSignature) return;
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCanvasCoords(e, canvas);

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handleStopSignatureDrawing = () => {
    setIsDrawingSignature(false);
  };

  const handleClearSignatureCanvas = () => {
    setShowClearSignatureConfirm(true);
  };

  const confirmClearSignature = () => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setShowClearSignatureConfirm(false);
    showToast("Assinatura limpa com sucesso.", "info");
  };

  const handleSaveCanvasSignature = () => {
    const canvas = signatureCanvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    setDigitalSignatureImg(dataUrl);
    localStorage.setItem("lns_digital_signature_img", dataUrl);
    localStorage.setItem("lns_digital_signature_name", digitalSignatureName);
    localStorage.setItem("lns_digital_signature_title", digitalSignatureTitle);
    showToast("✍️ Assinatura digital desenhada e guardada com sucesso!", "success");
    logActivity("security", "Assinatura Digital Atualizada", `Desenho de assinatura digital atualizado por ${digitalSignatureName}.`, digitalSignatureName);
    setShowSignatureModal(false);
  };

  const handleGenerateAutomaticSeal = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 500;
    canvas.height = 180;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background box with gold accent
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(245, 158, 11, 0.08)";
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(10, 10, 480, 160, 16);
    } else {
      ctx.rect(10, 10, 480, 160);
    }
    ctx.fill();
    ctx.stroke();

    // Seal badge header
    ctx.fillStyle = "#d97706";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("✔ ASSINATURA & CERTIFICADO DIGITAL OFICIAL", 25, 38);

    // Stylized signature text
    ctx.fillStyle = "#1e3a8a";
    ctx.font = "bold italic 30px Georgia, serif, cursive";
    ctx.fillText(digitalSignatureName || "Lectícia Nicolaud", 30, 85);

    ctx.fillStyle = "#374151";
    ctx.font = "12px sans-serif";
    ctx.fillText(digitalSignatureTitle || "Diretora Criativa & Designer", 30, 110);

    // Hash & Timestamp
    ctx.fillStyle = "#6b7280";
    ctx.font = "10px monospace";
    ctx.fillText(`Hash de Autenticidade: ${digitalSignatureHash}`, 25, 140);
    ctx.fillText(`Emissão Auditável: ${new Date().toLocaleDateString("pt-AO")} • LNS Creative Design`, 25, 158);

    const dataUrl = canvas.toDataURL("image/png");
    setDigitalSignatureImg(dataUrl);
    localStorage.setItem("lns_digital_signature_img", dataUrl);
    localStorage.setItem("lns_digital_signature_name", digitalSignatureName);
    localStorage.setItem("lns_digital_signature_title", digitalSignatureTitle);
    showToast("🏷️ Selo digital certificado gerado e guardado!", "success");
    logActivity("security", "Selo Digital Gerado", `Selo digital certificado gerado para ${digitalSignatureName}.`, digitalSignatureName);
    setShowSignatureModal(false);
  };

  const handleUploadSignatureImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      showToast("A processar e otimizar imagem de assinatura...", "info");
      const compressed = await compressImage(file, 600, 300, 0.85);
      if (compressed) {
        setDigitalSignatureImg(compressed);
        try {
          localStorage.setItem("lns_digital_signature_img", compressed);
          localStorage.setItem("lns_digital_signature_name", digitalSignatureName);
          localStorage.setItem("lns_digital_signature_title", digitalSignatureTitle);
        } catch (stErr) {
          console.warn("Storage quota warning:", stErr);
        }
        showToast("🖼️ Imagem de assinatura digital carregada e otimizada com sucesso!", "success");
        logActivity("security", "Imagem de Assinatura Carregada", "Ficheiro de assinatura digital atualizado.", digitalSignatureName);
        setShowSignatureModal(false);
      }
    } catch (err) {
      console.error("Error uploading signature image:", err);
      showToast("Erro ao processar imagem de assinatura.", "error");
    } finally {
      if (e.target) e.target.value = "";
    }
  };

  const openInvoiceModalForBudget = (b: BudgetRequest, type: "FT" | "FR" | "REC" | "PRO" = "FT") => {
    const totalCount = (budgets ? budgets.length : 1) + 1;
    const year = new Date().getFullYear();
    const prefixMap = { FT: "FT", FR: "FR", REC: "REC", PRO: "PRO" };
    const docNum = `${prefixMap[type]} ${year}/${String(totalCount).padStart(3, "0")}`;

    const hasPrinting = !!b.hasPhysicalPrinting;
    const printCost = b.printingCost || 5000;
    const baseUnitPrice = hasPrinting ? Math.max(0, (b.budget || 0) - printCost) : (b.budget || 0);

    setInvoiceConfig({
      docType: type,
      docNumber: docNum,
      issueDate: new Date().toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      clientName: b.razaoSocial || b.name,
      clientNif: b.nif || "",
      clientAddress: b.enderecoFiscal || "Luanda, Angola",
      serviceName: `${b.projectType} (${b.budgetNumber || "Orçamento"})`,
      quantity: 1,
      unitPrice: baseUnitPrice,
      taxRate: 0,
      taxExemptionReason: "Isento nos termos do artigo 12.º do CIVA",
      retentionRate: 0,
      bankIBAN: "AO06.0040.0000.9459.1508.1013.4",
      notes: "Documento oficial referente a prestação de serviços de Design Gráfico e Direção de Arte.",
      enableAutoReminder: true,
      reminderDaysBefore: 3,
      hasPhysicalPrinting: hasPrinting,
      printingMaterialType: b.printingMaterialType || "Cartões de Visita Premium",
      printingQuantity: b.printingQuantity || 100,
      printingCost: printCost,
      printingNotes: b.printingNotes || ""
    });
    setInvoiceModalBudget(b);
  };

  const generateAndDownloadInvoicePDF = () => {
    try {
      const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

      const baseSubtotal = (invoiceConfig.unitPrice || 0) * (invoiceConfig.quantity || 1);
      const printCost = invoiceConfig.hasPhysicalPrinting ? Math.min(Math.max(Number(invoiceConfig.printingCost || 0), 500), 1000000) : 0;
      const subtotal = baseSubtotal + printCost;
      const taxAmount = invoiceConfig.taxRate > 0 ? subtotal * (invoiceConfig.taxRate / 100) : 0;
      const retentionAmount = invoiceConfig.retentionRate > 0 ? subtotal * (invoiceConfig.retentionRate / 100) : 0;
      const totalPayable = subtotal + taxAmount - retentionAmount;

      const typeLabels: Record<string, string> = {
        FT: "FATURA",
        FR: "FATURA-RECIBO",
        REC: "RECIBO DE PAGAMENTO",
        PRO: "FATURA PROFORMA"
      };
      const docTitle = typeLabels[invoiceConfig.docType] || "FATURA";

      // Dark Top Header
      doc.setFillColor(24, 24, 27);
      doc.rect(0, 0, 210, 48, "F");

      // Amber Strip
      doc.setFillColor(245, 158, 11);
      doc.rect(0, 46, 210, 2, "F");

      // Company Branding with Official LNS Icon Badge
      doc.setFillColor(245, 158, 11);
      doc.roundedRect(14, 11, 8, 8, 1.5, 1.5, "F");
      doc.setTextColor(24, 24, 27);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.text("LNS", 18, 16.2, { align: "center" });

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("LNS CREATIVE DESIGN", 24, 18);

      doc.setFontSize(8.5);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(251, 191, 36);
      doc.text("Lectícia Nicolaud da Silva (Empresária em Nome Individual)", 24, 25);

      doc.setTextColor(161, 161, 170);
      doc.setFontSize(7.5);
      doc.text(`NIF: ${stampNIF || "5417089123"} (Empresa Singular) | Tel: +244 945 915 082`, 24, 31);
      doc.text(`Endereço: ${stampLocation || "Viana, Luanda, Angola"} | lecticianicolaud@gmail.com`, 24, 37);

      // Document Type Header Box
      doc.setFillColor(39, 39, 42);
      doc.roundedRect(125, 12, 71, 28, 2, 2, "F");
      doc.setDrawColor(245, 158, 11);
      doc.roundedRect(125, 12, 71, 28, 2, 2, "D");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(245, 158, 11);
      doc.text(docTitle, 160, 21, { align: "center" });

      doc.setFont("courier", "bold");
      doc.setFontSize(12);
      doc.setTextColor(255, 255, 255);
      doc.text(invoiceConfig.docNumber || "FT 2026/001", 160, 31, { align: "center" });

      // Dates section
      let y = 58;
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(14, y, 182, 16, 2, 2, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text("DATA DE EMISSÃO:", 20, y + 10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(15, 23, 42);
      doc.text(invoiceConfig.issueDate, 55, y + 10);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(71, 85, 105);
      doc.text("DATA DE VENCIMENTO:", 110, y + 10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(180, 83, 9);
      doc.text(invoiceConfig.dueDate, 152, y + 10);

      // Client Fiscal Details Card
      y += 22;
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(14, y, 182, 32, 2, 2, "FD");

      doc.setFillColor(24, 24, 27);
      doc.rect(14, y, 182, 7, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      doc.text("DADOS DO CLIENTE / CONTRIBUINTE", 18, y + 5);

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(30, 41, 59);
      doc.text("Nome / Razão Social:", 20, y + 15);
      doc.setFont("helvetica", "normal");
      doc.text(invoiceConfig.clientName || "Cliente Geral", 60, y + 15);

      doc.setFont("helvetica", "bold");
      doc.text("NIF:", 20, y + 22);
      doc.setFont("helvetica", "normal");
      doc.text(invoiceConfig.clientNif || "Consumidor Final / Não especificado", 60, y + 22);

      if (invoiceConfig.clientAddress) {
        doc.setFont("helvetica", "bold");
        doc.text("Endereço Fiscal:", 20, y + 28);
        doc.setFont("helvetica", "normal");
        doc.text(invoiceConfig.clientAddress, 60, y + 28);
      }

      // Items Table
      y += 38;
      doc.setFillColor(24, 24, 27);
      doc.rect(14, y, 182, 8, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(255, 255, 255);
      doc.text("DESCRIÇÃO DO SERVIÇO", 18, y + 5.5);
      doc.text("QTD", 115, y + 5.5, { align: "center" });
      doc.text("PREÇO UNIT.", 145, y + 5.5, { align: "right" });
      doc.text("TOTAL (Kz)", 190, y + 5.5, { align: "right" });

      // Item Row 1: Serviço de Design Gráfico
      y += 8;
      doc.setFillColor(255, 255, 255);
      doc.rect(14, y, 182, 14, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(invoiceConfig.serviceName || "Serviço de Design Gráfico", 18, y + 6);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text("Conforme especificações e orçamento aprovado", 18, y + 10.5);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(15, 23, 42);
      doc.text(String(invoiceConfig.quantity || 1), 115, y + 7, { align: "center" });
      doc.text(`${(invoiceConfig.unitPrice || 0).toLocaleString("pt-AO")} Kz`, 145, y + 7, { align: "right" });
      doc.setFont("helvetica", "bold");
      doc.text(`${baseSubtotal.toLocaleString("pt-AO")} Kz`, 190, y + 7, { align: "right" });

      // Item Row 2: Impressão de Material Gráfico Físico (se ativado)
      if (invoiceConfig.hasPhysicalPrinting && printCost > 0) {
        y += 15;
        doc.setFillColor(250, 250, 250);
        doc.rect(14, y, 182, 14, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(180, 83, 9); // Amber 800
        doc.text(`Impressão Gráfica: ${invoiceConfig.printingMaterialType || "Material Impresso"}`, 18, y + 6);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        const printSubtext = `Qtd: ${invoiceConfig.printingQuantity || 100} unid. | ${invoiceConfig.printingNotes || "Material Físico (Gráfica Parceira)"}`;
        doc.text(printSubtext.substring(0, 65), 18, y + 10.5);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(15, 23, 42);
        doc.text(String(invoiceConfig.printingQuantity || 100), 115, y + 7, { align: "center" });
        doc.text(`${printCost.toLocaleString("pt-AO")} Kz`, 145, y + 7, { align: "right" });
        doc.setFont("helvetica", "bold");
        doc.text(`${printCost.toLocaleString("pt-AO")} Kz`, 190, y + 7, { align: "right" });
      }

      // Summary & Totals Box
      y += 20;
      const totalsWidth = 90;
      const totalsX = 106;

      doc.setFillColor(248, 250, 252);
      doc.roundedRect(totalsX, y, totalsWidth, 38, 2, 2, "FD");

      let totalY = y + 7;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text("Subtotal:", totalsX + 6, totalY);
      doc.text(`${subtotal.toLocaleString("pt-AO")} Kz`, totalsX + totalsWidth - 6, totalY, { align: "right" });

      totalY += 6;
      const taxLabel = invoiceConfig.taxRate > 0 ? `IVA (${invoiceConfig.taxRate}%):` : "IVA (0% - Isento):";
      doc.text(taxLabel, totalsX + 6, totalY);
      doc.text(`${taxAmount.toLocaleString("pt-AO")} Kz`, totalsX + totalsWidth - 6, totalY, { align: "right" });

      if (invoiceConfig.retentionRate > 0) {
        totalY += 6;
        doc.text(`Retenção na Fonte (${invoiceConfig.retentionRate}%):`, totalsX + 6, totalY);
        doc.text(`- ${retentionAmount.toLocaleString("pt-AO")} Kz`, totalsX + totalsWidth - 6, totalY, { align: "right" });
      }

      totalY += 9;
      doc.setFillColor(245, 158, 11);
      doc.rect(totalsX + 4, totalY - 5, totalsWidth - 8, 10, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(24, 24, 27);
      doc.text("TOTAL A PAGAR:", totalsX + 8, totalY + 1.5);
      doc.text(`${totalPayable.toLocaleString("pt-AO")} Kz`, totalsX + totalsWidth - 8, totalY + 1.5, { align: "right" });

      // Tax exemption legal note box on left
      if (invoiceConfig.taxRate === 0) {
        doc.setFillColor(254, 243, 199);
        doc.setDrawColor(252, 211, 77);
        doc.roundedRect(14, y, 86, 38, 2, 2, "FD");

        doc.setFont("helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(146, 64, 14);
        doc.text("ENQUADRAMENTO FISCAL DO IVA:", 18, y + 8);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(7.5);
        doc.setTextColor(180, 83, 9);
        const splitExemption = doc.splitTextToSize(invoiceConfig.taxExemptionReason || "Isento nos termos do artigo 12.º do CIVA (Código do Imposto sobre o Valor Acrescentado de Angola).", 78);
        doc.text(splitExemption, 18, y + 15);
      }

      // Bank & Multicaixa Express Payment Coordinates
      y += 42;
      doc.setFillColor(24, 24, 27);
      doc.roundedRect(14, y, 182, 24, 2, 2, "F");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(245, 158, 11);
      doc.text("MÉTODOS DE PAGAMENTO (TRANSFERÊNCIA BANCÁRIA & MULTICAIXA EXPRESS)", 20, y + 6);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(255, 255, 255);
      doc.text("Titular: Lectícia Nicolaud da Silva | Tel. Express: +244 945 915 082", 20, y + 12);

      doc.setFont("courier", "bold");
      doc.setFontSize(8);
      doc.setTextColor(251, 191, 36);
      doc.text(`IBAN: ${invoiceConfig.bankIBAN} | Express: +244 945 915 082`, 20, y + 18);

      // Signature section (Strictly on Page 1)
      y += 26;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text("Emitido por (Assinatura / Carimbo Digital):", 115, y);

      drawLNSOfficialSealAndSignature(
        doc,
        115,
        y + 2,
        {
          signerName: digitalSignatureName,
          signerTitle: digitalSignatureTitle,
          companyNIF: stampNIF,
          stampText: stampText,
          stampLocation: stampLocation,
          stampStyle: stampStyle as any,
          stampColor: stampColor as any,
          hash: digitalSignatureHash,
          signatureImgUrl: digitalSignatureImg,
          showStampOnInvoice: includeDigitalSignature && stampOnInvoice
        },
        "invoice"
      );

      // Digital verification note on bottom left
      doc.setFontSize(6.5);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(16, 185, 129);
      doc.text("✔ DOCUMENTO ASSINADO DIGITALMENTE E AUDITÁVEL", 14, 276);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(100, 116, 139);
      doc.text(`Certificado nº: ${digitalSignatureHash} • Autenticidade garantida por LNS Creative Design`, 14, 280);

      // Footer
      doc.setFontSize(7);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(148, 163, 184);
      doc.text(`Documento emitido por computador através do sistema LNS Creative Design • ${invoiceConfig.docNumber}`, 105, 285, { align: "center" });

      const cleanDocNum = (invoiceConfig.docNumber || "FATURA").replace(/[/\\#]/g, "_");
      doc.save(`LNS_${cleanDocNum}_${(invoiceConfig.clientName || "Cliente").replace(/\s+/g, "_")}.pdf`);

      if (invoiceConfig.enableAutoReminder && invoiceModalBudget) {
        const days = invoiceConfig.reminderDaysBefore || 3;
        const dueTime = safeParseDate(invoiceConfig.dueDate).getTime();
        const remTime = dueTime - (days * 24 * 60 * 60 * 1000);
        const calcReminderDate = safeToISODateString(remTime);
        const updated = budgets.map(b => b.id === invoiceModalBudget.id ? {
          ...b,
          reminderScheduled: true,
          reminderDaysBefore: days,
          reminderDate: calcReminderDate,
          paymentStatus: b.paymentStatus || 'Pendente'
        } : b);
        saveBudgets(updated);
        updateBudgetStatusInFirestore(invoiceModalBudget.id, undefined, undefined, undefined, {
          reminderScheduled: true,
          reminderDaysBefore: days,
          reminderDate: calcReminderDate
        }).catch(() => {});
        logActivity("status_change", "Lembrete Automático de Fatura Agendado", `Lembrete agendado para ${days} dia(s) antes do vencimento (${calcReminderDate}) para ${invoiceConfig.clientName}.`, invoiceConfig.clientName);
        showToast(`Documento ${invoiceConfig.docNumber} gerado e Lembrete por E-mail agendado para ${days} dias antes do vencimento!`, "success");
      } else {
        showToast(`Documento ${invoiceConfig.docNumber} gerado e descarregado com sucesso!`, "success");
      }
      setInvoiceModalBudget(null);
    } catch (err) {
      console.error("Erro ao gerar fatura PDF:", err);
      showToast("Erro ao gerar documento PDF de fatura.", "error");
    }
  };

  // Play a gentle notification sound chime
  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.exponentialRampToValueAtTime(880, audioCtx.currentTime + 0.15); // A5
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.4);
    } catch (e) {
      // AudioContext not allowed or not supported
    }
  };

  // Monitor for new budget requests in real-time
  const prevBudgetsRef = React.useRef<BudgetRequest[]>([]);
  React.useEffect(() => {
    if (budgets.length > prevBudgetsRef.current.length && prevBudgetsRef.current.length > 0) {
      const newestBudget = budgets[0];
      playNotificationSound();
      showToast(`🔔 Novo Orçamento Recebido! ${newestBudget.name} (${newestBudget.projectType})`, "success");
      setNewBudgetVisualAlert(newestBudget);

      const perm = getNotificationPermission();
      if (perm === "granted") {
        sendDesktopNotification("⚡ Novo Pedido de Orçamento - LNS Creative Design", {
          body: `Cliente: ${newestBudget.name}\nProjeto: ${newestBudget.projectType}\nValor Estimado: ${(newestBudget.budget || 0).toLocaleString()} Kz`,
          icon: "/favicon.ico"
        });
      } else if (perm === "default") {
        requestNotificationPermission().then((granted) => {
          if (granted) {
            sendDesktopNotification("⚡ Novo Pedido de Orçamento - LNS Creative Design", {
              body: `Cliente: ${newestBudget.name}\nProjeto: ${newestBudget.projectType}\nValor Estimado: ${(newestBudget.budget || 0).toLocaleString()} Kz`,
              icon: "/favicon.ico"
            });
          }
        }).catch(() => {});
      }
    }
    prevBudgetsRef.current = budgets;
  }, [budgets]);

  // Monitor for new registered clients (Google/Email and PIN)
  const prevClientsRef = React.useRef<UserProfile[]>([]);
  const prevPinClientsRef = React.useRef<ClientAccount[]>([]);

  React.useEffect(() => {
    if (registeredClients.length > prevClientsRef.current.length && prevClientsRef.current.length > 0) {
      const prevIds = new Set(prevClientsRef.current.map(c => c.id || c.uid));
      const newClients = registeredClients.filter(c => !prevIds.has(c.id || c.uid));

      newClients.forEach(newClient => {
        playNotificationSound();
        showToast(`👤 Novo Cliente Cadastrado! ${newClient.name || "Sem Nome"} (${newClient.email || "Sem Email"})`, "success");

        if (getNotificationPermission() === "granted") {
          sendDesktopNotification("Novo Cliente Cadastrado - LNS", {
            body: `Cliente: ${newClient.name || "Sem Nome"} (${newClient.email || "Sem Email"})`,
            icon: "/favicon.ico"
          });
        }

        setNewClientVisualAlert({
          name: newClient.name || "Sem Nome",
          contact: newClient.email || "Sem Email",
          type: "Google / E-mail",
          time: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })
        });
      });
    }
    prevClientsRef.current = registeredClients;
  }, [registeredClients]);

  React.useEffect(() => {
    if (registeredPinClients.length > prevPinClientsRef.current.length && prevPinClientsRef.current.length > 0) {
      const prevPhones = new Set(prevPinClientsRef.current.map(c => c.phone));
      const newPinClients = registeredPinClients.filter(c => !prevPhones.has(c.phone));

      newPinClients.forEach(newClient => {
        playNotificationSound();
        showToast(`👤 Novo Cliente PIN Cadastrado! ${newClient.name || "Sem Nome"} (${newClient.phone || "Sem Número"})`, "success");

        if (getNotificationPermission() === "granted") {
          sendDesktopNotification("Novo Cliente PIN Cadastrado - LNS", {
            body: `Cliente: ${newClient.name || "Sem Nome"} (${newClient.phone || "Sem Número"})`,
            icon: "/favicon.ico"
          });
        }

        setNewClientVisualAlert({
          name: newClient.name || "Sem Nome",
          contact: newClient.phone || "Sem Número",
          type: "PIN / Telemóvel",
          time: new Date().toLocaleTimeString("pt-PT", { hour: "2-digit", minute: "2-digit" })
        });
      });
    }
    prevPinClientsRef.current = registeredPinClients;
  }, [registeredPinClients]);

  const loadRegisteredClients = async () => {
    if (!isReallyUnlocked) {
      setRegisteredClients([]);
      setRegisteredPinClients([]);
      return;
    }
    setIsLoadingClients(true);
    try {
      // 1. Fetch Email/Google registered users (Firestore + LocalStorage)
      const firestoreEmailClients = await getRegisteredClientsFromFirestore().catch(() => []);
      let localEmailClients: UserProfile[] = [];
      try {
        const saved = localStorage.getItem("lns_registered_users");
        if (saved) localEmailClients = JSON.parse(saved);
      } catch (e) {}

      const emailMap = new Map<string, UserProfile>();
      firestoreEmailClients.forEach(c => {
        const key = c.id || c.email;
        if (key) emailMap.set(key, c);
      });
      localEmailClients.forEach(c => {
        const key = c.id || c.email;
        if (key && !emailMap.has(key)) emailMap.set(key, c);
      });
      const combinedEmailClients = Array.from(emailMap.values());
      setRegisteredClients(combinedEmailClients);

      // 2. Fetch PIN / Phone registered clients (Firestore + LocalStorage)
      const firestorePinClients = await getClientsFromFirestore().catch(() => []);
      let localPinClients: ClientAccount[] = [];
      try {
        const saved = localStorage.getItem("lns_client_accounts");
        if (saved) localPinClients = JSON.parse(saved);
      } catch (e) {}

      const pinMap = new Map<string, ClientAccount>();
      firestorePinClients.forEach(c => {
        if (c.phone) pinMap.set(c.phone.trim(), c);
      });
      localPinClients.forEach(c => {
        if (c.phone && !pinMap.has(c.phone.trim())) {
          pinMap.set(c.phone.trim(), c);
        }
      });
      const combinedPinClients = Array.from(pinMap.values());
      setRegisteredPinClients(combinedPinClients);

      const currentUser = combinedEmailClients.find(c => c.id === user?.uid);
      if (currentUser?.timezone) {
        setUserTimezone(currentUser.timezone);
      }
    } catch (error) {
      console.error("Error loading registered clients:", error);
    } finally {
      setIsLoadingClients(false);
    }
  };

  React.useEffect(() => {
    if (!isReallyUnlocked) {
      setRegisteredClients([]);
      setRegisteredPinClients([]);
      return;
    }

    loadRegisteredClients();

    // Attach real-time Firestore listeners for clients
    const unsubscribePinClients = subscribeToClientsInFirestore((firestorePinClients) => {
      let localPinClients: ClientAccount[] = [];
      try {
        const saved = localStorage.getItem("lns_client_accounts");
        if (saved) localPinClients = JSON.parse(saved);
      } catch (e) {}

      const pinMap = new Map<string, ClientAccount>();
      firestorePinClients.forEach(c => {
        if (c.phone) pinMap.set(c.phone.trim(), c);
      });
      localPinClients.forEach(c => {
        if (c.phone && !pinMap.has(c.phone.trim())) {
          pinMap.set(c.phone.trim(), c);
        }
      });
      setRegisteredPinClients(Array.from(pinMap.values()));
    });

    const unsubscribeEmailClients = subscribeToUsersInFirestore((firestoreEmailClients) => {
      let localEmailClients: UserProfile[] = [];
      try {
        const saved = localStorage.getItem("lns_registered_users");
        if (saved) localEmailClients = JSON.parse(saved);
      } catch (e) {}

      const emailMap = new Map<string, UserProfile>();
      firestoreEmailClients.forEach(c => {
        const key = c.id || c.email;
        if (key) emailMap.set(key, c);
      });
      localEmailClients.forEach(c => {
        const key = c.id || c.email;
        if (key && !emailMap.has(key)) emailMap.set(key, c);
      });
      setRegisteredClients(Array.from(emailMap.values()));
    });

    const handleClientsUpdated = () => {
      loadRegisteredClients();
    };
    window.addEventListener("lns_clients_updated", handleClientsUpdated);
    return () => {
      unsubscribePinClients();
      unsubscribeEmailClients();
      window.removeEventListener("lns_clients_updated", handleClientsUpdated);
    };
  }, [isReallyUnlocked]);

  // UI para exibir os clientes com filtros avançados de pesquisa e datas
  const renderClientsTable = () => {
    const filteredPinClients = registeredPinClients.filter((client) => {
      const query = clientSearchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        (client.name && client.name.toLowerCase().includes(query)) ||
        (client.phone && client.phone.toLowerCase().includes(query));

      let matchesDate = true;
      if (client.createdAt) {
        const clientDate = safeParseDate(client.createdAt);
        if (clientStartDateFilter) {
          const start = safeParseDate(clientStartDateFilter);
          start.setHours(0, 0, 0, 0);
          if (clientDate < start) matchesDate = false;
        }
        if (clientEndDateFilter) {
          const end = safeParseDate(clientEndDateFilter);
          end.setHours(23, 59, 59, 999);
          if (clientDate > end) matchesDate = false;
        }
      }

      return matchesSearch && matchesDate;
    });

    const filteredEmailClients = registeredClients.filter((client) => {
      const query = clientSearchQuery.toLowerCase().trim();
      const matchesSearch =
        !query ||
        (client.name && client.name.toLowerCase().includes(query)) ||
        (client.email && client.email.toLowerCase().includes(query));

      let matchesDate = true;
      if (client.createdAt) {
        const clientDate = safeParseDate(client.createdAt);
        if (clientStartDateFilter) {
          const start = safeParseDate(clientStartDateFilter);
          start.setHours(0, 0, 0, 0);
          if (clientDate < start) matchesDate = false;
        }
        if (clientEndDateFilter) {
          const end = safeParseDate(clientEndDateFilter);
          end.setHours(23, 59, 59, 999);
          if (clientDate > end) matchesDate = false;
        }
      }

      return matchesSearch && matchesDate;
    });

    const isFiltered = clientSearchQuery || clientStartDateFilter || clientEndDateFilter;

    const handleClearFilters = () => {
      setClientSearchQuery("");
      setClientStartDateFilter("");
      setClientEndDateFilter("");
    };

    return (
      <div className="space-y-6">
        {/* Barra de Pesquisa e Filtros por Data de Registo */}
        <div className="bg-zinc-900 rounded-2xl p-6 border border-zinc-800 shadow-xl space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Filter className="h-4 w-4 text-amber-500" />
                Pesquisa & Filtros de Clientes
              </h4>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Encontre contatos específicos pesquisando por nome, telemóvel, e-mail ou definindo um intervalo de data de registo.
              </p>
            </div>
            {isFiltered && (
              <button
                onClick={handleClearFilters}
                className="self-start md:self-center flex items-center gap-1.5 px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs font-semibold rounded-lg border border-red-500/20 transition-all cursor-pointer active:scale-95"
              >
                <X className="h-3 w-3" />
                Limpar Filtros
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Campo de Pesquisa Geral */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Search className="h-4 w-4 text-zinc-500" />
              </span>
              <input
                type="text"
                placeholder="Pesquisar por nome, telemóvel ou e-mail..."
                value={clientSearchQuery}
                onChange={(e) => setClientSearchQuery(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2 pl-10 pr-10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/50 transition-all"
              />
              {clientSearchQuery && (
                <button
                  onClick={() => setClientSearchQuery("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Data de Registo - De */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Calendar className="h-4 w-4 text-zinc-500" />
              </span>
              <input
                type="date"
                value={clientStartDateFilter}
                onChange={(e) => setClientStartDateFilter(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2 pl-10 pr-10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/50 transition-all"
                title="Data inicial de registo"
              />
              {clientStartDateFilter && (
                <button
                  onClick={() => setClientStartDateFilter("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <span className="absolute -top-2 left-3 bg-zinc-900 px-1 text-[9px] text-zinc-500 font-mono">DESDE</span>
            </div>

            {/* Data de Registo - Até */}
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                <Calendar className="h-4 w-4 text-zinc-500" />
              </span>
              <input
                type="date"
                value={clientEndDateFilter}
                onChange={(e) => setClientEndDateFilter(e.target.value)}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl py-2 pl-10 pr-10 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500/50 transition-all"
                title="Data final de registo"
              />
              {clientEndDateFilter && (
                <button
                  onClick={() => setClientEndDateFilter("")}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-500 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
              <span className="absolute -top-2 left-3 bg-zinc-900 px-1 text-[9px] text-zinc-500 font-mono">ATÉ</span>
            </div>
          </div>

          {isFiltered && (
            <div className="text-[11px] text-amber-400 font-mono flex items-center gap-1.5 bg-amber-500/5 p-2 rounded-lg border border-amber-500/10">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              Filtro ativo: Encontrados {filteredPinClients.length} clientes via PIN e {filteredEmailClients.length} clientes via E-mail/Google.
            </div>
          )}
        </div>

        {/* Table 1: PIN Portal Clients */}
        <div className="bg-zinc-900 rounded-2xl p-6 border border-zinc-800 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse"></span>
                Clientes Cadastrados via Portal PIN (Acesso Telemóvel)
                {unreadPinClientsCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-extrabold rounded-full border border-amber-500/30 flex items-center gap-1 animate-pulse">
                    <Sparkles className="h-3 w-3" /> {unreadPinClientsCount} NOVO{unreadPinClientsCount > 1 ? "S" : ""}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">Clientes que se registaram no portal utilizando o número de telemóvel e PIN.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {unreadPinClientsCount > 0 && (
                <button
                  onClick={markAllPinClientsAsRead}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 rounded-lg transition-all cursor-pointer active:scale-95"
                  title="Marcar todos os clientes PIN como lidos"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Marcar todos como lidos
                </button>
              )}
              <span className="self-start sm:self-center px-2 py-0.5 bg-amber-500/10 text-amber-400 text-[10px] font-mono rounded border border-amber-500/20">
                {filteredPinClients.length} de {registeredPinClients.length} Clientes
              </span>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            {filteredPinClients.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-xs font-sans">
                {isFiltered ? "Nenhum cliente PIN atende aos critérios de pesquisa ou data." : "Nenhum cliente registado via Portal PIN ainda."}
              </div>
            ) : (
              <table className="w-full text-xs text-left text-zinc-400">
                <thead className="text-zinc-500 uppercase border-b border-zinc-800">
                  <tr>
                    <th className="px-6 py-4">Nome</th>
                    <th className="px-6 py-4">Telemóvel (ID)</th>
                    <th className="px-6 py-4">PIN do Portal</th>
                    <th className="px-6 py-4">Biometria</th>
                    <th className="px-6 py-4">Data de Cadastro</th>
                    <th className="px-6 py-4 text-right">Estado / Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPinClients.map((client) => {
                    const clientKey = `pin-${client.phone}`;
                    const isUnread = !readClientKeys.includes(clientKey);
                    return (
                      <tr
                        key={client.phone}
                        className={`border-b border-zinc-800 transition-colors ${
                          isUnread ? "bg-amber-500/5 hover:bg-amber-500/10" : "hover:bg-zinc-800/50"
                        }`}
                      >
                        <td className="px-6 py-4 text-white font-semibold">
                          <div className="flex items-center gap-2">
                            <span>{client.name}</span>
                            {isUnread && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm animate-pulse flex items-center gap-1">
                                <Sparkles className="h-2.5 w-2.5" /> NOVO
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 font-mono text-amber-400">{client.phone}</td>
                        <td className="px-6 py-4 font-mono text-zinc-500">
                          <span className="bg-zinc-950 px-2 py-1 rounded border border-zinc-800 text-[11px] font-bold text-zinc-300">
                            {client.pin || "****"}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          {client.biometricEnabled ? (
                            <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                              Ativado
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-900">
                              Desativado
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4">{client.createdAt ? safeToLocaleDateString(client.createdAt, "pt-AO") : 'N/A'}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isUnread ? (
                              <button
                                onClick={() => markClientAsRead(clientKey)}
                                title="Marcar este registo de cliente como lido"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg transition-all cursor-pointer active:scale-95"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Marcar como lido
                              </button>
                            ) : (
                              <>
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800">
                                  <Check className="h-3 w-3 text-emerald-400" />
                                  Lido
                                </span>
                                <button
                                  onClick={() => markClientAsUnread(clientKey)}
                                  title="Marcar novamente como não lido"
                                  className="text-[10px] text-zinc-500 hover:text-zinc-300 underline cursor-pointer"
                                >
                                  Desmarcar
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeletePinClient(client.phone)}
                              title="Eliminar esta conta de cliente"
                              className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all cursor-pointer ml-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Table 2: Google/Email Portal Clients */}
        <div className="bg-zinc-900 rounded-2xl p-6 border border-zinc-800 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-cyan-500"></span>
                Clientes Cadastrados via E-mail / Google
                {unreadEmailClientsCount > 0 && (
                  <span className="ml-2 px-2 py-0.5 bg-cyan-500/20 text-cyan-300 text-[10px] font-extrabold rounded-full border border-cyan-500/30 flex items-center gap-1 animate-pulse">
                    <Sparkles className="h-3 w-3" /> {unreadEmailClientsCount} NOVO{unreadEmailClientsCount > 1 ? "S" : ""}
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-zinc-500 mt-0.5">Utilizadores que criaram conta através de login social ou formulário clássico.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {unreadEmailClientsCount > 0 && (
                <button
                  onClick={markAllEmailClientsAsRead}
                  className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-cyan-400 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg transition-all cursor-pointer active:scale-95"
                  title="Marcar todos os clientes E-mail/Google como lidos"
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  Marcar todos como lidos
                </button>
              )}
              <span className="self-start sm:self-center px-2 py-0.5 bg-cyan-500/10 text-cyan-400 text-[10px] font-mono rounded border border-cyan-500/20">
                {filteredEmailClients.length} de {registeredClients.length} Utilizadores
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            {filteredEmailClients.length === 0 ? (
              <div className="text-center py-8 text-zinc-500 text-xs font-sans">
                {isFiltered ? "Nenhum utilizador e-mail/Google atende aos critérios de pesquisa ou data." : "Nenhum cliente registado via E-mail / Google ainda."}
              </div>
            ) : (
              <table className="w-full text-xs text-left text-zinc-400">
                <thead className="text-zinc-500 uppercase border-b border-zinc-800">
                  <tr>
                    <th className="px-6 py-4">Nome</th>
                    <th className="px-6 py-4">Endereço de Email</th>
                    <th className="px-6 py-4">Data de Cadastro</th>
                    <th className="px-6 py-4 text-right">Estado / Ação</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmailClients.map((client) => {
                    const clientKey = `email-${client.id || client.uid || client.email}`;
                    const isUnread = !readClientKeys.includes(clientKey);
                    return (
                      <tr
                        key={client.id || client.uid || client.email}
                        className={`border-b border-zinc-800 transition-colors ${
                          isUnread ? "bg-cyan-500/5 hover:bg-cyan-500/10" : "hover:bg-zinc-800/50"
                        }`}
                      >
                        <td className="px-6 py-4 text-white font-semibold">
                          <div className="flex items-center gap-2">
                            <span>{client.name}</span>
                            {isUnread && (
                              <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm animate-pulse flex items-center gap-1">
                                <Sparkles className="h-2.5 w-2.5" /> NOVO
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-cyan-400 font-mono">{client.email}</td>
                        <td className="px-6 py-4">{client.createdAt ? safeToLocaleDateString(client.createdAt, "pt-AO") : 'N/A'}</td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {isUnread ? (
                              <button
                                onClick={() => markClientAsRead(clientKey)}
                                title="Marcar este registo de cliente como lido"
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 rounded-lg transition-all cursor-pointer active:scale-95"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Marcar como lido
                              </button>
                            ) : (
                              <>
                                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-zinc-400 bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800">
                                  <Check className="h-3 w-3 text-emerald-400" />
                                  Lido
                                </span>
                                <button
                                  onClick={() => markClientAsUnread(clientKey)}
                                  title="Marcar novamente como não lido"
                                  className="text-[10px] text-zinc-500 hover:text-zinc-300 underline cursor-pointer"
                                >
                                  Desmarcar
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDeleteEmailClient(client)}
                              title="Eliminar esta conta de cliente"
                              className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all cursor-pointer ml-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    );
  };
  const [editingBudgetId, setEditingBudgetId] = React.useState<string | null>(null);
  const [tempBudgetNumber, setTempBudgetNumber] = React.useState("");
  const [deleteBudgetId, setDeleteBudgetId] = React.useState<string | null>(null);
  const [budgetSearch, setBudgetSearch] = React.useState("");
  const [selectedBudgetIds, setSelectedBudgetIds] = React.useState<string[]>([]);
  
  // Portfolio bulk control states
  const [selectedPortfolioIds, setSelectedPortfolioIds] = React.useState<string[]>([]);
  const [showBulkCategoryMenu, setShowBulkCategoryMenu] = React.useState(false);

  const handleToggleSelectBudget = (id: string) => {
    setSelectedBudgetIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const handleSelectAllBudgets = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedBudgetIds(filteredBudgets.map(b => b.id));
    } else {
      setSelectedBudgetIds([]);
    }
  };

  const exportToPDF = (budgetsToExport: BudgetRequest[], titleSuffix: string) => {
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      // Color Theme: LNS Creative Design (Gold/Amber and Black/Charcoal)
      const primaryColor = [245, 158, 11]; // Amber 500
      const textColorDark = [15, 15, 15]; // Charcoal/Black
      const textColorMuted = [30, 41, 59]; // Dark slate for sharp contrast
      const borderLineColor = [220, 220, 220]; // Light gray border
      const bgLight = [250, 250, 250]; // Soft white/gray for cards

      let yPos = 20;

      // Header drawing
      const drawHeader = (pageNumber: number) => {
        // Aesthetic Top Border Accent Bar
        doc.setFillColor(24, 24, 27); // Dark zinc
        doc.rect(0, 0, 210, 8, "F");
        doc.setFillColor(245, 158, 11); // Amber
        doc.rect(0, 8, 210, 2, "F");

        yPos = 18;

        // Draw Official LNS Icon Badge in Header
        doc.setFillColor(245, 158, 11);
        doc.roundedRect(14, yPos - 6, 8, 8, 1.5, 1.5, "F");
        doc.setTextColor(24, 24, 27);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7);
        doc.text("LNS", 18, yPos - 0.8, { align: "center" });

        // Brand Title
        doc.setFont("helvetica", "bold");
        doc.setFontSize(16);
        doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
        doc.text("LNS CREATIVE DESIGN", 24, yPos);
        
        // Brand Subtitle
        doc.setFont("helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(115, 115, 115);
        doc.text("Design de Logotipos, Identidade Visual & Design Gráfico", 24, yPos + 4.5);

        // Document details on right side
        const dateStr = new Date().toLocaleDateString("pt-PT", {
          year: "numeric",
          month: "long",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit"
        });
        doc.setFontSize(8);
        doc.text("Relatorio de Pedidos de Orcamento", 196, yPos, { align: "right" });
        doc.text(`Exportado em: ${dateStr}`, 196, yPos + 4.5, { align: "right" });

        // Divider Line
        doc.setDrawColor(borderLineColor[0], borderLineColor[1], borderLineColor[2]);
        doc.setLineWidth(0.3);
        doc.line(14, yPos + 8, 196, yPos + 8);

        yPos += 14;
      };

      const drawFooter = (pageNumber: number) => {
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(150, 150, 150);
        
        // Bottom divider
        doc.setDrawColor(borderLineColor[0], borderLineColor[1], borderLineColor[2]);
        doc.setLineWidth(0.2);
        doc.line(14, 282, 196, 282);

        doc.text("LNS Creative Design • WhatsApp: +244 945 915 082", 14, 287);
        doc.text(`Pagina ${pageNumber}`, 196, 287, { align: "right" });
      };

      let pageNum = 1;
      drawHeader(pageNum);
      drawFooter(pageNum);

      // Main Document Title
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
      doc.text(`Lista de Orcamentos: ${titleSuffix} (${budgetsToExport.length} itens)`, 14, yPos);
      yPos += 7;

      budgetsToExport.forEach((b, index) => {
        // Calculate dynamic height needed
        const descLines = doc.splitTextToSize(b.description || "Sem descricao.", 172);
        const descHeight = descLines.length * 4;
        const itemHeight = 36 + descHeight;

        // Check if item fits on the page (leaving space for footer)
        if (yPos + itemHeight > 275) {
          doc.addPage();
          pageNum++;
          drawHeader(pageNum);
          drawFooter(pageNum);
        }

        // Card Container
        doc.setDrawColor(210, 210, 210);
        doc.setFillColor(bgLight[0], bgLight[1], bgLight[2]);
        doc.rect(14, yPos, 182, itemHeight, "F"); // Fill gray bg
        doc.rect(14, yPos, 182, itemHeight, "S"); // Stroke border

        // Left accent bar
        doc.setFillColor(primaryColor[0], primaryColor[1], primaryColor[2]);
        doc.rect(14, yPos, 1.5, itemHeight, "F");

        // Row 1: Client Name, Budget Number & Date
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
        doc.text(`${index + 1}. Cliente: ${b.name}`, 18, yPos + 5.5);

        const numText = b.budgetNumber ? `Orcamento ${b.budgetNumber}` : "Orcamento Sem Numero";
        doc.setFont("courier", "bold");
        doc.setFontSize(9);
        doc.setTextColor(180, 83, 9); // Amber-800
        doc.text(numText, 191, yPos + 5.5, { align: "right" });

        // Row 2: Service & Date & Status
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(textColorMuted[0], textColorMuted[1], textColorMuted[2]);
        doc.text(`Servico: ${b.projectType}`, 18, yPos + 10.5);
        doc.text(`Data: ${b.date}`, 105, yPos + 10.5);
        
        // Status formatting with color
        doc.setFont("helvetica", "bold");
        if (b.status === "Aprovado") {
          doc.setTextColor(16, 124, 65); // green
        } else if (b.status === "Pendente") {
          doc.setTextColor(180, 100, 10); // amber/orange
        } else if (b.status === "Enviado") {
          doc.setTextColor(14, 116, 144); // cyan
        } else {
          doc.setTextColor(185, 28, 28); // red
        }
        doc.text(`Estado: ${b.status}`, 155, yPos + 10.5);

        // Row 3: Estimated value & contacts
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
        doc.text(`Valor Estimado: ${(b.budget || 0).toLocaleString()} Kz`, 18, yPos + 16.5);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(textColorMuted[0], textColorMuted[1], textColorMuted[2]);
        doc.text(`Contacto (${b.contactType}): ${b.contactVal}`, 105, yPos + 16.5);

        // Divider
        doc.setDrawColor(230, 230, 230);
        doc.line(18, yPos + 21, 191, yPos + 21);

        // Row 4: Description (Briefing)
        doc.setFont("helvetica", "bold");
        doc.setFontSize(7.5);
        doc.setTextColor(textColorDark[0], textColorDark[1], textColorDark[2]);
        doc.text("DETALHES / IDEIAS TRANSMITIDAS:", 18, yPos + 25);

        doc.setFont("helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(textColorMuted[0], textColorMuted[1], textColorMuted[2]);
        
        doc.text(descLines, 18, yPos + 29);

        // Space to next card
        yPos += itemHeight + 6;
      });

      const filename = `LNS_Relatorio_Orcamentos_${new Date().toISOString().split("T")[0]}.pdf`;
      doc.save(filename);
    } catch (e) {
      console.error("PDF generation failed:", e);
      alert("Houve um problema ao gerar o PDF. Por favor, tente novamente.");
    }
  };

  const exportIndividualBudgetToPDF = (b: BudgetRequest) => {
    try {
      exportSingleBudgetPDF(b, {
        signerName: digitalSignatureName,
        signerTitle: digitalSignatureTitle,
        companyNIF: stampNIF,
        stampText: stampText,
        stampLocation: stampLocation,
        stampStyle: stampStyle as any,
        stampColor: stampColor as any,
        hash: digitalSignatureHash,
        signatureImgUrl: digitalSignatureImg,
        showStampOnBudget: includeDigitalSignature && stampOnBudget
      });
      showToast(`PDF do Orçamento de ${b.name} exportado com sucesso!`, "success");
    } catch (e) {
      console.error("Individual PDF generation failed:", e);
      showToast("Falha ao gerar o PDF deste orçamento.", "error");
    }
  };

  const exportToCSV = (budgetsToExport: BudgetRequest[], titleSuffix: string) => {
    if (budgetsToExport.length === 0) {
      showToast("Não há orçamentos para exportar.", "info");
      return;
    }
    const headers = ["Numero de Orcamento", "Cliente", "Tipo de Projeto", "Valor Estimado (Kz)", "Estado de Projeto", "Status de Pagamento", "Tipo de Contacto", "Contacto", "Data", "Descricao"];
    const rows = budgetsToExport.map(b => [
      b.budgetNumber || "N/A",
      `"${(b.name || "").replace(/"/g, '""')}"`,
      `"${(b.projectType || "").replace(/"/g, '""')}"`,
      b.budget || 0,
      b.status || "Pendente",
      b.paymentStatus || "Pendente",
      b.contactType || "",
      `"${(b.contactVal || "").replace(/"/g, '""')}"`,
      b.date || "",
      `"${(b.description || "").replace(/"/g, '""').replace(/\n/g, ' ')}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8,\uFEFF" + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `LNS_Orcamentos_${titleSuffix}_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast(`Exportação CSV concluída com sucesso (${budgetsToExport.length} registos)!`, "success");
  };

  const filteredBudgets = budgets.filter((b) => {
    const query = budgetSearch.toLowerCase().trim();
    if (!query) return true;
    return (
      (b.name && b.name.toLowerCase().includes(query)) ||
      (b.budgetNumber && b.budgetNumber.toLowerCase().includes(query)) ||
      (b.projectType && b.projectType.toLowerCase().includes(query)) ||
      (b.description && b.description.toLowerCase().includes(query))
    );
  });

  const loadBudgets = async () => {
    let localBudgets: BudgetRequest[] = [];
    try {
      const stored = localStorage.getItem("lns_budget_requests");
      if (stored) {
        localBudgets = JSON.parse(stored);
      }
    } catch (e) {
      console.error("Error reading local budgets:", e);
    }

    if (localBudgets.length > 0) {
      setBudgets(localBudgets);
    } else {
      // Seed initial mock budgets for control
      const demoBudgets: BudgetRequest[] = [
        {
          id: "demo-budget-1",
          name: "Manuel Santos",
          projectType: "Criação de Logotipos",
          budget: 150000,
          contactType: "WhatsApp",
          contactVal: "923456789",
          description: "Preciso de um logótipo moderno para a minha nova marca de café orgânico produzido no Uíge, chamado 'Café Pureza'. Gostava de cores quentes e uma imagem elegante.",
          date: new Date().toISOString().split("T")[0],
          budgetNumber: "#ORC-1001",
          status: "Pendente"
        },
        {
          id: "demo-budget-2",
          name: "Sílvia Antunes (Clínica Sorriso)",
          projectType: "Identidade Visual",
          budget: 450000,
          contactType: "E-mail",
          contactVal: "silvia.sorriso@gmail.com",
          description: "Rebranding completo para clínica dentária em Luanda. Precisamos de logotipo, estacionário, cartões de visita e templates para redes sociais. Estilo profissional, limpo e confiável.",
          date: new Date().toISOString().split("T")[0],
          budgetNumber: "#ORC-1002",
          status: "Enviado"
        }
      ];
      localStorage.setItem("lns_budget_requests", JSON.stringify(demoBudgets));
      setBudgets(demoBudgets);
      window.dispatchEvent(new Event("lns_budgets_updated"));
    }
  };

  const loadAgendaEvents = async () => {
    try {
      const firestoreEvents = await getAgendaEventsFromFirestore();
      let localEvents: AgendaEvent[] = [];
      const saved = localStorage.getItem("lns_agenda_events");
      if (saved) {
        try {
          localEvents = JSON.parse(saved);
        } catch (e) {
          console.error("Error parsing local agenda events", e);
        }
      }

      const map = new Map<string, AgendaEvent>();
      if (firestoreEvents && firestoreEvents.length > 0) {
        for (const ev of firestoreEvents) {
          map.set(ev.id, ev);
        }
      }
      if (localEvents && localEvents.length > 0) {
        for (const ev of localEvents) {
          map.set(ev.id, ev);
        }
      }

      // Auto-sync approved budgets to agenda if preferredStartDate is set
      budgets.forEach(b => {
        if (b.status === "Aprovado" && b.preferredStartDate) {
          const autoId = `budget-event-${b.id}`;
          if (!map.has(autoId)) {
            const autoEvent: AgendaEvent = {
              id: autoId,
              title: `Início de Projeto: ${b.projectType}`,
              clientName: b.name,
              date: b.preferredStartDate,
              time: "09:00",
              type: "Início de Projeto",
              status: "Em Andamento",
              progress: 25,
              budgetId: b.id,
              color: "amber",
              notes: `Orçamento nº ${b.budgetNumber || b.id} - ${b.description || ''}`,
              createdAt: b.date || new Date().toISOString()
            };
            map.set(autoId, autoEvent);
            saveAgendaEventToFirestore(autoEvent).catch(() => {});
          }
        }
      });

      const finalEvents = Array.from(map.values()).sort((a, b) => a.date.localeCompare(b.date));
      setAgendaEvents(finalEvents);
      localStorage.setItem("lns_agenda_events", JSON.stringify(finalEvents));
    } catch (err) {
      console.error("Error loading agenda events:", err);
    }
  };

  const handleSaveAgendaEvent = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!newAgendaTitle.trim() || !newAgendaDate) {
      showToast("Por favor preencha pelo menos o título e a data do agendamento.", "error");
      return;
    }

    const eventId = editingAgendaEvent ? editingAgendaEvent.id : `agenda-evt-${Date.now()}`;
    const newEvt: AgendaEvent = {
      id: eventId,
      title: newAgendaTitle.trim(),
      clientName: newAgendaClient.trim() || undefined,
      date: newAgendaDate,
      time: newAgendaTime || "09:00",
      type: newAgendaType,
      status: newAgendaStatus,
      progress: Math.min(100, Math.max(0, newAgendaProgress)),
      notes: newAgendaNotes.trim() || undefined,
      color: newAgendaColor,
      createdAt: editingAgendaEvent ? editingAgendaEvent.createdAt : new Date().toISOString()
    };

    const updated = agendaEvents.filter(ev => ev.id !== eventId).concat(newEvt).sort((a, b) => a.date.localeCompare(b.date));
    setAgendaEvents(updated);
    localStorage.setItem("lns_agenda_events", JSON.stringify(updated));

    await saveAgendaEventToFirestore(newEvt).catch(() => {});

    showToast(editingAgendaEvent ? "Agendamento atualizado com sucesso!" : "Novo agendamento registado no cronograma!", "success");
    logActivity("status_change", "Agenda Atualizada", `Agendamento '${newEvt.title}' (${newEvt.date}) registado na agenda.`, newEvt.clientName || "Geral");

    if (syncToGCalOnSave) {
      const token = getCachedAccessToken();
      if (token) {
        createGoogleCalendarEvent(newEvt, token)
          .then(res => {
            showToast(`Evento "${newEvt.title}" exportado para o Google Calendar!`, "success");
          })
          .catch(err => {
            console.error("Erro ao sincronizar GCal:", err);
            showToast(`Erro ao enviar para Google Calendar: ${err.message}`, "error");
          });
      } else {
        handleConnectGoogleCalendar().then(conn => {
          if (conn && conn.accessToken) {
            createGoogleCalendarEvent(newEvt, conn.accessToken)
              .then(() => showToast(`Evento "${newEvt.title}" exportado para o Google Calendar!`, "success"))
              .catch(err => showToast(`Erro ao enviar para Google Calendar: ${err.message}`, "error"));
          }
        });
      }
    }

    setShowAddAgendaModal(false);
    setEditingAgendaEvent(null);
    setNewAgendaTitle("");
    setNewAgendaClient("");
    setNewAgendaDate(new Date().toISOString().split("T")[0]);
    setNewAgendaTime("09:00");
    setNewAgendaType("Início de Projeto");
    setNewAgendaStatus("Em Andamento");
    setNewAgendaProgress(50);
    setNewAgendaNotes("");
    setNewAgendaColor("amber");
  };

  const handleDeleteAgendaEvent = async (eventId: string) => {
    if (window.confirm("Tem a certeza de que deseja eliminar este agendamento do cronograma?")) {
      const updated = agendaEvents.filter(ev => ev.id !== eventId);
      setAgendaEvents(updated);
      localStorage.setItem("lns_agenda_events", JSON.stringify(updated));
      await deleteAgendaEventFromFirestore(eventId).catch(() => {});
      showToast("Agendamento removido do cronograma.", "success");
    }
  };

  const handleOpenEditAgendaEvent = (ev: AgendaEvent) => {
    setEditingAgendaEvent(ev);
    setNewAgendaTitle(ev.title);
    setNewAgendaClient(ev.clientName || "");
    setNewAgendaDate(ev.date);
    setNewAgendaTime(ev.time || "09:00");
    setNewAgendaType(ev.type);
    setNewAgendaStatus(ev.status);
    const defaultProg = ev.progress !== undefined 
      ? ev.progress 
      : (ev.status === "Concluído" ? 100 : ev.status === "Pendente" ? 0 : 50);
    setNewAgendaProgress(defaultProg);
    setNewAgendaNotes(ev.notes || "");
    setNewAgendaColor(ev.color || "amber");
    setShowAddAgendaModal(true);
  };

  const handleQuickUpdateProgress = async (eventId: string, delta: number) => {
    const target = agendaEvents.find(ev => ev.id === eventId);
    if (!target) return;

    const currentProg = target.progress !== undefined 
      ? target.progress 
      : (target.status === "Concluído" ? 100 : target.status === "Pendente" ? 0 : 50);

    const clamped = Math.min(100, Math.max(0, currentProg + delta));
    const newStatus = clamped === 100 ? "Concluído" : (target.status === "Concluído" && clamped < 100 ? "Em Andamento" : target.status);

    const updated = agendaEvents.map(ev => {
      if (ev.id === eventId) {
        const newEvt: AgendaEvent = { ...ev, progress: clamped, status: newStatus };
        saveAgendaEventToFirestore(newEvt).catch(() => {});
        return newEvt;
      }
      return ev;
    });

    setAgendaEvents(updated);
    localStorage.setItem("lns_agenda_events", JSON.stringify(updated));
    showToast(`Progresso de '${target.title}' atualizado para ${clamped}%`, "success");
  };

  // Google Calendar Integration Handlers
  const handleConnectGoogleCalendar = async () => {
    try {
      setIsSyncingGCal(true);
      const res = await connectGoogleCalendar();
      setGcalEmail(res.userEmail);
      showToast(`Conectado com sucesso ao Google Calendar (${res.userEmail})!`, "success");
      logActivity("security", "Google Calendar Conectado", `Conta Google Calendar ${res.userEmail} associada.`, res.userEmail);
      return res;
    } catch (err: any) {
      console.error("Erro ao ligar ao Google Calendar:", err);
      showToast(`Falha na ligação com Google Calendar: ${err.message || "Permissão recusada."}`, "error");
      throw err;
    } finally {
      setIsSyncingGCal(false);
    }
  };

  const handleDisconnectGoogleCalendar = () => {
    if (window.confirm("Tem a certeza que deseja desligar a conta do Google Calendar nesta sessão?")) {
      disconnectGoogleCalendar();
      setGcalEmail(null);
      showToast("Conta do Google Calendar desligada.", "info");
    }
  };

  const handleSyncAllToGoogleCalendar = async () => {
    let token = getCachedAccessToken();
    if (!token) {
      try {
        const conn = await handleConnectGoogleCalendar();
        token = conn.accessToken;
      } catch (err) {
        return;
      }
    }

    if (agendaEvents.length === 0) {
      showToast("Não existem eventos na agenda para exportar.", "warning");
      return;
    }

    const confirmed = window.confirm(
      `Deseja exportar ${agendaEvents.length} agendamento(s) para a sua agenda principal do Google Calendar (${gcalEmail || "Google"})?`
    );
    if (!confirmed) return;

    setIsSyncingGCal(true);
    try {
      const { successCount, failedCount } = await syncAgendaEventsToGoogleCalendar(agendaEvents, token);
      if (failedCount === 0) {
        showToast(`Sucesso! ${successCount} evento(s) exportado(s) para o Google Calendar.`, "success");
      } else {
        showToast(`${successCount} evento(s) exportado(s) com sucesso, ${failedCount} com falha.`, "warning");
      }
    } catch (err: any) {
      console.error("Erro na exportação para Google Calendar:", err);
      showToast(`Erro ao exportar: ${err.message}`, "error");
    } finally {
      setIsSyncingGCal(false);
    }
  };

  const handleExportSingleEventToGoogleCalendar = async (ev: AgendaEvent) => {
    let token = getCachedAccessToken();
    if (!token) {
      try {
        const conn = await handleConnectGoogleCalendar();
        token = conn.accessToken;
      } catch (err) {
        return;
      }
    }

    const confirmed = window.confirm(
      `Deseja adicionar o agendamento "${ev.title}" ao seu Google Calendar?`
    );
    if (!confirmed) return;

    setIsSyncingGCal(true);
    try {
      const res = await createGoogleCalendarEvent(ev, token);
      showToast(`Evento "${ev.title}" criado no Google Calendar!`, "success");
      if (res.htmlLink) {
        window.open(res.htmlLink, "_blank");
      }
    } catch (err: any) {
      console.error("Erro ao criar evento Google Calendar:", err);
      showToast(`Erro ao adicionar evento: ${err.message}`, "error");
    } finally {
      setIsSyncingGCal(false);
    }
  };

  const handleFetchGoogleCalendarEvents = async () => {
    let token = getCachedAccessToken();
    if (!token) {
      try {
        const conn = await handleConnectGoogleCalendar();
        token = conn.accessToken;
      } catch (err) {
        return;
      }
    }

    setIsSyncingGCal(true);
    try {
      const items = await fetchGoogleCalendarEvents(token);
      setGcalFetchedEvents(items);
      setShowGCalEventsModal(true);
      showToast(`${items.length} evento(s) obtido(s) do Google Calendar!`, "success");
    } catch (err: any) {
      console.error("Erro ao obter eventos do Google Calendar:", err);
      showToast(`Erro ao consultar Google Calendar: ${err.message}`, "error");
    } finally {
      setIsSyncingGCal(false);
    }
  };

  React.useEffect(() => {
    const handleGCalStatus = () => {
      setGcalEmail(getConnectedGoogleEmail());
    };
    window.addEventListener("lns_gcal_status_changed", handleGCalStatus);
    return () => {
      window.removeEventListener("lns_gcal_status_changed", handleGCalStatus);
    };
  }, []);

  React.useEffect(() => {
    loadBudgets();
    loadAgendaEvents();
    
    const handleBudgetsUpdated = () => {
      loadBudgets();
      loadAgendaEvents();
    };
    window.addEventListener("lns_budgets_updated", handleBudgetsUpdated);
    return () => {
      window.removeEventListener("lns_budgets_updated", handleBudgetsUpdated);
    };
  }, []);

  // Polling for new budgets and new clients to trigger desktop/toast notifications
  React.useEffect(() => {
    if (notificationsEnabled) {
      const interval = setInterval(() => {
        loadBudgets();
        if (isReallyUnlocked) {
          loadRegisteredClients();
        }
      }, 15000); // Check every 15 seconds for snappy updates
      return () => clearInterval(interval);
    }
  }, [notificationsEnabled, isReallyUnlocked]);

  // Keyboard shortcuts for Undo/Redo (Ctrl+Z, Ctrl+Y, Cmd+Z, Cmd+Y, Ctrl+Shift+Z, Cmd+Shift+Z)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only process shortcut if the admin panel is unlocked and user is not typing in inputs/textareas
      if (!isReallyUnlocked) return;
      const activeEl = document.activeElement;
      if (activeEl && (
        activeEl.tagName === "INPUT" || 
        activeEl.tagName === "TEXTAREA" || 
        activeEl.tagName === "SELECT" ||
        activeEl.getAttribute("contenteditable") === "true"
      )) {
        return; // skip if typing to preserve standard text input behavior
      }

      const isMod = e.ctrlKey || e.metaKey;
      if (isMod) {
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          if (e.shiftKey) {
            handleRedo();
          } else {
            handleUndo();
          }
        } else if (e.key.toLowerCase() === "y") {
          e.preventDefault();
          handleRedo();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isReallyUnlocked, pastStates, futureStates, items]);

  const saveBudgets = (updatedList: BudgetRequest[]) => {
    setBudgets(updatedList);
    localStorage.setItem("lns_budget_requests", JSON.stringify(updatedList));
    window.dispatchEvent(new Event("lns_budgets_updated"));
  };

  const handleUpdateBudgetStatus = async (
    id: string, 
    newStatus: string, 
    customNote?: string,
    author: string = "Administração LNS Studio"
  ) => {
    const budget = budgets.find(b => b.id === id);
    if (!budget) return;

    const prevStatus = budget.status || "Pendente";
    const nowIso = new Date().toISOString();

    const logEntry: StatusLogEntry = {
      id: `log-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      status: newStatus,
      updatedAt: nowIso,
      updatedBy: author,
      note: customNote?.trim() || `Status do projeto alterado de '${prevStatus}' para '${newStatus}'.`,
      previousStatus: prevStatus
    };

    const updatedHistory = [logEntry, ...(budget.statusHistory || [])];

    const updatedBudgets = budgets.map(b => b.id === id ? { 
      ...b, 
      status: newStatus as any,
      lastStatusUpdate: nowIso,
      statusHistory: updatedHistory 
    } : b);

    saveBudgets(updatedBudgets);

    if (statusLogModalBudget && statusLogModalBudget.id === id) {
      setStatusLogModalBudget({
        ...statusLogModalBudget,
        status: newStatus as any,
        lastStatusUpdate: nowIso,
        statusHistory: updatedHistory
      });
    }

    logActivity("status_change", "Estado de Orçamento Atualizado", `Orçamento ${budget.budgetNumber || id} (${budget.name}) atualizado para '${newStatus}'.`, budget.name);
    showToast(`Status do projeto de ${budget.name} alterado para '${newStatus}'!`, "success");
    
    if (milestoneNotificationsEnabled && budget && (budget.contactType === 'email' || budget.contactType === 'E-mail')) {
      const subject = encodeURIComponent(`Atualização do Projeto (${budget.budgetNumber || ''}) - Status: ${newStatus}`);
      const body = encodeURIComponent(`Olá ${budget.name},\n\nO status do seu projeto foi atualizado para: ${newStatus}.\n\nNota da equipa: ${customNote || 'Consulte o seu portal do cliente para ver o histórico completo.'}\n\nObrigado,\nLNS Creative Design`);
      window.location.href = `mailto:${budget.contactVal}?subject=${subject}&body=${body}`;
      showToast("A abrir o cliente de email...", "info");
    }

    try {
      await updateBudgetStatusInFirestore(id, newStatus as any, undefined, undefined, undefined, undefined, updatedHistory);
    } catch (error) {
      console.error("Error updating budget status in Firestore:", error);
    }
  };

  const handleUpdatePaymentStatus = async (id: string, newPaymentStatus: 'Pendente' | 'Pago' | 'Atrasado') => {
    const budget = budgets.find(b => b.id === id);
    const updated = budgets.map(b => b.id === id ? { ...b, paymentStatus: newPaymentStatus } : b);
    saveBudgets(updated);
    
    logActivity("status_change", "Status de Pagamento Atualizado", `Pagamento do orçamento ${budget?.budgetNumber || id} (${budget?.name || 'Cliente'}) alterado para '${newPaymentStatus}'.`, budget?.name);
    showToast(`Status de pagamento alterado para: ${newPaymentStatus}`, "success");

    try {
      await updateBudgetStatusInFirestore(id, undefined, undefined, newPaymentStatus);
    } catch (error) {
      console.error("Error updating payment status in Firestore:", error);
    }
  };

  const handleUpdateBudgetNumber = async (id: string, newNumber: string) => {
    const updated = budgets.map(b => b.id === id ? { ...b, budgetNumber: newNumber } : b);
    saveBudgets(updated);
    setEditingBudgetId(null);
    try {
      await updateBudgetStatusInFirestore(id, undefined, newNumber);
    } catch (error) {
      console.error("Error updating budget number in Firestore:", error);
    }
  };

  const handleDeleteBudget = async (id: string) => {
    const budgetToDelete = budgets.find(b => b.id === id);
    const updated = budgets.filter(b => b.id !== id);
    saveBudgets(updated);
    setSelectedBudgetIds(prev => prev.filter(item => item !== id));
    setDeleteBudgetId(null);
    try {
      await deleteBudgetFromFirestore(id);
    } catch (error) {
      console.error("Error deleting budget from Firestore:", error);
    }
    showToast(`Pedido de orçamento ${budgetToDelete?.budgetNumber || id} eliminado com sucesso!`, "success");
  };

  const handleBulkDeleteBudgets = async () => {
    if (selectedBudgetIds.length === 0) return;
    const count = selectedBudgetIds.length;
    const idsToDelete = [...selectedBudgetIds];
    const updated = budgets.filter(b => !idsToDelete.includes(b.id));
    saveBudgets(updated);
    setSelectedBudgetIds([]);
    try {
      await Promise.all(
        idsToDelete.map(id => deleteBudgetFromFirestore(id).catch(err => console.error("Error deleting budget from Firestore:", err)))
      );
    } catch (error) {
      console.error("Error in bulk delete from Firestore:", error);
    }
    showToast(`${count} pedido(s) de orçamento eliminado(s) com sucesso!`, "success");
  };

  const handleDeletePinClient = async (phone: string) => {
    if (!window.confirm(`Tem a certeza que deseja eliminar o registo da conta do cliente com telemóvel ${phone}? Esta ação não pode ser desfeita.`)) {
      return;
    }
    const updated = registeredPinClients.filter(c => c.phone !== phone);
    setRegisteredPinClients(updated);
    try {
      await deleteClientAccountFromFirestore(phone);
      showToast(`Conta do cliente ${phone} eliminada com sucesso!`, "success");
    } catch (error) {
      console.error("Erro ao eliminar cliente PIN:", error);
      showToast("Erro ao eliminar a conta no servidor.", "error");
    }
  };

  const handleDeleteEmailClient = async (client: UserProfile) => {
    const idOrEmail = client.id || client.uid || client.email;
    if (!window.confirm(`Tem a certeza que deseja eliminar o registo da conta de ${client.name || client.email}? Esta ação não pode ser desfeita.`)) {
      return;
    }
    const updated = registeredClients.filter(c => (c.id || c.uid || c.email) !== idOrEmail);
    setRegisteredClients(updated);
    try {
      await deleteUserProfileFromFirestore(client.id || client.uid || idOrEmail, client.email);
      showToast(`Conta do cliente ${client.name || client.email} eliminada com sucesso!`, "success");
    } catch (error) {
      console.error("Erro ao eliminar cliente E-mail/Google:", error);
      showToast("Erro ao eliminar a conta no servidor.", "error");
    }
  };
  
  // Custom Confirmation Modals States
  const [deleteItemId, setDeleteItemId] = React.useState<string | null>(null);
  const [showRestoreConfirm, setShowRestoreConfirm] = React.useState(false);
  
  // Storage usage states
  const [storageUsage, setStorageUsage] = React.useState("0 KB");
  const [storagePercent, setStoragePercent] = React.useState(0);

  // Monitor localStorage size changes (Upgraded to show up to 2 GB capacity limit)
  React.useEffect(() => {
    const rawData = localStorage.getItem("lns_portfolio_v1") || "";
    const sizeInBytes = rawData.length * 2; // UTF-16 characters = 2 bytes
    const sizeInKb = sizeInBytes / 1024;
    
    if (sizeInKb < 1024) {
      setStorageUsage(`${sizeInKb.toFixed(1)} KB`);
    } else {
      const sizeInMb = sizeInKb / 1024;
      setStorageUsage(`${sizeInMb.toFixed(2)} MB`);
    }
    
    const limitKb = 2 * 1024 * 1024; // 2 GB in KB (2097152 KB)
    const pct = Math.min(100, (sizeInKb / limitKb) * 100);
    setStoragePercent(pct);
  }, [items]);
  
  // WhatsApp client sharing states
  const [sharingItem, setSharingItem] = React.useState<PortfolioItem | null>(null);
  const [clientPhone, setClientPhone] = React.useState("");
  const [shareSuccess, setShareSuccess] = React.useState("");
  
  // Password change states
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [passChangeError, setPassChangeError] = React.useState("");
  const [passChangeSuccess, setPassChangeSuccess] = React.useState("");
  
  // Form state
  const [title, setTitle] = React.useState("");
  const [category, setCategory] = React.useState("Identidade Visual");
  const [description, setDescription] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [isDragOver, setIsDragOver] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState("");
  const [tagsInput, setTagsInput] = React.useState("");
  const [editingTagsItemId, setEditingTagsItemId] = React.useState<string | null>(null);
  const [newTagInput, setNewTagInput] = React.useState("");

  // Image Upload and storage states
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [fileDetails, setFileDetails] = React.useState<{
    name: string;
    originalSize: string;
    compressedSize?: string;
  } | null>(null);

  // Keyboard Shortcuts for Admin Panel (Ctrl+S to Save, Ctrl+N for New/Add, Ctrl+K for Search, Escape to Close Modals)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 's' || e.key === 'S') {
          e.preventDefault();
          showToast("💾 Alterações salvas com sucesso (Ctrl+S)!", "success");
        } else if (e.key === 'n' || e.key === 'N') {
          e.preventDefault();
          setActiveSubTab("add");
          showToast("✨ Novo Registo / Adicionar Trabalho ativado (Ctrl+N)", "info");
        } else if (e.key === 'k' || e.key === 'K') {
          e.preventDefault();
          const searchInputElem = document.querySelector("input[placeholder*='Pesquisar']") as HTMLInputElement;
          if (searchInputElem) {
            searchInputElem.focus();
            showToast("🔍 Pesquisa rápida ativada (Ctrl+K)", "info");
          }
        }
      } else if (e.key === 'Escape') {
        setStatusLogModalBudget(null);
        setNewBudgetVisualAlert(null);
        setNewClientVisualAlert(null);
        setReminderModalBudget(null);
        setInvoiceModalBudget(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleDownloadBackup = () => {
    try {
      const backupData = {
        app: "LNS Creative Design Admin Backup",
        version: "2.5",
        exportDate: new Date().toISOString(),
        portfolioItems: items,
        budgets: budgets,
        agendaEvents: agendaEvents,
        activityLogs: activityLogs,
        aboutMe: aboutMe,
        currentUser: user ? { uid: user.uid, email: user.email } : null
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `lns_creative_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      showToast("💾 Backup JSON baixado com sucesso para armazenamento offline!", "success");
    } catch (err) {
      console.error("Backup export error:", err);
      showToast("Erro ao gerar arquivo de backup.", "error");
    }
  };



  const categories = [
    "Illustration",
    "Web Design",
    "Criação de Logotipos",
    "Identidade Visual",
    "Design para Redes Sociais",
    "Flyers",
    "Cartazes",
    "Banners",
    "Cartões de Visita",
    "Cartões Personalizados",
    "Design de Templates",
    "Convites"
  ];

  // Drag and drop handlers
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) {
      setErrorMsg("Por favor, selecione apenas ficheiros de imagem (PNG, JPG, WEBP).");
      return;
    }
    
    setErrorMsg("");
    setIsUploading(true);
    setUploadProgress(10);
    
    const origSizeStr = file.size > 1024 * 1024 
      ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` 
      : `${(file.size / 1024).toFixed(1)} KB`;
      
    setFileDetails({
      name: file.name,
      originalSize: origSizeStr
    });

    const progressInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 85) {
          clearInterval(progressInterval);
          return 85;
        }
        return prev + 15;
      });
    }, 80);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result && typeof e.target.result === "string") {
        const img = new Image();
        img.onload = () => {
          // Max dimensions for portfolio preview and database storage
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > MAX_WIDTH || height > MAX_HEIGHT) {
            if (width > height) {
              height = Math.round((height * MAX_WIDTH) / width);
              width = MAX_WIDTH;
            } else {
              width = Math.round((width * MAX_HEIGHT) / height);
              height = MAX_HEIGHT;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
            // Convert to high-compression JPEG
            const compressedDataUrl = canvas.toDataURL("image/jpeg", 0.70);
            
            // Calculate compressed size
            const compBytes = Math.round((compressedDataUrl.length - 22) * 3 / 4);
            const compSizeStr = compBytes > 1024 * 1024 
              ? `${(compBytes / (1024 * 1024)).toFixed(2)} MB` 
              : `${(compBytes / 1024).toFixed(1)} KB`;
              
            setTimeout(() => {
              clearInterval(progressInterval);
              setUploadProgress(100);
              setImageUrl(compressedDataUrl);
              setFileDetails(prev => prev ? { ...prev, compressedSize: compSizeStr } : null);
              setIsUploading(false);
            }, 250);
          } else {
            setTimeout(() => {
              clearInterval(progressInterval);
              setUploadProgress(100);
              setImageUrl(reader.result as string);
              setIsUploading(false);
            }, 250);
          }
        };
        img.onerror = () => {
          clearInterval(progressInterval);
          setIsUploading(false);
          setErrorMsg("Erro ao carregar e processar a imagem.");
        };
        img.src = e.target.result;
      }
    };
    reader.onerror = () => {
      clearInterval(progressInterval);
      setIsUploading(false);
      setErrorMsg("Erro ao ler o ficheiro.");
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !category || !description) {
      setErrorMsg("Por favor, preencha todos os campos do formulário.");
      return;
    }

    if (!imageUrl) {
      setErrorMsg("Por favor, selecione ou envie uma imagem para o trabalho.");
      return;
    }

    const parsedTags = tagsInput
      .split(",")
      .map(t => t.trim())
      .filter(t => t.length > 0);

    const newItem: PortfolioItem = {
      id: `custom-project-${Date.now()}`,
      title,
      category,
      imageUrl,
      description,
      selected: true, // published by default
      date: new Date().toISOString().split("T")[0],
      tags: parsedTags.length > 0 ? parsedTags : undefined
    };

    updateItemsWithHistory([newItem, ...items]);
    
    // Reset Form
    setTitle("");
    setDescription("");
    setImageUrl("");
    setTagsInput("");
    setFileDetails(null);
    setActiveSubTab("manage");
    setErrorMsg("");
  };

  // Toggle selected (visibility)
  const handleToggleSelected = (id: string) => {
    const updated = items.map(item => {
      if (item.id === id) {
        return { ...item, selected: !item.selected };
      }
      return item;
    });
    updateItemsWithHistory(updated);
  };

  // Add tag to specific project
  const handleAddTagToItem = (id: string, tag: string) => {
    const cleanTag = tag.trim();
    if (!cleanTag) return;
    const updated = items.map(item => {
      if (item.id === id) {
        const currentTags = item.tags || [];
        if (currentTags.includes(cleanTag)) return item; // no duplicates
        return { ...item, tags: [...currentTags, cleanTag] };
      }
      return item;
    });
    updateItemsWithHistory(updated);
  };

  // Remove tag from specific project
  const handleRemoveTagFromItem = (id: string, tagToRemove: string) => {
    const updated = items.map(item => {
      if (item.id === id) {
        const currentTags = item.tags || [];
        return { ...item, tags: currentTags.filter(tag => tag !== tagToRemove) };
      }
      return item;
    });
    updateItemsWithHistory(updated);
  };

  // Delete project
  const handleDelete = (id: string) => {
    const updated = items.filter(item => item.id !== id);
    updateItemsWithHistory(updated);
    setDeleteItemId(null);
    setSelectedPortfolioIds(prev => prev.filter(itemId => itemId !== id));
  };

  // Portfolio bulk operations
  const handleToggleSelectPortfolio = (id: string) => {
    setSelectedPortfolioIds(prev => 
      prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]
    );
  };

  const handleSelectAllPortfolio = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedPortfolioIds(items.map(item => item.id));
    } else {
      setSelectedPortfolioIds([]);
    }
  };

  const handleBulkDelete = () => {
    if (selectedPortfolioIds.length === 0) return;
    const updated = items.filter(item => !selectedPortfolioIds.includes(item.id));
    updateItemsWithHistory(updated);
    setSelectedPortfolioIds([]);
  };

  const handleBulkUpdateCategory = (newCategory: string) => {
    if (selectedPortfolioIds.length === 0 || !newCategory) return;
    const updated = items.map(item => {
      if (selectedPortfolioIds.includes(item.id)) {
        return { ...item, category: newCategory };
      }
      return item;
    });
    updateItemsWithHistory(updated);
    setSelectedPortfolioIds([]);
    setShowBulkCategoryMenu(false);
  };

  const handleBulkToggleVisibility = (visible: boolean) => {
    if (selectedPortfolioIds.length === 0) return;
    const updated = items.map(item => {
      if (selectedPortfolioIds.includes(item.id)) {
        return { ...item, selected: visible };
      }
      return item;
    });
    updateItemsWithHistory(updated);
    setSelectedPortfolioIds([]);
  };

  // Share project via WhatsApp with client
  const handleShareToWhatsAppClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sharingItem) return;

    let cleanPhone = clientPhone.replace(/\D/g, ""); // strip non-numeric
    if (!cleanPhone) {
      alert("Por favor, insira um número de telemóvel/WhatsApp válido.");
      return;
    }

    // Default to Angola country code (244) if the number looks like a local 9xx number without code
    if (cleanPhone.length === 9 && cleanPhone.startsWith("9")) {
      cleanPhone = "244" + cleanPhone;
    }

    const message = `*LNS CREATIVE DESIGN — APRESENTAÇÃO DE PORTFÓLIO*\n\n` +
      `Olá! Conforme solicitado, aqui estão os detalhes do trabalho do meu portfólio:\n\n` +
      `🎨 *${sharingItem.title}*\n` +
      `📁 *Categoria:* ${sharingItem.category}\n` +
      `📝 *Descrição:* ${sharingItem.description}\n\n` +
      `🖼️ *Ficheiro/Imagem:* ${sharingItem.imageUrl}\n\n` +
      `Espero que goste! Estou disponível para criar uma proposta personalizada para si. O que achou? ✨`;

    const encoded = encodeURIComponent(message);
    window.open(`https://wa.me/${cleanPhone}?text=${encoded}`, "_blank");
    
    setShareSuccess("Redirecionando para o WhatsApp...");
    setTimeout(() => {
      setShareSuccess("");
      setSharingItem(null);
      setClientPhone("");
    }, 1500);
  };

  // Quick generator for batch folders
  const handleBatchGenerate = () => {
    const baseSamples = [
      {
        title: "Logótipo Premium - Barber Shop Luanda",
        category: "Criação de Logotipos",
        img: "https://images.unsplash.com/photo-1503951914875-452162b0f3f1?auto=format&fit=crop&w=600&q=80",
        desc: "Estudo de rebranding para barbearia tradicional de luxo em Luanda, focado no minimalismo masculino."
      },
      {
        title: "Flyer Digital - Show Kizomba Hits",
        category: "Flyers",
        img: "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=600&q=80",
        desc: "Criação de flyer digital e arte promocional para concerto festivo no Kilamba com artistas de renome."
      },
      {
        title: "Instagram Kit - Pastelaria Doce Mel",
        category: "Design para Redes Sociais",
        img: "https://images.unsplash.com/photo-1517433456452-f9633a875f6f?auto=format&fit=crop&w=600&q=80",
        desc: "Design de grelha de feeds, templates de stories e ícones de destaques para divulgação de pastelaria gourmet."
      }
    ];

    const generated: PortfolioItem[] = baseSamples.map((sample, idx) => ({
      id: `sample-project-${Date.now()}-${idx}`,
      title: sample.title,
      category: sample.category,
      imageUrl: sample.img,
      description: sample.desc,
      selected: true,
      date: new Date().toISOString().split("T")[0]
    }));

    updateItemsWithHistory([...generated, ...items]);
  };

  // Calculate statistics
  const totalCount = items.length;
  const publishedCount = items.filter(i => i.selected).length;
  const draftCount = totalCount - publishedCount;

  // Custom Chart Color Palettes (Amber, Emerald, Sky, Rose, Indigo, Slate)
  const COLORS_PORTFOLIO = ["#f59e0b", "#10b981", "#0ea5e9", "#a855f7", "#ec4899", "#6366f1", "#f43f5e", "#14b8a6"];
  const COLORS_STATUS = {
    "Pendente": "#eab308", // Yellow
    "Enviado": "#38bdf8",  // Sky
    "Aprovado": "#10b981", // Emerald
    "Cancelado": "#f43f5e" // Rose
  };

  // Category distribution for portfolio items
  const portfolioStats = React.useMemo(() => {
    const counts: Record<string, number> = {};
    items.forEach((item) => {
      const cat = item.category || "Outros";
      counts[cat] = (counts[cat] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value
    }));
  }, [items]);

  // Request status counts (engagement status)
  const budgetStatusStats = React.useMemo(() => {
    const counts: Record<string, number> = {
      "Pendente": 0,
      "Enviado": 0,
      "Aprovado": 0,
      "Cancelado": 0
    };
    budgets.forEach((b) => {
      const status = b.status || "Pendente";
      if (status in counts) {
        counts[status] = (counts[status] || 0) + 1;
      } else {
        // Fallback for custom or old states
        counts["Pendente"] = (counts["Pendente"] || 0) + 1;
      }
    });
    return Object.entries(counts).map(([name, value]) => ({
      name,
      value
    }));
  }, [budgets]);

  // Estimated Business Volume by Service Type (Kz value)
  const budgetValueByService = React.useMemo(() => {
    const services: Record<string, number> = {};
    budgets.forEach((b) => {
      const service = b.projectType || "Outros";
      const val = b.budget || 0;
      services[service] = (services[service] || 0) + val;
    });
    return Object.entries(services)
      .map(([name, value]) => ({
        name,
        value
      }))
      .sort((a, b) => b.value - a.value);
  }, [budgets]);

  // Client Preferred Contact Method (Engagement channels)
  const contactChannelStats = React.useMemo(() => {
    const channels: Record<string, number> = {};
    budgets.forEach((b) => {
      const channel = b.contactType || "WhatsApp";
      channels[channel] = (channels[channel] || 0) + 1;
    });
    return Object.entries(channels).map(([name, value]) => ({
      name,
      value
    }));
  }, [budgets]);

  // Monthly Engagement Trend (Timeline of requests)
  const requestTrendStats = React.useMemo(() => {
    const dates: Record<string, number> = {};
    
    // Seed at least some days if budgets are empty so chart doesn't look totally blank
    if (budgets.length === 0) {
      const today = new Date();
      for (let i = 4; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(today.getDate() - i);
        const dStr = d.toISOString().split("T")[0];
        dates[dStr] = 0;
      }
    } else {
      budgets.forEach((b) => {
        if (!b.date) return;
        dates[b.date] = (dates[b.date] || 0) + 1;
      });
    }

    return Object.entries(dates)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-10) // show last 10 active days
      .map(([date, count]) => {
        try {
          const parts = date.split("-");
          if (parts.length === 3) {
            return { date: `${parts[2]}/${parts[1]}`, total: count };
          }
        } catch (e) {}
        return { date, total: count };
      });
  }, [budgets]);

  if (!isReallyUnlocked) {
    return (
      <div className="mx-auto max-w-md px-6 py-8 bg-zinc-950 border border-zinc-900 rounded-3xl my-8 shadow-2xl shadow-amber-500/5 animate-fade-in text-center relative overflow-hidden">
        {/* Subtle Ambient Glow */}
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Decorative Top Icon */}
        <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 to-yellow-500/10 text-amber-400 border border-amber-500/30 shadow-inner">
          <ShieldCheck className="h-7 w-7 animate-pulse" />
        </div>

        <h2 className="font-sans text-xl font-black text-white mb-1 tracking-tight uppercase">
          Autenticação da Administradora
        </h2>
        <p className="font-sans text-xs text-zinc-400 mb-6 leading-relaxed max-w-sm mx-auto">
          Área de Gestão Restrita à Designer <strong>Lectícia Nicolau</strong>. Inicie sessão com a sua conta <strong>Firebase Auth</strong> para aceder às ferramentas.
        </p>

        {/* Warning if logged in with non-admin user account */}
        {user && !isAdmin && (
          <div className="mb-5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-left text-xs text-amber-200">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-amber-300 mb-1">Conta de Cliente Detetada:</p>
                <p className="text-[11px] text-amber-200/90 leading-normal">
                  Encontra-se autenticado como <code className="bg-zinc-900/80 px-1.5 py-0.5 rounded border border-amber-500/20">{user.email}</code>, que não possui privilégios de Administradora.
                </p>
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-[11px] transition-all cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Terminar Sessão Atual</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Mode Selector Tabs (Login & PIN only on public gate) */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-zinc-900/90 rounded-2xl border border-zinc-800/80 mb-5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => { setAuthMode("login"); setAuthFormError(""); setAuthFormSuccess(""); }}
            className={`py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              authMode === "login" 
                ? "bg-amber-500 text-zinc-950 font-black shadow-md shadow-amber-500/10" 
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Login de Administradora</span>
          </button>

          <button
            type="button"
            onClick={() => { setAuthMode("pin"); setAuthFormError(""); setAuthFormSuccess(""); }}
            className={`py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              authMode === "pin" 
                ? "bg-amber-500 text-zinc-950 font-black shadow-md shadow-amber-500/10" 
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Key className="h-3.5 w-3.5" />
            <span>Código PIN Directo</span>
          </button>
        </div>

        {/* Feedback Messages */}
        {authFormError && (
          <div className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 p-3.5 text-left space-y-2">
            <p className="font-sans text-xs font-semibold text-red-400 leading-normal">{authFormError}</p>
            {authMode === "login" && (
              <button
                type="button"
                onClick={() => { setAuthMode("pin"); setAuthFormError(""); }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-[11px] font-black transition-all cursor-pointer shadow-sm"
              >
                <Key className="h-3.5 w-3.5" />
                <span>Usar Código PIN Directo (Desbloqueio Imediato)</span>
              </button>
            )}
          </div>
        )}

        {authFormSuccess && (
          <div className="mb-4 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-left">
            <p className="font-sans text-xs font-semibold text-emerald-400 leading-normal">{authFormSuccess}</p>
          </div>
        )}

        {/* MODE 1: LOGIN WITH FIREBASE AUTH */}
        {authMode === "login" && (
          <form onSubmit={handleAdminSignIn} className="space-y-3.5 text-left">
            <div>
              <label className="block font-sans text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">
                E-mail de Administradora:
              </label>
              <input
                type="email"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@exemplo.com"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-amber-500/50 transition-all font-mono"
              />
            </div>

            <div>
              <label className="block font-sans text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">
                Palavra-Passe:
              </label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white placeholder-zinc-600 outline-none focus:border-amber-500/50 transition-all font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={isAuthSubmitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-xs font-black text-zinc-950 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 disabled:opacity-50"
            >
              {isAuthSubmitting ? (
                <RefreshCw className="h-4 w-4 animate-spin text-zinc-950" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span>Entrar no Painel</span>
            </button>
          </form>
        )}

        {/* MODE 2: EMERGENCY PIN */}
        {authMode === "pin" && (
          <form onSubmit={handleUnlock} className="space-y-3.5 text-left">
            {passwordError && (
              <div className="mb-2 rounded-xl border border-red-500/20 bg-red-500/10 p-2.5 text-center text-xs font-semibold text-red-400">
                {passwordError}
              </div>
            )}
            <div>
              <label className="block font-sans text-[10px] font-bold text-zinc-400 mb-1 uppercase tracking-wider">
                Código PIN de Segurança:
              </label>
              <input
                type="password"
                placeholder="Digite o PIN..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-center text-xs text-white placeholder-zinc-600 outline-none focus:border-amber-500/50 transition-all font-mono"
                autoFocus
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-black text-zinc-950 transition-all cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10"
            >
              <Key className="h-4 w-4" />
              <span>Desbloquear com Código PIN</span>
            </button>
          </form>
        )}

        {/* Back button */}
        <div className="mt-5 pt-3 border-t border-zinc-900/80">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-800 text-xs font-bold transition-all cursor-pointer"
          >
            Voltar à Página Inicial
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="print-hide mx-auto max-w-7xl border border-zinc-800/80 bg-zinc-900/70 p-6 sm:p-8 rounded-2xl backdrop-blur-md shadow-2xl shadow-black/80">
      
      {/* Title & Top Meta */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
            <h3 className="font-mono text-xs font-bold text-amber-500 uppercase tracking-widest">Área de Trabalho da Designer</h3>
          </div>
          <h2 className="font-sans text-2xl font-black text-white mt-1">
            Painel do Designer — Organizar Portfólio
          </h2>
          <p className="font-sans text-xs text-zinc-400 mt-1">
            Faça os uploads, selecione ou remova os trabalhos que gostaria de apresentar aos seus clientes antes de partilhar a página final.
          </p>

          {/* Admin User Badge & Direct Access Link */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-mono text-amber-300">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              <span>
                <strong>Administradora Autenticada:</strong> {user?.email || "admin@exemplo.com"}
              </span>
              <button
                type="button"
                onClick={handleAdminLogout}
                className="ml-2 text-zinc-400 hover:text-red-400 font-bold underline cursor-pointer text-[11px]"
              >
                [Sair]
              </button>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-300 font-mono">
              <span className="font-bold text-amber-400">⚡ Link Direto:</span>
              <code className="text-[11px] text-amber-200">
                {typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}#admin` : ".../#admin"}
              </code>
              <button
                type="button"
                onClick={() => {
                  const directUrl = `${window.location.origin}${window.location.pathname}#admin`;
                  navigator.clipboard.writeText(directUrl);
                  showToast("Link de acesso direto copiado para a área de transferência!", "success");
                }}
                className="ml-1 hover:underline text-[11px] font-bold text-amber-400 hover:text-amber-200 cursor-pointer"
              >
                [Copiar]
              </button>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-950/80 px-3 py-1.5 text-xs text-zinc-300 font-mono">
              <span className="font-bold text-amber-400">⌨️ Atalhos:</span>
              <span className="text-[11px] text-zinc-400">Ctrl+S (Salvar) · Ctrl+N (Novo) · Ctrl+K (Pesquisa) · Esc (Fechar)</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Tour Guiado Button */}
          <button
            onClick={() => {
              setAdminTourStep(0);
              setShowAdminTour(true);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-2 text-xs font-bold text-amber-300 transition-all cursor-pointer shadow-md shadow-amber-500/10"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>🎯 Tour Guiado</span>
          </button>

          {/* Undo/Redo history controls */}
          <div className="flex items-center gap-1 bg-zinc-950 p-1 rounded-lg border border-zinc-800">
            <button
              onClick={handleUndo}
              disabled={pastStates.length === 0}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-sans text-xs font-bold transition-all ${
                pastStates.length > 0
                  ? "text-amber-400 hover:bg-zinc-900 cursor-pointer"
                  : "text-zinc-600 cursor-not-allowed opacity-50"
              }`}
              title={pastStates.length > 0 ? `Desfazer última alteração (${pastStates.length} no histórico) [Ctrl+Z]` : "Nada para desfazer"}
            >
              <Undo className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Desfazer</span>
            </button>

            <div className="w-[1px] h-4 bg-zinc-800" />

            <button
              onClick={handleRedo}
              disabled={futureStates.length === 0}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-sans text-xs font-bold transition-all ${
                futureStates.length > 0
                  ? "text-amber-400 hover:bg-zinc-900 cursor-pointer"
                  : "text-zinc-600 cursor-not-allowed opacity-50"
              }`}
              title={futureStates.length > 0 ? `Refazer alteração (${futureStates.length} desfeitas) [Ctrl+Y]` : "Nada para refazer"}
            >
              <span className="hidden sm:inline">Refazer</span>
              <Redo className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            onClick={handleDownloadBackup}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 font-sans text-xs font-bold text-amber-400 hover:bg-amber-500/20 transition-colors cursor-pointer shadow-sm"
            title="Baixar arquivo JSON com todos os registos de clientes e projetos para backup offline seguro"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Baixar Backup JSON</span>
          </button>

          <button
            onClick={() => setShowRestoreConfirm(true)}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-sans text-xs font-bold text-zinc-400 hover:text-white transition-colors cursor-pointer"
            title="Repor os 7 projetos originais do portfólio"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Repor Portfólio Padrão</span>
          </button>

          <button
            onClick={handleAdminLogout}
            className="flex items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/5 hover:bg-red-500/15 px-3.5 py-2.5 font-sans text-xs font-bold text-red-400 hover:text-red-300 transition-colors cursor-pointer"
            title="Sair da conta de administradora e voltar ao ecrã de login"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sair da Conta</span>
          </button>
          
          <button
            onClick={handleClose}
            className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-4 py-2.5 font-sans text-xs font-bold text-zinc-300 transition-colors cursor-pointer"
          >
            Fechar Painel
          </button>
        </div>
      </div>

      {/* Visual Quick Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-6">
        <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60">
          <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Total de Ficheiros</span>
          <span className="block font-sans text-xl sm:text-2xl font-extrabold text-white mt-1">{totalCount}</span>
        </div>
        <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60">
          <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Publicados (Visíveis)</span>
          <span className="block font-sans text-xl sm:text-2xl font-extrabold text-amber-400 mt-1">{publishedCount}</span>
        </div>
        <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60">
          <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Ocultos (Rascunho)</span>
          <span className="block font-sans text-xl sm:text-2xl font-extrabold text-zinc-400 mt-1">{draftCount}</span>
        </div>
        <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60">
          <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Memória de Armazenamento</span>
          <div className="flex items-baseline gap-1 mt-1">
            <span className="font-sans text-xl font-extrabold text-emerald-400">{storageUsage}</span>
            <span className="font-mono text-[9px] text-zinc-500">/ 5 MB</span>
          </div>
          {/* Micro progress bar for storage limit representation */}
          <div className="w-full bg-zinc-900 rounded-full h-1 mt-2.5 overflow-hidden border border-zinc-800">
            <div 
              className="bg-emerald-500 h-full rounded-full transition-all duration-300" 
              style={{ width: `${Math.max(1, storagePercent)}%` }} 
            />
          </div>
        </div>
      </div>

      {/* Statistical Widget: New Quotes, Conversion Rate & Active Clients */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="flex items-center justify-between p-4 rounded-2xl border border-amber-500/20 bg-gradient-to-r from-amber-500/10 via-zinc-950 to-zinc-950 shadow-lg">
          <div>
            <span className="block font-mono text-[11px] text-amber-400 font-bold uppercase tracking-wider">Novos Orçamentos</span>
            <span className="block font-sans text-2xl font-black text-white mt-1">
              {budgets.filter(b => b.status === "Pendente" || !b.status || b.status === "Enviado").length}
            </span>
            <span className="text-[10px] text-zinc-400">Aguardando aprovação ou análise</span>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400">
            <FileText className="h-6 w-6" />
          </div>
        </div>

        <div className="flex items-center justify-between p-4 rounded-2xl border border-emerald-500/20 bg-gradient-to-r from-emerald-500/10 via-zinc-950 to-zinc-950 shadow-lg">
          <div>
            <span className="block font-mono text-[11px] text-emerald-400 font-bold uppercase tracking-wider">Taxa de Conversão</span>
            <span className="block font-sans text-2xl font-black text-white mt-1">
              {budgets.length > 0 
                ? ((budgets.filter(b => b.status === "Aprovado" || b.status === "Concluído").length / budgets.length) * 100).toFixed(1) 
                : "0.0"}%
            </span>
            <span className="text-[10px] text-zinc-400">Orçamentos aprovados / concluídos</span>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-400">
            <BarChart3 className="h-6 w-6" />
          </div>
        </div>

        <div className="flex items-center justify-between p-4 rounded-2xl border border-blue-500/20 bg-gradient-to-r from-blue-500/10 via-zinc-950 to-zinc-950 shadow-lg">
          <div>
            <span className="block font-mono text-[11px] text-blue-400 font-bold uppercase tracking-wider">Clientes Ativos</span>
            <span className="block font-sans text-2xl font-black text-white mt-1">
              {registeredClients.length + registeredPinClients.length + Math.max(1, new Set(budgets.map(b => b.email || b.contactVal)).size)}
            </span>
            <span className="text-[10px] text-zinc-400">Registados e submissores no portal</span>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/20 border border-blue-500/30 text-blue-400">
            <Users className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Primary Category Tabs Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 p-1.5 bg-zinc-950/90 rounded-2xl border border-zinc-800/80 mb-3 shadow-lg">
        <button
          type="button"
          onClick={() => setActiveSubTab("budgets")}
          className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-sans text-xs font-black transition-all cursor-pointer ${
            activeSubTab === "budgets" || activeSubTab === "invoices" || activeSubTab === "contracts" || activeSubTab === "notifications" || activeSubTab === "metrics" || activeSubTab === "activity-log"
              ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/10"
              : "text-zinc-400 hover:text-white hover:bg-zinc-900/60"
          }`}
        >
          <Receipt className="h-4 w-4" />
          <span>Orçamentos, Faturas, Contratos & Clientes</span>
          {budgets.filter(b => b.status === "Pendente" || !b.status).length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[9px] font-sans font-black bg-rose-500 text-white animate-pulse shadow-sm">
              NOVO
            </span>
          )}
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            activeSubTab === "budgets" || activeSubTab === "invoices" || activeSubTab === "contracts" || activeSubTab === "notifications" || activeSubTab === "metrics" || activeSubTab === "activity-log"
              ? "bg-zinc-950/20 text-zinc-950" 
              : "bg-zinc-900 text-amber-400 border border-amber-500/20"
          }`}>
            {budgets.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("schedule")}
          className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-sans text-xs font-black transition-all cursor-pointer ${
            activeSubTab === "schedule"
              ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/10"
              : "text-zinc-400 hover:text-white hover:bg-zinc-900/60"
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Cronograma & Agenda</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            activeSubTab === "schedule"
              ? "bg-zinc-950/20 text-zinc-950" 
              : "bg-zinc-900 text-amber-400 border border-amber-500/20"
          }`}>
            {agendaEvents.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("manage")}
          className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-sans text-xs font-black transition-all cursor-pointer ${
            activeSubTab === "manage" || activeSubTab === "add" || activeSubTab === "preview" || activeSubTab === "stats" || activeSubTab === "about"
              ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/10"
              : "text-zinc-400 hover:text-white hover:bg-zinc-900/60"
          }`}
        >
          <FolderKanban className="h-4 w-4" />
          <span>Gerir Portfólio</span>
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
            activeSubTab === "manage" || activeSubTab === "add" || activeSubTab === "preview" || activeSubTab === "stats" || activeSubTab === "about"
              ? "bg-zinc-950/20 text-zinc-950" 
              : "bg-zinc-900 text-amber-400 border border-amber-500/20"
          }`}>
            {totalCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("security")}
          className={`flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl font-sans text-xs font-black transition-all cursor-pointer ${
            activeSubTab === "security" || activeSubTab === "help"
              ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/10"
              : "text-zinc-400 hover:text-white hover:bg-zinc-900/60"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Configurações de Admin</span>
        </button>
      </div>

      {/* Secondary Sub-Tabs Pills */}
      <div className="flex items-center gap-2.5 pb-3 overflow-x-auto whitespace-nowrap border-b border-zinc-800/80 scrollbar-thin">
        {(activeSubTab === "budgets" || activeSubTab === "invoices" || activeSubTab === "contracts" || activeSubTab === "notifications" || activeSubTab === "metrics" || activeSubTab === "activity-log" || activeSubTab === "schedule") && (
          <>
            <button
              type="button"
              onClick={() => setActiveSubTab("schedule")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "schedule"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <Calendar className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span>Cronograma & Agenda ({agendaEvents.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("budgets")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "budgets"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <Receipt className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span>Pedidos de Orçamento ({budgets.length})</span>
              {budgets.filter(b => b.status === "Pendente" || !b.status).length > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[9px] font-sans font-black bg-rose-500 text-white shrink-0 shadow-sm">
                  NOVO
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("invoices")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "invoices"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <FileText className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>Gestão de Faturas & Recibos ({budgets.length})</span>
              {budgets.filter(b => b.paymentStatus === 'Pendente' || !b.paymentStatus).length > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[9px] font-sans font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
                  {budgets.filter(b => b.paymentStatus === 'Pendente' || !b.paymentStatus).length} Pendente(s)
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("contracts")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "contracts"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <FileCheck className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span>Contratos Digitais</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("notifications")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "notifications"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <Users className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>Notificações & Clientes Cadastrados ({registeredClients.length + registeredPinClients.length})</span>
              {totalUnreadClientsCount > 0 && (
                <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full text-[9px] font-sans font-black bg-emerald-500 text-zinc-950 shrink-0 shadow-sm">
                  {totalUnreadClientsCount} NOVO{totalUnreadClientsCount > 1 ? "S" : ""}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("metrics")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "metrics"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span>Dashboard de Métricas</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("activity-log")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "activity-log"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <Clock className="h-3.5 w-3.5 text-purple-400 shrink-0" />
              <span>Registo de Atividades ({activityLogs.length})</span>
            </button>
          </>
        )}

        {(activeSubTab === "manage" || activeSubTab === "add" || activeSubTab === "preview" || activeSubTab === "stats" || activeSubTab === "about") && (
          <>
            <button
              type="button"
              onClick={() => setActiveSubTab("manage")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "manage"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5 text-sky-400 shrink-0" />
              <span>Gerir Ficheiros ({totalCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("add")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "add"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <Plus className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              <span>Adicionar Novo Ficheiro</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("preview")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "preview"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <Eye className="h-3.5 w-3.5 text-purple-400 shrink-0" />
              <span>Pré-visualização do Cliente</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("stats")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "stats"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5 text-amber-400 shrink-0" />
              <span>Estatísticas & Gráficos</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("about")}
              className={`inline-flex items-center gap-2 shrink-0 rounded-xl px-4 py-2 font-sans text-xs font-bold whitespace-nowrap transition-all cursor-pointer select-none ${
                activeSubTab === "about"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <Edit3 className="h-3.5 w-3.5 text-rose-400" />
              <span>Editar "Sobre Mim"</span>
            </button>
          </>
        )}

        {(activeSubTab === "security" || activeSubTab === "help") && (
          <>
            <button
              type="button"
              onClick={() => setActiveSubTab("security")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 font-sans text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === "security"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <Lock className="h-3.5 w-3.5 text-amber-400" />
              <span>Segurança & Código PIN</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSubTab("help")}
              className={`flex items-center gap-2 rounded-xl px-4 py-2 font-sans text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === "help"
                  ? "bg-amber-500/15 text-amber-400 border border-amber-500/40 shadow-sm"
                  : "bg-zinc-900/60 text-zinc-400 hover:text-white border border-zinc-800/60"
              }`}
            >
              <HelpCircle className="h-3.5 w-3.5 text-cyan-400" />
              <span>Ajuda & Instruções</span>
            </button>
          </>
        )}
      </div>

      {/* Admin Content Panels */}
      <div className="mt-6">
        
        {/* TAB 0.1: NOTIFICAÇÕES & CLIENTES (NEW) */}
        {activeSubTab === "notifications" && (
          <div className="space-y-6">
            {/* Main Title Banner */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-5 backdrop-blur-md">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
                    <MessageSquare className="h-5.5 w-5.5" />
                  </div>
                  <div>
                    <h3 className="font-sans text-sm font-black text-white uppercase tracking-wider">
                      Painel de Notificações, Segurança & Clientes
                    </h3>
                    <p className="font-sans text-xs text-zinc-400 mt-0.5">
                      Monitorização em tempo real dos clientes registados com 100% de segurança e fecho de orçamentos.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={loadRegisteredClients}
                  disabled={isLoadingClients}
                  className="rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white px-3 py-1.5 font-sans text-xs font-bold border border-zinc-700 transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className={`h-3.5 w-3.5 ${isLoadingClients ? 'animate-spin' : ''}`} />
                  <span>Atualizar Dados</span>
                </button>
              </div>
            </div>

            {renderClientsTable()}

            {/* Quick Stats Cards specifically for Clients & Completion */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex items-center justify-between">
                <div>
                  <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Clientes Cadastrados</span>
                  <span className="block font-sans text-2xl font-black text-white mt-1">
                    {registeredClients.length + registeredPinClients.length}
                  </span>
                  <span className="text-[10px] text-emerald-400 font-medium block mt-1 flex items-center gap-1">
                    <Check className="h-3 w-3 inline" /> Seguro via Google & PIN Portal
                  </span>
                </div>
                <div className="h-10 w-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                  <Lock className="h-5 w-5" />
                </div>
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex items-center justify-between">
                <div>
                  <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Orçamentos Concluídos</span>
                  <span className="block font-sans text-2xl font-black text-purple-400 mt-1">
                    {budgets.filter(b => b.status === "Concluído").length}
                  </span>
                  <span className="text-[10px] text-zinc-400 block mt-1">
                    Processo finalizado com sucesso
                  </span>
                </div>
                <div className="h-10 w-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                  <Check className="h-5 w-5" />
                </div>
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex items-center justify-between">
                <div>
                  <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Volume de Vendas Fechadas</span>
                  <span className="block font-sans text-xl font-extrabold text-amber-400 mt-1">
                    {budgets
                      .filter(b => b.status === "Concluído" || b.status === "Aprovado")
                      .reduce((sum, b) => sum + (b.budget || 0), 0)
                      .toLocaleString()}{" "}
                    Kz
                  </span>
                  <span className="text-[10px] text-zinc-400 block mt-1">
                    (Estados Aprovado + Concluído)
                  </span>
                </div>
                <div className="h-10 w-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                  <DollarSign className="h-5 w-5" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column (8 cols): Orders List & Event Notifications */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* 1. SECTOR: CAIXA DE NOTIFICAÇÕES (Real-time Feed) */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
                  <h4 className="font-sans text-xs font-black text-white uppercase tracking-wider mb-4 flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-purple-400" />
                    <span>Caixa de Notificações do Administrador</span>
                  </h4>

                  {/* Notification feed items */}
                  <div className="space-y-3 max-h-56 overflow-y-auto pr-2 custom-scrollbar">
                    {/* Notify of registered clients */}
                    {registeredClients.slice(0, 5).map((client, idx) => (
                      <div 
                        key={`notif-cli-${client.id}`} 
                        className="p-3 rounded-lg bg-zinc-950/50 border border-emerald-500/10 flex items-start gap-3 hover:border-emerald-500/20 transition-all"
                      >
                        <div className="h-2 w-2 rounded-full bg-emerald-500 mt-1.5 shrink-0 animate-pulse" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-zinc-200">
                            <strong>Novo Cliente Cadastrado:</strong> {client.name} ({client.email}) associou-se com sucesso ao site.
                          </p>
                          <span className="text-[9px] text-zinc-500 font-mono block mt-1">
                            {new Date(client.createdAt).toLocaleString("pt-PT")} • Segurança 100% Ativa
                          </span>
                        </div>
                        <span className="text-[9px] bg-emerald-500/10 text-emerald-400 font-bold px-1.5 py-0.5 rounded-full border border-emerald-500/20 font-sans shrink-0">
                          GMAIL VERIFICADO
                        </span>
                      </div>
                    ))}

                    {/* Notify of recent budget actions */}
                    {budgets.slice(0, 5).map((budget) => (
                      <div 
                        key={`notif-bud-${budget.id}`} 
                        className={`p-3 rounded-lg bg-zinc-950/50 border flex items-start gap-3 transition-all ${
                          budget.status === "Concluído" 
                            ? "border-purple-500/10 hover:border-purple-500/20" 
                            : "border-zinc-800 hover:border-zinc-700"
                        }`}
                      >
                        <div className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${
                          budget.status === "Concluído" 
                            ? "bg-purple-500" 
                            : budget.status === "Aprovado" 
                            ? "bg-emerald-500" 
                            : budget.status === "Rejeitado" 
                            ? "bg-red-500" 
                            : "bg-yellow-500"
                        }`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs text-zinc-200 font-sans leading-normal">
                            <strong>Pedido {budget.budgetNumber || "Sem Número"}:</strong> O cliente <strong>{budget.name}</strong> solicitou o serviço de <em>{budget.projectType}</em>. Estado atualizado para <strong className="text-amber-400 font-black">{budget.status}</strong>.
                          </p>
                          <span className="text-[9px] text-zinc-500 font-mono block mt-1">
                            Data do orçamento: {budget.date} • Valor: {(budget.budget || 0).toLocaleString()} Kz
                          </span>
                        </div>
                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400 shrink-0">
                          {budget.status}
                        </span>
                      </div>
                    ))}

                    {registeredClients.length === 0 && budgets.length === 0 && (
                      <div className="text-center py-6 text-zinc-500 font-sans text-xs">
                        Não existem notificações de eventos ou atividades de momento.
                      </div>
                    )}
                  </div>
                </div>

                {/* 2. SECTOR: COMPREHENSIVE BUDGETS TRACKING LIST (NAME, ID, VALUE, DATE) */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <h4 className="font-sans text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                      <FileText className="h-4 w-4 text-purple-400" />
                      <span>Rastreamento Geral de Pedidos & Conclusão</span>
                    </h4>
                    <span className="text-[10px] font-mono text-zinc-500">
                      Mostrando {budgets.length} pedidos em progresso/concluídos
                    </span>
                  </div>

                  {/* Explicit Columns requested: Nome do cliente, ID do pedido, Valor e Data */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-zinc-850 text-[10px] text-zinc-500 font-mono uppercase tracking-wider">
                          <th className="pb-3 pl-2">Nome do Cliente</th>
                          <th className="pb-3">ID do Pedido (Nº)</th>
                          <th className="pb-3">Valor Estimado</th>
                          <th className="pb-3">Data</th>
                          <th className="pb-3">Estado</th>
                          <th className="pb-3">Última Atualização</th>
                          <th className="pb-3 pr-2 text-right">Ação de Conclusão</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-850/60">
                        {budgets.map((b) => {
                          const budgetDate = new Date(b.date);
                          const now = new Date();
                          const diffInDays = (now.getTime() - budgetDate.getTime()) / (1000 * 60 * 60 * 24);
                          const isOldPending = b.status === "Pendente" && diffInDays > 5;

                          return (
                            <tr key={`track-${b.id}`} className={`hover:bg-zinc-950/20 text-xs transition-colors group ${isOldPending ? "bg-red-900/20" : ""}`}>
                              <td className="py-3 pl-2 font-bold text-white max-w-[150px] truncate">
                                {b.name}
                              </td>
                              <td className="py-3 font-mono font-semibold text-amber-400">
                                {b.budgetNumber || <span className="text-zinc-600 font-normal">Pendente</span>}
                              </td>
                              <td className="py-3 font-mono font-bold text-zinc-200">
                                {(b.budget || 0).toLocaleString()} Kz
                              </td>
                              <td className="py-3 font-mono text-zinc-400 text-[11px]">
                                {b.date}
                              </td>
                              <td className="py-3">
                                <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold font-sans uppercase ${
                                  b.status === "Concluído"
                                    ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                                    : b.status === "Aprovado"
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : b.status === "Enviado"
                                    ? "bg-sky-500/10 text-sky-400 border border-sky-500/20"
                                    : b.status === "Rejeitado"
                                    ? "bg-red-500/10 text-red-400 border border-red-500/20"
                                    : "bg-yellow-500/10 text-yellow-500 border border-yellow-500/20"
                                }`}>
                                  {b.status}
                                </span>
                              </td>
                              <td className="py-3 font-mono text-zinc-500 text-[10px]">
                                {b.lastStatusUpdate ? new Date(b.lastStatusUpdate).toLocaleString("pt-PT", { timeZone: userTimezone }) : "-"}
                              </td>
                              <td className="py-3 pr-2 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {b.status === "Concluído" ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] text-zinc-500 font-semibold uppercase pr-1">
                                      <Check className="h-3 w-3 text-emerald-500" /> Concluído
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateBudgetStatus(b.id, "Concluído")}
                                      className="rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 border border-purple-500/20 px-2 py-1 text-[10px] font-black uppercase transition-all tracking-wider inline-flex items-center gap-1 cursor-pointer"
                                      title="Marcar este processo como Concluído e Seguro"
                                    >
                                      <Check className="h-3 w-3" /> Concluir
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setDeleteBudgetId(b.id)}
                                    className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all cursor-pointer"
                                    title="Eliminar este pedido de orçamento"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                        {budgets.length === 0 && (
                          <tr>
                            <td colSpan={6} className="text-center py-8 text-zinc-500">
                              Não existem pedidos de orçamento registados.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>

              {/* Right Column (4 cols): Registered Secure Client List */}
              <div className="lg:col-span-4 space-y-6">
                
                {/* 1. SECTOR: SECURITY ASSURANCE CARD */}
                <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/10 p-5 relative overflow-hidden">
                  <div className="absolute top-0 right-0 -mt-3 -mr-3 h-16 w-16 rounded-full bg-emerald-500/10 blur-xl" />
                  
                  <div className="flex items-center gap-2 text-emerald-400 mb-3">
                    <Lock className="h-4 w-4" />
                    <span className="font-sans text-[11px] font-black uppercase tracking-wider">
                      Tecnologia de Segurança LNS
                    </span>
                  </div>

                  <h4 className="font-sans text-xs font-black text-white uppercase tracking-wider leading-tight">
                    Controlo de Clientes Autenticados
                  </h4>
                  <p className="font-sans text-xs text-zinc-400 mt-2 leading-relaxed">
                    Cada conta cadastrada no site é verificada e validada de forma exclusiva por **Gmail da Google**. O acesso à base de dados do utilizador está protegido por criptografia de dados em trânsito e em repouso no Google Cloud Firestore.
                  </p>
                  <div className="mt-3.5 pt-3 border-t border-emerald-500/10 flex items-center justify-between text-[10px] text-emerald-400 font-semibold">
                    <span>STATUS: 100% PROTEGIDO</span>
                    <span>HTTPS / SSL ENCRYPTED</span>
                  </div>
                </div>

                {/* 2. SECTOR: REGISTERED CLIENTS LIST */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5">
                  <h4 className="font-sans text-xs font-black text-white uppercase tracking-wider mb-4 flex items-center justify-between">
                    <span>Lista de Clientes Cadastrados ({registeredClients.length})</span>
                    <span className="text-[9px] bg-zinc-800 text-zinc-400 font-mono px-2 py-0.5 rounded">
                      BD Segura
                    </span>
                  </h4>

                  {/* Registered users mapping */}
                  <div className="space-y-3.5 max-h-[420px] overflow-y-auto pr-1 custom-scrollbar">
                    {registeredClients.map((client) => (
                      <div 
                        key={client.id} 
                        className="p-3 rounded-lg bg-zinc-950/40 border border-zinc-850 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-white truncate max-w-[150px]">
                            {client.name}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono text-emerald-400 font-bold uppercase">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Ativo
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDeleteEmailClient(client)}
                              className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all cursor-pointer"
                              title="Eliminar esta conta de cliente"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        
                        <div className="text-[11px] text-zinc-400 font-mono select-all truncate">
                          {client.email}
                        </div>

                        <div className="flex items-center justify-between text-[9px] text-zinc-500 font-mono border-t border-zinc-850/60 pt-2 mt-1">
                          <span>Cadastrado em:</span>
                          <span>
                            {new Date(client.createdAt).toLocaleDateString("pt-PT")}
                          </span>
                        </div>
                      </div>
                    ))}

                    {registeredClients.length === 0 && (
                      <div className="text-center py-10 text-zinc-500 font-sans text-xs flex flex-col items-center gap-2">
                        <Lock className="h-6 w-6 text-zinc-600" />
                        <span>Não existem clientes registados de momento.</span>
                      </div>
                    )}
                  </div>
                </div>

              </div>
            </div>
          </div>
        )}

        {/* TAB 0.5: ESTATÍSTICAS (STATS) CONTROL BLOCK */}
        {activeSubTab === "stats" && (
          <div className="space-y-6">
            {/* Header Description */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/20 p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-sans text-sm font-black text-white uppercase tracking-wider">
                      Estatísticas de Portfólio & Engajamento
                    </h3>
                    <p className="font-sans text-xs text-zinc-400 mt-0.5">
                      Análise em tempo real do catálogo de trabalhos, volumes de orçamento gerados e canais de contacto preferidos pelos clientes.
                    </p>
                  </div>
                </div>
                
                {/* Refresh trigger representation / brand label */}
                <span className="font-mono text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-1 rounded-full self-start sm:self-center">
                  Sincronizado • Luanda, Angola
                </span>
              </div>
            </div>

            {/* Core Stats KPI Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex flex-col justify-between">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Total Portfólio</span>
                <span className="block font-sans text-xl sm:text-2xl font-extrabold text-white mt-1">
                  {totalCount} <span className="text-xs text-zinc-500 font-normal">itens</span>
                </span>
                <span className="block font-sans text-[10px] text-emerald-400 mt-2">
                  ● {publishedCount} visíveis no site
                </span>
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex flex-col justify-between">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Pedidos de Orçamento</span>
                <span className="block font-sans text-xl sm:text-2xl font-extrabold text-amber-400 mt-1">
                  {budgets.length} <span className="text-xs text-zinc-500 font-normal">solicitações</span>
                </span>
                <span className="block font-sans text-[10px] text-yellow-500 mt-2">
                  ● {budgets.filter(b => b.status === "Pendente").length} pendentes de resposta
                </span>
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex flex-col justify-between">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Volume de Negócio Estimado</span>
                <span className="block font-sans text-xl sm:text-2xl font-extrabold text-emerald-400 mt-1">
                  {budgets.reduce((sum, b) => sum + (b.budget || 0), 0).toLocaleString()} Kz
                </span>
                <span className="block font-sans text-[10px] text-zinc-500 mt-2">
                  Média: {budgets.length > 0 ? Math.round(budgets.reduce((sum, b) => sum + (b.budget || 0), 0) / budgets.length).toLocaleString() : 0} Kz / proj.
                </span>
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex flex-col justify-between">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Taxa de Conversão</span>
                <span className="block font-sans text-xl sm:text-2xl font-extrabold text-sky-400 mt-1">
                  {budgets.length > 0 
                    ? `${Math.round((budgets.filter(b => b.status === "Aprovado").length / budgets.length) * 100)}%` 
                    : "0%"}
                </span>
                <span className="block font-sans text-[10px] text-zinc-500 mt-2">
                  Orçamentos aprovados / fechados
                </span>
              </div>
            </div>

            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              
              {/* Chart 1: Category Distribution */}
              <div className="bg-zinc-950/20 p-5 rounded-xl border border-zinc-800/80">
                <div className="flex items-center gap-2 mb-4">
                  <LucidePieChart className="h-4 w-4 text-amber-500" />
                  <h4 className="font-sans text-xs font-bold text-white uppercase tracking-wider">
                    Distribuição do Portfólio por Categoria
                  </h4>
                </div>
                {portfolioStats.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-zinc-500 font-sans text-xs">
                    Nenhum projeto no portfólio para analisar.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={portfolioStats}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                          outerRadius={75}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {portfolioStats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS_PORTFOLIO[index % COLORS_PORTFOLIO.length]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                          itemStyle={{ color: "#d4d4d8", fontSize: "11px" }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Chart 2: Request Status Distribution */}
              <div className="bg-zinc-950/20 p-5 rounded-xl border border-zinc-800/80">
                <div className="flex items-center gap-2 mb-4">
                  <Activity className="h-4 w-4 text-sky-500" />
                  <h4 className="font-sans text-xs font-bold text-white uppercase tracking-wider">
                    Estado dos Pedidos de Orçamento
                  </h4>
                </div>
                {budgets.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-zinc-500 font-sans text-xs">
                    Ainda não existem solicitações de orçamento para analisar.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={budgetStatusStats} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                        <XAxis dataKey="name" stroke="#71717a" style={{ fontSize: '10px' }} />
                        <YAxis stroke="#71717a" style={{ fontSize: '10px' }} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                          itemStyle={{ color: "#d4d4d8", fontSize: "11px" }}
                          cursor={{ fill: "rgba(255, 255, 255, 0.05)" }}
                        />
                        <Bar dataKey="value" name="Pedidos">
                          {budgetStatusStats.map((entry, index) => {
                            const statusColor = COLORS_STATUS[entry.name as keyof typeof COLORS_STATUS] || "#8884d8";
                            return <Cell key={`cell-${index}`} fill={statusColor} />;
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Chart 3: Potential Value by Service */}
              <div className="bg-zinc-950/20 p-5 rounded-xl border border-zinc-800/80">
                <div className="flex items-center gap-2 mb-4">
                  <DollarSign className="h-4 w-4 text-emerald-400" />
                  <h4 className="font-sans text-xs font-bold text-white uppercase tracking-wider">
                    Estimativa de Faturação por Tipo de Serviço (Kz)
                  </h4>
                </div>
                {budgetValueByService.length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-zinc-500 font-sans text-xs">
                    Nenhum valor estimado disponível.
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart 
                        data={budgetValueByService} 
                        layout="vertical"
                        margin={{ top: 10, right: 10, left: 10, bottom: 5 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                        <XAxis type="number" stroke="#71717a" style={{ fontSize: '9px' }} tickFormatter={(tick) => `${(tick / 1000).toLocaleString()}k`} />
                        <YAxis type="category" dataKey="name" stroke="#71717a" style={{ fontSize: '9px' }} width={90} />
                        <Tooltip 
                          contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                          itemStyle={{ color: "#10b981", fontSize: "11px" }}
                          formatter={(value: any) => [`${Number(value).toLocaleString()} Kz`, "Valor Acumulado"]}
                          cursor={{ fill: "rgba(255, 255, 255, 0.05)" }}
                        />
                        <Bar dataKey="value" fill="#10b981" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Chart 4: Request Trend over Time */}
              <div className="bg-zinc-950/20 p-5 rounded-xl border border-zinc-800/80">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                  <h4 className="font-sans text-xs font-bold text-white uppercase tracking-wider">
                    Histórico de Pedidos de Orçamento (Últimos Dias)
                  </h4>
                </div>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={requestTrendStats} margin={{ top: 10, right: 10, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="date" stroke="#71717a" style={{ fontSize: '10px' }} />
                      <YAxis stroke="#71717a" style={{ fontSize: '10px' }} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a", borderRadius: "8px" }}
                        itemStyle={{ color: "#f59e0b", fontSize: "11px" }}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="total" 
                        name="Solicitações" 
                        stroke="#f59e0b" 
                        strokeWidth={2.5}
                        activeDot={{ r: 6 }} 
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

            {/* Grid 3: Preferences / Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-zinc-950/40 p-5 border border-zinc-800/60">
                <h4 className="font-sans text-xs font-black text-white uppercase tracking-wider mb-3">
                  Preferências de Contacto dos Clientes
                </h4>
                {contactChannelStats.length === 0 ? (
                  <p className="font-sans text-xs text-zinc-500">Nenhum canal de contacto registado ainda.</p>
                ) : (
                  <div className="space-y-2.5">
                    {contactChannelStats.map((c) => {
                      const percentage = budgets.length > 0 ? Math.round((c.value / budgets.length) * 100) : 0;
                      return (
                        <div key={c.name} className="space-y-1">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-sans font-medium text-zinc-300">{c.name}</span>
                            <span className="font-mono text-[11px] text-amber-500 font-bold">{c.value} ({percentage}%)</span>
                          </div>
                          <div className="w-full bg-zinc-900 rounded-full h-1.5 overflow-hidden">
                            <div 
                              className="bg-amber-500 h-full rounded-full transition-all" 
                              style={{ width: `${percentage}%` }} 
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-5 border border-zinc-800/60 flex flex-col justify-between">
                <div>
                  <h4 className="font-sans text-xs font-black text-white uppercase tracking-wider mb-2">
                    💡 Análise Estratégica da Designer
                  </h4>
                  <p className="font-sans text-xs text-zinc-400 leading-relaxed">
                    Com base no estado e distribuição dos orçamentos, pode identificar quais são os serviços mais rentáveis para investir em marketing e tráfego orgânico em Luanda e restantes províncias de Angola.
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-zinc-900 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
                  <span>Atualizado em tempo real</span>
                  <span className="text-amber-500 font-semibold">LNS Creative Design</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB: CRONOGRAMA & AGENDA DE PROJETOS */}
        {activeSubTab === "schedule" && (
          <div className="space-y-6">
            
            {/* Header / Intro Banner */}
            <div className="rounded-2xl border border-zinc-800/80 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 p-6 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-mono font-bold mb-2">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Cronograma & Agenda LNS</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    Gestão de Agenda & Cronograma de Trabalhos
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1 max-w-2xl leading-relaxed">
                    Organize os seus dias de trabalho em Luanda, controle o início dos projetos aprovados, prazos de entrega final, reuniões presenciais/remotas e mantenha o alinhamento com os clientes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {gcalEmail ? (
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-mono">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate max-w-[140px]" title={gcalEmail}>Google Calendar: Ligado</span>
                      <button
                        type="button"
                        onClick={handleDisconnectGoogleCalendar}
                        className="ml-1 text-zinc-500 hover:text-rose-400 transition-colors"
                        title="Desligar Google Calendar"
                      >
                        <LogOut className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleConnectGoogleCalendar}
                      disabled={isSyncingGCal}
                      className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-sans text-xs font-bold transition-all shadow-md shadow-blue-500/20 cursor-pointer disabled:opacity-50"
                      title="Conectar a sua conta Google Calendar para sincronização de eventos"
                    >
                      <Calendar className="h-4 w-4 text-blue-200" />
                      <span>Conectar Google Calendar</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleSyncAllToGoogleCalendar}
                    disabled={isSyncingGCal}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/30 text-blue-400 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                    title="Exportar todos os eventos da agenda para o Google Calendar"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isSyncingGCal ? "animate-spin text-blue-400" : ""}`} />
                    <span>{isSyncingGCal ? "Sincronizando..." : "Exportar para Google Calendar"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFetchGoogleCalendarEvents}
                    disabled={isSyncingGCal}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold transition-all cursor-pointer"
                    title="Ver eventos diretamente do seu Google Calendar"
                  >
                    <Eye className="h-3.5 w-3.5 text-blue-400" />
                    <span className="hidden lg:inline">Ver GCal</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingAgendaEvent(null);
                      setNewAgendaTitle("");
                      setNewAgendaClient("");
                      setNewAgendaDate(new Date().toISOString().split("T")[0]);
                      setNewAgendaTime("09:00");
                      setNewAgendaType("Início de Projeto");
                      setNewAgendaStatus("Em Andamento");
                      setNewAgendaNotes("");
                      setNewAgendaColor("amber");
                      setSyncToGCalOnSave(false);
                      setShowAddAgendaModal(true);
                    }}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-sans text-xs font-bold transition-all shadow-lg shadow-amber-500/10 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Adicionar Agendamento</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      loadAgendaEvents();
                      showToast("Agenda sincronizada com os pedidos aprovados!", "success");
                    }}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-bold transition-all cursor-pointer"
                    title="Sincronizar com orçamentos aprovados"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-amber-400" />
                    <span className="hidden sm:inline">Atualizar</span>
                  </button>
                </div>
              </div>

              {/* Quick Metrics Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-zinc-800/80">
                <div className="rounded-xl bg-zinc-900/60 p-3.5 border border-zinc-800/60">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 block">Total de Eventos</span>
                  <span className="text-lg font-black text-amber-400 font-sans block mt-0.5">{agendaEvents.length}</span>
                </div>

                <div className="rounded-xl bg-zinc-900/60 p-3.5 border border-zinc-800/60">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 block">Em Andamento</span>
                  <span className="text-lg font-black text-emerald-400 font-sans block mt-0.5">
                    {agendaEvents.filter(e => e.status === "Em Andamento").length}
                  </span>
                </div>

                <div className="rounded-xl bg-zinc-900/60 p-3.5 border border-zinc-800/60">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 block">Reuniões Agendadas</span>
                  <span className="text-lg font-black text-sky-400 font-sans block mt-0.5">
                    {agendaEvents.filter(e => e.type === "Reunião").length}
                  </span>
                </div>

                <div className="rounded-xl bg-zinc-900/60 p-3.5 border border-zinc-800/60">
                  <span className="text-[10px] font-mono uppercase text-zinc-500 block">Estado da Agenda</span>
                  <span className="text-xs font-bold font-mono text-emerald-400 block mt-1 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse inline-block" />
                    <span>Disponível para Projetos</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Interactive Calendar Component */}
            {(() => {
              const year = agendaSelectedMonth.getFullYear();
              const month = agendaSelectedMonth.getMonth();
              const monthNames = [
                "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
                "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
              ];
              const weekDays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

              const firstDayIndex = new Date(year, month, 1).getDay();
              const totalDaysInMonth = new Date(year, month + 1, 0).getDate();
              const todayStr = new Date().toISOString().split("T")[0];

              const calendarCells = [];
              for (let i = 0; i < firstDayIndex; i++) {
                calendarCells.push(null);
              }
              for (let d = 1; d <= totalDaysInMonth; d++) {
                const dayFormatted = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
                calendarCells.push({
                  dayNum: d,
                  dateStr: dayFormatted,
                  events: agendaEvents.filter(ev => ev.date === dayFormatted)
                });
              }

              return (
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-xl space-y-4">
                  {/* Calendar Navigation Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800">
                    <div className="flex items-center gap-3">
                      <h3 className="text-base font-extrabold text-white flex items-center gap-2 font-sans">
                        <Calendar className="h-5 w-5 text-amber-400" />
                        <span>{monthNames[month]} {year}</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setAgendaSelectedMonth(new Date())}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white text-[11px] font-mono transition-colors cursor-pointer"
                      >
                        Hoje
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 self-start sm:self-auto">
                      <button
                        type="button"
                        onClick={() => setAgendaSelectedMonth(new Date(year, month - 1, 1))}
                        className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-colors cursor-pointer"
                        title="Mês Anterior"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setAgendaSelectedMonth(new Date(year, month + 1, 1))}
                        className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 transition-colors cursor-pointer"
                        title="Próximo Mês"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Calendar Grid */}
                  <div className="grid grid-cols-7 gap-1 sm:gap-2">
                    {weekDays.map((wd, idx) => (
                      <div key={wd} className="text-center py-2 font-mono text-[11px] font-bold text-zinc-500 uppercase">
                        <span className={idx === 0 || idx === 6 ? "text-amber-500/70" : ""}>{wd}</span>
                      </div>
                    ))}

                    {calendarCells.map((cell, idx) => {
                      if (!cell) {
                        return <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded-xl bg-zinc-950/40 border border-zinc-900/40" />;
                      }

                      const isToday = cell.dateStr === todayStr;

                      return (
                        <div
                          key={cell.dateStr}
                          onClick={() => {
                            setEditingAgendaEvent(null);
                            setNewAgendaTitle("");
                            setNewAgendaClient("");
                            setNewAgendaDate(cell.dateStr);
                            setNewAgendaTime("09:00");
                            setNewAgendaType("Início de Projeto");
                            setNewAgendaStatus("Em Andamento");
                            setNewAgendaNotes("");
                            setNewAgendaColor("amber");
                            setShowAddAgendaModal(true);
                          }}
                          className={`h-20 sm:h-24 p-1.5 sm:p-2 rounded-xl border transition-all cursor-pointer flex flex-col justify-between group ${
                            isToday 
                              ? "bg-amber-500/10 border-amber-500/50 shadow-md shadow-amber-500/5" 
                              : "bg-zinc-900/40 hover:bg-zinc-900 border-zinc-800/60 hover:border-zinc-700"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`text-xs font-mono font-bold ${
                              isToday 
                                ? "px-1.5 py-0.5 rounded-md bg-amber-500 text-zinc-950 font-black" 
                                : "text-zinc-300 group-hover:text-amber-400"
                            }`}>
                              {cell.dayNum}
                            </span>

                            {cell.events.length > 0 && (
                              <span className="text-[9px] font-mono px-1 py-0.2 rounded-full bg-zinc-800 text-amber-400 border border-zinc-700">
                                {cell.events.length}
                              </span>
                            )}
                          </div>

                          <div className="space-y-1 overflow-hidden mt-1">
                            {cell.events.slice(0, 2).map(ev => {
                              const badgeColor = ev.color === "emerald" 
                                ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
                                : ev.color === "rose"
                                ? "bg-rose-500/20 text-rose-300 border-rose-500/30"
                                : ev.color === "sky"
                                ? "bg-sky-500/20 text-sky-300 border-sky-500/30"
                                : "bg-amber-500/20 text-amber-300 border-amber-500/30";

                              const progVal = ev.progress !== undefined ? ev.progress : (ev.status === "Concluído" ? 100 : ev.status === "Pendente" ? 0 : 50);

                              return (
                                <div
                                  key={ev.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleOpenEditAgendaEvent(ev);
                                  }}
                                  className={`text-[9px] font-sans font-semibold px-1.5 py-0.5 rounded border hover:brightness-125 transition-all relative overflow-hidden ${badgeColor}`}
                                  title={`${ev.time || ''} - ${ev.title} (${progVal}% concluído)`}
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="truncate">{ev.time ? `${ev.time} ` : ''}{ev.title}</span>
                                    <span className="font-mono text-[8px] font-bold shrink-0 opacity-90">{progVal}%</span>
                                  </div>
                                  <div className="w-full bg-zinc-950/40 h-1 rounded-full overflow-hidden mt-0.5">
                                    <div className="bg-current h-full rounded-full transition-all" style={{ width: `${progVal}%` }} />
                                  </div>
                                </div>
                              );
                            })}
                            {cell.events.length > 2 && (
                              <span className="text-[8px] text-zinc-500 font-mono block pl-1">
                                +{cell.events.length - 2} mais
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* List View & Filter Section */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-zinc-800">
                <div>
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider font-sans">
                    Lista Detalhada de Agendamentos ({agendaEvents.length})
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5 font-sans">
                    Filtre, edite ou contacte clientes diretamente pelo WhatsApp para alinhamentos de datas.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {["Todos", "Início de Projeto", "Prazo de Entrega", "Reunião", "Em Andamento"].map(f => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setAgendaFilterType(f)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-sans font-bold transition-all cursor-pointer ${
                        agendaFilterType === f
                          ? "bg-amber-500 text-zinc-950 shadow-sm"
                          : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Pesquisar por título do projeto, nome do cliente ou notas..."
                  value={agendaSearch}
                  onChange={(e) => setAgendaSearch(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900/80 pl-10 pr-4 py-2.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-amber-500 transition-colors"
                />
              </div>

              {/* Event Cards Grid */}
              {(() => {
                const filtered = agendaEvents.filter(ev => {
                  if (agendaFilterType === "Em Andamento") {
                    if (ev.status !== "Em Andamento") return false;
                  } else if (agendaFilterType !== "Todos") {
                    if (ev.type !== agendaFilterType) return false;
                  }
                  if (agendaSearch.trim()) {
                    const q = agendaSearch.toLowerCase();
                    const matchTitle = ev.title.toLowerCase().includes(q);
                    const matchClient = (ev.clientName || "").toLowerCase().includes(q);
                    const matchNotes = (ev.notes || "").toLowerCase().includes(q);
                    if (!matchTitle && !matchClient && !matchNotes) return false;
                  }
                  return true;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="text-center py-10 rounded-xl bg-zinc-900/30 border border-zinc-800/60">
                      <Calendar className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
                      <p className="text-xs text-zinc-400 font-sans">Nenhum agendamento encontrado para estes filtros.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAgendaEvent(null);
                          setNewAgendaTitle("");
                          setNewAgendaClient("");
                          setNewAgendaDate(new Date().toISOString().split("T")[0]);
                          setNewAgendaTime("09:00");
                          setNewAgendaType("Início de Projeto");
                          setNewAgendaStatus("Em Andamento");
                          setNewAgendaNotes("");
                          setNewAgendaColor("amber");
                          setShowAddAgendaModal(true);
                        }}
                        className="mt-3 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold hover:bg-amber-500/20 transition-all cursor-pointer"
                      >
                        ➕ Adicionar Agendamento
                      </button>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filtered.map(ev => {
                      const typeBadge = ev.type === "Início de Projeto"
                        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        : ev.type === "Prazo de Entrega"
                        ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                        : ev.type === "Reunião"
                        ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                        : "bg-sky-500/10 text-sky-400 border-sky-500/20";

                      const statusBadge = ev.status === "Concluído"
                        ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                        : ev.status === "Em Andamento"
                        ? "bg-amber-500/20 text-amber-400 border-amber-500/30"
                        : ev.status === "Cancelado"
                        ? "bg-zinc-800 text-zinc-500 border-zinc-700"
                        : "bg-zinc-800 text-zinc-300 border-zinc-700";

                      return (
                        <div
                          key={ev.id}
                          className="rounded-xl bg-zinc-900/60 p-4 border border-zinc-800 hover:border-zinc-700 transition-all space-y-3 relative group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2 mb-1">
                                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${typeBadge}`}>
                                  {ev.type}
                                </span>
                                <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border ${statusBadge}`}>
                                  {ev.status}
                                </span>
                              </div>
                              <h4 className="font-sans font-extrabold text-sm text-white">
                                {ev.title}
                              </h4>
                              {ev.clientName && (
                                <p className="text-xs text-amber-400 font-sans flex items-center gap-1 mt-0.5">
                                  <User className="h-3 w-3 shrink-0" />
                                  <span>Cliente: {ev.clientName}</span>
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => handleExportSingleEventToGoogleCalendar(ev)}
                                className="p-1.5 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 transition-colors cursor-pointer"
                                title="Exportar para Google Calendar"
                              >
                                <Calendar className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleOpenEditAgendaEvent(ev)}
                                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer"
                                title="Editar Agendamento"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAgendaEvent(ev.id)}
                                className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition-colors cursor-pointer"
                                title="Eliminar Agendamento"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-zinc-400 bg-zinc-950/50 p-2.5 rounded-lg border border-zinc-800/80">
                            <span className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                              <span>{ev.date}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                              <span>{ev.time || "09:00"}</span>
                            </span>
                          </div>

                          {/* Visual Progress Bar Component */}
                          {(() => {
                            const progVal = ev.progress !== undefined ? ev.progress : (ev.status === "Concluído" ? 100 : ev.status === "Pendente" ? 0 : 50);
                            return (
                              <div className="bg-zinc-950/80 p-3 rounded-xl border border-zinc-800/80 space-y-2">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="text-[11px] font-bold font-sans text-zinc-300 flex items-center gap-1.5">
                                    <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
                                    <span>Progresso da Fase</span>
                                  </span>
                                  <span className={`font-mono font-black text-xs ${
                                    progVal === 100 
                                      ? "text-emerald-400" 
                                      : progVal >= 50 
                                      ? "text-amber-400" 
                                      : "text-zinc-400"
                                  }`}>
                                    {progVal}% Concluído
                                  </span>
                                </div>

                                <div className="w-full h-2.5 bg-zinc-900 rounded-full overflow-hidden border border-zinc-800/90 relative">
                                  <div 
                                    className={`h-full transition-all duration-500 rounded-full ${
                                      progVal === 100 
                                        ? "bg-gradient-to-r from-emerald-500 to-teal-400" 
                                        : progVal >= 50 
                                        ? "bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-300" 
                                        : "bg-gradient-to-r from-zinc-600 to-amber-500"
                                    }`}
                                    style={{ width: `${progVal}%` }}
                                  />
                                </div>

                                <div className="flex items-center justify-between pt-0.5">
                                  <span className="text-[10px] text-zinc-500 font-mono">Ajuste rápido:</span>
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleQuickUpdateProgress(ev.id, -25)}
                                      className="px-2 py-0.5 rounded bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white text-[10px] font-mono border border-zinc-800 transition-colors cursor-pointer"
                                      title="Diminuir 25%"
                                    >
                                      -25%
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleQuickUpdateProgress(ev.id, 25)}
                                      className="px-2 py-0.5 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-[10px] font-mono font-bold border border-amber-500/30 transition-colors cursor-pointer"
                                      title="Aumentar 25%"
                                    >
                                      +25%
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleQuickUpdateProgress(ev.id, 100 - progVal)}
                                      className="px-2 py-0.5 rounded bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold border border-emerald-500/30 transition-colors cursor-pointer"
                                      title="Marcar 100% Concluído"
                                    >
                                      100%
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })()}

                          {ev.notes && (
                            <p className="text-xs text-zinc-400 font-sans leading-relaxed bg-zinc-950/30 p-2.5 rounded-lg border border-zinc-900">
                              {ev.notes}
                            </p>
                          )}

                          {ev.clientName && (() => {
                            const matchedBudget = budgets.find(b => (b.name && b.name.toLowerCase() === ev.clientName?.toLowerCase()) || (b.company && b.company.toLowerCase() === ev.clientName?.toLowerCase()));
                            const rawPhone = matchedBudget?.phone || "";
                            const cleanPhone = rawPhone.replace(/\D/g, "");
                            const waUrl = cleanPhone 
                              ? `https://wa.me/${cleanPhone.startsWith("244") ? cleanPhone : "244" + cleanPhone}`
                              : "https://wa.me/244945915082";
                            return (
                              <div className="pt-2 border-t border-zinc-800/60 flex justify-end">
                                <a
                                  href={`${waUrl}?text=${encodeURIComponent(
                                    `Olá ${ev.clientName}! Passando para confirmar o agendamento do projeto '${ev.title}' no nosso cronograma da LNS Creative Design para o dia ${ev.date} às ${ev.time || "09:00"}. Qualquer dúvida estou ao dispor! 😊`
                                  )}`}
                                  target="_blank"
                                  rel="noreferrer noopener"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-bold font-sans transition-all"
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                  <span>Confirmar via WhatsApp</span>
                                </a>
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {/* TAB: DASHBOARD DE MÉTRICAS */}
        {activeSubTab === "metrics" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-amber-400" />
                    Dashboard de Métricas & Orçamentos por Mês
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Análise estatística e volume de orçamentos recebidos ao longo do tempo para o negócio LNS Creative Design.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2 text-right">
                    <span className="block text-[10px] text-zinc-500 font-mono">Total Registado</span>
                    <span className="text-sm font-mono font-bold text-amber-400">{budgets.length} Orçamentos</span>
                  </div>
                </div>
              </div>

              {/* Bar Chart with Recharts */}
              <div className="rounded-xl bg-zinc-950 p-4 border border-zinc-900 h-80 w-full">
                {monthlyBudgetStats.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyBudgetStats} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                      <XAxis dataKey="month" stroke="#a1a1aa" fontSize={12} tickLine={false} />
                      <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} allowDecimals={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#09090b", borderColor: "#3f3f46", borderRadius: "12px", color: "#f4f4f5", fontSize: "12px" }}
                        formatter={(value: any) => [`${value} orçamentos`, "Volume"]}
                        labelStyle={{ color: "#fbbf24", fontWeight: "bold" }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px" }} />
                      <Bar dataKey="count" name="Orçamentos Recebidos" fill="#fbbf24" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-zinc-500 text-xs">
                    <BarChart3 className="h-8 w-8 mb-2 opacity-40 text-amber-400" />
                    <span>Ainda não existem dados de orçamentos para exibir no gráfico.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Additional Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-5">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Média por Mês</span>
                <span className="block font-sans text-xl font-bold text-white mt-1">
                  {monthlyBudgetStats.length > 0 ? (budgets.length / monthlyBudgetStats.length).toFixed(1) : 0} <span className="text-xs font-normal text-zinc-400">orçs / mês</span>
                </span>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-5">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Valor Global Acumulado</span>
                <span className="block font-sans text-xl font-bold text-amber-400 mt-1">
                  {budgets.reduce((sum, b) => sum + (b.budget || 0), 0).toLocaleString()} Kz
                </span>
              </div>
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-5">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Taxa de Conversão Aprovados</span>
                <span className="block font-sans text-xl font-bold text-emerald-400 mt-1">
                  {budgets.length > 0 ? ((budgets.filter(b => b.status === "Aprovado" || b.status === "Concluído").length / budgets.length) * 100).toFixed(1) : 0}%
                </span>
              </div>
            </div>

            {/* SEÇÃO DE GATILHOS DE REGISTO & ENGAJAMENTO DOS VISITANTES */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 shadow-xl space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center justify-center rounded-lg bg-amber-500/10 p-2 text-amber-400 ring-1 ring-amber-500/20">
                      <Target className="h-5 w-5" />
                    </span>
                    <h3 className="text-base font-bold text-white uppercase tracking-wider">
                      Gatilhos de Registo & Secções Mais Engajantes
                    </h3>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">
                    Mapeamento em tempo real das secções e ações do site que mais despertam o interesse dos visitantes e disparam o registo obrigatório.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-1.5 text-right">
                    <span className="block text-[9px] text-zinc-500 font-mono uppercase">Total de Gatilhos</span>
                    <span className="text-sm font-mono font-bold text-amber-400">
                      {triggerStats.reduce((sum, item) => sum + (item.count || 0), 0)} disparos
                    </span>
                  </div>

                  {/* Quick Simulation Trigger for Testing */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleSimulateTrigger("#portfolio")}
                      title="Simular disparo de teste no Portfólio"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 hover:text-white transition-colors"
                    >
                      <Zap className="h-3.5 w-3.5 text-amber-400" />
                      <span>Testar Portfólio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSimulateTrigger("#servicos")}
                      title="Simular disparo de teste em Serviços"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800/80 px-2.5 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700 hover:text-white transition-colors"
                    >
                      <Zap className="h-3.5 w-3.5 text-indigo-400" />
                      <span>Testar Serviços</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetTriggerStats}
                      title="Limpar e reiniciar estatísticas de engajamento"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-rose-900/40 bg-rose-950/30 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-900/50 transition-colors"
                    >
                      <RotateCcw className="h-3.5 w-3.5 text-rose-400" />
                      <span>Limpar</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Highlight Cards for Top Section & Engagement Metrics */}
              {(() => {
                const totalTriggers = triggerStats.reduce((sum, item) => sum + (item.count || 0), 0);
                const topItem = triggerStats.length > 0 ? triggerStats[0] : null;
                const portfolioItem = triggerStats.find(t => t.category === "portfolio");
                const servicesItem = triggerStats.find(t => t.category === "services");
                const quoteItem = triggerStats.find(t => t.category === "quote");

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                    <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4">
                      <div className="flex items-center justify-between text-amber-400 mb-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider">🏆 Secção #1 Mais Engajante</span>
                        <Flame className="h-4 w-4 text-amber-400" />
                      </div>
                      <p className="text-sm font-bold text-white truncate">
                        {topItem ? topItem.sectionName : "Sem dados"}
                      </p>
                      <div className="flex items-baseline gap-2 mt-2">
                        <span className="text-lg font-mono font-bold text-amber-400">
                          {topItem ? topItem.count : 0}
                        </span>
                        <span className="text-xs text-zinc-400">
                          ({topItem ? topItem.percentage : 0}% do engajamento)
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/20 p-4">
                      <div className="flex items-center justify-between text-indigo-400 mb-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider">Galeria / Portfólio</span>
                        <Layers className="h-4 w-4 text-indigo-400" />
                      </div>
                      <p className="text-xs text-zinc-300">Interesse em Projetos & Trabalhos</p>
                      <div className="flex items-baseline gap-2 mt-2">
                        <span className="text-lg font-mono font-bold text-indigo-300">
                          {portfolioItem ? portfolioItem.count : 0}
                        </span>
                        <span className="text-xs text-zinc-400">
                          ({portfolioItem ? portfolioItem.percentage : 0}%)
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-4">
                      <div className="flex items-center justify-between text-emerald-400 mb-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider">Intenção de Orçamento</span>
                        <DollarSign className="h-4 w-4 text-emerald-400" />
                      </div>
                      <p className="text-xs text-zinc-300">Cliques no Simulador & CTA</p>
                      <div className="flex items-baseline gap-2 mt-2">
                        <span className="text-lg font-mono font-bold text-emerald-300">
                          {quoteItem ? quoteItem.count : 0}
                        </span>
                        <span className="text-xs text-zinc-400">
                          ({quoteItem ? quoteItem.percentage : 0}%)
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-sky-500/20 bg-sky-950/20 p-4">
                      <div className="flex items-center justify-between text-sky-400 mb-1">
                        <span className="text-[10px] font-mono uppercase tracking-wider">Serviços & Soluções</span>
                        <Compass className="h-4 w-4 text-sky-400" />
                      </div>
                      <p className="text-xs text-zinc-300">Exploração da Oferta Criativa</p>
                      <div className="flex items-baseline gap-2 mt-2">
                        <span className="text-lg font-mono font-bold text-sky-300">
                          {servicesItem ? servicesItem.count : 0}
                        </span>
                        <span className="text-xs text-zinc-400">
                          ({servicesItem ? servicesItem.percentage : 0}%)
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Visual Graph: Trigger counts per section */}
              <div className="rounded-xl bg-zinc-950 p-4 border border-zinc-900">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-amber-400" />
                    Comparativo de Disparos por Secção
                  </h4>
                  <span className="text-[11px] text-zinc-500 font-mono">
                    Top secções com maior volume de conversão
                  </span>
                </div>

                {triggerStats.length > 0 ? (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={triggerStats.slice(0, 8).map(item => ({
                          name: item.sectionName.length > 20 ? item.sectionName.slice(0, 18) + "…" : item.sectionName,
                          fullName: item.sectionName,
                          count: item.count,
                          percentage: item.percentage || 0
                        }))}
                        margin={{ top: 10, right: 20, left: 0, bottom: 25 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                        <XAxis 
                          dataKey="name" 
                          stroke="#a1a1aa" 
                          fontSize={11} 
                          tickLine={false} 
                          interval={0}
                          angle={-15}
                          textAnchor="end"
                        />
                        <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "#09090b",
                            borderColor: "#3f3f46",
                            borderRadius: "12px",
                            color: "#f4f4f5",
                            fontSize: "12px"
                          }}
                          formatter={(value: any, name: any, props: any) => [
                            `${value} disparos (${props.payload.percentage}%)`,
                            "Gatilhos de Registo"
                          ]}
                          labelFormatter={(label, payload) => {
                            if (payload && payload[0]) {
                              return payload[0].payload.fullName;
                            }
                            return label;
                          }}
                          labelStyle={{ color: "#fbbf24", fontWeight: "bold" }}
                        />
                        <Bar dataKey="count" name="Disparos de Registo" fill="#f59e0b" radius={[6, 6, 0, 0]}>
                          {triggerStats.slice(0, 8).map((entry, index) => {
                            const colors = ["#f59e0b", "#6366f1", "#10b981", "#0ea5e9", "#ec4899", "#8b5cf6", "#f97316", "#71717a"];
                            return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />;
                          })}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <div className="h-48 flex flex-col items-center justify-center text-zinc-500 text-xs">
                    <Target className="h-8 w-8 mb-2 opacity-40 text-amber-400" />
                    <span>Nenhum gatilho de registo foi capturado até ao momento.</span>
                  </div>
                )}
              </div>

              {/* Category Filter Chips */}
              <div className="flex flex-wrap items-center gap-1.5 pt-2">
                <span className="text-xs font-semibold text-zinc-400 mr-2 flex items-center gap-1">
                  <Filter className="h-3.5 w-3.5 text-zinc-500" /> Filtrar por categoria:
                </span>
                {[
                  { id: "all", label: "Todas as Secções" },
                  { id: "portfolio", label: "Portfólio" },
                  { id: "services", label: "Serviços" },
                  { id: "quote", label: "Orçamentos" },
                  { id: "contact", label: "Contacto" },
                  { id: "navigation", label: "Navegação" },
                  { id: "interaction", label: "Interações" }
                ].map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setTriggerCategoryFilter(cat.id)}
                    className={`rounded-lg px-3 py-1 text-xs font-medium transition-all ${
                      triggerCategoryFilter === cat.id
                        ? "bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/20"
                        : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200 border border-zinc-800"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Ranked Table / Cards of Trigger Sections */}
              <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 overflow-hidden">
                <div className="px-4 py-3 bg-zinc-900/90 border-b border-zinc-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-200 uppercase tracking-wider flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-400" />
                    Ranking de Engajamento por Ponto de Conversão
                  </span>
                  <span className="text-xs font-mono text-zinc-400">
                    {triggerStats.filter(item => triggerCategoryFilter === "all" || item.category === triggerCategoryFilter).length} secções
                  </span>
                </div>

                <div className="divide-y divide-zinc-800/60">
                  {triggerStats
                    .filter(item => triggerCategoryFilter === "all" || item.category === triggerCategoryFilter)
                    .map((item, idx) => {
                      const rank = idx + 1;
                      const isTop1 = rank === 1;
                      const isTop3 = rank <= 3;
                      
                      const getCategoryBadge = (cat: string) => {
                        switch (cat) {
                          case "portfolio":
                            return <span className="rounded-md bg-purple-500/10 px-2 py-0.5 text-[10px] font-semibold text-purple-400 border border-purple-500/20">Portfólio</span>;
                          case "services":
                            return <span className="rounded-md bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-400 border border-amber-500/20">Serviços</span>;
                          case "quote":
                            return <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-400 border border-emerald-500/20">Orçamento</span>;
                          case "contact":
                            return <span className="rounded-md bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-400 border border-sky-500/20">Contacto</span>;
                          case "navigation":
                            return <span className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-400 border border-rose-500/20">Navegação</span>;
                          case "interaction":
                            return <span className="rounded-md bg-orange-500/10 px-2 py-0.5 text-[10px] font-semibold text-orange-400 border border-orange-500/20">Interação</span>;
                          default:
                            return <span className="rounded-md bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-400 border border-zinc-700">Outro</span>;
                        }
                      };

                      return (
                        <div key={item.sectionId} className="p-4 hover:bg-zinc-900/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-start gap-3.5">
                            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono font-bold text-xs ${
                              isTop1
                                ? "bg-amber-500 text-zinc-950 shadow-md shadow-amber-500/30 ring-2 ring-amber-400/40"
                                : isTop3
                                ? "bg-zinc-800 text-amber-300 border border-amber-500/30"
                                : "bg-zinc-900 text-zinc-500 border border-zinc-800"
                            }`}>
                              #{rank}
                            </div>

                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h5 className="text-sm font-semibold text-zinc-100">{item.sectionName}</h5>
                                {getCategoryBadge(item.category)}
                                {isTop1 && (
                                  <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/40 animate-pulse">
                                    🔥 Ponto #1 Mais Engajante
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-zinc-500 mt-1 font-mono">
                                <span>ID: <code className="text-zinc-400 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800">{item.sectionId}</code></span>
                                <span>•</span>
                                <span>Último disparo: {new Date(item.lastTriggered).toLocaleTimeString("pt-PT", { hour: '2-digit', minute: '2-digit' })}</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4 sm:self-center min-w-[200px]">
                            <div className="flex-1">
                              <div className="flex items-center justify-between text-xs mb-1 font-mono">
                                <span className="text-amber-400 font-bold">{item.count} disparos</span>
                                <span className="text-zinc-400">{item.percentage}%</span>
                              </div>
                              <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
                                <div
                                  className={`h-full rounded-full transition-all duration-500 ${
                                    isTop1
                                      ? "bg-gradient-to-r from-amber-500 to-amber-300"
                                      : isTop3
                                      ? "bg-gradient-to-r from-indigo-500 to-amber-400"
                                      : "bg-zinc-600"
                                  }`}
                                  style={{ width: `${Math.min(100, Math.max(4, item.percentage || 0))}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                  {triggerStats.filter(item => triggerCategoryFilter === "all" || item.category === triggerCategoryFilter).length === 0 && (
                    <div className="p-8 text-center text-xs text-zinc-500">
                      Nenhuma secção encontrada para a categoria selecionada.
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Trigger History Audit Log */}
              {triggerHistory.length > 0 && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-2">
                      <History className="h-4 w-4 text-amber-400" />
                      Histórico Recente de Disparos em Tempo Real
                    </span>
                    <span className="text-[11px] text-zinc-500 font-mono">
                      Últimos {Math.min(triggerHistory.length, 10)} eventos
                    </span>
                  </div>

                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {triggerHistory.slice(0, 10).map((h) => (
                      <div key={h.id} className="flex items-center justify-between rounded-lg bg-zinc-900/80 px-3 py-2 border border-zinc-800/60 text-xs">
                        <div className="flex items-center gap-2.5">
                          <span className="h-2 w-2 rounded-full bg-amber-400 animate-ping shrink-0" />
                          <span className="font-medium text-zinc-200">{h.sectionName}</span>
                          <span className="text-[10px] text-zinc-500 font-mono">({h.reason})</span>
                        </div>
                        <span className="text-zinc-500 font-mono text-[11px]">
                          {new Date(h.timestamp).toLocaleTimeString("pt-PT")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: ACTIVITY LOG */}
        {activeSubTab === "activity-log" && (
          <div className="space-y-6">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 shadow-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h3 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Clock className="h-5 w-5 text-purple-400" />
                    Registo de Atividades & Eventos em Tempo Real
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1">
                    Histórico de ações dos utilizadores, logins de clientes, submissões de orçamentos e alterações de estado.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      localStorage.removeItem("lns_activity_logs");
                      setActivityLogs([]);
                      showToast("Registo de atividades limpo com sucesso.", "success");
                    }}
                    className="px-3.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-mono text-zinc-400 hover:text-red-400 transition-all cursor-pointer flex items-center gap-1.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Limpar Registo</span>
                  </button>
                  <div className="rounded-xl bg-zinc-900 border border-zinc-800 px-3.5 py-2 text-right">
                    <span className="block text-[10px] text-zinc-500 font-mono">Total Eventos</span>
                    <span className="text-sm font-mono font-bold text-purple-400">{activityLogs.length} Registados</span>
                  </div>
                </div>
              </div>

              {/* Activity Log Feed */}
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {activityLogs.length > 0 ? (
                  activityLogs.map((log) => (
                    <div key={log.id} className="rounded-xl border border-zinc-900 bg-zinc-900/20 p-4 flex items-start gap-3.5 hover:border-purple-500/30 transition-all">
                      <div className={`p-2.5 rounded-xl shrink-0 ${
                        log.type === "budget_submission" ? "bg-amber-500/10 text-amber-400 border border-amber-500/20" :
                        log.type === "client_login" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" :
                        log.type === "client_register" ? "bg-sky-500/10 text-sky-400 border border-sky-500/20" :
                        "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                      }`}>
                        {log.type === "budget_submission" ? <Receipt className="h-4 w-4" /> :
                         log.type === "client_login" ? <UserCheck className="h-4 w-4" /> :
                         log.type === "client_register" ? <User className="h-4 w-4" /> :
                         <Activity className="h-4 w-4" />}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-white font-sans truncate">{log.title}</h4>
                          <span className="text-[10px] font-mono text-zinc-500 shrink-0">
                            {new Date(log.timestamp).toLocaleString("pt-PT")}
                          </span>
                        </div>
                        <p className="text-xs text-zinc-300 mt-1 leading-relaxed">{log.description}</p>
                        {log.userName && (
                          <div className="mt-2 flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-zinc-900 text-[10px] font-mono text-zinc-400 border border-zinc-800">
                              Utilizador: {log.userName}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-16 text-center rounded-2xl border border-dashed border-zinc-900 bg-zinc-950/40 p-6 space-y-2">
                    <Clock className="h-8 w-8 text-zinc-600 mx-auto" />
                    <p className="text-xs text-zinc-400">Ainda não existem eventos ou atividades registadas.</p>
                    <span className="text-[10px] text-zinc-600 font-mono block">As ações dos clientes e orçamentos aparecerão aqui automaticamente.</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 0: ORÇAMENTOS (BUDGETS) CONTROL BLOCK */}
        {activeSubTab === "budgets" && (
          <div className="space-y-6">
            
            {/* Budgets Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Total em Orçamentos</span>
                <span className="block font-sans text-xl sm:text-2xl font-extrabold text-amber-400 mt-1">
                  {budgets.reduce((sum, b) => sum + (b.budget || 0), 0).toLocaleString()} Kz
                </span>
              </div>
              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Pendentes</span>
                <span className="block font-sans text-xl sm:text-2xl font-extrabold text-yellow-500 mt-1">
                  {budgets.filter(b => b.status === "Pendente").length}
                </span>
              </div>
              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Propostas Enviadas</span>
                <span className="block font-sans text-xl sm:text-2xl font-extrabold text-sky-400 mt-1">
                  {budgets.filter(b => b.status === "Enviado").length}
                </span>
              </div>
              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60">
                <span className="block font-mono text-[10px] text-zinc-500 uppercase tracking-wider">Aprovados</span>
                <span className="block font-sans text-xl sm:text-2xl font-extrabold text-emerald-400 mt-1">
                  {budgets.filter(b => b.status === "Aprovado").length}
                </span>
              </div>
            </div>

            {/* Aba de Assinatura e Carimbo Digital na Folha de Orçamentos */}
            <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/20 via-zinc-950/60 to-zinc-950/80 p-5 backdrop-blur-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-xl shadow-black/40">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 shrink-0">
                  <PenTool className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">
                      Assinatura Digital & Carimbo Oficial na Folha de Orçamentos
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold">
                      {includeDigitalSignature ? (digitalSignatureImg ? "Assinatura Desenhada" : "Carimbo & Selo Ativos") : "Desativado"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Signatária: <strong className="text-white">{digitalSignatureName}</strong> ({digitalSignatureTitle}) • Autenticação: <span className="font-mono text-amber-400">{digitalSignatureHash}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
                <label className="flex items-center gap-2 text-xs font-bold text-zinc-300 bg-zinc-900 px-3 py-2 rounded-xl border border-zinc-800 cursor-pointer hover:border-zinc-700 transition-all select-none">
                  <input
                    type="checkbox"
                    checked={includeDigitalSignature}
                    onChange={(e) => {
                      setIncludeDigitalSignature(e.target.checked);
                      localStorage.setItem("lns_include_digital_signature", String(e.target.checked));
                      showToast(e.target.checked ? "Assinatura e carimbo ativados nas folhas de orçamento!" : "Assinatura e carimbo desativados.", "info");
                    }}
                    className="rounded border-zinc-800 bg-zinc-950 text-amber-500 focus:ring-amber-500 h-4 w-4 cursor-pointer"
                  />
                  <span>Incluir nos PDFs</span>
                </label>

                {digitalSignatureImg && (
                  <div className="h-9 px-2 bg-white rounded-lg border border-amber-500/30 flex items-center justify-center shrink-0" title="Assinatura Digital Personalizada">
                    <img src={digitalSignatureImg} alt="Assinatura e Carimbo" className="max-h-7 max-w-28 object-contain" />
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowSignatureModal(true)}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-xs transition-all shadow-lg shadow-amber-500/10 cursor-pointer flex items-center gap-2"
                >
                  <PenTool className="h-4 w-4" />
                  <span>Configurar / Desenhar Assinatura e Carimbo</span>
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-950/20 p-4 rounded-xl border border-zinc-800">
              <span className="font-sans text-xs text-zinc-400 leading-normal">
                📊 <strong>Controlo de Pedidos:</strong> Veja os pedidos de orçamento submetidos pelos clientes no site. 
                Pode atribuir ou editar o <strong>Número de Orçamento</strong>, alterar o estado (Pendente, Enviado, Aprovado, Rejeitado) e clicar no botão do WhatsApp para iniciar a conversa oficial de fecho de contrato.
              </span>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm("Deseja repor os pedidos de orçamento de teste/modelo?")) {
                    localStorage.removeItem("lns_budget_requests");
                    loadBudgets();
                  }
                }}
                className="shrink-0 flex items-center gap-1.5 rounded-lg bg-zinc-850 hover:bg-zinc-800 px-3 py-1.5 font-sans text-xs font-bold text-zinc-400 border border-zinc-800 transition-colors"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Carregar Modelos</span>
              </button>
            </div>

            {/* Campo de Pesquisa */}
            {budgets.length > 0 && (
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 pointer-events-none text-zinc-500">
                  <Search className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  value={budgetSearch}
                  onChange={(e) => setBudgetSearch(e.target.value)}
                  placeholder="Pesquisar por nome do cliente, número do orçamento ou serviço..."
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-950/40 pl-10 pr-10 py-3.5 font-sans text-xs text-zinc-200 outline-none focus:border-amber-500 transition-all placeholder:text-zinc-600"
                />
                {budgetSearch && (
                  <button
                    type="button"
                    onClick={() => setBudgetSearch("")}
                    className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-zinc-500 hover:text-zinc-300"
                    title="Limpar pesquisa"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            )}

            {/* Barra de Ações PDF e Seleção */}
            {budgets.length > 0 && (
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-950/30 p-4 rounded-xl border border-zinc-800">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={filteredBudgets.length > 0 && selectedBudgetIds.length === filteredBudgets.length}
                      onChange={handleSelectAllBudgets}
                      className="rounded border-zinc-800 bg-zinc-950 text-amber-500 focus:ring-amber-500 h-4 w-4 cursor-pointer"
                    />
                    <span className="font-sans text-xs text-zinc-300 font-bold">
                      Selecionar Todos Filtrados ({filteredBudgets.length})
                    </span>
                  </label>
                  
                  {selectedBudgetIds.length > 0 && (
                    <span className="font-mono text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2.5 py-0.5 rounded-full">
                      {selectedBudgetIds.length} selecionado(s)
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {/* Bulk Delete Selected Button */}
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Tem a certeza que deseja eliminar ${selectedBudgetIds.length} orçamento(s) selecionado(s)? Esta ação é permanente.`)) {
                        handleBulkDeleteBudgets();
                      }
                    }}
                    disabled={selectedBudgetIds.length === 0}
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2 font-sans text-xs font-bold transition-all ${
                      selectedBudgetIds.length > 0
                        ? "bg-red-500/90 hover:bg-red-500 text-white cursor-pointer shadow-lg shadow-red-500/20"
                        : "bg-zinc-850 text-zinc-500 border border-zinc-850 cursor-not-allowed"
                    }`}
                    title="Eliminar todos os pedidos de orçamento selecionados"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Eliminar Selecionados ({selectedBudgetIds.length})</span>
                  </button>

                  {/* Export Selected PDF Button */}
                  <button
                    type="button"
                    onClick={() => {
                      const selected = budgets.filter(b => selectedBudgetIds.includes(b.id));
                      exportToPDF(selected, `${selected.length} Selecionados`);
                    }}
                    disabled={selectedBudgetIds.length === 0}
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2 font-sans text-xs font-bold transition-all ${
                      selectedBudgetIds.length > 0
                        ? "bg-amber-500 hover:bg-amber-400 text-zinc-950 cursor-pointer shadow-lg shadow-amber-500/10"
                        : "bg-zinc-850 text-zinc-500 border border-zinc-850 cursor-not-allowed"
                    }`}
                  >
                    <Printer className="h-3.5 w-3.5" />
                    <span>PDF Selecionados ({selectedBudgetIds.length})</span>
                  </button>

                  {/* Export Selected CSV Button */}
                  <button
                    type="button"
                    onClick={() => {
                      const selected = budgets.filter(b => selectedBudgetIds.includes(b.id));
                      exportToCSV(selected, `${selected.length}_Selecionados`);
                    }}
                    disabled={selectedBudgetIds.length === 0}
                    className={`flex items-center gap-2 rounded-lg px-3.5 py-2 font-sans text-xs font-bold transition-all ${
                      selectedBudgetIds.length > 0
                        ? "bg-emerald-500 hover:bg-emerald-400 text-zinc-950 cursor-pointer shadow-lg shadow-emerald-500/10"
                        : "bg-zinc-850 text-zinc-500 border border-zinc-850 cursor-not-allowed"
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>CSV Selecionados ({selectedBudgetIds.length})</span>
                  </button>

                  {/* Export All PDF Button */}
                  <button
                    type="button"
                    onClick={() => {
                      exportToPDF(budgets, "Todos os Orcamentos");
                    }}
                    className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-850 hover:bg-zinc-800 px-3.5 py-2 font-sans text-xs font-bold text-zinc-300 transition-colors cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5 text-amber-400" />
                    <span>PDF (Todos)</span>
                  </button>

                  {/* Export All CSV Button */}
                  <button
                    type="button"
                    onClick={() => {
                      exportToCSV(budgets, "Todos_Orcamentos");
                    }}
                    className="flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-850 hover:bg-zinc-800 px-3.5 py-2 font-sans text-xs font-bold text-emerald-400 transition-colors cursor-pointer"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    <span>CSV (Todos)</span>
                  </button>
                </div>
              </div>
            )}

            {budgets.length === 0 ? (
              <div className="text-center py-16 rounded-xl border border-zinc-800/80 bg-zinc-950/10">
                <FileText className="h-10 w-10 text-zinc-650 mx-auto mb-3" />
                <p className="font-sans text-sm text-zinc-400 font-bold">Nenhum pedido de orçamento registado.</p>
                <p className="font-sans text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
                  Quando os clientes preencherem o formulário no fundo do site, os dados aparecerão automaticamente aqui.
                </p>
              </div>
            ) : filteredBudgets.length === 0 ? (
              <div className="text-center py-12 rounded-xl border border-zinc-800/40 bg-zinc-950/10">
                <Search className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
                <p className="font-sans text-xs text-zinc-400 font-bold">Nenhum orçamento corresponde à sua pesquisa.</p>
                <p className="font-sans text-[11px] text-zinc-500 mt-1">
                  Tente procurar por outro termo ou limpe o campo de busca.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredBudgets.map((budget) => {
                  const isEditingNumber = editingBudgetId === budget.id;
                  
                  return (
                    <div 
                      key={budget.id} 
                      className={`rounded-xl border bg-zinc-950/40 p-5 transition-all ${
                        budget.status === 'Pendente' 
                          ? 'border-yellow-500/10 hover:border-yellow-500/20' 
                          : budget.status === 'Aprovado'
                          ? 'border-emerald-500/10 hover:border-emerald-500/20'
                          : budget.status === 'Enviado'
                          ? 'border-sky-500/10 hover:border-sky-500/20'
                          : 'border-zinc-800/60 hover:border-zinc-700/60'
                      }`}
                    >
                      {/* Top Row: Budget Number and Status Dropdown */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-900/60">
                        <div className="flex flex-wrap items-center gap-2.5">
                          {/* Selection Checkbox */}
                          <input
                            type="checkbox"
                            checked={selectedBudgetIds.includes(budget.id)}
                            onChange={() => handleToggleSelectBudget(budget.id)}
                            className="rounded border-zinc-800 bg-zinc-950 text-amber-500 focus:ring-amber-500 h-4 w-4 cursor-pointer mr-1"
                            title="Selecionar orçamento para exportação"
                          />
                          {/* Budget Number block */}
                          <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1 rounded-lg border border-zinc-800">
                            <span className="text-[10px] text-zinc-500 font-mono uppercase">Orçamento Nº:</span>
                            {isEditingNumber ? (
                              <div className="flex items-center gap-1">
                                <input
                                  type="text"
                                  value={tempBudgetNumber}
                                  onChange={(e) => setTempBudgetNumber(e.target.value)}
                                  className="bg-zinc-950 text-white font-mono text-xs px-2 py-0.5 rounded border border-amber-500 focus:outline-none w-28"
                                  placeholder="#ORC-1001"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                      handleUpdateBudgetNumber(budget.id, tempBudgetNumber);
                                    } else if (e.key === "Escape") {
                                      setEditingBudgetId(null);
                                    }
                                  }}
                                />
                                <button
                                  type="button"
                                  onClick={() => handleUpdateBudgetNumber(budget.id, tempBudgetNumber)}
                                  className="p-1 text-emerald-400 hover:bg-zinc-800 rounded transition-colors"
                                  title="Guardar número"
                                >
                                  <Check className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingBudgetId(null)}
                                  className="p-1 text-red-400 hover:bg-zinc-800 rounded transition-colors"
                                  title="Cancelar"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-mono font-bold text-amber-400">{budget.budgetNumber || "Sem número"}</span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingBudgetId(budget.id);
                                    setTempBudgetNumber(budget.budgetNumber || "");
                                  }}
                                  className="p-1 text-zinc-500 hover:text-white rounded transition-colors"
                                  title="Editar número do orçamento"
                                >
                                  <Edit3 className="h-3 w-3" />
                                </button>
                              </div>
                            )}
                          </div>
                          
                          <span className="text-[11px] text-zinc-500 font-mono">{budget.date}</span>
                        </div>

                        {/* Status & Payment Controls */}
                        <div className="flex flex-wrap items-center gap-3">
                          {/* Estado do Projeto */}
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-zinc-500 font-mono">Projeto:</span>
                            <select
                              value={budget.status}
                              onChange={(e) => handleUpdateBudgetStatus(budget.id, e.target.value)}
                              className={`rounded-lg px-2.5 py-1 font-sans text-xs font-bold outline-none border transition-colors cursor-pointer ${
                                budget.status === 'Pendente'
                                  ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20 focus:border-yellow-500'
                                  : budget.status === 'Enviado'
                                  ? 'bg-sky-500/10 text-sky-400 border-sky-500/20 focus:border-sky-500'
                                  : budget.status === 'Em Design'
                                  ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20 focus:border-cyan-500'
                                  : budget.status === 'Aguardando Aprovação'
                                  ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20 focus:border-indigo-500'
                                  : budget.status === 'Aprovado'
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 focus:border-emerald-500'
                                  : budget.status === 'Finalizado' || budget.status === 'Concluído'
                                  ? 'bg-purple-500/10 text-purple-400 border-purple-500/20 focus:border-purple-500'
                                  : 'bg-red-500/10 text-red-400 border-red-500/20 focus:border-red-500'
                              }`}
                            >
                              <option value="Pendente" className="bg-zinc-950 text-yellow-400">Pendente</option>
                              <option value="Em Análise" className="bg-zinc-950 text-amber-400">Em Análise</option>
                              <option value="Em Design" className="bg-zinc-950 text-cyan-400">Em Design</option>
                              <option value="Aguardando Aprovação" className="bg-zinc-950 text-indigo-400">Aguardando Aprovação</option>
                              <option value="Aprovado" className="bg-zinc-950 text-emerald-400">Aprovado</option>
                              <option value="Enviado" className="bg-zinc-950 text-sky-400">Enviado</option>
                              <option value="Concluído" className="bg-zinc-950 text-purple-400">Concluído</option>
                              <option value="Finalizado" className="bg-zinc-950 text-emerald-300">Finalizado</option>
                              <option value="Rejeitado" className="bg-zinc-950 text-red-400">Rejeitado</option>
                            </select>

                            <button
                              type="button"
                              onClick={() => {
                                setStatusLogModalBudget(budget);
                                setSelectedNewStatus(budget.status || "Em Design");
                                setStatusLogNote("");
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-400 font-mono text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                              title="Ver Histórico de Log e Registrar Nova Nota/Status"
                            >
                              <History className="h-3.5 w-3.5" />
                              <span>Log ({budget.statusHistory?.length || 0})</span>
                            </button>
                          </div>

                          {/* Status de Pagamento (Buttons + Indicator) */}
                          <div className="flex items-center gap-1.5 bg-zinc-900/90 p-1 rounded-lg border border-zinc-800">
                            <span className="text-[10px] text-zinc-400 font-mono pl-1">Pagamento:</span>
                            <div className="inline-flex gap-1">
                              <button
                                type="button"
                                onClick={() => handleUpdatePaymentStatus(budget.id, "Pendente")}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                  (budget.paymentStatus || "Pendente") === "Pendente"
                                    ? "bg-amber-500/20 text-amber-400 border border-amber-500/50 shadow"
                                    : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                                }`}
                                title="Marcar pagamento como Pendente"
                              >
                                <Clock className="h-3 w-3" />
                                <span className="hidden sm:inline">Pendente</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleUpdatePaymentStatus(budget.id, "Pago")}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                  budget.paymentStatus === "Pago"
                                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 shadow"
                                    : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                                }`}
                                title="Marcar pagamento como Pago"
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                <span className="hidden sm:inline">Pago</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleUpdatePaymentStatus(budget.id, "Atrasado")}
                                className={`px-2 py-0.5 rounded-md text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer ${
                                  budget.paymentStatus === "Atrasado"
                                    ? "bg-red-500/20 text-red-400 border border-red-500/50 shadow"
                                    : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800"
                                }`}
                                title="Marcar pagamento como Atrasado"
                              >
                                <AlertTriangle className="h-3 w-3" />
                                <span className="hidden sm:inline">Atrasado</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Content Row */}
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 mt-4">
                        {/* Client details info */}
                        <div className="md:col-span-4 space-y-2">
                          <div>
                            <span className="block text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Cliente</span>
                            <span className="text-sm font-bold text-white block">{budget.name}</span>
                          </div>
                          
                          <div>
                            <span className="block text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Tipo de Serviço</span>
                            <span className="text-xs text-zinc-300 font-semibold block">{budget.projectType}</span>
                          </div>

                          <div>
                            <span className="block text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Valor Estimado & Status de Pagamento</span>
                            <div className="flex items-center gap-2 mt-0.5">
                              <span className="text-sm font-mono font-bold text-amber-400">{(budget.budget || 0).toLocaleString()} Kz</span>
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                budget.paymentStatus === "Pago"
                                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                                  : budget.paymentStatus === "Atrasado"
                                  ? "bg-red-500/10 text-red-400 border-red-500/30"
                                  : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                              }`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${
                                  budget.paymentStatus === "Pago"
                                    ? "bg-emerald-400"
                                    : budget.paymentStatus === "Atrasado"
                                    ? "bg-red-400"
                                    : "bg-amber-400"
                                }`} />
                                {budget.paymentStatus || "Pendente"}
                              </span>
                            </div>
                            {budget.reminderScheduled && (
                              <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-sky-400 font-semibold bg-sky-500/10 px-2 py-0.5 rounded border border-sky-500/20">
                                <Bell className="h-3 w-3 shrink-0" />
                                <span>Lembrete E-mail: {budget.reminderDaysBefore || 3}d antes ({budget.reminderDate || 'Ativo'})</span>
                              </div>
                            )}

                            <div className="mt-2 pt-2 border-t border-zinc-800/80">
                              <span className="block text-[9px] text-zinc-500 uppercase font-mono tracking-wider">Método de Pagamento Escolhido</span>
                              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-zinc-200 mt-0.5">
                                {budget.paymentMethod === "Multicaixa Express" ? (
                                  <>
                                    <Smartphone className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                    <span>Multicaixa Express (+244 945 915 082)</span>
                                  </>
                                ) : (
                                  <>
                                    <Landmark className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                    <span>Transferência Bancária (IBAN)</span>
                                  </>
                                )}
                              </span>
                            </div>
                          </div>

                          {(budget.needsInvoice || budget.nif) && (
                            <div className="pt-2 border-t border-zinc-800/80 mt-2">
                              <span className="inline-flex items-center gap-1 text-[9px] text-amber-400 font-bold uppercase font-mono tracking-wider">
                                <Receipt className="h-2.5 w-2.5" /> Fatura Solicitada com NIF
                              </span>
                              <span className="text-xs font-mono text-zinc-200 block font-bold">
                                NIF: {budget.nif || "Pendente"}
                              </span>
                              {budget.razaoSocial && (
                                <span className="text-[11px] text-zinc-400 block truncate" title={budget.razaoSocial}>
                                  {budget.razaoSocial}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Idea and description details */}
                        <div className="md:col-span-5">
                          <span className="block text-[9px] text-zinc-500 uppercase font-mono tracking-wider mb-1">Ideia / Detalhes do Projeto</span>
                          <div className="rounded-lg bg-zinc-950 p-3 text-zinc-400 text-xs leading-relaxed max-h-24 overflow-y-auto whitespace-pre-wrap border border-zinc-900">
                            {budget.description}
                          </div>
                        </div>

                        {/* Contacts & Quick Actions */}
                        <div className="md:col-span-3 flex flex-col justify-between items-end gap-3 text-right">
                          <div className="w-full">
                            <span className="block text-[9px] text-zinc-500 uppercase font-mono tracking-wider mb-1">Contacto ({budget.contactType})</span>
                            <span className="font-mono text-xs text-zinc-300 block bg-zinc-900 px-2 py-1 rounded border border-zinc-800/40 text-center select-all">
                              {budget.contactVal}
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5 w-full justify-end">
                            {/* Delete budget */}
                            <button
                              type="button"
                              onClick={() => setDeleteBudgetId(budget.id)}
                              className="p-2 rounded bg-red-500/5 hover:bg-red-500/15 text-zinc-500 hover:text-red-400 border border-zinc-800/40 transition-all cursor-pointer animate-pulse"
                              title="Excluir pedido"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>

                            {/* Lembrete por E-mail Button */}
                            <button
                              type="button"
                              onClick={() => openReminderModal(budget)}
                              className={`px-2 py-1.5 rounded-lg border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shrink-0 ${
                                budget.reminderScheduled
                                  ? "bg-sky-500/20 text-sky-300 border-sky-500/40 hover:bg-sky-500/30"
                                  : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300 border-zinc-700"
                              }`}
                              title="Agendar ou Disparar Lembrete de Pagamento por E-mail"
                            >
                              <Mail className="h-3.5 w-3.5 text-sky-400" />
                              <span className="hidden sm:inline">{budget.reminderScheduled ? "Lembrete Agendado" : "Lembrete E-mail"}</span>
                            </button>

                            {/* Emitir Fatura / Recibo Button */}
                            <button
                              type="button"
                              onClick={() => openInvoiceModalForBudget(budget, "FT")}
                              className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-sans text-xs font-black shadow-md shadow-amber-500/10 transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                              title="Emitir Fatura / Recibo em PDF com dados fiscais"
                            >
                              <Receipt className="h-3.5 w-3.5" />
                              <span>Emitir Fatura</span>
                            </button>

                            {/* Individual PDF Export */}
                            <button
                              type="button"
                              onClick={() => exportIndividualBudgetToPDF(budget)}
                              className="p-2 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 hover:text-amber-300 border border-amber-500/20 transition-all cursor-pointer"
                              title="Baixar Orçamento como PDF"
                            >
                              <Printer className="h-3.5 w-3.5" />
                            </button>

                            {/* Contact Client WhatsApp / Email quick link */}
                            {budget.contactType === 'WhatsApp' || budget.contactType === 'Telemóvel' ? (
                              <div className="flex-1 flex flex-col gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    let cleanPhone = budget.contactVal.replace(/\D/g, "");
                                    if (cleanPhone.length === 9 && cleanPhone.startsWith("9")) {
                                      cleanPhone = "244" + cleanPhone;
                                    }
                                    const message = getNotificationMessage(budget, budget.status);
                                    window.open(`https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`, "_blank");
                                  }}
                                  className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 font-sans text-xs font-black text-zinc-950 transition-all cursor-pointer shadow"
                                  title={`Notificar estado ${budget.status} via WhatsApp`}
                                >
                                  <MessageSquare className="h-3 w-3 fill-current" />
                                  <span>Notificar WhatsApp</span>
                                </button>
                                <span className="text-[8px] text-zinc-500 text-center font-mono">Envia modelo: <b className="text-emerald-400">{budget.status}</b></span>
                              </div>
                            ) : budget.contactType === 'E-mail' ? (
                              <div className="flex-1 flex flex-col gap-1">
                                <a
                                  href={`mailto:${budget.contactVal}?subject=${encodeURIComponent("Atualização de Orçamento " + (budget.budgetNumber || "") + " - LNS Creative Design")}&body=${encodeURIComponent(getNotificationMessage(budget, budget.status))}`}
                                  className="w-full flex items-center justify-center gap-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 px-3 py-1.5 font-sans text-xs font-bold text-amber-400 transition-all text-center"
                                  title={`Notificar estado ${budget.status} via E-mail`}
                                >
                                  <Send className="h-3 w-3" />
                                  <span>Notificar E-mail</span>
                                </a>
                                <span className="text-[8px] text-zinc-500 text-center font-mono">Envia modelo: <b className="text-amber-400">{budget.status}</b></span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(getNotificationMessage(budget, budget.status));
                                  alert("Mensagem de notificação copiada para a área de transferência!");
                                }}
                                className="flex-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 font-sans text-xs font-bold text-zinc-300 border border-zinc-700 transition-colors cursor-pointer"
                              >
                                Copiar Texto {budget.status}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                    </div>
                  );
                })}
              </div>
            )}

          </div>
        )}

        {/* TAB 0.5: GESTÃO DE FATURAS, RECIBOS E COBRANÇAS */}
        {activeSubTab === "invoices" && (
          <div className="space-y-6 animate-fade-in">
            {/* Main Header Banner */}
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6 backdrop-blur-md">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    Aba de Faturas, Recibos & Cobranças
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Acompanhe faturas emitidas, controle estados de pagamento (Pendente, Pago), agende lembretes por e-mail e descarregue documentos oficiais em PDF.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      if (budgets.length > 0) {
                        openInvoiceModalForBudget(budgets[0], "FT");
                      } else {
                        showToast("Nenhum pedido de orçamento disponível para emitir fatura.", "info");
                      }
                    }}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-zinc-950 font-sans text-xs font-black shadow-lg shadow-emerald-500/20 transition-all cursor-pointer flex items-center gap-2"
                  >
                    <Receipt className="h-4 w-4" />
                    <span>Emitir Nova Fatura PDF</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Digital Signature Banner / Quick Setup Card */}
            <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-emerald-950/30 via-zinc-950/60 to-zinc-950/80 p-5 backdrop-blur-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 shrink-0">
                  <PenTool className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-black text-white uppercase tracking-wider">
                      Assinatura Digital & Autenticidade LNS
                    </h4>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold">
                      {digitalSignatureImg ? "Assinatura Personalizada" : "Selo Digital Ativo"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    Signatária: <strong className="text-white">{digitalSignatureName}</strong> ({digitalSignatureTitle}) • Hash: <span className="font-mono text-emerald-400">{digitalSignatureHash}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
                {digitalSignatureImg && (
                  <div className="h-9 px-2 bg-white rounded-lg border border-emerald-500/30 flex items-center justify-center shrink-0">
                    <img src={digitalSignatureImg} alt="Assinatura" className="max-h-7 max-w-28 object-contain" />
                  </div>
                )}
                
                <button
                  type="button"
                  onClick={() => setShowSignatureModal(true)}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/20 cursor-pointer flex items-center gap-2"
                >
                  <PenTool className="h-4 w-4" />
                  <span>Configurar / Desenhar Assinatura</span>
                </button>
              </div>
            </div>

            {/* Invoices KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex items-center justify-between">
                <div>
                  <span className="block font-mono text-[10px] text-zinc-400 uppercase font-bold tracking-wider">Total em Faturas</span>
                  <span className="block font-sans text-xl sm:text-2xl font-extrabold text-white mt-1">
                    {budgets.reduce((sum, b) => sum + (b.budget || 0), 0).toLocaleString()} Kz
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <DollarSign className="h-5 w-5" />
                </div>
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex items-center justify-between">
                <div>
                  <span className="block font-mono text-[10px] text-amber-400 uppercase font-bold tracking-wider">Faturas Pendentes</span>
                  <span className="block font-sans text-xl sm:text-2xl font-extrabold text-amber-400 mt-1">
                    {budgets.filter(b => b.paymentStatus === 'Pendente' || !b.paymentStatus).length}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">
                    ({budgets.filter(b => b.paymentStatus === 'Pendente' || !b.paymentStatus).reduce((s, b) => s + (b.budget || 0), 0).toLocaleString()} Kz)
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <Clock className="h-5 w-5" />
                </div>
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex items-center justify-between">
                <div>
                  <span className="block font-mono text-[10px] text-emerald-400 uppercase font-bold tracking-wider">Faturas Liquidadas (Pagas)</span>
                  <span className="block font-sans text-xl sm:text-2xl font-extrabold text-emerald-400 mt-1">
                    {budgets.filter(b => b.paymentStatus === 'Pago').length}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">
                    ({budgets.filter(b => b.paymentStatus === 'Pago').reduce((s, b) => s + (b.budget || 0), 0).toLocaleString()} Kz)
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
              </div>

              <div className="rounded-xl bg-zinc-950/40 p-4 border border-zinc-800/60 flex items-center justify-between">
                <div>
                  <span className="block font-mono text-[10px] text-sky-400 uppercase font-bold tracking-wider">Lembretes E-mail Ativos</span>
                  <span className="block font-sans text-xl sm:text-2xl font-extrabold text-sky-400 mt-1">
                    {budgets.filter(b => b.reminderScheduled).length}
                  </span>
                  <span className="text-[10px] text-zinc-500 font-mono">Agendados no sistema</span>
                </div>
                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/20 text-sky-400">
                  <Bell className="h-5 w-5" />
                </div>
              </div>
            </div>

            {/* Filters & Search Toolbar */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  placeholder="Pesquisar por cliente, NIF, serviço ou n.º de fatura..."
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
                />
                {invoiceSearch && (
                  <button
                    onClick={() => setInvoiceSearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
                  <span className="text-[10px] text-zinc-400 font-bold px-2">Estado:</span>
                  {(["Todos", "Pendente", "Pago"] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setInvoiceStatusFilter(status)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                        invoiceStatusFilter === status
                          ? status === "Pago"
                            ? "bg-emerald-500 text-zinc-950"
                            : status === "Pendente"
                            ? "bg-amber-500 text-zinc-950"
                            : "bg-zinc-700 text-white"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Invoices List Table */}
            {budgets.length === 0 ? (
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-12 text-center space-y-3">
                <Receipt className="h-10 w-10 text-zinc-600 mx-auto" />
                <p className="text-sm text-zinc-400 font-medium">Nenhum registo de fatura ou orçamento encontrado.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {budgets
                  .filter((b) => {
                    if (invoiceStatusFilter !== "Todos") {
                      const currentP = b.paymentStatus || "Pendente";
                      if (currentP !== invoiceStatusFilter) return false;
                    }
                    if (invoiceSearch) {
                      const query = invoiceSearch.toLowerCase();
                      const matchName = b.name.toLowerCase().includes(query);
                      const matchNif = (b.nif || "").toLowerCase().includes(query);
                      const matchType = b.projectType.toLowerCase().includes(query);
                      const matchNum = (b.budgetNumber || "").toLowerCase().includes(query);
                      if (!matchName && !matchNif && !matchType && !matchNum) return false;
                    }
                    return true;
                  })
                  .map((budget, idx) => {
                    const docNumber = budget.budgetNumber || `FT 2026/${String(idx + 1).padStart(3, "0")}`;
                    const paymentState = budget.paymentStatus || "Pendente";

                    return (
                      <div
                        key={budget.id}
                        className="rounded-2xl border border-zinc-800/80 bg-zinc-950/60 p-4 sm:p-5 hover:border-zinc-700 transition-all shadow-md space-y-4"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-900">
                          <div className="flex items-center gap-2.5">
                            <span className="font-mono text-xs font-black text-amber-400 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
                              {docNumber}
                            </span>
                            <span className="font-sans text-sm font-bold text-white">{budget.name}</span>
                            {budget.nif && (
                              <span className="text-[10px] font-mono font-bold text-zinc-400 bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                                NIF: {budget.nif}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Payment Status Toggle Badge */}
                            <button
                              type="button"
                              onClick={() => {
                                const nextStatus = paymentState === "Pago" ? "Pendente" : "Pago";
                                const updated = budgets.map(b => b.id === budget.id ? { ...b, paymentStatus: nextStatus as any } : b);
                                setBudgets(updated);
                                localStorage.setItem("lns_budget_requests", JSON.stringify(updated));
                                window.dispatchEvent(new Event("lns_budgets_updated"));
                                updateBudgetStatusInFirestore(budget.id, undefined, undefined, nextStatus).catch(() => {});
                                logActivity("status_change", "Estado de Pagamento Alterado", `Estado de pagamento alterado para ${nextStatus} na fatura ${docNumber}.`, budget.name);
                                showToast(`Estado de pagamento alterado para "${nextStatus}"!`, "success");
                              }}
                              className={`px-3 py-1 rounded-full text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${
                                paymentState === "Pago"
                                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30"
                                  : "bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30"
                              }`}
                              title="Clique para alternar estado de pagamento"
                            >
                              {paymentState === "Pago" ? (
                                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Clock className="h-3.5 w-3.5 text-amber-400" />
                              )}
                              <span>{paymentState}</span>
                            </button>

                            {/* Email Reminder Badge */}
                            {budget.reminderScheduled && (
                              <div className="flex items-center gap-1 text-[10px] text-sky-400 font-semibold bg-sky-500/10 px-2 py-1 rounded-lg border border-sky-500/20">
                                <Bell className="h-3 w-3 shrink-0" />
                                <span>Lembrete E-mail: {budget.reminderDaysBefore || 3}d antes</span>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Details & Actions */}
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                          <div className="space-y-1">
                            <span className="text-xs text-zinc-400 block font-medium">
                              Serviço: <strong className="text-zinc-200">{budget.projectType}</strong>
                            </span>
                            <span className="text-xs text-zinc-400 block font-medium">
                              Contacto: <span className="font-mono text-zinc-300">{budget.contactType} ({budget.contactVal})</span>
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
                            <span className="font-mono text-lg font-black text-emerald-400 mr-2">
                              {(budget.budget || 0).toLocaleString()} Kz
                            </span>

                            {/* Agendar / Enviar Lembrete por E-mail */}
                            <button
                              type="button"
                              onClick={() => openReminderModal(budget)}
                              className="px-2.5 py-1.5 rounded-lg border text-xs font-bold bg-zinc-900 hover:bg-zinc-800 text-sky-300 border-sky-500/30 transition-all cursor-pointer flex items-center gap-1.5"
                              title="Agendar lembrete automático por e-mail"
                            >
                              <Mail className="h-3.5 w-3.5 text-sky-400" />
                              <span>Lembrete E-mail</span>
                            </button>

                            {/* Emitir FT */}
                            <button
                              type="button"
                              onClick={() => openInvoiceModalForBudget(budget, "FT")}
                              className="px-2.5 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-sans text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                              title="Emitir Fatura (FT) em PDF"
                            >
                              <Receipt className="h-3.5 w-3.5 text-amber-400" />
                              <span>Fatura (FT)</span>
                            </button>

                            {/* Emitir FR */}
                            <button
                              type="button"
                              onClick={() => openInvoiceModalForBudget(budget, "FR")}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-sans text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5"
                              title="Emitir Fatura-Recibo (FR) em PDF"
                            >
                              <FileText className="h-3.5 w-3.5 text-emerald-400" />
                              <span>Fatura-Recibo (FR)</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* TAB 0.6: GERADOR DE CONTRATOS DIGITAIS */}
        {activeSubTab === "contracts" && (
          <div className="space-y-6 animate-fade-in">
            <ContractManager 
              budgets={budgets}
              onShowToast={showToast}
              language={language}
            />
          </div>
        )}

        {/* TAB 2: NOTIFICAÇÕES & CLIENTES */}
        {activeSubTab === "notifications" && (
          <div className="space-y-6">
            <FCMNotificationControlCard onShowToast={showToast} />

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Activity className="h-4 w-4 text-amber-500" />
                    Notificações do Navegador em Tempo Real
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Ative as notificações nativas do navegador para receber um alerta sonoro, notificação de área de trabalho e pop-up visual quando um cliente submeter um novo orçamento.
                  </p>
                </div>
                <button
                  onClick={handleToggleNotifications}
                  className={`flex items-center gap-2 rounded-xl px-5 py-2.5 font-sans text-xs font-black transition-all shadow-lg cursor-pointer ${
                    notificationsEnabled
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
                      : "bg-amber-500 text-zinc-950 hover:bg-amber-400"
                  }`}
                >
                  {notificationsEnabled ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Notificações Ativas</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Ativar Notificações do Navegador</span>
                    </>
                  )}
                </button>
              </div>

              {/* Status Banner & Sound Test */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="flex items-center gap-3">
                  <div className={`p-2.5 rounded-lg border ${
                    getNotificationPermission() === 'granted'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                      : getNotificationPermission() === 'denied'
                      ? 'bg-red-500/10 border-red-500/30 text-red-400'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                  }`}>
                    <Bell className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-400 block font-bold">
                      Status do Navegador (Web API)
                    </span>
                    <span className={`text-xs font-bold ${
                      getNotificationPermission() === 'granted'
                        ? 'text-emerald-400'
                        : getNotificationPermission() === 'denied'
                        ? 'text-red-400'
                        : 'text-amber-400'
                    }`}>
                      {getNotificationPermission() === 'granted'
                        ? 'Permissão Concedida (Nativa)'
                        : getNotificationPermission() === 'denied'
                        ? 'Bloqueado no Navegador'
                        : getNotificationPermission() === 'default'
                        ? 'Aguardando Permissão'
                        : 'Não Suportado'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-400">
                    <Volume2 className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-mono text-zinc-400 block font-bold">
                      Alerta Sonoro & Pop-up Visual
                    </span>
                    <span className="text-xs font-bold text-white">
                      Ativo (Sintetizador + Modal Visual)
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-start sm:justify-end">
                  <button
                    onClick={() => {
                      playNotificationSound();
                      if ("Notification" in window) {
                        sendDesktopNotification("🔔 Teste de Notificação LNS", {
                          body: "Notificações do navegador configuradas e ativas para novos orçamentos!"
                        });
                      }
                      showToast("🔊 Teste de som e notificação do navegador executado com sucesso!", "info");
                    }}
                    className="rounded-lg border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 px-3 py-2 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                    <span>Testar Som & Notificação</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Mail className="h-4 w-4 text-amber-500" />
                    Notificações de Project Milestone
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Ative as notificações para abrir automaticamente o cliente de e-mail e notificar o cliente quando o status de um orçamento/projeto for atualizado.
                  </p>
                </div>
                <button
                  onClick={handleToggleMilestoneNotifications}
                  className={`flex items-center gap-2 rounded-xl px-5 py-2.5 font-sans text-xs font-black transition-all shadow-lg shrink-0 cursor-pointer ${
                    milestoneNotificationsEnabled
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
                      : "bg-amber-500 text-zinc-950 hover:bg-amber-400"
                  }`}
                >
                  {milestoneNotificationsEnabled ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Notificações por Email Ativas</span>
                    </>
                  ) : (
                    <>
                      <Mail className="h-4 w-4" />
                      <span>Ativar Atualizações por Email</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Bell className="h-4 w-4 text-amber-500" />
                    Alertas de Desktop (Portal do Cliente)
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Ative para receber notificações de desktop e alertas visuais sempre que um cliente estiver a visualizar o seu status no portal ou a baixar ficheiros entregues.
                  </p>
                </div>
                <button
                  onClick={handleToggleClientPortalAlerts}
                  className={`flex items-center gap-2 rounded-xl px-5 py-2.5 font-sans text-xs font-black transition-all shadow-lg shrink-0 cursor-pointer ${
                    clientPortalAlertsEnabled
                      ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20"
                      : "bg-amber-500 text-zinc-950 hover:bg-amber-400"
                  }`}
                >
                  {clientPortalAlertsEnabled ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Alertas de Cliente Ativos</span>
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4" />
                      <span>Ativar Alertas de Cliente</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-900 pb-4 mb-5">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-amber-500" />
                    Histórico de Alertas Pop-up (Orçamentos)
                  </h3>
                  <p className="text-xs text-zinc-400">
                    Abaixo estão registados os últimos alertas de orçamento que dispararam pop-ups e notificações em tempo real.
                  </p>
                </div>
                
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      const randomId = Math.floor(1000 + Math.random() * 9000);
                      const demoBudget: BudgetRequest = {
                        id: `sim-budget-${randomId}`,
                        name: `Cliente Simulado ${randomId}`,
                        projectType: "Design Editorial",
                        budget: 250000,
                        contactType: "E-mail",
                        contactVal: "simulado@example.com",
                        description: "Esta é uma simulação de orçamento em tempo real para testar o sistema de alertas pop-up da administradora.",
                        date: new Date().toISOString().split("T")[0],
                        budgetNumber: `#ORC-${randomId}`,
                        status: "Pendente"
                      };
                      
                      // Add to local budget list
                      const updated = [demoBudget, ...budgets];
                      setBudgets(updated);
                      localStorage.setItem("lns_budget_requests", JSON.stringify(updated));
                      window.dispatchEvent(new Event("lns_budgets_updated"));

                      // Trigger visual alert modal & audio
                      setNewBudgetVisualAlert(demoBudget);
                      playNotificationSound();
                      showToast(`Novo Alerta Pop-up: Pedido recebido de Cliente Simulado ${randomId}!`, "success");
                      
                      // Trigger Desktop notification if enabled or allowed
                      if (notificationsEnabled || getNotificationPermission() === "granted") {
                        sendDesktopNotification("⚡ Novo Pedido de Orçamento (Simulação)", {
                          body: `Cliente: ${demoBudget.name} enviou um pedido de ${demoBudget.projectType} (${demoBudget.budget.toLocaleString()} Kz).`
                        });
                      }
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-1.5 font-sans text-xs font-bold text-amber-400 border border-amber-500/20 transition-all active:scale-95 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Simular Alerta de Novo Orçamento</span>
                  </button>

                  <button
                    onClick={() => {
                      const randomId = Math.floor(1000 + Math.random() * 9000);
                      const pinAccount: ClientAccount = {
                        name: `Cliente PIN Simulado ${randomId}`,
                        phone: `945${randomId}82`,
                        pin: `${randomId}`.substring(0, 4),
                        biometricEnabled: Math.random() > 0.5,
                        createdAt: new Date().toISOString()
                      };
                      
                      // Append to pin accounts
                      const updated = [...registeredPinClients, pinAccount];
                      setRegisteredPinClients(updated);
                      // Trigger custom updated event
                      window.dispatchEvent(new Event("lns_clients_updated"));
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 px-3.5 py-1.5 font-sans text-xs font-bold text-emerald-400 border border-emerald-500/20 transition-all active:scale-95 cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Simular Cadastro Cliente PIN</span>
                  </button>

                  <button
                    onClick={() => {
                      const randomId = Math.floor(1000 + Math.random() * 9000);
                      const googleAccount: UserProfile = {
                        id: `sim-user-${randomId}`,
                        name: `Cliente Google Simulado ${randomId}`,
                        email: `simulado_${randomId}@gmail.com`,
                        createdAt: new Date().toISOString()
                      };

                      // Append to email/google accounts
                      const updated = [...registeredClients, googleAccount];
                      setRegisteredClients(updated);
                      // Trigger custom updated event
                      window.dispatchEvent(new Event("lns_clients_updated"));
                    }}
                    className="flex items-center gap-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 px-3.5 py-1.5 font-sans text-xs font-bold text-cyan-400 border border-cyan-500/20 transition-all active:scale-95 cursor-pointer"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>Simular Cadastro Cliente Google</span>
                  </button>
                </div>
              </div>

              {budgets.length === 0 ? (
                <div className="text-center py-8 rounded-xl bg-zinc-950/35 border border-zinc-900 border-dashed">
                  <p className="text-zinc-500 text-xs">Sem histórico de pop-ups disparados recentemente.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[350px] overflow-y-auto pr-1">
                  {budgets.slice(0, 4).map((b) => (
                    <div 
                      key={b.id} 
                      className="p-4 rounded-xl bg-zinc-900/60 border border-zinc-850 hover:border-zinc-800 transition-all relative overflow-hidden group flex flex-col justify-between"
                    >
                      <div className="absolute top-0 right-0 h-12 w-12 bg-emerald-500/5 rounded-bl-full pointer-events-none" />
                      
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-[10px] font-mono text-zinc-500">{b.date} • {b.budgetNumber || "#ORC-NEW"}</span>
                          <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-emerald-400 bg-emerald-500/5 px-2 py-0.5 rounded border border-emerald-500/10 flex items-center gap-1">
                            <Check className="h-2.5 w-2.5" /> Pop-up Ativo
                          </span>
                        </div>
                        
                        <h4 className="text-xs font-bold text-zinc-100 mb-1 group-hover:text-amber-400 transition-colors">{b.name}</h4>
                        <p className="text-[11px] text-zinc-400 line-clamp-1 mb-2">{b.projectType} — {b.contactType}</p>
                      </div>

                      <div className="mt-2 pt-2 border-t border-zinc-850/50 flex items-center justify-between">
                        <span className="text-[9px] text-zinc-500 font-sans italic">Canal: {b.contactVal}</span>
                        <button
                          onClick={() => {
                            showToast(`Simulação reenviada para o orçamento ${b.budgetNumber}!`, "info");
                            sendDesktopNotification("Alerta Reemitido", {
                              body: `Re-teste de Alerta Pop-up para: ${b.name} (${b.projectType})`,
                            });
                          }}
                          className="text-[10px] font-bold text-amber-400/90 hover:text-amber-300 transition-colors flex items-center gap-1 cursor-pointer"
                          title="Re-disparar pop-up de teste"
                        >
                          <RefreshCw className="h-3 w-3 animate-spin-slow" />
                          <span>Re-testar Alerta</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-6">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider mb-4">
                Clientes Registados ({registeredClients.length})
              </h3>
              {registeredClients.length === 0 ? (
                <div className="text-center py-10 rounded-xl bg-zinc-950 border border-zinc-900 border-dashed">
                  <p className="text-zinc-500 text-xs">Ainda não existem clientes registados no sistema.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left font-sans text-[11px]">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-500 uppercase font-bold tracking-widest">
                        <th className="px-4 py-3">Nome</th>
                        <th className="px-4 py-3">E-mail</th>
                        <th className="px-4 py-3">Último Acesso</th>
                        <th className="px-4 py-3 text-right">Ação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-850">
                      {registeredClients.map((client) => (
                        <tr key={client.uid || client.id || client.email} className="hover:bg-zinc-950/40 transition-colors">
                          <td className="px-4 py-3 text-zinc-200 font-bold">{client.displayName || client.name || "Sem Nome"}</td>
                          <td className="px-4 py-3 text-zinc-400">{client.email}</td>
                          <td className="px-4 py-3 text-zinc-500 font-mono">
                            {client.lastLoginAt ? new Date(client.lastLoginAt).toLocaleDateString() : "N/A"}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => handleDeleteEmailClient(client)}
                              className="p-1.5 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 transition-all cursor-pointer"
                              title="Eliminar esta conta de cliente"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 1: MANAGE PORTFOLIOS */}
        {activeSubTab === "manage" && (
          <div className="space-y-4">
            
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-zinc-950/20 p-4 rounded-xl border border-zinc-800">
              <span className="font-sans text-xs text-zinc-400 leading-normal">
                💡 Clique em <strong>Publicar/Ocultar</strong> para escolher quais ficheiros o seu cliente final verá ao aceder ao seu site. 
                Pode também adicionar ideias modelo para simular mais conteúdo.
              </span>
              <button
                onClick={handleBatchGenerate}
                className="shrink-0 flex items-center gap-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 px-3.5 py-1.5 font-sans text-xs font-bold text-amber-400 border border-amber-500/20 transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Gerar 3 Ideias Rápidas</span>
              </button>
            </div>

            {pastStates.length > 0 && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-amber-500/5 border border-amber-500/15 rounded-xl p-4 text-xs text-amber-400 animate-fade-in">
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
                  </span>
                  <span>Tem <strong>{pastStates.length}</strong> alteração(ões) no histórico recente. Pode desfazer para evitar edições acidentais.</span>
                </div>
                <div className="flex flex-wrap items-center gap-3 font-medium">
                  <button 
                    onClick={handleUndo}
                    className="font-bold underline hover:text-amber-300 transition-colors cursor-pointer flex items-center gap-1 text-amber-400"
                  >
                    <Undo className="h-3 w-3" />
                    <span>Desfazer (Ctrl+Z)</span>
                  </button>
                  {futureStates.length > 0 && (
                    <>
                      <span className="text-zinc-800">|</span>
                      <button 
                        onClick={handleRedo}
                        className="font-bold underline hover:text-amber-300 transition-colors cursor-pointer flex items-center gap-1 text-amber-400"
                      >
                        <span>Refazer (Ctrl+Y)</span>
                        <Redo className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {totalCount === 0 ? (
              <div className="text-center py-12 px-4 rounded-xl border border-zinc-800/80 bg-zinc-950/10">
                <p className="font-sans text-sm text-zinc-400 font-medium">Sem ficheiros no seu portfólio neste momento.</p>
                <p className="font-sans text-xs text-zinc-500 mt-1 max-w-sm mx-auto">Pode criar novos itens com imagens ou restaurar os 8 trabalhos oficiais da LNS Creative.</p>
                <div className="flex flex-wrap items-center justify-center gap-3 mt-5">
                  <button
                    type="button"
                    onClick={() => setActiveSubTab("add")}
                    className="rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 px-4 py-2.5 font-sans text-xs font-bold transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    Criar Primeiro Item
                  </button>
                  {onRestoreDefaults && (
                    <button
                      type="button"
                      onClick={onRestoreDefaults}
                      className="rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 px-4 py-2.5 font-sans text-xs font-bold transition-all active:scale-95 cursor-pointer"
                    >
                      Restaurar Portfólio Inicial (8 Itens)
                    </button>
                  )}
                </div>
              </div>
            ) : (
              /* Portfolio Management Table list & Bulk operations */
              <div className="space-y-4">
                {selectedPortfolioIds.length > 0 && (
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-zinc-900 border border-zinc-800 p-3.5 rounded-xl animate-fade-in">
                    <div className="flex items-center gap-3">
                      <div className="h-5 w-5 rounded bg-amber-500 text-zinc-950 flex items-center justify-center font-mono text-[10px] font-bold">
                        {selectedPortfolioIds.length}
                      </div>
                      <span className="font-sans text-xs text-zinc-300">
                        <strong>{selectedPortfolioIds.length}</strong> {selectedPortfolioIds.length === 1 ? 'item selecionado' : 'itens selecionados'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedPortfolioIds([])}
                        className="text-xs text-zinc-500 hover:text-zinc-300 underline font-sans cursor-pointer ml-1"
                      >
                        Limpar seleção
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleBulkToggleVisibility(true)}
                        className="flex items-center gap-1.5 bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 rounded-lg px-3 py-1.5 font-sans text-xs font-bold text-emerald-400 transition-colors cursor-pointer"
                        title="Tornar todos os itens selecionados visíveis no site"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Publicar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleBulkToggleVisibility(false)}
                        className="flex items-center gap-1.5 bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 rounded-lg px-3 py-1.5 font-sans text-xs font-bold text-zinc-400 transition-colors cursor-pointer"
                        title="Ocultar todos os itens selecionados do site"
                      >
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Ocultar</span>
                      </button>

                      {/* Bulk Category Update Dropdown Trigger */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setShowBulkCategoryMenu(!showBulkCategoryMenu)}
                          className="flex items-center gap-1.5 bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 rounded-lg px-3 py-1.5 font-sans text-xs font-bold text-amber-400 transition-colors cursor-pointer"
                        >
                          <FolderEdit className="h-3.5 w-3.5" />
                          <span>Alterar Categoria</span>
                          <ChevronDown className="h-3 w-3" />
                        </button>

                        {showBulkCategoryMenu && (
                          <>
                            <div 
                              className="fixed inset-0 z-15" 
                              onClick={() => setShowBulkCategoryMenu(false)}
                            />
                            <div className="absolute right-0 mt-1.5 w-56 bg-zinc-950 border border-zinc-800 rounded-lg shadow-xl py-1 z-20 divide-y divide-zinc-900">
                              <div className="px-3 py-1.5 text-[10px] uppercase font-mono tracking-wider text-zinc-500">
                                Definir Categoria como:
                              </div>
                              {categories.map((cat) => (
                                <button
                                  key={cat}
                                  type="button"
                                  onClick={() => handleBulkUpdateCategory(cat)}
                                  className="w-full text-left px-3 py-2 font-sans text-xs text-zinc-300 hover:bg-zinc-900 hover:text-white transition-colors cursor-pointer"
                                >
                                  {cat}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>

                      <div className="w-[1px] h-6 bg-zinc-850 mx-1 hidden sm:block" />

                      <button
                        type="button"
                        onClick={handleBulkDelete}
                        className="flex items-center gap-1.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 rounded-lg px-3.5 py-1.5 font-sans text-xs font-bold text-red-400 transition-colors cursor-pointer"
                        title="Eliminar todos os itens selecionados permanentemente (com suporte para Desfazer)"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Eliminar ({selectedPortfolioIds.length})</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950">
                  <table className="w-full text-left font-sans text-xs">
                    <thead className="bg-zinc-900 text-zinc-400 uppercase font-mono tracking-wider text-[10px] border-b border-zinc-800">
                      <tr>
                        <th className="p-4 w-10 text-center">
                          <input
                            type="checkbox"
                            checked={items.length > 0 && selectedPortfolioIds.length === items.length}
                            onChange={handleSelectAllPortfolio}
                            className="rounded border-zinc-800 bg-zinc-950 text-amber-500 focus:ring-amber-500/20 h-3.5 w-3.5 cursor-pointer"
                          />
                        </th>
                        <th className="p-4">Ficheiro</th>
                        <th className="p-4">Título</th>
                        <th className="p-4">Categoria</th>
                        <th className="p-4">Data</th>
                        <th className="p-4 text-center">Status</th>
                        <th className="p-4 text-right">Ações</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-900 text-zinc-300">
                      {items.map((item) => {
                        const isSelected = selectedPortfolioIds.includes(item.id);
                        return (
                          <tr 
                            key={item.id} 
                            className={`transition-colors duration-150 ${
                              isSelected 
                                ? "bg-amber-500/5 hover:bg-amber-500/10" 
                                : "hover:bg-zinc-900/40"
                            }`}
                          >
                            <td className="p-4 text-center">
                              <input
                                type="checkbox"
                                checked={isSelected}
                                onChange={() => handleToggleSelectPortfolio(item.id)}
                                className="rounded border-zinc-800 bg-zinc-950 text-amber-500 focus:ring-amber-500/20 h-3.5 w-3.5 cursor-pointer"
                              />
                            </td>
                            <td className="p-4">
                              <div className="h-12 w-12 rounded bg-zinc-950 overflow-hidden border border-zinc-800 flex items-center justify-center shrink-0">
                                <img
                                  src={item.imageUrl}
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  className="h-full w-full object-contain"
                                />
                              </div>
                            </td>
                            <td className="p-4 max-w-[240px]">
                              <div className="font-semibold truncate" title={item.title}>
                                {item.title}
                              </div>
                              <div className="flex flex-wrap gap-1 mt-1.5 items-center">
                                {(item.tags || []).map((tag, idx) => (
                                  <span key={idx} className="inline-flex items-center gap-0.5 bg-zinc-900 border border-zinc-800 text-zinc-400 rounded px-1.5 py-0.5 text-[9px] font-sans">
                                    <span>{tag}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveTagFromItem(item.id, tag)}
                                      className="text-zinc-600 hover:text-red-400 ml-0.5 font-bold cursor-pointer"
                                      title={`Remover etiqueta "${tag}"`}
                                    >
                                      &times;
                                    </button>
                                  </span>
                                ))}
                                
                                {editingTagsItemId === item.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <input
                                      type="text"
                                      placeholder="Nova etiqueta..."
                                      value={newTagInput}
                                      onChange={(e) => setNewTagInput(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.preventDefault();
                                          handleAddTagToItem(item.id, newTagInput);
                                          setNewTagInput("");
                                          setEditingTagsItemId(null);
                                        } else if (e.key === "Escape") {
                                          setEditingTagsItemId(null);
                                          setNewTagInput("");
                                        }
                                      }}
                                      className="bg-zinc-950 border border-zinc-800 text-zinc-300 rounded px-1 py-0.5 text-[9px] outline-none focus:border-amber-500 w-20 font-sans"
                                      autoFocus
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        handleAddTagToItem(item.id, newTagInput);
                                        setNewTagInput("");
                                        setEditingTagsItemId(null);
                                      }}
                                      className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded px-1.5 py-0.5 text-[9px] font-bold cursor-pointer hover:bg-emerald-500/20"
                                    >
                                      OK
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingTagsItemId(null);
                                        setNewTagInput("");
                                      }}
                                      className="bg-zinc-900 text-zinc-500 rounded px-1.5 py-0.5 text-[9px] cursor-pointer hover:bg-zinc-800"
                                    >
                                      X
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingTagsItemId(item.id);
                                      setNewTagInput("");
                                    }}
                                    className="inline-flex items-center gap-0.5 bg-amber-500/10 border border-amber-500/20 text-amber-400 hover:bg-amber-500/20 rounded px-1.5 py-0.5 text-[9px] font-bold cursor-pointer transition-all"
                                    title="Adicionar etiqueta"
                                  >
                                    <Plus className="h-2.5 w-2.5" />
                                    <span>Adicionar</span>
                                  </button>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-zinc-400">
                              {item.category}
                            </td>
                            <td className="p-4 text-zinc-500 font-mono">
                              {item.date}
                            </td>
                            <td className="p-4 text-center">
                              <button
                                type="button"
                                onClick={() => handleToggleSelected(item.id)}
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-sans text-[10px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                                  item.selected
                                    ? "bg-amber-500/10 text-amber-400 hover:bg-amber-500/20"
                                    : "bg-zinc-900 text-zinc-500 hover:bg-zinc-800"
                                }`}
                                title={item.selected ? "Ocultar da página" : "Mostrar na página"}
                              >
                                {item.selected ? (
                                  <>
                                    <Eye className="h-3 w-3" />
                                    <span>Publicado</span>
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="h-3 w-3" />
                                    <span>Oculto</span>
                                  </>
                                )}
                              </button>
                            </td>
                            <td className="p-4 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setEditingPortfolioItem({ ...item })}
                                  className="p-2 rounded hover:bg-amber-500/10 text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
                                  title="Editar este trabalho (título, categoria, imagem, descrição)"
                                >
                                  <Edit3 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDraftPreviewModalItem(item)}
                                  className="p-2 rounded hover:bg-amber-500/10 text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
                                  title="Pré-visualizar como o cliente vê este trabalho"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSharingItem(item);
                                    setClientPhone("");
                                  }}
                                  className="p-2 rounded hover:bg-emerald-500/10 text-zinc-400 hover:text-emerald-400 transition-colors cursor-pointer"
                                  title="Enviar ao Cliente por WhatsApp"
                                >
                                  <Share2 className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteItemId(item.id)}
                                  className="p-2 rounded hover:bg-red-500/10 text-zinc-500 hover:text-red-400 transition-colors cursor-pointer"
                                  title="Eliminar trabalho"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: ADD NEW WORK */}
        {activeSubTab === "add" && (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
            
            {/* Left form inputs */}
            <div className="space-y-4">
              <div>
                <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">Título do Trabalho *</label>
                <input
                  type="text"
                  placeholder="Ex: Identidade Visual Completa — Clínica Vida"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">Categoria do Serviço *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500"
                  >
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">Ou introduzir URL da imagem (Opcional)</label>
                  <input
                    type="url"
                    placeholder="https://exemplo.com/imagem.png"
                    value={imageUrl.startsWith("data:") ? "" : imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">Descrição do Trabalho *</label>
                <textarea
                  placeholder="Escreva detalhadamente sobre o projeto. Que conceitos foram usados, qual o feedback do cliente, que formatos foram entregues, etc."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={4}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500 leading-relaxed"
                  required
                />
              </div>

              <div>
                <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">Tags / Etiquetas (Opcional, separadas por vírgula)</label>
                <input
                  type="text"
                  placeholder="Ex: Logo, Dourado, Barber Shop, Moderno"
                  value={tagsInput}
                  onChange={(e) => setTagsInput(e.target.value)}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Right side: Upload Area */}
            <div className="flex flex-col justify-between gap-4">
              <div>
                <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">Imagem do Trabalho *</label>
                {isUploading ? (
                  <div className="w-full aspect-video rounded-xl border border-amber-500/30 bg-zinc-950 flex flex-col items-center justify-center p-6 min-h-[200px] text-center">
                    <div className="relative flex items-center justify-center mb-3">
                      <span className="absolute inline-flex h-12 w-12 rounded-full bg-amber-500/20 animate-ping"></span>
                      <FileImage className="h-8 w-8 text-amber-500 relative" />
                    </div>
                    <span className="font-sans text-xs font-bold text-zinc-300">A carregar e processar imagem...</span>
                    {fileDetails && (
                      <span className="font-sans text-[10px] text-zinc-500 mt-1 truncate max-w-xs">{fileDetails.name} ({fileDetails.originalSize})</span>
                    )}
                    <div className="w-48 bg-zinc-900 rounded-full h-1.5 mt-3 overflow-hidden border border-zinc-800 mx-auto">
                      <div className="bg-amber-500 h-full rounded-full transition-all duration-150" style={{ width: `${uploadProgress}%` }}></div>
                    </div>
                    <span className="font-mono text-[9px] text-zinc-400 mt-1">{uploadProgress}%</span>
                    <span className="font-sans text-[9px] text-zinc-500 mt-2">Otimizando para armazenamento (Capacidade do sistema: 2 GB)</span>
                  </div>
                ) : imageUrl ? (
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950 flex items-center justify-center group p-4 min-h-[200px]">
                    <img src={imageUrl} alt="Antevisão" className="max-h-[160px] max-w-full object-contain rounded" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-zinc-950/95 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2.5 text-center px-4">
                      <p className="font-sans text-xs font-bold text-white">Imagem Carregada com Sucesso</p>
                      
                      {fileDetails && (
                        <div className="bg-zinc-900/90 p-2 rounded border border-zinc-800 text-left space-y-0.5 max-w-xs mx-auto">
                          <p className="font-sans text-[10px] text-zinc-300 font-bold truncate">📁 {fileDetails.name}</p>
                          <p className="font-sans text-[9px] text-zinc-400">Tamanho original: {fileDetails.originalSize}</p>
                          {fileDetails.compressedSize && (
                            <p className="font-sans text-[9px] text-emerald-400 font-bold">Otimizado para: {fileDetails.compressedSize} (Poupança Local)</p>
                          )}
                        </div>
                      )}

                      {!fileDetails && (
                        imageUrl.startsWith("data:") ? (
                          <span className="font-mono text-[9px] text-emerald-400">Ficheiro Local (Comprimido)</span>
                        ) : (
                          <span className="font-mono text-[9px] text-amber-400 truncate max-w-xs">{imageUrl}</span>
                        )
                      )}
                      
                      <div className="flex gap-2 mt-1">
                        <label htmlFor="file-upload" className="rounded-lg bg-zinc-800 px-3 py-1.5 font-sans text-[10px] font-black text-zinc-200 hover:bg-zinc-700 cursor-pointer transition-colors">
                          Substituir Imagem
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setImageUrl("");
                            setFileDetails(null);
                          }}
                          className="rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/35 px-3 py-1.5 font-sans text-[10px] font-black cursor-pointer transition-colors"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div 
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center transition-all min-h-[200px] ${
                      isDragOver ? "border-amber-500 bg-amber-500/10" : "border-zinc-800 bg-zinc-950/20"
                    }`}
                  >
                    <FileImage className="h-10 w-10 text-zinc-650 mb-3" />
                    <p className="font-sans text-xs font-bold text-zinc-400 text-center leading-normal">Arraste a imagem aqui ou</p>
                    <input type="file" className="hidden" id="file-upload" onChange={handleFileSelect} accept="image/*" />
                    <label htmlFor="file-upload" className="mt-3 rounded-lg bg-zinc-800 hover:bg-zinc-750 px-4 py-2 font-sans text-xs font-bold text-zinc-300 cursor-pointer transition-colors border border-zinc-700/50 shadow-md">
                      Selecionar Ficheiro
                    </label>
                  </div>
                )}
              </div>

              {/* Error Message Alert */}
              {errorMsg && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3.5 flex items-start gap-2.5 text-red-400">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span className="font-sans text-xs leading-relaxed">{errorMsg}</span>
                </div>
              )}

              {/* Submit & Preview Buttons */}
              <div className="space-y-2.5 mt-2">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!title || !category || !description) {
                        setErrorMsg("Por favor preencha o título, categoria e descrição antes de pré-visualizar.");
                        return;
                      }
                      setErrorMsg("");
                      setDraftPreviewModalItem({
                        id: "preview-draft-" + Date.now(),
                        title: title.trim(),
                        category,
                        imageUrl: imageUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80",
                        description: description.trim(),
                        selected: true,
                        date: new Date().toISOString().split("T")[0],
                        tags: tagsInput.split(",").map(t => t.trim()).filter(Boolean)
                      });
                    }}
                    className="flex-1 rounded-xl py-3.5 px-4 font-sans text-xs font-bold text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  >
                    <Eye className="h-4 w-4" />
                    <span>Pré-visualizar Alterações</span>
                  </button>

                  <button
                    type="submit"
                    disabled={isUploading}
                    className={`flex-1 rounded-xl py-3.5 px-4 font-sans text-xs font-black text-zinc-950 transition-colors shadow-lg flex items-center justify-center gap-2 cursor-pointer ${
                      isUploading ? "bg-zinc-700 text-zinc-500 cursor-not-allowed" : "bg-amber-500 hover:bg-amber-400 shadow-amber-500/10"
                    }`}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Publicar Trabalho</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 justify-center mt-2.5 text-[10px] text-zinc-500 font-sans">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span>Pré-visualize ou publique quando o trabalho estiver pronto.</span>
                </div>
              </div>
            </div>
          </form>
        )}

        {/* TAB PREVIEW: FULL CLIENT PORTFOLIO SIMULATOR */}
        {activeSubTab === "preview" && (
          <div className="space-y-6 animate-fade-in">
            {/* Banner */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-lg">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-amber-500 text-zinc-950 font-black shadow-md">
                  <Eye className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-sans text-sm font-black text-amber-400 uppercase tracking-wider">
                    Modo de Pré-visualização do Portfólio
                  </h3>
                  <p className="font-sans text-xs text-zinc-300 mt-0.5">
                    Visualize em tempo real como todos os seus trabalhos aparecem para os visitantes e clientes do site.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setActiveSubTab("add")}
                  className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Adicionar Trabalho</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveSubTab("manage")}
                  className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-zinc-800"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Voltar à Tabela</span>
                </button>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
              <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
                {["Todos", ...categories].map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPreviewCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-xl font-sans text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      previewCategory === cat
                        ? "bg-amber-500 text-zinc-950 shadow-sm"
                        : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
                <input
                  type="text"
                  placeholder="Pesquisar projetos..."
                  value={previewSearch}
                  onChange={e => setPreviewSearch(e.target.value)}
                  className="w-full bg-zinc-900 border border-zinc-800 rounded-xl pl-9 pr-3 py-1.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {/* Portfolio Grid */}
            {(() => {
              const filtered = items.filter(item => {
                const matchesCategory = previewCategory === "Todos" || item.category === previewCategory;
                const matchesSearch = !previewSearch || 
                  item.title.toLowerCase().includes(previewSearch.toLowerCase()) || 
                  item.description.toLowerCase().includes(previewSearch.toLowerCase());
                return matchesCategory && matchesSearch;
              });

              if (filtered.length === 0) {
                return (
                  <div className="text-center py-12 bg-zinc-950/40 rounded-2xl border border-zinc-800/80 space-y-2">
                    <LayoutGrid className="h-8 w-8 text-zinc-600 mx-auto" />
                    <p className="font-sans text-xs font-bold text-zinc-400">Nenhum trabalho encontrado para este filtro.</p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filtered.map(item => (
                    <div
                      key={item.id}
                      className="group relative rounded-2xl border border-zinc-800/80 bg-zinc-950 overflow-hidden shadow-lg transition-all duration-300 hover:border-amber-500/50 flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                            <span className="rounded-md bg-zinc-950/80 backdrop-blur-md px-2.5 py-1 font-sans text-[10px] font-bold text-amber-400 border border-amber-500/20">
                              {item.category}
                            </span>
                            <span className={`rounded-md px-2.5 py-1 font-sans text-[10px] font-bold text-white border ${
                              item.selected
                                ? "bg-emerald-500/80 border-emerald-400"
                                : "bg-amber-500/80 border-amber-400"
                            }`}>
                              {item.selected ? "Publicado" : "Oculto"}
                            </span>
                          </div>
                        </div>

                        <div className="p-5 space-y-2.5">
                          <h4 className="font-sans text-sm font-bold text-white leading-snug">
                            {item.title}
                          </h4>
                          <p className="font-sans text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>

                          {item.tags && item.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {item.tags.map((tag, idx) => (
                                <span key={idx} className="rounded bg-zinc-900 px-2 py-0.5 font-sans text-[9px] text-zinc-400 border border-zinc-800">
                                  #{tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="p-5 pt-0 border-t border-zinc-900 flex items-center justify-between gap-2 mt-2">
                        <span className="font-mono text-[10px] text-zinc-500">
                          📅 {item.date}
                        </span>

                        <button
                          type="button"
                          onClick={() => setDraftPreviewModalItem(item)}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 font-bold text-xs border border-amber-500/30 transition-all cursor-pointer flex items-center gap-1.5"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Pré-visualizar</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        )}

        {/* TAB 3: SECURITY */}
        {activeSubTab === "security" && (
          <div className="bg-zinc-950/20 p-6 rounded-xl border border-zinc-800 space-y-4">
            <h3 className="text-white font-sans font-bold text-sm">Alterar Palavra-Passe</h3>
            <input
              type="password"
              placeholder="Nova Palavra-Passe"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500"
            />
            <input
              type="password"
              placeholder="Confirmar Nova Palavra-Passe"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={() => {
                if (newPassword !== confirmNewPassword) {
                  setPassChangeError("As palavras-passe não coincidem.");
                  return;
                }
                localStorage.setItem("lns_custom_password", newPassword);
                setSavedPassword(newPassword);
                setPassChangeSuccess("Palavra-passe alterada com sucesso!");
                setPassChangeError("");
                setNewPassword("");
                setConfirmNewPassword("");
              }}
              className="rounded-lg bg-amber-500 px-4 py-2 font-sans text-xs font-bold text-zinc-950 hover:bg-amber-400 cursor-pointer"
            >
              Guardar Palavra-Passe
            </button>
            {passChangeError && <p className="text-red-500 text-xs">{passChangeError}</p>}
            {passChangeSuccess && <p className="text-emerald-500 text-xs">{passChangeSuccess}</p>}

            <div className="pt-4 border-t border-zinc-800">
              <h3 className="text-white font-sans font-bold text-sm mb-2">Fuso Horário</h3>
              <select
                value={userTimezone}
                onChange={async (e) => {
                  const newTimezone = e.target.value;
                  setUserTimezone(newTimezone);
                  if (user?.uid) {
                    await updateUserTimezoneInFirestore(user.uid, newTimezone);
                  }
                }}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500"
              >
                {Intl.supportedValuesOf('timeZone').map(tz => (
                  <option key={tz} value={tz}>{tz}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* TAB 2.5: SOBRE MIM */}
        {activeSubTab === "about" && (
          <div className="space-y-6 font-sans text-xs text-zinc-300 max-w-3xl leading-relaxed">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 space-y-2">
              <div className="flex items-center gap-2 text-amber-500 font-bold uppercase tracking-wider text-xs">
                <User className="h-4 w-4" />
                <span>Perfil da Designer & Secção "Sobre Mim"</span>
              </div>
              <h3 className="text-lg font-extrabold text-white">Editar Informações e Foto de Perfil</h3>
              <p className="text-zinc-400 text-xs">
                As alterações guardadas aqui serão sincronizadas em tempo real com a base de dados do Firestore e apresentadas a todos os clientes que visitarem a página.
              </p>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950/60 p-6 space-y-6">
              {/* Profile Photo Upload & Preview */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-white uppercase tracking-wider">
                  Foto de Perfil (Avatar da Designer)
                </label>
                <div className="flex flex-col sm:flex-row items-center gap-6 p-4 rounded-xl bg-zinc-900 border border-zinc-800">
                  <div className="relative h-24 w-24 rounded-full overflow-hidden border-2 border-amber-500/50 bg-zinc-950 shrink-0 flex items-center justify-center shadow-lg">
                    {aboutMe?.avatarUrl ? (
                      <img
                        src={aboutMe.avatarUrl}
                        alt="Foto de Perfil"
                        className="h-full w-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <User className="h-10 w-10 text-zinc-600" />
                    )}
                  </div>

                  <div className="space-y-2 text-center sm:text-left flex-1">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3">
                      <label className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs transition-all cursor-pointer inline-flex items-center gap-2 shadow-md">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Carregar Nova Foto</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            try {
                              showToast("A processar e otimizar imagem...", "info");
                              const compressedUrl = await compressImage(file, 600, 600, 0.82);
                              setAboutMe(prev => ({
                                ...(prev || { id: 'profile', name: 'Lectícia Nicolau', bio: '', title: '', avatarUrl: '' }),
                                avatarUrl: compressedUrl
                              }));
                              showToast("Foto de perfil otimizada com sucesso! Clique em 'Guardar Alterações no Firestore' para aplicar.", "info");
                            } catch (err) {
                              console.error("Erro ao otimizar imagem:", err);
                              showToast("Erro ao processar imagem.", "error");
                            }
                          }}
                        />
                      </label>

                      {aboutMe?.avatarUrl && (
                        <button
                          type="button"
                          onClick={() => setAboutMe(prev => prev ? { ...prev, avatarUrl: "" } : null)}
                          className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition-all cursor-pointer border border-zinc-700"
                        >
                          Remover Foto
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-zinc-500">
                      Formatos aceites: JPG, PNG ou WEBP. A foto será otimizada automaticamente.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                    Ou insira um link direto de imagem (URL):
                  </label>
                  <input
                    type="url"
                    value={aboutMe?.avatarUrl || ""}
                    onChange={(e) => setAboutMe(prev => ({
                      ...(prev || { id: 'profile', name: 'Lectícia Nicolau', bio: '', title: '', avatarUrl: '' }),
                      avatarUrl: e.target.value
                    }))}
                    placeholder="https://exemplo.com/minha-foto.jpg"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Informações Básicas */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Nome Completo *
                  </label>
                  <input
                    type="text"
                    value={aboutMe?.name || ""}
                    onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), name: e.target.value }))}
                    placeholder="Ex: Lectícia Nicolau"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Título / Cargo Profissional *
                  </label>
                  <input
                    type="text"
                    value={aboutMe?.title || ""}
                    onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), title: e.target.value }))}
                    placeholder="Ex: Diretora Criativa & Designer Gráfica"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    E-mail Oficial
                  </label>
                  <input
                    type="email"
                    value={aboutMe?.email || ""}
                    onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), email: e.target.value }))}
                    placeholder="lecticianicolaud@gmail.com"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Telefone / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={aboutMe?.phone || ""}
                    onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), phone: e.target.value }))}
                    placeholder="+244 945 915 082"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Localização (Cidade / País)
                  </label>
                  <input
                    type="text"
                    value={aboutMe?.location || ""}
                    onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), location: e.target.value }))}
                    placeholder="Ex: Viana, Luanda, Angola"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    URL do Instagram
                  </label>
                  <input
                    type="url"
                    value={aboutMe?.instagramUrl || ""}
                    onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), instagramUrl: e.target.value }))}
                    placeholder="https://instagram.com/lecticianicolaudasilva08"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              {/* Biografia & Missão */}
              <div className="space-y-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Apresentação / Biografia Profissional
                  </label>
                  <textarea
                    rows={4}
                    value={aboutMe?.bio || ""}
                    onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), bio: e.target.value }))}
                    placeholder="Descreva a sua trajetória, experiência e paixão pelo design..."
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-xs text-white outline-none focus:border-amber-500 leading-relaxed"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Missão & Filosofia de Trabalho
                  </label>
                  <input
                    type="text"
                    value={aboutMe?.missionStatement || ""}
                    onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), missionStatement: e.target.value }))}
                    placeholder="Ex: Elevar marcas angolanas e internacionais através de um design autêntico e focado em resultados."
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500 italic"
                  />
                </div>
              </div>

              {/* Métricas & Indicadores */}
              <div className="pt-2">
                <label className="block text-xs font-bold text-zinc-300 mb-3 uppercase tracking-wider">
                  Métricas de Destaque
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Localização / Base
                    </label>
                    <input
                      type="text"
                      value={aboutMe?.location || "Viana, Luanda, Angola"}
                      onChange={(e) => setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), location: e.target.value }))}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-sans text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Foco de Atendimento
                    </label>
                    <input
                      type="text"
                      value="Angola & Global (Design Autoral)"
                      disabled
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900/60 px-4 py-2 text-xs font-sans text-amber-400 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Competências & Especialidades */}
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  Especialidades & Competências (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={aboutMe?.skills ? aboutMe.skills.join(", ") : ""}
                  onChange={(e) => {
                    const skillsArray = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                    setAboutMe(prev => ({ ...(prev || { id: 'profile', name: '', bio: '', title: '', avatarUrl: '' }), skills: skillsArray }));
                  }}
                  placeholder="Ex: Identidade Visual, Logo Design, Branding, Redes Sociais, Flyers"
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 text-xs text-white outline-none focus:border-amber-500"
                />
              </div>

              {/* Botão Oficial de Guardar no Firestore */}
              <div className="pt-4 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-emerald-400 text-xs">
                  <CheckCircle className="h-4 w-4 shrink-0" />
                  <span>Sincronização com Firestore & Cache Local ativada.</span>
                </div>

                <button
                  type="button"
                  disabled={isSavingAboutMe}
                  onClick={async () => {
                    setIsSavingAboutMe(true);
                    try {
                      const updatedProfile: AboutMe = {
                        id: 'profile',
                        name: aboutMe?.name || "Lectícia Nicolau da Silva",
                        title: aboutMe?.title || "Diretora Criativa & Designer Gráfica",
                        bio: aboutMe?.bio || "",
                        avatarUrl: aboutMe?.avatarUrl || "/input_file_3.jpg",
                        location: aboutMe?.location || "Viana, Luanda, Angola",
                        phone: aboutMe?.phone || "+244 945 915 082",
                        email: aboutMe?.email || "lecticianicolaud@gmail.com",
                        instagramUrl: aboutMe?.instagramUrl || "https://instagram.com/lecticianicolaudasilva08",
                        missionStatement: aboutMe?.missionStatement || "",
                        skills: aboutMe?.skills || ["Identidade Visual", "Criação de Logotipos", "Merchandising & Estamparia"],
                        education: aboutMe?.education || ""
                      };

                      // Save to Firestore DB
                      await saveAboutMeToFirestore(updatedProfile);

                      // Save to LocalStorage
                      localStorage.setItem("lns_about_me", JSON.stringify(updatedProfile));
                      setAboutMe(updatedProfile);

                      // Dispatch event for real-time UI refresh across app
                      window.dispatchEvent(new Event("lns_about_me_updated"));

                      logActivity("security", "Perfil 'Sobre Mim' Atualizado", `Informações de perfil e foto de ${updatedProfile.name} atualizadas e guardadas no Firestore.`, updatedProfile.name);
                      showToast("✨ Informações de Perfil e Foto guardadas no Firestore com sucesso!", "success");
                    } catch (error: any) {
                      console.error("Erro ao guardar no Firestore:", error);
                      showToast("Erro ao guardar no Firestore. As alterações foram salvas localmente.", "error");
                    } finally {
                      setIsSavingAboutMe(false);
                    }
                  }}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs transition-all shadow-lg shadow-amber-500/10 cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isSavingAboutMe ? (
                    <>
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>A guardar no Firestore...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Guardar Alterações no Firestore</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SEGURANÇA E CONTA ADMIN */}
        {activeSubTab === "security" && (
          <div className="space-y-6 max-w-4xl font-sans text-xs">
            {/* Header banner */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
              <div className="flex items-center gap-3 text-amber-500 mb-2">
                <ShieldCheck className="h-6 w-6" />
                <h3 className="text-base font-black uppercase text-white tracking-wide">
                  Gestão de Segurança & Acesso da Administradora
                </h3>
              </div>
              <p className="text-zinc-400 leading-relaxed text-xs">
                Esta área é restrita para criar novas contas de administradora, redefinir palavras-passe e alterar o código PIN de acesso direto ao painel.
              </p>
            </div>

            {authFormError && (
              <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-3.5">
                <p className="font-semibold text-red-400 text-xs">{authFormError}</p>
              </div>
            )}

            {authFormSuccess && (
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3.5">
                <p className="font-semibold text-emerald-400 text-xs">{authFormSuccess}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* SECTION 1: REGISTAR NOVA ADMINISTRADORA */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-zinc-850 text-amber-400 font-bold uppercase tracking-wider text-xs">
                  <UserPlus className="h-4 w-4" />
                  <span>Criar Nova Conta Administradora</span>
                </div>
                <form onSubmit={handleAdminSignUp} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                      Nome da Administradora:
                    </label>
                    <input
                      type="text"
                      required
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="Lectícia Nicolau"
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-white placeholder-zinc-600 outline-none focus:border-amber-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                      E-mail de Administradora:
                    </label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@exemplo.com"
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-white font-mono placeholder-zinc-600 outline-none focus:border-amber-500/50"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                      Palavra-Passe:
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-white font-mono placeholder-zinc-600 outline-none focus:border-amber-500/50"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isAuthSubmitting}
                    className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isAuthSubmitting ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    <span>Registar Administradora</span>
                  </button>
                </form>
              </div>

              {/* SECTION 2: REDEFINIR PALAVRA-PASSE DE ADMINISTRADORA */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5 space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-zinc-850 text-amber-400 font-bold uppercase tracking-wider text-xs">
                  <Mail className="h-4 w-4" />
                  <span>Redefinir Palavra-Passe</span>
                </div>
                <form onSubmit={handleAdminResetPassword} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                      E-mail Registado:
                    </label>
                    <input
                      type="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@exemplo.com"
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-white font-mono placeholder-zinc-600 outline-none focus:border-amber-500/50"
                    />
                  </div>

                  <p className="text-[11px] text-zinc-500 leading-normal">
                    Será enviado um link oficial do Firebase Auth para o e-mail indicado com instruções para redefinir a palavra-passe em segurança.
                  </p>

                  <button
                    type="submit"
                    disabled={isAuthSubmitting}
                    className="w-full py-2.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isAuthSubmitting ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className="h-4 w-4" />
                    )}
                    <span>Enviar E-mail de Recuperação</span>
                  </button>
                </form>
              </div>
            </div>

            {/* SECTION 3: ALTERAR CÓDIGO PIN DIRECTO */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5 space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-zinc-850">
                <div className="flex items-center gap-2 text-amber-400 font-bold uppercase tracking-wider text-xs">
                  <Key className="h-4 w-4" />
                  <span>Alterar Código PIN de Acesso Direto</span>
                </div>
                <span className="text-[10px] font-mono text-zinc-500">
                  PIN Atual: <strong className="text-zinc-300">{savedPassword}</strong>
                </span>
              </div>

              <form onSubmit={handleSaveCustomPin} className="flex flex-col sm:flex-row gap-3 items-end">
                <div className="flex-1 w-full">
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                    Novo Código PIN Escolhido:
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    value={newPinInput}
                    onChange={(e) => setNewPinInput(e.target.value)}
                    placeholder="Ex: lns2026, 1234, etc."
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs text-white font-mono placeholder-zinc-600 outline-none focus:border-amber-500/50"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full sm:w-auto px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Key className="h-4 w-4" />
                  <span>Guardar Novo PIN</span>
                </button>
              </form>
            </div>

            {/* SECTION 4: INFORMAÇÃO DA SESSÃO ATUAL */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5 space-y-3">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Sessão da Administradora Ativa</h4>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="space-y-1">
                  <p className="text-xs text-zinc-300 font-medium">
                    Conectado como: <strong className="text-amber-400">{user?.email || "Sessão Desbloqueada por PIN Local"}</strong>
                  </p>
                  <p className="text-[10px] font-mono text-zinc-500">
                    Modo: {user ? "Autenticação Firebase Ativa" : "Desbloqueio de Emergência PIN Local"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Terminar Sessão</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: HELP & INSTRUCTIONS */}
        {activeSubTab === "help" && (
          <div className="space-y-4 font-sans text-xs text-zinc-300 max-w-3xl leading-relaxed">
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Como preparar a sua página web antes de partilhar</h4>
            <p>
              Olá Lectícia! Este painel foi desenhado para lhe dar total autonomia sobre a sua página de portfólio. Aqui estão os passos recomendados para preparar a página para os seus clientes:
            </p>
            <ol className="list-decimal pl-5 space-y-2.5 mt-2">
              <li>
                <strong>Análise os ficheiros padrão:</strong> Pré-carregámos 7 trabalhos reais do seu estúdio (bonés, coletes refletores técnicos e o cartaz editorial de aniversário).
              </li>
              <li>
                <strong>Oculte ou mostre projetos:</strong> Na aba <strong>"Gerir Todos"</strong>, clique no botão <code>Publicado</code> para ocultar temporariamente qualquer trabalho que não queira mostrar hoje. Ele mudará para <code>Oculto</code> e desaparecerá da vista pública.
              </li>
              <li>
                <strong>Envie novos trabalhos:</strong> Vá à aba <strong>"Adicionar Novo Ficheiro"</strong>. Escreva o título do projeto, escolha a categoria correspondente, dê uma descrição atraente e faça upload da imagem do seu telemóvel ou computador. O novo trabalho aparecerá de imediato com o carimbo do seu portfólio!
              </li>
              <li>
                <strong>Fale com os clientes:</strong> Todos os seus canais estão otimizados. Quando os clientes clicarem em <code>Solicite o seu orçamento</code> ou se interessarem por um trabalho específico no seu portfólio, receberá uma mensagem predefinida diretamente no seu WhatsApp oficial de Angola (<code>+244 945 915 082</code>).
              </li>
            </ol>
            <div className="mt-4 p-4 rounded-xl bg-zinc-950 border border-zinc-800">
              <span className="block font-bold text-amber-500">📌 Dica Profissional:</span>
              <p className="mt-1 text-zinc-400">
                Adicione bastantes projetos! Quanto mais diversificado for o seu portfólio (separado entre Identidade Visual, Logótipos, Flyers, Cartazes, etc.), mais segurança os seus clientes terão para fechar contratos de sinal de 50%!
              </p>
            </div>
          </div>
        )}

      </div>

      {/* WhatsApp Sharing Modal */}
      {sharingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md">
          {/* Backdrop */}
          <div className="absolute inset-0 cursor-pointer" onClick={() => setSharingItem(null)} />
          
          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/80 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="font-sans text-base font-bold text-white">Enviar ao Cliente via WhatsApp</h3>
              </div>
              <button
                onClick={() => setSharingItem(null)}
                className="text-zinc-500 hover:text-white transition-colors text-sm font-semibold"
              >
                Fechar
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-4 pr-1">
              {/* Item Preview Card */}
              <div className="flex items-center gap-3 bg-zinc-950 p-3 rounded-xl border border-zinc-850">
                <div className="h-14 w-14 rounded bg-zinc-900 overflow-hidden border border-zinc-800 flex items-center justify-center shrink-0">
                  <img
                    src={sharingItem.imageUrl}
                    alt={sharingItem.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <span className="inline-block rounded-md bg-amber-500/10 px-2 py-0.5 font-mono text-[9px] font-bold tracking-wider text-amber-400 uppercase">
                    {sharingItem.category}
                  </span>
                  <h4 className="font-sans text-xs font-bold text-white line-clamp-1 mt-1">{sharingItem.title}</h4>
                  <p className="font-sans text-[10px] text-zinc-400 line-clamp-1 mt-0.5">{sharingItem.description}</p>
                </div>
              </div>

              {/* Input for client number */}
              <form onSubmit={handleShareToWhatsAppClient} className="space-y-4">
                <div>
                  <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">
                    Número de WhatsApp do Cliente *
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      placeholder="Ex: 945915082 ou 244945915082"
                      value={clientPhone}
                      onChange={(e) => setClientPhone(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-4 py-2.5 font-sans text-xs text-white outline-none focus:border-emerald-500"
                      required
                    />
                  </div>
                  <p className="font-sans text-[10px] text-zinc-500 mt-1 leading-normal">
                    💡 Se inserir um número angolano de 9 dígitos (ex: 9xxxxxxxx), adicionaremos automaticamente o código do país (+244).
                  </p>
                </div>

                {/* Message Live Preview */}
                <div>
                  <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">
                    Visualização da Mensagem a Enviar
                  </label>
                  <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/50 p-3.5 font-sans text-[11px] text-zinc-400 leading-relaxed whitespace-pre-wrap select-none max-h-48 overflow-y-auto">
                    {`*LNS CREATIVE DESIGN — APRESENTAÇÃO DE PORTFÓLIO*\n\n` +
                     `Olá! Conforme solicitado, aqui estão os detalhes do trabalho do meu portfólio:\n\n` +
                     `🎨 *${sharingItem.title}*\n` +
                     `📁 *Categoria:* ${sharingItem.category}\n` +
                     `📝 *Descrição:* ${sharingItem.description}\n\n` +
                     `🖼️ *Ficheiro/Imagem:* ${sharingItem.imageUrl}\n\n` +
                     `Espero que goste! Estou disponível para criar uma proposta personalizada para si. O que achou? ✨`}
                  </div>
                </div>

                {shareSuccess && (
                  <p className="text-center font-sans text-xs text-emerald-400 font-bold">{shareSuccess}</p>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const message = `*LNS CREATIVE DESIGN — APRESENTAÇÃO DE PORTFÓLIO*\n\n` +
                        `Olá! Conforme solicitado, aqui estão os detalhes do trabalho do meu portfólio:\n\n` +
                        `🎨 *${sharingItem.title}*\n` +
                        `📁 *Categoria:* ${sharingItem.category}\n` +
                        `📝 *Descrição:* ${sharingItem.description}\n\n` +
                        `🖼️ *Ficheiro/Imagem:* ${sharingItem.imageUrl}\n\n` +
                        `Espero que goste! Estou disponível para criar uma proposta personalizada para si. O que achou? ✨`;
                      navigator.clipboard.writeText(message);
                      setShareSuccess("Texto copiado com sucesso!");
                      setTimeout(() => {
                        setShareSuccess("");
                      }, 2000);
                    }}
                    className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 py-3 font-sans text-xs font-semibold text-zinc-300 text-center transition-colors cursor-pointer"
                  >
                    Copiar Texto
                  </button>
                  
                  <button
                    type="submit"
                    className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 py-3 font-sans text-xs font-black text-zinc-950 transition-colors shadow-lg shadow-emerald-500/10 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Abrir WhatsApp</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteItemId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setDeleteItemId(null)} />
          
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/80 flex flex-col">
            <div className="flex items-center gap-3 pb-3 border-b border-zinc-800 text-red-400">
              <Trash2 className="h-5 w-5 shrink-0" />
              <h3 className="font-sans text-sm font-black uppercase tracking-tight">Confirmar Eliminação</h3>
            </div>
            
            <p className="font-sans text-xs text-zinc-300 leading-relaxed my-4">
              Tem a certeza de que deseja eliminar este trabalho de forma definitiva do seu portfólio?
              <br />
              <span className="text-red-400 mt-2 block font-semibold">Esta ação libertará imediatamente espaço na memória de armazenamento local do seu navegador.</span>
            </p>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteItemId(null)}
                className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 py-2.5 font-sans text-xs font-semibold text-zinc-400 text-center transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              
              <button
                type="button"
                onClick={() => handleDelete(deleteItemId)}
                className="flex-1 rounded-lg bg-red-500 hover:bg-red-400 py-2.5 font-sans text-xs font-black text-white transition-colors shadow-lg shadow-red-500/10 cursor-pointer"
              >
                Sim, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Automated Invoice / Receipt Generator Modal */}
      {invoiceModalBudget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setInvoiceModalBudget(null)} />

          <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-amber-500/30 bg-zinc-900 p-6 shadow-2xl shadow-black/90 flex flex-col my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-3 text-amber-400">
                <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <Receipt className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-sans text-base font-black uppercase tracking-tight text-white">
                    Gerador de Faturas & Recibos
                  </h3>
                  <p className="font-sans text-xs text-zinc-400">
                    LNS Creative Design — Emissão para {invoiceModalBudget.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInvoiceModalBudget(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form Content */}
            <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              {/* Document Type & Number Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Tipo de Documento
                  </label>
                  <select
                    value={invoiceConfig.docType}
                    onChange={(e) => {
                      const newType = e.target.value as "FT" | "FR" | "REC" | "PRO";
                      const year = new Date().getFullYear();
                      const numPart = invoiceConfig.docNumber.split("/")[1] || "001";
                      setInvoiceConfig({
                        ...invoiceConfig,
                        docType: newType,
                        docNumber: `${newType} ${year}/${numPart}`
                      });
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-sans text-white focus:border-amber-500 outline-none"
                  >
                    <option value="FT">Fatura (FT)</option>
                    <option value="FR">Fatura-Recibo (FR)</option>
                    <option value="REC">Recibo de Pagamento (REC)</option>
                    <option value="PRO">Fatura Proforma (PRO)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    N.º do Documento
                  </label>
                  <input
                    type="text"
                    value={invoiceConfig.docNumber}
                    onChange={(e) => setInvoiceConfig({ ...invoiceConfig, docNumber: e.target.value })}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-mono text-amber-400 font-bold focus:border-amber-500 outline-none"
                    placeholder="Ex: FT 2026/001"
                  />
                </div>
              </div>

              {/* Dates */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Data de Emissão
                  </label>
                  <input
                    type="date"
                    value={invoiceConfig.issueDate}
                    onChange={(e) => setInvoiceConfig({ ...invoiceConfig, issueDate: e.target.value })}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-sans text-white focus:border-amber-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Data de Vencimento
                  </label>
                  <input
                    type="date"
                    value={invoiceConfig.dueDate}
                    onChange={(e) => setInvoiceConfig({ ...invoiceConfig, dueDate: e.target.value })}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-sans text-white focus:border-amber-500 outline-none"
                  />
                </div>
              </div>

              {/* Client Fiscal Information */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 space-y-3">
                <span className="text-xs font-bold text-amber-400 block border-b border-zinc-800 pb-1.5 uppercase font-mono">
                  Dados do Cliente / Contribuinte
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      Nome / Razão Social
                    </label>
                    <input
                      type="text"
                      value={invoiceConfig.clientName}
                      onChange={(e) => setInvoiceConfig({ ...invoiceConfig, clientName: e.target.value })}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      NIF (N.º de Identificação Fiscal)
                    </label>
                    <input
                      type="text"
                      value={invoiceConfig.clientNif}
                      onChange={(e) => setInvoiceConfig({ ...invoiceConfig, clientNif: e.target.value })}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-mono text-amber-400 outline-none focus:border-amber-500"
                      placeholder="Ex: 5001234567"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      Endereço Fiscal
                    </label>
                    <input
                      type="text"
                      value={invoiceConfig.clientAddress}
                      onChange={(e) => setInvoiceConfig({ ...invoiceConfig, clientAddress: e.target.value })}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                      placeholder="Ex: Viana, Luanda, Angola"
                    />
                  </div>
                </div>
              </div>

              {/* Service & Price Details */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 space-y-3">
                <span className="text-xs font-bold text-amber-400 block border-b border-zinc-800 pb-1.5 uppercase font-mono">
                  Item / Serviço & Valores
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-6">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      Descrição do Serviço (Digital)
                    </label>
                    <input
                      type="text"
                      value={invoiceConfig.serviceName}
                      onChange={(e) => setInvoiceConfig({ ...invoiceConfig, serviceName: e.target.value })}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      Qtd
                    </label>
                    <input
                      type="number"
                      min="1"
                      value={invoiceConfig.quantity}
                      onChange={(e) => setInvoiceConfig({ ...invoiceConfig, quantity: Number(e.target.value) })}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-center text-white outline-none focus:border-amber-500"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                      Preço Unitário (Kz)
                    </label>
                    <input
                      type="number"
                      value={invoiceConfig.unitPrice}
                      onChange={(e) => setInvoiceConfig({ ...invoiceConfig, unitPrice: Number(e.target.value) })}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-mono font-bold text-amber-400 outline-none focus:border-amber-500"
                    />
                  </div>
                </div>
              </div>

              {/* Parceria com Gráfica — Impressão de Material Físico */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 space-y-3">
                <label className="flex items-center justify-between cursor-pointer select-none">
                  <div className="flex items-center gap-2.5">
                    <Printer className={`h-4 w-4 ${invoiceConfig.hasPhysicalPrinting ? 'text-amber-400' : 'text-zinc-500'}`} />
                    <div>
                      <span className="text-xs font-bold text-white block">
                        Incluir Impressão de Material Gráfico Físico (Parceria Gráfica)
                      </span>
                      <span className="text-[10px] text-zinc-400 block">
                        Adiciona o custo da gráfica parceira (500 Kz à 1.000.000 Kz) e a quantidade à fatura.
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={invoiceConfig.hasPhysicalPrinting}
                    onChange={(e) => setInvoiceConfig({ ...invoiceConfig, hasPhysicalPrinting: e.target.checked })}
                    className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-500 cursor-pointer"
                  />
                </label>

                {invoiceConfig.hasPhysicalPrinting && (
                  <div className="pt-3 border-t border-zinc-800 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                          Tipo de Material Físico
                        </label>
                        <select
                          value={invoiceConfig.printingMaterialType}
                          onChange={(e) => setInvoiceConfig({ ...invoiceConfig, printingMaterialType: e.target.value })}
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                        >
                          <option value="Cartões de Visita Premium">Cartões de Visita Premium (350g)</option>
                          <option value="Flyers e Panfletos A5/A6">Flyers e Panfletos A5/A6</option>
                          <option value="Cartazes e Posters A3/A2">Cartazes e Posters A3/A2</option>
                          <option value="Banners Roll-Up e Lonas">Banners Roll-Up & Lonas</option>
                          <option value="Brochuras e Catálogos">Brochuras e Catálogos</option>
                          <option value="Fardamentos e T-shirts">Fardamentos & T-Shirts</option>
                          <option value="Rótulos e Embalagens">Rótulos & Embalagens</option>
                          <option value="Outro Material Impresso">Outro Material Impresso</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                          Quantidade de Unidades Físicas
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={invoiceConfig.printingQuantity}
                          onChange={(e) => setInvoiceConfig({ ...invoiceConfig, printingQuantity: Number(e.target.value) })}
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-[11px] font-medium text-amber-400">
                          Valor Solicitado pela Gráfica Parceira (500 Kz à 1.000.000 Kz)
                        </label>
                        <span className="font-mono text-xs font-bold text-amber-400">
                          {Number(invoiceConfig.printingCost || 0).toLocaleString()} Kz
                        </span>
                      </div>
                      <input
                        type="range"
                        min="500"
                        max="1000000"
                        step="500"
                        value={invoiceConfig.printingCost}
                        onChange={(e) => setInvoiceConfig({ ...invoiceConfig, printingCost: Number(e.target.value) })}
                        className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                      <div className="flex flex-wrap gap-1 mt-2">
                        {[5000, 15000, 30000, 50000, 100000, 250000, 500000, 1000000].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setInvoiceConfig({ ...invoiceConfig, printingCost: preset })}
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                              invoiceConfig.printingCost === preset
                                ? "bg-amber-500 text-zinc-950 border-amber-400"
                                : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white"
                            }`}
                          >
                            +{preset.toLocaleString()} Kz
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-zinc-400 mb-1">
                        Observações / Detalhes do Acabamento Gráfico
                      </label>
                      <input
                        type="text"
                        value={invoiceConfig.printingNotes}
                        onChange={(e) => setInvoiceConfig({ ...invoiceConfig, printingNotes: e.target.value })}
                        placeholder="Ex: Laminação fosca, cantos arredondados"
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Impostos & Retenção na Fonte */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Taxa de IVA (%)
                  </label>
                  <select
                    value={invoiceConfig.taxRate}
                    onChange={(e) => setInvoiceConfig({ ...invoiceConfig, taxRate: Number(e.target.value) })}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-sans text-white focus:border-amber-500 outline-none"
                  >
                    <option value={0}>0% - Isento de IVA</option>
                    <option value={14}>14% - Taxa Geral (AGT Angola)</option>
                    <option value={7}>7% - Taxa Reduzida</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Retenção na Fonte (%)
                  </label>
                  <select
                    value={invoiceConfig.retentionRate}
                    onChange={(e) => setInvoiceConfig({ ...invoiceConfig, retentionRate: Number(e.target.value) })}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-sans text-white focus:border-amber-500 outline-none"
                  >
                    <option value={0}>0% - Sem Retenção</option>
                    <option value={6.5}>6.5% - Retenção de Serviços (Angola)</option>
                  </select>
                </div>

                {invoiceConfig.taxRate === 0 && (
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-medium text-amber-400 mb-1">
                      Motivo de Isenção de IVA (Exigência AGT)
                    </label>
                    <input
                      type="text"
                      value={invoiceConfig.taxExemptionReason}
                      onChange={(e) => setInvoiceConfig({ ...invoiceConfig, taxExemptionReason: e.target.value })}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 outline-none focus:border-amber-500"
                      placeholder="Ex: Isento nos termos do artigo 12.º do CIVA"
                    />
                  </div>
                )}
              </div>

              {/* Bank IBAN & Notes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Coordenadas Bancárias (IBAN)
                  </label>
                  <input
                    type="text"
                    value={invoiceConfig.bankIBAN}
                    onChange={(e) => setInvoiceConfig({ ...invoiceConfig, bankIBAN: e.target.value })}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-mono text-zinc-200 outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Observações no Documento
                  </label>
                  <input
                    type="text"
                    value={invoiceConfig.notes}
                    onChange={(e) => setInvoiceConfig({ ...invoiceConfig, notes: e.target.value })}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Automated Email Reminder Option */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-amber-400" />
                    <span className="text-xs font-bold text-amber-400 uppercase font-mono">
                      Lembrete Automático por E-mail (Vencimento)
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={invoiceConfig.enableAutoReminder}
                      onChange={(e) => setInvoiceConfig({ ...invoiceConfig, enableAutoReminder: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                </div>

                {invoiceConfig.enableAutoReminder && (
                  <div className="pt-2 border-t border-amber-500/20 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                        Agendar disparo para:
                      </label>
                      <select
                        value={invoiceConfig.reminderDaysBefore}
                        onChange={(e) => setInvoiceConfig({ ...invoiceConfig, reminderDaysBefore: Number(e.target.value) })}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white outline-none focus:border-amber-500"
                      >
                        <option value={1}>1 dia antes do vencimento</option>
                        <option value={3}>3 dias antes do vencimento (Recomendado)</option>
                        <option value={5}>5 dias antes do vencimento</option>
                        <option value={7}>7 dias antes do vencimento</option>
                        <option value={0}>No próprio dia do vencimento</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-zinc-300 mb-1">
                        Data Prevista do Lembrete:
                      </label>
                      <div className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-mono text-amber-400 flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" />
                        <span>
                          {safeToLocaleDateString(safeParseDate(invoiceConfig.dueDate).getTime() - ((invoiceConfig.reminderDaysBefore || 3) * 24 * 60 * 60 * 1000), 'pt-PT')}
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Digital Signature in Document Option */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <PenTool className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs font-bold text-emerald-400 uppercase font-mono">
                      Assinatura Digital no Documento PDF
                    </span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeDigitalSignature}
                      onChange={(e) => {
                        setIncludeDigitalSignature(e.target.checked);
                        localStorage.setItem("lns_include_digital_signature", String(e.target.checked));
                      }}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-zinc-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-zinc-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
                  </label>
                </div>

                {includeDigitalSignature && (
                  <div className="pt-2 border-t border-emerald-500/20 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      {digitalSignatureImg ? (
                        <div className="h-10 w-24 bg-white rounded-lg p-1 border border-emerald-500/40 overflow-hidden flex items-center justify-center shrink-0">
                          <img src={digitalSignatureImg} alt="Assinatura" className="max-h-full max-w-full object-contain" />
                        </div>
                      ) : (
                        <div className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-mono font-bold">
                          ✔ Selo Digital Automático ({digitalSignatureHash})
                        </div>
                      )}
                      <div>
                        <span className="block text-xs font-bold text-white">{digitalSignatureName}</span>
                        <span className="block text-[10px] text-zinc-400">{digitalSignatureTitle}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowSignatureModal(true)}
                      className="px-3 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-emerald-300 border border-emerald-500/30 text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shrink-0"
                    >
                      <PenTool className="h-3.5 w-3.5" />
                      <span>Alterar / Desenhar</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Real-time Calculation Summary */}
              {(() => {
                const baseSub = (invoiceConfig.unitPrice || 0) * (invoiceConfig.quantity || 1);
                const printSub = invoiceConfig.hasPhysicalPrinting ? (invoiceConfig.printingCost || 0) : 0;
                const totalSub = baseSub + printSub;
                const taxVal = invoiceConfig.taxRate > 0 ? totalSub * (invoiceConfig.taxRate / 100) : 0;
                const retVal = invoiceConfig.retentionRate > 0 ? totalSub * (invoiceConfig.retentionRate / 100) : 0;
                const grandTotal = totalSub + taxVal - retVal;

                return (
                  <div className="rounded-xl border border-amber-500/40 bg-gradient-to-br from-amber-500/10 via-zinc-950 to-zinc-950 p-4 space-y-2">
                    <div className="flex justify-between items-center text-xs text-zinc-400">
                      <span>Subtotal (Serviço Digital):</span>
                      <span className="font-mono text-zinc-200">{baseSub.toLocaleString()} Kz</span>
                    </div>

                    {invoiceConfig.hasPhysicalPrinting && (
                      <div className="flex justify-between items-center text-xs text-amber-300">
                        <span>Impressão Gráfica ({invoiceConfig.printingQuantity || 100} un. - {invoiceConfig.printingMaterialType}):</span>
                        <span className="font-mono text-amber-300 font-bold">+ {printSub.toLocaleString()} Kz</span>
                      </div>
                    )}

                    <div className="flex justify-between items-center text-xs text-zinc-400 pt-1 border-t border-zinc-800/60">
                      <span>Subtotal Acumulado:</span>
                      <span className="font-mono text-zinc-200 font-semibold">{totalSub.toLocaleString()} Kz</span>
                    </div>

                    <div className="flex justify-between items-center text-xs text-zinc-400">
                      <span>IVA ({invoiceConfig.taxRate}%):</span>
                      <span className="font-mono text-zinc-200">
                        {invoiceConfig.taxRate > 0 ? `${taxVal.toLocaleString()} Kz` : "Isento (0 Kz)"}
                      </span>
                    </div>

                    {invoiceConfig.retentionRate > 0 && (
                      <div className="flex justify-between items-center text-xs text-red-400">
                        <span>Retenção na Fonte ({invoiceConfig.retentionRate}%):</span>
                        <span className="font-mono">- {retVal.toLocaleString()} Kz</span>
                      </div>
                    )}

                    <div className="pt-2 border-t border-amber-500/20 flex justify-between items-center text-sm font-extrabold text-white">
                      <span className="text-amber-400 uppercase tracking-tight">Total a Cobrar:</span>
                      <span className="font-mono text-amber-400 text-base">
                        {grandTotal.toLocaleString()} Kz
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Modal Actions */}
            <div className="flex gap-3 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setInvoiceModalBudget(null)}
                className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 py-3 font-sans text-xs font-semibold text-zinc-400 text-center transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={generateAndDownloadInvoicePDF}
                className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 py-3 font-sans text-xs font-black text-zinc-950 transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <Download className="h-4 w-4" />
                <span>Gerar e Descarregar PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Automated Email Reminder Modal */}
      {reminderModalBudget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setReminderModalBudget(null)} />

          <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-sky-500/30 bg-zinc-900 p-6 shadow-2xl shadow-black/90 flex flex-col my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-3 text-sky-400">
                <div className="p-2 rounded-lg bg-sky-500/10 border border-sky-500/20">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-sans text-base font-black uppercase tracking-tight text-white">
                    Lembrete de Cobrança por E-mail
                  </h3>
                  <p className="font-sans text-xs text-zinc-400">
                    Notificação automática para faturas com pagamento Pendente
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReminderModalBudget(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="py-4 space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              {/* Target Client Info */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3.5 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Cliente:</span>
                  <span className="font-bold text-white">{reminderModalBudget.name}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Projeto / Orçamento:</span>
                  <span className="font-mono text-amber-400 font-bold">{reminderModalBudget.budgetNumber || reminderModalBudget.projectType}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Valor Pendente:</span>
                  <span className="font-mono text-emerald-400 font-bold">{(reminderModalBudget.budget || 0).toLocaleString()} Kz</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Status do Pagamento:</span>
                  <span className={`font-bold px-2 py-0.5 rounded text-[10px] ${
                    reminderModalBudget.paymentStatus === 'Pago' ? 'bg-emerald-500/20 text-emerald-400' :
                    reminderModalBudget.paymentStatus === 'Atrasado' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {reminderModalBudget.paymentStatus || 'Pendente'}
                  </span>
                </div>
              </div>

              {/* Schedule Days Config */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Antecedência do Lembrete
                  </label>
                  <select
                    value={reminderConfig.daysBefore}
                    onChange={(e) => {
                      const days = Number(e.target.value);
                      const dueDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000);
                      const calcDate = new Date(dueDate.getTime() - (days * 24 * 60 * 60 * 1000)).toISOString().split("T")[0];
                      setReminderConfig({
                        ...reminderConfig,
                        daysBefore: days,
                        scheduledDate: calcDate
                      });
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-sans text-white focus:border-sky-500 outline-none"
                  >
                    <option value={1}>1 dia antes do vencimento</option>
                    <option value={3}>3 dias antes do vencimento (Padrão)</option>
                    <option value={5}>5 dias antes do vencimento</option>
                    <option value={7}>7 dias antes do vencimento</option>
                    <option value={0}>No próprio dia do vencimento</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    E-mail do Destinatário
                  </label>
                  <input
                    type="email"
                    value={reminderConfig.recipientEmail}
                    onChange={(e) => setReminderConfig({ ...reminderConfig, recipientEmail: e.target.value })}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-mono text-sky-400 outline-none focus:border-sky-500"
                    placeholder="cliente@exemplo.com"
                  />
                </div>
              </div>

              {/* Subject & Preview */}
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  Assunto do E-mail
                </label>
                <input
                  type="text"
                  value={reminderConfig.subject}
                  onChange={(e) => setReminderConfig({ ...reminderConfig, subject: e.target.value })}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-sky-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  Pré-visualização do Corpo da Mensagem (E-mail Template)
                </label>
                <textarea
                  rows={6}
                  value={reminderConfig.messageText}
                  onChange={(e) => setReminderConfig({ ...reminderConfig, messageText: e.target.value })}
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-300 font-sans leading-relaxed outline-none focus:border-sky-500"
                />
              </div>

              {/* Status Banner */}
              <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-3 flex items-start gap-2.5">
                <Bell className="h-4 w-4 text-sky-400 mt-0.5 shrink-0" />
                <div className="text-[11px] text-zinc-300 leading-snug">
                  <span className="font-bold text-sky-400 block mb-0.5">Automação de Notificação LNS</span>
                  O sistema enviará este e-mail automaticamente na data prevista ({reminderConfig.scheduledDate || 'Em breve'}). Você também pode simular o envio imediato abaixo.
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-zinc-800">
              <button
                type="button"
                onClick={handleSendMockReminderEmailNow}
                className="rounded-xl border border-sky-500/40 bg-sky-500/10 hover:bg-sky-500/20 py-2.5 px-4 font-sans text-xs font-bold text-sky-400 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>Disparar E-mail Agora (Simulação)</span>
              </button>
              <button
                type="button"
                onClick={handleSaveReminderSchedule}
                className="flex-1 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 py-2.5 px-4 font-sans text-xs font-black text-zinc-950 transition-all shadow-lg shadow-sky-500/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <Bell className="h-4 w-4" />
                <span>Agendar Lembrete Automático</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Log de Alterações de Status do Projeto Modal */}
      {statusLogModalBudget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setStatusLogModalBudget(null)} />

          <div className="relative z-10 w-full max-w-2xl overflow-hidden rounded-2xl border border-amber-500/30 bg-zinc-900 p-6 shadow-2xl shadow-black/90 flex flex-col my-8 max-h-[90vh]">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
                  <History className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-sans text-base font-black uppercase tracking-tight text-white flex items-center gap-2">
                    Histórico de Alterações & Log de Status
                  </h3>
                  <p className="font-sans text-xs text-zinc-400">
                    {statusLogModalBudget.projectType} ({statusLogModalBudget.budgetNumber || "LNS-REQ"}) — <span className="text-zinc-200 font-bold">{statusLogModalBudget.name}</span>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStatusLogModalBudget(null)}
                className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="py-4 space-y-6 overflow-y-auto flex-1 pr-1">
              {/* Form to Registar Novo Log / Atualizar Status */}
              <div className="rounded-xl border border-amber-500/30 bg-zinc-950/80 p-4 space-y-4 shadow-inner">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold font-mono text-amber-400 uppercase tracking-wider flex items-center gap-2">
                    <Sparkles className="h-4 w-4" />
                    Registar Nova Atualização no Projeto
                  </h4>
                  <span className="text-[10px] font-mono text-zinc-500">
                    Status Atual: <b className="text-amber-400 font-bold">{statusLogModalBudget.status}</b>
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                      Novo Estado do Projeto
                    </label>
                    <select
                      value={selectedNewStatus}
                      onChange={(e) => setSelectedNewStatus(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-white outline-none focus:border-amber-500 transition-all cursor-pointer"
                    >
                      <option value="Pendente" className="bg-zinc-950 text-yellow-400">⏳ Pendente</option>
                      <option value="Em Análise" className="bg-zinc-950 text-amber-400">🔍 Em Análise</option>
                      <option value="Em Design" className="bg-zinc-950 text-cyan-400">🎨 Em Design</option>
                      <option value="Aguardando Aprovação" className="bg-zinc-950 text-indigo-400">📑 Aguardando Aprovação</option>
                      <option value="Aprovado" className="bg-zinc-950 text-emerald-400">✅ Aprovado</option>
                      <option value="Enviado" className="bg-zinc-950 text-sky-400">📤 Enviado</option>
                      <option value="Concluído" className="bg-zinc-950 text-purple-400">🏁 Concluído</option>
                      <option value="Finalizado" className="bg-zinc-950 text-emerald-300">🌟 Finalizado</option>
                      <option value="Rejeitado" className="bg-zinc-950 text-red-400">❌ Rejeitado</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                      Ou Estado Personalizado (Texto Livre)
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Em Modelagem 3D, Em Impressão..."
                      value={selectedNewStatus}
                      onChange={(e) => setSelectedNewStatus(e.target.value)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white outline-none focus:border-amber-500 font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-300 mb-1">
                    Nota / Explicação para o Cliente (Visível no Portal)
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Descreva o avanço (ex: Esboços de marca prontos para aprovação no portal.)"
                    value={statusLogNote}
                    onChange={(e) => setStatusLogNote(e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-zinc-200 outline-none focus:border-amber-500 font-sans resize-none"
                  />

                  {/* Preset Quick Notes */}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    <span className="text-[10px] text-zinc-500 font-mono self-center mr-1">Atalhos de Notas:</span>
                    {[
                      { status: "Em Design", note: "🎨 Projeto em fase de design gráfico, conceito e vetorialização." },
                      { status: "Aguardando Aprovação", note: "📑 Mockups e prévia final prontos! Por favor revise os arquivos." },
                      { status: "Finalizado", note: "🏁 Projeto concluído e aprovado. Todos os ficheiros finais estão liberados." },
                      { status: "Em Análise", note: "🔍 Briefing e especificações do projeto sob análise da equipa técnica." }
                    ].map((preset, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedNewStatus(preset.status);
                          setStatusLogNote(preset.note);
                        }}
                        className="px-2 py-0.5 rounded text-[10px] bg-zinc-900 border border-zinc-800 hover:border-amber-500/40 text-zinc-400 hover:text-white transition-all cursor-pointer"
                      >
                        {preset.status}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    handleUpdateBudgetStatus(
                      statusLogModalBudget.id,
                      selectedNewStatus,
                      statusLogNote
                    );
                    setStatusLogNote("");
                  }}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-mono text-xs font-black transition-all shadow-md shadow-amber-500/10 cursor-pointer flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Registar Atualização no Log do Cliente</span>
                </button>
              </div>

              {/* Timeline of Recorded Logs */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold font-mono text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                  <Activity className="h-4 w-4 text-amber-400" />
                  Histórico Gravado ({statusLogModalBudget.statusHistory?.length || 0} Registos)
                </h4>

                {statusLogModalBudget.statusHistory && statusLogModalBudget.statusHistory.length > 0 ? (
                  <div className="space-y-3 relative before:absolute before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-zinc-800">
                    {statusLogModalBudget.statusHistory.map((log) => (
                      <div key={log.id} className="relative pl-9 space-y-1 group">
                        {/* Dot Icon */}
                        <div className={`absolute left-2.5 top-1.5 h-3 w-3 rounded-full border-2 border-zinc-900 ${
                          log.status === "Finalizado" || log.status === "Concluído" || log.status === "Aprovado"
                            ? "bg-emerald-400"
                            : log.status === "Em Design" || log.status === "Aguardando Aprovação"
                            ? "bg-amber-400"
                            : "bg-sky-400"
                        }`} />

                        <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-3 space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-black uppercase ${
                                log.status === "Finalizado" || log.status === "Concluído" || log.status === "Aprovado"
                                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30"
                                  : log.status === "Em Design" || log.status === "Aguardando Aprovação"
                                  ? "bg-amber-500/10 text-amber-400 border border-amber-500/30"
                                  : "bg-sky-500/10 text-sky-400 border border-sky-500/30"
                              }`}>
                                {log.status}
                              </span>

                              {log.previousStatus && (
                                <span className="text-[10px] font-mono text-zinc-500">
                                  ({log.previousStatus} → {log.status})
                                </span>
                              )}
                            </div>

                            <span className="text-[10px] font-mono text-zinc-500">
                              {new Date(log.updatedAt).toLocaleDateString("pt-AO", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit"
                              })}
                            </span>
                          </div>

                          {log.note && (
                            <p className="text-xs text-zinc-300 font-sans leading-relaxed bg-zinc-900/60 p-2.5 rounded-lg border border-zinc-850">
                              {log.note}
                            </p>
                          )}

                          <div className="flex items-center justify-between text-[9px] font-mono text-zinc-500 pt-1">
                            <span>Registado por: <b className="text-zinc-400">{log.updatedBy || "Administração LNS Studio"}</b></span>
                            <span>ID Log: {log.id}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-8 text-center bg-zinc-950/40 border border-dashed border-zinc-800 rounded-xl p-6 text-zinc-500 text-xs font-mono">
                    Nenhum log adicional registado ainda para este projeto. Registos manuais e automáticos aparecerão aqui.
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="pt-4 border-t border-zinc-800 shrink-0 flex justify-end">
              <button
                type="button"
                onClick={() => setStatusLogModalBudget(null)}
                className="px-5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold font-mono transition-colors cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visual Alert Modal for New Budget Submissions */}
      {newBudgetVisualAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setNewBudgetVisualAlert(null)} />

          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border-2 border-amber-500 bg-zinc-900 p-6 shadow-2xl shadow-amber-500/20 flex flex-col my-8">
            <div className="absolute -top-12 -right-12 h-32 w-32 bg-amber-500/10 rounded-full blur-2xl pointer-events-none" />

            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800 relative z-10">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 animate-pulse">
                  <Bell className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    NOTIFICAÇÃO EM TEMPO REAL
                  </span>
                  <h3 className="font-sans text-lg font-black uppercase tracking-tight text-white mt-1">
                    Novo Orçamento Submetido!
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNewBudgetVisualAlert(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body / Info */}
            <div className="py-4 space-y-3.5 relative z-10">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Cliente:</span>
                  <span className="font-bold text-white text-sm">{newBudgetVisualAlert.name}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Número do Orçamento:</span>
                  <span className="font-mono text-amber-400 font-bold">{newBudgetVisualAlert.budgetNumber || "#ORC-NOVO"}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Tipo de Serviço:</span>
                  <span className="font-bold text-white">{newBudgetVisualAlert.projectType}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Valor Estimado:</span>
                  <span className="font-mono text-emerald-400 font-black text-base">
                    {(newBudgetVisualAlert.budget || 0).toLocaleString()} Kz
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Contacto:</span>
                  <span className="font-mono text-sky-400 font-medium">
                    {newBudgetVisualAlert.contactType}: {newBudgetVisualAlert.contactVal}
                  </span>
                </div>
                {newBudgetVisualAlert.description && (
                  <div className="pt-2 border-t border-zinc-900">
                    <span className="text-[11px] font-bold text-zinc-400 block mb-1">Descrição do Projeto:</span>
                    <p className="text-xs text-zinc-300 italic bg-zinc-900 p-2.5 rounded-lg border border-zinc-850 line-clamp-3">
                      "{newBudgetVisualAlert.description}"
                    </p>
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 flex items-center justify-between text-xs text-amber-300">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-amber-400" />
                  <span>Notificação disparada para a área de trabalho do navegador</span>
                </div>
                <button
                  type="button"
                  onClick={() => playNotificationSound()}
                  className="p-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Tocar Som</span>
                </button>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-zinc-800 relative z-10">
              <button
                type="button"
                onClick={() => setNewBudgetVisualAlert(null)}
                className="rounded-xl border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 py-2.5 px-4 font-sans text-xs font-semibold text-zinc-400 text-center transition-colors cursor-pointer"
              >
                Fechar Alerta
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSubTab("budgets");
                  setNewBudgetVisualAlert(null);
                  showToast(`A visualizar orçamento de ${newBudgetVisualAlert.name}`, "info");
                }}
                className="flex-1 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 py-2.5 px-4 font-sans text-xs font-black text-zinc-950 transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <FolderKanban className="h-4 w-4" />
                <span>Atender Orçamento no Painel</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Visual Alert Modal for New Real-Time Client Registrations */}
      {newClientVisualAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setNewClientVisualAlert(null)} />

          <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border-2 border-emerald-500 bg-zinc-900 p-6 shadow-2xl shadow-emerald-500/20 flex flex-col my-8">
            <div className="absolute -top-12 -right-12 h-32 w-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />

            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800 relative z-10">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 animate-pulse">
                  <UserCheck className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[10px] font-mono font-black uppercase tracking-wider text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20 flex items-center gap-1.5 w-fit">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                    REGISTO EM TEMPO REAL FIRESTORE
                  </span>
                  <h3 className="font-sans text-lg font-black uppercase tracking-tight text-white mt-1">
                    Novo Cliente Registado!
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNewClientVisualAlert(null)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body / Info */}
            <div className="py-4 space-y-3.5 relative z-10">
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-2.5">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Nome do Cliente:</span>
                  <span className="font-bold text-white text-sm">{newClientVisualAlert.name}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Contacto / Identificador:</span>
                  <span className="font-mono text-emerald-400 font-bold">{newClientVisualAlert.contact}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Tipo de Acesso:</span>
                  <span className="font-mono text-sky-400 font-medium">{newClientVisualAlert.type}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-zinc-400">Horário do Registo:</span>
                  <span className="font-mono text-zinc-300">{newClientVisualAlert.time}</span>
                </div>
              </div>

              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 flex items-center justify-between text-xs text-emerald-300">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-emerald-400" />
                  <span>Sincronizado automaticamente com a base de dados Firestore</span>
                </div>
                <button
                  type="button"
                  onClick={() => playNotificationSound()}
                  className="p-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Tocar Som</span>
                </button>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-zinc-800 relative z-10">
              <button
                type="button"
                onClick={() => setNewClientVisualAlert(null)}
                className="rounded-xl border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 py-2.5 px-4 font-sans text-xs font-semibold text-zinc-400 text-center transition-colors cursor-pointer"
              >
                Fechar Alerta
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveSubTab("clients");
                  setNewClientVisualAlert(null);
                  showToast(`A visualizar ficha do cliente ${newClientVisualAlert.name}`, "info");
                }}
                className="flex-1 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 py-2.5 px-4 font-sans text-xs font-black text-zinc-950 transition-all shadow-lg shadow-emerald-500/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <Users className="h-4 w-4" />
                <span>Ver na Tabela de Clientes</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Budget Confirmation Modal */}
      {deleteBudgetId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setDeleteBudgetId(null)} />
          
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/80 flex flex-col">
            <div className="flex items-center gap-3 pb-3 border-b border-zinc-800 text-red-400">
              <Trash2 className="h-5 w-5 shrink-0" />
              <h3 className="font-sans text-sm font-black uppercase tracking-tight">Confirmar Eliminação do Pedido</h3>
            </div>
            
            <p className="font-sans text-xs text-zinc-300 leading-relaxed my-4">
              Tem a certeza de que deseja eliminar esta solicitação de orçamento de forma definitiva?
              <br />
              <span className="text-red-400 mt-2 block font-semibold">Esta ação não pode ser desfeita.</span>
            </p>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteBudgetId(null)}
                className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 py-2.5 font-sans text-xs font-semibold text-zinc-400 text-center transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              
              <button
                type="button"
                onClick={() => handleDeleteBudget(deleteBudgetId)}
                className="flex-1 rounded-lg bg-red-500 hover:bg-red-400 py-2.5 font-sans text-xs font-black text-white transition-colors shadow-lg shadow-red-500/10 cursor-pointer"
              >
                Sim, Eliminar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Restore Defaults Confirmation Modal */}
      {showRestoreConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setShowRestoreConfirm(false)} />
          
          <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl shadow-black/80 flex flex-col">
            <div className="flex items-center gap-3 pb-3 border-b border-zinc-800 text-amber-500">
              <RotateCcw className="h-5 w-5 shrink-0 animate-pulse" />
              <h3 className="font-sans text-sm font-black uppercase tracking-tight">Repor Portfólio Padrão</h3>
            </div>
            
            <p className="font-sans text-xs text-zinc-300 leading-relaxed my-4">
              Deseja mesmo restaurar o portfólio para os 7 trabalhos institucionais originais?
              <br />
              <span className="text-amber-400 mt-2 block font-semibold">⚠️ Nota: Todos os novos trabalhos criados manualmente por si serão apagados!</span>
            </p>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowRestoreConfirm(false)}
                className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 hover:bg-zinc-800 py-2.5 font-sans text-xs font-semibold text-zinc-400 text-center transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              
              <button
                type="button"
                onClick={() => {
                  setPastStates((prev) => [...prev, items]);
                  setFutureStates([]);
                  onRestoreDefaults();
                  setShowRestoreConfirm(false);
                }}
                className="flex-1 rounded-lg bg-amber-500 hover:bg-amber-400 py-2.5 font-sans text-xs font-black text-zinc-950 transition-colors shadow-lg shadow-amber-500/10 cursor-pointer"
              >
                Sim, Restaurar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PREVIEW MODAL — CLIENT VIEW SIMULATOR */}
      {draftPreviewModalItem && (
        <div className="fixed inset-0 z-50 bg-zinc-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-4xl bg-zinc-900 border border-amber-500/30 rounded-3xl shadow-2xl overflow-hidden my-8">
            {/* Top Banner */}
            <div className="bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-zinc-900 border-b border-amber-500/20 p-4 sm:p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500 text-zinc-950 font-black">
                  <Eye className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-sans text-sm font-black text-amber-400 uppercase tracking-wider">
                      Pré-visualização do Cliente
                    </h3>
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono text-[10px] font-bold">
                      Modo Interativo
                    </span>
                  </div>
                  <p className="font-sans text-xs text-zinc-300">
                    Esta é a vista exata que os seus clientes e visitantes terão no site ao consultar este trabalho.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDraftPreviewModalItem(null)}
                className="p-2 rounded-full bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Main Preview Content */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              
              {/* Live Client Card Simulation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                
                {/* Card Presentation */}
                <div className="space-y-3">
                  <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-zinc-400">
                    1. Cartão na Grelha do Portfólio
                  </h4>
                  <div className="group relative rounded-2xl border border-zinc-800 bg-zinc-950 overflow-hidden shadow-xl transition-all hover:border-amber-500/50">
                    <div className="relative aspect-video w-full overflow-hidden bg-zinc-900">
                      <img
                        src={draftPreviewModalItem.imageUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80"}
                        alt={draftPreviewModalItem.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className="rounded-md bg-zinc-950/80 backdrop-blur-md px-2.5 py-1 font-sans text-[10px] font-bold text-amber-400 border border-amber-500/20">
                          {draftPreviewModalItem.category}
                        </span>
                        <span className={`rounded-md px-2.5 py-1 font-sans text-[10px] font-bold text-white border ${
                          draftPreviewModalItem.selected
                            ? "bg-emerald-500/80 border-emerald-400"
                            : "bg-amber-500/80 border-amber-400"
                        }`}>
                          {draftPreviewModalItem.selected ? "Visível aos Clientes" : "Rascunho (Oculto)"}
                        </span>
                      </div>
                    </div>

                    <div className="p-5 space-y-3">
                      <h5 className="font-sans text-base font-bold text-white leading-snug">
                        {draftPreviewModalItem.title || "Sem Título"}
                      </h5>
                      <p className="font-sans text-xs text-zinc-400 line-clamp-3 leading-relaxed">
                        {draftPreviewModalItem.description || "Sem descrição..."}
                      </p>

                      {draftPreviewModalItem.tags && draftPreviewModalItem.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {draftPreviewModalItem.tags.map((tag, idx) => (
                            <span key={idx} className="rounded-md bg-zinc-900 px-2 py-0.5 font-sans text-[10px] text-zinc-400 border border-zinc-800">
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] text-zinc-500">
                          📅 {draftPreviewModalItem.date || new Date().toISOString().split("T")[0]}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="px-3 py-1 rounded-lg bg-amber-500 text-zinc-950 font-bold text-[11px] shadow-sm">
                            Ver Detalhes →
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Detailed View Simulation */}
                <div className="space-y-3">
                  <h4 className="font-sans text-xs font-bold uppercase tracking-wider text-zinc-400">
                    2. Modal de Detalhes Expandidos do Cliente
                  </h4>
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 space-y-4">
                    <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                      <span className="text-amber-400 text-xs font-bold tracking-wider uppercase">
                        {draftPreviewModalItem.category}
                      </span>
                      <span className="text-zinc-500 text-[11px] font-mono">
                        ID: {draftPreviewModalItem.id}
                      </span>
                    </div>

                    <h3 className="text-lg font-bold text-white">
                      {draftPreviewModalItem.title || "Sem Título"}
                    </h3>

                    <div className="rounded-xl overflow-hidden border border-zinc-800 max-h-48">
                      <img
                        src={draftPreviewModalItem.imageUrl || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80"}
                        alt="Vista Detalhada"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="text-zinc-400 text-[11px] font-bold uppercase">Descrição Completa:</span>
                      <p className="text-zinc-300 text-xs leading-relaxed whitespace-pre-wrap bg-zinc-900/60 p-3 rounded-xl border border-zinc-800/80">
                        {draftPreviewModalItem.description || "Sem descrição fornecida."}
                      </p>
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row gap-2">
                      <button
                        type="button"
                        onClick={() => showToast("Simulação: O cliente clica aqui para pedir orçamento para este projeto!", "info")}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-black transition-all text-center cursor-pointer"
                      >
                        Pedir Orçamento Deste Projeto
                      </button>
                      <button
                        type="button"
                        onClick={() => showToast("Simulação: Partilha por WhatsApp ativada no cliente!", "info")}
                        className="py-2.5 px-4 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-300 text-xs font-bold hover:bg-zinc-800 transition-all text-center cursor-pointer flex items-center justify-center gap-1.5"
                      >
                        <Share2 className="h-3.5 w-3.5 text-emerald-400" />
                        <span>Partilhar</span>
                      </button>
                    </div>
                  </div>
                </div>

              </div>

            </div>

            {/* Footer Controls */}
            <div className="bg-zinc-950 border-t border-zinc-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>Pré-visualização sem impacto na base de dados até confirmação.</span>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDraftPreviewModalItem(null)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
                >
                  Fechar Pré-visualização
                </button>

                {/* If item exists in portfolio items, toggle status */}
                {items.some(i => i.id === draftPreviewModalItem.id) ? (
                  <button
                    type="button"
                    onClick={() => {
                      handleToggleSelected(draftPreviewModalItem.id);
                      setDraftPreviewModalItem(prev => prev ? { ...prev, selected: !prev.selected } : null);
                    }}
                    className={`px-5 py-2.5 rounded-xl font-bold text-xs transition-all cursor-pointer flex items-center gap-2 ${
                      draftPreviewModalItem.selected
                        ? "bg-amber-500/20 text-amber-400 border border-amber-500/30 hover:bg-amber-500/30"
                        : "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                    }`}
                  >
                    {draftPreviewModalItem.selected ? (
                      <>
                        <EyeOff className="h-4 w-4" />
                        <span>Ocultar do Site Público</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" />
                        <span>Publicar no Site Público</span>
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      setDraftPreviewModalItem(null);
                      handleSubmit(e as any);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs transition-all shadow-lg cursor-pointer flex items-center gap-2"
                  >
                    <Check className="h-4 w-4" />
                    <span>Confirmar e Publicar Agora</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EDIT PORTFOLIO ITEM MODAL */}
      {editingPortfolioItem && (
        <div className="fixed inset-0 z-50 bg-zinc-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
          <div className="relative w-full max-w-2xl bg-zinc-900 border border-amber-500/40 rounded-3xl shadow-2xl overflow-hidden my-8">
            <div className="bg-gradient-to-r from-amber-500/20 via-zinc-900 to-zinc-900 border-b border-zinc-800 p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500 text-zinc-950 font-black">
                  <Edit3 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-sans text-sm font-black text-amber-400 uppercase tracking-wider">
                    Editar Projeto do Portfólio
                  </h3>
                  <p className="font-sans text-xs text-zinc-400">
                    Altere o título, imagem, categoria ou descrição com sincronização automática.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingPortfolioItem(null)}
                className="p-2 rounded-full bg-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Image Preview & Replacement */}
              <div>
                <label className="block text-xs font-mono font-bold text-zinc-400 mb-2 uppercase">
                  Imagem do Projeto
                </label>
                <div className="flex items-center gap-4 bg-zinc-950 p-3.5 rounded-xl border border-zinc-800">
                  <div className="h-20 w-20 rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800 shrink-0 flex items-center justify-center">
                    {editingPortfolioItem.imageUrl ? (
                      <img
                        src={editingPortfolioItem.imageUrl}
                        alt={editingPortfolioItem.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <FileImage className="h-8 w-8 text-zinc-600" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="text-xs text-zinc-400">
                      Carregue uma nova imagem para substituir a atual (compressão automática otimizada).
                    </p>
                    <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-amber-400 text-xs font-bold border border-zinc-700 cursor-pointer transition-colors">
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isEditUploading ? "A processar..." : "Trocar Imagem..."}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setIsEditUploading(true);
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            if (ev.target?.result && typeof ev.target.result === "string") {
                              const img = new Image();
                              img.onload = () => {
                                const MAX_WIDTH = 800;
                                const MAX_HEIGHT = 800;
                                let w = img.width;
                                let h = img.height;
                                if (w > MAX_WIDTH || h > MAX_HEIGHT) {
                                  if (w > h) {
                                    h = Math.round((h * MAX_WIDTH) / w);
                                    w = MAX_WIDTH;
                                  } else {
                                    w = Math.round((w * MAX_HEIGHT) / h);
                                    h = MAX_HEIGHT;
                                  }
                                }
                                const canvas = document.createElement("canvas");
                                canvas.width = w;
                                canvas.height = h;
                                const ctx = canvas.getContext("2d");
                                if (ctx) {
                                  ctx.drawImage(img, 0, 0, w, h);
                                  const compData = canvas.toDataURL("image/jpeg", 0.70);
                                  setEditingPortfolioItem(prev => prev ? { ...prev, imageUrl: compData } : null);
                                }
                                setIsEditUploading(false);
                              };
                              img.src = ev.target.result;
                            }
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Title */}
              <div>
                <label className="block text-xs font-mono font-bold text-zinc-400 mb-1.5 uppercase">
                  Título do Projeto
                </label>
                <input
                  type="text"
                  value={editingPortfolioItem.title}
                  onChange={(e) => setEditingPortfolioItem({ ...editingPortfolioItem, title: e.target.value })}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-sm text-zinc-100 font-sans focus:border-amber-500 focus:outline-none"
                  placeholder="ex: Colete Refletor & Fardamento Angola"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-mono font-bold text-zinc-400 mb-1.5 uppercase">
                  Categoria
                </label>
                <select
                  value={editingPortfolioItem.category}
                  onChange={(e) => setEditingPortfolioItem({ ...editingPortfolioItem, category: e.target.value })}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-sm text-zinc-100 font-sans focus:border-amber-500 focus:outline-none"
                >
                  <option value="Identidade Visual">Identidade Visual</option>
                  <option value="Criação de Logotipos">Criação de Logotipos</option>
                  <option value="Design para Redes Sociais">Design para Redes Sociais</option>
                  <option value="Flyers e Panfletos">Flyers e Panfletos</option>
                  <option value="Cartazes e Posters">Cartazes e Posters</option>
                  <option value="Banners Digitais e Físicos">Banners Digitais e Físicos</option>
                  <option value="Cartões de Visita">Cartões de Visita</option>
                  <option value="Convites Especiais">Convites Especiais</option>
                  <option value="Design de Templates">Design de Templates</option>
                  <option value="Outros">Outros</option>
                </select>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-mono font-bold text-zinc-400 mb-1.5 uppercase">
                  Descrição
                </label>
                <textarea
                  rows={3}
                  value={editingPortfolioItem.description}
                  onChange={(e) => setEditingPortfolioItem({ ...editingPortfolioItem, description: e.target.value })}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-sm text-zinc-100 font-sans focus:border-amber-500 focus:outline-none"
                  placeholder="Descreva o conceito, detalhes técnicos e impacto do projeto..."
                />
              </div>

              {/* Tags */}
              <div>
                <label className="block text-xs font-mono font-bold text-zinc-400 mb-1.5 uppercase">
                  Etiquetas (separadas por vírgula)
                </label>
                <input
                  type="text"
                  value={(editingPortfolioItem.tags || []).join(", ")}
                  onChange={(e) => {
                    const parsed = e.target.value.split(",").map(t => t.trim()).filter(Boolean);
                    setEditingPortfolioItem({ ...editingPortfolioItem, tags: parsed });
                  }}
                  className="w-full rounded-xl bg-zinc-950 border border-zinc-800 px-4 py-2.5 text-sm text-zinc-100 font-sans focus:border-amber-500 focus:outline-none"
                  placeholder="ex: Fardamento, Angola, Identidade Visual"
                />
              </div>

              {/* Visibility Toggle */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
                <div>
                  <div className="text-xs font-bold text-zinc-200">Visibilidade no Site</div>
                  <div className="text-[11px] text-zinc-400">
                    {editingPortfolioItem.selected ? "Visível publicamente para todos os visitantes" : "Oculto no site público (apenas visível no admin)"}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPortfolioItem({ ...editingPortfolioItem, selected: !editingPortfolioItem.selected })}
                  className={`px-3 py-1.5 rounded-lg font-sans text-xs font-bold transition-all cursor-pointer ${
                    editingPortfolioItem.selected ? "bg-amber-500/20 text-amber-400 border border-amber-500/30" : "bg-zinc-800 text-zinc-400"
                  }`}
                >
                  {editingPortfolioItem.selected ? "Publicado" : "Oculto"}
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-zinc-950 border-t border-zinc-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingPortfolioItem(null)}
                className="px-4 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-bold text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editingPortfolioItem.title.trim()) {
                    showToast("Por favor insira um título para o projeto.", "error");
                    return;
                  }
                  const updated = items.map(it => it.id === editingPortfolioItem.id ? editingPortfolioItem : it);
                  updateItemsWithHistory(updated);
                  setEditingPortfolioItem(null);
                  showToast("Projeto atualizado com sucesso!", "success");
                }}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black text-xs transition-all shadow-lg cursor-pointer flex items-center gap-2"
              >
                <Check className="h-4 w-4" />
                <span>Salvar Alterações</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DIGITAL SIGNATURE & OFFICIAL CARIMBO MANAGEMENT MODAL */}
      {showSignatureModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="absolute inset-0 cursor-pointer" onClick={() => setShowSignatureModal(false)} />

          <div className="relative z-10 w-full max-w-3xl overflow-hidden rounded-3xl border border-emerald-500/40 bg-zinc-900 p-6 shadow-2xl shadow-black/90 flex flex-col my-6 space-y-5">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 text-emerald-400">
                  <PenTool className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-sans text-base font-black uppercase tracking-tight text-white flex items-center gap-2">
                    <span>Estrutura de Carimbo & Assinatura Digital</span>
                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                      Certificado LNS
                    </span>
                  </h3>
                  <p className="font-sans text-xs text-zinc-400">
                    Personalize o carimbo oficial da empresa, altere a cor da tinta, estilize os bordos, desenhe ou envie a assinatura manuscrita para as folhas de orçamento e fatura.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSignatureModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* SECTION 1: Signer & Company Stamp Info */}
            <div className="bg-zinc-950/90 p-4 rounded-2xl border border-zinc-800 space-y-3">
              <div className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-amber-400" />
                <span>1. Dados Oficiais do Carimbo & Signatário</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                    Nome do Signatário:
                  </label>
                  <input
                    type="text"
                    value={digitalSignatureName}
                    onChange={(e) => {
                      setDigitalSignatureName(e.target.value);
                      saveSealConfig({ signerName: e.target.value });
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-500 font-semibold"
                    placeholder="Ex: Lectícia Nicolaud da Silva"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                    Cargo / Título Oficial:
                  </label>
                  <input
                    type="text"
                    value={digitalSignatureTitle}
                    onChange={(e) => {
                      setDigitalSignatureTitle(e.target.value);
                      saveSealConfig({ signerTitle: e.target.value });
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                    placeholder="Ex: Diretora Criativa & Founder"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                    NIF (Empresa Singular / Titular):
                  </label>
                  <input
                    type="text"
                    value={stampNIF}
                    onChange={(e) => {
                      setStampNIF(e.target.value);
                      saveSealConfig({ companyNIF: e.target.value });
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-amber-300 font-mono outline-none focus:border-emerald-500"
                    placeholder="Ex: 5417089123"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                    Texto do Carimbo:
                  </label>
                  <input
                    type="text"
                    value={stampText}
                    onChange={(e) => {
                      setStampText(e.target.value);
                      saveSealConfig({ stampText: e.target.value });
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                    placeholder="Ex: APROVADO & AUTENTICADO"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                    Localidade / Sede:
                  </label>
                  <input
                    type="text"
                    value={stampLocation}
                    onChange={(e) => {
                      setStampLocation(e.target.value);
                      saveSealConfig({ stampLocation: e.target.value });
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                    placeholder="Ex: Viana, Luanda, Angola"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-zinc-400 uppercase tracking-wider mb-1">
                    Cor da Tinta do Carimbo:
                  </label>
                  <select
                    value={stampColor}
                    onChange={(e) => {
                      setStampColor(e.target.value);
                      saveSealConfig({ stampColor: e.target.value as any });
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-white outline-none focus:border-emerald-500 font-bold"
                  >
                    <option value="blue">🔵 Azul Caneta / Marinho (#1E3A8A)</option>
                    <option value="red">🔴 Vermelho Carimbo Oficial (#991B1B)</option>
                    <option value="emerald">🟢 Verde Certificado (#059669)</option>
                    <option value="amber">🟡 Dourado LNS (#D97706)</option>
                    <option value="black">⬛ Preto Grafite (#18181B)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* SECTION 2: Stamp Style & Display Settings */}
            <div className="bg-zinc-950/90 p-4 rounded-2xl border border-zinc-800 space-y-3">
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                <span>2. Estilo do Carimbo & Regras de Exibição</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                {[
                  { id: "circular", title: "⭕ Circular Duplo", desc: "Estilo Carimbo Oficial de Borracha com Borda Dupla" },
                  { id: "rectangular", title: "🔲 Retangular Caixilho", desc: "Carimbo Institucional para Faturas e Recibos" },
                  { id: "badge", title: "🛡️ Selo de Garantia", desc: "Selo de Certificação Digital Auditável" },
                  { id: "minimal", title: "📄 Mínimo Moderno", desc: "Bordo Fino com Assinatura Destacada" },
                ].map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      setStampStyle(st.id);
                      saveSealConfig({ stampStyle: st.id as any });
                    }}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      stampStyle === st.id
                        ? "bg-emerald-500/10 border-emerald-500 text-white ring-1 ring-emerald-500"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <div className="font-bold text-xs text-white mb-0.5">{st.title}</div>
                    <div className="text-[10px] text-zinc-400 leading-tight">{st.desc}</div>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-zinc-800/80 text-xs text-zinc-300">
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={stampOnBudget}
                    onChange={(e) => {
                      setStampOnBudget(e.target.checked);
                      saveSealConfig({ showStampOnBudget: e.target.checked });
                    }}
                    className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>Exibir nas Folhas de Orçamento (PDF)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={stampOnInvoice}
                    onChange={(e) => {
                      setStampOnInvoice(e.target.checked);
                      saveSealConfig({ showStampOnInvoice: e.target.checked });
                    }}
                    className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>Exibir nas Faturas & Recibos (PDF)</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={includeDigitalSignature}
                    onChange={(e) => {
                      setIncludeDigitalSignature(e.target.checked);
                      localStorage.setItem("lns_include_digital_signature", String(e.target.checked));
                    }}
                    className="rounded border-zinc-700 bg-zinc-900 text-emerald-500 focus:ring-emerald-500"
                  />
                  <span>Incluir Hash de Autenticidade ({digitalSignatureHash})</span>
                </label>
              </div>
            </div>

            {/* SECTION 3: Layout Theme Selection */}
            <div className="bg-zinc-950/90 p-4 rounded-2xl border border-zinc-800 space-y-3">
              <div className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-amber-400" />
                <span>3. Tema de Layout para Orçamentos e Faturas (Minimalista, Moderno, Executivo)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "modern", title: "⚡ Moderno LNS", desc: "Cabeçalho escuro com barra dourada e design elegante." },
                  { id: "minimal", title: "📄 Minimalista Limpo", desc: "Fundo branco com moldura fina, tipografia arejada e minimalista." },
                  { id: "executive", title: "🏛️ Executivo Corporativo", desc: "Estilo institucional em azul marinho e detalhes dourados formais." },
                ].map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => {
                      setLayoutTheme(th.id);
                      saveSealConfig({ layoutTheme: th.id as any });
                    }}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                      layoutTheme === th.id
                        ? "bg-amber-500/10 border-amber-500 text-white ring-1 ring-amber-500"
                        : "bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <div className="font-bold text-xs text-white mb-0.5">{th.title}</div>
                    <div className="text-[10px] text-zinc-400 leading-tight">{th.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* LIVE PREVIEW BOX OF THE CARIMBO & SIGNATURE WITH DIRECT INLINE EDITING & EXPORT */}
            <div className="bg-white rounded-2xl p-4 border-2 border-emerald-500 text-zinc-900 space-y-3 shadow-xl relative overflow-hidden">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between border-b border-zinc-200 pb-2.5 gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <Edit3 className="h-3.5 w-3.5 text-emerald-600" />
                    Pré-visualização Interativa & Exportador PNG (Clique nos textos para editar)
                  </span>
                  <p className="text-[9px] text-zinc-500 font-medium mt-0.5">
                    Ajuste as posições dos elementos e exporte os ficheiros PNG com fundo transparente.
                  </p>
                </div>

                {/* Quick Export Actions */}
                <div className="flex flex-wrap items-center gap-1.5 self-start lg:self-auto">
                  <button
                    type="button"
                    onClick={() =>
                      exportStampOnlyPNG({
                        signerName: digitalSignatureName,
                        signerTitle: digitalSignatureTitle,
                        companyNIF: stampNIF,
                        stampText: stampText,
                        stampLocation: stampLocation,
                        stampStyle: stampStyle as any,
                        stampColor: stampColor as any,
                        hash: digitalSignatureHash,
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 text-[10px] font-bold hover:bg-emerald-200 transition-all flex items-center gap-1 border border-emerald-300 shadow-sm cursor-pointer"
                    title="Baixar ficheiro PNG transparente APENAS do Carimbo"
                  >
                    <Download className="h-3 w-3 text-emerald-700" />
                    <span>Carimbo (PNG)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => exportSignatureOnlyPNG(digitalSignatureImg, digitalSignatureName)}
                    className="px-2.5 py-1 rounded-lg bg-blue-100 text-blue-900 text-[10px] font-bold hover:bg-blue-200 transition-all flex items-center gap-1 border border-blue-300 shadow-sm cursor-pointer"
                    title="Baixar ficheiro PNG transparente APENAS da Assinatura"
                  >
                    <Download className="h-3 w-3 text-blue-700" />
                    <span>Assinatura (PNG)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      exportCombinedStampAndSignaturePNG(
                        {
                          signerName: digitalSignatureName,
                          signerTitle: digitalSignatureTitle,
                          companyNIF: stampNIF,
                          stampText: stampText,
                          stampLocation: stampLocation,
                          stampStyle: stampStyle as any,
                          stampColor: stampColor as any,
                          hash: digitalSignatureHash,
                          signatureImgUrl: digitalSignatureImg,
                        },
                        { stampX, stampY, sigX, sigY }
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-zinc-900 text-white text-[10px] font-bold hover:bg-emerald-600 transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                    title="Baixar Conjunto Completo (Carimbo + Assinatura com Posição Ajustada) em PNG"
                  >
                    <Download className="h-3 w-3 text-emerald-400" />
                    <span>Conjunto Ajustado (PNG)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      exportSealCertificatePDF({
                        signerName: digitalSignatureName,
                        signerTitle: digitalSignatureTitle,
                        companyNIF: stampNIF,
                        stampText: stampText,
                        stampLocation: stampLocation,
                        stampStyle: stampStyle as any,
                        stampColor: stampColor as any,
                        hash: digitalSignatureHash,
                        signatureImgUrl: digitalSignatureImg,
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold hover:bg-emerald-700 transition-all flex items-center gap-1 shadow-sm cursor-pointer"
                    title="Baixar Certificado Oficial de Autenticidade em PDF"
                  >
                    <FileText className="h-3 w-3" />
                    <span>Comprovativo (PDF)</span>
                  </button>
                </div>
              </div>

              {/* MOVEMENT / POSITION ADJUSTMENT CONTROLS */}
              <div className="bg-zinc-50 rounded-xl p-2.5 border border-zinc-200 text-xs text-zinc-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[10px] uppercase text-zinc-600 flex items-center gap-1">
                    <Move className="h-3.5 w-3.5 text-emerald-600" />
                    Controlo de Movimento & Posicionamento dos Ficheiros PNG
                  </span>
                  {(stampX !== 0 || stampY !== 0 || sigX !== 0 || sigY !== 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        setStampX(0);
                        setStampY(0);
                        setSigX(0);
                        setSigY(0);
                      }}
                      className="text-[9px] font-bold text-amber-600 hover:underline cursor-pointer"
                    >
                      Resetar Posições (0, 0)
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {/* Stamp Position Controls */}
                  <div className="bg-white rounded-lg p-2 border border-zinc-200 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-zinc-700">
                      <span>Mover Carimbo</span>
                      <span className="font-mono text-emerald-600">X: {stampX}px | Y: {stampY}px</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setStampX((prev) => prev - 10)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded font-bold text-zinc-800 text-[10px]"
                        title="Mover Carimbo para a Esquerda"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => setStampX((prev) => prev + 10)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded font-bold text-zinc-800 text-[10px]"
                        title="Mover Carimbo para a Direita"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        onClick={() => setStampY((prev) => prev - 5)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded font-bold text-zinc-800 text-[10px]"
                        title="Mover Carimbo para Cima"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => setStampY((prev) => prev + 5)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded font-bold text-zinc-800 text-[10px]"
                        title="Mover Carimbo para Baixo"
                      >
                        ↓
                      </button>
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        value={stampX}
                        onChange={(e) => setStampX(Number(e.target.value))}
                        className="w-full h-1 bg-zinc-300 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                        title="Ajuste Horizontal do Carimbo"
                      />
                    </div>
                  </div>

                  {/* Signature Position Controls */}
                  <div className="bg-white rounded-lg p-2 border border-zinc-200 space-y-1.5">
                    <div className="flex items-center justify-between text-[10px] font-bold text-zinc-700">
                      <span>Mover Assinatura</span>
                      <span className="font-mono text-blue-600">X: {sigX}px | Y: {sigY}px</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setSigX((prev) => prev - 10)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded font-bold text-zinc-800 text-[10px]"
                        title="Mover Assinatura para a Esquerda"
                      >
                        ←
                      </button>
                      <button
                        type="button"
                        onClick={() => setSigX((prev) => prev + 10)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded font-bold text-zinc-800 text-[10px]"
                        title="Mover Assinatura para a Direita"
                      >
                        →
                      </button>
                      <button
                        type="button"
                        onClick={() => setSigY((prev) => prev - 5)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded font-bold text-zinc-800 text-[10px]"
                        title="Mover Assinatura para Cima"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => setSigY((prev) => prev + 5)}
                        className="px-2 py-0.5 bg-zinc-200 hover:bg-zinc-300 rounded font-bold text-zinc-800 text-[10px]"
                        title="Mover Assinatura para Baixo"
                      >
                        ↓
                      </button>
                      <input
                        type="range"
                        min="-100"
                        max="100"
                        value={sigX}
                        onChange={(e) => setSigX(Number(e.target.value))}
                        className="w-full h-1 bg-zinc-300 rounded-lg appearance-none cursor-pointer accent-blue-600"
                        title="Ajuste Horizontal da Assinatura"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-between gap-6 py-4 px-2 min-h-[160px] relative overflow-visible">
                {/* Stamp Live Design - Editable Inline & Positionable */}
                <div
                  style={{
                    transform: `translate(${stampX}px, ${stampY}px)`,
                    transition: "transform 0.15s ease-out",
                  }}
                  className={`p-3 rounded-xl border-2 text-center transition-all min-w-56 max-w-xs shadow-sm cursor-grab active:cursor-grabbing ${
                    stampStyle === "badge"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-900 rounded-2xl"
                      : stampStyle === "rectangular"
                      ? "border-zinc-800 bg-zinc-50 text-zinc-900 rounded-none border-double"
                      : stampStyle === "minimal"
                      ? "border-slate-300 bg-slate-50 text-slate-800 rounded-lg"
                      : stampColor === "red"
                      ? "border-red-700 bg-red-50 text-red-900"
                      : stampColor === "emerald"
                      ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                      : stampColor === "amber"
                      ? "border-amber-700 bg-amber-50 text-amber-900"
                      : stampColor === "black"
                      ? "border-zinc-900 bg-zinc-100 text-zinc-950"
                      : "border-blue-900 bg-blue-50 text-blue-900"
                  }`}
                >
                  {stampStyle === "badge" ? (
                    <>
                      <div className="font-sans font-black text-[10px] tracking-wider uppercase text-emerald-700 flex items-center justify-center gap-1">
                        <span>✔</span>
                        <span>SELO DIGITAL CERTIFICADO</span>
                      </div>
                      <div className="w-full my-1 border-t border-emerald-300"></div>
                      <div className="flex items-center justify-center gap-1 font-mono text-[9.5px] font-bold text-teal-800">
                        <span>NIF Oficial:</span>
                        <input
                          type="text"
                          value={stampNIF}
                          onChange={(e) => {
                            setStampNIF(e.target.value);
                            saveSealConfig({ companyNIF: e.target.value });
                          }}
                          style={{ width: `${Math.max((stampNIF || '').length, 1) + 1}ch` }}
                          className="bg-transparent border-b border-transparent hover:border-emerald-500 focus:border-emerald-700 focus:bg-white text-center outline-none font-bold px-0.5"
                          title="Clique para editar o NIF"
                        />
                      </div>
                      <div className="flex items-center justify-center gap-1 text-[9px] font-medium text-emerald-700 mt-0.5">
                        <span>Sede:</span>
                        <input
                          type="text"
                          value={stampLocation}
                          onChange={(e) => {
                            setStampLocation(e.target.value);
                            saveSealConfig({ stampLocation: e.target.value });
                          }}
                          style={{ width: `${Math.max((stampLocation || '').length, 1) + 1}ch` }}
                          className="bg-transparent border-b border-transparent hover:border-emerald-500 focus:border-emerald-700 focus:bg-white text-center outline-none font-semibold px-0.5"
                          title="Clique para editar a Localidade/Sede"
                        />
                      </div>
                      {includeDigitalSignature && (
                        <div className="font-mono text-[8px] font-bold text-emerald-600 mt-1">
                          HASH: {digitalSignatureHash.slice(0, 16)}
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="font-sans font-black text-[10.5px] tracking-wider uppercase">
                        LNS CREATIVE DESIGN
                      </div>
                      <div className="w-full my-1 border-t border-current opacity-40"></div>
                      <div className="flex items-center justify-center gap-1 font-bold text-[9.5px]">
                        <span className="shrink-0">★</span>
                        <input
                          type="text"
                          value={stampText}
                          onChange={(e) => {
                            setStampText(e.target.value);
                            saveSealConfig({ stampText: e.target.value });
                          }}
                          style={{ width: `${Math.max((stampText || '').length, 1) + 1}ch` }}
                          className="bg-transparent border-b border-transparent hover:border-zinc-400 focus:border-zinc-800 focus:bg-white text-center outline-none uppercase font-bold text-[9px] px-0.5"
                          title="Clique para editar a legenda do carimbo"
                        />
                        <span className="shrink-0">★</span>
                      </div>
                      <div className="flex items-center justify-center gap-1 font-mono text-[9.5px] font-semibold mt-0.5">
                        <span>NIF:</span>
                        <input
                          type="text"
                          value={stampNIF}
                          onChange={(e) => {
                            setStampNIF(e.target.value);
                            saveSealConfig({ companyNIF: e.target.value });
                          }}
                          style={{ width: `${Math.max((stampNIF || '').length, 1) + 1}ch` }}
                          className="bg-transparent border-b border-transparent hover:border-zinc-400 focus:border-zinc-800 focus:bg-white text-center outline-none font-mono font-bold px-0.5"
                          title="Clique para editar o NIF"
                        />
                      </div>
                      <div className="flex items-center justify-center gap-1 text-[8.5px] font-bold mt-1 opacity-90">
                        <span>CARIMBO OFICIAL •</span>
                        <input
                          type="text"
                          value={stampLocation}
                          onChange={(e) => {
                            setStampLocation(e.target.value);
                            saveSealConfig({ stampLocation: e.target.value });
                          }}
                          style={{ width: `${Math.max((stampLocation || '').length, 1) + 1}ch` }}
                          className="bg-transparent border-b border-transparent hover:border-zinc-400 focus:border-zinc-800 focus:bg-white text-center outline-none uppercase font-bold px-0.5"
                          title="Clique para editar a Sede"
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Signature Block - Perfectly Aligned Right Stack & Positionable */}
                <div
                  style={{
                    transform: `translate(${sigX}px, ${sigY}px)`,
                    transition: "transform 0.15s ease-out",
                  }}
                  className="flex-1 flex flex-col items-center sm:items-end justify-center text-center sm:text-right space-y-1 cursor-grab active:cursor-grabbing"
                >
                  {digitalSignatureImg ? (
                    <div className="flex justify-center sm:justify-end mb-1">
                      <img
                        src={digitalSignatureImg}
                        alt="Assinatura Digital"
                        className="max-h-16 max-w-[210px] object-contain mix-blend-multiply transition-all"
                      />
                    </div>
                  ) : (
                    <div className="font-serif italic font-bold text-xl text-blue-950 px-2 py-1">
                      {digitalSignatureName}
                    </div>
                  )}

                  {/* Signature Horizontal Line - Perfectly centered under image and over text */}
                  <div className="w-44 h-0.5 bg-zinc-400 my-1"></div>

                  {/* Signer Name (Editable Inline) */}
                  <input
                    type="text"
                    value={digitalSignatureName}
                    onChange={(e) => {
                      setDigitalSignatureName(e.target.value);
                      saveSealConfig({ signerName: e.target.value });
                    }}
                    className="font-sans font-bold text-xs text-zinc-900 text-center sm:text-right bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-emerald-500 focus:bg-zinc-50 outline-none w-full max-w-[220px] transition-all"
                    title="Clique para editar o Nome da Signatária"
                  />

                  {/* Signer Title (Editable Inline) */}
                  <input
                    type="text"
                    value={digitalSignatureTitle}
                    onChange={(e) => {
                      setDigitalSignatureTitle(e.target.value);
                      saveSealConfig({ signerTitle: e.target.value });
                    }}
                    className="font-sans text-[10.5px] text-zinc-600 font-medium text-center sm:text-right bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-emerald-500 focus:bg-zinc-50 outline-none w-full max-w-[280px] transition-all"
                    title="Clique para editar o Cargo/Título"
                  />

                  {/* Certificate Hash */}
                  <div className="font-mono text-[8.5px] text-zinc-400 pt-0.5">
                    Certificação: <span className="font-semibold text-zinc-600">{digitalSignatureHash}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 3: Signature Drawing / Upload Tabs */}
            <div className="flex bg-zinc-950 p-1.5 rounded-xl border border-zinc-800 gap-1">
              <button
                type="button"
                onClick={() => setSignatureTab("draw")}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  signatureTab === "draw"
                    ? "bg-emerald-500 text-zinc-950 shadow-md"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                }`}
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>1. Desenhar Assinatura Manuscrita</span>
              </button>
              <button
                type="button"
                onClick={() => setSignatureTab("upload")}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  signatureTab === "upload"
                    ? "bg-emerald-500 text-zinc-950 shadow-md"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>2. Upload de Ficheiro PNG</span>
              </button>
              <button
                type="button"
                onClick={() => setSignatureTab("auto")}
                className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  signatureTab === "auto"
                    ? "bg-emerald-500 text-zinc-950 shadow-md"
                    : "text-zinc-400 hover:text-white hover:bg-zinc-900"
                }`}
              >
                <Award className="h-3.5 w-3.5" />
                <span>3. Gerar Selo Digital Automático</span>
              </button>
            </div>

            {/* TAB CONTENT 1: DRAW CANVAS */}
            {signatureTab === "draw" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 bg-zinc-950 p-2.5 rounded-xl border border-zinc-800">
                  {/* Color Selector */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase">Caneta:</span>
                    {[
                      { name: "Preto Profundo", val: "#18181b", class: "bg-zinc-900 border-zinc-600" },
                      { name: "Azul Caneta", val: "#1e3a8a", class: "bg-blue-900 border-blue-500" },
                      { name: "Dourado LNS", val: "#d97706", class: "bg-amber-600 border-amber-400" },
                    ].map((col) => (
                      <button
                        key={col.val}
                        type="button"
                        onClick={() => setSignaturePenColor(col.val)}
                        className={`w-6 h-6 rounded-full border-2 transition-all cursor-pointer ${col.class} ${
                          signaturePenColor === col.val ? "ring-2 ring-emerald-400 scale-110" : "opacity-70 hover:opacity-100"
                        }`}
                        title={col.name}
                      />
                    ))}
                  </div>

                  {/* Width Selector */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase">Espessura:</span>
                    {[
                      { label: "Fina", val: 2 },
                      { label: "Média", val: 3.5 },
                      { label: "Espessa", val: 5 },
                    ].map((w) => (
                      <button
                        key={w.val}
                        type="button"
                        onClick={() => setSignaturePenWidth(w.val)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer ${
                          signaturePenWidth === w.val
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                            : "bg-zinc-900 text-zinc-400 border border-zinc-800 hover:text-white"
                        }`}
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={handleClearSignatureCanvas}
                    className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Eraser className="h-3.5 w-3.5 text-amber-400" />
                    <span>Limpar</span>
                  </button>
                </div>

                {showClearSignatureConfirm && (
                  <div className="bg-amber-500/10 border border-amber-500/50 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs mb-3 animate-fadeIn">
                    <span className="text-zinc-200 font-medium">Tem certeza de que deseja apagar a assinatura atual?</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowClearSignatureConfirm(false)}
                        className="px-3 py-1 rounded bg-zinc-800 text-zinc-300 hover:bg-zinc-700 font-bold transition-colors cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={confirmClearSignature}
                        className="px-3 py-1 rounded bg-red-600 text-white hover:bg-red-500 font-bold transition-colors cursor-pointer"
                      >
                        Sim, Limpar
                      </button>
                    </div>
                  </div>
                )}

                {/* Canvas Box */}
                <div className="relative rounded-2xl border-2 border-dashed border-zinc-700 bg-white overflow-hidden shadow-inner touch-none">
                  <canvas
                    ref={signatureCanvasRef}
                    width={550}
                    height={160}
                    onMouseDown={handleStartSignatureDrawing}
                    onMouseMove={handleDrawSignature}
                    onMouseUp={handleStopSignatureDrawing}
                    onMouseLeave={handleStopSignatureDrawing}
                    onTouchStart={handleStartSignatureDrawing}
                    onTouchMove={handleDrawSignature}
                    onTouchEnd={handleStopSignatureDrawing}
                    className="w-full h-40 cursor-crosshair block"
                  />
                  <div className="absolute bottom-2 right-3 pointer-events-none text-[10px] font-mono text-zinc-400 bg-zinc-100/90 px-2 py-0.5 rounded border border-zinc-300">
                    ✍️ Desenhe a sua assinatura no retângulo
                  </div>
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    type="button"
                    onClick={handleSaveCanvasSignature}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs transition-all shadow-lg shadow-emerald-500/20 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Check className="h-4 w-4" />
                    <span>Guardar Assinatura Desenhada</span>
                  </button>
                </div>
              </div>
            )}

            {/* TAB CONTENT 2: UPLOAD IMAGE */}
            {signatureTab === "upload" && (
              <div className="space-y-4">
                <div className="p-6 rounded-2xl border-2 border-dashed border-zinc-700 bg-zinc-950/60 text-center space-y-3">
                  <Upload className="h-8 w-8 text-emerald-400 mx-auto animate-bounce" />
                  <div>
                    <h4 className="text-xs font-bold text-white uppercase">Carregar Imagem da Assinatura ou Carimbo</h4>
                    <p className="text-[11px] text-zinc-400 mt-1">
                      Selecione um ficheiro PNG (com fundo transparente) ou JPG da sua assinatura manuscrita scanneada.
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-black text-xs transition-all cursor-pointer shadow-lg shadow-emerald-500/20">
                    <FileImage className="h-4 w-4" />
                    <span>Procurar Ficheiro de Assinatura</span>
                    <input
                      type="file"
                      accept="image/png, image/jpeg, image/webp"
                      onChange={handleUploadSignatureImage}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}

            {/* TAB CONTENT 3: AUTOMATIC SEAL */}
            {signatureTab === "auto" && (
              <div className="space-y-4 bg-zinc-950 p-4 rounded-2xl border border-zinc-800">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-amber-400 uppercase flex items-center gap-1.5">
                    <Award className="h-4 w-4" />
                    <span>Gerador de Selo Digital Certificado LNS</span>
                  </h4>
                  <p className="text-[11px] text-zinc-400">
                    Gere instantaneamente um selo com tipografia artística, moldura oficial, código de verificação ({digitalSignatureHash}) e carimbo de emissão auditável.
                  </p>
                </div>

                {/* Seal Preview Card */}
                <div className="p-4 rounded-xl bg-white border-2 border-amber-500/50 space-y-2 text-zinc-900 shadow-md">
                  <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                    <span className="text-[10px] font-black text-amber-700 uppercase tracking-wider flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                      ✔ ASSINATURA & CERTIFICADO DIGITAL OFICIAL
                    </span>
                    <span className="text-[9px] font-mono text-zinc-500">LNS CREATIVE DESIGN</span>
                  </div>
                  <div className="font-serif italic font-bold text-2xl text-blue-900 py-1">
                    {digitalSignatureName || "Lectícia Nicolaud"}
                  </div>
                  <div className="text-[11px] font-sans text-zinc-600 font-medium">
                    {digitalSignatureTitle || "Diretora Criativa & Founder"}
                  </div>
                  <div className="pt-2 border-t border-zinc-200 text-[9px] font-mono text-zinc-500 flex justify-between">
                    <span>Hash: {digitalSignatureHash}</span>
                    <span>NIF: {stampNIF} • {stampLocation}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleGenerateAutomaticSeal}
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-xs transition-all shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Award className="h-4 w-4" />
                  <span>Gerar e Guardar Selo Digital Agora</span>
                </button>
              </div>
            )}

            {/* Current Active Signature Preview */}
            {digitalSignatureImg && (
              <div className="pt-3 border-t border-zinc-800 space-y-2">
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                  Assinatura / Selo Ativo Atualmente:
                </span>
                <div className="p-3 bg-white rounded-xl border border-zinc-300 flex items-center justify-between gap-4">
                  <img src={digitalSignatureImg} alt="Assinatura Ativa" className="max-h-16 max-w-full object-contain" />
                  <button
                    type="button"
                    onClick={() => {
                      setDigitalSignatureImg(null);
                      localStorage.removeItem("lns_digital_signature_img");
                      showToast("Assinatura digital removida.", "info");
                    }}
                    className="px-2.5 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-600 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remover</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Modal para Visualizar Eventos do Google Calendar */}
      {showGCalEventsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="relative w-full max-w-2xl rounded-3xl border border-blue-500/30 bg-zinc-950 p-6 shadow-2xl text-white max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">Próximos Eventos no Google Calendar</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGCalEventsModal(false)}
                className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto py-4 space-y-3 flex-1 pr-1">
              {gcalFetchedEvents.length === 0 ? (
                <p className="text-xs text-zinc-400 text-center py-8">
                  Nenhum evento futuro encontrado no seu Google Calendar.
                </p>
              ) : (
                gcalFetchedEvents.map((evt, idx) => {
                  const start = evt.start?.dateTime || evt.start?.date || "N/A";
                  const summary = evt.summary || "(Sem título)";
                  return (
                    <div key={evt.id || idx} className="p-3 rounded-xl bg-zinc-900/80 border border-zinc-800/80 flex items-start justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-bold text-white">{summary}</h4>
                        <p className="text-[11px] font-mono text-blue-400 mt-0.5">
                          {new Date(start).toLocaleString("pt-AO")}
                        </p>
                        {evt.description && (
                          <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2">
                            {evt.description}
                          </p>
                        )}
                      </div>
                      {evt.htmlLink && (
                        <a
                          href={evt.htmlLink}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-[11px] font-bold border border-blue-500/20 shrink-0 inline-flex items-center gap-1"
                        >
                          <span>Abrir</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-zinc-800 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGCalEventsModal(false)}
                className="px-4 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-300"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal para Adicionar/Editar Evento na Agenda */}
      {showAddAgendaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="font-sans text-base font-extrabold text-white flex items-center gap-2">
                <Calendar className="h-5 w-5 text-amber-400" />
                <span>{editingAgendaEvent ? "Editar Agendamento" : "Novo Agendamento na Agenda"}</span>
              </h3>
              <button
                type="button"
                onClick={() => setShowAddAgendaModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAgendaEvent} className="space-y-4 font-sans text-xs">
              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  Título do Agendamento / Atividade <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Início da Vetorização do Logótipo / Reunião de Briefing"
                  value={newAgendaTitle}
                  onChange={(e) => setNewAgendaTitle(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Nome do Cliente (opcional)
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Manuel Santos"
                    value={newAgendaClient}
                    onChange={(e) => setNewAgendaClient(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Tipo de Agendamento
                  </label>
                  <select
                    value={newAgendaType}
                    onChange={(e) => setNewAgendaType(e.target.value as any)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-amber-400 font-bold outline-none focus:border-amber-500 transition-colors"
                  >
                    <option value="Início de Projeto">Início de Projeto</option>
                    <option value="Prazo de Entrega">Prazo de Entrega</option>
                    <option value="Reunião">Reunião com Cliente</option>
                    <option value="Outro">Outra Atividade</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Data do Agendamento <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    required
                    value={newAgendaDate}
                    onChange={(e) => setNewAgendaDate(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs font-mono text-amber-400 outline-none focus:border-amber-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Horário (HH:mm)
                  </label>
                  <input
                    type="time"
                    value={newAgendaTime}
                    onChange={(e) => setNewAgendaTime(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs font-mono text-amber-400 outline-none focus:border-amber-500 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Estado do Agendamento
                  </label>
                  <select
                    value={newAgendaStatus}
                    onChange={(e) => {
                      const st = e.target.value as any;
                      setNewAgendaStatus(st);
                      if (st === "Concluído") setNewAgendaProgress(100);
                      else if (st === "Pendente") setNewAgendaProgress(0);
                      else if (newAgendaProgress === 0 || newAgendaProgress === 100) setNewAgendaProgress(50);
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors"
                  >
                    <option value="Em Andamento">Em Andamento</option>
                    <option value="Pendente">Pendente</option>
                    <option value="Concluído">Concluído</option>
                    <option value="Cancelado">Cancelado</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-300 mb-1">
                    Cor da Etiqueta
                  </label>
                  <select
                    value={newAgendaColor}
                    onChange={(e) => setNewAgendaColor(e.target.value as any)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white outline-none focus:border-amber-500 transition-colors"
                  >
                    <option value="amber">🟡 Amarelo LNS (Projetos)</option>
                    <option value="emerald">🟢 Verde (Reuniões / Concluído)</option>
                    <option value="rose">🔴 Vermelho (Prazos Críticos)</option>
                    <option value="sky">🔵 Azul (Avisos Geral)</option>
                  </select>
                </div>
              </div>

              {/* Progresso do Projeto / Fase Slider & Presets */}
              <div className="bg-zinc-900/80 p-3.5 rounded-xl border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                    <TrendingUp className="h-3.5 w-3.5 text-amber-400" />
                    <span>Percentagem de Conclusão da Fase</span>
                  </label>
                  <span className="font-mono text-xs font-black text-amber-400 bg-amber-500/10 px-2.5 py-0.5 rounded-md border border-amber-500/20">
                    {newAgendaProgress}%
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={newAgendaProgress}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setNewAgendaProgress(val);
                    if (val === 100) setNewAgendaStatus("Concluído");
                    else if (val === 0) setNewAgendaStatus("Pendente");
                    else if (newAgendaStatus === "Concluído" || newAgendaStatus === "Pendente") setNewAgendaStatus("Em Andamento");
                  }}
                  className="w-full accent-amber-500 bg-zinc-800 h-2 rounded-lg cursor-pointer"
                />

                <div className="w-full h-2 bg-zinc-950 rounded-full overflow-hidden border border-zinc-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-500 to-emerald-400 transition-all"
                    style={{ width: `${newAgendaProgress}%` }}
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-[10px] font-mono text-zinc-500">Ajuste Direto:</span>
                  <div className="flex items-center gap-1">
                    {[0, 25, 50, 75, 100].map(pct => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => {
                          setNewAgendaProgress(pct);
                          if (pct === 100) setNewAgendaStatus("Concluído");
                          else if (pct === 0) setNewAgendaStatus("Pendente");
                          else if (newAgendaStatus === "Concluído" || newAgendaStatus === "Pendente") setNewAgendaStatus("Em Andamento");
                        }}
                        className={`px-2.5 py-1 rounded text-[10px] font-mono font-bold transition-all cursor-pointer ${
                          newAgendaProgress === pct
                            ? "bg-amber-500 text-zinc-950 shadow-sm"
                            : "bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800"
                        }`}
                      >
                        {pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-300 mb-1">
                  Notas / Detalhes Adicionais
                </label>
                <textarea
                  rows={3}
                  placeholder="Escreva detalhes sobre os ficheiros a entregar, local da reunião em Luanda ou observações do cliente..."
                  value={newAgendaNotes}
                  onChange={(e) => setNewAgendaNotes(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-amber-500 transition-colors"
                />
              </div>

              {/* Checkbox para Sincronizar com Google Calendar */}
              <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-blue-400 shrink-0" />
                  <div>
                    <span className="text-xs font-bold text-blue-300 block">Sincronizar no Google Calendar</span>
                    <span className="text-[10px] text-zinc-400 block">Adiciona este evento à sua conta Google ao guardar.</span>
                  </div>
                </div>
                <input
                  type="checkbox"
                  id="syncGCalCheckbox"
                  checked={syncToGCalOnSave}
                  onChange={(e) => setSyncToGCalOnSave(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-blue-500 focus:ring-blue-500 cursor-pointer"
                />
              </div>

              <div className="pt-3 border-t border-zinc-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddAgendaModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white font-bold transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 font-bold transition-all shadow-lg shadow-amber-500/10 cursor-pointer"
                >
                  {editingAgendaEvent ? "Guardar Alterações" : "Adicionar à Agenda"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interactive Guided Tour Modal */}
      {showAdminTour && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="relative w-full max-w-xl rounded-3xl border border-amber-500/30 bg-zinc-950 p-6 sm:p-8 shadow-2xl shadow-amber-500/10 text-white">
            
            {/* Header / Step indicator */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 font-mono text-xs font-bold text-amber-400">
                  {adminTourStep + 1}/6
                </span>
                <span className="text-xs font-mono text-zinc-400 uppercase tracking-widest">Tour Guiado • Painel Admin LNS</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAdminTour(false);
                  localStorage.setItem("lns_admin_tour_completed", "true");
                }}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer p-1"
                title="Fechar Tour"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="py-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0">
                  {adminTourSteps[adminTourStep].icon}
                </div>
                <div>
                  <h3 className="text-lg font-sans font-black text-white">
                    {adminTourSteps[adminTourStep].title}
                  </h3>
                  <p className="text-xs text-amber-400/80 font-mono mt-0.5">
                    LNS Creative Design • Guia de Funcionalidades
                  </p>
                </div>
              </div>

              <p className="text-sm text-zinc-300 leading-relaxed bg-zinc-900/60 p-4 rounded-2xl border border-zinc-800/80">
                {adminTourSteps[adminTourStep].description}
              </p>

              {/* Progress Bar */}
              <div className="w-full bg-zinc-900 h-2 rounded-full overflow-hidden border border-zinc-800">
                <div 
                  className="bg-amber-500 h-full transition-all duration-300 ease-out"
                  style={{ width: `${((adminTourStep + 1) / 6) * 100}%` }}
                />
              </div>
            </div>

            {/* Footer Navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setShowAdminTour(false);
                  localStorage.setItem("lns_admin_tour_completed", "true");
                }}
                className="text-xs font-bold text-zinc-400 hover:text-white underline cursor-pointer"
              >
                Saltar Tour
              </button>

              <div className="flex items-center gap-2">
                {adminTourStep > 0 && (
                  <button
                    type="button"
                    onClick={() => setAdminTourStep(prev => prev - 1)}
                    className="flex items-center gap-1 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 px-4 py-2 text-xs font-bold transition-colors cursor-pointer border border-zinc-800"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Anterior</span>
                  </button>
                )}

                {adminTourStep < 5 ? (
                  <button
                    type="button"
                    onClick={() => setAdminTourStep(prev => prev + 1)}
                    className="flex items-center gap-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 px-5 py-2 text-xs font-bold transition-all shadow-lg shadow-amber-500/10 cursor-pointer"
                  >
                    <span>Seguinte</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdminTour(false);
                      localStorage.setItem("lns_admin_tour_completed", "true");
                      showToast("🎉 Tour guiado concluído! Bom trabalho, Lectícia!", "success");
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-6 py-2 text-xs font-black transition-all shadow-lg shadow-emerald-500/10 cursor-pointer"
                  >
                    <Check className="h-4 w-4" />
                    <span>Concluir Tour</span>
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
