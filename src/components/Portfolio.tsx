import React from "react";
import { PortfolioItem } from "../types";
import { 
  Search, 
  Eye, 
  Sparkles, 
  MessageSquare, 
  Tag, 
  Calendar, 
  X, 
  FileDown, 
  CreditCard,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  Share2,
  Check,
  Compass,
  ArrowRight
} from "lucide-react";
import { useLanguageTheme } from "../context/LanguageThemeContext";
import { useToast } from "../context/ToastContext";
import { motion, AnimatePresence } from "motion/react";
import { jsPDF } from "jspdf";

const pdfTranslations = {
  pt: {
    title: "LECTÍCIA NICOLAU",
    subtitle: "Design Gráfico & Direção de Arte",
    catalogTitle: "CATÁLOGO DE PROJETOS",
    generatedOn: "Gerado em",
    categoryLabel: "Categoria",
    dateLabel: "Data",
    tagsLabel: "Etiquetas",
    viewOnWebsite: "Visualizar no site",
    portfolioWebsite: "Website: https://lecticianicolaud.design",
    footerText: "Lectícia Nicolau | Portfólio Digital de Design Gráfico",
    page: "Página",
    contactText: "Contacto: +244 945 915 082 | contacto@exemplo.com",
    noImageText: "Imagem do projeto disponível online no site",
    preparing: "A preparar PDF...",
    downloadBtn: "Descarregar PDF"
  },
  en: {
    title: "LECTÍCIA NICOLAU",
    subtitle: "Graphic Design & Art Direction",
    catalogTitle: "PROJECT CATALOG",
    generatedOn: "Generated on",
    categoryLabel: "Category",
    dateLabel: "Date",
    tagsLabel: "Tags",
    viewOnWebsite: "View on website",
    portfolioWebsite: "Website: https://lecticianicolaud.design",
    footerText: "Lectícia Nicolau | Graphic Design Digital Portfolio",
    page: "Page",
    contactText: "Contact: +244 945 915 082 | contacto@exemplo.com",
    noImageText: "Project image available online on website",
    preparing: "Preparing PDF...",
    downloadBtn: "Download PDF"
  },
  es: {
    title: "LECTÍCIA NICOLAU",
    subtitle: "Diseño Gráfico y Dirección de Arte",
    catalogTitle: "CATÁLOGO DE PROYECTOS",
    generatedOn: "Generado el",
    categoryLabel: "Categoría",
    dateLabel: "Fecha",
    tagsLabel: "Etiquetas",
    viewOnWebsite: "Ver en el sitio web",
    portfolioWebsite: "Sitio web: https://lecticianicolaud.design",
    footerText: "Lectícia Nicolau | Portafolio Digital de Diseño Gráfico",
    page: "Página",
    contactText: "Contacto: +244 945 915 082 | contacto@exemplo.com",
    noImageText: "Imagen del proyecto disponible online",
    preparing: "Preparando PDF...",
    downloadBtn: "Descargar PDF"
  }
};

interface PortfolioProps {
  items: PortfolioItem[];
  isLoading?: boolean;
  onNavigate?: (page: "home" | "cliente" | "admin" | "orcamento", targetSection?: string) => void;
}

