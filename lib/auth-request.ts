import { ApiError, db } from './server/runtime';
import { readLimitedBody } from './request-body';

export async function authRequest(request: Request) {
  if (
    request.headers.get('sec-fetch-site') === 'cross-site' ||
    (request.headers.get('origin') &&
      request.headers.get('origin') !== new URL(request.url).origin)
  )
    throw new ApiError(403, 'Open KineticYouth to sign in.');
  if (!request.headers.get('content-type')?.startsWith('application/json'))
    throw new ApiError(415, 'JSON is required.');
  const raw = await readLimitedBody(request, 2000);
  if (raw === null) throw new ApiError(413, 'Request is too large.');
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new ApiError(400, 'Invalid request.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body))
    throw new ApiError(400, 'Invalid request.');
  return body as Record<string, unknown>;
}

export async function limitAuth(request: Request) {
  const quarter = Math.floor(Date.now() / 900000);
  const address = request.headers.get('cf-connecting-ip') ?? 'local';
  const hash = Array.from(
    new Uint8Array(
      await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(address + ':' + quarter),
      ),
    ),
  )
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');
  const row = await db()
    .prepare(
      'INSERT INTO rate_limits(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',
    )
    .bind('email-auth:' + hash, (quarter + 2) * 900000)
    .first<{ count: number }>();
  if ((row?.count ?? 0) > 5)
    throw new ApiError(
      429,
      'Too many sign-in requests. Please try again in 15 minutes.',
    );
}

export function authFailure(error: unknown) {
  return Response.json(
    {
      error:
        error instanceof ApiError
          ? error.message
          : 'Email sign-in is temporarily unavailable. Please try again.',
    },
    {
      status: error instanceof ApiError ? error.status : 503,
      headers: {
        'Cache-Control': 'no-store',
        'Referrer-Policy': 'no-referrer',
      },
    },
  );
}
