import { z } from "zod";
import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { acceptAnswer } from "@/services/doubt.service";

export const POST = route<{ id: string }>(async (req, { id }) => {
  const { answerId } = z.object({ answerId: z.string().min(1) }).parse(await req.json());
  return ok(await acceptAnswer(await requireUser(), id, answerId));
});
