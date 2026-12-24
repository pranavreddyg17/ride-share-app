import test from 'node:test';
import assert from 'node:assert/strict';
import {
  safeAuthReturn,
  verifiedEmailIdentity,
  hasAuthCookie,
} from '../lib/email-auth-policy.ts';
test('email sign-in returns only to local application pages', () => {
  for (const value of [
    'https://bad.example',
    '//bad.example',
    '/\\bad.example',
    '/auth/callback',
    '/auth/sign-out',
    '/login',
    '/callback',
    null,
    '/rides\nBad: header',
  ])
    assert.equal(safeAuthReturn(value), '/?mode=pilot');
  assert.equal(
    safeAuthReturn('/rides/KY-123?mode=pilot'),
    '/rides/KY-123?mode=pilot',
  );
  assert.equal(
    safeAuthReturn('/?mode=practice&viewAs=family'),
    '/?mode=practice&viewAs=family',
  );
});
test('unverified email and client role metadata cannot grant a pilot identity', () => {
  assert.equal(verifiedEmailIdentity(null), null);
  assert.equal(
    verifiedEmailIdentity({
      id: 'one',
      email: 'admin@example.com',
      user_metadata: { role: 'admin' },
    }),
    null,
  );
  assert.equal(
    verifiedEmailIdentity({
      id: 'one',
      email_confirmed_at: '2026-12-24T00:00:00Z',
    }),
    null,
  );
  assert.deepEqual(
    verifiedEmailIdentity({
      id: 'one',
      email: 'PARENT@EXAMPLE.COM',
      email_confirmed_at: '2026-12-24T00:00:00Z',
      user_metadata: { full_name: 'Parent', role: 'admin' },
    }),
    {
      userId: 'supabase:one',
      email: 'parent@example.com',
      displayName: 'Parent',
      fullName: 'Parent',
    },
  );
});
test('only provider session cookies trigger session refresh', () => {
  assert.equal(hasAuthCookie('sb-project-auth-token=example'), true);
  assert.equal(
    hasAuthCookie('preference=one; sb-project-auth-token.0=chunk'),
    true,
  );
  assert.equal(hasAuthCookie('other=sb-project-auth-token=example'), false);
  assert.equal(hasAuthCookie('__sites_local_auth=1'), false);
});
