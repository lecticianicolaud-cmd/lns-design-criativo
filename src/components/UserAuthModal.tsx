import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  X, 
  Mail, 
  Lock, 
  User as UserIcon, 
  Sparkles, 
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Eye,
  EyeOff
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguageTheme } from "../context/LanguageThemeContext";

interface UserAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "login" | "register";
}

export default function UserAuthModal({ isOpen, onClose, initialTab = "login" }: UserAuthModalProps) {
  const { signUpWithEmail, signInWithEmail, signInWithGoogle, user } = useAuth();
  const { language } = useLanguageTheme();

  const [activeTab, setActiveTab] = React.useState<"login" | "register">(initialTab);
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState("");
  const [success, setSuccess] = React.useState("");

  React.useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setEmail("");
      setPassword("");
      setName("");
      setError("");
      setSuccess("");
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  // Translations
  const trans = {
    pt: {
      titleLogin: "Iniciar Sessão",
      titleRegister: "Criar Conta",
      subtitle: "Acompanhe os seus orçamentos e receba notificações em tempo real.",
      emailLabel: "E-mail de Cadastro",
      emailPlaceholder: "exemplo@email.com",
      passLabel: "Palavra-passe",
      passPlaceholder: "Mínimo 6 caracteres",
      nameLabel: "Nome Completo",
      namePlaceholder: "O seu nome",
      btnGoogle: "Continuar com o Google",
      btnSubmitLogin: "Entrar",
      btnSubmitRegister: "Cadastrar Conta",
      noAccount: "Não tem uma conta?",
      haveAccount: "Já tem uma conta?",
      linkRegister: "Registe-se aqui",
      linkLogin: "Inicie sessão aqui",
      verificationSent: "Link de verificação enviado! Verifique o seu e-mail.",
    },
    en: {
      titleLogin: "Sign In",
      titleRegister: "Create Account",
      subtitle: "Track your quotes and receive notifications in real time.",
      emailLabel: "Email",
      emailPlaceholder: "example@email.com",
      passLabel: "Password",
      passPlaceholder: "Min 6 characters",
      nameLabel: "Full Name",
      namePlaceholder: "Your name",
      btnGoogle: "Continue with Google",
      btnSubmitLogin: "Sign In",
      btnSubmitRegister: "Register Account",
      noAccount: "Don't have an account?",
      haveAccount: "Already have an account?",
      linkRegister: "Register here",
      linkLogin: "Sign in here",
      verificationSent: "Verification link sent! Check your email.",
    }
  };

  const t = language === "en" ? trans.en : trans.pt;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setIsLoading(true);

    try {
      if (activeTab === "register") {
        await signUpWithEmail(email, password, name);
        setSuccess(t.verificationSent);
        setTimeout(() => setActiveTab("login"), 3000);
      } else {
        await signInWithEmail(email, password);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || "Ocorreu um erro.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError("");
    setIsLoading(true);
    try {
      await signInWithGoogle();
      onClose();
    } catch (err: any) {
      setError(err.message || "Erro no login com Google.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm"
      />

      {/* Modal Container */}
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 15 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 15 }}
        transition={{ type: "spring", duration: 0.4 }}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-zinc-900 bg-zinc-950 shadow-2xl p-6 sm:p-8"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Logo/Icon */}
        <div className="flex items-center gap-2.5 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-yellow-400 text-zinc-950 shadow">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-sans text-lg font-black text-white leading-none">
              LNS Creative
            </h3>
            <span className="font-mono text-[9px] text-amber-400 tracking-wider uppercase font-bold">
              Acesso Cliente
            </span>
          </div>
        </div>

        {/* Heading */}
        <div className="mb-6">
          <h2 className="text-xl font-black text-white font-sans">
            {activeTab === "login" ? t.titleLogin : t.titleRegister}
          </h2>
          <p className="text-xs text-zinc-400 mt-1 font-sans">
            {t.subtitle}
          </p>
        </div>

        {/* Error / Success Alerts */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-xs text-red-400 font-sans"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </motion.div>
          )}
          {success && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="mb-4 flex items-start gap-2.5 rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-xs text-emerald-400 font-sans"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{success}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 mb-6">
          {activeTab === "register" && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono font-bold text-zinc-400">
                {t.nameLabel}
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder={t.namePlaceholder}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 pl-10 text-xs text-white placeholder-zinc-500 outline-none transition-colors focus:border-amber-500"
                />
                <UserIcon className="absolute left-3.5 top-3 h-4 w-4 text-zinc-500" />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] font-mono font-bold text-zinc-400">
              {t.emailLabel}
            </label>
            <div className="relative">
              <input
                type="email"
                required
                placeholder={t.emailPlaceholder}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 pl-10 text-xs text-white placeholder-zinc-500 outline-none transition-colors focus:border-amber-500 font-mono"
              />
              <Mail className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-mono font-bold text-zinc-400">
              {t.passLabel}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                placeholder={t.passPlaceholder}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2.5 pl-10 pr-10 text-xs text-white placeholder-zinc-500 outline-none transition-colors focus:border-amber-500"
              />
              <Lock className="absolute left-3.5 top-3.5 h-4 w-4 text-zinc-500" />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 p-1 text-zinc-500 hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-black text-zinc-950 transition-all cursor-pointer flex items-center justify-center gap-2 shadow shadow-amber-500/10 disabled:opacity-50"
          >
            {isLoading ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <span>{activeTab === "login" ? t.btnSubmitLogin : t.btnSubmitRegister}</span>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="relative my-6 flex items-center justify-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-zinc-900" />
          </div>
          <span className="relative bg-zinc-950 px-3 font-mono text-[9px] uppercase tracking-wider text-zinc-500 font-bold">
            ou
          </span>
        </div>

        {/* Google OAuth Login Button */}
        <button
          onClick={handleGoogleSignIn}
          disabled={isLoading}
          className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-xs font-black text-zinc-950 transition-all cursor-pointer flex items-center justify-center gap-2.5 shadow shadow-amber-500/10 disabled:opacity-50"
        >
          {/* Google Color Icon Logo */}
          <svg className="h-4 w-4" viewBox="0 0 24 24" width="24" height="24">
            <path
              fill="#000"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#000"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#000"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.85z"
            />
            <path
              fill="#000"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.85c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          <span>{t.btnGoogle}</span>
        </button>

        {/* Footer Link to toggle tabs */}
        <div className="mt-6 text-center text-xs">
          <span className="text-zinc-500 font-sans">{activeTab === "login" ? t.noAccount : t.haveAccount} </span>
          <button
            onClick={() => setActiveTab(activeTab === "login" ? "register" : "login")}
            className="text-amber-400 hover:text-amber-300 font-bold hover:underline transition-colors font-sans cursor-pointer"
          >
            {activeTab === "login" ? t.linkRegister : t.linkLogin}
          </button>
        </div>

      </motion.div>
    </div>
  );
}