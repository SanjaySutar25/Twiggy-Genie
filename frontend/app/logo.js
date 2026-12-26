/**
 * Twiggy Genie brand logo components.
 *
 * TwiggyGenieIcon  — compact square icon (use in navbars, favicons, etc.)
 * TwiggyGenieLogo  — full horizontal lockup (icon + wordmark)
 *
 * Props shared by both:
 *   size    {number}  — icon side length in px (default 36)
 *   dark    {boolean} — true = white text/icon for dark backgrounds (default false)
 *   style   {object}  — extra styles on the root element
 */

/**
 * The mark: a stylised bowl with a rising steam curl and a small spark —
 * combining "food" and "AI magic" in a minimal vector form.
 * Drawn on a 40×40 viewBox so it scales cleanly.
 */
export function TwiggyGenieIcon({ size = 36, dark = false, style = {} }) {
  const bg     = dark ? "rgba(255,255,255,0.12)" : "#FF6B35";
  const stroke = "#fff";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: "block", flexShrink: 0, ...style }}
      aria-label="Twiggy Genie logo"
      role="img"
    >
      {/* Rounded square background */}
      <rect width="40" height="40" rx="10" fill={bg} />

      {/* Bowl base — a half-ellipse representing a serving bowl */}
      <path
        d="M10 22 Q10 31 20 31 Q30 31 30 22"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      {/* Bowl rim line */}
      <line x1="9" y1="22" x2="31" y2="22" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />

      {/* Steam curl 1 */}
      <path
        d="M16 19 Q14 15 16 11 Q18 7 16 4"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />
      {/* Steam curl 2 */}
      <path
        d="M20 19 Q18 14 20 10 Q22 6 20 3"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
      />
      {/* Steam curl 3 */}
      <path
        d="M24 19 Q22 15 24 11 Q26 7 24 4"
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />

      {/* AI spark — small 4-point star at top-right */}
      <path
        d="M31 7 L32.2 10 L35 7 L32.2 4 Z"
        fill={stroke}
        opacity="0.9"
      />
    </svg>
  );
}

/**
 * Full horizontal lockup: icon + wordmark.
 */
export function TwiggyGenieLogo({ size = 36, dark = false, style = {} }) {
  const textColor   = dark ? "#fff"     : "#202124";
  const subColor    = dark ? "rgba(255,255,255,0.55)" : "#777";
  const wordSize    = Math.round(size * 0.44);
  const taglineSize = Math.round(size * 0.28);

  return (
    <div style={{ display:"flex", alignItems:"center", gap: Math.round(size * 0.3), ...style }}>
      <TwiggyGenieIcon size={size} dark={dark || true} />
      <div>
        <p style={{
          fontWeight: 800,
          fontSize: wordSize,
          lineHeight: 1.1,
          letterSpacing: "-0.02em",
          color: textColor,
          margin: 0,
          fontFamily: "Inter, ui-sans-serif, sans-serif",
        }}>
          Twiggy Genie
        </p>
        <p style={{
          fontSize: taglineSize,
          color: subColor,
          margin: 0,
          marginTop: 1,
          fontFamily: "Inter, ui-sans-serif, sans-serif",
          fontWeight: 500,
        }}>
          Your AI-powered food companion
        </p>
      </div>
    </div>
  );
}
