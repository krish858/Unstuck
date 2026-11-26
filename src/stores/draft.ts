"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

// Persisted so a half-written 2 a.m. doubt survives a refresh or a closed tab.
type Draft = { title: string; body: string; course: string; topic: string };
type DraftState = Draft & {
  set: <K extends keyof Draft>(k: K, v: Draft[K]) => void;
  reset: () => void;
};

const empty: Draft = { title: "", body: "", course: "", topic: "" };

export const useDraft = create<DraftState>()(
  persist(
    (set) => ({
      ...empty,
      set: (k, v) => set({ [k]: v } as Partial<Draft>),
      reset: () => set(empty),
    }),
    // Rehydrated manually on mount (see /doubts/new) to avoid SSR hydration mismatches.
    { name: "sq3-doubt-draft", skipHydration: true }
  )
);
