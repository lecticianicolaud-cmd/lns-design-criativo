import React from "react";
import { 
  FileCheck, 
  Plus, 
  Search, 
  Download, 
  Share2, 
  Eye, 
  Edit3, 
  Trash2, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Building2, 
  DollarSign, 
  Calendar, 
  ShieldCheck, 
  Sparkles, 
  X, 
  Copy, 
  FileText,
  User,
  Phone,
  Send,
  Layers,
  Check
} from "lucide-react";
import { DigitalContract, BudgetRequest } from "../types";
import { 
  getContractsFromFirestore, 
  saveContractToFirestore, 
  deleteContractFromFirestore,
  subscribeToContractsInFirestore
} from "../lib/firestore";
import { exportContractPDF, generateContractPDFDataUri, getDefaultSealConfig } from "../lib/pdfSealUtils";

interface ContractManagerProps {
  budgets: BudgetRequest[];
  onShowToast: (msg: string, type: "success" | "error" | "info") => void;
  language?: "pt" | "en" | "es";
}

const CONTRACT_PRESETS = [
  {
    id: "branding",
    title: "Identidade Visual & Branding Completo",
    icon: "🎨",
    projectType: "Identidade Visual & Manual de Marca",
    revisionLimit: 3,
    downPaymentPercent: 50,
    scope: "Criação de conceito de marca, logótipo principal, variações de cor, paleta cromática, tipografia corporativa, padrão de marca e Manual de Identidade Visual em formato PDF de alta resolução e vetor (AI, SVG, PNG e EPS).",
    paymentTerms: "50% de Sinal no ato da assinatura do contrato e os restantes 50% na entrega final de todos os ficheiros vetoriais.",
    intellectualProperty: "Os direitos patrimoniais e autorais da marca criada serão transferidos na totalidade ao CONTRATANTE após a liquidação integral do valor total do contrato.",
    cancellationPolicy: "Caso o CONTRATANTE decida cancelar o projeto após o início das criações, o sinal de 50% será mantido para ressarcir a CONTRATADA pelas horas técnicas e dedicação investidas."
  },
  {
    id: "webdesign",
    title: "Criação de Website / UI/UX & Landing Page",
    icon: "🌐",
    projectType: "Web Design / UI/UX & Protótipo Interativo",
    revisionLimit: 3,
    downPaymentPercent: 50,
    scope: "Desenvolvimento de estrutura visual responsiva para Website/Landing Page, prototipagem de ecrãs para computador e telemóvel, arquitetura de informação e entrega dos ficheiros em alta fidelidade com guia de estilo.",
    paymentTerms: "50% de Sinal na adjudicação e 50% na disponibilização final do código ou aprovação dos protótipos.",
    intellectualProperty: "Todos os ficheiros e protótipos finais serão da propriedade exclusiva do CONTRATANTE após pagamento integral.",
    cancellationPolicy: "Em caso de rescisão antecipada, os trabalhos executados até à data serão faturados proporcionalmente, retendo-se o valor do sinal inicial."
  },
  {
    id: "socialmedia",
    title: "Gestão de Redes Sociais / Design Contínuo",
    icon: "📱",
    projectType: "Pacote Mensal de Design para Redes Sociais",
    revisionLimit: 2,
    downPaymentPercent: 100,
    scope: "Criação mensal de artes gráficas para feed e stories (Instagram/Facebook), capas de destaques, modelos editáveis e padronização visual conforme cronograma aprovado.",
    paymentTerms: "Pagamento de 100% no início de cada ciclo mensal de serviços de design.",
    intellectualProperty: "As artes finais produzidas e publicadas pertencem à imagem corporativa do CONTRATANTE.",
    cancellationPolicy: "O serviço pode ser suspenso no final de qualquer mês sem penalização, desde que comunicado com 7 dias de antecedência."
  },
  {
    id: "custom",
    title: "Contrato Personalizado Livre",
    icon: "✏️",
    projectType: "Design Gráfico & Artes Diversas",
    revisionLimit: 3,
    downPaymentPercent: 50,
    scope: "Prestação de serviços de design gráfico profissional personalizados conforme especificações alinhadas previamente.",
    paymentTerms: "50% de Sinal no início do projeto e 50% na entrega dos ficheiros finais.",
    intellectualProperty: "Transferência de direitos autorais mediante pagamento integral.",
    cancellationPolicy: "Retenção do sinal inicial em caso de cancelamento não imputável à CONTRATADA."
  }
];

