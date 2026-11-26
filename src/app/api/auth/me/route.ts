import { User } from "@/models/User";
import { HttpError, ok, route } from "@/lib/http";
import { requireUser } from "@/lib/auth";

export const GET = route(async () => {
  const s = await requireUser();
  const user = await User.findById(s.id).lean();
  if (!user) throw new HttpError(401, "Please sign in");
  return ok(user);
});
