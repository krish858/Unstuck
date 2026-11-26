import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "@/models/User";
import { HttpError, ok, route } from "@/lib/http";
import { setSessionCookie } from "@/lib/auth";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Enter your password"),
});

export const POST = route(async (req) => {
  const { email, password } = schema.parse(await req.json());
  const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash)))
    throw new HttpError(401, "Email or password is incorrect");
  await setSessionCookie({ id: String(user._id), name: user.name, role: user.role as "student" | "faculty" });
  return ok({ ok: true, role: user.role });
});
