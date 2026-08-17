import { getApps, getApp } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";
import { doc, setDoc, collection, onSnapshot, getDocs, deleteDoc, query, orderBy, limit } from "firebase/firestore";
import { db } from "../firebase";
import firebaseConfig from "../../firebase-applet-config.json";
import { sendDesktopNotification, logActivity } from "./notifications";
import { BudgetRequest, UserProfile } from "../types";

// Play audio alert chime using Web Audio API without needing external MP3 asset
export function playNotificationChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    // First tone (E5)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(659.25, ctx.currentTime);
    gain1.gain.setValueAtTime(0.15, ctx.currentTime);
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start();
    osc1.stop(ctx.currentTime + 0.3);

    // Second tone (B5) slightly delayed
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(987.77, ctx.currentTime + 0.15);
    gain2.gain.setValueAtTime(0.2, ctx.currentTime + 0.15);
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(ctx.currentTime + 0.15);
    osc2.stop(ctx.currentTime + 0.6);
  } catch (err) {
    console.warn("Audio Context playback failed or blocked by autoplay policy:", err);
  }
}

export interface FCMState {
  token: string | null;
  supported: boolean;
  permission: NotificationPermission | "unsupported";
  status: "idle" | "requesting" | "granted" | "denied" | "unsupported" | "error";
  errorMessage?: string;
}

// Request and initialize FCM Push Token
export async function initializeFCM(onForegroundMessage?: (payload: any) => void): Promise<string | null> {
  try {
    const supported = await isSupported();
    if (!supported) {
      console.warn("FCM is not supported in this browser/iframe context.");
      return null;
    }

    if (!("serviceWorker" in navigator)) {
      console.warn("Service Worker is not supported in this browser.");
      return null;
    }

    // Register Service Worker for FCM
    let swReg: ServiceWorkerRegistration;
    try {
      swReg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
      console.log("FCM Service Worker registered successfully:", swReg);
    } catch (swErr) {
      console.warn("Could not register FCM service worker:", swErr);
      swReg = await navigator.serviceWorker.ready;
    }

    const app = getApps().length > 0 ? getApp() : null;
    if (!app) return null;

    const messaging = getMessaging(app);

    // Request Notification Permission
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
      console.log("Notification permission was not granted by user:", permission);
      return null;
    }

    // Retrieve FCM Registration Token
    const token = await getToken(messaging, {
      serviceWorkerRegistration: swReg,
    });

    if (token) {
      console.log("FCM Registration Token generated:", token);
      localStorage.setItem("lns_fcm_token", token);

      // Save token to Firestore so admin push triggers can target registered tokens
      if (db) {
        try {
          const tokenDocId = encodeURIComponent(token.substring(0, 30));
          await setDoc(doc(db, "fcm_tokens", tokenDocId), {
            token,
            updatedAt: new Date().toISOString(),
            userAgent: navigator.userAgent,
            role: "admin"
          });
        } catch (dbErr) {
          console.warn("Could not save FCM token to Firestore:", dbErr);
        }
      }

      // Listen for foreground FCM Push Messages
      onMessage(messaging, (payload) => {
        console.log("Foreground FCM Push Message received:", payload);
        playNotificationChime();
        
        const title = payload.notification?.title || "Nova Notificação LNS";
        const body = payload.notification?.body || "Um novo evento foi detetado no sistema.";
        sendDesktopNotification(title, { body });

        if (onForegroundMessage) {
          onForegroundMessage(payload);
        }
      });

      return token;
    }
  } catch (err: any) {
    console.error("FCM Initialization Error:", err);
  }
  return null;
}

