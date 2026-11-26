import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getModerationQueue } from "@/services/moderation.service";

export const GET = route(async () => {
  await requireUser("faculty");
  return ok(await getModerationQueue());
});
