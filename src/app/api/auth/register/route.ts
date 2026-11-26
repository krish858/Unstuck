import bcrypt from "bcryptjs";
import { z } from "zod";
import { User } from "@/models/User";
import { HttpError, ok, route } from "@/lib/http";
import { setSessionCookie } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(60),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  // Faculty accounts need the invite code set in FACULTY_INVITE_CODE (default "FACULTY-2026").
  facultyCode: z.string().optional(),
});

export const POST = route(async (req) => {
  const input = schema.parse(await req.json());
  const exists = await User.exists({ email: input.email.toLowerCase() });
  if (exists) throw new HttpError(409, "An account with this email already exists");

  let role: "student" | "faculty" = "student";
  if (input.facultyCode) {
    if (input.facultyCode !== (process.env.FACULTY_INVITE_CODE || "FACULTY-2026"))
      throw new HttpError(400, "Invalid faculty invite code");
    role = "faculty";
  }

  const user = await User.create({
    name: input.name,
    email: input.email,
    passwordHash: await bcrypt.hash(input.password, 10),
    role,
  });
  try {
    await setSessionCookie({ id: String(user._id), name: user.name, role: user.role as typeof role });
  } catch (err) {
    // Signing in failed (e.g. JWT_SECRET missing): remove the account so the person can simply try again.
    await User.deleteOne({ _id: user._id });
    throw err;
  }
  return ok({ ok: true, role }, 201);
});