// Subscribe to Firestore Real-Time budget & registration changes to trigger instant Push & Alerts
export function setupFirestoreRealtimeAdminPushNotifier(options: {
  onNewBudgetDetected?: (budget: BudgetRequest) => void;
  onNewUserDetected?: (user: { name: string; phone?: string; email?: string }) => void;
  onShowToast?: (message: string, type: "info" | "success" | "warning" | "error") => void;
}): () => void {
  if (!db) return () => {};

  let isInitialBudgetLoad = true;
  let isInitialUserLoad = true;
  let isInitialClientLoad = true;

  const knownBudgetIds = new Set<string>();
  const knownUserIds = new Set<string>();
  const knownClientIds = new Set<string>();

  // 1. Real-time Budget listener
  const unsubBudgets = onSnapshot(
    collection(db, "budgets"),
    (snapshot) => {
      if (isInitialBudgetLoad) {
        snapshot.docs.forEach((doc) => knownBudgetIds.add(doc.id));
        isInitialBudgetLoad = false;
        return;
      }

      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const budget = change.doc.data() as BudgetRequest;
          if (!knownBudgetIds.has(change.doc.id)) {
            knownBudgetIds.add(change.doc.id);

            // Push Notification & Sound Chime
            const title = "🚨 NOVO ORÇAMENTO DETECTADO!";
            const clientName = budget.name || "Novo Cliente";
            const projectType = budget.projectType || "Design";
            const body = `Cliente: ${clientName} | Categoria: ${projectType}`;
            
            playNotificationChime();
            sendDesktopNotification(title, { body });
            logActivity("budget_submission", title, body, clientName);

            if (options.onShowToast) {
              options.onShowToast(
                `⚡ NOVO ORÇAMENTO RECEBIDO: ${clientName} solicita ${projectType}!`,
                "warning"
              );
            }

            if (options.onNewBudgetDetected) {
              options.onNewBudgetDetected(budget);
            }
          }
        }
      });
    },
    (error) => {
      console.warn("Firestore Realtime Budget Push listener error:", error);
    }
  );

  // 2. Real-time Client listener
  const unsubClients = onSnapshot(
    collection(db, "clients"),
    (snapshot) => {
      if (isInitialClientLoad) {
        snapshot.docs.forEach((doc) => knownClientIds.add(doc.id));
        isInitialClientLoad = false;
        return;
      }

      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const clientData = change.doc.data();
          if (!knownClientIds.has(change.doc.id)) {
            knownClientIds.add(change.doc.id);

            const title = "👤 NOVO REGISTO DE CLIENTE!";
            const body = `Cliente ${clientData.name || "Sem Nome"} registou-se no Portal do Cliente. (${clientData.phone || 'Sem Telefone'})`;

            playNotificationChime();
            sendDesktopNotification(title, { body });
            logActivity("client_register", title, body, clientData.name);

            if (options.onShowToast) {
              options.onShowToast(
                `🎉 NOVO CLIENTE REGISTADO: ${clientData.name} (${clientData.phone}) acabou de se cadastrar!`,
                "info"
              );
            }

            if (options.onNewUserDetected) {
              options.onNewUserDetected({
                name: clientData.name,
                phone: clientData.phone
              });
            }
          }
        }
      });
    },
    (error) => {
      console.warn("Firestore Realtime Client Push listener error:", error);
    }
  );

  // 3. Real-time Users listener
  const unsubUsers = onSnapshot(
    collection(db, "users"),
    (snapshot) => {
      if (isInitialUserLoad) {
        snapshot.docs.forEach((doc) => knownUserIds.add(doc.id));
        isInitialUserLoad = false;
        return;
      }

      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const userData = change.doc.data() as UserProfile;
          if (!knownUserIds.has(change.doc.id)) {
            knownUserIds.add(change.doc.id);

            const title = "👤 NOVO REGISTO DE UTILIZADOR!";
            const body = `Utilizador ${userData.name || userData.email || "Novo Utilizador"} criou conta no sistema.`;

            playNotificationChime();
            sendDesktopNotification(title, { body });
            logActivity("client_register", title, body, userData.name);

            if (options.onShowToast) {
              options.onShowToast(
                `👤 NOVO UTILIZADOR REGISTADO: ${userData.name || userData.email}!`,
                "info"
              );
            }

            if (options.onNewUserDetected) {
              options.onNewUserDetected({
                name: userData.name,
                email: userData.email
              });
            }
          }
        }
      });
    },
    (error) => {
      console.warn("Firestore Realtime Users Push listener error:", error);
    }
  );

  return () => {
    unsubBudgets();
    unsubClients();
    unsubUsers();
  };
}

