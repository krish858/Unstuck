import { NextResponse, type NextRequest } from "next/server";
import { ZodError } from "zod";
import { connectDB } from "./db";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export const ok = <T>(data: T, status = 200) => NextResponse.json(data, { status });

type Ctx<P> = { params: Promise<P> };

/** Wraps a route handler: connects to Mongo and turns thrown errors into JSON responses. */
export function route<P = Record<string, string>>(
  fn: (req: NextRequest, params: P) => Promise<Response>
) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      await connectDB();
      return await fn(req, (await ctx?.params) as P);
    } catch (err) {
      if (err instanceof HttpError) return NextResponse.json({ error: err.message }, { status: err.status });
      if (err instanceof ZodError)
        return NextResponse.json({ error: err.issues[0]?.message ?? "Invalid input" }, { status: 400 });
      if ((err as Error)?.message === "JWT_SECRET is not set")
        return NextResponse.json(
          { error: "Server setup problem: JWT_SECRET is not set. Add it in your hosting settings and redeploy." },
          { status: 500 }
        );
      if ((err as { name?: string })?.name === "MongooseServerSelectionError")
        return NextResponse.json({ error: "Database unavailable — is MongoDB running?" }, { status: 503 });
      if ((err as { name?: string })?.name === "CastError")
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      console.error(err);
      return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
    }
  };
}
