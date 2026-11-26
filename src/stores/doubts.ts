"use client";

import { create } from "zustand";
import { api, qs } from "@/lib/api";
import type { Answer, Doubt } from "@/lib/types";

type Detail = { doubt: Doubt; answers: Answer[] };

type DoubtState = {
  // Module 1 — my doubts & status tracking
  mine: Doubt[];
  filter: string;
  loadingMine: boolean;
  setFilter: (f: string) => void;
  fetchMine: () => Promise<void>;
  create: (d: { title: string; body: string; course: string; topic: string }) => Promise<Doubt>;

  // Detail view (shared across modules)
  detail: Detail | null;
  loadingDetail: boolean;
  fetchDetail: (id: string, silent?: boolean) => Promise<void>;
  accept: (doubtId: string, answerId: string) => Promise<void>;
  answer: (doubtId: string, body: string) => Promise<void>;
  vote: (answerId: string, myId: string) => Promise<void>;
  claim: (doubtId: string) => Promise<void>;
  release: (doubtId: string) => Promise<void>;
  flag: (doubtId: string, reason: string) => Promise<void>;
};

export const useDoubts = create<DoubtState>((set, get) => ({
  mine: [],
  filter: "all",
  loadingMine: false,
  setFilter: (filter) => {
    set({ filter });
    get().fetchMine();
  },
  fetchMine: async () => {
    set({ loadingMine: true });
    try {
      set({ mine: await api<Doubt[]>(`/api/doubts${qs({ status: get().filter })}`) });
    } finally {
      set({ loadingMine: false });
    }
  },
  create: async (d) => {
    const doubt = await api<Doubt>("/api/doubts", { body: d });
    set({ mine: [doubt, ...get().mine] });
    return doubt;
  },

  detail: null,
  loadingDetail: false,
  fetchDetail: async (id, silent) => {
    if (!silent) set({ loadingDetail: true, detail: get().detail?.doubt._id === id ? get().detail : null });
    try {
      set({ detail: await api<Detail>(`/api/doubts/${id}`) });
    } finally {
      set({ loadingDetail: false });
    }
  },
  accept: async (doubtId, answerId) => {
    await api(`/api/doubts/${doubtId}/accept`, { body: { answerId } });
    await get().fetchDetail(doubtId, true);
  },
  answer: async (doubtId, body) => {
    await api(`/api/doubts/${doubtId}/answers`, { body: { body } });
    await get().fetchDetail(doubtId, true);
  },
  vote: async (answerId, myId) => {
    const d = get().detail;
    // Optimistic toggle
    if (d) {
      set({
        detail: {
          ...d,
          answers: d.answers.map((a) =>
            a._id !== answerId
              ? a
              : { ...a, votes: a.votes.includes(myId) ? a.votes.filter((v) => v !== myId) : [...a.votes, myId] }
          ),
        },
      });
    }
    try {
      await api(`/api/answers/${answerId}/vote`, { body: {} });
    } catch (e) {
      if (d) set({ detail: d });
      throw e;
    }
  },
  claim: async (doubtId) => {
    await api(`/api/doubts/${doubtId}/claim`, { body: {} });
    await get().fetchDetail(doubtId, true);
  },
  release: async (doubtId) => {
    await api(`/api/doubts/${doubtId}/claim`, { method: "DELETE" });
    await get().fetchDetail(doubtId, true);
  },
  flag: async (doubtId, reason) => {
    await api(`/api/doubts/${doubtId}/flag`, { body: { reason } });
    await get().fetchDetail(doubtId, true);
  },
}));
