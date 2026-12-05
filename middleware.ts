import { NextResponse, type NextRequest } from "next/server";

import { COOKIE } from "@/lib/cookie";

/**
 * Cheap gate: no session cookie, no pages. The cookie itself is checked
 * against the database in lib/auth.ts, where every query asks who is signed in.
 */
export function middleware(request: NextRequest) {
  if (request.cookies.get(COOKIE)?.value) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    "/((?!login|_next/static|_next/image|favicon.ico|icon|apple-icon|manifest.webmanifest).*)",
  ],
};