export default function Portfolio({ items, isLoading, onNavigate }: PortfolioProps) {
  const { language, t } = useLanguageTheme();
  const { showToast } = useToast();
  const [selectedCategory, setSelectedCategory] = React.useState("Todos");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [selectedItem, setSelectedItem] = React.useState<PortfolioItem | null>(null);
  const [zoomLevel, setZoomLevel] = React.useState<number>(1);
  const [isFullscreenImage, setIsFullscreenImage] = React.useState<boolean>(false);
  const [hasCopiedLink, setHasCopiedLink] = React.useState<boolean>(false);

  // Lock background scroll when modal is open
  React.useEffect(() => {
    if (selectedItem) {
      document.body.style.overflow = "hidden";
      setZoomLevel(1);
    } else {
      document.body.style.overflow = "";
      setIsFullscreenImage(false);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [selectedItem]);

  // Translate category name dynamically
  const getTranslatedCategoryName = (cat: string) => {
    if (cat === "Todos") return t.portfolioCategoryAll;
    if (cat === "Logotipos" || cat === "Logotipo" || cat === "Criação de Logotipos") return language === "en" ? "Logos" : language === "es" ? "Logotipos" : "Criação de Logotipos";
    if (cat === "Identidade Visual") return language === "en" ? "Visual Identity" : language === "es" ? "Identidad Visual" : "Identidade Visual";
    if (cat === "Redes Sociais" || cat === "Design para Redes Sociais") return language === "en" ? "Social Media" : language === "es" ? "Redes Sociales" : "Design para Redes Sociais";
    if (cat === "Flyers" || cat === "Flyers e Panfletos") return language === "en" ? "Flyers & Leaflets" : language === "es" ? "Folletos y Flyers" : "Flyers e Panfletos";
    if (cat === "Cartazes" || cat === "Cartazes e Posters") return language === "en" ? "Posters & Signs" : language === "es" ? "Carteles y Pósters" : "Cartazes e Posters";
    if (cat === "Cartões de Visita" || cat === "Cartões") return language === "en" ? "Business Cards" : language === "es" ? "Tarjetas de Visita" : "Cartões de Visita";
    if (cat === "Banners" || cat === "Banners Digitais e Físicos") return language === "en" ? "Banners" : language === "es" ? "Banners" : "Banners";
    if (cat === "Branding") return "Branding";
    if (cat === "UI/UX") return "UI/UX";
    if (cat === "Illustration") return language === "en" ? "Illustration" : language === "es" ? "Ilustración" : "Ilustração";
    if (cat === "Web Design") return "Web Design";
    return cat;
  };

  // Helper to check if item belongs to a filter category
  const itemMatchesFilter = (item: PortfolioItem, filterCat: string): boolean => {
    if (filterCat === "Todos") return true;
    
    const catLower = item.category.toLowerCase().trim();
    const filterLower = filterCat.toLowerCase().trim();
    
    // Direct match (case insensitive)
    if (catLower === filterLower) return true;
    
    // Tag match
    if (item.tags && item.tags.some(tag => tag.toLowerCase().trim() === filterLower)) {
      return true;
    }
    
    // Semantic mappings for Portuguese categories
    if (filterLower === "branding") {
      return catLower === "identidade visual" || 
             catLower === "criação de logotipos" || 
             catLower === "logotipos" || 
             catLower === "logotipo" ||
             catLower === "cartões de visita" ||
             catLower === "branding";
    }
    
    if (filterLower === "ui/ux") {
      return catLower === "redes sociais" || 
             catLower === "design para redes sociais" ||
             catLower === "templates" || 
             catLower === "design de templates" ||
             catLower === "ui/ux";
    }
    
    if (filterLower === "illustration") {
      return catLower === "cartazes" || 
             catLower === "convites" || 
             catLower === "flyers" || 
             catLower === "illustration" ||
             catLower === "ilustração";
    }
    
    if (filterLower === "web design") {
      return catLower === "banners" || 
             catLower === "web design";
    }
    
    return false;
  };

  // Categories preset for filtering with dynamic extraction from portfolio items
  const availableCategories = React.useMemo(() => {
    const defaultCategories = ["Todos", "Logotipos", "Identidade Visual", "Redes Sociais", "Flyers", "Banners", "Branding", "UI/UX", "Illustration", "Web Design"];
    const itemCategories = new Set<string>();
    
    items.forEach(item => {
      if (item.selected && item.category) {
        itemCategories.add(item.category.trim());
      }
    });

    const categoryList = ["Todos"];
    itemCategories.forEach(cat => {
      if (!categoryList.includes(cat)) {
        categoryList.push(cat);
      }
    });

    defaultCategories.forEach(cat => {
      if (!categoryList.includes(cat)) {
        categoryList.push(cat);
      }
    });

    return categoryList;
  }, [items]);

  // Extract popular/frequent tags across published projects
  const popularTags = React.useMemo(() => {
    const tagCounts: Record<string, number> = {};
    items.forEach(item => {
      if (item.selected && item.tags && Array.isArray(item.tags)) {
        item.tags.forEach(t => {
          const cleaned = t.trim();
          if (cleaned) {
            tagCounts[cleaned] = (tagCounts[cleaned] || 0) + 1;
          }
        });
      }
    });
    return Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([tag]) => tag)
      .slice(0, 14);
  }, [items]);

  // Filter items: only show items that are 'selected' (published) and match filters
  const filteredItems = React.useMemo(() => {
    return items.filter(item => {
      if (!item.selected) return false;
      
      const matchesCategory = itemMatchesFilter(item, selectedCategory);
      const query = searchQuery.toLowerCase().trim();
      if (!query) return matchesCategory;
      
      const translatedCategory = getTranslatedCategoryName(item.category).toLowerCase();
      const matchesSearch = item.title.toLowerCase().includes(query) || 
                            item.description.toLowerCase().includes(query) ||
                            item.category.toLowerCase().includes(query) ||
                            translatedCategory.includes(query) ||
                            (item.tags && item.tags.some(tag => tag.toLowerCase().includes(query)));
                            
      return matchesCategory && matchesSearch;
    });
  }, [items, selectedCategory, searchQuery, language]);

  // Deep linking: detect #projeto-[id] or #portfolio-[id] in URL hash
  React.useEffect(() => {
    const handleHashRoute = () => {
      const hash = window.location.hash.toLowerCase();
      if (hash.startsWith("#projeto-") || hash.startsWith("#portfolio-")) {
        const projId = hash.replace("#projeto-", "").replace("#portfolio-", "");
        const found = items.find(i => String(i.id).toLowerCase() === projId || i.id === projId);
        if (found) {
          setSelectedItem(found);
        }
      }
    };

    handleHashRoute();
    window.addEventListener("hashchange", handleHashRoute);
    return () => window.removeEventListener("hashchange", handleHashRoute);
  }, [items]);

  const handleSelectItem = (item: PortfolioItem) => {
    setSelectedItem(item);
    try {
      window.history.replaceState(null, "", `#projeto-${item.id}`);
    } catch {}
  };

  const handleCloseModal = () => {
    setSelectedItem(null);
    try {
      window.history.replaceState(null, "", `#portfolio`);
    } catch {}
  };

  // Switch between projects (Next / Previous)
  const currentProjectIndex = React.useMemo(() => {
    if (!selectedItem) return -1;
    return filteredItems.findIndex(i => i.id === selectedItem.id);
  }, [selectedItem, filteredItems]);

  const handleNextProject = () => {
    if (filteredItems.length === 0) return;
    const nextIndex = (currentProjectIndex + 1) % filteredItems.length;
    handleSelectItem(filteredItems[nextIndex]);
  };

  const handlePrevProject = () => {
    if (filteredItems.length === 0) return;
    const prevIndex = (currentProjectIndex - 1 + filteredItems.length) % filteredItems.length;
    handleSelectItem(filteredItems[prevIndex]);
  };

  // Keyboard navigation for inspector
  React.useEffect(() => {
    if (!selectedItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleCloseModal();
      } else if (e.key === "ArrowRight") {
        handleNextProject();
      } else if (e.key === "ArrowLeft") {
        handlePrevProject();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedItem, currentProjectIndex, filteredItems]);

  // Copy direct project link
  const handleCopyProjectLink = () => {
    if (!selectedItem) return;
    const url = `${window.location.origin}${window.location.pathname}#projeto-${selectedItem.id}`;
    navigator.clipboard.writeText(url);
    setHasCopiedLink(true);
    showToast(
      language === "en" ? "Direct project link copied!" : language === "es" ? "¡Enlace directo copiado!" : "Link direto do projeto copiado!",
      "success"
    );
    setTimeout(() => setHasCopiedLink(false), 2500);
  };

  const [isGeneratingPdf, setIsGeneratingPdf] = React.useState(false);

  const getBase64ImageFromUrl = async (url: string): Promise<string | null> => {
    try {
      return new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = "Anonymous";
        img.src = url;
        img.onload = () => {
          try {
            const canvas = document.createElement("canvas");
            canvas.width = img.naturalWidth || img.width;
            canvas.height = img.naturalHeight || img.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) {
              resolve(null);
              return;
            }
            ctx.drawImage(img, 0, 0);
            const dataURL = canvas.toDataURL("image/jpeg", 0.7);
            resolve(dataURL);
          } catch (e) {
            console.error("Canvas draw error: ", e);
            resolve(null);
          }
        };
        img.onerror = () => {
          resolve(null);
        };
      });
    } catch (error) {
      console.error("Image loading error: ", error);
      return null;
    }
  };

  const handleDownloadPDF = async () => {
    setIsGeneratingPdf(true);
    showToast(
      language === "en" ? "Preparing PDF catalog..." : language === "es" ? "Preparando el catálogo en PDF..." : "A preparar catálogo em PDF...",
      "info",
      2500
    );
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const langKey = (language === "en" || language === "es" ? language : "pt") as "pt" | "en" | "es";
      const texts = pdfTranslations[langKey];

      // Draw Cover Page / Header
      const drawHeader = (pageNum: number) => {
        doc.setFillColor(245, 158, 11);
        doc.rect(0, 0, 210, 8, "F");

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(22);
        doc.setTextColor(24, 24, 27);
        doc.text(texts.title, 15, 25);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(113, 113, 122);
        doc.text(texts.subtitle, 15, 31);

        doc.setFontSize(8);
        doc.setTextColor(82, 82, 91);
        doc.text(texts.contactText, 15, 36);

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(12);
        doc.setTextColor(245, 158, 11);
        doc.text(`${texts.catalogTitle} — ${getTranslatedCategoryName(selectedCategory).toUpperCase()}`, 15, 43);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(161, 161, 170);
        doc.text(`${texts.generatedOn} ${new Date().toLocaleDateString()}`, 15, 48);

        doc.setDrawColor(228, 228, 231);
        doc.setLineWidth(0.5);
        doc.line(15, 51, 195, 51);
      };

      const drawFooter = (pageNum: number, totalPages: number) => {
        doc.setDrawColor(228, 228, 231);
        doc.setLineWidth(0.5);
        doc.line(15, 280, 195, 280);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(113, 113, 122);
        doc.text(texts.footerText, 15, 286);
        doc.text(texts.portfolioWebsite, 15, 290);
        doc.text(`${texts.page} ${pageNum} de ${totalPages}`, 195, 286, { align: "right" });
      };

      drawHeader(1);
      let y = 57;

      for (let i = 0; i < filteredItems.length; i++) {
        const item = filteredItems[i];

        if (y > 220) {
          doc.addPage();
          drawHeader(doc.getNumberOfPages());
          y = 57;
        }

        const itemYStart = y;

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(13);
        doc.setTextColor(24, 24, 27);
        doc.text(`${i + 1}. ${item.title}`, 15, y);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(9);
        doc.setTextColor(113, 113, 122);
        const translatedCat = getTranslatedCategoryName(item.category);
        doc.text(`${texts.categoryLabel}: ${translatedCat}   |   ${texts.dateLabel}: ${item.date}`, 15, y + 5);

        doc.setFont("Helvetica", "normal");
        doc.setFontSize(10);
        doc.setTextColor(63, 63, 70);
        
        const textWidth = 115; 
        const descLines = doc.splitTextToSize(item.description, textWidth);
        doc.text(descLines, 15, y + 11);

        const descHeight = descLines.length * 4.5;

        const tagsY = y + 13 + descHeight;
        if (item.tags && item.tags.length > 0) {
          doc.setFont("Helvetica", "bold");
          doc.setFontSize(8);
          doc.setTextColor(161, 161, 170);
          doc.text(`${texts.tagsLabel.toUpperCase()}: ${item.tags.join(" • ")}`, 15, tagsY);
        }

        const imgX = 140;
        const imgY = itemYStart - 2;
        const imgW = 55;
        const imgH = 38;

        doc.setFillColor(250, 250, 250);
        doc.setDrawColor(228, 228, 231);
        doc.setLineWidth(0.3);
        doc.roundedRect(imgX, imgY, imgW, imgH, 2, 2, "FD");

        let imageLoaded = false;
        if (item.imageUrl) {
          const base64Data = await getBase64ImageFromUrl(item.imageUrl);
          if (base64Data) {
            try {
              doc.addImage(base64Data, "JPEG", imgX + 1, imgY + 1, imgW - 2, imgH - 2);
              imageLoaded = true;
            } catch (err) {
              console.error("Failed to add image to PDF", err);
            }
          }
        }

        if (!imageLoaded) {
          doc.setFillColor(244, 244, 245);
          doc.rect(imgX + 1, imgY + 1, imgW - 2, imgH - 2, "F");

          doc.setFont("Helvetica", "normal");
          doc.setFontSize(7);
          doc.setTextColor(161, 161, 170);
          
          const placeholderLines = doc.splitTextToSize(texts.noImageText, imgW - 6);
          doc.text(placeholderLines, imgX + imgW / 2, imgY + 15, { align: "center" });

          doc.setFillColor(245, 158, 11);
          doc.circle(imgX + imgW / 2, imgY + 28, 2, "F");
        }

        y = Math.max(tagsY + 10, imgY + imgH + 8);
        
        if (i < filteredItems.length - 1) {
          doc.setDrawColor(244, 244, 245);
          doc.setLineWidth(0.5);
          doc.line(15, y - 4, 195, y - 4);
        }
      }

      const totalPages = doc.getNumberOfPages();
      for (let p = 1; p <= totalPages; p++) {
        doc.setPage(p);
        drawFooter(p, totalPages);
      }

      const filename = `portfolio_lecticia_nicolaud_${selectedCategory.toLowerCase().replace(/[^a-z0-9]/g, "_")}.pdf`;
      doc.save(filename);
      showToast(
        language === "en" ? "PDF Catalog downloaded successfully!" : language === "es" ? "¡Catálogo PDF descargado con éxito!" : "Catálogo PDF descarregado com sucesso!",
        "success"
      );
    } catch (e) {
      console.error("Error generating PDF:", e);
      showToast(
        language === "en" ? "Error preparing PDF" : language === "es" ? "Error al preparar el PDF" : "Erro ao preparar PDF",
        "error"
      );
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleInquireAboutProject = (projectTitle: string) => {
    handleCloseModal();
    
    // Prefill project data into budget system
    window.dispatchEvent(new CustomEvent("lns_prefill_quote", {
      detail: {
        projectType: selectedItem?.category || "Identidade Visual",
        description: `Gostaria de solicitar um orçamento para um projeto de design semelhante ao item do portfólio: "${projectTitle}".`,
        contactType: "WhatsApp"
      }
    }));

    if (onNavigate) {
      onNavigate("orcamento");
    } else {
      window.location.hash = "orcamento";
    }

    showToast(
      language === "en"
        ? `Directly opening Quote Page for project: "${projectTitle}"`
        : language === "es"
        ? `Abriendo directamente la Página de Presupuesto para: "${projectTitle}"`
        : `A abrir diretamente a Página de Orçamento para o projeto: "${projectTitle}"`,
      "info",
      3000
    );
  };

  const handleGoToPaymentMethods = () => {
    handleCloseModal();
    if (onNavigate) {
      onNavigate("home", "#pagamento");
    } else {
      const el = document.getElementById("pagamento");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const currentLangKey = (language === "en" || language === "es" ? language : "pt") as "pt" | "en" | "es";
  const pdfTexts = pdfTranslations[currentLangKey];

  return (
    <section id="portfolio" className="border-t border-stone-200 dark:border-zinc-900 bg-stone-50 dark:bg-zinc-950 px-4 py-20 sm:px-6 lg:px-8 transition-colors duration-300 snap-start">
      <motion.div 
        variants={{
          hidden: { opacity: 0 },
          show: {
            opacity: 1,
            transition: {
              staggerChildren: 0.12,
              delayChildren: 0.05
            }
          }
        }}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: "-100px" }}
        className="mx-auto max-w-7xl"
      >
        
        {/* Real Page Detector Bar for Portfolio */}
        <motion.div
          variants={{
            hidden: { opacity: 0, y: 15 },
            show: { opacity: 1, y: 0, transition: { duration: 0.4 } }
          }}
          className="mb-8 flex items-center justify-between border-b border-stone-200 dark:border-zinc-800/80 pb-4"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] text-amber-600 dark:text-amber-400 font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 shadow-xs">
              <Compass className="h-3 w-3 animate-spin" style={{ animationDuration: '6s' }} />
              {language === "en" ? "PAGE DETECTOR" : "DETETOR DE PÁGINA"}
            </span>
            <span className="text-stone-400 dark:text-zinc-600">/</span>
            <span className="font-sans text-xs font-bold text-stone-900 dark:text-white">
              {language === "en" ? "Portfolio Showcase" : "Galeria do Portfólio"}
            </span>
            <span className="text-stone-400 dark:text-zinc-600">/</span>
            <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
              {getTranslatedCategoryName(selectedCategory)} ({filteredItems.length} {language === "en" ? "items" : "itens"})
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-2">
            <span className="font-mono text-[10px] text-stone-500 dark:text-zinc-500">
              {items.filter(i => i.selected).length} {language === "en" ? "published works" : "obras publicadas"}
            </span>
          </div>
        </motion.div>

        {/* Section Heading */}
        <motion.div 
          variants={{
            hidden: { opacity: 0, y: 25 },
            show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } }
          }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6"
        >
          <div>
            <span className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-amber-600 dark:text-amber-500">
              {language === "en" ? "High Quality Portfolio" : language === "es" ? "Portafolio de Alta Calidad" : "Portfólio de Alta Qualidade"}
            </span>
            <h2 className="mt-2 font-sans text-3xl font-extrabold tracking-tight text-stone-900 dark:text-white sm:text-4xl md:text-5xl">
              {t.portfolioTitle}
            </h2>
            <p className="mt-3 max-w-2xl font-sans text-sm sm:text-base text-stone-600 dark:text-zinc-400 font-medium">
              {t.portfolioSubtitle}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto shrink-0">
            {/* Download PDF Button */}
            <button
              onClick={handleDownloadPDF}
              disabled={isGeneratingPdf}
              className="flex items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 px-5 py-3 font-sans text-xs font-bold transition-all shrink-0 cursor-pointer disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none"
            >
              {isGeneratingPdf ? (
                <>
                  <div className="h-3 w-3 animate-spin rounded-full border border-amber-600 border-t-transparent" />
                  <span>{pdfTexts.preparing}</span>
                </>
              ) : (
                <>
                  <FileDown className="h-4 w-4" />
                  <span>{pdfTexts.downloadBtn}</span>
                </>
              )}
            </button>

            {/* Search bar */}
            <div className="relative w-full sm:max-w-xs shrink-0">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400 dark:text-zinc-500" />
              <input
                type="text"
                placeholder={t.portfolioSearchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-stone-300 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 py-2.5 pl-10 pr-4 font-sans text-xs text-stone-900 dark:text-zinc-300 placeholder-stone-400 dark:placeholder-zinc-500 outline-none transition-colors focus:border-amber-500 dark:focus:bg-zinc-900 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none"
              />
              {searchQuery && (
                <button 
                  onClick={() => setSearchQuery("")} 
                  className="absolute right-3 top-1/2 -translate-y-1/2 font-sans text-[10px] text-stone-500 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-white focus-visible:text-stone-900 focus-visible:outline-none cursor-pointer"
                >
                  {t.portfolioClear}
                </button>
              )}
            </div>
          </div>
        </motion.div>

        {/* Category Filters row */}
        <motion.div 
          variants={{
            hidden: { opacity: 0, y: 15 },
            show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
          }}
          className="mt-8 flex flex-wrap gap-2 pb-4 border-b border-stone-200 dark:border-zinc-900 overflow-x-auto scrollbar-none"
        >
          {availableCategories.map((category) => (
            <button
              key={category}
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-4 py-1.5 font-sans text-xs font-semibold transition-all shrink-0 cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none ${
                selectedCategory === category
                  ? "bg-amber-500 text-zinc-950 font-bold shadow-md shadow-amber-500/10"
                  : "bg-white dark:bg-zinc-900 text-stone-700 dark:text-zinc-400 border border-stone-200 dark:border-zinc-800 hover:bg-stone-100 dark:hover:bg-zinc-800 hover:text-stone-900 dark:hover:text-white"
              }`}
            >
              {getTranslatedCategoryName(category)}
            </button>
          ))}
        </motion.div>

        {/* Popular Tags Quick Filters */}
        {popularTags.length > 0 && (
          <motion.div
            variants={{
              hidden: { opacity: 0, y: 10 },
              show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
            }}
            className="mt-3 flex items-center gap-2 flex-wrap"
          >
            <span className="flex items-center gap-1 font-mono text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-zinc-500 shrink-0 mr-1">
              <Tag className="h-3 w-3 text-amber-500" />
              {language === "en" ? "Tags:" : language === "es" ? "Etiquetas:" : "Tags:"}
            </span>
            {popularTags.map((tag) => {
              const isActive = searchQuery.toLowerCase().trim() === tag.toLowerCase().trim();
              return (
                <button
                  key={tag}
                  onClick={() => {
                    if (isActive) {
                      setSearchQuery("");
                    } else {
                      setSearchQuery(tag);
                    }
                  }}
                  className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-medium transition-all cursor-pointer flex items-center gap-1 ${
                    isActive
                      ? "bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/50 font-bold"
                      : "bg-stone-200/60 dark:bg-zinc-900/80 text-stone-700 dark:text-zinc-400 border border-stone-300/60 dark:border-zinc-800 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400"
                  }`}
                >
                  #{tag}
                </button>
              );
            })}
          </motion.div>
        )}

        {/* Search Results & Filter Status Bar */}
        {(searchQuery || selectedCategory !== "Todos") && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-2.5 text-xs text-stone-700 dark:text-zinc-300">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {filteredItems.length} {filteredItems.length === 1 
                  ? (language === "en" ? "project found" : language === "es" ? "proyecto encontrado" : "projeto encontrado")
                  : (language === "en" ? "projects found" : language === "es" ? "proyectos encontrados" : "projetos encontrados")}
              </span>
              {selectedCategory !== "Todos" && (
                <span className="rounded bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300 font-bold border border-amber-500/20">
                  {language === "en" ? "Category" : "Categoria"}: {getTranslatedCategoryName(selectedCategory)}
                </span>
              )}
              {searchQuery && (
                <span className="rounded bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] text-amber-700 dark:text-amber-300 font-bold border border-amber-500/20">
                  {language === "en" ? "Search" : "Pesquisa"}: "{searchQuery}"
                </span>
              )}
            </div>
            <button
              onClick={() => {
                setSearchQuery("");
                setSelectedCategory("Todos");
              }}
              className="flex items-center gap-1 font-sans text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer ml-2 shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>{language === "en" ? "Clear Filters" : language === "es" ? "Limpiar Filtros" : "Limpar Filtros"}</span>
            </button>
          </div>
        )}

        {/* Loading state */}
        {isLoading ? (
          <div className="mt-16 text-center py-20 rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/10">
            <p className="font-sans text-stone-500 dark:text-zinc-500 font-medium">Carregando portfólio...</p>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="mt-16 text-center py-20 rounded-2xl border border-dashed border-stone-300 dark:border-zinc-800 bg-white/50 dark:bg-zinc-900/10">
            <Sparkles className="mx-auto h-8 w-8 text-amber-500 dark:text-zinc-600 mb-4" />
            <h3 className="font-sans text-base font-bold text-stone-700 dark:text-zinc-300">
              {t.portfolioEmpty || (language === "en" ? "Portfolio Updating" : language === "es" ? "Portafolio en Actualización" : "Galeria de Projetos em Atualização")}
            </h3>
            <p className="mt-2 font-sans text-xs text-stone-500 dark:text-zinc-400 max-w-md mx-auto">
              {items.length === 0
                ? (language === "en" 
                    ? "New design projects and case studies will be uploaded soon." 
                    : language === "es"
                    ? "Próximamente se publicarán nuevos proyectos y estudios de caso."
                    : "Os novos projetos e estudos de caso originais serão carregados em breve.")
                : (t.portfolioEmptySub || (language === "en" ? "No projects match the selected category." : "Nenhum projeto corresponde à categoria selecionada."))}
            </p>
          </div>
        ) : (
          /* Portfolio Grid with Fade-in Stagger Transition */
          <motion.div 
            variants={{
              hidden: { opacity: 0 },
              show: {
                opacity: 1,
                transition: {
                  staggerChildren: 0.08
                }
              }
            }}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filteredItems.map((item, index) => (
              <motion.article
                key={item.id}
                variants={{
                  hidden: { opacity: 0, y: 32, scale: 0.95 },
                  show: { 
                    opacity: 1, 
                    y: 0, 
                    scale: 1, 
                    transition: { 
                      type: "spring", 
                      stiffness: 100, 
                      damping: 16 
                    } 
                  }
                }}
                whileHover={{ 
                  scale: 1.02, 
                  y: -6,
                  transition: { duration: 0.25, ease: "easeOut" }
                }}
                whileTap={{
                  scale: 0.98,
                  boxShadow: "0 0 25px rgba(245, 158, 11, 0.45)",
                  transition: { duration: 0.1 }
                }}
                onClick={() => handleSelectItem(item)}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectItem(item);
                  }
                }}
                role="button"
                aria-label={`View project: ${item.title}`}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-stone-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900/30 transition-all duration-300 hover:border-amber-500/70 dark:hover:border-amber-500/50 hover:bg-stone-50 dark:hover:bg-zinc-900/60 cursor-pointer shadow-sm hover:shadow-xl hover:shadow-amber-500/10 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-none"
              >
                {/* Image Wrap */}
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100 dark:bg-zinc-950 border-b border-stone-200 dark:border-zinc-900">
                  <motion.img
                    whileHover={{ scale: 1.05 }}
                    src={item.imageUrl}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-center transition-transform duration-500"
                    loading="lazy"
                  />
                  {/* Category overlay & Project sequence index */}
                  <div className="absolute left-3 top-3 flex items-center gap-1.5 z-10">
                    <span className="rounded-md bg-white/95 dark:bg-zinc-950/90 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-amber-700 dark:text-amber-400 uppercase backdrop-blur-sm border border-stone-200 dark:border-zinc-800/80 shadow-sm">
                      {getTranslatedCategoryName(item.category)}
                    </span>
                    <span className="rounded-md bg-zinc-950/80 px-2 py-1 font-mono text-[9px] font-bold text-zinc-300 border border-zinc-800">
                      #{index + 1}
                    </span>
                  </div>
                  
                  {/* Hover visual feedback with Caption */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-zinc-950/80 opacity-0 transition-opacity duration-300 group-hover:opacity-100 p-6 text-center backdrop-blur-[2px]">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-amber-500 text-zinc-950 shadow-lg mb-3">
                      <Eye className="h-6 w-6" />
                    </div>
                    <p className="font-sans font-bold text-white text-lg leading-tight">
                      {item.title}
                    </p>
                    <div className="flex items-center gap-1.5 font-sans text-xs text-amber-400 mt-2 uppercase tracking-wider font-bold">
                      <span>{t.portfolioViewProject}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </div>

                {/* Info block */}
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-sans text-base font-bold tracking-tight text-stone-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-1">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 font-sans text-xs text-stone-600 dark:text-zinc-400 line-clamp-2 leading-relaxed font-medium">
                    {item.description}
                  </p>
                  
                  {/* Mini Case Study Outcome Highlight (Resultado) */}
                  {(item.result || item.challenge) && (
                    <div className="mt-3.5 rounded-xl bg-amber-500/10 dark:bg-amber-500/10 border border-amber-500/30 dark:border-amber-500/25 p-2.5">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                        <span className="font-mono text-[9px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                          {language === "en" ? "Key Result & Outcome" : language === "es" ? "Resultado Clave" : "Resultado em Destaque"}
                        </span>
                      </div>
                      <p className="font-sans text-[11px] text-stone-800 dark:text-zinc-200 font-semibold line-clamp-2 leading-snug">
                        {item.result || item.challenge}
                      </p>
                    </div>
                  )}

                  {/* Tags */}
                  {item.tags && item.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.tags.map((tag) => (
                        <button
                          key={tag}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSearchQuery(tag);
                          }}
                          className="rounded bg-stone-100 dark:bg-zinc-950 hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400 border border-stone-200 dark:border-zinc-850 px-2 py-0.5 font-mono text-[9px] text-stone-600 dark:text-zinc-400 font-medium transition-colors cursor-pointer"
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                  
                  {/* Footer details */}
                  <div className="mt-auto pt-4 flex items-center justify-between text-[10px] font-mono text-stone-500 dark:text-zinc-500 border-t border-stone-200 dark:border-zinc-900">
                    <span className="flex items-center gap-1 font-medium">
                      <Calendar className="h-3 w-3" />
                      {item.date}
                    </span>
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400/80 group-hover:text-amber-600 dark:group-hover:text-amber-400 font-bold uppercase tracking-wider">
                      {t.portfolioViewProject}
                    </span>
                  </div>
                </div>
              </motion.article>
            ))}
          </motion.div>
        )}

      </motion.div>

      {/* Full-Screen Portfolio Inspector with Real Page Detector */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/85 dark:bg-zinc-950/95 p-2 sm:p-6 backdrop-blur-md"
          >
            {/* Backdrop close area */}
            <div className="absolute inset-0" onClick={handleCloseModal} />
            
            <motion.div 
              initial={{ scale: 0.94, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 15 }}
              transition={{ type: "spring", damping: 25, stiffness: 300 }}
              className="relative z-10 w-full max-w-5xl overflow-hidden rounded-3xl border border-stone-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl flex flex-col max-h-[94vh] sm:max-h-[92vh]"
            >
              
              {/* Modal Top Header Bar with Real Page Detector Breadcrumb */}
              <div className="flex items-center justify-between border-b border-stone-200 dark:border-zinc-800 px-3 sm:px-6 py-3 bg-stone-50/90 dark:bg-zinc-950/80 backdrop-blur-sm">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1 font-mono text-[9px] text-amber-600 dark:text-amber-400 font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 shrink-0">
                    <Compass className="h-2.5 w-2.5" />
                    {language === "en" ? "PAGE DETECTOR" : "DETETOR DE PÁGINA"}
                  </span>
                  <span className="text-stone-300 dark:text-zinc-700 hidden sm:inline">/</span>
                  <span className="font-sans text-xs font-bold text-stone-800 dark:text-zinc-200 truncate hidden sm:inline">
                    {selectedItem.title}
                  </span>
                  <span className="text-stone-300 dark:text-zinc-700">/</span>
                  <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400 font-semibold shrink-0">
                    {currentProjectIndex >= 0 ? `${currentProjectIndex + 1} / ${filteredItems.length}` : ""}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Prev / Next Buttons */}
                  {filteredItems.length > 1 && (
                    <div className="flex items-center gap-1 mr-1 sm:mr-2 bg-stone-200/70 dark:bg-zinc-800/80 rounded-xl p-0.5 border border-stone-300/60 dark:border-zinc-700/60">
                      <button
                        type="button"
                        onClick={handlePrevProject}
                        title={language === "en" ? "Previous project (Left arrow)" : "Projeto anterior (Seta esquerda)"}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNextProject}
                        title={language === "en" ? "Next project (Right arrow)" : "Próximo projeto (Seta direita)"}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-900 transition-colors cursor-pointer"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  {/* Share button */}
                  <button
                    type="button"
                    onClick={handleCopyProjectLink}
                    title={language === "en" ? "Copy direct link" : "Copiar link do projeto"}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-stone-100 dark:bg-zinc-800/80 text-stone-600 dark:text-zinc-300 border border-stone-200 dark:border-zinc-700 hover:text-amber-500 transition-colors cursor-pointer"
                  >
                    {hasCopiedLink ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Share2 className="h-3.5 w-3.5" />}
                  </button>

                  {/* Close button */}
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-stone-100 dark:bg-zinc-800/80 text-stone-600 dark:text-zinc-300 border border-stone-200 dark:border-zinc-700 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Main Body */}
              <div className="flex flex-col md:flex-row overflow-hidden flex-1">
                {/* Left Column: Image viewer with zoom & pan controls */}
                <div className="md:w-7/12 bg-stone-950 flex flex-col justify-between relative border-b md:border-b-0 md:border-r border-stone-200 dark:border-zinc-800 min-h-[240px] sm:min-h-[320px] md:min-h-[460px]">
                  
                  {/* Floating Image Zoom Bar */}
                  <div className="absolute top-3 left-3 z-20 flex items-center gap-1.5 rounded-xl bg-zinc-950/85 backdrop-blur-md border border-zinc-800 p-1 text-zinc-300 shadow-md">
                    <button
                      type="button"
                      onClick={() => setZoomLevel(prev => Math.max(0.7, prev - 0.25))}
                      className="p-1.5 rounded-lg hover:bg-zinc-800 hover:text-amber-400 transition-colors cursor-pointer"
                      title="Zoom Out (-)"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono text-[10px] font-bold px-1 text-amber-400 min-w-[32px] text-center">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoomLevel(prev => Math.min(2.5, prev + 0.25))}
                      className="p-1.5 rounded-lg hover:bg-zinc-800 hover:text-amber-400 transition-colors cursor-pointer"
                      title="Zoom In (+)"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                    {zoomLevel !== 1 && (
                      <button
                        type="button"
                        onClick={() => setZoomLevel(1)}
                        className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 cursor-pointer"
                      >
                        100%
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setIsFullscreenImage(!isFullscreenImage)}
                      className="p-1.5 rounded-lg hover:bg-zinc-800 hover:text-amber-400 transition-colors cursor-pointer ml-1 border-l border-zinc-800 pl-2"
                      title="Fullscreen HD"
                    >
                      {isFullscreenImage ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  {/* Image Display */}
                  <div className="flex-1 flex items-center justify-center p-3 sm:p-8 overflow-hidden relative">
                    <div 
                      className="transition-transform duration-200 ease-out flex items-center justify-center max-w-full max-h-full"
                      style={{ transform: `scale(${zoomLevel})` }}
                    >
                      <img
                        src={selectedItem.imageUrl}
                        alt={selectedItem.title}
                        referrerPolicy="no-referrer"
                        className="max-h-[220px] sm:max-h-[360px] md:max-h-[480px] w-auto max-w-full object-contain rounded-xl shadow-2xl transition-all"
                      />
                    </div>
                  </div>

                  {/* Bottom Image Subtitle Bar */}
                  <div className="p-3 bg-zinc-950/90 border-t border-zinc-850 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                    <span className="text-zinc-500">
                      {language === "en" ? "HD Vector & Graphic Preview" : "Pré-visualização Gráfica em Alta Definição"}
                    </span>
                    <span className="text-amber-400 font-bold">
                      {selectedItem.category}
                    </span>
                  </div>
                </div>

                {/* Right Column: Information card & Instant Actions */}
                <div className="md:w-5/12 p-6 sm:p-7 flex flex-col justify-between overflow-y-auto max-h-[50vh] md:max-h-none bg-white dark:bg-zinc-900">
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 border border-amber-500/30 px-2.5 py-1 font-mono text-[10px] font-bold tracking-wider text-amber-700 dark:text-amber-400 uppercase">
                        <Tag className="h-3 w-3" />
                        {getTranslatedCategoryName(selectedItem.category)}
                      </span>
                      <span className="font-mono text-[10px] text-stone-500 dark:text-zinc-500">
                        {t.portfolioCompletedIn} {selectedItem.date}
                      </span>
                    </div>
                    
                    <h3 className="font-sans text-xl sm:text-2xl font-extrabold text-stone-900 dark:text-white leading-tight">
                      {selectedItem.title}
                    </h3>
                    
                    <div className="mt-4 border-t border-stone-200 dark:border-zinc-800/80 pt-4">
                      <h4 className="font-sans text-xs font-bold text-stone-600 dark:text-zinc-400 uppercase tracking-wider">
                        {t.portfolioAboutProject}
                      </h4>
                      <p className="mt-2 font-sans text-xs sm:text-sm text-stone-700 dark:text-zinc-300 leading-relaxed whitespace-pre-wrap font-medium">
                        {selectedItem.description}
                      </p>

                      {/* Case Study Breakdown (Desafio, Solução, Resultado) */}
                      {(selectedItem.challenge || selectedItem.solution || selectedItem.result || selectedItem.serviceScope) && (
                        <div className="mt-5 space-y-3 pt-4 border-t border-stone-200 dark:border-zinc-800/80">
                          {selectedItem.serviceScope && (
                            <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3">
                              <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block mb-0.5">
                                {language === "en" ? "Service Scope" : language === "es" ? "Alcance del Servicio" : "Escopo do Serviço"}
                              </span>
                              <p className="font-sans text-xs text-stone-800 dark:text-zinc-200 font-semibold">
                                {selectedItem.serviceScope}
                              </p>
                            </div>
                          )}

                          {selectedItem.challenge && (
                            <div className="rounded-xl bg-stone-100 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-850 p-3">
                              <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block mb-0.5">
                                {language === "en" ? "Challenge" : language === "es" ? "Desafío" : "Desafio"}
                              </span>
                              <p className="font-sans text-xs text-stone-700 dark:text-zinc-300 leading-relaxed">
                                {selectedItem.challenge}
                              </p>
                            </div>
                          )}

                          {selectedItem.solution && (
                            <div className="rounded-xl bg-stone-100 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-850 p-3">
                              <span className="font-mono text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider block mb-0.5">
                                {language === "en" ? "Solution" : language === "es" ? "Solución" : "Solução"}
                              </span>
                              <p className="font-sans text-xs text-stone-700 dark:text-zinc-300 leading-relaxed">
                                {selectedItem.solution}
                              </p>
                            </div>
                          )}

                          {selectedItem.result && (
                            <div className="rounded-xl bg-amber-500/15 border border-amber-500/40 p-3">
                              <span className="font-mono text-[10px] font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider block mb-0.5">
                                {language === "en" ? "Result" : language === "es" ? "Resultado" : "Resultado"}
                              </span>
                              <p className="font-sans text-xs text-stone-900 dark:text-white font-medium leading-relaxed">
                                {selectedItem.result}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {selectedItem.tags && selectedItem.tags.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-stone-200 dark:border-zinc-800/80">
                        <h4 className="font-sans text-xs font-bold text-stone-600 dark:text-zinc-400 uppercase tracking-wider mb-2">
                          {language === "en" ? "Tags" : language === "es" ? "Etiquetas" : "Tags / Palavras-chave"}
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedItem.tags.map((tag) => (
                            <button
                              key={tag}
                              onClick={() => {
                                setSearchQuery(tag);
                                handleCloseModal();
                              }}
                              className="rounded bg-stone-100 dark:bg-zinc-950 hover:bg-amber-500/15 hover:text-amber-700 dark:hover:text-amber-400 border border-stone-200 dark:border-zinc-800 px-2.5 py-1 font-mono text-[10px] text-stone-600 dark:text-zinc-400 font-semibold transition-colors cursor-pointer"
                            >
                              #{tag}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Inquire & Payment Direct Action Buttons */}
                  <div className="mt-8 pt-6 border-t border-stone-200 dark:border-zinc-800 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => handleInquireAboutProject(selectedItem.title)}
                      className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-yellow-500 py-3.5 font-sans text-sm font-black text-zinc-950 hover:from-amber-400 hover:to-yellow-400 transition-all shadow-md shadow-amber-500/20 cursor-pointer active:scale-[0.99]"
                    >
                      <MessageSquare className="h-4 w-4 fill-current" />
                      <span>{t.portfolioRequestSimilar}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleGoToPaymentMethods}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-stone-300 dark:border-zinc-800 bg-stone-100 dark:bg-zinc-800/60 hover:bg-stone-200 dark:hover:bg-zinc-800 py-2.5 font-sans text-xs font-bold text-stone-800 dark:text-zinc-200 transition-all cursor-pointer"
                    >
                      <CreditCard className="h-3.5 w-3.5 text-amber-500" />
                      <span>{language === "en" ? "View Payment Methods (IBAN / Express)" : language === "es" ? "Ver Métodos de Pago" : "Ver Métodos de Pagamento"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleCloseModal}
                      className="w-full py-1.5 font-sans text-xs font-semibold text-stone-500 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-zinc-300 text-center cursor-pointer"
                    >
                      {t.portfolioBackToPortfolio}
                    </button>
                  </div>

                </div>

              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </section>
  );
}
