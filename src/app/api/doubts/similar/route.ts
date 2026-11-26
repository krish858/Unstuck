import { ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { findSimilar } from "@/services/doubt.service";

// Live "has this been asked before?" check while a student types.
export const GET = route(async (req) => {
  await requireUser();
  const p = req.nextUrl.searchParams;
  const items = await findSimilar(
    { title: p.get("title") ?? "", body: p.get("body") ?? "", topic: p.get("topic") ?? "", course: p.get("course") ?? undefined },
    { limit: 4, min: 0.25 }
  );
  return ok(items);
});
