import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  Lock, 
  UserCheck, 
  KeyRound, 
  AlertOctagon,
  ArrowRight,
  ShieldOff,
  ChevronLeft
} from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import ClientAccessGate from "./ClientAccessGate";

interface BlockedAccessScreenProps {
  onUnlockSuccess: (account?: any) => void;
}

export default function BlockedAccessScreen({
  onUnlockSuccess,
}: BlockedAccessScreenProps) {
  const { language } = useLanguageTheme();
  const isEn = language === "en";
  const [activeMode, setActiveMode] = useState<"blocked_info" | "register" | "login">("blocked_info");

  return (
    <div className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center relative overflow-hidden px-4 py-8 select-none">
      {/* Background Image with Dark & Red/Amber Overlays */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-10 scale-105"
        style={{ 
          backgroundImage: `url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=80')` 
        }} 
      />
      
      {/* Technical Grid & Radial Lighting */}
      <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#ef444408_1px,transparent_1px),linear-gradient(to_bottom,#ef444408_1px,transparent_1px)] bg-[size:3rem_3rem]" />
      <div className="absolute -top-32 left-1/3 h-[450px] w-[450px] rounded-full bg-red-500/[0.04] blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 right-1/3 h-[450px] w-[450px] rounded-full bg-amber-500/[0.04] blur-[120px] pointer-events-none" />
      <div className="absolute inset-0 z-0 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-zinc-950/70" />

      {/* Frame Corner Accents */}
      <div className="absolute top-6 left-6 h-6 w-6 border-t border-l border-red-500/20 pointer-events-none hidden sm:block" />
      <div className="absolute top-6 right-6 h-6 w-6 border-t border-r border-red-500/20 pointer-events-none hidden sm:block" />
      <div className="absolute bottom-6 left-6 h-6 w-6 border-b border-l border-red-500/20 pointer-events-none hidden sm:block" />
      <div className="absolute bottom-6 right-6 h-6 w-6 border-b border-r border-red-500/20 pointer-events-none hidden sm:block" />

      <AnimatePresence mode="wait">
        {activeMode === "blocked_info" ? (
          /* Main Blocked Notice Card */
          <motion.div
            key="blocked-info-card"
            initial={{ opacity: 0, scale: 0.94, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -15 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="relative z-10 w-full max-w-lg rounded-3xl border border-red-500/30 bg-zinc-950/90 backdrop-blur-xl p-6 sm:p-9 shadow-[0_0_60px_rgba(239,68,68,0.1)] text-center space-y-6"
          >
            {/* Animated Pulsating Blocked Icon Badge */}
            <div className="flex justify-center">
              <div className="relative flex items-center justify-center">
                <span className="absolute inline-flex h-20 w-20 animate-ping rounded-full bg-red-500/20 opacity-75" />
                <div className="h-20 w-20 rounded-3xl bg-gradient-to-tr from-red-500/20 via-zinc-900 to-amber-500/10 border border-red-500/40 flex items-center justify-center text-red-400 shadow-lg shadow-red-500/10">
                  <ShieldOff className="h-9 w-9 stroke-[1.8]" />
                </div>
              </div>
            </div>

            {/* Studio Branding */}
            <div className="space-y-1">
              <span className="font-mono text-[10px] text-red-400 uppercase tracking-[0.3em] font-bold block">
                {isEn ? "SECURITY ENFORCEMENT" : "BLOQUEIO DE SEGURANÇA ATIVO"}
              </span>
              <h1 className="text-2xl sm:text-3xl font-black font-sans text-white tracking-tight">
                {isEn ? "Access Restricted" : "Acesso ao Site Bloqueado"}
              </h1>
              <p className="text-xs font-mono text-zinc-400">
                LNS Creative Design Studio
              </p>
            </div>

            {/* Detailed Explanation */}
            <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.04] p-4 text-xs sm:text-sm text-zinc-300 font-sans leading-relaxed text-left space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertOctagon className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
                <p>
                  {isEn ? (
                    <>
                      Your visitor access was <strong>automatically blocked because your exploration tour has concluded</strong>. To continue accessing the studio, quote calculator, and custom projects, registration or sign-in is required.
                    </>
                  ) : (
                    <>
                      O seu acesso foi <strong>bloqueado automaticamente porque a sua visita como visitante terminou</strong> ao chegar ao fim do site. Para aceder aos serviços, solicitar orçamentos e explorar o estúdio, é obrigatório efetuar o cadastro ou iniciar sessão.
                    </>
                  )}
                </p>
              </div>
              <p className="text-zinc-400 text-[11px] pl-6.5 font-mono">
                {isEn 
                  ? "To instantly restore full access and submit your design requests, please complete your registration below or sign in."
                  : "Para desbloquear o site imediatamente e solicitar os seus serviços de design, por favor conclua o seu cadastro abaixo ou inicie sessão com o seu PIN."}
              </p>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3 pt-2">
              {/* Unlock & Register Button */}
              <button
                type="button"
                onClick={() => setActiveMode("register")}
                className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-zinc-950 font-extrabold text-xs uppercase tracking-widest transition-all duration-300 shadow-xl shadow-amber-500/20 active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2.5"
              >
                <UserCheck className="h-4 w-4 stroke-[2.5]" />
                <span>{isEn ? "Unlock & Complete Registration Now" : "Desbloquear e Fazer Cadastro Agora"}</span>
                <ArrowRight className="h-4 w-4 stroke-[2.5]" />
              </button>

              {/* Already have an account option */}
              <button
                type="button"
                onClick={() => setActiveMode("login")}
                className="w-full py-3 px-4 rounded-xl bg-zinc-900/60 hover:bg-zinc-900 border border-zinc-800 hover:border-amber-500/30 text-xs font-mono text-zinc-400 hover:text-amber-300 transition-all duration-300 cursor-pointer flex items-center justify-center gap-2"
              >
                <KeyRound className="h-3.5 w-3.5 text-amber-400" />
                <span>{isEn ? "Already Registered? Sign In with PIN" : "Já tem conta? Iniciar Sessão com PIN"}</span>
              </button>
            </div>

            {/* Footer Support Notice */}
            <div className="pt-2 border-t border-zinc-900/80 text-[10px] font-mono text-zinc-500 flex items-center justify-center gap-1.5">
              <Lock className="h-3 w-3 text-zinc-600" />
              <span>LNS Creative • Protocolo de Acesso Seguro</span>
            </div>
          </motion.div>
        ) : (
          /* Embedded Secure Gate (Registration or Login) - NO Visitor Bypass Allowed */
          <motion.div
            key="secure-gate-modal"
            initial={{ opacity: 0, scale: 0.96, y: 15 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -15 }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className="relative z-10 w-full max-w-md space-y-4"
          >
            {/* Back button to return to notice */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setActiveMode("blocked_info")}
                className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-amber-400 transition-colors py-1.5 px-3 rounded-lg bg-zinc-900/80 border border-zinc-800 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>{isEn ? "Back to Notice" : "Voltar ao Aviso"}</span>
              </button>

              <span className="text-[10px] font-mono text-amber-400/80 font-bold uppercase tracking-wider">
                {activeMode === "register" 
                  ? (isEn ? "New Client Registration" : "Cadastro de Novo Cliente")
                  : (isEn ? "Client Sign In" : "Iniciar Sessão")}
              </span>
            </div>

            <div className="rounded-3xl border border-zinc-800 bg-zinc-950/95 backdrop-blur-xl p-1 shadow-2xl">
              <ClientAccessGate 
                initialTab={activeMode}
                onSuccess={(account) => {
                  localStorage.removeItem("lns_access_blocked");
                  localStorage.removeItem("lns_is_visitor");
                  if (account) {
                    localStorage.setItem("lns_logged_in_client", JSON.stringify(account));
                  }
                  window.dispatchEvent(new Event("lns_visitor_state_changed"));
                  onUnlockSuccess(account);
                }}
                onVisitorAccess={undefined} // Strictly forbidden when blocked!
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
