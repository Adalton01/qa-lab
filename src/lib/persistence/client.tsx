"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { UserProgressState } from "@/types";
import { createDefaultState, loadState, saveState } from "./storage";

type ProgressContextValue = {
  state: UserProgressState;
  ready: boolean;
  error: string | null;
  update: (updater: (prev: UserProgressState) => UserProgressState) => void;
  replace: (next: UserProgressState) => void;
};

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<UserProgressState>(() => createDefaultState());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const loaded = loadState();
        setState(loaded);
        setError(null);
      } catch {
        setError("Falha ao carregar dados salvos. Um estado inicial será usado.");
      } finally {
        setReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const persist = useCallback((next: UserProgressState) => {
    const res = saveState(next);
    if (!res.ok) setError("Não foi possível salvar os dados localmente.");
    else setError(null);
  }, []);

  const update = useCallback(
    (updater: (prev: UserProgressState) => UserProgressState) => {
      setState((prev) => {
        const next = updater(prev);
        persist(next);
        return next;
      });
    },
    [persist],
  );

  const replace = useCallback(
    (next: UserProgressState) => {
      setState(next);
      persist(next);
    },
    [persist],
  );

  const value = useMemo(() => ({ state, ready, error, update, replace }), [state, ready, error, update, replace]);

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error("useProgress must be used within ProgressProvider");
  return ctx;
}
