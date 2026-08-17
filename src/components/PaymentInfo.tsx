import React from "react";
import { Landmark, Coins, ShieldCheck, MessageSquare, AlertTriangle } from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import ScrollReveal from "./ScrollReveal";

const paymentTranslations = {
  pt: {
    paymentDesc: "Trabalho de forma transparente e segura para garantir a sua tranquilidade em cada etapa do projeto.",
    paymentSignalTitle: "Sinal de 50% (Compromisso)",
    paymentSignalDesc: "O início do projeto é feito após o pagamento de um sinal de 50%, e os restantes 50% são pagos na entrega final e aprovação das artes.",
    paymentBankTitle: "Transferência Bancária / Depósito",
    paymentBankDesc: "Aceito pagamentos diretos via conta bancária (BAI, BFA, etc.). É necessário o envio do comprovativo para início dos trabalhos.",
    paymentWarningStrong: "Segurança:",
    paymentWarningBody: "Por motivos de segurança e privacidade, as coordenadas bancárias oficiais (IBAN) são enviadas apenas de forma privada pelo WhatsApp.",
    paymentRequestIbanBtn: "Solicitar IBAN via WhatsApp",
    paymentCashTitle: "Multicaixa Express & Pagamento Digital",
    paymentCashDesc: "Pagamento rápido e seguro diretamente pelo seu telemóvel usando a referência gerada ou número de telefone associado.",
    paymentCashBullet1: "Disponível 24/7 para sua comodidade",
    paymentCashBullet2: "Confirmação instantânea do pagamento",
    paymentCashBullet3: "Fácil, rápido e sem taxas adicionais",
    paymentCashBottomWarning: "Consulte o número oficial associado (+244 945 915 082) antes de efetuar qualquer operação."
  },
  en: {
    paymentDesc: "I work transparently and securely to ensure your peace of mind at every stage of the project.",
    paymentSignalTitle: "50% Downpayment (Commitment)",
    paymentSignalDesc: "The project begins after a 50% downpayment, and the remaining 50% is paid upon final delivery and approval of the design.",
    paymentBankTitle: "Bank Transfer / Deposit",
    paymentBankDesc: "I accept direct payments via bank account (BAI, BFA, etc.). Sending the receipt is required to begin the project.",
    paymentWarningStrong: "Security:",
    paymentWarningBody: "For security and privacy reasons, official bank details (IBAN) are only shared privately via WhatsApp.",
    paymentRequestIbanBtn: "Request IBAN via WhatsApp",
    paymentCashTitle: "Multicaixa Express & Digital Payment",
    paymentCashDesc: "Fast and secure payment directly from your phone using the generated reference details or associated phone number.",
    paymentCashBullet1: "Available 24/7 for your convenience",
    paymentCashBullet2: "Instant payment confirmation",
    paymentCashBullet3: "Easy, fast, and with no additional fees",
    paymentCashBottomWarning: "Check the official associated number (+244 945 915 082) before performing any transaction."
  },
  es: {
    paymentDesc: "Trabajo de forma transparente y segura para garantizar tu tranquilidad en cada etapa del proyecto.",
    paymentSignalTitle: "Señal del 50% (Compromiso)",
    paymentSignalDesc: "El proyecto inicia tras el pago del 50% de anticipo, y el 50% restante se abona en la entrega final y aprobación de las propuestas.",
    paymentBankTitle: "Transferencia Bancaria / Depósito",
    paymentBankDesc: "Acepto pagos directos a través de cuenta bancaria (BAI, BFA, etc.). Se requiere el envío de comprobante para iniciar los trabajos.",
    paymentWarningStrong: "Seguridad:",
    paymentWarningBody: "Por razones de seguridad y privacidad, los datos bancarios oficiales (IBAN) solo se comparten de forma privada por WhatsApp.",
    paymentRequestIbanBtn: "Solicitar IBAN por WhatsApp",
    paymentCashTitle: "Multicaixa Express y Pago Digital",
    paymentCashDesc: "Pago rápido y seguro directamente desde tu móvil usando la referencia generada o el número de teléfono asociado.",
    paymentCashBullet1: "Disponible 24/7 para su comodidad",
    paymentCashBullet2: "Confirmación instantánea de pago",
    paymentCashBullet3: "Fácil, rápido y sin tarifas adicionales",
    paymentCashBottomWarning: "Consulte el número oficial asociado (+244 945 915 082) antes de realizar cualquier operación."
  }
};

