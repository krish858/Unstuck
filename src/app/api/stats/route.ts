import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getOverview } from "@/services/stats.service";

export const GET = route(async () => ok(await getOverview(await requireUser())));
