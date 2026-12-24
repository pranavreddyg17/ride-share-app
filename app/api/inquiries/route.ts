import { ApiError, context, requireRole, db } from '@/lib/server';
import { txt, email } from '@/lib/server/validation';
import { readLimitedBody } from '@/lib/request-body';
import { methodNotAllowed } from '@/lib/api-log';
export const dynamic = 'force-dynamic';
const headers = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
};
export async function POST(req: Request) {
  try {
    if (
      req.headers.get('sec-fetch-site') === 'cross-site' ||
      (req.headers.get('origin') &&
        req.headers.get('origin') !== new URL(req.url).origin)
    )
      throw new ApiError(403, 'Please send your message from this website.');
    if (!req.headers.get('content-type')?.startsWith('application/json'))
      throw new ApiError(415, 'JSON is required.');
    const raw = await readLimitedBody(req);
    if (raw === null) throw new ApiError(413, 'Message is too large.');
    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      throw new ApiError(400, 'Invalid message.');
    }
    if (!body || typeof body !== 'object' || Array.isArray(body))
      throw new ApiError(400, 'Invalid message.');
    const name = txt(body.name, 2, 100),
      contact = email(body.email),
      role = txt(body.role, 2, 30),
      message = txt(body.message, 10, 1500);
    if (!['family', 'driver', 'organization', 'donor'].includes(role))
      throw new ApiError(400, 'Choose an interest.');
    if (body.website)
      return Response.json({ message: 'Message received.' }, { headers });
    const hour = Math.floor(Date.now() / 3600000);
    const address = req.headers.get('cf-connecting-ip') ?? 'local';
    const hash = Array.from(
      new Uint8Array(
        await crypto.subtle.digest(
          'SHA-256',
          new TextEncoder().encode(address + ':' + hour),
        ),
      ),
    )
      .map((n) => n.toString(16).padStart(2, '0'))
      .join('');
    const limit = await db()
      .prepare(
        'INSERT INTO rate_limits(bucket,count,expires_at) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count',
      )
      .bind('inquiries:' + hash, (hour + 2) * 3600000)
      .first<{ count: number }>();
    if ((limit?.count ?? 0) > 5)
      throw new ApiError(
        429,
        'Too many messages. Please try again in an hour.',
      );
    await db()
      .prepare(
        'INSERT INTO inquiries(id,name,email,role,message,created_at) VALUES(?,?,?,?,?,?)',
      )
      .bind(
        crypto.randomUUID(),
        name,
        contact,
        role,
        message,
        new Date().toISOString(),
      )
      .run();
    return Response.json(
      { message: 'Message saved for coordinator review.' },
      { status: 201, headers },
    );
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof ApiError
            ? e.message
            : 'We couldn’t save your message. Please try again.',
      },
      { status: e instanceof ApiError ? e.status : 503, headers },
    );
  }
}
export async function GET(req: Request) {
  try {
    const c = await context(req);
    requireRole(c, 'admin');
    if (c.demo) return Response.json({ inquiries: [] }, { headers });
    const rows = await db()
      .prepare(
        'SELECT id,name,email,role,message,created_at FROM inquiries ORDER BY created_at DESC LIMIT 100',
      )
      .all();
    return Response.json({ inquiries: rows.results }, { headers });
  } catch (e) {
    return Response.json(
      { error: e instanceof ApiError ? e.message : 'Inbox unavailable.' },
      { status: e instanceof ApiError ? e.status : 503, headers },
    );
  }
}
const rejectMethod = methodNotAllowed(['GET', 'POST', 'HEAD']);
export const PUT = rejectMethod;
export const PATCH = rejectMethod;
export const DELETE = rejectMethod;
export const OPTIONS = rejectMethod;
