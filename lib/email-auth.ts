import { env } from 'cloudflare:workers';
import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
  type CookieOptions,
} from '@supabase/ssr';
import { hasAuthCookie, safeAuthReturn } from './email-auth-policy';

export function emailAuthEnabled() {
  return env.KY_AUTH_PROVIDER === 'supabase';
}
export function emailAuthConfigured() {
  return (
    emailAuthEnabled() && !!env.SUPABASE_URL && !!env.SUPABASE_PUBLISHABLE_KEY
  );
}
export function emailSignInReady() {
  return emailAuthConfigured() && env.KY_EMAIL_SIGN_IN_READY === 'true';
}

export function authOrigin(request: Request): URL {
  const url = new URL(env.KY_PUBLIC_ORIGIN || request.url);
  if (
    url.protocol !== 'https:' &&
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  )
    throw new Error('Secure authentication origin is required.');
  return new URL(url.origin);
}

// All sessions are managed and verified by Supabase. The cookie adapter only
// transports its session; it never accepts client-asserted identities or roles.
export function emailAuthClient(request: Request) {
  if (!emailAuthConfigured())
    throw new Error('Email sign-in is not configured yet.');
  const url = new URL(env.SUPABASE_URL!);
  if (
    url.protocol !== 'https:' &&
    !['localhost', '127.0.0.1'].includes(url.hostname)
  )
    throw new Error('Secure identity provider is required.');
  const incoming = new Map(
    parseCookieHeader(request.headers.get('cookie') ?? '').map(
      ({ name, value }) => [name, value ?? ''],
    ),
  );
  const pending = new Map<string, { value: string; options: CookieOptions }>();
  const cacheHeaders = new Headers();
  const client = createServerClient(url.origin, env.SUPABASE_PUBLISHABLE_KEY!, {
    cookieOptions: {
      httpOnly: true,
      secure: new URL(request.url).protocol === 'https:',
      sameSite: 'lax',
      path: '/',
    },
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: init?.signal ?? AbortSignal.timeout(8000),
        }),
    },
    cookies: {
      getAll: () => Array.from(incoming, ([name, value]) => ({ name, value })),
      setAll: (items, headers) => {
        for (const { name, value, options } of items) {
          incoming.set(name, value);
          pending.set(name, { value, options });
        }
        for (const [name, value] of Object.entries(headers ?? {}))
          if (typeof value === 'string') cacheHeaders.set(name, value);
      },
    },
  });
  return {
    client,
    cookieHeader: () =>
      Array.from(incoming, ([name, value]) =>
        serializeCookieHeader(name, value, {}),
      ).join('; '),
    apply<T extends Response>(response: T): T {
      for (const [name, { value, options }] of pending)
        response.headers.append(
          'Set-Cookie',
          serializeCookieHeader(name, value, {
            ...options,
            httpOnly: true,
            sameSite: 'lax',
            secure: new URL(request.url).protocol === 'https:',
            path: '/',
          }),
        );
      for (const [name, value] of cacheHeaders)
        response.headers.set(name, value);
      response.headers.set('Cache-Control', 'private, no-store');
      response.headers.set('Pragma', 'no-cache');
      response.headers.set('Referrer-Policy', 'no-referrer');
      response.headers.set('X-Content-Type-Options', 'nosniff');
      return response;
    },
  };
}

export function emailAuthCookiePresent(request: Request) {
  return hasAuthCookie(request.headers.get('cookie') ?? '');
}
export function emailCallbackUrl(request: Request, returnTo: unknown) {
  const url = new URL('/auth/callback', authOrigin(request));
  url.searchParams.set('next', safeAuthReturn(returnTo));
  return url.href;
}
