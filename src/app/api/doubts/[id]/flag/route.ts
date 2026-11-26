import { z } from "zod";
import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { flagDoubt } from "@/services/doubt.service";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const { reason } = z.object({ reason: z.string().max(280).default("") }).parse(await req.json());
  return ok(await flagDoubt(await requireUser(), id, reason));
});
