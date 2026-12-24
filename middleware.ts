import { NextResponse, type NextRequest } from 'next/server';
import { env } from 'cloudflare:workers';
import {
  emailAuthClient,
  emailAuthConfigured,
  emailAuthCookiePresent,
} from './lib/email-auth';

export async function middleware(request: NextRequest) {
  if (
    env.KY_EMAIL_APP_ORIGIN &&
    (request.nextUrl.pathname === '/login' ||
      request.nextUrl.searchParams.has('mode') ||
      [
        '/rides',
        '/hours',
        '/drivers',
        '/families',
        '/anchors',
        '/settings',
        '/availability',
        '/profile',
        '/family',
        '/reports',
        '/audit',
        '/overview',
      ].some(
        (path) =>
          request.nextUrl.pathname === path ||
          request.nextUrl.pathname.startsWith(path + '/'),
      ))
  ) {
    const target = new URL(env.KY_EMAIL_APP_ORIGIN);
    if (
      target.protocol === 'https:' &&
      target.origin !== request.nextUrl.origin
    )
      return NextResponse.redirect(
        new URL(request.nextUrl.pathname + request.nextUrl.search, target),
        307,
      );
  }
  if (
    !emailAuthConfigured() ||
    request.nextUrl.pathname.startsWith('/auth/') ||
    !emailAuthCookiePresent(request)
  )
    return NextResponse.next();
  const auth = emailAuthClient(request);
  // This validates/refreshes the provider's session before server rendering.
  // The refreshed cookies must reach both this request and the browser.
  try {
    await auth.client.auth.getClaims();
  } catch {
    return NextResponse.json(
      { error: 'Sign-in is temporarily unavailable. Please try again.' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } },
    );
  }
  const headers = new Headers(request.headers);
  headers.set('cookie', auth.cookieHeader());
  return auth.apply(NextResponse.next({ request: { headers } }));
}
export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.svg|vehicle-render\\.png).*)',
  ],
};
