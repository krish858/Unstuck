import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getDoubtDetail } from "@/services/doubt.service";

export const GET = route<{ id: string }>(async (_req, { id }) => ok(await getDoubtDetail(await requireUser(), id)));
