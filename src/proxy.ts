import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale } from "@/config/site";
import { SESSION_COOKIE, verifySession } from "@/lib/session-token";

/**
 * 1. Locale routing: "/about" → "/{preferred}/about" (cookie → Accept-Language → en).
 * 2. Admin gate: unauthenticated requests to /admin/* go to /admin/login. This is a fast
 *    first line only — every admin page and API re-checks the session + role server-side.
 */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") return NextResponse.next();
    let valid = false;
    try {
      valid = !!(await verifySession(req.cookies.get(SESSION_COOKIE)?.value));
    } catch {
      valid = false; // AUTH_SECRET missing → treat as signed out
    }
    if (!valid) {
      const url = req.nextUrl.clone();
      url.pathname = "/admin/login";
      url.search = pathname === "/admin" ? "" : `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  const first = pathname.split("/")[1];
  if (isLocale(first)) {
    const res = NextResponse.next();
    if (req.cookies.get(LOCALE_COOKIE)?.value !== first) {
      res.cookies.set(LOCALE_COOKIE, first, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    }
    return res;
  }

  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value;
  const accept = req.headers.get("accept-language") || "";
  const locale = isLocale(cookieLocale) ? cookieLocale : /\bmr\b/i.test(accept) ? "mr" : DEFAULT_LOCALE;
  const url = req.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  url.search = search;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|uploads|images|icons|fonts|favicon.ico|icon.svg|apple-icon|robots.txt|sitemap.xml|manifest.webmanifest|opengraph-image|.*\\.[a-zA-Z0-9]+$).*)"],
};
