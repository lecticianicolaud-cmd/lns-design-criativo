import React from "react";
import { motion, AnimatePresence } from "motion/react";
import Header from "./components/Header";
import Hero from "./components/Hero";
import AboutLNS from "./components/AboutLNS";
import Services from "./components/Services";
import Portfolio from "./components/Portfolio";
import WorkProcess from "./components/WorkProcess";
import FinalCTA from "./components/FinalCTA";
import AdminPanel from "./components/AdminPanel";
import FAQs from "./components/FAQs";
import Comments from "./components/Comments";
import PaymentInfo from "./components/PaymentInfo";
import ContactForm from "./components/ContactForm";
import BudgetStatus from "./components/BudgetStatus";
import ContactBar from "./components/ContactBar";
import BackToTop from "./components/BackToTop";
import MobileFloatingWhatsApp from "./components/MobileFloatingWhatsApp";
import SideNavDots from "./components/SideNavDots";
import ScrollProgressBar from "./components/ScrollProgressBar";
import DynamicSEO from "./components/DynamicSEO";
import { PortfolioItem } from "./types";
import { INITIAL_PORTFOLIO } from "./data";
import { useToast } from "./context/ToastContext";
import { useLanguageTheme } from "./context/LanguageThemeContext";
import ClientAccessGate from "./components/ClientAccessGate";
import ClientPortal from "./components/ClientPortal";
import StandaloneQuotePage from "./components/StandaloneQuotePage";
import VisitorRegistrationModal from "./components/VisitorRegistrationModal";
import BlockedAccessScreen from "./components/BlockedAccessScreen";
import { Shield, FileText, Eye, UserCheck } from "lucide-react";
import { getPortfolioFromFirestore, savePortfolioItem, deletePortfolioItemFromFirestore, subscribeToPortfolio } from "./lib/firestore";
import { initializeFCM, setupFirestoreRealtimeAdminPushNotifier, setupFirestoreRealtimeAnnouncementsListener } from "./lib/fcm";
import { recordRegistrationTrigger, seedSampleTriggerDataIfEmpty } from "./lib/triggerAnalytics";

// AppPage route types
export type AppPage = "home" | "cliente" | "admin" | "orcamento";

// Helper to detect route from current location hash/pathname
export const detectRouteFromLocation = (): AppPage => {
  if (typeof window === "undefined") return "home";
  const hash = decodeURIComponent(window.location.hash.toLowerCase());
  const search = decodeURIComponent(window.location.search.toLowerCase());
  const path = decodeURIComponent(window.location.pathname.toLowerCase());

  if (hash.includes("admin") || search.includes("admin") || path.startsWith("/admin")) {
    return "admin";
  }

  if (
    hash.includes("cliente") ||
    hash.includes("client") ||
    hash.includes("login") ||
    hash.includes("registo") ||
    hash.includes("cadastro") ||
    search.includes("cliente") ||
    path.startsWith("/cliente")
  ) {
    return "cliente";
  }

  if (
    hash.includes("orcamento") ||
    hash.includes("orçamento") ||
    search.includes("orcamento") ||
    search.includes("orçamento") ||
    path.startsWith("/orcamento") ||
    path.startsWith("/orçamento")
  ) {
    return "orcamento";
  }

  return "home";
};

// Helper to check if URL specifies direct admin access (e.g. /#admin, ?admin=true, ?admin)
const isDirectAdminRoute = () => {
  return detectRouteFromLocation() === "admin";
};

// Helper to check if URL specifies direct quote access (e.g. /#orcamento, ?orcamento=true, /orcamento, /orçamento)
const isDirectQuoteRoute = () => {
  return detectRouteFromLocation() === "orcamento";
};

