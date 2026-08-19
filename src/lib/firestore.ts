import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  deleteDoc, 
  getDoc, 
  updateDoc, 
  query, 
  where,
  onSnapshot
} from "firebase/firestore";
import { db, auth } from "../firebase";
import { PortfolioItem, BudgetRequest, AboutMe, UserProfile, CommentItem, AgendaEvent, DigitalContract } from "../types";
import { INITIAL_PORTFOLIO, INITIAL_COMMENTS } from "../data";

// Error structure required by system guidelines
enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMsg = error instanceof Error ? error.message : String(error);
  
  // If offline/unavailable or network connection failed, log a warning rather than fatal crash
  if (
    errMsg.includes('the client is offline') || 
    errMsg.includes('unavailable') || 
    errMsg.includes('offline') ||
    errMsg.includes('Could not reach Cloud Firestore backend') ||
    errMsg.includes('The operation could not be completed') ||
    errMsg.includes('Failed to get document because the client is offline')
  ) {
    console.warn(`Firestore operating in offline/cached fallback mode for [${operationType}] at ${path}:`, errMsg);
    return;
  }

  const errInfo: FirestoreErrorInfo = {
    error: errMsg,
    authInfo: {
      userId: auth?.currentUser?.uid || null,
      email: auth?.currentUser?.email || null,
      emailVerified: auth?.currentUser?.emailVerified || null,
      isAnonymous: auth?.currentUser?.isAnonymous || null,
      tenantId: auth?.currentUser?.tenantId || null,
      providerInfo: auth?.currentUser?.providerData?.map((provider: any) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.warn('Firestore Error: ', JSON.stringify(errInfo));
}

// ------------------ Portfolio Functions ------------------

export async function getPortfolioFromFirestore(): Promise<PortfolioItem[]> {
  if (!db) {
    console.warn("Firestore not initialized.");
    return [];
  }
  const path = 'portfolio';
  try {
    const snap = await getDocs(collection(db, path));
    if (snap.empty) {
      return [];
    }
    return snap.docs.map(doc => doc.data() as PortfolioItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return [];
  }
}

export function subscribeToPortfolio(onUpdate: (items: PortfolioItem[]) => void): () => void {
  if (!db) return () => {};
  const path = 'portfolio';
  try {
    const unsub = onSnapshot(
      collection(db, path),
      (snapshot) => {
        const items = snapshot.docs.map(d => d.data() as PortfolioItem);
        onUpdate(items);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsub;
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
    return () => {};
  }
}

export async function savePortfolioItem(item: PortfolioItem): Promise<void> {
  if (!db) return;
  const path = `portfolio/${item.id}`;
  try {
    await setDoc(doc(db, 'portfolio', item.id), item);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePortfolioItemFromFirestore(itemId: string): Promise<void> {
  if (!db) return;
  const path = `portfolio/${itemId}`;
  try {
    await deleteDoc(doc(db, 'portfolio', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------ Budgets Functions ------------------

export async function getBudgetsFromFirestore(): Promise<BudgetRequest[]> {
  if (!db) return [];
  const path = 'budgets';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map(doc => doc.data() as BudgetRequest);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function addBudgetRequestToFirestore(budget: BudgetRequest): Promise<void> {
  if (!db) return;
  const path = `budgets/${budget.id}`;
  try {
    await setDoc(doc(db, 'budgets', budget.id), budget);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBudgetStatusInFirestore(
  budgetId: string,
  status?: BudgetRequest['status'],
  budgetNum?: string,
  paymentStatus?: BudgetRequest['paymentStatus'],
  reminderData?: { reminderScheduled?: boolean; reminderDaysBefore?: number; reminderDate?: string },
  paymentMethod?: BudgetRequest['paymentMethod'],
  statusHistory?: BudgetRequest['statusHistory']
): Promise<void> {
  if (!db) return;
  const path = `budgets/${budgetId}`;
  try {
    const docRef = doc(db, 'budgets', budgetId);
    const updates: any = {};
    if (status !== undefined) updates.status = status;
    if (budgetNum !== undefined) updates.budgetNumber = budgetNum;
    if (paymentStatus !== undefined) updates.paymentStatus = paymentStatus;
    if (paymentMethod !== undefined) updates.paymentMethod = paymentMethod;
    if (statusHistory !== undefined) updates.statusHistory = statusHistory;
    updates.lastStatusUpdate = new Date().toISOString();
    if (reminderData) {
      if (reminderData.reminderScheduled !== undefined) updates.reminderScheduled = reminderData.reminderScheduled;
      if (reminderData.reminderDaysBefore !== undefined) updates.reminderDaysBefore = reminderData.reminderDaysBefore;
      if (reminderData.reminderDate !== undefined) updates.reminderDate = reminderData.reminderDate;
    }
    await updateDoc(docRef, updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getSingleBudgetFromFirestore(budgetId: string): Promise<BudgetRequest | null> {
  if (!db) return null;
  const path = `budgets/${budgetId}`;
  try {
    const docSnap = await getDoc(doc(db, 'budgets', budgetId));
    if (docSnap.exists()) {
      return docSnap.data() as BudgetRequest;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function deleteBudgetFromFirestore(budgetId: string): Promise<void> {
  if (!db) return;
  const path = `budgets/${budgetId}`;
  try {
    await deleteDoc(doc(db, 'budgets', budgetId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------ About Me / Profile Functions ------------------

export async function getAboutMeFromFirestore(): Promise<AboutMe | null> {
  if (!db) return null;
  const path = 'about_me/profile';
  try {
    const docSnap = await getDoc(doc(db, 'about_me', 'profile'));
    if (docSnap.exists()) {
      return docSnap.data() as AboutMe;
    }
    return null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export async function saveAboutMeToFirestore(profile: AboutMe): Promise<void> {
  if (!db) return;
  const path = 'about_me/profile';
  try {
    await setDoc(doc(db, 'about_me', 'profile'), profile);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveUserProfileInFirestore(userId: string, email: string, name: string): Promise<void> {
  const profile: UserProfile = {
    id: userId,
    name: name.trim(),
    email: email.trim(),
    createdAt: new Date().toISOString()
  };

  // Sync to local storage for instant fallback
  try {
    const savedStr = localStorage.getItem("lns_registered_users");
    const existing: UserProfile[] = savedStr ? JSON.parse(savedStr) : [];
    const idx = existing.findIndex(u => u.id === userId || u.email === email);
    if (idx >= 0) {
      existing[idx] = { ...existing[idx], ...profile };
    } else {
      existing.push(profile);
    }
    localStorage.setItem("lns_registered_users", JSON.stringify(existing));
    window.dispatchEvent(new Event("lns_clients_updated"));
  } catch (e) {}

  if (!db) return;
  const path = `users/${userId}`;
  try {
    await setDoc(doc(db, 'users', userId), profile);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function getRegisteredClientsFromFirestore(): Promise<UserProfile[]> {
  if (!db) return [];
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map(doc => doc.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function updateUserTimezoneInFirestore(userId: string, timezone: string): Promise<void> {
  if (!db) return;
  const path = `users/${userId}`;
  try {
    await updateDoc(doc(db, 'users', userId), { timezone });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ------------------ Biometric Clients Functions ------------------

export interface ClientAccount {
  name: string;
  phone: string;
  pin: string;
  biometricEnabled?: boolean;
  createdAt?: string;
  savePinEnabled?: boolean;
}

export async function getClientsFromFirestore(): Promise<ClientAccount[]> {
  if (!db) return [];
  const path = 'clients';
  try {
    const snap = await getDocs(collection(db, 'clients'));
    return snap.docs.map(doc => doc.data() as ClientAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function saveClientToFirestore(client: ClientAccount): Promise<void> {
  const cleanPhone = client.phone.trim();
  const sanitizedDocId = encodeURIComponent(cleanPhone.replace(/\//g, "_")) || `client_${Date.now()}`;
  const cleanClient = {
    name: client.name.trim(),
    phone: cleanPhone,
    pin: client.pin,
    biometricEnabled: !!client.biometricEnabled,
    createdAt: client.createdAt || new Date().toISOString()
  };

  // Sync to local storage for instant fallback
  try {
    const savedStr = localStorage.getItem("lns_client_accounts");
    const existing: ClientAccount[] = savedStr ? JSON.parse(savedStr) : [];
    const idx = existing.findIndex(c => c.phone === cleanPhone);
    if (idx >= 0) {
      existing[idx] = { ...existing[idx], ...cleanClient };
    } else {
      existing.push(cleanClient);
    }
    localStorage.setItem("lns_client_accounts", JSON.stringify(existing));
    window.dispatchEvent(new Event("lns_clients_updated"));
  } catch (e) {}

  if (!db) return;
  const path = `clients/${sanitizedDocId}`;
  try {
    await setDoc(doc(db, 'clients', sanitizedDocId), cleanClient);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToClientsInFirestore(
  onUpdate: (clients: ClientAccount[]) => void
): () => void {
  if (!db) return () => {};
  const path = 'clients';
  try {
    const q = collection(db, 'clients');
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const clients = snapshot.docs.map(doc => doc.data() as ClientAccount);
        onUpdate(clients);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return () => {};
  }
}

export async function deleteClientAccountFromFirestore(phone: string): Promise<void> {
  const cleanPhone = phone.trim();
  const sanitizedDocId = encodeURIComponent(cleanPhone.replace(/\//g, "_"));

  try {
    const savedStr = localStorage.getItem("lns_client_accounts");
    if (savedStr) {
      const existing: ClientAccount[] = JSON.parse(savedStr);
      const updated = existing.filter(c => c.phone.trim() !== cleanPhone);
      localStorage.setItem("lns_client_accounts", JSON.stringify(updated));
      window.dispatchEvent(new Event("lns_clients_updated"));
    }
  } catch (e) {}

  if (!db) return;
  const path = `clients/${sanitizedDocId}`;
  try {
    await deleteDoc(doc(db, 'clients', sanitizedDocId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteUserProfileFromFirestore(userId: string, email?: string): Promise<void> {
  try {
    const savedStr = localStorage.getItem("lns_registered_users");
    if (savedStr) {
      const existing: UserProfile[] = JSON.parse(savedStr);
      const updated = existing.filter(u => u.id !== userId && (!email || u.email !== email));
      localStorage.setItem("lns_registered_users", JSON.stringify(updated));
      window.dispatchEvent(new Event("lns_clients_updated"));
    }
  } catch (e) {}

  if (!db) return;
  const path = `users/${userId}`;
  try {
    await deleteDoc(doc(db, 'users', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToUsersInFirestore(
  onUpdate: (users: UserProfile[]) => void
): () => void {
  if (!db) return () => {};
  const path = 'users';
  try {
    const q = collection(db, 'users');
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const users = snapshot.docs.map(doc => doc.data() as UserProfile);
        onUpdate(users);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return () => {};
  }
}

// ------------------ Comments / Testimonials Functions ------------------

export async function getCommentsFromFirestore(): Promise<CommentItem[]> {
  if (!db) {
    console.warn("Firestore not initialized. Returning INITIAL_COMMENTS.");
    return INITIAL_COMMENTS;
  }
  const path = 'comments';
  try {
    const snap = await getDocs(collection(db, path));
    if (snap.empty) {
      // Seed initial comments if collection is empty
      for (const item of INITIAL_COMMENTS) {
        await setDoc(doc(db, path, item.id), item);
      }
      return INITIAL_COMMENTS;
    }
    return snap.docs.map(doc => doc.data() as CommentItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return INITIAL_COMMENTS;
  }
}

export async function addCommentToFirestore(comment: CommentItem): Promise<void> {
  if (!db) return;
  const path = `comments/${comment.id}`;
  try {
    await setDoc(doc(db, 'comments', comment.id), comment);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function likeCommentInFirestore(commentId: string, currentLikes: number): Promise<number> {
  const newLikes = (currentLikes || 0) + 1;
  if (!db) return newLikes;
  const path = `comments/${commentId}`;
  try {
    await updateDoc(doc(db, 'comments', commentId), { likes: newLikes });
    return newLikes;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
    return newLikes;
  }
}

export async function deleteCommentFromFirestore(commentId: string): Promise<void> {
  if (!db) return;
  const path = `comments/${commentId}`;
  try {
    await deleteDoc(doc(db, 'comments', commentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------ Agenda / Cronograma Events Functions ------------------

export async function getAgendaEventsFromFirestore(): Promise<AgendaEvent[]> {
  if (!db) return [];
  const path = 'agenda_events';
  try {
    const snap = await getDocs(collection(db, 'agenda_events'));
    return snap.docs.map(doc => doc.data() as AgendaEvent);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return [];
  }
}

export async function saveAgendaEventToFirestore(event: AgendaEvent): Promise<void> {
  if (!db) return;
  const path = `agenda_events/${event.id}`;
  try {
    await setDoc(doc(db, 'agenda_events', event.id), event);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAgendaEventFromFirestore(eventId: string): Promise<void> {
  if (!db) return;
  const path = `agenda_events/${eventId}`;
  try {
    await deleteDoc(doc(db, 'agenda_events', eventId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ------------------ Digital Contracts Functions ------------------

export async function getContractsFromFirestore(): Promise<DigitalContract[]> {
  if (!db) {
    try {
      const saved = localStorage.getItem("lns_digital_contracts");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }
  const path = 'contracts';
  try {
    const snap = await getDocs(collection(db, 'contracts'));
    const list = snap.docs.map(doc => doc.data() as DigitalContract);
    try {
      localStorage.setItem("lns_digital_contracts", JSON.stringify(list));
    } catch {}
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    try {
      const saved = localStorage.getItem("lns_digital_contracts");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  }
}

export async function saveContractToFirestore(contract: DigitalContract): Promise<void> {
  // Always update local storage for immediate fallback
  try {
    const saved = localStorage.getItem("lns_digital_contracts");
    const list: DigitalContract[] = saved ? JSON.parse(saved) : [];
    const idx = list.findIndex(c => c.id === contract.id);
    if (idx >= 0) {
      list[idx] = contract;
    } else {
      list.push(contract);
    }
    localStorage.setItem("lns_digital_contracts", JSON.stringify(list));
    window.dispatchEvent(new Event("lns_contracts_updated"));
  } catch (e) {}

  if (!db) return;
  const path = `contracts/${contract.id}`;
  try {
    await setDoc(doc(db, 'contracts', contract.id), contract);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteContractFromFirestore(contractId: string): Promise<void> {
  try {
    const saved = localStorage.getItem("lns_digital_contracts");
    if (saved) {
      const list: DigitalContract[] = JSON.parse(saved);
      const updated = list.filter(c => c.id !== contractId);
      localStorage.setItem("lns_digital_contracts", JSON.stringify(updated));
      window.dispatchEvent(new Event("lns_contracts_updated"));
    }
  } catch (e) {}

  if (!db) return;
  const path = `contracts/${contractId}`;
  try {
    await deleteDoc(doc(db, 'contracts', contractId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToContractsInFirestore(
  onUpdate: (contracts: DigitalContract[]) => void
): () => void {
  if (!db) return () => {};
  const path = 'contracts';
  try {
    const q = collection(db, 'contracts');
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const contracts = snapshot.docs.map(doc => doc.data() as DigitalContract);
        try {
          localStorage.setItem("lns_digital_contracts", JSON.stringify(contracts));
        } catch {}
        onUpdate(contracts);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
    return () => {};
  }
}


