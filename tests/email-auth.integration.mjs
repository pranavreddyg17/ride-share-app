import assert from 'node:assert/strict';
import { createServer } from 'node:http';
const base = process.env.KY_EMAIL_TEST_URL ?? 'http://127.0.0.1:3002';
if (!['127.0.0.1', 'localhost'].includes(new URL(base).hostname))
  throw new Error('Email tests run only against an isolated local Worker.');
const stamp = new Date().toISOString();
const users = {
  admin: {
    id: 'email-test-admin',
    email: 'admin@ky-test.example',
    email_confirmed_at: stamp,
    user_metadata: { full_name: 'Test coordinator' },
  },
  visitor: {
    id: 'email-test-visitor',
    email: 'visitor@ky-test.example',
    email_confirmed_at: stamp,
    user_metadata: { full_name: 'Visitor', role: 'admin' },
  },
  unverified: {
    id: 'email-test-unverified',
    email: 'admin@ky-test.example',
    user_metadata: { role: 'admin' },
  },
};
const encode = (value) =>
  Buffer.from(JSON.stringify(value)).toString('base64url');
// These are inert fixture tokens accepted only by this loopback fake provider.
// The application still asks the provider to verify every identity.
const token = (key) =>
  encode({ alg: 'HS256', typ: 'JWT' }) +
  '.' +
  encode({
    sub: users[key].id,
    aud: 'authenticated',
    exp: Math.floor(Date.now() / 1000) + 3600,
    iat: Math.floor(Date.now() / 1000),
  }) +
  '.local-fixture-' +
  key;
const tokens = Object.fromEntries(
  Object.keys(users).map((key) => [key, token(key)]),
);
const session = (key) => ({
  access_token: tokens[key],
  refresh_token: 'fixture-refresh-' + key,
  token_type: 'bearer',
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  user: users[key],
});
let otpRequests = [],
  refreshes = 0;
