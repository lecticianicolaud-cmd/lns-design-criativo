import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { MessageSquare, Send, CheckCircle, Clipboard, ArrowRight, AlertCircle, X, Info, Loader, FileDown, FileText, Landmark, Smartphone, CreditCard, Calendar, Clock, Sparkles, Printer, Lock, ShieldAlert, UserCheck, Eye } from "lucide-react";
import { jsPDF } from "jspdf";
import { drawLNSOfficialSealAndSignature } from "../lib/pdfSealUtils";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { addBudgetRequestToFirestore } from "../lib/firestore";
import ScrollReveal from "./ScrollReveal";

const formTranslations = {
  pt: {
    title: "Solicite um Orçamento Rápido",
    desc: "Preencha o formulário abaixo detalhando a sua ideia. Todos os campos são de preenchimento obrigatório para podermos elaborar a melhor proposta.",
    labelName: "Nome Completo *",
    placeholderName: "Ex: Lectícia Nicolau da Silva",
    labelService: "Serviço de Design Pretendido *",
    labelProjectType: "Tipo de Projeto *",
    labelBudget: "Estimativa de Orçamento",
    labelContactType: "Meio de Contacto Preferencial *",
    labelContactVal: "Contacto (De acordo com o meio selecionado) *",
    labelIdeas: "Detalhes do Projeto & Ideias *",
    placeholderIdeas: "Ex: Preciso de uma identidade visual de luxo para a minha marca de cosméticos, incluindo logotipo sofisticado, paleta de cores (dourado e preto) e design para postagens e uniformes. Desejo transmitir sofisticação, com conceitos minimalistas e elegantes.",
    btnSubmit: "Gerar Pedido de Orçamento",
    mandatoryHelp: "* Todos os campos deste formulário são de preenchimento obrigatório.",
    btnSend: "Enviar Orçamento via WhatsApp",
    btnCopy: "Copiar Texto",
    btnDownloadPDF: "Descarregar Resumo PDF",
    btnReset: "Solicitar outro orçamento",
    successCopied: "Texto de orçamento copiado para a área de transferência!"
  },
  en: {
    title: "Request a Quick Quote",
    desc: "Fill out the form below detailing your idea. All fields are mandatory for me to draft the best personalized proposal.",
    labelName: "Full Name *",
    placeholderName: "Ex: John Doe",
    labelService: "Desired Design Service *",
    labelProjectType: "Project Type *",
    labelBudget: "Budget Estimate",
    labelContactType: "Preferred Contact Method *",
    labelContactVal: "Contact Details (Based on selected method) *",
    labelIdeas: "Project Details & Ideas *",
    placeholderIdeas: "Ex: I need a luxury visual identity for my cosmetics brand, including a sophisticated logo, color palette (gold and black), and design for social media posts and corporate uniforms. I want to convey elegance and premium appeal.",
    btnSubmit: "Generate Quote Request",
    mandatoryHelp: "* All fields in this form are mandatory.",
    btnSend: "Send Quote via WhatsApp",
    btnCopy: "Copy Text",
    btnDownloadPDF: "Download PDF Summary",
    btnReset: "Request another quote",
    successCopied: "Quote text copied to clipboard!"
  },
  es: {
    title: "Solicite un Presupuesto Rápido",
    desc: "Complete el formulario a continuación detallando su idea. Todos los campos son obligatorios para poder elaborar la mejor propuesta.",
    labelName: "Nombre Completo *",
    placeholderName: "Ej: Juan Pérez",
    labelService: "Servicio de Diseño Deseado *",
    labelProjectType: "Tipo de Proyecto *",
    labelBudget: "Estimativa de Presupuesto",
    labelContactType: "Método de Contacto Preferido *",
    labelContactVal: "Contacto (De acuerdo con el medio seleccionado) *",
    labelIdeas: "Detalles del Proyecto e Ideas *",
    placeholderIdeas: "Ej: Necesito una identidad visual de lujo para mi marca de cosméticos, incluyendo un logotipo sofisticado, paleta de colores (dorado y negro) y diseño para publicaciones y uniformes. Quiero transmitir elegancia y prestigio.",
    btnSubmit: "Generar Solicitud de Presupuesto",
    mandatoryHelp: "* Todos los campos de este formulario son obligatorios.",
    btnSend: "Enviar Presupuesto por WhatsApp",
    btnCopy: "Copiar Texto",
    btnDownloadPDF: "Descargar Resumen PDF",
    btnReset: "Solicitar otro presupuesto",
    successCopied: "¡Texto de presupuesto copiado al portapapeles!"
  }
};

interface ContactFormData {
  name: string;
  projectType: string;
  budget: number;
  contactType: string;
  contactVal: string;
  preferredStartDate?: string;
  description: string;
  paymentMethod?: 'Transferência Bancária' | 'Multicaixa Express';
  needsInvoice?: boolean;
  nif?: string;
  razaoSocial?: string;
  enderecoFiscal?: string;
  // Parceria com Gráfica — Impressão de Material Gráfico Físico
  hasPhysicalPrinting?: boolean;
  printingMaterialType?: string;
  printingQuantity?: number;
  printingCost?: number;
  printingNotes?: string;
}

const contactSchema = z.object({
  name: z.string().min(1, "REQUIRED").min(3, "MIN_LENGTH"),
  projectType: z.string(),
  budget: z.number().min(2000).max(2000000),
  contactType: z.string(),
  contactVal: z.string(),
  preferredStartDate: z.string().optional(),
  description: z.string().min(1, "REQUIRED").min(10, "MIN_LENGTH"),
  paymentMethod: z.enum(['Transferência Bancária', 'Multicaixa Express']).optional(),
  needsInvoice: z.boolean().optional(),
  nif: z.string().optional(),
  razaoSocial: z.string().optional(),
  enderecoFiscal: z.string().optional(),
  hasPhysicalPrinting: z.boolean().optional(),
  printingMaterialType: z.string().optional(),
  printingQuantity: z.number().optional(),
  printingCost: z.number().min(500).max(1000000).optional(),
  printingNotes: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.needsInvoice) {
    if (!data.nif || !data.nif.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "REQUIRED_NIF",
        path: ["nif"]
      });
    }
    if (!data.razaoSocial || !data.razaoSocial.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "REQUIRED_RAZAO",
        path: ["razaoSocial"]
      });
    }
  }

  if (data.contactType === "E-mail") {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!data.contactVal.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "REQUIRED_EMAIL",
        path: ["contactVal"]
      });
    } else if (!emailRegex.test(data.contactVal.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "INVALID_EMAIL",
        path: ["contactVal"]
      });
    }
  } else if (data.contactType === "WhatsApp" || data.contactType === "Telemóvel") {
    const phoneRegex = /^\+?\d{9,15}$/;
    const cleanPhone = data.contactVal.replace(/[\s\-\(\)\.]+/g, "");
    if (!data.contactVal.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "REQUIRED_PHONE",
        path: ["contactVal"]
      });
    } else if (!phoneRegex.test(cleanPhone)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "INVALID_PHONE",
        path: ["contactVal"]
      });
    }
  } else if (data.contactType === "Instagram") {
    const instaRegex = /^@?[\w.]{2,30}$/;
    if (!data.contactVal.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "REQUIRED_INSTAGRAM",
        path: ["contactVal"]
      });
    } else if (!instaRegex.test(data.contactVal.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "INVALID_INSTAGRAM",
        path: ["contactVal"]
      });
    }
  } else {
    if (!data.contactVal.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "REQUIRED_CONTACT",
        path: ["contactVal"]
      });
    }
  }
});

