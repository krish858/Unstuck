import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { getHelperFeed } from "@/services/helper.service";

export const GET = route(async (req) => {
  const p = req.nextUrl.searchParams;
  return ok(await getHelperFeed(await requireUser(), { course: p.get("course") ?? undefined, q: p.get("q") ?? undefined }));
});
