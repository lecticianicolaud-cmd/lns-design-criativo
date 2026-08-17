export interface PortfolioItem {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  description: string;
  selected: boolean;
  date: string;
  tags?: string[];
  // Case Study Enrichment
  clientName?: string;
  serviceScope?: string;
  challenge?: string;
  solution?: string;
  result?: string;
}

export interface AboutMe {
  id: string;
  name: string;
  bio: string;
  title: string;
  avatarUrl: string;
  location?: string;
  instagramUrl?: string;
  phone?: string;
  email?: string;
  experienceYears?: number;
  completedProjectsCount?: number;
  satisfiedClientsCount?: number;
  missionStatement?: string;
  skills?: string[];
  education?: string;
}

export interface FAQItem {
  id: number;
  question: string;
  answer: string;
  category: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  description: string;
  iconName?: string;
  benefits: string[];
}

export interface CreativeDeliverable {
  id: string;
  title: string;
  fileUrl: string;
  fileType: 'PNG' | 'SVG' | 'PDF' | 'AI/ZIP' | 'JPG' | 'PSD';
  fileSize?: string;
  description?: string;
  uploadedAt: string;
  downloadCount?: number;
}

export interface StatusLogEntry {
  id: string;
  status: string;
  updatedAt: string;
  updatedBy: string;
  note?: string;
  previousStatus?: string;
}

export interface BudgetRequest {
  id: string;
  name: string;
  projectType: string;
  budget: number;
  contactType: string;
  contactVal: string;
  description: string;
  date: string;
  budgetNumber: string;
  status: 'Pendente' | 'Em Análise' | 'Em Design' | 'Aguardando Aprovação' | 'Aprovado' | 'Rejeitado' | 'Enviado' | 'Concluído' | 'Finalizado' | string;
  statusHistory?: StatusLogEntry[];
  userId?: string;
  lastStatusUpdate?: string;
  needsInvoice?: boolean;
  nif?: string;
  razaoSocial?: string;
  enderecoFiscal?: string;
  paymentStatus?: 'Pendente' | 'Pago' | 'Atrasado';
  paymentMethod?: 'Transferência Bancária' | 'Multicaixa Express';
  preferredStartDate?: string;
  reminderScheduled?: boolean;
  reminderDaysBefore?: number;
  reminderDate?: string;
  progressPercent?: number;
  deliverables?: CreativeDeliverable[];
  // Parceria com Gráfica — Impressão de Material Gráfico Físico
  hasPhysicalPrinting?: boolean;
  printingMaterialType?: string;
  printingQuantity?: number;
  printingCost?: number; // Custo de impressão de 500 a 1.000.000 Kz
  printingNotes?: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  clientName: string;
  budgetDate: string;
  projectType: string;
  status: 'Pendente' | 'Aprovado' | 'Rejeitado' | 'Enviado' | 'Concluído';
  message: string;
  timestamp: string;
  read: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  timezone?: string;
  uid?: string;
  displayName?: string;
  lastLoginAt?: string;
}

export interface CommentItem {
  id: string;
  name: string;
  projectType: string;
  rating: number; // 1 to 5
  content: string;
  date: string;
  avatarUrl?: string;
  likes?: number;
  verifiedClient?: boolean;
}

export interface AgendaEvent {
  id: string;
  title: string;
  clientName?: string;
  date: string; // YYYY-MM-DD
  time?: string; // e.g. "09:30"
  type: 'Início de Projeto' | 'Prazo de Entrega' | 'Reunião' | 'Outro';
  status: 'Pendente' | 'Em Andamento' | 'Concluído' | 'Cancelado';
  progress?: number; // 0 to 100 %
  notes?: string;
  budgetId?: string;
  color?: 'amber' | 'emerald' | 'sky' | 'rose' | 'purple';
  createdAt?: string;
}

export interface ActivityLogItem {
  id: string;
  type: 'client_login' | 'budget_submission' | 'status_change' | 'client_register' | 'security';
  title: string;
  description: string;
  timestamp: string;
  userName?: string;
}

export interface DigitalContract {
  id: string;
  contractNumber: string; // e.g. "LNS-CTR-2026-001"
  clientName: string;
  clientNif?: string;
  clientAddress?: string;
  clientPhone?: string;
  clientEmail?: string;
  designerName: string; // "Lectícia Nicolaud da Silva — LNS Creative Design"
  designerNif?: string;
  projectType: string;
  projectScope: string;
  totalValue: number; // Kz
  downPaymentPercent: number; // e.g. 50
  paymentTerms: string;
  startDate: string;
  deliveryDate: string;
  revisionLimit: number;
  clauses: {
    intellectualProperty: string;
    cancellationPolicy: string;
    confidentiality: string;
    generalTerms: string;
  };
  designerSigned: boolean;
  designerSignedAt?: string;
  clientSigned: boolean;
  clientSignedAt?: string;
  clientSignatureData?: string;
  status: 'Rascunho' | 'Enviado' | 'Assinado' | 'Cancelado';
  createdAt: string;
  budgetId?: string;
}

export interface RegistrationTriggerStat {
  sectionId: string;
  sectionName: string;
  count: number;
  lastTriggered: string;
  category: 'portfolio' | 'services' | 'quote' | 'contact' | 'interaction' | 'navigation' | 'other';
  percentage?: number;
}

export interface RegistrationTriggerHistoryItem {
  id: string;
  sectionId: string;
  sectionName: string;
  reason: string;
  timestamp: string;
}




