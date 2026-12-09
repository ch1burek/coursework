import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";

import { getNextAuthSecret } from "@/lib/env";

const protectedRoutes: Record<string, string> = {
  "/passenger": "passenger",
  "/driver": "driver",
  "/admin": "admin",
};

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const matched = Object.entries(protectedRoutes).find(
    ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!matched) {
    return NextResponse.next();
  }

  const [, requiredRole] = matched;
  const token = await getToken({
    req: request,
    secret: getNextAuthSecret(),
  });

  if (!token) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set(
      "callbackUrl",
      `${pathname}${request.nextUrl.search}`
    );
    return NextResponse.redirect(loginUrl);
  }

  if (token.role !== requiredRole) {
    const target = token.role ? `/${token.role}` : "/";
    return NextResponse.redirect(new URL(target, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/passenger/:path*", "/driver/:path*", "/admin/:path*"],
};
