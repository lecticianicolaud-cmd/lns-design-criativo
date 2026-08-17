import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  ShieldCheck, 
  Sparkles, 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  Lock, 
  UserCheck, 
  ArrowRight,
  ShieldAlert,
  FileText,
  Clock
} from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";

interface VisitorRegistrationModalProps {
  isOpen: boolean;
  onAccept: () => void;
  onReject: () => void;
  reason?: "finished_tour" | "restricted_quote" | "restricted_status" | string;
}

export default function VisitorRegistrationModal({
  isOpen,
  onAccept,
  onReject,
  reason = "finished_tour"
}: VisitorRegistrationModalProps) {
  const { language } = useLanguageTheme();

  const isEn = language === "en";
  const isQuoteRestricted = reason === "restricted_quote" || reason === "restricted_status";

  return (
    <AnimatePresence mode="wait">
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          {/* Backdrop with smooth opacity spring & blur transition */}
          <motion.div
            key="visitor-registration-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className="fixed inset-0 bg-zinc-950/85 backdrop-blur-md"
          />

          {/* Modal Window with Premium Spring Scale and Opacity Transition */}
          <motion.div
            key="visitor-registration-dialog"
            initial={{ opacity: 0, scale: 0.92, y: 18, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.95, y: 12, filter: "blur(4px)" }}
            transition={{
              type: "spring",
              stiffness: 360,
              damping: 28,
              mass: 0.9
            }}
            className="relative w-full max-w-lg rounded-3xl border border-amber-500/30 bg-zinc-950/95 p-6 sm:p-8 shadow-[0_20px_60px_rgba(0,0,0,0.8),0_0_50px_rgba(245,158,11,0.12)] overflow-hidden z-10 backdrop-blur-xl"
          >
            {/* Ambient Decorative Lighting */}
            <div className="absolute -top-12 -right-12 h-52 w-52 rounded-full bg-amber-500/15 blur-[80px] pointer-events-none" />
            <div className="absolute -bottom-12 -left-12 h-52 w-52 rounded-full bg-yellow-500/10 blur-[80px] pointer-events-none" />

            {/* Top Badge */}
            <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-6">
              <div className="flex items-center gap-2.5">
                <motion.div 
                  initial={{ rotate: -10, scale: 0.8 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 400, damping: 20 }}
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500/20 to-yellow-400/20 text-amber-400 border border-amber-500/30 shadow-sm"
                >
                  {isQuoteRestricted ? <Lock className="h-5 w-5 stroke-[2]" /> : <Sparkles className="h-5 w-5 stroke-[2]" />}
                </motion.div>
                <div>
                  <span className="font-mono text-[9px] text-amber-400 uppercase tracking-[0.2em] font-bold block">
                    {isQuoteRestricted 
                      ? (isEn ? "RESTRICTED AREA ACCESS" : "ÁREA RESTRITA: ORÇAMENTOS")
                      : (isEn ? "VISIT COMPLETED" : "VISITA CONCLUÍDA")}
                  </span>
                  <h3 className="font-sans text-base font-black text-white leading-none mt-0.5">
                    LNS Creative Design Studio
                  </h3>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-[10px] font-mono text-amber-400 font-bold">
                <Clock className="h-3 w-3" />
                <span>{isEn ? "Registration Required" : "Registo Obrigatório"}</span>
              </div>
            </div>

            {/* Polite Main Request */}
            <div className="space-y-3 mb-6">
              <h2 className="text-xl sm:text-2xl font-bold font-sans text-white tracking-tight leading-snug">
                {isQuoteRestricted ? (
                  isEn ? (
                    <>
                      Restricted Area: <br className="hidden sm:inline" />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400">
                        Mandatory Registration Required
                      </span>
                    </>
                  ) : (
                    <>
                      Área Restrita de Orçamento: <br className="hidden sm:inline" />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400">
                        Pedido de Registo Obrigatório
                      </span>
                    </>
                  )
                ) : (
                  isEn ? (
                    <>
                      Thank you for visiting! <br className="hidden sm:inline" />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400">
                        Mandatory Registration Request
                      </span>
                    </>
                  ) : (
                    <>
                      Agradecemos a sua visita! <br className="hidden sm:inline" />
                      <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 to-yellow-400">
                        Pedido de Registo Obrigatório
                      </span>
                    </>
                  )
                )}
              </h2>

              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed font-sans">
                {isQuoteRestricted ? (
                  isEn ? (
                    <>
                      The <strong>quote generation, project solicitation, and proposal tracking</strong> pages are restricted areas. We <strong>kindly ask you to complete your mandatory registration</strong> to submit your design ideas, download customized quotes, and access all studio settings.
                    </>
                  ) : (
                    <>
                      A <strong>página de solicitação, envio e acompanhamento de orçamentos</strong> é uma área restrita. <strong>Pedimos encarecidamente que faça o seu registo obrigatório</strong> para ter acesso a todas as outras definições do site, envio de pedidos e serviços exclusivos da LNS Creative.
                    </>
                  )
                ) : (
                  isEn ? (
                    <>
                      You have finished exploring our studio. We <strong>kindly ask you to complete your mandatory registration</strong> to unlock and access all other settings, custom quote generators, deliverable downloads, and personalized design services on the site.
                    </>
                  ) : (
                    <>
                      Constatámos que terminou de explorar o nosso estúdio. <strong>Pedimos encarecidamente que faça o seu registo obrigatório</strong> para ter acesso a todas as outras definições do site, envio e acompanhamento de orçamentos, descarregamento de ficheiros e serviços exclusivos da LNS Creative.
                    </>
                  )
                )}
              </p>
            </div>

            {/* Benefits List */}
            <div className="rounded-2xl border border-zinc-900 bg-zinc-900/40 p-4 space-y-2.5 mb-6">
              <span className="text-[10px] font-mono font-bold text-amber-400/90 uppercase tracking-widest block">
                {isEn ? "UNLOCKED DEFINITIONS & FEATURES WITH REGISTRATION:" : "DEFINIÇÕES & VANTAGENS DESBLOQUEADAS COM O CADASTRO:"}
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-zinc-300 font-sans">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>{isEn ? "Custom budget requests" : "Pedidos e envio de orçamentos"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>{isEn ? "Real-time project tracking" : "Acompanhamento em tempo real"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>{isEn ? "Digital deliverable downloads" : "Download de artes e manuais"}</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>{isEn ? "Direct client portal access" : "Área do cliente com PIN seguro"}</span>
                </div>
              </div>
            </div>

            {/* Action Buttons: Accept or Reject */}
            <div className="space-y-3">
              {/* Button: Accept Registration */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.015 }}
                whileTap={{ scale: 0.98 }}
                onClick={onAccept}
                className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 text-zinc-950 font-extrabold text-xs uppercase tracking-wider transition-all duration-300 shadow-lg shadow-amber-500/20 cursor-pointer flex items-center justify-center gap-2"
              >
                <UserCheck className="h-4 w-4 stroke-[2.5]" />
                <span>{isEn ? "Accept & Complete Registration" : "Aceitar e Fazer Cadastro Agora"}</span>
                <ArrowRight className="h-4 w-4 stroke-[2.5]" />
              </motion.button>

              {/* Button: Reject Registration */}
              <motion.button
                type="button"
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={onReject}
                className="w-full py-3 px-5 rounded-2xl bg-zinc-900/80 hover:bg-red-500/10 text-zinc-400 hover:text-red-400 border border-zinc-800 hover:border-red-500/30 text-xs font-bold transition-all duration-300 cursor-pointer flex items-center justify-center gap-2 group"
              >
                <ShieldAlert className="h-4 w-4 text-zinc-500 group-hover:text-red-400 transition-colors" />
                <span>{isEn ? "Reject Registration (Block Access)" : "Rejeitar Cadastro (Bloquear Acesso)"}</span>
              </motion.button>
            </div>

            {/* Rejection Warning Notice */}
            <div className="mt-4 text-center">
              <p className="text-[10px] text-zinc-500 font-mono flex items-center justify-center gap-1.5 leading-tight">
                <AlertTriangle className="h-3 w-3 text-amber-500/80 shrink-0" />
                <span>
                  {isEn 
                    ? "Note: Rejecting registration will immediately restrict and lock site access." 
                    : "Aviso: Se rejeitar o cadastro, o seu acesso ao site será bloqueado automaticamente."}
                </span>
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
