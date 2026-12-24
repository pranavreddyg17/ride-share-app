import assert from 'node:assert/strict';
export async function mvpChecks({
  base,
  req,
  admin,
  driverUser,
  familyUser,
  organizationUser,
  id,
  key2,
  post,
  read,
  sql,
}) {
  let checks = 0;
  const check = (label, fn) => {
    fn();
    checks++;
    console.log('PASS ' + label);
  };
  for (const path of [
    '/',
    '/how-it-works',
    '/safety',
    '/about',
    '/faq',
    '/contact',
    '/donate',
    '/privacy',
  ]) {
    const result = await fetch(base + path);
    const html = await result.text();
    check('anonymous public page ' + path, () => {
      assert.equal(result.status, 200);
      assert.match(html, /KineticYouth/);
      assert.match(html, /href="\/donate"/);
    });
  }
  const donation = await (await fetch(base + '/donate')).text();
  check('unconfigured donation is honest', () =>
    assert.match(donation, /not connected yet/),
  );
  const spoof = await req(null, undefined, undefined, {
    'x-ky-authenticated-user-id': admin.id,
    'x-ky-authenticated-user-email': admin.email,
  });
  check('old untrusted identity headers do not grant access', () =>
    assert.equal(spoof.status, 401),
  );
  const message = {
    name: 'MVP Test Supporter',
    email: 'mvp-test@example.com',
    role: 'organization',
    message: 'A fictional inquiry to verify coordinator inbox persistence.',
  };
  const send = async (body, headers = {}) =>
    fetch(base + '/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
    });
  check('anonymous inbox reads denied', () => {});
  assert.equal((await req(null, '/api/inquiries')).status, 401);
  check('contact form saves', () => {});
  assert.equal((await send(message)).status, 201);
  check('cross-origin inquiries denied', () => {});
  assert.equal(
    (await send(message, { Origin: 'https://bad.example' })).status,
    403,
  );
  check('malformed contact form rejected', () => {});
  assert.equal((await send({ ...message, email: 'invalid' })).status, 400);
  check('family cannot read contact inbox', () => {});
  assert.equal(
    (await req(familyUser, '/api/inquiries?mode=pilot')).status,
    403,
  );
  const inbox = await req(admin, '/api/inquiries?mode=pilot');
  check('coordinator sees persisted inquiry', () => {
    assert.equal(inbox.status, 200);
    assert.ok(
      inbox.data.inquiries.some(
        (r) => r.email === message.email && r.message === message.message,
      ),
    );
  });
  const org = await read(organizationUser);
  check('organization is restricted to its destination', () => {
    assert.ok(org.rides.length);
    assert.ok(org.rides.every((r) => r.dropoffId === org.recordId));
    assert.deepEqual(org.credits, []);
    assert.deepEqual(org.members, []);
    assert.deepEqual(org.events, []);
    assert.ok(
      org.families.every(
        (f) => !f.phone && !f.email && !f.emergency && !f.notes,
      ),
    );
    assert.ok(org.rides.every((r) => !r.otp && !r.notes));
  });
  for (const user of [admin, driverUser, familyUser]) {
    const response = await req(user, undefined, {
      op: 'ride.action',
      id,
      action: 'release-dropoff-key',
      confirmed: true,
    });
    check(user.email + ' cannot impersonate receiving staff', () =>
      assert.equal(response.status, 403),
    );
    check(user.email + ' cannot read Key 2', () => {});
    assert.equal(
      (await read(user)).rides.find((r) => r.id === id).dropoffOtp,
      null,
    );
  }
  const operation = {
    op: 'ride.action',
    id,
    action: 'complete',
    dropoffOtp: key2 === '000000' ? '999999' : '000000',
  };
  const retry = crypto.randomUUID();
  const first = await req(driverUser, undefined, operation, {
    'Idempotency-Key': retry,
  });
  const replay = await req(driverUser, undefined, operation, {
    'Idempotency-Key': retry,
  });
  check('incorrect Key 2 records one attempt despite retry', () => {
    assert.equal(first.status, 400);
    assert.equal(replay.status, 400);
    assert.equal(
      sql(
        "SELECT json_extract(data,'$.dropoffOtpAttempts') AS n FROM records WHERE workspace='pilot' AND kind='rides' AND id='" +
          id +
          "'",
      )[0].n,
      1,
    );
  });
  for (let i = 1; i < 5; i++)
    await post(driverUser, operation, 400, 'wrong Key 2 attempt ' + (i + 1));
  await post(
    driverUser,
    { ...operation, dropoffOtp: key2 },
    429,
    'Key 2 locks after five incorrect attempts',
  );
  await post(organizationUser, {
    op: 'ride.action',
    id,
    action: 'release-dropoff-key',
    confirmed: true,
  });
  const renewed = (await read(organizationUser)).rides.find(
    (r) => r.id === id,
  ).dropoffOtp;
  sql(
    "UPDATE records SET data=json_set(data,'$.dropoffOtpExpiresAt','2000-01-01T00:00:00.000Z') WHERE workspace='pilot' AND kind='rides' AND id='" +
      id +
      "'",
  );
  await post(
    driverUser,
    { ...operation, dropoffOtp: renewed },
    410,
    'expired Key 2 rejected',
  );
  await post(organizationUser, {
    op: 'ride.action',
    id,
    action: 'release-dropoff-key',
    confirmed: true,
  });
  return {
    checks,
    key2: (await read(organizationUser)).rides.find((r) => r.id === id)
      .dropoffOtp,
  };
}
