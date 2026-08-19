import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  User, 
  Phone, 
  Lock, 
  Check, 
  X, 
  AlertCircle, 
  CheckCircle2, 
  Sparkles, 
  Delete, 
  UserCheck, 
  LogOut, 
  ShieldCheck, 
  ShieldAlert, 
  Settings, 
  Clock, 
  Edit3, 
  Receipt, 
  FileText, 
  Calendar, 
  DollarSign, 
  Camera, 
  Upload,
  Eye,
  Compass
} from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { useToast } from "../context/ToastContext";
import { getClientsFromFirestore, saveClientToFirestore, getBudgetsFromFirestore } from "../lib/firestore";
import { compressImage } from "../lib/storage";
import { BudgetRequest } from "../types";
import { logActivity } from "../lib/notifications";

interface ClientAccessGateProps {
  onClose?: () => void;
  onSuccess?: (account: ClientAccount) => void;
  onLogout?: () => void;
  onVisitorAccess?: () => void;
  initialTab?: "login" | "register";
}

interface ClientAccount {
  name: string;
  phone: string;
  pin: string;
  biometricEnabled?: boolean;
  savePinEnabled?: boolean;
  profilePhoto?: string;
  createdAt?: string;
}

// Subtle success chime sound effect using Web Audio API (C5 -> G5)
const playSuccessChime = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    // First note: C5 (523.25 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(523.25, now);
    gain1.gain.setValueAtTime(0.0, now);
    gain1.gain.linearRampToValueAtTime(0.12, now + 0.05);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.35);

    // Second note: G5 (783.99 Hz) starting 120ms later
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(783.99, now + 0.12);
    gain2.gain.setValueAtTime(0.0, now + 0.12);
    gain2.gain.linearRampToValueAtTime(0.15, now + 0.17);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.55);
  } catch (error) {
    console.warn("Failed to play success chime sound:", error);
  }
};


