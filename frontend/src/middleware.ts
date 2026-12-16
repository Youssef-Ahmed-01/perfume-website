import { NextRequest, NextResponse } from "next/server";

/* ?lang=ar shared links must render Arabic on the FIRST paint (no RTL
   flip / layout shift): pass the language to the root layout as a
   request header and remember it in the cookie for later visits. */
export function middleware(req: NextRequest) {
  const lang = req.nextUrl.searchParams.get("lang");
  if (lang !== "ar" && lang !== "en") return NextResponse.next();
  const headers = new Headers(req.headers);
  headers.set("x-anpu-lang", lang);
  const res = NextResponse.next({ request: { headers } });
  res.cookies.set("anpu_lang", lang, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|favicon.ico).*)"],
};
