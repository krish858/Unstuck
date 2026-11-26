import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { claimDoubt, releaseClaim } from "@/services/helper.service";

// Module 2 — helper claims a doubt (30-minute soft lock) / releases it
export const POST = route<{ id: string }>(async (_req, { id }) => ok(await claimDoubt(await requireUser(), id)));
export const DELETE = route<{ id: string }>(async (_req, { id }) => ok(await releaseClaim(await requireUser(), id)));