export default function PaymentInfo() {
  const { t, language } = useLanguageTheme();
  const trans = paymentTranslations[language as "pt" | "en" | "es"] || paymentTranslations.pt;

  const handleRequestBankDetails = () => {
    const text = encodeURIComponent("Olá Lectícia! Gostaria de solicitar as coordenadas bancárias (IBAN) para efetuar o pagamento do serviço.");
    window.open(`https://wa.me/244945915082?text=${text}`, "_blank");
  };

  return (
    <section id="pagamento" className="border-t border-stone-200 dark:border-zinc-900 bg-stone-50 dark:bg-zinc-950 px-4 py-24 sm:px-6 lg:px-8 snap-start transition-colors duration-300">
      <ScrollReveal direction="up" duration={0.8}>
        <div className="mx-auto max-w-5xl">
          
          {/* Heading */}
          <div className="text-center mb-12">
            <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-500">
              {language === "en" ? "Commercial Transparency" : language === "es" ? "Transparencia Comercial" : "Transparência Comercial"}
            </span>
            <h2 className="mt-2 font-sans text-3xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-4xl">
              {t.paymentTitle}
            </h2>
            <p className="mx-auto mt-4 max-w-xl font-sans text-sm sm:text-base text-stone-600 dark:text-zinc-400 font-medium">
              {trans.paymentDesc}
            </p>
          </div>

          {/* 50/50 Process Banner */}
          <div className="mb-12 rounded-2xl bg-gradient-to-r from-amber-500/10 to-yellow-500/5 p-6 sm:p-8 border border-amber-500/20 flex flex-col sm:flex-row gap-6 items-center shadow-sm">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow-md">
              <ShieldCheck className="h-6 w-6 stroke-[2]" />
            </div>
            <div>
              <h3 className="font-sans text-base font-bold text-stone-900 dark:text-white">{trans.paymentSignalTitle}</h3>
              <p className="font-sans text-xs sm:text-sm text-stone-700 dark:text-zinc-300 mt-1 leading-relaxed">
                {trans.paymentSignalDesc}
              </p>
            </div>
          </div>

          {/* Payment Methods Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Card 1: Transferências Bancárias */}
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-6 sm:p-8 hover:border-amber-500/40 dark:hover:border-zinc-700 transition-all flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-4 border border-amber-500/20">
                  <Landmark className="h-5 w-5" />
                </div>
                <h3 className="font-sans text-lg font-black text-stone-900 dark:text-white">{trans.paymentBankTitle}</h3>
                <p className="font-sans text-xs sm:text-sm text-stone-600 dark:text-zinc-400 mt-2 leading-relaxed">
                  {trans.paymentBankDesc}
                </p>
              </div>

              {/* Warning block about Bank details requested via WhatsApp */}
              <div className="mt-6 pt-6 border-t border-stone-200 dark:border-zinc-800/80 space-y-4">
                <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 p-3 rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <p className="font-sans text-[10px] sm:text-xs text-stone-700 dark:text-zinc-400 leading-normal">
                    <strong>{trans.paymentWarningStrong}</strong> {trans.paymentWarningBody}
                  </p>
                </div>

                <button
                  onClick={handleRequestBankDetails}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 py-3 font-sans text-xs font-black text-zinc-950 hover:from-amber-400 hover:to-yellow-400 transition-all cursor-pointer shadow-md"
                >
                  <MessageSquare className="h-4 w-4 fill-current" />
                  <span>{trans.paymentRequestIbanBtn}</span>
                </button>
              </div>
            </div>

            {/* Card 2: Cash Presencial / Multicaixa Express */}
            <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 p-6 sm:p-8 hover:border-amber-500/40 dark:hover:border-zinc-700 transition-all flex flex-col justify-between shadow-sm">
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 mb-4 border border-amber-500/20">
                  <Coins className="h-5 w-5" />
                </div>
                <h3 className="font-sans text-lg font-black text-stone-900 dark:text-white">{trans.paymentCashTitle}</h3>
                <p className="font-sans text-xs sm:text-sm text-stone-600 dark:text-zinc-400 mt-2 leading-relaxed">
                  {trans.paymentCashDesc}
                </p>
              </div>

              <div className="mt-6 pt-6 border-t border-stone-200 dark:border-zinc-800/80 space-y-3">
                <ul className="text-[11px] font-sans text-stone-700 dark:text-zinc-400 space-y-2">
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span>{trans.paymentCashBullet1}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span>{trans.paymentCashBullet2}</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500 shrink-0" />
                    <span>{trans.paymentCashBullet3}</span>
                  </li>
                </ul>

                <div className="bg-stone-100 dark:bg-zinc-950 rounded-lg p-3 text-[10px] font-mono text-stone-600 dark:text-zinc-500 text-center leading-normal border border-stone-200 dark:border-zinc-800">
                  {trans.paymentCashBottomWarning}
                </div>
              </div>
            </div>

          </div>

        </div>
      </ScrollReveal>
    </section>
  );
}
