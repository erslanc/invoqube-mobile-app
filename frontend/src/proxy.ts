import { NextRequest, NextResponse } from 'next/server';
import {getAccessToken} from "@/app/lib/actions";

// Public base URL of the site (e.g. https://invoqube.test), read at runtime. Needed behind a
// reverse proxy, where request.url holds Next's own listen address (http://localhost:3000).
// Unset in development, where the browser talks to Next directly.
const siteUrl = process.env.SITE_URL;

export async function proxy(request: NextRequest) {
  const token = await getAccessToken()

  if (!token) {
    return NextResponse.redirect(new URL('/login', siteUrl || request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Also skips files from public/ (e.g. /invoice.png on the login page)
    '/((?!api|_next/static|_next/image|images|login|register|account/activate|privacy-policy|contacts|licensing|about|.*\\.(?:png|svg|jpg|jpeg|gif|webp|ico)$).*)',
  ],
};
