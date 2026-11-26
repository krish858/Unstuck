import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { postAnswer } from "@/services/helper.service";

export const POST = route<{ id: string }>(async (req, { id }) =>
  ok(await postAnswer(await requireUser(), id, await req.json()), 201)
);
