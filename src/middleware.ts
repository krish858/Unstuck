import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/session";

const APP_ROUTES = ["/home", "/doubts", "/help", "/moderation", "/knowledge"];
const AUTH_ROUTES = ["/login", "/register"];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const session = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);

  if (APP_ROUTES.some((r) => pathname.startsWith(r)) && !session) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (pathname.startsWith("/moderation") && session?.role !== "faculty") {
    return NextResponse.redirect(new URL("/home", req.url));
  }
  if (AUTH_ROUTES.includes(pathname) && session) {
    return NextResponse.redirect(new URL("/home", req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/home/:path*", "/doubts/:path*", "/help/:path*", "/moderation/:path*", "/knowledge/:path*", "/login", "/register"],
};
