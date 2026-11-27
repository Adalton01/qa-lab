"use client";

import { useEffect, useState } from "react";

const STORAGE_KEY = "qa-lab:accessibility";
const FONT_SCALES = [0.9, 1, 1.15, 1.3];

type Theme = "dark" | "light";
type AccessibilityPrefs = {
  fontScaleIndex: number;
  highContrast: boolean;
  theme: Theme;
};

const DEFAULT_PREFS: AccessibilityPrefs = {
  fontScaleIndex: 1,
  highContrast: false,
  theme: "dark",
};

function applyPrefs(prefs: AccessibilityPrefs) {
  const root = document.documentElement;
  const scale = FONT_SCALES[prefs.fontScaleIndex] ?? 1;
  root.style.setProperty("--font-scale", String(scale));
  if (prefs.highContrast) root.setAttribute("data-contrast", "high");
  else root.removeAttribute("data-contrast");
  root.setAttribute("data-theme", prefs.theme);
}

function readStoredPrefs(): AccessibilityPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPrefs>;
    return {
      fontScaleIndex:
        typeof parsed.fontScaleIndex === "number" &&
        parsed.fontScaleIndex >= 0 &&
        parsed.fontScaleIndex < FONT_SCALES.length
          ? parsed.fontScaleIndex
          : DEFAULT_PREFS.fontScaleIndex,
      highContrast: Boolean(parsed.highContrast),
      theme: parsed.theme === "light" ? "light" : "dark",
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function AccessibilityControls() {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(DEFAULT_PREFS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = readStoredPrefs();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(stored);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    applyPrefs(prefs);
  }, [prefs, hydrated]);

  function update(next: AccessibilityPrefs) {
    setPrefs(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Preferências aplicadas apenas nesta sessão.
    }
  }

  const atMin = prefs.fontScaleIndex === 0;
  const atMax = prefs.fontScaleIndex === FONT_SCALES.length - 1;

  return (
    <div
      className="flex flex-wrap items-center gap-2"
      aria-label="Controles de acessibilidade e tema"
      role="group"
    >
      <span className="text-sm text-text-secondary">Acessibilidade</span>
      <button
        type="button"
        className="rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-sm font-medium text-text-primary transition hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
        onClick={() =>
          update({
            ...prefs,
            fontScaleIndex: Math.max(0, prefs.fontScaleIndex - 1),
          })
        }
        disabled={atMin}
        aria-label="Diminuir tamanho da fonte"
        title="Diminuir tamanho da fonte (A−)"
      >
        A−
      </button>
      <button
        type="button"
        className="rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-sm font-medium text-text-primary transition hover:bg-surface-elevated"
        onClick={() => update({ ...prefs, fontScaleIndex: 1 })}
        aria-label="Tamanho padrão da fonte"
        title="Tamanho padrão da fonte (A)"
      >
        A
      </button>
      <button
        type="button"
        className="rounded-md border border-border-strong bg-surface px-2.5 py-1.5 text-sm font-medium text-text-primary transition hover:bg-surface-elevated disabled:cursor-not-allowed disabled:opacity-40"
        onClick={() =>
          update({
            ...prefs,
            fontScaleIndex: Math.min(FONT_SCALES.length - 1, prefs.fontScaleIndex + 1),
          })
        }
        disabled={atMax}
        aria-label="Aumentar tamanho da fonte"
        title="Aumentar tamanho da fonte (A+)"
      >
        A+
      </button>
      <button
        type="button"
        className="rounded-md border border-border-strong bg-surface px-3 py-1.5 text-sm font-medium text-text-primary transition hover:bg-surface-elevated"
        onClick={() => update({ ...prefs, highContrast: !prefs.highContrast })}
        aria-pressed={prefs.highContrast}
        aria-label="Alternar alto contraste"
        title="Alternar alto contraste"
      >
        Alto contraste: {prefs.highContrast ? "ligado" : "desligado"}
      </button>
      <button
        type="button"
        className="rounded-md border border-border-strong bg-surface px-3 py-1.5 text-sm font-medium text-text-primary transition hover:bg-surface-elevated"
        onClick={() => update({ ...prefs, theme: prefs.theme === "dark" ? "light" : "dark" })}
        aria-pressed={prefs.theme === "light"}
        aria-label={prefs.theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
        title={prefs.theme === "dark" ? "Ativar tema claro" : "Ativar tema escuro"}
      >
        Tema: {prefs.theme === "dark" ? "escuro" : "claro"}
      </button>
    </div>
  );
}
