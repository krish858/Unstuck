"use client";

import { create } from "zustand";
import { api, qs } from "@/lib/api";
import type { FeedItem } from "@/lib/types";

type HelperState = {
  enabled: boolean;
  items: FeedItem[];
  course: string;
  q: string;
  loading: boolean;
  setCourse: (c: string) => void;
  setQ: (q: string) => void;
  fetchFeed: () => Promise<void>;
  claim: (id: string) => Promise<void>;
};

export const useHelper = create<HelperState>((set, get) => ({
  enabled: false,
  items: [],
  course: "",
  q: "",
  loading: true,
  setCourse: (course) => {
    set({ course });
    get().fetchFeed();
  },
  setQ: (q) => set({ q }),
  fetchFeed: async () => {
    set({ loading: true });
    try {
      const { course, q } = get();
      const res = await api<{ enabled: boolean; items: FeedItem[] }>(`/api/helper/feed${qs({ course, q })}`);
      set({ enabled: res.enabled, items: res.items });
    } finally {
      set({ loading: false });
    }
  },
  claim: async (id) => {
    await api(`/api/doubts/${id}/claim`, { body: {} });
  },
}));