const provider = createServer(async (req, res) => {
  let raw = '';
  for await (const chunk of req) raw += chunk;
  const url = new URL(req.url, 'http://127.0.0.1:4321');
  let body = {};
  try {
    body = JSON.parse(raw || '{}');
  } catch {}
  res.setHeader('Content-Type', 'application/json');
  const json = (value, status = 200) => {
    res.statusCode = status;
    res.end(JSON.stringify(value));
  };
  if (url.pathname === '/auth/v1/otp') {
    otpRequests.push({ body, redirect: url.searchParams.get('redirect_to') });
    return json({});
  }
  if (url.pathname === '/auth/v1/token') {
    if (url.searchParams.get('grant_type') === 'refresh_token') {
      refreshes++;
      return json(session('admin'));
    }
    if (!body.code_verifier) return json({ msg: 'Verifier required' }, 400);
    const key = {
      'admin-code': 'admin',
      'visitor-code': 'visitor',
      'unverified-code': 'unverified',
    }[body.auth_code];
    return key ? json(session(key)) : json({ msg: 'Expired code' }, 400);
  }
  if (url.pathname === '/auth/v1/user') {
    const key = Object.keys(tokens).find(
      (key) => req.headers.authorization === 'Bearer ' + tokens[key],
    );
    return key ? json(users[key]) : json({ msg: 'Not authenticated' }, 401);
  }
  if (url.pathname === '/auth/v1/logout') {
    res.statusCode = 204;
    return res.end();
  }
  return json({ msg: 'Not found' }, 404);
});
await new Promise((resolve) => provider.listen(4321, '127.0.0.1', resolve));
let checks = 0;
const check = (label, fn) => {
  fn();
  checks++;
  console.log('PASS ' + label);
};
function jar(initial = '') {
  const cookies = new Map(
    initial
      .split(';')
      .filter(Boolean)
      .map((item) => {
        const p = item.trim().indexOf('=');
        return [item.trim().slice(0, p), item.trim().slice(p + 1)];
      }),
  );
  return {
    header: () => Array.from(cookies, ([k, v]) => k + '=' + v).join('; '),
    absorb(response) {
      for (const header of response.headers.getSetCookie()) {
        const [pair] = header.split(';');
        const i = pair.indexOf('=');
        const key = pair.slice(0, i),
          value = pair.slice(i + 1);
        if (!value || /Max-Age=0/i.test(header)) cookies.delete(key);
        else cookies.set(key, value);
      }
    },
  };
}
const request = async (path, { body, cookies, headers = {}, method } = {}) => {
  const response = await fetch(base + path, {
    method: method ?? (body ? 'POST' : 'GET'),
    headers: {
      ...(cookies ? { cookie: cookies.header() } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
    redirect: 'manual',
  });
  cookies?.absorb(response);
  return response;
};
async function signin(key, next = '/?mode=pilot') {
  const cookies = jar();
  const sent = await request('/auth/email', {
    body: { email: users[key].email, returnTo: next },
    cookies,
  });
  assert.equal(sent.status, 200, await sent.text());
  const callback = await request(
    '/auth/callback?code=' + key + '-code&next=' + encodeURIComponent(next),
    { cookies },
  );
  return { cookies, callback };
}
try {
  let response = await request('/login');
  const html = await response.text();
  check('KineticYouth login has email form and no ChatGPT login link', () => {
    assert.equal(response.status, 200);
    assert.match(html, /Email me a sign-in link/);
    assert.doesNotMatch(html, /signin-with-chatgpt|Sign in to ChatGPT/);
  });
  response = await request('/api/state?mode=pilot', {
    headers: {
      'oai-authenticated-user-id': 'forged',
      'oai-authenticated-user-email': 'admin@ky-test.example',
    },
  });
  check('standalone app ignores platform identity headers', () =>
    assert.equal(response.status, 401),
  );
  response = await request('/auth/email', {
    body: { email: users.admin.email },
    headers: { Origin: 'https://bad.example' },
  });
  check('cross-site sign-in denied before sending email', () => {
    assert.equal(response.status, 403);
    assert.equal(otpRequests.length, 0);
  });
  response = await request('/auth/sign-out');
  check('sign-out requires POST', () => assert.equal(response.status, 405));
  const admin = await signin('admin', 'https://bad.example');
  check('sign-in callback uses local return path', () => {
    assert.equal(admin.callback.status, 303);
    assert.equal(
      new URL(admin.callback.headers.get('location')).origin,
      new URL(base).origin,
    );
    assert.equal(
      new URL(admin.callback.headers.get('location')).search,
      '?mode=pilot',
    );
  });
  check('provider receives a PKCE challenge and local callback', () => {
    assert.ok(otpRequests[0].body.code_challenge);
    assert.equal(new URL(otpRequests[0].redirect).origin, new URL(base).origin);
    assert.equal(new URL(otpRequests[0].redirect).pathname, '/auth/callback');
  });
  check('session cookies are HttpOnly and responses cannot be cached', () => {
    assert.ok(
      admin.callback.headers
        .getSetCookie()
        .some(
          (header) => /HttpOnly/i.test(header) && /SameSite=Lax/i.test(header),
        ),
    );
    assert.match(admin.callback.headers.get('cache-control'), /no-store/);
  });
  response = await request('/api/state?mode=pilot', { cookies: admin.cookies });
  const state = await response.json();
  check('verified owner email opens coordinator workspace', () => {
    assert.equal(response.status, 200);
    assert.equal(state.role, 'admin');
    assert.equal(state.email, users.admin.email);
  });
  const visitor = await signin('visitor');
  response = await request('/api/state?mode=pilot', {
    cookies: visitor.cookies,
    headers: { 'x-ky-role': 'admin' },
  });
  check('verified signup and metadata do not grant pilot membership', () =>
    assert.equal(response.status, 403),
  );
  response = await request('/api/state?mode=practice', {
    cookies: visitor.cookies,
  });
  const practice = await response.json();
  check('verified new user can explore isolated practice data', () => {
    assert.equal(response.status, 200);
    assert.equal(practice.demo, true);
    assert.ok(practice.rides.length);
  });
  function alteredCookies(cookies, change) {
    const values = cookies
      .header()
      .split('; ')
      .map((item) => {
        const at = item.indexOf('=');
        const name = item.slice(0, at),
          value = item.slice(at + 1);
        if (!/^sb-.*-auth-token$/.test(name)) return item;
        const decoded = JSON.parse(
          Buffer.from(
            decodeURIComponent(value).replace(/^base64-/, ''),
            'base64url',
          ).toString(),
        );
        change(decoded);
        return name + '=' + encodeURIComponent('base64-' + encode(decoded));
      });
    return jar(values.join('; '));
  }
  const stale = alteredCookies(admin.cookies, (data) => {
    data.expires_at = Math.floor(Date.now() / 1000) - 90;
  });
  response = await request('/api/state?mode=pilot', { cookies: stale });
  check('middleware refreshes session and returns the updated cookie', () => {
    assert.equal(response.status, 200);
    assert.ok(refreshes > 0);
    assert.ok(
      response.headers
        .getSetCookie()
        .some((header) => /auth-token/.test(header)),
    );
    assert.match(response.headers.get('cache-control'), /no-store/);
  });
  const edited = alteredCookies(visitor.cookies, (data) => {
    data.user = { ...users.admin };
  });
  response = await request('/api/state?mode=pilot', { cookies: edited });
  check('editing cookie user metadata cannot impersonate a coordinator', () =>
    assert.equal(response.status, 403),
  );
  const invalid = alteredCookies(admin.cookies, (data) => {
    data.access_token = 'invalid-fixture-token';
  });
  response = await request('/api/state?mode=pilot', { cookies: invalid });
  check('invalid session token is rejected by the identity provider', () =>
    assert.equal(response.status, 401),
  );
  const unverified = await signin('unverified');
  check('unverified email does not complete login', () => {
    assert.equal(unverified.callback.status, 303);
    assert.match(unverified.callback.headers.get('location'), /error=expired/);
  });
  response = await request('/api/state?mode=pilot', {
    cookies: unverified.cookies,
  });
  check('unverified owner email cannot bootstrap admin', () =>
    assert.equal(response.status, 401),
  );
  response = await request('/auth/callback?code=expired-code');
  check('expired callback fails safely', () => {
    assert.equal(response.status, 303);
    assert.match(response.headers.get('location'), /error=expired/);
  });
  response = await request('/auth/sign-out', {
    cookies: admin.cookies,
    body: {},
    headers: { Origin: 'https://bad.example' },
  });
  check('cross-site sign-out denied', () => assert.equal(response.status, 403));
  response = await request('/auth/sign-out', {
    cookies: admin.cookies,
    body: {},
  });
  check('same-origin sign-out clears session', () => {
    assert.equal(response.status, 200);
    assert.ok(
      response.headers
        .getSetCookie()
        .some((header) => /Max-Age=0/i.test(header)),
    );
  });
  response = await request('/api/state?mode=pilot', { cookies: admin.cookies });
  check('signed-out cookie cannot access pilot', () =>
    assert.equal(response.status, 401),
  );
  console.log(
    '\n' +
      checks +
      ' email authentication integration checks passed. No real emails were sent.',
  );
} finally {
  await new Promise((resolve) => provider.close(resolve));
}