export default function App() {
  // const { user, loading: authLoading } = useAuth();
  const [activePage, setActivePage] = React.useState<AppPage>(() => detectRouteFromLocation());
  const [isAdminOpen, setIsAdminOpen] = React.useState(() => detectRouteFromLocation() === "admin");
  const [isQuoteStandalone, setIsQuoteStandalone] = React.useState(() => detectRouteFromLocation() === "orcamento");
  const [isClientOpen, setIsClientOpen] = React.useState(() => detectRouteFromLocation() === "cliente");
  const [portfolioItems, setPortfolioItems] = React.useState<PortfolioItem[]>(INITIAL_PORTFOLIO);
  const [isLoading, setIsLoading] = React.useState(true);
  const { showToast } = useToast();
  const { language } = useLanguageTheme();

  // Access blocked state if visitor rejects mandatory registration
  const [isAccessBlocked, setIsAccessBlocked] = React.useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const loggedIn = localStorage.getItem("lns_logged_in_client");
      if (loggedIn) return false;
      return localStorage.getItem("lns_access_blocked") === "true";
    } catch {
      return false;
    }
  });

  // Visitor mode state - Any non-logged-in user on the main platform is in visitor mode
  const [isVisitorMode, setIsVisitorMode] = React.useState(() => {
    try {
      if (typeof window === "undefined") return false;
      const loggedIn = localStorage.getItem("lns_logged_in_client");
      if (loggedIn) return false;
      return true;
    } catch {
      return true;
    }
  });

  const [showMandatoryRegistrationPrompt, setShowMandatoryRegistrationPrompt] = React.useState(false);
  const [registrationPromptReason, setRegistrationPromptReason] = React.useState<"finished_tour" | "restricted_quote" | "restricted_status" | string>("finished_tour");
  const [gateInitialTab, setGateInitialTab] = React.useState<"login" | "register">("register");
  const hasTriggeredPromptRef = React.useRef(false);

  const [hasEntered, setHasEntered] = React.useState(() => {
    try {
      if (isDirectAdminRoute() || isDirectQuoteRoute()) return true;
      const loggedIn = localStorage.getItem("lns_logged_in_client");
      const isBlocked = localStorage.getItem("lns_access_blocked") === "true";
      if (isBlocked && !loggedIn) return false;
      return true;
    } catch {
      return true;
    }
  });

  // Seed baseline sample stats if storage empty (for admin visual analytics)
  React.useEffect(() => {
    seedSampleTriggerDataIfEmpty();
  }, []);

  // Real-time Event Listener for custom registration triggers & hidden analytics
  React.useEffect(() => {
    const handleTriggerPrompt = (e: Event) => {
      const customEvt = e as CustomEvent<{ reason?: string; section?: string; source?: string }>;
      const reason = customEvt?.detail?.reason || "restricted_quote";
      const section = customEvt?.detail?.section || customEvt?.detail?.source || "quote_cta";
      recordRegistrationTrigger(section, reason);
      setRegistrationPromptReason(reason);
      setShowMandatoryRegistrationPrompt(true);
    };

    // Hidden tracking event listener
    const handleHiddenTrack = (e: Event) => {
      const customEvt = e as CustomEvent<{ section?: string; source?: string; reason?: string }>;
      const section = customEvt?.detail?.section || customEvt?.detail?.source || "exploration_timer";
      const reason = customEvt?.detail?.reason || "hidden_event_listener";
      recordRegistrationTrigger(section, reason);
    };

    window.addEventListener("lns_trigger_mandatory_registration", handleTriggerPrompt);
    window.addEventListener("lns_track_trigger", handleHiddenTrack);
    return () => {
      window.removeEventListener("lns_trigger_mandatory_registration", handleTriggerPrompt);
      window.removeEventListener("lns_track_trigger", handleHiddenTrack);
    };
  }, []);

  // Action to immediately block visitor access when visit ends or reaches bottom of site
  const handleBlockVisitorAccess = React.useCallback((reason: string = "end_of_tour") => {
    const isLoggedIn = !!localStorage.getItem("lns_logged_in_client");
    if (isLoggedIn) return; // Never block logged-in clients

    recordRegistrationTrigger("end_of_site", reason);
    setIsVisitorMode(false);
    setIsAccessBlocked(true);
    setHasEntered(false);
    setIsClientOpen(false);
    setIsAdminOpen(false);
    setShowMandatoryRegistrationPrompt(false);
    localStorage.setItem("lns_access_blocked", "true");
    localStorage.removeItem("lns_is_visitor");
    window.dispatchEvent(new Event("lns_visitor_state_changed"));
    showToast(
      language === "en"
        ? "Visit completed. Studio access is now blocked until registration or sign-in."
        : "Visita concluída. O acesso ao estúdio foi bloqueado até efetuar o cadastro ou login.",
      "warning"
    );
  }, [language, showToast]);

  // REAL-TIME VISITOR EXPLORATION DETECTOR
  // Detects when visitor reaches the bottom/end of the site and locks access immediately
  React.useEffect(() => {
    // Check if user is logged in or already blocked
    const isLoggedIn = !!localStorage.getItem("lns_logged_in_client");
    if (isLoggedIn || isAccessBlocked || !hasEntered) return;

    // 1. Intersection Observer: catches when visitor reaches the end sentinel or footer
    const observerCallback: IntersectionObserverCallback = (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          const sectionId = entry.target.id ? `#${entry.target.id}` : "#lns-end-of-tour-sentinel";
          handleBlockVisitorAccess(`intersection_${sectionId}`);
          break;
        }
      }
    };

    const observer = new IntersectionObserver(observerCallback, {
      root: null,
      rootMargin: "0px 0px 80px 0px",
      threshold: [0.01, 0.05, 0.1]
    });

    const endTargetSelectors = [
      "#lns-end-of-tour-sentinel",
      "#footer-contact-bar",
      "#contacto"
    ];

    endTargetSelectors.forEach(sel => {
      const el = document.querySelector(sel);
      if (el) observer.observe(el);
    });

    // 2. Real-time Scroll Tracker: triggers block when reaching near the bottom of page
    let lastActivityTimestampUpdate = 0;
    const handleLiveScroll = () => {
      const now = Date.now();
      if (now - lastActivityTimestampUpdate > 5000) {
        lastActivityTimestampUpdate = now;
        try {
          localStorage.setItem("lns_visitor_last_active", now.toString());
        } catch {}
      }

      // Check if user reached the end / bottom of the page (within 150px of bottom)
      const scrollPos = window.scrollY || window.pageYOffset;
      const windowHeight = window.innerHeight;
      const docHeight = document.documentElement.scrollHeight;

      if (docHeight > 0 && scrollPos + windowHeight >= docHeight - 150) {
        handleBlockVisitorAccess("scroll_reached_bottom");
      }
    };

    window.addEventListener("scroll", handleLiveScroll, { passive: true });
    window.addEventListener("touchmove", handleLiveScroll, { passive: true });
    window.addEventListener("wheel", handleLiveScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", handleLiveScroll);
      window.removeEventListener("touchmove", handleLiveScroll);
      window.removeEventListener("wheel", handleLiveScroll);
    };
  }, [isVisitorMode, isAccessBlocked, hasEntered, handleBlockVisitorAccess]);

  // Check and display Welcome Back greeting on reload/re-entry if active within 24 hours
  React.useEffect(() => {
    if (!isVisitorMode || isAccessBlocked || !hasEntered) return;

    try {
      const welcomeShownInSession = sessionStorage.getItem("lns_visitor_session_welcomed");
      if (!welcomeShownInSession) {
        sessionStorage.setItem("lns_visitor_session_welcomed", "true");
        const rawLastActive = localStorage.getItem("lns_visitor_last_active");
        if (rawLastActive) {
          const lastActiveNum = parseInt(rawLastActive, 10);
          const timeDifference = Date.now() - lastActiveNum;
          const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;

          // If visitor returned within 24 hours
          if (!isNaN(lastActiveNum) && timeDifference > 0 && timeDifference < TWENTY_FOUR_HOURS) {
            showToast(
              language === "en"
                ? "Welcome back! Continuing your visit to LNS Creative Design Studio."
                : "Bem-vindo(a) de volta! A continuar a sua visita ao LNS Creative Design Studio.",
              "info"
            );
          }
        }
      }
      localStorage.setItem("lns_visitor_last_active", Date.now().toString());
    } catch {}
  }, [isVisitorMode, isAccessBlocked, hasEntered, language, showToast]);

  // Visitor Action Handlers
  const handleEnterAsVisitor = () => {
    // Check if client is blocked
    const isBlocked = localStorage.getItem("lns_access_blocked") === "true";
    const loggedIn = localStorage.getItem("lns_logged_in_client");
    if (isBlocked && !loggedIn) {
      setIsAccessBlocked(true);
      showToast(
        language === "en"
          ? "Access blocked. Please register or sign in to enter."
          : "Acesso ao site bloqueado por recusa anterior. Por favor, cadastre-se ou inicie sessão.",
        "error"
      );
      return;
    }

    const rawLastActive = localStorage.getItem("lns_visitor_last_active");
    let isReturningWithin24h = false;
    if (rawLastActive) {
      const lastActiveNum = parseInt(rawLastActive, 10);
      const timeDifference = Date.now() - lastActiveNum;
      const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000;
      if (!isNaN(lastActiveNum) && timeDifference > 0 && timeDifference < TWENTY_FOUR_HOURS) {
        isReturningWithin24h = true;
      }
    }

    setIsVisitorMode(true);
    setHasEntered(true);
    setIsAccessBlocked(false);
    hasTriggeredPromptRef.current = false;
    localStorage.setItem("lns_is_visitor", "true");
    localStorage.setItem("lns_visitor_last_active", Date.now().toString());
    sessionStorage.setItem("lns_visitor_session_welcomed", "true");
    localStorage.removeItem("lns_access_blocked");
    
    if (isReturningWithin24h) {
      showToast(
        language === "en"
          ? "Welcome back! Glad to have you exploring the studio again."
          : "Bem-vindo(a) de volta! Que bom tê-lo(a) novamente a explorar o estúdio.",
        "info"
      );
    } else {
      showToast(
        language === "en"
          ? "Welcome! You have entered in Visitor Mode to explore the studio."
          : "Bem-vindo(a)! Entrou em Modo Visitante para explorar o estúdio.",
        "info"
      );
    }
  };

  // Dedicated real page navigation engine
  const navigateToPage = React.useCallback((target: AppPage, targetSection?: string) => {
    const isBlocked = localStorage.getItem("lns_access_blocked") === "true";
    const loggedIn = localStorage.getItem("lns_logged_in_client");
    
    if (isBlocked && !loggedIn && target !== "admin") {
      setIsAccessBlocked(true);
      showToast(
        language === "en"
          ? "Access blocked. Please register or sign in to enter."
          : "Acesso ao site bloqueado por recusa anterior. Por favor, cadastre-se ou inicie sessão.",
        "error"
      );
      return;
    }

    // 1. Immediately reset scroll to top so user never has to scroll between pages!
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;

    // 2. Set route states
    setActivePage(target);
    setIsAdminOpen(target === "admin");
    setIsClientOpen(target === "cliente");
    setIsQuoteStandalone(target === "orcamento");
    setHasEntered(true);

    // 3. Update hash to reflect real route
    if (target === "admin") {
      if (window.location.hash !== "#admin") window.location.hash = "admin";
    } else if (target === "cliente") {
      if (window.location.hash !== "#cliente") window.location.hash = "cliente";
    } else if (target === "orcamento") {
      if (window.location.hash !== "#orcamento") window.location.hash = "orcamento";
    } else {
      if (targetSection) {
        const clean = targetSection.startsWith("#") ? targetSection.slice(1) : targetSection;
        if (window.location.hash !== `#${clean}`) window.location.hash = clean;
      } else {
        if (["#admin", "#cliente", "#orcamento"].includes(window.location.hash)) {
          window.location.hash = "inicio";
        }
      }
    }

    // 4. Smooth scroll to anchor only if navigating within home sections
    if (target === "home" && targetSection && targetSection !== "#inicio") {
      setTimeout(() => {
        const el = document.querySelector(targetSection);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 120);
    }
  }, [language, showToast]);

  const handleAcceptRegistration = () => {
    setShowMandatoryRegistrationPrompt(false);
    setGateInitialTab("register");
    setHasEntered(true);
    navigateToPage("cliente");
    showToast(
      language === "en"
        ? "Please complete your registration to unlock all features."
        : "Por favor, conclua o seu cadastro para desbloquear o acesso total.",
      "info"
    );
  };

  const handleRejectRegistration = () => {
    setShowMandatoryRegistrationPrompt(false);
    setIsVisitorMode(false);
    setIsAccessBlocked(true);
    setHasEntered(false);
    setIsClientOpen(false);
    setIsAdminOpen(false);
    localStorage.setItem("lns_access_blocked", "true");
    localStorage.removeItem("lns_is_visitor");
    showToast(
      language === "en"
        ? "Access blocked due to rejected registration."
        : "Acesso ao site bloqueado por recusa de cadastro.",
      "error"
    );
  };

  const handleUnlockSuccess = (_account?: any) => {
    setIsAccessBlocked(false);
    localStorage.removeItem("lns_access_blocked");
    localStorage.removeItem("lns_is_visitor");
    setIsVisitorMode(false);
    setHasEntered(true);
    navigateToPage("home");
  };

  // Real-time listener for hashchange and URL route changes
  React.useEffect(() => {
    const checkRoute = () => {
      const isBlocked = localStorage.getItem("lns_access_blocked") === "true";
      const loggedIn = localStorage.getItem("lns_logged_in_client");
      
      // If client access is strictly blocked and not logged in, enforce security block
      if (isBlocked && !loggedIn) {
        setIsAccessBlocked(true);
        return;
      }

      const detected = detectRouteFromLocation();
      setActivePage(detected);
      setIsAdminOpen(detected === "admin");
      setIsClientOpen(detected === "cliente");
      setIsQuoteStandalone(detected === "orcamento");
      setHasEntered(true);

      // Instant scroll reset on page detection
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;

      if (detected === "orcamento") {
        const isVisitor = localStorage.getItem("lns_is_visitor") === "true" && !loggedIn;
        if (isVisitor) {
          setRegistrationPromptReason("restricted_quote");
          setShowMandatoryRegistrationPrompt(true);
        }
      }
    };

    checkRoute();
    window.addEventListener("hashchange", checkRoute);
    window.addEventListener("popstate", checkRoute);
    return () => {
      window.removeEventListener("hashchange", checkRoute);
      window.removeEventListener("popstate", checkRoute);
    };
  }, []);

  // Initialize Firebase Cloud Messaging (FCM) & Realtime Push Listener
  React.useEffect(() => {
    // Attempt non-blocking FCM token retrieval if permission is already granted
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      initializeFCM().catch(err => console.warn("FCM initial setup warning:", err));
    }

    // Subscribe to real-time Firestore budget & registration changes
    const unsubRealtimePush = setupFirestoreRealtimeAdminPushNotifier({
      onShowToast: (message, type) => showToast(message, type)
    });

    // Subscribe to real-time broadcast announcements across all client sessions
    const unsubAnnouncements = setupFirestoreRealtimeAnnouncementsListener((ann) => {
      const isPushEnabled = localStorage.getItem("lns_push_notifications_enabled") !== "false";
      if (isPushEnabled) {
        showToast(`📢 ANÚNCIO LNS: ${ann.title} — ${ann.body}`, "info");
      }
    });

    return () => {
      if (unsubRealtimePush) unsubRealtimePush();
      if (unsubAnnouncements) unsubAnnouncements();
    };
  }, [showToast]);

  // Load from Firestore and merge with localStorage to preserve updated portfolio items
  React.useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      try {
        const savedLocal = localStorage.getItem("lns_portfolio_v1");
        let parsedLocal: PortfolioItem[] = [];
        try {
          if (savedLocal) {
            parsedLocal = JSON.parse(savedLocal);
          }
        } catch {}

        const firestoreItems = await getPortfolioFromFirestore();

        // Identify legacy mock items to purge from Firestore
        const legacyItems = (firestoreItems || []).filter(item => 
          item && (
            item.id.startsWith("case-") ||
            item.id === "case-trio-do-sabor" ||
            item.id === "case-lux-boutique" ||
            (item.title && (
              item.title.includes("Trio do Sabor") || 
              item.title.includes("Lux Boutique") || 
              item.title.includes("Urban Roots")
            ))
          )
        );

        if (legacyItems.length > 0) {
          for (const leg of legacyItems) {
            deletePortfolioItemFromFirestore(leg.id).catch(() => {});
          }
        }

        // Clean Firestore items
        const cleanFirestoreItems = (firestoreItems || []).filter(
          item => item && item.id && item.title && 
          !item.id.startsWith("case-") &&
          !item.title.includes("Trio do Sabor") &&
          !item.title.includes("Lux Boutique") &&
          !item.title.includes("Urban Roots")
        );

        const cleanLocalItems = (parsedLocal || []).filter(
          item => item && item.id && item.title &&
          !item.id.startsWith("case-") &&
          !item.title.includes("Trio do Sabor") &&
          !item.title.includes("Lux Boutique") &&
          !item.title.includes("Urban Roots")
        );

        let finalItems: PortfolioItem[] = [];

        if (cleanFirestoreItems.length > 0) {
          // If Firestore has items, merge them with any local items that might not have synced yet
          const itemMap = new Map<string, PortfolioItem>();
          for (const item of cleanFirestoreItems) {
            itemMap.set(item.id, item);
          }
          for (const item of cleanLocalItems) {
            if (!itemMap.has(item.id)) {
              itemMap.set(item.id, item);
              savePortfolioItem(item).catch(() => {});
            }
          }
          finalItems = Array.from(itemMap.values());
        } else if (cleanLocalItems.length > 0) {
          // Local storage has items, sync all to Firestore
          finalItems = cleanLocalItems;
          for (const item of cleanLocalItems) {
            savePortfolioItem(item).catch(() => {});
          }
        } else {
          // Both are empty: initialize with INITIAL_PORTFOLIO (the 8 default items)
          finalItems = INITIAL_PORTFOLIO;
          for (const item of INITIAL_PORTFOLIO) {
            savePortfolioItem(item).catch(() => {});
          }
        }

        setPortfolioItems(finalItems);
        localStorage.setItem("lns_portfolio_v1", JSON.stringify(finalItems));
      } catch (error) {
        console.error("Could not load portfolio from Firestore:", error);
        const savedLocal = localStorage.getItem("lns_portfolio_v1");
        if (savedLocal) {
          try {
            const parsed = JSON.parse(savedLocal);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setPortfolioItems(parsed);
              return;
            }
          } catch {}
        }
        setPortfolioItems(INITIAL_PORTFOLIO);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();

    // Real-time listener for portfolio changes across all devices/clients
    const unsubPortfolio = subscribeToPortfolio((updatedFirestoreItems) => {
      if (!updatedFirestoreItems) return;

      const cleanUpdated = updatedFirestoreItems.filter(
        item => item && item.id && item.title &&
        !item.id.startsWith("case-") &&
        !item.title.includes("Trio do Sabor") &&
        !item.title.includes("Lux Boutique") &&
        !item.title.includes("Urban Roots")
      );
      
      // ONLY update if Firestore has items! Never wipe if snapshot is temporarily empty
      if (cleanUpdated.length > 0) {
        setPortfolioItems(cleanUpdated);
        localStorage.setItem("lns_portfolio_v1", JSON.stringify(cleanUpdated));
      }
    });

    return () => {
      if (unsubPortfolio) unsubPortfolio();
    };
  }, []);

  // Update items state & persistence (syncing with Firestore and localStorage)
  const handleUpdateItems = async (newItems: PortfolioItem[]) => {
    const oldItems = portfolioItems;
    setPortfolioItems(newItems);
    localStorage.setItem("lns_portfolio_v1", JSON.stringify(newItems));

    // Track permanently deleted IDs
    const newIds = new Set(newItems.map(i => i.id));
    const removedIds: string[] = [];
    for (const oldItem of oldItems) {
      if (!newIds.has(oldItem.id)) {
        removedIds.push(oldItem.id);
      }
    }

    try {
      // 1. Delete removed items from Firestore
      for (const rId of removedIds) {
        await deletePortfolioItemFromFirestore(rId).catch(() => {});
      }
      // 2. Save all current items to Firestore
      for (const item of newItems) {
        await savePortfolioItem(item).catch(() => {});
      }
    } catch (error) {
      console.error("Error syncing portfolio updates to Firestore:", error);
    }

    showToast(
      language === "en" ? "Portfolio updated and synced!" : language === "es" ? "¡Portafolio actualizado y sincronizado!" : "Portefólio atualizado e sincronizado!",
      "success"
    );
  };

  // Restore defaults / Clean Portfolio
  const handleRestoreDefaults = async () => {
    const current = await getPortfolioFromFirestore();
    for (const item of current) {
      await deletePortfolioItemFromFirestore(item.id).catch(() => {});
    }
    setPortfolioItems(INITIAL_PORTFOLIO);
    localStorage.setItem("lns_portfolio_v1", JSON.stringify(INITIAL_PORTFOLIO));
    for (const item of INITIAL_PORTFOLIO) {
      await savePortfolioItem(item).catch(() => {});
    }
    showToast(
      language === "en" ? "Initial portfolio restored!" : language === "es" ? "¡Portafolio inicial restaurado!" : "Portefólio inicial restaurado!",
      "info"
    );
  };

  // Scroll to top when Admin Panel or Client Access is opened so the user doesn't have to scroll up manually
  React.useEffect(() => {
    if (isAdminOpen || isClientOpen) {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    }
  }, [isAdminOpen, isClientOpen]);

  return (
    <AnimatePresence mode="wait">
      {isAccessBlocked ? (
        <motion.div
          key="blocked-access-view"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
        >
          <BlockedAccessScreen 
            onUnlockSuccess={handleUnlockSuccess}
          />
        </motion.div>
      ) : isQuoteStandalone ? (
        <motion.div
          key="quote-standalone-view"
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -15 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
        >
          <StandaloneQuotePage 
            onBackToHome={() => {
              window.location.hash = "";
              setIsQuoteStandalone(false);
            }}
            onOpenRegister={handleAcceptRegistration}
            onUnlockAccess={handleUnlockSuccess}
          />
        </motion.div>
      ) : !hasEntered ? (
        <motion.div
          key="entry-gate-view"
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
          className="min-h-screen bg-zinc-950 flex flex-col items-center justify-center relative overflow-hidden px-4 py-8 select-none"
        >
          {/* Background Image with Dark & Golden Overlays */}
          <div 
            className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-15 scale-105 transition-transform duration-10000 ease-out"
            style={{ 
              backgroundImage: `url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=80')` 
            }} 
          />
          
          {/* Decorative Grid, Radial Mask, and Ambient Luxury Lights */}
          <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#1f293708_1px,transparent_1px),linear-gradient(to_bottom,#1f293708_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_80%,transparent_100%)]" />
          <div className="absolute -top-40 left-1/4 h-[500px] w-[500px] rounded-full bg-amber-500/[0.03] blur-[120px] pointer-events-none animate-pulse duration-5000" />
          <div className="absolute top-1/2 right-1/4 h-[400px] w-[400px] rounded-full bg-yellow-500/[0.03] blur-[150px] pointer-events-none animate-pulse duration-7000" />
          <div className="absolute inset-0 z-0 bg-gradient-to-t from-zinc-950 via-zinc-950/85 to-zinc-950/40" />

          {/* Fine Technical Blueprint/Studio Corners */}
          <div className="absolute top-6 left-6 h-6 w-6 border-t border-l border-zinc-900 pointer-events-none hidden sm:block" />
          <div className="absolute top-6 right-6 h-6 w-6 border-t border-r border-zinc-900 pointer-events-none hidden sm:block" />
          <div className="absolute bottom-6 left-6 h-6 w-6 border-b border-l border-zinc-900 pointer-events-none hidden sm:block" />
          <div className="absolute bottom-6 right-6 h-6 w-6 border-b border-r border-zinc-900 pointer-events-none hidden sm:block" />

          <div className="relative z-10 w-full max-w-md space-y-8">
            <div className="text-center space-y-4 animate-fade-in">
              <div className="relative inline-block">
                <span className="absolute -inset-x-16 -inset-y-6 bg-amber-500/5 blur-3xl rounded-full pointer-events-none" />
                <h1 className="text-6xl md:text-7xl font-extralight tracking-[0.25em] text-transparent bg-clip-text bg-gradient-to-b from-stone-100 via-white to-amber-300 font-serif leading-none select-none pl-[0.25em]">
                  LNS
                </h1>
              </div>
              <div className="flex items-center justify-center gap-3">
                <div className="h-[1px] w-8 bg-gradient-to-r from-transparent to-zinc-800" />
                <p className="text-[10px] font-mono tracking-[0.4em] text-zinc-400 uppercase select-none">
                  Creative Design Studio
                </p>
                <div className="h-[1px] w-8 bg-gradient-to-l from-transparent to-zinc-800" />
              </div>
            </div>

            <ClientAccessGate 
              initialTab={gateInitialTab}
              onVisitorAccess={handleEnterAsVisitor}
              onSuccess={() => {
                setIsVisitorMode(false);
                setIsAccessBlocked(false);
                localStorage.removeItem("lns_is_visitor");
                localStorage.removeItem("lns_access_blocked");
                setHasEntered(true);
              }} 
            />

            {/* Direct Options: Standalone Quote Page or Administrator */}
            <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2 text-center">
              <button
                type="button"
                onClick={() => {
                  const isBlocked = localStorage.getItem("lns_access_blocked") === "true";
                  const loggedIn = localStorage.getItem("lns_logged_in_client");
                  if (isBlocked && !loggedIn) {
                    setIsAccessBlocked(true);
                    showToast(
                      language === "en" 
                        ? "Access blocked. Please complete registration first." 
                        : "Acesso bloqueado por recusa anterior. Por favor, conclua o cadastro primeiro.", 
                      "error"
                    );
                    return;
                  }
                  window.location.hash = "orcamento";
                  setHasEntered(true);
                  setIsQuoteStandalone(true);
                  setIsAdminOpen(false);
                }}
                className="inline-flex items-center justify-center gap-2 text-xs font-mono font-medium text-amber-400 hover:text-amber-300 transition-all duration-300 py-2.5 px-4 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 cursor-pointer shadow-sm w-full sm:w-auto"
              >
                <FileText className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Página Direta de Orçamento (#orcamento)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  window.location.hash = "admin";
                  setHasEntered(true);
                  setIsAdminOpen(true);
                  setIsQuoteStandalone(false);
                  showToast(
                    language === "en" 
                      ? "Administrator Login requested!" 
                      : "Acesso à Área Restrita da Administradora solicitado!",
                    "info"
                  );
                }}
                className="inline-flex items-center justify-center gap-2 text-xs font-mono font-medium text-zinc-400 hover:text-amber-400 transition-all duration-300 py-2.5 px-4 rounded-xl bg-zinc-900/40 hover:bg-zinc-900 border border-zinc-800/80 hover:border-amber-500/30 cursor-pointer shadow-sm w-full sm:w-auto"
              >
                <Shield className="h-4 w-4 text-amber-400 shrink-0" />
                <span>Painel Administradora (#admin)</span>
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        <motion.div
          key="main-app-container"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
          className="min-h-screen bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 font-sans selection:bg-amber-500 selection:text-white relative"
        >
          <DynamicSEO currentPage={activePage} />
          <ScrollProgressBar />
          
          {/* Header bar with Page Detector Integration */}
          <Header 
            activePage={activePage}
            onNavigate={navigateToPage}
            isAdminOpen={activePage === "admin"} 
            setIsAdminOpen={(open) => navigateToPage(open ? "admin" : "home")} 
            isClientOpen={activePage === "cliente"}
            setIsClientOpen={(open) => navigateToPage(open ? "cliente" : "home")}
            portfolioCount={portfolioItems.length} 
          />

          <AnimatePresence mode="wait">
            {activePage === "admin" ? (
              /* Dedicated Admin Panel Page View */
              <motion.div
                key="admin-panel-section"
                initial={{ opacity: 0, y: 15, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -15, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="relative min-h-[calc(100vh-80px)] overflow-hidden bg-zinc-950 py-8 px-4 sm:px-6 lg:px-8"
              >
                {/* Background Image with Dark & Golden Overlays */}
                <div 
                  className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-20 scale-105 transition-transform duration-1000"
                  style={{ 
                    backgroundImage: `url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=80')` 
                  }} 
                />
                
                {/* Decorative Grid and Ambient Lights */}
                <div className="absolute inset-0 z-0 bg-[linear-gradient(to_right,#1f293710_1px,transparent_1px),linear-gradient(to_bottom,#1f293710_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]" />
                
                <div className="absolute -top-40 left-1/4 h-[400px] w-[400px] rounded-full bg-amber-500/10 blur-[100px] pointer-events-none" />
                <div className="absolute top-1/2 right-1/4 h-[350px] w-[350px] rounded-full bg-yellow-500/10 blur-[120px] pointer-events-none" />
                
                {/* Dark overlay gradients for impeccable text contrast */}
                <div className="absolute inset-0 z-0 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-zinc-950/60" />

                {/* Page Breadcrumb / Detector Bar */}
                <div className="max-w-7xl mx-auto mb-6 flex items-center justify-between border-b border-zinc-800/80 pb-4 relative z-20">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-amber-500 font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                      {language === "en" ? "PAGE DETECTOR" : "DETETOR DE PÁGINA"}
                    </span>
                    <span className="text-zinc-600">/</span>
                    <span className="font-sans text-xs sm:text-sm font-bold text-white">
                      {language === "en" ? "Admin Designer Portal" : "Painel da Administradora / Designer"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateToPage("home")}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-xs font-mono text-amber-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <span>← {language === "en" ? "Back to Studio" : "Voltar à Apresentação"}</span>
                  </button>
                </div>

                {/* Admin Panel content */}
                <div className="relative z-10">
                  <AdminPanel 
                    items={portfolioItems} 
                    onUpdateItems={handleUpdateItems} 
                    onRestoreDefaults={handleRestoreDefaults}
                    onClose={() => navigateToPage("home")}
                  />
                </div>
              </motion.div>
            ) : activePage === "cliente" ? (
              /* Dedicated Client Portal Full Page View */
              <motion.div
                key="client-portal-section"
                initial={{ opacity: 0, y: 15, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -15, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="relative min-h-[calc(100vh-80px)] overflow-hidden bg-zinc-950 py-8 px-4 sm:px-6 lg:px-8"
              >
                {/* Background Image with Dark & Golden Overlays */}
                <div 
                  className="absolute inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-20 scale-105 transition-transform duration-1000"
                  style={{ 
                    backgroundImage: `url('https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1920&q=80')` 
                  }} 
                />
                <div className="absolute inset-0 z-0 bg-gradient-to-t from-zinc-950 via-zinc-950/90 to-zinc-950/60" />

                {/* Page Breadcrumb / Detector Bar */}
                <div className="max-w-6xl mx-auto mb-6 flex items-center justify-between border-b border-zinc-800/80 pb-4 relative z-20">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-amber-500 font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                      {language === "en" ? "PAGE DETECTOR" : "DETETOR DE PÁGINA"}
                    </span>
                    <span className="text-zinc-600">/</span>
                    <span className="font-sans text-xs sm:text-sm font-bold text-white">
                      {language === "en" ? "Client Portal (Login & Register)" : "Área do Cliente (Login e Registo)"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateToPage("home")}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-850 border border-zinc-800 text-xs font-mono text-amber-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <span>← {language === "en" ? "Back to Studio" : "Voltar à Apresentação"}</span>
                  </button>
                </div>

                <div className="relative z-10 max-w-5xl mx-auto">
                  <ClientPortal 
                    initialTab={gateInitialTab}
                    onClose={() => navigateToPage("home")} 
                    onNavigateToQuote={() => navigateToPage("orcamento")}
                  />
                </div>
              </motion.div>
            ) : activePage === "orcamento" ? (
              /* Dedicated Standalone Quote Page View */
              <motion.div
                key="standalone-quote-section"
                initial={{ opacity: 0, y: 15, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -15, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="relative min-h-[calc(100vh-80px)]"
              >
                <StandaloneQuotePage 
                  onBackToHome={() => navigateToPage("home")}
                  onOpenRegister={handleAcceptRegistration}
                  onUnlockAccess={handleUnlockSuccess}
                />
              </motion.div>
            ) : (
              /* Public Site Content (Rendered on Home Overview) */
              <motion.div
                key="landing-page-section"
                initial={{ opacity: 0, y: 15, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -15, filter: "blur(4px)" }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="scroll-snap-container"
              >
                {/* 01 — Hero Section (Commercial Focus & Value Proposition) */}
                <Hero onQuoteClick={() => navigateToPage("home", "#contacto")} />

                {/* 02 — Core Services Section (6 Structured Cards with direct 'Quero este serviço' CTAs) */}
                <Services />

                {/* 03 — Portfolio & Mini Case Studies (Challenge, Solution, Result) */}
                <Portfolio 
                  items={portfolioItems} 
                  isLoading={isLoading} 
                  onNavigate={navigateToPage} 
                />

                {/* 04 — About LNS Studio (Mission & Strategic Positioning) */}
                <AboutLNS />

                {/* 05 — Structured 5-Step Work Process (Briefing -> Strategy -> Creation -> Refinement -> Delivery) */}
                <WorkProcess />

                {/* 07 — Client Reviews & Real Testimonials */}
                <Comments />

                {/* 09 — Payment Methods & Security */}
                <PaymentInfo />

                {/* 10 — FAQs Accordion Library */}
                <FAQs />

                {/* 11 — High-Conversion Final Call to Action */}
                <FinalCTA />

                {/* End of Tour Sentinel & Visitor Transition Marker */}
                <div id="lns-end-of-tour-sentinel" className="w-full h-2 my-2" />

                {/* 12 — Interactive Contact / Quote Form (Restricted Area) */}
                <ContactForm />

                {/* 13 — Real-time Budget Status Tracking Portal (Restricted Area) */}
                <BudgetStatus />

                {/* 14 — Footer Contact Bar & Floating Action Buttons */}
                <ContactBar />

                <SideNavDots />
                <BackToTop />
                <MobileFloatingWhatsApp />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating Visitor Banner */}
          {isVisitorMode && !isAdminOpen && !isAccessBlocked && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-xl"
            >
              <div className="bg-zinc-950/92 backdrop-blur-md border border-amber-500/40 rounded-2xl p-3 sm:px-4 sm:py-3 shadow-[0_8px_30px_rgba(245,158,11,0.18)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="h-8 w-8 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                    <Eye className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[9px] text-amber-400 uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                        {language === "en" ? "Visitor Mode" : "Modo Visitante"}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300 truncate font-sans mt-0.5">
                      {language === "en"
                        ? "Browsing as visitor. Register to access all studio definitions."
                        : "A explorar como visitante. Registe-se para aceder a todas as definições."}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      handleBlockVisitorAccess("user_clicked_finish_visit");
                    }}
                    className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-850 text-zinc-300 hover:text-white border border-zinc-800 text-[11px] font-mono font-medium transition-colors cursor-pointer"
                  >
                    {language === "en" ? "Finish Visit" : "Terminar Visita"}
                  </button>

                  <button
                    type="button"
                    onClick={handleAcceptRegistration}
                    className="px-3 sm:px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-400 hover:brightness-110 text-zinc-950 text-[11px] font-extrabold uppercase tracking-wider transition-all duration-300 shadow-sm cursor-pointer flex items-center gap-1"
                  >
                    <UserCheck className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>{language === "en" ? "Register" : "Cadastrar"}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* Mandatory Registration Notice Modal */}
          <VisitorRegistrationModal 
            isOpen={showMandatoryRegistrationPrompt}
            onAccept={handleAcceptRegistration}
            onReject={handleRejectRegistration}
            reason={registrationPromptReason}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

