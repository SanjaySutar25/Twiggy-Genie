// Checks what API base URL is baked into the Vercel deployment
(async () => {
  const BASE_URL = 'https://twiggy-genie-ashy-xi.vercel.app';
  const html = await (await fetch(BASE_URL)).text();
  const scripts = [...html.matchAll(/src="(\/_next\/static\/[^"]+\.js)"/g)].map(m => m[1]);

  console.log('Scanning', scripts.length, 'JS chunks for API base URL...');

  for (const s of scripts) {
    try {
      const c = await (await fetch(BASE_URL + s)).text();
      const idx = c.search(/localhost:8000|onrender\.com/);
      if (idx >= 0) {
        console.log('\nFound in chunk:', s);
        console.log('Context:', c.substring(Math.max(0, idx - 100), Math.min(c.length, idx + 150)));
        return;
      }
    } catch {}
  }
  console.log('No explicit API URL found — probably relies on NEXT_PUBLIC_API_URL env var being empty/default');
})().catch(e => console.error('ERR:', e.message));
