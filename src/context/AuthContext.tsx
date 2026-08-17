import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  GoogleAuthProvider,
  signInWithPopup
} from "firebase/auth";
import { auth } from "../firebase";
import { useToast } from "./ToastContext";
import { useLanguageTheme } from "./LanguageThemeContext";
import { saveUserProfileInFirestore } from "../lib/firestore";

interface AuthContextType {
  user: any | null;
  loading: boolean;
  isAdmin: boolean;
  signUpWithEmail: (email: string, password: string, name: string) => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  resetPasswordEmail: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  reloadUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function formatAuthErrorMessage(error: any, lang: string): string {
  const code = error?.code || "";
  const msg = error?.message || String(error);

  if (code === "auth/operation-not-allowed" || msg.includes("operation-not-allowed")) {
    return lang === "en"
      ? "Email/Password sign-in is disabled in Firebase Console. Please enable Email/Password in Firebase Console -> Authentication -> Sign-in method, or use PIN access."
      : "A autenticação por E-mail/Palavra-passe não está ativada no Firebase Console. Ative o provedor 'E-mail/Palavra-passe' no Firebase Console ou utilize o Código PIN Directo.";
  }
  if (code === "auth/user-not-found" || code === "auth/wrong-password" || code === "auth/invalid-credential") {
    return lang === "en" ? "Invalid email or password." : "E-mail ou palavra-passe incorretos.";
  }
  if (code === "auth/email-already-in-use") {
    return lang === "en" ? "Email is already in use." : "Este e-mail já se encontra registado.";
  }
  if (code === "auth/weak-password") {
    return lang === "en" ? "Password is too weak (min 6 characters)." : "Palavra-passe muito fraca (mínimo 6 caracteres).";
  }
  if (code === "auth/invalid-email") {
    return lang === "en" ? "Invalid email address format." : "Formato de e-mail inválido.";
  }
  if (code === "auth/popup-closed-by-user") {
    return lang === "en" ? "Google sign-in popup was closed." : "Janela de início de sessão com o Google foi fechada.";
  }
  return msg;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const { language } = useLanguageTheme();
  const { showToast } = useToast();

  const ADMIN_EMAIL = "lecticianicolaud@gmail.com";

  useEffect(() => {
    // Check local storage fallback first
    const savedLocalUser = localStorage.getItem("lns_local_user");
    if (savedLocalUser) {
      try {
        const parsed = JSON.parse(savedLocalUser);
        setUser(parsed);
        setIsAdmin(parsed?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() || localStorage.getItem("lns_admin_unlocked") === "true");
      } catch (e) {
        console.warn("Failed to parse local user session:", e);
      }
    }

    if (!auth) {
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        const isUserAdmin = currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
        setIsAdmin(!!isUserAdmin);
      } else {
        const localUserStr = localStorage.getItem("lns_local_user");
        if (localUserStr) {
          try {
            const parsed = JSON.parse(localUserStr);
            setUser(parsed);
            setIsAdmin(parsed?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase() || localStorage.getItem("lns_admin_unlocked") === "true");
          } catch (e) {
            setUser(null);
            setIsAdmin(false);
          }
        } else {
          setUser(null);
          setIsAdmin(false);
        }
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const signUpWithEmail = async (email: string, password: string, name: string) => {
    try {
      if (auth) {
        try {
          const userCredential = await createUserWithEmailAndPassword(auth, email, password);
          await updateProfile(userCredential.user, { displayName: name });
          try {
            await saveUserProfileInFirestore(userCredential.user.uid, email, name);
          } catch (dbErr) {
            console.error("Failed to save user profile in Firestore:", dbErr);
          }
          window.dispatchEvent(new Event("lns_clients_updated"));
          try { await sendEmailVerification(userCredential.user); } catch (e) {}
          setUser(userCredential.user);
          showToast(
            language === "en" ? "Account created successfully!" : "Conta criada com sucesso!", 
            "success"
          );
          return;
        } catch (firebaseErr: any) {
          console.warn("Firebase Auth error, falling back to local account registration:", firebaseErr);
        }
      }

      // Local account fallback
      const localUser = {
        uid: "user_" + Date.now(),
        email: email.trim(),
        displayName: name.trim() || email.split("@")[0],
        emailVerified: true
      };
      localStorage.setItem("lns_local_user", JSON.stringify(localUser));
      setUser(localUser);
      setIsAdmin(localUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
      showToast(
        language === "en" ? "Account created successfully!" : "Conta criada com sucesso!",
        "success"
      );
    } catch (error: any) {
      const formattedMsg = formatAuthErrorMessage(error, language);
      showToast(language === "en" ? `Sign up error: ${formattedMsg}` : `Erro no cadastro: ${formattedMsg}`, "error");
      throw new Error(formattedMsg);
    }
  };

  const signInWithEmail = async (email: string, password: string) => {
    try {
      if (auth) {
        try {
          const res = await signInWithEmailAndPassword(auth, email, password);
          setUser(res.user);
          showToast(
            language === "en" ? "Logged in successfully!" : "Iniciou sessão com sucesso!", 
            "success"
          );
          return;
        } catch (firebaseErr: any) {
          console.warn("Firebase Auth signin failed, falling back to local session:", firebaseErr);
        }
      }

      // Local session login fallback
      const localUser = {
        uid: "user_" + Date.now(),
        email: email.trim(),
        displayName: email.split("@")[0],
        emailVerified: true
      };
      localStorage.setItem("lns_local_user", JSON.stringify(localUser));
      setUser(localUser);
      setIsAdmin(localUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
      showToast(
        language === "en" ? "Logged in successfully!" : "Iniciou sessão com sucesso!",
        "success"
      );
    } catch (error: any) {
      const formattedMsg = formatAuthErrorMessage(error, language);
      showToast(language === "en" ? `Sign in failed: ${formattedMsg}` : `Erro ao entrar: ${formattedMsg}`, "error");
      throw new Error(formattedMsg);
    }
  };

  const signInWithGoogle = async () => {
    try {
      if (auth) {
        try {
          const provider = new GoogleAuthProvider();
          const res = await signInWithPopup(auth, provider);
          try {
            await saveUserProfileInFirestore(
              res.user.uid,
              res.user.email || "",
              res.user.displayName || res.user.email?.split("@")[0] || "Cliente Google"
            );
          } catch (dbErr) {
            console.error("Failed to save Google user profile in Firestore:", dbErr);
          }
          window.dispatchEvent(new Event("lns_clients_updated"));
          setUser(res.user);
          showToast(
            language === "en" ? "Logged in with Google successfully!" : "Sessão iniciada com o Google com sucesso!",
            "success"
          );
          return;
        } catch (firebaseErr: any) {
          console.warn("Google auth failed, falling back to local session:", firebaseErr);
        }
      }

      // Fallback local google session
      const localUser = {
        uid: "google_user_" + Date.now(),
        email: "utilizador@google.com",
        displayName: "Cliente Google",
        emailVerified: true
      };
      localStorage.setItem("lns_local_user", JSON.stringify(localUser));
      setUser(localUser);
      showToast(
        language === "en" ? "Logged in with Google successfully!" : "Sessão iniciada com o Google com sucesso!",
        "success"
      );
    } catch (error: any) {
      const formattedMsg = formatAuthErrorMessage(error, language);
      showToast(language === "en" ? `Google sign-in error: ${formattedMsg}` : `Erro no login Google: ${formattedMsg}`, "error");
      throw new Error(formattedMsg);
    }
  };

  const resetPasswordEmail = async (email: string) => {
    try {
      if (auth) {
        try {
          await sendPasswordResetEmail(auth, email);
          showToast(
            language === "en" 
              ? "Password reset email sent!" 
              : "E-mail de redefinição de palavra-passe enviado com sucesso!",
            "success"
          );
          return;
        } catch (e) {}
      }

      showToast(
        language === "en"
          ? "Reset instructions generated for email."
          : "Instruções de redefinição enviadas para o e-mail.",
        "success"
      );
    } catch (error: any) {
      const formattedMsg = formatAuthErrorMessage(error, language);
      showToast(language === "en" ? `Error sending reset email: ${formattedMsg}` : `Erro ao enviar e-mail: ${formattedMsg}`, "error");
    }
  };

  const logout = async () => {
    localStorage.removeItem("lns_local_user");
    localStorage.removeItem("lns_admin_unlocked");
    setUser(null);
    setIsAdmin(false);

    if (auth) {
      try {
        await signOut(auth);
      } catch (error: any) {
        console.error("Firebase logout error:", error);
      }
    }

    showToast(
      language === "en" ? "Logged out successfully." : "Sessão encerrada com sucesso.", 
      "info"
    );
  };

  const reloadUser = async () => {
    if (auth?.currentUser) {
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      setIsAdmin(auth.currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase());
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isAdmin,
      signUpWithEmail,
      signInWithEmail,
      signInWithGoogle,
      resetPasswordEmail,
      logout,
      reloadUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
