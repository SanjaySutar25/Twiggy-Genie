/**
 * End-to-end production authentication test.
 * Simulates exactly what the browser frontend does.
 */
const RENDER = 'https://twiggy-genie-wf23.onrender.com';
const FRONT  = 'https://twiggy-genie-ashy-xi.vercel.app';
const EMAIL  = 'e2e-' + Date.now() + '@twiggy.local';
const PASS   = 'ProdTest1234!';

async function test(label, fn) {
  process.stdout.write(label.padEnd(50));
  try {
    const result = await fn();
    console.log('✓', result || '');
  } catch (e) {
    console.log('✗ FAIL:', e.message);
    process.exitCode = 1;
  }
}

(async () => {
  console.log('Target backend:', RENDER);
  console.log('Origin header: ', FRONT);
  console.log('');

  // 1. Backend reachable
  await test('1. Backend health', async () => {
    const r = await fetch(RENDER + '/health', { signal: AbortSignal.timeout(15000) });
    if (r.status !== 200) throw new Error('status ' + r.status);
    return (await r.json()).status;
  });

  // 2. CORS preflight (simulates browser pre-flight)
  await test('2. CORS preflight from Vercel origin', async () => {
    const r = await fetch(RENDER + '/api/auth/login', {
      method: 'OPTIONS', signal: AbortSignal.timeout(10000),
      headers: { 'Origin': FRONT, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type,authorization' }
    });
    const origin = r.headers.get('access-control-allow-origin');
    if (!origin || (!origin.includes(FRONT) && origin !== '*')) throw new Error('origin not allowed: ' + origin);
    return 'allow-origin=' + origin;
  });

  // 3. Register (simulates form submission)
  let token = null;
  await test('3. Register new user', async () => {
    const r = await fetch(RENDER + '/api/auth/register', {
      method: 'POST', signal: AbortSignal.timeout(20000),
      headers: { 'Content-Type': 'application/json', 'Origin': FRONT },
      body: JSON.stringify({ email: EMAIL, password: PASS, profile: { name: 'E2E Test', diet: 'veg', allergens: [], city: 'Bengaluru', address: '1 Test Road', budget: 400 } })
    });
    const j = await r.json();
    if (r.status !== 201) throw new Error('status ' + r.status + ' — ' + JSON.stringify(j).slice(0, 150));
    if (!j.access_token) throw new Error('no access_token in response: ' + JSON.stringify(j));
    token = j.access_token;
    return 'token length=' + token.length;
  });

  // 4. Login with correct credentials
  let loginToken = null;
  await test('4. Login (correct credentials)', async () => {
    const r = await fetch(RENDER + '/api/auth/login', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', 'Origin': FRONT },
      body: JSON.stringify({ email: EMAIL, password: PASS })
    });
    const j = await r.json();
    if (r.status !== 200) throw new Error('status ' + r.status + ' — ' + JSON.stringify(j).slice(0, 150));
    if (!j.access_token) throw new Error('no access_token: ' + JSON.stringify(j));
    loginToken = j.access_token;
    return 'token length=' + loginToken.length;
  });

  // 5. Login with wrong password → expect 401
  await test('5. Login (wrong password) → 401', async () => {
    const r = await fetch(RENDER + '/api/auth/login', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', 'Origin': FRONT },
      body: JSON.stringify({ email: EMAIL, password: 'wrongpassword' })
    });
    if (r.status !== 401) throw new Error('expected 401, got ' + r.status);
    return '401 as expected';
  });

  // 6. Use token to fetch profile
  await test('6. GET /api/profile with token', async () => {
    const r = await fetch(RENDER + '/api/profile', {
      signal: AbortSignal.timeout(15000),
      headers: { 'Authorization': 'Bearer ' + loginToken, 'Origin': FRONT }
    });
    const j = await r.json();
    if (r.status !== 200) throw new Error('status ' + r.status + ' — ' + JSON.stringify(j).slice(0, 150));
    if (!j.email) throw new Error('no email in profile: ' + JSON.stringify(j));
    return 'email=' + j.email;
  });

  // 7. Use token with a tool
  await test('7. POST /api/tools/view_cart with token', async () => {
    const r = await fetch(RENDER + '/api/tools/view_cart', {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + loginToken, 'Origin': FRONT },
      body: '{}'
    });
    const j = await r.json();
    if (r.status !== 200) throw new Error('status ' + r.status + ' — ' + JSON.stringify(j).slice(0, 150));
    return 'items=' + (j.items?.length ?? '?');
  });

  // 8. Invalid token → 401
  await test('8. Invalid token → 401', async () => {
    const r = await fetch(RENDER + '/api/profile', {
      signal: AbortSignal.timeout(15000),
      headers: { 'Authorization': 'Bearer badtoken', 'Origin': FRONT }
    });
    if (r.status !== 401) throw new Error('expected 401, got ' + r.status);
    return '401 as expected';
  });

  console.log('');
  if (process.exitCode) {
    console.log('Some tests FAILED — see above.');
  } else {
    console.log('All production auth checks passed.');
  }
})();
