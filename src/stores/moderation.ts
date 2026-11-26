"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import type { Answer, Doubt } from "@/lib/types";

export type PendingAnswer = Omit<Answer, "doubt"> & {
  doubt: { _id: string; title: string; course: string; topic: string; status: string };
};

type Queue = {
  pendingAnswers: PendingAnswer[];
  flagged: Doubt[];
  repeats: Doubt[];
  publishable: Doubt[];
  counts: { pending: number; flagged: number; repeats: number; publishable: number; published: number };
};

type ModerationState = {
  queue: Queue | null;
  loading: boolean;
  fetchQueue: () => Promise<void>;
  moderateAnswer: (id: string, action: "approve" | "endorse" | "reject", note?: string) => Promise<void>;
  moderateDoubt: (id: string, body: { action: string; originalId?: string; note?: string }) => Promise<void>;
};

export const useModeration = create<ModerationState>((set, get) => ({
  queue: null,
  loading: true,
  fetchQueue: async () => {
    set({ loading: get().queue === null });
    try {
      set({ queue: await api<Queue>("/api/moderation/queue") });
    } finally {
      set({ loading: false });
    }
  },
  moderateAnswer: async (id, action, note) => {
    await api(`/api/moderation/answers/${id}`, { body: { action, note } });
    const q = get().queue;
    if (q) {
      const pendingAnswers = q.pendingAnswers.filter((a) => a._id !== id);
      set({ queue: { ...q, pendingAnswers, counts: { ...q.counts, pending: pendingAnswers.length } } });
    }
    get().fetchQueue();
  },
  moderateDoubt: async (id, body) => {
    await api(`/api/moderation/doubts/${id}`, { body });
    await get().fetchQueue();
  },
}));
