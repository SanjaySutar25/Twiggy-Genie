/**
 * Twiggy Genie brand logo components.
 *
 * TwiggyGenieIcon  — transparent square icon (use in navbars, chat avatar, etc.)
 * TwiggyGenieLogo  — full horizontal lockup (icon + wordmark)
 *
 * Props shared by both:
 *   size    {number}  — icon side length in px (default 36)
 *   dark    {boolean} — true = light text for dark backgrounds (default false)
 *   style   {object}  — extra styles on the root element
 */

export function TwiggyGenieIcon({ size = 36, dark = false, style = {} }) {
  return (
    <img
      src="/logo.png"
      alt="Twiggy Genie logo"
      width={size}
      height={size}
      style={{
        width: size,
        height: size,
        objectFit: "contain",
        display: "block",
        flexShrink: 0,
        ...style,
      }}
    />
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
    <div style={{ display:"flex", alignItems:"center", gap: Math.round(size * 0.28), ...style }}>
      <TwiggyGenieIcon size={size} dark={dark} />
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
