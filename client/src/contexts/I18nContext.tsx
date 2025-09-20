import { createContext, useContext, useState, useEffect } from 'react';
import type { Locale, TranslationKey } from '@/lib/i18n';
import { getTranslation, interpolate } from '@/lib/i18n';

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

interface I18nProviderProps {
  children: React.ReactNode;
  defaultLocale?: Locale;
}

const LOCALE_STORAGE_KEY = 'frigate-locale';

export function I18nProvider({ children, defaultLocale = 'en' }: I18nProviderProps) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    // Get saved locale from localStorage or use default
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY) as Locale;
    return saved && ['en', 'es'].includes(saved) ? saved : defaultLocale;
  });

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem(LOCALE_STORAGE_KEY, newLocale);
  };

  const t = (key: TranslationKey, params?: Record<string, string | number>): string => {
    const translation = getTranslation(locale, key);
    return params ? interpolate(translation, params) : translation;
  };

  // Update document language attribute
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const value = {
    locale,
    setLocale,
    t,
  };

  return (
    <I18nContext.Provider value={value}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (context === undefined) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
}