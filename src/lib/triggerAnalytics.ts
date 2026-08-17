import { RegistrationTriggerStat, RegistrationTriggerHistoryItem } from "../types";

export const SECTION_METADATA: Record<
  string,
  { name: string; category: RegistrationTriggerStat["category"] }
> = {
  "#portfolio": {
    name: "Portfólio de Trabalhos (Galeria Criativa)",
    category: "portfolio",
  },
  portfolio: {
    name: "Portfólio de Trabalhos (Galeria Criativa)",
    category: "portfolio",
  },
  "#servicos": {
    name: "Serviços & Soluções de Design",
    category: "services",
  },
  servicos: {
    name: "Serviços & Soluções de Design",
    category: "services",
  },
  "#orcamento": {
    name: "Simulador de Orçamento Interativo",
    category: "quote",
  },
  orcamento: {
    name: "Simulador de Orçamento Interativo",
    category: "quote",
  },
  standalone_quote: {
    name: "Página Dedicada de Orçamento (/orcamento)",
    category: "quote",
  },
  quote_cta: {
    name: "Botão CTA 'Pedir Orçamento'",
    category: "quote",
  },
  hero_cta: {
    name: "Hero Header (Botões Principais)",
    category: "navigation",
  },
  header_quote_btn: {
    name: "Cabeçalho / Botão de Orçamento Rápido",
    category: "navigation",
  },
  budget_status: {
    name: "Consulta de Estado de Pedido",
    category: "quote",
  },
  "#contacto": {
    name: "Formulário de Contacto & Mensagem",
    category: "contact",
  },
  contacto: {
    name: "Formulário de Contacto & Mensagem",
    category: "contact",
  },
  contact_form: {
    name: "Tentativa de Submissão de Contacto",
    category: "contact",
  },
  "#comentarios": {
    name: "Secção de Avaliações & Comentários",
    category: "interaction",
  },
  comentarios: {
    name: "Secção de Avaliações & Comentários",
    category: "interaction",
  },
  "#faqs": {
    name: "Perguntas Frequentes (FAQs)",
    category: "interaction",
  },
  faqs: {
    name: "Perguntas Frequentes (FAQs)",
    category: "interaction",
  },
  "#pagamento": {
    name: "Dados de Pagamento / Coordenadas IBAN",
    category: "quote",
  },
  pagamento: {
    name: "Dados de Pagamento / Coordenadas IBAN",
    category: "quote",
  },
  "#footer-contact-bar": {
    name: "Barra de Contacto Rápido no Rodapé",
    category: "contact",
  },
  "footer-contact-bar": {
    name: "Barra de Contacto Rápido no Rodapé",
    category: "contact",
  },
  "#lns-end-of-tour-sentinel": {
    name: "Conclusão da Exploração Completa",
    category: "navigation",
  },
  "lns-end-of-tour-sentinel": {
    name: "Conclusão da Exploração Completa",
    category: "navigation",
  },
  scroll_depth: {
    name: "Navegação Profunda / Scroll da Página",
    category: "navigation",
  },
  exploration_timer: {
    name: "Tempo Ativo de Exploração (5 Segundos)",
    category: "navigation",
  },
};

const STATS_STORAGE_KEY = "lns_registration_trigger_stats";
const HISTORY_STORAGE_KEY = "lns_registration_trigger_history";

