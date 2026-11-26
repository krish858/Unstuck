import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { updateHelperProfile } from "@/services/helper.service";

export const PATCH = route(async (req) => ok(await updateHelperProfile(await requireUser(), await req.json())));
