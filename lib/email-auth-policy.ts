export const EMAIL_SIGN_IN_RETURN = '/?mode=pilot';

export function safeAuthReturn(value: unknown): string {
  if (
    typeof value !== 'string' ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    /[\\\u0000-\u001f]/.test(value)
  )
    return EMAIL_SIGN_IN_RETURN;
  try {
    const url = new URL(value, 'https://kinetic.local');
    if (
      url.origin !== 'https://kinetic.local' ||
      url.pathname.startsWith('/auth/') ||
      [
        '/login',
        '/signin-with-chatgpt',
        '/signout-with-chatgpt',
        '/callback',
      ].includes(url.pathname)
    )
      return EMAIL_SIGN_IN_RETURN;
    return url.pathname + url.search;
  } catch {
    return EMAIL_SIGN_IN_RETURN;
  }
}

export function hasAuthCookie(cookie: string): boolean {
  return /(?:^|;\s*)sb-[a-zA-Z0-9_-]+-auth-token(?:\.\d+)?=/.test(cookie);
}

export function verifiedEmailIdentity(
  user: {
    id?: string;
    email?: string;
    email_confirmed_at?: string | null;
    user_metadata?: Record<string, unknown>;
  } | null,
) {
  if (!user?.id || !user.email || !user.email_confirmed_at) return null;
  const fullName =
    typeof user.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.slice(0, 100)
      : null;
  return {
    userId: 'supabase:' + user.id,
    email: user.email.toLowerCase(),
    displayName: fullName ?? user.email,
    fullName,
  };
}