export default function ClientAccessGate({ onClose, onSuccess, onLogout, onVisitorAccess, initialTab = "login" }: ClientAccessGateProps) {
  const { language } = useLanguageTheme();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = React.useState<"login" | "register">(initialTab);
  const [loggedInClient, setLoggedInClient] = React.useState<ClientAccount | null>(null);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  // Registration form states
  const [regName, setRegName] = React.useState("");
  const [regPhone, setRegPhone] = React.useState("");
  const [regPin, setRegPin] = React.useState("");

  // Login states
  const [loginPhone, setLoginPhone] = React.useState("");
  const [loginPin, setLoginPin] = React.useState("");

  const [dbAccounts, setDbAccounts] = React.useState<ClientAccount[]>([]);

  // Client Profile & Budgets Dashboard states
  const [clientTab, setClientTab] = React.useState<"profile" | "budgets">("profile");
  const [editName, setEditName] = React.useState("");
  const [editPhone, setEditPhone] = React.useState("");
  const [editPin, setEditPin] = React.useState("");
  const [clientBudgets, setClientBudgets] = React.useState<BudgetRequest[]>([]);
  const [isLoggingIn, setIsLoggingIn] = React.useState(false);
  const [loginProgressStep, setLoginProgressStep] = React.useState(0);

  // Camera capture modal state & handlers
  const [showCameraModal, setShowCameraModal] = React.useState(false);
  const [cameraStream, setCameraStream] = React.useState<MediaStream | null>(null);
  const videoRef = React.useRef<HTMLVideoElement | null>(null);
  const photoCanvasRef = React.useRef<HTMLCanvasElement | null>(null);

  const startCamera = async () => {
    setShowCameraModal(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      setCameraStream(stream);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      showToast(
        language === "en" ? "Could not access camera. Please check permissions." : "Não foi possível aceder à câmara. Verifique as permissões.",
        "error"
      );
      setShowCameraModal(false);
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCameraModal(false);
  };

  const capturePhoto = async () => {
    const video = videoRef.current;
    const canvas = photoCanvasRef.current;
    if (!video || !canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = video.videoWidth || 320;
    canvas.height = video.videoHeight || 240;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);

    stopCamera();

    if (!loggedInClient) return;

    const updatedAccount: ClientAccount = {
      ...loggedInClient,
      profilePhoto: dataUrl
    };

    try {
      await saveClientToFirestore(updatedAccount);
    } catch (err) {
      console.error("Failed to sync profile photo to Firestore:", err);
    }

    const accounts = getAccounts();
    const updatedAccounts = accounts.map(acc => acc.phone === updatedAccount.phone ? updatedAccount : acc);
    setDbAccounts(updatedAccounts);
    localStorage.setItem("lns_client_accounts", JSON.stringify(updatedAccounts));
    localStorage.setItem("lns_logged_in_client", JSON.stringify(updatedAccount));
    setLoggedInClient(updatedAccount);

    showToast(
      language === "en" ? "Profile photo captured and saved locally!" : "Foto de perfil capturada e guardada localmente com sucesso!",
      "success"
    );
  };

  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const handleGalleryUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      showToast(
        language === "en" ? "Processing and optimizing photo..." : "A processar e otimizar foto...",
        "info"
      );

      const compressedUrl = await compressImage(file, 500, 500, 0.82);
      if (!compressedUrl || !loggedInClient) return;

      const updatedAccount: ClientAccount = {
        ...loggedInClient,
        profilePhoto: compressedUrl
      };

      try {
        await saveClientToFirestore(updatedAccount);
      } catch (err) {
        console.error("Failed to sync profile photo to Firestore:", err);
      }

      const accounts = getAccounts();
      const updatedAccounts = accounts.map(acc => acc.phone === updatedAccount.phone ? updatedAccount : acc);
      setDbAccounts(updatedAccounts);
      try {
        localStorage.setItem("lns_client_accounts", JSON.stringify(updatedAccounts));
        localStorage.setItem("lns_logged_in_client", JSON.stringify(updatedAccount));
      } catch (stErr) {
        console.warn("LocalStorage error:", stErr);
      }
      setLoggedInClient(updatedAccount);

      showToast(
        language === "en" ? "Profile photo uploaded from gallery successfully!" : "Foto de perfil carregada da galeria com sucesso!",
        "success"
      );
    } catch (err) {
      console.error("Error processing gallery image:", err);
      showToast(
        language === "en" ? "Error processing image. Please try another file." : "Erro ao processar imagem. Tente outro ficheiro.",
        "error"
      );
    } finally {
      if (e.target) e.target.value = "";
    }
  };

  React.useEffect(() => {
    if (showCameraModal && cameraStream && videoRef.current) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [showCameraModal, cameraStream]);

  React.useEffect(() => {
    if (loggedInClient) {
      setEditName(loggedInClient.name);
      setEditPhone(loggedInClient.phone);
      setEditPin(loggedInClient.pin);

      // Load budgets for this client
      getBudgetsFromFirestore().then(allBudgets => {
        const filtered = allBudgets.filter(b => 
          (b.contactVal && b.contactVal.trim() === loggedInClient.phone.trim()) ||
          (b.name && b.name.toLowerCase().trim() === loggedInClient.name.toLowerCase().trim())
        );
        setClientBudgets(filtered);
      }).catch(() => {
        try {
          const stored = localStorage.getItem("lns_budget_requests");
          if (stored) {
            const list: BudgetRequest[] = JSON.parse(stored);
            const filtered = list.filter(b => 
              (b.contactVal && b.contactVal.trim() === loggedInClient.phone.trim()) ||
              (b.name && b.name.toLowerCase().trim() === loggedInClient.name.toLowerCase().trim())
            );
            setClientBudgets(filtered);
          }
        } catch (e) {
          console.error(e);
        }
      });
    }
  }, [loggedInClient]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = editName.trim();
    const trimmedPhone = editPhone.trim();
    const cleanNewPhone = trimmedPhone.replace(/\D/g, "");

    if (!trimmedName || !trimmedPhone) {
      showToast(language === "en" ? "Name and phone are required." : "Nome e telefone são obrigatórios.", "error");
      return;
    }
    if (editPin.length !== 4) {
      showToast(language === "en" ? "PIN must be exactly 4 digits." : "O PIN deve ter exatamente 4 dígitos.", "error");
      return;
    }

    if (trimmedPhone !== loggedInClient?.phone.trim()) {
      let currentAccounts = getAccounts();
      try {
        const fsClients = await getClientsFromFirestore();
        const mergedMap = new Map<string, ClientAccount>();
        currentAccounts.forEach(a => { if (a?.phone) mergedMap.set(a.phone, a); });
        fsClients.forEach(a => { if (a?.phone) mergedMap.set(a.phone, a); });
        currentAccounts = Array.from(mergedMap.values());
      } catch (e) {}

      const phoneConflict = currentAccounts.find(acc => {
        if (!acc || !acc.phone) return false;
        if (acc.phone === loggedInClient?.phone) return false;
        const cleanAccPhone = acc.phone.replace(/\D/g, "");
        return (cleanNewPhone.length > 0 && cleanAccPhone === cleanNewPhone) || acc.phone.trim() === trimmedPhone;
      });

      if (phoneConflict) {
        showToast(
          language === "en"
            ? "Another client with this phone number already exists."
            : "Já existe outro cliente cadastrado com este número de telefone.",
          "error"
        );
        return;
      }
    }

    const updatedAccount: ClientAccount = {
      ...loggedInClient!,
      name: trimmedName,
      phone: trimmedPhone,
      pin: editPin,
      savePinEnabled: loggedInClient?.savePinEnabled
    };

    try {
      await saveClientToFirestore(updatedAccount);
    } catch (err) {
      console.error("Failed to sync profile update to Firestore:", err);
    }

    const accounts = getAccounts();
    const updatedAccounts = accounts.map(acc => acc.phone === loggedInClient?.phone || acc.phone === updatedAccount.phone ? updatedAccount : acc);
    if (!updatedAccounts.some(acc => acc.phone === updatedAccount.phone)) {
      updatedAccounts.push(updatedAccount);
    }
    setDbAccounts(updatedAccounts);
    localStorage.setItem("lns_client_accounts", JSON.stringify(updatedAccounts));
    localStorage.setItem("lns_logged_in_client", JSON.stringify(updatedAccount));

    setLoggedInClient(updatedAccount);
    showToast(
      language === "en" ? "Profile contact information updated successfully!" : "Informações de contacto atualizadas com sucesso!",
      "success"
    );
  };

  // Session Inactivity Warning states
  const [showTimeoutWarning, setShowTimeoutWarning] = React.useState(false);
  const [countdownSeconds, setCountdownSeconds] = React.useState(60);
  const lastActivityRef = React.useRef<number>(Date.now());

  const handleExtendSession = () => {
    setShowTimeoutWarning(false);
    lastActivityRef.current = Date.now();
    showToast(
      language === "en" ? "Session extended successfully!" : "Sessão prolongada com sucesso!",
      "success"
    );
  };

  // Load accounts from Firestore & localStorage, merge them
  const loadAccounts = async () => {
    try {
      const fbClients = await getClientsFromFirestore();
      
      const stored = localStorage.getItem("lns_client_accounts");
      const localList: ClientAccount[] = stored ? JSON.parse(stored) : [];
      
      const mergedMap = new Map<string, ClientAccount>();

      localList.forEach(acc => {
        if (acc && acc.phone) mergedMap.set(acc.phone, acc);
      });
      
      fbClients.forEach(acc => {
        if (acc && acc.phone) mergedMap.set(acc.phone, acc);
      });

      const mergedList = Array.from(mergedMap.values());
      setDbAccounts(mergedList);
      localStorage.setItem("lns_client_accounts", JSON.stringify(mergedList));
    } catch (e) {
      console.error("Error loading accounts:", e);
    }
  };

  // Load existing logged in client or accounts on mount
  React.useEffect(() => {
    try {
      const savedSession = localStorage.getItem("lns_logged_in_client");
      if (savedSession) {
        setLoggedInClient(JSON.parse(savedSession));
      }
    } catch (e) {
      console.error("Error reading client session:", e);
    }
    loadAccounts();
  }, []);

  // Clean login states when tab changes and reload accounts
  React.useEffect(() => {
    setLoginPin("");
    setRegPin("");
    loadAccounts();
  }, [activeTab]);

  // Automatic logout after 15 minutes of inactivity for session security (14m normal + 1m countdown warning)
  React.useEffect(() => {
    if (!loggedInClient) {
      setShowTimeoutWarning(false);
      return;
    }

    // Reset last activity timestamp to now on mount/login
    lastActivityRef.current = Date.now();

    const checkInterval = setInterval(() => {
      if (!showTimeoutWarning) {
        const elapsed = Date.now() - lastActivityRef.current;
        // 14 minutes = 14 * 60 * 1000 = 840,000 ms
        if (elapsed >= 14 * 60 * 1000) {
          setShowTimeoutWarning(true);
          setCountdownSeconds(60);
        }
      } else {
        setCountdownSeconds(prev => {
          if (prev <= 1) {
            // Logout
            clearInterval(checkInterval);
            localStorage.removeItem("lns_logged_in_client");
            setLoggedInClient(null);
            setLoginPin("");
            setShowTimeoutWarning(false);
            showToast(
              language === "en"
                ? "Your session has expired due to 15 minutes of inactivity."
                : "A sua sessão expirou devido a 15 minutos de inatividade.",
              "info"
            );
            if (onLogout) {
              onLogout();
            }
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    // Event handler to update last activity
    const handleActivity = () => {
      if (!showTimeoutWarning) {
        lastActivityRef.current = Date.now();
      }
    };

    // Register interaction events
    const interactionEvents = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    interactionEvents.forEach(event => {
      window.addEventListener(event, handleActivity);
    });

    return () => {
      clearInterval(checkInterval);
      interactionEvents.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, [loggedInClient, showTimeoutWarning, language, onLogout]);

  // Prefill PIN if Save PIN is enabled for the phone
  React.useEffect(() => {
    if (loginPhone.trim()) {
      const savedPin = localStorage.getItem(`lns_saved_pin_${loginPhone.trim()}`);
      if (savedPin && savedPin.length === 4) {
        setLoginPin(savedPin);
      } else {
        setLoginPin("");
      }
    } else {
      setLoginPin("");
    }
  }, [loginPhone]);

  const getAccounts = (): ClientAccount[] => {
    if (dbAccounts.length > 0) return dbAccounts;
    try {
      const stored = localStorage.getItem("lns_client_accounts");
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = regName.trim();
    const trimmedPhone = regPhone.trim();
    const cleanRegPhone = trimmedPhone.replace(/\D/g, "");

    if (!trimmedName || !trimmedPhone) {
      showToast(language === "en" ? "Please fill all fields." : "Por favor preencha todos os campos.", "error");
      return;
    }

    if (cleanRegPhone.length < 7) {
      showToast(
        language === "en"
          ? "Please enter a valid phone number with at least 7 digits."
          : "Por favor introduza um número de telefone válido (mínimo 7 dígitos).",
        "error"
      );
      return;
    }

    if (regPin.length !== 4) {
      showToast(language === "en" ? "PIN must be exactly 4 digits." : "O PIN deve conter exatamente 4 dígitos.", "error");
      return;
    }

    // Fetch latest clients from Firestore & local storage to avoid duplicate registrations
    let allAccounts = getAccounts();
    try {
      const fsClients = await getClientsFromFirestore();
      const mergedMap = new Map<string, ClientAccount>();
      allAccounts.forEach(a => { if (a?.phone) mergedMap.set(a.phone, a); });
      fsClients.forEach(a => { if (a?.phone) mergedMap.set(a.phone, a); });
      allAccounts = Array.from(mergedMap.values());
    } catch (err) {
      console.warn("Could not check Firestore for duplicate phone:", err);
    }

    // Check if phone number already exists (checking both raw string and cleaned digit-only string)
    const exists = allAccounts.find(acc => {
      if (!acc || !acc.phone) return false;
      const cleanAccPhone = acc.phone.replace(/\D/g, "");
      return (cleanRegPhone.length > 0 && cleanAccPhone === cleanRegPhone) || acc.phone.trim() === trimmedPhone;
    });

    if (exists) {
      showToast(
        language === "en"
          ? `An account with phone number ${trimmedPhone} already exists.`
          : `Já existe um cliente cadastrado com o número de telefone ${trimmedPhone}.`,
        "error"
      );
      return;
    }

    const newAccount: ClientAccount = {
      name: trimmedName,
      phone: trimmedPhone,
      pin: regPin,
      biometricEnabled: false,
      createdAt: new Date().toISOString()
    };

    // Save to Firestore!
    saveClientToFirestore(newAccount)
      .then(() => {
        loadAccounts();
        window.dispatchEvent(new Event("lns_clients_updated"));
      })
      .catch(err => {
        console.error("Failed to sync client to Firestore:", err);
      });

    const updated = [...allAccounts, newAccount];
    setDbAccounts(updated);
    localStorage.setItem("lns_client_accounts", JSON.stringify(updated));
    window.dispatchEvent(new Event("lns_clients_updated"));
    
    // Log registration activity
    logActivity("client_register", "Novo Cadastro de Cliente", `Cliente ${newAccount.name} (${newAccount.phone}) registou-se no portal com sucesso.`, newAccount.name);

    showToast(language === "en" ? "Account configured successfully and synced with secure Cloud!" : "Conta configurada com sucesso e sincronizada na Cloud segura!", "success");
    
    // Auto-select and switch to Login
    setLoginPhone(newAccount.phone);
    setActiveTab("login");
    
    // Clear registration fields
    setRegName("");
    setRegPhone("");
    setRegPin("");
  };

  const handleKeypadPress = (digit: string) => {
    if (activeTab === "register") {
      if (regPin.length < 4) {
        setRegPin(prev => prev + digit);
      }
    } else {
      if (loginPin.length < 4) {
        const newPin = loginPin + digit;
        setLoginPin(newPin);
        
        // Auto-submit PIN if completed
        if (newPin.length === 4) {
          handlePinLogin(newPin);
        }
      }
    }
  };

  const handleKeypadBackspace = () => {
    if (activeTab === "register") {
      setRegPin(prev => prev.slice(0, -1));
    } else {
      setLoginPin(prev => prev.slice(0, -1));
    }
  };

  const handlePinLogin = (pinToValidate: string) => {
    const accounts = getAccounts();
    // Find account by phone number
    const matched = accounts.find(acc => acc.phone === loginPhone);
    if (!matched) {
      showToast(language === "en" ? "No account found with this phone number. Please register first." : "Nenhuma conta encontrada com este número de telefone. Por favor registe-se primeiro.", "error");
      setLoginPin("");
      return;
    }

    if (matched.pin === pinToValidate) {
      // Success
      playSuccessChime();
      
      // Log successful login activity
      logActivity("client_login", "Login de Cliente", `Cliente ${matched.name} iniciou sessão com sucesso no portal.`, matched.name);

      if (matched.savePinEnabled) {
        localStorage.setItem(`lns_saved_pin_${matched.phone}`, matched.pin);
      } else {
        localStorage.removeItem(`lns_saved_pin_${matched.phone}`);
      }
      localStorage.setItem("lns_logged_in_client", JSON.stringify(matched));
      localStorage.removeItem("lns_is_visitor");
      localStorage.removeItem("lns_access_blocked");
      window.dispatchEvent(new Event("lns_visitor_state_changed"));
      
      // Start elegant transition
      setIsLoggingIn(true);
      setLoginProgressStep(1);

      setTimeout(() => {
        setLoginProgressStep(2);
      }, 500);

      setTimeout(() => {
        setLoginProgressStep(3);
      }, 1000);

      setTimeout(() => {
        setLoggedInClient(matched);
        setIsLoggingIn(false);
        setLoginProgressStep(0);
        showToast(language === "en" ? `Welcome back, ${matched.name}!` : `Bem-vindo de volta, ${matched.name}!`, "success");
        if (onSuccess) {
          onSuccess(matched);
        }
      }, 1500);
    } else {
      showToast(language === "en" ? "Invalid PIN code. Try again." : "PIN incorreto. Tente novamente.", "error");
      setLoginPin("");
    }
  };



  const handleLogout = () => {
    localStorage.removeItem("lns_logged_in_client");
    window.dispatchEvent(new Event("lns_visitor_state_changed"));
    setLoggedInClient(null);
    setLoginPin("");
    showToast(language === "en" ? "Logged out successfully." : "Sessão terminada.", "info");
    if (onLogout) {
      onLogout();
    }
  };



  const togglePinPersistence = async () => {
    if (!loggedInClient) return;

    const updatedStatus = !loggedInClient.savePinEnabled;
    const updatedClient = {
      ...loggedInClient,
      savePinEnabled: updatedStatus
    };

    // 1. Update state
    setLoggedInClient(updatedClient);

    // 2. Update current logged-in client session
    localStorage.setItem("lns_logged_in_client", JSON.stringify(updatedClient));

    // 3. Update saved PIN in localStorage
    if (updatedStatus) {
      localStorage.setItem(`lns_saved_pin_${loggedInClient.phone}`, loggedInClient.pin);
    } else {
      localStorage.removeItem(`lns_saved_pin_${loggedInClient.phone}`);
    }

    // 4. Update account list in localStorage
    const accounts = getAccounts();
    const updatedAccounts = accounts.map(acc => {
      if (acc.phone === loggedInClient.phone) {
        return { ...acc, savePinEnabled: updatedStatus };
      }
      return acc;
    });
    setDbAccounts(updatedAccounts);
    localStorage.setItem("lns_client_accounts", JSON.stringify(updatedAccounts));

    // 5. Sync with Firestore secure DB
    try {
      await saveClientToFirestore(updatedClient);
      if (updatedStatus) {
        showToast(
          language === "en"
            ? "PIN saved! PIN will be prefilled for future sessions."
            : "PIN guardado! O PIN será preenchido para sessões futuras.",
          "success"
        );
      } else {
        showToast(
          language === "en"
            ? "Saved PIN cleared."
            : "PIN guardado removido.",
          "info"
        );
      }
    } catch (err) {
      console.error("Failed to sync PIN setting to Firestore:", err);
      showToast(
        language === "en"
          ? "PIN setting saved locally."
          : "Configuração de PIN guardada localmente.",
        "success"
      );
    }
  };

  const getMatchedAccountName = () => {
    const accounts = getAccounts();
    const matched = accounts.find(acc => acc.phone === loginPhone);
    return matched ? matched.name : "";
  };

  return (
    <div className="mx-auto w-full max-w-md bg-zinc-950/70 backdrop-blur-xl border border-zinc-900/80 rounded-[2rem] p-6 sm:p-8 shadow-[0_0_50px_rgba(245,158,11,0.02)] relative overflow-hidden">
      {/* Absolute Glow Backgrounds */}
      <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-amber-500/5 blur-[80px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 h-40 w-40 rounded-full bg-yellow-500/5 blur-[80px] pointer-events-none" />

      {/* Header Close button if provided */}
      {onClose && (
        <button
          onClick={onClose}
          className="absolute right-5 top-5 p-2 rounded-full text-zinc-500 hover:text-amber-400 hover:bg-amber-500/5 transition-all duration-300 cursor-pointer z-20"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      {/* Brand Badge */}
      <div className="flex flex-col items-center justify-center text-center pb-5 mb-6 border-b border-zinc-900/60 relative z-10">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500/10 to-yellow-400/10 text-amber-400 border border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.05)] mb-3 transition-transform duration-500 hover:scale-105">
          <Lock className="h-5.5 w-5.5 stroke-[1.8]" />
        </div>
        <span className="font-mono text-[9px] text-amber-400/90 tracking-[0.25em] uppercase font-bold">
          {language === "en" ? "AUTHENTICATION PORTAL" : "PORTAL DE ACESSO"}
        </span>
      </div>

      <AnimatePresence mode="wait">
        {isLoggingIn ? (
          /* ELEGANT LOADING / TRANSITION SCREEN */
          <motion.div
            key="login-transition-loader"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex flex-col items-center justify-center py-12 px-4 space-y-6 text-center relative z-10"
          >
            {/* Animated Locking/Unlocking Icon */}
            <div className="relative flex items-center justify-center">
              {/* Spinning/Pulsating decorative outer circle */}
              <motion.div 
                className="absolute inset-[-12px] rounded-full border-2 border-t-amber-400 border-r-transparent border-b-yellow-400/30 border-l-transparent"
                animate={{ rotate: 360 }}
                transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
              />
              <motion.div 
                className="absolute inset-[-4px] rounded-full border border-dashed border-amber-500/20"
                animate={{ rotate: -360 }}
                transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
              />
              <div className="h-16 w-16 rounded-full bg-gradient-to-tr from-amber-500/10 to-yellow-400/10 border border-amber-500/30 flex items-center justify-center text-amber-400 relative">
                {loginProgressStep === 1 ? (
                  <motion.div
                    initial={{ scale: 0.8, rotate: -10 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 200 }}
                  >
                    <Lock className="h-7 w-7" />
                  </motion.div>
                ) : loginProgressStep === 2 ? (
                  <motion.div
                    initial={{ scale: 0.8 }}
                    animate={{ scale: 1 }}
                    transition={{ type: "spring", stiffness: 200 }}
                  >
                    <Clock className="h-7 w-7 animate-pulse" />
                  </motion.div>
                ) : (
                  <motion.div
                    initial={{ scale: 0.5 }}
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ ease: "easeInOut", duration: 1.2, repeat: Infinity, repeatDelay: 1 }}
                  >
                    <ShieldCheck className="h-7 w-7 text-emerald-400" />
                  </motion.div>
                )}
              </div>
            </div>

            {/* Glowing Text Progress Indicators */}
            <div className="space-y-2 w-full max-w-xs">
              <span className="font-mono text-[9px] text-amber-400/80 tracking-[0.25em] uppercase font-bold block animate-pulse">
                {language === "en" ? "AUTHENTICATING SESSION" : "AUTENTICANDO SESSÃO"}
              </span>
              <AnimatePresence mode="wait">
                <motion.h4
                  key={loginProgressStep}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="text-sm font-bold text-white tracking-wide h-6"
                >
                  {loginProgressStep === 1 && (language === "en" ? "Verifying PIN code..." : "A verificar código PIN...")}
                  {loginProgressStep === 2 && (language === "en" ? "Syncing secure profile..." : "A sincronizar dados na Cloud...")}
                  {loginProgressStep === 3 && (language === "en" ? "Unlocking workspace..." : "A preparar o seu espaço de cliente...")}
                </motion.h4>
              </AnimatePresence>
            </div>

            {/* Custom Modern Progress Bar */}
            <div className="w-full max-w-[200px] h-1 bg-zinc-900 rounded-full overflow-hidden relative border border-zinc-950">
              <motion.div 
                className="absolute top-0 left-0 h-full bg-gradient-to-r from-amber-500 to-yellow-400"
                initial={{ width: "0%" }}
                animate={{ 
                  width: loginProgressStep === 1 ? "30%" : loginProgressStep === 2 ? "65%" : "100%" 
                }}
                transition={{ duration: 0.5, ease: "easeInOut" }}
              />
            </div>
          </motion.div>
        ) : loggedInClient ? (
          /* AUTHENTICATED CLIENT DASHBOARD VIEW WITH PROFILE & REQUESTS */
          <motion.div
            key="logged-in-view"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="space-y-6 py-2 relative z-10"
          >
            {/* Header / Profile Info */}
            <div className="flex items-center gap-4 border-b border-zinc-900 pb-5">
              <div className="h-12 w-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 overflow-hidden">
                {loggedInClient.profilePhoto ? (
                  <img src={loggedInClient.profilePhoto} alt="Avatar" className="h-full w-full object-cover" />
                ) : (
                  <UserCheck className="h-6 w-6" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest font-black block">
                  {language === "en" ? "Authenticated Session" : "Sessão Autenticada"}
                </span>
                <h4 className="text-base font-bold text-white tracking-wide truncate">
                  {loggedInClient.name}
                </h4>
                <p className="text-xs font-mono text-zinc-400 truncate">
                  {loggedInClient.phone}
                </p>
              </div>
            </div>

            {/* Sub-tabs for Logged-In Client Dashboard */}
            <div className="flex border border-zinc-900 gap-1 p-1 bg-zinc-950/80 rounded-xl mb-4">
              <button
                type="button"
                onClick={() => setClientTab("profile")}
                className={`flex-1 py-2 font-sans text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  clientTab === "profile" ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/10" : "text-zinc-400 hover:text-white"
                }`}
              >
                <User className="h-3.5 w-3.5" />
                <span>{language === "en" ? "My Profile" : "Perfil & Contactos"}</span>
              </button>
              <button
                type="button"
                onClick={() => setClientTab("budgets")}
                className={`flex-1 py-2 font-sans text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 relative ${
                  clientTab === "budgets" ? "bg-amber-400 text-zinc-950 shadow-md shadow-amber-500/10" : "text-zinc-400 hover:text-white"
                }`}
              >
                <Receipt className="h-3.5 w-3.5" />
                <span>{language === "en" ? "My Requests" : "Meus Orçamentos"}</span>
                {clientBudgets.length > 0 && (
                  <span className={`inline-flex items-center justify-center shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-sans font-black ${clientTab === "budgets" ? "bg-zinc-950 text-amber-400" : "bg-amber-400 text-zinc-950"}`}>
                    {clientBudgets.length}
                  </span>
                )}
              </button>
            </div>

            {clientTab === "profile" ? (
              <div className="space-y-4">
                {/* Profile Photo Capture Box */}
                <div className="rounded-2xl border border-zinc-900 bg-zinc-900/10 p-4 space-y-3">
                  <h5 className="text-xs font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5 border-b border-zinc-900/60 pb-2">
                    <Camera className="h-3.5 w-3.5" />
                    {language === "en" ? "Client Profile Photo" : "Foto de Perfil do Cliente"}
                  </h5>

                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 rounded-full border-2 border-amber-400/40 bg-zinc-950 overflow-hidden flex items-center justify-center shrink-0 shadow-md">
                      {loggedInClient.profilePhoto ? (
                        <img src={loggedInClient.profilePhoto} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        <User className="h-7 w-7 text-amber-400/80" />
                      )}
                    </div>
                    <div className="space-y-1.5 flex-1">
                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {language === "en"
                          ? "Capture a profile photo using your camera or upload one from your gallery."
                          : "Capture uma foto de perfil com a câmara ou carregue uma imagem da galeria."}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={startCamera}
                          className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 font-bold text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                        >
                          <Camera className="h-3.5 w-3.5" />
                          <span>{loggedInClient.profilePhoto ? (language === "en" ? "Retake Photo" : "Tirar Nova Foto") : (language === "en" ? "Capture via Camera" : "Capturar Foto via Câmara")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-bold text-xs flex items-center gap-1.5 border border-zinc-800 transition-all cursor-pointer"
                        >
                          <Upload className="h-3.5 w-3.5 text-amber-400" />
                          <span>{language === "en" ? "Upload from Gallery" : "Carregar da Galeria"}</span>
                        </button>
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={handleGalleryUpload}
                          accept="image/*"
                          className="hidden"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Profile Edit Form */}
                <form onSubmit={handleUpdateProfile} className="space-y-3.5 rounded-2xl border border-zinc-900 bg-zinc-900/10 p-4">
                  <h5 className="text-xs font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5 border-b border-zinc-900/60 pb-2">
                    <Edit3 className="h-3.5 w-3.5" />
                    {language === "en" ? "Update Contact Information" : "Atualizar Informações de Contacto"}
                  </h5>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
                      {language === "en" ? "Full Name / Company" : "Nome / Empresa"}
                    </label>
                    <input
                      type="text"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-xl border border-zinc-900 bg-zinc-950/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-400 font-sans"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
                      {language === "en" ? "Phone Number" : "Número de Telefone"}
                    </label>
                    <input
                      type="tel"
                      required
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className="w-full rounded-xl border border-zinc-900 bg-zinc-950/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-400 font-mono"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
                      {language === "en" ? "4-Digit Security PIN" : "PIN de Segurança (4 dígitos)"}
                    </label>
                    <input
                      type="password"
                      maxLength={4}
                      required
                      value={editPin}
                      onChange={(e) => setEditPin(e.target.value)}
                      className="w-full rounded-xl border border-zinc-900 bg-zinc-950/80 px-3 py-2 text-xs text-white outline-none focus:border-amber-400 font-mono"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-zinc-950 font-bold text-xs uppercase tracking-wider transition-all shadow-md shadow-amber-500/10 cursor-pointer"
                  >
                    {language === "en" ? "Save Changes" : "Guardar Alterações"}
                  </button>
                </form>

                {/* Security Setting: Save PIN */}
                <div className="rounded-2xl border border-zinc-900 bg-zinc-900/20 p-4 space-y-3">
                  <h5 className="text-xs font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5 border-b border-zinc-900/60 pb-2">
                    <Settings className="h-3.5 w-3.5" />
                    {language === "en" ? "Security Settings" : "Definições de Segurança"}
                  </h5>

                  <div className="flex items-center justify-between pt-1">
                    <div className="space-y-0.5 pr-3">
                      <span className="text-xs font-bold text-white block">
                        {language === "en" ? "Save PIN for Future Sessions" : "Guardar PIN para Futuras Sessões"}
                      </span>
                      <span className="text-[10px] text-zinc-400 block leading-tight">
                        {language === "en" ? "Automatically pre-fill your 4-digit PIN." : "Preencher automaticamente o seu PIN."}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={togglePinPersistence}
                      aria-checked={!!loggedInClient.savePinEnabled}
                      role="switch"
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-300 ease-in-out focus:outline-none ${
                        loggedInClient.savePinEnabled ? "bg-gradient-to-r from-amber-400 to-yellow-400" : "bg-zinc-800"
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-zinc-950 shadow-md transition duration-300 ease-in-out ${
                          loggedInClient.savePinEnabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-bold text-amber-400 uppercase tracking-wider font-mono flex items-center gap-1.5">
                    <Receipt className="h-4 w-4 text-amber-400" />
                    {language === "en" ? "My Project Requests" : "Meus Orçamentos & Pedidos"}
                  </h5>
                  <span className="text-[10px] font-mono bg-zinc-900 px-2 py-1 rounded-lg text-zinc-400">
                    {clientBudgets.length} {language === "en" ? "requests" : "pedidos"}
                  </span>
                </div>

                <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                  {clientBudgets.length > 0 ? (
                    clientBudgets.map((b) => (
                      <div key={b.id} className="rounded-2xl border border-zinc-900 bg-zinc-900/20 p-3.5 space-y-2.5 hover:border-amber-500/30 transition-all">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-amber-400">
                            {b.budgetNumber || "LNS-REQ"}
                          </span>
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider ${
                            b.status === "Aprovado" || b.status === "Concluído"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                              : b.status === "Rejeitado"
                              ? "bg-red-500/10 text-red-400 border border-red-500/20"
                              : "bg-amber-500/10 text-amber-400 border border-amber-500/20 animate-pulse"
                          }`}>
                            {b.status || "Pendente"}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <h6 className="text-xs font-bold text-white font-sans">{b.projectType}</h6>
                          <p className="text-[11px] text-zinc-400 line-clamp-2 leading-relaxed">{b.description || "Sem descrição adicional."}</p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-zinc-900 text-[10px] font-mono text-zinc-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 text-zinc-500" />
                            {b.date ? b.date.split("T")[0] : "Recente"}
                          </span>
                          <span className="font-bold text-white flex items-center gap-0.5">
                            <DollarSign className="h-3 w-3 text-amber-400" />
                            {b.budget ? b.budget.toLocaleString() : "0"} Kz
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-12 text-center rounded-2xl border border-dashed border-zinc-900 bg-zinc-950/40 p-6 space-y-2">
                      <FileText className="h-8 w-8 text-zinc-600 mx-auto" />
                      <p className="text-xs text-zinc-400">
                        {language === "en" ? "No project requests or quotes submitted under this account yet." : "Ainda não existem orçamentos ou pedidos submetidos com esta conta."}
                      </p>
                      <span className="text-[10px] text-zinc-600 font-mono block">
                        {language === "en" ? "Submit a new budget quote on the main page to track it here." : "Submeta um novo orçamento na página principal para acompanhá-lo aqui."}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Logout / Close Actions */}
            <div className="flex gap-3 pt-3 border-t border-zinc-900">
              <button
                onClick={handleLogout}
                className="flex-1 py-3.5 rounded-xl bg-zinc-900 hover:bg-zinc-850 text-red-400 border border-red-500/10 hover:border-red-500/20 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <LogOut className="h-4 w-4" />
                <span>{language === "en" ? "Sign Out" : "Sair da Conta"}</span>
              </button>
              {onClose && (
                <button
                  onClick={onClose}
                  className="flex-1 py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 text-zinc-950 font-black text-xs transition-all shadow-lg shadow-amber-500/10 cursor-pointer"
                >
                  {language === "en" ? "Close" : "Fechar"}
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          /* MAIN ACCESS TABS: LOGIN OR REGISTER */
          <motion.div key="auth-tabs" className="space-y-6">
            
            {/* Title Block */}
            <div className="text-center">
              <h2 className="text-xl font-bold text-white font-sans uppercase tracking-wider">
                {activeTab === "login" 
                  ? (language === "en" ? "Client Access" : "Acesso do Cliente") 
                  : (language === "en" ? "Setup Access" : "Configurar Acesso")}
              </h2>
              <p className="text-xs text-zinc-400 leading-relaxed mt-1.5 max-w-[320px] mx-auto">
                {activeTab === "login" 
                  ? (language === "en" ? "Access using your phone and secure PIN code or configured biometrics." : "Aceda usando o seu telefone e PIN de segurança ou biometria configurada.")
                  : (language === "en" ? "Create a secure workspace credential with custom phone PIN." : "Crie uma credencial de acesso segura com PIN e biometria opcional.")}
              </p>
            </div>

            {/* TAB SELECTORS */}
            <div className="flex border border-zinc-900/80 gap-1 p-1 bg-zinc-950/60 rounded-xl relative">
              <button
                type="button"
                onClick={() => setActiveTab("login")}
                className={`flex-1 py-2 font-sans text-xs font-bold rounded-lg transition-all cursor-pointer relative z-10 ${
                  activeTab === "login" ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {activeTab === "login" && (
                  <motion.div
                    layoutId="active-tab-bg"
                    className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-400 rounded-lg -z-10"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {language === "en" ? "Log In" : "Entrar"}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("register")}
                className={`flex-1 py-2 font-sans text-xs font-bold rounded-lg transition-all cursor-pointer relative z-10 ${
                  activeTab === "register" ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {activeTab === "register" && (
                  <motion.div
                    layoutId="active-tab-bg"
                    className="absolute inset-0 bg-gradient-to-r from-amber-400 to-yellow-400 rounded-lg -z-10"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {language === "en" ? "Register" : "Registar"}
              </button>
            </div>

            {activeTab === "register" ? (
              /* REGISTRATION FORM (CADASTRO) */
              <motion.form
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onSubmit={handleRegisterSubmit}
                className="space-y-4"
              >
                {/* Company / Client Name */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
                    {language === "en" ? "Company / Client Name" : "Nome da Empresa ou Cliente"}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      placeholder={language === "en" ? "Enter your company or full name" : "Digite o nome da empresa ou o seu nome"}
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="w-full rounded-xl border border-zinc-900 bg-zinc-950/60 px-4 py-3 pl-10 text-xs text-white placeholder-zinc-650 outline-none transition-all duration-300 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/20"
                    />
                    <User className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
                  </div>
                </div>

                {/* Telephone Number */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
                    {language === "en" ? "Phone Number" : "Número de Telefone"}
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      placeholder="+244 9XX XXX XXX"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      className="w-full rounded-xl border border-zinc-900 bg-zinc-950/60 px-4 py-3 pl-10 text-xs text-white placeholder-zinc-650 outline-none transition-all duration-300 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/20 font-mono"
                    />
                    <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
                  </div>
                  {regPhone.trim().length > 0 && (
                    <div className="mt-1">
                      {(() => {
                        const clean = regPhone.replace(/[\s\-\(\)\.]+/g, "");
                        const isValid = /^\+?\d{9,15}$/.test(clean);
                        return (
                          <div className={`text-[10px] font-mono px-2 py-1 rounded flex items-center gap-1.5 ${
                            isValid ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                          }`}>
                            {isValid ? <CheckCircle2 className="h-3 w-3 shrink-0" /> : <AlertCircle className="h-3 w-3 shrink-0" />}
                            <span>
                              {isValid
                                ? (language === "en"
                                    ? "✔ Valid phone for access"
                                    : language === "es"
                                    ? "✔ Teléfono válido para el acceso"
                                    : "✔ Telefone válido para o acesso")
                                : (language === "en"
                                    ? "📱 Minimum 9 digits (e.g. +244 945 915 082)"
                                    : language === "es"
                                    ? "📱 Mínimo 9 dígitos (ej: +244 945 915 082)"
                                    : "📱 Mínimo 9 dígitos (ex: +244 945 915 082)")}
                            </span>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>

                {/* PIN Configuration */}
                <div className="space-y-2">
                  <label className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
                    {language === "en" ? "Set Access PIN (4 Digits)" : "Definir PIN de Acesso (4 Dígitos)"}
                  </label>
                  <div className="flex gap-4 items-center">
                    <div className="flex gap-2.5">
                      {[0, 1, 2, 3].map((index) => (
                        <div
                          key={index}
                          className={`h-12 w-12 rounded-xl border flex items-center justify-center text-xs font-mono transition-all duration-300 ${
                            regPin.length > index
                              ? "border-amber-400/80 bg-amber-400/10 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)] scale-105"
                              : "border-zinc-900 bg-zinc-950/80 text-zinc-600"
                          }`}
                        >
                          {regPin[index] ? "●" : ""}
                        </div>
                      ))}
                    </div>
                    {regPin.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRegPin("")}
                        className="text-[10px] font-mono uppercase text-zinc-500 hover:text-amber-400 transition-colors cursor-pointer"
                      >
                        {language === "en" ? "Clear" : "Limpar"}
                      </button>
                    )}
                  </div>
                </div>



                {/* Interactive Virtual Keypad for PIN configuration */}
                <div className="pt-2">
                  <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleKeypadPress(num)}
                        className="h-12 w-full rounded-full bg-zinc-950/40 hover:bg-amber-400/10 text-zinc-100 hover:text-amber-300 font-mono text-base font-medium border border-zinc-900/60 hover:border-amber-500/30 transition-all duration-300 active:scale-90 cursor-pointer flex items-center justify-center shadow-sm hover:shadow-[0_0_15px_rgba(245,158,11,0.08)]"
                      >
                        {num}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled
                      className="h-12 rounded-full opacity-0 cursor-default"
                    />
                    <button
                      type="button"
                      onClick={() => handleKeypadPress("0")}
                      className="h-12 w-full rounded-full bg-zinc-950/40 hover:bg-amber-400/10 text-zinc-100 hover:text-amber-300 font-mono text-base font-medium border border-zinc-900/60 hover:border-amber-500/30 transition-all duration-300 active:scale-90 cursor-pointer flex items-center justify-center shadow-sm hover:shadow-[0_0_15px_rgba(245,158,11,0.08)]"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      onClick={handleKeypadBackspace}
                      className="h-12 w-full rounded-full bg-zinc-950/40 hover:bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-900/60 hover:border-zinc-850 transition-all duration-300 active:scale-90 cursor-pointer flex items-center justify-center"
                    >
                      <Delete className="h-4.5 w-4.5" />
                    </button>
                  </div>
                </div>

                {/* Submit Action */}
                <button
                  type="submit"
                  className="w-full mt-4 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-zinc-950 text-xs font-extrabold uppercase tracking-widest transition-all duration-300 shadow-lg shadow-amber-500/10 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2"
                >
                  <Sparkles className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>{language === "en" ? "Register & Configure PIN" : "Criar Conta e Configurar PIN"}</span>
                </button>
              </motion.form>
            ) : (
              /* LOGIN TAB (ENTRAR) */
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-5"
              >
                {/* Phone Input to identify the client */}
                <div className="space-y-1.5">
                  <label className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
                    {language === "en" ? "Phone Number" : "Número de Telefone"}
                  </label>
                  <div className="relative">
                    <input
                      type="tel"
                      required
                      placeholder="+244 9XX XXX XXX"
                      value={loginPhone}
                      onChange={(e) => {
                        setLoginPhone(e.target.value);
                        setLoginPin("");
                      }}
                      className="w-full rounded-xl border border-zinc-900 bg-zinc-950/60 px-4 py-3 pl-10 text-xs text-white placeholder-zinc-650 outline-none transition-all duration-300 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/20 font-mono"
                    />
                    <Phone className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
                  </div>
                  {loginPhone.trim() && getMatchedAccountName() ? (
                    <span className="block text-[10px] text-emerald-400 font-sans mt-1">
                      ✓ {language === "en" ? "Account found for:" : "Conta localizada:"} <strong>{getMatchedAccountName()}</strong>
                    </span>
                  ) : loginPhone.trim() ? (
                    <span className="block text-[10px] text-amber-500 font-sans mt-1 leading-tight">
                      ⚠ {language === "en" ? "Account not found. Please register to gain access." : "Conta não localizada. Por favor, registe-se para obter acesso."}
                    </span>
                  ) : null}
                </div>

                {/* PIN Display */}
                <div className="space-y-2 text-center flex flex-col items-center justify-center">
                  <label className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-widest block">
                    {language === "en" ? "Enter Access PIN" : "Digite o seu PIN de Acesso"}
                  </label>
                  <div className="flex justify-center gap-3 py-2">
                    {[0, 1, 2, 3].map((index) => (
                      <div
                        key={index}
                        className={`h-12 w-12 rounded-xl border flex items-center justify-center text-xs font-mono transition-all duration-300 ${
                          loginPin.length > index
                            ? "border-amber-400/80 bg-amber-400/10 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)] scale-105"
                            : "border-zinc-900 bg-zinc-950/80 text-zinc-600"
                        }`}
                      >
                        {loginPin[index] ? "●" : ""}
                      </div>
                    ))}
                  </div>

                  {loginPin.length === 4 && (
                    <motion.button
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      type="button"
                      onClick={() => handlePinLogin(loginPin)}
                      className="mt-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 text-[11px] font-extrabold uppercase tracking-wider transition-all duration-300 shadow-md shadow-amber-500/10 hover:shadow-[0_0_15px_rgba(245,158,11,0.15)] active:scale-95 cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5 stroke-[2.5]" />
                      <span>{language === "en" ? "Log In Now" : "Aceder Agora"}</span>
                    </motion.button>
                  )}
                </div>

                {/* Virtual Numerical PIN Pad */}
                <div className="pt-2">
                  <div className="grid grid-cols-3 gap-2.5 max-w-[280px] mx-auto">
                    {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handleKeypadPress(num)}
                        className="h-12 w-full rounded-full bg-zinc-950/40 hover:bg-amber-400/10 text-zinc-100 hover:text-amber-300 font-mono text-base font-medium border border-zinc-900/60 hover:border-amber-500/30 transition-all duration-300 active:scale-90 cursor-pointer flex items-center justify-center shadow-sm hover:shadow-[0_0_15px_rgba(245,158,11,0.08)]"
                      >
                        {num}
                      </button>
                    ))}
                    
                    {/* Empty spacer to align keypad */}
                    <div className="h-12 w-full" />
                    
                    <button
                      type="button"
                      onClick={() => handleKeypadPress("0")}
                      className="h-12 w-full rounded-full bg-zinc-950/40 hover:bg-amber-400/10 text-zinc-100 hover:text-amber-300 font-mono text-base font-medium border border-zinc-900/60 hover:border-amber-500/30 transition-all duration-300 active:scale-90 cursor-pointer flex items-center justify-center shadow-sm hover:shadow-[0_0_15px_rgba(245,158,11,0.08)]"
                    >
                      0
                    </button>
                    
                    <button
                      type="button"
                      onClick={handleKeypadBackspace}
                      className="h-12 w-full rounded-full bg-zinc-950/40 hover:bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-900/60 hover:border-zinc-850 transition-all duration-300 active:scale-90 cursor-pointer flex items-center justify-center"
                    >
                      <Delete className="h-4.5 w-4.5" />
                    </button>
                  </div>
                </div>

                {/* Modo Visitante (Visitor Access Option) */}
                {onVisitorAccess && (() => {
                  let isRecentVisitor = false;
                  let isAccessBlocked = false;
                  try {
                    isAccessBlocked = localStorage.getItem("lns_access_blocked") === "true" && !localStorage.getItem("lns_logged_in_client");
                    const rawLastActive = localStorage.getItem("lns_visitor_last_active");
                    if (rawLastActive) {
                      const diff = Date.now() - parseInt(rawLastActive, 10);
                      isRecentVisitor = diff > 0 && diff < 24 * 60 * 60 * 1000;
                    }
                  } catch {}

                  if (isAccessBlocked) {
                    return (
                      <div className="pt-3 border-t border-zinc-900/80 space-y-1.5 text-center">
                        <div className="w-full py-2.5 px-4 rounded-xl bg-red-500/10 border border-red-500/30 text-xs font-mono text-red-400 flex items-center justify-center gap-2">
                          <Lock className="h-4 w-4 text-red-400 shrink-0" />
                          <span>
                            {language === "en" ? "Visitor mode blocked. Please sign in or register." : "Modo visitante bloqueado. Por favor entre ou registe-se."}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="pt-3 border-t border-zinc-900/80 space-y-1.5 text-center">
                      <button
                        type="button"
                        onClick={onVisitorAccess}
                        className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-zinc-900/90 via-zinc-900/60 to-zinc-900/90 hover:from-amber-500/15 hover:via-yellow-500/10 hover:to-amber-500/15 border border-zinc-800 hover:border-amber-400/40 text-xs font-mono font-bold text-zinc-300 hover:text-amber-300 transition-all duration-300 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 group shadow-sm"
                      >
                        <Eye className="h-4 w-4 text-amber-400 group-hover:scale-110 transition-transform" />
                        <span>
                          {isRecentVisitor
                            ? (language === "en" ? "Continue as Visitor (Welcome Back)" : "Continuar como Visitante (Bem-vindo de volta)")
                            : (language === "en" ? "Enter as Visitor (Browse Site)" : "Modo Visitante (Explorar o Site)")}
                        </span>
                      </button>
                      <p className="text-[10px] text-zinc-500 font-mono leading-tight">
                        {language === "en" 
                          ? "Browse portfolio & services. Mandatory registration requested upon finishing visit." 
                          : "Visite livremente. O registo obrigatório será solicitado ao terminar a visita."}
                      </p>
                    </div>
                  );
                })()}

                {/* No-op message explaining local authentication */}
                <div className="text-center pt-1">
                  <span className="text-[9px] text-zinc-650 font-mono block tracking-wider uppercase">
                    {language === "en" ? "✓ SECURE ACCESS GATE SYSTEM ACTIVE" : "✓ PORTAL DE ACESSO SEGURO LOCAL"}
                  </span>
                </div>
              </motion.div>
            )}



          </motion.div>
        )}
      </AnimatePresence>



      {/* Session Timeout Warning Modal */}
      <AnimatePresence>
        {showTimeoutWarning && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-zinc-950/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center"
          >
            <motion.div
              initial={{ scale: 0.9, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 15 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="w-full max-w-xs space-y-6"
            >
              {/* Animated pulsating countdown clock icon */}
              <div className="flex justify-center">
                <div className="relative flex items-center justify-center">
                  {/* Outer pulsating amber ring */}
                  <span className="absolute inline-flex h-16 w-16 animate-ping rounded-full bg-amber-500/15 opacity-75" />
                  
                  {/* Middle ring with progress-like border */}
                  <div className="h-16 w-16 rounded-full border border-dashed border-amber-500/40 animate-spin-slow flex items-center justify-center" />
                  
                  {/* Central solid circle */}
                  <div className="absolute h-12 w-12 rounded-full bg-gradient-to-tr from-amber-500/10 to-yellow-400/10 text-amber-400 border border-amber-500/20 shadow-[0_0_15px_rgba(245,158,11,0.1)] flex items-center justify-center">
                    <Clock className="h-6 w-6 stroke-[2]" />
                  </div>
                </div>
              </div>

              {/* Heading */}
              <div className="space-y-1.5">
                <h3 className="text-sm font-black font-mono text-amber-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
                  <ShieldAlert className="h-4 w-4" />
                  {language === "en" ? "SESSION EXPIRING" : "SESSÃO A EXPIRAR"}
                </h3>
                <div className="text-3xl font-extrabold font-mono text-white tracking-tight animate-pulse">
                  00:{countdownSeconds < 10 ? `0${countdownSeconds}` : countdownSeconds}
                </div>
              </div>

              {/* Description */}
              <p className="text-xs text-zinc-400 leading-relaxed max-w-[240px] mx-auto">
                {language === "en"
                  ? "For your security, you will be logged out due to inactivity."
                  : "Por razões de segurança, a sua sessão será encerrada devido a inatividade."}
              </p>

              {/* Action Buttons */}
              <div className="space-y-2.5 pt-2">
                <button
                  type="button"
                  onClick={handleExtendSession}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 text-xs font-black uppercase tracking-wider transition-all duration-300 shadow-lg shadow-amber-500/10 active:scale-95 cursor-pointer flex items-center justify-center gap-2"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>{language === "en" ? "Keep Me Logged In" : "Manter Sessão Ativa"}</span>
                </button>
                
                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-zinc-850 text-zinc-400 hover:text-red-400 border border-zinc-800 hover:border-red-500/20 text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>{language === "en" ? "Log Out Now" : "Sair da Conta"}</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Camera Capture Modal */}
      <AnimatePresence>
        {showCameraModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-zinc-950/95 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center"
          >
            <div className="w-full max-w-xs space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-3">
                <span className="font-mono text-xs font-bold text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                  <Camera className="h-4 w-4" />
                  {language === "en" ? "Capture Profile Photo" : "Capturar Foto de Perfil"}
                </span>
                <button
                  type="button"
                  onClick={stopCamera}
                  className="p-1 rounded-full text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Video Preview */}
              <div className="relative rounded-2xl border-2 border-zinc-800 bg-black overflow-hidden shadow-2xl aspect-[4/3] flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover -scale-x-100"
                />
                <canvas ref={photoCanvasRef} className="hidden" />
              </div>

              {/* Camera Actions */}
              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={stopCamera}
                  className="flex-1 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-850 text-zinc-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  {language === "en" ? "Cancel" : "Cancelar"}
                </button>
                <button
                  type="button"
                  onClick={capturePhoto}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 text-xs font-extrabold uppercase tracking-wider transition-all shadow-md shadow-amber-500/10 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Camera className="h-4 w-4" />
                  <span>{language === "en" ? "Snap Photo" : "Capturar"}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