export const ContractManager: React.FC<ContractManagerProps> = ({
  budgets,
  onShowToast,
  language = "pt"
}) => {
  const [contracts, setContracts] = React.useState<DigitalContract[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<string>("Todos");

  // Modal / Form States
  const [isModalOpen, setIsModalOpen] = React.useState(false);
  const [editingContract, setEditingContract] = React.useState<DigitalContract | null>(null);
  const [previewContract, setPreviewContract] = React.useState<DigitalContract | null>(null);

  // Form Fields
  const [selectedPresetId, setSelectedPresetId] = React.useState("branding");
  const [selectedBudgetId, setSelectedBudgetId] = React.useState<string>("");
  const [contractNumber, setContractNumber] = React.useState("");
  const [clientName, setClientName] = React.useState("");
  const [clientNif, setClientNif] = React.useState("");
  const [clientAddress, setClientAddress] = React.useState("");
  const [clientPhone, setClientPhone] = React.useState("");
  const [clientEmail, setClientEmail] = React.useState("");
  const [designerName, setDesignerName] = React.useState("Lectícia Nicolaud da Silva — LNS Creative Design");
  const [projectType, setProjectType] = React.useState("");
  const [projectScope, setProjectScope] = React.useState("");
  const [totalValue, setTotalValue] = React.useState<number>(100000);
  const [downPaymentPercent, setDownPaymentPercent] = React.useState<number>(50);
  const [paymentTerms, setPaymentTerms] = React.useState("");
  const [startDate, setStartDate] = React.useState(new Date().toISOString().split("T")[0]);
  const [deliveryDate, setDeliveryDate] = React.useState("");
  const [revisionLimit, setRevisionLimit] = React.useState<number>(3);
  const [ipClause, setIpClause] = React.useState("");
  const [cancelClause, setCancelClause] = React.useState("");
  const [status, setStatus] = React.useState<"Rascunho" | "Enviado" | "Assinado" | "Cancelado">("Rascunho");

  // Load and Subscribe to Contracts
  React.useEffect(() => {
    const loadContracts = async () => {
      setLoading(true);
      const data = await getContractsFromFirestore();
      setContracts(data);
      setLoading(false);
    };

    loadContracts();

    const unsubscribe = subscribeToContractsInFirestore((updatedContracts) => {
      setContracts(updatedContracts);
    });

    const handleUpdated = () => {
      getContractsFromFirestore().then(setContracts);
    };
    window.addEventListener("lns_contracts_updated", handleUpdated);

    return () => {
      unsubscribe();
      window.removeEventListener("lns_contracts_updated", handleUpdated);
    };
  }, []);

  // Generate Next Contract Number
  const generateNextContractNumber = () => {
    const year = new Date().getFullYear();
    const count = contracts.length + 1;
    const pad = count < 10 ? `00${count}` : count < 100 ? `0${count}` : `${count}`;
    return `LNS-CTR-${year}-${pad}`;
  };

  // Open Form for New Contract
  const handleOpenNewModal = (budgetToImport?: BudgetRequest) => {
    const preset = CONTRACT_PRESETS.find(p => p.id === selectedPresetId) || CONTRACT_PRESETS[0];
    const newNumber = generateNextContractNumber();

    setEditingContract(null);
    setContractNumber(newNumber);
    
    if (budgetToImport) {
      setSelectedBudgetId(budgetToImport.id);
      setClientName(budgetToImport.name || "");
      setClientNif(budgetToImport.nif || "");
      setClientAddress(budgetToImport.enderecoFiscal || "Luanda, Angola");
      setClientPhone(budgetToImport.contactVal || "");
      setClientEmail(budgetToImport.contactType === "email" ? budgetToImport.contactVal : "");
      setProjectType(budgetToImport.projectType || preset.projectType);
      setTotalValue(budgetToImport.budget || 100000);
      setProjectScope(budgetToImport.description ? `Escopo conforme pedido: ${budgetToImport.description}` : preset.scope);
    } else {
      setSelectedBudgetId("");
      setClientName("");
      setClientNif("");
      setClientAddress("Luanda, Angola");
      setClientPhone("");
      setClientEmail("");
      setProjectType(preset.projectType);
      setTotalValue(100000);
      setProjectScope(preset.scope);
    }

    setDesignerName("Lectícia Nicolaud da Silva — LNS Creative Design");
    setDownPaymentPercent(preset.downPaymentPercent);
    setPaymentTerms(preset.paymentTerms);
    setStartDate(new Date().toISOString().split("T")[0]);
    
    // Default delivery date + 15 days
    const next15Days = new Date();
    next15Days.setDate(next15Days.getDate() + 15);
    setDeliveryDate(next15Days.toISOString().split("T")[0]);

    setRevisionLimit(preset.revisionLimit);
    setIpClause(preset.intellectualProperty);
    setCancelClause(preset.cancellationPolicy);
    setStatus("Rascunho");

    setIsModalOpen(true);
  };

  // Handle Preset Change
  const handleSelectPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = CONTRACT_PRESETS.find(p => p.id === presetId);
    if (!preset) return;

    setProjectType(preset.projectType);
    setRevisionLimit(preset.revisionLimit);
    setDownPaymentPercent(preset.downPaymentPercent);
    setProjectScope(preset.scope);
    setPaymentTerms(preset.paymentTerms);
    setIpClause(preset.intellectualProperty);
    setCancelClause(preset.cancellationPolicy);
  };

  // Auto-fill from selected Budget dropdown inside modal
  const handleSelectBudgetDropdown = (budgetId: string) => {
    setSelectedBudgetId(budgetId);
    if (!budgetId) return;

    const b = budgets.find(item => item.id === budgetId);
    if (b) {
      setClientName(b.name || "");
      setClientNif(b.nif || "");
      if (b.enderecoFiscal) setClientAddress(b.enderecoFiscal);
      if (b.contactVal) setClientPhone(b.contactVal);
      if (b.contactType === "email") setClientEmail(b.contactVal);
      if (b.projectType) setProjectType(b.projectType);
      if (b.budget) setTotalValue(b.budget);
      if (b.description) setProjectScope(`Escopo conforme pedido nº ${b.budgetNumber || b.id}: ${b.description}`);
    }
  };

  // Open Modal for Edit
  const handleOpenEditModal = (contract: DigitalContract) => {
    setEditingContract(contract);
    setContractNumber(contract.contractNumber);
    setSelectedBudgetId(contract.budgetId || "");
    setClientName(contract.clientName || "");
    setClientNif(contract.clientNif || "");
    setClientAddress(contract.clientAddress || "");
    setClientPhone(contract.clientPhone || "");
    setClientEmail(contract.clientEmail || "");
    setDesignerName(contract.designerName || "Lectícia Nicolaud da Silva — LNS Creative Design");
    setProjectType(contract.projectType || "");
    setProjectScope(contract.projectScope || "");
    setTotalValue(contract.totalValue || 0);
    setDownPaymentPercent(contract.downPaymentPercent || 50);
    setPaymentTerms(contract.paymentTerms || "");
    setStartDate(contract.startDate || "");
    setDeliveryDate(contract.deliveryDate || "");
    setRevisionLimit(contract.revisionLimit || 3);
    setIpClause(contract.clauses?.intellectualProperty || "");
    setCancelClause(contract.clauses?.cancellationPolicy || "");
    setStatus(contract.status || "Rascunho");

    setIsModalOpen(true);
  };

  // Save Contract
  const handleSaveContract = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!clientName.trim()) {
      onShowToast("Por favor introduza o nome do cliente contratante.", "error");
      return;
    }

    if (!projectType.trim()) {
      onShowToast("Por favor introduza a modalidade do projeto.", "error");
      return;
    }

    const contractData: DigitalContract = {
      id: editingContract ? editingContract.id : `ctr_${Date.now()}`,
      contractNumber: contractNumber || generateNextContractNumber(),
      clientName: clientName.trim(),
      clientNif: clientNif.trim(),
      clientAddress: clientAddress.trim(),
      clientPhone: clientPhone.trim(),
      clientEmail: clientEmail.trim(),
      designerName: designerName.trim(),
      projectType: projectType.trim(),
      projectScope: projectScope.trim(),
      totalValue: Number(totalValue) || 0,
      downPaymentPercent: Number(downPaymentPercent) || 50,
      paymentTerms: paymentTerms.trim(),
      startDate: startDate || new Date().toISOString().split("T")[0],
      deliveryDate: deliveryDate || "",
      revisionLimit: Number(revisionLimit) || 3,
      clauses: {
        intellectualProperty: ipClause.trim(),
        cancellationPolicy: cancelClause.trim(),
        confidentiality: "Ambas as partes comprometem-se a manter confidencialidade estrita sobre informações estratégicas.",
        generalTerms: "Este contrato é regido pela legislação da República de Angola."
      },
      designerSigned: true,
      designerSignedAt: editingContract?.designerSignedAt || new Date().toISOString(),
      clientSigned: editingContract ? editingContract.clientSigned : false,
      clientSignedAt: editingContract?.clientSignedAt,
      status: status,
      createdAt: editingContract ? editingContract.createdAt : new Date().toISOString(),
      budgetId: selectedBudgetId || undefined
    };

    await saveContractToFirestore(contractData);
    onShowToast(`Contrato ${contractData.contractNumber} gravado com sucesso!`, "success");
    setIsModalOpen(false);
  };

  // Toggle Signed Status
  const handleToggleSignedStatus = async (contract: DigitalContract) => {
    const updated: DigitalContract = {
      ...contract,
      clientSigned: !contract.clientSigned,
      clientSignedAt: !contract.clientSigned ? new Date().toISOString() : undefined,
      status: !contract.clientSigned ? "Assinado" : "Enviado"
    };

    await saveContractToFirestore(updated);
    onShowToast(
      updated.clientSigned 
        ? `Contrato ${contract.contractNumber} marcado como ASSINADO!` 
        : `Contrato ${contract.contractNumber} marcado como Pendente de Assinatura.`,
      "info"
    );
  };

  // Delete Contract
  const handleDeleteContract = async (id: string, number: string) => {
    if (window.confirm(`Tem a certeza que deseja eliminar o contrato ${number}?`)) {
      await deleteContractFromFirestore(id);
      onShowToast(`Contrato ${number} eliminado.`, "info");
    }
  };

  // Share via WhatsApp
  const handleShareWhatsApp = (contract: DigitalContract) => {
    const phoneClean = (contract.clientPhone || "").replace(/\D/g, "");
    const totalValStr = contract.totalValue.toLocaleString("pt-PT");
    const downValStr = ((contract.totalValue * (contract.downPaymentPercent || 50)) / 100).toLocaleString("pt-PT");

    const message = `Olá *${contract.clientName}*! 👋\n\nAqui é a *Lectícia Nicolaud* da *LNS Creative Design* ✨\n\nElaborei o seu *Contrato Digital de Prestação de Serviços de Design* nº *${contract.contractNumber}*.\n\n📌 *Resumo do Contrato:*\n• *Projeto:* ${contract.projectType}\n• *Valor Total:* ${totalValStr} Kz\n• *Sinal de Início (${contract.downPaymentPercent}%):* ${downValStr} Kz\n• *Data de Início:* ${contract.startDate || "Imediato"}\n• *Prazo Previsto:* ${contract.deliveryDate || "15 dias úteis"}\n\nPodemos fechar e iniciar os trabalhos assim que confirmar! Se desejar, posso enviar-lhe o PDF oficial em anexo. Aguardo a sua validação! 🚀`;

    const encoded = encodeURIComponent(message);
    const url = phoneClean 
      ? `https://wa.me/${phoneClean.startsWith("244") ? phoneClean : "244" + phoneClean}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;

    window.open(url, "_blank");
  };

  // Filtered Contracts
  const filteredContracts = contracts.filter(c => {
    const matchesQuery = 
      (c.clientName && c.clientName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.contractNumber && c.contractNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (c.projectType && c.projectType.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === "Todos" || c.status === statusFilter;

    return matchesQuery && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-gradient-to-r from-zinc-950 via-zinc-900 to-zinc-950 p-6 shadow-xl">
        <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black uppercase tracking-wider bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-amber-400" />
                GERADOR & GESTOR DE CONTRATOS DIGITAIS
              </span>
            </div>
            <h2 className="font-sans text-2xl font-black uppercase tracking-tight text-white flex items-center gap-2">
              <FileCheck className="h-7 w-7 text-amber-500" />
              Contratos com Autenticação e Carimbo Digital
            </h2>
            <p className="font-sans text-xs text-zinc-400 max-w-2xl">
              Gere contratos jurídicos profissionais para serviços de design, branding e web design em segundos. Com cláusulas de propriedade intelectual, retenção de sinal, e exportação direta para PDF com o seu carimbo oficial LNS Creative Design.
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOpenNewModal()}
            className="rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-5 py-3 font-sans text-xs font-black text-zinc-950 shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center justify-center gap-2 shrink-0"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>Criar Novo Contrato Digital</span>
          </button>
        </div>
      </div>

      {/* Stats Counter Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">Total de Contratos</span>
            <span className="font-mono text-xl font-black text-white">{contracts.length}</span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">Assinados</span>
            <span className="font-mono text-xl font-black text-emerald-400">
              {contracts.filter(c => c.status === "Assinado" || c.clientSigned).length}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">Pendentes</span>
            <span className="font-mono text-xl font-black text-sky-400">
              {contracts.filter(c => c.status === "Enviado" || (c.status === "Rascunho" && !c.clientSigned)).length}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <DollarSign className="h-5 w-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-400 block">Valor Acumulado</span>
            <span className="font-mono text-sm font-black text-amber-400">
              {contracts.reduce((acc, c) => acc + (c.totalValue || 0), 0).toLocaleString("pt-PT")} Kz
            </span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-zinc-900/80 p-3 rounded-2xl border border-zinc-800">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Pesquisar por cliente, número de contrato ou projeto..."
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 pl-10 pr-4 py-2 text-xs text-white placeholder-zinc-500 focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
          {["Todos", "Rascunho", "Enviado", "Assinado", "Cancelado"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 font-sans text-xs font-bold transition-all cursor-pointer ${
                statusFilter === st
                  ? "bg-amber-500 text-zinc-950 font-black shadow-sm"
                  : "bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Contracts Table */}
      <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/60 shadow-xl">
        {loading ? (
          <div className="p-12 text-center text-zinc-500 text-xs font-mono">
            A carregar contratos do Firestore...
          </div>
        ) : filteredContracts.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <FileText className="h-10 w-10 text-zinc-600 mx-auto" />
            <p className="text-zinc-400 text-sm font-medium">Nenhum contrato encontrado.</p>
            <p className="text-zinc-500 text-xs max-w-md mx-auto">
              Clique em "Criar Novo Contrato Digital" para gerar o primeiro contrato oficial com o seu carimbo da LNS Creative Design.
            </p>
            <button
              type="button"
              onClick={() => handleOpenNewModal()}
              className="mt-2 rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 hover:bg-amber-500/30 px-4 py-2 font-sans text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              <span>Criar Contrato Agora</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-zinc-300">
              <thead className="border-b border-zinc-800 bg-zinc-950/80 font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Nº Contrato</th>
                  <th className="px-4 py-3">Cliente Contratante</th>
                  <th className="px-4 py-3">Modalidade / Projeto</th>
                  <th className="px-4 py-3">Valor Total</th>
                  <th className="px-4 py-3">Sinal (50%)</th>
                  <th className="px-4 py-3">Data Início / Entrega</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {filteredContracts.map((c) => {
                  const downVal = (c.totalValue * (c.downPaymentPercent || 50)) / 100;
                  return (
                    <tr key={c.id} className="hover:bg-zinc-800/40 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-amber-400">
                        {c.contractNumber}
                      </td>
                      <td className="px-4 py-3 font-semibold text-white">
                        <div>{c.clientName}</div>
                        {c.clientNif && (
                          <span className="text-[10px] font-mono text-zinc-500 block">NIF: {c.clientNif}</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        <span className="font-medium text-amber-300/90">{c.projectType}</span>
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-white">
                        {c.totalValue.toLocaleString("pt-PT")} Kz
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-emerald-400">
                        {downVal.toLocaleString("pt-PT")} Kz
                      </td>
                      <td className="px-4 py-3 text-[11px] font-mono text-zinc-400">
                        <div>Início: {c.startDate || "N/A"}</div>
                        <div>Entrega: {c.deliveryDate || "A definir"}</div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleSignedStatus(c)}
                          title="Clique para alternar o estado de assinatura"
                          className={`px-2.5 py-1 rounded-full text-[10px] font-mono font-bold border flex items-center gap-1.5 w-fit cursor-pointer transition-all ${
                            c.clientSigned || c.status === "Assinado"
                              ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/25"
                              : c.status === "Enviado"
                              ? "bg-sky-500/15 text-sky-400 border-sky-500/30 hover:bg-sky-500/25"
                              : c.status === "Cancelado"
                              ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                              : "bg-zinc-800 text-zinc-400 border-zinc-700 hover:bg-zinc-700"
                          }`}
                        >
                          {c.clientSigned || c.status === "Assinado" ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              <span>ASSINADO</span>
                            </>
                          ) : c.status === "Enviado" ? (
                            <>
                              <Clock className="h-3 w-3" />
                              <span>ENVIADO</span>
                            </>
                          ) : (
                            <>
                              <AlertCircle className="h-3 w-3" />
                              <span>RASCUNHO</span>
                            </>
                          )}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Export PDF */}
                          <button
                            type="button"
                            onClick={() => exportContractPDF(c)}
                            title="Descarregar PDF Oficial do Contrato"
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-zinc-300 transition-colors cursor-pointer"
                          >
                            <Download className="h-4 w-4" />
                          </button>

                          {/* Share WhatsApp */}
                          <button
                            type="button"
                            onClick={() => handleShareWhatsApp(c)}
                            title="Enviar resumo do contrato por WhatsApp"
                            className="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500 hover:text-zinc-950 transition-colors cursor-pointer"
                          >
                            <Send className="h-4 w-4" />
                          </button>

                          {/* Preview / Edit */}
                          <button
                            type="button"
                            onClick={() => handleOpenEditModal(c)}
                            title="Editar Contrato"
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 transition-colors cursor-pointer"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>

                          {/* Live Preview PDF */}
                          <button
                            type="button"
                            onClick={() => setPreviewContract(c)}
                            title="Pré-visualizar PDF no Ecrã"
                            className="p-1.5 rounded-lg bg-zinc-800 hover:bg-sky-500 hover:text-zinc-950 text-zinc-300 transition-colors cursor-pointer"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            onClick={() => handleDeleteContract(c.id, c.contractNumber)}
                            title="Eliminar Contrato"
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-400 transition-colors cursor-pointer"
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
        )}
      </div>

      {/* CREATE / EDIT CONTRACT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in overflow-y-auto">
          <div className="relative z-10 w-full max-w-4xl overflow-hidden rounded-2xl border border-amber-500/40 bg-zinc-900 p-6 shadow-2xl my-8">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400">
                  <FileCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-sans text-lg font-black uppercase tracking-tight text-white">
                    {editingContract ? `Editar Contrato ${contractNumber}` : "Criar Novo Contrato Digital"}
                  </h3>
                  <p className="text-xs text-zinc-400 font-sans">
                    Preencha ou selecione os dados para gerar o contrato com cláusulas legais e carimbo LNS Creative Design.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveContract} className="py-4 space-y-6">
              {/* Presets Selection Bar */}
              <div className="space-y-2">
                <label className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" />
                  <span>1. Selecionar Modelo / Preset de Contrato:</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {CONTRACT_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(p.id)}
                      className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                        selectedPresetId === p.id
                          ? "bg-amber-500/15 border-amber-500 text-amber-300 shadow-md shadow-amber-500/10"
                          : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800/60"
                      }`}
                    >
                      <span className="text-xl mb-1">{p.icon}</span>
                      <span className="font-sans text-xs font-bold line-clamp-2">{p.title}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Import from Budget Request */}
              {budgets.length > 0 && (
                <div className="rounded-xl border border-dashed border-amber-500/30 bg-amber-500/5 p-3.5 space-y-2">
                  <label className="text-xs font-mono font-bold text-amber-400 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                    <span>Ou Preencher Automaticamente a partir de um Pedido de Orçamento:</span>
                  </label>
                  <select
                    value={selectedBudgetId}
                    onChange={(e) => handleSelectBudgetDropdown(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value="">-- Selecionar Pedido de Orçamento --</option>
                    {budgets.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.budgetNumber || b.id} — {b.name} ({b.projectType} • {b.budget?.toLocaleString("pt-PT")} Kz)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Form Grid Sections */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Contract Number */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Número do Contrato</label>
                  <input
                    type="text"
                    value={contractNumber}
                    onChange={(e) => setContractNumber(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-amber-400 font-mono font-bold focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Status */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Estado do Contrato</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as any)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white font-bold focus:border-amber-500 focus:outline-none"
                  >
                    <option value="Rascunho">Rascunho (Em Edição)</option>
                    <option value="Enviado">Enviado para o Cliente</option>
                    <option value="Assinado">Assinado & Autenticado</option>
                    <option value="Cancelado">Cancelado</option>
                  </select>
                </div>

                {/* Client Name */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Nome do Cliente / Empresa *</label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ex: Manuel António ou Empresa XYZ Lda"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Client NIF / BI */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">NIF / BI do Cliente</label>
                  <input
                    type="text"
                    value={clientNif}
                    onChange={(e) => setClientNif(e.target.value)}
                    placeholder="Ex: 5417089123 ou 006492312LA041"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Client Contact / Phone */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Telefone / WhatsApp</label>
                  <input
                    type="text"
                    value={clientPhone}
                    onChange={(e) => setClientPhone(e.target.value)}
                    placeholder="Ex: +244 923 000 000"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Client Email */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">E-mail do Cliente</label>
                  <input
                    type="email"
                    value={clientEmail}
                    onChange={(e) => setClientEmail(e.target.value)}
                    placeholder="Ex: cliente@empresa.co.ao"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Client Address */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Endereço Sede / Cidade do Cliente</label>
                  <input
                    type="text"
                    value={clientAddress}
                    onChange={(e) => setClientAddress(e.target.value)}
                    placeholder="Ex: Talatona, Luanda, Angola"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Project Type */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-mono font-bold text-amber-400 uppercase">Modalidade / Titulo do Projeto *</label>
                  <input
                    type="text"
                    required
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    placeholder="Ex: Design de Identidade Visual Completa & Manual de Marca"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white font-bold focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Total Value */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-emerald-400 uppercase">Valor Total do Projeto (Kz) *</label>
                  <input
                    type="number"
                    required
                    value={totalValue}
                    onChange={(e) => setTotalValue(Number(e.target.value))}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-emerald-400 font-mono font-bold focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Down Payment % */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-amber-400 uppercase">Sinal Inicial (%)</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={downPaymentPercent}
                      onChange={(e) => setDownPaymentPercent(Number(e.target.value))}
                      className="w-24 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white font-mono font-bold focus:border-amber-500 focus:outline-none"
                    />
                    <span className="text-xs text-zinc-400 font-mono">
                      = {((totalValue * downPaymentPercent) / 100).toLocaleString("pt-PT")} Kz
                    </span>
                  </div>
                </div>

                {/* Start Date */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Data de Início</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Delivery Date */}
                <div className="space-y-1">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Data Prevista de Entrega</label>
                  <input
                    type="date"
                    value={deliveryDate}
                    onChange={(e) => setDeliveryDate(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Scope Description */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Escopo dos Serviços & Entregáveis (Cláusula 2ª)</label>
                  <textarea
                    rows={3}
                    value={projectScope}
                    onChange={(e) => setProjectScope(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Payment Terms */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Condições de Pagamento (Cláusula 3ª)</label>
                  <input
                    type="text"
                    value={paymentTerms}
                    onChange={(e) => setPaymentTerms(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* IP Clause */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Cláusula de Direitos Autorais & Propriedade Intelectual (Cláusula 5ª)</label>
                  <textarea
                    rows={2}
                    value={ipClause}
                    onChange={(e) => setIpClause(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-300 focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {/* Cancellation Clause */}
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[11px] font-mono font-bold text-zinc-400 uppercase">Cláusula de Cancelamento & Retenção de Sinal</label>
                  <textarea
                    rows={2}
                    value={cancelClause}
                    onChange={(e) => setCancelClause(e.target.value)}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-300 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-full sm:w-auto rounded-xl border border-zinc-800 bg-zinc-950 px-5 py-2.5 font-sans text-xs font-semibold text-zinc-400 hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="w-full sm:w-auto rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 px-6 py-2.5 font-sans text-xs font-black text-zinc-950 shadow-lg shadow-amber-500/20 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <FileCheck className="h-4 w-4 stroke-[3]" />
                  <span>{editingContract ? "Guardar Alterações" : "Gerar e Gravar Contrato"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIVE PDF PREVIEW MODAL */}
      {previewContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 p-4 sm:p-6 backdrop-blur-md animate-fade-in">
          <div className="relative z-10 w-full max-w-4xl h-[90vh] overflow-hidden rounded-2xl border border-amber-500/40 bg-zinc-900 p-6 shadow-2xl flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-amber-500" />
                <h3 className="font-sans text-base font-black text-white">
                  Pré-visualização do Contrato {previewContract.contractNumber}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => exportContractPDF(previewContract)}
                  className="rounded-xl bg-amber-500 text-zinc-950 font-bold px-3 py-1.5 text-xs flex items-center gap-1.5 hover:bg-amber-400 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Baixar PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewContract(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 my-4 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950">
              <iframe
                src={generateContractPDFDataUri(previewContract)}
                className="w-full h-full"
                title={`Contrato ${previewContract.contractNumber}`}
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setPreviewContract(null)}
                className="rounded-xl bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-xs font-bold text-zinc-300 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
