import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { moderateDoubt, similarFor } from "@/services/moderation.service";

export const GET = route<{ id: string }>(async (_req, { id }) => {
  await requireUser("faculty");
  return ok(await similarFor(id));
});

export const POST = route<{ id: string }>(async (req, { id }) =>
  ok(await moderateDoubt(await requireUser("faculty"), id, await req.json()))
);
