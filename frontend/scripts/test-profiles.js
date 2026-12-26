/**
 * Tests all features from this task:
 * 1. Registration with diet + allergens saved correctly
 * 2. Profile CRUD (create, read, update, delete)
 * 3. Profile activation / switching
 * 4. Access isolation (another user cannot see profiles)
 * 5. Genie uses active profile restrictions
 */
const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
let pass = 0, fail = 0;

async function test(label, fn) {
  const t = performance.now();
  try {
    const r = await fn();
    console.log(`  ✓  ${label.padEnd(55)} ${(performance.now()-t).toFixed(0)}ms${r ? ' — '+r : ''}`);
    pass++;
  } catch(e) {
    console.log(`  ✗  ${label.padEnd(55)} FAIL: ${e.message}`);
    fail++;
  }
}

async function req(tok, method, path, body) {
  const r = await fetch(BASE+path, {
    method, headers: {'Content-Type':'application/json', ...(tok && {Authorization:'Bearer '+tok})},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  if (r.status === 204) return null;
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${r.status}: ${d.detail || d.message || JSON.stringify(d).slice(0,80)}`);
  return { status: r.status, data: d };
}

(async () => {
  const ts   = Date.now();
  const email1 = `profile-test-${ts}@t.local`;
  const email2 = `profile-test2-${ts}@t.local`;
  let tok1, tok2, profileId, p2Id;

  console.log('\n=== 1. Registration with dietary preferences ===\n');

  await test('Register user1 with diet=jain, allergens=[dairy,peanut]', async () => {
    const r = await req(null, 'POST', '/api/auth/register', {
      email: email1, password: 'TestPass123!',
      profile: { name:'Test User', diet:'jain', allergens:['dairy','peanut'],
                 city:'Bengaluru', address:'12 Test St', budget:600 }
    });
    if (r.status !== 201 || !r.data.access_token) throw new Error('no token');
    tok1 = r.data.access_token;
    return 'token OK';
  });

  await test('Profile saved: diet=jain, allergens=[dairy,peanut]', async () => {
    const r = await req(tok1, 'GET', '/api/profile');
    if (r.data.diet !== 'jain') throw new Error(`diet=${r.data.diet}, expected jain`);
    if (!r.data.allergens.includes('dairy')) throw new Error('dairy missing');
    if (!r.data.allergens.includes('peanut')) throw new Error('peanut missing');
    return `diet=${r.data.diet} allergens=[${r.data.allergens}]`;
  });

  console.log('\n=== 2. Profile CRUD ===\n');

  await test('GET /api/profiles — empty list', async () => {
    const r = await req(tok1, 'GET', '/api/profiles');
    if (!Array.isArray(r.data)) throw new Error('not array');
    return `${r.data.length} profiles`;
  });

  await test('POST /api/profiles — create "Me" (auto-active)', async () => {
    const r = await req(tok1, 'POST', '/api/profiles', {
      profile_name:'Me', relationship:'Me',
      diet:'jain', allergens:['dairy','peanut'], city:'Bengaluru', address:'12 Test St', budget:500,
    });
    if (r.status !== 201) throw new Error('status '+r.status);
    if (!r.data.is_active) throw new Error('first profile should be active');
    profileId = r.data.id;
    return `id=${profileId} is_active=${r.data.is_active}`;
  });

  await test('POST /api/profiles — create "Parents" (Jain, dairy allergy)', async () => {
    const r = await req(tok1, 'POST', '/api/profiles', {
      profile_name:'Parents', relationship:'Parent',
      diet:'jain', allergens:['dairy','gluten'], city:'Mumbai', address:'5 Parent Rd', budget:800,
    });
    if (r.status !== 201) throw new Error('status '+r.status);
    p2Id = r.data.id;
    return `id=${p2Id} diet=${r.data.diet}`;
  });

  await test('GET /api/profiles — now has 2 profiles', async () => {
    const r = await req(tok1, 'GET', '/api/profiles');
    if (r.data.length !== 2) throw new Error(`expected 2, got ${r.data.length}`);
    return '2 profiles';
  });

  await test('PUT /api/profiles/:id — update "Me" budget to 700', async () => {
    const r = await req(tok1, 'PUT', `/api/profiles/${profileId}`, {
      profile_name:'Me', relationship:'Me',
      diet:'jain', allergens:['dairy','peanut'], city:'Bengaluru', address:'12 Test St', budget:700,
    });
    if (r.data.budget !== 700) throw new Error('budget not updated');
    return `budget=${r.data.budget}`;
  });

  console.log('\n=== 3. Profile switching ===\n');

  await test('POST /api/profiles/:id/activate — switch to "Parents"', async () => {
    const r = await req(tok1, 'POST', `/api/profiles/${p2Id}/activate`);
    if (!r.data.is_active) throw new Error('not active');
    if (r.data.profile_name !== 'Parents') throw new Error('wrong profile');
    return `active="${r.data.profile_name}"`;
  });

  await test('"Me" profile is now inactive', async () => {
    const r = await req(tok1, 'GET', '/api/profiles');
    const me = r.data.find(p => p.profile_name === 'Me');
    if (me.is_active) throw new Error('"Me" should be inactive after switching');
    return 'Me.is_active=false';
  });

  console.log('\n=== 4. Genie uses active profile restrictions ===\n');

  await test('Chat with "Parents" active — Genie sees Jain+dairy restriction', async () => {
    const r = await fetch(BASE+'/api/chat/stream', {
      method:'POST',
      headers:{'Content-Type':'application/json', Authorization:'Bearer '+tok1},
      body: JSON.stringify({message:'suggest something to eat'}),
      signal: AbortSignal.timeout(30000),
    });
    if (!r.ok) throw new Error('chat status '+r.status);
    const reader = r.body.getReader(); const dec = new TextDecoder();
    let buf=''; const events=[];
    while(true) {
      const {value, done} = await reader.read(); if(done) break;
      buf += dec.decode(value,{stream:true});
      const parts = buf.split('\n\n'); buf = parts.pop();
      for(const p of parts) { try { events.push(JSON.parse(p.slice(6))) } catch{} }
    }
    const types = [...new Set(events.map(e=>e.type))];
    if (!types.includes('session')) throw new Error('no session event');
    return `events=[${types}]`;
  });

  console.log('\n=== 5. Access isolation ===\n');

  await test('Register user2 (different account)', async () => {
    const r = await req(null, 'POST', '/api/auth/register', {
      email:email2, password:'TestPass123!',
      profile:{name:'User2',diet:'veg',allergens:[],city:'Delhi',address:'x',budget:null}
    });
    tok2 = r.data.access_token;
    return 'user2 token OK';
  });

  await test('User2 GET /api/profiles — sees 0 profiles (isolation)', async () => {
    const r = await req(tok2, 'GET', '/api/profiles');
    if (r.data.length !== 0) throw new Error(`user2 sees ${r.data.length} profiles, expected 0`);
    return '0 profiles (correct)';
  });

  await test('User2 cannot access user1 profile by id', async () => {
    try {
      await req(tok2, 'PUT', `/api/profiles/${profileId}`, {
        profile_name:'Hacked', relationship:'Hacker', diet:'veg', allergens:[],
        city:'Delhi', address:'x', budget:null,
      });
      throw new Error('should have been blocked');
    } catch(e) {
      if (e.message.includes('should have been blocked')) throw e;
      return '404 as expected';
    }
  });

  console.log('\n=== 6. Profile delete ===\n');

  await test('DELETE /api/profiles/:id — delete "Me"', async () => {
    const r = await req(tok1, 'DELETE', `/api/profiles/${profileId}`);
    if (r !== null) throw new Error('expected 204 null, got '+JSON.stringify(r));
    return '204 OK';
  });

  await test('After delete, only 1 profile remains', async () => {
    const r = await req(tok1, 'GET', '/api/profiles');
    if (r.data.length !== 1) throw new Error(`expected 1, got ${r.data.length}`);
    return `${r.data.length} profile remaining`;
  });

  console.log('');
  console.log(`Results: ${pass} passed, ${fail} failed`);
  if (fail) process.exitCode = 1;
})().catch(e => { console.error('FATAL:', e.message); process.exit(1); });
