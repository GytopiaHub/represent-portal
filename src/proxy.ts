import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Optimistic check only: it looks for a session cookie and never touches the
// database, so a stale cookie or a pending account still gets through. The
// real check is requireUser() / requireSignedIn() on the server (SEC-1).
// This just keeps visitors from seeing the portal shell before that redirect.
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  return NextResponse.redirect(new URL("/", request.url));
}

export const config = {
  matcher: ["/dashboard/:path*", "/groups/:path*", "/calendar/:path*", "/members/:path*", "/profile/:path*"],
};
