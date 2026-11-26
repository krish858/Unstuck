"use client";

import { create } from "zustand";
import { api } from "@/lib/api";
import type { Course, Me } from "@/lib/types";

type AuthState = {
  me: Me | null;
  courses: Course[];
  ready: boolean;
  load: () => Promise<void>;
  refreshMe: () => Promise<void>;
  updateHelper: (p: { enabled: boolean; courses: string[]; bio?: string }) => Promise<void>;
  logout: () => Promise<void>;
};

export const useAuth = create<AuthState>((set, get) => ({
  me: null,
  courses: [],
  ready: false,
  load: async () => {
    if (get().ready) return;
    try {
      const [me, courses] = await Promise.all([api<Me>("/api/auth/me"), api<Course[]>("/api/courses")]);
      set({ me, courses, ready: true });
    } catch {
      set({ me: null, ready: true });
    }
  },
  refreshMe: async () => set({ me: await api<Me>("/api/auth/me") }),
  updateHelper: async (p) => {
    const me = await api<Me>("/api/helper/profile", { method: "PATCH", body: p });
    set({ me });
  },
  logout: async () => {
    await api("/api/auth/logout", { method: "POST", body: {} });
    set({ me: null, ready: false });
  },
}));

export const courseName = (courses: Course[], code: string) => courses.find((c) => c.code === code)?.name ?? code;
