import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { en, type MessageKey } from "./en.js";
import { zh } from "./zh.js";

export type Locale = "zh" | "en";

const dictionaries: Record<Locale, Record<MessageKey, string>> = { en, zh };

type I18nCtx = {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: MessageKey, vars?: Record<string, string | number>) => string;
};

const Ctx = createContext<I18nCtx | null>(null);

export function LocaleProvider({
  children,
  initial = "zh",
}: {
  children: ReactNode;
  initial?: Locale;
}) {
  const [locale, setLocale] = useState<Locale>(() => {
    try {
      const saved = localStorage.getItem("fe-locale");
      if (saved === "en" || saved === "zh") return saved;
    } catch {
      /* ignore */
    }
    return initial;
  });

  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => {
      let s = dictionaries[locale][key] ?? dictionaries.en[key] ?? key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.replace(`{${k}}`, String(v));
        }
      }
      return s;
    },
    [locale],
  );

  const value = useMemo(
    () => ({
      locale,
      setLocale: (l: Locale) => {
        setLocale(l);
        try {
          localStorage.setItem("fe-locale", l);
        } catch {
          /* ignore */
        }
      },
      t,
    }),
    [locale, t],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useI18n must be inside LocaleProvider");
  return ctx;
}

export type { MessageKey };
