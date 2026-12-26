/**
 * Checks whether the Tailwind dynamic classes used by diet/allergen buttons
 * are actually generated in the CSS bundle served by the dev server.
 * These classes use arbitrary values like border-[#FF6B35] which Tailwind v4
 * must scan from JSX to generate.
 */
const BASE = 'http://localhost:3006';

(async () => {
  // Get the page HTML to find the CSS bundle URL
  const html = await (await fetch(BASE)).text();
  const cssMatch = html.match(/href="(\/_next\/static\/[^"]+\.css)"/);
  if (!cssMatch) { console.error('No CSS link found'); process.exit(1); }

  const cssUrl = BASE + cssMatch[1];
  console.log('CSS bundle:', cssMatch[1]);

  const css = await (await fetch(cssUrl)).text();
  console.log('CSS bundle size:', css.length, 'bytes');

  // Check for the specific classes used in diet buttons (selected state)
  const checks = [
    // Selected diet pill classes
    ['border-\\[#FF6B35\\]',    'border-[#FF6B35]'],
    ['bg-\\[#FFF0EB\\]',        'bg-[#FFF0EB]'],
    ['text-\\[#FF6B35\\]',      'text-[#FF6B35]'],
    // Unselected diet pill
    ['border-\\[#ECEAE6\\]',    'border-[#ECEAE6]'],
    // Selected allergen pill
    ['border-\\[#D93025\\]',    'border-[#D93025]'],
    ['bg-\\[#FDECEA\\]',        'bg-[#FDECEA]'],
    ['text-\\[#D93025\\]',      'text-[#D93025]'],
    // data-sel override in CSS
    ['data-sel',                 'data-sel attr override'],
    // auth-profile-fields override
    ['auth-profile-fields',      'auth-profile-fields class'],
  ];

  let missing = [];
  for (const [pattern, label] of checks) {
    const found = new RegExp(pattern).test(css);
    console.log(found ? '  ✓' : '  ✗ MISSING', label);
    if (!found) missing.push(label);
  }

  if (missing.length > 0) {
    console.log('\n⚠ MISSING classes:', missing);
    console.log('These Tailwind classes need to be in the CSS.');
    console.log('Fix: replace dynamic Tailwind classes with inline styles or CSS classes.');
  } else {
    console.log('\nAll classes present in CSS bundle.');
  }
})().catch(e => console.error('ERR:', e.message));
