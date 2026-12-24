import { emailAuthClient, emailAuthConfigured } from '@/lib/email-auth';
import { authRequest, authFailure } from '@/lib/auth-request';
import { methodNotAllowed } from '@/lib/api-log';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  try {
    await authRequest(request);
    if (!emailAuthConfigured())
      return Response.json(
        { message: 'Signed out.' },
        { headers: { 'Cache-Control': 'no-store' } },
      );
    const auth = emailAuthClient(request);
    await auth.client.auth.signOut({ scope: 'local' });
    return auth.apply(Response.json({ message: 'Signed out.' }));
  } catch (error) {
    return authFailure(error);
  }
}
const reject = methodNotAllowed(['POST']);
export const GET = reject;
export const PUT = reject;
export const PATCH = reject;
export const DELETE = reject;
export const OPTIONS = reject;
