import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { toggleVote } from "@/services/helper.service";

export const POST = route<{ id: string }>(async (_req, { id }) => ok(await toggleVote(await requireUser(), id)));
