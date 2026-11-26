import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { searchKnowledge } from "@/services/moderation.service";

export const GET = route(async (req) => {
  await requireUser();
  const p = req.nextUrl.searchParams;
  return ok(await searchKnowledge({ q: p.get("q") ?? undefined, course: p.get("course") ?? undefined }));
});