export function normalizeSection(rawSectionId: string): {
  id: string;
  name: string;
  category: RegistrationTriggerStat["category"];
} {
  const cleanId = (rawSectionId || "exploration_timer").trim();
  if (SECTION_METADATA[cleanId]) {
    return {
      id: cleanId,
      name: SECTION_METADATA[cleanId].name,
      category: SECTION_METADATA[cleanId].category,
    };
  }

  // Fallback for custom or unidentified elements
  const formattedName = cleanId
    .replace(/^[#.]/, "")
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    id: cleanId,
    name: `Secção (${formattedName})`,
    category: "other",
  };
}

/**
 * Hidden tracker function to record when and where the registration prompt was triggered.
 */
export function recordRegistrationTrigger(
  rawSectionId: string,
  reason: string = "finished_tour"
): void {
  try {
    if (typeof window === "undefined") return;

    const { id, name, category } = normalizeSection(rawSectionId);
    const nowIso = new Date().toISOString();

    // 1. Read existing stats
    let stats: Record<string, RegistrationTriggerStat> = {};
    const rawStats = localStorage.getItem(STATS_STORAGE_KEY);
    if (rawStats) {
      try {
        stats = JSON.parse(rawStats);
      } catch {
        stats = {};
      }
    }

    if (!stats[id]) {
      stats[id] = {
        sectionId: id,
        sectionName: name,
        count: 1,
        lastTriggered: nowIso,
        category,
      };
    } else {
      stats[id].count = (stats[id].count || 0) + 1;
      stats[id].lastTriggered = nowIso;
      stats[id].sectionName = name;
      stats[id].category = category;
    }

    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));

    // 2. Record to history log (last 50 triggers)
    let history: RegistrationTriggerHistoryItem[] = [];
    const rawHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (rawHistory) {
      try {
        history = JSON.parse(rawHistory);
      } catch {
        history = [];
      }
    }

    const newHistoryItem: RegistrationTriggerHistoryItem = {
      id: `trig_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sectionId: id,
      sectionName: name,
      reason,
      timestamp: nowIso,
    };

    history.unshift(newHistoryItem);
    if (history.length > 50) {
      history = history.slice(0, 50);
    }

    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));

    // 3. Dispatch real-time update event
    window.dispatchEvent(
      new CustomEvent("lns_registration_trigger_updated", {
        detail: {
          sectionId: id,
          sectionName: name,
          reason,
          stats,
        },
      })
    );
  } catch (err) {
    console.error("Failed to record trigger stat:", err);
  }
}

/**
 * Retrieves sorted trigger stats with percentages.
 */
export function getRegistrationTriggerStats(): RegistrationTriggerStat[] {
  try {
    if (typeof window === "undefined") return [];

    let stats: Record<string, RegistrationTriggerStat> = {};
    const rawStats = localStorage.getItem(STATS_STORAGE_KEY);
    if (rawStats) {
      try {
        stats = JSON.parse(rawStats);
      } catch {
        stats = {};
      }
    }

    const items = Object.values(stats);
    const totalTriggers = items.reduce((sum, item) => sum + (item.count || 0), 0);

    const enriched = items.map((item) => ({
      ...item,
      percentage: totalTriggers > 0 ? Number(((item.count / totalTriggers) * 100).toFixed(1)) : 0,
    }));

    return enriched.sort((a, b) => b.count - a.count);
  } catch {
    return [];
  }
}

/**
 * Retrieves recent trigger history log.
 */
export function getRegistrationTriggerHistory(): RegistrationTriggerHistoryItem[] {
  try {
    if (typeof window === "undefined") return [];
    const rawHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!rawHistory) return [];
    return JSON.parse(rawHistory);
  } catch {
    return [];
  }
}

/**
 * Resets trigger statistics.
 */
export function resetRegistrationTriggerStats(): void {
  try {
    localStorage.removeItem(STATS_STORAGE_KEY);
    localStorage.removeItem(HISTORY_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent("lns_registration_trigger_updated"));
  } catch {}
}

/**
 * Seeds initial demo stats if none exist so the AdminPanel has rich visual insights on day 1.
 */
export function seedSampleTriggerDataIfEmpty(): void {
  try {
    if (typeof window === "undefined") return;
    const existing = localStorage.getItem(STATS_STORAGE_KEY);
    if (!existing || existing === "{}" || existing === "[]") {
      const sampleStats: Record<string, RegistrationTriggerStat> = {
        "#portfolio": {
          sectionId: "#portfolio",
          sectionName: "Portfólio de Trabalhos (Galeria Criativa)",
          count: 38,
          lastTriggered: new Date(Date.now() - 1000 * 60 * 12).toISOString(),
          category: "portfolio",
        },
        "#servicos": {
          sectionId: "#servicos",
          sectionName: "Serviços & Soluções de Design",
          count: 26,
          lastTriggered: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
          category: "services",
        },
        "#orcamento": {
          sectionId: "#orcamento",
          sectionName: "Simulador de Orçamento Interativo",
          count: 21,
          lastTriggered: new Date(Date.now() - 1000 * 60 * 55).toISOString(),
          category: "quote",
        },
        scroll_depth: {
          sectionId: "scroll_depth",
          sectionName: "Navegação Profunda / Scroll da Página",
          count: 18,
          lastTriggered: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
          category: "navigation",
        },
        exploration_timer: {
          sectionId: "exploration_timer",
          sectionName: "Tempo Ativo de Exploração (5 Segundos)",
          count: 14,
          lastTriggered: new Date(Date.now() - 1000 * 60 * 140).toISOString(),
          category: "navigation",
        },
        "#contacto": {
          sectionId: "#contacto",
          sectionName: "Formulário de Contacto & Mensagem",
          count: 9,
          lastTriggered: new Date(Date.now() - 1000 * 60 * 200).toISOString(),
          category: "contact",
        },
        "#faqs": {
          sectionId: "#faqs",
          sectionName: "Perguntas Frequentes (FAQs)",
          count: 5,
          lastTriggered: new Date(Date.now() - 1000 * 60 * 320).toISOString(),
          category: "interaction",
        },
      };
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(sampleStats));
    }
  } catch {}
}
