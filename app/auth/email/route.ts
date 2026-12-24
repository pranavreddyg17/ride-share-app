import {
  emailAuthClient,
  emailAuthConfigured,
  emailSignInReady,
  emailCallbackUrl,
} from '@/lib/email-auth';
import { authRequest, authFailure, limitAuth } from '@/lib/auth-request';
import { ApiError } from '@/lib/server/runtime';
import { email } from '@/lib/server/validation';
import { methodNotAllowed } from '@/lib/api-log';
export const dynamic = 'force-dynamic';
export async function POST(request: Request) {
  try {
    const body = await authRequest(request);
    if (!emailAuthConfigured() || !emailSignInReady())
      throw new ApiError(
        503,
        'KineticYouth email sign-in is being connected. Please try again shortly.',
      );
    const address = email(body.email);
    await limitAuth(request);
    const auth = emailAuthClient(request);
    const { error } = await auth.client.auth.signInWithOtp({
      email: address,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: emailCallbackUrl(request, body.returnTo),
      },
    });
    if (error)
      throw new ApiError(
        error.status === 429 ? 429 : 503,
        error.status === 429
          ? 'Please wait before requesting another link.'
          : 'We couldn’t send a sign-in email. Please try again later.',
      );
    return auth.apply(
      Response.json({
        message: 'Check your inbox for your KineticYouth sign-in link.',
      }),
    );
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
