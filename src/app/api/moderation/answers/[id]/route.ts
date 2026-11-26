import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { moderateAnswer } from "@/services/moderation.service";

export const POST = route<{ id: string }>(async (req, { id }) =>
  ok(await moderateAnswer(await requireUser("faculty"), id, await req.json()))
);
