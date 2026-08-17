import React, { createContext, useContext, useState, useEffect } from "react";
import { Language, Translations, translations } from "../translations";

export type Theme = "light" | "dark" | "system";

interface LanguageThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  language: Language;
  setLanguage: (lang: Language) => void;
  t: Translations;
}

const LanguageThemeContext = createContext<LanguageThemeContextType | undefined>(undefined);

export function LanguageThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    const saved = localStorage.getItem("lns_theme_preference");
    return (saved as Theme) || "system";
  });

  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem("lns_lang_preference");
    return (saved as Language) || "pt";
  });

  // Apply theme settings
  useEffect(() => {
    const root = window.document.documentElement;
    
    const applyTheme = () => {
      if (theme === "dark") {
        root.classList.add("dark");
      } else if (theme === "light") {
        root.classList.remove("dark");
      } else {
        // System preference
        const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        if (systemPrefersDark) {
          root.classList.add("dark");
        } else {
          root.classList.remove("dark");
        }
      }
    };

    applyTheme();

    // Listener for system changes when theme is "system"
    if (theme === "system") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      const handleSystemChange = () => {
        applyTheme();
      };
      
      // Support older browsers alongside modern ones
      if (mediaQuery.addEventListener) {
        mediaQuery.addEventListener("change", handleSystemChange);
      } else {
        mediaQuery.addListener(handleSystemChange);
      }
      
      return () => {
        if (mediaQuery.removeEventListener) {
          mediaQuery.removeEventListener("change", handleSystemChange);
        } else {
          mediaQuery.removeListener(handleSystemChange);
        }
      };
    }
  }, [theme]);

  // Handle setting updates
  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    localStorage.setItem("lns_theme_preference", newTheme);
  };

  const setLanguage = (newLang: Language) => {
    setLanguageState(newLang);
    localStorage.setItem("lns_lang_preference", newLang);
  };

  const t = translations[language];

  return (
    <LanguageThemeContext.Provider value={{ theme, setTheme, language, setLanguage, t }}>
      {children}
    </LanguageThemeContext.Provider>
  );
}

export function useLanguageTheme() {
  const context = useContext(LanguageThemeContext);
  if (!context) {
    throw new Error("useLanguageTheme must be used within a LanguageThemeProvider");
  }
  return context;
}