export interface PushAnnouncement {
  id: string;
  title: string;
  body: string;
  category: "Normal" | "Urgente" | "Promocional" | "Informativo";
  targetAudience: "all" | "clients" | "admins";
  createdAt: string;
  sentBy?: string;
  deliveredCount?: number;
}

/**
 * Sends and persists a custom push announcement to all connected clients in Firestore
 */
export async function sendPushAnnouncement(
  announcementData: Omit<PushAnnouncement, "id" | "createdAt">
): Promise<PushAnnouncement> {
  const id = `announcement-${Date.now()}`;
  const createdAt = new Date().toISOString();

  let tokensCount = 1;
  if (db) {
    try {
      const tokensSnap = await getDocs(collection(db, "fcm_tokens"));
      tokensCount = Math.max(1, tokensSnap.size);
    } catch (err) {
      console.warn("Could not query FCM tokens count:", err);
    }
  }

  const announcement: PushAnnouncement = {
    ...announcementData,
    id,
    createdAt,
    deliveredCount: tokensCount
  };

  if (db) {
    try {
      await setDoc(doc(db, "announcements", id), announcement);
    } catch (err) {
      console.error("Error saving announcement to Firestore:", err);
    }
  }

  // Also trigger local audio chime & desktop notification
  playNotificationChime();
  sendDesktopNotification(`📢 ${announcement.title}`, { body: announcement.body });
  logActivity("status_change", `Push Announcement: ${announcement.title}`, announcement.body, "Todos os Clientes");

  return announcement;
}

/**
 * Fetches recent push announcements from Firestore
 */
export async function fetchPushAnnouncements(): Promise<PushAnnouncement[]> {
  if (!db) return [];
  try {
    const q = query(collection(db, "announcements"), orderBy("createdAt", "desc"), limit(20));
    const snap = await getDocs(q);
    const results: PushAnnouncement[] = [];
    snap.forEach((d) => {
      results.push(d.data() as PushAnnouncement);
    });
    return results;
  } catch (err) {
    console.warn("Could not fetch announcements from Firestore, falling back:", err);
    return [];
  }
}

/**
 * Deletes a push announcement from Firestore
 */
export async function deletePushAnnouncementFromFirestore(id: string): Promise<void> {
  if (!db) return;
  try {
    await deleteDoc(doc(db, "announcements", id));
  } catch (err) {
    console.error("Error deleting announcement from Firestore:", err);
  }
}

/**
 * Listens for real-time announcements from Firestore
 */
export function setupFirestoreRealtimeAnnouncementsListener(
  onAnnouncement: (announcement: PushAnnouncement) => void
): () => void {
  if (!db) return () => {};

  let isInitial = true;
  const knownIds = new Set<string>();

  const unsub = onSnapshot(
    collection(db, "announcements"),
    (snapshot) => {
      if (isInitial) {
        snapshot.docs.forEach((d) => knownIds.add(d.id));
        isInitial = false;
        return;
      }

      snapshot.docChanges().forEach((change) => {
        if (change.type === "added") {
          const ann = change.doc.data() as PushAnnouncement;
          if (!knownIds.has(change.doc.id)) {
            knownIds.add(change.doc.id);
            playNotificationChime();
            sendDesktopNotification(`📢 ${ann.title}`, { body: ann.body });
            onAnnouncement(ann);
          }
        }
      });
    },
    (err) => {
      console.warn("Announcements real-time listener error:", err);
    }
  );

  return unsub;
}

