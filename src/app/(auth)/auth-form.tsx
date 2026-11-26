"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";

const DEMO = [
  { label: "Aarav", who: "student", email: "aarav@demo.edu" },
  { label: "Priya", who: "helper", email: "priya@demo.edu" },
  { label: "Dr. Rao", who: "faculty", email: "faculty@demo.edu" },
];

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const next = useSearchParams().get("next") || "/home";
  const [form, setForm] = useState({ name: "", email: "", password: "", facultyCode: "" });
  const [faculty, setFaculty] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e?: React.FormEvent, demo?: string) {
    e?.preventDefault();
    setBusy(true);
    try {
      const body = demo
        ? { email: demo, password: "demo1234" }
        : mode === "login"
          ? { email: form.email, password: form.password }
          : { name: form.name, email: form.email, password: form.password, facultyCode: faculty ? form.facultyCode : undefined };
      await api(`/api/auth/${demo ? "login" : mode}`, { body });
      router.replace(next);
      router.refresh();
    } catch (err) {
      toast.error((err as Error).message);
      setBusy(false);
    }
  }

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div>
      <h1 className="text-[34px] leading-tight font-extrabold tracking-[-0.025em] text-ink">
        {mode === "login" ? "Sign in" : "Create an account"}
      </h1>
      <p className="mt-2 text-[16px] text-pencil">
        {mode === "login" ? "Pick up where you left off." : "Use your college email. It takes a minute."}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        {mode === "register" && (
          <div className="space-y-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" value={form.name} onChange={set("name")} autoComplete="name" required />
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="email">College email</Label>
          <Input id="email" type="email" value={form.email} onChange={set("email")} placeholder="you@college.edu" autoComplete="email" required />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            value={form.password}
            onChange={set("password")}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
          />
          {mode === "register" && <p className="text-[13.5px] text-pencil">At least 8 characters.</p>}
        </div>
        {mode === "register" && (
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2.5 text-[15px] text-[var(--ink-body)]">
              <input type="checkbox" checked={faculty} onChange={(e) => setFaculty(e.target.checked)} className="size-4 accent-[var(--ink)]" />
              I&apos;m a member of faculty
            </label>
            {faculty && <Input value={form.facultyCode} onChange={set("facultyCode")} placeholder="Faculty invite code" required />}
          </div>
        )}
        <Button type="submit" className="w-full" size="lg" loading={busy}>
          {mode === "login" ? "Sign in" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-[15px] text-pencil">
        {mode === "login" ? "New here? " : "Already have an account? "}
        <Link href={mode === "login" ? "/register" : "/login"} className="font-semibold text-ink underline underline-offset-4">
          {mode === "login" ? "Create an account" : "Sign in"}
        </Link>
      </p>

      {mode === "login" && (
        <div className="mt-12 border-t border-dashed border-[var(--rule-strong)] pt-6">
          <p className="hand text-[18px] text-pencil">or try it as someone from the demo class</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO.map((d) => (
              <Button key={d.email} variant="outline" size="sm" disabled={busy} onClick={() => submit(undefined, d.email)}>
                {d.label} <span className="font-normal text-pencil">{d.who}</span>
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
