import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { createDoubt, listMyDoubts } from "@/services/doubt.service";

// Module 1 — list my doubts (status tracking) / submit a doubt
export const GET = route(async (req) => {
  const s = await requireUser();
  return ok(await listMyDoubts(s, req.nextUrl.searchParams.get("status") ?? undefined));
});

export const POST = route(async (req) => {
  const s = await requireUser();
  return ok(await createDoubt(s, await req.json()), 201);
});