export default function ContactForm() {
  const { language, t } = useLanguageTheme();
  const { showToast } = useToast();
  const { user } = useAuth();
  const [isSubmitted, setIsSubmitted] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [generatedText, setGeneratedText] = React.useState("");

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

  const triggerMandatoryRegistrationPrompt = (sectionName: string = "#orcamento") => {
    window.dispatchEvent(
      new CustomEvent("lns_trigger_mandatory_registration", {
        detail: { reason: "restricted_quote", section: sectionName }
      })
    );
  };

  const [lastSubmittedBudget, setLastSubmittedBudget] = React.useState<{
    budgetNumber: string;
    name: string;
    contactType: string;
    contactVal: string;
    projectType: string;
    budget: number;
    description: string;
    paymentMethod?: 'Transferência Bancária' | 'Multicaixa Express';
    date: string;
    needsInvoice?: boolean;
    nif?: string;
    razaoSocial?: string;
    enderecoFiscal?: string;
    hasPhysicalPrinting?: boolean;
    printingMaterialType?: string;
    printingQuantity?: number;
    printingCost?: number;
    printingNotes?: string;
  } | null>(null);

  const {
    register,
    handleSubmit: handleFormSubmit,
    watch,
    setValue,
    reset,
    formState: { errors, isValid, touchedFields }
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      projectType: "Criação de Logotipos",
      budget: 100000,
      contactType: "WhatsApp",
      contactVal: "",
      description: "",
      paymentMethod: "Transferência Bancária",
      needsInvoice: false,
      nif: "",
      razaoSocial: "",
      enderecoFiscal: "",
      hasPhysicalPrinting: false,
      printingMaterialType: "Cartões de Visita Premium",
      printingQuantity: 100,
      printingCost: 5000,
      printingNotes: ""
    },
    mode: "onChange"
  });

  const watchContactType = watch("contactType");
  const watchContactVal = watch("contactVal") || "";
  const watchBudget = watch("budget") || 100000;
  const watchName = watch("name") || "";
  const watchDescription = watch("description") || "";
  const watchNeedsInvoice = watch("needsInvoice");
  const watchHasPhysicalPrinting = watch("hasPhysicalPrinting");
  const watchPrintingCost = watch("printingCost") || 5000;
  const watchPreferredStartDate = watch("preferredStartDate") || "";

  const todayStr = new Date().toISOString().split("T")[0];

  React.useEffect(() => {
    const handlePrefill = (e: CustomEvent) => {
      if (e.detail) {
        if (e.detail.projectType) {
          setValue("projectType", e.detail.projectType);
        }
        if (e.detail.description) {
          setValue("description", e.detail.description);
        }
        if (e.detail.contactType) {
          setValue("contactType", e.detail.contactType);
        }
      }
      setIsSubmitted(false);
      const formEl = document.getElementById("contacto");
      if (formEl) {
        formEl.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (isVisitor) {
        triggerMandatoryRegistrationPrompt();
      }
    };

    window.addEventListener("lns_prefill_quote" as any, handlePrefill as EventListener);
    return () => {
      window.removeEventListener("lns_prefill_quote" as any, handlePrefill as EventListener);
    };
  }, [setValue]);

  // Real-time progress metric calculation
  const nameValid = watchName.trim().length >= 3 && !errors.name;
  const contactValid = !!watchContactVal.trim() && !errors.contactVal;
  const descriptionValid = watchDescription.trim().length >= 10 && !errors.description;

  const totalRequired = 3;
  const completedCount = (nameValid ? 1 : 0) + (contactValid ? 1 : 0) + (descriptionValid ? 1 : 0);
  const completionPercentage = Math.round((completedCount / totalRequired) * 100);

  const getErrorMessage = (fieldName: keyof ContactFormData) => {
    const err = errors[fieldName];
    if (!err) return "";
    const msg = err.message || "";
    
    if (fieldName === "name") {
      if (msg === "REQUIRED") {
        return language === "en" ? "Full name is required" : language === "es" ? "El nombre completo es obligatorio" : "O nome completo é obrigatório";
      }
      if (msg === "MIN_LENGTH") {
        return language === "en" ? "Name must be at least 3 characters" : language === "es" ? "El nombre debe tener al menos 3 caracteres" : "O nome deve ter pelo menos 3 caracteres";
      }
    }
    
    if (fieldName === "description") {
      if (msg === "REQUIRED") {
        return language === "en" ? "Project details and ideas are required" : language === "es" ? "Los detalles del proyecto son obligatorios" : "Os detalhes do projeto são obrigatórios";
      }
      if (msg === "MIN_LENGTH") {
        return language === "en" ? "Please provide more details (at least 10 characters)" : language === "es" ? "Por favor proporcione más detalles (al menos 10 caracteres)" : "Por favor dê mais detalhes sobre as suas ideias (pelo menos 10 caracteres)";
      }
    }

    if (fieldName === "contactVal") {
      if (msg === "REQUIRED_EMAIL") {
        return language === "en" ? "E-mail is required" : language === "es" ? "El correo electrónico es obligatorio" : "O e-mail é obrigatório";
      }
      if (msg === "INVALID_EMAIL") {
        return language === "en" ? "Invalid e-mail format (e.g. name@example.com)" : language === "es" ? "Formato de correo inválido (ej: nombre@ejemplo.com)" : "Formato de e-mail inválido (ex: nome@exemplo.com)";
      }
      if (msg === "REQUIRED_PHONE") {
        return language === "en" ? "Phone number is required" : language === "es" ? "El número de teléfono es obligatorio" : "O número de telefone é obrigatório";
      }
      if (msg === "INVALID_PHONE") {
        return language === "en" ? "Invalid phone format (9 to 15 digits, e.g. +244945915082)" : language === "es" ? "Formato inválido (9 a 15 dígitos, ej: +244945915082)" : "Formato de telefone inválido (9 a 15 dígitos, ex: +244945915082)";
      }
      if (msg === "REQUIRED_INSTAGRAM") {
        return language === "en" ? "Instagram username is required" : language === "es" ? "El usuario de Instagram es obligatorio" : "O utilizador do Instagram é obrigatório";
      }
      if (msg === "INVALID_INSTAGRAM") {
        return language === "en" ? "Invalid user (should start with @ or contain valid characters)" : language === "es" ? "Usuario inválido (ej: @usuario)" : "Utilizador inválido (deve começar com @ ou conter caracteres válidos)";
      }
      if (msg === "REQUIRED_CONTACT") {
        return language === "en" ? "Contact detail is required" : language === "es" ? "El contacto es obligatorio" : "O contacto é obrigatório";
      }
    }
    
    return msg;
  };

  const getValidationState = () => {
    if (!watchContactVal) return "neutral";
    if (errors.contactVal) return "error";
    if (touchedFields.contactVal && !errors.contactVal) return "success";
    return "neutral";
  };

  const validationState = getValidationState();

  const trans = formTranslations[language] || formTranslations.pt;

  const getTranslatedServices = () => {
    return [
      { id: "Criação de Logotipos", label: language === "en" ? "Logo Design" : language === "es" ? "Creación de Logotipos" : "Criação de Logotipos" },
      { id: "Identidade Visual", label: language === "en" ? "Visual Identity" : language === "es" ? "Identidad Visual" : "Identidade Visual" },
      { id: "Design para Redes Sociais", label: language === "en" ? "Social Media Design" : language === "es" ? "Diseño de Redes Sociales" : "Design para Redes Sociais" },
      { id: "Flyers", label: language === "en" ? "Flyers and Leaflets" : language === "es" ? "Flyers y Folletos" : "Flyers" },
      { id: "Cartazes", label: language === "en" ? "Posters and Signs" : language === "es" ? "Carteles y Pósters" : "Cartazes" },
      { id: "Banners", label: language === "en" ? "Digital and Physical Banners" : language === "es" ? "Banners Digitales y Físicos" : "Banners" },
      { id: "Cartões de Visita", label: language === "en" ? "Business Cards" : language === "es" ? "Tarjetas de Visita" : "Cartões de Visita" },
      { id: "Cartões Personalizados", label: language === "en" ? "Custom Cards" : language === "es" ? "Tarjetas Personalizadas" : "Cartões Personalizados" },
      { id: "Design de Templates", label: language === "en" ? "Template Design" : language === "es" ? "Diseño de Plantillas" : "Design de Templates" },
      { id: "Convites", label: language === "en" ? "Special Invitations" : language === "es" ? "Invitaciones Especiales" : "Convites" }
    ];
  };

  const getTranslatedContactTypes = () => {
    return [
      { id: "WhatsApp", label: "WhatsApp" },
      { id: "Telemóvel", label: language === "en" ? "Phone Call" : language === "es" ? "Llamada Normal" : "Chamada Normal" },
      { id: "Instagram", label: "Instagram" },
      { id: "E-mail", label: "E-mail" }
    ];
  };

  const onSubmit = async (data: ContactFormData) => {
    if (isVisitor) {
      triggerMandatoryRegistrationPrompt();
      return;
    }

    setIsLoading(true);
    
    // Smooth delay for loading state animation feedback
    await new Promise((resolve) => setTimeout(resolve, 850));

    const fiscalDetails = data.needsInvoice ? `\n📑 *Dados Fiscais para Fatura:*` +
      `\n   • *NIF:* ${data.nif?.trim() || "N/D"}` +
      `\n   • *Razão Social:* ${data.razaoSocial?.trim() || "N/D"}` +
      (data.enderecoFiscal?.trim() ? `\n   • *Endereço Fiscal:* ${data.enderecoFiscal.trim()}` : "") : "";

    const printingDetailsText = data.hasPhysicalPrinting
      ? `\n🖨️ *Impressão Gráfica Físico (Parceria):*` +
        `\n   • *Tipo:* ${data.printingMaterialType || "Material Impresso"}` +
        `\n   • *Quantidade:* ${data.printingQuantity || 100} unidades` +
        `\n   • *Valor Gráfica:* ${Number(data.printingCost || 5000).toLocaleString()} Kz` +
        (data.printingNotes ? `\n   • *Obs:* ${data.printingNotes}` : "")
      : "";

    const selectedPayMethod = data.paymentMethod || "Transferência Bancária";
    const startDateFormatted = data.preferredStartDate ? data.preferredStartDate : "A combinar com o cliente";

    // Determine budget reference number upfront
    const stored = localStorage.getItem("lns_budget_requests");
    const currentBudgets = stored ? JSON.parse(stored) : [];
    const nextNum = 1001 + currentBudgets.length;
    const budgetNumber = `#ORC-${nextNum}`;

    // Format a beautifully structured message for Lectícia
    const formattedMessage = `*SOLICITAÇÃO DE ORÇAMENTO — LNS CREATIVE DESIGN*\n` +
      `📌 *Nº Referência:* ${budgetNumber}\n\n` +
      `👤 *Cliente:* ${data.name.trim()}\n` +
      `📞 *Contacto (${data.contactType}):* ${data.contactVal.trim()}\n` +
      `🎨 *Tipo de Projeto:* ${data.projectType}\n` +
      `💰 *Orçamento Estimado Total:* ${Number(data.budget).toLocaleString("pt-AO")} Kz\n` +
      `📅 *Data Preferencial de Início:* ${startDateFormatted}\n` +
      `💳 *Método de Pagamento:* ${selectedPayMethod}\n` +
      fiscalDetails +
      printingDetailsText + `\n\n` +
      `📝 *Detalhes da Ideia:*\n"${data.description.trim()}"\n\n` +
      `-----------------------------------\n` +
      `✒️ *Assinatura Digital:* Lectícia Nicolau da Silva\n` +
      `🏛️ *Estúdio:* LNS Creative Design (Viana, Luanda, Angola)\n` +
      `✔ *Carimbo de Autenticação:* REGISTADO NO FIRESTORE & SISTEMA LNS\n` +
      `_Enviado através do formulário oficial de orçamentos._`;

    // Save to localStorage budget requests and sync to Firestore
    try {
      const newBudget = {
        id: `budget-${Date.now()}`,
        name: data.name.trim(),
        projectType: data.projectType,
        budget: Number(data.budget),
        contactType: data.contactType,
        contactVal: data.contactVal.trim(),
        preferredStartDate: data.preferredStartDate || "",
        description: data.description.trim(),
        paymentMethod: selectedPayMethod as 'Transferência Bancária' | 'Multicaixa Express',
        needsInvoice: !!data.needsInvoice,
        nif: data.needsInvoice ? (data.nif?.trim() || "") : "",
        razaoSocial: data.needsInvoice ? (data.razaoSocial?.trim() || "") : "",
        enderecoFiscal: data.needsInvoice ? (data.enderecoFiscal?.trim() || "") : "",
        hasPhysicalPrinting: !!data.hasPhysicalPrinting,
        printingMaterialType: data.hasPhysicalPrinting ? (data.printingMaterialType || "Cartões de Visita Premium") : "",
        printingQuantity: data.hasPhysicalPrinting ? Number(data.printingQuantity || 100) : 0,
        printingCost: data.hasPhysicalPrinting ? Number(data.printingCost || 5000) : 0,
        printingNotes: data.hasPhysicalPrinting ? (data.printingNotes || "") : "",
        date: new Date().toISOString().split("T")[0],
        budgetNumber,
        status: 'Pendente' as const,
        statusHistory: [
          {
            id: `log-init-${Date.now()}`,
            status: "Pendente",
            updatedAt: new Date().toISOString(),
            updatedBy: "Sistema / Formulário Web",
            note: "Solicitação de orçamento registada com sucesso no portal LNS Creative Design.",
            previousStatus: "Criado"
          }
        ],
        ...(user ? { userId: user.uid } : {})
      };
      
      // Save locally
      localStorage.setItem("lns_budget_requests", JSON.stringify([newBudget, ...currentBudgets]));
      setLastSubmittedBudget(newBudget);
      
      // Save to Firestore in background (no await)
      addBudgetRequestToFirestore(newBudget)
        .then(() => console.log("Budget request successfully saved to Firestore!"))
        .catch((firestoreError) => console.error("Firestore submit budget failed, saved locally:", firestoreError));

      // Dispatch custom event to notify Admin Panel if it is open
      window.dispatchEvent(new Event("lns_budgets_updated"));

      // Automatically send confirmation email to client with quote details and estimated deadlines
      const getEstimatedDeadline = (pType: string) => {
        if (pType.includes("Logotipo")) return "3 a 5 dias úteis";
        if (pType.includes("Identidade")) return "7 a 10 dias úteis";
        if (pType.includes("Rebranding")) return "7 a 12 dias úteis";
        if (pType.includes("Embalagem") || pType.includes("Rótulo")) return "5 a 8 dias úteis";
        if (pType.includes("Material") || pType.includes("Redes")) return "2 a 4 dias úteis";
        return "3 a 7 dias úteis";
      };

      const clientEmail = data.contactType === "E-mail" || data.contactVal.includes("@") ? data.contactVal.trim() : (user?.email || "cliente@lns-creative.com");
      fetch("/api/send-budget-confirmation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName: data.name.trim(),
          clientEmail,
          projectType: data.projectType,
          budget: Number(data.budget),
          budgetNumber,
          preferredStartDate: data.preferredStartDate || "A combinar",
          estimatedDeadline: getEstimatedDeadline(data.projectType),
          description: data.description.trim(),
          paymentMethod: selectedPayMethod,
          needsInvoice: !!data.needsInvoice,
          nif: data.nif || "",
          razaoSocial: data.razaoSocial || ""
        })
      }).then(res => res.json()).then(result => {
        console.log("Confirmation email result:", result);
        if (result.success) {
          showToast(`✉️ E-mail de confirmação automática enviado para ${clientEmail}!`, "success");
        }
      }).catch(err => {
        console.error("Failed to send confirmation email:", err);
      });
    } catch (err) {
      console.error("Erro ao guardar orçamento no localStorage:", err);
    } finally {
      setGeneratedText(formattedMessage);
      setIsSubmitted(true);
      setIsLoading(false);

      // Automatic redirection to Lectícia's WhatsApp (+244 945 915 082)
      try {
        const encoded = encodeURIComponent(formattedMessage);
        window.open(`https://wa.me/244945915082?text=${encoded}`, "_blank");
      } catch (e) {
        console.error("WhatsApp launch error:", e);
      }

      showToast(
        language === "en" 
          ? "Quote request submitted! Redirecting to WhatsApp for Lectícia (+244 945 915 082)..." 
          : language === "es" 
          ? "¡Solicitud enviada! Redirigiendo a WhatsApp para Lectícia (+244 945 915 082)..." 
          : "Pedido de orçamento submetido! A redirecionar para o WhatsApp de Lectícia (+244 945 915 082)...", 
        "success"
      );
    }
  };

  const handleSendToWhatsApp = () => {
    const encoded = encodeURIComponent(generatedText);
    window.open(`https://wa.me/244945915082?text=${encoded}`, "_blank");
  };

  const handleCopyToClipboard = () => {
    navigator.clipboard.writeText(generatedText);
    showToast(trans.successCopied, "success");
  };

  const handleDownloadPDF = () => {
    if (!lastSubmittedBudget) {
      showToast(
        language === "en" ? "No budget data available to download." : language === "es" ? "No hay datos de presupuesto disponibles." : "Nenhum dado de orçamento disponível para descarregar.",
        "error"
      );
      return;
    }

    try {
      const doc = new jsPDF();
      const { budgetNumber, name, contactType, contactVal, projectType, budget, description, date, needsInvoice, nif, razaoSocial, enderecoFiscal } = lastSubmittedBudget;

      // Dark header band
      doc.setFillColor(24, 24, 27); // zinc-900
      doc.rect(0, 0, 210, 45, "F");

      // Golden accent strip
      doc.setFillColor(245, 158, 11); // amber-500
      doc.rect(0, 43, 210, 2, "F");

      // Brand Title with Official LNS Icon Badge
      doc.setFillColor(245, 158, 11);
      doc.roundedRect(15, 13, 8, 8, 1.5, 1.5, "F");
      doc.setTextColor(24, 24, 27);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.text("LNS", 19, 18.2, { align: "center" });

      doc.setTextColor(255, 255, 255);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text("LNS CREATIVE DESIGN", 25, 20);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(251, 191, 36); // amber-400
      doc.text("Lectícia Nicolau da Silva (Empresária em Nome Individual)", 25, 27);

      doc.setTextColor(161, 161, 170); // zinc-400
      doc.setFontSize(7.5);
      doc.text("Contacto: +244 945 915 082 | lecticianicolaud@gmail.com | Viana, Luanda, Angola", 25, 34);

      // Document Section Header
      doc.setTextColor(24, 24, 27);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.text("COMPROVATIVO DE SOLICITAÇÃO DE ORÇAMENTO", 15, 58);

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(217, 119, 6); // amber-600
      doc.text(`Nº Referência: ${budgetNumber}`, 140, 58);

      doc.setDrawColor(228, 228, 231);
      doc.line(15, 62, 195, 62);

      // Client Details Container
      const hasFiscal = needsInvoice && nif;
      const cardHeight = hasFiscal ? 86 : 76;

      doc.setFillColor(248, 250, 252);
      doc.roundedRect(15, 68, 180, cardHeight, 3, 3, "F");
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(15, 68, 180, cardHeight, 3, 3, "D");

      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59);

      doc.text("Cliente:", 22, 78);
      doc.setFont("helvetica", "normal");
      doc.text(String(name), 65, 78);

      doc.setFont("helvetica", "bold");
      doc.text(`Contacto (${contactType}):`, 22, 86);
      doc.setFont("helvetica", "normal");
      doc.text(String(contactVal), 65, 86);

      doc.setFont("helvetica", "bold");
      doc.text("Serviço Pretendido:", 22, 94);
      doc.setFont("helvetica", "normal");
      doc.text(String(projectType), 65, 94);

      doc.setFont("helvetica", "bold");
      doc.text("Orçamento Estimado:", 22, 102);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(180, 83, 9); // amber-700
      doc.text(`${Number(budget).toLocaleString("pt-AO")} Kz`, 65, 102);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text("Método de Pagamento:", 22, 110);
      doc.setFont("helvetica", "normal");
      doc.text(String(lastSubmittedBudget?.paymentMethod || "Transferência Bancária"), 65, 110);

      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 41, 59);
      doc.text("Data do Pedido:", 22, 118);
      doc.setFont("helvetica", "normal");
      doc.text(String(date), 65, 118);

      doc.setFont("helvetica", "bold");
      doc.text("Estado Atual:", 22, 126);
      doc.setTextColor(16, 185, 129); // emerald-500
      doc.text("Pendente de Análise (Registado com Sucesso)", 65, 126);

      if (hasFiscal) {
        doc.setFont("helvetica", "bold");
        doc.setTextColor(180, 83, 9);
        doc.text("Dados Fiscais (NIF):", 22, 134);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(30, 41, 59);
        doc.text(`${nif} — ${razaoSocial || name} ${enderecoFiscal ? `(${enderecoFiscal})` : ""}`, 65, 134);
      }

      // Idea Description Section
      const descY = 68 + cardHeight + 12;
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(30, 41, 59);
      doc.text("Descrição do Projeto & Especificações:", 15, descY);

      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(15, descY + 5, 180, 60, 3, 3, "FD");

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.5);
      doc.setTextColor(71, 85, 105);

      const splitDescription = doc.splitTextToSize(String(description), 170);
      doc.text(splitDescription, 20, descY + 14);

      // Assinatura & Carimbo Digital LNS Block
      const sigY = Math.min(descY + 70, 202);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(15, sigY, 180, 26, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text("Validação & Carimbo de Recepção — LNS Creative Design", 20, sigY + 7);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.5);
      doc.setTextColor(100, 116, 139);
      doc.text("Direção de Arte & Gestão de Projetos: Lectícia Nicolau da Silva", 20, sigY + 13, { maxWidth: 90 });

      doc.setFont("helvetica", "bold");
      doc.setFontSize(7);
      doc.setTextColor(16, 185, 129);
      doc.text("✔ REGISTADO E AUTENTICADO NO SISTEMA LNS", 20, sigY + 20);

      // Official Stamp & Digital Signature Box
      drawLNSOfficialSealAndSignature(
        doc,
        115,
        sigY + 1,
        {},
        "budget"
      );

      // Notice Box
      doc.setFillColor(254, 243, 199);
      doc.setDrawColor(252, 211, 77);
      doc.roundedRect(15, 234, 180, 22, 3, 3, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.setTextColor(146, 64, 14);
      doc.text("Obrigado pela sua preferência! A designer responderá em breve com a proposta oficial.", 20, 243);
      doc.setFont("helvetica", "normal");
      doc.text("Documento comprovativo oficial emitido através do portal LNS Creative Design.", 20, 249);

      // Bottom footer text
      doc.setFontSize(7.5);
      doc.setTextColor(148, 163, 184);
      doc.text(`Documento Válido • Emitido em ${new Date().toLocaleDateString("pt-AO")} • LNS Creative Design`, 105, 280, { align: "center" });

      const cleanNum = budgetNumber ? budgetNumber.replace("#", "") : "ORC";
      const cleanName = name ? name.replace(/\s+/g, "_") : "Cliente";
      doc.save(`Orcamento_${cleanNum}_${cleanName}.pdf`);

      showToast(
        language === "en" ? "PDF summary downloaded successfully!" : language === "es" ? "¡Resumen en PDF descargado con éxito!" : "PDF resumo do orçamento descarregado com sucesso!",
        "success"
      );
    } catch (err) {
      console.error("Error generating PDF:", err);
      showToast(
        language === "en" ? "Failed to generate PDF file." : language === "es" ? "Error al generar el archivo PDF." : "Erro ao gerar o ficheiro PDF.",
        "error"
      );
    }
  };

  const handleResetForm = () => {
    reset();
    setIsSubmitted(false);
  };

  return (
    <section id="contacto" className="border-t border-stone-200 dark:border-zinc-900 bg-stone-50 dark:bg-zinc-950 px-4 py-24 sm:px-6 lg:px-8 transition-colors duration-300 snap-start">
      <ScrollReveal direction="up" duration={0.85}>
        <div className="mx-auto max-w-4xl">
        
        {/* Heading */}
        <div className="text-center mb-12">
          <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-500">
            {language === "en" ? "Start your project today" : language === "es" ? "Comience su proyecto hoy" : "Comece o seu projeto hoje"}
          </span>
          <h2 className="mt-2 font-sans text-3xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-4xl">
            {trans.title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl font-sans text-sm text-stone-600 dark:text-zinc-400 font-medium">
            {trans.desc}
          </p>
        </div>

        {/* Content Box */}
        <div className="rounded-2xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/10 p-6 sm:p-10 backdrop-blur-sm relative overflow-hidden shadow-sm">
          <div className="absolute top-0 right-0 h-40 w-40 rounded-full bg-amber-500/5 blur-3xl pointer-events-none" />

          {/* Loading Overlay */}
          <AnimatePresence>
            {isLoading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-white/95 dark:bg-zinc-950/90 backdrop-blur-md p-6 text-center"
              >
                <div className="relative flex items-center justify-center mb-4">
                  <div className="h-16 w-16 rounded-full bg-amber-500/10 border border-amber-500/30 animate-ping absolute" />
                  <div className="h-14 w-14 rounded-full bg-gradient-to-tr from-amber-500 to-yellow-400 flex items-center justify-center text-zinc-950 shadow-lg shadow-amber-500/20">
                    <Loader className="h-7 w-7 animate-spin" strokeWidth={2.5} />
                  </div>
                </div>
                <h3 className="font-sans text-lg font-extrabold text-stone-900 dark:text-white">
                  {language === "en" ? "Processing Your Quote Request..." : language === "es" ? "Procesando su Solicitud de Presupuesto..." : "A Processar o seu Pedido de Orçamento..."}
                </h3>
                <p className="font-sans text-xs text-stone-600 dark:text-zinc-400 mt-1 max-w-xs leading-relaxed font-medium">
                  {language === "en" ? "Validating parameters and generating your customized summary in real-time." : language === "es" ? "Validando parámetros y generando su resumen personalizado en tiempo real." : "A validar dados e a gerar o resumo personalizado em tempo real."}
                </p>
              </motion.div>
            )}
          </AnimatePresence>

          {!isSubmitted ? (
            /* Contact Form with real-time library validation feedback */
            <form 
              onSubmit={handleFormSubmit(onSubmit)} 
              onClickCapture={() => {
                if (isVisitor) {
                  triggerMandatoryRegistrationPrompt();
                }
              }}
              className="space-y-6 relative"
            >
              {/* Restricted Area Notice for Visitors */}
              {isVisitor && (
                <div className="rounded-2xl border-2 border-amber-500/40 bg-gradient-to-r from-amber-500/15 via-yellow-500/10 to-amber-500/15 p-5 shadow-lg relative overflow-hidden">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-start gap-3.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-zinc-950 shadow-md">
                        <Lock className="h-5 w-5 stroke-[2.5]" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">
                            {language === "en" ? "RESTRICTED AREA: QUOTES" : "ÁREA RESTRITA: ORÇAMENTOS & SOLICITAÇÕES"}
                          </span>
                        </div>
                        <h4 className="font-sans text-sm sm:text-base font-extrabold text-stone-900 dark:text-white">
                          {language === "en" ? "Mandatory Registration Required for Quotes" : "Registo Obrigatório para Solicitar Orçamento"}
                        </h4>
                        <p className="font-sans text-xs text-stone-700 dark:text-zinc-300 leading-relaxed max-w-xl">
                          {language === "en"
                            ? "This quote generator and proposal submission tool is restricted. Please complete your mandatory registration to submit projects directly to Lectícia Nicolau."
                            : "A solicitação de orçamentos e envio de propostas personalizadas é restrita a clientes cadastrados. Conclua o seu registo obrigatório para ter acesso completo a esta área."}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        triggerMandatoryRegistrationPrompt();
                      }}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 text-zinc-950 font-sans text-xs font-black uppercase tracking-wider hover:brightness-110 shadow-md shadow-amber-500/20 active:scale-95 transition-all flex items-center justify-center gap-2 shrink-0 cursor-pointer"
                    >
                      <UserCheck className="h-4 w-4 stroke-[2.5]" />
                      <span>{language === "en" ? "Complete Registration" : "Fazer Registo Obrigatório"}</span>
                    </button>
                  </div>
                </div>
              )}
              
              {/* Official Seal & Signature Notice Banner */}
              <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-500/5 p-4 shadow-sm">
                <Sparkles className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs text-stone-800 dark:text-amber-200">
                  <span className="font-bold text-amber-600 dark:text-amber-400 block uppercase tracking-wider text-[11px] mb-0.5">
                    {language === "en" ? "Official Proposal Seal & Digital Signature" : language === "es" ? "Sello Oficial y Firma Digital de Propuesta" : "Carimbo Oficial & Assinatura Digital de Proposta"}
                  </span>
                  <span className="leading-relaxed font-medium block">
                    {language === "en" 
                      ? "All requests (including WhatsApp inquiries) must be registered via this official form to generate your proposal with Lectícia Nicolau's digital signature & seal."
                      : language === "es"
                      ? "Todas las solicitudes (incluyendo WhatsApp) deben registrarse a través de este formulario para emitir su propuesta con sello oficial y firma digital."
                      : "Todos os pedidos (incluindo contactos via WhatsApp) são registados através deste formulário para emitir a sua proposta formal com o carimbo oficial e a assinatura digital de Lectícia Nicolau."}
                  </span>
                </div>
              </div>

              {/* Real-time Validation Progress Bar */}
              <div className="rounded-xl border border-stone-200 dark:border-zinc-800/80 bg-stone-50 dark:bg-zinc-950/60 p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-sans font-bold text-stone-800 dark:text-zinc-300 flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${completionPercentage === 100 ? "bg-emerald-500" : "bg-amber-500 animate-pulse"}`} />
                    {language === "en" ? "Real-time Validation Progress" : language === "es" ? "Progreso de Validación en Tiempo Real" : "Progresso de Validação em Tempo Real"}
                  </span>
                  <span className="font-mono text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    {completedCount} de {totalRequired} ({completionPercentage}%)
                  </span>
                </div>
                <div className="h-1.5 w-full bg-stone-200 dark:bg-zinc-800/80 rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-300 rounded-full ${
                      completionPercentage === 100 
                        ? "bg-gradient-to-r from-emerald-500 to-teal-400" 
                        : "bg-gradient-to-r from-amber-500 to-yellow-400"
                    }`}
                    style={{ width: `${completionPercentage}%` }}
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div>
                  <label className={`block font-sans text-xs font-bold mb-1.5 transition-colors duration-200 ${
                    errors.name 
                      ? 'text-red-400' 
                      : touchedFields.name && !errors.name 
                      ? 'text-emerald-400' 
                      : 'text-zinc-300'
                  }`}>
                    {trans.labelName}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={trans.placeholderName}
                      {...register("name")}
                      className={`w-full rounded-lg border ${
                        errors.name 
                          ? 'border-red-500 bg-red-500/5 focus:border-red-500 focus:ring-1 focus:ring-red-500' 
                          : touchedFields.name && !errors.name 
                          ? 'border-emerald-500 bg-emerald-500/5 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500' 
                          : 'border-zinc-800 bg-zinc-950 focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
                      } px-4 py-2.5 pr-10 font-sans text-xs text-zinc-300 outline-none transition-all duration-200`}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                      <AnimatePresence mode="wait">
                        {errors.name ? (
                          <motion.div
                            key="name-error"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                          >
                            <AlertCircle className="h-4 w-4 text-red-400" />
                          </motion.div>
                        ) : touchedFields.name && !errors.name ? (
                          <motion.div
                            key="name-success"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                          >
                            <CheckCircle className="h-4 w-4 text-emerald-400" />
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  </div>
                  <AnimatePresence>
                    {errors.name && (
                      <motion.span 
                        initial={{ opacity: 0, y: -4, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: -4, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center gap-1.5 mt-1.5 text-[11px] text-red-400 font-sans font-medium overflow-hidden"
                      >
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        {getErrorMessage("name")}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </div>

                <div>
                  <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">
                    {trans.labelProjectType}
                  </label>
                  <select
                    {...register("projectType")}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
                  >
                    {getTranslatedServices().map((serv) => (
                      <option key={serv.id} value={serv.id}>{serv.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="w-full">
                <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">
                  {trans.labelBudget}
                </label>
                <input
                  type="range"
                  min="2000"
                  max="1000000"
                  step="1000"
                  {...register("budget", { valueAsNumber: true })}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <div className="text-zinc-400 font-mono text-[11px] mt-1 text-right">
                  {watchBudget.toLocaleString()} Kz
                </div>
              </div>

              {/* Seletor de Data Preferencial & Integração com Agenda da Lectícia */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 space-y-3.5 shadow-lg">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block font-sans text-xs font-bold text-white flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-amber-400 shrink-0" />
                      <span>
                        {language === "en" ? "Preferred Project Start Date" : language === "es" ? "Fecha Preferida de Inicio" : "Data Preferencial para Início do Projeto"}
                      </span>
                    </label>
                    <p className="text-[11px] text-zinc-400 mt-0.5 font-sans">
                      {language === "en" 
                        ? "Suggest your target kick-off date to check Lectícia's live schedule availability." 
                        : language === "es" 
                        ? "Sugiera su fecha objetivo para consultar la disponibilidad de la agenda de Lectícia." 
                        : "Sugira a sua data-alvo para consultar a disponibilidade da agenda de Lectícia."}
                    </p>
                  </div>

                  <div className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono font-bold self-start sm:self-auto">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                    </span>
                    <span>Agenda LNS Ativa (Luanda)</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <div className="relative">
                    <input
                      type="date"
                      min={todayStr}
                      {...register("preferredStartDate")}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 font-mono text-xs text-amber-300 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
                    />
                  </div>

                  {/* Schedule Availability Live Feedback */}
                  <div className="text-xs font-mono">
                    {(() => {
                      if (!watchPreferredStartDate) {
                        return (
                          <div className="p-2.5 rounded-lg bg-zinc-900/60 border border-zinc-800/80 text-zinc-400 text-[11px] flex items-center gap-2">
                            <Clock className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                            <span>Horário Ativo: Seg-Sex (08h-18h / Luanda). Selecione uma data!</span>
                          </div>
                        );
                      }

                      const selDate = new Date(watchPreferredStartDate);
                      const dayOfWeek = selDate.getUTCDay(); // 0 = Sun, 6 = Sat
                      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

                      return isWeekend ? (
                        <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] flex items-center gap-2">
                          <Sparkles className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                          <span>🟡 Fim de Semana: Atendimento e reuniões mediante agendamento direto.</span>
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-[11px] flex items-center gap-2">
                          <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                          <span>🟢 Vaga Garantida na Agenda! Lectícia está disponível nesta data.</span>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                <div>
                  <label className="block font-sans text-xs font-bold text-zinc-300 mb-1.5">
                    {trans.labelContactType}
                  </label>
                  <select
                    {...register("contactType")}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 font-sans text-xs text-zinc-300 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-colors"
                  >
                    {getTranslatedContactTypes().map((ct) => (
                      <option key={ct.id} value={ct.id}>{ct.label}</option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className={`block font-sans text-xs font-bold mb-1.5 transition-colors duration-200 ${
                    errors.contactVal 
                      ? 'text-red-400' 
                      : touchedFields.contactVal && !errors.contactVal 
                      ? 'text-emerald-400' 
                      : 'text-zinc-300'
                  }`}>
                    {trans.labelContactVal}
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder={
                        watchContactType === "WhatsApp" || watchContactType === "Telemóvel"
                          ? "Ex: +244 945 915 082"
                          : watchContactType === "Instagram"
                          ? "Ex: @lecticianicolaudasilva08"
                          : "Ex: lecticia@exemplo.com"
                      }
                      {...register("contactVal")}
                      className={`w-full rounded-lg border ${
                        errors.contactVal 
                          ? 'border-red-500 bg-red-500/5 focus:border-red-500 focus:ring-1 focus:ring-red-500' 
                          : touchedFields.contactVal && !errors.contactVal 
                          ? 'border-emerald-500 bg-emerald-500/5 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500' 
                          : 'border-zinc-800 bg-zinc-950 focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
                      } px-4 py-2.5 pr-10 font-sans text-xs text-zinc-300 outline-none transition-all duration-200`}
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center pointer-events-none">
                      <AnimatePresence mode="wait">
                        {errors.contactVal ? (
                          <motion.div
                            key="contact-error"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                          >
                            <AlertCircle className="h-4 w-4 text-red-400" />
                          </motion.div>
                        ) : touchedFields.contactVal && !errors.contactVal ? (
                          <motion.div
                            key="contact-success"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0, opacity: 0 }}
                            transition={{ duration: 0.15 }}
                          >
                            <CheckCircle className="h-4 w-4 text-emerald-400" />
                          </motion.div>
                        ) : null}
                      </AnimatePresence>
                    </div>
                  </div>
                  <AnimatePresence>
                    {errors.contactVal && (
                      <motion.span 
                        initial={{ opacity: 0, y: -4, height: 0 }}
                        animate={{ opacity: 1, y: 0, height: "auto" }}
                        exit={{ opacity: 0, y: -4, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="flex items-center gap-1.5 mt-1.5 text-[11px] text-red-400 font-sans font-medium overflow-hidden"
                      >
                        <AlertCircle className="h-3 w-3 shrink-0" />
                        {getErrorMessage("contactVal")}
                      </motion.span>
                    )}
                  </AnimatePresence>

                  {/* Real-time Validation & Live Formatting Feedback Badge */}
                  <AnimatePresence>
                    {watchContactVal.trim().length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, height: 0, y: -2 }}
                        animate={{ opacity: 1, height: "auto", y: 0 }}
                        exit={{ opacity: 0, height: 0, y: -2 }}
                        className="mt-2.5"
                      >
                        {(watchContactType === "WhatsApp" || watchContactType === "Telemóvel") && (
                          (() => {
                            const cleanPhone = watchContactVal.replace(/[\s\-\(\)\.]+/g, "");
                            const isPhoneValid = /^\+?\d{9,15}$/.test(cleanPhone);
                            const isAngolaPhone = /^(\+?244)?9\d{8}$/.test(cleanPhone);

                            return (
                              <div className={`p-2.5 rounded-lg border text-[11px] font-mono flex items-center justify-between gap-2 transition-all ${
                                isPhoneValid
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                  : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                              }`}>
                                <div className="flex items-center gap-2">
                                  {isPhoneValid ? (
                                    <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                  ) : (
                                    <Smartphone className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                  )}
                                  <span>
                                    {isPhoneValid
                                      ? isAngolaPhone
                                        ? language === "en"
                                          ? "✔ Angolan Phone Verified (+244) — Valid for Multicaixa Express & WhatsApp"
                                          : language === "es"
                                          ? "✔ Teléfono de Angola Verificado (+244) — Válido para Multicaixa Express y WhatsApp"
                                          : "✔ Telefone de Angola Verificado (+244) — Válido para Multicaixa Express e WhatsApp"
                                        : language === "en"
                                          ? "✔ Valid International Phone (9-15 digits)"
                                          : language === "es"
                                          ? "✔ Teléfono Internacional Válido (9-15 dígitos)"
                                          : "✔ Telefone Internacional Válido (9-15 dígitos)"
                                      : language === "en"
                                        ? "📱 Format: 9 to 15 digits (e.g. +244 945 915 082)"
                                        : language === "es"
                                        ? "📱 Formato: 9 a 15 dígitos (ej: +244 945 915 082)"
                                        : "📱 Formato: 9 a 15 dígitos (ex: +244 945 915 082)"
                                    }
                                  </span>
                                </div>
                                {isPhoneValid && (
                                  <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded text-emerald-200 font-bold shrink-0">
                                    {cleanPhone.startsWith("+") ? cleanPhone : `+244 ${cleanPhone}`}
                                  </span>
                                )}
                              </div>
                            );
                          })()
                        )}

                        {watchContactType === "E-mail" && (
                          (() => {
                            const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(watchContactVal.trim());
                            return (
                              <div className={`p-2.5 rounded-lg border text-[11px] font-mono flex items-center justify-between gap-2 transition-all ${
                                isEmailValid
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                  : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                              }`}>
                                <div className="flex items-center gap-2">
                                  {isEmailValid ? (
                                    <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                  ) : (
                                    <Info className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                  )}
                                  <span>
                                    {isEmailValid
                                      ? language === "en"
                                        ? "✔ E-mail Format Valid — Ready for proposal delivery"
                                        : language === "es"
                                        ? "✔ Formato de E-mail Válido — Listo para entrega de propuesta"
                                        : "✔ Formato de E-mail Válido — Pronto para receção da proposta"
                                      : language === "en"
                                        ? "✉ E-mail structure requirement (e.g. name@domain.com)"
                                        : language === "es"
                                        ? "✉ Estructura de e-mail requerida (ej: nombre@dominio.com)"
                                        : "✉ Estrutura de e-mail necessária (ex: cliente@dominio.com)"
                                    }
                                  </span>
                                </div>
                                {isEmailValid && (
                                  <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded text-emerald-200 font-bold shrink-0">
                                    {watchContactVal.trim().toLowerCase()}
                                  </span>
                                )}
                              </div>
                            );
                          })()
                        )}

                        {watchContactType === "Instagram" && (
                          (() => {
                            const isInstaValid = /^@?[\w.]{2,30}$/.test(watchContactVal.trim());
                            return (
                              <div className={`p-2.5 rounded-lg border text-[11px] font-mono flex items-center justify-between gap-2 transition-all ${
                                isInstaValid
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                                  : "bg-amber-500/10 border-amber-500/30 text-amber-300"
                              }`}>
                                <div className="flex items-center gap-2">
                                  {isInstaValid ? (
                                    <CheckCircle className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                  ) : (
                                    <Info className="h-3.5 w-3.5 text-amber-400 shrink-0" />
                                  )}
                                  <span>
                                    {isInstaValid
                                      ? language === "en" ? "✔ Instagram handle verified" : language === "es" ? "✔ Usuario de Instagram verificado" : "✔ Utilizador de Instagram verificado"
                                      : language === "en" ? "📷 Enter Instagram handle (e.g. @user)" : language === "es" ? "📷 Ingrese usuario de Instagram (ej: @usuario)" : "📷 Insira utilizador do Instagram (ex: @utilizador)"
                                    }
                                  </span>
                                </div>
                                {isInstaValid && (
                                  <span className="text-[10px] bg-emerald-500/20 px-2 py-0.5 rounded text-emerald-200 font-bold shrink-0">
                                    {watchContactVal.startsWith("@") ? watchContactVal : `@${watchContactVal}`}
                                  </span>
                                )}
                              </div>
                            );
                          })()
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Preferred Payment Method Selection */}
              <div className="space-y-2">
                <label className="block font-sans text-xs font-bold text-zinc-300">
                  {language === "en" ? "Preferred Payment Method *" : language === "es" ? "Método de Pago Preferido *" : "Método de Pagamento Preferencial *"}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setValue("paymentMethod", "Transferência Bancária", { shouldValidate: true });
                      showToast(
                        language === "en"
                          ? "Payment method 'Bank Transfer (IBAN)' selected and registered! 💳"
                          : language === "es"
                          ? "¡Método de pago 'Transferencia Bancaria (IBAN)' seleccionado y registrado! 💳"
                          : "Método de pagamento 'Transferência Bancária (IBAN)' selecionado e registado! 💳",
                        "success"
                      );
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                      watch("paymentMethod") === "Transferência Bancária"
                        ? "border-amber-500 bg-amber-500/10 text-white shadow-md shadow-amber-500/10 ring-1 ring-amber-500/50"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <div className={`p-2 rounded-lg shrink-0 ${watch("paymentMethod") === "Transferência Bancária" ? "bg-amber-500 text-zinc-950 font-bold" : "bg-zinc-900 text-zinc-400"}`}>
                      <Landmark className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-xs font-bold text-white">Transferência Bancária</span>
                        {watch("paymentMethod") === "Transferência Bancária" && (
                          <span className="text-[10px] font-mono text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                            <CheckCircle className="h-3 w-3" /> Registado
                          </span>
                        )}
                      </div>
                      <span className="font-sans text-[11px] text-zinc-400 block mt-0.5">
                        {language === "en" ? "Deposit or IBAN transfer (BAI / BFA)" : language === "es" ? "Depósito o transferencia IBAN (BAI / BFA)" : "Depósito ou transferência IBAN (BAI / BFA)"}
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setValue("paymentMethod", "Multicaixa Express", { shouldValidate: true });
                      showToast(
                        language === "en"
                          ? "Payment method 'Multicaixa Express (+244 945 915 082)' selected and registered! 📱"
                          : language === "es"
                          ? "¡Método de pago 'Multicaixa Express (+244 945 915 082)' seleccionado y registrado! 📱"
                          : "Método de pagamento 'Multicaixa Express (+244 945 915 082)' selecionado e registado! 📱",
                        "success"
                      );
                    }}
                    className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 cursor-pointer ${
                      watch("paymentMethod") === "Multicaixa Express"
                        ? "border-amber-500 bg-amber-500/10 text-white shadow-md shadow-amber-500/10 ring-1 ring-amber-500/50"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700"
                    }`}
                  >
                    <div className={`p-2 rounded-lg shrink-0 ${watch("paymentMethod") === "Multicaixa Express" ? "bg-amber-500 text-zinc-950 font-bold" : "bg-zinc-900 text-zinc-400"}`}>
                      <Smartphone className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-sans text-xs font-bold text-white">Multicaixa Express</span>
                        {watch("paymentMethod") === "Multicaixa Express" && (
                          <span className="text-[10px] font-mono text-emerald-400 font-bold flex items-center gap-1 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                            <CheckCircle className="h-3 w-3" /> Registado
                          </span>
                        )}
                      </div>
                      <span className="font-sans text-[11px] text-zinc-400 block mt-0.5">
                        {language === "en" ? "Instant mobile transfer (+244 945 915 082)" : language === "es" ? "Pago móvil instantáneo (+244 945 915 082)" : "Pagamento móvel instantâneo (+244 945 915 082)"}
                      </span>
                    </div>
                  </button>
                </div>
              </div>

              <div>
                <label className={`block font-sans text-xs font-bold mb-1.5 transition-colors duration-200 ${
                  errors.description 
                    ? 'text-red-400' 
                    : touchedFields.description && !errors.description 
                    ? 'text-emerald-400' 
                    : 'text-zinc-300'
                }`}>
                  {trans.labelIdeas}
                </label>
                <div className="relative">
                  <textarea
                    placeholder={trans.placeholderIdeas}
                    {...register("description")}
                    rows={5}
                    className={`w-full rounded-lg border ${
                      errors.description 
                        ? 'border-red-500 bg-red-500/5 focus:border-red-500 focus:ring-1 focus:ring-red-500' 
                        : touchedFields.description && !errors.description 
                        ? 'border-emerald-500 bg-emerald-500/5 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500' 
                        : 'border-zinc-800 bg-zinc-950 focus:border-amber-500 focus:ring-1 focus:ring-amber-500'
                    } px-4 py-2.5 pr-10 font-sans text-xs text-zinc-300 outline-none leading-relaxed transition-all duration-200`}
                  />
                  <div className="absolute right-3 top-3 pointer-events-none">
                    <AnimatePresence mode="wait">
                      {errors.description ? (
                        <motion.div
                          key="desc-error"
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <AlertCircle className="h-4 w-4 text-red-400" />
                        </motion.div>
                      ) : touchedFields.description && !errors.description ? (
                        <motion.div
                          key="desc-success"
                          initial={{ scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          transition={{ duration: 0.15 }}
                        >
                          <CheckCircle className="h-4 w-4 text-emerald-400" />
                        </motion.div>
                      ) : null}
                    </AnimatePresence>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-1 text-[10px]">
                  <span className={`font-mono ${watchDescription.length >= 10 ? 'text-emerald-400 font-semibold' : 'text-zinc-500'}`}>
                    {watchDescription.length} / 10 {language === "en" ? "min characters" : language === "es" ? "caracteres mínimos" : "caracteres mínimos"}
                  </span>
                  {descriptionValid && (
                    <span className="text-emerald-400 font-semibold flex items-center gap-1 font-sans">
                      <CheckCircle className="h-3 w-3" />
                      {language === "en" ? "Great detail!" : language === "es" ? "¡Excelente detalle!" : "Excelente detalhe!"}
                    </span>
                  )}
                </div>
                <AnimatePresence>
                  {errors.description && (
                    <motion.span 
                      initial={{ opacity: 0, y: -4, height: 0 }}
                      animate={{ opacity: 1, y: 0, height: "auto" }}
                      exit={{ opacity: 0, y: -4, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="flex items-center gap-1.5 mt-1.5 text-[11px] text-red-400 font-sans font-medium overflow-hidden"
                    >
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      {getErrorMessage("description")}
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>

              {/* Option for Physical Printing Material (Gráfica Parceira) */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 space-y-3">
                <label className="flex items-center justify-between cursor-pointer group select-none">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg transition-colors ${watchHasPhysicalPrinting ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-900 text-zinc-400'}`}>
                      <Printer className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="font-sans text-xs font-extrabold text-white block group-hover:text-amber-400 transition-colors">
                        {language === "en" ? "Include Physical Printed Material? (Printing Partner)" : language === "es" ? "¿Incluir Material Impreso Físico? (Imrenta Aliada)" : "Deseja Adquirir a Impressão Gráfica de Material Físico?"}
                      </span>
                      <span className="font-sans text-[11px] text-zinc-400 block">
                        {language === "en" ? "Official printing partnership — Add physical cards, flyers, banners, uniforms from 500 to 1,000,000 Kz." : language === "es" ? "Alianza con imprenta oficial — Añada impresos físicos (tarjetas, folletos, banners) de 500 a 1.000.000 Kz." : "Parceria com gráfica oficial — Adicione impressos físicos (cartões, flyers, banners, fardamentos, etc.) de 500 à 1.000.000 Kz."}
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    {...register("hasPhysicalPrinting")}
                    className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-950 cursor-pointer"
                  />
                </label>

                <AnimatePresence>
                  {watchHasPhysicalPrinting && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="pt-3 border-t border-zinc-800/80 space-y-4 overflow-hidden"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block font-sans text-xs font-bold text-zinc-300 mb-1">
                            Tipo de Material Físico
                          </label>
                          <select
                            {...register("printingMaterialType")}
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-sans text-xs text-zinc-200 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                          >
                            <option value="Cartões de Visita Premium">Cartões de Visita Premium (Papel 350g, Cantos Redondos)</option>
                            <option value="Flyers e Panfletos A5/A6">Flyers e Panfletos (Couché 150g / 250g)</option>
                            <option value="Cartazes e Posters A3/A2">Cartazes e Posters (Papel Fotográfico / Couché)</option>
                            <option value="Banners Roll-Up e Lonas">Banners Roll-Up & Lonas com Ilhóses</option>
                            <option value="Brochuras, Catalogos e Revistas">Brochuras, Catálogos & Revistas</option>
                            <option value="Fardamentos e T-shirts Personalizadas">Fardamentos & T-Shirts (Estamparia / Bordados)</option>
                            <option value="Rótulos, Etiquetas e Embalagens">Rótulos, Etiquetas Autocolantes & Embalagens</option>
                            <option value="Outro Material Gráfico Impresso">Outro Material Gráfico Personalizado</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-sans text-xs font-bold text-zinc-300 mb-1">
                            Quantidade de Material Físico (unidades)
                          </label>
                          <input
                            type="number"
                            min="1"
                            step="1"
                            placeholder="Ex: 100, 500, 1000"
                            {...register("printingQuantity", { valueAsNumber: true })}
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-sans text-xs text-zinc-200 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                          />
                        </div>
                      </div>

                      {/* Valor da Gráfica Slider & Input */}
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="font-sans text-xs font-bold text-amber-400">
                            Valor Adicional de Impressão Gráfica (500 Kz à 1.000.000 Kz)
                          </label>
                          <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                            {Number(watchPrintingCost || 5000).toLocaleString()} Kz
                          </span>
                        </div>
                        <input
                          type="range"
                          min="500"
                          max="1000000"
                          step="500"
                          {...register("printingCost", { valueAsNumber: true })}
                          className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                        />
                        {/* Preset quick price buttons */}
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {[5000, 15000, 30000, 50000, 100000, 250000, 500000, 1000000].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setValue("printingCost", preset, { shouldValidate: true })}
                              className={`px-2 py-1 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                                watchPrintingCost === preset
                                  ? "bg-amber-500 text-zinc-950 border-amber-400"
                                  : "bg-zinc-900 text-zinc-400 border-zinc-800 hover:text-white hover:bg-zinc-800"
                              }`}
                            >
                              +{preset.toLocaleString()} Kz
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label className="block font-sans text-xs font-bold text-zinc-300 mb-1">
                          Observações de Acabamento ou Papel (Opcional)
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Laminação fosca, verniz UV localizado, cantos arredondados..."
                          {...register("printingNotes")}
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-sans text-xs text-zinc-200 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Option for Fiscal Invoice / NIF */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-4 space-y-3">
                <label className="flex items-center justify-between cursor-pointer group select-none">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg transition-colors ${watchNeedsInvoice ? 'bg-amber-500/20 text-amber-400' : 'bg-zinc-900 text-zinc-400'}`}>
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <span className="font-sans text-xs font-extrabold text-white block group-hover:text-amber-400 transition-colors">
                        {language === "en" ? "Need Tax Invoice with NIF / Company Data?" : language === "es" ? "¿Necesita Factura Fiscal con NIF / Datos Empresa?" : "Necessita de Fatura Fiscal com NIF / Dados da Empresa?"}
                      </span>
                      <span className="font-sans text-[11px] text-zinc-400 block">
                        {language === "en" ? "Check to include NIF for formal billing and tax receipts." : language === "es" ? "Marque para incluir NIF para facturación formal." : "Marque para incluir NIF para faturação e recibos oficiais da empresa."}
                      </span>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    {...register("needsInvoice")}
                    className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-amber-500 focus:ring-amber-500 focus:ring-offset-zinc-950 cursor-pointer"
                  />
                </label>

                <AnimatePresence>
                  {watchNeedsInvoice && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                      className="pt-3 border-t border-zinc-800/80 grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-hidden"
                    >
                      <div>
                        <label className="block font-sans text-xs font-bold text-zinc-300 mb-1">
                          NIF (Nº de Identificação Fiscal) <span className="text-amber-400">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: 5001234567 ou 005432100LA042"
                          {...register("nif")}
                          className={`w-full rounded-lg border ${
                            errors.nif ? "border-red-500 bg-red-500/5 focus:border-red-500" : "border-zinc-800 bg-zinc-950 focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                          } px-3.5 py-2 font-sans text-xs text-zinc-200 outline-none transition-all`}
                        />
                        {errors.nif && (
                          <span className="text-[10px] text-red-400 font-sans mt-1 block font-medium">
                            {language === "en" ? "Valid NIF is required" : language === "es" ? "El NIF válido es obligatorio" : "O NIF válido é obrigatório"}
                          </span>
                        )}
                      </div>

                      <div>
                        <label className="block font-sans text-xs font-bold text-zinc-300 mb-1">
                          {language === "en" ? "Company / Taxpayer Name" : language === "es" ? "Razón Social / Nombre Fiscal" : "Razão Social / Nome do Contribuinte"} <span className="text-amber-400">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: ACME Angola Lda. / João Silva"
                          {...register("razaoSocial")}
                          className={`w-full rounded-lg border ${
                            errors.razaoSocial ? "border-red-500 bg-red-500/5 focus:border-red-500" : "border-zinc-800 bg-zinc-950 focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                          } px-3.5 py-2 font-sans text-xs text-zinc-200 outline-none transition-all`}
                        />
                        {errors.razaoSocial && (
                          <span className="text-[10px] text-red-400 font-sans mt-1 block font-medium">
                            {language === "en" ? "Company name is required" : language === "es" ? "La razón social es obligatoria" : "A razão social é obrigatória"}
                          </span>
                        )}
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block font-sans text-xs font-bold text-zinc-300 mb-1">
                          {language === "en" ? "Tax Address (Optional)" : language === "es" ? "Dirección Fiscal (Opcional)" : "Endereço Fiscal (Opcional)"}
                        </label>
                        <input
                          type="text"
                          placeholder="Ex: Viana, Luanda, Angola"
                          {...register("enderecoFiscal")}
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 font-sans text-xs text-zinc-200 outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Dynamic Form Health Indicator */}
              {Object.keys(errors).length > 0 && (
                <div className="rounded-lg bg-red-500/10 border border-red-500/20 p-3.5 flex items-start gap-2.5 text-red-400">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-sans text-xs font-bold">
                      {language === "en" ? "Please complete the highlighted fields correctly:" : language === "es" ? "Por favor complete correctamente los campos resaltados:" : "Por favor, complete corretamente os campos destacados:"}
                    </p>
                    <ul className="list-disc list-inside text-[11px] opacity-90 font-sans space-y-0.5">
                      {errors.name && <li>{errors.name.message}</li>}
                      {errors.contactVal && <li>{errors.contactVal.message}</li>}
                      {errors.description && <li>{errors.description.message}</li>}
                    </ul>
                  </div>
                </div>
              )}

              {isValid && (
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3.5 flex items-center gap-2.5 text-emerald-400">
                  <CheckCircle className="h-4 w-4 shrink-0" />
                  <span className="font-sans text-xs font-bold">
                    {language === "en" ? "All fields verified! Ready to generate your quote." : language === "es" ? "¡Todos los campos verificados! Listo para generar su presupuesto." : "Todos os campos preenchidos corretamente! Pronto para gerar o seu orçamento."}
                  </span>
                </div>
              )}

              {/* Info about linking to their account */}
              {user ? (
                <div className="rounded-lg bg-amber-500/5 border border-amber-500/10 p-3 flex items-start gap-2.5 text-[11px] text-amber-400">
                  <Info className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                  <div className="font-sans leading-relaxed">
                    Ligado como <strong className="text-white">{user.displayName || user.email}</strong>. Este orçamento será automaticamente registado na sua conta e receberá atualizações em tempo real no seu painel de notificações!
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-zinc-900 border border-zinc-800 p-3 flex items-start gap-2.5 text-[11px] text-zinc-400">
                  <Info className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
                  <div className="font-sans leading-relaxed">
                    💡 <strong>Dica:</strong> Se iniciar sessão ou criar conta antes de submeter, este orçamento ficará guardado no seu histórico e receberá notificações do estado diretamente no site!
                  </div>
                </div>
              )}

              {/* Mandatory Info Callout */}
              <div className="text-[11px] text-zinc-500 italic">
                {trans.mandatoryHelp}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isLoading || !isValid}
                  className={`w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 py-4 font-sans text-sm font-black uppercase tracking-wider text-zinc-950 hover:from-amber-400 hover:to-yellow-400 transition-all cursor-pointer shadow-lg shadow-amber-500/10 ${isLoading || !isValid ? 'opacity-70 cursor-not-allowed' : ''}`}
                >
                  {isLoading ? <Loader className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span>{isLoading ? (language === "en" ? "Sending..." : language === "es" ? "Enviando..." : "Enviando...") : trans.btnSubmit}</span>
                </button>
              </div>

            </form>
          ) : (
            /* Success Feedback Card */
            <div className="text-center space-y-6 py-4">
              <motion.div 
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
                className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
              >
                <CheckCircle className="h-7 w-7" />
              </motion.div>
              
              <div>
                <h3 className="font-sans text-xl font-extrabold text-white">{t.contactSuccessTitle}</h3>
                <p className="font-sans text-xs sm:text-sm text-zinc-400 mt-2 max-w-md mx-auto">
                  {t.contactSuccessMessage}
                </p>
              </div>

              {/* Official Seal & Digital Signature Card */}
              <div className="max-w-md mx-auto rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-zinc-950 p-4 text-left shadow-lg relative overflow-hidden">
                <div className="absolute top-2 right-2 opacity-10 pointer-events-none">
                  <Sparkles className="h-16 w-16 text-amber-500" />
                </div>
                <div className="flex items-center justify-between border-b border-amber-500/20 pb-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber-500 text-zinc-950 font-black text-[10px]">LNS</span>
                    <span className="font-sans font-bold text-xs text-amber-400 uppercase tracking-wider">
                      {language === "en" ? "Official Registered Quote" : language === "es" ? "Presupuesto Registrado Oficial" : "Orçamento Oficial Registado"}
                    </span>
                  </div>
                  <span className="font-mono text-[10px] font-extrabold text-amber-500 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full">
                    {lastSubmittedBudget?.budgetNumber || "#ORC-1001"}
                  </span>
                </div>

                <div className="space-y-1.5 text-xs text-stone-700 dark:text-zinc-300">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-stone-500 dark:text-zinc-400">
                      {language === "en" ? "Firestore Database:" : language === "es" ? "Base de Datos Firestore:" : "Base de Dados Firestore:"}
                    </span>
                    <span className="font-mono text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Registado com Sucesso
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-stone-500 dark:text-zinc-400">
                      {language === "en" ? "Digital Signature:" : language === "es" ? "Firma Digital:" : "Assinatura Digital:"}
                    </span>
                    <span className="font-serif italic font-bold text-amber-300">
                      Lectícia Nicolau da Silva
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-stone-500 dark:text-zinc-400">
                      {language === "en" ? "Authentication Seal:" : language === "es" ? "Sello de Autenticación:" : "Carimbo de Autenticação:"}
                    </span>
                    <span className="font-mono text-[10px] text-amber-400 font-semibold uppercase">
                      LNS-CREATIVE-AUTH-VERIFIED
                    </span>
                  </div>
                </div>

                <div className="mt-3 pt-2 border-t border-amber-500/20 flex items-center justify-between text-[10px] text-zinc-400 font-sans">
                  <span>📱 Auto-redirecionando para o WhatsApp...</span>
                  <span className="text-amber-400 font-bold">+244 945 915 082</span>
                </div>
              </div>

              {/* Text Preview Box */}
              <div className="max-w-md mx-auto rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-[11px] text-zinc-400 text-left whitespace-pre-wrap leading-relaxed shadow-inner">
                {generatedText}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
                <button
                  onClick={handleSendToWhatsApp}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 py-3.5 px-3 font-sans text-xs font-black text-zinc-950 hover:from-amber-400 hover:to-yellow-400 transition-all cursor-pointer shadow-md shadow-amber-500/10 active:scale-95"
                >
                  <MessageSquare className="h-4 w-4 fill-current shrink-0" />
                  <span>{trans.btnSend}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </button>

                <button
                  onClick={handleDownloadPDF}
                  className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 py-3.5 px-3 font-sans text-xs font-extrabold text-zinc-950 hover:from-emerald-400 hover:to-teal-400 transition-all cursor-pointer shadow-md shadow-emerald-500/20 active:scale-95"
                  title="Gerar e descarregar documento PDF resumo do orçamento"
                >
                  <FileDown className="h-4.5 w-4.5 shrink-0" />
                  <span>{trans.btnDownloadPDF || "Descarregar Resumo PDF"}</span>
                </button>

                <button
                  onClick={handleCopyToClipboard}
                  className="flex items-center justify-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/50 px-4 py-3.5 font-sans text-xs font-bold text-zinc-300 hover:bg-zinc-900 hover:text-white transition-all cursor-pointer shrink-0"
                  title="Copiar texto de orçamento"
                >
                  <Clipboard className="h-4 w-4" />
                  <span>{trans.btnCopy}</span>
                </button>
              </div>

              <div>
                <button
                  onClick={handleResetForm}
                  className="font-sans text-xs text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
                >
                  {trans.btnReset}
                </button>
              </div>

            </div>
          )}

        </div>
      </div>
    </ScrollReveal>
  </section>
  );
}
