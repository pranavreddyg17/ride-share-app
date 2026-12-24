import {
  emailAuthClient,
  emailAuthConfigured,
  authOrigin,
} from '@/lib/email-auth';
import { safeAuthReturn } from '@/lib/email-auth-policy';
export const dynamic = 'force-dynamic';
export async function GET(request: Request) {
  const url = new URL(request.url);
  const redirect = (to: URL) =>
    new Response(null, {
      status: 303,
      headers: {
        Location: to.href,
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    });
  const failed = () =>
    redirect(new URL('/login?error=expired', authOrigin(request)));
  if (!emailAuthConfigured()) return failed();
  const code = url.searchParams.get('code');
  if (!code || code.length > 4096) return failed();
  try {
    const auth = emailAuthClient(request);
    const { data, error } = await auth.client.auth.exchangeCodeForSession(code);
    if (error || !data.user?.email_confirmed_at) return auth.apply(failed());
    return auth.apply(
      redirect(
        new URL(
          safeAuthReturn(url.searchParams.get('next')),
          authOrigin(request),
        ),
      ),
    );
  } catch {
    return failed();
  }
}
