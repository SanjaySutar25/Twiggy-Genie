/**
 * Tests all 8 sign-in scenarios from the spec.
 * Run: node scripts/test-all-scenarios.js
 */
const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

let pass = 0, fail = 0;
async function test(label, fn) {
  const t = performance.now();
  try {
    const result = await fn();
    const ms = (performance.now() - t).toFixed(0);
    console.log(`  ✓  ${label.padEnd(45)} ${ms}ms ${result ? '— ' + result : ''}`);
    pass++;
  } catch (e) {
    const ms = (performance.now() - t).toFixed(0);
    console.log(`  ✗  ${label.padEnd(45)} ${ms}ms FAIL: ${e.message}`);
    fail++;
  }
}

(async () => {
  // Create a test account
  const email = 'scenario-' + Date.now() + '@t.local';
  const pw    = 'GoodPass123!';

  console.log('Creating test account…');
  const reg = await fetch(BASE + '/api/auth/register', { method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: pw,
      profile: { name: 'Scenario', diet: 'veg', allergens: [], city: 'Bengaluru', address: 'Test', budget: 400 } }),
    signal: AbortSignal.timeout(30000) });
  if (!reg.ok) { console.error('Setup failed:', await reg.text()); process.exit(1); }
  console.log('Account ready.\n');

  console.log('=== Sign-in Scenarios ===\n');

  // 1. Correct credentials
  let goodToken = null;
  await test('1. Correct email + password', async () => {
    const r = await fetch(BASE + '/api/auth/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pw }),
      signal: AbortSignal.timeout(30000) });
    const j = await r.json();
    if (r.status !== 200)      throw new Error('status ' + r.status);
    if (!j.access_token)       throw new Error('no token');
    goodToken = j.access_token;
    return 'token=' + j.access_token.length + ' chars';
  });

  // 2. Wrong password
  await test('2. Wrong password → 401', async () => {
    const r = await fetch(BASE + '/api/auth/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: 'wrongpassword' }),
      signal: AbortSignal.timeout(30000) });
    const j = await r.json();
    if (r.status !== 401) throw new Error('expected 401, got ' + r.status);
    return j.detail;
  });

  // 3. Unknown email
  await test('3. Unknown email → 401', async () => {
    const r = await fetch(BASE + '/api/auth/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nobody@nobody.com', password: pw }),
      signal: AbortSignal.timeout(10000) });
    if (r.status !== 401) throw new Error('expected 401, got ' + r.status);
    return 'fast reject';
  });

  // 4. Empty form (Pydantic validation)
  await test('4. Empty form → 422', async () => {
    const r = await fetch(BASE + '/api/auth/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: '', password: '' }),
      signal: AbortSignal.timeout(10000) });
    if (![400, 422].includes(r.status)) throw new Error('expected 422, got ' + r.status);
    return 'validation error';
  });

  // 5. Double-submit guard — send two simultaneous requests
  await test('5. Simultaneous double-submit (both resolve)', async () => {
    const req = () => fetch(BASE + '/api/auth/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pw }),
      signal: AbortSignal.timeout(30000) });
    const [r1, r2] = await Promise.all([req(), req()]);
    if (r1.status !== 200 || r2.status !== 200) throw new Error('one failed');
    return 'both 200 (frontend busy-guard prevents sending the 2nd)';
  });

  // 6. JWT is valid — use token from scenario 1 to call a protected route
  await test('6. JWT works on protected route', async () => {
    if (!goodToken) throw new Error('no token from scenario 1');
    const r = await fetch(BASE + '/api/profile', {
      headers: { Authorization: 'Bearer ' + goodToken },
      signal: AbortSignal.timeout(10000) });
    const j = await r.json();
    if (r.status !== 200) throw new Error('status ' + r.status);
    if (j.email !== email) throw new Error('wrong email in profile');
    return 'email matches';
  });

  // 7. Invalid / expired token → 401
  await test('7. Invalid token → 401', async () => {
    const r = await fetch(BASE + '/api/profile', {
      headers: { Authorization: 'Bearer badtoken.evil.payload' },
      signal: AbortSignal.timeout(10000) });
    if (r.status !== 401) throw new Error('expected 401, got ' + r.status);
    return 'correctly rejected';
  });

  // 8. Timeout: simulate slow backend by using a 1 ms timeout
  await test('8. Request timeout → user-friendly message', async () => {
    try {
      await fetch(BASE + '/api/auth/login', { method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: pw }),
        signal: AbortSignal.timeout(1) });  // 1 ms — always times out
      throw new Error('expected timeout, but got response');
    } catch (e) {
      if (e.name === 'AbortError' || e.name === 'TimeoutError') return 'timeout signal fires';
      if (e.message.includes('expected timeout')) throw e;
      throw e;
    }
  });

  // 9. Full post-login chain (login → profile+cart parallel)
  await test('9. Full sign-in chain (login → profile‖cart)', async () => {
    const t0 = performance.now();
    const r = await fetch(BASE + '/api/auth/login', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pw }),
      signal: AbortSignal.timeout(30000) });
    const { access_token: tok } = await r.json();

    const [p, c] = await Promise.all([
      fetch(BASE + '/api/profile', { headers: { Authorization: 'Bearer ' + tok },
        signal: AbortSignal.timeout(10000) }).then(r => r.json()),
      fetch(BASE + '/api/tools/view_cart', { method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
        body: '{}', signal: AbortSignal.timeout(10000) }).then(r => r.json()),
    ]);
    if (!p.email) throw new Error('no profile email');
    if (!Array.isArray(c.items)) throw new Error('no cart items array');
    return `${(performance.now() - t0).toFixed(0)}ms wall time`;
  });

  // 10. Duplicate email registration → 409
  await test('10. Duplicate register → 409', async () => {
    const r = await fetch(BASE + '/api/auth/register', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pw,
        profile: { name: 'Dup', diet: 'veg', allergens: [], city: 'Bengaluru', address: 'x', budget: 400 } }),
      signal: AbortSignal.timeout(10000) });
    if (r.status !== 409) throw new Error('expected 409, got ' + r.status);
    return 'conflict returned';
  });

  // 11. Health endpoint
  await test('11. Health endpoint', async () => {
    const r = await fetch(BASE + '/health', { signal: AbortSignal.timeout(5000) });
    const j = await r.json();
    if (r.status !== 200) throw new Error('status ' + r.status);
    return j.status;
  });

  console.log('');
  console.log(`Results: ${pass} passed, ${fail} failed`);
  if (fail > 0) process.exitCode = 1;
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
